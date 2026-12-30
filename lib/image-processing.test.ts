import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractJpegIccProfile,
  mapExifPixelCoord,
  sanitizeJpegMetadata,
  sanitizePngMetadata,
  sanitizeWebpMetadata,
} from './image-metadata.ts';
import {
  applyGrayscaleToRgba,
  canUseLosslessJpegPassthrough,
  computeCropRectPixels,
  computeOutputDimensions,
  computeProgressiveSteps,
  hasAlphaTransparency,
} from './image-transform.ts';
import { FULL_CROP } from './sheet.ts';

function buildTestJpeg(): Uint8Array {
  const parts: number[] = [0xff, 0xd8]; // SOI

  // APP0 JFIF
  const app0 = [0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x02, 0x01, 0x00, 0x48, 0x00, 0x48, 0x00, 0x00];
  parts.push(0xff, 0xe0, 0x00, app0.length + 2, ...app0);

  // APP1 Exif (simulated GPS string inside)
  const exifText = Array.from(new TextEncoder().encode('Exif\0\0II*\0GPS-LAT-19.0760'));
  parts.push(0xff, 0xe1, 0x00, exifText.length + 2, ...exifText);

  // APP1 XMP
  const xmp = Array.from(new TextEncoder().encode('http://ns.adobe.com/xap/1.0/\0<x:xmpmeta/>'));
  parts.push(0xff, 0xe1, 0x00, xmp.length + 2, ...xmp);

  // APP2 ICC_PROFILE (chunk 1 of 1)
  const iccData = [0xde, 0xad, 0xbe, 0xef, 0x01, 0x02];
  const iccPayload = [...Array.from(new TextEncoder().encode('ICC_PROFILE\0')), 1, 1, ...iccData];
  parts.push(0xff, 0xe2, 0x00, iccPayload.length + 2, ...iccPayload);

  // APP2 Non-ICC (should be dropped)
  const mpf = Array.from(new TextEncoder().encode('MPF\0fake'));
  parts.push(0xff, 0xe2, 0x00, mpf.length + 2, ...mpf);

  // APP13 IPTC (should be dropped)
  const iptc = Array.from(new TextEncoder().encode('Photoshop 3.0\0author'));
  parts.push(0xff, 0xed, 0x00, iptc.length + 2, ...iptc);

  // APP14 Adobe (should be preserved!)
  const adobe = [...Array.from(new TextEncoder().encode('Adobe')), 0x00, 0x64, 0x00, 0x00, 0x00, 0x00, 0x01];
  parts.push(0xff, 0xee, 0x00, adobe.length + 2, ...adobe);

  // COM comment (should be dropped)
  const com = Array.from(new TextEncoder().encode('Private note'));
  parts.push(0xff, 0xfe, 0x00, com.length + 2, ...com);

  // Minimal SOF0 + SOS + entropy bytes + EOI
  parts.push(0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x02, 0x00, 0x02, 0x01, 0x01, 0x11, 0x00);
  parts.push(0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0xaa, 0x55, 0xff, 0xd9);

  return new Uint8Array(parts);
}

function makePngChunk(type: string, data: number[]): number[] {
  const len = data.length;
  const out = [
    (len >>> 24) & 0xff,
    (len >>> 16) & 0xff,
    (len >>> 8) & 0xff,
    len & 0xff,
    ...Array.from(new TextEncoder().encode(type)),
    ...data,
    0x00, 0x00, 0x00, 0x00, // dummy CRC for structural test
  ];
  return out;
}

