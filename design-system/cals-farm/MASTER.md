# Design System Master: Cals Farm
**Precision AgriTech Command OS (Dark Obsidian-Forest + Crisp Daylight Modes)**

## 1. Unslop Direction
- **Product:** Cals Farm calculates plot costs, breakeven prices, stock usage, labor settlements, geodesic satellite boundaries, and harvest margins for Thai small-to-mid farms.
- **Character:** `composed, agronomic, precision-telemetric`
- **World:** Real-time satellite farmland telemetry paired with quiet field ledgers — obsidian-forest surfaces (`#090C0A` / `#131714`) and luminous light-avocado lime (`#D4F379`) in Dark Mode, and crisp precision daylight (`#F5F7F2` / `#FFFFFF` / `#4D7A22`) in Light Mode.
- **Moments:**
  1. **Interactive Satellite Farm Command Hero** (`src/features/dashboard/FarmAerialMapHero.tsx` + `src/features/dashboard/FarmSatelliteCanvas.tsx`): Live Leaflet Esri World Imagery / OSM map rendering each active plot's real saved boundary (`plot.boundaryPoints`) in `#D4F379` Avocado-Lime borders, corner vertex dots, `.cals-plot-label` tooltips, left-rail cycle nodes + next window card, and bottom-right Selected Plot Telemetry HUD (with quick `"แก้ขอบแปลง"` / `"วาดขอบแปลง"` top-sheet launch) or clean empty-farm onboarding HUD.
  2. **KPI Metric Tiles & Single-Accent Chart**: Four uniform KPI cards with `Plus Jakarta Sans` figures and circular action arrows paired with the `CostBreakdownChart` and actionable alerts card.
- **Signature:** Logo-free architectural wordmark **`cals farm.`** in `Syne` (`src/components/ui/CalsFarmWordmark.tsx`: `cals` + `farm` + accent `.`), high-contrast circular action buttons, luminous light-avocado lime `#D4F379` field nodes, and `IBM Plex Mono` tabular metrics.

## 2. Neutral Ramps & Accent Tokens (`src/app/globals.css`)

### Dark Mode (Signature Default — `html[data-theme="dark"]`)
| Token | Value | Role |
| :--- | :--- | :--- |
| `--bg-canvas` | `#090C0A` | Obsidian-forest canvas |
| `--bg-card` | `#131714` | Primary precision card |
| `--bg-raised` | `#1B211C` | Segmented nav rail, raised tile |
| `--bg-input` | `#0B0F0C` | Inset field background |
| `--bg-glass` | `rgba(17, 21, 18, 0.80)` | Frosted aerial HUD & mobile dock |
| `--text-primary` | `#F2F5F0` | Crisp off-white ink |
| `--text-secondary` | `#9CA79C` | Secondary slate-sage text |
| `--text-muted` | `#6E796F` | Quiet captions & table labels |
| `--accent` | `#D4F379` | Luminous light-avocado lime |
| `--accent-fg` | `#0D120B` | High-contrast ink on accent |
| `--pill-active-bg` | `#E6EFE3` | Active top segmented command pill |
| `--pill-active-fg` | `#0C100D` | Ink inside active command pill |

### Light Mode (Crisp Precision Daylight — `:root`)
| Token | Value | Role |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F5F7F2` | Precision daylight canvas |
| `--bg-card` | `#FFFFFF` | Primary card surface |
| `--bg-raised` | `#EAF0E5` | Segmented nav rail, raised tile |
| `--bg-input` | `#EFF4EA` | Inset field background |
| `--text-primary` | `#111611` | Deep forest ink |
| `--text-secondary` | `#4D594D` | Secondary reading text |
| `--text-muted` | `#707D70` | Quiet captions |
| `--accent` | `#4D7A22` | Ripe avocado primary accent |
| `--accent-fg` | `#FFFFFF` | Crisp ink on light accent |
| `--pill-active-bg` | `#141A14` | Active top segmented command pill |
| `--pill-active-fg` | `#F5F7F2` | Ink inside active command pill |

## 3. Typography & Brand Signature Rules (`src/app/layout.tsx` & `src/app/globals.css`)
- **Brand Signature Wordmark (Logo-Free):** `Syne` (`500`–`800`, `--font-brand`, `.brand-signature`, `-0.045em` tracking) rendered via `src/components/ui/CalsFarmWordmark.tsx`. Top navbar uses `size="lg"` (`text-[28px] sm:text-[32px] lg:text-[34px]`); mobile drawer uses `size="sm"`. Zero pictorial/icon logo marks; PWA launchers use matching `cf.` monogram (`public/icons/icon-192.svg`, `public/icons/icon-512.svg`). See [`docs/brand-guidelines.md`](../../docs/brand-guidelines.md).
- **Display & Figures:** `Plus Jakarta Sans` (`500`, `600`, `700`, `.font-display-num`) + `IBM Plex Mono` (`400`, `500`, `.font-mono-num` / `.num-tabular`) with `tabular-nums`.
- **Thai Body & UI:** `IBM Plex Sans Thai` (`400`, `500`, `600`), default `16px` root.

