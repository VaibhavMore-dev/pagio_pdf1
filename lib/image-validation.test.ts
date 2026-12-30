import assert from 'node:assert/strict';
import test from 'node:test';
import {
  detectImageFormatBySignature,
  orientDimensions,
  parseImageHeader,
  validateImageCandidate,
} from './image-validation.ts';

function makePngBytes(width: number, height: number): Uint8Array {
  const buf = new Uint8Array(24);
  // PNG signature
  buf.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  // IHDR length = 13
  buf.set([0x00, 0x00, 0x00, 0x0d], 8);
  // "IHDR"
  buf.set([0x49, 0x48, 0x44, 0x52], 12);
  // width BE
  buf[16] = (width >>> 24) & 0xff;
  buf[17] = (width >>> 16) & 0xff;
  buf[18] = (width >>> 8) & 0xff;
  buf[19] = width & 0xff;
  // height BE
  buf[20] = (height >>> 24) & 0xff;
  buf[21] = (height >>> 16) & 0xff;
  buf[22] = (height >>> 8) & 0xff;
  buf[23] = height & 0xff;
  return buf;
}

function makeJpegBytes(width: number, height: number, exifOrientation?: number): Uint8Array {
  const chunks: number[] = [0xff, 0xd8]; // SOI

  if (exifOrientation) {
    // Minimal APP1 Exif header (little-endian TIFF with 1 IFD0 tag: 0x0112 Orientation)
    const app1Payload = [
      0x45, 0x78, 0x69, 0x66, 0x00, 0x00, // "Exif\0\0"
      0x49, 0x49, // "II" little-endian
      0x2a, 0x00, // 42
      0x08, 0x00, 0x00, 0x00, // IFD0 offset = 8
      0x01, 0x00, // 1 entry
      0x12, 0x01, // tag 0x0112
      0x03, 0x00, // SHORT
      0x01, 0x00, 0x00, 0x00, // count 1
      exifOrientation & 0xff, 0x00, 0x00, 0x00, // value
      0x00, 0x00, 0x00, 0x00, // next IFD = 0
    ];
    const len = app1Payload.length + 2;
    chunks.push(0xff, 0xe1, (len >>> 8) & 0xff, len & 0xff, ...app1Payload);
  }

  // Minimal SOF0 segment
  const sof = [
    0x08, // precision
    (height >>> 8) & 0xff, height & 0xff,
    (width >>> 8) & 0xff, width & 0xff,
    0x03, // components
    0x01, 0x11, 0x00,
    0x02, 0x11, 0x00,
    0x03, 0x11, 0x00,
  ];
  const sofLen = sof.length + 2;
  chunks.push(0xff, 0xc0, (sofLen >>> 8) & 0xff, sofLen & 0xff, ...sof);
  chunks.push(0xff, 0xda, 0x00, 0x02); // SOS marker

  return new Uint8Array(chunks);
}

function makeWebpVp8xBytes(width: number, height: number): Uint8Array {
  const buf = new Uint8Array(30);
  buf.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  buf.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP
  buf.set([0x56, 0x50, 0x38, 0x58], 12); // VP8X
  const w = width - 1;
  const h = height - 1;
  buf[24] = w & 0xff;
  buf[25] = (w >>> 8) & 0xff;
  buf[26] = (w >>> 16) & 0xff;
  buf[27] = h & 0xff;
  buf[28] = (h >>> 8) & 0xff;
  buf[29] = (h >>> 16) & 0xff;
  return buf;
}

function makeHeicBytes(): Uint8Array {
  const buf = new Uint8Array(24);
  buf.set([0x00, 0x00, 0x00, 0x18], 0);
  buf.set([0x66, 0x74, 0x79, 0x70], 4); // ftyp
  buf.set([0x68, 0x65, 0x69, 0x63], 8); // heic
  return buf;
}

test('detectImageFormatBySignature identifies JPEG, PNG, WebP, HEIC and rejects random text', () => {
  assert.equal(detectImageFormatBySignature(makeJpegBytes(800, 600)), 'image/jpeg');
  assert.equal(detectImageFormatBySignature(makePngBytes(800, 600)), 'image/png');
  assert.equal(detectImageFormatBySignature(makeWebpVp8xBytes(1024, 768)), 'image/webp');
  assert.equal(detectImageFormatBySignature(makeHeicBytes()), 'image/heic');
  assert.equal(detectImageFormatBySignature(new TextEncoder().encode('hello world')), null);
});

