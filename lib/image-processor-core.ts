import {
  getExifCanvasTransform,
  sanitizeJpegMetadata,
  sanitizePngMetadata,
  sanitizeWebpMetadata,
} from '@/lib/image-metadata';
import {
  applyGrayscaleToRgba,
  canUseLosslessJpegPassthrough,
  computeCropRectPixels,
  computeOutputDimensions,
  computeProgressiveSteps,
  hasAlphaTransparency,
  normalizeRotationDeg,
  QUALITY_PROFILES,
} from '@/lib/image-transform';
import {
  detectImageFormatBySignature,
  parseImageHeader,
  type SupportedImageMime,
} from '@/lib/image-validation';
import type { CropInsets, QualityPresetId } from '@/lib/sheet';

export type ProcessingEnginePath =
  | 'lossless-passthrough'
  | 'worker-offscreen'
  | 'html-canvas-fallback';

export interface ProcessImageInput {
  id: string;
  filename: string;
  blob: Blob;
  mimeType: SupportedImageMime;
  exifOrientation?: number;
  rotationDeg: number;
  crop: CropInsets;
  qualityPreset: QualityPresetId;
  /** Optional grayscale processing (default false). */
  grayscale?: boolean;
  /** Optional override for maximum output edge in pixels. */
  maxEdgePx?: number;
  /** Optional override for output JPEG quality (0.45..0.95). */
  jpegQuality?: number;
}

export interface ProcessedImageResult {
  id: string;
  filename: string;
  blob: Blob;
  mimeType: 'image/jpeg' | 'image/png';
  widthPx: number;
  heightPx: number;
  originalBytes: number;
  bytes: number;
  path: ProcessingEnginePath;
  exifStripped: boolean;
  iccPreserved: boolean;
  removedMetadata: string[];
  transparentFlattened: boolean;
  downscaled: boolean;
  durationMs: number;
}

export type ProcessCanvasLike = OffscreenCanvas | HTMLCanvasElement;
export type ProcessCtx2D =
  | OffscreenCanvasRenderingContext2D
  | CanvasRenderingContext2D;

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function createSurface(
  width: number,
  height: number,
  useOffscreen: boolean
): ProcessCanvasLike {
  if (useOffscreen && typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height);
  }
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  throw new Error('No 2D canvas implementation available in this environment.');
}

function get2dContext(surface: ProcessCanvasLike): ProcessCtx2D {
  let ctx: ProcessCtx2D | null = null;
  try {
    ctx = surface.getContext('2d', { colorSpace: 'srgb' }) as ProcessCtx2D | null;
  } catch {
    ctx = null;
  }
  if (!ctx) {
    ctx = surface.getContext('2d') as ProcessCtx2D | null;
  }
  if (!ctx) throw new Error('2D canvas context could not be initialized.');
  return ctx;
}

function releaseSurface(surface: ProcessCanvasLike | null): void {
  if (!surface) return;
  try {
    surface.width = 0;
    surface.height = 0;
  } catch {
    // Ignore release errors on detached surfaces
  }
}

async function surfaceToBlob(
  surface: ProcessCanvasLike,
  mimeType: 'image/jpeg' | 'image/png',
  quality: number
): Promise<Blob> {
  if (typeof OffscreenCanvas !== 'undefined' && surface instanceof OffscreenCanvas) {
    return surface.convertToBlob({ type: mimeType, quality });
  }
  const canvas = surface as HTMLCanvasElement;
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('HTMLCanvasElement failed to encode output blob.'));
      },
      mimeType,
      quality
    );
  });
}

async function decodeWithImageElement(blob: Blob): Promise<{
  source: HTMLImageElement;
  rawWidth: number;
  rawHeight: number;
  orientationAlreadyApplied: boolean;
  cleanup: () => void;
}> {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.decoding = 'async';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Browser could not decode this image file.'));
      el.src = url;
    });
    return {
      source: img,
      rawWidth: img.naturalWidth,
      rawHeight: img.naturalHeight,
      // Modern browsers auto-apply EXIF orientation on HTMLImageElement
      orientationAlreadyApplied: true,
      cleanup: () => URL.revokeObjectURL(url),
    };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

