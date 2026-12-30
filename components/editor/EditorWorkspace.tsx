'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Crop,
  Image as ImageIcon,
  Plus,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { en } from '@/lib/copy/en';
import type { DemoPageItem } from '@/lib/demo-pages';
import {
  formatBytesSI,
  formatSettingsSummary,
  resolveSheetGeometry,
  type PdfSettings,
} from '@/lib/sheet';
import { PaperSheet } from '@/components/sheet/PaperSheet';
import { SettingsPanel } from '@/components/editor/SettingsPanel';
import type { RejectedFileNotice } from '@/components/home/HomeDirectionA';

interface EditorWorkspaceProps {
  pages: DemoPageItem[];
  activeIndex: number;
  settings: PdfSettings;
  onSelectIndex: (index: number) => void;
  onUpdateSettings: (next: Partial<PdfSettings>) => void;
  onRotateActive: () => void;
  onOpenCrop: () => void;
  onDeleteActive: () => void;
  onMoveIndex: (fromIndex: number, toIndex: number) => void;
  onClearAll: () => void;
  onRestoreSamples: () => void;
  onOpenMobileSettings: () => void;
  onCreatePdf: () => void;
  onBack: () => void;
  onAddFiles: (files: FileList | File[]) => void;
  rejectedFiles: RejectedFileNotice[];
  onDismissRejected: () => void;
  undoLabel: string | null;
  onUndo: () => void;
}

/**
 * Unified Direction A — Drafting Table Editor.
 * - Supports real multi-image Add, drag-and-drop file ingestion, desktop paste,
 *   sequential thumbnail placeholders, HTML5 drag-and-drop reordering, and
 *   accessible keyboard move controls.
 */
