"use client";

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  CalendarDays,
  Check,
  CheckCircle2,
  Compass,
  Lightbulb,
  MapPin,
  Package,
  Play,
  Printer,
  RotateCcw,
  Settings,
  Sprout,
  Tractor,
  Users,
  Wheat,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ComponentType } from "react";
import { FilterPillTabs, type FilterPillTabItem } from "@/components/ui/FilterPillTabs";
import { openTutorialTour } from "./FirstVisitTutorialModal";

type ChapterFilterId =
  | "all"
  | "getting-started"
  | "plots-map"
  | "cycles-breakeven"
  | "quick-ledger"
  | "calculators"
  | "inventory-labor"
  | "harvest-calendar-weather"
  | "reports-backup";

interface ChecklistItem {
  id: string;
  title: string;
  detail: string;
  href: string;
  linkLabel: string;
}

interface TutorialStep {
  title: string;
  description: string;
}

interface TutorialChapter {
  id: Exclude<ChapterFilterId, "all">;
  number: string;
  tabLabel: string;
  title: string;
  summary: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number; "aria-hidden"?: boolean }>;
  routeHref: string;
  routeLabel: string;
  steps: TutorialStep[];
  tipTitle: string;
  tips: string[];
}

const CHECKLIST_STORAGE_KEY = "cals-farm-tutorial-checklist";

const STARTER_CHECKLIST: readonly ChecklistItem[] = [
  {
    id: "profile-setup",
    title: "1. ตั้งค่าชื่อฟาร์ม จังหวัด และรูปแบบปี พ.ศ./ค.ศ.",
    detail: "ระบุจังหวัดเพื่อดึงพิกัดพยากรณ์อากาศ และเลือกรูปแบบปันส่วนค่าใช้จ่ายส่วนกลาง",
    href: "/settings",
    linkLabel: "ไปที่ตั้งค่า",
  },
  {
    id: "create-plot-map",
    title: "2. สร้างแปลงแรกและวาดขอบแปลงบนแผนที่ดาวเทียม",
    detail: "กด \"วัดจากแผนที่\" เพื่อปักหมุดมุมแปลงคำนวณ ไร่-งาน-ตร.ว. และโชว์กรอบจริงบนหน้าภาพรวม",
    href: "/plots",
    linkLabel: "ไปที่แปลงปลูก",
  },
  {
    id: "open-cycle",
    title: "3. เปิดรอบปลูกพร้อมตั้งเป้าหมายผลผลิตและราคาขาย",
    detail: "เข้าไปในรายละเอียดแปลง แล้วสร้างรอบปลูกเพื่อคำนวณราคาคุ้มทุนต่อกิโลกรัมอัตโนมัติ",
    href: "/plots",
    linkLabel: "เปิดรอบปลูก",
  },
  {
    id: "quick-record",
    title: "4. ลองกดปุ่ม \"+ จด\" เพื่อบันทึกรายจ่ายทันที",
    detail: "ระบุรายการ จำนวนเงิน วิธีจ่ายเงิน และเลือกลงแปลง หรือพูดภาษาไทยด้วยปุ่มไมโครโฟน",
    href: "/ledger",
    linkLabel: "ดูสมุดบัญชี",
  },
  {
    id: "try-calculators",
    title: "5. ทดลองสูตรคำนวณปุ๋ย/ยาพ่น และจุดคุ้มทุนด่วน",
    detail: "คำนวณอัตราผสมแม่ปุ๋ย NPK พ่นโดรน/ถัง 200 ลิตร หรือค่าเหมาไถ-เกี่ยวต่อไร่ก่อนลงมือจริง",
    href: "/calculators",
    linkLabel: "เปิดเครื่องคำนวณ",
  },
  {
    id: "backup-data",
    title: "6. สำรองข้อมูลเป็นไฟล์ JSON หรือพิมพ์รายงาน ธ.ก.ส.",
    detail: "ข้อมูลทั้งหมดเก็บในเครื่อง (Offline) จึงควรสำรองไฟล์ .json เก็บไว้เป็นระยะ",
    href: "/settings",
    linkLabel: "สำรองข้อมูล",
  },
];

