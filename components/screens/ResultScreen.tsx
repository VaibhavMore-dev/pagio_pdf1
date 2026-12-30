'use client';

import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Share2,
} from 'lucide-react';
import { en } from '@/lib/copy/en';
import type { DemoPageItem } from '@/lib/demo-pages';
import type { PdfGenerationOutcome } from '@/lib/pdf-pipeline';
import { downloadPdfBlob, sharePdfBlob } from '@/lib/pdf-share';
import {
  formatBytesSI,
  formatSettingsSummary,
  normalizePdfFilename,
  PAGE_SIZES,
  resolveSheetGeometry,
  type PdfSettings,
} from '@/lib/sheet';
import { PdfPreview } from '@/components/pdf/PdfPreview';
import { PaperSheet } from '@/components/sheet/PaperSheet';

export type ResultStatusId = 'achieved' | 'best' | 'unachievable';

interface ResultScreenProps {
  pages: DemoPageItem[];
  settings: PdfSettings;
  resultStatus: ResultStatusId;
  pdfOutcome?: PdfGenerationOutcome | null;
  onChangeStatus: (status: ResultStatusId) => void;
  onBackToEditor: () => void;
  onCreateAnother: () => void;
}

/**
 * Phase 1C Result screen.
 * - Renders actual generated PDF bytes via lazy-loaded self-hosted pdfjs-dist.
 * - Displays honest real target-size statuses strictly from measured serialized PDF bytes.
 * - Implements working Download PDF, Web Share API with download fallback, and Create another PDF.
 */
