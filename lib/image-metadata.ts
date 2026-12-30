/**
 * Pure binary image metadata parser & selective privacy sanitizer (Phase 1B).
 * Zero DOM dependencies — runs identically inside Node tests, Web Workers, and main thread.
 *
 * Guarantees:
 * - Handles all 8 EXIF orientation values explicitly.
 * - Strips privacy-sensitive metadata (EXIF/GPS, XMP, IPTC/Photoshop, COM, eXIf/tEXt/iTXt/zTXt/tIME).
 * - Preserves ICC colour profiles (JPEG APP2 ICC_PROFILE, PNG iCCP, WebP ICCP) and
 *   critical decoder segments (JPEG JFIF APP0, Adobe APP14, DQT/DHT/SOF/SOS, PNG cHRM/gAMA/sRGB/pHYs/tRNS).
 */

export interface ExifMatrixTransform {
  orientation: number;
  swapDimensions: boolean;
  /** 2D affine matrix parameters [a, b, c, d, e, f] normalized for (width, height) */
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

export interface SanitizedJpegResult {
  bytes: Uint8Array;
  removedSegments: string[];
  preservedIccChunks: number;
  preservedAdobeApp14: boolean;
  preservedJfifApp0: boolean;
  hadSensitiveMetadata: boolean;
}

export interface SanitizedPngResult {
  bytes: Uint8Array;
  removedChunks: string[];
  preservedIcc: boolean;
  hadSensitiveMetadata: boolean;
}

export interface SanitizedWebpResult {
  bytes: Uint8Array;
  removedChunks: string[];
  preservedIcc: boolean;
  hadSensitiveMetadata: boolean;
}

function readAscii(bytes: Uint8Array, start: number, length: number): string {
  let out = '';
  const end = Math.min(bytes.length, start + length);
  for (let i = start; i < end; i++) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

function startsWithAscii(bytes: Uint8Array, start: number, text: string): boolean {
  if (start + text.length > bytes.length) return false;
  for (let i = 0; i < text.length; i++) {
    if (bytes[start + i] !== text.charCodeAt(i)) return false;
  }
  return true;
}

function readU16BE(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] << 8) | bytes[offset + 1];
}

function readU32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>>
    0
  );
}

function readU32LE(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] |
      (bytes[offset + 1] << 8) |
      (bytes[offset + 2] << 16) |
      (bytes[offset + 3] << 24)) >>>
    0
  );
}

function writeU32LE(bytes: Uint8Array, offset: number, value: number): void {
  bytes[offset] = value & 0xff;
  bytes[offset + 1] = (value >>> 8) & 0xff;
  bytes[offset + 2] = (value >>> 16) & 0xff;
  bytes[offset + 3] = (value >>> 24) & 0xff;
}

function concatUint8Arrays(parts: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const p of parts) total += p.length;
  const out = new Uint8Array(total);
  let pos = 0;
  for (const p of parts) {
    out.set(p, pos);
    pos += p.length;
  }
  return out;
}

/**
 * Returns the exact 2D canvas transform matrix (setTransform(a, b, c, d, e, f))
 * to bake any of the 8 EXIF orientations into display-upright pixels.
 * `srcWidth` and `srcHeight` are the RAW (pre-orientation) bitmap dimensions.
 */