const CHAPTERS: readonly TutorialChapter[] = [
  {
    id: "getting-started",
    number: "บทที่ 1",
    tabLabel: "เริ่มต้นใช้งาน",
    title: "เริ่มต้นตั้งค่าฟาร์มจริง & ตัวเลือกฟาร์มตัวอย่าง",
    summary:
      "เมื่อเปิดแอปครั้งแรก ระบบจะเริ่มเป็นฟาร์มเปล่าสะอาดของท่านโดยอัตโนมัติ พร้อมให้ตั้งชื่อฟาร์ม จังหวัด และวิธีปันส่วนต้นทุน หรือเปิดดูฟาร์มตัวอย่างได้ตามต้องการ",
    icon: Compass,
    routeHref: "/settings",
    routeLabel: "เปิดหน้าตั้งค่า",
    steps: [
      {
        title: "กำหนดข้อมูลพื้นฐานของฟาร์ม",
        description:
          "ไปที่ ตั้งค่า (ไอคอนฟันเฟืองมุมขวาบน) กรอกชื่อฟาร์ม ชื่อเจ้าของ และเลือกจังหวัด เพื่อให้หน้าจำลอง/อากาศดึงพิกัดพยากรณ์อากาศ 7 วันตรงพื้นที่จริง",
      },
      {
        title: "เลือกวิธีปันส่วนค่าใช้จ่ายส่วนกลาง",
        description:
          "เลือก \"ปันส่วนตามสัดส่วนพื้นที่ (ไร่-งาน-ตร.ว.)\" หากต้องการให้ค่าซ่อมปั๊ม/ค่าน้ำมันส่วนกลางเฉลี่ยเข้าแต่ละแปลงตามขนาดพื้นที่จริง หรือ \"หารเท่ากันทุกแปลง\" / \"ไม่ปันส่วน\"",
      },
      {
        title: "บันทึกเฉพาะช่องที่แก้ไข",
        description:
          "เมื่อแก้ไขช่องใดช่องหนึ่ง ปุ่ม \"บันทึกการตั้งค่า\" และ \"ยกเลิก\" จะปรากฏขึ้นใต้ช่องที่แก้ไขล่าสุดโดยตรง เพื่อป้องกันการกดบันทึกผิดพลาด",
      },
      {
        title: "ฟาร์มตัวอย่าง",
        description:
          "หากอยากดูตัวอย่างตัวเลขครบ 3 แปลงสุพรรณบุรี รอบปลูก สต็อก และบัญชี ให้กด \"เปิดใช้งานฟาร์มตัวอย่าง\" ในการ์ดฟาร์มตัวอย่างที่หน้าตั้งค่า แล้วค่อยกด \"ปิดฟาร์มตัวอย่างและเริ่มฟาร์มจริง\" เมื่อพร้อม",
      },
    ],
    tipTitle: "เคล็ดลับสำคัญ",
    tips: [
      "ข้อมูลทั้งหมดทำงานแบบ Offline-First เก็บใน IndexedDB บนเครื่องของผู้ใช้ ไม่ต้องต่อเน็ตตลอดเวลา",
      "เลือกธีม \"โหมดสว่าง (Precision Daylight)\" เมื่อจดงานกลางแจ้ง หรือ \"โหมดมืด (Obsidian Forest)\" เมื่อสรุปบัญชีช่วงค่ำ",
    ],
  },
  {
    id: "plots-map",
    number: "บทที่ 2",
    tabLabel: "แปลง & แผนที่ดาวเทียม",
    title: "สร้างแปลงปลูก วาดขอบแปลงจริงบนแผนที่ดาวเทียม",
    summary:
      "วาดกรอบแปลงบนภาพถ่ายดาวเทียมเพื่อคำนวณพื้นที่ไทย (ไร่-งาน-ตร.ว.) แบบ Geodesic และแสดงกรอบแปลงจริงบนหน้าภาพรวมทันที",
    icon: MapPin,
    routeHref: "/plots",
    routeLabel: "เปิดหน้าแปลงปลูก",
    steps: [
      {
        title: "เปิดฟอร์มสร้างแปลงใหม่",
        description:
          "ไปที่เมนู \"แปลงปลูก\" แล้วกด \"+ เพิ่มแปลงใหม่\" ระบุชื่อแปลง ประเภทพืช (พืชล้มลุก/รายรอบ หรือไม้ยืนต้น/สวนผลไม้) และสิทธิถือครอง (ที่ตัวเอง/เช่า/แบ่งผลผลิต)",
      },
      {
        title: "กด \"วัดจากแผนที่\" เพื่อปักหมุดขอบแปลง",
        description:
          "สามารถค้นหาชื่อตำบล/อำเภอ หรือกดปุ่มเป้า GPS เพื่อเลื่อนไปยังพิกัดแปลงจริง จากนั้นคลิกปักหมุดตามมุมแปลงอย่างน้อย 3 จุดขึ้นไป และลากหมุดเพื่อปรับแนวให้พอดีคันนา/รั้วสวน",
      },
      {
        title: "ยืนยันพื้นที่เข้าช่อง ไร่-งาน-ตร.ว.",
        description:
          "ระบบคำนวณพื้นที่เป็น ไร่-งาน-ตร.ว. และเส้นรอบรูปเป็นเมตรให้อัตโนมัติ กด \"ใช้พื้นที่และพิกัดนี้\" แล้วบันทึกแปลง",
      },
      {
        title: "ดูและแก้ไขขอบแปลงจากหน้าภาพรวม",
        description:
          "หน้าภาพรวม (/) จะแสดงแผนที่ดาวเทียมจริงพร้อมกรอบแปลงสีเขียว Avocado-Lime คลิกที่กรอบแปลงหรือปุ่ม \"แก้ขอบแปลง\" บนการ์ดแปลงที่เลือกเพื่อปรับแก้จุดมุมได้ทุกเมื่อ",
      },
    ],
    tipTitle: "เกณฑ์พื้นที่และการทำงานของแผนที่",
    tips: [
      "1 ไร่ = 4 งาน = 400 ตารางวา = 1,600 ตารางเมตร หากไม่มีอินเทอร์เน็ตโหลดภาพดาวเทียม ยังสามารถกรอกตัวเลข ไร่-งาน-ตร.ว. ด้วยตนเองได้ตลอด",
      "หากแบ่งผลผลิตกับเจ้าของที่ดิน หรือเช่าที่ดินเป็นรายปี แนะนำระบุค่าเช่าไว้ในข้อมูลแปลงเพื่อให้เห็นภาพรวมการลงทุนชัดเจน",
    ],
  },
  {
    id: "cycles-breakeven",
    number: "บทที่ 3",
    tabLabel: "รอบปลูก & จุดคุ้มทุน",
    title: "เปิดรอบปลูก (Cycle) และติดตามต้นทุนต่อกิโลกรัม",
    summary:
      "1 แปลงสามารถทำได้หลายรอบปลูกตามฤดูกาล (เช่น นาปี 69, นาปรัง 70) เพื่อแยกวัดผลกำไร-ขาดทุน และจุดคุ้มทุนของแต่ละรอบอย่างแม่นยำ",
    icon: Sprout,
    routeHref: "/plots",
    routeLabel: "จัดการรอบปลูก",
    steps: [
      {
        title: "เปิดดูรายละเอียดแปลงที่ต้องการ",
        description:
          "กดปุ่ม \"ดูรายละเอียด\" หรือเลือกแปลงจากหน้า \"แปลงปลูก\" เพื่อเข้าสู่หน้ารายละเอียดเฉพาะแปลงนั้น (/plots/[id])",
      },
      {
        title: "สร้างรอบปลูกใหม่",
        description:
          "กดเปิดรอบปลูก ตั้งชื่อรอบ ชนิดพืช วันที่เริ่มปลูก วันคาดเก็บเกี่ยว พร้อมเป้าหมายผลผลิต (กก.) และราคาขายคาดการณ์ (บาท/กก.)",
      },
      {
        title: "ตั้งค่าระยะปลูกสำหรับไม้ยืนต้น (สวนทุเรียน/ผลไม้)",
        description:
          "หากเป็นแปลงไม้ยืนต้นที่เพิ่งลงปลูกใหม่และยังไม่ให้ผลผลิต สามารถเลือกโหมดระยะตั้งตัว/ดูแลรักษาเพื่อแยกติดตามต้นทุนลงทุนระยะยาวได้",
      },
      {
        title: "ปิดรอบเมื่อเก็บเกี่ยวเสร็จสิ้น",
        description:
          "เมื่อขายผลผลิตครบแล้ว สามารถปิดรอบเพื่อบันทึกผลการดำเนินงานจริงของรอบนั้นไว้เปรียบเทียบกับฤดูกาลถัดไปในตารางเปรียบเทียบหน้าภาพรวม",
      },
    ],
    tipTitle: "สูตรคำนวณที่ควรรู้",
    tips: [
      "ราคาคุ้มทุน (บาท/กก.) = ต้นทุนรวมทั้งหมด (ต้นทุนตรง + ส่วนกลางปันส่วน) ÷ ปริมาณผลผลิต (ใช้ผลผลิตจริงหากขายแล้ว หรือเป้าหมายผลผลิตหากยังไม่เก็บเกี่ยว)",
      "ต้นทุนต่อไร่ = ต้นทุนรวม ÷ จำนวนไร่ของแปลง ช่วยเทียบประสิทธิภาพระหว่างแปลงใหญ่กับแปลงเล็กได้ตรงกัน",
    ],
  },
  {
    id: "quick-ledger",
    number: "บทที่ 4",
    tabLabel: "ปุ่ม \"+ จด\" & บัญชี",
    title: "จดรายจ่ายด่วนด้วยปุ่ม \"+ จด\" และจัดการบัญชี 4 แท็บ",
    summary:
      "บันทึกได้ทุกที่ทุกหน้าผ่านปุ่มลอย \"+ จด\" พร้อมแยกบัญชีอย่างโปร่งใสระหว่างต้นทุนแปลง กระแสเงินสด และหนี้สิน",
    icon: BookOpen,
    routeHref: "/ledger",
    routeLabel: "เปิดสมุดบัญชี",
    steps: [
      {
        title: "ใช้ปุ่มลอย \"+ จด\" ที่มุมขวาล่างได้จากทุกหน้า",
        description:
          "กด \"+ จด\" เลือกปุ่มลัดที่ใช้บ่อย หรือพิมพ์/กดปุ่มไมโครโฟนพูดภาษาไทย (เช่น \"ค่าน้ำมันตัดหญ้า\") ใส่จำนวนเงิน หมวดหมู่ และวิธีจ่ายเงิน",
      },
      {
        title: "เลือกลงแปลง หรือค่าใช้จ่ายส่วนกลาง",
        description:
          "หากเลือกแปลงและรอบปลูก รายจ่ายจะเข้า \"ต้นทุนตรงแปลง\" ทันที หากเลือกส่วนกลาง ระบบจะนำไปปันส่วนเข้าแต่ละแปลงตามวิธีที่ตั้งไว้",
      },
      {
        title: "ตรวจสอบสมุดบัญชี 4 แท็บในหน้า /ledger",
        description:
          "สลับดูได้ 4 มุมมอง: (1) ต้นทุน & รายได้แปลง (2) กระแสเงินสดเข้า-ออก (3) ค่าใช้จ่ายส่วนกลาง และ (4) เงินเชื่อร้านเกษตร & ธ.ก.ส.",
      },
      {
        title: "บันทึกหนี้ร้านเกษตรและจ่ายคืนงวด",
        description:
          "รายจ่ายที่เลือกวิธีจ่ายเป็น \"เซ็นเงินเชื่อร้านเกษตร\" จะบันทึกต้นทุนแปลงทันที แต่ยังไม่หักเงินสดจนกว่าจะบันทึกชำระหนี้จริงในแท็บหนี้สิน",
      },
    ],
    tipTitle: "แยกความต่างระหว่าง \"ต้นทุนแปลง\" กับ \"กระแสเงินสด\"",
    tips: [
      "ซื้อปุ๋ยเข้าสต็อก 10,000 บ. = เงินสดออกทันที แต่ยังไม่เป็นต้นทุนแปลงจนกว่าจะเบิกใช้ลงแปลงจริง",
      "เซ็นปุ๋ยร้านเกษตร = เข้าต้นทุนแปลงทันที แต่เงินสดยังไม่ออกจนกว่าจะชำระคืนร้านเกษตรหรือ ธ.ก.ส.",
    ],
  },
  {
    id: "calculators",
    number: "บทที่ 5",
    tabLabel: "เครื่องคำนวณ 6 สูตร",
    title: "เครื่องคำนวณงานเกษตรไทยครบชุด 6 สูตร",
    summary:
      "รวมสูตรคำนวณเฉพาะทางเกษตรไทย ทั้งแปลงหน่วยพื้นที่ ผสมแม่ปุ๋ย ผสมยาพ่นโดรน เมล็ดพันธุ์ ค่าเหมาไถ-เกี่ยว และคำนวณจุดคุ้มทุนด่วน",
    icon: Calculator,
    routeHref: "/calculators",
    routeLabel: "เปิดเครื่องคำนวณ",
    steps: [
      {
        title: "แปลงพื้นที่ไทย (ไร่-งาน-ตร.ว. ↔ ตารางเมตร/เฮกตาร์)",
        description:
          "ป้อนพื้นที่ ไร่-งาน-ตร.ว. หรือตร.ม. เพื่อแปลงหน่วยมาตรฐานทันที ใช้ตรวจสอบก่อนซื้อปุ๋ย ยา หรือจ้างรถไถ-รถเกี่ยว",
      },
      {
        title: "ผสมแม่ปุ๋ย NPK และผสมยาพ่น/โดรน",
        description:
          "สูตรแม่ปุ๋ยช่วยเทียบสูตร N-P-K จากแม่ปุ๋ย 46-0-0, 18-46-0, 0-0-60 ส่วนสูตรพ่นยาคำนวณปริมาณน้ำและตัวยาตามขนาดถัง (เช่น 200 ลิตร หรือถังโดรน) และจำนวนไร่",
      },
      {
        title: "คำนวณเมล็ดพันธุ์/กล้า/ระยะปลูก และค่าเหมาไถ-เกี่ยว",
        description:
          "คำนวณจำนวนต้นต่อไร่จากระยะห่างระหว่างแถว×ระหว่างต้น และคำนวณค่าจ้างรถไถ/รถเกี่ยวต่อไร่พร้อมเทียบต้นทุนรวมทั้งแปลง",
      },
      {
        title: "จุดคุ้มทุนด่วน (Quick Breakeven)",
        description:
          "กรอกต้นทุนรวมที่คาดการณ์และผลผลิตคาดหวัง เพื่อประเมินราคาขายขั้นต่ำ (บาท/กก.) และผลผลิตขั้นต่ำที่ต้องทำให้ได้เพื่อไม่ให้ขาดทุน",
      },
    ],
    tipTitle: "วิธีกรองสูตรให้เร็วขึ้น",
    tips: [
      "ใช้แถบแท็บด้านบน (ทั้งหมด, แปลงพื้นที่ไทย, ผสมแม่ปุ๋ย NPK, ผสมยาพ่น/โดรน ฯลฯ) เลื่อนดูหรือกดโฟกัสเฉพาะเครื่องมือที่ต้องใช้หน้าแปลงได้เลย",
    ],
  },
  {
    id: "inventory-labor",
    number: "บทที่ 6",
    tabLabel: "สต็อก & ค่าแรง",
    title: "จัดการคลังปุ๋ย-ยา (ต้นทุนถัวเฉลี่ย) และคนงาน & ค่าแรง",
    summary:
      "คุมสต็อกปุ๋ย/สารเคมีไม่ให้คำนวณต้นทุนซ้ำซ้อน พร้อมจดวันทำงาน เบิกล่วงหน้า และหักยอดสุทธิจ่ายคนงานได้อย่างแม่นยำ",
    icon: Package,
    routeHref: "/inventory",
    routeLabel: "เปิดคลังสต็อก",
    steps: [
      {
        title: "รับเข้าคลังสต็อกปุ๋ย/ยา (/inventory)",
        description:
          "สร้างรายการสินค้า (เช่น ปุ๋ยยูเรีย 46-0-0, ยาคุมหญ้า) พร้อมจุดแจ้งเตือนใกล้หมด และบันทึกรับเข้าสต็อกพร้อมราคาซื้อต่อหน่วย ระบบจะคำนวณต้นทุนเฉลี่ย (Weighted Average Cost) ให้อัตโนมัติ",
      },
      {
        title: "เบิกใช้ลงแปลงเพื่อคิดต้นทุนตรงแม่นยำ",
        description:
          "เมื่อนำปุ๋ย/ยาไปใส่แปลง ให้กด \"เบิกใช้ลงแปลง\" เลือกแปลงและรอบปลูก ระบบจะตัดสต็อกและบันทึกต้นทุนตรงเข้าแปลงตามราคาต้นทุนเฉลี่ยจริงโดยไม่คิดเงินซ้ำ",
      },
      {
        title: "ลงทะเบียนคนงาน & อัตราค่าแรง (/labor)",
        description:
          "เพิ่มรายชื่อคนงาน ค่าแรงมาตรฐานรายวัน หรือค่าจ้างเหมา เพื่อเตรียมบันทึกการทำงานรายวัน",
      },
      {
        title: "จดวันทำงาน & เงินเบิกล่วงหน้า",
        description:
          "เลือกคนงาน แปลงที่ทำ จำนวนวัน/เหมางาน หรือบันทึกยอดเบิกล่วงหน้า เพื่อให้ยอดสุทธิคงเหลือจ่ายอัตโนมัติและโอนเป็นต้นทุนแรงงานเข้าแปลง",
      },
    ],
    tipTitle: "แจ้งเตือนสต็อกต่ำอัตโนมัติ",
    tips: [
      "รายการที่เหลือต่ำกว่าจุดเตือน (Reorder Level) จะขึ้นป้ายเตือนสีส้มบนการ์ด \"รายการที่ต้องติดตาม\" ในหน้าภาพรวมทันที",
    ],
  },
  {
    id: "harvest-calendar-weather",
    number: "บทที่ 7",
    tabLabel: "ขายผลผลิต ปฏิทิน & อากาศ",
    title: "บันทึกขายผลผลิต ปฏิทิน พ.ศ. และจำลอง What-if & อากาศ",
    summary:
      "คำนวณหักความชื้น/สิ่งเจือปนตอนขายจริง วางแผนงานเกษตรบนปฏิทิน พ.ศ. และจำลองสถานการณ์ราคา-ผลผลิตล่วงหน้าพร้อมดูพยากรณ์อากาศ",
    icon: Wheat,
    routeHref: "/harvest",
    routeLabel: "เปิดหน้าขายผลผลิต",
    steps: [
      {
        title: "บันทึกขายผลผลิตพร้อมหักความชื้น (/harvest)",
        description:
          "กรอกน้ำหนักชั่งสด (กก.) เปอร์เซ็นต์หักความชื้น/สิ่งเจือปน และราคารับซื้อต่อ กก. ระบบคำนวณน้ำหนักสุทธิ ยอดรับสุทธิ และอัปเดตรายรับเข้าแปลง-รอบปลูกให้อัตโนมัติ",
      },
      {
        title: "วางแผนกิจกรรมบนปฏิทิน พ.ศ. (/calendar)",
        description:
          "จดกำหนดการใส่ปุ๋ย พ่นยา ฉีดโดรน หรือวันเก็บเกี่ยว กิจกรรมถัดไปที่ยังไม่ทำจะนับถอยหลังเป็น \"รอบงานถัดไป\" บนหน้าภาพรวม",
      },
      {
        title: "ทดลองปรับราคา-ผลผลิตด้วย What-if & อากาศ (/simulator)",
        description:
          "เลื่อนสไลเดอร์ทดสอบผลกระทบต่อกำไรและจุดคุ้มทุนหากราคาขายหรือต้นทุนปุ๋ยเปลี่ยน ±30% พร้อมบันทึกเปรียบเทียบราคารับซื้อจากล้ง/โรงสีใกล้บ้าน",
      },
      {
        title: "ตรวจพยากรณ์อากาศ 7 วันก่อนฉีดพ่น/ใส่ปุ๋ย",
        description:
          "หน้า What-if & อากาศ ดึงพยากรณ์อากาศรายวันและแสดงคำแนะนำภาคสนาม เช่น ความเสี่ยงฝนชะล้างปุ๋ยหรือช่วงเหมาะสมสำหรับพ่นโดรน",
      },
    ],
    tipTitle: "ตัวช่วยตัดสินใจก่อนตัดขาย",
    tips: [
      "ใช้การ์ดบันทึกราคารับซื้อในพื้นที่บนหน้า /simulator เพื่อเปรียบเทียบราคาสุทธิหลังหักความชื้นจากหลายล้ง/โรงสีก่อนตกลงขาย",
    ],
  },
  {
    id: "reports-backup",
    number: "บทที่ 8",
    tabLabel: "รายงาน ธ.ก.ส. & สำรองข้อมูล",
    title: "พิมพ์สรุปยื่น ธ.ก.ส. และสำรองข้อมูล Excel / CSV / JSON",
    summary:
      "เตรียมเอกสารต้นทุน-รายรับอย่างเป็นระบบสำหรับยื่นสินเชื่อเกษตร หรือส่งออกไฟล์ไปวิเคราะห์ต่อและสำรองข้อมูลปลอดภัยบนเครื่องท่านเอง",
    icon: Printer,
    routeHref: "/reports/print",
    routeLabel: "เปิดหน้าพิมพ์สรุป ธ.ก.ส.",
    steps: [
      {
        title: "พิมพ์รายงานสรุปผลประกอบการยื่น ธ.ก.ส. (/reports/print)",
        description:
          "เลือกขอบเขตฟาร์มหรือรายแปลง ดูตารางต้นทุน-รายรับ แผนการปลูก และภาระหนี้สินในรูปแบบพร้อมพิมพ์ A4 (หรือ Save as PDF จากเบราว์เซอร์)",
      },
      {
        title: "ส่งออก Excel (.xlsx) และ CSV",
        description:
          "ในหน้าตั้งค่า สามารถกดส่งออกสรุปฟาร์มเป็นไฟล์ .xlsx หลายชีต หรือส่งออกรายการบัญชีทั้งหมดเป็น .csv เปิดใน Excel / Google Sheets ได้ทันที",
      },
      {
        title: "สำรองข้อมูลทั้งหมดเป็น .json เป็นประจำ",
        description:
          "กด \"สำรองข้อมูลทั้งหมด (.json)\" เพื่อเก็บไฟล์ฐานข้อมูลทั้งหมด (รวมพิกัดขอบแปลง สต็อก แรงงาน และรูปแนบ) ไว้ใน Google Drive หรือ Line Keep",
      },
      {
        title: "กู้คืนข้อมูลข้ามเครื่องได้ภายในคลิกเดียว",
        description:
          "เมื่อเปลี่ยนมือถือหรือล้างเบราว์เซอร์ เพียงเปิดหน้าตั้งค่า -> กด \"กู้คืนข้อมูลจากไฟล์ (.json)\" เลือกไฟล์ที่สำรองไว้ ข้อมูลทั้งหมดจะกลับมาครบถ้วน",
      },
    ],
    tipTitle: "ป้องกันข้อมูลหายเมื่อล้างแคชเบราว์เซอร์",
    tips: [
      "เพราะ Cals Farm เก็บข้อมูลใน IndexedDB ของเบราว์เซอร์โดยตรง ไม่ส่งขึ้นเซิร์ฟเวอร์ภายนอก จึงแนะนำให้สำรองไฟล์ .json อย่างน้อยเดือนละ 1 ครั้ง",
    ],
  },
];

