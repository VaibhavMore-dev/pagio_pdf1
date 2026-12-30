# Pagio — Progress Log

## Current Milestone: Immersive Paper Universe Redesign (Presentation-Only) — Verified in headless Chromium (Physical-device QA tracked in `docs/MANUAL_QA_REPORT.md`)

### Art Direction & Scope (Zero new dependencies; zero logic/worker/PDF/DB/SW/config edits)
- **Reference disclosure:** No CARNEVALE screenshot was attached in the prompt turn or stored in the workspace; authored an original **"Paper Universe"** presentation layer directly from the 18-part written brief using locked Deep Teal (`#0B6B70`) and self-hosted `Hanken Grotesk`.
- **Created / modified presentation files:**
  - `components/home/PaperUniverseDecor.tsx` (NEW) — decorative folded-paper SVG ribbons, softened mobile wash, 4 asymmetric floating CSS/SVG document sheets (`xl+`), and restrained tablet edge sheet (`md..xl`); zero WebGL, zero raster images, zero JS animation loops.
  - `lib/copy/en.ts` — updated hero headline & supporting copy only (`"Your photos. Beautifully transformed into PDFs."`).
  - `app/globals.css` — added Paper Universe tokens (`#F5F3EC`, `#F0F0EA`, `#FAFAF8`, `#F3F8F7`, `#E8F2F0`, `#C8DCDA`), `.pagio-hero-atmosphere`, `.pagio-desk-atmosphere`, `.pagio-band-ivory/stone/teal`, `.pagio-doc-card*`, compositor-only `@keyframes pagioFloatA/B/C` (disabled under `prefers-reduced-motion: reduce`), and refined `.type-display`, `.pagio-workspace`, and `.pagio-dropzone`.
  - `components/home/HomeDirectionA.tsx` — integrated `<PaperUniverseDecor />`, editorial hero framing (`max-w-[1020px] 2xl:max-w-[1120px]`), alternating editorial bands, asymmetric `#features`, miniature step mock-frames in `#how-it-works`, `#formats` ledger, open hairline `#privacy`, sticky 2-column `#faq`, and minimal stone footer. All hooks, handlers, drag-and-drop, and separate gallery/camera inputs untouched.
  - `components/home/HomeIllustrations.tsx` — harmonized back sheet fill inside `UploadSheetsIllustration` to `#F5F3EC`.
  - `components/editor/EditorWorkspace.tsx`, `components/editor/CropOverlay.tsx`, `components/screens/GeneratingScreen.tsx`, `components/screens/ResultScreen.tsx`, `components/screens/ErrorRecoveryScreen.tsx` — harmonized with `.pagio-desk-atmosphere`.
  - `docs/DESIGN.md`, `docs/PROGRESS.md` — recorded design layer and verification results.
- **Unchanged / Protected:** `components/PagioPhase0App.tsx`, all `lib/*.ts` logic/test files (only `lib/copy/en.ts` hero copy changed), `workers/image-processor.worker.ts`, `public/workers/pdf.worker.min.mjs`, `scripts/generate-sw.mjs`, `components/pdf/PdfPreview.tsx`, `components/sheet/PaperSheet.tsx`, `components/brand/PagioMark.tsx`, `next.config.ts`, `tsconfig.json`, `postcss.config.mjs`, `eslint.config.mjs`, `package.json`, `package-lock.json`, `bun.lock`, `docs/SPEC.md`, `docs/MANUAL_QA_REPORT.md`, `docs/SW_PRECACHE_ANALYSIS.md`.

### Optimization Metrics (Baseline vs Final `out/`)
- **Modern-browser JS (7 scripts, excl. `noModule` polyfill):** `452.38 KB` / `131.49 KB` gz → `464.09 KB` / **`133.78 KB` gz** (`+2.29 KB` gz; **`36.22 KB` under `170 KB`**).
- **All JS incl. legacy `noModule` polyfill (8 scripts):** `562.34 KB` / `170.19 KB` gz → `574.05 KB` / **`172.47 KB` gz** (`+2.28 KB` gz).
- **CSS:** `53.15 KB` / `10.68 KB` gz → `60.80 KB` / **`12.09 KB` gz** (`+1.41 KB` gz).
- **Service Worker precache (`out/sw.js`, 39 URLs):** `pagio-shell-1804b5e5f5f7` (`5.921 MB` raw / `3.517 MB` gz) → `pagio-shell-1cec68a04869` (`5.962 MB` raw / **`3.525 MB` gz**, `+8 KB` / `+0.23%`, zero raster assets added).

### Verification Results (exported `out/` via local Python HTTP server)
- `compile_applet` (`next build && node scripts/generate-sw.mjs`): **PASS**.
- `lint_applet` (`eslint .`): **PASS (0 errors, 0 warnings)**.
- Unit tests (5 suites, run prior to spacing/mobile-wash polish with zero logic edits since): **28/28 passed, 0 failed**.
- **Responsive DOM check (`playwright-cli` headless Chromium, `overflowX = 0` & `pdfOnHome = false` on all 6 viewports):**
  - `1440×900`: `wsW=1020`, `hdrH=67`, `h1Fs=56.8`, `wsBottom=817`, `fitsFold=true` (`ox=0`).
  - `1280×800`: `wsW=1020`, `hdrH=67`, `h1Fs=56.8`, `wsBottom=810`, `fitsFold=false` (`ox=0`; outer card bottom edge sits `10 px` below fold; privacy copy fully visible above fold).
  - `1024×800`: `wsW=928`, `hdrH=67`, `h1Fs=50.2`, `wsBottom=784`, `fitsFold=true` (`ox=0`).
  - `768×900`: `wsW=688`, `hdrH=67`, `h1Fs=37.6`, `wsBottom=778`, `fitsFold=true` (`ox=0`).
  - `390×844`: `wsW=358`, `hdrH=65`, `h1Fs=31.2`, `wsBottom=883`, `fitsFold=false` (`ox=0`).
  - `360×800`: `wsW=328`, `hdrH=65`, `h1Fs=31.2`, `wsBottom=929`, `fitsFold=false` (`ox=0`).
- **Removals & reduced motion:** `headerSelectBtn: false`, `hasSampleBtn: false`, `hasScreensBtn: false`, `prefers-reduced-motion: reduce` → `.pagio-float-slow-a` `animationName: "none"`.
- **End-to-end functional regression & PDF inspection (`playwright-cli` + `@cantoo/pdf-lib`):**
  - Separate file inputs verified (`multiple:true, accept:".jpg,.jpeg,.png,.webp", capture:null` and `multiple:false, accept:"image/*", capture:"environment"`).
  - 2 valid PNGs + 1 corrupt `.jpg`: inline alert shown (`corruptAlertVisible: true`), `2 pages` opened, `Move down: page 1`, `Rotate`, `Crop` + `Apply crop`, `Delete` + `Undo` (`deleteAndUndo: true`).
  - Reload triggered real `beforeunload` modal dialog (accepted via `dialog-accept`), `draftVisibleAfterReload: true`, `Restore draft` → `Create PDF` → `Download PDF` (`pagio-documents.pdf`), `createAnotherBottom: 797` (`createAnotherFitsFold: true`).
  - Independently parsed downloaded PDF: **`4,194` bytes**, `%PDF-1.7`, **2 pages**, exact **`595.28 × 841.89 pt`** each, `creator: "Pagio"`, `title: "pagio-documents"` (preview page 1 shows reordered `pagio_pu_secret_beta.png`).
  - Privacy & console audit: `0` external requests, `0` mutating requests, `0` leaked filenames, `0` console errors, `0` console warnings, `0` page errors (`14` runtime requests after reload; `52` cached/static requests noted by CLI).
