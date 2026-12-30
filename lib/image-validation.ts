import { SITE_CONFIG } from './site-config.ts';
import { formatBytesSI } from './sheet.ts';

export type SupportedImageMime = 'image/jpeg' | 'image/png' | 'image/webp';
export type DetectedImageFormat = SupportedImageMime | 'image/heic' | null;

export interface ImageHeaderInfo {
  widthPx: number;
  heightPx: number;
  /** EXIF orientation tag (1–8); defaults to 1 when absent. */
  exifOrientation: number;
}

export type ValidationErrorCode =
  | 'count_limit'
  | 'empty_file'
  | 'oversize_single'
  | 'oversize_total'
  | 'unsupported_heic'
  | 'unsupported_format'
  | 'format_mismatch'
  | 'pixel_limit'
  | 'corrupt_file';

export type ImageValidationResult =
  | {
      ok: true;
      mimeType: SupportedImageMime;
      widthPx: number | null;
      heightPx: number | null;
      exifOrientation: number;
    }
  | {
      ok: false;
      code: ValidationErrorCode;
      filename: string;
      message: string;
      fix: string;
    };

export interface ImageLimitsConfig {
  maxImages: number;
  maxSingleFileBytes: number;
  maxTotalBytes: number;
  provisionalMaxDecodedPixels: number;
  maxSingleDimensionPx: number;
}

const HEIF_BRANDS = new Set([
  'heic',
  'heix',
  'hevc',
  'hevx',
  'heim',
  'heis',
  'hevm',
  'hevs',
  'mif1',
  'msf1',
]);

const EXTENSION_TO_MIME: Record<string, SupportedImageMime> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.jpe': 'image/jpeg',
  '.jfif': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

const HEIC_EXTENSIONS = new Set(['.heic', '.heif']);

function readAscii(bytes: Uint8Array, start: number, length: number): string {
  let out = '';
  const end = Math.min(bytes.length, start + length);
  for (let i = start; i < end; i++) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

function readU16BE(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] << 8) | bytes[offset + 1];
}

function readU16LE(bytes: Uint8Array, offset: number): number {
  return bytes[offset] | (bytes[offset + 1] << 8);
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

/**
 * Extracts lowercase file extension including the leading dot (e.g. ".jpg").
 */
export function getFileExtension(filename: string): string {
  const dot = filename.lastIndexOf('.');
  if (dot <= 0 || dot === filename.length - 1) return '';
  return filename.slice(dot).toLowerCase();
}

/**
 * Detects image format strictly from magic-byte signatures.
 * Identifies HEIC/HEIF containers separately so users receive actionable guidance.
 */
export function detectImageFormatBySignature(bytes: Uint8Array): DetectedImageFormat {
  if (bytes.length < 3) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: RIFF????WEBP
  if (
    bytes.length >= 12 &&
    readAscii(bytes, 0, 4) === 'RIFF' &&
    readAscii(bytes, 8, 4) === 'WEBP'
  ) {
    return 'image/webp';
  }

  // ISO BMFF HEIC/HEIF: ????ftyp<brand>
  if (bytes.length >= 12 && readAscii(bytes, 4, 4) === 'ftyp') {
    const majorBrand = readAscii(bytes, 8, 4).toLowerCase();
    if (HEIF_BRANDS.has(majorBrand)) {
      return 'image/heic';
    }
    // Check compatible brands (up to first 40 bytes)
    const boxSize = Math.min(bytes.length, readU32BE(bytes, 0) || bytes.length, 64);
    for (let pos = 16; pos + 4 <= boxSize; pos += 4) {
      if (HEIF_BRANDS.has(readAscii(bytes, pos, 4).toLowerCase())) {
        return 'image/heic';
      }
    }
  }

  return null;
}

function parseExifOrientation(segment: Uint8Array): number {
  // Expect "Exif\0\0" header
  if (segment.length < 14 || readAscii(segment, 0, 6) !== 'Exif\0\0') return 1;
  const tiffStart = 6;
  const byteOrder = readAscii(segment, tiffStart, 2);
  const isLE = byteOrder === 'II';
  if (!isLE && byteOrder !== 'MM') return 1;

  const u16 = (off: number) =>
    isLE ? readU16LE(segment, off) : readU16BE(segment, off);
  const u32 = (off: number) =>
    isLE ? readU32LE(segment, off) : readU32BE(segment, off);

  if (u16(tiffStart + 2) !== 42) return 1;
  const ifd0Offset = u32(tiffStart + 4);
  const ifdStart = tiffStart + ifd0Offset;
  if (ifdStart + 2 > segment.length) return 1;

  const entries = u16(ifdStart);
  for (let i = 0; i < entries; i++) {
    const entryOffset = ifdStart + 2 + i * 12;
    if (entryOffset + 12 > segment.length) break;
    const tag = u16(entryOffset);
    if (tag === 0x0112) {
      const val = u16(entryOffset + 8);
      return val >= 1 && val <= 8 ? val : 1;
    }
  }
  return 1;
}

function parsePngDimensions(bytes: Uint8Array): ImageHeaderInfo | null {
  if (bytes.length < 24) return null;
  if (readAscii(bytes, 12, 4) !== 'IHDR') return null;
  const widthPx = readU32BE(bytes, 16);
  const heightPx = readU32BE(bytes, 20);
  if (widthPx === 0 || heightPx === 0) return null;
  return { widthPx, heightPx, exifOrientation: 1 };
}

function parseJpegHeader(bytes: Uint8Array): ImageHeaderInfo | null {
  let offset = 2; // skip FF D8
  let exifOrientation = 1;
  let widthPx: number | null = null;
  let heightPx: number | null = null;

  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    // Skip fill FF bytes
    while (offset < bytes.length && bytes[offset] === 0xff) {
      offset += 1;
    }
    if (offset >= bytes.length) break;
    const marker = bytes[offset];
    offset += 1;

    // Standalone markers without length
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      continue;
    }
    // Start of scan — image headers ended
    if (marker === 0xda) break;

    if (offset + 2 > bytes.length) break;
    const length = readU16BE(bytes, offset);
    if (length < 2 || offset + length > bytes.length) break;

    const payloadStart = offset + 2;

    // APP1 EXIF Orientation
    if (marker === 0xe1 && exifOrientation === 1) {
      exifOrientation = parseExifOrientation(bytes.subarray(payloadStart, offset + length));
    }

    // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15 (exclude DHT C4, JPG C8, DAC CC)
    const isSof =
      marker >= 0xc0 &&
      marker <= 0xcf &&
      marker !== 0xc4 &&
      marker !== 0xc8 &&
      marker !== 0xcc;

    if (isSof && payloadStart + 5 <= bytes.length) {
      heightPx = readU16BE(bytes, payloadStart + 1);
      widthPx = readU16BE(bytes, payloadStart + 3);
      break;
    }

    offset += length;
  }

  if (!widthPx || !heightPx) return null;
  return { widthPx, heightPx, exifOrientation };
}