async function decodeSourceBitmap(
  blob: Blob,
  useOffscreen: boolean
): Promise<{
  source: CanvasImageSource;
  rawWidth: number;
  rawHeight: number;
  orientationAlreadyApplied: boolean;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    try {
      // Request orientation 'none' so our tested 8-value EXIF matrix bakes orientation deterministically
      const bitmap = await createImageBitmap(blob, { imageOrientation: 'none' });
      return {
        source: bitmap,
        rawWidth: bitmap.width,
        rawHeight: bitmap.height,
        orientationAlreadyApplied: false,
        cleanup: () => bitmap.close(),
      };
    } catch {
      if (useOffscreen) {
        // Inside Web Workers without DOM, retry default createImageBitmap(blob)
        const bitmap = await createImageBitmap(blob);
        return {
          source: bitmap,
          rawWidth: bitmap.width,
          rawHeight: bitmap.height,
          orientationAlreadyApplied: true,
          cleanup: () => bitmap.close(),
        };
      }
    }
  }
  return decodeWithImageElement(blob);
}

/**
 * Processes a single image from its ORIGINAL Blob (never compounding repeated compressions).
 * - Uses lossless metadata-stripping passthrough for untouched High-quality JPEGs.
 * - Otherwise bakes EXIF orientation (all 8 values), applies manual crop & user rotation,
 *   progressively downscales large images, flattens PNG/WebP transparency onto crisp white,
 *   optionally applies grayscale, and releases all decoded bitmaps & canvases promptly.
 */
