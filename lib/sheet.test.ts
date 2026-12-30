import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cropPresetToInsets,
  DEFAULT_PDF_SETTINGS,
  effectiveCropPixels,
  formatBytesSI,
  formatSettingsSummary,
  hasCropApplied,
  moveItem,
  normalizePdfFilename,
  PAGE_SIZES,
  resolveSheetGeometry,
  rotateClockwise,
} from './sheet';

test('A4 portrait dimensions and margin percentages match print spec', () => {
  const sheet = resolveSheetGeometry('a4', 'portrait', 'normal');
  assert.equal(sheet.widthMm, 210);
  assert.equal(sheet.heightMm, 297);
  assert.equal(sheet.dimensionLabel, '210 × 297 mm');
  assert.equal(sheet.resolvedOrientation, 'portrait');
  assert.ok(Math.abs(sheet.marginLeftPct - (12 / 210) * 100) < 0.001);
  assert.ok(Math.abs(sheet.marginTopPct - (12 / 297) * 100) < 0.001);
  assert.equal(PAGE_SIZES.a4.widthPt, 595.28);
  assert.equal(PAGE_SIZES.a4.heightPt, 841.89);
});

test('Auto orientation follows landscape photo aspect ratio', () => {
  const landscape = resolveSheetGeometry('a4', 'auto', 'small', 1200 / 896);
  assert.equal(landscape.resolvedOrientation, 'landscape');
  assert.equal(landscape.dimensionLabel, '297 × 210 mm');

  const portrait = resolveSheetGeometry('a4', 'auto', 'small', 896 / 1200);
  assert.equal(portrait.resolvedOrientation, 'portrait');
  assert.equal(portrait.dimensionLabel, '210 × 297 mm');
});

test('US Letter preserves decimal mm label', () => {
  const letter = resolveSheetGeometry('letter', 'portrait', 'none');
  assert.equal(letter.dimensionLabel, '215.9 × 279.4 mm');
  assert.equal(letter.marginLeftPct, 0);
});

test('formatBytesSI uses decimal SI (1 KB = 1,000 B, 1 MB = 1,000,000 B)', () => {
  assert.equal(formatBytesSI(863_380), '863 KB');
  assert.equal(formatBytesSI(200_000), '200 KB');
  assert.equal(formatBytesSI(1_000_000), '1.00 MB');
  assert.equal(formatBytesSI(15_000_000), '15.0 MB');
  assert.equal(formatBytesSI(950), '950 B');
});

test('rotateClockwise wraps cleanly at 360 degrees', () => {
  assert.equal(rotateClockwise(0), 90);
  assert.equal(rotateClockwise(90), 180);
  assert.equal(rotateClockwise(180), 270);
  assert.equal(rotateClockwise(270), 0);
  assert.equal(rotateClockwise(-90), 0);
});

test('moveItem reorders pages immutably and ignores out-of-bounds indices', () => {
  const original = ['a', 'b', 'c'];
  assert.deepEqual(moveItem(original, 0, 2), ['b', 'c', 'a']);
  assert.deepEqual(moveItem(original, 2, 0), ['c', 'a', 'b']);
  assert.deepEqual(moveItem(original, -1, 1), ['a', 'b', 'c']);
  assert.deepEqual(original, ['a', 'b', 'c']);
});

test('crop helpers compute insets and resulting pixel dimensions', () => {
  const full = cropPresetToInsets('full', 896, 1200);
  assert.equal(hasCropApplied(full), false);

  const square = cropPresetToInsets('1:1', 896, 1200);
  assert.equal(square.left, 0);
  assert.equal(square.right, 0);
  assert.ok(square.top > 0 && square.bottom === square.top);

  const px = effectiveCropPixels(1000, 1000, { top: 10, right: 10, bottom: 10, left: 10 });
  assert.deepEqual(px, { widthPx: 800, heightPx: 800 });
});

test('formatSettingsSummary prefers target limit when active', () => {
  assert.equal(formatSettingsSummary(DEFAULT_PDF_SETTINGS), 'A4, Fit, Balanced');
  assert.equal(
    formatSettingsSummary({ ...DEFAULT_PDF_SETTINGS, targetSize: '200kb' }),
    'A4, Fit, under 200 KB'
  );
});

test('normalizePdfFilename sanitizes characters and guarantees .pdf extension', () => {
  assert.equal(normalizePdfFilename('Physics Notes 2026'), 'Physics-Notes-2026.pdf');
  assert.equal(normalizePdfFilename('report/final?.pdf'), 'report-final-.pdf'.replace('-.pdf', '.pdf'));
  assert.equal(normalizePdfFilename('   '), 'pagio-documents.pdf');
});
