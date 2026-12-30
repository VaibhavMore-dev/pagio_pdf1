'use client';

import type { ReactNode } from 'react';
import {
  FULL_CROP,
  type CropInsets,
  type ImageFitId,
  type SheetGeometry,
} from '@/lib/sheet';

interface PaperSheetProps {
  geometry: SheetGeometry;
  selected?: boolean;
  showMarginGuide?: boolean;
  imageFit?: ImageFitId;
  pageNumber?: number;
  image?: {
    src: string;
    alt: string;
    rotationDeg: number;
    crop?: CropInsets;
  };
  caption?: ReactNode;
  children?: ReactNode;
  className?: string;
  maxWidthClass?: string;
  onClick?: () => void;
  ariaLabel?: string;
}

/**
 * Pagio's signature element: a real sheet of paper true to A4, A5, or Letter
 * physical proportions, with printer's crop marks in Deep Teal when selected.
 * Only sheets cast a shadow across the entire interface.
 */
export function PaperSheet({
  geometry,
  selected = true,
  showMarginGuide = true,
  imageFit = 'fit',
  pageNumber,
  image,
  caption,
  children,
  className = '',
  maxWidthClass = 'max-w-[340px]',
  onClick,
  ariaLabel,
}: PaperSheetProps) {
  const cropColor = selected ? 'var(--color-accent)' : 'var(--color-hairline-strong)';
  const isRotatedQuarter = image ? Math.abs(image.rotationDeg % 180) === 90 : false;
  const crop = image?.crop ?? FULL_CROP;
  const clipPath =
    crop.top || crop.right || crop.bottom || crop.left
      ? `inset(${crop.top}% ${crop.right}% ${crop.bottom}% ${crop.left}%)`
      : undefined;

  const imageFitClass =
    imageFit === 'fill'
      ? 'h-full w-full object-cover'
      : imageFit === 'actual'
      ? 'max-h-[70%] max-w-[70%] object-contain'
      : 'object-contain';

  const sheetSurface = (
    <div className="relative w-full px-3 py-3">
      {/* Printer's crop marks */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-3 w-3 border-t border-l transition-colors duration-200"
        style={{ borderColor: cropColor }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 h-3 w-3 border-t border-r transition-colors duration-200"
        style={{ borderColor: cropColor }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-3 w-3 border-b border-l transition-colors duration-200"
        style={{ borderColor: cropColor }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 h-3 w-3 border-b border-r transition-colors duration-200"
        style={{ borderColor: cropColor }}
      />

      {/* Paper surface */}
      <div
        className="pagio-sheet-transition relative w-full overflow-hidden rounded-[var(--radius-sheet)] bg-paper shadow-[var(--shadow-sheet)]"
        style={{ aspectRatio: String(geometry.aspectRatio) }}
      >
        {/* Inner printable area respecting physical margins */}
        <div
          className="absolute inset-0 flex items-center justify-center overflow-hidden"
          style={{
            paddingLeft: `${geometry.marginLeftPct}%`,
            paddingRight: `${geometry.marginLeftPct}%`,
            paddingTop: `${geometry.marginTopPct}%`,
            paddingBottom: `${geometry.marginTopPct}%`,
          }}
        >
          <div
            className="relative flex h-full w-full items-center justify-center overflow-hidden"
            style={{
              border:
                showMarginGuide && (geometry.marginLeftPct > 0 || !image)
                  ? '1px dashed rgba(23, 25, 28, 0.14)'
                  : 'none',
            }}
          >
            {image ? (
              <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-paper">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.src}
                  alt={image.alt}
                  referrerPolicy="no-referrer"
                  className={`pagio-photo-rotate ${imageFitClass}`}
                  style={{
                    width:
                      imageFit === 'fill'
                        ? '100%'
                        : imageFit === 'actual'
                        ? 'auto'
                        : isRotatedQuarter
                        ? '72%'
                        : '100%',
                    height:
                      imageFit === 'fill'
                        ? '100%'
                        : imageFit === 'actual'
                        ? 'auto'
                        : isRotatedQuarter
                        ? '72%'
                        : '100%',
                    maxWidth: imageFit === 'actual' ? '70%' : '100%',
                    maxHeight: imageFit === 'actual' ? '70%' : '100%',
                    transform: `rotate(${image.rotationDeg}deg)`,
                    clipPath,
                  }}
                />
              </div>
            ) : (
              children
            )}
          </div>
        </div>

        {/* Optional page number preview matching built-in Helvetica bottom-center placement */}
        {typeof pageNumber === 'number' && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bottom-1.5 left-0 text-center text-[11px] leading-none tabular-nums text-ink-muted"
            style={{ fontFamily: 'Helvetica, Arial, sans-serif' }}
          >
            {pageNumber}
          </span>
        )}
      </div>
    </div>
  );

  return (
    <figure className={`m-0 flex w-full flex-col items-center ${maxWidthClass} ${className}`}>
      {onClick ? (
        <button
          type="button"
          onClick={onClick}
          aria-label={ariaLabel}
          className="pagio-press block w-full cursor-pointer rounded-[var(--radius-sheet)] bg-transparent p-0 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-accent)]"
        >
          {sheetSurface}
        </button>
      ) : (
        sheetSurface
      )}

      <figcaption className="mt-2 flex w-full flex-col items-center gap-0.5 text-center">
        <span className="type-caption tabular-nums text-ink-muted">
          {geometry.dimensionLabel}
        </span>
        {caption}
      </figcaption>
    </figure>
  );
}
