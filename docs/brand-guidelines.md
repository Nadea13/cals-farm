# Brand Guidelines: Cals Farm (`cals farm.`)

**Version:** 2.1 (Logo-Free Typographic Signature & Precision AgriTech UI)  
**Positioning:** Precision Thai AgriTech & Farm Costing OS (`composed, agronomic, precision-telemetric`)

---

## 1. Pure Typographic Signature (`cals farm.`)

**Cals Farm** intentionally uses **zero graphic icon or pictorial logo**. The brand mark is a pure architectural wordmark rendered by [`CalsFarmWordmark`](../src/components/ui/CalsFarmWordmark.tsx) in `Syne`, letting the crisp negative-tracked letterforms and single avocado-lime terminal dot serve as the entire signature across UI, export cards, and print.

### Anatomy
- **`cals`** — `Syne` ExtraBold (`800`), lowercase, `-0.045em` letter-spacing, primary ink (`var(--text-primary)`).
- **`farm`** — `Syne` SemiBold (`600`), lowercase, `0.16em` left margin, `-0.03em` letter-spacing, secondary ink (`var(--text-secondary)`).
- **`.` (Signature Dot)** — `Syne` ExtraBold (`800`), accent color (`var(--accent)` — `#D4F379` in Dark Mode, `#4D7A22` in Light Mode).

### Variants & Sizes
| Context | Component Call | Accent Color |
| :--- | :--- | :--- |
| Top Navigation Bar (`TopCommandBar`) | `<CalsFarmWordmark size="lg" />` | `#D4F379` (Dark) / `#4D7A22` (Light) |
| Mobile More Drawer (`MobileBottomNav`) | `<CalsFarmWordmark size="sm" />` | `#D4F379` (Dark) / `#4D7A22` (Light) |
| LINE Summary Export Card (Warm Paper) | `<CalsFarmWordmark size="sm" variant="paper" />` | `#4B6E2E` on `#F7F6F2` |
| BAAC A4 Formal Print Header (`BaacPrintReport`) | `<CalsFarmWordmark size="sm" variant="print" />` | `#3E651A` on `#FFFFFF` |

### PWA App Icon Monogram
- When a square icon container is required by OS/PWA launchers (`public/icons/icon-192.svg`, `public/icons/icon-512.svg`), use the **typographic monogram `cf.`** set in `#F2F5F0` + `#D4F379` dot on Obsidian-Forest `#090C0A` with a 1px/2px `rgba(235, 242, 232, 0.14)` hairline perimeter.

---

## 2. Typography Stack (`src/app/layout.tsx` & `src/app/globals.css`)

| Role | Font Family | CSS Variable / Utility | Weights |
| :--- | :--- | :--- | :--- |
| **Brand Signature Wordmark** | `Syne` | `--font-brand` / `.brand-signature` | `500`, `600`, `700`, `800` |
| **KPI Figures & Headings** | `Plus Jakarta Sans` | `--font-jakarta` / `.font-display-num` | `500`, `600`, `700` |
| **Thai UI & Field Copy** | `IBM Plex Sans Thai` | `--font-plex-thai` (`body` primary) | `400`, `500`, `600` |
| **Ledger Numbers & Dates** | `IBM Plex Mono` | `--font-plex-mono` / `.font-mono-num` | `400`, `500` (`tabular-nums`) |

---

## 3. Color Palette & Contrast

### Dark Mode (`html[data-theme="dark"]` — Signature Default)
- **Canvas:** `#090C0A` | **Card:** `#131714` | **Raised:** `#1B211C` | **Input:** `#0B0F0C`
- **Primary Ink:** `#F2F5F0` | **Secondary Ink:** `#9CA79C` | **Muted Ink:** `#6E796F`
- **Accent:** `#D4F379` (Luminous light-avocado lime, text-on-accent `#0D120B`)

### Light Mode (`:root` — Crisp Precision Daylight)
- **Canvas:** `#F5F7F2` | **Card:** `#FFFFFF` | **Raised:** `#EAF0E5` | **Input:** `#EFF4EA`
- **Primary Ink:** `#111611` | **Secondary Ink:** `#4D594D` | **Muted Ink:** `#707D70`
- **Accent:** `#4D7A22` (Ripe avocado green, text-on-accent `#FFFFFF`)

> **Theme Switching:** Users switch cleanly between `โหมดมืด` (Obsidian Forest) and `โหมดสว่าง` (Precision Daylight) inside `/settings`, persisted across sessions via `cals-farm-theme` + `farmProfile.themeMode`.

---

## 4. Brand Usage & Geometry Rules (Do & Don't)

### Do
- Keep `cals farm.` lowercase inside UI wordmark contexts so `Syne`'s wide counters stay balanced and unmistakable.
- Preserve clearspace around the wordmark equal to at least half the cap height of `c`.
- Keep all interactive buttons as full pills (`rounded-full`) and all icon-only buttons as true circles (`h-9 w-9` or `h-10 w-10`, `p-0 rounded-full`).
- Keep card headings clean, direct, and free of redundant parenthetical suffixes (e.g., `คู่มือการใช้งาน`, `โหมดการแสดงผล`, `ส่งออกรายงาน`, `ฟาร์มตัวอย่าง`, `สำรองและกู้คืนข้อมูล`).

### Don't
- **Never re-introduce pictorial/fruit icons, leaf badges, or boxed logo frames** beside `cals farm.`.
- Never apply neon drop-shadows, gradient fills, or glow effects to the wordmark or UI pills.
- Never place low-contrast lime `#D4F379` text on white/light surfaces — always switch to `variant="paper"` or `variant="print"` on bright paper/print cards.

---

## 5. Voice & Tone (ภาษาไทยเกษตรยุคใหม่)
- **สุภาพ กระชับ ชัดเจน:** ใช้คำศัพท์ที่เกษตรกรไทยคุ้นเคย (`ไร่-งาน-ตร.ว.`, `พ.ศ.`, `กิโลกรัม`, `ธ.ก.ส.`, `จุดคุ้มทุน`, ปุ่มลัด **`+ จด`** / `จดรายจ่าย`) คู่กับการจัดวางข้อมูลแบบแม่นยำไม่รกตา
- **Zero-login transparency:** สื่อสารอย่างตรงไปตรงมาว่าข้อมูลฟาร์มเก็บในเครื่องผู้ใช้ 100% (`Local-First / Offline-First`) ไม่ใช้คุกกี้ติดตามโฆษณา และชี้แจงข้อจำกัดการคำนวณอย่างชัดเจนในหน้า `/legal`
- **Zero-jargon metrics:** ตัวเลขการเงินทุกตัวต้องแสดงหน่วยชัด (`บ.`, `บ./กก.`, `บ./ไร่`) และส่งต่อผ่าน LINE หรือพิมพ์ยื่นเอกสารได้ทันที
