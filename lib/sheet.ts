export const PAGE_SIZES = {
  a4: {
    id: 'a4',
    label: 'A4',
    widthMm: 210,
    heightMm: 297,
    widthPt: 595.28,
    heightPt: 841.89,
  },
  a5: {
    id: 'a5',
    label: 'A5',
    widthMm: 148,
    heightMm: 210,
    widthPt: 419.53,
    heightPt: 595.28,
  },
  letter: {
    id: 'letter',
    label: 'Letter',
    widthMm: 215.9,
    heightMm: 279.4,
    widthPt: 612,
    heightPt: 792,
  },
} as const;

export type PageSizeId = keyof typeof PAGE_SIZES;

export type OrientationId = 'portrait' | 'landscape' | 'auto';

export const MARGINS = {
  none: { id: 'none', label: 'None', mm: 0 },
  small: { id: 'small', label: 'Small', mm: 6 },
  normal: { id: 'normal', label: 'Normal', mm: 12 },
  large: { id: 'large', label: 'Large', mm: 20 },
} as const;

export type MarginId = keyof typeof MARGINS;

export const IMAGE_FITS = {
  fit: { id: 'fit', label: 'Fit' },
  fill: { id: 'fill', label: 'Fill' },
  actual: { id: 'actual', label: 'Actual size' },
} as const;

export type ImageFitId = keyof typeof IMAGE_FITS;

export const QUALITY_PRESETS = {
  high: { id: 'high', label: 'High' },
  balanced: { id: 'balanced', label: 'Balanced' },
  small: { id: 'small', label: 'Small file' },
} as const;

export type QualityPresetId = keyof typeof QUALITY_PRESETS;

export const TARGET_SIZE_PRESETS = [
  { id: 'none', label: 'No limit', bytes: null },
  { id: '100kb', label: '100 KB', bytes: 100_000 },
  { id: '200kb', label: '200 KB', bytes: 200_000 },
  { id: '500kb', label: '500 KB', bytes: 500_000 },
  { id: '1mb', label: '1 MB', bytes: 1_000_000 },
  { id: '2mb', label: '2 MB', bytes: 2_000_000 },
  { id: 'custom', label: 'Custom', bytes: null },
] as const;

export type TargetSizeId = (typeof TARGET_SIZE_PRESETS)[number]['id'];

export interface CropInsets {
  top: number; // percentage 0..40
  right: number; // percentage 0..40
  bottom: number; // percentage 0..40
  left: number; // percentage 0..40
}

export const FULL_CROP: CropInsets = { top: 0, right: 0, bottom: 0, left: 0 };

export interface PdfSettings {
  pageSize: PageSizeId;
  orientation: OrientationId;
  margin: MarginId;
  imageFit: ImageFitId;
  quality: QualityPresetId;
  targetSize: TargetSizeId;
  customTargetKb?: number;
  filename: string;
  pageNumbers: boolean;
}

export const DEFAULT_PDF_SETTINGS: PdfSettings = {
  pageSize: 'a4',
  orientation: 'portrait',
  margin: 'normal',
  imageFit: 'fit',
  quality: 'balanced',
  targetSize: 'none',
  customTargetKb: 300,
  filename: 'pagio-documents',
  pageNumbers: false,
};

export interface SheetGeometry {
  widthMm: number;
  heightMm: number;
  aspectRatio: number;
  marginLeftPct: number;
  marginTopPct: number;
  dimensionLabel: string;
  resolvedOrientation: 'portrait' | 'landscape';
}

export function resolveSheetGeometry(
  sizeId: PageSizeId,
  orientation: OrientationId,
  marginId: MarginId,
  photoAspectRatio = 0.75
): SheetGeometry {
  const base = PAGE_SIZES[sizeId];
  const resolvedOrientation: 'portrait' | 'landscape' =
    orientation === 'auto'
      ? photoAspectRatio > 1.05
        ? 'landscape'
        : 'portrait'
      : orientation;

  const widthMm = resolvedOrientation === 'landscape' ? base.heightMm : base.widthMm;
  const heightMm = resolvedOrientation === 'landscape' ? base.widthMm : base.heightMm;
  const marginMm = MARGINS[marginId].mm;

  const formatMm = (value: number) =>
    Number.isInteger(value) ? String(value) : value.toFixed(1);

  return {
    widthMm,
    heightMm,
    aspectRatio: widthMm / heightMm,
    marginLeftPct: (marginMm / widthMm) * 100,
    marginTopPct: (marginMm / heightMm) * 100,
    dimensionLabel: `${formatMm(widthMm)} × ${formatMm(heightMm)} mm`,
    resolvedOrientation,
  };
}

