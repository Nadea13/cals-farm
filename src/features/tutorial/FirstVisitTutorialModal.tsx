"use client";

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  Compass,
  LayoutDashboard,
  MapPin,
  PlusCircle,
  Sparkles,
  Sprout,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import { Modal } from "@/components/ui/Modal";

export const ONBOARDING_SEEN_STORAGE_KEY = "cals-farm-onboarding-seen";
export const OPEN_TUTORIAL_TOUR_EVENT = "cals-farm:open-tutorial-tour";

export function openTutorialTour(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_TUTORIAL_TOUR_EVENT));
}

interface TourStep {
  id: string;
  badge: string;
  title: string;
  summary: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number; "aria-hidden"?: boolean }>;
  highlights: readonly string[];
  note?: string;
}

const TOUR_STEPS: readonly TourStep[] = [
  {
    id: "welcome",
    badge: "ยินดีต้อนรับ",
    title: "ยินดีต้อนรับสู่ Cals Farm",
    summary:
      "เริ่มต้นบนฟาร์มเปล่าที่สะอาดและเป็นข้อมูลของท่านจริง 100% ทุกข้อมูลถูกเก็บในเครื่องแบบออฟไลน์ (ไม่ต้องต่อเน็ตตลอดเวลา)",
    icon: Compass,
    highlights: [
      "บันทึกต้นทุนจริงแยกตามแปลงและรอบปลูก พร้อมคำนวณราคาคุ้มทุนอัตโนมัติ",
      "หากต้องการดูตัวอย่างข้อมูล 3 แปลงสุพรรณบุรี สามารถเปิด \"ฟาร์มตัวอย่าง\" เป็นตัวเลือกเสริมในหน้า ตั้งค่า ได้ทุกเมื่อ",
      "กลับมาเปิดทัวร์นี้หรือคู่มือฉบับละเอียดได้ตลอดเวลาที่ไอคอน (?) มุมขวาบน",
    ],
    note: "ใช้เวลาอ่านคู่มือสั้นๆ 6 ขั้นตอนนี้ไม่ถึง 1 นาที ก็เริ่มจดฟาร์มจริงได้ทันที",
  },
  {
    id: "plots-map",
    badge: "แปลง & ดาวเทียม",
    title: "สร้างแปลง & วาดขอบแปลงดาวเทียม",
    summary:
      "เพิ่มแปลงเกษตรของท่านและปักหมุดขอบแปลงจริงบนภาพถ่ายดาวเทียม เพื่อคำนวณ ไร่-งาน-ตร.ว. และโชว์กรอบแปลงจริงบนหน้าภาพรวม",
    icon: MapPin,
    highlights: [
      "ไปที่เมนู แปลงปลูก → กด + เพิ่มแปลงใหม่ → กด วัดจากแผนที่",
      "ปักหมุดตามมุมแปลงอย่างน้อย 3 จุดขึ้นไป แล้วลากหมุดปรับแนวให้พอดีคันนา/รั้วสวน",
      "หน้า ภาพรวม (/) จะแสดงกรอบแปลงสีเขียวบนแผนที่ดาวเทียมพร้อมคลิกสลับดูรายแปลงทันที",
    ],
  },
  {
    id: "cycles-breakeven",
    badge: "รอบปลูก & คุ้มทุน",
    title: "เปิดรอบปลูก & คำนวณจุดคุ้มทุน",
    summary:
      "แยกติดตามต้นทุนตามฤดูกาลผลิต เช่น นาปี 69 หรือสวนทุเรียนรุ่นปี 69 เพื่อรู้ราคาขายขั้นต่ำที่ไม่ขาดทุน",
    icon: Sprout,
    highlights: [
      "กดดูรายละเอียดแปลง → สร้างรอบปลูก → ระบุวันที่เริ่ม เป้าหมายผลผลิต (กก.) และราคาคาดการณ์",
      "คำนวณ ราคาคุ้มทุน (บาท/กก.) และ ต้นทุนต่อไร่ แบบเรียลไทม์ทุกครั้งที่ลงบัญชี",
      "ปิดรอบเมื่อเก็บเกี่ยวครบ เพื่อเทียบกำไรข้ามฤดูกาลในตารางหน้าภาพรวม",
    ],
  },
  {
    id: "quick-record",
    badge: "ปุ่ม + จด & บัญชี",
    title: "กดปุ่ม \"+ จด\" เพื่อบันทึกรายจ่ายทันที",
    summary:
      "ไม่ว่าจะอยู่หน้าไหน ก็จดรายจ่ายหน้างานได้ทันทีผ่านปุ่มลอย + จด มุมขวาล่าง หรือพูดภาษาไทยผ่านไมโครโฟน",
    icon: PlusCircle,
    highlights: [
      "เลือกปุ่มลัดที่ใช้บ่อย หรือพิมพ์/พูดรายการ จำนวนเงิน วิธีจ่ายเงิน และเลือกลงแปลง",
      "ระบบแยก 4 มุมมองในหน้า บัญชี: ต้นทุนแปลง, กระแสเงินสด, ส่วนกลาง และ เงินเชื่อร้านเกษตร & ธ.ก.ส.",
      "ซื้อปุ๋ย/ยาเข้าสต็อกหรือเซ็นร้านเกษตร ระบบแยกต้นทุนแปลงออกจากกระแสเงินสดให้ถูกต้องไม่นับซ้ำ",
    ],
  },
  {
    id: "tools-weather",
    badge: "เครื่องมือ & อากาศ",
    title: "เครื่องคำนวณ 6 สูตร, สต็อก, ค่าแรง & พยากรณ์อากาศ",
    summary:
      "ครบเครื่องงานสนาม ตั้งแต่สูตรผสมปุ๋ย-ยาพ่น ไปจนถึงคุมสต็อก จดค่าแรง หักความชื้นขายผลผลิต และดูอากาศ 7 วัน",
    icon: Calculator,
    highlights: [
      "เครื่องคำนวณ 6 สูตร: แปลงพื้นที่ไทย, แม่ปุ๋ย NPK, พ่นยา/โดรน, ระยะปลูก, ค่าเหมาไถ-เกี่ยว, จุดคุ้มทุนด่วน",
      "คลังสต็อก (ต้นทุนถัวเฉลี่ยเมื่อเบิกใช้ลงแปลง) & คนงาน/ค่าแรง (หักยอดเบิกล่วงหน้า)",
      "ขายผลผลิตหักความชื้น, ปฏิทินงาน พ.ศ., What-if จำลองราคา-ผลผลิต และพิมพ์สรุป A4 ยื่น ธ.ก.ส.",
    ],
  },
  {
    id: "ready",
    badge: "พร้อมเริ่มใช้งาน",
    title: "พร้อมเริ่มต้นฟาร์มของท่านแล้ว",
    summary:
      "เลือกขั้นตอนถัดไปที่ต้องการ หรือเริ่มจากหน้าภาพรวมเปล่าของท่านได้เลย (แนะนำสำรองไฟล์ .json ในหน้าตั้งค่าเป็นระยะ)",
    icon: Sparkles,
    highlights: [
      "สร้างแปลงแรกและวาดขอบแปลงบนแผนที่ดาวเทียมเพื่อเปิดใช้งานหน้าภาพรวมเต็มรูปแบบ",
      "หรือเปิดคู่มือฉบับละเอียด (/tutorial) ที่มีเช็กลิสต์ 6 ขั้นตอนและคำอธิบายครบทุกเมนู",
    ],
  },
];