- **Screenshots visually inspected (`.aistudio/artifacts/computer_use/`):** `pu-fix-1440.png`, `pu-fix-1280.png`, `pu-fix-390.png`, `pu-fix-360.png`, `pu-features-1440.png`, `pu-how-1440.png`, `pu-privacy-1440.png`, `pu-faq-1440.png`, `pu-editor-1280.png`, `pu-crop-1280.png`, `pu-editor-360.png`, `pu-result-1280.png`.

---

## Previous Milestone: Neumorphic Homepage Refinement (Presentation-Only) — Verified in headless Chromium (Physical-device QA tracked in `docs/MANUAL_QA_REPORT.md`)

### Requested Removals & Visual Refinements (Zero new dependencies; zero logic/state/handler/worker/PDF/DB/SW/config edits)
- **Exact removals & copy update:**
  1. Removed navbar **`Select Images`** button (`components/home/HomeDirectionA.tsx`) — desktop shows logo + `Image to PDF`, `How it works`, `Features`, `FAQ`; mobile shows logo + hamburger toggle.
  2. Updated hero supporting line (`lib/copy/en.ts`) to exact: **`"Combine your photos into a clean, beautifully formatted PDF in seconds."`**
  3. Removed visible **`"Try with sample photos"`** link/button from the upload area (underlying `onOpenSampleEditor` prop and demo assets preserved).
  4. Removed floating **`"Screens"`** review control from `components/PagioPhase0App.tsx` (all `?screen=...` URL routing preserved).
- **Modified files (presentation only):**
  - `lib/copy/en.ts` — updated `en.hero.supporting`.
  - `components/PagioPhase0App.tsx` — removed floating `Screens` button/popover, `LayoutGrid`/`X` import, and review state.
  - `components/home/HomeIllustrations.tsx` — fluidly enlarged `UploadSheetsIllustration` (`134/152/168 px`).
  - `app/globals.css` — refined contrast tokens (`#ECEDEF` desk, `#F7F9F9` surface, `#E9ECEE` muted, `#50555B` ink-muted, `#646A71` ink-subtle, `#E0E4E6` hairline), dual-direction shadow tiers, subtle teal atmospheric gradient (`.pagio-hero-atmosphere`), near-white `.pagio-workspace`, recessed `#F4F7F7` `.pagio-dropzone`, stronger Hanken Grotesk scale (`.type-display`, `.type-lead`, `.type-drop-heading`), and `120–220 ms` motion tokens.
  - `components/home/HomeDirectionA.tsx` — widened desktop workspace to `max-w-[1280px]` (`89%` at `1440px`, `93%` at `1280px`), exact upload content order, larger `56–58px` raised buttons, single-line desktop subtitle & privacy reassurance, and tightened empty vertical padding so the entire converter workspace fits above the fold on desktop and tablet without shrinking typography, buttons, or illustration.
  - `docs/DESIGN.md`, `docs/PROGRESS.md` — documented refinement and verified results.

### Verification Results (exported `out/` via local Python static HTTP server)
- `compile_applet` (`next build && node scripts/generate-sw.mjs`): **PASS**.
- `lint_applet` (`eslint .`): **PASS (0 errors, 0 warnings)**.
- Unit tests (5 suites): **28/28 passed, 0 failed**.
- **Initial homepage JS (`out/index.html`):**
  - Modern browsers (7 scripts, excl. `noModule` polyfill): **`131.49 KB` gzipped** (`452.38 KB` raw — **`38.51 KB` under `170 KB`**).
  - Total incl. legacy `noModule` polyfill (8 scripts): **`170.19 KB` gzipped** (`562.34 KB` raw).
  - CSS: `53.15 KB` raw / **`10.68 KB` gzipped**.
- **Service Worker manifest (`out/sw.js`):** `CACHE_NAME = "pagio-shell-1804b5e5f5f7"`, **39 precached URLs**.
- **Headless Chromium (`playwright-cli`) responsive & above-the-fold verification (`overflowX = 0`, `consoleErrors = []`, `consoleWarnings = []`, `pageErrors = []`):**
  - `1440×900`: `wsW=1280 (89%)`, `hdrH=67`, `h1Fs=61.6px`, `wsBottom=779`, **`fitsFold=true`** (`ox=0`).
  - `1280×800`: `wsW=1184 (93%)`, `hdrH=67`, `h1Fs=61.6px`, `wsBottom=775`, **`fitsFold=true`** (`ox=0`).
  - `768×900`: `wsW=688 (90%)`, `hdrH=67`, `h1Fs=39.9px`, `wsBottom=763`, **`fitsFold=true`** (`ox=0`).
  - `390×844`: `wsW=358 (92%)`, `hdrH=65`, `h1Fs=36px`, `wsBottom=871` (`ox=0`; full two-line privacy reassurance visible above fold).
  - `360×800`: `wsW=328 (91%)`, `hdrH=65`, `h1Fs=36px`, `wsBottom=917` (`ox=0`).
- **Removal & upload check (headless Chromium, prior to final spacing-only polish):** confirmed `headerSelectBtn: false`, `headerLinks: ["Image to PDF","How it works","Features","FAQ"]`, `hasSampleLink: false`, `hasScreensBtn: false`, exact hero subtitle, separate gallery/camera inputs (`multiple:true, capture:null` and `multiple:false, accept:"image/*", capture:"environment"`), and 2 valid PNGs + 1 corrupt `.jpg` handled with inline alert.
- **Screenshots visually inspected (`.aistudio/artifacts/computer_use/`):** `ref-home-1440.png`, `ref-home-1280.png`, `ref-home-768.png`, `ref-home-390.png`, `ref-home-360.png`, `ref-home-fix-1440.png`, `ref-home-fix-1280.png`, `ref-home-fix-768.png`, `ref-home-fix-390.png`, `ref-home-fix-360.png`.

---

## Previous Milestone: Complete Neumorphic (Soft UI) UI/UX Redesign (Presentation-Only) — Verified in headless Chromium (Physical-device QA tracked in `docs/MANUAL_QA_REPORT.md`)

### Scope & Modified Files (Zero new dependencies; zero logic/state/handler/worker/PDF/DB/SW/config edits)
- **Modified (presentation only):**
  - `app/globals.css` — full Neumorphic Soft UI token system (`#F7F8F9` desk, `#F9FAFB` surface, `#EEF1F2` muted, `#0B6B70` Deep Teal), radius scale (`2/9/11/12/16/20/22 px`), dual-direction shadow tokens (`--shadow-neu-raised*`, `--shadow-neu-inset*`, `--shadow-neu-teal*`, `--shadow-sheet`), primitives (`.pagio-neu-*`, `.pagio-sheet-shadow` restoring `PdfPreview.tsx` shadow, `.pagio-range`, `.pagio-switch-*`, `.pagio-btn-*`, `.pagio-icon-btn`, `.pagio-header-glass`, `.pagio-bar`, `.pagio-workspace`, `.pagio-dropzone`, `.pagio-dotted-bg`, `.pagio-feature-card`, `.pagio-accordion`), and full `prefers-reduced-motion: reduce`.
  - `components/ui/SegmentedControl.tsx` — recessed `.pagio-neu-track` well with raised `.pagio-neu-chip-active` active pill.
  - `components/home/ControlPreviewSection.tsx` — live `PaperSheet` framed inside a calm `.pagio-neu-inset` well (sheet itself un-embossed).
  - `components/home/HomeIllustrations.tsx` — track fill synced to `#EEF1F2`.
  - `components/system/ServiceWorkerUpdater.tsx` — soft raised update banner and offline notice.
  - `components/home/HomeDirectionA.tsx` — elevated glass header, ambient light hero, `.pagio-accent-text`, raised draft recovery banner, `.pagio-workspace` shell, recessed `.pagio-dropzone`, raised feature cards with recessed dotted-grid wells, step cards, formats ledger, privacy cards, FAQ accordion, and calm footer.
  - `components/editor/EditorWorkspace.tsx` — elevated top bar & right settings rail, recessed page-count badge, soft raised active card, neutral center canvas keeping `PaperSheet` crisp, raised editing toolbar (`Rotate`, `Crop`, `Delete`), recessed mobile thumbnail filmstrip well, raised mobile bottom bar.
  - `components/editor/SettingsPanel.tsx` — recessed target-size grid track, recessed `.pagio-neu-input` wrappers, tactile `.pagio-switch-track` / `.pagio-switch-thumb` toggle.
  - `components/editor/SettingsBottomSheet.tsx` — elevated `.pagio-neu-raised-lg` bottom sheet, recessed grab handle, `.pagio-icon-btn` close.
  - `components/editor/CropOverlay.tsx` — elevated top bar & controls rail, recessed preset track, raised slider panel with `.pagio-range` sliders (photo un-embossed).
  - `components/screens/GeneratingScreen.tsx` — elevated stage card, recessed well around clear `PaperSheet`, recessed progress track, soft error card.
  - `components/screens/ResultScreen.tsx` — recessed drafting well around crisp `PdfPreview`, raised pagination group, pastel-soft status banner, raised ledger, tightened vertical rhythm so all 3 actions fit cleanly inside `1280×800` (`bottom: 745px`).
  - `components/screens/ErrorRecoveryScreen.tsx` — recessed tab well tightened with `w-fit max-w-full`, elevated recovery panel with recessed icon well.
  - `components/PagioPhase0App.tsx` — className-only Neumorphic styling on the floating `Screens` review button/popover.
  - `docs/DESIGN.md`, `docs/PROGRESS.md` — documented active Neumorphic design system and verification results.
