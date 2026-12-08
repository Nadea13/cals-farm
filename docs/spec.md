# Technical Specification: Cals Farm (`cals farm.`)
**Precision AgriTech & Farm Costing OS สำหรับเกษตรกรไทย**

- **สถานะเอกสาร:** Implemented (V2.0 — Production Ready)
- **วันที่อัปเดต:** 8 ธันวาคม พ.ศ. 2569 (2026-12-08)
- **Workspace:** `d:\Work\cals-farm`
- **Design System & Brand:** [`design-system/cals-farm/MASTER.md`](../design-system/cals-farm/MASTER.md) · [`docs/brand-guidelines.md`](./brand-guidelines.md)

---

## 1. Overview & Goals (ภาพรวมและเป้าหมาย)

### 1.1 วิสัยทัศน์และแบรนด์
**Cals Farm (`cals farm.`)** คือเว็บแอปพลิเคชันแบบ **Local-First PWA (Progressive Web App)** ที่ออกแบบมาเฉพาะสำหรับบริบทการทำงานของเกษตรกรไทย เพื่อให้เจ้าของสวน/ไร่/นาสามารถวาดกรอบแปลงบนแผนที่ดาวเทียม จดบันทึกค่าใช้จ่าย คำนวณจุดคุ้มทุน จัดการสต็อกปุ๋ย-ยา ค่าแรงคนงาน บัญชีเงินเชื่อร้านเกษตร/ธ.ก.ส. ปฏิทินรอบปลูก จำลองผลกำไร และออกรายงานได้ในที่เดียว โดยใช้งานกลางไร่ที่สัญญาณอินเทอร์เน็ตอ่อนหรือออฟไลน์ได้ทันที **ไม่ต้องสมัครสมาชิกหรือล็อกอิน**

### 1.2 กลุ่มผู้ใช้งานหลัก (Target Persona)
- **เกษตรกรรายย่อย–ขนาดกลาง (1–10 แปลง):** เจ้าของสวน/ไร่/นาที่ลงมือทำเอง หรือมีคนในครอบครัวช่วยดูแลและช่วยจดบันทึก
- **บริบทหน้างาน:** ใช้งานผ่านมือถือเป็นหลักด้วยระบบนำทางแบบ Floating Dock และปุ่มทรง Pill (`rounded-full`) แตะง่าย ใช้ระบบปี **พ.ศ.** และหน่วยวัดไทย (`ไร่-งาน-ตร.ว.`, `กิโลกรัม`, `ตัน`, `เกวียน`) และเปิดดูภาพรวม/แผนที่ดาวเทียมหรือพิมพ์เอกสารยื่น ธ.ก.ส. บนคอมพิวเตอร์

### 1.3 ขอบเขตการทำงาน (Scope)
- **Core Scope:** **เกษตรผสมผสาน + พืชไร่ / นาข้าว / สวนผลไม้-ไม้ยืนต้น** (เช่น ข้าว, มันสำปะหลัง, อ้อย, ข้าวโพด, ทุเรียน, ยางพารา, ปาล์มน้ำมัน, ผักสวนครัว)
- **Extensible Architecture:** โครงสร้างข้อมูลแปลงและรอบผลิตออกแบบฟิลด์ `enterpriseType` (`'annual_crop' | 'perennial' | 'mixed' | 'livestock' | 'aquaculture'`) เพื่อรองรับการขยายไปสู่ **ปศุสัตว์** และ **ประมง** ในเวอร์ชันถัดไปโดยไม่ต้องรื้อ Schema หลัก

### 1.4 หลักการออกแบบสำคัญ (Core Design Principles)
1. **Local-First & Zero-Login:** ข้อมูลทั้งหมดเก็บในเครื่องด้วย IndexedDB (Dexie.js) เข้าใช้งานได้ทันทีโดยไม่ต้อง Login พร้อม Repository metadata (`syncStatus`, `updatedAt`, `deletedAt`) รองรับการต่อยอด Cloud Sync ในอนาคต และไม่มีคุกกี้ติดตามพฤติกรรม/โฆษณา
2. **Clean Start First Visit + Interactive Tutorial:** เมื่อเปิดแอปครั้งแรก ระบบจะเริ่มเป็น **ฟาร์มเปล่าจริง (`isDemo: false`)** พร้อมเปิดหน้าต่างทัวร์แนะนำการใช้งาน **6 ขั้นตอน (`FirstVisitTutorialModal`)** อัตโนมัติ และมีหน้าคู่มือฉบับละเอียด (`/tutorial`) สำหรับศึกษาทีละขั้น
3. **Optional Demo Farm (ตัวเลือกเสริมในตั้งค่า):** สามารถเปิดใช้ **ฟาร์มตัวอย่าง 3 แปลงสุพรรณบุรี** (พร้อมพิกัดขอบแปลงดาวเทียม `boundaryPoints`, รอบปลูก, สต็อก, ค่าแรง, บัญชี และหนี้ ธ.ก.ส.) ได้จากหน้า `/settings` (`cals-farm-demo-opt-in`) และสลับกลับฟาร์มจริงได้ตลอด
4. **แยก "กระแสเงินสด/หนี้สิน" ออกจาก "ต้นทุนแปลงจริง":** ป้องกันการนับต้นทุนซ้ำซ้อน (Double-Counting) เมื่อซื้อปุ๋ยเข้าคลังด้วยเงินเชื่อร้านเกษตร เบิกปุ๋ยจากสต็อก จ่ายเงินเบิกล่วงหน้าคนงาน หรือชำระคืนหนี้ ธ.ก.ส.
5. **Precision AgriTech Dual-Theme UX:**
   - **Dark Mode (Obsidian Forest — ค่าเริ่มต้น):** `#090C0A` / `#131714` / `#1B211C` คู่สีเน้น Avocado-Lime `#D4F379` และตัวหนังสือ `#F2F5F0`
   - **Light Mode (Precision Daylight):** `#F5F7F2` / `#FFFFFF` / `#EAF0E5` คู่สีเน้น `#4D7A22` และตัวหนังสือ `#111611`
   - ใช้ปุ่ม Pill (`rounded-full`) ปุ่มไอคอนทรงกลมแท้ เฟดหัว-ท้ายจอสมมาตร Top-down Full-width Sheet Modals (`TopSheetContext`) และระยะห่างสม่ำเสมอ `16px` (`p-4`/`gap-4`) บนมือถือและ `24px` (`sm:p-6`/`sm:gap-6`) บนจอใหญ่