export function EditorWorkspace({
  pages,
  activeIndex,
  settings,
  onSelectIndex,
  onUpdateSettings,
  onRotateActive,
  onOpenCrop,
  onDeleteActive,
  onMoveIndex,
  onClearAll,
  onRestoreSamples,
  onOpenMobileSettings,
  onCreatePdf,
  onBack,
  onAddFiles,
  rejectedFiles,
  onDismissRejected,
  undoLabel,
  onUndo,
}: EditorWorkspaceProps) {
  const addInputRef = useRef<HTMLInputElement>(null);
  const [draggedPageIdx, setDraggedPageIdx] = useState<number | null>(null);
  const [dragOverPageIdx, setDragOverPageIdx] = useState<number | null>(null);
  const [isFileDragging, setIsFileDragging] = useState(false);
  const fileDragDepthRef = useRef(0);

  const activePage = pages[activeIndex] ?? null;
  const activeRatio =
    activePage && activePage.widthPx > 0 && activePage.heightPx > 0
      ? activePage.widthPx / activePage.heightPx
      : 0.75;
  const geometry = resolveSheetGeometry(
    settings.pageSize,
    settings.orientation,
    settings.margin,
    activeRatio
  );
  const summary = formatSettingsSummary(settings);

  // Desktop paste support inside editor
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []);
      if (files.length > 0) {
        onAddFiles(files);
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [onAddFiles]);

  const handleAddChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      onAddFiles(files);
    }
    e.target.value = '';
  };

  const handleFileDragEnter = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    fileDragDepthRef.current += 1;
    setIsFileDragging(true);
  };

  const handleFileDragOver = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleFileDragLeave = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    fileDragDepthRef.current = Math.max(0, fileDragDepthRef.current - 1);
    if (fileDragDepthRef.current === 0) setIsFileDragging(false);
  };

  const handleFileDrop = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    fileDragDepthRef.current = 0;
    setIsFileDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onAddFiles(e.dataTransfer.files);
    }
  };

  const handleItemDragStart = (idx: number, e: React.DragEvent) => {
    setDraggedPageIdx(idx);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(idx));
  };

  const handleItemDragOver = (idx: number, e: React.DragEvent) => {
    if (draggedPageIdx === null || draggedPageIdx === idx) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverPageIdx(idx);
  };

  const handleItemDrop = (idx: number, e: React.DragEvent) => {
    if (draggedPageIdx === null) return;
    e.preventDefault();
    e.stopPropagation();
    const fromIdx = draggedPageIdx;
    setDraggedPageIdx(null);
    setDragOverPageIdx(null);
    if (fromIdx !== idx) {
      onMoveIndex(fromIdx, idx);
    }
  };

  const handleItemDragEnd = () => {
    setDraggedPageIdx(null);
    setDragOverPageIdx(null);
  };

  const renderThumbnail = (page: DemoPageItem, compact: boolean) => {
    const thumb = page.thumbSrc || page.src;
    if (page.thumbStatus === 'pending') {
      return (
        <div
          aria-label={en.editor.thumbLoading}
          className="flex h-full w-full items-center justify-center bg-desk text-ink-muted"
        >
          <ImageIcon size={compact ? 14 : 16} strokeWidth={1.75} aria-hidden="true" />
        </div>
      );
    }
    if (page.thumbStatus === 'error') {
      return (
        <div
          aria-label={en.editor.thumbError}
          className="flex h-full w-full items-center justify-center bg-danger/10 text-danger"
        >
          <AlertCircle size={compact ? 14 : 16} strokeWidth={1.75} aria-hidden="true" />
        </div>
      );
    }
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={thumb}
        alt=""
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover"
        style={{ transform: `rotate(${page.rotationDeg}deg)` }}
      />
    );
  };

  const emptyState = (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <h1 className="type-heading text-ink">{en.editor.emptyTitle}</h1>
      <p className="type-body max-w-[34ch] text-ink-muted">{en.editor.emptyBody}</p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => addInputRef.current?.click()}
          className="pagio-btn-primary type-control inline-flex h-12 cursor-pointer items-center justify-center rounded-[var(--radius-button)] px-6"
        >
          {en.editor.addPhotos}
        </button>
        <button
          type="button"
          onClick={onRestoreSamples}
          className="pagio-btn-secondary type-control inline-flex h-12 cursor-pointer items-center justify-center rounded-[var(--radius-button)] px-6"
        >
          {en.editor.restoreSamples}
        </button>
      </div>
    </div>
  );

  const noticeBanners = (
    <>
      {undoLabel && (
        <div
          role="status"
          className="pagio-neu-raised-sm flex w-full max-w-[460px] items-center justify-between gap-3 rounded-[var(--radius-input)] px-4 py-2.5"
        >
          <span className="type-caption truncate text-ink">{undoLabel}</span>
          <button
            type="button"
            onClick={onUndo}
            className="pagio-btn-tertiary type-control min-h-[36px] shrink-0 cursor-pointer rounded-[var(--radius-control)] px-3 text-accent hover:text-accent-pressed"
          >
            {en.editor.undo}
          </button>
        </div>
      )}

      {rejectedFiles.length > 0 && (
        <div
          role="alert"
          className="flex w-full max-w-[460px] flex-col gap-1.5 rounded-[var(--radius-input)] border border-danger/25 bg-danger-soft px-4 py-3 text-ink"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-danger">
              <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" />
              <span className="type-control">
                {en.editor.rejectedHeading(rejectedFiles.length)}
              </span>
            </div>
            <button
              type="button"
              onClick={onDismissRejected}
              className="type-caption shrink-0 cursor-pointer rounded-[6px] px-2 py-0.5 text-ink-muted hover:bg-paper/70 hover:text-ink"
            >
              {en.editor.dismiss}
            </button>
          </div>
          <ul className="m-0 list-none space-y-1 p-0">
            {rejectedFiles.map((item, idx) => (
              <li key={`${item.filename}-${idx}`} className="type-caption text-ink-muted">
                <span className="font-medium text-ink">{item.message}</span> {item.fix}
              </li>
            ))}
          </ul>
          <span className="type-caption text-ink-muted">{en.editor.rejectedValidKept}</span>
        </div>
      )}
    </>
  );

  const dimensionLabel = (page: DemoPageItem) =>
    page.widthPx > 0 && page.heightPx > 0
      ? `${page.widthPx} × ${page.heightPx}, ${formatBytesSI(page.bytes)}`
      : formatBytesSI(page.bytes);

  return (
    <div
      className="pagio-desk-atmosphere flex min-h-svh flex-col text-ink"
      onDragEnter={handleFileDragEnter}
      onDragOver={handleFileDragOver}
      onDragLeave={handleFileDragLeave}
      onDrop={handleFileDrop}
    >
      {/* Hidden native multi-select input for Add buttons */}
      <input
        ref={addInputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        onChange={handleAddChange}
        className="sr-only"
        aria-label={en.editor.addPageAria}
      />

      {/* Shared Top Bar */}
      <header className="pagio-bar sticky top-0 z-30 flex h-14 items-center justify-between border-b border-hairline/70 px-3 lg:px-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="pagio-btn-tertiary type-control inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center gap-1.5 rounded-[var(--radius-control)] px-2.5 text-ink"
          >
            <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
            <span>{en.editor.back}</span>
          </button>
          <span className="hidden h-4 w-px bg-hairline-strong lg:block" aria-hidden="true" />
          <span className="type-control hidden font-semibold text-ink lg:inline">{en.brand}</span>
        </div>

        <span className="pagio-neu-inset-sm type-caption rounded-[var(--radius-control)] px-3 py-1 font-medium tabular-nums text-ink">
          {en.editor.pageCount(pages.length)}
        </span>

        <div className="flex items-center gap-2">
          {pages.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="pagio-btn-tertiary type-caption hidden min-h-[40px] cursor-pointer items-center rounded-[var(--radius-control)] px-3 text-ink-muted hover:text-ink lg:inline-flex"
            >
              {en.editor.clearAll}
            </button>
          )}
          <button
            type="button"
            onClick={() => addInputRef.current?.click()}
            className="pagio-btn-secondary type-control inline-flex min-h-[40px] min-w-[44px] cursor-pointer items-center justify-center gap-1 rounded-[var(--radius-control)] px-3 text-accent lg:hidden"
          >
            <Plus size={17} strokeWidth={1.75} aria-hidden="true" />
            <span>{en.editor.add}</span>
          </button>
        </div>
      </header>

      {/* DESKTOP 3-COLUMN EDITOR (252 px | flexible | 332 px) */}
      <div className="hidden flex-1 lg:grid lg:grid-cols-[252px_minmax(0,1fr)_332px]">
        {/* Left rail: Pages list with raised Neumorphic cards + drag reorder */}
        <aside
          aria-label={en.editor.pagesHeading}
          className="flex h-[calc(100svh-56px)] flex-col border-r border-hairline/80 bg-surface-subtle"
        >
          <div className="flex items-center justify-between px-4 pt-4 pb-3">
            <h1 className="type-control font-semibold text-ink">{en.editor.pagesHeading}</h1>
            <button
              type="button"
              onClick={() => addInputRef.current?.click()}
              className="pagio-btn-secondary type-caption inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-[var(--radius-control)] px-2.5 font-medium text-accent"
            >
              <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>{en.editor.add}</span>
            </button>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto px-3 pb-4">
            {pages.map((page, idx) => {
              const isActive = idx === activeIndex;
              const isDropTarget = dragOverPageIdx === idx && draggedPageIdx !== idx;
              return (
                <div
                  key={page.id}
                  draggable
                  onDragStart={(e) => handleItemDragStart(idx, e)}
                  onDragOver={(e) => handleItemDragOver(idx, e)}
                  onDragLeave={() => {
                    if (dragOverPageIdx === idx) setDragOverPageIdx(null);
                  }}
                  onDrop={(e) => handleItemDrop(idx, e)}
                  onDragEnd={handleItemDragEnd}
                  className={`flex items-center gap-2 rounded-[var(--radius-input)] p-2 transition-all duration-150 ${
                    isDropTarget
                      ? 'border border-accent bg-surface-teal ring-2 ring-accent/30'
                      : isActive
                        ? 'pagio-neu-raised-sm border border-accent/40 bg-paper'
                        : 'border border-transparent bg-transparent hover:bg-surface/80 hover:shadow-[var(--shadow-neu-raised-sm)]'
                  } ${draggedPageIdx === idx ? 'opacity-50' : ''}`}
                >
                  <button
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => onSelectIndex(idx)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                  >
                    <div className="relative h-[56px] w-[42px] shrink-0 overflow-hidden rounded-[var(--radius-sheet)] border border-hairline bg-paper">
                      {renderThumbnail(page, false)}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className={`type-caption truncate tabular-nums ${isActive ? 'font-semibold text-accent' : 'font-medium text-ink'}`}>
                        {idx + 1}. {page.filename}
                      </span>
                      <span className="type-caption truncate text-ink-subtle tabular-nums">
                        {dimensionLabel(page)}
                      </span>
                    </div>
                  </button>

                  {/* Accessible reorder up/down controls */}
                  <div className="flex shrink-0 flex-col gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoveIndex(idx, idx - 1)}
                      aria-label={`${en.editor.moveUp}: page ${idx + 1}`}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[7px] text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ChevronUp size={14} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === pages.length - 1}
                      onClick={() => onMoveIndex(idx, idx + 1)}
                      aria-label={`${en.editor.moveDown}: page ${idx + 1}`}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[7px] text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ChevronDown size={14} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Center flexible drafting canvas (neutral calm background, un-embossed paper sheet) */}
        <main
          className={`flex h-[calc(100svh-56px)] flex-col items-center justify-start overflow-y-auto px-8 py-6 transition-colors ${
            isFileDragging ? 'bg-surface-teal' : 'pagio-desk-atmosphere'
          }`}
        >
          <div className="my-auto flex w-full flex-col items-center gap-5">
            {noticeBanners}

            {activePage ? (
              <>
                <PaperSheet
                  geometry={geometry}
                  selected
                  showMarginGuide
                  imageFit={settings.imageFit}
                  pageNumber={settings.pageNumbers ? activeIndex + 1 : undefined}
                  maxWidthClass={
                    geometry.resolvedOrientation === 'landscape'
                      ? 'max-w-[520px]'
                      : 'max-w-[340px]'
                  }
                  image={{
                    src: activePage.src,
                    alt: activePage.alt,
                    rotationDeg: activePage.rotationDeg,
                    crop: activePage.crop,
                  }}
                  caption={
                    <span className="type-caption tabular-nums text-ink-muted">
                      {activePage.filename}, {dimensionLabel(activePage)}
                    </span>
                  }
                />

                {/* Editing toolbar with soft raised Neumorphic buttons */}
                <div className="pagio-neu-raised-sm flex items-center gap-2 rounded-[var(--radius-panel)] p-2">
                  <button
                    type="button"
                    onClick={onRotateActive}
                    className="pagio-btn-secondary type-control inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[var(--radius-control)] px-4"
                  >
                    <RotateCw size={16} strokeWidth={1.75} aria-hidden="true" />
                    <span>{en.editor.rotate}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenCrop}
                    className="pagio-btn-secondary type-control inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[var(--radius-control)] px-4"
                  >
                    <Crop size={16} strokeWidth={1.75} aria-hidden="true" />
                    <span>{en.editor.crop}</span>
                  </button>
                  <button
                    type="button"
                    data-danger="true"
                    onClick={onDeleteActive}
                    className="pagio-btn-secondary type-control inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[var(--radius-control)] px-4 text-danger"
                  >
                    <Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />
                    <span>{en.editor.delete}</span>
                  </button>
                </div>
              </>
            ) : (
              emptyState
            )}
          </div>
        </main>

        {/* Right rail: Soft raised Settings panel + Create PDF */}
        <aside
          aria-label={en.settings.title}
          className="flex h-[calc(100svh-56px)] flex-col border-l border-hairline/80 bg-surface"
        >
          <div className="flex-1 overflow-y-auto px-5 py-5">
            <SettingsPanel
              settings={settings}
              onChange={onUpdateSettings}
              idPrefix="desktop-settings"
            />
          </div>
          <div className="border-t border-hairline/80 bg-surface px-5 py-4">
            <button
              type="button"
              disabled={pages.length === 0}
              onClick={onCreatePdf}
              className="pagio-btn-primary type-control flex h-12 w-full cursor-pointer items-center justify-center rounded-[var(--radius-button)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {en.editor.createPdf}
            </button>
          </div>
        </aside>
      </div>

      {/* MOBILE / TABLET EDITOR (< 1024 px) — Preserved Direction A wireframe */}
      <div className="flex flex-1 flex-col lg:hidden">
        <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col items-center justify-between gap-4 px-5 pt-4 pb-4">
          {noticeBanners}

          {activePage ? (
            <>
              <div className="flex w-full flex-1 flex-col items-center justify-center">
                <PaperSheet
                  geometry={geometry}
                  selected
                  showMarginGuide
                  imageFit={settings.imageFit}
                  pageNumber={settings.pageNumbers ? activeIndex + 1 : undefined}
                  maxWidthClass={
                    geometry.resolvedOrientation === 'landscape'
                      ? 'max-w-[300px]'
                      : 'max-w-[238px]'
                  }
                  image={{
                    src: activePage.src,
                    alt: activePage.alt,
                    rotationDeg: activePage.rotationDeg,
                    crop: activePage.crop,
                  }}
                  caption={
                    <span className="type-caption max-w-[300px] truncate tabular-nums text-ink-muted">
                      {activePage.filename}, {dimensionLabel(activePage)}
                    </span>
                  }
                />
              </div>

              <div className="flex w-full items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={onRotateActive}
                  className="pagio-btn-secondary type-control inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[var(--radius-button)] px-3"
                >
                  <RotateCw size={16} strokeWidth={1.75} aria-hidden="true" />
                  <span>{en.editor.rotate}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenCrop}
                  className="pagio-btn-secondary type-control inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[var(--radius-button)] px-3"
                >
                  <Crop size={16} strokeWidth={1.75} aria-hidden="true" />
                  <span>{en.editor.crop}</span>
                </button>
                <button
                  type="button"
                  data-danger="true"
                  onClick={onDeleteActive}
                  className="pagio-btn-secondary type-control inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[var(--radius-button)] px-3 text-danger"
                >
                  <Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />
                  <span>{en.editor.delete}</span>
                </button>
              </div>

              {/* Thumbnail filmstrip with soft recessed well */}
              <div className="flex w-full flex-col gap-2">
                <div
                  role="list"
                  aria-label={en.editor.pagesHeading}
                  className="pagio-neu-inset-sm flex items-center justify-center gap-2.5 overflow-x-auto rounded-[var(--radius-input)] px-3 py-2.5"
                >
                  {pages.map((page, idx) => {
                    const isActive = idx === activeIndex;
                    const isDropTarget = dragOverPageIdx === idx && draggedPageIdx !== idx;
                    return (
                      <button
                        key={page.id}
                        type="button"
                        role="listitem"
                        draggable
                        onDragStart={(e) => handleItemDragStart(idx, e)}
                        onDragOver={(e) => handleItemDragOver(idx, e)}
                        onDragLeave={() => {
                          if (dragOverPageIdx === idx) setDragOverPageIdx(null);
                        }}
                        onDrop={(e) => handleItemDrop(idx, e)}
                        onDragEnd={handleItemDragEnd}
                        aria-label={en.editor.thumbnailLabel(idx + 1, page.filename)}
                        aria-current={isActive ? 'page' : undefined}
                        onClick={() => onSelectIndex(idx)}
                        className={`pagio-press relative flex h-[64px] w-[48px] shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-[var(--radius-sheet)] bg-paper p-0.5 ${
                          isDropTarget
                            ? 'ring-2 ring-accent ring-offset-2 ring-offset-desk'
                            : isActive
                              ? 'shadow-[var(--shadow-neu-raised-sm)] ring-2 ring-accent'
                              : 'border border-hairline opacity-80 hover:opacity-100'
                        }`}
                      >
                        {renderThumbnail(page, true)}
                        <span
                          aria-hidden="true"
                          className="absolute right-0.5 bottom-0.5 rounded-[3px] bg-ink/85 px-1 text-[11px] leading-[14px] font-medium tabular-nums text-paper"
                        >
                          {idx + 1}
                        </span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => addInputRef.current?.click()}
                    aria-label={en.editor.addPageAria}
                    className="pagio-btn-secondary flex h-[64px] w-[48px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-sheet)] border-dashed text-ink-muted hover:text-accent"
                  >
                    <Plus size={18} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>

                {pages.length > 1 && (
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      disabled={activeIndex === 0}
                      onClick={() => onMoveIndex(activeIndex, activeIndex - 1)}
                      className="pagio-btn-tertiary type-caption inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-[var(--radius-control)] px-2.5 text-ink-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronLeft size={14} strokeWidth={1.75} aria-hidden="true" />
                      <span>{en.editor.moveEarlier}</span>
                    </button>
                    <button
                      type="button"
                      disabled={activeIndex === pages.length - 1}
                      onClick={() => onMoveIndex(activeIndex, activeIndex + 1)}
                      className="pagio-btn-tertiary type-caption inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-[var(--radius-control)] px-2.5 text-ink-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <span>{en.editor.moveLater}</span>
                      <ChevronRight size={14} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            emptyState
          )}
        </main>

        {/* Mobile sticky translucent bottom bar */}
        <footer className="pagio-bar sticky bottom-0 z-20 border-t border-hairline/70">
          <div className="mx-auto max-w-[480px] px-5 pt-2.5 pb-4">
            <div className="mb-2.5 flex items-center justify-between gap-4">
              <span className="type-caption truncate tabular-nums text-ink-muted">
                {summary}
              </span>
              <button
                type="button"
                onClick={onOpenMobileSettings}
                className="pagio-btn-secondary type-caption min-h-[36px] shrink-0 cursor-pointer rounded-[var(--radius-control)] px-3 font-semibold text-accent"
              >
                {en.editor.change}
              </button>
            </div>
            <button
              type="button"
              disabled={pages.length === 0}
              onClick={onCreatePdf}
              className="pagio-btn-primary type-control flex h-12 w-full cursor-pointer items-center justify-center rounded-[var(--radius-button)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {en.editor.createPdf}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
