import { SITE_CONFIG } from './site-config.ts';
import type { CropInsets, PdfSettings } from './sheet.ts';
import type { SupportedImageMime } from './image-validation.ts';

const DB_NAME = 'pagio-drafts';
const DB_VERSION = 1;
const META_STORE = 'meta';
const PAGES_STORE = 'pages';
const META_KEY = 'active-draft';

export const DRAFT_TTL_MS = SITE_CONFIG.draftTtlHours * 60 * 60 * 1000;

export interface DraftMetaRecord {
  version: 1;
  savedAtMs: number;
  expiresAtMs: number;
  activeIndex: number;
  settings: PdfSettings;
  pageCount: number;
  totalBytes: number;
  pageIds: string[];
}

export interface DraftPageRecord {
  id: string;
  order: number;
  filename: string;
  bytes: number;
  widthPx: number;
  heightPx: number;
  mimeType: SupportedImageMime;
  exifOrientation: number;
  alt: string;
  rotationDeg: number;
  crop: CropInsets;
  blob: Blob;
  thumbBlob: Blob | null;
}

export interface DraftSummary {
  savedAtMs: number;
  expiresAtMs: number;
  pageCount: number;
  totalBytes: number;
}

export interface LoadedDraft {
  meta: DraftMetaRecord;
  pages: DraftPageRecord[];
}

export interface SaveDraftResult {
  saved: boolean;
  reason?: 'unavailable' | 'quota' | 'unknown';
}

/** Pure validator for corrupted draft metadata detection (unit-testable). */
export function isValidDraftMeta(value: unknown): value is DraftMetaRecord {
  if (!value || typeof value !== 'object') return false;
  const m = value as Record<string, unknown>;
  if (m.version !== 1) return false;
  if (typeof m.savedAtMs !== 'number' || !Number.isFinite(m.savedAtMs)) return false;
  if (typeof m.expiresAtMs !== 'number' || !Number.isFinite(m.expiresAtMs)) return false;
  if (typeof m.pageCount !== 'number' || !Number.isFinite(m.pageCount) || m.pageCount <= 0) {
    return false;
  }
  if (!Array.isArray(m.pageIds) || m.pageIds.some((id) => typeof id !== 'string' || id.length === 0)) {
    return false;
  }
  if (!m.settings || typeof m.settings !== 'object') return false;
  return true;
}

/** Pure expiry predicate (24-hour TTL). */
export function isDraftExpired(expiresAtMs: number, nowMs = Date.now()): boolean {
  return !Number.isFinite(expiresAtMs) || nowMs >= expiresAtMs;
}

/** Pure validator for individual stored draft page records. */
export function isValidDraftPageRecord(value: unknown): value is DraftPageRecord {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  if (typeof r.id !== 'string' || r.id.length === 0) return false;
  if (typeof r.order !== 'number' || !Number.isFinite(r.order)) return false;
  if (typeof r.filename !== 'string') return false;
  if (typeof r.bytes !== 'number' || !Number.isFinite(r.bytes) || r.bytes <= 0) return false;
  if (!(r.blob instanceof Blob) || r.blob.size <= 0) return false;
  if (!r.crop || typeof r.crop !== 'object') return false;
  return true;
}

export function isIndexedDbAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDraftDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE);
      }
      if (!db.objectStoreNames.contains(PAGES_STORE)) {
        db.createObjectStore(PAGES_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed.'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted.'));
  });
}

function reqPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed.'));
  });
}

/**
 * Deletes all stored draft metadata and page blobs from this device's IndexedDB.
 */
export async function clearDraft(): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  let db: IDBDatabase | null = null;
  try {
    db = await openDraftDb();
    const tx = db.transaction([META_STORE, PAGES_STORE], 'readwrite');
    tx.objectStore(META_STORE).clear();
    tx.objectStore(PAGES_STORE).clear();
    await txDone(tx);
  } catch {
    // Never throw from cleanup when browser storage is blocked or unavailable
  } finally {
    db?.close();
  }
}

/**
 * Loads lightweight draft metadata (no blobs).
 * Automatically purges expired (> 24 hours) or corrupted draft records.
 */
