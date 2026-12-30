# Pagio — Consolidated Manual Acceptance QA Report

> **Status:** Ready for physical-device acceptance testing  
> **App Phase:** Phase 1D complete (automated & desktop headless Chromium checks passed; **no physical-device tests marked Pass yet**)  
> **Locked Identity:** Direction A — Drafting Table · Accent `#0B6B70` · Typeface `Hanken Grotesk`  
> **Build Under Test (reference):** SW cache `pagio-shell-7300b1673bf6` (39 precached URLs) · 28/28 unit tests passing · 0 lint errors/warnings  
> **Test URLs:** Dev preview (`https://ais-dev-ccyogwb5bn2bjky7kfvtqo-772690671929.asia-northeast1.run.app`) or deployed HTTPS static build of `out/`  
> **Important:** Automated verification ran strictly in **desktop headless Chromium**. Do **not** mark any physical-device test as `Pass` until executed on real hardware with recorded evidence.

---

## Test Session Metadata

Fill out one row per test device before starting:

| Field | Device A (4 GB RAM) | Device B (6 GB RAM) | Desktop / External Viewer Host |
| --- | --- | --- | --- |
| Device model & SoC | | | |
| Android / OS version | | | |
| RAM (total / available) | | | |
| Browser & exact version | | | |
| Storage free space | | | |
| Network mode | | | |
| Build URL & SW cache name | | | |
| Tester & date | | | |

---

## Consolidated Test Status Overview

| # | Section | Current Status | Priority |
| --- | --- | --- | --- |
| 1 | Android Chrome performance (4 GB / 6 GB devices) | **Pending — Untested on physical hardware** | P0 |
| 2 | Camera capture and browser tab recovery | **Pending — Untested on physical hardware** | P0 |
| 3 | 5, 10, and 25-page PDF generation | **Pending — Untested on physical hardware** | P0 |
| 4 | Large-image memory and repeated conversions | **Pending — Untested on physical hardware** | P0 |
| 5 | Offline PDF generation on deployed HTTPS static build | **Pending — Untested on deployed HTTPS + device** | P0 |
| 6 | Service-worker upgrade across two builds | **Blocked (requires two deployed static builds)** | P1 |
| 7 | Native Android sharing and download recovery | **Pending — Untested on physical hardware** | P1 |
| 8 | Adobe Acrobat and other external PDF viewers | **Pending — Untested on external readers** | P0 |
| 9 | TalkBack accessibility | **Pending — Untested with real TalkBack** | P1 |
| 10 | Privacy verification (device & network panel) | **Pending — Untested on physical device** | P0 |

---

## 1. Android Chrome Performance on 4 GB / 6 GB Devices

**Device & browser info:**  
- Device / RAM: `________________`  
- Android version: `________________`  
- Chrome version: `________________`  
- Build URL / SW cache: `________________`

### Exact steps
1. Close other heavy Android apps and open Pagio in a fresh Android Chrome tab (cold load).
2. Observe time to first paint and responsiveness of the homepage (`Select images`, `Take photo`, empty A4 sheet).
3. Tap `Select images` and choose 5 mixed real camera photos (JPEG/PNG/WebP).
4. Scroll the filmstrip, rotate one photo 90°, open `Change` (Settings bottom sheet), toggle Page Size (`A4` → `A5` → `US Letter` → `A4`), adjust Margins, and close the sheet.
5. Repeat on both a **4 GB RAM** and a **6 GB RAM** Android phone.

### Expected result
- Homepage loads cleanly without horizontal overflow at `360 px` width; Hanken Grotesk renders properly.
- Controls (`Rotate`, `Crop`, `Delete`, `Change`, `Create PDF`) respond smoothly without frozen frames or ANR dialogs.
- Background sequential thumbnail generation does not block interaction or lose selected pages.
- Bottom sheet opens/closes smoothly with clear contrast and `>= 44 px` touch targets.

### Actual result
- 4 GB RAM observations (load feel, scroll jank, sheet smoothness, crashes): `________________________________________`
- 6 GB RAM observations (load feel, scroll jank, sheet smoothness, crashes): `________________________________________`
- Console / Chrome Remote DevTools warnings or errors (if attached): `________________________________________`