test('all 8 EXIF orientation values map corners accurately on a 4×2 bitmap', () => {
  // Top-left pixel (0,0) and top-right pixel (3,0) on raw 4×2 image:
  assert.deepEqual(mapExifPixelCoord(1, 4, 2, 0, 0), { x: 0, y: 0 });
  assert.deepEqual(mapExifPixelCoord(2, 4, 2, 0, 0), { x: 3, y: 0 }); // flip H
  assert.deepEqual(mapExifPixelCoord(3, 4, 2, 0, 0), { x: 3, y: 1 }); // rot 180
  assert.deepEqual(mapExifPixelCoord(4, 4, 2, 0, 0), { x: 0, y: 1 }); // flip V
  assert.deepEqual(mapExifPixelCoord(5, 4, 2, 3, 0), { x: 0, y: 3 }); // transpose
  assert.deepEqual(mapExifPixelCoord(6, 4, 2, 0, 0), { x: 1, y: 0 }); // rot 90 CW
  assert.deepEqual(mapExifPixelCoord(7, 4, 2, 0, 0), { x: 1, y: 3 }); // transverse
  assert.deepEqual(mapExifPixelCoord(8, 4, 2, 0, 0), { x: 0, y: 3 }); // rot 270 CW
});

test('sanitizeJpegMetadata strips EXIF/GPS/XMP/IPTC/COM/NonICC while preserving ICC, APP0, and APP14', () => {
  const input = buildTestJpeg();
  const res = sanitizeJpegMetadata(input);

  assert.equal(res.hadSensitiveMetadata, true);
  assert.deepEqual(res.removedSegments, [
    'APP1:Exif',
    'APP1:XMP',
    'APP2:NonICC',
    'APP13:IPTC',
    'COM',
  ]);
  assert.equal(res.preservedIccChunks, 1);
  assert.equal(res.preservedAdobeApp14, true);
  assert.equal(res.preservedJfifApp0, true);

  // Independently confirm zero sensitive markers remain
  const secondPass = sanitizeJpegMetadata(res.bytes);
  assert.equal(secondPass.hadSensitiveMetadata, false);
  assert.deepEqual(secondPass.removedSegments, []);

  // Independently verify ICC profile bytes survived intact
  assert.deepEqual(
    extractJpegIccProfile(res.bytes),
    new Uint8Array([0xde, 0xad, 0xbe, 0xef, 0x01, 0x02])
  );
  // Confirm GPS string is gone from raw output bytes
  assert.equal(new TextDecoder().decode(res.bytes).includes('GPS-LAT'), false);
});

test('sanitizePngMetadata removes eXIf/tEXt/iTXt/tIME while keeping iCCP and IHDR/IDAT/IEND', () => {
  const png = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ...makePngChunk('IHDR', [0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0]),
    ...makePngChunk('iCCP', [0x73, 0x52, 0x47, 0x42, 0x00, 0x00]),
    ...makePngChunk('eXIf', [0x49, 0x49, 0x2a, 0x00]),
    ...makePngChunk('tEXt', [0x41, 0x75, 0x74, 0x68, 0x6f, 0x72, 0x00, 0x58]),
    ...makePngChunk('tIME', [7, 234, 1, 1, 0, 0, 0]),
    ...makePngChunk('IDAT', [0x01, 0x02]),
    ...makePngChunk('IEND', []),
  ]);

  const res = sanitizePngMetadata(png);
  assert.deepEqual(res.removedChunks, ['eXIf', 'tEXt', 'tIME']);
  assert.equal(res.preservedIcc, true);
  assert.equal(sanitizePngMetadata(res.bytes).hadSensitiveMetadata, false);
});