export function ResultScreen({
  pages,
  settings,
  resultStatus,
  pdfOutcome,
  onChangeStatus,
  onBackToEditor,
  onCreateAnother,
}: ResultScreenProps) {
  const [previewIndex, setPreviewIndex] = useState(0);
  const [detectedPdfPages, setDetectedPdfPages] = useState<number | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);

  const hasPdf = Boolean(pdfOutcome && pdfOutcome.pdfBytes.byteLength > 0);
  const totalCount = hasPdf
    ? detectedPdfPages ?? pdfOutcome!.pageCount
    : pages.length;
  const safeIndex = Math.min(previewIndex, Math.max(0, totalCount - 1));

  const activeSummary = hasPdf ? pdfOutcome!.pageSummaries[safeIndex] : null;
  const activeDemo = !hasPdf ? pages[safeIndex] ?? null : null;

  const filename = hasPdf ? pdfOutcome!.filename : normalizePdfFilename(settings.filename);
  const activeRatio = activeSummary
    ? activeSummary.widthPt / Math.max(1, activeSummary.heightPt)
    : activeDemo
      ? activeDemo.widthPx / Math.max(1, activeDemo.heightPx)
      : 0.75;
  const geometry = resolveSheetGeometry(
    settings.pageSize,
    settings.orientation,
    settings.margin,
    activeRatio
  );

  // Honest status determination: strictly real outcome when a PDF exists
  const displayStatus: ResultStatusId = hasPdf ? pdfOutcome!.status : resultStatus;
  const showTargetStatus = hasPdf ? pdfOutcome!.hasTarget : true;
  const isAchieved = showTargetStatus ? displayStatus === 'achieved' : true;
  const isUnachievable = showTargetStatus && displayStatus === 'unachievable';

  const statusCopy = showTargetStatus
    ? en.result.statuses[displayStatus]
    : en.result.readyNoTarget;

  const colorProfileSummary = hasPdf
    ? pdfOutcome!.iccPreservedCount === pdfOutcome!.pageCount && pdfOutcome!.pageCount > 0
      ? en.result.colorAllIcc(pdfOutcome!.iccPreservedCount)
      : pdfOutcome!.iccPreservedCount > 0
      ? en.result.colorMixedIcc(pdfOutcome!.iccPreservedCount, pdfOutcome!.reencodedCount)
      : en.result.colorAllSrgb
    : null;

  const formatPtDimension = (wPt: number, hPt: number) =>
    `${wPt.toFixed(wPt % 1 === 0 ? 0 : 2)} × ${hPt.toFixed(hPt % 1 === 0 ? 0 : 2)} pt`;

  const previewDimensionLabel = activeSummary
    ? `${activeSummary.filename}, ${formatPtDimension(activeSummary.widthPt, activeSummary.heightPt)}`
    : undefined;

  const handleDownload = () => {
    if (!hasPdf || !pdfOutcome) {
      setActionNotice(en.result.noPdfNotice);
      return;
    }
    downloadPdfBlob(pdfOutcome.pdfBlob, pdfOutcome.filename);
    setActionNotice(
      en.result.downloadedNotice(pdfOutcome.filename, formatBytesSI(pdfOutcome.actualBytes))
    );
  };

  const handleShare = async () => {
    if (!hasPdf || !pdfOutcome) {
      setActionNotice(en.result.noPdfNotice);
      return;
    }
    setIsSharing(true);
    try {
      const outcome = await sharePdfBlob(pdfOutcome.pdfBlob, pdfOutcome.filename);
      if (outcome === 'shared') {
        setActionNotice(en.result.sharedNotice);
      } else if (outcome === 'cancelled') {
        setActionNotice(en.result.shareCancelledNotice);
      } else {
        setActionNotice(en.result.shareFallbackNotice(pdfOutcome.filename));
      }
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <div className="pagio-desk-atmosphere flex min-h-svh flex-col text-ink">
      <header className="pagio-bar sticky top-0 z-20 grid h-14 grid-cols-[1fr_auto_1fr] items-center border-b border-hairline/70 px-3 md:px-6">
        <button
          type="button"
          onClick={onBackToEditor}
          className="pagio-btn-tertiary type-control inline-flex min-h-[44px] w-fit cursor-pointer items-center gap-1.5 rounded-[var(--radius-control)] px-2.5 text-ink"
        >
          <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
          <span className="whitespace-nowrap">{en.result.backToEditor}</span>
        </button>

        <span className="type-heading text-ink">{en.brand}</span>
        <span aria-hidden="true" />
      </header>

      <main className="mx-auto grid w-full max-w-[1060px] flex-1 grid-cols-1 gap-8 px-5 py-6 md:grid-cols-12 md:items-start md:gap-10 md:px-8 md:py-7 lg:gap-12 lg:py-8">
        {/* Real PDF.js preview framed in a calm recessed drafting well */}
        <div className="flex flex-col items-center gap-4 md:col-span-6">
          <div className="pagio-neu-inset flex w-full flex-col items-center justify-center rounded-[var(--radius-workspace)] px-5 py-7 sm:px-8 sm:py-9">
            {hasPdf && pdfOutcome ? (
              <PdfPreview
                pdfBytes={pdfOutcome.pdfBytes}
                pageNumber={safeIndex + 1}
                onPageCountDetected={setDetectedPdfPages}
                dimensionLabel={previewDimensionLabel}
              />
            ) : (
              activeDemo && (
                <PaperSheet
                  geometry={geometry}
                  selected
                  showMarginGuide
                  imageFit={settings.imageFit}
                  pageNumber={settings.pageNumbers ? safeIndex + 1 : undefined}
                  maxWidthClass={
                    geometry.resolvedOrientation === 'landscape'
                      ? 'max-w-[360px]'
                      : 'max-w-[270px] md:max-w-[300px]'
                  }
                  image={{
                    src: activeDemo.src,
                    alt: activeDemo.alt,
                    rotationDeg: activeDemo.rotationDeg,
                    crop: activeDemo.crop,
                  }}
                />
              )
            )}
          </div>

          {totalCount > 1 && (
            <div className="pagio-neu-raised-sm flex items-center gap-3 rounded-[var(--radius-panel)] p-1.5">
              <button
                type="button"
                disabled={safeIndex === 0}
                onClick={() => setPreviewIndex((prev) => Math.max(0, prev - 1))}
                aria-label={en.result.previousPage}
                className="pagio-icon-btn flex h-11 w-11 cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
              <span className="type-control px-2 tabular-nums text-ink-muted">
                {en.editor.pageOf(safeIndex + 1, totalCount)}
              </span>
              <button
                type="button"
                disabled={safeIndex >= totalCount - 1}
                onClick={() =>
                  setPreviewIndex((prev) => Math.min(totalCount - 1, prev + 1))
                }
                aria-label={en.result.nextPage}
                className="pagio-icon-btn flex h-11 w-11 cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Summary & actions */}
        <div className="flex flex-col gap-4 md:col-span-6 lg:gap-5">
          <div className="flex flex-col gap-2">
            <h1 className="type-title text-ink">
              {hasPdf ? en.result.heading : en.result.headingPreview}
            </h1>
            <p className="type-control truncate text-ink-muted">{filename}</p>
          </div>

          {/* Honest status indicator with pastel Neumorphic surface */}
          <div
            role="status"
            className={`flex items-start gap-3 rounded-[var(--radius-panel)] border p-4 shadow-[var(--shadow-neu-raised-sm)] ${
              isAchieved
                ? 'border-success/20 bg-success-soft text-ink'
                : isUnachievable
                ? 'border-danger/20 bg-danger-soft text-ink'
                : 'border-white/80 bg-surface text-ink'
            }`}
          >
            {isAchieved ? (
              <CheckCircle2
                size={20}
                strokeWidth={1.75}
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-success"
              />
            ) : (
              <AlertCircle
                size={20}
                strokeWidth={1.75}
                aria-hidden="true"
                className={`mt-0.5 shrink-0 ${
                  isUnachievable ? 'text-danger' : 'text-accent'
                }`}
              />
            )}
            <div className="flex flex-col gap-1">
              <span
                className={`type-control ${
                  isAchieved
                    ? 'text-success'
                    : isUnachievable
                    ? 'text-danger'
                    : 'text-ink'
                }`}
              >
                {statusCopy.label}
              </span>
              <span className="type-caption text-ink-muted">
                {hasPdf && pdfOutcome?.recommendation
                  ? pdfOutcome.recommendation
                  : statusCopy.detail}
              </span>
            </div>
          </div>

          {/* Soft raised PDF details ledger */}
          <dl className="pagio-neu-raised m-0 divide-y divide-hairline rounded-[var(--radius-panel)] px-5 py-1">
            <div className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="type-caption shrink-0 text-ink-muted">{en.result.fileSizePreviewLabel}</dt>
              <dd className="type-control m-0 text-right tabular-nums text-ink">
                {hasPdf
                  ? `${formatBytesSI(pdfOutcome!.actualBytes)} (${pdfOutcome!.actualBytes.toLocaleString('en-IN')} B)`
                  : en.result.fileSizePreviewValue}
              </dd>
            </div>
            {hasPdf && pdfOutcome!.hasTarget && pdfOutcome!.targetBytes !== null && (
              <div className="flex items-baseline justify-between gap-4 py-2.5">
                <dt className="type-caption shrink-0 text-ink-muted">{en.result.targetLabel}</dt>
                <dd className="type-control m-0 text-right tabular-nums text-ink">
                  {formatBytesSI(pdfOutcome!.targetBytes)}
                </dd>
              </div>
            )}
            {hasPdf && (
              <>
                <div className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className="type-caption shrink-0 text-ink-muted">{en.result.originalSizeLabel}</dt>
                  <dd className="type-control m-0 text-right tabular-nums text-ink">
                    {formatBytesSI(pdfOutcome!.originalBytes)}
                  </dd>
                </div>
                {pdfOutcome!.passesRun > 1 && (
                  <div className="flex items-baseline justify-between gap-4 py-2.5">
                    <dt className="type-caption shrink-0 text-ink-muted">
                      {en.result.optimizationPassesLabel}
                    </dt>
                    <dd className="type-control m-0 text-right tabular-nums text-ink">
                      {pdfOutcome!.passesRun}
                    </dd>
                  </div>
                )}
                <div className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className="type-caption shrink-0 text-ink-muted">{en.result.processingPathLabel}</dt>
                  <dd className="type-control m-0 text-right text-ink">
                    {pdfOutcome!.passthroughCount === pdfOutcome!.pageCount &&
                    pdfOutcome!.pageCount > 0
                      ? en.result.paths['lossless-passthrough']
                      : en.result.paths[pdfOutcome!.engineUsed]}
                  </dd>
                </div>
                {colorProfileSummary && (
                  <div className="flex items-baseline justify-between gap-4 py-2.5">
                    <dt className="type-caption shrink-0 text-ink-muted">{en.result.colorProfileLabel}</dt>
                    <dd className="type-control m-0 text-right text-ink">
                      {colorProfileSummary}
                    </dd>
                  </div>
                )}
                <div className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className="type-caption shrink-0 text-ink-muted">{en.result.metadataLabel}</dt>
                  <dd className="type-control m-0 text-right text-ink">
                    {en.result.metadataStrippedValue}
                  </dd>
                </div>
              </>
            )}
            <div className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="type-caption shrink-0 text-ink-muted">{en.result.pagesLabel}</dt>
              <dd className="type-control m-0 text-right tabular-nums text-ink">
                {en.editor.pageCount(totalCount)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="type-caption shrink-0 text-ink-muted">{en.result.paperLabel}</dt>
              <dd className="type-control m-0 text-right tabular-nums text-ink">
                {PAGE_SIZES[settings.pageSize].label}, {geometry.dimensionLabel}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="type-caption shrink-0 text-ink-muted">{en.result.qualityLabel}</dt>
              <dd className="type-control m-0 text-right tabular-nums text-ink">
                {formatSettingsSummary(settings)}
              </dd>
            </div>
          </dl>

          {/* Primary actions */}
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={handleDownload}
              className="pagio-btn-primary type-control inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-button)] px-6"
            >
              <Download size={18} strokeWidth={1.75} aria-hidden="true" />
              <span>{en.result.download}</span>
            </button>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                disabled={isSharing}
                onClick={handleShare}
                className="pagio-btn-secondary type-control inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-button)] px-5 disabled:opacity-60"
              >
                <Share2 size={18} strokeWidth={1.75} aria-hidden="true" />
                <span>{en.result.share}</span>
              </button>
              <button
                type="button"
                onClick={onCreateAnother}
                className="pagio-btn-secondary type-control inline-flex h-12 cursor-pointer items-center justify-center rounded-[var(--radius-button)] px-5"
              >
                {en.result.createAnother}
              </button>
            </div>

            {actionNotice && (
              <p
                role="status"
                aria-live="polite"
                className="pagio-neu-inset-sm type-caption rounded-[var(--radius-input)] px-4 py-2.5 text-ink"
              >
                {actionNotice}
              </p>
            )}
          </div>

          {/* Static status preview switcher shown ONLY when inspecting ?screen=result without a real PDF */}
          {!hasPdf && (
            <div className="flex flex-col gap-2 border-t border-hairline pt-4">
              <span className="type-caption text-ink-muted">
                {en.result.previewStatusSwitcher} ({en.result.phaseBanner})
              </span>
              <div className="pagio-neu-track flex flex-wrap gap-1.5 rounded-[var(--radius-input)] p-1.5">
                {(['achieved', 'best', 'unachievable'] as const).map((id) => {
                  const activeState = resultStatus === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={activeState}
                      onClick={() => onChangeStatus(id)}
                      className={`pagio-press type-caption min-h-[38px] cursor-pointer rounded-[var(--radius-control)] px-3 ${
                        activeState
                          ? 'pagio-neu-chip-active'
                          : 'border border-transparent bg-transparent text-ink-muted hover:text-ink'
                      }`}
                    >
                      {en.result.statuses[id].label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