---

## 2. Architecture & System Design (สถาปัตยกรรมระบบ)

### 2.1 Tech Stack
| เลเยอร์ | เทคโนโลยีที่เลือกใช้ | เหตุผล |
| :--- | :--- | :--- |
| **Framework** | Next.js 16 (App Router) + React 19 + TypeScript | Static prerender 15 หน้า + dynamic plot detail, Routing ชัดเจน, แยก `NEXT_DIST_DIR` ได้ |
| **Styling & UI** | Tailwind CSS v4 + Lucide Icons + Custom Fonts (`Syne`, `Plus Jakarta Sans`, `IBM Plex Sans Thai`, `IBM Plex Mono`) | Dual-theme tokens ใน `@theme` / CSS variables, ปุ่ม Pill/Circle, Top-down Sheet Animations |
| **Satellite Mapping** | Leaflet (Dynamic Client Import) + Esri World Imagery + OpenStreetMap + Nominatim Geocoder | แสดงภาพดาวเทียมจริงและกรอบแปลง `plot.boundaryPoints` หน้าแรก พร้อมวัดพื้นที่แบบ Geodesic |
| **Local Database** | Dexie.js (IndexedDB) + `dexie-react-hooks` | เก็บข้อมูลออฟไลน์ 16 ตาราง Reactive อัปเดต UI ทันที (`useSafeLiveQuery`) |
| **PWA & Offline** | Web App Manifest (`cf.` monogram) + Network-first Service Worker (`public/sw.js`) | ติดตั้งลงหน้าจอมือถือได้ แคช App Shell ทั้ง 16 เส้นทางแม้ออฟไลน์ |
| **Charts** | Recharts | กราฟสัดส่วนต้นทุน-รายได้ และกราฟจำลอง What-if Sensitivity |
| **Export & Share** | `write-excel-file`, `html-to-image`, `@media print`, Web Share API | ส่งออก Excel/CSV, สร้างภาพการ์ดสรุป PNG ส่ง LINE, พิมพ์ใบสรุป A4 ยื่น ธ.ก.ส. |
| **External APIs (Optional)** | Open-Meteo API + Browser Web Speech API (`th-TH`) | พยากรณ์อากาศ 7 วันฟรีไม่ใช้ API Key (มี Cache ออฟไลน์) + พิมพ์ด้วยเสียงภาษาไทย |
| **Testing** | Vitest + `fake-indexeddb` + `tsc` | ทดสอบ Unit test สูตรคำนวณเกษตร/พื้นที่/บัญชี และ Integration test ของ Dexie |

### 2.2 System Architecture Diagram

```mermaid
flowchart TD
    UI["UI Layer (TopCommandBar, TopSheetContext Sheets, MobileBottomNav, FilterPillTabs, Quick-Entry FAB '+ จด')"]

    subgraph Visuals["Satellite Maps & Interactive Guides"]
        M1["FarmSatelliteCanvas (Dashboard Leaflet Satellite + Real Plot Polygons)"]
        M2["MapAreaMeasureModal (Crosshair Pin Drawing & Drag Editing)"]
        M3["FirstVisitTutorialModal (6-Step Walkthrough) & /tutorial & /legal"]
    end

    subgraph Engines["Pure Domain Engines (src/domain)"]
        E1["Area, Geodesic Polygon & Thai BE Date Engine (area.ts, geoArea.ts, thaiDate.ts)"]
        E2["Cost, Overhead Allocation & Breakeven Engine (costing.ts, money.ts)"]
        E3["Weighted-Average Inventory Costing Engine (inventoryCosting.ts)"]
        E4["Labor Wage, Debt & Harvest Sale Math (laborMath.ts, debtMath.ts, harvestMath.ts)"]
        E5["Thai Farm Calculator Engine (calculators.ts: 6 Tools)"]
        E6["What-if Simulator & Spray/Weather Advisory Engine (whatIf.ts, weatherAdvisory.ts)"]
    end

    Repo["Sync-Ready Repository Layer (src/db/repositories - syncStatus, updatedAt, deletedAt)"]

    subgraph LocalDB["Local-First Storage (CalsFarmDB — 16 Tables via Dexie.js)"]
        DB1["Farm Profile, Plots (boundaryPoints), Cycles, Ledger, Debts, Labor, Inventory, Sales, Calendar"]
        DB2["Compressed Blob Attachments (Receipts & Plot Photos)"]
        DB3["Weather Cache & Quick Presets"]
    end

    subgraph Integrations["External & Export Integrations"]
        X1["Esri World Imagery / OSM / Nominatim (Satellite Tiles & Place Search)"]
        X2["Open-Meteo Weather API (7-Day Forecast + Cache Fallback)"]
        X3["LINE Summary Card (html-to-image PNG), Excel/CSV Export & BAAC A4 Print"]
        X4["Full JSON Backup / Restore + Web Speech API (th-TH)"]
    end

    UI --> Visuals
    UI --> Engines
    UI --> Repo
    Visuals --> Engines
    Visuals --> Repo
    Engines --> Repo
    Repo --> LocalDB
    UI --> Integrations
    Visuals --> X1
    X2 --> DB3
```