- **Unchanged / Protected:** all `lib/*.ts` (including `lib/copy/en.ts`, `lib/sheet.ts`, `lib/draft-db.ts`, `lib/pdf-*.ts`, `lib/image-*.ts`, `lib/site-config.ts`, `lib/demo-pages.ts`, `lib/thumbnail-generator.ts`, `lib/*.test.ts`), `workers/image-processor.worker.ts`, `public/workers/pdf.worker.min.mjs`, `scripts/generate-sw.mjs`, `components/pdf/PdfPreview.tsx`, `components/sheet/PaperSheet.tsx`, `components/brand/PagioMark.tsx`, `next.config.ts`, `tsconfig.json`, `postcss.config.mjs`, `eslint.config.mjs`, `package.json`, `package-lock.json`, `bun.lock`, `docs/SPEC.md`, `docs/MANUAL_QA_REPORT.md`, `docs/SW_PRECACHE_ANALYSIS.md`.

### Verification Results (exported `out/` via local Python static HTTP server)
- `compile_applet` (`next build && node scripts/generate-sw.mjs`): **PASS**.
- `lint_applet` (`eslint .`): **PASS (0 errors, 0 warnings)**.
- Unit tests (5 suites): **28/28 passed, 0 failed**.
- **Initial homepage JS (`out/index.html`):**
  - Modern browsers (7 scripts, excluding `noModule` polyfill): **`135.06 KB` gzipped** (`131.90 KiB`, `466.21 KB` raw — `34.94 KB` under `170 KB` decimal budget).
  - Total incl. legacy `noModule` polyfill (8 scripts): **`174.69 KB` gzipped** (`170.60 KiB`, `578.81 KB` raw).
  - CSS: 1 file, `56.86 KB` raw / `11.11 KB` gzipped.
- **Service Worker manifest (`out/sw.js`):** `CACHE_NAME = "pagio-shell-e448e5ddca5f"`, **39 precached URLs**.
- **Motion check (headless Chromium desktop `1280×800`):** `13` rAF frames across FAQ accordion transition, `avgGapMs: 16.66`, `maxGapMs: 16.8`, `approxFps: 60`. `prefers-reduced-motion: reduce` verified (`btnTransitionDuration: 0.2s`, `btnTransitionProperty: opacity`).
- **Responsive check (`playwright-cli` headless Chromium, `overflowX = 0` on all 6 viewports + mobile editor):**
  - `360×800`: `ox=0, h1Lines=2, subLines=4, wsBottom=925, wsFits=false` (mobile editor `ox=0`)
  - `390×844`: `ox=0, h1Lines=2, subLines=3, wsBottom=880, wsFits=false`
  - `768×900`: `ox=0, h1Lines=1, subLines=2, wsBottom=786, wsFits=true`
  - `1024×800`: `ox=0, h1Lines=1, subLines=2, wsBottom=799, wsFits=true`
  - `1280×800`: `ox=0, h1Lines=1, subLines=2, wsBottom=805, wsFits=true`
  - `1440×900`: `ox=0, h1Lines=1, subLines=2, wsBottom=805, wsFits=true`
- **Functional regression, offline & privacy audit (`playwright-cli` headless Chromium):**
  - Separate file inputs verified (`multiple: true, capture: null` and `multiple: false, accept: "image/*", capture: "environment"`).
  - 3 valid PNGs + 1 corrupt `.jpg` (`bad-photo.jpg`): invalid rejected inline without blocking valid siblings, editor opened with `3 pages`.
  - Reorder (`Move down: page 1` → `priv-doc-2.png` moved to page 1), `Rotate`, `Crop` + `Apply crop`, `Delete` (`2 pages`), `Undo` (`3 pages`), mobile `Change` settings sheet + `Done`, `Create PDF`, and `Download PDF` all passed.
  - Downloaded PDF independently parsed with `@cantoo/pdf-lib`: **`25,098` bytes**, `%PDF-1.7`, **3 pages**, every page exact **`595.28 × 841.89 pt`**, `creator: Pagio`, `title: pagio-documents`.
  - IndexedDB draft recovery across reload (`draftVisible: true`, native `beforeunload` warning also triggered while unsaved real files exist) and `Clear all` (`draftAfterClear: false`).
  - Service Worker activated (`pagio-shell-c2f5b26308ca` prior to final 2-className polish; final build emits `pagio-shell-e448e5ddca5f`, `39` cached URLs); offline reload showed `"Offline mode"` notice and generated a 2-page PDF offline (`offlinePdfReady: true`).
  - Privacy & console audit: `72` requests, **`0` third-party**, **`0` mutating**, **`0` leaked filenames**, **`0` console errors**, **`0` console warnings**, **`0` page errors**.
- **Visual critique & targeted polish applied:**
  - `ErrorRecoveryScreen.tsx`: tightened recessed tab track with `w-fit max-w-full` (verified in `neu-errors-fixed-1280.png`).
  - `ResultScreen.tsx`: tightened vertical rhythm so `Create another PDF` bottom sits at `745px <= 800px` on `1280×800` (verified in `neu-result-fixed-1280.png`).
- **Screenshots visually inspected (`.aistudio/artifacts/computer_use/`):** `neu-home-1440.png`, `neu-home-1280.png`, `neu-features-1280.png`, `neu-home-1024.png`, `neu-home-768.png`, `neu-home-390.png`, `neu-home-360.png`, `neu-editor-1280.png`, `neu-crop-1280.png`, `neu-result-1280.png`, `neu-errors-1280.png`, `neu-editor-360.png`, `neu-settings-360.png`, `neu-errors-fixed-1280.png`, `neu-result-fixed-1280.png`.

---

## Previous Milestone: Premium Website Redesign (Presentation-Only) — Complete (Verified in headless Chromium; physical-device QA tracked in `docs/MANUAL_QA_REPORT.md`)

