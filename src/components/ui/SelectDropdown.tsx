"use client";

import { Check, ChevronDown, Search, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";

export interface SelectDropdownOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

interface SelectListboxPortalProps {
  open: boolean;
  onClose: () => void;
  triggerRef: RefObject<HTMLElement | null>;
  options: readonly SelectDropdownOption[];
  value: string;
  onSelect: (value: string) => void;
  highlightedIndex: number;
  setHighlightedIndex: (index: number) => void;
  align?: "left" | "right";
  menuMinWidth?: number;
  listboxId: string;
  ariaLabel?: string;
}

interface PopoverStyle {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
}

export function SelectListboxPortal({
  open,
  onClose,
  triggerRef,
  options,
  value,
  onSelect,
  highlightedIndex,
  setHighlightedIndex,
  align = "left",
  menuMinWidth,
  listboxId,
  ariaLabel,
}: SelectListboxPortalProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [mounted, setMounted] = useState(false);
  const [pos, setPos] = useState<PopoverStyle | null>(null);
  const [query, setQuery] = useState("");
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const isLongList = options.length >= 8;

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!isLongList || !q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.description ? opt.description.toLowerCase().includes(q) : false)
    );
  }, [isLongList, options, query]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updateScrollEdges = useCallback(() => {
    const el = listRef.current;
    if (!el) {
      setCanScrollUp(false);
      setCanScrollDown(false);
      return;
    }
    const maxScrollTop = el.scrollHeight - el.clientHeight;
    setCanScrollUp(el.scrollTop > 4);
    setCanScrollDown(maxScrollTop - el.scrollTop > 4);
  }, []);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el || typeof window === "undefined") return;
    const rect = el.getBoundingClientRect();
    const maxViewportW = window.innerWidth - 16;
    const width = Math.min(Math.max(rect.width, menuMinWidth ?? 0), maxViewportW);

    let left = align === "right" ? rect.right - width : rect.left;
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8));

    const estimatedHeight = isLongList ? 304 : 240;
    const spaceBelow = window.innerHeight - rect.bottom - 8;
    const spaceAbove = rect.top - 8;
    const openUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    if (openUp) {
      setPos({
        bottom: Math.max(8, window.innerHeight - rect.top + 6),
        left,
        width,
      });
    } else {
      setPos({
        top: Math.max(8, rect.bottom + 6),
        left,
        width,
      });
    }
  }, [align, isLongList, menuMinWidth, triggerRef]);

  const updatePositionRef = useRef(updatePosition);
  updatePositionRef.current = updatePosition;

  const updateScrollEdgesRef = useRef(updateScrollEdges);
  updateScrollEdgesRef.current = updateScrollEdges;

  // Initialize scroll position & search query strictly when `open` transitions to true
  useEffect(() => {
    if (!open) {
      setPos(null);
      setQuery("");
      setCanScrollUp(false);
      setCanScrollDown(false);
      return;
    }

    setQuery("");
    updatePositionRef.current();

    const raf = window.requestAnimationFrame(() => {
      const selectedEl = listRef.current?.querySelector<HTMLElement>('[data-selected="true"]');
      selectedEl?.scrollIntoView({ block: "nearest" });
      updateScrollEdgesRef.current();
    });

    return () => {
      window.cancelAnimationFrame(raf);
    };
  }, [open]);

  // Global outside-click / Escape / resize / external-scroll listeners (no scroll reset on hover)
  useEffect(() => {
    if (!open) return;

    const handleOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      onCloseRef.current();
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        onCloseRef.current();
        window.requestAnimationFrame(() => {
          triggerRef.current?.focus();
        });
      }
    };

    const handleScroll = (e: Event) => {
      const target = e.target as Node | null;
      if (target && menuRef.current?.contains(target)) return;
      updatePositionRef.current();
    };

    const handleResize = () => {
      updatePositionRef.current();
    };

    window.addEventListener("mousedown", handleOutside);
    window.addEventListener("touchstart", handleOutside, { passive: true });
    window.addEventListener("keydown", handleEscape, true);
    window.addEventListener("resize", handleResize, { passive: true });
    window.addEventListener("scroll", handleScroll, true);

    return () => {
      window.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("touchstart", handleOutside);
      window.removeEventListener("keydown", handleEscape, true);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [open, triggerRef]);

  useEffect(() => {
    if (!open || !pos) return;
    const listEl = listRef.current;
    if (!listEl) return;

    updateScrollEdges();
    listEl.addEventListener("scroll", updateScrollEdges, { passive: true });

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(updateScrollEdges);
      observer.observe(listEl);
    }

    return () => {
      listEl.removeEventListener("scroll", updateScrollEdges);
      observer?.disconnect();
    };
  }, [filteredOptions.length, open, pos, updateScrollEdges]);

  if (!mounted || !open || !pos) return null;

  return createPortal(
    <div
      ref={menuRef}
      id={listboxId}
      role="listbox"
      aria-label={ariaLabel}
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      style={{
        top: pos.top,
        bottom: pos.bottom,
        left: pos.left,
        width: pos.width,
        boxShadow: "var(--shadow-float)",
      }}
      className="no-print fixed z-[80] rounded-[14px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-2"
    >
      {isLongList && (
        <div className="mb-1.5 border-b border-[var(--border-hairline)] pb-1.5">
          <div className="flex h-8 items-center gap-2 rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-input)] px-2.5 focus-within:border-[var(--accent)]">
            <Search aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  e.stopPropagation();
                  const firstMatch = filteredOptions.find((o) => !o.disabled);
                  if (firstMatch) {
                    onSelect(firstMatch.value);
                    onClose();
                    window.requestAnimationFrame(() => {
                      triggerRef.current?.focus();
                    });
                  }
                }
              }}
              placeholder="ค้นหา..."
              aria-label="ค้นหาตัวเลือก"
              className="w-full min-w-0 bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                aria-label="ล้างคำค้นหา"
                onClick={() => {
                  setQuery("");
                  searchInputRef.current?.focus();
                }}
                className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
              >
                <X aria-hidden="true" strokeWidth={1.5} className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
      )}

      {filteredOptions.length === 0 ? (
        <div className="py-5 text-center text-xs text-[var(--text-muted)]">
          ไม่พบรายการที่ตรงกัน
        </div>
      ) : (
        <div className="relative">
          <div
            ref={listRef}
            className="no-scrollbar max-h-60 space-y-0.5 overflow-y-auto overscroll-contain"
          >
            {filteredOptions.map((opt) => {
              const globalIdx = options.findIndex((o) => o.value === opt.value);
              const isSelected = opt.value === value;
              const isHighlighted = globalIdx === highlightedIndex && !query;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  disabled={opt.disabled}
                  aria-selected={isSelected}
                  data-selected={isSelected ? "true" : undefined}
                  onMouseEnter={() => {
                    if (globalIdx >= 0) setHighlightedIndex(globalIdx);
                  }}
                  onClick={() => {
                    if (opt.disabled) return;
                    onSelect(opt.value);
                    onClose();
                    window.requestAnimationFrame(() => {
                      triggerRef.current?.focus();
                    });
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-[10px] px-3 py-2 text-left text-sm transition-colors duration-100 disabled:cursor-not-allowed disabled:opacity-45 ${
                    isSelected
                      ? "bg-[var(--accent-soft)] font-medium text-[var(--text-primary)]"
                      : isHighlighted
                      ? "bg-[var(--bg-raised)] text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{opt.label}</span>
                    {opt.description && (
                      <span className="mt-0.5 block truncate text-[11px] text-[var(--text-muted)]">
                        {opt.description}
                      </span>
                    )}
                  </span>
                  {isSelected && (
                    <Check
                      aria-hidden="true"
                      strokeWidth={2}
                      className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div
            aria-hidden="true"
            style={{
              background:
                "linear-gradient(to bottom, var(--bg-card) 0%, color-mix(in srgb, var(--bg-card) 65%, transparent) 55%, transparent 100%)",
            }}
            className={`pointer-events-none absolute inset-x-0 top-0 h-6 transition-opacity duration-150 ${
              canScrollUp ? "opacity-100" : "opacity-0"
            }`}
          />

          <div
            aria-hidden="true"
            style={{
              background:
                "linear-gradient(to top, var(--bg-card) 0%, color-mix(in srgb, var(--bg-card) 65%, transparent) 55%, transparent 100%)",
            }}
            className={`pointer-events-none absolute inset-x-0 bottom-0 h-6 transition-opacity duration-150 ${
              canScrollDown ? "opacity-100" : "opacity-0"
            }`}
          />
        </div>
      )}
    </div>,
    document.body
  );
}

export function useSelectKeyboard(
  open: boolean,
  setOpen: (next: boolean) => void,
  options: readonly SelectDropdownOption[],
  value: string,
  onChange: (value: string) => void
) {
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const openMenu = useCallback(() => {
    const activeIdx = options.findIndex((opt) => opt.value === value && !opt.disabled);
    const fallbackIdx = options.findIndex((opt) => !opt.disabled);
    setHighlightedIndex(activeIdx >= 0 ? activeIdx : Math.max(0, fallbackIdx));
    setOpen(true);
  }, [options, setOpen, value]);

  const handleTriggerKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLElement>) => {
      if (options.length === 0) return;

      if (!open) {
        if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openMenu();
        }
        return;
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        for (let step = 1; step <= options.length; step++) {
          const next = (highlightedIndex + step) % options.length;
          if (!options[next]?.disabled) {
            setHighlightedIndex(next);
            break;
          }
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        for (let step = 1; step <= options.length; step++) {
          const next = (highlightedIndex - step + options.length) % options.length;
          if (!options[next]?.disabled) {
            setHighlightedIndex(next);
            break;
          }
        }
      } else if (e.key === "Home") {
        e.preventDefault();
        const first = options.findIndex((o) => !o.disabled);
        if (first >= 0) setHighlightedIndex(first);
      } else if (e.key === "End") {
        e.preventDefault();
        for (let i = options.length - 1; i >= 0; i--) {
          if (!options[i]?.disabled) {
            setHighlightedIndex(i);
            break;
          }
        }
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const target = options[highlightedIndex];
        if (target && !target.disabled) {
          onChange(target.value);
        }
        setOpen(false);
      } else if (e.key === "Tab") {
        setOpen(false);
      }
    },
    [highlightedIndex, onChange, open, openMenu, options, setOpen]
  );

  return {
    highlightedIndex,
    setHighlightedIndex,
    openMenu,
    handleTriggerKeyDown,
  };
}

interface SelectDropdownProps {
  value: string;
  onChange: (value: string) => void;
  options: readonly SelectDropdownOption[];
  ariaLabel?: string;
  placeholder?: string;
  disabled?: boolean;
  size?: "default" | "sm";
  align?: "left" | "right";
  menuMinWidth?: number;
  className?: string;
}

export function SelectDropdown({
  value,
  onChange,
  options,
  ariaLabel,
  placeholder = "เลือก...",
  disabled = false,
  size = "default",
  align = "left",
  menuMinWidth,
  className = "",
}: SelectDropdownProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();
  const [open, setOpen] = useState(false);

  const selectedOption = options.find((opt) => opt.value === value);
  const handleClose = useCallback(() => setOpen(false), []);
  const { highlightedIndex, setHighlightedIndex, openMenu, handleTriggerKeyDown } =
    useSelectKeyboard(open, setOpen, options, value, onChange);

  const sizeClasses =
    size === "sm"
      ? "h-9 min-h-0 rounded-full px-3.5 text-xs gap-2"
      : "min-h-[44px] w-full rounded-[var(--radius-control)] px-3 py-2 text-[0.9375rem] gap-2.5";

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          if (open) setOpen(false);
          else openMenu();
        }}
        onKeyDown={handleTriggerKeyDown}
        className={`flex cursor-pointer items-center justify-between border font-medium transition-[border-color,background-color,box-shadow] duration-150 focus:outline-none disabled:cursor-not-allowed disabled:opacity-55 ${sizeClasses} ${
          open
            ? "border-[var(--accent)] bg-[var(--bg-card)] shadow-[0_0_0_3px_var(--accent-soft)]"
            : "border-[var(--border-hairline)] bg-[var(--bg-input)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-input-hover)] focus-visible:border-[var(--accent)] focus-visible:bg-[var(--bg-card)] focus-visible:shadow-[0_0_0_3px_var(--accent-soft)]"
        } ${selectedOption ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"} ${className}`}
      >
        <span className="truncate text-left">{selectedOption?.label ?? placeholder}</span>
        <ChevronDown
          aria-hidden="true"
          strokeWidth={1.75}
          className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-150 ${
            open ? "rotate-180 text-[var(--text-primary)]" : ""
          }`}
        />
      </button>

      <SelectListboxPortal
        open={open}
        onClose={handleClose}
        triggerRef={triggerRef}
        options={options}
        value={value}
        onSelect={onChange}
        highlightedIndex={highlightedIndex}
        setHighlightedIndex={setHighlightedIndex}
        align={align}
        menuMinWidth={menuMinWidth}
        listboxId={listboxId}
        ariaLabel={ariaLabel}
      />
    </>
  );
}