export async function loadDraftSummary(): Promise<DraftSummary | null> {
  if (!isIndexedDbAvailable()) return null;
  let db: IDBDatabase | null = null;
  try {
    db = await openDraftDb();
    const tx = db.transaction([META_STORE], 'readonly');
    const rawMeta: unknown = await reqPromise(tx.objectStore(META_STORE).get(META_KEY));
    if (!rawMeta) return null;

    if (!isValidDraftMeta(rawMeta) || isDraftExpired(rawMeta.expiresAtMs)) {
      db.close();
      db = null;
      await clearDraft();
      return null;
    }

    return {
      savedAtMs: rawMeta.savedAtMs,
      expiresAtMs: rawMeta.expiresAtMs,
      pageCount: rawMeta.pageCount,
      totalBytes: rawMeta.totalBytes,
    };
  } catch {
    return null;
  } finally {
    db?.close();
  }
}

/**
 * Restores the complete draft (settings, active index, and ordered page blobs).
 * Automatically purges expired (> 24 hours) or corrupted draft records.
 */
export async function loadFullDraft(): Promise<LoadedDraft | null> {
  if (!isIndexedDbAvailable()) return null;
  let db: IDBDatabase | null = null;
  try {
    db = await openDraftDb();
    const tx = db.transaction([META_STORE, PAGES_STORE], 'readonly');
    const rawMeta: unknown = await reqPromise(tx.objectStore(META_STORE).get(META_KEY));
    if (!rawMeta) return null;

    if (!isValidDraftMeta(rawMeta) || isDraftExpired(rawMeta.expiresAtMs)) {
      db.close();
      db = null;
      await clearDraft();
      return null;
    }

    const pagesStore = tx.objectStore(PAGES_STORE);
    const records: DraftPageRecord[] = [];
    for (const id of rawMeta.pageIds) {
      const rec: unknown = await reqPromise(pagesStore.get(id));
      if (isValidDraftPageRecord(rec)) {
        records.push(rec);
      }
    }

    if (records.length === 0) {
      db.close();
      db = null;
      await clearDraft();
      return null;
    }

    records.sort((a, b) => a.order - b.order);
    return { meta: rawMeta, pages: records };
  } catch {
    return null;
  } finally {
    db?.close();
  }
}

/**
 * Saves current real user pages and settings to on-device IndexedDB with a 24-hour TTL.
 * Reports structured failure reason ('unavailable' | 'quota' | 'unknown') without losing in-memory pages.
 */
export async function saveDraft(input: {
  pages: DraftPageRecord[];
  activeIndex: number;
  settings: PdfSettings;
}): Promise<SaveDraftResult> {
  if (!isIndexedDbAvailable()) {
    return { saved: false, reason: 'unavailable' };
  }
  if (input.pages.length === 0) {
    await clearDraft();
    return { saved: true };
  }

  let db: IDBDatabase | null = null;
  try {
    db = await openDraftDb();
    const now = Date.now();
    const meta: DraftMetaRecord = {
      version: 1,
      savedAtMs: now,
      expiresAtMs: now + DRAFT_TTL_MS,
      activeIndex: Math.max(0, Math.min(input.activeIndex, input.pages.length - 1)),
      settings: input.settings,
      pageCount: input.pages.length,
      totalBytes: input.pages.reduce((sum, p) => sum + p.bytes, 0),
      pageIds: input.pages.map((p) => p.id),
    };

    const tx = db.transaction([META_STORE, PAGES_STORE], 'readwrite');
    const pagesStore = tx.objectStore(PAGES_STORE);
    const keepIds = new Set(meta.pageIds);

    const existingKeys = (await reqPromise(pagesStore.getAllKeys())) as IDBValidKey[];
    for (const key of existingKeys) {
      if (typeof key === 'string' && !keepIds.has(key)) {
        pagesStore.delete(key);
      }
    }

    for (const page of input.pages) {
      pagesStore.put(page);
    }
    tx.objectStore(META_STORE).put(meta, META_KEY);
    await txDone(tx);
    return { saved: true };
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'QuotaExceededError') {
      return { saved: false, reason: 'quota' };
    }
    return { saved: false, reason: 'unknown' };
  } finally {
    db?.close();
  }
}
