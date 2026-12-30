# Pagio — Product Specification

> Status: Phase 1D complete (offline service worker, hardened IndexedDB recovery & expiry, automated privacy audit, worker-crash fallback, 25-page batch, cancel/repeat, keyboard accessibility & reduced-motion verification complete in desktop headless Chromium; awaiting physical Android hardware QA & explicit approval for launch preparation)
> Brand name: **Pagio** (confirmed). Domain, contact email, operator identity, and hosting provider remain centralized placeholders in `lib/site-config.ts`.

## Role and goal

Pagio is a commercial web app that turns photos into well-formatted PDFs. It is India-first, mobile-first (Android Chrome first), and free, with no ads at launch. Primary users are online applicants, students, office workers, and small businesses.

### Core promise
> "Your documents stay on your device. No account. No document upload."

Display this promise only while it is true and verified in the browser network panel.

### Success metric
A first-time user on a mid-range Android phone turns 5 photos into a correctly ordered A4 PDF under a chosen file size, without instructions.

## Workflow rules

- Keep `docs/SPEC.md` (specification), `docs/DESIGN.md` (design rules), and `docs/PROGRESS.md` (status) up to date. Read all three before every phase.
- Do not assume. Surface unclear items, conflicts, or user-visible decisions in one batch at the start of each phase with a recommended answer for each.
- Build only the requested phase, then stop.
- No fake features: every visible control works and affects output. No "coming soon" buttons, links to unbuilt tools, or invented statistics, testimonials, or ratings.
- Do not rewrite working code or add a dependency without stating why and confirming maintenance status.
- End each phase with three lists: **done and tested (and how)**, **done but untested**, **blocked**. Never report a build or test not actually run.

## Platform rules (override AI Studio defaults)

- Next.js App Router with `output: 'export'`, React, TypeScript strict mode, Tailwind CSS v4, Lucide, Zod, dnd-kit.
- Fully static. No server code, API routes, server actions, database, authentication, Firebase, Workspace integration, Gemini API, or API keys. OCR and image enhancement never call a cloud or AI service.
- If the environment cannot build or preview a static export, stop and report it. Do not change the architecture unilaterally.
- Self-host fonts, workers, WebAssembly, and language files. Tool pages load zero third-party scripts.
- PDF engine: `@cantoo/pdf-lib` (actively maintained fork, v2.x), subject to browser compatibility testing. Preview with `pdfjs-dist`, loaded lazily only when displaying the generated PDF.
- Drag and drop: prototype maintained `@dnd-kit/react` adapter and verify compatibility with React 19.2.1 before adopting; do not add unnecessary helper packages.
- Motion: pure CSS transitions only (`120 / 200 / 320 ms`, `cubic-bezier(.32,.72,0,1)`). Do not introduce a motion JS dependency unnecessarily.

## Screens & information architecture

### Mobile editor (designed at 360 px first)
- Top bar (translucent blur with solid fallback): Back, page count (`4 pages`), Add.
- Center: active page sheet (`A4` true aspect ratio, dimensions underneath, crop marks in accent colour when selected).
- Action row beneath sheet: `Rotate`, `Crop`, `Delete` (all with Lucide icons 1.75 stroke + text labels).
- Thumbnail filmstrip: numbered pages `[1] [2] [3] [4] [+]` with reorder support.
- Sticky bottom bar (translucent blur with solid fallback): settings summary (`A4, Fit, Balanced`) + `Change`, and full-width 48 px `Create PDF` primary button.

### Desktop editor (columns: 240 px, flexible, 320 px)
- Left rail (240 px): Pages list (`1`, `2`, `3`, ...), `Add`.
- Center canvas (flexible): active page sheet + `Rotate`, `Crop`, `Delete`.
- Right rail (320 px): Page size, Orientation, Margins, Image fit, File size / quality, `Create PDF`.

