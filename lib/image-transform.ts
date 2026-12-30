import { clampCrop, hasCropApplied, type CropInsets, type QualityPresetId } from './sheet.ts';
import type { SupportedImageMime } from './image-validation.ts';

export interface QualityProfile {
  /** Maximum longest output edge in pixels for document preparation. */
  maxEdgePx: number;
  /** Default JPEG encoding quality (0..1) for re-encoded images. */
  jpegQuality: number;
  /** Only High allows lossless JPEG passthrough when no pixel edits are needed. */
  allowLosslessPassthrough: boolean;
}

/**
 * Document-oriented resolution & encoding preparation profiles (Phase 1B).
 * A4 at 300 DPI ≈ 2480 × 3508 px; 200 DPI ≈ 1654 × 2339 px; 150 DPI ≈ 1240 × 1754 px.
 */
export const QUALITY_PROFILES: Record<QualityPresetId, QualityProfile> = {
  high: {
    maxEdgePx: 2480,
    jpegQuality: 0.9,
    allowLosslessPassthrough: true,
  },
  balanced: {
    maxEdgePx: 1654,
    jpegQuality: 0.78,
    allowLosslessPassthrough: false,
  },
  small: {
    maxEdgePx: 1240,
    jpegQuality: 0.62,
    allowLosslessPassthrough: false,
  },
};

export interface PixelCropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface ResizeResult {
  widthPx: number;
  heightPx: number;
  scale: number;
  downscaled: boolean;
}

export function normalizeRotationDeg(deg: number): 0 | 90 | 180 | 270 {
  const n = ((Math.round(deg / 90) * 90) % 360 + 360) % 360;
  if (n === 90 || n === 180 || n === 270) return n;
  return 0;
}

/**
 * Converts normalized crop inset percentages (0–45%) into exact source pixel coordinates.
 * Guarantees at least 1×1 px and never exceeds source image bounds.
 */
export function computeCropRectPixels(
  srcWidth: number,
  srcHeight: number,
  crop: CropInsets
): PixelCropRect {
  const safeW = Math.max(1, Math.round(srcWidth));
  const safeH = Math.max(1, Math.round(srcHeight));
  const c = clampCrop(crop);

  const sx = Math.min(safeW - 1, Math.max(0, Math.round((c.left / 100) * safeW)));
  const sy = Math.min(safeH - 1, Math.max(0, Math.round((c.top / 100) * safeH)));
  const rightPx = Math.round(((100 - c.right) / 100) * safeW);
  const bottomPx = Math.round(((100 - c.bottom) / 100) * safeH);

  const sw = Math.max(1, Math.min(safeW - sx, rightPx - sx));
  const sh = Math.max(1, Math.min(safeH - sy, bottomPx - sy));

  return { sx, sy, sw, sh };
}

/**
 * Computes final aspect-ratio-preserving output dimensions after applying user rotation
 * and capping the longest edge at `maxEdgePx`. Never upscales smaller images.
 */
export function computeOutputDimensions(
  cropWidth: number,
  cropHeight: number,
  rotationDeg: number,
  maxEdgePx: number
): ResizeResult {
  const rot = normalizeRotationDeg(rotationDeg);
  const rotatedW = rot === 90 || rot === 270 ? cropHeight : cropWidth;
  const rotatedH = rot === 90 || rot === 270 ? cropWidth : cropHeight;

  const safeW = Math.max(1, rotatedW);
  const safeH = Math.max(1, rotatedH);
  const longest = Math.max(safeW, safeH);

  if (maxEdgePx <= 0 || longest <= maxEdgePx) {
    return {
      widthPx: Math.round(safeW),
      heightPx: Math.round(safeH),
      scale: 1,
      downscaled: false,
    };
  }

  const scale = maxEdgePx / longest;
  return {
    widthPx: Math.max(1, Math.round(safeW * scale)),
    heightPx: Math.max(1, Math.round(safeH * scale)),
    scale,
    downscaled: true,
  };
}

/**
 * Returns intermediate step-down dimensions when shrinking a large image sharply
 * (scale factor > 2× per step) to preserve fine document text clarity and limit spikes.
 */
export function computeProgressiveSteps(
  srcWidth: number,
  srcHeight: number,
  targetWidth: number,
  targetHeight: number
): Array<{ widthPx: number; heightPx: number }> {
  const steps: Array<{ widthPx: number; heightPx: number }> = [];
  let curW = Math.max(1, Math.round(srcWidth));
  let curH = Math.max(1, Math.round(srcHeight));
  const endW = Math.max(1, Math.round(targetWidth));
  const endH = Math.max(1, Math.round(targetHeight));

  while (curW * 0.5 > endW * 1.1 && curH * 0.5 > endH * 1.1) {
    curW = Math.max(endW, Math.round(curW * 0.5));
    curH = Math.max(endH, Math.round(curH * 0.5));
    steps.push({ widthPx: curW, heightPx: curH });
  }

  steps.push({ widthPx: endW, heightPx: endH });
  return steps;
}

/**
 * Determines whether a JPEG can bypass canvas re-encoding safely and only strip
 * sensitive EXIF/GPS metadata while keeping ICC colour profiles and pixels untouched.
 */
export function canUseLosslessJpegPassthrough(input: {
  mimeType: SupportedImageMime;
  qualityPreset: QualityPresetId;
  exifOrientation: number;
  rotationDeg: number;
  crop: CropInsets;
  grayscale?: boolean;
  widthPx: number;
  heightPx: number;
  maxEdgePx?: number;
}): boolean {
  if (input.mimeType !== 'image/jpeg') return false;
  const profile = QUALITY_PROFILES[input.qualityPreset];
  if (!profile.allowLosslessPassthrough) return false;
  if (input.exifOrientation !== 1) return false;
  if (normalizeRotationDeg(input.rotationDeg) !== 0) return false;
  if (hasCropApplied(input.crop)) return false;
  if (input.grayscale) return false;
  const cap = input.maxEdgePx ?? profile.maxEdgePx;
  if (Math.max(input.widthPx, input.heightPx) > cap) return false;
  return true;
}

/**
 * Converts RGBA pixel buffer to ITU-R BT.709 grayscale in place, preserving alpha.
 */
export function applyGrayscaleToRgba(data: Uint8ClampedArray): void {
  for (let i = 0; i < data.length; i += 4) {
    const luma = Math.round(0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]);
    data[i] = luma;
    data[i + 1] = luma;
    data[i + 2] = luma;
  }
}

/**
 * Returns true if any pixel in an RGBA buffer has partial or full transparency (alpha < 255).
 */
export function hasAlphaTransparency(data: Uint8ClampedArray): boolean {
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 255) return true;
  }
  return false;
}