## 4. Button Geometry & Spacing Rhythm
- **Full Pill & True Circle Shape System (`@layer components` in `globals.css`):**
  - Every action button (`.btn-field`, `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-danger`, `.stepper-btn`) uses `border-radius: 9999px` (pill/oval).
  - Every icon-only control (e.g., header `?` / `×` / settings icon, map zoom `+`/`-` / `FitAll`, modal close, plot card action arrow) uses equal width & height with `!p-0 rounded-full` (`h-9 w-9` or `h-10 w-10`) so icons always form true circles.
- **Consistent Spacing Grid Across All 16 App Routes:**
  - Page container vertical stack: `space-y-4 sm:space-y-6` (`16px` mobile / `24px` tablet+)
  - Grid gaps between cards: `gap-4 sm:gap-6`
  - Primary card padding: `.surface-card p-4 sm:p-6` (`--radius-panel: 16px`, inner cards `--radius-group: 12px`, inputs `--radius-control: 10px`).

## 5. Navigation, Viewport Edge Fades & Overlay Layering
- **Fixed Top Command Bar (`src/components/layout/TopCommandBar.tsx`):**
  - Fixed header (`h-[72px] sm:h-[80px] lg:h-20`, `z-[55]`) with `<CalsFarmWordmark size="lg" />`, desktop segmented pill nav (`ภาพรวม`, `แปลงปลูก`, `บัญชี`, `คำนวณ`, `คลังสต็อก`, plus `จัดการเพิ่ม` dropdown), and right utility actions: circular `?` Tutorial link (`/tutorial`) + `ตั้งค่า` pill (`/settings`).
  - When any top-down sheet modal opens via `TopSheetContext`, the right utility action smoothly swaps into a single circular `×` button (`.animate-nav-icon-swap`) that pops the topmost LIFO sheet.
- **Symmetric Top & Bottom Scroll-Aware Fades:**
  - Header bottom fade (`[data-header-fade]`) and bottom viewport fade (`src/components/layout/BottomViewportFade.tsx`, `[data-bottom-fade]`, `z-30`) share identical `h-7` gradient geometry (`92% -> 52% -> transparent` of `--bg-canvas`) and toggle visibility smoothly based on scroll position.
- **Mobile Navigation (`src/components/layout/MobileBottomNav.tsx`):**
  - Compact floating bottom dock (`z-40`) with 4 primary tabs (`ภาพรวม`, `แปลง`, `บัญชี`, `คำนวณ`) + `เพิ่มเติม` button opening a full-width rounded-top (`rounded-t-[24px]`) bottom sheet (`z-[60]`) containing the 7 non-duplicate routes (`คลังสต็อก`, `ค่าแรง`, `ขายผลผลิต`, `ปฏิทิน พ.ศ.`, `What-if/อากาศ`, `พิมพ์ ธ.ก.ส.`, `คู่มือใช้งาน`).
- **Full-Width Top-Down Sheet Modals (`TopSheetContext` + `Modal.tsx` + `MapAreaMeasureModal.tsx`):**
  - All modals slide smoothly down from directly under the top navbar (`top-[72px] sm:top-[80px] lg:top-20`, `rounded-b-[24px]`, `z-[45]`/`z-[50]`) and slide back UP (`220ms`, `.animate-top-sheet-exit`) on close/save/cancel/`Escape`/backdrop click.

## 6. Interactive Controls, Maps & Onboarding Patterns
- **Single-Row Filter Tabs (`src/components/ui/FilterPillTabs.tsx`):** Horizontally swipeable `role="tablist"` pills with left/right edge fade masks and Avocado-Lime active state (used on `/calculators`, `/ledger`, `/tutorial`, and `/legal`).
- **Quick-Entry FAB (`src/features/ledger/QuickEntryFabModal.tsx`):** Fixed floating `+ จด` pill button (`z-40`) opening a `"จดรายจ่าย"` top-down sheet with custom presets, Thai Web Speech voice input, plot/cycle picker, and compressed receipt photo picker.
- **Satellite Mapping & Drawing Cursor:**
  - `FarmSatelliteCanvas` wraps `.leaflet-container` inside `isolate relative z-0` so Leaflet panes never overlap fixed navigation, fades, FAB, or sheets.
  - Drawable measurement canvas in `MapAreaMeasureModal` adds `.cals-map-drawable` -> `cursor: crosshair` over the map & drawn polygon, `cursor: grab` / `grabbing` on draggable numbered `.cals-map-vertex` pins and during map panning.
- **Clean Onboarding, Contextual Settings & Trust Pages:**
  - Fresh installs start on a clean blank real farm (`isDemo: false`) and auto-launch the 6-step `FirstVisitTutorialModal` walkthrough (replayable from `?`, `/tutorial`, `/settings`, or the empty Dashboard HUD). Demo Farm (`3 แปลงสุพรรณบุรี`) is optional in `/settings`.
  - `/settings` renders `"บันทึกการตั้งค่า"` + `"ยกเลิก"` inline exclusively under the edited (or most-recently-edited) profile input/select, and links to `/tutorial` (6-step checklist + 8 chapters) and `/legal` (local-first PDPA privacy policy & disclaimers).