### Status
- [ ] Pass  [ ] Fail  [ ] Blocked  *(Current: Pending — Untested on physical hardware)*

---

## 2. Camera Capture and Browser Tab Recovery

**Device & browser info:**  
- Device / RAM: `________________`  
- Android version: `________________`  
- Chrome version: `________________`  
- Camera app & default photo resolution (MP): `________________`

### Exact steps
1. Open Pagio on Android Chrome and tap `Take photo` (uses `accept="image/*" capture="environment"`).
2. Capture 1 real photo (e.g., a printed sheet or desk document) and confirm it enters the editor with accurate orientation (no sideways rotation).
3. Rotate page 1 clockwise (`90°`), then tap `Add` and capture 2 more photos (3 pages total).
4. Background Chrome by switching to another memory-heavy app for 30–60 seconds, or trigger a tab reload/kill via Android Chrome `chrome://discards` (or pull-to-refresh after accepting reload).
5. Return to / reload Pagio on the home screen.
6. Verify the draft recovery prompt appears, then tap `Restore draft`.
7. Confirm page count, order, thumbnails, and the `90°` rotation match pre-reload state.
8. Repeat once with a fresh draft, then tap `Clear all` and reload to confirm the prompt disappears permanently and `beforeunload` no longer fires.
9. *(Optional expiry check)* Verify the 24-hour TTL or confirm via `Application > IndexedDB > pagio-drafts`.

### Expected result
- Separate camera input launches the rear camera directly without replacing the multi-file gallery picker.
- Captured photos respect EXIF orientation (all 8 orientations handled cleanly).
- After tab reload/discard, the IndexedDB recovery banner accurately summarizes the saved draft.
- `Restore draft` restores all original blobs, order, thumbnails, and rotations without data loss.
- `Clear all` removes IndexedDB records cleanly and does not reappear on reload.
- Note: if Android OS kills Chrome mid-camera shutter before returning the file to the tab, already-captured pages remain recoverable; note any OS-specific behavior.

### Actual result
- Camera launched & orientation correct?: `________________________________________`
- Pages/order/rotation restored after tab reload?: `________________________________________`
- `Clear all` permanently cleared draft?: `________________________________________`
- Did Android kill the tab during camera capture?: `________________________________________`

### Status
- [ ] Pass  [ ] Fail  [ ] Blocked  *(Current: Pending — Untested on physical hardware)*

---

## 3. 5, 10, and 25-Page PDF Generation

**Device & browser info:**  
- Device / RAM: `________________`  
- Android version: `________________`  
- Chrome version: `________________`  
- Settings used: `A4 / Portrait / Normal / Fit / Balanced` (record any changes)

### Exact steps
1. **5-page batch:** Select 5 real photos (record total MB and pixel dimensions), reorder page 1 down once, tap `Create PDF` immediately (before all thumbnails finish if possible). Record duration, output PDF size, and preview pages 1–5.
2. **10-page batch:** Tap `Create another PDF`, select 10 mixed real photos, enable `Page numbers`, set a custom filename (e.g., `qa-10page`), and tap `Create PDF`. Record duration, output size, and preview pages 1 and 10.
3. **25-page batch (max limit):** Tap `Create another PDF`, select 25 distinct photos (stay within `75 MB` total / `15 MB` single file limits), and tap `Create PDF` (do **not** wait for every thumbnail if testing early launch). Record duration, output size, processing path, and preview pages 1 and 25.
4. *(Optional target-size test)* Repeat the 10-page batch with `Target size: under 500 KB` (or `Custom 100 KB` on dense photos to confirm honest floor handling: `"Target cannot be achieved at acceptable quality"`).

### Expected result
- All three batches (5, 10, and 25 pages) complete cleanly without false `"Another PDF creation job is already running."` errors, blank pages, or lost images.
- Exact page order matches editor order; page numbers render cleanly in Helvetica when toggled on.
- `pdfjs-dist` preview accurately reflects page count (`Page 1 of 5`, `Page 1 of 10`, `Page 1 of 25`).
- Decimal SI units are consistent (`1 KB = 1,000 B`, `1 MB = 1,000,000 B`).
- Impossible target sizes stop honestly at the readability floor (`0.45` quality / `96 DPI`, max 6 passes) with an actionable recommendation.