### Scope & Modified Files (Zero new dependencies; zero logic/state/handler/worker/PDF/DB/SW/config edits)
- **Modified (presentation only):**
  - `app/globals.css` — added authorized gradient text (`.pagio-gradient-text`), gradient primary button (`.pagio-btn-primary`), neutral secondary button (`.pagio-btn-secondary`), translucent glass header (`.pagio-header-glass`), nav underline indicator (`.pagio-nav-link`), subtle radial teal atmosphere (`.pagio-hero-atmosphere`), pale-teal dropzone surface (`.pagio-dropzone`), teal-tinted dotted grid (`.pagio-dotted-bg`), transform-only card/illustration hovers, exact motion durations (`120/150/160/170/190/200/260 ms`), and full `prefers-reduced-motion: reduce` support.
  - `lib/copy/en.ts` — updated hero headline (`Convert Photos to PDF,` + `Effortlessly.`), supporting copy, `Why Choose PAGIO?`, and feature panel descriptions; left all editor/settings/crop/generating/result/error logic copy untouched.
  - `components/brand/PagioMark.tsx` — subtle `#0B6B70 → #167D78` linear gradient on the mark icon.
  - `components/home/HomeIllustrations.tsx` — added layered offset paper shadows (zero SVG blur filters), `#348D85` teal harmony, gradient add badge, and transform-only hover/drag classes.
  - `components/home/HomeDirectionA.tsx` — applied premium presentation classes, gradient headline phrase, 2-line balanced desktop subtitle, single clean limits display in workspace header strip, tablet-balanced feature grid (`1 / 2+centered / 3` columns); preserved every hook, state, ref, callback, handler, drag-and-drop binding, and separate gallery/camera input unchanged.
  - `components/editor/EditorWorkspace.tsx`, `components/editor/SettingsBottomSheet.tsx`, `components/screens/GeneratingScreen.tsx`, `components/screens/ResultScreen.tsx`, `components/screens/ErrorRecoveryScreen.tsx` — applied `.pagio-btn-primary` / `.pagio-btn-secondary` class parity only.
- **Unchanged / Protected:** all `lib/*.ts` logic/engine/validation/DB/share modules (except copy dictionary `lib/copy/en.ts`), `workers/image-processor.worker.ts`, `public/workers/pdf.worker.min.mjs`, `scripts/generate-sw.mjs`, `components/PagioPhase0App.tsx`, `components/editor/SettingsPanel.tsx`, `components/editor/CropOverlay.tsx`, `next.config.*`, `package.json`, `package-lock.json`.

### Verification Results (exported `out/` via local Python static HTTP server)
- `compile_applet` (`next build && node scripts/generate-sw.mjs`): **PASS**.
- `lint_applet` (`eslint .`): **PASS (0 errors, 0 warnings)**.
- Unit tests (5 suites): **28/28 passed, 0 failed**.
- **Initial homepage JS (`out/index.html`):**
  - Modern browsers (7 scripts, excluding `noModule` polyfill): **`134.34 KB` gzipped** (`464.70 KB` raw — `35.66 KB` under `170 KB`).
  - Total incl. legacy `noModule` polyfill (8 scripts): **`173.72 KB` gzipped** (`577.30 KB` raw).
- **Service Worker manifest (`out/sw.js`):** `CACHE_NAME = "pagio-shell-58950758d29f"`, **39 precached URLs**.
- **Motion baseline (headless Chromium desktop):** `60 fps` (`maxGapMs: 17 ms`) during accordion interaction; `prefers-reduced-motion: reduce` confirmed (`transitionDuration: 0.2s`, transforms suppressed).
- **Responsive check (`playwright-cli` headless Chromium, `overflowX = 0` on all 6 viewports):**
  - `360×800`: `ox=0, h1L=2, subL=4, wsB=924`
  - `390×844`: `ox=0, h1L=2, subL=4, wsB=904`
  - `768×900`: `ox=0, h1L=1, subL=2, wsB=785, fit=true`
  - `1024×800`: `ox=0, h1L=1, subL=2, wsB=799, fit=true`
  - `1280×800`: `ox=0, h1L=1, subL=2, wsB=802`
  - `1440×900`: `ox=0, h1L=1, subL=2, wsB=802, fit=true`
- **Functional regression, offline & privacy audit (`playwright-cli` headless Chromium):**
  - Separate inputs verified (`multi:none`, `single:environment`).
  - 3 valid PNGs + 1 invalid `.jpg`: editor opened, invalid file rejected inline without blocking valid siblings.
  - Reorder (`Move down: page 1`), `Rotate`, `Crop` + `Apply crop`, `Delete` (`2 pages`), `Undo` (`3 pages`), mobile `Change` settings sheet + `Done`, and `Create PDF` all passed.
  - Downloaded PDF independently parsed with `@cantoo/pdf-lib`: **`6,827` bytes**, `%PDF-1.7`, **3 pages**, exact **`595.28 × 841.89 pt`** (page 1 matches reordered `priv-doc-2.png`).
  - IndexedDB draft recovery across reload (`draftVis = true`) and `Clear all` (`draftCleared = true`) verified.
  - Service Worker activated (`pagio-shell-58950758d29f`); offline reload showed offline notice and generated PDF offline (`offPdf = true`).
  - Privacy & console audit: `78` requests, **`0` third-party**, **`0` mutating**, **`0` leaked filenames**, **`0` console errors**, **`0` console warnings**, **`0` page errors**.
- **Screenshots visually inspected:** `prem-features-1280.png`, `prem-features-768.png`, `prem2-1440x900.png`, `prem2-1280x800.png`, `prem2-390x844.png`, `prem2-360x800.png`, `prem2-editor-1280.png`, `prem2-settings-360.png`, `prem2-result-1280.png`.

---

## Previous Milestone: Phase 1D — Complete (Automated Verification Passed; Physical-Device QA Pending)

### Phase 1D Implemented (Zero new dependencies)
- **`scripts/generate-sw.mjs`** — zero-dependency post-build script generating content-hashed `out/sw.js` precaching HTML shell, CSS, JS chunks (including lazy `@cantoo/pdf-lib` & `pdfjs-dist` chunks), self-hosted Hanken Grotesk `.woff2`, `/demo/*`, and `/workers/pdf.worker.min.mjs`. Uses network-first for navigations with cached shell fallback, cache-first for static assets, never intercepts `POST`/non-`GET`/`blob:`/`data:`/cross-origin, waits for explicit `SKIP_WAITING` before replacing an active worker, and purges old `pagio-shell-*` caches on activate.
- **`package.json`** — updated `"build": "next build && node scripts/generate-sw.mjs"`.
- **`components/system/ServiceWorkerUpdater.tsx`** — registers `/sw.js` in production, shows quiet Direction A `"A new version of Pagio is ready."` + `Refresh` / dismiss banner when an updated worker waits, and displays `"Offline mode. PDF creation still runs on your device."` while `!navigator.onLine`. Mounted in `app/layout.tsx`.
- **`lib/draft-db.ts`** — hardened with pure exported validators (`isValidDraftMeta`, `isDraftExpired`, `isValidDraftPageRecord`, `DRAFT_TTL_MS`), auto-purge of corrupted or expired (>24 h) IndexedDB records, blocked/unavailable storage guards in `clearDraft`, and structured `SaveDraftResult` (`{ saved, reason?: 'unavailable' | 'quota' | 'unknown' }`).
- **`components/PagioPhase0App.tsx`** — surfaces non-blocking storage quota announcements via `aria-live="polite"` without losing active in-memory pages.
- **`lib/draft-db.test.ts`** — 3 unit test cases covering 24 h TTL boundaries, corrupted metadata rejection, and malformed/empty page blob rejection.

### Bugs Caught & Fixed During Phase 1D Verification
1. **Race condition during early PDF creation (`"Another PDF creation job is already running."`):** caught by the 25-page Suite B stress test! `GeneratingScreen`'s `useEffect` depended on `[pages, settings, total, runCount]`. Clicking `Create PDF` while sequential background thumbnails were still finishing caused each thumbnail update to cancel and immediately restart `startPdfGeneration`, hitting the bare `runningPdfJob` guard before worker teardown completed.
   - Fixed in `components/screens/GeneratingScreen.tsx` by snapshotting `pagesRef` / `settingsRef` once per run (`[runCount]` dep).
   - Fixed in `lib/pdf-pipeline.ts` by replacing `runningPdfJob` with an `activeJob` record so genuinely concurrent jobs remain rejected while a new job after an intentional cancel awaits prior worker teardown cleanly.