### Home page
- Tool is the hero.
- Desktop: left column has headline `"Convert photos to PDF online"`, one supporting line, `"Select images"`, `"Take photo"`, supported formats, and limits; beside it is an empty A4 sheet with crop marks that accepts dropped files.
- Mobile: headline, sheet, buttons.
- Below hero (left-aligned typography, no cards): How it works, what you can control (shown with real screens), Privacy, Supported formats, FAQ.
- Header: logo, `How it works`, `FAQ` (add `PDF tools` only once a second tool exists).
- Selecting files opens the editor without a page reload.

Every screen supports **empty**, **loading**, **error**, and **success** states.

## Core converter specification

### Input
- Formats: JPEG, PNG, WebP. Validated by magic-byte file signature, extension, and MIME type.
- Config constants: max `25` images, `15 MB` each, `75 MB` total (decimal SI: `1 KB = 1,000 B`, `1 MB = 1,000,000 B`).
- Decoded-pixel limit: **do not assume 64 MP is safe**. Benchmark real mid-range Android devices, decode sequentially, downsample early, and release image resources immediately. Set the final pixel limit from testing.
- No HEIC until a decoder is verified.
- Entry methods: multi-select, drag and drop, paste on desktop.
- `"Take photo"` uses a separate `<input capture="environment">` so multi-select stays intact.

### Editing
- Thumbnails appear one by one with placeholders. Invalid files show a clear reason without blocking valid ones.
- Reorder by touch long-press, mouse drag, or keyboard.
- Rotate, manual crop, add, delete, and clear all, with Undo instead of confirmation pop-ups.
- Show dimensions and file size for each image.
- Browser Back returns one step with work intact; warn before unloading with unsaved work.

### Draft recovery
- Persist draft on-device only in IndexedDB (handles mobile Chrome tab reload after opening camera).
- Offer to restore existing draft.
- Delete draft on `"Clear all"`, `"Create another PDF"`, or after 24 hours.

### Settings
- Page size: A4 (`210 × 297 mm`), A5 (`148 × 210 mm`), US Letter (`215.9 × 279.4 mm`).
- Orientation: Portrait, Landscape, or Auto per photo.
- Margins: None `0 mm`, Small `6 mm`, Normal `12 mm`, Large `20 mm`.
- Image fit: Fit (whole image, centred), Fill (covers page, shows crop preview), Actual size (centred, never enlarged).
- Quality: High, Balanced, Small file.
- Extras: Custom filename, page numbers toggle, white background (always flatten transparency onto white).

### Image pipeline
- Apply EXIF orientation (`createImageBitmap` with `imageOrientation: 'from-image'`).
- Remove sensitive EXIF and GPS metadata from everything embedded while **preserving ICC colour profiles and required decoder metadata** (do not blindly strip APP1–APP15 segments).
- Flatten transparency onto white.
- Never stretch images.
- At High quality, when pixels need no change, test lossless JPEG passthrough separately once selective metadata stripping is implemented.

### Generation
- Runs in a Web Worker (`OffscreenCanvas` with tested fallback).
- Decodes one image at a time; releases bitmaps and object URLs promptly.
- Real progress (`"Page 3 of 10"`), Cancel button, block duplicate jobs.

### Result
- Shows filename, actual size, page count, page size, compression status, and preview (`pdfjs-dist`, lazy-loaded).
- Actions: `Download PDF`, `Share PDF` (Web Share API where supported), `Create another PDF`.

## Target file size algorithm

Targets: `100 KB`, `200 KB`, `500 KB`, `1 MB`, `2 MB`, or custom.
Count decimal SI units consistently: **1 KB = 1,000 bytes**, **1 MB = 1,000,000 bytes**. Use built-in PDF Helvetica for optional page numbering.