### Actual result
| Batch | Input Count & Total Size | Duration (ms/s) | Processing Path | Output PDF Size | Preview OK? | Crash / Warnings |
| --- | --- | --- | --- | --- | --- | --- |
| 5-page | | | | | | |
| 10-page | | | | | | |
| 25-page | | | | | | |
| Target-size pass | | | | | | |

### Status
- [ ] Pass  [ ] Fail  [ ] Blocked  *(Current: Pending — Untested on physical hardware)*

---

## 4. Large-Image Memory and Repeated-Conversion Testing

**Device & browser info:**  
- Device / RAM: `________________`  
- Android version: `________________`  
- Chrome version: `________________`  
- Provisional cap under evaluation: **`36 MP` / `12,000 px` single edge / `15 MB` file / `75 MB` batch** (`lib/site-config.ts`)

### Exact steps
1. Test individual photos at increasing resolutions (disable pixel-binning / use high-res camera mode where available):
   - `12 MP` (e.g., `4000 × 3000`)
   - `24 MP` (e.g., `6000 × 4000`)
   - `36 MP` (e.g., `6928 × 5196` or close)
   - `> 36 MP` (e.g., `50 MP` / `108 MP` camera photo — should be **rejected gracefully** before decoding)
2. Test a **large mixed-format batch** (e.g., 10–15 photos combining large JPEGs, transparent PNG, and WebP) with `Custom 200 KB` target to stress multi-pass compression.
3. Mid-way through `Optimizing file size (pass N of 6)`, tap `Cancel` and confirm all pages return intact to the editor.
4. Run **3 consecutive conversions** of a 10–25 page batch in the **same tab** without reloading (`Back to editor` → change one setting like Orientation or Margins → `Create PDF`).
5. Monitor Android Chrome memory behavior (via Remote DevTools `chrome://inspect` Memory tab / Performance Monitor if connected, or observe reloads/stutters/OOM crashes).

### Expected result
- Images above `36 MP`, `12,000 px` single edge, or `15 MB` are rejected cleanly via header validation **without** decoding the full bitmap or crashing the tab.
- `12 MP`, `24 MP`, and `36 MP` behavior is recorded honestly — if `36 MP` causes OOM or tab crashes on 4 GB Android Chrome, flag the cap to be lowered in `lib/site-config.ts`.
- Cancellation stops the worker promptly and keeps **all** selected pages intact.
- 3 consecutive conversions finish cleanly with no runaway memory growth, progressive slowdown, or tab crash.

### Actual result
| Image / Scenario | Dimensions (MP) | Input Size | Duration | Peak JS Heap (if measured) | Output Size | Outcome / Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 12 MP single | | | | | | |
| 24 MP single | | | | | | |
| 36 MP single | | | | | | |
| > 36 MP rejection | | | | | | |
| Mixed batch cancel | | | | | | |
| Repeat run #1 | | | | | | |
| Repeat run #2 | | | | | | |
| Repeat run #3 | | | | | | |

**Recommendation for `36 MP` provisional cap:** `Keep 36 MP / Lower to ____ MP (state reason)`

### Status
- [ ] Pass  [ ] Fail  [ ] Blocked  *(Current: Pending — Untested on physical hardware)*

---

## 5. Offline PDF Generation on a Deployed HTTPS Static Build

**Device & browser info:**  
- Device / RAM: `________________`  
- Android version: `________________`  
- Chrome version: `________________`  
- Deployed HTTPS URL: `________________`  
- Active SW cache name (check DevTools `Application > Cache Storage`): `________________`

### Exact steps
1. Open the **deployed HTTPS** Pagio static build on Android Chrome while online.
2. Wait ~5–10 seconds so `/sw.js` installs, activates, and precaches the full shell (39 URLs, including `/workers/pdf.worker.min.mjs`).
3. Enable **Airplane Mode** (Wi-Fi and mobile data both OFF).
4. Close or pull-to-refresh / reload the Pagio tab.
5. Verify the quiet `"Offline mode. PDF creation still runs on your device."` notice appears.
6. Tap `Select images`, pick 3–5 local device photos (JPEG/PNG/WebP), and tap `Create PDF`.
7. Verify `pdfjs-dist` renders the preview while still offline.
8. Tap `Download PDF` and confirm the file saves cleanly offline.
9. Turn Airplane Mode back OFF and confirm the offline notice disappears cleanly.

