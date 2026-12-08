# Implementation Tickets: Cals Farm (`cals farm.`)

เอกสารนี้สรุปรายการงานพัฒนาจาก [`spec.md`](./spec.md) และ [`design-system/cals-farm/MASTER.md`](../design-system/cals-farm/MASTER.md) แบ่งเป็น **4 เฟส (23 Tickets)** โดยทุก Ticket ดำเนินการครบถ้วน ผ่านการทดสอบและตรวจสอบบนเบราว์เซอร์จริงแล้ว

---

## Phase 1: โครงสร้างหลัก, แปลง/รอบปลูก, บัญชีต้นทุน-จุดคุ้มทุน และเครื่องคิดเลขเกษตรไทย

### `[TICKET-01]` [x] Project Setup (Next.js App Router, Tailwind CSS v4, Vitest, PWA Manifest)
- **Description:** ตั้งค่าโปรเจกต์ Next.js 15 (App Router + TypeScript), React 19, Tailwind CSS v4, ฟอนต์ `Syne` + `Plus Jakarta Sans` + `IBM Plex Sans Thai` + `IBM Plex Mono`, ตั้งค่า Vitest และ PWA Manifest + Network-first Service Worker (`public/sw.js`)
- **Target Files:** `package.json`, `tsconfig.json`, `next.config.ts`, `src/app/globals.css`, `vitest.config.ts`, `public/manifest.json`, `public/sw.js`, `src/app/layout.tsx`
- **Dependencies:** ไม่มี
- **Acceptance Criteria:**
  - รัน `npm run dev` และ `npm run build` สำเร็จไม่มี error (รองรับ `NEXT_DIST_DIR` แยกบิลด์)
  - รัน `npm run test` (Vitest) ผ่านทุกไฟล์
  - Browser ตรวจพบ `manifest.json` (ไอคอน `cf.`) และลงทะเบียน Service Worker ได้ถูกต้อง

### `[TICKET-02]` [x] Thai Domain Utilities & Unit Engines (ไร่-งาน-ตร.ว., พ.ศ., เงินบาท)
- **Description:** สร้าง Pure functions สำหรับแปลงพื้นที่ไทย (`1 ไร่ = 400 ตร.ว.`, `1 งาน = 100 ตร.ว.`), จัดรูปแบบวันที่เป็น พ.ศ. (`BE`), จัดการทศนิยมเงินบาทระดับสตางค์ พร้อม Unit Tests
- **Target Files:** `src/domain/area.ts`, `src/domain/thaiDate.ts`, `src/domain/money.ts`, `src/domain/__tests__/area.test.ts`, `src/domain/__tests__/thaiDate.test.ts`, `src/domain/__tests__/money.test.ts`
- **Dependencies:** `TICKET-01`
- **Acceptance Criteria:**
  - แปลง `ไร่-งาน-ตร.ว.` $\leftrightarrow$ `areaSqWah` (integer) และ `ไร่ (ทศนิยม)` $\leftrightarrow$ `ตร.ม.` แม่นยำทุกกรณี (รวมถึงกรณีทบหน่วยเกิน 100 ตร.ว. / 4 งาน)
  - แสดงวันที่ไทย พ.ศ. ถูกต้องและ Unit tests ผ่าน 100%

### `[TICKET-03]` [x] Local-First IndexedDB Schema (`CalsFarmDB`), Repositories & Clean Init / Optional Demo
- **Description:** สร้าง Dexie Schema ครบ 16 ตาราง พร้อม Sync-ready metadata (`syncStatus`, `updatedAt`, `deletedAt`), Repository helpers, การเริ่มต้นเป็นฟาร์มเปล่าสะอาด (`resetToEmptyFarm`), และฟาร์มตัวอย่างแบบตัวเลือกเสริม (`seedDemoFarm` 3 แปลงสุพรรณบุรีพร้อม `DEMO_PLOT_BOUNDARIES`)
- **Target Files:** `src/db/schema.ts`, `src/db/types.ts`, `src/db/repositories/baseRepo.ts`, `src/db/repositories/meta.ts`, `src/db/seedDemo.ts`, `src/db/__tests__/seedDemo.test.ts`
- **Dependencies:** `TICKET-01`, `TICKET-02`
- **Acceptance Criteria:**
  - เปิดเว็บครั้งแรกฐานข้อมูลสร้างอัตโนมัติเป็นฟาร์มเปล่าจริง (`isDemo: false`) และเปิดฟาร์มตัวอย่างได้จาก `/settings`
  - Integration test ด้วย `fake-indexeddb` ผ่านทุกกรณี (Clean init, Idempotent, Opt-in Demo, Reset)

