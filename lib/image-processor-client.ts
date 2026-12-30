import {
  processSingleImage,
  type ProcessImageInput,
  type ProcessedImageResult,
} from '@/lib/image-processor-core';
import type { WorkerResponseMessage } from '@/workers/image-processor.worker';

export interface BatchProgressUpdate {
  current: number;
  total: number;
  pageId: string;
  filename: string;
}

export interface BatchItemError {
  pageId: string;
  filename: string;
  reason: string;
}

export interface BatchProcessingOutcome {
  results: ProcessedImageResult[];
  errors: BatchItemError[];
  cancelled: boolean;
  engineUsed: 'worker-offscreen' | 'html-canvas-fallback';
  totalDurationMs: number;
}

export interface ActiveBatchHandle {
  promise: Promise<BatchProcessingOutcome>;
  cancel: () => void;
}

let runningBatch = false;

function createJobId(): string {
  return `job-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

async function runFallbackBatch(
  items: ProcessImageInput[],
  isCancelled: () => boolean,
  onProgress?: (update: BatchProgressUpdate) => void,
  startMs = performance.now()
): Promise<BatchProcessingOutcome> {
  const results: ProcessedImageResult[] = [];
  const errors: BatchItemError[] = [];

  for (let i = 0; i < items.length; i++) {
    if (isCancelled()) {
      return {
        results,
        errors,
        cancelled: true,
        engineUsed: 'html-canvas-fallback',
        totalDurationMs: Math.round(performance.now() - startMs),
      };
    }

    const item = items[i];
    onProgress?.({
      current: i + 1,
      total: items.length,
      pageId: item.id,
      filename: item.filename,
    });

    try {
      const result = await processSingleImage(item, { mode: 'html-canvas' });
      if (isCancelled()) {
        return {
          results,
          errors,
          cancelled: true,
          engineUsed: 'html-canvas-fallback',
          totalDurationMs: Math.round(performance.now() - startMs),
        };
      }
      results.push(result);
    } catch (err) {
      errors.push({
        pageId: item.id,
        filename: item.filename,
        reason: err instanceof Error ? err.message : 'Failed to process image.',
      });
    }
  }

  return {
    results,
    errors,
    cancelled: false,
    engineUsed: 'html-canvas-fallback',
    totalDurationMs: Math.round(performance.now() - startMs),
  };
}

/**
 * Starts a sequential on-device image-processing batch (Phase 1B).
 * Loaded dynamically on demand so initial homepage JS remains lean (<= 170 KB gzipped).
 *
 * Guarantees:
 * - Blocks simultaneous duplicate processing jobs.
 * - Prefers dedicated self-hosted Web Worker + OffscreenCanvas.
 * - Gracefully falls back to HTMLCanvasElement if Worker/OffscreenCanvas is unavailable or crashes.
 * - Supports immediate cancellation (signal + worker termination).
 */
export function startImageProcessingBatch(
  items: ProcessImageInput[],
  options?: {
    onProgress?: (update: BatchProgressUpdate) => void;
    forceFallback?: boolean;
  }
): ActiveBatchHandle {
  if (runningBatch) {
    return {
      promise: Promise.reject(
        new Error('Another image processing job is already running.')
      ),
      cancel: () => {},
    };
  }

  const jobId = createJobId();
  const startMs = performance.now();
  let cancelled = false;
  let worker: Worker | null = null;
  let cancelResolve: (() => void) | null = null;

  runningBatch = true;

  const finish = () => {
    runningBatch = false;
    if (worker) {
      worker.terminate();
      worker = null;
    }
  };

  const promise = new Promise<BatchProcessingOutcome>(async (resolve) => {
    const canUseWorker =
      !options?.forceFallback &&
      typeof window !== 'undefined' &&
      typeof Worker !== 'undefined' &&
      typeof OffscreenCanvas !== 'undefined';

    if (!canUseWorker) {
      const outcome = await runFallbackBatch(
        items,
        () => cancelled,
        options?.onProgress,
        startMs
      );
      finish();
      resolve(outcome);
      return;
    }

    const results: ProcessedImageResult[] = [];
    const errors: BatchItemError[] = [];

    try {
      worker = new Worker(
        new URL('../workers/image-processor.worker.ts', import.meta.url),
        { type: 'module' }
      );
    } catch {
      const outcome = await runFallbackBatch(
        items,
        () => cancelled,
        options?.onProgress,
        startMs
      );
      finish();
      resolve(outcome);
      return;
    }

    const activeWorker = worker;

    const fallbackAndFinish = async () => {
      activeWorker.terminate();
      worker = null;
      const remaining = items.filter(
        (item) =>
          !results.some((r) => r.id === item.id) &&
          !errors.some((e) => e.pageId === item.id)
      );
      const tail = await runFallbackBatch(
        remaining,
        () => cancelled,
        options?.onProgress,
        startMs
      );
      finish();
      resolve({
        results: [...results, ...tail.results],
        errors: [...errors, ...tail.errors],
        cancelled: tail.cancelled,
        engineUsed: 'html-canvas-fallback',
        totalDurationMs: Math.round(performance.now() - startMs),
      });
    };

    cancelResolve = () => {
      finish();
      resolve({
        results,
        errors,
        cancelled: true,
        engineUsed: 'worker-offscreen',
        totalDurationMs: Math.round(performance.now() - startMs),
      });
    };

    activeWorker.addEventListener('error', () => {
      if (cancelled) {
        cancelResolve?.();
        return;
      }
      // Recover gracefully via HTMLCanvas fallback if worker crashes unexpectedly
      void fallbackAndFinish();
    });

    activeWorker.addEventListener('message', (event: MessageEvent<WorkerResponseMessage>) => {
      const msg = event.data;
      if (!msg) return;

      if (msg.type === 'fallback-required' && msg.jobId === jobId) {
        void fallbackAndFinish();
        return;
      }

      if (msg.type === 'progress' && msg.jobId === jobId) {
        options?.onProgress?.({
          current: msg.current,
          total: msg.total,
          pageId: msg.pageId,
          filename: msg.filename,
        });
        return;
      }

      if (msg.type === 'item-done' && msg.jobId === jobId) {
        results.push(msg.result);
        return;
      }

      if (msg.type === 'item-error' && msg.jobId === jobId) {
        errors.push({
          pageId: msg.pageId,
          filename: msg.filename,
          reason: msg.reason,
        });
        return;
      }

      if (msg.type === 'cancelled' && msg.jobId === jobId) {
        finish();
        resolve({
          results,
          errors,
          cancelled: true,
          engineUsed: 'worker-offscreen',
          totalDurationMs: Math.round(performance.now() - startMs),
        });
        return;
      }

      if (msg.type === 'complete' && msg.jobId === jobId) {
        finish();
        resolve({
          results,
          errors,
          cancelled: false,
          engineUsed: 'worker-offscreen',
          totalDurationMs: Math.round(performance.now() - startMs),
        });
      }
    });

    activeWorker.postMessage({
      type: 'process-batch',
      jobId,
      items,
    });
  });

  const cancel = () => {
    if (cancelled) return;
    cancelled = true;
    if (worker) {
      try {
        worker.postMessage({ type: 'cancel', jobId });
      } catch {
        // Ignore post errors if worker already crashed
      }
      // Guarantee immediate termination & resolution even if worker is mid-decode
      window.setTimeout(() => {
        if (runningBatch) {
          cancelResolve?.();
        }
      }, 60);
    }
  };

  return { promise, cancel };
}
