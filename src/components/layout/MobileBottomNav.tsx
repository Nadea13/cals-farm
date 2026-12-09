"use client";

import {
  BookOpen,
  Calculator,
  CalendarDays,
  HelpCircle,
  LayoutDashboard,
  MapPin,
  Menu,
  Package,
  Printer,
  TrendingUp,
  Users,
  Wheat,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CalsFarmWordmark } from "@/components/ui/CalsFarmWordmark";

const PRIMARY_MOBILE_TABS = [
  { href: "/", label: "ภาพรวม", icon: LayoutDashboard },
  { href: "/plots", label: "แปลง", icon: MapPin },
  { href: "/ledger", label: "บัญชี", icon: BookOpen },
  { href: "/calculators", label: "คำนวณ", icon: Calculator },
];

const MORE_MOBILE_ROUTES = [
  { href: "/inventory", shortLabel: "คลังสต็อก", icon: Package },
  { href: "/labor", shortLabel: "ค่าแรง", icon: Users },
  { href: "/harvest", shortLabel: "ขายผลผลิต", icon: Wheat },
  { href: "/calendar", shortLabel: "ปฏิทิน พ.ศ.", icon: CalendarDays },
  { href: "/simulator", shortLabel: "What-if/อากาศ", icon: TrendingUp },
  { href: "/reports/print", shortLabel: "พิมพ์ ธ.ก.ส.", icon: Printer },
  { href: "/tutorial", shortLabel: "คู่มือใช้งาน", icon: HelpCircle },
] as const;

const EXIT_DURATION_MS = 220;

export function MobileBottomNav() {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    if (drawerOpen) {
      setRendered(true);
      return;
    }
    if (!rendered) return;
    const timer = window.setTimeout(() => {
      setRendered(false);
    }, EXIT_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [drawerOpen, rendered]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const isRouteActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  const isMoreActive = MORE_MOBILE_ROUTES.some((item) => isRouteActive(item.href));
  const isClosing = !drawerOpen && rendered;

  return (
    <>
      <div className="no-print pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(16px,env(safe-area-inset-bottom))] sm:px-6 sm:pb-[max(24px,env(safe-area-inset-bottom))] lg:hidden">
        <nav
          style={{
            boxShadow: "var(--shadow-float), inset 0 1px 0 rgba(255, 255, 255, 0.08)",
          }}
          className="pointer-events-auto inline-flex w-fit max-w-full items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-glass)] p-1.5 backdrop-blur-2xl sm:gap-2 sm:px-2"
          aria-label="เมนูมือถือ"
        >
          {PRIMARY_MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = isRouteActive(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex h-12 min-w-[58px] flex-col items-center justify-center gap-0.5 rounded-full px-3 text-[10px] leading-none transition-colors active:scale-95 sm:min-w-[84px] sm:px-5 ${
                  active
                    ? "bg-[var(--accent-soft)] font-semibold text-[var(--text-primary)]"
                    : "font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon
                  aria-hidden="true"
                  strokeWidth={active ? 1.75 : 1.5}
                  className={`h-[18px] w-[18px] shrink-0 ${
                    active ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
                  }`}
                />
                <span className="whitespace-nowrap">{tab.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className={`flex h-12 min-w-[58px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full px-3 text-[10px] leading-none transition-colors active:scale-95 sm:min-w-[84px] sm:px-5 ${
              isMoreActive
                ? "bg-[var(--accent-soft)] font-semibold text-[var(--text-primary)]"
                : "font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Menu
              aria-hidden="true"
              strokeWidth={isMoreActive ? 1.75 : 1.5}
              className={`h-[18px] w-[18px] shrink-0 ${
                isMoreActive ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
              }`}
            />
            <span className="whitespace-nowrap">เพิ่มเติม</span>
          </button>
        </nav>
      </div>

      {(drawerOpen || rendered) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="เมนูเพิ่มเติม"
          onClick={() => {
            if (!isClosing) setDrawerOpen(false);
          }}
          className={`no-print fixed inset-0 z-[60] flex flex-col justify-end bg-black/60 backdrop-blur-[3px] lg:hidden ${
            isClosing ? "animate-backdrop-fade-out pointer-events-none" : "animate-backdrop-fade"
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ boxShadow: "var(--shadow-float)" }}
            className={`w-full rounded-t-[24px] border-t border-[var(--border-strong)] bg-[var(--bg-card)] px-4 pt-3 pb-[max(24px,env(safe-area-inset-bottom))] sm:px-6 sm:pb-[max(28px,env(safe-area-inset-bottom))] ${
              isClosing ? "animate-bottom-sheet-exit" : "animate-bottom-sheet"
            }`}
          >
            <div
              aria-hidden="true"
              className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border-strong)]"
            />
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-baseline gap-2">
                <CalsFarmWordmark size="sm" />
                <span className="text-xs text-[var(--text-muted)]">เมนูเพิ่มเติม</span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="btn-field btn-secondary !min-h-0 h-9 w-9 !rounded-full !p-0"
                aria-label="ปิดเมนูเพิ่มเติม"
              >
                <X aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {MORE_MOBILE_ROUTES.map((item) => {
                const Icon = item.icon;
                const active = isRouteActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium ${
                      active
                        ? "border-[var(--accent)] bg-[var(--bg-raised)] text-[var(--text-primary)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                    }`}
                  >
                    <Icon
                      aria-hidden="true"
                      strokeWidth={1.5}
                      className={`h-4 w-4 shrink-0 ${active ? "text-[var(--accent)]" : "text-[var(--text-muted)]"}`}
                    />
                    <span className="truncate">{item.shortLabel}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
