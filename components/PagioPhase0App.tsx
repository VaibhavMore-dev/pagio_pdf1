'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { en } from '@/lib/copy/en';
import { INITIAL_DEMO_PAGES, type DemoPageItem } from '@/lib/demo-pages';
import {
  clearDraft,
  loadDraftSummary,
  loadFullDraft,
  saveDraft,
  type DraftPageRecord,
  type DraftSummary,
} from '@/lib/draft-db';
import { validateImageCandidate } from '@/lib/image-validation';
import { generateThumbnail, readFileHeaderBytes } from '@/lib/thumbnail-generator';
import {
  DEFAULT_PDF_SETTINGS,
  FULL_CROP,
  effectiveCropPixels,
  formatSettingsSummary,
  moveItem,
  rotateClockwise,
  type CropInsets,
  type PdfSettings,
} from '@/lib/sheet';
import {
  HomeDirectionA,
  type RejectedFileNotice,
} from '@/components/home/HomeDirectionA';
import { EditorWorkspace } from '@/components/editor/EditorWorkspace';
import { SettingsBottomSheet } from '@/components/editor/SettingsBottomSheet';
import type { PdfGenerationOutcome } from '@/lib/pdf-pipeline';
import type { ResultStatusId } from '@/components/screens/ResultScreen';
import type { ErrorKindId } from '@/components/screens/ErrorRecoveryScreen';

const CropOverlay = dynamic(
  () => import('@/components/editor/CropOverlay').then((m) => m.CropOverlay),
  { ssr: false }
);
const GeneratingScreen = dynamic(
  () => import('@/components/screens/GeneratingScreen').then((m) => m.GeneratingScreen),
  { ssr: false }
);
const ResultScreen = dynamic(
  () => import('@/components/screens/ResultScreen').then((m) => m.ResultScreen),
  { ssr: false }
);
const ErrorRecoveryScreen = dynamic(
  () => import('@/components/screens/ErrorRecoveryScreen').then((m) => m.ErrorRecoveryScreen),
  { ssr: false }
);

type ScreenId = 'home' | 'editor' | 'generating' | 'result' | 'errors';

