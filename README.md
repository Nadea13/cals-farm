# Cals Farm (`cals farm.`)

**Precision AgriTech & Farm Costing OS สำหรับเกษตรกรไทย**  
เว็บแอปพลิเคชันคำนวณต้นทุน บริหารจัดการฟาร์ม วาดกรอบแปลงดาวเทียม และจดบัญชีแบบ **Local-First / Offline-First PWA** — เปิดใช้งานได้ทันที **ไม่ต้องสมัครสมาชิกหรือล็อกอิน** ข้อมูลทั้งหมดถูกเก็บอย่างปลอดภัยในอุปกรณ์ของท่านเอง (IndexedDB)

---

## ความสามารถหลัก

- **แผนที่ดาวเทียมจริง & วัดพื้นที่แปลง (`/` · `/plots`)** — แสดงภาพถ่ายดาวเทียมจริง (Esri World Imagery / OpenStreetMap) พร้อมวาดกรอบแปลง `boundaryPoints` แบบ Geodesic, ปักหมุดคำนวณ `ไร่ - งาน - ตร.ว.` (1 ไร่ = 400 ตร.ว.), เคอร์เซอร์ `crosshair` ขณะวาดแปลง และคลิกโฟกัสสลับดูแต่ละแปลงจากหน้าแรกได้ทันที
- **รอบปลูก & จุดคุ้มทุน (`/plots/[id]`)** — รองรับทั้งพืชล้มลุกและไม้ยืนต้น/ไม้ผล แยกต้นทุนตรงแปลง ค่าเช่า ส่วนกลางปันส่วน และคำนวณราคาคุ้มทุนต่อกิโลกรัมอัตโนมัติ
- **ปุ่มลัด `+ จด` & สมุดบัญชี 4 มุมมอง (`/ledger`)** — จดรายจ่ายได้จากทุกหน้าผ่านปุ่มลอย `+ จด` (รองรับปุ่มลัด แนบรูปบีบอัด และพูดภาษาไทยด้วย Web Speech API) พร้อมแยก **ต้นทุนแปลง** ออกจาก **กระแสเงินสด** และ **เงินเชื่อร้านเกษตร & ธ.ก.ส.** เพื่อป้องกันการนับต้นทุนซ้ำ
- **เครื่องคำนวณงานเกษตร 6 สูตร (`/calculators`)** — แปลงพื้นที่ไทย, ผสมแม่ปุ๋ย NPK (`46-0-0`, `18-46-0`, `0-0-60`), ผสมยาพ่น/โดรน, เมล็ด/กล้า/ระยะปลูก, ค่าเหมาไถ-เกี่ยว (พร้อมบันทึกลงบัญชีแปลงทันที) และจุดคุ้มทุนด่วน
- **คลังสต็อกปุ๋ย-ยา & ค่าแรงคนงาน (`/inventory` · `/labor`)** — คิดต้นทุนเฉลี่ยถ่วงน้ำหนักเมื่อเบิกใช้ลงแปลง แจ้งเตือนสต็อกต่ำ จดค่าแรงรายวัน/เหมาต่อไร่/เหมาชิ้น พร้อมหักยอดเบิกล่วงหน้าอัตโนมัติ
- **ขายผลผลิต ปฏิทิน พ.ศ. & What-if / อากาศ (`/harvest` · `/calendar` · `/simulator`)** — หักความชื้น/สิ่งเจือปน/ส่วนแบ่งที่ดิน ปฏิทินรอบปลูก พ.ศ. พร้อมเทมเพลตกิจกรรม สไลเดอร์จำลองราคา-ผลผลิต และพยากรณ์อากาศ 7 วัน (Open-Meteo + แคชออฟไลน์)
- **ส่งออกรายงาน & สำรองข้อมูล (`/reports/print` · `/settings`)** — พิมพ์รายงาน A4 ยื่น ธ.ก.ส., สร้างภาพการ์ดสรุปส่ง LINE, ส่งออก `.xlsx` 6 ชีต (ด้วย `write-excel-file`) / `.csv`, สำรองและกู้คืนข้อมูลทั้งหมดเป็น `.json`, สลับธีมมืด (**Obsidian Forest**) / สว่าง (**Precision Daylight**) และเปิด **ฟาร์มตัวอย่าง** เป็นตัวเลือกเสริมได้ในหน้าตั้งค่า
- **ทัวร์แนะนำการใช้งาน & นโยบาย PDPA (`/tutorial` · `/legal`)** — เข้าเว็บครั้งแรกเริ่มต้นบนฟาร์มเปล่าจริงพร้อมทัวร์แนะนำ 6 ขั้นตอนอัตโนมัติ หน้าคู่มือฉบับละเอียด (เช็กลิสต์ 6 ขั้น + 8 บท) และหน้านโยบายความเป็นส่วนตัว (ไม่มีคุกกี้ติดตามโฆษณา)

---

## เทคโนโลยีที่ใช้ (Pinned Versions)

| หมวดหมู่ | แพ็กเกจ | เวอร์ชัน |
| :--- | :--- | :--- |
| **Framework & UI** | Next.js (App Router + Turbopack) / React / Tailwind CSS v4 | `16.5.1` / `19.3.1` / `4.3.5` |
| **Language** | TypeScript | `5.9.3` |
| **Local Database** | Dexie.js + `dexie-react-hooks` | `4.4.7` / `1.1.7` |
| **Maps & Charts** | Leaflet / Recharts | `1.9.4` / `2.15.4` |
| **Export & Share** | `write-excel-file` / `html-to-image` | `4.1.8` / `1.11.13` |
| **Icons** | `lucide-react` | `0.511.0` |
| **Testing** | Vitest + `fake-indexeddb` | `5.1.2` / `6.2.9` |
| **Cloudflare CD** | `@opennextjs/cloudflare` + Wrangler | `1.20.20` / `4.171.1` |

