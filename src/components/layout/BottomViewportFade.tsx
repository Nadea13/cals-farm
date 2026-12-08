"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useTopSheet } from "./TopSheetContext";

export function BottomViewportFade() {
  const pathname = usePathname();
  const { hasOpenSheet } = useTopSheet();
  const [hasMoreBelow, setHasMoreBelow] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const update = () => {
      const doc = document.documentElement;
      const remaining = doc.scrollHeight - (window.scrollY + window.innerHeight);
      setHasMoreBelow(remaining > 8);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(update);
      observer.observe(document.documentElement);
    }

    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      observer?.disconnect();
    };
  }, [pathname]);

  return (
    <div
      aria-hidden="true"
      data-bottom-fade=""
      style={{
        background:
          "linear-gradient(to top, color-mix(in srgb, var(--bg-canvas) 92%, transparent) 0%, color-mix(in srgb, var(--bg-canvas) 52%, transparent) 48%, transparent 100%)",
      }}
      className={`no-print pointer-events-none fixed inset-x-0 bottom-0 z-30 h-7 transition-opacity duration-200 ${
        !hasOpenSheet && hasMoreBelow ? "opacity-100" : "opacity-0"
      }`}
    />
  );
}
