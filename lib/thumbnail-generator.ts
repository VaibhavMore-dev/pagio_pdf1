/**
 * Sequential client-side thumbnail generator for Phase 1A.
 * Decodes strictly one image at a time, downsamples early to a compact edge,
 * flattens transparency onto white, and promptly releases decoded bitmaps.
 */

export interface ThumbnailResult {
  ok: true;
  widthPx: number;
  heightPx: number;
  thumbBlob: Blob;
}

export interface ThumbnailError {
  ok: false;
  reason: string;
}

const MAX_THUMB_EDGE_PX = 240;
const THUMB_JPEG_QUALITY = 0.78;

function computeScaledSize(width: number, height: number, maxEdge: number): { w: number; h: number } {
  const longest = Math.max(width, height);
  if (longest <= maxEdge) return { w: Math.max(1, width), h: Math.max(1, height) };
  const scale = maxEdge / longest;
  return {
    w: Math.max(1, Math.round(width * scale)),
    h: Math.max(1, Math.round(height * scale)),
  };
}

function canvasToJpegBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Canvas failed to encode thumbnail blob.'));
        }
      },
      'image/jpeg',
      THUMB_JPEG_QUALITY
    );
  });
}

async function decodeWithImageElement(blob: Blob): Promise<{
  width: number;
  height: number;
  drawTo: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.decoding = 'async';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Browser could not decode image element.'));
      el.src = url;
    });
    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      drawTo: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      cleanup: () => URL.revokeObjectURL(url),
    };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

/**
 * Generates a single downsampled JPEG thumbnail from an image Blob.
 * Uses createImageBitmap({ imageOrientation: 'from-image' }) when available,
 * with fallback to HTMLImageElement. Releases bitmap and canvas backing memory immediately.
 */
export async function generateThumbnail(blob: Blob): Promise<ThumbnailResult | ThumbnailError> {
  const canvas = document.createElement('canvas');
  let closeSource: (() => void) | null = null;

  try {
    let sourceWidth = 0;
    let sourceHeight = 0;
    let drawSource: ((ctx: CanvasRenderingContext2D, w: number, h: number) => void) | null = null;

    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
        sourceWidth = bitmap.width;
        sourceHeight = bitmap.height;
        drawSource = (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h);
        closeSource = () => bitmap.close();
      } catch {
        // Fallback for browsers rejecting options or specific codecs
        const fallback = await decodeWithImageElement(blob);
        sourceWidth = fallback.width;
        sourceHeight = fallback.height;
        drawSource = fallback.drawTo;
        closeSource = fallback.cleanup;
      }
    } else {
      const fallback = await decodeWithImageElement(blob);
      sourceWidth = fallback.width;
      sourceHeight = fallback.height;
      drawSource = fallback.drawTo;
      closeSource = fallback.cleanup;
    }

    if (sourceWidth <= 0 || sourceHeight <= 0 || !drawSource) {
      return { ok: false, reason: 'Decoded image reported empty dimensions.' };
    }

    const { w, h } = computeScaledSize(sourceWidth, sourceHeight, MAX_THUMB_EDGE_PX);
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { ok: false, reason: '2D canvas context unavailable.' };
    }

    // Flatten PNG/WebP transparency onto crisp white paper
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    drawSource(ctx, w, h);

    // Release bitmap memory as soon as pixels are drawn to the tiny thumbnail canvas
    if (closeSource) {
      closeSource();
      closeSource = null;
    }

    const thumbBlob = await canvasToJpegBlob(canvas);
    return {
      ok: true,
      widthPx: sourceWidth,
      heightPx: sourceHeight,
      thumbBlob,
    };
  } catch {
    return { ok: false, reason: 'This file appears damaged or unreadable.' };
  } finally {
    if (closeSource) {
      closeSource();
    }
    canvas.width = 0;
    canvas.height = 0;
  }
}

/**
 * Reads up to the first 64 KB of a File for magic-byte signature and header dimension inspection
 * without loading large files completely into memory.
 */
export async function readFileHeaderBytes(file: File, maxBytes = 65_536): Promise<Uint8Array> {
  const slice = file.slice(0, Math.min(file.size, maxBytes));
  const buffer = await slice.arrayBuffer();
  return new Uint8Array(buffer);
}
