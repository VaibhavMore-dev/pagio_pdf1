import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('out');
const SW_PATH = path.join(OUT_DIR, 'sw.js');

if (!fs.existsSync(OUT_DIR)) {
  console.error('Missing out/ directory. Run next build before generate-sw.mjs.');
  process.exit(1);
}

/** Recursively collect files relative to out/ that belong in the offline app shell. */
function walk(dir, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, results);
    } else {
      const rel = '/' + path.relative(OUT_DIR, full).split(path.sep).join('/');
      if (rel === '/sw.js') continue;
      if (rel.endsWith('.map') || rel.endsWith('.txt')) continue;
      if (
        rel === '/index.html' ||
        rel === '/404.html' ||
        rel === '/404/index.html' ||
        rel.startsWith('/_next/static/') ||
        rel.startsWith('/workers/') ||
        rel.startsWith('/demo/')
      ) {
        results.push(rel);
      }
    }
  }
  return results;
}

const files = walk(OUT_DIR).sort();
if (!files.includes('/')) {
  files.unshift('/');
}

// Derive deterministic version hash from actual precache file contents
const hash = crypto.createHash('sha256');
for (const rel of files) {
  if (rel === '/') continue;
  const full = path.join(OUT_DIR, rel.slice(1));
  if (fs.existsSync(full)) {
    hash.update(rel);
    hash.update(fs.readFileSync(full));
  }
}
const version = hash.digest('hex').slice(0, 12);
const cacheName = `pagio-shell-${version}`;

const swSource = `/* Pagio offline service worker — generated per build */
const CACHE_NAME = ${JSON.stringify(cacheName)};
const PRECACHE_URLS = ${JSON.stringify(files, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // Cache each asset individually so a single optional fetch issue never aborts offline install
      await Promise.all(
        PRECACHE_URLS.map(async (url) => {
          try {
            const response = await fetch(url, { cache: 'reload' });
            if (response.ok) {
              await cache.put(url, response);
            }
          } catch {
            // Skip unreachable URL during install
          }
        })
      );
    })
  );
  // Wait for user confirmation before taking control so active tabs never mix asset versions
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('pagio-shell-') && key !== CACHE_NAME)
            .map((oldKey) => caches.delete(oldKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Never intercept non-GET requests, blob/data URLs, or cross-origin requests
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/sw.js') return;

  // Navigation requests: network-first with cached shell fallback for offline launches
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/', copy)).catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          return (
            (await cache.match(url.pathname)) ||
            (await cache.match('/index.html')) ||
            (await cache.match('/')) ||
            new Response('Offline. Open Pagio once online to enable offline use.', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' },
            })
          );
        })
    );
    return;
  }

  // Static app shell, lazy PDF chunks, fonts, demo images, and self-hosted workers: cache-first
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((response) => {
        // Only cache same-origin static assets; never cache private documents or errors
        if (
          response.ok &&
          (url.pathname.startsWith('/_next/static/') ||
            url.pathname.startsWith('/workers/') ||
            url.pathname.startsWith('/demo/'))
        ) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return response;
      });
    })
  );
});
`;

fs.writeFileSync(SW_PATH, swSource, 'utf8');
console.log(`Generated ${SW_PATH} (${cacheName}, ${files.length} precached URLs)`);
