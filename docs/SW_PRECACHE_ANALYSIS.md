# Pagio — Service-Worker Precache Payload & Bandwidth Analysis

> **Status:** Read-only measurement during Phase 1D code freeze  
> **Build Measured:** `out/sw.js` (`CACHE_NAME = "pagio-shell-7300b1673bf6"`, **39 URLs**, 0 missing)  
> **Policy:** No files or service-worker entries have been modified or removed. All optimizations listed below are **deferred until after physical-device QA** and must be re-tested against the offline PDF workflow before adoption.

---

## 1. Summary Totals

| Metric | Value | Notes |
| --- | ---: | --- |
| Precached URLs | **39** | All 39 exist in `out/`; `/sw.js` itself is excluded |
| Total raw size | **5,833,631 bytes** (`5,833.63 KB` / `5.834 MB`) | Decimal SI (`1 KB = 1,000 B`, `1 MB = 1,000,000 B`) |
| Total gzipped size | **3,498,509 bytes** (`3,498.51 KB` / `3.499 MB`) | Measured with Node `zlib.gzipSync` (default level); real CDN Brotli may be slightly smaller for text assets |
| Initial modern-browser `/` JS | **129.70 KB gz** (`444.03 KB` raw) | 7 scripts — **provisional**, subject to production network verification |

---

## 2. Breakdown by Category

| Category | URLs | Raw (KB) | Gzip (KB) | Share of SW Install (gz) | Required for Offline Photo-to-PDF? |
| --- | ---: | ---: | ---: | ---: | --- |
| **Demo Images** (`/demo/*.jpg`) | 3 | 2,374.21 | **2,336.59** | **66.8%** | **No** (only sample/demo previews — see §4) |
| **JS: Lazy / Secondary Chunks** (`@cantoo/pdf-lib`, `pdfjs-dist`, error/legacy Next chunks) | 17 | 1,451.83 | **514.31** | **14.7%** | Mixed (PDF/worker chunks **yes**; Next pages-router error chunks **likely no**) |
| **PDF.js Worker** (`/workers/pdf.worker.min.mjs`) | 1 | 1,271.91 | **380.09** | **10.9%** | **Yes** (required for offline PDF preview) |
| **JS: Initial Home (Modern)** | 7 | 444.03 | **129.70** | **3.7%** | **Yes** (already fetched on initial load) |
| **Fonts** (Hanken Grotesk `.woff2`) | 5 | 73.92 | **74.05** | **2.1%** | Latin subset **yes** (`35.72 KB`); non-Latin subsets optional |
| **Legacy `noModule` Polyfills** (`polyfills-42372ed130431b0a.js`) | 1 | 112.59 | **39.63** | **1.1%** | **No** on modern Android Chrome |
| **HTML Shell** (`/`, `/index.html`, `/404.html`, `/404/index.html`) | 4 | 69.87 | **16.56** | **0.5%** | App shell **yes** (two entries are exact byte duplicates) |
| **CSS** | 1 | 35.26 | **7.57** | **0.2%** | **Yes** |
| **Total** | **39** | **5,833.63** | **3,498.51** | **100.0%** | — |

---

## 3. Largest Individual Precached Files

| URL | Category | Raw (KB) | Gzip (KB) |
| --- | --- | ---: | ---: |
| `/demo/physics-notes-page1.jpg` | Demo Images | 863.38 | **851.13** |
| `/demo/bookstore-receipt.jpg` | Demo Images | 786.43 | **773.86** |
| `/demo/workshop-schedule.jpg` | Demo Images | 724.40 | **711.61** |
| `/workers/pdf.worker.min.mjs` | PDF.js Worker | 1,271.91 | **380.09** |
| `/_next/static/chunks/877.cf3e2226c9f4bd16.js` | Lazy PDF / Preview | 564.92 | **243.50** |
| `/_next/static/chunks/9b0008ae.06450a9514f5ea27.js` | Lazy PDF / Worker Core | 449.06 | **134.23** |
| `/_next/static/chunks/framework-532274e27b14bff7.js` | Next.js pages-router chunk | 219.01 | **68.89** |
| `/_next/static/chunks/4bd1b696-21f374d1156f834a.js` | Initial Home (Modern) | 173.02 | **54.36** |
| `/_next/static/chunks/255-59c6bd2e9ada8e79.js` | Initial Home (Modern) | 174.04 | **46.56** |
| `/_next/static/chunks/polyfills-42372ed130431b0a.js` | Legacy `noModule` Polyfills | 112.59 | **39.63** |
| `/_next/static/chunks/main-f277169c7ef591b3.js` | Next.js pages-router chunk | 128.19 | **37.01** |
| `/_next/static/media/hanken-grotesk-latin-wght-normal.608f75a2.woff2` | Font (Latin variable) | 35.72 | **35.76** |

