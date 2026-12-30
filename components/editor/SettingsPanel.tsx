'use client';

import { en } from '@/lib/copy/en';
import {
  IMAGE_FITS,
  MARGINS,
  PAGE_SIZES,
  QUALITY_PRESETS,
  TARGET_SIZE_PRESETS,
  type ImageFitId,
  type MarginId,
  type OrientationId,
  type PageSizeId,
  type PdfSettings,
  type QualityPresetId,
  type TargetSizeId,
} from '@/lib/sheet';
import { SegmentedControl } from '@/components/ui/SegmentedControl';

interface SettingsPanelProps {
  settings: PdfSettings;
  onChange: (next: Partial<PdfSettings>) => void;
  idPrefix: string;
}

/**
 * Shared PDF settings controls rendered inside both the Desktop Editor right
 * rail and the Mobile Settings Bottom Sheet for strict parity.
 */
export function SettingsPanel({ settings, onChange, idPrefix }: SettingsPanelProps) {
  return (
    <div className="flex flex-col gap-5">
      <SegmentedControl
        label={en.settings.pageSize}
        value={settings.pageSize}
        onChange={(pageSize: PageSizeId) => onChange({ pageSize })}
        options={[
          { id: 'a4', label: PAGE_SIZES.a4.label },
          { id: 'a5', label: PAGE_SIZES.a5.label },
          { id: 'letter', label: PAGE_SIZES.letter.label },
        ]}
      />

      <SegmentedControl
        label={en.settings.orientation}
        value={settings.orientation}
        onChange={(orientation: OrientationId) => onChange({ orientation })}
        options={[
          { id: 'portrait', label: en.settings.orientations.portrait },
          { id: 'landscape', label: en.settings.orientations.landscape },
          { id: 'auto', label: en.settings.orientations.auto },
        ]}
      />

      <SegmentedControl
        label={en.settings.margins}
        value={settings.margin}
        onChange={(margin: MarginId) => onChange({ margin })}
        options={[
          { id: 'none', label: MARGINS.none.label },
          { id: 'small', label: MARGINS.small.label },
          { id: 'normal', label: MARGINS.normal.label },
          { id: 'large', label: MARGINS.large.label },
        ]}
      />

      <div className="flex flex-col gap-1.5">
        <SegmentedControl
          label={en.settings.imageFit}
          value={settings.imageFit}
          onChange={(imageFit: ImageFitId) => onChange({ imageFit })}
          options={[
            { id: 'fit', label: IMAGE_FITS.fit.label },
            { id: 'fill', label: IMAGE_FITS.fill.label },
            { id: 'actual', label: IMAGE_FITS.actual.label },
          ]}
        />
        <span className="type-caption text-ink-muted">
          {en.settings.fitDescriptions[settings.imageFit]}
        </span>
      </div>

      <SegmentedControl
        label={en.settings.quality}
        value={settings.quality}
        onChange={(quality: QualityPresetId) => onChange({ quality })}
        options={[
          { id: 'high', label: QUALITY_PRESETS.high.label },
          { id: 'balanced', label: QUALITY_PRESETS.balanced.label },
          { id: 'small', label: QUALITY_PRESETS.small.label },
        ]}
      />

      {/* Target file size selector (decimal SI) */}
      <div className="flex flex-col gap-2">
        <label htmlFor={`${idPrefix}-target`} className="type-caption text-ink-muted">
          {en.settings.targetSize}
        </label>
        <div
          className="pagio-neu-track grid grid-cols-3 gap-1.5 rounded-[var(--radius-input)] p-1.5"
          role="radiogroup"
          aria-label={en.settings.targetSize}
        >
          {TARGET_SIZE_PRESETS.map((preset) => {
            const active = settings.targetSize === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onChange({ targetSize: preset.id as TargetSizeId })}
                className={`pagio-press type-caption min-h-[44px] cursor-pointer rounded-[var(--radius-control)] px-2 tabular-nums ${
                  preset.id === 'custom' ? 'col-span-3 ' : ''
                }${
                  active
                    ? 'pagio-neu-chip-active'
                    : 'border border-transparent bg-transparent font-medium text-ink-muted hover:text-ink'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        {settings.targetSize === 'custom' && (
          <div className="flex flex-col gap-1.5 pt-1">
            <label htmlFor={`${idPrefix}-custom-target`} className="type-caption text-ink-muted">
              {en.settings.customTargetLabel}
            </label>
            <div className="pagio-neu-input flex min-h-[44px] items-center overflow-hidden rounded-[var(--radius-input)]">
              <input
                id={`${idPrefix}-custom-target`}
                type="number"
                inputMode="numeric"
                min={10}
                max={50000}
                step={10}
                value={settings.customTargetKb ?? 300}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onChange({
                    customTargetKb: Number.isFinite(val) ? val : 300,
                  });
                }}
                className="type-control h-11 min-w-0 flex-1 bg-transparent px-3 tabular-nums text-ink outline-none"
              />
              <span className="type-caption shrink-0 border-l border-hairline/80 bg-surface-muted/80 px-3 py-3 text-ink-muted">
                KB
              </span>
            </div>
            <span className="type-caption text-ink-subtle tabular-nums">
              {en.settings.customTargetHelp}
            </span>
          </div>
        )}
        <span className="type-caption text-ink-subtle tabular-nums">
          {en.settings.targetHelp}
        </span>
      </div>

      {/* Custom output filename */}
      <div className="flex flex-col gap-2">
        <label htmlFor={`${idPrefix}-filename`} className="type-caption text-ink-muted">
          {en.settings.filename}
        </label>
        <div className="pagio-neu-input flex min-h-[44px] items-center overflow-hidden rounded-[var(--radius-input)]">
          <input
            id={`${idPrefix}-filename`}
            type="text"
            value={settings.filename}
            onChange={(e) => onChange({ filename: e.target.value })}
            placeholder="pagio-documents"
            className="type-control h-11 min-w-0 flex-1 bg-transparent px-3 text-ink outline-none"
          />
          <span className="type-caption shrink-0 border-l border-hairline/80 bg-surface-muted/80 px-3 py-3 text-ink-muted">
            {en.settings.filenameSuffix}
          </span>
        </div>
      </div>

      {/* Page numbers toggle */}
      <div className="flex items-start justify-between gap-4 border-t border-hairline pt-4">
        <div className="flex flex-col gap-0.5">
          <label
            htmlFor={`${idPrefix}-page-numbers`}
            className="type-control cursor-pointer text-ink"
          >
            {en.settings.pageNumbers}
          </label>
          <span className="type-caption text-ink-subtle">
            {en.settings.pageNumbersHelp}
          </span>
        </div>
        <button
          id={`${idPrefix}-page-numbers`}
          type="button"
          role="switch"
          aria-checked={settings.pageNumbers}
          onClick={() => onChange({ pageNumbers: !settings.pageNumbers })}
          className={`pagio-switch-track relative inline-flex h-[30px] w-[52px] shrink-0 cursor-pointer items-center rounded-full border ${
            settings.pageNumbers
              ? 'border-accent bg-accent'
              : 'border-hairline bg-surface-muted'
          }`}
        >
          <span
            aria-hidden="true"
            className={`pagio-switch-thumb inline-block h-[22px] w-[22px] rounded-full bg-paper ${
              settings.pageNumbers ? 'translate-x-[25px]' : 'translate-x-[3px]'
            }`}
          />
        </button>
      </div>
    </div>
  );
}
