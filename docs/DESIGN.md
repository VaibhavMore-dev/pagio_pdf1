# Pagio — Design System & Rules

> Direction: Soft, spacious, Apple-like calm anchored in paper and print.

## Signature element: The Sheet

Each page is rendered as a real sheet of paper, true to A4 (`210 × 297 mm`), A5 (`148 × 210 mm`), or US Letter (`215.9 × 279.4 mm`):
- Exact physical dimensions beneath it in tabular figures (e.g., `210 × 297 mm`).
- Printer's crop marks in the accent colour when selected.
- The empty home state is the same A4 sheet, ready for photos to be dropped on it.
- Changing size, orientation, or margins physically reshapes the sheet and printable frame.
- Visual interest lives on the sheet; everything around it stays quiet.

## Design tokens (CSS custom properties)

Reset Tailwind v4's default theme so raw colours, fonts, radii, and shadows cannot slip in:
`--color-*: initial; --font-*: initial; --radius-*: initial; --shadow-*: initial;`
(Explicitly restore utility primitives like `--color-transparent`, `--color-current`.)

### Colours
| Token | Value | Role |
|---|---|---|
| `--color-desk` | `#ECEDEF` | Page background |
| `--color-paper` | `#FFFFFF` | Surfaces and sheet |
| `--color-ink` | `#17191C` | Primary text and UI |
| `--color-ink-muted` | `#5C6066` | Secondary text, captions, dimensions |
| `--color-hairline` | `rgba(23,25,28,0.12)` | Dividers and control borders |
| `--color-accent` | `#0B6B70` | Primary actions, selected crop marks, focus ring |
| `--color-accent-pressed` | `#08555A` | Active/pressed accent state |
| `--color-success` | `#1F7A3D` | Target achieved / valid states (paired with text/icon) |
| `--color-danger` | `#C4271D` | Errors / destructive actions (paired with text/icon) |

### Final locked design choices (approved & immutable through Phase 1D)
- **Direction:** A — Drafting Table
- **Accent:** Deep teal `#0B6B70` (pressed `#08555A`)
- **Typeface:** `Hanken Grotesk` (`@fontsource-variable/hanken-grotesk`, self-hosted)
- **Phase 1D system notices:** Quiet Direction A offline notice (`"Offline mode. PDF creation still runs on your device."`) and waiting service-worker update banner (`"A new version of Pagio is ready."` + `Refresh` / dismiss), honoring `prefers-reduced-motion: reduce`.

*(Alternate directions, accent candidates, and typeface candidates from early Phase 0 exploration have been removed.)*

### Typography
- Primary typeface: **Hanken Grotesk**, self-hosted (`@fontsource-variable/hanken-grotesk`), on every device.
- No fallback to Inter, Roboto, or Poppins as a design choice.
- Tabular figures (`font-variant-numeric: tabular-nums`) for sizes, dimensions, byte counts, and page numbers.

| Role | Mobile size / line-height | Desktop size / line-height | Weight | Tracking |
|---|---|---|---|---|
| Display | `2.5rem / 2.75rem` (40/44 px) | `3.5rem / 3.75rem` (56/60 px) | 600 | `-0.015em` |
| Title | `1.75rem / 2.125rem` (28/34 px) | `1.75rem / 2.125rem` (28/34 px) | 600 | `-0.01em` |
| Heading | `1.375rem / 1.75rem` (22/28 px) | `1.375rem / 1.75rem` (22/28 px) | 600 | normal |
| Body | `1.0625rem / 1.625rem` (17/26 px) | `1.0625rem / 1.625rem` (17/26 px) | 400 | normal |
| Control | `0.9375rem / 1.25rem` (15/20 px) | `0.9375rem / 1.25rem` (15/20 px) | 500 | normal |
| Caption | `0.8125rem / 1.125rem` (13/18 px) | `0.8125rem / 1.125rem` (13/18 px) | 400 | normal |

### Spacing scale
`4, 8, 12, 16, 24, 32, 48, 64, 96 px`
- Section gaps: `64 px` mobile, `96 px` desktop.
- Side gutters: `20 px` mobile, `32 px` desktop.

### Border radius by role
| Role | Radius |
|---|---|
| Sheet | `2 px` |
| Inputs | `10 px` |
| Buttons | `14 px` |
| Panels | `16 px` |
| Bottom sheet | `24 px` (top corners only) |

### Elevation & depth
- **Only sheets cast a shadow**: `0 2px 6px rgba(23,25,28,.07), 0 18px 40px rgba(23,25,28,.11)`.
- Everything else is separated by whitespace and hairlines (`1px solid var(--color-hairline)`).
- Translucent blur only on the top bar and mobile bottom action bar, with a solid fallback background.

