'use client';

import { useEffect, useRef, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { en } from '@/lib/copy/en';
import type { DemoPageItem } from '@/lib/demo-pages';
import {
  clampCrop,
  cropPresetToInsets,
  effectiveCropPixels,
  FULL_CROP,
  type CropInsets,
} from '@/lib/sheet';

interface CropOverlayProps {
  page: DemoPageItem;
  onApply: (crop: CropInsets) => void;
  onCancel: () => void;
}

/**
 * Interactive Phase 0 cropping interface in Direction A style.
 * Works cleanly with mouse, touch, and keyboard using accessible edge sliders
 * and aspect presets; visually updates the A4 sheet immediately.
 */
export function CropOverlay({ page, onApply, onCancel }: CropOverlayProps) {
  const [draft, setDraft] = useState<CropInsets>(() => ({ ...page.crop }));
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  const outPx = effectiveCropPixels(page.widthPx, page.heightPx, draft);
  const safe = clampCrop(draft);

  const updateEdge = (edge: keyof CropInsets, value: number) => {
    setDraft((prev) => clampCrop({ ...prev, [edge]: value }));
  };

  return (
    <div
      className="pagio-overlay-enter pagio-desk-atmosphere fixed inset-0 z-50 flex flex-col text-ink"
      role="dialog"
      aria-modal="true"
      aria-labelledby="crop-dialog-title"
    >
      {/* Top bar */}
      <header className="pagio-bar flex h-14 shrink-0 items-center justify-between border-b border-hairline/70 px-4 md:px-6">
        <button
          ref={closeRef}
          type="button"
          onClick={onCancel}
          className="pagio-btn-tertiary type-control inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[var(--radius-control)] px-2.5 text-ink"
        >
          <X size={18} strokeWidth={1.75} aria-hidden="true" />
          <span>{en.crop.cancel}</span>
        </button>

        <h1 id="crop-dialog-title" className="type-control font-semibold text-ink">
          {en.crop.title}
        </h1>

        <button
          type="button"
          onClick={() => setDraft({ ...FULL_CROP })}
          className="pagio-btn-secondary type-caption inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[var(--radius-control)] px-3 text-ink-muted hover:text-ink"
        >
          <RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" />
          <span>{en.crop.reset}</span>
        </button>
      </header>

      {/* Main workspace: preview canvas + crop controls */}
      <div className="flex flex-1 flex-col overflow-y-auto lg:flex-row">
        {/* Visual crop frame */}
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-5 py-6">
          <div className="relative inline-block overflow-hidden rounded-[var(--radius-sheet)] bg-paper shadow-[var(--shadow-sheet)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={page.src}
              alt={page.alt}
              referrerPolicy="no-referrer"
              className="block max-h-[44svh] w-auto max-w-[82vw] object-contain lg:max-h-[62svh]"
              style={{ transform: `rotate(${page.rotationDeg}deg)` }}
            />

            {/* Darkened outer crop masks */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 bg-[var(--color-scrim)]"
              style={{ height: `${safe.top}%` }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 bg-[var(--color-scrim)]"
              style={{ height: `${safe.bottom}%` }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-0 bg-[var(--color-scrim)]"
              style={{
                top: `${safe.top}%`,
                bottom: `${safe.bottom}%`,
                width: `${safe.left}%`,
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bg-[var(--color-scrim)]"
              style={{
                top: `${safe.top}%`,
                bottom: `${safe.bottom}%`,
                width: `${safe.right}%`,
              }}
            />

            {/* Active Deep Teal crop frame */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute border-2 border-accent"
              style={{
                top: `${safe.top}%`,
                right: `${safe.right}%`,
                bottom: `${safe.bottom}%`,
                left: `${safe.left}%`,
              }}
            >
              <span className="absolute -top-0.5 -left-0.5 h-3 w-3 border-t-[3px] border-l-[3px] border-accent" />
              <span className="absolute -top-0.5 -right-0.5 h-3 w-3 border-t-[3px] border-r-[3px] border-accent" />
              <span className="absolute -bottom-0.5 -left-0.5 h-3 w-3 border-b-[3px] border-l-[3px] border-accent" />
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 border-b-[3px] border-r-[3px] border-accent" />
            </div>
          </div>

          <span className="type-caption tabular-nums text-ink-muted">
            {page.filename}, {en.crop.outputSize(outPx.widthPx, outPx.heightPx)}
          </span>
        </div>

        {/* Controls rail / panel */}
        <aside className="flex w-full flex-col gap-5 border-t border-hairline/80 bg-surface px-5 py-5 lg:w-[332px] lg:border-t-0 lg:border-l">
          {/* Quick ratio presets */}
          <div className="flex flex-col gap-2">
            <span className="type-caption text-ink-muted">Presets</span>
            <div className="pagio-neu-track grid grid-cols-4 gap-1.5 rounded-[var(--radius-input)] p-1.5">
              {(
                [
                  { id: 'full', label: en.crop.presets.full },
                  { id: 'tight', label: en.crop.presets.tight },
                  { id: '4:5', label: en.crop.presets.portrait45 },
                  { id: '1:1', label: en.crop.presets.square },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    setDraft(cropPresetToInsets(preset.id, page.widthPx, page.heightPx))
                  }
                  className="pagio-btn-secondary type-caption min-h-[44px] cursor-pointer whitespace-nowrap rounded-[var(--radius-control)] px-2 font-medium text-ink"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Edge inset sliders */}
          <div className="pagio-neu-raised-sm flex flex-col gap-4 rounded-[var(--radius-panel)] p-4">
            {(
              [
                { key: 'top', label: en.crop.top },
                { key: 'bottom', label: en.crop.bottom },
                { key: 'left', label: en.crop.left },
                { key: 'right', label: en.crop.right },
              ] as const
            ).map(({ key, label }) => (
              <div key={key} className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label htmlFor={`crop-${key}`} className="type-caption font-medium text-ink">
                    {label}
                  </label>
                  <span className="type-caption tabular-nums text-accent font-medium">
                    {safe[key]}%
                  </span>
                </div>
                <input
                  id={`crop-${key}`}
                  type="range"
                  min={0}
                  max={40}
                  step={1}
                  value={safe[key]}
                  onChange={(e) => updateEdge(key, Number(e.target.value))}
                  className="pagio-range w-full cursor-pointer"
                />
              </div>
            ))}
          </div>

          <p className="type-caption text-ink-subtle">{en.crop.previewNote}</p>

          <div className="mt-auto flex flex-col gap-2 pt-2">
            <button
              type="button"
              onClick={() => onApply(safe)}
              className="pagio-btn-primary type-control flex h-12 w-full cursor-pointer items-center justify-center rounded-[var(--radius-button)]"
            >
              {en.crop.apply}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