function parseWebpDimensions(bytes: Uint8Array): ImageHeaderInfo | null {
  if (bytes.length < 30) return null;
  const chunk = readAscii(bytes, 12, 4);

  // Extended VP8X format
  if (chunk === 'VP8X' && bytes.length >= 30) {
    const widthPx = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
    const heightPx = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
    if (widthPx > 0 && heightPx > 0) {
      return { widthPx, heightPx, exifOrientation: 1 };
    }
  }

  // Lossless VP8L format
  if (chunk === 'VP8L' && bytes.length >= 25 && bytes[20] === 0x2f) {
    const b1 = bytes[21];
    const b2 = bytes[22];
    const b3 = bytes[23];
    const b4 = bytes[24];
    const widthPx = 1 + (b1 | ((b2 & 0x3f) << 8));
    const heightPx = 1 + (((b2 >> 6) & 0x03) | (b3 << 2) | ((b4 & 0x0f) << 10));
    if (widthPx > 0 && heightPx > 0) {
      return { widthPx, heightPx, exifOrientation: 1 };
    }
  }

  // Lossy VP8 format (keyframe start code 9D 01 2A at offset 23..25)
  if (
    chunk === 'VP8 ' &&
    bytes.length >= 30 &&
    bytes[23] === 0x9d &&
    bytes[24] === 0x01 &&
    bytes[25] === 0x2a
  ) {
    const widthPx = readU16LE(bytes, 26) & 0x3fff;
    const heightPx = readU16LE(bytes, 28) & 0x3fff;
    if (widthPx > 0 && heightPx > 0) {
      return { widthPx, heightPx, exifOrientation: 1 };
    }
  }

  return null;
}

/**
 * Reads image dimensions and EXIF orientation directly from file header bytes
 * BEFORE decoding full pixel buffers into memory.
 */
export function parseImageHeader(
  bytes: Uint8Array,
  mime: SupportedImageMime
): ImageHeaderInfo | null {
  if (mime === 'image/png') return parsePngDimensions(bytes);
  if (mime === 'image/jpeg') return parseJpegHeader(bytes);
  if (mime === 'image/webp') return parseWebpDimensions(bytes);
  return null;
}

/**
 * Returns display-oriented width/height for EXIF orientations 5–8 (rotated 90°/270°).
 */
export function orientDimensions(
  widthPx: number,
  heightPx: number,
  exifOrientation: number
): { widthPx: number; heightPx: number } {
  if (exifOrientation >= 5 && exifOrientation <= 8) {
    return { widthPx: heightPx, heightPx: widthPx };
  }
  return { widthPx, heightPx };
}

