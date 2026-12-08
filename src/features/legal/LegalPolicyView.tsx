"use client";

import {
  ArrowLeft,
  BookOpen,
  CloudOff,
  Cookie,
  FileText,
  HardDrive,
  Scale,
  Settings,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { FilterPillTabs, type FilterPillTabItem } from "@/components/ui/FilterPillTabs";

type LegalTab = "all" | "privacy" | "terms";

const LEGAL_TABS: readonly FilterPillTabItem<LegalTab>[] = [
  { id: "all", label: "ทั้งหมด", icon: FileText },
  { id: "privacy", label: "นโยบายความเป็นส่วนตัว (PDPA)", icon: ShieldCheck },
  { id: "terms", label: "ข้อกำหนด & ข้อจำกัดความรับผิดชอบ", icon: Scale },
];

const KEY_HIGHLIGHTS = [
  {
    title: "เก็บข้อมูลในเครื่อง 100%",
    description:
      "ข้อมูลแปลงปลูก พิกัดกรอบแปลง บัญชี สต็อก และหนี้สินทั้งหมดเก็บใน IndexedDB / localStorage บนเครื่องของท่าน ไม่ส่งขึ้นเซิร์ฟเวอร์ผู้พัฒนา",
    icon: HardDrive,
  },
  {
    title: "ไม่ใช้คุกกี้ติดตามโฆษณา",
    description:
      "ไม่มี Tracking Cookie, Google Analytics หรือตัวติดตามพฤติกรรมเพื่อโฆษณา จึงเข้าใช้งานได้ทันทีโดยไม่รบกวนด้วยป๊อปอัปคุกกี้",
    icon: Cookie,
  },
  {
    title: "ขอสิทธิ์เฉพาะเมื่อกดใช้",
    description:
      "ตำแหน่ง GPS ไมโครโฟนพูดภาษาไทย หรือการเลือกไฟล์แนบจะทำงานเฉพาะตอนท่านกดปุ่มเองเท่านั้น ไม่ดึงข้อมูลเบื้องหลัง",
    icon: CloudOff,
  },
] as const;

const PRIVACY_SECTIONS = [
  {
    title: "1.1 การจัดเก็บข้อมูลในอุปกรณ์ (Local-First Storage)",
    body: "Cals Farm ออกแบบให้ทำงานแบบออฟไลน์เป็นหลัก ข้อมูลฟาร์ม แปลงปลูก รอบปลูก รายรับ-รายจ่าย สต็อกปุ๋ย-ยา แรงงาน รูปใบเสร็จ และไฟล์สำรองทั้งหมดถูกจัดเก็บบนอุปกรณ์ของท่านผ่าน IndexedDB (Dexie.js) โดยไม่มีระบบสมัครสมาชิก ไม่มีระบบล็อกอิน และผู้พัฒนาไม่สามารถเข้าถึงหรือเรียกดูข้อมูลฟาร์มของท่านได้",
  },
  {
    title: "1.2 คุกกี้และข้อมูลจำเป็นในเบราว์เซอร์ (localStorage)",
    body: "แอปพลิเคชันไม่ใช้คุกกี้เพื่อการตลาดหรือวิเคราะห์พฤติกรรม แต่ใช้พื้นที่จัดเก็บในเบราว์เซอร์ (localStorage) เฉพาะค่าที่จำเป็นต่อการใช้งาน ได้แก่ ธีมสว่าง/มืด (cals-farm-theme), สถานะการอ่านทัวร์เริ่มต้น (cals-farm-onboarding-seen), เช็กลิสต์คู่มือ (cals-farm-tutorial-checklist) และสถานะตัวเลือกเสริมฟาร์มตัวอย่าง (cals-farm-demo-opt-in)",
  },
  {
    title: "1.3 การเชื่อมต่อบริการภายนอกเฉพาะฟีเจอร์ออนไลน์",
    body: "เมื่อเชื่อมต่ออินเทอร์เน็ตและเปิดใช้งานบางฟีเจอร์ เบราว์เซอร์ของท่านจะส่งคำขอไปยังบริการภายนอกที่เกี่ยวข้องโดยตรง (ไม่แนบชื่อฟาร์ม รายการบัญชี หรือข้อมูลส่วนบุคคลอื่นไปด้วย) ได้แก่: (ก) Esri World Imagery และ OpenStreetMap สำหรับโหลดภาพแผนที่ดาวเทียม/ถนน (ข) OpenStreetMap Nominatim สำหรับค้นหาชื่อตำบล/อำเภอ และ (ค) Open-Meteo สำหรับดึงพยากรณ์อากาศ 7 วันตามพิกัดจังหวัดที่เลือก",
  },
  {
    title: "1.4 สิทธิ์อุปกรณ์ (GPS, ไมโครโฟน และไฟล์)",
    body: "สิทธิ์เข้าถึงพิกัด GPS บนแผนที่วัดแปลง สิทธิ์ไมโครโฟนสำหรับพูดบันทึกข้อความภาษาไทย (Web Speech API) และการเลือกไฟล์รูปภาพหรือไฟล์กู้คืน .json จะร้องขอเฉพาะเมื่อท่านกดปุ่มใช้งานด้วยตนเอง ท่านสามารถปฏิเสธหรือเพิกถอนสิทธิ์ได้ทุกเมื่อในการตั้งค่าเบราว์เซอร์",
  },
  {
    title: "1.5 สิทธิ์ในการควบคุม ส่งออก และลบข้อมูลของคุณ (PDPA)",
    body: "ท่านเป็นเจ้าของข้อมูลในเครื่องทั้งหมดแต่เพียงผู้เดียว สามารถดู แก้ไข ส่งออกข้อมูลทั้งหมดเป็นไฟล์ .json / .xlsx / .csv หรือกด \"ล้างข้อมูลเริ่มฟาร์มใหม่\" เพื่อลบข้อมูลทั้งหมดออกจากเบราว์เซอร์ได้ทันทีจากหน้า ตั้งค่า",
  },
] as const;

const TERMS_SECTIONS = [
  {
    title: "2.1 ลักษณะการให้บริการ",
    body: "Cals Farm ให้บริการในลักษณะที่เป็นอยู่ (As-Is) เพื่อช่วยเกษตรกรคำนวณต้นทุน จดบัญชี และวางแผนการผลิต โดยไม่คิดค่าใช้จ่ายและไม่ต้องสร้างบัญชีผู้ใช้ ท่านสามารถเลือกเปิดใช้ข้อมูลตัวอย่าง (ฟาร์มตัวอย่าง) เป็นตัวเลือกเสริมสำหรับทดลองศึกษาได้ตลอดเวลาในหน้า ตั้งค่า",
  },
  {
    title: "2.2 ความรับผิดชอบในการสำรองข้อมูล",
    body: "เนื่องจากระบบไม่ได้จัดเก็บข้อมูลไว้บนเซิร์ฟเวอร์กลาง หากท่านล้างข้อมูลเว็บไซต์ (Clear Site Data) เปลี่ยนอุปกรณ์ หรือเครื่องสูญหาย ข้อมูลที่บันทึกไว้จะหายไปด้วยและผู้พัฒนาไม่สามารถกู้คืนให้ได้ จึงขอแนะนำให้กด \"สำรองข้อมูลทั้งหมด (.json)\" เก็บไว้นอกเครื่องเป็นประจำ",
  },
  {
    title: "2.3 ข้อจำกัดความรับผิดชอบด้านสูตรเกษตร แผนที่ และพยากรณ์อากาศ",
    body: "ผลการคำนวณจากเครื่องมือผสมแม่ปุ๋ย ยาพ่น/โดรน เมล็ดพันธุ์ ค่าเหมา จุดคุ้มทุน รวมถึงการวัดพื้นที่ ไร่-งาน-ตร.ว. จากภาพดาวเทียม และคำแนะนำพยากรณ์อากาศเป็นเพียงเครื่องมือช่วยประเมินเบื้องต้นเท่านั้น ท่านควรตรวจสอบอัตราการใช้บนฉลากสินค้า เอกสารสิทธิ์ที่ดิน (เช่น โฉนด/น.ส.3) และสภาพอากาศ/สภาพแปลงจริงก่อนตัดสินใจปฏิบัติงานทุกครั้ง",
  },
  {
    title: "2.4 ข้อจำกัดความรับผิดชอบด้านบัญชีและเอกสารยื่น ธ.ก.ส.",
    body: "สรุปตัวเลขต้นทุน-รายรับ กระแสเงินสด หนี้สิน และหน้ารายงานสำหรับพิมพ์ยื่น ธ.ก.ส. จัดทำขึ้นเพื่อช่วยให้ท่านรวบรวมข้อมูลได้อย่างเป็นระบบ ไม่ถือเป็นเอกสารรับรองทางบัญชี งบการเงินตรวจสอบรับรอง หรือคำแนะนำทางกฎหมาย/ภาษีอย่างเป็นทางการ กรุณาตรวจสอบยอดตัวเลขกับหลักฐานการเงินจริงก่อนยื่นต่อสถาบันการเงิน",
  },
  {
    title: "2.5 การปรับปรุงนโยบายและข้อกำหนดในอนาคต",
    body: "หากในอนาคตระบบมีการเพิ่มฟีเจอร์ออนไลน์ใหม่ เช่น ระบบสมาชิก ซิงก์ข้อมูลคลาวด์ หรือตัววิเคราะห์สถิติ ผู้พัฒนาจะปรับปรุงข้อความในหน้านี้และแจ้งเตือนอย่างชัดเจนก่อนเก็บหรือประมวลผลข้อมูลส่วนบุคคลเพิ่มเติม",
  },
] as const;

export function LegalPolicyView() {
  const [activeTab, setActiveTab] = useState<LegalTab>("all");

  const showPrivacy = activeTab === "all" || activeTab === "privacy";
  const showTerms = activeTab === "all" || activeTab === "terms";

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="ui-tag mb-2 border border-[var(--accent)]/35 bg-[var(--accent-soft)] text-[var(--accent)]">
            <ShieldCheck aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5" />
            <span>นโยบายและข้อกำหนดการใช้งาน</span>
          </span>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
            ความเป็นส่วนตัว &amp; ข้อกำหนดการใช้งาน
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            โครงสร้าง Local-First / Offline-First เก็บข้อมูลในเครื่องผู้ใช้ 100% · อัปเดตล่าสุด พ.ศ. 2569
          </p>
        </div>

        <Link href="/settings" className="btn-field btn-secondary h-10 min-h-0 shrink-0 px-4 text-xs">
          <ArrowLeft aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
          <span>กลับหน้าตั้งค่า</span>
        </Link>
      </div>

      {/* 3-Column Trust Highlights */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {KEY_HIGHLIGHTS.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="surface-card space-y-2.5 p-4 sm:p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--accent)]/35 bg-[var(--accent-soft)] text-[var(--accent)]">
                <Icon aria-hidden={true} strokeWidth={1.75} className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</h2>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {item.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* Filter Pill Tabs */}
      <FilterPillTabs
        items={LEGAL_TABS}
        value={activeTab}
        onChange={setActiveTab}
        ariaLabel="เลือกหมวดนโยบายและข้อกำหนด"
      />

      {/* Section 1: Privacy Policy (PDPA) */}
      {showPrivacy && (
        <section
          aria-label="นโยบายความเป็นส่วนตัว (PDPA)"
          className="surface-card space-y-4 p-4 sm:p-6"
        >
          <div className="flex items-center gap-2.5 border-b border-[var(--border-hairline)] pb-3">
            <ShieldCheck aria-hidden="true" strokeWidth={1.75} className="h-5 w-5 text-[var(--accent)]" />
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                1. นโยบายความเป็นส่วนตัวและคุกกี้ (แนวทางตาม PDPA)
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                สรุปวิธีจัดเก็บข้อมูลในอุปกรณ์และการเชื่อมต่อบริการภายนอกของ Cals Farm
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {PRIVACY_SECTIONS.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-raised)]/55 p-3.5 sm:p-4"
              >
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Section 2: Terms & Disclaimers */}
      {showTerms && (
        <section
          aria-label="ข้อกำหนดการใช้งานและข้อจำกัดความรับผิดชอบ"
          className="surface-card space-y-4 p-4 sm:p-6"
        >
          <div className="flex items-center gap-2.5 border-b border-[var(--border-hairline)] pb-3">
            <Scale aria-hidden="true" strokeWidth={1.75} className="h-5 w-5 text-[var(--accent)]" />
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                2. ข้อกำหนดการใช้งาน &amp; ข้อจำกัดความรับผิดชอบ (Terms &amp; Disclaimers)
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                ขอบเขตการใช้สูตรคำนวณเกษตร แผนที่ รายงานการเงิน และการสำรองข้อมูล
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {TERMS_SECTIONS.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-raised)]/55 p-3.5 sm:p-4"
              >
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Bottom Action Bar */}
      <div className="surface-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <p className="text-xs text-[var(--text-secondary)]">
          หมายเหตุ: เอกสารนี้จัดทำขึ้นเพื่อชี้แจงการทำงานจริงของระบบ Cals Farm สำหรับผู้ใช้ทั่วไปอย่างโปร่งใส
        </p>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link href="/settings" className="btn-field btn-primary h-10 min-h-0 px-4 text-xs">
            <Settings aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            <span>สำรองข้อมูล .json / ตั้งค่า</span>
          </Link>
          <Link href="/tutorial" className="btn-field btn-secondary h-10 min-h-0 px-4 text-xs">
            <BookOpen aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            <span>คู่มือการใช้งาน</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
