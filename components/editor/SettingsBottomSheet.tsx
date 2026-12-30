'use client';

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { en } from '@/lib/copy/en';
import type { PdfSettings } from '@/lib/sheet';
import { SettingsPanel } from '@/components/editor/SettingsPanel';

interface SettingsBottomSheetProps {
  open: boolean;
  settings: PdfSettings;
  onChange: (next: Partial<PdfSettings>) => void;
  onClose: () => void;
}

/**
 * Mobile settings bottom sheet (24 px top corners, grab handle, Escape close,
 * backdrop dismiss). Uses the exact same SettingsPanel as the desktop right rail.
 */
export function SettingsBottomSheet({
  open,
  settings,
  onChange,
  onClose,
}: SettingsBottomSheetProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-settings-title"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label={en.settings.closeAria}
        onClick={onClose}
        className="pagio-overlay-enter fixed inset-0 cursor-pointer border-0 bg-[var(--color-scrim)] p-0"
      />

      {/* Bottom sheet panel */}
      <div className="pagio-bottom-sheet-enter pagio-neu-raised-lg relative z-10 flex max-h-[86svh] w-full max-w-[480px] flex-col rounded-t-[var(--radius-bottom-sheet)] text-ink">
        {/* Grab handle */}
        <div className="flex justify-center pt-3 pb-1">
          <span
            aria-hidden="true"
            className="pagio-neu-inset-sm h-1.5 w-11 rounded-full"
          />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-hairline px-5 py-3">
          <h2 id="mobile-settings-title" className="type-heading text-ink">
            {en.settings.title}
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={en.settings.closeAria}
            className="pagio-icon-btn flex h-11 w-11 cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-ink-muted"
          >
            <X size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable settings body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          <SettingsPanel settings={settings} onChange={onChange} idPrefix="mobile-settings" />
        </div>

        {/* Fixed footer confirmation */}
        <div className="border-t border-hairline bg-surface px-5 pt-3 pb-5">
          <button
            type="button"
            onClick={onClose}
            className="pagio-btn-primary type-control flex h-12 w-full cursor-pointer items-center justify-center rounded-[var(--radius-button)]"
          >
            {en.settings.done}
          </button>
        </div>
      </div>
    </div>
  );
}
