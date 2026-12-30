import assert from 'node:assert/strict';
import test from 'node:test';
import { PDFDocument } from '@cantoo/pdf-lib';
import {
  classifyCompressionStatus,
  computeAdjustedQuality,
  computeImagePlacementRect,
  computePageByteBudgets,
  dpiToMaxEdgePx,
  estimateImageComplexity,
  formatPageNumberLabel,
  getCompressionRecommendation,
  mmToPt,
  QUALITY_FLOOR,
  resolvePageDimensionsPt,
} from './pdf-layout.ts';
import { buildPdfFromPreparedImages } from './pdf-builder.ts';
import {
  DEFAULT_PDF_SETTINGS,
  formatSettingsSummary,
  normalizePdfFilename,
  resolveTargetBytes,
} from './sheet.ts';

// Minimal valid 1x1 JPEG (sRGB baseline)
const TINY_JPEG = new Uint8Array([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01,
  0x01, 0x00, 0x48, 0x00, 0x48, 0x00, 0x00, 0xff, 0xdb, 0x00, 0x43, 0x00, 0x08,
  0x06, 0x06, 0x07, 0x06, 0x05, 0x08, 0x07, 0x07, 0x07, 0x09, 0x09, 0x08, 0x0a,
  0x0c, 0x14, 0x0d, 0x0c, 0x0b, 0x0b, 0x0c, 0x19, 0x12, 0x13, 0x0f, 0x14, 0x1d,
  0x1a, 0x1f, 0x1e, 0x1d, 0x1a, 0x1c, 0x1c, 0x20, 0x24, 0x2e, 0x27, 0x20, 0x22,
  0x2c, 0x23, 0x1c, 0x1c, 0x28, 0x37, 0x29, 0x2c, 0x30, 0x31, 0x34, 0x34, 0x34,
  0x1f, 0x27, 0x39, 0x3d, 0x38, 0x32, 0x3c, 0x2e, 0x33, 0x34, 0x32, 0xff, 0xc0,
  0x00, 0x0b, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00, 0xff, 0xc4,
  0x00, 0x14, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
  0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x09, 0xff, 0xc4, 0x00, 0x14, 0x10, 0x01,
  0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
  0x00, 0x00, 0x00, 0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00,
  0xd2, 0xcf, 0x20, 0xff, 0xd9,
]);

// Minimal valid 1x1 white PNG
const TINY_PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49,
  0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x02,
  0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde, 0x00, 0x00, 0x00, 0x0c, 0x49, 0x44,
  0x41, 0x54, 0x08, 0xd7, 0x63, 0xf8, 0xcf, 0xc0, 0x00, 0x00, 0x03, 0x01, 0x01,
  0x00, 0xc9, 0xfe, 0x92, 0xef, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44,
  0xae, 0x42, 0x60, 0x82,
]);

test('resolvePageDimensionsPt returns exact canonical points for A4, A5, and Letter', () => {
  const a4 = resolvePageDimensionsPt('a4', 'portrait');
  assert.equal(a4.widthPt, 595.28);
  assert.equal(a4.heightPt, 841.89);

  const a4Land = resolvePageDimensionsPt('a4', 'landscape');
  assert.equal(a4Land.widthPt, 841.89);
  assert.equal(a4Land.heightPt, 595.28);

  const a5 = resolvePageDimensionsPt('a5', 'portrait');
  assert.equal(a5.widthPt, 419.53);
  assert.equal(a5.heightPt, 595.28);

  const letter = resolvePageDimensionsPt('letter', 'portrait');
  assert.equal(letter.widthPt, 612);
  assert.equal(letter.heightPt, 792);

  // Auto orientation adapts per photo aspect ratio
  assert.equal(resolvePageDimensionsPt('a4', 'auto', 1600, 900).resolvedOrientation, 'landscape');
  assert.equal(resolvePageDimensionsPt('a4', 'auto', 900, 1600).resolvedOrientation, 'portrait');
});

