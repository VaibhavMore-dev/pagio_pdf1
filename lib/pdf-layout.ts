import {
  MARGINS,
  PAGE_SIZES,
  type ImageFitId,
  type MarginId,
  type OrientationId,
  type PageSizeId,
} from './sheet.ts';

/** Decimal PDF optimization floors & constants per specification. */
export const QUALITY_FLOOR = 0.45;
export const MIN_DPI = 96;
export const MAX_OPTIMIZATION_PASSES = 6;
export const DPI_STEP_SEQUENCE = [200, 150, 120, 96] as const;

/** CSS reference DPI used for "Actual size" placement without upscaling. */
const ACTUAL_SIZE_CSS_DPI = 96;

/** Clearance reserved below printable content when page numbers are enabled on tight margins. */
const PAGE_NUMBER_FONT_PT = 9;
const PAGE_NUMBER_BAND_PT = 18;

/** Conservative overhead allowance for PDF catalog, pages, XObjects, and optional Helvetica font. */
const PDF_BASE_OVERHEAD_BYTES = 2_400;
const PDF_PER_PAGE_OVERHEAD_BYTES = 950;
const PDF_FONT_OVERHEAD_BYTES = 400;

export type CompressionStatusId = 'achieved' | 'best' | 'unachievable';

export interface PdfPageDimensionsPt {
  widthPt: number;
  heightPt: number;
  resolvedOrientation: 'portrait' | 'landscape';
}

export interface PdfImagePlacement {
  /** Image drawing origin (bottom-left PDF coordinates, points). */
  xPt: number;
  yPt: number;
  /** Drawn image dimensions in points (never stretched). */
  widthPt: number;
  heightPt: number;
  /** Clipping rectangle (only non-null for Fill mode to crop overflow cleanly). */
  clipRect: { xPt: number; yPt: number; widthPt: number; heightPt: number } | null;
  /** Printable inner box bounds for reference/testing. */
  box: { xPt: number; yPt: number; widthPt: number; heightPt: number };
}

export function mmToPt(mm: number): number {
  return (mm * 72) / 25.4;
}

/**
 * Maps a document DPI target (200, 150, 120, 96) to the longest pixel edge
 * required for the selected paper size (e.g., A4 @ 200 DPI ≈ 2339 px).
 */
export function dpiToMaxEdgePx(dpi: number, pageSize: PageSizeId): number {
  const base = PAGE_SIZES[pageSize];
  const longestMm = Math.max(base.widthMm, base.heightMm);
  return Math.max(256, Math.round((longestMm / 25.4) * dpi));
}

/**
 * Resolves exact PDF page dimensions in points for A4, A5, or US Letter.
 * A4 portrait is guaranteed to equal 595.28 × 841.89 pt.
 */
export function resolvePageDimensionsPt(
  sizeId: PageSizeId,
  orientation: OrientationId,
  photoWidthPx = 3,
  photoHeightPx = 4
): PdfPageDimensionsPt {
  const base = PAGE_SIZES[sizeId];
  const ratio = photoWidthPx / Math.max(1, photoHeightPx);
  const resolvedOrientation: 'portrait' | 'landscape' =
    orientation === 'auto'
      ? ratio > 1.05
        ? 'landscape'
        : 'portrait'
      : orientation;

  return {
    widthPt: resolvedOrientation === 'landscape' ? base.heightPt : base.widthPt,
    heightPt: resolvedOrientation === 'landscape' ? base.widthPt : base.heightPt,
    resolvedOrientation,
  };
}

/**
 * Computes exact aspect-ratio-preserving image placement in PDF points (origin bottom-left).
 * - fit: entire image visible inside printable box, centered, never stretched.
 * - fill: covers entire printable box, centered, overflow cropped via clipRect.
 * - actual: true 96-DPI size centered without enlarging; only shrinks proportionally if larger than printable box.
 */
export function computeImagePlacementRect(input: {
  pageWidthPt: number;
  pageHeightPt: number;
  marginId: MarginId;
  imageFit: ImageFitId;
  imageWidthPx: number;
  imageHeightPx: number;
  pageNumbers: boolean;
}): PdfImagePlacement {
  const marginPt = mmToPt(MARGINS[input.marginId].mm);
  const bottomMarginPt =
    input.pageNumbers && marginPt < PAGE_NUMBER_BAND_PT
      ? PAGE_NUMBER_BAND_PT
      : marginPt;

  const boxX = marginPt;
  const boxY = bottomMarginPt;
  const boxW = Math.max(1, input.pageWidthPt - marginPt * 2);
  const boxH = Math.max(1, input.pageHeightPt - marginPt - bottomMarginPt);

  const imgW = Math.max(1, input.imageWidthPx);
  const imgH = Math.max(1, input.imageHeightPx);

  let drawnW: number;
  let drawnH: number;
  let clipRect: PdfImagePlacement['clipRect'] = null;

  if (input.imageFit === 'fill') {
    const scale = Math.max(boxW / imgW, boxH / imgH);
    drawnW = imgW * scale;
    drawnH = imgH * scale;
    clipRect = { xPt: boxX, yPt: boxY, widthPt: boxW, heightPt: boxH };
  } else if (input.imageFit === 'actual') {
    const nativeW = (imgW * 72) / ACTUAL_SIZE_CSS_DPI;
    const nativeH = (imgH * 72) / ACTUAL_SIZE_CSS_DPI;
    // Never enlarge; scale down only if native dimensions exceed printable box
    const downScale = Math.min(1, boxW / nativeW, boxH / nativeH);
    drawnW = nativeW * downScale;
    drawnH = nativeH * downScale;
  } else {
    // 'fit'
    const scale = Math.min(boxW / imgW, boxH / imgH);
    drawnW = imgW * scale;
    drawnH = imgH * scale;
  }

  return {
    xPt: boxX + (boxW - drawnW) / 2,
    yPt: boxY + (boxH - drawnH) / 2,
    widthPt: drawnW,
    heightPt: drawnH,
    clipRect,
    box: { xPt: boxX, yPt: boxY, widthPt: boxW, heightPt: boxH },
  };
}

