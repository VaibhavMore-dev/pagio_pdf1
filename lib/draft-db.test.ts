import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DRAFT_TTL_MS,
  isDraftExpired,
  isValidDraftMeta,
  isValidDraftPageRecord,
} from './draft-db.ts';
import { DEFAULT_PDF_SETTINGS, FULL_CROP } from './sheet.ts';

test('draft TTL equals exactly 24 hours and isDraftExpired handles boundaries', () => {
  assert.equal(DRAFT_TTL_MS, 24 * 60 * 60 * 1000);
  const now = 1_700_000_000_000;
  assert.equal(isDraftExpired(now + 1, now), false);
  assert.equal(isDraftExpired(now, now), true);
  assert.equal(isDraftExpired(now - 1, now), true);
  assert.equal(isDraftExpired(Number.NaN, now), true);
});

test('isValidDraftMeta accepts valid records and rejects corrupted metadata', () => {
  const valid = {
    version: 1,
    savedAtMs: Date.now(),
    expiresAtMs: Date.now() + DRAFT_TTL_MS,
    activeIndex: 0,
    settings: DEFAULT_PDF_SETTINGS,
    pageCount: 2,
    totalBytes: 250_000,
    pageIds: ['a', 'b'],
  };
  assert.equal(isValidDraftMeta(valid), true);

  assert.equal(isValidDraftMeta(null), false);
  assert.equal(isValidDraftMeta({ ...valid, version: 2 }), false);
  assert.equal(isValidDraftMeta({ ...valid, pageIds: 'not-an-array' }), false);
  assert.equal(isValidDraftMeta({ ...valid, pageIds: [''] }), false);
  assert.equal(isValidDraftMeta({ ...valid, pageCount: 0 }), false);
  assert.equal(isValidDraftMeta({ ...valid, settings: null }), false);
  assert.equal(isValidDraftMeta({ ...valid, expiresAtMs: 'bad' }), false);
});

test('isValidDraftPageRecord detects missing/empty blobs and malformed fields', () => {
  const blob = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' });
  const valid = {
    id: 'p1',
    order: 0,
    filename: 'doc.jpg',
    bytes: 3,
    widthPx: 100,
    heightPx: 100,
    mimeType: 'image/jpeg',
    exifOrientation: 1,
    alt: 'Doc',
    rotationDeg: 90,
    crop: FULL_CROP,
    blob,
    thumbBlob: null,
  };
  assert.equal(isValidDraftPageRecord(valid), true);
  assert.equal(isValidDraftPageRecord({ ...valid, blob: new Blob([]) }), false);
  assert.equal(isValidDraftPageRecord({ ...valid, blob: null }), false);
  assert.equal(isValidDraftPageRecord({ ...valid, bytes: 0 }), false);
  assert.equal(isValidDraftPageRecord({ ...valid, crop: null }), false);
  assert.equal(isValidDraftPageRecord({ ...valid, id: '' }), false);
});
