"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";

export interface FilterPillTabItem<T extends string> {
  id: T;
  label: string;
  icon?: ComponentType<{
    className?: string;
    strokeWidth?: number;
    "aria-hidden"?: boolean;
  }>;
  count?: number;
}

interface FilterPillTabsProps<T extends string> {
  items: readonly FilterPillTabItem<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  className?: string;
}

/**
 * Quiet, single-row horizontally swipeable pill tabs aligned with Cals Farm's
 * Obsidian-Forest + Avocado-Lime craft system and edge-fade cues.
 */
export function FilterPillTabs<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  className = "",
}: FilterPillTabsProps<T>) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || typeof window === "undefined") return;

    const updateEdges = () => {
      const maxScrollLeft = el.scrollWidth - el.clientWidth;
      setCanScrollLeft(el.scrollLeft > 4);
      setCanScrollRight(maxScrollLeft - el.scrollLeft > 4);
    };

    updateEdges();
    el.addEventListener("scroll", updateEdges, { passive: true });
    window.addEventListener("resize", updateEdges, { passive: true });

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(updateEdges);
      observer.observe(el);
    }

    return () => {
      el.removeEventListener("scroll", updateEdges);
      window.removeEventListener("resize", updateEdges);
      observer?.disconnect();
    };
  }, [items.length]);

  return (
    <div className={`relative -mx-4 sm:mx-0 ${className}`}>
      <div
        ref={scrollerRef}
        role="tablist"
        aria-label={ariaLabel}
        className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto px-4 py-0.5 sm:px-0"
      >
        {items.map((item) => {
          const Icon = item.icon;
          const active = value === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={(e) => {
                onChange(item.id);
                e.currentTarget.scrollIntoView({
                  behavior: "smooth",
                  inline: "center",
                  block: "nearest",
                });
              }}
              className={`inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border px-4 text-[13px] transition-[border-color,color,transform] duration-150 active:scale-[0.98] ${
                active
                  ? "border-[var(--accent)]/50 bg-[var(--accent-soft)] font-semibold text-[var(--text-primary)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-card)] font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              }`}
            >
              {Icon && (
                <Icon
                  aria-hidden={true}
                  strokeWidth={active ? 1.75 : 1.5}
                  className={`h-4 w-4 shrink-0 ${
                    active ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
                  }`}
                />
              )}
              <span>{item.label}</span>
              {typeof item.count === "number" && (
                <span
                  className={`font-mono-num text-[11px] ${
                    active ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Left overflow fade cue */}
      <div
        aria-hidden="true"
        data-tab-fade-left=""
        style={{
          background:
            "linear-gradient(to right, var(--bg-canvas) 0%, color-mix(in srgb, var(--bg-canvas) 65%, transparent) 55%, transparent 100%)",
        }}
        className={`pointer-events-none absolute inset-y-0 left-0 w-8 transition-opacity duration-150 ${
          canScrollLeft ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Right overflow fade cue */}
      <div
        aria-hidden="true"
        data-tab-fade-right=""
        style={{
          background:
            "linear-gradient(to left, var(--bg-canvas) 0%, color-mix(in srgb, var(--bg-canvas) 65%, transparent) 55%, transparent 100%)",
        }}
        className={`pointer-events-none absolute inset-y-0 right-0 w-8 transition-opacity duration-150 ${
          canScrollRight ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}