### `[TICKET-04]` [x] Navigation Shell, Floating Mobile Dock & Shared Thai Inputs
- **Description:** สร้าง Shell หลักของแอป: Top Navigation Bar (`TopCommandBar` + `<CalsFarmWordmark />`), Floating Mobile Bottom Dock + Drawer (`MobileBottomNav`), แบนเนอร์โหมดข้อมูลตัวอย่าง (`DemoBanner`), ตัวกรอง/ปุ่มทรง Pill (`rounded-full`) และ Shared Inputs (`ThaiAreaInput`, `ThaiDateInput`, `PrecisionField`, `PrecisionSelect`)
- **Target Files:** `src/components/layout/AppShell.tsx`, `src/components/layout/TopCommandBar.tsx`, `src/components/layout/MobileBottomNav.tsx`, `src/components/ui/CalsFarmWordmark.tsx`, `src/components/ui/DemoBanner.tsx`, `src/components/ui/ThaiAreaInput.tsx`, `src/components/ui/ThaiDateInput.tsx`
- **Dependencies:** `TICKET-03`
- **Acceptance Criteria:**
  - แสดงผลสะอาดไม่ล้นขอบบนจอ `390px` (Mobile) และ `1280px` (Desktop)
  - `ThaiAreaInput` รับค่า ไร่-งาน-ตร.ว. และแปลงเป็น `areaSqWah` ให้ฟอร์มต่างๆ ใช้ร่วมกันได้

### `[TICKET-05]` [x] Plot & Cycle Management (รอบปลูกพืชล้มลุก + รุ่นเก็บเกี่ยวไม้ยืนต้น)
- **Description:** สร้างหน้าจัดการแปลงเพาะปลูก (`/plots`) และรอบปลูก/รุ่นเก็บเกี่ยว (`/plots/[id]`) รองรับพืชตามรอบ (`crop_cycle`) และไม้ยืนต้น (`perennial_season`), ช่วงปลูกสร้าง (`isEstablishmentPhase`), และกฎแบ่งผลผลิต (`profitShareRule`)
- **Target Files:** `src/app/plots/page.tsx`, `src/app/plots/[id]/page.tsx`, `src/features/plots/PlotFormModal.tsx`, `src/features/plots/CycleFormModal.tsx`, `src/features/plots/PlotCard.tsx`
- **Dependencies:** `TICKET-04`
- **Acceptance Criteria:**
  - เพิ่ม แก้ไข ปิดรอบ และเก็บถาวร (Soft delete) แปลงและรอบปลูกได้ครบถ้วน
  - ตั้งค่า `enterpriseType`, เป้าหมายผลผลิต/ราคา และส่วนแบ่งเจ้าของที่ได้

### `[TICKET-06]` [x] Unified Cost/Cashflow Ledger, Overhead Allocation & Breakeven Engine
- **Description:** สร้าง Domain Engine คำนวณต้นทุนรวมต่อแปลง/รอบ, ปันส่วน Overhead, คำนวณราคาคุ้มทุน/ผลผลิตคุ้มทุน พร้อมหน้าสมุดบัญชี (`/ledger`) ที่รองรับการบันทึกลงแปลงตรงหรือค่าใช้จ่ายส่วนกลาง และกฎป้องกันการนับซ้ำ
- **Target Files:** `src/domain/costing.ts`, `src/domain/__tests__/costing.test.ts`, `src/app/ledger/page.tsx`, `src/features/ledger/TransactionFormModal.tsx`, `src/features/ledger/TransactionList.tsx`
- **Dependencies:** `TICKET-03`, `TICKET-05`
- **Acceptance Criteria:**
  - Unit tests พิสูจน์ความถูกต้องของการปันส่วน Overhead, สูตร Breakeven และ Guardrails หารด้วยศูนย์
  - หน้า `/ledger` กรองตามแปลง/รอบปลูก และแยกมุมมอง 4 แท็บชัดเจน