2. **ESLint ordering / hook compliance:** moved `ServiceWorkerUpdater` import to top of `app/layout.tsx` and moved `announce` above the auto-save `useEffect` in `components/PagioPhase0App.tsx`.

### Phase 1D Verification Results (exported `out/` via standalone Node HTTP server)
- `npx --yes tsx --test lib/sheet.test.ts lib/image-validation.test.ts lib/image-processing.test.ts lib/pdf-engine.test.ts lib/draft-db.test.ts`: **28/28 passed, 0 failed** (re-run after `pdf-pipeline.ts` & `GeneratingScreen.tsx` fix).
- `compile_applet` (`next build && node scripts/generate-sw.mjs`): **PASS**.
- `lint_applet` (`eslint .`): **PASS (0 errors, 0 warnings across entire repo)**.
- **Initial Home JS payload (`out/index.html`):** **8 chunks, `556.6 KB` raw / `169.3 KB` gzipped** (`<= 170 KB` budget; `0.7 KB` headroom).
- **Service Worker manifest (`out/sw.js`):** `CACHE_NAME = "pagio-shell-7300b1673bf6"`, **39 precached URLs** (includes `/index.html`, lazy PDF/worker chunks, Hanken Grotesk `.woff2`, and `/workers/pdf.worker.min.mjs`; excludes `/sw.js`).
- **Suite A — Offline, IndexedDB & Privacy (`playwright-cli`, desktop headless Chromium — NOT real Android):**
  - Service worker activated (`scope: http://127.0.0.1:4196/`, 39 cached URLs).
  - **True offline conversion** (`setOffline(true)` → reload → offline banner visible → 3 mixed JPEG/PNG/WebP with secret filenames → `Create PDF` → `pdfjs-dist` rendered page 1 → downloaded `/tmp/pagio_offline_3page.pdf`). Visually inspected `.aistudio/artifacts/computer_use/p1d-offline-result-1280.png`. Independently parsed with `@cantoo/pdf-lib`: **`26,506` bytes**, `%PDF-1.7`, **3 pages**, every page exact **`595.28 × 841.89 pt`**, title `pagio-documents`, creator `Pagio`.
  - **IndexedDB corrupt record auto-purge:** `idbCorruptHandled: true` (banner hidden, record purged).
  - **IndexedDB expired record (25 h old) auto-purge:** `idbExpiredPurged: true` (banner hidden, record purged).
  - **Automated Privacy Audit:** `59` total requests, **`0` third-party requests**, **`0` POST/mutating requests**, **`0` leaked filenames**, **`0` console errors/warnings**.
- **Suite B — Reliability, Scale & Accessibility (`playwright-cli`, desktop headless Chromium — NOT real Android):**
  - **Worker crash fallback** (stubbed `window.Worker` dispatching `ErrorEvent`): passed (`usedFallback: true`, `HTMLCanvas fallback`, `2 pages` intact, 0 console errors).
  - **Cancel during multi-pass optimization** (8 noisy `1400 × 1050` JPEGs, `Custom 100 KB`): cancelled specifically during **`Optimizing file size (pass 2 of 6)`**, returned cleanly to editor with **all 8 pages intact**.
  - **25-page maximum batch test** (triggered immediately while background thumbnails ran): completed in **`1,452 ms`**, showed `25 pages` and `Page 1 of 25`. Downloaded `/tmp/pagio_25page.pdf` independently parsed with `@cantoo/pdf-lib`: **`197,014` bytes**, `%PDF-1.7`, **25 pages**, first & last pages exact **`595.28 × 841.89 pt`**.
  - **Repeated conversion** (`Back to editor` → `Create PDF` on same 25-page batch): passed in **`924 ms`**, 0 errors.
  - **Keyboard accessibility & reduced motion:** `Tab` focus indicator visible (`2px solid` outline on `Back` button), `Move down: page 1` (`exact: true`) reordered and announced `"Moved page 1 to position 2."` via `aria-live="polite"`, mobile `360 px` Settings bottom sheet opened via `Change` and closed on `Escape`, `prefers-reduced-motion: reduce` collapses spatial transforms/slides to linear opacity fade (`animationDuration: 0s`, `transitionDuration: 0.2s`).
  - Console across entire Suite B: **`0` errors, `0` warnings**, **`0` page errors**, **`0` third-party requests**.

### Phase 1D Known Limitations
- **Desktop headless Chromium ≠ real Android Chrome:** no physical mid-range Android memory benchmarks or thermal/GC measurements were executed inside this container. The provisional `36 MP` cap remains `pending_device_benchmark`.
- **PDF `Producer` field:** `@cantoo/pdf-lib@2.11.1` writes `Producer: pdf-lib (https://github.com/Hopding/pdf-lib)` (`Creator: Pagio`).
- **Colour profiles:** original ICC profiles are retained only on untouched lossless JPEG passthrough pages; canvas-reencoded pages output sRGB (`{ colorSpace: 'srgb' }`) and explicitly disclose embedded ICC profiles were discarded.
- **Initial home JS headroom:** `169.3 KB` gzipped (`0.7 KB` under the `170 KB` budget). Do not add static imports to `/` or `app/layout.tsx`.

### Real Android Hardware & External Reader QA Checklist (For User Execution)
- [ ] **Camera capture + tab reload:** capture 3–5 photos on mid-range Android Chrome, background/reload tab mid-capture, confirm IndexedDB recovery prompt restores order & rotations.
- [ ] **5 / 10 / 25-page batches:** measure duration, responsiveness, and peak memory/OOM behavior on real Android Chrome (4 GB and 6 GB RAM phones).
- [ ] **Benchmark provisional `36 MP` cap:** test 12 MP, 24 MP, 36 MP, and 50 MP/108 MP camera photos; adjust `lib/site-config.ts` cap if mid-range phones hit memory pressure.
- [ ] **Large mixed-format batch & multi-pass compression:** combine JPEG + transparent PNG + WebP under `100 KB` / `200 KB` / `500 KB` targets; confirm honest statuses and clean cancellation.
- [ ] **Repeated conversions:** run 3+ consecutive 10–25 page conversions in one tab without reload; confirm no slowdown or crash.
- [ ] **True offline Airplane Mode:** load once online, enable Airplane Mode, reload, convert photos to PDF, download, and verify offline notice.
- [ ] **Service worker update flow:** deploy build A, load tab, deploy build B, confirm `"A new version of Pagio is ready."` banner appears and `Refresh` upgrades cleanly.
- [ ] **Screen readers & external PDF viewers:** verify TalkBack (Android), VoiceOver (iOS/macOS), Adobe Acrobat, Android PDF Viewer, and Apple Preview (page sizes, rotations, Fit/Fill clipping, Helvetica page numbers).

---

### Previous Milestone: Phase 1C — Complete (Approved)

### Phase 1C Implemented
- **Dependencies added (actively maintained):**
  - `@cantoo/pdf-lib@2.11.1` (PDF generation, loaded lazily only when building a PDF).
  - `pdfjs-dist@6.5.438` (PDF preview, loaded lazily only on `ResultScreen`; worker self-hosted at `/public/workers/pdf.worker.min.mjs`, `1,271.9 KB` raw, zero CDN requests).