test('computeImagePlacementRect honors fit, fill clipping, and actual size without stretching', () => {
  const fit = computeImagePlacementRect({
    pageWidthPt: 595.28,
    pageHeightPt: 841.89,
    marginId: 'normal',
    imageFit: 'fit',
    imageWidthPx: 1600,
    imageHeightPx: 800,
    pageNumbers: false,
  });
  assert.equal(fit.clipRect, null);
  assert.ok(Math.abs(fit.widthPt / fit.heightPt - 2) < 0.001);
  assert.ok(fit.xPt >= mmToPt(12) - 0.01);
  assert.ok(fit.xPt + fit.widthPt <= 595.28 - mmToPt(12) + 0.01);

  const fill = computeImagePlacementRect({
    pageWidthPt: 595.28,
    pageHeightPt: 841.89,
    marginId: 'small',
    imageFit: 'fill',
    imageWidthPx: 1600,
    imageHeightPx: 800,
    pageNumbers: false,
  });
  assert.ok(fill.clipRect !== null);
  assert.ok(Math.abs(fill.widthPt / fill.heightPt - 2) < 0.001);
  assert.ok(fill.widthPt >= fill.box.widthPt - 0.01);
  assert.ok(fill.heightPt >= fill.box.heightPt - 0.01);

  // Actual size never enlarges small image (200x100 px @ 96 DPI = 150x75 pt)
  const actualSmall = computeImagePlacementRect({
    pageWidthPt: 595.28,
    pageHeightPt: 841.89,
    marginId: 'none',
    imageFit: 'actual',
    imageWidthPx: 200,
    imageHeightPx: 100,
    pageNumbers: false,
  });
  assert.ok(Math.abs(actualSmall.widthPt - 150) < 0.01);
  assert.ok(Math.abs(actualSmall.heightPt - 75) < 0.01);
  assert.equal(actualSmall.clipRect, null);
});

test('margin settings produce expected printable box sizes and page-number band', () => {
  const none = computeImagePlacementRect({
    pageWidthPt: 595.28,
    pageHeightPt: 841.89,
    marginId: 'none',
    imageFit: 'fit',
    imageWidthPx: 1000,
    imageHeightPx: 1000,
    pageNumbers: false,
  });
  assert.equal(none.box.widthPt, 595.28);

  const noneWithNum = computeImagePlacementRect({
    pageWidthPt: 595.28,
    pageHeightPt: 841.89,
    marginId: 'none',
    imageFit: 'fit',
    imageWidthPx: 1000,
    imageHeightPx: 1000,
    pageNumbers: true,
  });
  assert.ok(noneWithNum.box.yPt >= 18);

  const large = computeImagePlacementRect({
    pageWidthPt: 595.28,
    pageHeightPt: 841.89,
    marginId: 'large',
    imageFit: 'fit',
    imageWidthPx: 1000,
    imageHeightPx: 1000,
    pageNumbers: false,
  });
  assert.ok(Math.abs(large.box.xPt - mmToPt(20)) < 0.01);
});

test('decimal SI target resolution, complexity budgets, floors, and honest status classification', () => {
  assert.equal(resolveTargetBytes({ ...DEFAULT_PDF_SETTINGS, targetSize: 'none' }), null);
  assert.equal(resolveTargetBytes({ ...DEFAULT_PDF_SETTINGS, targetSize: '100kb' }), 100_000);
  assert.equal(resolveTargetBytes({ ...DEFAULT_PDF_SETTINGS, targetSize: '200kb' }), 200_000);
  assert.equal(resolveTargetBytes({ ...DEFAULT_PDF_SETTINGS, targetSize: '1mb' }), 1_000_000);
  assert.equal(
    resolveTargetBytes({ ...DEFAULT_PDF_SETTINGS, targetSize: 'custom', customTargetKb: 350 }),
    350_000
  );
  assert.equal(
    formatSettingsSummary({ ...DEFAULT_PDF_SETTINGS, targetSize: 'custom', customTargetKb: 350 }),
    'A4, Fit, under 350 KB'
  );

  assert.equal(classifyCompressionStatus(199_999, 200_000), 'achieved');
  assert.equal(classifyCompressionStatus(200_000, 200_000), 'achieved');
  assert.equal(classifyCompressionStatus(215_000, 200_000), 'best');
  assert.equal(classifyCompressionStatus(280_000, 200_000), 'unachievable');

  // Quality floor never drops below 0.45
  assert.equal(computeAdjustedQuality(0.6, 500_000, 50_000), QUALITY_FLOOR);

  // DPI mapping matches paper dimensions
  assert.equal(dpiToMaxEdgePx(96, 'a4'), 1123);
  assert.equal(dpiToMaxEdgePx(200, 'a4'), 2339);

  // Complexity-weighted budgets give denser images more bytes
  const cLight = estimateImageComplexity(1200, 1600, 40_000);
  const cDense = estimateImageComplexity(1200, 1600, 320_000);
  const budgets = computePageByteBudgets(200_000, [cLight, cDense], true);
  assert.ok(budgets[1] > budgets[0]);
  assert.ok(budgets[0] + budgets[1] < 200_000);

  assert.ok(getCompressionRecommendation('achieved', 3, 150_000, 200_000) === null);
  assert.ok(getCompressionRecommendation('best', 3, 210_000, 200_000) !== null);
  assert.ok(getCompressionRecommendation('unachievable', 5, 600_000, 100_000) !== null);
  assert.equal(formatPageNumberLabel(0, 1), '1');
  assert.equal(formatPageNumberLabel(2, 5), '3 / 5');
});