### Motion
- Press: `120 ms` (`scale(0.98)`)
- Standard: `200 ms`
- Sheet reshape/transition: `320 ms`
- Easing: `cubic-bezier(.32,.72,0,1)`
- Motion answers user actions only (no ambient animations, no scroll fade-ups).
- Under `prefers-reduced-motion: reduce`: fade only.

### Controls & states
- Primary buttons: `48 px` height.
- Minimum touch target: `44 × 44 px`.
- Segmented controls for size, orientation, and margins.
- Mobile settings rendered as a bottom sheet.
- Every interactive control defines: default, hover, pressed, focus-visible, disabled, and loading states.

### Icons
- Lucide only, `strokeWidth={1.75}`.
- Always paired with a text label for editing actions (`Rotate`, `Crop`, `Delete`, `Add`).

## Hard bans (Never use)
- Gradients or glows
- Neon colours
- Emoji or sparkle icons
- Stock illustrations or blobs
- All-caps labels above headings
- One coloured word in a headline
- Rows of identical icon cards
- A card around every section
- Middle-dot strings (`·`)
- Monospace as decoration
- Arrows added to button text
- Fade-up on scroll
- Hype copy
- Default shadcn/ui or component-kit look

## Copy & accessibility rules
- Plain English, sentence case, verbs on buttons (`"Select images"`, `"Take photo"`, `"Create PDF"`, `"Download PDF"`).
- Errors explain what happened and how to fix it.
- Keep all UI strings in one typed dictionary (`lib/copy/en.ts`) ready for future Hindi and Marathi translations.
- WCAG 2.2 AA compliance, full keyboard use including page reordering, visible focus rings, screen-reader live announcements for uploads, progress, and errors.

## Pre-show design check (every screen, every phase)
1. Imagine the same layout holding a to-do app. If it still works, it is generic — redo it.
2. Remove each decorative element in turn. If nothing is lost, leave it out.
3. Use real photos, file names, and sizes — never lorem ipsum.
4. Screenshot at `360 px` and `1280 px`, compare against this file, and list every deviation.

## Phase 1C UI notes (Direction A preserved)
- Result screen renders actual generated PDF bytes via lazy-loaded, self-hosted `pdfjs-dist` (`PdfPreview`) inside the signature sheet frame with shadow and physical point dimensions underneath.
- Settings panel adds a full-width `Custom` target button (`col-span-3`) and numeric KB input (decimal SI: `10–50,000 KB`) using standard `--radius-input` and tabular figures.
- Result screen header uses a symmetric 3-column grid so `"Pagio"` stays centered on `360 px` mobile; details ledger labels use `shrink-0` to avoid awkward two-line wraps on narrow screens.
- Neutral `"PDF ready"` status appears when `No limit` is selected; target statuses (`Target achieved`, `Best possible result generated`, `Target cannot be achieved at acceptable quality`) appear strictly from real measured PDF bytes.

## Premium Website Redesign — Presentation Layer (Direction A preserved)
- **Visual inspiration (not dimensions):** Reference 1 inspired the 3-zone sticky header, centered headline + subtitle, elevated white converter workspace, and soft atmosphere; Reference 2 inspired the centered heading and 3-column dotted-grid feature panels. All widths, heights, padding, typography, and breakpoints are designed independently and fluidly for Pagio (no WPS branding, purple tones, fake tabs, login, pricing, or ads).
- **Authorized colour & gradient extensions (restrained, teal-anchored):**
  - Gradient hero accent text (`.pagio-gradient-text`): `#0B6B70 → #167D78 → #348D85` applied exclusively to `"Effortlessly."` inside `"Convert Photos to PDF, Effortlessly."`.
  - Primary CTA gradient (`.pagio-btn-primary`): `#0B6B70 → #167D78` with pressed `#08555A`, subtle shadow, `-1 px` hover lift, `scale(0.98)` press, and visible `:focus-visible` outline — applied consistently across Home, Editor, Settings bottom sheet, Generating, Result, and Error screens.
  - Secondary button (`.pagio-btn-secondary`): paper surface, neutral border, subtle pale-teal (`#F5FAFA`) hover tint, `-1 px` lift, `scale(0.98)` press.
  - Hero atmosphere (`.pagio-hero-atmosphere`): faint static radial teal ambient wash behind the white converter workspace (`#FFFFFF`) and pale-teal dropzone (`#F5FAFA`) with subtle teal-tinted hairline (`rgba(11,107,112,0.14)`).