/**
 * Decimal SI byte formatting per specification:
 * 1 KB = 1,000 bytes, 1 MB = 1,000,000 bytes.
 */
export function formatBytesSI(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1_000) return `${Math.round(bytes)} B`;
  if (bytes < 1_000_000) {
    const kb = bytes / 1_000;
    return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  }
  const mb = bytes / 1_000_000;
  return `${mb.toFixed(mb < 10 ? 2 : 1)} MB`;
}

export function rotateClockwise(currentDeg: number): number {
  const normalized = ((currentDeg % 360) + 360) % 360;
  return (normalized + 90) % 360;
}

export function moveItem<T>(items: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return [...items];
  }
  const copy = [...items];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

export function clampCrop(crop: CropInsets): CropInsets {
  const clamp = (value: number) => Math.max(0, Math.min(40, Math.round(value)));
  return {
    top: clamp(crop.top),
    right: clamp(crop.right),
    bottom: clamp(crop.bottom),
    left: clamp(crop.left),
  };
}

export function hasCropApplied(crop: CropInsets): boolean {
  return crop.top > 0 || crop.right > 0 || crop.bottom > 0 || crop.left > 0;
}

export function effectiveCropPixels(
  widthPx: number,
  heightPx: number,
  crop: CropInsets
): { widthPx: number; heightPx: number } {
  const safe = clampCrop(crop);
  const wPct = Math.max(20, 100 - safe.left - safe.right) / 100;
  const hPct = Math.max(20, 100 - safe.top - safe.bottom) / 100;
  return {
    widthPx: Math.max(1, Math.round(widthPx * wPct)),
    heightPx: Math.max(1, Math.round(heightPx * hPct)),
  };
}

export function cropPresetToInsets(
  preset: 'full' | 'tight' | '4:5' | '1:1',
  widthPx: number,
  heightPx: number
): CropInsets {
  if (preset === 'full') return { ...FULL_CROP };
  if (preset === 'tight') return { top: 8, right: 8, bottom: 8, left: 8 };

  const targetRatio = preset === '1:1' ? 1 : 0.8;
  const currentRatio = widthPx / Math.max(1, heightPx);

  if (currentRatio > targetRatio) {
    const keptWidthPct = (targetRatio / currentRatio) * 100;
    const trimEach = Math.max(0, Math.min(40, Math.round((100 - keptWidthPct) / 2)));
    return { top: 0, right: trimEach, bottom: 0, left: trimEach };
  }

  const keptHeightPct = (currentRatio / targetRatio) * 100;
  const trimEach = Math.max(0, Math.min(40, Math.round((100 - keptHeightPct) / 2)));
  return { top: trimEach, right: 0, bottom: trimEach, left: 0 };
}

export function resolveTargetBytes(settings: PdfSettings): number | null {
  if (settings.targetSize === 'none') return null;
  if (settings.targetSize === 'custom') {
    const kb = settings.customTargetKb ?? 0;
    if (!Number.isFinite(kb) || kb <= 0) return null;
    return Math.round(Math.max(10, Math.min(50_000, kb)) * 1_000);
  }
  const preset = TARGET_SIZE_PRESETS.find((t) => t.id === settings.targetSize);
  return preset?.bytes ?? null;
}

export function formatSettingsSummary(settings: PdfSettings): string {
  const size = PAGE_SIZES[settings.pageSize].label;
  const fit = IMAGE_FITS[settings.imageFit].label;
  const targetBytes = resolveTargetBytes(settings);
  const weightLabel =
    targetBytes !== null
      ? `under ${formatBytesSI(targetBytes)}`
      : QUALITY_PRESETS[settings.quality].label;
  return `${size}, ${fit}, ${weightLabel}`;
}

export function normalizePdfFilename(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/\.pdf$/i, '')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  const base = cleaned || 'pagio-documents';
  return `${base}.pdf`;
}
