import {
  startImageProcessingBatch,
  type BatchItemError,
} from '@/lib/image-processor-client';
import type {
  ProcessedImageResult,
  ProcessImageInput,
} from '@/lib/image-processor-core';
import { QUALITY_PROFILES } from '@/lib/image-transform';
import {
  buildPdfFromPreparedImages,
  type PdfBuildPageInput,
  type PdfBuiltPageSummary,
} from '@/lib/pdf-builder';
import {
  classifyCompressionStatus,
  computeAdjustedQuality,
  computePageByteBudgets,
  DPI_STEP_SEQUENCE,
  dpiToMaxEdgePx,
  estimateImageComplexity,
  getCompressionRecommendation,
  MAX_OPTIMIZATION_PASSES,
  MIN_DPI,
  QUALITY_FLOOR,
  type CompressionStatusId,
} from '@/lib/pdf-layout';
import {
  normalizePdfFilename,
  resolveTargetBytes,
  type PdfSettings,
} from '@/lib/sheet';

export type PdfGenerationStage =
  | 'preparing-images'
  | 'building-pdf'
  | 'optimizing'
  | 'preparing-preview';

export interface PdfGenerationProgress {
  stage: PdfGenerationStage;
  currentPage: number;
  totalPages: number;
  filename: string;
  pass?: number;
  maxPasses?: number;
  lastMeasuredBytes?: number;
}

export interface PdfGenerationOutcome {
  pdfBytes: Uint8Array;
  pdfBlob: Blob;
  filename: string;
  actualBytes: number;
  originalBytes: number;
  targetBytes: number | null;
  hasTarget: boolean;
  status: CompressionStatusId;
  recommendation: string | null;
  pageCount: number;
  passesRun: number;
  hitQualityFloor: boolean;
  finalQuality: number;
  finalDpi: number;
  engineUsed: 'worker-offscreen' | 'html-canvas-fallback';
  passthroughCount: number;
  iccPreservedCount: number;
  reencodedCount: number;
  totalDurationMs: number;
  pageSummaries: PdfBuiltPageSummary[];
  errors: BatchItemError[];
  cancelled: boolean;
}

export interface ActivePdfJobHandle {
  promise: Promise<PdfGenerationOutcome>;
  cancel: () => void;
}

let activeJob: { cancelled: boolean; promise: Promise<unknown> } | null = null;

function presetToInitialDpi(quality: PdfSettings['quality']): number {
  if (quality === 'high') return 300;
  if (quality === 'balanced') return 200;
  return 150;
}

async function toPdfBuildInputs(
  results: ProcessedImageResult[]
): Promise<PdfBuildPageInput[]> {
  const inputs: PdfBuildPageInput[] = [];
  for (const r of results) {
    const buf = await r.blob.arrayBuffer();
    inputs.push({
      id: r.id,
      filename: r.filename,
      bytes: new Uint8Array(buf),
      mimeType: r.mimeType,
      widthPx: r.widthPx,
      heightPx: r.heightPx,
    });
  }
  return inputs;
}

function makeCancelledOutcome(
  filename: string,
  originalBytes: number,
  targetBytes: number | null,
  startMs: number
): PdfGenerationOutcome {
  return {
    pdfBytes: new Uint8Array(),
    pdfBlob: new Blob([], { type: 'application/pdf' }),
    filename,
    actualBytes: 0,
    originalBytes,
    targetBytes,
    hasTarget: targetBytes !== null,
    status: 'achieved',
    recommendation: null,
    pageCount: 0,
    passesRun: 0,
    hitQualityFloor: false,
    finalQuality: 0,
    finalDpi: 0,
    engineUsed: 'worker-offscreen',
    passthroughCount: 0,
    iccPreservedCount: 0,
    reencodedCount: 0,
    totalDurationMs: Math.round(performance.now() - startMs),
    pageSummaries: [],
    errors: [],
    cancelled: true,
  };
}