### 2.3 โครงสร้างโฟลเดอร์โปรเจกต์ (Next.js App Router — 16 Routes)

```text
d:\Work\cals-farm\
├── design-system/
│   └── cals-farm/
│       └── MASTER.md                 # Design System Tokens, Button/Spacing/Overlay Rules
├── docs/
│   ├── brand-guidelines.md           # Logo-Free Typographic Identity (`cals farm.`)
│   ├── spec.md                       # Technical Specification (V2)
│   └── tickets.md                    # Implementation Tickets (Phase 1–4)
├── public/
│   ├── manifest.json                 # PWA Manifest (cf. monogram icons)
│   ├── sw.js                         # Network-first Service Worker (Pre-cache 16 Routes)
│   └── icons/
├── src/
│   ├── app/                          # Next.js App Router Pages
│   │   ├── layout.tsx                # Root Layout, Fonts (Syne, Plus Jakarta, IBM Plex), Theme Init Script
│   │   ├── globals.css               # Dual-Theme CSS Variables, Pill/Circle Layers, Leaflet & Sheet Animations
│   │   ├── page.tsx                  # `/` Dashboard ภาพรวมฟาร์ม + Satellite Hero + KPIs + Charts
│   │   ├── plots/page.tsx            # `/plots` รายการแปลงเพาะปลูก + เพิ่ม/แก้แปลง + วัดพื้นที่ดาวเทียม
│   │   ├── plots/[id]/page.tsx       # `/plots/[id]` รายละเอียดแปลง & จัดการรอบปลูก
│   │   ├── ledger/page.tsx           # `/ledger` สมุดบัญชี 4 แท็บ (FilterPillTabs) + หนี้สิน/ธ.ก.ส.
│   │   ├── calculators/page.tsx      # `/calculators` ศูนย์เครื่องคำนวณเกษตรไทย 6 สูตร (FilterPillTabs)
│   │   ├── inventory/page.tsx        # `/inventory` คลังสต็อกปุ๋ย-ยา และการเบิกใช้
│   │   ├── labor/page.tsx            # `/labor` คนงาน ค่าแรง เบิกล่วงหน้า เคลียร์ยอด
│   │   ├── harvest/page.tsx          # `/harvest` บันทึกขายผลผลิต & แบ่งผลประโยชน์
│   │   ├── calendar/page.tsx         # `/calendar` ปฏิทินรอบปลูก (พ.ศ.) & บันทึกกิจกรรม
│   │   ├── simulator/page.tsx        # `/simulator` What-if Simulator, พยากรณ์อากาศ 7 วัน, ราคาล้ง
│   │   ├── tutorial/page.tsx         # `/tutorial` คู่มือการใช้งานแบบละเอียด (Checklist 6 ขั้น + 8 บท)
│   │   ├── legal/page.tsx            # `/legal` นโยบายความเป็นส่วนตัว (PDPA) & ข้อกำหนดการใช้งาน
│   │   ├── reports/print/page.tsx    # `/reports/print` หน้าจัดพิมพ์สรุปรายงาน A4 / Save PDF ยื่น ธ.ก.ส.
│   │   └── settings/page.tsx         # `/settings` ตั้งค่าฟาร์ม (Inline Save), ธีม, ฟาร์มตัวอย่าง, สำรอง JSON
│   ├── domain/                       # Pure TypeScript Business Logic (ไม่มี Side-effect, Vitest Verified)
│   │   ├── area.ts                   # แปลงหน่วย ไร่-งาน-ตร.ว. <-> areaSqWah (1 ไร่ = 400 ตร.ว.)
│   │   ├── geoArea.ts                # คำนวณพื้นที่ Geodesic ตร.ม./ตร.ว., เส้นรอบรูป และ Center จาก GeoPoint[]
│   │   ├── thaiDate.ts               # จัดรูปแบบวันที่ พ.ศ., ไตรมาส/ฤดูกาลไทย
│   │   ├── money.ts                  # คำนวณสตางค์/ทศนิยม ป้องกัน floating-point error
│   │   ├── costing.ts                # คำนวณต้นทุนแปลง, ปันส่วน Overhead, จุดคุ้มทุน
│   │   ├── inventoryCosting.ts       # Weighted Moving Average & กฎป้องกันนับซ้ำ
│   │   ├── laborMath.ts              # คำนวณค่าแรง & หักเงินเบิกล่วงหน้า
│   │   ├── debtMath.ts               # คำนวณดอกเบี้ยหนี้สิน & แจ้งเตือนครบกำหนด
│   │   ├── harvestMath.ts            # หักความชื้น/สิ่งเจือปน, ค่าขนส่ง, ส่วนแบ่งเจ้าของที่
│   │   ├── calculators.ts            # สูตรคำนวณผสมปุ๋ย NPK, ยาพ่น, ระยะปลูก, ค่าเหมา, จุดคุ้มทุน
│   │   ├── whatIf.ts                 # จำลองราคาขาย/ผลผลิต/ต้นทุน & Safety Margin
│   │   ├── weatherAdvisory.ts        # เกณฑ์ลม-ฝนสำหรับฉีดพ่นยาและเก็บเกี่ยว
│   │   ├── cropTemplates.ts          # เทมเพลตกิจกรรมพืชไทย
│   │   └── thaiCropBenchmarks.ts     # พิกัดจังหวัดไทยและเกณฑ์พืชมาตรฐาน
│   ├── db/                           # Dexie Schema (`CalsFarmDB`), Backup & Demo/Clean Init
│   │   ├── schema.ts                 # `CalsFarmDB` (Dexie 16 Tables)
│   │   ├── types.ts                  # Entity Interfaces (รวม `GeoPoint` `boundaryPoints` และ `themeMode`)
│   │   ├── seedDemo.ts               # Clean Empty Init + Optional Demo Farm (`DEMO_PLOT_BOUNDARIES`)
│   │   ├── backup.ts                 # Export/Import JSON พร้อมตรวจ Schema Version
│   │   └── repositories/             # Base hooks (`useSafeLiveQuery`) & `touchMeta`/`createMeta`
│   ├── features/                     # Feature Modules (`dashboard`, `plots`, `ledger`, `calculators`, `inventory`, `labor`, `harvest`, `calendar`, `simulator`, `debts`, `tutorial`, `legal`)
│   ├── components/
│   │   ├── layout/                   # `AppShell`, `TopCommandBar`, `TopSheetContext`, `BottomViewportFade`, `MobileBottomNav`, `PwaRegistrar`
│   │   ├── ui/                       # `CalsFarmWordmark`, `Modal`, `FilterPillTabs`, `PrecisionField`, `PrecisionSelect`, `ThaiAreaInput`, `ThaiDateInput`, `ThaiVoiceInputButton`, `PhotoAttachmentPicker`, `ThemeToggle`, `DemoBanner`
│   │   └── share/                    # `LineSummaryCardModal`, `BaacPrintReport`
│   └── lib/                          # `exportExcel.ts`, `imageCompress.ts`, `lineShare.ts`, `openMeteo.ts`
└── vitest.config.ts
```