test('buildPdfFromPreparedImages creates real parseable PDFs with exact dimensions, order, mixed formats, and Helvetica page numbers', async () => {
  // Single-image A4 PDF
  const one = await buildPdfFromPreparedImages(
    [
      {
        id: 'p1',
        filename: 'doc1.jpg',
        bytes: TINY_JPEG,
        mimeType: 'image/jpeg',
        widthPx: 800,
        heightPx: 1200,
      },
    ],
    {
      ...DEFAULT_PDF_SETTINGS,
      pageSize: 'a4',
      orientation: 'portrait',
      filename: 'My Applicant Form.pdf',
      pageNumbers: false,
    }
  );
  assert.ok(one.pdfBytes.byteLength > 500);
  const header = new TextDecoder().decode(one.pdfBytes.slice(0, 5));
  assert.equal(header, '%PDF-');

  const loadedOne = await PDFDocument.load(one.pdfBytes);
  assert.equal(loadedOne.getPageCount(), 1);
  const pSize = loadedOne.getPage(0).getSize();
  assert.ok(Math.abs(pSize.width - 595.28) < 0.05);
  assert.ok(Math.abs(pSize.height - 841.89) < 0.05);
  assert.equal(normalizePdfFilename('My Applicant Form.pdf'), 'My-Applicant-Form.pdf');

  // Mixed JPEG + PNG with Auto orientation + page numbers enabled + Fill clipping
  const mixed = await buildPdfFromPreparedImages(
    [
      {
        id: 'p1',
        filename: 'portrait.jpg',
        bytes: TINY_JPEG,
        mimeType: 'image/jpeg',
        widthPx: 800,
        heightPx: 1200,
      },
      {
        id: 'p2',
        filename: 'landscape.png',
        bytes: TINY_PNG,
        mimeType: 'image/png',
        widthPx: 1600,
        heightPx: 900,
      },
      {
        id: 'p3',
        filename: 'square.jpg',
        bytes: TINY_JPEG,
        mimeType: 'image/jpeg',
        widthPx: 1000,
        heightPx: 1000,
      },
    ],
    {
      ...DEFAULT_PDF_SETTINGS,
      pageSize: 'a4',
      orientation: 'auto',
      imageFit: 'fill',
      margin: 'small',
      pageNumbers: true,
      filename: 'mixed-pack',
    }
  );

  const loadedMixed = await PDFDocument.load(mixed.pdfBytes);
  assert.equal(loadedMixed.getPageCount(), 3);
  const s0 = loadedMixed.getPage(0).getSize();
  const s1 = loadedMixed.getPage(1).getSize();
  const s2 = loadedMixed.getPage(2).getSize();
  assert.ok(s0.height > s0.width, 'Page 1 must be portrait');
  assert.ok(s1.width > s1.height, 'Page 2 must be landscape');
  assert.ok(s2.height > s2.width, 'Page 3 (square) must default to portrait');
  assert.ok(mixed.pdfBytes.byteLength > one.pdfBytes.byteLength);

  // Confirm built-in Helvetica font dictionary is embedded for page numbering
  const rawPdfText = new TextDecoder('latin1').decode(mixed.pdfBytes);
  assert.ok(rawPdfText.includes('/Helvetica'), 'Expected built-in Helvetica font for page numbers');
  assert.equal(loadedMixed.getTitle(), 'mixed-pack');
});
