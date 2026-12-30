import { FULL_CROP, type CropInsets } from '@/lib/sheet';
import type { SupportedImageMime } from '@/lib/image-validation';

export interface DemoPageItem {
  id: string;
  src: string;
  /** Optional smaller thumbnail URL for rail/filmstrip; falls back to src. */
  thumbSrc?: string;
  thumbStatus?: 'ready' | 'pending' | 'error';
  filename: string;
  bytes: number;
  widthPx: number;
  heightPx: number;
  mimeType: SupportedImageMime;
  exifOrientation?: number;
  alt: string;
  rotationDeg: number;
  crop: CropInsets;
  /** Distinguishes static sample photos from user-supplied local files. */
  source?: 'demo' | 'file';
  /** Raw source Blob held in memory (and persisted to IndexedDB for real drafts). */
  originalBlob?: Blob;
  /** Downsampled JPEG thumbnail Blob for fast IndexedDB draft restore. */
  thumbBlob?: Blob | null;
}

/**
 * Three non-sensitive demo photographs stored locally under /public/demo/.
 * File sizes and pixel dimensions are measured directly from the saved assets.
 * Replace these three files with user-supplied photographs when provided.
 */
export const INITIAL_DEMO_PAGES: DemoPageItem[] = [
  {
    id: 'page-notes',
    src: '/demo/physics-notes-page1.jpg',
    thumbSrc: '/demo/physics-notes-page1.jpg',
    thumbStatus: 'ready',
    filename: 'physics-notes-page1.jpg',
    bytes: 863_380,
    widthPx: 896,
    heightPx: 1200,
    mimeType: 'image/jpeg',
    exifOrientation: 1,
    alt: 'Overhead photo of handwritten optics study notes on ruled notebook paper',
    rotationDeg: 0,
    crop: { ...FULL_CROP },
    source: 'demo',
  },
  {
    id: 'page-receipt',
    src: '/demo/bookstore-receipt.jpg',
    thumbSrc: '/demo/bookstore-receipt.jpg',
    thumbStatus: 'ready',
    filename: 'bookstore-receipt.jpg',
    bytes: 786_429,
    widthPx: 896,
    heightPx: 1200,
    mimeType: 'image/jpeg',
    exifOrientation: 1,
    alt: 'Overhead photo of a printed stationery bookstore receipt totalling Rs 485.00',
    rotationDeg: 0,
    crop: { ...FULL_CROP },
    source: 'demo',
  },
  {
    id: 'page-agenda',
    src: '/demo/workshop-schedule.jpg',
    thumbSrc: '/demo/workshop-schedule.jpg',
    thumbStatus: 'ready',
    filename: 'workshop-schedule.jpg',
    bytes: 724_401,
    widthPx: 1200,
    heightPx: 896,
    mimeType: 'image/jpeg',
    exifOrientation: 1,
    alt: 'Overhead photo of a printed workshop schedule sheet on a desk',
    rotationDeg: 0,
    crop: { ...FULL_CROP },
    source: 'demo',
  },
];