- **New modules:**
  - `lib/pdf-layout.ts` — pure layout & budget engine: exact canonical point sizes (**A4 = `595.28 × 841.89 pt`**, A5 = `419.53 × 595.28 pt`, US Letter = `612 × 792 pt`), `portrait`/`landscape`/`auto` orientation, `0/6/12/20 mm` margins, `fit`/`fill` (with `clipRect`)/`actual` (96 DPI, never enlarged), Helvetica page-number positioning, complexity-weighted per-page byte budgets, `0.45` quality floor, `96 DPI` floor, max `6` passes, honest status classification (`achieved`, `best`, `unachievable`), and actionable recommendations.
  - `lib/pdf-builder.ts` — lazy `@cantoo/pdf-lib` serializer: crisp white backgrounds, PDF clip paths for `Fill` mode, built-in Helvetica page numbers only when toggled on, clean metadata (`title`, `creator: 'Pagio'`).
  - `lib/pdf-pipeline.ts` — multi-pass orchestrator combining Phase 1B worker processing and `pdf-builder`. Blocks duplicate jobs, renders strictly from **original source `Blob`s** (never repeatedly compresses outputs), measures actual serialized PDF bytes on every pass, preserves ICC metadata on lossless passthrough pages, and supports cancellation.
  - `lib/pdf-share.ts` — `downloadPdfBlob` (`application/pdf`, normalized filename, delayed object URL revocation) and `sharePdfBlob` (Web Share API with automatic download fallback).
  - `components/pdf/PdfPreview.tsx` + `types/pdfjs-dist.d.ts` — lazy self-hosted `pdfjs-dist` v6 viewer rendering one active page at capped DPR, cloning `pdfBytes.slice()` so worker transfer never detaches downloadable bytes, calling `doc.cleanup()` + `loadingTask.destroy()` on unmount.
  - `lib/pdf-engine.test.ts` — unit & real `@cantoo/pdf-lib` round-trip PDF tests.
- **Updated modules:**
  - `lib/sheet.ts` — added `custom` target preset, optional `customTargetKb`, and `resolveTargetBytes`.
  - `lib/image-processor-core.ts` — requests `{ colorSpace: 'srgb' }` on 2D canvas contexts where supported for consistent sRGB output on re-encoded pages.
  - `components/editor/SettingsPanel.tsx` — added full-width `Custom` target button (`col-span-3`) and numeric KB input (`10–50,000 KB`).
  - `components/screens/GeneratingScreen.tsx` — wired to `startPdfGeneration` with genuine stage labels (`Preparing page X of Y`, `Building PDF`, `Optimizing file size (pass N of 6)`, `Preparing preview`), last measured PDF bytes, and real `Cancel`.
  - `components/screens/ResultScreen.tsx` — wired to `PdfPreview`, real PDF byte sizes, honest statuses (or neutral `PDF ready` for `No limit`), colour-profile honesty line, working `Download PDF`, `Share PDF` fallback, `Create another PDF`, symmetric mobile header, and `shrink-0` ledger labels.
  - `components/PagioPhase0App.tsx` — lazy-loaded `CropOverlay`, `GeneratingScreen`, `ResultScreen`, and `ErrorRecoveryScreen` via `next/dynamic` (`ssr: false`), keeping initial homepage JS well under budget.
  - `lib/copy/en.ts` — updated Phase 1C copy dictionary (zero middle-dot strings).

### Bugs Caught & Fixed During Phase 1C Verification
1. **Initial homepage JS budget overrun (`171.3 KB` gz):** statically imported `ResultScreen` (and `PdfPreview`/`pdf-share`) pushed `/` 1.3 KB over the `170 KB` budget. Fixed by dynamic-importing secondary screens via `next/dynamic`, dropping `/` to **`166.8 KB` gzipped**.
2. **`pdfjs-dist` v6 unmount crash (`TypeError: a.destroy is not a function`):** v6 removed `PDFDocumentProxy.destroy()` in favor of `loadingTask.destroy()` + `doc.cleanup()`. Caught during browser navigation back to editor; fixed cleanly and re-verified with **0 console errors**.
3. **Mobile `360 px` header balance & label wrapping:** centered `"Pagio"` via balanced 3-column grid and added `shrink-0` to `<dt>` ledger labels so `"Colour profiles"` stays on one line.

### Phase 1C Verification Results (exported `out/` via standalone Node HTTP server)
- `npx --yes tsx --test lib/sheet.test.ts lib/image-validation.test.ts lib/image-processing.test.ts lib/pdf-engine.test.ts`: **25/25 passed, 0 failed**.
- `compile_applet` (`next build` static export, Next.js 15.5.31): **PASS**.
- `lint_applet` (`eslint .`): **PASS (0 errors, 0 warnings across entire repo)**.
- **Initial Home JS payload (`out/index.html`):** **7 chunks, `550.3 KB` raw / `166.8 KB` gzipped** (`<= 170 KB` budget). Self-hosted worker at `out/workers/pdf.worker.min.mjs` (`1,271.9 KB` raw) never requested on `/`.
- **Headless Chromium (`playwright-cli`) end-to-end & independent `@cantoo/pdf-lib` PDF inspection (desktop headless Chromium — NOT real Android):**
  - **Main acceptance test (5 distinct mixed-format images: 3 JPEG, 1 transparent PNG, 1 WebP + page numbers + custom filename `applicant-bundle-2026`):** completed in **`1,805 ms`**, zero third-party network requests, zero `pdfjs`/worker loads on `/`, page 1 sRGB pixel `[245, 241, 232, 255]` matched source `#F5F1E8`, previewed page 1 and navigated to page 5, Share PDF fell back cleanly to download. Downloaded PDF independently parsed: **`146,505` bytes**, `%PDF-1.7`, **5 pages**, every page exact **`595.28 × 841.89 pt`**, `/Helvetica` embedded, title `applicant-bundle-2026`.
  - **Impossible target (`100 KB` on 4 noisy `1400 × 1050` JPEGs, `3.83 MB` total):** ran **5 passes** in **`2,998 ms`**, stopped honestly at readability floor with **`Target cannot be achieved at acceptable quality`** and recommendation. Downloaded PDF independently parsed: **`798,083` bytes**, `%PDF-1.7`, **4 pages**, **`595.28 × 841.89 pt`**.
  - **Rotated + Trim-cropped + US Letter Landscape (`200 KB` target on 1 noisy `1400 × 1050` JPEG, `957 KB`):** ran **6 passes**, stopped honestly at **`300,134` bytes**, `%PDF-1.7`, **1 page**, exact **`792.00 × 612.00 pt`**.
  - **12-page batch + `Custom 500 KB` target:** completed in **`1,569 ms`**, showed **`Target achieved`**. Downloaded PDF independently parsed: **`164,044` bytes**, `%PDF-1.7`, **12 pages**, **`595.28 × 841.89 pt`**.
  - Console across Pass 2 stress suite: **0 errors, 0 warnings**.
  - Screenshots visually inspected: `p1c-result-1280.png`, `p1c-result-360.png`, `p1c-impossible-1280.png`, `p1c-result-fixed-360.png`.

### Phase 1C Known Limitations
- **PDF `Producer` field:** `@cantoo/pdf-lib@2.11.1` sets `Producer` to `pdf-lib (https://github.com/Hopding/pdf-lib)` during `save()` (`SaveOptions` does not expose `updateMetadata`). `Creator` is set to `Pagio`.
- **Colour profiles:** original ICC profiles are retained **only** on untouched lossless JPEG passthrough pages. Canvas-reencoded pages request sRGB output (`{ colorSpace: 'srgb' }`) and explicitly report that embedded ICC profiles were discarded.
- **Desktop vs Android:** all runtime tests and benchmarks above ran in **desktop headless Chromium**, not on real mid-range Android Chrome hardware.
- **Worker compression:** Phase 1C runs `@cantoo/pdf-lib` assembly lazily on the main thread (takes tens of milliseconds after the Web Worker prepares images); moving serialization into a dedicated worker is optional if large 25-page mobile benchmarks show UI jank in Phase 1D.