/**
 * Validates one candidate image file before full decoding.
 * Checks count limit, empty file, decimal-SI single & total byte limits,
 * magic-byte file signature, extension/MIME consistency, and provisional pixel limits.
 */
export function validateImageCandidate(input: {
  name: string;
  type: string;
  size: number;
  headerBytes: Uint8Array;
  existingCount: number;
  existingTotalBytes: number;
  limits?: ImageLimitsConfig;
}): ImageValidationResult {
  const limits = input.limits ?? SITE_CONFIG.limits;
  const filename = input.name || 'image';
  const ext = getFileExtension(filename);
  const declaredMime = input.type.trim().toLowerCase();

  if (input.existingCount >= limits.maxImages) {
    return {
      ok: false,
      code: 'count_limit',
      filename,
      message: `${filename} was skipped because this batch already has ${limits.maxImages} images.`,
      fix: `Remove a page first or build this PDF before adding more photos.`,
    };
  }

  if (input.size <= 0) {
    return {
      ok: false,
      code: 'empty_file',
      filename,
      message: `${filename} is empty (0 bytes).`,
      fix: `Save or download the photo again, then select it.`,
    };
  }

  if (input.size > limits.maxSingleFileBytes) {
    return {
      ok: false,
      code: 'oversize_single',
      filename,
      message: `${filename} is too large (${formatBytesSI(input.size)}). The single-image limit is ${formatBytesSI(limits.maxSingleFileBytes)}.`,
      fix: `Save a smaller copy or screenshot of the document, then add it again.`,
    };
  }

  if (input.existingTotalBytes + input.size > limits.maxTotalBytes) {
    return {
      ok: false,
      code: 'oversize_total',
      filename,
      message: `${filename} exceeds the ${formatBytesSI(limits.maxTotalBytes)} total batch limit.`,
      fix: `Remove a larger page or split the images into two PDFs.`,
    };
  }

  const detected = detectImageFormatBySignature(input.headerBytes);

  if (detected === 'image/heic' || HEIC_EXTENSIONS.has(ext) || declaredMime === 'image/heic' || declaredMime === 'image/heif') {
    return {
      ok: false,
      code: 'unsupported_heic',
      filename,
      message: `${filename} is HEIC/HEIF, which is not yet supported in this browser tool.`,
      fix: `Export or save the photo as JPEG, PNG or WebP on your phone, then add it again.`,
    };
  }

  if (!detected) {
    return {
      ok: false,
      code: 'unsupported_format',
      filename,
      message: `${filename} is not a valid JPEG, PNG or WebP image.`,
      fix: `Select a photo saved in JPEG, PNG or WebP format.`,
    };
  }

  // Extension consistency check (only when a file extension exists)
  if (ext) {
    const extMime = EXTENSION_TO_MIME[ext];
    if (!extMime || extMime !== detected) {
      return {
        ok: false,
        code: 'format_mismatch',
        filename,
        message: `${filename} has an extension that does not match its actual image content.`,
        fix: `Re-save the photo in its true format (JPEG, PNG or WebP) and add it again.`,
      };
    }
  }

  // MIME consistency check (allow empty MIME because some Android content providers omit it)
  if (declaredMime) {
    const normalizedDeclared = declaredMime === 'image/jpg' ? 'image/jpeg' : declaredMime;
    if (normalizedDeclared !== detected) {
      return {
        ok: false,
        code: 'format_mismatch',
        filename,
        message: `${filename} reports type "${declaredMime}" instead of its detected format.`,
        fix: `Re-save the photo as JPEG, PNG or WebP and try again.`,
      };
    }
  }

  const header = parseImageHeader(input.headerBytes, detected);
  let widthPx: number | null = null;
  let heightPx: number | null = null;
  let exifOrientation = 1;

  if (header) {
    exifOrientation = header.exifOrientation;
    const oriented = orientDimensions(header.widthPx, header.heightPx, exifOrientation);
    widthPx = oriented.widthPx;
    heightPx = oriented.heightPx;

    const totalPixels = widthPx * heightPx;
    if (
      widthPx > limits.maxSingleDimensionPx ||
      heightPx > limits.maxSingleDimensionPx ||
      totalPixels > limits.provisionalMaxDecodedPixels
    ) {
      const mp = (totalPixels / 1_000_000).toFixed(1);
      const maxMp = (limits.provisionalMaxDecodedPixels / 1_000_000).toFixed(0);
      return {
        ok: false,
        code: 'pixel_limit',
        filename,
        message: `${filename} (${widthPx} × ${heightPx} px, ${mp}\u00A0MP) exceeds the provisional ${maxMp}\u00A0MP safety limit.`,
        fix: `Resize or crop the photo before adding it to avoid running out of browser memory.`,
      };
    }
  }

  return {
    ok: true,
    mimeType: detected,
    widthPx,
    heightPx,
    exifOrientation,
  };
}