---

## 3. Data Models & IndexedDB Schema (โครงสร้างฐานข้อมูล Dexie — `CalsFarmDB`)

### 3.1 Sync-Ready Base Metadata
ทุกตารางหลัก (ยกเว้น `weatherCache` ที่เป็นข้อมูลชั่วคราว) จะสืบทอดฟิลด์มาตรฐานเพื่อรองรับการซิงค์ขึ้น Cloud ในอนาคต:

```typescript
export type SyncStatus = 'local_only' | 'pending_sync' | 'synced';

export interface BaseEntity {
  id: string;                // UUID
  createdAt: string;         // ISO 8601
  updatedAt: string;         // ISO 8601
  deletedAt?: string | null; // Soft delete เพื่อไม่ให้ประวัติบัญชีพัง
  syncStatus: SyncStatus;
}
```

### 3.2 นิยามตารางทั้งหมด 16 ตาราง (Dexie Schema)

#### 1) `farmProfile`
เก็บข้อมูลฟาร์มและตั้งค่าผู้ใช้
```typescript
export interface FarmProfile extends BaseEntity {
  farmName: string;
  ownerName: string;
  province: string;
  district?: string;
  latitude: number;
  longitude: number;
  isDemo: boolean;
  largeTextMode: boolean;    // legacy compatibility flag (kept false in V2 UI)
  themeMode?: 'light' | 'dark';
  calendarMode: 'BE' | 'CE'; // ค่าเริ่มต้น 'BE' (พ.ศ.)
  overheadAllocationMethod: 'area' | 'equal' | 'none'; // ค่าเริ่มต้น 'area'
  defaultLaborDailyRate: number;
}
```

#### 2) `plots`
ข้อมูลแปลงเพาะปลูก โดยเก็บขนาดพื้นที่เป็น **จำนวนเต็มตารางวา (`areaSqWah`)** และรองรับ **พิกัดขอบแปลงดาวเทียม (`boundaryPoints`)**
```typescript
export type EnterpriseType = 'annual_crop' | 'perennial' | 'mixed' | 'livestock' | 'aquaculture';
export type LandOwnership = 'owned' | 'rented' | 'shared_profit';

export interface Plot extends BaseEntity {
  name: string;                    // เช่น "แปลงนาลุ่ม", "สวนทุเรียนหลังบ้าน"
  enterpriseType: EnterpriseType;
  areaSqWah: number;               // เก็บเป็นจำนวนเต็ม ตร.ว. เช่น 10 ไร่ = 4000
  boundaryPoints?: GeoPoint[];     // พิกัดมุมแปลงจริงสำหรับวาดกรอบบนแผนที่ดาวเทียม
  ownership: LandOwnership;
  annualRentBaht?: number;         // กรณีเช่าที่
  soilType?: string;
  waterSource?: string;
  notes?: string;
  isActive: boolean;
}
```