---

### Previous Milestone: Phase 1B — Complete (Approved)

### Phase 1B Implemented (Zero new dependencies)
1. **Pure metadata sanitizer & EXIF orientation math (`lib/image-metadata.ts`)**:
   - Handles all **8 EXIF orientation values** (`1`–`8`) via `getExifCanvasTransform` and `mapExifPixelCoord`.
   - `sanitizeJpegMetadata`: selectively strips `APP1:Exif` (including GPS), `APP1:XMP`, `APP1:ExtendedXMP`, `APP2:NonICC`, `APP12:Ducky`, `APP13:IPTC`, and `COM` while **preserving** `APP0` (JFIF), `APP2` `ICC_PROFILE\0` chunks, `APP14` (`Adobe\0`), and all `DQT`/`DHT`/`SOF*`/`SOS`/entropy bytes verbatim (zero re-encoding). Also exports `detectSensitiveJpegSegments` and `extractJpegIccProfile`.
   - `sanitizePngMetadata`: strips `eXIf`, `tEXt`, `iTXt`, `zTXt`, and `tIME`; preserves `IHDR`, `PLTE`, `IDAT`, `IEND`, `tRNS`, `iCCP`, `cHRM`, `gAMA`, `sRGB`, and `pHYs`.
   - `sanitizeWebpMetadata`: strips `EXIF` and `XMP ` chunks, clears VP8X EXIF/XMP flags (`0x08`, `0x04`) while preserving `ICCP` (`0x20`), and updates the RIFF size header.
2. **Pure resize, crop, rotation & passthrough rules (`lib/image-transform.ts`)**:
   - `QUALITY_PROFILES`: `high` (`2480 px`, `0.90`, lossless passthrough allowed), `balanced` (`1654 px`, `0.78`), `small` (`1240 px`, `0.62`).
   - `computeCropRectPixels` (using `CropInsets`), `computeOutputDimensions` (rotation + aspect-ratio-preserving downscale, never upscales), `computeProgressiveSteps` (intermediate halving steps for large images), `canUseLosslessJpegPassthrough` (JPEG + High + EXIF 1 + rot 0 + full crop + no grayscale + under max edge), `applyGrayscaleToRgba` (BT.709 luminance preserving alpha), and `hasAlphaTransparency`.
3. **Single-image processing pipeline (`lib/image-processor-core.ts`)**:
   - Shared core running inside `OffscreenCanvas` (Web Worker) or `HTMLCanvasElement` (fallback).
   - Leaves original uploaded `Blob` untouched; renders from original source with separate transform metadata on every run.
   - Uses `createImageBitmap(blob, { imageOrientation: 'none' })` with explicit 8-value EXIF canvas transforms (`HTMLImageElement` fallback when `orientationAlreadyApplied` is true), manual crop, rotation, progressive halving, `#FFFFFF` transparency flattening, optional grayscale, and prompt `bitmap.close()` + canvas zeroing in `finally`.
4. **Dedicated Web Worker & client controller (`workers/image-processor.worker.ts`, `lib/image-processor-client.ts`)**:
   - Self-hosted module Web Worker (`process-batch` / `cancel`) compiled into lazy chunks separate from `/`.
   - Blocks simultaneous duplicate jobs (`busy` guard), decodes strictly one image at a time, emits `progress`, `item-done`, `item-error`, `complete`, `cancelled`, and `fallback-required`.
   - Client dynamically imported on demand; supports immediate cancellation (`cancel` message + 60 ms worker terminate safety) and automatic fallback to `HTMLCanvasElement` when `OffscreenCanvas`/Worker is unavailable or crashes.
5. **UI integration (preserving approved Direction A layout)**:
   - `lib/copy/en.ts`: updated `generating` and `result` copy for Phase 1B (no middle-dot strings).
   - `components/screens/GeneratingScreen.tsx`: dynamically imports `@/lib/image-processor-client`, displays real sequential progress, real `Cancel` termination, and error/retry state.
   - `components/screens/ResultScreen.tsx`: displays real prepared `blob:` JPEG previews (revoked on change/unmount), real decimal-SI original vs. prepared byte totals, processing path label (`Web Worker, OffscreenCanvas`, `Lossless JPEG passthrough`, or `HTMLCanvas fallback`), metadata removal status, and honest Phase 1C notice for PDF export/download.
   - `components/PagioPhase0App.tsx`: wires `processedOutcome` between `GeneratingScreen` and `ResultScreen`, clears on back/create-another.

### Phase 1B Verification Results (exported `out/` via standalone Node HTTP server)
- `npx --yes tsx --test lib/sheet.test.ts lib/image-validation.test.ts lib/image-processing.test.ts`: **20/20 passed, 0 failed**.
- `compile_applet` (`next build` static export, Next.js 15.5.31): **PASS**.
- `lint_applet` (`eslint .`): **PASS (0 errors, 0 warnings across entire repo)**.
- **Initial Home JS payload (`out/index.html`)**: **7 chunks, `568.9 KB` raw / `169.1 KB` gzipped** (`<= 170 KB` gzipped budget). Lazy worker/processor chunks emitted separately and loaded only when processing starts (`207.bafe7643c6146550.js` `1.2 KB` gz, `413.1ef542210bb29d10.js` `4.1 KB` gz, `736.5838db26ac09ab11.js` `2.5 KB` gz).
- **Headless Chromium (`playwright-cli`) browser tests**:
  - **Web Worker + edits** (3 real JPEGs with simulated `APP1:Exif` `GPS-SECRET-19.0760N` + `APP2:ICC_PROFILE`): `Processing path: Web Worker, OffscreenCanvas`, `Original image size: 2.37 MB` → `Prepared image size: 386 KB`, page 1 output `1008 × 752` (`131,820` B / `132 KB`), valid JPEG (`FF D8 FF`), `containsGps: false`. Console: **0 errors, 0 warnings**. Network: strictly local server + local `blob:` URLs.
  - **Lossless JPEG passthrough** (`High`, untouched JPEG): `Processing path: Lossless JPEG passthrough`, output `863,420` B (down from `863,453` B, stripped exact 33-byte EXIF segment), valid JPEG, `containsGps: false`, `containsIccProfile: true`.
  - **Transparent PNG white-flattening** (`200 × 200`, `1,662` B, transparent background + `#0B6B70` square): corner pixel `(2,2)` = `[255, 255, 255, 255]`, center pixel `(100,100)` = `[12, 107, 113, 255]`.
  - **WebP decoding** (`240 × 160`, `632` B): decoded and output cleanly (`natW: 240, natH: 160, complete: true`).
  - **HTMLCanvasElement fallback** (`window.OffscreenCanvas` disabled via `addInitScript`): completed cleanly and displayed `Processing path: HTMLCanvas fallback`. Console: **0 errors, 0 warnings**.
  - **Mid-batch Cancel** (8 × `4000 × 3000` JPEGs in real Worker, `Balanced`): clicking `Cancel` cleanly terminated processing and returned to editor with all 8 pages intact (`cancelReturnedToEditor: true`). Console: **0 errors, 0 warnings**.
  - **Performance benchmarks (desktop headless Chromium — NOT mid-range Android)**:
    - `12 MP` (`4000 × 3000`, `72,461` B synthetic JPEG) → `1654 × 1241`, `18,453` B in **`373 ms`**.
    - `24 MP` (`6000 × 4000`, `150,227` B synthetic JPEG) → `1654 × 1103`, `17,939` B in **`518 ms`**.
  - Screenshots visually inspected: `.aistudio/artifacts/computer_use/p1b-result-worker-1280.png`, `.aistudio/artifacts/computer_use/p1b-result-360.png`.

