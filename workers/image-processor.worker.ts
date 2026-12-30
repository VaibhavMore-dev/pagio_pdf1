/// <reference lib="webworker" />

import {
  processSingleImage,
  type ProcessImageInput,
  type ProcessedImageResult,
} from '@/lib/image-processor-core';

export type WorkerRequestMessage =
  | {
      type: 'process-batch';
      jobId: string;
      items: ProcessImageInput[];
    }
  | {
      type: 'cancel';
      jobId: string;
    };

export type WorkerResponseMessage =
  | {
      type: 'fallback-required';
      jobId: string;
      reason: string;
    }
  | {
      type: 'busy';
      activeJobId: string;
    }
  | {
      type: 'progress';
      jobId: string;
      current: number;
      total: number;
      pageId: string;
      filename: string;
    }
  | {
      type: 'item-done';
      jobId: string;
      result: ProcessedImageResult;
    }
  | {
      type: 'item-error';
      jobId: string;
      pageId: string;
      filename: string;
      reason: string;
    }
  | {
      type: 'cancelled';
      jobId: string;
    }
  | {
      type: 'complete';
      jobId: string;
      processedCount: number;
      errorCount: number;
    };

let activeJobId: string | null = null;
const cancelledJobs = new Set<string>();

function post(message: WorkerResponseMessage): void {
  self.postMessage(message);
}

self.addEventListener('message', async (event: MessageEvent<WorkerRequestMessage>) => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === 'cancel') {
    cancelledJobs.add(msg.jobId);
    return;
  }

  if (msg.type === 'process-batch') {
    // Prevent simultaneous duplicate processing jobs
    if (activeJobId && activeJobId !== msg.jobId) {
      post({ type: 'busy', activeJobId });
      return;
    }

    if (typeof OffscreenCanvas === 'undefined') {
      post({
        type: 'fallback-required',
        jobId: msg.jobId,
        reason: 'OffscreenCanvas is not available in this Web Worker.',
      });
      return;
    }

    activeJobId = msg.jobId;
    const total = msg.items.length;
    let processedCount = 0;
    let errorCount = 0;

    try {
      for (let i = 0; i < total; i++) {
        if (cancelledJobs.has(msg.jobId)) {
          post({ type: 'cancelled', jobId: msg.jobId });
          return;
        }

        const item = msg.items[i];
        post({
          type: 'progress',
          jobId: msg.jobId,
          current: i + 1,
          total,
          pageId: item.id,
          filename: item.filename,
        });

        try {
          const result = await processSingleImage(item, { mode: 'offscreen' });
          if (cancelledJobs.has(msg.jobId)) {
            post({ type: 'cancelled', jobId: msg.jobId });
            return;
          }
          processedCount += 1;
          post({ type: 'item-done', jobId: msg.jobId, result });
        } catch (err) {
          errorCount += 1;
          post({
            type: 'item-error',
            jobId: msg.jobId,
            pageId: item.id,
            filename: item.filename,
            reason:
              err instanceof Error ? err.message : 'Unexpected image processing failure.',
          });
        }
      }

      post({ type: 'complete', jobId: msg.jobId, processedCount, errorCount });
    } finally {
      cancelledJobs.delete(msg.jobId);
      if (activeJobId === msg.jobId) {
        activeJobId = null;
      }
    }
  }
});