### `[TICKET-07]` [x] Thai Farm Calculator Hub (6 เครื่องคำนวณเกษตรไทย + จดลงรายจ่ายทันที)
- **Description:** สร้างหน้า `/calculators` ครบ 6 เครื่องมือ: แปลงพื้นที่ไทย, ผสมแม่ปุ๋ย NPK, ผสมยาพ่น/โดรน, เมล็ด/กล้า/ระยะปลูก, ค่าเหมาไถ-เกี่ยว (พร้อมปุ่ม **"บันทึกลงรายจ่ายแปลง"**), และจุดคุ้มทุนด่วน
- **Target Files:** `src/domain/calculators.ts`, `src/domain/__tests__/calculators.test.ts`, `src/app/calculators/page.tsx`, `src/features/calculators/AreaConverterTool.tsx`, `src/features/calculators/NpkBlenderTool.tsx`, `src/features/calculators/SprayMixTool.tsx`, `src/features/calculators/SeedSpacingTool.tsx`, `src/features/calculators/ContractorFeeTool.tsx`, `src/features/calculators/QuickBreakevenTool.tsx`
- **Dependencies:** `TICKET-02`, `TICKET-06`
- **Acceptance Criteria:**
  - สูตรคำนวณทุกตัวผ่าน Unit test และบันทึกรายจ่ายลงแปลงได้จริงจากเครื่องคิดเลข

### `[TICKET-08]` [x] Phase 1 Main Dashboard & Cycle P&L Comparison View
- **Description:** สร้างหน้าแรก Dashboard (`/`) แสดง KPI ต้นทุน-รายรับ-กระแสเงินสด-หนี้สิน, รายการต้องติดตาม, กราฟสัดส่วนต้นทุน, และตารางเปรียบเทียบผลงานระหว่างรอบปลูก
- **Target Files:** `src/app/page.tsx`, `src/features/dashboard/FarmSummaryCards.tsx`, `src/features/dashboard/CostBreakdownChart.tsx`, `src/features/dashboard/CycleComparisonTable.tsx`
- **Dependencies:** `TICKET-06`, `TICKET-07`
- **Acceptance Criteria:**
  - ข้อมูลบน Dashboard อัปเดตแบบ Real-time ทันทีหลังเพิ่ม/แก้ไขรายการใน `/ledger` หรือ `/plots`

---

## Phase 2: คลังสต็อกปุ๋ย-ยา, ค่าแรง/เงินเชื่อ, ขายผลผลิต และปฏิทินรอบปลูก

### `[TICKET-09]` [x] Fertilizer/Chemical Inventory & Weighted-Average Costing Engine
- **Description:** สร้าง Engine คำนวณต้นทุนเฉลี่ยถ่วงน้ำหนัก (`avgUnitCost`) และหน้าจัดการคลังสต็อก (`/inventory`) รองรับรับเข้า เบิกใช้ลงแปลง แจ้งเตือนสต็อกต่ำ และปรับยอด
- **Target Files:** `src/domain/inventoryCosting.ts`, `src/domain/__tests__/inventoryCosting.test.ts`, `src/app/inventory/page.tsx`, `src/features/inventory/StockReceiveModal.tsx`, `src/features/inventory/StockIssueModal.tsx`, `src/features/inventory/InventoryMovementHistory.tsx`
- **Dependencies:** `TICKET-06`