### Phase 1B Known Limitations
- **Canvas re-encoding drops ICC profiles**: `OffscreenCanvas`/`HTMLCanvasElement` re-encoding naturally strips EXIF/GPS/XMP/IPTC/COM **and** embedded ICC profiles; only the safe lossless JPEG passthrough path retains raw `APP2` `ICC_PROFILE\0` bytes verbatim.
- **Result status card preview**: `ResultScreen` still shows the Phase 0 default `"Target achieved"` status switcher card until Phase 1C computes real PDF byte-budget compliance.
- **Device memory cap unbenchmarked**: provisional `36 MP` limit remains `pending_device_benchmark` until tested on real mid-range Android Chrome hardware.
- **Grayscale toggle UI**: grayscale luminance processing (`applyGrayscaleToRgba`) is implemented and unit-tested, pending a dedicated UI toggle when specified.

---

### Previous Milestone: Phase 1A — Complete (Approved)


### Locked Visual Identity (Phase 0 Approved)
- **Direction:** A — Drafting Table
- **Accent:** Deep Teal (`#0B6B70`, pressed `#08555A`)
- **Typeface:** `Hanken Grotesk` (`@fontsource-variable/hanken-grotesk`, self-hosted)

### Compatibility Check (Before Adding Dependencies)
- Resolved the only ESLint error in the repo (`hooks/use-mobile.ts` refactored to `useSyncExternalStore` for React 19 compliance; `lint_applet` now passes with 0 errors and 0 warnings across the entire repository).
- Checked registry compatibility without installing unnecessary packages for Phase 1A: `@dnd-kit/react` (`0.5.4`, peer `react ^18 || ^19`) and `zod` (`4.6.7`). Phase 1A added **zero** new dependencies.

### Phase 1A Implemented
1. **Pure validation & header parser (`lib/image-validation.ts` + `lib/image-validation.test.ts`)**:
   - Magic-byte signature detection for JPEG (`FF D8 FF`), PNG (`89 50 4E 47...`), WebP (`RIFF....WEBP`), and HEIC/HEIF (`ftyp` brands) for explicit HEIC rejection messages.
   - Reads only the first `64 KB` (`file.slice(0, 65_536)`) to inspect signatures, dimensions (PNG IHDR, JPEG SOF markers, WebP VP8X/VP8L/VP8), and EXIF orientation tag (`0x0112`, little- & big-endian) **before** full bitmap decoding.
   - Enforces max count (`25`), non-empty file, decimal-SI single (`15 MB`) and total (`75 MB`) byte limits, extension/MIME consistency (allowing empty MIME from Android content providers), and provisional safety limits (`36 MP` decoded pixels, `12,000 px` single edge — marked `pending_device_benchmark` in `lib/site-config.ts`).
2. **Sequential thumbnail generator (`lib/thumbnail-generator.ts`)**:
   - Decodes strictly one image at a time (`createImageBitmap` with `imageOrientation: 'from-image'` and `HTMLImageElement` fallback).
   - Early downsamples to max `240 px` edge, flattens transparency onto `#FFFFFF`, exports compact JPEG (`0.78`), calls `bitmap.close()` immediately, and zeroes canvas backing dimensions.
3. **IndexedDB draft recovery foundation (`lib/draft-db.ts`)**:
   - Local database `pagio-drafts` (v1) storing metadata (`meta`) and ordered page blobs + thumbnails (`pages`) with 24-hour TTL automatic expiry and purge.
   - Debounced auto-save for real user files (`source === 'file'`), lightweight home summary loader, full draft restoration, stale-page pruning, and reliable `Clear all` purge (also resets in-memory pages and `beforeunload` state).
4. **Live UI wiring (preserving approved Direction A layout)**:
   - `HomeDirectionA`: real multi-image `<input type="file" multiple>`, separate camera `<input type="file" accept="image/*" capture="environment">`, drag-and-drop onto the A4 sheet, desktop paste (`Ctrl+V`/`Cmd+V`), non-blocking validation alerts, and on-device draft recovery prompt (`Restore draft` / `Clear all`).
   - `EditorWorkspace`: real multi-image `Add` buttons and `[+]` filmstrip tile, file drag-and-drop & paste, sequential thumbnail placeholders/error states, HTML5 drag-and-drop reordering alongside accessible keyboard buttons (`Move up`/`Move down`, `Move earlier`/`Move later`), rotation, crop preview, delete + Undo.
   - `PagioPhase0App`: object URL lifecycle tracking & cleanup on unmount, `beforeunload` warning when unsaved real files exist, non-blocking error reporting, and honest Phase 1A status copy noting real PDF export starts in Phase 1C.

### Bugs Caught & Fixed During Phase 1A Verification
1. **Desktop canvas top-clipping**: `justify-center` on fixed-height `overflow-y-auto` center column pushed validation/Undo banners above the scrollport behind the sticky header. Fixed with `justify-start` + `my-auto` wrapper.
2. **Home `Clear all` draft bug**: clearing the saved draft on Home deleted IndexedDB records but left real pages in memory, allowing `beforeunload` to still trigger and auto-save to re-persist. Fixed `handleClearSavedDraft` to also reset in-memory pages, active index, and settings.
3. **Home hero sheet sizing regression**: wrapping `<PaperSheet>` in a bare flex child div shrank the sheet to intrinsic text width. Fixed by placing `w-full max-w-[196px] sm:max-w-[260px] md:max-w-[320px]` on the wrapper.

### Verification Results (exported `out/` via standalone Node HTTP server)
- `npx --yes tsx --test lib/sheet.test.ts lib/image-validation.test.ts`: **14/14 passed, 0 failed**.
- `compile_applet` (`next build` static export): **PASS**.
- `lint_applet` (`eslint .`): **PASS (0 errors, 0 warnings across entire repo)**.
- Initial JS payload audit (`out/index.html`): **7 chunks, 563.8 KB raw / 167.6 KB gzipped** (`<= 170 KB` gzipped budget).
- Headless Chromium (`playwright-cli`) against standalone Node HTTP server:
  - Separate file inputs verified (`multiple: true, capture: null` and `multiple: false, accept: "image/*", capture: "environment"`).
  - Mixed upload test (3 valid JPEGs + 1 disguised text `.jpg` + 1 ISO BMFF `.heic`): accepted 3 valid pages, generated real `blob:` thumbnails (`natW: 179/179/240`), displayed clear non-blocking alert for both rejected files without blocking valid siblings.
  - Reorder (`Move down: page 1`), `Rotate` (`rotate(90deg)`), `Delete` (`2 pages`), and `Undo` (`3 pages`) all verified.
  - `beforeunload` warning verified when navigating away with unsaved real pages.
  - IndexedDB draft recovery verified across full browser reload (`draftVisibleAfterReload: true`, preserved order & `90deg` rotation, intact `blob:` thumbnail), and `Clear all` verified to delete IndexedDB + suppress `beforeunload` on subsequent reload (`draftGoneAfterClear: true`).
  - Layout verified at `360×800` (`scrollW: 360`, `sheetW: 196`) and `1280×800` (`sheetW: 320`).
  - Console: **0 errors, 0 warnings**. Network: strictly local server + local `blob:` URLs (zero third-party origins).
  - Screenshots inspected: `.aistudio/artifacts/computer_use/p1a-editor-ingested-1280.png`, `p1a-home-draft-1280.png`, `p1a-home-360.png`.

### Next Milestone (Paused until user review)
- **Phase 1B** — Image processing (EXIF orientation baking, selective metadata removal preserving ICC profiles, resizing, pixel cropping, compression preparation, Web Worker processing, memory management & cancellation).
- **Phase 1C** — PDF engine (`@cantoo/pdf-lib`, lazy `pdfjs-dist` preview, target-size optimization, download & Web Share).
- **Phase 1D** — Reliability (complete expiry tests, service worker offline support, real Android hardware memory benchmarking, accessibility/screen-reader audit, PDF byte/dimension tests, network privacy test).