export async function processSingleImage(
  input: ProcessImageInput,
  options: { mode: 'offscreen' | 'html-canvas' }
): Promise<ProcessedImageResult> {
  const start = nowMs();
  const useOffscreen = options.mode === 'offscreen' && typeof OffscreenCanvas !== 'undefined';
  const profile = QUALITY_PROFILES[input.qualityPreset];
  const maxEdgePx = input.maxEdgePx ?? profile.maxEdgePx;
  const jpegQuality = input.jpegQuality ?? profile.jpegQuality;
  const originalBytes = input.blob.size;

  // Read full source header bytes for format verification & EXIF orientation
  const rawBuffer = await input.blob.arrayBuffer();
  const rawBytes = new Uint8Array(rawBuffer);
  const detected = detectImageFormatBySignature(rawBytes);
  const effectiveMime: SupportedImageMime =
    detected === 'image/jpeg' || detected === 'image/png' || detected === 'image/webp'
      ? detected
      : input.mimeType;

  const header = parseImageHeader(rawBytes, effectiveMime);
  const exifOrientation = header?.exifOrientation ?? input.exifOrientation ?? 1;
  const rawW = header?.widthPx ?? 0;
  const rawH = header?.heightPx ?? 0;

  // Safe lossless JPEG passthrough (zero re-encoding, EXIF/GPS stripped, ICC & APP14 preserved)
  if (
    effectiveMime === 'image/jpeg' &&
    rawW > 0 &&
    rawH > 0 &&
    canUseLosslessJpegPassthrough({
      mimeType: effectiveMime,
      qualityPreset: input.qualityPreset,
      exifOrientation,
      rotationDeg: input.rotationDeg,
      crop: input.crop,
      grayscale: input.grayscale,
      widthPx: rawW,
      heightPx: rawH,
      maxEdgePx,
    })
  ) {
    const clean = sanitizeJpegMetadata(rawBytes);
    const copyBuffer = new Uint8Array(clean.bytes).buffer;
    const outBlob = new Blob([copyBuffer], { type: 'image/jpeg' });
    return {
      id: input.id,
      filename: input.filename,
      blob: outBlob,
      mimeType: 'image/jpeg',
      widthPx: rawW,
      heightPx: rawH,
      originalBytes,
      bytes: outBlob.size,
      path: 'lossless-passthrough',
      exifStripped: true,
      iccPreserved: clean.preservedIccChunks > 0,
      removedMetadata: clean.removedSegments,
      transparentFlattened: false,
      downscaled: false,
      durationMs: Math.round(nowMs() - start),
    };
  }

  // Track metadata inspection for reporting when re-encoding via canvas
  let hadIcc = false;
  let removedMetadata: string[] = [];
  if (effectiveMime === 'image/jpeg') {
    const metaCheck = sanitizeJpegMetadata(rawBytes);
    hadIcc = metaCheck.preservedIccChunks > 0;
    removedMetadata = metaCheck.removedSegments;
  } else if (effectiveMime === 'image/png') {
    const metaCheck = sanitizePngMetadata(rawBytes);
    hadIcc = metaCheck.preservedIcc;
    removedMetadata = metaCheck.removedChunks;
  } else if (effectiveMime === 'image/webp') {
    const metaCheck = sanitizeWebpMetadata(rawBytes);
    hadIcc = metaCheck.preservedIcc;
    removedMetadata = metaCheck.removedChunks;
  }

  // Decode bitmap (always released in finally)
  let decodedCleanup: (() => void) | null = null;
  let orientedSurface: ProcessCanvasLike | null = null;
  let cropSurface: ProcessCanvasLike | null = null;
  let stepSurface: ProcessCanvasLike | null = null;
  let finalSurface: ProcessCanvasLike | null = null;

  try {
    const decoded = await decodeSourceBitmap(input.blob, useOffscreen);
    decodedCleanup = decoded.cleanup;

    const orientToBake = decoded.orientationAlreadyApplied ? 1 : exifOrientation;
    const exifTransform = getExifCanvasTransform(
      orientToBake,
      decoded.rawWidth,
      decoded.rawHeight
    );
    const orientedW = exifTransform.swapDimensions ? decoded.rawHeight : decoded.rawWidth;
    const orientedH = exifTransform.swapDimensions ? decoded.rawWidth : decoded.rawHeight;

    // Step 1: Bake EXIF orientation into an upright coordinate space (or draw cropped directly when unrotated)
    let workSource: CanvasImageSource = decoded.source;
    let workW = orientedW;
    let workH = orientedH;

    if (orientToBake !== 1) {
      orientedSurface = createSurface(orientedW, orientedH, useOffscreen);
      const oCtx = get2dContext(orientedSurface);
      oCtx.setTransform(
        exifTransform.a,
        exifTransform.b,
        exifTransform.c,
        exifTransform.d,
        exifTransform.e,
        exifTransform.f
      );
      oCtx.drawImage(decoded.source, 0, 0);
      oCtx.setTransform(1, 0, 0, 1, 0, 0);

      // Immediately release original full-resolution bitmap once baked
      decodedCleanup();
      decodedCleanup = null;

      workSource = orientedSurface;
      workW = orientedW;
      workH = orientedH;
    }

    // Step 2: Compute manual crop rectangle in upright display coordinates
    const cropRect = computeCropRectPixels(workW, workH, input.crop);

    // Step 3: Compute rotated & downscaled output dimensions (preserves aspect ratio, never upscales)
    const rot = normalizeRotationDeg(input.rotationDeg);
    const target = computeOutputDimensions(cropRect.sw, cropRect.sh, rot, maxEdgePx);

    // Detect transparency on PNG/WebP before flattening onto white paper
    let transparentFlattened = false;
    const preCropW = cropRect.sw;
    const preCropH = cropRect.sh;
    const isAlphaCapable = effectiveMime === 'image/png' || effectiveMime === 'image/webp';

    // Target pre-rotation dimensions (before user rot 90/270 swaps axes)
    const unrotTargetW = rot === 90 || rot === 270 ? target.heightPx : target.widthPx;
    const unrotTargetH = rot === 90 || rot === 270 ? target.widthPx : target.heightPx;

    // Step 4: Extract crop (and check transparency if applicable)
    const needsCropCanvas =
      cropRect.sx !== 0 ||
      cropRect.sy !== 0 ||
      cropRect.sw !== workW ||
      cropRect.sh !== workH;

    if (needsCropCanvas || isAlphaCapable || input.grayscale) {
      cropSurface = createSurface(preCropW, preCropH, useOffscreen);
      const cCtx = get2dContext(cropSurface);
      cCtx.drawImage(
        workSource,
        cropRect.sx,
        cropRect.sy,
        cropRect.sw,
        cropRect.sh,
        0,
        0,
        preCropW,
        preCropH
      );

      // Release prior surfaces immediately
      if (decodedCleanup) {
        decodedCleanup();
        decodedCleanup = null;
      }
      if (orientedSurface) {
        releaseSurface(orientedSurface);
        orientedSurface = null;
      }

      if (isAlphaCapable) {
        const sampleW = Math.min(preCropW, 256);
        const sampleH = Math.min(preCropH, 256);
        const probe = createSurface(sampleW, sampleH, useOffscreen);
        try {
          const pCtx = get2dContext(probe);
          pCtx.drawImage(cropSurface, 0, 0, sampleW, sampleH);
          const pixels = pCtx.getImageData(0, 0, sampleW, sampleH).data;
          transparentFlattened = hasAlphaTransparency(pixels);
        } finally {
          releaseSurface(probe);
        }
      }

      workSource = cropSurface;
      workW = preCropW;
      workH = preCropH;
    }

    // Step 5: Progressive halving downscale for large photos (sharp text + lower allocation spikes)
    const steps = computeProgressiveSteps(workW, workH, unrotTargetW, unrotTargetH);
    let currentSource: CanvasImageSource = workSource;

    for (let i = 0; i < steps.length - 1; i++) {
      const nextStep = steps[i];
      const nextSurface = createSurface(nextStep.widthPx, nextStep.heightPx, useOffscreen);
      const sCtx = get2dContext(nextSurface);
      sCtx.imageSmoothingEnabled = true;
      sCtx.imageSmoothingQuality = 'high';
      sCtx.drawImage(currentSource, 0, 0, nextStep.widthPx, nextStep.heightPx);

      if (stepSurface) releaseSurface(stepSurface);
      if (cropSurface && currentSource === cropSurface) {
        releaseSurface(cropSurface);
        cropSurface = null;
      }
      if (orientedSurface && currentSource === orientedSurface) {
        releaseSurface(orientedSurface);
        orientedSurface = null;
      }
      if (decodedCleanup) {
        decodedCleanup();
        decodedCleanup = null;
      }

      stepSurface = nextSurface;
      currentSource = nextSurface;
    }

    // Step 6: Final render with crisp white background flattening, user rotation, and optional grayscale
    finalSurface = createSurface(target.widthPx, target.heightPx, useOffscreen);
    const fCtx = get2dContext(finalSurface);
    fCtx.imageSmoothingEnabled = true;
    fCtx.imageSmoothingQuality = 'high';

    // Always flatten onto crisp white paper for document output
    fCtx.fillStyle = '#FFFFFF';
    fCtx.fillRect(0, 0, target.widthPx, target.heightPx);

    fCtx.save();
    fCtx.translate(target.widthPx / 2, target.heightPx / 2);
    if (rot !== 0) {
      fCtx.rotate((rot * Math.PI) / 180);
    }
    fCtx.drawImage(
      currentSource,
      -unrotTargetW / 2,
      -unrotTargetH / 2,
      unrotTargetW,
      unrotTargetH
    );
    fCtx.restore();

    // Optional grayscale conversion (ITU-R BT.709 luminance)
    if (input.grayscale) {
      const imgData = fCtx.getImageData(0, 0, target.widthPx, target.heightPx);
      applyGrayscaleToRgba(imgData.data);
      fCtx.putImageData(imgData, 0, 0);
    }

    // Release intermediate surfaces before blob encoding
    if (stepSurface) {
      releaseSurface(stepSurface);
      stepSurface = null;
    }
    if (cropSurface) {
      releaseSurface(cropSurface);
      cropSurface = null;
    }
    if (orientedSurface) {
      releaseSurface(orientedSurface);
      orientedSurface = null;
    }
    if (decodedCleanup) {
      decodedCleanup();
      decodedCleanup = null;
    }

    // Canvas re-encoding naturally drops EXIF/GPS/XMP/IPTC/COM metadata
    const outBlob = await surfaceToBlob(finalSurface, 'image/jpeg', jpegQuality);

    return {
      id: input.id,
      filename: input.filename,
      blob: outBlob,
      mimeType: 'image/jpeg',
      widthPx: target.widthPx,
      heightPx: target.heightPx,
      originalBytes,
      bytes: outBlob.size,
      path: useOffscreen ? 'worker-offscreen' : 'html-canvas-fallback',
      exifStripped: true,
      // Canvas re-encoding strips embedded profiles; only lossless passthrough retains raw ICC bytes
      iccPreserved: false,
      removedMetadata: hadIcc
        ? [...removedMetadata, 're-encoded-via-canvas']
        : removedMetadata,
      transparentFlattened,
      downscaled: target.downscaled,
      durationMs: Math.round(nowMs() - start),
    };
  } finally {
    if (decodedCleanup) decodedCleanup();
    releaseSurface(orientedSurface);
    releaseSurface(cropSurface);
    releaseSurface(stepSurface);
    releaseSurface(finalSurface);
  }
}