### Expected result
- App shell reloads instantaneously from the service worker cache with zero network error page.
- Offline notice appears clearly without blocking controls.
- Full PDF generation, `pdfjs-dist` preview, and download all succeed with zero network connectivity.
- Offline notice clears automatically once connectivity returns.

### Actual result
- Reloaded offline cleanly?: `________________________________________`
- Offline notice displayed & cleared properly?: `________________________________________`
- Offline PDF generated, previewed, and downloaded (bytes/pages)?: `________________________________________`
- Errors or missing assets?: `________________________________________`

### Status
- [ ] Pass  [ ] Fail  [ ] Blocked  *(Current: Pending — Untested on deployed HTTPS + device)*

---

## 6. Service-Worker Upgrade Across Two Builds

**Device & browser info:**  
- Device / RAM: `________________`  
- Android version: `________________`  
- Chrome version: `________________`  
- Build A URL / SW cache name: `________________`  
- Build B URL / SW cache name: `________________`

### Exact steps
1. Deploy **Build A** to the HTTPS static host and open it on Android Chrome. Keep the tab open (confirm SW cache A is active).
2. Deploy **Build B** (with a distinct content-hashed `CACHE_NAME` in `sw.js`, e.g., harmless copy or build revision change) to the **same origin**.
3. Trigger an update check in Chrome (reload in a second tab, foreground the existing tab, or wait/tap `Update` in Remote DevTools `Application > Service Workers`).
4. On the **existing open tab** (Build A), confirm the calm Direction A update banner appears: `"A new version of Pagio is ready."` with `Refresh` and dismiss controls.
5. First verify dismissing the banner does **not** interrupt or clear any pages currently in the editor.
6. Re-open / re-trigger the update banner and tap `Refresh`.
7. Confirm the page reloads onto **Build B** cleanly and old `pagio-shell-*` cache A is deleted from Cache Storage.

### Expected result
- New service worker waits cleanly (`SKIP_WAITING` only on explicit user click) — never silently mid-edit refreshes or destroys user pages.
- Clicking `Refresh` upgrades immediately to Build B and purges the obsolete cache.
- App continues to function online and offline after upgrade.

### Actual result
- Waiting banner appeared on Build A tab?: `________________________________________`
- Dismiss preserved active editor pages?: `________________________________________`
- `Refresh` upgraded to Build B & purged cache A?: `________________________________________`

### Status
- [ ] Pass  [ ] Fail  [ ] Blocked  *(Current: **Blocked** — requires two sequential deployed HTTPS builds on the same origin)*

---

## 7. Native Android Sharing and Download Recovery

**Device & browser info:**  
- Device / RAM: `________________`  
- Android version: `________________`  
- Chrome version: `________________`  
- Target share apps tested (e.g., WhatsApp, Gmail, Google Drive, Quick Share): `________________`

