'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { en } from '@/lib/copy/en';
import type { DemoPageItem } from '@/lib/demo-pages';
import type {
  PdfGenerationOutcome,
  PdfGenerationProgress,
} from '@/lib/pdf-pipeline';
import { formatBytesSI, resolveSheetGeometry, type PdfSettings } from '@/lib/sheet';
import { PaperSheet } from '@/components/sheet/PaperSheet';

interface GeneratingScreenProps {
  pages: DemoPageItem[];
  settings: PdfSettings;
  onCancel: () => void;
  onComplete: (outcome: PdfGenerationOutcome) => void;
}

/**
 * Phase 1C on-device PDF generation & optimization screen.
 * Dynamically imports @/lib/pdf-pipeline on demand so initial homepage JS stays <= 170 KB gzipped.
 * Reports genuine stage progress, real pass counts, last measured bytes, and supports Cancel.
 */
export function GeneratingScreen({
  pages,
  settings,
  onCancel,
  onComplete,
}: GeneratingScreenProps) {
  const [progress, setProgress] = useState<PdfGenerationProgress>({
    stage: 'preparing-images',
    currentPage: 1,
    totalPages: Math.max(1, pages.length),
    filename: pages[0]?.filename ?? '',
  });
  const [fatalError, setFatalError] = useState<string | null>(null);
  const [runCount, setRunCount] = useState(0);

  const cancelRef = useRef<(() => void) | null>(null);
  const onCompleteRef = useRef(onComplete);
  const pagesRef = useRef(pages);
  const settingsRef = useRef(settings);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);
  useEffect(() => {
    pagesRef.current = pages;
    settingsRef.current = settings;
  }, [pages, settings]);

  useEffect(() => {
    let disposed = false;
    const jobPages = pagesRef.current;
    const jobSettings = settingsRef.current;
    const jobTotal = Math.max(1, jobPages.length);

    async function run() {
      setFatalError(null);
      setProgress({
        stage: 'preparing-images',
        currentPage: 1,
        totalPages: jobTotal,
        filename: jobPages[0]?.filename ?? '',
      });

      try {
        // Resolve source blobs (user files stay untouched; local demo photos fetched strictly same-origin)
        const preparedInputs = [];
        for (const page of jobPages) {
          if (disposed) return;
          let blob = page.originalBlob;
          if (!blob) {
            const resp = await fetch(page.src);
            if (!resp.ok) throw new Error(`Could not load local image ${page.filename}.`);
            blob = await resp.blob();
          }
          preparedInputs.push({
            id: page.id,
            filename: page.filename,
            blob,
            mimeType: page.mimeType,
            exifOrientation: page.exifOrientation ?? 1,
            rotationDeg: page.rotationDeg,
            crop: page.crop,
            qualityPreset: jobSettings.quality,
          });
        }

        if (disposed || preparedInputs.length === 0) return;

        // Dynamically import PDF generation orchestrator (keeps @cantoo/pdf-lib out of initial home bundle)
        const { startPdfGeneration } = await import('@/lib/pdf-pipeline');
        if (disposed) return;

        const handle = startPdfGeneration(preparedInputs, jobSettings, (update) => {
          if (disposed) return;
          setProgress(update);
        });
        cancelRef.current = handle.cancel;

        const outcome = await handle.promise;
        cancelRef.current = null;
        if (disposed || outcome.cancelled) return;

        onCompleteRef.current(outcome);
      } catch (err) {
        if (disposed) return;
        setFatalError(
          err instanceof Error ? err.message : 'Unexpected error while creating PDF.'
        );
      }
    }

    void run();

    return () => {
      disposed = true;
      cancelRef.current?.();
      cancelRef.current = null;
    };
  }, [runCount]);

  const active = pages[Math.min(progress.currentPage - 1, pages.length - 1)] ?? pages[0];
  const geometry = resolveSheetGeometry(
    settings.pageSize,
    settings.orientation,
    settings.margin,
    active && active.heightPx > 0 ? active.widthPx / active.heightPx : 0.75
  );

  const stageLabel =
    progress.stage === 'preparing-images'
      ? en.generating.stages['preparing-images'](progress.currentPage, progress.totalPages)
      : progress.stage === 'building-pdf'
      ? en.generating.stages['building-pdf']
      : progress.stage === 'optimizing'
      ? en.generating.stages.optimizing(progress.pass, progress.maxPasses)
      : en.generating.stages['preparing-preview'];

  const progressFraction =
    progress.stage === 'preparing-images'
      ? progress.currentPage / Math.max(1, progress.totalPages)
      : progress.stage === 'building-pdf'
      ? 0.92
      : progress.stage === 'optimizing'
      ? Math.min(0.95, (progress.pass ?? 1) / Math.max(1, progress.maxPasses ?? 6))
      : 1;

  const handleCancelClick = () => {
    cancelRef.current?.();
    cancelRef.current = null;
    onCancel();
  };

  return (
    <div className="pagio-desk-atmosphere flex min-h-svh flex-col text-ink">
      <header className="pagio-bar sticky top-0 z-20 flex h-14 items-center justify-between border-b border-hairline/70 px-5">
        <span className="type-heading text-ink">{en.brand}</span>
        <span className="type-caption text-ink-muted">{en.generating.title}</span>
      </header>

      <main className="mx-auto flex w-full max-w-[500px] flex-1 flex-col items-center justify-center gap-6 px-5 py-10 text-center">
        {fatalError ? (
          <div
            role="alert"
            className="pagio-neu-raised flex w-full flex-col items-center gap-4 rounded-[var(--radius-workspace)] p-6 sm:p-7"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-input)] bg-danger-soft text-danger">
              <AlertCircle size={24} strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-1.5">
              <h1 className="type-heading text-ink">{en.generating.errorTitle}</h1>
              <p className="type-body text-ink-muted">{fatalError}</p>
            </div>
            <div className="flex w-full flex-col gap-2.5 pt-2 sm:flex-row">
              <button
                type="button"
                onClick={handleCancelClick}
                className="pagio-btn-secondary type-control inline-flex h-12 w-full shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-button)] px-5 sm:w-auto sm:flex-1"
              >
                {en.generating.backToEditor}
              </button>
              <button
                type="button"
                onClick={() => setRunCount((c) => c + 1)}
                className="pagio-btn-primary type-control inline-flex h-12 w-full shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-button)] px-5 sm:w-auto sm:flex-1"
              >
                {en.generating.retry}
              </button>
            </div>
          </div>
        ) : (
          <div className="pagio-neu-raised-lg flex w-full flex-col items-center gap-6 rounded-[var(--radius-workspace)] px-6 py-8 sm:px-8 sm:py-10">
            {active && (
              <div className="pagio-neu-inset flex w-full items-center justify-center rounded-[var(--radius-panel)] px-4 py-6">
                <PaperSheet
                  geometry={geometry}
                  selected
                  showMarginGuide
                  imageFit={settings.imageFit}
                  pageNumber={settings.pageNumbers ? progress.currentPage : undefined}
                  maxWidthClass={
                    geometry.resolvedOrientation === 'landscape'
                      ? 'max-w-[260px]'
                      : 'max-w-[172px]'
                  }
                  image={{
                    src: active.src,
                    alt: active.alt,
                    rotationDeg: active.rotationDeg,
                    crop: active.crop,
                  }}
                />
              </div>
            )}

            <div className="flex w-full max-w-[340px] flex-col gap-3">
              <div className="flex flex-col items-center gap-1">
                <h1 className="type-heading text-ink">{en.generating.title}</h1>
                <span
                  className="type-control tabular-nums text-accent"
                  role="status"
                  aria-live="polite"
                >
                  {stageLabel}
                </span>
              </div>

              {/* Recessed Neumorphic progress track with Deep Teal fill */}
              <div
                role="progressbar"
                aria-label={en.generating.title}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progressFraction * 100)}
                className="pagio-neu-inset-sm h-2.5 w-full overflow-hidden rounded-full"
              >
                <div
                  className="pagio-progress-fill h-full w-full rounded-full bg-accent"
                  style={{ transform: `scaleX(${progressFraction})` }}
                />
              </div>

              <div className="flex flex-col gap-0.5">
                {progress.filename && (
                  <span className="type-caption truncate tabular-nums text-ink-muted">
                    {progress.filename}
                  </span>
                )}
                {progress.lastMeasuredBytes !== undefined && progress.lastMeasuredBytes > 0 && (
                  <span className="type-caption tabular-nums text-ink-subtle">
                    {en.generating.measuredSoFar(formatBytesSI(progress.lastMeasuredBytes))}
                  </span>
                )}
              </div>
            </div>

            <p className="type-caption max-w-[38ch] text-ink-subtle">
              {en.generating.keepingOnDevice} {en.generating.phaseNote}
            </p>

            <div className="flex w-full max-w-[360px] flex-col gap-2.5 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={handleCancelClick}
                className="pagio-btn-secondary type-control inline-flex h-12 w-full shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-[var(--radius-button)] px-6 sm:w-auto"
              >
                {en.generating.cancel}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