function createPageId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `page-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function PagioPhase0App() {
  const [screen, setScreen] = useState<ScreenId>('home');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cropOpen, setCropOpen] = useState(false);
  const [errorKind, setErrorKind] = useState<ErrorKindId>('unsupported');
  const [resultStatus, setResultStatus] = useState<ResultStatusId>('achieved');

  const [pages, setPages] = useState<DemoPageItem[]>(() => INITIAL_DEMO_PAGES);
  const [activeIndex, setActiveIndex] = useState(0);
  const [settings, setSettings] = useState<PdfSettings>(() => DEFAULT_PDF_SETTINGS);

  const [isIngesting, setIsIngesting] = useState(false);
  const [rejectedFiles, setRejectedFiles] = useState<RejectedFileNotice[]>([]);
  const [draftSummary, setDraftSummary] = useState<DraftSummary | null>(null);
  const [pdfOutcome, setPdfOutcome] = useState<PdfGenerationOutcome | null>(null);

  const [deletedEntry, setDeletedEntry] = useState<{
    pages: DemoPageItem[];
    activeIndex: number;
    label: string;
  } | null>(null);
  const [announcement, setAnnouncement] = useState('');

  const objectUrlsRef = useRef<Set<string>>(new Set());
  const pagesRef = useRef<DemoPageItem[]>(pages);
  const ingestAbortRef = useRef(0);

  useEffect(() => {
    pagesRef.current = pages;
  }, [pages]);

  const trackObjectUrl = useCallback((blob: Blob): string => {
    const url = URL.createObjectURL(blob);
    objectUrlsRef.current.add(url);
    return url;
  }, []);

  // Revoke all tracked object URLs cleanly on unmount
  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
      urls.clear();
    };
  }, []);

  // Check for unexpired IndexedDB draft on initial mount
  useEffect(() => {
    let active = true;
    loadDraftSummary().then((summary) => {
      if (active && summary) {
        setDraftSummary(summary);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Support direct URL review parameters (?screen=editor|settings|crop|generating|result|errors&chrome=0)
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const params = new URLSearchParams(window.location.search);
      const s = params.get('screen');
      const err = params.get('errorKind');
      const rs = params.get('resultStatus');

      if (s === 'home' || s === 'editor' || s === 'generating' || s === 'result' || s === 'errors') {
        setScreen(s);
      } else if (s === 'settings') {
        setScreen('editor');
        setSettingsOpen(true);
      } else if (s === 'crop') {
        setScreen('editor');
        setCropOpen(true);
      }

      if (
        err === 'unsupported' ||
        err === 'oversize' ||
        err === 'draft' ||
        err === 'generation' ||
        err === 'empty'
      ) {
        setErrorKind(err);
      }

      if (rs === 'achieved' || rs === 'best' || rs === 'unachievable') {
        setResultStatus(rs);
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const hasUserFiles = pages.some((p) => p.source === 'file' && p.originalBlob);

  const announce = useCallback((msg: string) => setAnnouncement(msg), []);

  // Persist real user drafts to on-device IndexedDB (debounced)
  useEffect(() => {
    const realPages = pages.filter((p) => p.source === 'file' && p.originalBlob);
    if (realPages.length === 0) return;

    const timer = window.setTimeout(() => {
      const records: DraftPageRecord[] = realPages.map((p, idx) => ({
        id: p.id,
        order: idx,
        filename: p.filename,
        bytes: p.bytes,
        widthPx: p.widthPx,
        heightPx: p.heightPx,
        mimeType: p.mimeType,
        exifOrientation: p.exifOrientation ?? 1,
        alt: p.alt,
        rotationDeg: p.rotationDeg,
        crop: p.crop,
        blob: p.originalBlob!,
        thumbBlob: p.thumbBlob ?? null,
      }));
      saveDraft({ pages: records, activeIndex, settings }).then((res) => {
        if (res.saved) {
          setDraftSummary({
            savedAtMs: Date.now(),
            expiresAtMs: Date.now() + 24 * 60 * 60 * 1000,
            pageCount: records.length,
            totalBytes: records.reduce((sum, r) => sum + r.bytes, 0),
          });
        } else if (res.reason === 'quota') {
          announce(
            'Browser storage is full, so this draft could not be saved locally. Your photos remain open in the editor.'
          );
        }
      });
    }, 350);

    return () => window.clearTimeout(timer);
  }, [pages, activeIndex, settings, announce]);

  // Warn before closing/reloading tab when unsaved real user files exist
  useEffect(() => {
    if (!hasUserFiles) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUserFiles]);

  const goScreen = useCallback((next: ScreenId) => {
    setSettingsOpen(false);
    setCropOpen(false);
    setScreen(next);
    window.scrollTo({ top: 0 });
  }, []);

  /**
   * Core Phase 1A ingestion pipeline:
   * 1. Reads up to 64 KB header per file (magic bytes, extension, MIME, header dims, EXIF orientation).
   * 2. Validates count, empty, single/total decimal-SI byte limits, and provisional pixel safety limit.
   * 3. Adds valid pages immediately with placeholder thumbnails (never blocks valid siblings).
   * 4. Generates downsampled thumbnails sequentially one image at a time.
   */
  const handleIngestFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const incoming = Array.from(fileList);
      if (incoming.length === 0) return;

      const currentPages = pagesRef.current;
      const isOnlyDemos =
        currentPages.length > 0 && currentPages.every((p) => p.source !== 'file');
      const basePages = isOnlyDemos ? [] : currentPages;

      let runningCount = basePages.length;
      let runningBytes = basePages.reduce((sum, p) => sum + p.bytes, 0);

      const accepted: DemoPageItem[] = [];
      const rejected: RejectedFileNotice[] = [];

      setIsIngesting(true);
      try {
        for (const file of incoming) {
          let headerBytes: Uint8Array;
          try {
            headerBytes = await readFileHeaderBytes(file);
          } catch {
            rejected.push({
              filename: file.name || 'image',
              message: `${file.name || 'This file'} could not be read from your device.`,
              fix: 'Make sure the file is stored locally and try selecting it again.',
            });
            continue;
          }

          const check = validateImageCandidate({
            name: file.name,
            type: file.type,
            size: file.size,
            headerBytes,
            existingCount: runningCount,
            existingTotalBytes: runningBytes,
          });

          if (!check.ok) {
            rejected.push({
              filename: check.filename,
              message: check.message,
              fix: check.fix,
            });
            continue;
          }

          const previewUrl = trackObjectUrl(file);
          const item: DemoPageItem = {
            id: createPageId(),
            src: previewUrl,
            thumbSrc: undefined,
            thumbStatus: 'pending',
            filename: file.name || 'photo.jpg',
            bytes: file.size,
            widthPx: check.widthPx ?? 0,
            heightPx: check.heightPx ?? 0,
            mimeType: check.mimeType,
            exifOrientation: check.exifOrientation,
            alt: `Uploaded photo ${file.name || 'image'}`,
            rotationDeg: 0,
            crop: { ...FULL_CROP },
            source: 'file',
            originalBlob: file,
            thumbBlob: null,
          };

          accepted.push(item);
          runningCount += 1;
          runningBytes += file.size;
        }

        setRejectedFiles(rejected);

        if (accepted.length === 0) {
          if (rejected.length > 0) {
            announce(rejected[0].message);
          }
          return;
        }

        const nextBatch = [...basePages, ...accepted];
        setPages(nextBatch);
        setActiveIndex(isOnlyDemos ? 0 : basePages.length);
        setDeletedEntry(null);
        setScreen('editor');
        window.scrollTo({ top: 0 });
        announce(en.editor.addedAnnouncement(accepted.length));

        // Sequential thumbnail generation (one image at a time to protect mobile memory)
        const token = ++ingestAbortRef.current;
        for (const page of accepted) {
          if (ingestAbortRef.current !== token) break;
          if (!page.originalBlob) continue;

          const result = await generateThumbnail(page.originalBlob);
          if (ingestAbortRef.current !== token) break;

          if (result.ok) {
            const thumbUrl = trackObjectUrl(result.thumbBlob);
            setPages((prev) =>
              prev.map((p) =>
                p.id === page.id
                  ? {
                      ...p,
                      thumbSrc: thumbUrl,
                      thumbBlob: result.thumbBlob,
                      thumbStatus: 'ready',
                      widthPx: p.widthPx > 0 ? p.widthPx : result.widthPx,
                      heightPx: p.heightPx > 0 ? p.heightPx : result.heightPx,
                    }
                  : p
              )
            );
          } else {
            setPages((prev) =>
              prev.map((p) =>
                p.id === page.id ? { ...p, thumbStatus: 'error' } : p
              )
            );
            setRejectedFiles((prev) => [
              ...prev,
              {
                filename: page.filename,
                message: `${page.filename}: ${result.reason}`,
                fix: 'Remove this page or save a fresh JPEG/PNG copy and add it again.',
              },
            ]);
          }
        }
      } finally {
        setIsIngesting(false);
      }
    },
    [announce, trackObjectUrl]
  );

  const handleRestoreDraft = useCallback(async () => {
    const loaded = await loadFullDraft();
    if (!loaded) {
      setDraftSummary(null);
      return;
    }

    const restoredPages: DemoPageItem[] = loaded.pages.map((rec) => {
      const previewUrl = trackObjectUrl(rec.blob);
      const thumbUrl = rec.thumbBlob ? trackObjectUrl(rec.thumbBlob) : previewUrl;
      return {
        id: rec.id,
        src: previewUrl,
        thumbSrc: thumbUrl,
        thumbStatus: 'ready',
        filename: rec.filename,
        bytes: rec.bytes,
        widthPx: rec.widthPx,
        heightPx: rec.heightPx,
        mimeType: rec.mimeType,
        exifOrientation: rec.exifOrientation,
        alt: rec.alt,
        rotationDeg: rec.rotationDeg,
        crop: rec.crop,
        source: 'file',
        originalBlob: rec.blob,
        thumbBlob: rec.thumbBlob,
      };
    });

    setPages(restoredPages);
    setActiveIndex(Math.max(0, Math.min(loaded.meta.activeIndex, restoredPages.length - 1)));
    setSettings(loaded.meta.settings);
    setDeletedEntry(null);
    setRejectedFiles([]);
    goScreen('editor');
    announce(en.editor.draftRestoredAnnouncement(restoredPages.length));
  }, [announce, goScreen, trackObjectUrl]);

  const handleClearSavedDraft = useCallback(async () => {
    ingestAbortRef.current += 1;
    await clearDraft();
    setDraftSummary(null);
    setPages(INITIAL_DEMO_PAGES);
    setActiveIndex(0);
    setSettings(DEFAULT_PDF_SETTINGS);
    setDeletedEntry(null);
    setRejectedFiles([]);
    announce(en.editor.draftClearedAnnouncement);
  }, [announce]);

  const handleUpdateSettings = (patch: Partial<PdfSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...patch };
      announce(en.editor.settingsUpdatedAnnouncement(formatSettingsSummary(updated)));
      return updated;
    });
  };

  const handleRotateActive = () => {
    if (!pages[activeIndex]) return;
    const nextDeg = rotateClockwise(pages[activeIndex].rotationDeg);
    setPages((prev) =>
      prev.map((page, idx) =>
        idx === activeIndex ? { ...page, rotationDeg: nextDeg } : page
      )
    );
    announce(en.editor.rotatedAnnouncement(activeIndex + 1, nextDeg));
  };

  const handleApplyCrop = (crop: CropInsets) => {
    const active = pages[activeIndex];
    if (!active) return;
    setPages((prev) =>
      prev.map((page, idx) => (idx === activeIndex ? { ...page, crop } : page))
    );
    const out = effectiveCropPixels(
      Math.max(1, active.widthPx),
      Math.max(1, active.heightPx),
      crop
    );
    announce(en.editor.croppedAnnouncement(activeIndex + 1, out.widthPx, out.heightPx));
    setCropOpen(false);
  };

  const handleDeleteActive = () => {
    const target = pages[activeIndex];
    if (!target) return;
    setDeletedEntry({
      pages,
      activeIndex,
      label: en.editor.deletedNotice(target.filename),
    });
    const nextPages = pages.filter((_, idx) => idx !== activeIndex);
    setPages(nextPages);
    setActiveIndex((prev) => Math.max(0, Math.min(prev, nextPages.length - 1)));
    announce(en.editor.deletedNotice(target.filename));
    if (nextPages.every((p) => p.source !== 'file')) {
      clearDraft().catch(() => {});
      setDraftSummary(null);
    }
  };

  const handleClearAll = () => {
    if (pages.length === 0) return;
    ingestAbortRef.current += 1;
    setDeletedEntry({
      pages,
      activeIndex,
      label: en.editor.clearedNotice,
    });
    setPages([]);
    setActiveIndex(0);
    setRejectedFiles([]);
    clearDraft().catch(() => {});
    setDraftSummary(null);
    announce(en.editor.clearedNotice);
  };

  const handleUndo = () => {
    if (!deletedEntry) return;
    setPages(deletedEntry.pages);
    setActiveIndex(deletedEntry.activeIndex);
    announce('Restored removed pages.');
    setDeletedEntry(null);
  };

  const handleMoveIndex = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= pages.length) return;
    setPages((prev) => moveItem(prev, fromIndex, toIndex));
    setActiveIndex(toIndex);
    announce(en.editor.movedAnnouncement(fromIndex + 1, toIndex + 1));
  };

  const handleRestoreSamples = () => {
    ingestAbortRef.current += 1;
    setPages(INITIAL_DEMO_PAGES);
    setActiveIndex(0);
    setDeletedEntry(null);
    setRejectedFiles([]);
    announce('Restored 3 sample pages.');
  };

  const activePage = pages[activeIndex] ?? null;

  return (
    <div className="relative min-h-svh bg-desk text-ink">
      {/* Screen-reader live region */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {screen === 'home' && (
        <HomeDirectionA
          onSelectFiles={handleIngestFiles}
          onOpenSampleEditor={() => {
            if (pages.length === 0) {
              setPages(INITIAL_DEMO_PAGES);
              setActiveIndex(0);
            }
            goScreen('editor');
          }}
          rejectedFiles={rejectedFiles}
          onDismissRejected={() => setRejectedFiles([])}
          draftSummary={draftSummary}
          onRestoreDraft={handleRestoreDraft}
          onClearDraft={handleClearSavedDraft}
          isIngesting={isIngesting}
        />
      )}

      {screen === 'editor' && (
        <EditorWorkspace
          pages={pages}
          activeIndex={activeIndex}
          settings={settings}
          onSelectIndex={setActiveIndex}
          onUpdateSettings={handleUpdateSettings}
          onRotateActive={handleRotateActive}
          onOpenCrop={() => {
            if (activePage) setCropOpen(true);
          }}
          onDeleteActive={handleDeleteActive}
          onMoveIndex={handleMoveIndex}
          onClearAll={handleClearAll}
          onRestoreSamples={handleRestoreSamples}
          onOpenMobileSettings={() => setSettingsOpen(true)}
          onCreatePdf={() => {
            if (pages.length === 0) {
              setErrorKind('empty');
              goScreen('errors');
              return;
            }
            goScreen('generating');
          }}
          onBack={() => goScreen('home')}
          onAddFiles={handleIngestFiles}
          rejectedFiles={rejectedFiles}
          onDismissRejected={() => setRejectedFiles([])}
          undoLabel={deletedEntry?.label ?? null}
          onUndo={handleUndo}
        />
      )}

      {screen === 'generating' && (
        <GeneratingScreen
          pages={pages}
          settings={settings}
          onCancel={() => {
            announce(en.generating.cancelledAnnouncement);
            goScreen('editor');
          }}
          onComplete={(outcome) => {
            setPdfOutcome(outcome);
            announce(en.generating.completedAnnouncement);
            goScreen('result');
          }}
        />
      )}

      {screen === 'result' && (
        <ResultScreen
          pages={pages.length > 0 ? pages : INITIAL_DEMO_PAGES}
          settings={settings}
          resultStatus={resultStatus}
          pdfOutcome={pdfOutcome}
          onChangeStatus={setResultStatus}
          onBackToEditor={() => {
            setPdfOutcome(null);
            goScreen('editor');
          }}
          onCreateAnother={() => {
            ingestAbortRef.current += 1;
            clearDraft().catch(() => {});
            setDraftSummary(null);
            setPdfOutcome(null);
            setPages(INITIAL_DEMO_PAGES);
            setActiveIndex(0);
            setSettings(DEFAULT_PDF_SETTINGS);
            setDeletedEntry(null);
            setRejectedFiles([]);
            goScreen('home');
          }}
        />
      )}

      {screen === 'errors' && (
        <ErrorRecoveryScreen
          kind={errorKind}
          onSelectKind={setErrorKind}
          onGoHome={() => goScreen('home')}
          onGoEditor={() => goScreen('editor')}
          onRetryGenerating={() => goScreen('generating')}
          onRestoreSamples={handleRestoreSamples}
        />
      )}

      {/* Mobile Settings Bottom Sheet */}
      <SettingsBottomSheet
        open={settingsOpen}
        settings={settings}
        onChange={handleUpdateSettings}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Image Cropping Interface */}
      {cropOpen && activePage && (
        <CropOverlay
          page={activePage}
          onApply={handleApplyCrop}
          onCancel={() => setCropOpen(false)}
        />
      )}
    </div>
  );
}