- **Illustrations & Brand Mark:**
  - `components/brand/PagioMark.tsx`: geometric A4 sheet + image fold mark with subtle `#0B6B70 → #167D78` gradient.
  - `components/home/HomeIllustrations.tsx`: 4 original drafting-style SVG illustrations using layered offset paper shadows (zero heavy SVG blur filters) and transform-only hover/drag response.
- **Navigation, Feature Panels & Motion:**
  - Translucent white header (`.pagio-header-glass`) with solid fallback, `::after` transform-only underline hover indicator (`.pagio-nav-link`), and `Escape`-dismissible mobile menu drawer.
  - `"Why Choose PAGIO?"` responsive grid (`1 col` mobile, `2 cols` with centered 3rd card on tablet `sm/md`, `3 cols` on desktop `lg+`) with `.pagio-dotted-bg` frames and transform-only `.pagio-feature-card` hover lift.
  - Motion timings (`cubic-bezier(0.32, 0.72, 0, 1)`): press `120 ms`, focus `150 ms`, drag `160 ms`, hover `170 ms`, feature card `190 ms`, accordion `200 ms`, major transitions `260 ms`. Prioritizes `transform` and `opacity`; full `prefers-reduced-motion: reduce` fallback collapses all transforms to opacity fade.

## Complete Neumorphic (Soft UI) Redesign — Presentation Layer (Active)
- **Palette & surfaces:** Quiet light-desk Soft UI anchored in locked Deep Teal **`#0B6B70`** (pressed `#08555A`, end `#147B77`, light `#348D85`) and self-hosted **`Hanken Grotesk`** (`--color-desk: #F7F8F9`, `--color-surface: #F9FAFB`, `--color-surface-muted: #EEF1F2`, `--color-surface-subtle: #F4F6F7`, `--color-surface-teal: #F1F6F6`, `--color-paper: #FFFFFF`, `--color-ink: #17191C`, `--color-ink-muted: #62676D`, `--color-ink-subtle: #858B91`, `--color-hairline: #E6E9EA`, `--color-success: #1F7A3D` / `#EDF5F0`, `--color-danger: #C4271D` / `#FAEFEE`).
- **Dual-direction shadow system (unified top-left → bottom-right light):**
  - Raised: `-5px -5px 12px rgba(255,255,255,0.85), 5px 5px 12px rgba(174,174,192,0.20)` (`--shadow-neu-raised`, plus `-sm` and `-lg` tiers).
  - Recessed: `inset 3px 3px 7px rgba(174,174,192,0.18), inset -3px -3px 7px rgba(255,255,255,0.90)` (`--shadow-neu-inset`, plus `-sm`).
  - Teal CTA shadows: `--shadow-neu-teal`, `--shadow-neu-teal-hover`, `--shadow-neu-teal-pressed`.
  - Document sheets: `--shadow-sheet` (including `.pagio-sheet-shadow`, restored for `PdfPreview.tsx`).
- **Radii by role:** `--radius-sheet: 2px`, `--radius-control: 9px`, `--radius-input: 11px`, `--radius-button: 12px`, `--radius-panel: 16px`, `--radius-workspace: 20px`, `--radius-bottom-sheet: 22px`.
- **Un-embossed media guarantee:** Actual uploaded photos, `PaperSheet`, and `PdfPreview` sheets remain completely flat, crisp, and un-embossed inside recessed drafting wells.
- **Tactile controls:** `.pagio-neu-track` recessed tracks paired with `.pagio-neu-chip-active` raised pills, `.pagio-neu-input` recessed fields, `.pagio-range` recessed tracks with raised teal thumbs, `.pagio-switch-track` / `.pagio-switch-thumb` toggles, `.pagio-btn-primary`, `.pagio-btn-secondary` (with `[data-danger='true']`), `.pagio-icon-btn`, `.pagio-btn-tertiary`, and `.pagio-header-glass` / `.pagio-bar`.
- **Reduced motion:** Full `@media (prefers-reduced-motion: reduce)` collapses transitions to `0.2s opacity` and disables spatial transforms.