/**
 * Full on-device PDF generation & target-size optimization pipeline (Phase 1C).
 *
 * Guarantees:
 * - Blocks duplicate concurrent jobs.
 * - Always renders from ORIGINAL source Blobs (never repeatedly re-encodes outputs).
 * - Measures real serialized PDF bytes via @cantoo/pdf-lib (never estimates).
 * - Runs up to 6 optimization passes honoring floors: quality >= 0.45, resolution >= 96 DPI.
 * - Preserves ICC profiles on untouched lossless JPEG passthrough pages.
 * - Reports genuine progress and supports clean cancellation.
 */
export function startPdfGeneration(
  sourceItems: ProcessImageInput[],
  settings: PdfSettings,
  onProgress?: (progress: PdfGenerationProgress) => void
): ActivePdfJobHandle {
  const priorJob = activeJob;
  if (priorJob && !priorJob.cancelled) {
    return {
      promise: Promise.reject(
        new Error('Another PDF creation job is already running.')
      ),
      cancel: () => {},
    };
  }

  const startMs = performance.now();
  const filename = normalizePdfFilename(settings.filename);
  const originalBytes = sourceItems.reduce((sum, item) => sum + item.blob.size, 0);
  const targetBytes = resolveTargetBytes(settings);
  const totalPages = sourceItems.length;

  let activeCancelFn: (() => void) | null = null;
  const jobRecord = {
    cancelled: false,
    promise: Promise.resolve() as Promise<unknown>,
  };
  activeJob = jobRecord;

  const cancel = () => {
    if (jobRecord.cancelled) return;
    jobRecord.cancelled = true;
    activeCancelFn?.();
  };

  const promise = (async (): Promise<PdfGenerationOutcome> => {
    try {
      // Wait for any just-cancelled prior job's worker teardown to finish cleanly
      if (priorJob) {
        await priorJob.promise.catch(() => {});
        if (jobRecord.cancelled) {
          return makeCancelledOutcome(filename, originalBytes, targetBytes, startMs);
        }
      }
      const baseProfile = QUALITY_PROFILES[settings.quality];
      let dpiIndex = 0; // index into DPI_STEP_SEQUENCE when stepping down
      let currentDpi = presetToInitialDpi(settings.quality);
      let currentMaxEdge = baseProfile.maxEdgePx;
      let perPageQualities = sourceItems.map(() => baseProfile.jpegQuality);
      let engineUsed: 'worker-offscreen' | 'html-canvas-fallback' = 'worker-offscreen';
      let allErrors: BatchItemError[] = [];

      interface CandidateBuild {
        pdfBytes: Uint8Array;
        pageSummaries: PdfBuiltPageSummary[];
        results: ProcessedImageResult[];
        pass: number;
        qualityAvg: number;
        dpi: number;
        hitFloor: boolean;
      }

      let bestPassing: CandidateBuild | null = null;
      let smallestOverall: CandidateBuild | null = null;
      let passesRun = 0;

      const maxPasses = targetBytes !== null ? MAX_OPTIMIZATION_PASSES : 1;

      for (let pass = 1; pass <= maxPasses; pass++) {
        if (jobRecord.cancelled) {
          return makeCancelledOutcome(filename, originalBytes, targetBytes, startMs);
        }

        passesRun = pass;

        // Build per-pass inputs strictly from ORIGINAL source Blobs
        const passInputs: ProcessImageInput[] = sourceItems.map((item, idx) => {
          if (pass > 1) {
            // Force explicit quality & edge overrides so passthrough bypasses safely
            return {
              ...item,
              qualityPreset: 'balanced',
              maxEdgePx: currentMaxEdge,
              jpegQuality: Math.max(QUALITY_FLOOR, Math.min(0.92, perPageQualities[idx])),
            };
          }
          if (targetBytes !== null) {
            return {
              ...item,
              qualityPreset: settings.quality,
              maxEdgePx: currentMaxEdge,
              jpegQuality: Math.max(QUALITY_FLOOR, Math.min(0.92, perPageQualities[idx])),
            };
          }
          return {
            ...item,
            qualityPreset: settings.quality,
          };
        });

        const batchHandle = startImageProcessingBatch(passInputs, {
          onProgress: (update) => {
            if (jobRecord.cancelled) return;
            onProgress?.({
              stage: pass === 1 ? 'preparing-images' : 'optimizing',
              currentPage: update.current,
              totalPages: update.total,
              filename: update.filename,
              pass: targetBytes !== null ? pass : undefined,
              maxPasses: targetBytes !== null ? MAX_OPTIMIZATION_PASSES : undefined,
              lastMeasuredBytes: smallestOverall?.pdfBytes.byteLength,
            });
          },
        });
        activeCancelFn = batchHandle.cancel;

        const batchOutcome = await batchHandle.promise;
        activeCancelFn = null;

        if (jobRecord.cancelled || batchOutcome.cancelled) {
          return makeCancelledOutcome(filename, originalBytes, targetBytes, startMs);
        }

        engineUsed = batchOutcome.engineUsed;
        if (pass === 1) {
          allErrors = batchOutcome.errors;
        }

        if (batchOutcome.results.length === 0) {
          const reason =
            batchOutcome.errors[0]?.reason ?? 'No images could be prepared for the PDF.';
          throw new Error(reason);
        }

        onProgress?.({
          stage: pass === 1 ? 'building-pdf' : 'optimizing',
          currentPage: totalPages,
          totalPages,
          filename,
          pass: targetBytes !== null ? pass : undefined,
          maxPasses: targetBytes !== null ? MAX_OPTIMIZATION_PASSES : undefined,
          lastMeasuredBytes: smallestOverall?.pdfBytes.byteLength,
        });

        const pdfInputs = await toPdfBuildInputs(batchOutcome.results);
        if (jobRecord.cancelled) {
          return makeCancelledOutcome(filename, originalBytes, targetBytes, startMs);
        }

        const built = await buildPdfFromPreparedImages(pdfInputs, settings);
        if (jobRecord.cancelled) {
          return makeCancelledOutcome(filename, originalBytes, targetBytes, startMs);
        }

        const actualBytes = built.pdfBytes.byteLength;
        const avgQuality =
          perPageQualities.reduce((sum, q) => sum + q, 0) /
          Math.max(1, perPageQualities.length);
        const atFloor =
          perPageQualities.every((q) => q <= QUALITY_FLOOR + 0.005) &&
          currentDpi <= MIN_DPI;

        const candidate: CandidateBuild = {
          pdfBytes: built.pdfBytes,
          pageSummaries: built.pageSummaries,
          results: batchOutcome.results,
          pass,
          qualityAvg: Math.round(avgQuality * 100) / 100,
          dpi: currentDpi,
          hitFloor: atFloor,
        };

        if (
          !smallestOverall ||
          actualBytes < smallestOverall.pdfBytes.byteLength
        ) {
          smallestOverall = candidate;
        }

        // Case 1: No target requested — finish after single clean build
        if (targetBytes === null) {
          bestPassing = candidate;
          break;
        }

        // Case 2: Actual measured PDF fits inside decimal-SI target!
        if (actualBytes <= targetBytes) {
          bestPassing = candidate;
          break;
        }

        // Case 3: Floor reached — stop honestly rather than degrading readability
        if (atFloor || pass === maxPasses) {
          break;
        }

        // Compute complexity-weighted per-page byte budgets using measured page bytes
        const complexities = batchOutcome.results.map((r) =>
          estimateImageComplexity(r.widthPx, r.heightPx, r.bytes)
        );
        const budgets = computePageByteBudgets(
          targetBytes,
          complexities,
          settings.pageNumbers
        );

        const nextQualities = batchOutcome.results.map((r, idx) =>
          computeAdjustedQuality(
            perPageQualities[idx] ?? baseProfile.jpegQuality,
            r.bytes,
            budgets[idx] ?? 20_000
          )
        );

        const qualityStillCanDrop = nextQualities.some(
          (q, idx) => q < (perPageQualities[idx] ?? 0.9) - 0.02
        );

        if (qualityStillCanDrop) {
          perPageQualities = nextQualities;
          // If budget ratio is severely over (> 2.2×), step resolution concurrently to converge within 6 passes
          if (actualBytes > targetBytes * 2.2 && dpiIndex < DPI_STEP_SEQUENCE.length - 1) {
            const nextDpi = DPI_STEP_SEQUENCE[dpiIndex];
            if (nextDpi < currentDpi) {
              currentDpi = nextDpi;
              currentMaxEdge = dpiToMaxEdgePx(currentDpi, settings.pageSize);
            }
            dpiIndex += 1;
          }
        } else {
          // Qualities hit floor -> step down resolution: 200 -> 150 -> 120 -> 96 DPI
          while (
            dpiIndex < DPI_STEP_SEQUENCE.length &&
            DPI_STEP_SEQUENCE[dpiIndex] >= currentDpi
          ) {
            dpiIndex += 1;
          }
          if (dpiIndex < DPI_STEP_SEQUENCE.length) {
            currentDpi = DPI_STEP_SEQUENCE[dpiIndex];
            currentMaxEdge = dpiToMaxEdgePx(currentDpi, settings.pageSize);
            dpiIndex += 1;
            // Reset quality slightly above floor on the smaller canvas for cleaner text
            perPageQualities = sourceItems.map(() =>
              currentDpi <= MIN_DPI ? QUALITY_FLOOR : Math.max(QUALITY_FLOOR, 0.58)
            );
          } else {
            perPageQualities = sourceItems.map(() => QUALITY_FLOOR);
            currentDpi = MIN_DPI;
            currentMaxEdge = dpiToMaxEdgePx(MIN_DPI, settings.pageSize);
          }
        }
      }

      const chosen = bestPassing ?? smallestOverall;
      if (!chosen) {
        throw new Error('Could not build PDF document.');
      }

      onProgress?.({
        stage: 'preparing-preview',
        currentPage: chosen.pageSummaries.length,
        totalPages: chosen.pageSummaries.length,
        filename,
        pass: targetBytes !== null ? passesRun : undefined,
        maxPasses: targetBytes !== null ? MAX_OPTIMIZATION_PASSES : undefined,
        lastMeasuredBytes: chosen.pdfBytes.byteLength,
      });

      const actualBytes = chosen.pdfBytes.byteLength;
      const status: CompressionStatusId =
        targetBytes === null
          ? 'achieved'
          : classifyCompressionStatus(actualBytes, targetBytes);
      const recommendation =
        targetBytes === null
          ? null
          : getCompressionRecommendation(
              status,
              chosen.pageSummaries.length,
              actualBytes,
              targetBytes
            );

      const passthroughCount = chosen.results.filter(
        (r) => r.path === 'lossless-passthrough'
      ).length;
      const iccPreservedCount = chosen.results.filter((r) => r.iccPreserved).length;
      const reencodedCount = chosen.results.length - passthroughCount;

      const copyBuf = new Uint8Array(chosen.pdfBytes).buffer;
      const pdfBlob = new Blob([copyBuf], { type: 'application/pdf' });

      return {
        pdfBytes: chosen.pdfBytes,
        pdfBlob,
        filename,
        actualBytes,
        originalBytes,
        targetBytes,
        hasTarget: targetBytes !== null,
        status,
        recommendation,
        pageCount: chosen.pageSummaries.length,
        passesRun,
        hitQualityFloor: chosen.hitFloor,
        finalQuality: chosen.qualityAvg,
        finalDpi: chosen.dpi,
        engineUsed,
        passthroughCount,
        iccPreservedCount,
        reencodedCount,
        totalDurationMs: Math.round(performance.now() - startMs),
        pageSummaries: chosen.pageSummaries,
        errors: allErrors,
        cancelled: false,
      };
    } finally {
      if (activeJob === jobRecord) {
        activeJob = null;
      }
      activeCancelFn = null;
    }
  })();

  jobRecord.promise = promise;

  return { promise, cancel };
}
