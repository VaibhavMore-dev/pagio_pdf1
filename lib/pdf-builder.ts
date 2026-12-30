import {
  PDFDocument,
  StandardFonts,
  clip,
  endPath,
  popGraphicsState,
  pushGraphicsState,
  rectangle,
  rgb,
} from '@cantoo/pdf-lib';
import {
  computeImagePlacementRect,
  computePageNumberBaselineY,
  formatPageNumberLabel,
  PAGE_NUMBER_FONT_SIZE_PT,
  resolvePageDimensionsPt,
} from './pdf-layout.ts';
import type { PdfSettings } from './sheet.ts';

export interface PdfBuildPageInput {
  id: string;
  filename: string;
  bytes: Uint8Array;
  mimeType: 'image/jpeg' | 'image/png';
  widthPx: number;
  heightPx: number;
}

export interface PdfBuiltPageSummary {
  id: string;
  filename: string;
  widthPt: number;
  heightPt: number;
  resolvedOrientation: 'portrait' | 'landscape';
  imageBytes: number;
  imageWidthPx: number;
  imageHeightPx: number;
}

export interface PdfBuildOutput {
  pdfBytes: Uint8Array;
  pageCount: number;
  pageSummaries: PdfBuiltPageSummary[];
}

/**
 * Serializes processed images into a valid PDF document using @cantoo/pdf-lib.
 * - Preserves exact canonical paper dimensions in PDF points (A4 = 595.28 × 841.89 pt).
 * - Draws crisp white page backgrounds.
 * - Uses clipping paths for Fill mode so images are never stretched.
 * - Uses built-in Helvetica only when pageNumbers is enabled (zero custom font overhead).
 */
export async function buildPdfFromPreparedImages(
  pages: PdfBuildPageInput[],
  settings: PdfSettings
): Promise<PdfBuildOutput> {
  if (pages.length === 0) {
    throw new Error('Cannot create a PDF with zero pages.');
  }

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setCreator('Pagio');
  pdfDoc.setProducer('Pagio');

  const title = settings.filename.trim().replace(/\.pdf$/i, '') || 'Pagio document';
  pdfDoc.setTitle(title);

  const helvetica = settings.pageNumbers
    ? await pdfDoc.embedFont(StandardFonts.Helvetica)
    : null;

  const pageSummaries: PdfBuiltPageSummary[] = [];

  for (let i = 0; i < pages.length; i++) {
    const item = pages[i];
    const dims = resolvePageDimensionsPt(
      settings.pageSize,
      settings.orientation,
      item.widthPx,
      item.heightPx
    );

    const page = pdfDoc.addPage([dims.widthPt, dims.heightPt]);

    // Crisp white paper background
    page.drawRectangle({
      x: 0,
      y: 0,
      width: dims.widthPt,
      height: dims.heightPt,
      color: rgb(1, 1, 1),
    });

    const embedded =
      item.mimeType === 'image/png'
        ? await pdfDoc.embedPng(item.bytes)
        : await pdfDoc.embedJpg(item.bytes);

    const placement = computeImagePlacementRect({
      pageWidthPt: dims.widthPt,
      pageHeightPt: dims.heightPt,
      marginId: settings.margin,
      imageFit: settings.imageFit,
      imageWidthPx: item.widthPx,
      imageHeightPx: item.heightPx,
      pageNumbers: settings.pageNumbers,
    });

    if (placement.clipRect) {
      const c = placement.clipRect;
      page.pushOperators(
        pushGraphicsState(),
        rectangle(c.xPt, c.yPt, c.widthPt, c.heightPt),
        clip(),
        endPath()
      );
      page.drawImage(embedded, {
        x: placement.xPt,
        y: placement.yPt,
        width: placement.widthPt,
        height: placement.heightPt,
      });
      page.pushOperators(popGraphicsState());
    } else {
      page.drawImage(embedded, {
        x: placement.xPt,
        y: placement.yPt,
        width: placement.widthPt,
        height: placement.heightPt,
      });
    }

    if (helvetica) {
      const label = formatPageNumberLabel(i, pages.length);
      const textWidth = helvetica.widthOfTextAtSize(label, PAGE_NUMBER_FONT_SIZE_PT);
      page.drawText(label, {
        x: (dims.widthPt - textWidth) / 2,
        y: computePageNumberBaselineY(settings.margin),
        size: PAGE_NUMBER_FONT_SIZE_PT,
        font: helvetica,
        color: rgb(0.36, 0.38, 0.4), // muted ink (#5C6066)
      });
    }

    pageSummaries.push({
      id: item.id,
      filename: item.filename,
      widthPt: dims.widthPt,
      heightPt: dims.heightPt,
      resolvedOrientation: dims.resolvedOrientation,
      imageBytes: item.bytes.byteLength,
      imageWidthPx: item.widthPx,
      imageHeightPx: item.heightPx,
    });
  }

  const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
  return {
    pdfBytes,
    pageCount: pages.length,
    pageSummaries,
  };
}
