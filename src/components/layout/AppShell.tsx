"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useSafeLiveQuery } from "@/db/repositories/baseRepo";
import { db } from "@/db/schema";
import { ensureSeeded } from "@/db/seedDemo";
import { DemoBanner } from "../ui/DemoBanner";
import { applyThemeMode } from "../ui/ThemeToggle";
import { QuickEntryFabModal } from "@/features/ledger/QuickEntryFabModal";
import { FirstVisitTutorialModal } from "@/features/tutorial/FirstVisitTutorialModal";
import { BottomViewportFade } from "./BottomViewportFade";
import { MobileBottomNav } from "./MobileBottomNav";
import { TopCommandBar } from "./TopCommandBar";
import { TopSheetProvider } from "./TopSheetContext";

export function AppShell({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    let active = true;
    ensureSeeded(db)
      .catch(() => undefined)
      .finally(() => {
        if (active) setReady(true);
      });

    const updateOnline = () => setIsOffline(!navigator.onLine);
    updateOnline();
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    return () => {
      active = false;
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
    };
  }, []);

  const profile = useSafeLiveQuery(async () => (await db.farmProfile.toArray())[0], []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.removeAttribute("data-large-text");
    if (profile?.themeMode === "dark" || profile?.themeMode === "light") {
      const stored = typeof localStorage !== "undefined" ? localStorage.getItem("cals-farm-theme") : null;
      if (!stored) {
        applyThemeMode(profile.themeMode);
      }
    }
  }, [profile?.themeMode]);

  return (
    <TopSheetProvider>
      <div className="flex min-h-screen flex-col overflow-x-clip bg-[var(--bg-canvas)] pt-[72px] text-[var(--text-primary)] sm:pt-[80px] lg:pt-20">
        <TopCommandBar isOffline={isOffline} />

        <DemoBanner isDemo={profile?.isDemo} />

        <main className="print-only-full mx-auto w-full max-w-[1440px] flex-1 px-4 pt-0 pb-24 sm:px-6 sm:pt-1 sm:pb-28 lg:px-8 lg:pt-4 lg:pb-8">
          {!ready ? (
            <div className="surface-card p-8 text-center text-sm text-[var(--text-secondary)]">
              กำลังเตรียมข้อมูลฟาร์มในเครื่อง
            </div>
          ) : (
            children
          )}
        </main>

        <BottomViewportFade />
        <QuickEntryFabModal />
        <FirstVisitTutorialModal ready={ready} isDemo={profile?.isDemo} />
        <MobileBottomNav />
      </div>
    </TopSheetProvider>
  );
}
