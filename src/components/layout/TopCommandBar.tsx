"use client";

import {
  BookOpen,
  Calculator,
  CalendarDays,
  ChevronDown,
  HelpCircle,
  LayoutDashboard,
  MapPin,
  Package,
  Printer,
  Settings,
  TrendingUp,
  Users,
  Wheat,
  WifiOff,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CalsFarmWordmark } from "@/components/ui/CalsFarmWordmark";
import { useTopSheet } from "./TopSheetContext";

const PRIMARY_COMMAND_TABS = [
  { href: "/", label: "ภาพรวม", icon: LayoutDashboard },
  { href: "/plots", label: "แปลงปลูก", icon: MapPin },
  { href: "/ledger", label: "บัญชี", icon: BookOpen },
  { href: "/calculators", label: "คำนวณ", icon: Calculator },
  { href: "/inventory", label: "คลังสต็อก", icon: Package },
] as const;

const EXTRA_COMMAND_LINKS = [
  { href: "/labor", label: "คนงาน & ค่าแรง", icon: Users },
  { href: "/harvest", label: "ขายผลผลิต", icon: Wheat },
  { href: "/calendar", label: "ปฏิทินรอบปลูก พ.ศ.", icon: CalendarDays },
  { href: "/simulator", label: "What-if & อากาศ", icon: TrendingUp },
  { href: "/reports/print", label: "พิมพ์สรุป ธ.ก.ส.", icon: Printer },
  { href: "/tutorial", label: "คู่มือการใช้งาน", icon: HelpCircle },
  { href: "/settings", label: "ตั้งค่า & สำรองข้อมูล", icon: Settings },
] as const;

interface TopCommandBarProps {
  isOffline: boolean;
}

export function TopCommandBar({ isOffline }: TopCommandBarProps) {
  const pathname = usePathname();
  const { hasOpenSheet, closeTopSheet, closeAllSheets } = useTopSheet();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [animateSwap, setAnimateSwap] = useState(false);
  const prevOpenSheetRef = useRef(hasOpenSheet);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prevOpenSheetRef.current !== hasOpenSheet) {
      prevOpenSheetRef.current = hasOpenSheet;
      setAnimateSwap(true);
    }
  }, [hasOpenSheet]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 4);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen]);

  const isRouteActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  const extraActive = EXTRA_COMMAND_LINKS.some((item) => isRouteActive(item.href));

  return (
    <header
      className={`no-print fixed inset-x-0 top-0 z-[55] h-[72px] px-4 py-4 transition-colors duration-200 sm:h-[80px] sm:px-6 sm:py-5 lg:h-20 lg:px-8 lg:py-4 ${
        hasOpenSheet
          ? "bg-[var(--bg-canvas)]"
          : scrolled
            ? "bg-[var(--bg-canvas)]/92 backdrop-blur-md"
            : "bg-[var(--bg-canvas)]"
      }`}
    >
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-2">
        {/* Left Brand Wordmark (Standalone Typographic Signature) */}
        <Link
          href="/"
          onClick={() => {
            if (hasOpenSheet) closeAllSheets();
          }}
          className="flex shrink-0 items-center"
        >
          <CalsFarmWordmark size="lg" />
        </Link>

        {/* Center Floating Segmented Command Bar (Desktop) */}
        <nav
          aria-label="เมนูหลัก"
          className="hidden items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-raised)]/90 p-1 lg:flex"
        >
          {PRIMARY_COMMAND_TABS.map((tab) => {
            const active = isRouteActive(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                onClick={() => {
                  if (hasOpenSheet) closeAllSheets();
                }}
                className={`flex h-9 items-center gap-2 rounded-full px-3.5 text-xs font-medium tracking-wide ${
                  active
                    ? "bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <span>{tab.label}</span>
              </Link>
            );
          })}

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              className={`flex h-9 cursor-pointer items-center gap-1 rounded-full px-3.5 text-xs font-medium ${
                extraActive
                  ? "bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span>จัดการเพิ่ม</span>
              <ChevronDown aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            </button>

            {menuOpen && (
              <div
                style={{ boxShadow: "var(--shadow-float)" }}
                className="absolute right-0 top-11 z-50 w-56 rounded-[20px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-1.5"
              >
                {EXTRA_COMMAND_LINKS.map((item) => {
                  const Icon = item.icon;
                  const active = isRouteActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className={`flex h-9 items-center gap-2 rounded-full px-3 text-xs font-medium transition-colors ${
                        active
                          ? "bg-[var(--bg-raised)] text-[var(--text-primary)]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-raised)]/60 hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <Icon
                        aria-hidden="true"
                        strokeWidth={1.5}
                        className={`h-4 w-4 ${active ? "text-[var(--accent)]" : "text-[var(--text-muted)]"}`}
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </nav>

        {/* Right Utility Controls */}
        <div className="flex shrink-0 items-center gap-2">
          {isOffline && (
            <span className="ui-tag border border-[var(--border-hairline)] bg-[var(--semantic-warning-soft)] text-[var(--semantic-warning)]">
              <WifiOff aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
              <span className="hidden sm:inline">ออฟไลน์</span>
            </span>
          )}
          {hasOpenSheet ? (
            <button
              type="button"
              onClick={closeTopSheet}
              aria-label="ปิดหน้าต่าง"
              title="ปิดหน้าต่าง"
              className="btn-field btn-secondary h-10 w-10 min-h-0 shrink-0 p-0"
            >
              <X
                aria-hidden="true"
                strokeWidth={1.75}
                className={`h-4 w-4 ${animateSwap ? "animate-nav-icon-swap" : ""}`}
              />
            </button>
          ) : (
            <>
              <Link
                href="/tutorial"
                aria-label="คู่มือการใช้งาน"
                title="คู่มือการใช้งาน"
                className={`btn-field !min-h-0 h-10 w-10 shrink-0 !p-0 ${
                  isRouteActive("/tutorial")
                    ? "border border-transparent bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)]"
                    : "btn-ghost"
                }`}
              >
                <HelpCircle aria-hidden="true" strokeWidth={1.6} className="h-4 w-4" />
              </Link>
              <Link
                href="/settings"
                aria-label="ตั้งค่า"
                title="ตั้งค่าและสำรองข้อมูล"
                className={`btn-field !min-h-0 h-10 w-10 shrink-0 !p-0 text-xs sm:w-auto sm:!px-4 ${
                  isRouteActive("/settings")
                    ? "border border-transparent bg-[var(--pill-active-bg)] text-[var(--pill-active-fg)]"
                    : "btn-ghost"
                }`}
              >
                <Settings
                  aria-hidden="true"
                  strokeWidth={1.5}
                  className={`h-4 w-4 ${animateSwap ? "animate-nav-icon-swap" : ""}`}
                />
                <span className="hidden sm:inline">ตั้งค่า</span>
              </Link>
            </>
          )}
        </div>
      </div>

      <div
        aria-hidden="true"
        data-header-fade=""
        style={{
          background:
            "linear-gradient(to bottom, color-mix(in srgb, var(--bg-canvas) 92%, transparent) 0%, color-mix(in srgb, var(--bg-canvas) 52%, transparent) 48%, transparent 100%)",
        }}
        className={`pointer-events-none absolute inset-x-0 top-full h-7 transition-opacity duration-200 ${
          !hasOpenSheet && scrolled ? "opacity-100" : "opacity-0"
        }`}
      />
    </header>
  );
}