### Exact steps
1. Generate a 3–5 page PDF with a custom filename (e.g., `application-form-2026`).
2. Tap `Download PDF`. Verify Android Chrome saves `application-form-2026.pdf` into `Downloads/` with correct byte size and MIME type (`application/pdf`).
3. Tap `Share PDF`. Verify Android's native share sheet opens with the real PDF attachment (`application-form-2026.pdf`).
4. **Cancel share:** Dismiss the Android share sheet without sending. Verify Pagio stays on the Result screen and shows `"Sharing cancelled."` (not an error) with all buttons still working.
5. **Complete share:** Tap `Share PDF` again and send to a test app (e.g., save to Drive or email draft). Verify the receiving app gets a valid, readable PDF with the exact filename and page count.
6. **Download recovery / repeated save:** Tap `Download PDF` a second time (or cancel Chrome's download confirmation / disconnect temporarily on a large file) and confirm you can retry `Download PDF` without regenerating the PDF or losing the `pdfBytes` blob.
7. Check filename sanitization by creating a PDF with special characters (e.g., `my/doc:2026?`).

### Expected result
- `Download PDF` saves a valid, non-zero `.pdf` file matching the byte readout on the Result screen.
- `Share PDF` invokes native Android Web Share API (`navigator.canShare({ files })`), handles cancel calmly, and preserves the in-memory PDF for repeated downloads/shares.
- Special characters in custom filenames are stripped/normalized cleanly and `.pdf` is guaranteed.

### Actual result
- Downloaded filename & byte size on device: `________________________________________`
- Share sheet opened with attachment?: `________________________________________`
- Cancel share handled cleanly?: `________________________________________`
- Repeated download / retry succeeded?: `________________________________________`
- Special-character filename output: `________________________________________`

### Status
- [ ] Pass  [ ] Fail  [ ] Blocked  *(Current: Pending — Untested on physical hardware)*

---

## 8. Adobe Acrobat and Other External PDF Viewers

**Host & viewer info:**  
- Device / OS: `________________`  
- Viewers tested:  
  - Adobe Acrobat Reader (version: `________`)  
  - Android PDF Viewer / Google Drive PDF Viewer (version: `________`)  
  - Apple Preview / macOS or iOS (optional, version: `________`)  
  - Desktop Chrome / Firefox PDF viewer (optional, version: `________`)

### Exact steps
Generate and open **4 distinct test PDFs** in each external viewer:
1. **Standard A4 mixed-format:** 3 JPEG + 1 transparent PNG (verify white background, **not** black/checkerboard) + 1 WebP, `Normal` margins, `Fit`, `Page numbers` ON.
2. **Crop + Rotate + US Letter Landscape:** 1 rotated (`90°`) and manually cropped photo, `US Letter`, `Landscape`, `Small` margins, `Fit`.
3. **Fill mode clipping:** 1 photo in `Fill` mode with `Large` margins (verify image stays strictly clipped inside the printable box and does not bleed into margins).
4. **Metadata privacy inspection:** Open Document Properties in Adobe Acrobat Reader (or `pdfinfo` / desktop Acrobat) and verify Title, Creator, Producer, and absence of original photo EXIF/GPS coordinates.

### Expected result
- Every page opens cleanly without viewer warnings or repair prompts.
- Page dimensions match print spec (**A4:** `210 × 297 mm` / `595.28 × 841.89 pt`; **US Letter Landscape:** `279.4 × 215.9 mm` / `792 × 612 pt`).
- Transparent PNG background is crisp solid white (`#FFFFFF`).
- Cropped/rotated pages display upright with exact crop boundaries; `Fill` mode never bleeds outside margins.
- Helvetica page numbers render legibly centered/positioned in the margin band without overlapping image content.
- Document properties show `Creator: Pagio`, expected `Title`, no EXIF/GPS data. *(Note known limitation: `@cantoo/pdf-lib@2.11.1` currently writes `Producer: pdf-lib (https://github.com/Hopding/pdf-lib)`.)*

### Actual result
| Viewer | Standard A4 + PNG/WebP | Rotated/Cropped Letter | Fill Clipping | Page Numbers | Metadata Properties | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Adobe Acrobat Reader | | | | | | |
| Google Drive / Android Viewer | | | | | | |
| Apple Preview (optional) | | | | | | |
| Desktop browser viewer | | | | | | |

### Status
- [ ] Pass  [ ] Fail  [ ] Blocked  *(Current: Pending — Untested on external readers)*

---

## 9. TalkBack Accessibility

**Device & browser info:**  
- Device / Android version: `________________`  
- Chrome version: `________________`  
- TalkBack version: `________________`

### Exact steps
1. Enable Android **TalkBack** (`Settings > Accessibility > TalkBack`).
2. Navigate through the **Homepage** by swiping right sequentially: headline, supporting promise, `Select images`, `Take photo`, empty A4 sheet, `How it works`, `FAQ`.
3. Select 3 photos and enter the **Editor**.
4. Swipe through top bar (`Back`, page count, `Add`), active sheet, action row (`Rotate`, `Crop`, `Delete`), thumbnail filmstrip, and reorder buttons (`Move earlier`/`Move later` or `Move up`/`Move down`).
5. Trigger a page reorder and listen for the `aria-live="polite"` announcement (`"Moved page 1 to position 2."`).
6. Open `Crop`, confirm dialog role & close label (`Cancel crop`), and return to editor.
7. Tap `Change` to open the mobile Settings bottom sheet. Swipe through radio groups (`Page size`, `Orientation`, `Margins`, `Image fit`, `Quality`, `Target file size` including `Custom`), filename input, and `Page numbers` switch (`aria-checked`). Verify focus stays inside or closes cleanly.
8. Tap `Create PDF` and listen to progress announcements (`role="status" aria-live="polite"`).
9. On the **Result screen**, swipe through status card, ledger values, `Previous`/`Next` preview buttons, `Download PDF`, `Share PDF`, and `Create another PDF`.

### Expected result
- Every interactive control has a meaningful accessible name, correct role (`button`, `radio`, `switch`, `dialog`), and visible focus ring (`2px solid #0B6B70`).
- Zero unlabeled icon buttons or dead focus traps.
- Dynamic updates (reorder, deletion/Undo, settings summary, generation stage, download confirmation) announce clearly via `aria-live="polite"`.
- Target-size radio choices announce selected/unselected state accurately.
- Colour is never the sole carrier of meaning (status cards pair icon + text).

### Actual result
- Homepage reading order & labels: `________________________________________`
- Editor & reorder live announcements: `________________________________________`
- Crop overlay & Settings bottom sheet focus: `________________________________________`
- Generating & Result screen announcements: `________________________________________`
- Any unlabeled/confusing elements or focus bugs: `________________________________________`

### Status
- [ ] Pass  [ ] Fail  [ ] Blocked  *(Current: Pending — Untested with real TalkBack)*

---

## 10. Privacy Verification (Physical Device & Network Panel)

**Device & browser info:**  
- Device / Android version: `________________`  
- Chrome version: `________________`  
- Desktop host used for `chrome://inspect/#devices` (or proxy tool): `________________`

### Exact steps
1. Connect the Android phone via USB (with USB debugging enabled) and open `chrome://inspect/#devices` on desktop Chrome.
2. Open DevTools **Network** tab for the Pagio tab and check **Preserve log** + **Disable cache** (for online pass).
3. Load the deployed HTTPS Pagio URL. Inspect every request URL and response origin.
4. Select 3 real photos with **distinctive filenames** (e.g., `qa-secret-aadhaar-1234.jpg`) containing real camera EXIF/GPS metadata.
5. Rotate, crop, toggle settings, tap `Create PDF`, preview all pages, tap `Download PDF`, and tap `Share PDF` (or cancel).
6. Filter Network panel by `Method: POST`, `PUT`, `PATCH`, and inspect every request payload/URL/query string.
7. Check **third-party origins** — confirm zero external fonts, CDNs, analytics, ad networks, or PDF worker URLs are requested.
8. Inspect the **exported PDF bytes** (using `exiftool`, Adobe Acrobat Properties, or binary search for `"GPS"`/`"Exif"`/`"qa-secret-aadhaar"`) to verify EXIF/GPS metadata removal. *(Note: `title` uses the user-configurable PDF filename field, defaulting to `pagio-documents` — verify source photo filenames do not leak over the network or into EXIF chunks.)*

### Expected result
- **0 third-party network requests** across the entire session (100% same-origin + local `blob:` / `data:`).
- **0 `POST` / `PUT` / `PATCH` / upload requests** containing image bytes or filenames.
- **0 occurrences** of source photo filenames in any network URL, header, or request body.
- Exported PDF contains **no original EXIF or GPS metadata** (verify untouched lossless JPEG passthrough vs re-encoded sRGB note accurately matches Result screen disclosure).
- Core promise (`"Your documents stay on your device. No account. No document upload."`) holds true verbatim.

### Actual result
- Total requests observed: `________`
- Third-party requests: `________` (list any: `________________`)
- Mutating requests (`POST`/`PUT`/`PATCH`): `________`
- Leaked source filenames in network requests: `________`
- EXIF / GPS present in exported PDF?: `________` (Yes / No + tool used: `________________`)

### Status
- [ ] Pass  [ ] Fail  [ ] Blocked  *(Current: Pending — Untested on physical device)*

---

## Appendix A — Initial Homepage JS Budget Investigation (`169.3 KB` → `< 160 KB`?)

> **Investigation only — zero application code or dependencies modified.**

### 1. Exact chunk audit of current `out/index.html`

| Chunk | Raw (KB) | Gzip (KB) | Script Attribute | Contents |
| --- | ---: | ---: | --- | --- |
| `4bd1b696-21f374d1156f834a.js` | 173.02 | **54.36** | `async` | React DOM runtime |
| `255-59c6bd2e9ada8e79.js` | 174.04 | **46.56** | `async` | Next.js App Router runtime |
| `polyfills-42372ed130431b0a.js` | 112.59 | **39.63** | **`noModule=""`** | Legacy ES polyfills (**skipped by modern browsers**) |
| `app/page-5e600b3f34eb9f22.js` | 79.70 | **21.56** | `async` | Pagio home + editor + settings + validation + thumbnails + draft-db |
| `413-b628e089aad91575.js` | 7.90 | **2.86** | `async` | Shared `lucide-react` icons |
| `app/layout-c61e60a483c96623.js` | 5.25 | **2.23** | `async` | Root layout + `ServiceWorkerUpdater` |
| `webpack-22f6129944092769.js` | 3.56 | **1.90** | `async` | Webpack module loader |
| `main-app-5ddb3cb0b61e0850.js` | 0.56 | **0.23** | `async` | Next.js bootstrap |
| **Total (all 8 `<script>` tags)** | **556.62** | **169.33** | — | Previous audit included `noModule` polyfills |
| **Total (modern browsers — 7 scripts)** | **444.03** | **129.70** | — | **Actual download on Android Chrome / modern browsers** |

*(Confirmed: neither `@cantoo/pdf-lib` nor `pdfjs-dist` is bundled in `/`. The single `"pdf-lib"` match in `page-*.js` is a UI copy string in `lib/copy/en.ts`.)*

### 2. Key findings
1. **Modern browsers are already at `129.70 KB` gzipped** (`30.30 KB` **below** `160 KB`), because `polyfills-42372ed130431b0a.js` (`39.63 KB` gz) is loaded with `noModule=""` and ignored by Android Chrome and all modern browsers.
   *(Note: `out/sw.js` currently includes `polyfills-42372ed130431b0a.js` in `PRECACHE_URLS`; excluding it from SW precaching is a minor future cleanup option if desired.)*
2. **Even including the `noModule` polyfill (`169.33 KB` gz), dropping below `160 KB` gz is feasible** without changing design, removing features, or adding dependencies — though it requires moving **~9.4 KB+ gz** out of `app/page-*.js` (`21.56 KB` gz) into lazy chunks:
   - **Option 1 (highest impact):** Dynamically import `EditorWorkspace`, `SettingsPanel`, and `SettingsBottomSheet` via `next/dynamic({ ssr: false })` only when `screen === 'editor'` (or on pointer/focus intent). Source-gzip total is ~`9.0 KB` (roughly **`5–6.5 KB` compiled gz** saved on initial `/`).
   - **Option 2 (clean complement):** Dynamically `import()` `lib/image-validation.ts` and `lib/thumbnail-generator.ts` inside the file-input/drop/paste handler rather than importing them statically in `PagioPhase0App.tsx`. Source-gzip total is ~`6.0 KB` (roughly **`3.5–4.5 KB` compiled gz** saved on initial `/`).
   - **Combined estimated effect (post-QA, not applied):**
     - All-scripts total (incl. `noModule`): `~169.3 KB` → **`~158–160 KB` gz**.
     - Modern-browser download: `~129.7 KB` → **`~119–120 KB` gz**.
3. **No changes made now:** Per instructions, existing working code was not rewritten during QA handoff. Apply Options 1 & 2 only if desired after physical-device QA completes.

---

## Final Physical-Device Sign-Off

- **Overall Acceptance Decision:** `[ ] Approved for Launch Preparation`  `[ ] Fixes Required`  `[ ] Blocked`
- **Date:** `________________`
- **Summary of blockers / defects found:**  
  `________________________________________________________________________________`
- **Confirmed `36 MP` cap decision:**  
  `________________________________________________________________________________`