#### 3) `cycles`
รองรับทั้ง **รอบปลูก (พืชล้มลุก/นา/ไร่)** และ **รุ่นเก็บเกี่ยว/รายปี (ไม้ผล/ยาง/ปาล์ม)** ในตารางเดียว
```typescript
export type CycleKind = 'crop_cycle' | 'perennial_season';
export type CycleStatus = 'planning' | 'active' | 'harvesting' | 'closed';

export interface ProfitShareRule {
  enabled: boolean;
  landownerPercent: number;  // เช่น 30%
  farmerPercent: number;     // เช่น 70%
  shareBasis: 'gross_revenue' | 'net_after_direct_cost';
  partnerName?: string;
}

export interface Cycle extends BaseEntity {
  plotId: string;
  name: string;                    // เช่น "ข้าวหอมมะลิ นาปี 69", "ทุเรียนหมอนทอง รุ่นปี 69"
  cropCategory: 'rice' | 'field_crop' | 'orchard' | 'vegetable' | 'rubber_palm' | 'other';
  cropName: string;
  cycleKind: CycleKind;
  isEstablishmentPhase: boolean;   // true = ช่วงปลูกสร้าง/ไม้เล็กยังไม่ให้ผล (เช่น ทุเรียนปีที่ 1-3)
  startDate: string;               // YYYY-MM-DD (ค.ศ. ภายในระบบ แสดงผลเป็น พ.ศ.)
  expectedEndDate?: string;
  actualEndDate?: string;
  targetYieldKg: number;
  targetPricePerKg: number;
  status: CycleStatus;
  profitShareRule?: ProfitShareRule;
  notes?: string;
}
```

#### 4) `inventoryItems`
คลังปุ๋ย ยา เมล็ดพันธุ์ และวัสดุเกษตร คำนวณต้นทุนเฉลี่ยถ่วงน้ำหนัก (`avgUnitCost`)
```typescript
export type InventoryCategory = 'fertilizer' | 'chemical' | 'seed' | 'fuel_oil' | 'packaging' | 'other';

export interface InventoryItem extends BaseEntity {
  name: string;
  category: InventoryCategory;
  baseUnit: 'kg' | 'liter' | 'gram' | 'ml' | 'sack' | 'bottle' | 'unit';
  packSizeLabel?: string;
  packSizeInBaseUnit: number;
  currentQty: number;
  avgUnitCost: number;
  reorderLevel: number;
  npkFormula?: string;
}
```

#### 5) `inventoryMovements`
ประวัติการรับเข้า-เบิกออก-ปรับยอดสต็อก
```typescript
export type MovementType = 'purchase' | 'usage' | 'adjustment';

export interface InventoryMovement extends BaseEntity {
  itemId: string;
  type: MovementType;
  date: string;
  qtyDelta: number;
  unitCost: number;
  totalCost: number;
  plotId?: string | null;
  cycleId?: string | null;
  transactionId?: string | null;
  supplierDebtId?: string | null;
  activityId?: string | null;
  notes?: string;
}
```

#### 6) `transactions`
สมุดบัญชีกลางที่แยก **กระแสเงินสด (Cashflow)** และ **ต้นทุนแปลง (Plot Cost)** ชัดเจน
```typescript
export type TransactionType = 'expense' | 'income';
export type LedgerScope = 'plot_direct' | 'farm_overhead' | 'inventory_purchase' | 'debt_repayment' | 'labor_advance';
export type PaymentMethod = 'cash' | 'transfer' | 'credit_shop' | 'baac_credit' | 'stock_issue';
export type CostCategory =
  | 'seed_seedling' | 'fertilizer' | 'pesticide_herbicide' | 'fuel_energy'
  | 'labor_wage' | 'contractor_service' | 'water_electricity' | 'land_rent'
  | 'equipment_repair' | 'transport_broker' | 'interest_fee' | 'harvest_sale' | 'other';

export interface Transaction extends BaseEntity {
  date: string;
  type: TransactionType;
  ledgerScope: LedgerScope;
  category: CostCategory;
  title: string;
  amount: number;
  plotId?: string | null;
  cycleId?: string | null;
  paymentMethod: PaymentMethod;
  affectsCashflow: boolean;
  affectsPlotCost: boolean;
  debtId?: string | null;
  inventoryMovementId?: string | null;
  laborLogId?: string | null;
  harvestSaleId?: string | null;
  attachmentIds: string[];
  notes?: string;
}
```

#### 7) `debts` & `debtPayments`
บัญชีเงินเชื่อร้านปุ๋ยยา, สินเชื่อ ธ.ก.ส., สหกรณ์ หรือเงินยืมทุน และประวัติการชำระหนี้ (แยกเงินต้น-ดอกเบี้ย)
```typescript
export type DebtType = 'ag_shop_credit' | 'baac_loan' | 'cooperative' | 'personal_credit';
export type DebtStatus = 'open' | 'partial' | 'paid';

export interface Debt extends BaseEntity {
  creditorName: string;
  debtType: DebtType;
  title: string;
  principalAmount: number;
  remainingPrincipal: number;
  annualInterestRate: number;
  startDate: string;
  dueDate?: string | null;
  dueAfterCycleId?: string | null;
  status: DebtStatus;
  notes?: string;
}

export interface DebtPayment extends BaseEntity {
  debtId: string;
  date: string;
  principalPaid: number;
  interestPaid: number;
  totalPaid: number;
  paymentMethod: 'cash' | 'transfer';
  transactionId: string;
  notes?: string;
}
```