test('parseImageHeader reads PNG, WebP VP8X, and JPEG dimensions plus EXIF orientation', () => {
  assert.deepEqual(parseImageHeader(makePngBytes(1200, 1600), 'image/png'), {
    widthPx: 1200,
    heightPx: 1600,
    exifOrientation: 1,
  });
  assert.deepEqual(parseImageHeader(makeWebpVp8xBytes(1920, 1080), 'image/webp'), {
    widthPx: 1920,
    heightPx: 1080,
    exifOrientation: 1,
  });
  const jpeg = parseImageHeader(makeJpegBytes(4000, 3000, 6), 'image/jpeg');
  assert.deepEqual(jpeg, { widthPx: 4000, heightPx: 3000, exifOrientation: 6 });
  assert.deepEqual(orientDimensions(4000, 3000, 6), { widthPx: 3000, heightPx: 4000 });
});

test('validateImageCandidate accepts valid JPEG even with empty MIME from Android content providers', () => {
  const result = validateImageCandidate({
    name: 'scan-page.jpg',
    type: '',
    size: 420_000,
    headerBytes: makeJpegBytes(1200, 1600, 6),
    existingCount: 0,
    existingTotalBytes: 0,
  });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.mimeType, 'image/jpeg');
    assert.equal(result.widthPx, 1600);
    assert.equal(result.heightPx, 1200);
    assert.equal(result.exifOrientation, 6);
  }
});

test('validateImageCandidate rejects HEIC, mismatched extensions, and oversized files', () => {
  const heic = validateImageCandidate({
    name: 'receipt.heic',
    type: 'image/heic',
    size: 500_000,
    headerBytes: makeHeicBytes(),
    existingCount: 0,
    existingTotalBytes: 0,
  });
  assert.equal(heic.ok, false);
  if (!heic.ok) assert.equal(heic.code, 'unsupported_heic');

  const disguised = validateImageCandidate({
    name: 'fake.jpg',
    type: 'image/jpeg',
    size: 50_000,
    headerBytes: makePngBytes(100, 100),
    existingCount: 0,
    existingTotalBytes: 0,
  });
  assert.equal(disguised.ok, false);
  if (!disguised.ok) assert.equal(disguised.code, 'format_mismatch');

  const oversize = validateImageCandidate({
    name: 'huge.png',
    type: 'image/png',
    size: 16_000_000,
    headerBytes: makePngBytes(2000, 2000),
    existingCount: 0,
    existingTotalBytes: 0,
  });
  assert.equal(oversize.ok, false);
  if (!oversize.ok) assert.equal(oversize.code, 'oversize_single');
});

test('validateImageCandidate enforces count limit, total batch byte limit, and provisional pixel limit', () => {
  const count = validateImageCandidate({
    name: 'extra.png',
    type: 'image/png',
    size: 100_000,
    headerBytes: makePngBytes(100, 100),
    existingCount: 25,
    existingTotalBytes: 2_000_000,
  });
  assert.equal(count.ok, false);
  if (!count.ok) assert.equal(count.code, 'count_limit');

  const total = validateImageCandidate({
    name: 'batch-overflow.png',
    type: 'image/png',
    size: 10_000_000,
    headerBytes: makePngBytes(1000, 1000),
    existingCount: 10,
    existingTotalBytes: 68_000_000,
  });
  assert.equal(total.ok, false);
  if (!total.ok) assert.equal(total.code, 'oversize_total');

  const pixels = validateImageCandidate({
    name: 'ultra.png',
    type: 'image/png',
    size: 2_000_000,
    headerBytes: makePngBytes(8000, 6000), // 48 MP > 36 MP provisional limit
    existingCount: 0,
    existingTotalBytes: 0,
  });
  assert.equal(pixels.ok, false);
  if (!pixels.ok) assert.equal(pixels.code, 'pixel_limit');
});