## Neumorphic Homepage Refinement (Superseded by Paper Universe Redesign below)
- **Removals & copy update (zero functional changes):** removed navbar `Select Images` button (single central CTA in the converter), updated hero supporting line to `"Combine your photos into a clean, beautifully formatted PDF in seconds."`, removed visible `"Try with sample photos"` link/button (demo assets and prop preserved), and removed the floating `"Screens"` review control from `components/PagioPhase0App.tsx` (`?screen=...` query routing preserved).
- **Stronger contrast & Soft UI depth:** `--color-desk: #ECEDEF`, `--color-surface: #F7F9F9`, `--color-surface-muted: #E9ECEE`, `--color-ink-muted: #50555B`, `--color-ink-subtle: #646A71`, `--color-hairline: #E0E4E6`; elevated near-white `.pagio-workspace` (`rgba(255,255,255,0.96)`) over subtle teal atmospheric gradient (`.pagio-hero-atmosphere`); recessed `#F4F7F7` `.pagio-dropzone` (hover `#EDF5F5`).
- **Larger scale & above-the-fold framing:** fluid desktop workspace widened to `max-w-[1280px]` (`89%` at `1440px`, `93%` at `1280px`), enlarged `UploadSheetsIllustration` (`134/152/168px`), `h-14`/`58px` raised Deep Teal `Select Images` & neutral `Take a Photo` buttons, stronger Hanken Grotesk scale (`.type-display`, `.type-lead`, `.type-drop-heading`), and tuned vertical rhythm so the complete workspace (including format limits and single-line privacy reassurance) fits cleanly above the fold on `1440×900`, `1280×800`, and `768×900`.
- **Upload content order:** `1. Illustration → 2. "Drop your photos here" → 3. "Or select images from your device" → 4. Select Images → 5. Take a Photo → 6. Supported file-format info → 7. Privacy reassurance`.
- **Motion durations:** `--dur-press: 120ms`, `--dur-focus: 150ms`, `--dur-drag: 160ms`, `--dur-hover: 170ms`, `--dur-panel: 220ms` (`prefers-reduced-motion: reduce` preserved).

## Immersive Paper Universe Redesign — Presentation Layer (Active)
- **Art direction note:** Built as an original **"Paper Universe"** visual identity combining editorial typography, sculptural folded-paper geometry, warm ivory/stone/teal-mist atmospheres, and restrained Soft UI tactile controls anchored in locked **Deep Teal `#0B6B70`** and self-hosted **`Hanken Grotesk`**. *(No CARNEVALE reference screenshot was attached in the prompt turn, so composition was authored directly from the written brief.)*
- **Derived atmosphere tokens (`app/globals.css`):** `--color-ivory: #F5F3EC`, `--color-stone: #F0F0EA`, `--color-soft-white: #FAFAF8`, `--color-teal-pale: #F3F8F7`, `--color-teal-soft: #E8F2F0`, `--color-teal-muted: #C8DCDA`; harmonized `--color-surface: #F7F8F7`, `--color-surface-muted: #E9EBE9`, `--color-ink-muted: #5C6066`, `--color-ink-subtle: #666B71`, `--color-hairline: #E1E2DC`.
- **Sculptural decorative environment (`components/home/PaperUniverseDecor.tsx`):** `aria-hidden`, `pointer-events-none`, zero WebGL/raster images/JS loops.
  - Desktop curved folded-paper SVG ribbons (`viewBox="0 0 1440 900"`) with ivory/white/pale-teal linear gradients and fine teal edge strokes.
  - Softened mobile top atmospheric wash (`viewBox="0 0 390 280"`) keeping headline text completely clear of strokes.
  - 4 asymmetric floating CSS/SVG document sheets at `xl+` (`IMG 01`, `A4 / 200 KB`, `PDF 02 / 210 × 297`, stacked `A4 03`) and a restrained tablet edge sheet (`md..xl`).
- **Editorial section rhythm:** alternating atmospheric bands (`.pagio-hero-atmosphere`, `.pagio-band-stone`, `.pagio-band-ivory`, `.pagio-band-teal`), asymmetric `#features` (`01/02/03` indices + dotted drafting panels), `#how-it-works` miniature CSS mock-frames + live `ControlPreviewSection`, `#formats` hairline ledger, open hairline-separated `#privacy` columns, sticky two-column `#faq` accordion, and minimal stone footer.
- **Application screen harmony:** `.pagio-desk-atmosphere` applied across `EditorWorkspace.tsx`, `CropOverlay.tsx`, `GeneratingScreen.tsx`, `ResultScreen.tsx`, and `ErrorRecoveryScreen.tsx` while keeping uploaded photos, `PaperSheet`, and `PdfPreview` crisp and un-embossed.
- **Compositor-only motion:** `.pagio-float-slow-a/b/c` (`translate3d`, `8.2s–11s`) completely disabled (`animation-name: none`) under `@media (prefers-reduced-motion: reduce)`.