interface FirstVisitTutorialModalProps {
  ready: boolean;
  isDemo?: boolean;
}

export function FirstVisitTutorialModal({ ready, isDemo }: FirstVisitTutorialModalProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const autoCheckedRef = useRef(false);

  const markSeenAndClose = useCallback(() => {
    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(ONBOARDING_SEEN_STORAGE_KEY, "1");
      }
    } catch {
      // ignore storage errors
    }
    setOpen(false);
  }, []);

  // Automatically open walkthrough on first visit when starting cleanly on a non-demo farm
  useEffect(() => {
    if (!ready || isDemo !== false || autoCheckedRef.current) return;
    if (pathname === "/tutorial" || pathname === "/reports/print") return;
    autoCheckedRef.current = true;
    try {
      const seen =
        typeof window !== "undefined" &&
        window.localStorage.getItem(ONBOARDING_SEEN_STORAGE_KEY) === "1";
      if (!seen) {
        setStepIndex(0);
        setOpen(true);
      }
    } catch {
      setStepIndex(0);
      setOpen(true);
    }
  }, [ready, isDemo, pathname]);

  // Allow replaying walkthrough from Navbar, Settings, Tutorial, or Dashboard
  useEffect(() => {
    const handleOpenTour = () => {
      setStepIndex(0);
      setOpen(true);
    };
    window.addEventListener(OPEN_TUTORIAL_TOUR_EVENT, handleOpenTour);
    return () => window.removeEventListener(OPEN_TUTORIAL_TOUR_EVENT, handleOpenTour);
  }, []);

  const currentStep = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  const Icon = currentStep.icon;
  const totalSteps = TOUR_STEPS.length;
  const progressPct = Math.round(((stepIndex + 1) / totalSteps) * 100);
  const isLastStep = stepIndex === totalSteps - 1;

  return (
    <Modal
      open={open}
      onClose={markSeenAndClose}
      title={`แนะนำการใช้งาน (${stepIndex + 1}/${totalSteps})`}
      subtitle="เรียนรู้หลักการทำงานของ Cals Farm ก่อนเริ่มบันทึกฟาร์มจริง"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Step Progress & Stepper Pills */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-mono-num font-semibold text-[var(--accent)]">
              ขั้นตอนที่ {stepIndex + 1} / {totalSteps} · {currentStep.badge}
            </span>
            <button
              type="button"
              onClick={markSeenAndClose}
              className="cursor-pointer font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
            >
              ข้าม
            </button>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-raised)]">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Step Content Card */}
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-raised)]/65 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]">
              <Icon aria-hidden={true} strokeWidth={1.75} className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-[var(--text-primary)] sm:text-lg">
                {currentStep.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                {currentStep.summary}
              </p>
            </div>
          </div>

          <ul className="mt-4 space-y-2.5">
            {currentStep.highlights.map((line) => (
              <li
                key={line}
                className="flex items-start gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)]/85 px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-primary)]"
              >
                <span className="status-dot mt-1.5 bg-[var(--accent)]" aria-hidden="true" />
                <span>{line}</span>
              </li>
            ))}
          </ul>

          {currentStep.note && (
            <p className="mt-3 text-xs font-medium text-[var(--accent)]">{currentStep.note}</p>
          )}

          {isLastStep && (
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <Link
                href="/plots"
                onClick={markSeenAndClose}
                className="btn-field btn-primary h-10 min-h-0 px-3 text-xs"
              >
                <MapPin aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
                <span>สร้างแปลงแรกเลย</span>
              </Link>
              <Link
                href="/tutorial"
                onClick={markSeenAndClose}
                className="btn-field btn-secondary h-10 min-h-0 px-3 text-xs"
              >
                <BookOpen aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
                <span>เปิดคู่มือฉบับละเอียด</span>
              </Link>
              <button
                type="button"
                onClick={markSeenAndClose}
                className="btn-field btn-ghost h-10 min-h-0 px-3 text-xs"
              >
                <LayoutDashboard aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
                <span>เข้าสู่หน้าภาพรวมเปล่า</span>
              </button>
            </div>
          )}
        </div>

        {/* Clickable Step Dots & Prev/Next Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
            className="btn-field btn-secondary !min-h-0 h-10 px-4 text-xs disabled:opacity-40"
          >
            <ArrowLeft aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            <span>ก่อนหน้า</span>
          </button>

          <div className="flex items-center gap-1.5" role="tablist" aria-label="เลือกขั้นตอน">
            {TOUR_STEPS.map((step, idx) => {
              const active = idx === stepIndex;
              return (
                <button
                  key={step.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`ไปยังขั้นตอนที่ ${idx + 1}: ${step.title}`}
                  onClick={() => setStepIndex(idx)}
                  className={`h-2.5 cursor-pointer rounded-full transition-all ${
                    active
                      ? "w-6 bg-[var(--accent)]"
                      : "w-2.5 bg-[var(--border-strong)] hover:bg-[var(--text-muted)]"
                  }`}
                />
              );
            })}
          </div>

          {!isLastStep ? (
            <button
              type="button"
              onClick={() => setStepIndex((prev) => Math.min(totalSteps - 1, prev + 1))}
              className="btn-field btn-primary !min-h-0 h-10 px-5 text-xs"
            >
              <span>ถัดไป</span>
              <ArrowRight aria-hidden="true" strokeWidth={1.75} className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={markSeenAndClose}
              className="btn-field btn-primary !min-h-0 h-10 px-5 text-xs"
            >
              <span>เริ่มใช้งานเลย</span>
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
