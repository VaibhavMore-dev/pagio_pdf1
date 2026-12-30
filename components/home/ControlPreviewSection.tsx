'use client';

import { useState } from 'react';
import { en } from '@/lib/copy/en';
import { INITIAL_DEMO_PAGES } from '@/lib/demo-pages';
import {
  MARGINS,
  PAGE_SIZES,
  resolveSheetGeometry,
  type MarginId,
  type OrientationId,
  type PageSizeId,
} from '@/lib/sheet';
import { PaperSheet } from '@/components/sheet/PaperSheet';
import { SegmentedControl } from '@/components/ui/SegmentedControl';

export function ControlPreviewSection() {
  const [size, setSize] = useState<PageSizeId>('a4');
  const [orientation, setOrientation] = useState<OrientationId>('portrait');
  const [margin, setMargin] = useState<MarginId>('normal');

  const demoPhoto = INITIAL_DEMO_PAGES[0];
  const geometry = resolveSheetGeometry(
    size,
    orientation,
    margin,
    demoPhoto.widthPx / demoPhoto.heightPx
  );

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-center md:gap-12">
      <div className="flex flex-col gap-5 md:col-span-6">
        <div className="flex flex-col gap-1.5">
          <h3 className="type-heading text-ink">{en.sections.controls.title}</h3>
          <p className="type-body text-[0.96875rem] leading-[1.55] text-ink-muted">
            {en.sections.controls.lead}
          </p>
        </div>

        <SegmentedControl
          label={en.sections.controls.sizeLabel}
          value={size}
          onChange={setSize}
          options={[
            { id: 'a4', label: PAGE_SIZES.a4.label },
            { id: 'a5', label: PAGE_SIZES.a5.label },
            { id: 'letter', label: PAGE_SIZES.letter.label },
          ]}
        />

        <SegmentedControl
          label={en.sections.controls.orientationLabel}
          value={orientation}
          onChange={setOrientation}
          options={[
            { id: 'portrait', label: en.sections.controls.orientations.portrait },
            { id: 'landscape', label: en.sections.controls.orientations.landscape },
            { id: 'auto', label: en.sections.controls.orientations.auto },
          ]}
        />

        <SegmentedControl
          label={en.sections.controls.marginsLabel}
          value={margin}
          onChange={setMargin}
          options={[
            { id: 'none', label: MARGINS.none.label },
            { id: 'small', label: MARGINS.small.label },
            { id: 'normal', label: MARGINS.normal.label },
            { id: 'large', label: MARGINS.large.label },
          ]}
        />

        <p className="type-caption text-ink-muted tabular-nums">
          {PAGE_SIZES[size].label}, {geometry.resolvedOrientation}, {MARGINS[margin].mm} mm margins.{' '}
          {en.sections.controls.previewCaption}
        </p>
      </div>

      <div className="pagio-neu-inset flex items-center justify-center rounded-[var(--radius-panel)] px-5 py-7 sm:px-8 sm:py-9 md:col-span-6">
        <PaperSheet
          geometry={geometry}
          selected
          showMarginGuide
          maxWidthClass={geometry.resolvedOrientation === 'landscape' ? 'max-w-[360px]' : 'max-w-[260px]'}
          image={{
            src: demoPhoto.src,
            alt: demoPhoto.alt,
            rotationDeg: 0,
          }}
        />
      </div>
    </div>
  );
}