/**
 * Formats page number label (built-in Helvetica, zero extra font size overhead).
 */
export function formatPageNumberLabel(pageIndexZeroBased: number, totalPages: number): string {
  const num = pageIndexZeroBased + 1;
  return totalPages > 1 ? `${num} / ${totalPages}` : `${num}`;
}

/**
 * Computes baseline y-coordinate for centered bottom page number text.
 */
export function computePageNumberBaselineY(marginId: MarginId): number {
  const marginPt = mmToPt(MARGINS[marginId].mm);
  if (marginPt >= PAGE_NUMBER_BAND_PT) {
    return Math.max(8, (marginPt - PAGE_NUMBER_FONT_PT) / 2);
  }
  return 6;
}

export const PAGE_NUMBER_FONT_SIZE_PT = PAGE_NUMBER_FONT_PT;

/**
 * Estimates relative visual complexity of a prepared image from bytes-per-pixel
 * so dense text/photos receive proportionally more byte budget than flat pages.
 */
export function estimateImageComplexity(widthPx: number, heightPx: number, bytes: number): number {
  const safeBytes = Math.max(1_000, bytes);
  const megapixels = Math.max(0.05, (Math.max(1, widthPx) * Math.max(1, heightPx)) / 1_000_000);
  const density = safeBytes / megapixels;
  // Blend byte size and density gently so budgets stay balanced across pages
  return Math.max(0.5, Math.sqrt(safeBytes / 10_000) * Math.max(0.6, Math.min(2.2, density / 120_000)));
}

/**
 * Calculates per-page byte budgets after subtracting estimated PDF structure overhead.
 */
export function computePageByteBudgets(
  targetBytes: number,
  complexities: number[],
  includePageNumbers: boolean
): number[] {
  const count = complexities.length;
  if (count === 0) return [];
  const overhead =
    PDF_BASE_OVERHEAD_BYTES +
    count * PDF_PER_PAGE_OVERHEAD_BYTES +
    (includePageNumbers ? PDF_FONT_OVERHEAD_BYTES : 0);
  const available = Math.max(count * 4_000, targetBytes - overhead);
  const totalWeight = complexities.reduce((sum, w) => sum + Math.max(0.25, w), 0);

  return complexities.map((w) => {
    const share = Math.max(0.25, w) / totalWeight;
    return Math.max(4_000, Math.floor(available * share));
  });
}

/**
 * Honest target-size status classification strictly from actual serialized PDF bytes.
 * Never returns "achieved" if actualPdfBytes exceeds targetBytes.
 */
export function classifyCompressionStatus(
  actualPdfBytes: number,
  targetBytes: number
): CompressionStatusId {
  if (actualPdfBytes <= targetBytes) {
    return 'achieved';
  }
  if (actualPdfBytes <= targetBytes * 1.15) {
    return 'best';
  }
  return 'unachievable';
}

/**
 * Estimates a next JPEG quality value inside [QUALITY_FLOOR, 0.92] given current byte ratio.
 */
export function computeAdjustedQuality(
  currentQuality: number,
  actualBytes: number,
  budgetBytes: number
): number {
  const safeActual = Math.max(1, actualBytes);
  const ratio = budgetBytes / safeActual;
  // JPEG byte size scales roughly super-linearly with quality near 0.7–0.9
  const proposed =
    ratio < 1
      ? currentQuality * Math.pow(ratio, 0.72)
      : currentQuality + (ratio - 1) * 0.12;
  const clamped = Math.max(QUALITY_FLOOR, Math.min(0.92, proposed));
  return Math.round(clamped * 100) / 100;
}

/**
 * Generates an actionable recommendation matching the honest compression status.
 */
export function getCompressionRecommendation(
  status: CompressionStatusId,
  pageCount: number,
  actualBytes: number,
  targetBytes: number
): string | null {
  if (status === 'achieved') return null;
  const overRatio = actualBytes / Math.max(1, targetBytes);
  if (status === 'best') {
    return pageCount > 1
      ? 'Close to your target at safe readability floors (0.45 quality, 96 DPI). Try removing 1 page or raising the limit slightly.'
      : 'Close to your target at safe readability floors (0.45 quality, 96 DPI). Try cropping outer margins or raising the limit slightly.';
  }
  if (overRatio > 2 && pageCount > 1) {
    return 'Split this document into smaller PDFs with fewer pages, or increase the target file size so text stays readable.';
  }
  return 'Raise the target file size, crop extra background around the document, or split pages into separate PDFs.';
}