export function getExifCanvasTransform(
  orientation: number,
  srcWidth: number,
  srcHeight: number
): ExifMatrixTransform {
  const safe = orientation >= 1 && orientation <= 8 ? orientation : 1;
  switch (safe) {
    case 2: // Flip horizontal
      return { orientation: 2, swapDimensions: false, a: -1, b: 0, c: 0, d: 1, e: srcWidth, f: 0 };
    case 3: // Rotate 180°
      return { orientation: 3, swapDimensions: false, a: -1, b: 0, c: 0, d: -1, e: srcWidth, f: srcHeight };
    case 4: // Flip vertical
      return { orientation: 4, swapDimensions: false, a: 1, b: 0, c: 0, d: -1, e: 0, f: srcHeight };
    case 5: // Transpose (flip H + rotate 90° CW)
      return { orientation: 5, swapDimensions: true, a: 0, b: 1, c: 1, d: 0, e: 0, f: 0 };
    case 6: // Rotate 90° CW
      return { orientation: 6, swapDimensions: true, a: 0, b: 1, c: -1, d: 0, e: srcHeight, f: 0 };
    case 7: // Transverse (flip V + rotate 90° CW)
      return { orientation: 7, swapDimensions: true, a: 0, b: -1, c: -1, d: 0, e: srcHeight, f: srcWidth };
    case 8: // Rotate 270° CW (90° CCW)
      return { orientation: 8, swapDimensions: true, a: 0, b: -1, c: 1, d: 0, e: 0, f: srcWidth };
    case 1:
    default:
      return { orientation: 1, swapDimensions: false, a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  }
}

/**
 * Maps a single raw pixel coordinate (x, y) into display-oriented coordinates using the
 * exact transform matrix. Used for unit-testing all 8 EXIF orientations deterministically.
 */
export function mapExifPixelCoord(
  orientation: number,
  srcWidth: number,
  srcHeight: number,
  x: number,
  y: number
): { x: number; y: number } {
  const t = getExifCanvasTransform(orientation, srcWidth, srcHeight);
  // Adjust pixel-center convention for inverted axes inside discrete grid tests
  const cx = x + 0.5;
  const cy = y + 0.5;
  const nx = t.a * cx + t.c * cy + t.e;
  const ny = t.b * cx + t.d * cy + t.f;
  return { x: Math.floor(nx), y: Math.floor(ny) };
}

/**
 * Selectively strips privacy-sensitive JPEG metadata segments while preserving:
 * - APP0 (JFIF)
 * - APP2 ICC_PROFILE chunks
 * - APP14 (Adobe colour transform flag)
 * - All quantization, Huffman, frame, restart, scan, and entropy-coded pixel data verbatim.
 *
 * Strips:
 * - APP1 Exif (camera, timestamps, GPS, embedded thumbnail)
 * - APP1 XMP / Extended XMP
 * - APP2 non-ICC segments (MPF/FlashPix)
 * - APP12 Ducky / Picture info
 * - APP13 Photoshop / IPTC
 * - COM (comments)
 */
export function sanitizeJpegMetadata(bytes: Uint8Array): SanitizedJpegResult {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return {
      bytes,
      removedSegments: [],
      preservedIccChunks: 0,
      preservedAdobeApp14: false,
      preservedJfifApp0: false,
      hadSensitiveMetadata: false,
    };
  }

  const out: Uint8Array[] = [bytes.subarray(0, 2)]; // SOI
  const removedSegments: string[] = [];
  let preservedIccChunks = 0;
  let preservedAdobeApp14 = false;
  let preservedJfifApp0 = false;

  let offset = 2;
  while (offset < bytes.length) {
    if (bytes[offset] !== 0xff) {
      // Unexpected byte before SOS — keep remainder intact to avoid corrupting stream
      out.push(bytes.subarray(offset));
      break;
    }

    const markerStart = offset;
    while (offset < bytes.length && bytes[offset] === 0xff) {
      offset += 1;
    }
    if (offset >= bytes.length) {
      out.push(bytes.subarray(markerStart));
      break;
    }

    const marker = bytes[offset];
    offset += 1;

    // EOI or standalone markers without length
    if (marker === 0xd9) {
      out.push(bytes.subarray(markerStart, offset));
      break;
    }
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      out.push(bytes.subarray(markerStart, offset));
      continue;
    }

    // SOS: copy header + entire compressed entropy-coded stream verbatim
    if (marker === 0xda) {
      out.push(bytes.subarray(markerStart));
      break;
    }

    if (offset + 2 > bytes.length) {
      out.push(bytes.subarray(markerStart));
      break;
    }

    const length = readU16BE(bytes, offset);
    const segmentEnd = offset + length;
    if (length < 2 || segmentEnd > bytes.length) {
      out.push(bytes.subarray(markerStart));
      break;
    }

    const payloadStart = offset + 2;
    let shouldDrop = false;
    let dropReason = '';

    if (marker === 0xe0) {
      // APP0 JFIF — preserve for decoder compatibility & DPI
      preservedJfifApp0 = true;
    } else if (marker === 0xe1) {
      // APP1: strip Exif (including GPS) and XMP / Extended XMP
      if (startsWithAscii(bytes, payloadStart, 'Exif\0\0')) {
        shouldDrop = true;
        dropReason = 'APP1:Exif';
      } else if (startsWithAscii(bytes, payloadStart, 'http://ns.adobe.com/xap/1.0/\0')) {
        shouldDrop = true;
        dropReason = 'APP1:XMP';
      } else if (startsWithAscii(bytes, payloadStart, 'http://ns.adobe.com/xmp/extension/\0')) {
        shouldDrop = true;
        dropReason = 'APP1:ExtendedXMP';
      }
    } else if (marker === 0xe2) {
      // APP2: preserve ICC_PROFILE\0, strip other vendor/MPF payloads
      if (startsWithAscii(bytes, payloadStart, 'ICC_PROFILE\0')) {
        preservedIccChunks += 1;
      } else {
        shouldDrop = true;
        dropReason = 'APP2:NonICC';
      }
    } else if (marker === 0xec) {
      shouldDrop = true;
      dropReason = 'APP12:Ducky';
    } else if (marker === 0xed) {
      shouldDrop = true;
      dropReason = 'APP13:IPTC';
    } else if (marker === 0xee) {
      // APP14 Adobe colour-transform flag — critical for CMYK/RGB decoders
      if (startsWithAscii(bytes, payloadStart, 'Adobe')) {
        preservedAdobeApp14 = true;
      }
    } else if (marker === 0xfe) {
      shouldDrop = true;
      dropReason = 'COM';
    }

    if (shouldDrop) {
      removedSegments.push(dropReason);
    } else {
      out.push(bytes.subarray(markerStart, segmentEnd));
    }

    offset = segmentEnd;
  }

  const sanitized =
    removedSegments.length > 0 ? concatUint8Arrays(out) : bytes;

  return {
    bytes: sanitized,
    removedSegments,
    preservedIccChunks,
    preservedAdobeApp14,
    preservedJfifApp0,
    hadSensitiveMetadata: removedSegments.length > 0,
  };
}