### `[TICKET-10]` [x] Worker Management, Labor Logs & Advance Auto-Deduction Settlement
- **Description:** สร้างหน้า `/labor` รองรับค่าแรงรายวัน/เหมาต่อไร่/เหมาต่อชิ้น, เงินเบิกล่วงหน้า, จ่ายปิดยอดหักอัตโนมัติ พร้อมสลิปค่าแรงส่ง LINE
- **Target Files:** `src/domain/laborMath.ts`, `src/domain/__tests__/laborMath.test.ts`, `src/app/labor/page.tsx`, `src/features/labor/WorkerModal.tsx`, `src/features/labor/LaborLogModal.tsx`, `src/features/labor/SettlementModal.tsx`
- **Dependencies:** `TICKET-06`

### `[TICKET-11]` [x] Ag-Shop Credit & BAAC Loan Ledger (เงินเชื่อร้านเกษตร & ธ.ก.ส.)
- **Description:** ระบบจัดการหนี้สิน/เงินเชื่อใน `/ledger` (แท็บเงินเชื่อร้านเกษตร & ธ.ก.ส.) คำนวณดอกเบี้ยสะสม ชำระหนี้แยกเงินต้น-ดอกเบี้ย และแจ้งเตือนหนี้ใกล้ครบกำหนด
- **Target Files:** `src/domain/debtMath.ts`, `src/domain/__tests__/debtMath.test.ts`, `src/features/debts/DebtList.tsx`, `src/features/debts/DebtFormModal.tsx`, `src/features/debts/DebtRepaymentModal.tsx`
- **Dependencies:** `TICKET-06`, `TICKET-09`

### `[TICKET-12]` [x] Harvest Sales Recording (หักความชื้น/ขนส่ง/นายหน้า & แบ่งผลผลิต)
- **Description:** หน้าบันทึกขายผลผลิต (`/harvest`) หักความชื้น/สิ่งเจือปน/ค่าขนส่ง/นายหน้า และคำนวณแบ่งรายได้ตาม `profitShareRule`
- **Target Files:** `src/domain/harvestMath.ts`, `src/domain/__tests__/harvestMath.test.ts`, `src/app/harvest/page.tsx`, `src/features/harvest/HarvestSaleModal.tsx`, `src/features/harvest/HarvestSaleList.tsx`
- **Dependencies:** `TICKET-05`, `TICKET-06`

### `[TICKET-13]` [x] Crop Calendar (พ.ศ.), Thai Crop Templates & 1-Step Activity Completion
- **Description:** ปฏิทินรอบปลูกและบันทึกกิจกรรม (`/calendar`) แสดงปี พ.ศ., เทมเพลตกิจกรรมพืชไทย, และปุ่ม **"ทำเสร็จแล้ว"** เพื่อตัดสต็อกและลงต้นทุนแปลงในขั้นตอนเดียว
- **Target Files:** `src/domain/cropTemplates.ts`, `src/app/calendar/page.tsx`, `src/features/calendar/ThaiMonthCalendar.tsx`, `src/features/calendar/ActivityModal.tsx`, `src/features/calendar/CompleteActivityModal.tsx`
- **Dependencies:** `TICKET-05`, `TICKET-09`

---

## Phase 3: What-if Simulator, พยากรณ์อากาศสด, การ์ดส่ง LINE, Excel/PDF, รูปภาพ, เสียง และ Backup

### `[TICKET-14]` [x] What-if Profit/Price/Yield Simulator & Safety Margin Charts
- **Description:** หน้าจำลองสถานการณ์ (`/simulator`) เลื่อน Slider ปรับราคาขาย ผลผลิต และต้นทุน พร้อมกราฟแสดงกำไร จุดคุ้มทุน และ Safety Margin (%)
- **Target Files:** `src/domain/whatIf.ts`, `src/domain/__tests__/whatIf.test.ts`, `src/app/simulator/page.tsx`, `src/features/simulator/WhatIfSimulatorPanel.tsx`, `src/features/simulator/SensitivityChart.tsx`
- **Dependencies:** `TICKET-06`, `TICKET-08`

