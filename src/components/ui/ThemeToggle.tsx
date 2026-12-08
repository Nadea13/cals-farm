"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { touchMeta } from "@/db/repositories/meta";
import { db } from "@/db/schema";
import type { FarmProfile } from "@/db/types";

interface ThemeToggleProps {
  profile?: FarmProfile;
}

export function applyThemeMode(mode: "light" | "dark") {
  if (typeof document !== "undefined") {
    document.documentElement.dataset.theme = mode;
  }
  if (typeof localStorage !== "undefined") {
    localStorage.setItem("cals-farm-theme", mode);
  }
}

export function ThemeToggle({ profile }: ThemeToggleProps) {
  const [mode, setMode] = useState<"light" | "dark">("dark");

  useEffect(() => {
    if (typeof document === "undefined") return;
    const current = document.documentElement.dataset.theme === "light" ? "light" : "dark";
    setMode(current);
  }, []);

  const toggle = async () => {
    const next: "light" | "dark" = mode === "dark" ? "light" : "dark";
    setMode(next);
    applyThemeMode(next);
    if (profile) {
      await db.farmProfile.put(touchMeta({ ...profile, themeMode: next }));
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={mode === "dark"}
      aria-label={mode === "dark" ? "สลับเป็นโหมดสว่าง" : "สลับเป็นโหมดมืด"}
      title={mode === "dark" ? "สลับเป็นโหมดสว่าง" : "สลับเป็นโหมดมืด"}
      className="btn-field btn-ghost h-10 w-10 min-h-0 shrink-0 p-0 text-xs md:w-auto md:px-3.5"
    >
      {mode === "dark" ? (
        <Sun aria-hidden="true" className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.5} />
      ) : (
        <Moon aria-hidden="true" className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.5} />
      )}
      <span className="hidden md:inline">{mode === "dark" ? "สว่าง" : "มืด"}</span>
    </button>
  );
}