/**
 * Inspects a JPEG buffer independently and returns any remaining sensitive segments.
 */
export function detectSensitiveJpegSegments(bytes: Uint8Array): string[] {
  const result = sanitizeJpegMetadata(bytes);
  return result.removedSegments;
}

/**
 * Extracts raw concatenated ICC profile payload from a JPEG's APP2 ICC_PROFILE chunks.
 * Returns null if no ICC profile is present.
 */
export function extractJpegIccProfile(bytes: Uint8Array): Uint8Array | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const chunks: Array<{ seq: number; data: Uint8Array }> = [];
  let offset = 2;

  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) break;
    while (offset < bytes.length && bytes[offset] === 0xff) offset += 1;
    if (offset >= bytes.length) break;
    const marker = bytes[offset];
    offset += 1;
    if (marker === 0xda || marker === 0xd9) break;
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) continue;
    if (offset + 2 > bytes.length) break;
    const length = readU16BE(bytes, offset);
    const segmentEnd = offset + length;
    if (length < 2 || segmentEnd > bytes.length) break;
    const payloadStart = offset + 2;

    if (
      marker === 0xe2 &&
      startsWithAscii(bytes, payloadStart, 'ICC_PROFILE\0') &&
      payloadStart + 14 <= segmentEnd
    ) {
      const seq = bytes[payloadStart + 12];
      chunks.push({ seq, data: bytes.subarray(payloadStart + 14, segmentEnd) });
    }
    offset = segmentEnd;
  }

  if (chunks.length === 0) return null;
  chunks.sort((a, b) => a.seq - b.seq);
  return concatUint8Arrays(chunks.map((c) => c.data));
}