### `[TICKET-15]` [x] Open-Meteo Live Weather, Offline Cache, Spraying Advisory & Local Price Tracker
- **Description:** เชื่อมต่อ Open-Meteo API 7 วัน + รายชั่วโมงตามพิกัดจังหวัด Cache ลง Dexie เพื่อดูตอนออฟไลน์ คำแนะนำพ่นยา และตารางราคาล้งใกล้บ้าน
- **Target Files:** `src/domain/weatherAdvisory.ts`, `src/domain/__tests__/weatherAdvisory.test.ts`, `src/lib/openMeteo.ts`, `src/domain/thaiCropBenchmarks.ts`, `src/features/simulator/WeatherAdvisoryCard.tsx`, `src/features/simulator/LocalPriceTracker.tsx`
- **Dependencies:** `TICKET-03`, `TICKET-14`

### `[TICKET-16]` [x] LINE Summary PNG Cards, Excel/CSV Export & BAAC Printable PDF Reports
- **Description:** สร้างภาพการ์ดสรุปส่ง LINE (`html-to-image` PNG + Web Share), ส่งออก Excel `.xlsx` / CSV (SheetJS) และหน้าพิมพ์รายงาน A4 ยื่น ธ.ก.ส. (`/reports/print`)
- **Target Files:** `src/lib/exportExcel.ts`, `src/lib/lineShare.ts`, `src/components/share/LineSummaryCardModal.tsx`, `src/components/share/BaacPrintReport.tsx`, `src/app/reports/print/page.tsx`
- **Dependencies:** `TICKET-08`, `TICKET-10`, `TICKET-12`

### `[TICKET-17]` [x] Compressed Receipt Photos, Quick-Entry Presets, Thai Voice Input & `+ จด` FAB
- **Description:** บีบอัดรูปอัตโนมัติด้วย Canvas API, ปุ่มลัดเทมเพลต, ไมโครโฟน Web Speech `th-TH` และปุ่มลอย **`+ จด`** (หน้าต่าง `"จดรายจ่าย"`)
- **Target Files:** `src/lib/imageCompress.ts`, `src/components/ui/PhotoAttachmentPicker.tsx`, `src/components/ui/ThaiVoiceInputButton.tsx`, `src/features/ledger/QuickEntryFabModal.tsx`
- **Dependencies:** `TICKET-04`, `TICKET-06`

### `[TICKET-18]` [x] Full JSON Backup/Restore, Theme Mode, PWA & End-to-End Verification
- **Description:** หน้า `/settings` สำหรับตั้งค่าฟาร์ม โหมดสี ส่งออก/สำรอง/กู้คืน `.json` พร้อมตรวจ Schema Version และ Service Worker ออฟไลน์
- **Target Files:** `src/db/backup.ts`, `src/db/__tests__/backup.test.ts`, `src/app/settings/page.tsx`, `src/components/ui/ThemeToggle.tsx`, `public/sw.js`
- **Dependencies:** `TICKET-01` ถึง `TICKET-17`

---

## Phase 4: Precision AgriTech UI V2, แผนที่ดาวเทียมจริง, คู่มือ & นโยบาย PDPA

### `[TICKET-19]` [x] Precision AgriTech Dual-Theme Redesign, Pill/Circle Geometry & Symmetric Edge Fades
- **Description:** ปรับระบบสี Precision Obsidian-Forest Dark + Precision Daylight Light, ปุ่มทุกตัวเป็นทรง Pill (`rounded-full`) และปุ่มไอคอนเป็นวงกลมแท้, เพิ่มขนาดตัวอักษร `cals farm.`, ปรับระยะห่างการ์ด `16px / 24px` (`space-y-4 sm:space-y-6`, `p-4 sm:p-6`) สม่ำเสมอครบทุกหน้า, และเพิ่มเฟดบน-ล่างสมมาตรตามการสโครล
- **Target Files:** `src/app/globals.css`, `src/components/layout/TopCommandBar.tsx`, `src/components/layout/BottomViewportFade.tsx`, `src/features/dashboard/FarmSummaryCards.tsx`, `design-system/cals-farm/MASTER.md`, `docs/brand-guidelines.md`