1. Compute per-page byte budget = `(target - PDF overhead)`, weighted by image complexity.
2. Binary-search JPEG quality per page. If still too large, step down resolution: `200 -> 150 -> 120 -> 96 DPI`.
3. Build full PDF, measure real bytes, adjust and rebuild (max `6` passes).
4. Floors: quality `0.45`, resolution `96 DPI`. Tune on real text documents; never drop below floors silently.
5. Show exactly one status:
   - `"Target achieved"`
   - `"Best possible result generated"` (close, slightly over)
   - `"Target cannot be achieved at acceptable quality"`
   Always show actual byte size and suggest an actionable fix.

## Privacy & security

- Zero network transmission of photos, PDFs, thumbnails, filenames, or document text. Add automated Playwright test failing if a tool page requests another origin.
- Static export ignores Next.js `headers()`; emit `_headers` for host once hosting provider and working static export are established. **Defer automated CSP hash-generation script** until then, and do not assume a 2,000-byte universal header limit.
- Privacy policy covers hosting logs, analytics, on-device processing and drafts, retention, contact, and user rights. Never claim "no data at all is collected". Keep operator identity, domain, contact email, and hosting details configurable until provided — flag anything requiring professional legal review.
- Analytics: typed no-op interface until a cookieless provider is selected. Allowed events: `tool_opened`, `upload_completed`, `image_removed`, `settings_changed`, `pdf_generation_started`, `pdf_generation_completed`, `pdf_generation_failed`, `pdf_downloaded`, `share_attempted`. Zero document metadata.
- India DPDP Act/Rules: core Data Fiduciary duties commence **13 May 2027** (MeitY phased rollout: Phase 1 13 Nov 2025, Phase 2 13 Nov 2026, Phase 3 13 May 2027). Under-18s count as children. No behavioural tracking; flag legal review items (notice, children/parental consent, grievance contact, hosting logs).

## Performance, offline & SEO

- Targets: LCP `≤ 2.5 s`, INP `≤ 200 ms`, CLS `≤ 0.1`. Initial home JS `≤ 170 KB` gzipped. Heavy libs lazy-loaded.
- Offline after first load: service worker caches app shell and converter workers, offering refresh when a new version exists.
- Browser priority: Android Chrome, desktop Chrome, Edge, iOS Safari, Firefox.
- Routes (distinct, useful content each):
  - `/`, `/image-to-pdf/`, `/jpg-to-pdf/`, `/png-to-pdf/`
  - `/guides/make-a4-pdf/`, `/guides/reduce-pdf-size/`
  - `/about/`, `/privacy/`, `/terms/`, `/contact/`
- Unique titles/descriptions, canonical URLs, `sitemap.xml`, `robots.txt`, Open Graph, semantic HTML, alt text, internal links, accurate structured data only.
- Search themes: photo to PDF, image to PDF, JPG to PDF, PNG to PDF, multiple images to PDF, images to A4 PDF, reduce PDF file size, compress PDF to 200 KB, photos to PDF on Android.

## Monetization / ads policy

No ad code, ad slots, placeholders, or consent banner at launch. Tool pages remain free of third-party scripts so guide pages could monetize independently in the future without touching the converter.

## Testing

- Vitest for pure logic, Playwright for end-to-end flows, both via GitHub Actions.
- Parse generated PDFs in tests to verify page count, order, page dimensions in points (A4 = `595.28 × 841.89 pt`), and exact byte size.
- Coverage matrix: 1 JPG, 10 JPGs, mixed JPG+PNG, WebP, very large photo, EXIF-rotated photo, transparent PNG, sorting, measured compression, impossible target, corrupt file, unsupported file, empty selection, repeated taps, reset, mobile download, offline use. Target `≥ 98%` export success.
- Layout checks at `360`, `390`, `768`, and `1280 px`.
- Deliver manual real-Android checklist for deployed site.

## Phases

- **Phase 0**: Spec/design/progress docs, questions & conflicts, architecture plan + competitor notes, request 3 real photos, build 2 home+mobile directions (no processing logic) + 2 alternate accents & typefaces. After direction chosen: desktop editor, settings sheet, generating, result, error screens. Stop and wait for `"approved"`.