#### 9) `workers` & `laborLogs`
ทะเบียนคนงาน / ผู้รับเหมา และบันทึกค่าแรงรายวัน ค่าเหมา เบิกล่วงหน้า และจ่ายปิดยอด
```typescript
export interface Worker extends BaseEntity {
  name: string;
  nickname?: string;
  phone?: string;
  defaultWageType: 'daily' | 'contract_rai' | 'contract_piece';
  defaultRate: number;
  currentAdvanceBalance: number;
  isActive: boolean;
}

export type LaborLogType = 'daily' | 'contract_rai' | 'contract_piece' | 'advance' | 'settlement';

export interface LaborLog extends BaseEntity {
  workerId: string;
  date: string;
  logType: LaborLogType;
  plotId?: string | null;
  cycleId?: string | null;
  workDescription: string;
  quantity: number;
  rate: number;
  grossWage: number;
  advanceDeducted: number;
  netPaid: number;
  paymentStatus: 'unpaid' | 'paid';
  transactionId?: string | null;
}
```

#### 11) `harvestSales`, `activities`, `marketPriceLogs`, `attachments`, `quickPresets`, `weatherCache`
รองรับการบันทึกขายผลผลิต (หักความชื้น/สิ่งเจือปน/ขนส่ง/ส่วนแบ่ง), กิจกรรมปฏิทิน พ.ศ., บันทึกราคาล้ง, รูปภาพบีบอัด Blob, ปุ่มลัดรายการประจำ และแคชพยากรณ์อากาศ 7 วัน

#### Dexie Indexes Definition
```typescript
this.version(1).stores({
  farmProfile: 'id, updatedAt',
  plots: 'id, enterpriseType, isActive, deletedAt',
  cycles: 'id, plotId, cycleKind, status, startDate, deletedAt',
  inventoryItems: 'id, category, name, deletedAt',
  inventoryMovements: 'id, itemId, type, date, plotId, cycleId, deletedAt',
  transactions: 'id, date, type, ledgerScope, category, plotId, cycleId, paymentMethod, affectsCashflow, affectsPlotCost, deletedAt',
  debts: 'id, debtType, status, dueDate, dueAfterCycleId, deletedAt',
  debtPayments: 'id, debtId, date, deletedAt',
  workers: 'id, isActive, deletedAt',
  laborLogs: 'id, workerId, date, logType, plotId, cycleId, paymentStatus, deletedAt',
  harvestSales: 'id, date, plotId, cycleId, deletedAt',
  activities: 'id, plotId, cycleId, plannedDate, status, activityType, deletedAt',
  marketPriceLogs: 'id, cropName, recordedDate, deletedAt',
  attachments: 'id, createdAt, deletedAt',
  quickPresets: 'id, category, deletedAt',
  weatherCache: 'id, fetchedAt'
});
```

### 3.3 กฎป้องกันการนับต้นทุนซ้ำซ้อน (Double-Counting Prevention Rules)
| เหตุการณ์หน้างาน | วิธีจ่าย/บันทึก | `affectsCashflow` | `affectsPlotCost` | ผลกระทบต่อสต็อก / หนี้สิน |
| :--- | :--- | :---: | :---: | :--- |
| **1. ซื้อปุ๋ย/ยาเข้าคลังสต็อก (เงินสด/โอน)** | `inventory_purchase` + `cash`/`transfer` | ✅ `true` | ❌ `false` | เพิ่ม `currentQty`, คำนวณ `avgUnitCost` ใหม่ |
| **2. ซื้อปุ๋ย/ยาเข้าคลังสต็อก (เซ็นเงินเชื่อร้าน)** | `inventory_purchase` + `credit_shop` | ❌ `false` | ❌ `false` | เพิ่ม `currentQty` + สร้าง/เพิ่มยอดหนี้ใน `debts` |
| **3. เบิกปุ๋ย/ยาจากคลังไปใส่แปลง** | `plot_direct` + `stock_issue` | ❌ `false` | ✅ `true` (มูลค่า = `qty * avgUnitCost`) | ลด `currentQty` (สร้าง `inventoryMovements` type `usage`) |
| **4. ซื้อใช้ตรงเข้าแปลงเลย (เงินสด/โอน)** | `plot_direct` + `cash`/`transfer` | ✅ `true` | ✅ `true` | ไม่ผ่านคลังสต็อก |
| **5. ซื้อใช้ตรงเข้าแปลงเลย (เซ็นเงินเชื่อร้าน)** | `plot_direct` + `credit_shop` | ❌ `false` | ✅ `true` | สร้างหนี้ใน `debts` |
| **6. จ่ายคืนเงินต้นหนี้ร้านเกษตร / ธ.ก.ส.** | `debt_repayment` + `cash`/`transfer` | ✅ `true` | ❌ `false` (เฉพาะเงินต้น) / ✅ `true` (ดอกเบี้ย) | ลด `remainingPrincipal` ใน `debts` |
| **7. จ่ายเงินเบิกล่วงหน้าคนงาน** | `labor_advance` + `cash`/`transfer` | ✅ `true` | ❌ `false` | เพิ่ม `worker.currentAdvanceBalance` |
| **8. ปิดยอดค่าแรงคนงาน (หักเบิกล่วงหน้า)** | `plot_direct` + `cash`/`transfer` | ✅ `true` (เฉพาะ `netPaid`) | ✅ `true` (เต็มจำนวน `grossWage`) | ลด `worker.currentAdvanceBalance` ตาม `advanceDeducted` |