const PNG_DROP_CHUNKS = new Set(['eXIf', 'tEXt', 'iTXt', 'zTXt', 'tIME']);

/**
 * Selectively strips sensitive/ancillary PNG metadata chunks (`eXIf`, `tEXt`, `iTXt`, `zTXt`, `tIME`)
 * while preserving `IHDR`, `PLTE`, `IDAT`, `IEND`, `tRNS`, `iCCP`, `cHRM`, `gAMA`, `sRGB`, `pHYs`.
 */
export function sanitizePngMetadata(bytes: Uint8Array): SanitizedPngResult {
  const isPng =
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;

  if (!isPng) {
    return { bytes, removedChunks: [], preservedIcc: false, hadSensitiveMetadata: false };
  }

  const out: Uint8Array[] = [bytes.subarray(0, 8)];
  const removedChunks: string[] = [];
  let preservedIcc = false;

  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length = readU32BE(bytes, offset);
    const chunkEnd = offset + 12 + length;
    if (chunkEnd > bytes.length) {
      out.push(bytes.subarray(offset));
      break;
    }
    const type = readAscii(bytes, offset + 4, 4);
    if (type === 'iCCP') preservedIcc = true;

    if (PNG_DROP_CHUNKS.has(type)) {
      removedChunks.push(type);
    } else {
      out.push(bytes.subarray(offset, chunkEnd));
    }

    offset = chunkEnd;
    if (type === 'IEND') break;
  }

  return {
    bytes: removedChunks.length > 0 ? concatUint8Arrays(out) : bytes,
    removedChunks,
    preservedIcc,
    hadSensitiveMetadata: removedChunks.length > 0,
  };
}

/**
 * Selectively strips `EXIF` and `XMP ` chunks from RIFF/WebP containers while preserving
 * `ICCP`, image chunks, alpha, and updating the RIFF file size & VP8X feature flags.
 */
export function sanitizeWebpMetadata(bytes: Uint8Array): SanitizedWebpResult {
  const isWebp =
    bytes.length >= 12 &&
    readAscii(bytes, 0, 4) === 'RIFF' &&
    readAscii(bytes, 8, 4) === 'WEBP';

  if (!isWebp) {
    return { bytes, removedChunks: [], preservedIcc: false, hadSensitiveMetadata: false };
  }

  const parts: Uint8Array[] = [];
  const removedChunks: string[] = [];
  let preservedIcc = false;
  let vp8xChunkRef: Uint8Array | null = null;

  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const type = readAscii(bytes, offset, 4);
    const chunkSize = readU32LE(bytes, offset + 4);
    const paddedSize = chunkSize + (chunkSize & 1);
    const chunkEnd = offset + 8 + paddedSize;
    if (chunkEnd > bytes.length) {
      parts.push(bytes.subarray(offset));
      break;
    }

    if (type === 'ICCP') preservedIcc = true;

    if (type === 'EXIF' || type === 'XMP ') {
      removedChunks.push(type.trim());
    } else {
      const copy = bytes.slice(offset, chunkEnd);
      if (type === 'VP8X') vp8xChunkRef = copy;
      parts.push(copy);
    }

    offset = chunkEnd;
  }

  if (removedChunks.length === 0) {
    return { bytes, removedChunks: [], preservedIcc, hadSensitiveMetadata: false };
  }

  // Clear EXIF (bit 3 = 0x08) and XMP (bit 2 = 0x04) flags in VP8X header while keeping ICC (0x20)
  if (vp8xChunkRef && vp8xChunkRef.length >= 12) {
    if (removedChunks.includes('EXIF')) vp8xChunkRef[8] &= ~0x08;
    if (removedChunks.includes('XMP')) vp8xChunkRef[8] &= ~0x04;
  }

  const payload = concatUint8Arrays(parts);
  const header = new Uint8Array(12);
  header.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  writeU32LE(header, 4, payload.length + 4); // bytes following size field including "WEBP"
  header.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP

  return {
    bytes: concatUint8Arrays([header, payload]),
    removedChunks,
    preservedIcc,
    hadSensitiveMetadata: true,
  };
}