const CHAPTER_TAB_ITEMS: readonly FilterPillTabItem<ChapterFilterId>[] = [
  { id: "all", label: "ทั้งหมด", icon: BookOpen, count: CHAPTERS.length },
  { id: "getting-started", label: "เริ่มต้น", icon: Compass },
  { id: "plots-map", label: "แปลง & แผนที่", icon: MapPin },
  { id: "cycles-breakeven", label: "รอบปลูก", icon: Sprout },
  { id: "quick-ledger", label: "ปุ่ม + จด & บัญชี", icon: Tractor },
  { id: "calculators", label: "คำนวณ 6 สูตร", icon: Calculator },
  { id: "inventory-labor", label: "สต็อก & ค่าแรง", icon: Users },
  { id: "harvest-calendar-weather", label: "ขาย ปฏิทิน อากาศ", icon: CalendarDays },
  { id: "reports-backup", label: "ธ.ก.ส. & สำรอง", icon: Printer },
];

export function FarmTutorialGuide() {
  const [selectedChapter, setSelectedChapter] = useState<ChapterFilterId>("all");
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setCheckedIds(parsed.filter((v): v is string => typeof v === "string"));
        }
      }
    } catch {
      // ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {
      // ignore storage errors
    }
  }, [checkedIds, hydrated]);

  const toggleChecklist = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resetChecklist = () => {
    setCheckedIds([]);
  };

  const completedCount = STARTER_CHECKLIST.filter((item) => checkedIds.includes(item.id)).length;
  const progressPercent = Math.round((completedCount / STARTER_CHECKLIST.length) * 100);

  const visibleChapters =
    selectedChapter === "all"
      ? CHAPTERS
      : CHAPTERS.filter((chapter) => chapter.id === selectedChapter);

  const activeSingleIndex =
    selectedChapter === "all"
      ? -1
      : CHAPTERS.findIndex((chapter) => chapter.id === selectedChapter);
  const prevChapter = activeSingleIndex > 0 ? CHAPTERS[activeSingleIndex - 1] : null;
  const nextChapter =
    activeSingleIndex >= 0 && activeSingleIndex < CHAPTERS.length - 1
      ? CHAPTERS[activeSingleIndex + 1]
      : null;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="ui-tag mb-2 border border-[var(--accent)]/35 bg-[var(--accent-soft)] text-[var(--accent)]">
            <BookOpen aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5" />
            <span>คู่มือเริ่มต้นใช้งาน Cals Farm</span>
          </span>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
            คู่มือการใช้งาน Cals Farm แบบละเอียด
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            ครบทุกขั้นตอนตั้งแต่สร้างแปลง วาดกรอบแผนที่ดาวเทียม จดบัญชีด้วยปุ่ม + จด ไปจนถึงสรุปยื่น ธ.ก.ส.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openTutorialTour}
            className="btn-field btn-secondary h-10 min-h-0 px-4 text-xs"
          >
            <Play aria-hidden="true" strokeWidth={1.5} className="h-4 w-4 text-[var(--accent)]" />
            <span>เล่นทัวร์สอนใช้งาน</span>
          </button>
          <Link href="/plots" className="btn-field btn-primary h-10 min-h-0 px-4 text-xs">
            <MapPin aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
            <span>เริ่มสร้างแปลงแรก</span>
          </Link>
          <Link href="/settings" className="btn-field btn-secondary h-10 min-h-0 px-4 text-xs">
            <Settings aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            <span>ตั้งค่า / ฟาร์มตัวอย่าง</span>
          </Link>
        </div>
      </div>

      {/* 6-Step Interactive Checklist */}
      <section aria-label="เช็กลิสต์เริ่มต้นใช้งาน" className="surface-card space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              เช็กลิสต์เริ่มต้นฟาร์มจริง (6 ขั้นตอน)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              ติ๊กทำทีละขั้นเพื่อตั้งค่าระบบให้พร้อมคำนวณต้นทุนอัตโนมัติ (บันทึกสถานะไว้ในเครื่อง)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono-num ui-tag border border-[var(--border-hairline)] bg-[var(--bg-raised)] text-[var(--text-primary)]">
              <CheckCircle2 aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>
                {completedCount} / {STARTER_CHECKLIST.length} ขั้นตอน
              </span>
            </span>
            {completedCount > 0 && (
              <button
                type="button"
                onClick={resetChecklist}
                className="btn-field btn-ghost !min-h-0 h-8 px-3 text-xs"
              >
                <RotateCcw aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5" />
                <span>รีเซ็ตเช็กลิสต์</span>
              </button>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-raised)]">
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {STARTER_CHECKLIST.map((item) => {
            const checked = checkedIds.includes(item.id);
            return (
              <div
                key={item.id}
                className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                  checked
                    ? "border-[var(--accent)]/45 bg-[var(--accent-soft)]/50"
                    : "border-[var(--border-hairline)] bg-[var(--bg-raised)]/60"
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleChecklist(item.id)}
                  aria-pressed={checked}
                  className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
                >
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      checked
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[#0d120b]"
                        : "border-[var(--border-strong)] bg-[var(--bg-card)] text-transparent"
                    }`}
                  >
                    <Check aria-hidden="true" strokeWidth={2.25} className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0">
                    <span
                      className={`block text-sm font-semibold ${
                        checked
                          ? "text-[var(--text-secondary)] line-through"
                          : "text-[var(--text-primary)]"
                      }`}
                    >
                      {item.title}
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-[var(--text-secondary)]">
                      {item.detail}
                    </span>
                  </span>
                </button>
                <Link
                  href={item.href}
                  className="btn-field btn-secondary !min-h-0 h-8 shrink-0 px-3 text-[11px]"
                >
                  <span>{item.linkLabel}</span>
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Chapter Filter Pills */}
      <FilterPillTabs
        items={CHAPTER_TAB_ITEMS}
        value={selectedChapter}
        onChange={setSelectedChapter}
        ariaLabel="เลือกหมวดคู่มือการใช้งาน"
      />

      {/* Detailed Chapter Cards */}
      <div className="space-y-4 sm:space-y-6">
        {visibleChapters.map((chapter) => {
          const Icon = chapter.icon;
          return (
            <article
              key={chapter.id}
              className="surface-card space-y-4 p-4 sm:space-y-5 sm:p-6"
            >
              <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--accent)]/35 bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Icon aria-hidden={true} strokeWidth={1.75} className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-raised)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                        {chapter.number}
                      </span>
                      <span className="text-xs font-medium text-[var(--text-muted)]">
                        {chapter.tabLabel}
                      </span>
                    </div>
                    <h2 className="mt-1 text-lg font-semibold text-[var(--text-primary)]">
                      {chapter.title}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {chapter.summary}
                    </p>
                  </div>
                </div>
                <Link
                  href={chapter.routeHref}
                  className="btn-field btn-primary !min-h-0 h-9 shrink-0 px-4 text-xs"
                >
                  <span>{chapter.routeLabel}</span>
                  <ArrowRight aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5" />
                </Link>
              </div>

              <ol className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {chapter.steps.map((step, idx) => (
                  <li
                    key={step.title}
                    className="flex items-start gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-raised)]/55 p-3.5"
                  >
                    <span className="font-mono-num flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent)]">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        {step.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {step.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)]/45 p-3.5 sm:p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
                  <Lightbulb aria-hidden="true" strokeWidth={1.75} className="h-4 w-4 shrink-0" />
                  <span>{chapter.tipTitle}</span>
                </div>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {chapter.tips.map((tip) => (
                    <li key={tip} className="flex items-start gap-2">
                      <span className="status-dot mt-1.5 bg-[var(--accent)]" aria-hidden="true" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {selectedChapter !== "all" && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
                  {prevChapter ? (
                    <button
                      type="button"
                      onClick={() => setSelectedChapter(prevChapter.id)}
                      className="btn-field btn-secondary !min-h-0 h-9 px-4 text-xs"
                    >
                      <ArrowLeft aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5" />
                      <span>
                        {prevChapter.number}: {prevChapter.tabLabel}
                      </span>
                    </button>
                  ) : (
                    <span />
                  )}

                  {nextChapter && (
                    <button
                      type="button"
                      onClick={() => setSelectedChapter(nextChapter.id)}
                      className="btn-field btn-secondary !min-h-0 h-9 px-4 text-xs"
                    >
                      <span>
                        {nextChapter.number}: {nextChapter.tabLabel}
                      </span>
                      <ArrowRight aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