---

## การติดตั้งและรันใช้งานในเครื่อง

ต้องใช้ **Node.js `>= 22`** (แนะนำ Node `22 LTS`)

```bash
# 1. ติดตั้งแพ็กเกจทั้งหมด
npm ci

# 2. รันเซิร์ฟเวอร์พัฒนา (http://localhost:3000)
npm run dev
```

### คำสั่งทั้งหมดใน `package.json`

| คำสั่ง | หน้าที่ |
| :--- | :--- |
| `npm run dev` | เปิดเซิร์ฟเวอร์พัฒนา (`next dev`) |
| `npm run build` | บิลด์ Production ด้วย Next.js 16 Turbopack |
| `npm run start` | รัน Production server (`next start`) |
| `npm run typecheck` | ตรวจสอบ TypeScript (`tsc --noEmit`) |
| `npm run test` | รันชุดทดสอบ Vitest (`14` ไฟล์ / `43` tests) |
| `npm run lint` | ตรวจสอบโค้ดด้วย ESLint |
| `npm run ci` | รัน `typecheck` + `test` + `build` ต่อเนื่อง |
| `npm run cf:build` | บิลด์ Worker bundle ด้วย OpenNext สำหรับ Cloudflare Workers |
| `npm run cf:preview` | พรีวิว Worker บนเครื่องด้วย Wrangler |
| `npm run cf:deploy` | บิลด์และ Deploy ขึ้น Cloudflare Workers ด้วย Wrangler |

---

## เส้นทางหลักของแอป (Routes)

| เส้นทาง | หน้าที่ |
| :--- | :--- |
| `/` | ภาพรวมฟาร์ม แผนที่ดาวเทียมพร้อมกรอบแปลงจริง KPI และกราฟต้นทุน |
| `/plots` · `/plots/[id]` | จัดการแปลงเพาะปลูก วาดขอบแปลงดาวเทียม และจัดการรอบปลูก |
| `/ledger` | สมุดบัญชี 4 มุมมอง (ต้นทุนแปลง / กระแสเงินสด / ส่วนกลาง / เงินเชื่อ & ธ.ก.ส.) |
| `/calculators` | เครื่องคำนวณเกษตรไทย 6 สูตร |
| `/inventory` | คลังสต็อกปุ๋ย-ยา (Weighted Average Cost) |
| `/labor` | คนงาน ค่าแรง เบิกล่วงหน้า และปิดยอดจ่าย |
| `/harvest` | บันทึกขายผลผลิต หักความชื้น/ขนส่ง/ส่วนแบ่ง |
| `/calendar` | ปฏิทินรอบปลูก พ.ศ. และเทมเพลตกิจกรรม |
| `/simulator` | จำลองสถานการณ์ What-if, พยากรณ์อากาศ 7 วัน และราคาล้ง |
| `/tutorial` | คู่มือการใช้งานแบบละเอียด (เช็กลิสต์ 6 ขั้นตอน + 8 บท) |
| `/legal` | นโยบายความเป็นส่วนตัว (PDPA) และข้อกำหนดการใช้งาน |
| `/reports/print` | รายงานสรุปพร้อมพิมพ์ A4 / PDF ยื่น ธ.ก.ส. |
| `/settings` | ตั้งค่าฟาร์ม โหมดสี ส่งออก `.xlsx`/`.csv` สำรอง `.json` และฟาร์มตัวอย่าง |

---

## CI/CD & การ Deploy ขึ้น Cloudflare Workers

โปรเจกต์ตั้งค่า GitHub Actions CI/CD ไว้ที่ [`.github/workflows/ci-cd.yml`](./.github/workflows/ci-cd.yml) คู่กับ [`open-next.config.ts`](./open-next.config.ts) และ [`wrangler.jsonc`](./wrangler.jsonc):

1. **Job `quality` & `build`:** รันอัตโนมัติทุก `push` และ `pull_request` บน `main` / `master` เพื่อตรวจ `npm run typecheck`, `npm run test`, `npm audit --omit=dev --audit-level=high`, `npm run build` และยิง Smoke Test เช็ก `HTTP 200` ครบทั้ง 15 เส้นทางและไฟล์ PWA
2. **Job `deploy`:** รันเฉพาะเมื่อ push เข้า `main` / `master` (หรือกดรันเองผ่าน `workflow_dispatch`) หลัง CI ผ่านครบ เพื่อบิลด์ OpenNext และ Deploy ขึ้น Cloudflare Workers (Action ทั้งหมดล็อกด้วย Commit SHA 40 หลัก)

### การตั้งค่า Secrets ก่อน Deploy ครั้งแรก
เข้าไปที่ GitHub Repository → **Settings → Secrets and variables → Actions → Repository secrets** แล้วเพิ่ม 2 ค่าจากบัญชี Cloudflare:

- `CLOUDFLARE_API_TOKEN` — Token ที่มีสิทธิ์ **Edit Cloudflare Workers**
- `CLOUDFLARE_ACCOUNT_ID` — Account ID จากหน้า Dashboard ของ Cloudflare

---

## เอกสารออกแบบและสเปกเพิ่มเติม

- [Design System Master](./design-system/cals-farm/MASTER.md)
- [Brand Guidelines](./docs/brand-guidelines.md)
- [Technical Specification](./docs/spec.md)
- [Implementation Tickets](./docs/tickets.md)
