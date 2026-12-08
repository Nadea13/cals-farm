import type { ActivityType, CropCategory } from "@/db/types";
import { addDaysIso } from "./thaiDate";

export interface CropTemplateStep {
  dayOffset: number;
  title: string;
  activityType: ActivityType;
  notes?: string;
}

export interface ThaiCropTemplate {
  id: string;
  name: string;
  cropCategory: CropCategory;
  durationDays: number;
  steps: CropTemplateStep[];
}

export const THAI_CROP_TEMPLATES: ThaiCropTemplate[] = [
  {
    id: "rice-120",
    name: "นาข้าวหอมมะลิ / กข (120 วัน)",
    cropCategory: "rice",
    durationDays: 120,
    steps: [
      { dayOffset: 0, title: "ไถเตรียมดิน-ทำเทือก", activityType: "land_prep" },
      { dayOffset: 7, title: "หว่านเมล็ดพันธุ์ข้าว + คุมเลน", activityType: "planting" },
      { dayOffset: 25, title: "ใส่ปุ๋ยแต่งหน้าครั้งที่ 1 (16-20-0 / 15-15-15)", activityType: "fertilizing" },
      { dayOffset: 45, title: "ตรวจเพลี้ยไฟ-หนอนกอ / พ่นป้องกัน", activityType: "spraying" },
      { dayOffset: 65, title: "ใส่ปุ๋ยรับท้องครั้งที่ 2 (ยูเรีย 46-0-0)", activityType: "fertilizing" },
      { dayOffset: 95, title: "ระบายน้ำออกก่อนเก็บเกี่ยว", activityType: "watering" },
      { dayOffset: 120, title: "เก็บเกี่ยวผลผลิต (รถเกี่ยวข้าว)", activityType: "harvesting" },
    ],
  },
  {
    id: "cassava-300",
    name: "มันสำปะหลัง (10 เดือน)",
    cropCategory: "field_crop",
    durationDays: 300,
    steps: [
      { dayOffset: 0, title: "ไถดะ-ไถแปร-ยกร่อง", activityType: "land_prep" },
      { dayOffset: 7, title: "ปลูกเสียบท่อนพันธุ์มันสำปะหลัง", activityType: "planting" },
      { dayOffset: 30, title: "ฉีดพ่นคุมวัชพืช/กำจัดหญ้า", activityType: "weeding" },
      { dayOffset: 60, title: "ใส่ปุ๋ยเร่งต้น-บำรุงหัว (15-7-18 / 15-15-15)", activityType: "fertilizing" },
      { dayOffset: 120, title: "ตรวจเพลี้ยแป้ง-ไรแดง", activityType: "inspection" },
      { dayOffset: 180, title: "ใส่ปุ๋ยระเบิดหัว (0-0-60)", activityType: "fertilizing" },
      { dayOffset: 300, title: "ขุดเก็บเกี่ยวผลผลิตส่งลานมัน", activityType: "harvesting" },
    ],
  },
  {
    id: "durian-annual",
    name: "สวนทุเรียน (รอบดูแลประจำปี)",
    cropCategory: "orchard",
    durationDays: 210,
    steps: [
      { dayOffset: 0, title: "ตัดแต่งกิ่งหลังเก็บเกี่ยว + ฟื้นต้น", activityType: "pruning" },
      { dayOffset: 21, title: "ใส่ปุ๋ยอินทรีย์+เคมี สะสมอาหาร", activityType: "fertilizing" },
      { dayOffset: 50, title: "พ่นฮอร์โมนเปิดตาดอก + งดน้ำกระตุ้นดอก", activityType: "spraying" },
      { dayOffset: 90, title: "ตัดแต่งดอกและช่วยผสมเกสร", activityType: "inspection" },
      { dayOffset: 130, title: "โยงกิ่งและห่อ/คัดขนาดผล", activityType: "pruning" },
      { dayOffset: 160, title: "ใส่ปุ๋ยบำรุงเนื้อ-เพิ่มความหวาน (13-13-21)", activityType: "fertilizing" },
      { dayOffset: 210, title: "ตัดทุเรียนรุ่นหลักส่งล้ง", activityType: "harvesting" },
    ],
  },
  {
    id: "corn-110",
    name: "ข้าวโพดเลี้ยงสัตว์ (110 วัน)",
    cropCategory: "field_crop",
    durationDays: 110,
    steps: [
      { dayOffset: 0, title: "ไถเตรียมดินและยกร่อง", activityType: "land_prep" },
      { dayOffset: 5, title: "หยอดเมล็ดพันธุ์ + ปุ๋ยรองพื้น", activityType: "planting" },
      { dayOffset: 20, title: "ตรวจหนอนกระทู้ข้าวโพดลายจุด", activityType: "spraying" },
      { dayOffset: 35, title: "ใส่ปุ๋ยแต่งหน้าครั้งที่ 1 + พรวนดินกลบโคน", activityType: "fertilizing" },
      { dayOffset: 110, title: "เก็บเกี่ยวข้าวโพดเลี้ยงสัตว์", activityType: "harvesting" },
    ],
  },
];

export function generateActivitiesFromTemplate(
  templateId: string,
  startDateIso: string
): { plannedDate: string; title: string; activityType: ActivityType; notes?: string }[] {
  const tpl = THAI_CROP_TEMPLATES.find((t) => t.id === templateId);
  if (!tpl) return [];
  return tpl.steps.map((step) => ({
    plannedDate: addDaysIso(startDateIso, step.dayOffset),
    title: step.title,
    activityType: step.activityType,
    notes: step.notes,
  }));
}