**Exact font subsets precached:**
- `hanken-grotesk-latin-wght-normal.608f75a2.woff2` (`35.72 KB`)
- `hanken-grotesk-latin-ext-wght-normal.a199a4aa.woff2` (`18.46 KB`)
- `hanken-grotesk-extra-wght-normal.2d0d84ab.woff2` (`9.51 KB`)
- `hanken-grotesk-vietnamese-wght-normal.3cba6ff0.woff2` (`8.99 KB`)
- `hanken-grotesk-cyrillic-ext-wght-normal.70f252ca.woff2` (`1.23 KB`)

**Exact HTML shell duplicates:**
- `/` and `/index.html` are identical (`27.34 KB` raw / `6.07 KB` gz each).
- `/404.html` and `/404/index.html` are identical (`7.60 KB` raw / `2.21 KB` gz each).

---

## 4. First-Installation Bandwidth Impact

Service-worker installation runs in the **background** after initial page load, so it does **not** block first paint or first interaction. However, on metered or slow mobile connections in India, the **~3.50 MB gz** background download affects:
- Mobile data consumed on the user's very first visit (and again whenever `CACHE_NAME` changes across a new build, because `sw.js` fetches every entry in `PRECACHE_URLS` cleanly into the new cache before replacing the old one).
- Time required before full offline PDF generation is ready after first landing on `/`.
- Probability of an incomplete SW install if a user closes the tab quickly on a weak 3G/4G connection.

### Rough theoretical transfer time for `3.50 MB` gz (background SW install)
*(Assumes sustained payload throughput only; excludes DNS/TLS, RTT overhead, CPU contention, and HTTP cache hits for the ~130 KB initial JS already downloaded.)*

| Connection Profile | Effective Throughput | Current SW Precache (`3.50 MB` gz) | Hypothetical Core-Only Offline (`~1.01 MB` gz)* |
| --- | ---: | ---: | ---: |
| Slow 3G | ~400 kbps (`50 KB/s`) | ~70 s | ~20 s |
| Fast 3G | ~1.5 Mbps (`187.5 KB/s`) | ~18.7 s | ~5.4 s |
| Mid 4G (India rural/congested) | ~5 Mbps (`625 KB/s`) | ~5.6 s | ~1.6 s |
| Good 4G / Wi-Fi | ~15 Mbps (`1,875 KB/s`) | ~1.9 s | ~0.5 s |

*\*Hypothetical Core-Only Offline excludes the 3 demo JPEGs (`2,336.59 KB` gz), `noModule` polyfills (`39.63 KB` gz), unused Next.js pages-router chunks (`~105.90 KB` gz), and duplicate HTML entries (`~8.28 KB` gz) — strictly illustrative; **NOT** implemented or verified offline.*

---

## 5. Deferred Post-QA Candidate Reductions (Do Not Apply During Freeze)

When physical-device QA is complete and launch preparation is approved, candidate reductions to investigate — **each requiring an explicit offline PDF regression test** — are, in order of impact:

1. **Remove `/demo/*.jpg` from mandatory SW precache (`-2,336.59 KB` gz / `-66.8%`):** Keep demo photos lazy/on-demand (cached at runtime if visited), and replace with final approved demo photos sized appropriately for web (or omit demo images from the cold offline shell).
2. **Exclude `polyfills-*.js` (`noModule`) from SW precache (`-39.63 KB` gz / `-1.1%`):** Modern Android Chrome never loads it.
3. **Audit Next.js pages-router chunks (`framework-*.js`, `main-*.js`, `~-105.90 KB` gz):** Confirm they are not loaded by `/` or `/404` under App Router before considering exclusion.
4. **Deduplicate HTML entries (`-8.28 KB` gz):** Cache `/` and `/404.html` without duplicating `/index.html` and `/404/index.html` (requires verifying `trailingSlash` offline navigation fallback).
5. **Non-Latin Hanken Grotesk subsets (`-38.19 KB` gz):** Consider keeping `latin` + `latin-ext` precached and runtime-caching others if unused by launch copy.
6. **Note on `/workers/pdf.worker.min.mjs` (`380.09 KB` gz) and lazy PDF chunks (`~377.73 KB` gz combined for `877.*` + `9b0008ae.*`):** Keep these precached so offline PDF creation and `pdfjs-dist` preview remain guaranteed to work without network access.