test('sanitizeWebpMetadata removes EXIF/XMP chunks and clears VP8X flags while preserving ICCP', () => {
  const header = new Uint8Array(12);
  header.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  header.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP

  // VP8X flags: ICC (0x20) | EXIF (0x08) | XMP (0x04) = 0x2C
  const vp8x = [0x56, 0x50, 0x38, 0x58, 10, 0, 0, 0, 0x2c, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const iccp = [0x49, 0x43, 0x43, 0x50, 4, 0, 0, 0, 1, 2, 3, 4];
  const exif = [0x45, 0x58, 0x49, 0x46, 4, 0, 0, 0, 9, 9, 9, 9];
  const xmp = [0x58, 0x4d, 0x50, 0x20, 4, 0, 0, 0, 8, 8, 8, 8];

  const payload = new Uint8Array([...vp8x, ...iccp, ...exif, ...xmp]);
  const full = new Uint8Array(12 + payload.length);
  full.set(header, 0);
  full.set(payload, 12);
  const riffSize = payload.length + 4;
  full[4] = riffSize & 0xff;
  full[5] = (riffSize >>> 8) & 0xff;
  full[6] = (riffSize >>> 16) & 0xff;
  full[7] = (riffSize >>> 24) & 0xff;

  const res = sanitizeWebpMetadata(full);
  assert.deepEqual(res.removedChunks, ['EXIF', 'XMP']);
  assert.equal(res.preservedIcc, true);
  // VP8X flags at byte 20 (12 header + 8 chunk header): only ICC (0x20) should remain
  assert.equal(res.bytes[20], 0x20);
  assert.equal(sanitizeWebpMetadata(res.bytes).hadSensitiveMetadata, false);
});

test('crop coordinates, rotation output dimensions, progressive steps, and passthrough rules', () => {
  assert.deepEqual(
    computeCropRectPixels(1000, 2000, { top: 10, right: 20, bottom: 5, left: 10 }),
    { sx: 100, sy: 200, sw: 700, sh: 1700 }
  );

  // Landscape crop rotated 90° becomes portrait and preserves aspect ratio when capped at 1654 px
  const resized = computeOutputDimensions(4000, 2000, 90, 1654);
  assert.equal(resized.downscaled, true);
  assert.equal(resized.heightPx, 1654);
  assert.equal(resized.widthPx, 827);

  // Never upscales smaller image
  const noUpscale = computeOutputDimensions(800, 600, 0, 2480);
  assert.equal(noUpscale.downscaled, false);
  assert.deepEqual({ w: noUpscale.widthPx, h: noUpscale.heightPx }, { w: 800, h: 600 });

  // Progressive steps break large 8000×6000 → 1240×930 into smooth intermediate halvings
  const steps = computeProgressiveSteps(8000, 6000, 1240, 930);
  assert.ok(steps.length >= 3);
  assert.deepEqual(steps[steps.length - 1], { widthPx: 1240, heightPx: 930 });

  // Lossless passthrough allowed only for untouched High-quality JPEG under max edge
  assert.equal(
    canUseLosslessJpegPassthrough({
      mimeType: 'image/jpeg',
      qualityPreset: 'high',
      exifOrientation: 1,
      rotationDeg: 0,
      crop: FULL_CROP,
      widthPx: 1200,
      heightPx: 1600,
    }),
    true
  );
  assert.equal(
    canUseLosslessJpegPassthrough({
      mimeType: 'image/jpeg',
      qualityPreset: 'high',
      exifOrientation: 6,
      rotationDeg: 0,
      crop: FULL_CROP,
      widthPx: 1200,
      heightPx: 1600,
    }),
    false
  );
  assert.equal(
    canUseLosslessJpegPassthrough({
      mimeType: 'image/jpeg',
      qualityPreset: 'balanced',
      exifOrientation: 1,
      rotationDeg: 0,
      crop: FULL_CROP,
      widthPx: 1200,
      heightPx: 1600,
    }),
    false
  );
});

test('grayscale conversion preserves alpha and transparency detection catches alpha < 255', () => {
  const rgba = new Uint8ClampedArray([255, 0, 0, 128, 0, 255, 0, 255]);
  assert.equal(hasAlphaTransparency(rgba), true);
  applyGrayscaleToRgba(rgba);
  assert.equal(rgba[0], 54);
  assert.equal(rgba[1], 54);
  assert.equal(rgba[2], 54);
  assert.equal(rgba[3], 128);
  assert.equal(rgba[4], 182);
  assert.equal(rgba[7], 255);
  assert.equal(hasAlphaTransparency(new Uint8ClampedArray([10, 20, 30, 255])), false);
});