---

## 4. Core Functional & Module Specifications

### โมดูล 1: แผนที่ดาวเทียมภาพรวม & บัญชีต้นทุน-จุดคุ้มทุน
- **Interactive Satellite Farm Command Hero (`FarmAerialMapHero` + `FarmSatelliteCanvas`):**
  - แสดงภาพถ่ายดาวเทียมจริงจาก Esri World Imagery (สลับแผนที่ถนน OpenStreetMap ได้) และวาดกรอบแปลงจริงของทุกแปลงที่มี `plot.boundaryPoints` (`>= 3` จุด) ด้วยเส้น/ฟิลล์สี Avocado-Lime `#D4F379` จุดมุม และป้ายชื่อ `.cals-plot-label`
  - คลิกกรอบแปลงหรือปุ่มโหนดเพื่อสลับแปลงและดู Selected Plot Telemetry HUD พร้อมปุ่ม **`แก้ขอบแปลง`** / **`วาดขอบแปลง`** เปิด `MapAreaMeasureModal` ได้ทันที (และแสดงการ์ดเริ่มต้นเมื่อยังเป็นฟาร์มเปล่าไม่มีแปลง)
- **Geodesic Map Area Measurement (`MapAreaMeasureModal` + `geoArea.ts`):**
  - เปิดจากฟอร์มสร้าง/แก้แปลง (`วัดจากแผนที่`) หรือหน้าภาพรวม พร้อมค้นหาชื่อตำบล/อำเภอ (Nominatim), ปักพิกัด GPS, เคอร์เซอร์ `crosshair` เมื่อชี้พื้นที่วาด (`cursor: grab/grabbing` บนหมุด `.cals-map-vertex`), ลากปรับจุดมุมได้ทันที และแปลงเป็น `areaSqWah` อัตโนมัติ
- **Overhead Allocation & Breakeven Formulas:**
  - ปันส่วน Overhead ตามสัดส่วนพื้นที่ (`area`), หารเท่า (`equal`), หรือไม่ปันส่วน (`none`)
  - $\text{BreakevenPrice} = \frac{\text{TotalCycleCost}}{\text{ExpectedOrActualYieldKg}}$, $\text{BreakevenYieldKg} = \frac{\text{TotalCycleCost}}{\text{TargetPricePerKg}}$ (ป้องกันหารด้วย 0 แสดงสถานะรอระบุเป้าหมายแทน `Infinity`/`NaN`)

### โมดูล 2: ศูนย์เครื่องมือคำนวณเกษตรไทย (`/calculators`)
ใช้แท็บกรองแนวนอนแถวเดียว `FilterPillTabs` ครบ 6 เครื่องมือพร้อมปุ่ม **"บันทึกลงรายจ่ายแปลงทันที"**:
1. ตัวแปลงพื้นที่ไทย (`ไร่-งาน-ตร.ว.` $\leftrightarrow$ `ตร.ม.` / `เฮกตาร์`)
2. คำนวณสูตรผสมแม่ปุ๋ย NPK (`46-0-0`, `18-46-0`, `0-0-60` + Filler)
3. คำนวณอัตราผสมยา/ฮอร์โมนพ่นทางใบ (16/20/200 ลิตร หรือโดรน)
4. คำนวณปริมาณเมล็ดพันธุ์ / ต้นกล้า / ระยะปลูก
5. คำนวณค่าเหมาไถ-หว่าน-พ่น-เกี่ยว
6. คำนวณจุดคุ้มทุนด่วน

### โมดูล 3: คนงานค่าแรง & เงินเชื่อร้านเกษตร / ธ.ก.ส. (`/labor`, `/ledger`)
- `/ledger` ใช้ `FilterPillTabs` แบ่ง 4 มุมมอง: `ต้นทุน & รายได้แปลง`, `กระแสเงินสดเข้า-ออก`, `ค่าใช้จ่ายส่วนกลาง`, `เงินเชื่อร้านเกษตร & ธ.ก.ส.`
- `/labor` รองรับค่าแรงรายวัน/เหมาต่อไร่/เหมาต่อชิ้น ยอดเบิกล่วงหน้า และจ่ายปิดยอดหักอัตโนมัติพร้อมสร้างสลิปส่ง LINE

### โมดูล 4–6: คลังสต็อก, ขายผลผลิต, ปฏิทิน พ.ศ. & What-if / อากาศ
- `/inventory`: ต้นทุนเฉลี่ยถ่วงน้ำหนัก (`avgUnitCost`) และแจ้งเตือนสต็อกต่ำ
- `/harvest`: ขายผลผลิตหักความชื้น/สิ่งเจือปน/ขนส่ง/นายหน้า และแบ่งผลผลิตกับเจ้าของที่
- `/calendar`: ปฏิทิน พ.ศ. + เทมเพลตกิจกรรมพืชไทย + 1-Step Completion ตัดสต็อกลงต้นทุนแปลง
- `/simulator`: What-if Slider ($\pm 50\%$) + Open-Meteo 7 วัน + คำแนะนำพ่นยา + ตารางราคาล้งใกล้บ้าน

