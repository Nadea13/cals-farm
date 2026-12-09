export interface ThaiCropBenchmark {
  id: string;
  cropName: string;
  durationLabel: string;
  avgYieldKgPerRai: number;
  avgCostPerRai: number;
  referencePricePerKg: number;
  notes: string;
}

export const DEFAULT_THAI_CROP_BENCHMARKS: ThaiCropBenchmark[] = [
  {
    id: "bench-rice-hommali",
    cropName: "ข้าวหอมมะลิ 105 (นาปี)",
    durationLabel: "120–130 วัน",
    avgYieldKgPerRai: 550,
    avgCostPerRai: 4200,
    referencePricePerKg: 14.0,
    notes: "ความชื้น 15% เกณฑ์มาตรฐานโรงสี",
  },
  {
    id: "bench-rice-kor-khor",
    cropName: "ข้าว กข41 / กข49 (นาปรัง)",
    durationLabel: "105–115 วัน",
    avgYieldKgPerRai: 800,
    avgCostPerRai: 4800,
    referencePricePerKg: 10.5,
    notes: "ข้าวเปลือกเจ้าความชื้น 15%",
  },
  {
    id: "bench-cassava",
    cropName: "มันสำปะหลัง",
    durationLabel: "10–12 เดือน",
    avgYieldKgPerRai: 3800,
    avgCostPerRai: 5500,
    referencePricePerKg: 2.8,
    notes: "เชื้อแป้ง 25% ณ ลานมัน",
  },
  {
    id: "bench-sugarcane",
    cropName: "อ้อยโรงงาน",
    durationLabel: "10–12 เดือน",
    avgYieldKgPerRai: 11000,
    avgCostPerRai: 8500,
    referencePricePerKg: 1.35,
    notes: "อ้อยสด CCS 12",
  },
  {
    id: "bench-corn",
    cropName: "ข้าวโพดเลี้ยงสัตว์",
    durationLabel: "110 วัน",
    avgYieldKgPerRai: 900,
    avgCostPerRai: 4500,
    referencePricePerKg: 9.5,
    notes: "เมล็ดความชื้น 14.5%",
  },
  {
    id: "bench-durian",
    cropName: "ทุเรียนหมอนทอง (โตเต็มวัย)",
    durationLabel: "รายปี (ตัดรอบ)",
    avgYieldKgPerRai: 1200,
    avgCostPerRai: 24000,
    referencePricePerKg: 125.0,
    notes: "เฉลี่ยเกรด AB ปนตกไซส์",
  },
  {
    id: "bench-rubber",
    cropName: "ยางพารา (ยางก้อนถ้วย)",
    durationLabel: "รายปี (กรีด 8–9 เดือน)",
    avgYieldKgPerRai: 280,
    avgCostPerRai: 3200,
    referencePricePerKg: 26.0,
    notes: "ยางก้อนถ้วยความชื้นโรงงาน",
  },
  {
    id: "bench-palm",
    cropName: "ปาล์มน้ำมัน",
    durationLabel: "รายปี (ตัดทุก 15–20 วัน)",
    avgYieldKgPerRai: 3000,
    avgCostPerRai: 5000,
    referencePricePerKg: 5.5,
    notes: "ทะลายปาล์มสด",
  },
];

export interface ThaiProvinceCoord {
  province: string;
  latitude: number;
  longitude: number;
}

export const THAI_PROVINCE_COORDS: ThaiProvinceCoord[] = [
  { province: "สุพรรณบุรี", latitude: 14.4745, longitude: 100.1177 },
  { province: "เชียงใหม่", latitude: 18.7883, longitude: 98.9853 },
  { province: "เชียงราย", latitude: 19.9105, longitude: 99.8406 },
  { province: "นครสวรรค์", latitude: 15.703, longitude: 100.1372 },
  { province: "พิษณุโลก", latitude: 16.8211, longitude: 100.2659 },
  { province: "ขอนแก่น", latitude: 16.4322, longitude: 102.8236 },
  { province: "อุดรธานี", latitude: 17.4138, longitude: 102.7872 },
  { province: "นครราชสีมา", latitude: 14.9799, longitude: 102.0978 },
  { province: "อุบลราชธานี", latitude: 15.2448, longitude: 104.8473 },
  { province: "บุรีรัมย์", latitude: 14.993, longitude: 103.1029 },
  { province: "สุรินทร์", latitude: 14.8829, longitude: 103.4937 },
  { province: "ศรีสะเกษ", latitude: 15.1186, longitude: 104.322 },
  { province: "ร้อยเอ็ด", latitude: 16.0538, longitude: 103.652 },
  { province: "กาญจนบุรี", latitude: 14.0228, longitude: 99.5328 },
  { province: "ราชบุรี", latitude: 13.5283, longitude: 99.8134 },
  { province: "นครปฐม", latitude: 13.8196, longitude: 100.0622 },
  { province: "พระนครศรีอยุธยา", latitude: 14.3692, longitude: 100.5877 },
  { province: "จันทบุรี", latitude: 12.6114, longitude: 102.1039 },
  { province: "ระยอง", latitude: 12.6814, longitude: 101.2816 },
  { province: "ชุมพร", latitude: 10.493, longitude: 99.18 },
  { province: "สุราษฎร์ธานี", latitude: 9.1382, longitude: 99.3215 },
  { province: "นครศรีธรรมราช", latitude: 8.4304, longitude: 99.9631 },
  { province: "สงขลา", latitude: 7.1898, longitude: 100.5954 },
  { province: "กรุงเทพมหานคร", latitude: 13.7563, longitude: 100.5018 },
];

export const EXTERNAL_PRICE_LINKS = [
  {
    name: "เช็กราคาตลาดไท (TalaadThai)",
    url: "https://talaadthai.com/products",
    description: "ราคาอ้างอิงผลไม้ ผัก และสินค้าเกษตรรายวัน",
  },
  {
    name: "สำนักงานเศรษฐกิจการเกษตร (สศก.)",
    url: "https://www.oae.go.th/",
    description: "ราคาสินค้าเกษตรที่เกษตรกรขายได้ ณ ไร่นา",
  },
  {
    name: "กรมการค้าภายใน (ราคาสินค้าเกษตร)",
    url: "https://www.dit.go.th/",
    description: "ราคาข้าว มันสำปะหลัง ข้าวโพด ปาล์มน้ำมัน",
  },
];
