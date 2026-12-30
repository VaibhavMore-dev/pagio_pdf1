'use client';

import { useEffect, useState } from 'react';
import { RefreshCw, WifiOff, X } from 'lucide-react';

/**
 * Registers the self-hosted offline service worker (/sw.js) and provides:
 * 1. A calm Direction A refresh prompt whenever a newer build is waiting (never swaps versions silently).
 * 2. A quiet offline indicator when connectivity drops so users know on-device conversion keeps working.
 */
export function ServiceWorkerUpdater() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [dismissedUpdate, setDismissedUpdate] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const updateOnline = () => setIsOffline(!navigator.onLine);
    updateOnline();
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    return () => {
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
    };
  }, []);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !('serviceWorker' in navigator) ||
      process.env.NODE_ENV !== 'production'
    ) {
      return;
    }

    let refreshing = false;
    const onControllerChange = () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    let active = true;
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((reg) => {
        if (!active) return;
        if (reg.waiting) {
          setWaitingWorker(reg.waiting);
        }
        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (
              installing.state === 'installed' &&
              navigator.serviceWorker.controller
            ) {
              setWaitingWorker(installing);
              setDismissedUpdate(false);
            }
          });
        });
      })
      .catch(() => {
        // Silently ignore registration errors on unsupported contexts (e.g. non-secure origins)
      });

    return () => {
      active = false;
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, []);

  const handleRefresh = () => {
    if (!waitingWorker) {
      window.location.reload();
      return;
    }
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
  };

  const showUpdate = Boolean(waitingWorker && !dismissedUpdate);
  if (!showUpdate && !isOffline) return null;

  return (
    <div className="pointer-events-none fixed right-4 bottom-16 left-4 z-50 flex flex-col items-center gap-2 sm:right-auto sm:bottom-4 sm:left-4 sm:items-start">
      {showUpdate && (
        <div
          role="status"
          aria-live="polite"
          className="pagio-neu-raised pointer-events-auto flex w-full max-w-[368px] items-center justify-between gap-3 rounded-[var(--radius-panel)] px-4 py-3 text-ink"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="pagio-neu-inset-sm flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-accent">
              <RefreshCw size={15} strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="type-caption font-medium text-ink">
              A new version of Pagio is ready.
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleRefresh}
              className="pagio-btn-primary type-caption min-h-[36px] cursor-pointer rounded-[var(--radius-control)] px-3.5"
            >
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setDismissedUpdate(true)}
              aria-label="Dismiss update notice"
              className="pagio-icon-btn flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-ink-muted"
            >
              <X size={15} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {isOffline && (
        <div
          role="status"
          aria-live="polite"
          className="pagio-neu-raised-sm pointer-events-auto inline-flex items-center gap-2.5 rounded-[var(--radius-input)] px-3.5 py-2.5 text-ink"
        >
          <WifiOff size={15} strokeWidth={1.75} className="shrink-0 text-accent" aria-hidden="true" />
          <span className="type-caption font-medium text-ink">
            Offline mode. PDF creation still runs on your device.
          </span>
        </div>
      )}
    </div>
  );
}