### `[TICKET-20]` [x] Top-Down Full-Width Sheet System (`TopSheetContext`) & Single-Row `FilterPillTabs`
- **Description:** เปลี่ยน Modal ฟอร์มทั้งหมดให้เลื่อนเปิดลงมาจากใต้ Navbar เต็มความกว้าง (`animate-top-sheet-exit` เลื่อนกลับขึ้นตอนปิด), สลับปุ่มขวาบนของ Navbar เป็นวงกลม `×` แบบ LIFO stack เมื่อมี Modal เปิด, และสร้าง `FilterPillTabs` แถวเดียวเลื่อนซ้าย-ขวาได้พร้อม Edge Fade
- **Target Files:** `src/components/layout/TopSheetContext.tsx`, `src/components/ui/Modal.tsx`, `src/components/ui/FilterPillTabs.tsx`, `src/app/ledger/page.tsx`, `src/app/calculators/page.tsx`

### `[TICKET-21]` [x] Geodesic Satellite Plot Measurement & Real Satellite Dashboard Hero
- **Description:** สร้าง `geoArea.ts` และ `MapAreaMeasureModal.tsx` (Esri World Imagery + OSM + Nominatim + GPS + ลากหมุดมุมแปลง + เคอร์เซอร์ `crosshair` ขณะวาดแปลง) และอัปเกรดหน้าภาพรวม (`/`) ด้วย `FarmSatelliteCanvas` + `FarmAerialMapHero` ให้แสดงภาพถ่ายดาวเทียมจริงพร้อมกรอบแปลง `plot.boundaryPoints` คลิกโฟกัส แก้ขอบแปลง และจัดกึ่งกลางอัตโนมัติเมื่อปรับขนาดจอ
- **Target Files:** `src/domain/geoArea.ts`, `src/domain/__tests__/geoArea.test.ts`, `src/features/plots/MapAreaMeasureModal.tsx`, `src/features/dashboard/FarmSatelliteCanvas.tsx`, `src/features/dashboard/FarmAerialMapHero.tsx`, `src/app/page.tsx`

### `[TICKET-22]` [x] Blank First-Visit Farm, Optional Demo Farm, Inline Settings Save & Heading Cleanup
- **Description:** ปรับให้เข้าใช้งานครั้งแรกเป็นฟาร์มเปล่าจริง (`ensureSeeded` + `cals-farm-demo-opt-in` กันข้อมูลตัวอย่างเก่าค้าง), ย้ายฟาร์มตัวอย่างเป็นตัวเลือกใน `/settings`, ทำให้ปุ่ม `บันทึกการตั้งค่า` + `ยกเลิก` แสดงเฉพาะใต้ช่องที่แก้ไข/แก้ไขล่าสุด, เปลี่ยนข้อความปุ่มลัดเป็น `+ จด` / `จดรายจ่าย`, และตัดข้อความในวงเล็บส่วนเกินออกจากหัวข้อใน `/settings`
- **Target Files:** `src/db/seedDemo.ts`, `src/db/__tests__/seedDemo.test.ts`, `src/app/settings/page.tsx`, `src/features/ledger/QuickEntryFabModal.tsx`

### `[TICKET-23]` [x] Automatic 6-Step Walkthrough, Detailed `/tutorial` Guide & PDPA `/legal` Policy
- **Description:** สร้าง `FirstVisitTutorialModal` เด้งสอน 6 ขั้นตอนอัตโนมัติในการเข้าใช้งานครั้งแรก, หน้าคู่มือละเอียด `/tutorial` (`FarmTutorialGuide` — เช็กลิสต์ 6 ขั้นตอน + 8 บท + ปุ่ม `?` บน Navbar และเมนูมือถือ), และหน้านโยบายความเป็นส่วนตัว (PDPA) & ข้อกำหนดการใช้งาน `/legal` (`LegalPolicyView`) เชื่อมจาก `/settings` พร้อมอัปเดตแคชใน `public/sw.js`
- **Target Files:** `src/features/tutorial/FirstVisitTutorialModal.tsx`, `src/features/tutorial/FarmTutorialGuide.tsx`, `src/app/tutorial/page.tsx`, `src/features/legal/LegalPolicyView.tsx`, `src/app/legal/page.tsx`, `src/app/settings/page.tsx`, `public/sw.js`
