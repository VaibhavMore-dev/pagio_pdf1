'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { en } from '@/lib/copy/en';

interface PdfPreviewProps {
  pdfBytes: Uint8Array;
  pageNumber: number; // 1-indexed
  onPageCountDetected?: (count: number) => void;
  dimensionLabel?: string;
}

interface PdfJsDocument {
  numPages: number;
  getPage: (num: number) => Promise<PdfJsPage>;
  cleanup?: (keepLoadedFonts?: boolean) => Promise<void>;
  destroy?: () => Promise<void>;
}

interface PdfJsPage {
  getViewport: (opts: { scale: number }) => { width: number; height: number };
  render: (opts: {
    canvas: HTMLCanvasElement;
    canvasContext: CanvasRenderingContext2D;
    viewport: { width: number; height: number };
  }) => { promise: Promise<void>; cancel: () => void };
}

interface PdfJsModule {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument: (src: { data: Uint8Array }) => {
    promise: Promise<PdfJsDocument>;
    destroy: () => Promise<void>;
  };
}

/**
 * Lazy-loaded PDF.js preview displaying the ACTUAL generated PDF bytes.
 * - Uses self-hosted worker at /workers/pdf.worker.min.mjs (zero CDN requests).
 * - Clones pdfBytes with .slice() so worker buffer transfer never detaches downloadable PDF bytes.
 * - Renders only the active page at capped DPR and destroys tasks cleanly on change/unmount.
 */
export function PdfPreview({
  pdfBytes,
  pageNumber,
  onPageCountDetected,
  dimensionLabel,
}: PdfPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const docRef = useRef<PdfJsDocument | null>(null);
  const renderTaskRef = useRef<{ cancel: () => void } | null>(null);
  const [docVersion, setDocVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [rendering, setRendering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pageSizeCss, setPageSizeCss] = useState<{ w: number; h: number } | null>(null);

  const onCountRef = useRef(onPageCountDetected);
  useEffect(() => {
    onCountRef.current = onPageCountDetected;
  }, [onPageCountDetected]);

  // Load PDF document whenever pdfBytes changes
  useEffect(() => {
    let cancelled = false;
    let loadingTask: { promise: Promise<PdfJsDocument>; destroy: () => Promise<void> } | null = null;

    async function openDoc() {
      setLoading(true);
      setError(null);
      try {
        const pdfjs = (await import('pdfjs-dist/build/pdf.mjs')) as unknown as PdfJsModule;
        if (cancelled) return;

        pdfjs.GlobalWorkerOptions.workerSrc = '/workers/pdf.worker.min.mjs';

        // CRITICAL: clone bytes so transferring buffer to PDF.js worker never detaches downloadable bytes
        const safeCopy = pdfBytes.slice();
        loadingTask = pdfjs.getDocument({ data: safeCopy });
        const doc = await loadingTask.promise;
        if (cancelled) {
          if (typeof doc.cleanup === 'function') await doc.cleanup().catch(() => {});
          if (loadingTask && typeof loadingTask.destroy === 'function') {
            await loadingTask.destroy().catch(() => {});
          }
          return;
        }

        docRef.current = doc;
        onCountRef.current?.(doc.numPages);
        setDocVersion((v) => v + 1);
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Could not render PDF preview in this browser.'
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void openDoc();

    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
      renderTaskRef.current = null;
      const prevDoc = docRef.current;
      docRef.current = null;
      if (prevDoc) {
        if (typeof prevDoc.cleanup === 'function') {
          void prevDoc.cleanup().catch(() => {});
        }
        if (typeof prevDoc.destroy === 'function') {
          void prevDoc.destroy().catch(() => {});
        }
      }
      if (loadingTask && typeof loadingTask.destroy === 'function') {
        void loadingTask.destroy().catch(() => {});
      }
    };
  }, [pdfBytes]);

  // Render strictly the currently selected page
  useEffect(() => {
    const doc = docRef.current;
    const canvas = canvasRef.current;
    if (!doc || !canvas || docVersion === 0) return;

    let cancelled = false;
    const safePage = Math.max(1, Math.min(pageNumber, doc.numPages));

    async function renderPage() {
      renderTaskRef.current?.cancel();
      renderTaskRef.current = null;
      setRendering(true);
      setError(null);

      try {
        const page = await doc!.getPage(safePage);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const isLandscape = baseViewport.width > baseViewport.height;
        const maxDisplayWidth = isLandscape ? 380 : 310;
        const displayScale = maxDisplayWidth / Math.max(1, baseViewport.width);
        const dpr = Math.min(
          typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
          2
        );

        const cssViewport = page.getViewport({ scale: displayScale });
        const renderViewport = page.getViewport({ scale: displayScale * dpr });

        canvas!.width = Math.max(1, Math.floor(renderViewport.width));
        canvas!.height = Math.max(1, Math.floor(renderViewport.height));
        setPageSizeCss({
          w: Math.round(cssViewport.width),
          h: Math.round(cssViewport.height),
        });

        const ctx = canvas!.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context unavailable for PDF preview.');

        const task = page.render({
          canvas: canvas!,
          canvasContext: ctx,
          viewport: renderViewport,
        });
        renderTaskRef.current = task;
        await task.promise;
        renderTaskRef.current = null;
      } catch (err) {
        if (cancelled) return;
        const name = err instanceof Error ? err.name : '';
        if (name === 'RenderingCancelledException') return;
        setError(
          err instanceof Error
            ? err.message
            : 'Could not render this PDF page preview.'
        );
      } finally {
        if (!cancelled) setRendering(false);
      }
    }

    void renderPage();

    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
      renderTaskRef.current = null;
    };
  }, [docVersion, pageNumber]);

  return (
    <figure className="flex flex-col items-center gap-3">
      <div className="relative flex items-center justify-center rounded-[var(--radius-sheet)] bg-paper p-0 pagio-sheet-shadow">
        {error ? (
          <div
            role="alert"
            className="flex w-[280px] flex-col items-center gap-2 rounded-[var(--radius-sheet)] border border-danger/25 bg-paper px-5 py-8 text-center"
          >
            <AlertCircle size={20} strokeWidth={1.75} className="text-danger" aria-hidden="true" />
            <span className="type-control text-ink">{en.result.previewErrorTitle}</span>
            <span className="type-caption text-ink-muted">{error}</span>
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-[var(--radius-sheet)] bg-paper">
            <canvas
              ref={canvasRef}
              aria-label={en.result.pdfPreviewCanvasAria(pageNumber)}
              style={
                pageSizeCss
                  ? { width: `${pageSizeCss.w}px`, height: `${pageSizeCss.h}px` }
                  : { width: '280px', height: '396px' }
              }
              className="block max-w-full bg-paper"
            />
            {(loading || rendering) && (
              <div
                role="status"
                aria-live="polite"
                className="pointer-events-none absolute inset-0 flex items-center justify-center bg-paper/75"
              >
                <span className="type-caption text-ink-muted">
                  {en.result.previewLoading}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {dimensionLabel && (
        <figcaption className="type-caption tabular-nums text-ink-muted">
          {dimensionLabel}
        </figcaption>
      )}
    </figure>
  );
}