### 4.7 ฟีเจอร์ช่วยเหลือ การนำทาง และความโปร่งใส (V2 Polish)
1. **ปุ่มจดรายจ่ายด่วน (`+ จด`) & เสียงภาษาไทย:** ปุ่มลอยมุมขวาล่าง **`+ จด`** เปิดหน้าต่าง `"จดรายจ่าย"` (`QuickEntryFabModal`) พร้อมปุ่มลัดประจำ แนบรูปใบเสร็จบีบอัด Canvas และไมโครโฟน Web Speech `th-TH`
2. **ทัวร์แนะนำการใช้งานอัตโนมัติ & คู่มือฉบับละเอียด (`/tutorial`):**
   - เข้าเว็บครั้งแรก (ฟาร์มเปล่า) เด้ง `FirstVisitTutorialModal` 6 ขั้นตอนอัตโนมัติ (จำสถานะด้วย `cals-farm-onboarding-seen`)
   - กดดูซ้ำจากไอคอน `?` บน Navbar, หน้าตั้งค่า หรือหน้าภาพรวมเปล่า และอ่านคู่มือเจาะลึก 8 บท + เช็กลิสต์ 6 ขั้นตอนใน `/tutorial`
3. **ตั้งค่าแบบบันทึกเฉพาะช่องที่แก้ไข & ฟาร์มตัวอย่าง (`/settings`):**
   - ปุ่ม `บันทึกการตั้งค่า` + `ยกเลิก` ปรากฏเฉพาะใต้ช่องที่แก้ไขหรือแก้ไขล่าสุด
   - การ์ด `ฟาร์มตัวอย่าง` แยกชัดเจนสำหรับเปิด-ปิดข้อมูลตัวอย่าง 3 แปลงสุพรรณบุรี (พร้อม Modal ยืนยันเมื่อมีข้อมูลจริงอยู่แล้ว)
   - สลับธีม `โหมดมืด` / `โหมดสว่าง`, ส่งออก `.xlsx` / `.csv` / `/reports/print`, และสำรอง/กู้คืน `.json`
4. **นโยบายความเป็นส่วนตัว (PDPA) & ข้อกำหนดการใช้งาน (`/legal`):**
   - ชี้แจงโครงสร้าง Local-First 100%, ไม่ใช้คุกกี้ติดตามโฆษณา, รายการ `localStorage` และบริการภายนอก (`Esri`, `OpenStreetMap`, `Nominatim`, `Open-Meteo`), และข้อจำกัดความรับผิดชอบสูตรเกษตร/รายงาน ธ.ก.ส.
5. **Shell, Navigation & Overlays:**
   - Fixed `TopCommandBar` (`h-[72px] sm:h-[80px] lg:h-20`), Top/Bottom gradient fades (`h-7`), `TopSheetContext` top-down full-width sheets (swap `?`+`ตั้งค่า` เป็นวงกลม `×` ใบเดียวเมื่อเปิด Modal), และ Mobile Floating Dock + `เพิ่มเติม` sheet

---

## 5. Edge Cases & Error Handling
- **Offline Weather & Maps:** พยากรณ์อากาศดึงจาก `weatherCache` เมื่อออฟไลน์; แผนที่วัดพื้นที่ยังอนุญาตให้กรอก ไร่-งาน-ตร.ว. ด้วยตนเองเสมอหากไม่มีอินเทอร์เน็ต
- **Zero/Negative Division Guardrails:** `costing.ts` และ `geoArea.ts` ป้องกันหารด้วยศูนย์ คืนค่า `null` หรือ `0` อย่างปลอดภัย
- **Soft Delete (`deletedAt`):** ป้องกันประวัติบัญชี/สต็อก/แปลงเสียหายเมื่อยกเลิกรายการ
- **Legacy Auto-Seed Migration:** `ensureSeeded` ตรวจ `cals-farm-demo-opt-in` เพื่อมิให้เซสชันเก่าที่เคยโหลดฟาร์มตัวอย่างอัตโนมัติค้างอยู่โดยไม่ได้เลือกเอง
- **JSON Schema Validation:** `backup.ts` ตรวจ `schemaVersion` ก่อนนำเข้าไฟล์ `.json`

---

## 6. Verification & Testing Strategy
1. **Unit & Integration Tests (Vitest — 14 ไฟล์ / 43 Tests):** ครอบคลุม `area`, `geoArea`, `thaiDate`, `money`, `costing`, `inventoryCosting`, `laborMath`, `debtMath`, `harvestMath`, `calculators`, `whatIf`, `weatherAdvisory`, `seedDemo` (Clean Init + Optional Demo + Reset), และ `backup` (`fake-indexeddb`)
2. **Typecheck & Static Build:** `npx tsc --noEmit` (0 errors) และ `npm run build` (16/16 routes)
3. **Browser E2E Verification (Desktop `1280x800` & Mobile `390x844`):**
   - ตรวจสอบเข้าครั้งแรกเป็นฟาร์มเปล่า + เปิดทัวร์ 6 ขั้นตอนอัตโนมัติ, แผนที่ดาวเทียม Esri + กรอบแปลงจริง, เคอร์เซอร์ `crosshair` ขณะวาดแปลง, Top-down sheet + เฟดหัว-ท้ายจอ, `FilterPillTabs` แถวเดียว, Inline save บน `/settings`, การ์ด/หน้า `/tutorial` และ `/legal` โดยไม่มี overflow หรือ console error
