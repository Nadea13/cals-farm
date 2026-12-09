"use client";

import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  HardDrive,
  Moon,
  Play,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { applyThemeMode } from "@/components/ui/ThemeToggle";
import { exportFullBackupJson, importFullBackupJson } from "@/db/backup";
import { isNotDeleted, touchMeta, useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import { DEMO_OPT_IN_STORAGE_KEY, resetToEmptyFarm, seedDemoFarm } from "@/db/seedDemo";
import type { OverheadAllocationMethod } from "@/db/types";
import { DEFAULT_THAI_PROVINCE, THAI_PROVINCE_COORDS } from "@/domain/thaiCropBenchmarks";
import { openTutorialTour } from "@/features/tutorial/FirstVisitTutorialModal";
import { exportFarmToExcel, exportTransactionsToCsv } from "@/lib/exportExcel";

type ProfileFieldKey =
  | "farmName"
  | "ownerName"
  | "province"
  | "overheadMethod"
  | "calendarMode";

export default function SettingsPage() {
  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);
  const plotsCount = useSafeLiveQuery(
    async () => (await db.plots.toArray()).filter(isNotDeleted).length,
    [],
    0
  );
  const transactionsCount = useSafeLiveQuery(
    async () => (await db.transactions.toArray()).filter(isNotDeleted).length,
    [],
    0
  );

  const [farmName, setFarmName] = useState("ฟาร์มของฉัน");
  const [ownerName, setOwnerName] = useState("เจ้าของฟาร์ม");
  const [province, setProvince] = useState(DEFAULT_THAI_PROVINCE.province);
  const [calendarMode, setCalendarMode] = useState<"BE" | "CE">("BE");
  const [overheadMethod, setOverheadMethod] = useState<OverheadAllocationMethod>("area");
  const [editOrder, setEditOrder] = useState<ProfileFieldKey[]>([]);
  const [themeMode, setThemeMode] = useState<"light" | "dark">("dark");
  const [storageInfo, setStorageInfo] = useState<{ usedMb: number; quotaMb: number } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDemoOpen, setConfirmDemoOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  useEffect(() => {
    if (typeof document !== "undefined") {
      setThemeMode(document.documentElement.dataset.theme === "light" ? "light" : "dark");
    }
  }, []);

  useEffect(() => {
    if (!profile) return;
    setFarmName(profile.farmName);
    setOwnerName(profile.ownerName);
    setProvince(profile.province);
    setCalendarMode(profile.calendarMode);
    setOverheadMethod(profile.overheadAllocationMethod);
    setEditOrder([]);
    const activeDomTheme =
      typeof document !== "undefined" && document.documentElement.dataset.theme === "light"
        ? "light"
        : "dark";
    const stored = typeof localStorage !== "undefined" ? localStorage.getItem("cals-farm-theme") : null;
    setThemeMode(stored === "light" || stored === "dark" ? stored : (profile.themeMode ?? activeDomTheme));
  }, [profile]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.storage?.estimate) return;
    navigator.storage
      .estimate()
      .then((est) => {
        const usedMb = Math.round(((est.usage ?? 0) / (1024 * 1024)) * 100) / 100;
        const quotaMb = Math.round(((est.quota ?? 0) / (1024 * 1024)) * 10) / 10;
        setStorageInfo({ usedMb, quotaMb });
      })
      .catch(() => undefined);
  }, []);

  const notify = (msg: string) => {
    setErrorMsg(null);
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleThemeSelect = async (next: "light" | "dark") => {
    setThemeMode(next);
    applyThemeMode(next);
    if (profile) {
      await db.farmProfile.put(touchMeta({ ...profile, themeMode: next }));
    }
  };

  const dirtyFields: ProfileFieldKey[] = [];
  if (profile) {
    if (farmName !== profile.farmName) dirtyFields.push("farmName");
    if (ownerName !== profile.ownerName) dirtyFields.push("ownerName");
    if (province !== profile.province) dirtyFields.push("province");
    if (overheadMethod !== profile.overheadAllocationMethod) dirtyFields.push("overheadMethod");
    if (calendarMode !== profile.calendarMode) dirtyFields.push("calendarMode");
  }
  const dirtySet = new Set(dirtyFields);

  let activeSaveField: ProfileFieldKey | null = null;
  if (dirtyFields.length > 0) {
    for (let i = editOrder.length - 1; i >= 0; i -= 1) {
      if (dirtySet.has(editOrder[i])) {
        activeSaveField = editOrder[i];
        break;
      }
    }
    if (!activeSaveField) {
      activeSaveField = dirtyFields[dirtyFields.length - 1] ?? null;
    }
  }

  const markFieldEdited = (field: ProfileFieldKey) => {
    setEditOrder((prev) => [...prev.filter((f) => f !== field), field]);
  };

  const handleRevertChanges = () => {
    if (!profile) return;
    setFarmName(profile.farmName);
    setOwnerName(profile.ownerName);
    setProvince(profile.province);
    setCalendarMode(profile.calendarMode);
    setOverheadMethod(profile.overheadAllocationMethod);
    setEditOrder([]);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || dirtyFields.length === 0) return;
    const coord = THAI_PROVINCE_COORDS.find((p) => p.province === province);
    await db.farmProfile.put(
      touchMeta({
        ...profile,
        farmName: farmName.trim() || "ฟาร์มของฉัน",
        ownerName: ownerName.trim() || "เจ้าของฟาร์ม",
        province,
        latitude: coord?.latitude ?? profile.latitude,
        longitude: coord?.longitude ?? profile.longitude,
        calendarMode,
        overheadAllocationMethod: overheadMethod,
        themeMode,
      })
    );
    setEditOrder([]);
    notify("บันทึกการตั้งค่าฟาร์มเรียบร้อย");
  };

  const renderInlineSaveBar = (field: ProfileFieldKey) => {
    if (activeSaveField !== field) return null;
    return (
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <button type="submit" className="btn-field btn-primary !min-h-[38px] !px-4 !text-xs">
          {dirtyFields.length > 1
            ? `บันทึกการตั้งค่า (${dirtyFields.length} รายการ)`
            : "บันทึกการตั้งค่า"}
        </button>
        <button
          type="button"
          onClick={handleRevertChanges}
          className="btn-field btn-ghost !min-h-[38px] !px-3.5 !text-xs"
        >
          ยกเลิก
        </button>
      </div>
    );
  };

  const handleDownloadJson = async () => {
    const json = await exportFullBackupJson(db);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `cals-farm-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    notify("ดาวน์โหลดไฟล์สำรองข้อมูล JSON เรียบร้อย");
  };

  const handleImportJson = async (file: File | null) => {
    if (!file) return;
    setErrorMsg(null);
    try {
      const text = await file.text();
      const res = await importFullBackupJson(db, text);
      notify(`กู้คืนข้อมูลสำเร็จ (${res.plotsCount} แปลง, ${res.transactionsCount} รายการบัญชี)`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "นำเข้าไฟล์ JSON ไม่สำเร็จ");
    }
  };

  const hasExistingData = (plotsCount ?? 0) > 0 || (transactionsCount ?? 0) > 0;

  const activateDemoFarm = async () => {
    setBusyAction(true);
    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(DEMO_OPT_IN_STORAGE_KEY, "1");
      }
      await seedDemoFarm(db);
      setConfirmDemoOpen(false);
      notify("เปิดใช้งานฟาร์มตัวอย่าง Cals Farm เรียบร้อย");
    } finally {
      setBusyAction(false);
    }
  };

  const handleResetFarm = async () => {
    setBusyAction(true);
    try {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(DEMO_OPT_IN_STORAGE_KEY);
      }
      await resetToEmptyFarm(db);
      setConfirmResetOpen(false);
      notify("ล้างข้อมูลทั้งหมดเรียบร้อย พร้อมเริ่มบันทึกฟาร์มจริง");
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="border-b border-[var(--border-hairline)] pb-4">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">ตั้งค่าฟาร์มและสำรองข้อมูล</h1>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          ตั้งค่าโหมดสี วิธีคำนวณต้นทุน คู่มือการใช้งาน ตัวเลือกฟาร์มตัวอย่าง และสำรองข้อมูล JSON
        </p>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--semantic-positive-soft)] p-3.5 text-sm font-medium text-[var(--semantic-positive)]">
          <CheckCircle2 aria-hidden="true" strokeWidth={1.5} className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--semantic-negative-soft)] p-3.5 text-sm font-medium text-[var(--semantic-negative)]">
          {errorMsg}
        </div>
      )}

      {/* Tutorial Card */}
      <div className="surface-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--accent)]/35 bg-[var(--accent-soft)] text-[var(--accent)]">
            <BookOpen aria-hidden="true" strokeWidth={1.75} className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              คู่มือการใช้งาน
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              เช็กลิสต์เริ่มต้น 6 ขั้นตอน และคำแนะนำทีละเมนู ตั้งแต่วาดกรอบแปลงบนแผนที่ดาวเทียม จดบัญชีด้วยปุ่ม + จด ไปจนถึงพิมพ์รายงาน ธ.ก.ส.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button type="button" onClick={openTutorialTour} className="btn-field btn-secondary px-4">
            <Play aria-hidden="true" strokeWidth={1.5} className="h-4 w-4 text-[var(--accent)]" />
            <span>เปิดทัวร์สอนใช้งาน</span>
          </button>
          <Link href="/tutorial" className="btn-field btn-primary px-5">
            <BookOpen aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            <span>เปิดคู่มือการใช้งานแบบละเอียด</span>
          </Link>
        </div>
      </div>

      <div className="surface-card space-y-4 p-4 sm:p-6">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">โหมดการแสดงผล</h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            เลือกธีมหน้าจอที่เหมาะกับสภาพแสงระหว่างใช้งานในแปลงหรือสรุปบัญชีช่วงค่ำ
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => handleThemeSelect("light")}
            className={`btn-field h-auto justify-start !px-5 !py-3.5 text-left ${
              themeMode === "light" ? "btn-primary" : "btn-secondary"
            }`}
          >
            <Sun aria-hidden="true" strokeWidth={1.5} className="h-5 w-5 shrink-0" />
            <div>
              <div className="text-sm font-semibold">โหมดสว่าง</div>
              <div className="mt-0.5 text-xs opacity-80">Precision Daylight · สว่างคมชัดสำหรับใช้งานกลางวัน</div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => handleThemeSelect("dark")}
            className={`btn-field h-auto justify-start !px-5 !py-3.5 text-left ${
              themeMode === "dark" ? "btn-primary" : "btn-secondary"
            }`}
          >
            <Moon aria-hidden="true" strokeWidth={1.5} className="h-5 w-5 shrink-0" />
            <div>
              <div className="text-sm font-semibold">โหมดมืด</div>
              <div className="mt-0.5 text-xs opacity-80">Obsidian Forest · โทนมืดสบายตา ค่าเริ่มต้น</div>
            </div>
          </button>
        </div>
      </div>

      <form onSubmit={handleSaveProfile} className="surface-card space-y-4 p-4 sm:p-6">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">ข้อมูลฟาร์มและการคำนวณ</h2>
        <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">ชื่อฟาร์ม</label>
            <input
              type="text"
              value={farmName}
              onChange={(e) => {
                setFarmName(e.target.value);
                markFieldEdited("farmName");
              }}
              className={`input-sunlit ${dirtySet.has("farmName") ? "!border-[var(--accent)]" : ""}`}
            />
            {renderInlineSaveBar("farmName")}
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">ชื่อเจ้าของฟาร์ม</label>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => {
                setOwnerName(e.target.value);
                markFieldEdited("ownerName");
              }}
              className={`input-sunlit ${dirtySet.has("ownerName") ? "!border-[var(--accent)]" : ""}`}
            />
            {renderInlineSaveBar("ownerName")}
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">จังหวัด</label>
            <SelectDropdown
              ariaLabel="จังหวัด"
              value={province}
              onChange={(nextVal) => {
                setProvince(nextVal);
                markFieldEdited("province");
              }}
              options={THAI_PROVINCE_COORDS.map((p) => ({
                value: p.province,
                label: p.province,
              }))}
              className={dirtySet.has("province") ? "!border-[var(--accent)]" : ""}
            />
            {renderInlineSaveBar("province")}
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              วิธีปันส่วนค่าใช้จ่ายส่วนกลางเข้าแปลง
            </label>
            <SelectDropdown
              ariaLabel="วิธีปันส่วนค่าใช้จ่ายส่วนกลางเข้าแปลง"
              value={overheadMethod}
              onChange={(nextVal) => {
                setOverheadMethod(nextVal as OverheadAllocationMethod);
                markFieldEdited("overheadMethod");
              }}
              options={[
                { value: "area", label: "ปันส่วนตามสัดส่วนพื้นที่ (ไร่-งาน-ตร.ว.)" },
                { value: "equal", label: "หารเท่ากันทุกแปลงที่ใช้งาน" },
                { value: "none", label: "ไม่ปันส่วน (ดูแยกเป็นรายจ่ายฟาร์มรวม)" },
              ]}
              className={dirtySet.has("overheadMethod") ? "!border-[var(--accent)]" : ""}
            />
            {renderInlineSaveBar("overheadMethod")}
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">รูปแบบปีที่แสดงผล</label>
            <SelectDropdown
              ariaLabel="รูปแบบปีที่แสดงผล"
              value={calendarMode}
              onChange={(nextVal) => {
                setCalendarMode(nextVal as "BE" | "CE");
                markFieldEdited("calendarMode");
              }}
              options={[
                { value: "BE", label: "ปีพุทธศักราช (พ.ศ. 2569)" },
                { value: "CE", label: "ปีคริสต์ศักราช (ค.ศ. 2026)" },
              ]}
              className={dirtySet.has("calendarMode") ? "!border-[var(--accent)]" : ""}
            />
            {renderInlineSaveBar("calendarMode")}
          </div>
        </div>
      </form>

      <div className="surface-card space-y-4 p-4 sm:p-6">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">ส่งออกรายงาน</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button type="button" onClick={() => exportFarmToExcel(db)} className="btn-field btn-secondary">
            <FileSpreadsheet aria-hidden="true" strokeWidth={1.5} className="h-4 w-4 text-[var(--accent)]" />
            <span>ส่งออก Excel (.xlsx)</span>
          </button>
          <button type="button" onClick={() => exportTransactionsToCsv(db)} className="btn-field btn-secondary">
            <Download aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            <span>ส่งออกบัญชี CSV</span>
          </button>
          <Link href="/reports/print" className="btn-field btn-primary">
            <Printer aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            <span>พิมพ์สรุป PDF (ยื่น ธ.ก.ส.)</span>
          </Link>
        </div>
      </div>

      {/* Optional Demo Farm Section */}
      <div className="surface-card space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              ฟาร์มตัวอย่าง
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              ทดลองดูข้อมูลตัวอย่างครบชุด (3 แปลงสุพรรณบุรีพร้อมกรอบดาวเทียม, รอบปลูก, สต็อก, ค่าแรง, บัญชี และหนี้ ธ.ก.ส.) โดยสามารถสลับกลับเป็นฟาร์มจริงได้ทุกเมื่อ
            </p>
          </div>
          <span
            className={`ui-tag border ${
              profile?.isDemo
                ? "border-[var(--semantic-warning)]/45 bg-[var(--semantic-warning-soft)] text-[var(--semantic-warning)]"
                : "border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]"
            }`}
          >
            <span
              className={`status-dot ${
                profile?.isDemo ? "bg-[var(--semantic-warning)]" : "bg-[var(--accent)]"
              }`}
              aria-hidden="true"
            />
            <span>{profile?.isDemo ? "กำลังใช้: โหมดฟาร์มตัวอย่าง" : "กำลังใช้: ฟาร์มจริง"}</span>
          </span>
        </div>

        <div className="flex flex-wrap gap-3">
          {profile?.isDemo ? (
            <>
              <button
                type="button"
                disabled={busyAction}
                onClick={handleResetFarm}
                className="btn-field btn-primary disabled:opacity-60"
              >
                <RotateCcw aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
                <span>ปิดฟาร์มตัวอย่างและเริ่มฟาร์มจริง</span>
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={activateDemoFarm}
                className="btn-field btn-secondary disabled:opacity-60"
              >
                <Sparkles aria-hidden="true" strokeWidth={1.5} className="h-4 w-4 text-[var(--accent)]" />
                <span>รีเซ็ตข้อมูลตัวอย่างใหม่</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={busyAction}
              onClick={() => {
                if (hasExistingData) {
                  setConfirmDemoOpen(true);
                } else {
                  void activateDemoFarm();
                }
              }}
              className="btn-field btn-secondary disabled:opacity-60"
            >
              <Sparkles aria-hidden="true" strokeWidth={1.5} className="h-4 w-4 text-[var(--accent)]" />
              <span>เปิดใช้งานฟาร์มตัวอย่าง</span>
            </button>
          )}
        </div>
      </div>

      <div className="surface-card space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">สำรองและกู้คืนข้อมูล</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              ข้อมูลเก็บในเครื่องทั้งหมด แนะนำให้สำรองไฟล์เก็บไว้เป็นระยะ
            </p>
          </div>
          {storageInfo && (
            <div className="font-mono-num inline-flex items-center gap-1.5 rounded-md bg-[var(--bg-raised)] px-3 py-1 text-xs text-[var(--text-secondary)]">
              <HardDrive aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5" />
              <span>
                พื้นที่ในเครื่อง {storageInfo.usedMb} MB
                {storageInfo.quotaMb > 0 ? ` / ${storageInfo.quotaMb} MB` : ""}
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button type="button" onClick={handleDownloadJson} className="btn-field btn-primary">
            <Download aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            <span>สำรองข้อมูลทั้งหมด (.json)</span>
          </button>
          <label className="btn-field btn-secondary cursor-pointer">
            <Upload aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            <span>กู้คืนข้อมูลจากไฟล์ (.json)</span>
            <input
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => handleImportJson(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>

        <div className="border-t border-[var(--border-hairline)] pt-4">
          <div className="mb-2 text-xs font-medium text-[var(--text-muted)]">ล้างฐานข้อมูล</div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busyAction}
              onClick={() => {
                if (hasExistingData && !profile?.isDemo) {
                  setConfirmResetOpen(true);
                } else {
                  void handleResetFarm();
                }
              }}
              className="btn-field btn-danger disabled:opacity-60"
            >
              <RotateCcw aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
              <span>ล้างข้อมูลเริ่มฟาร์มใหม่</span>
            </button>
          </div>
        </div>
      </div>

      {/* Legal & Privacy Policy Card */}
      <div className="surface-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--accent)]/35 bg-[var(--accent-soft)] text-[var(--accent)]">
            <ShieldCheck aria-hidden="true" strokeWidth={1.75} className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              นโยบายความเป็นส่วนตัว &amp; ข้อกำหนดการใช้งาน
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              เก็บข้อมูลในเครื่อง 100% · ไม่ใช้คุกกี้ติดตาม · ข้อจำกัดความรับผิดชอบด้านสูตรคำนวณเกษตรและรายงาน ธ.ก.ส.
            </p>
          </div>
        </div>
        <Link href="/legal" className="btn-field btn-secondary shrink-0 px-5">
          <ShieldCheck aria-hidden="true" strokeWidth={1.5} className="h-4 w-4 text-[var(--accent)]" />
          <span>อ่านนโยบายและข้อกำหนด</span>
        </Link>
      </div>

      {/* Confirmation Modal when replacing real user data with Demo Farm */}
      <Modal
        open={confirmDemoOpen}
        onClose={() => setConfirmDemoOpen(false)}
        title="ยืนยันเปิดใช้งานฟาร์มตัวอย่าง"
        subtitle="การเปิดฟาร์มตัวอย่างจะแทนที่ข้อมูลในเครื่องปัจจุบันทั้งหมด"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--semantic-warning-soft)] p-3.5 text-sm text-[var(--text-primary)]">
            <AlertTriangle
              aria-hidden="true"
              strokeWidth={1.5}
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--semantic-warning)]"
            />
            <p className="leading-relaxed">
              ขณะนี้มีข้อมูลอยู่ในเครื่องแล้ว ({plotsCount ?? 0} แปลง, {transactionsCount ?? 0} รายการบัญชี) แนะนำให้กด{" "}
              <strong>สำรองข้อมูลทั้งหมด (.json)</strong> เก็บไว้ก่อนเปิดโหมดตัวอย่าง
            </p>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setConfirmDemoOpen(false)}
              className="btn-field btn-secondary"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              disabled={busyAction}
              onClick={activateDemoFarm}
              className="btn-field btn-primary disabled:opacity-60"
            >
              {busyAction ? "กำลังโหลดตัวอย่าง..." : "ยืนยัน เปิดใช้งานฟาร์มตัวอย่าง"}
            </button>
          </div>
        </div>
      </Modal>

      {/* Confirmation Modal when wiping non-demo real data */}
      <Modal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="ยืนยันล้างข้อมูลฟาร์มทั้งหมด"
        subtitle="ข้อมูลแปลง รอบปลูก บัญชี สต็อก ค่าแรง และหนี้สินในเครื่องจะถูกลบถาวร"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--semantic-warning-soft)] p-3.5 text-sm text-[var(--text-primary)]">
            <AlertTriangle
              aria-hidden="true"
              strokeWidth={1.5}
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--semantic-warning)]"
            />
            <p className="leading-relaxed">
              หากยังไม่ได้สำรองข้อมูล ({plotsCount ?? 0} แปลง, {transactionsCount ?? 0} รายการบัญชี) กรุณากดยกเลิกแล้วดาวน์โหลดไฟล์{" "}
              <strong>.json</strong> ก่อน
            </p>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="btn-field btn-secondary"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              disabled={busyAction}
              onClick={handleResetFarm}
              className="btn-field btn-danger disabled:opacity-60"
            >
              {busyAction ? "กำลังล้างข้อมูล..." : "ยืนยัน ล้างข้อมูลทั้งหมด"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
