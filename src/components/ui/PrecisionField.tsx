"use client";

import { Minus, Plus, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

interface PrecisionFieldProps {
  label: string;
  unit?: string;
  type?: "number" | "text";
  value: string | number;
  onChange: (value: string) => void;
  min?: number;
  max?: number;
  step?: number | string;
  stepAmount?: number;
  integer?: boolean;
  stepper?: boolean;
  clearable?: boolean;
  placeholder?: string;
  required?: boolean;
  align?: "left" | "center" | "right";
  numeric?: boolean;
  large?: boolean;
  rightLabel?: ReactNode;
  className?: string;
}

function clampNumeric(val: number, min?: number, max?: number): number {
  let next = val;
  if (typeof min === "number") next = Math.max(min, next);
  if (typeof max === "number") next = Math.min(max, next);
  return Math.round(next * 10000) / 10000;
}

/**
 * Tactile integrated-label precision tile input.
 * Features draft-string editing (zero `0`-fighting & smooth decimals),
 * 1-tap select-all on focus, arrow/button stepping, and crisp embedded unit badges.
 */
export function PrecisionField({
  label,
  unit,
  type = "number",
  value,
  onChange,
  min,
  max,
  stepAmount = 1,
  integer = false,
  stepper = false,
  clearable = false,
  placeholder,
  required = false,
  align = "left",
  numeric,
  large = false,
  rightLabel,
  className = "",
}: PrecisionFieldProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const isNumeric = numeric ?? type === "number";

  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(() => (value === "" ? "" : String(value)));

  useEffect(() => {
    if (!focused) {
      setDraft(value === "" ? "" : String(value));
    }
  }, [value, focused]);

  const handleNumericChange = (raw: string) => {
    // Normalize Thai digits or commas cleanly, allow free decimal draft while typing
    const cleaned = raw.replace(/,/g, "");
    const regex = integer ? /^\d*$/ : /^\d*\.?\d*$/;
    if (!regex.test(cleaned)) return;

    setDraft(cleaned);
    if (cleaned === "" || cleaned === ".") {
      onChange(min !== undefined && min > 0 ? String(min) : "0");
      return;
    }

    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) {
      onChange(cleaned);
    }
  };

  const applyStep = (delta: number) => {
    const base = Number(draft === "" || draft === "." ? value : draft) || 0;
    const next = clampNumeric(base + delta, min, max);
    const nextStr = String(next);
    setDraft(nextStr);
    onChange(nextStr);
  };

  const alignClass =
    align === "right" ? "text-right" : align === "center" ? "text-center" : "text-left";
  const valueSizeClass = isNumeric
    ? large
      ? "font-display-num text-xl sm:text-2xl font-semibold leading-tight"
      : "font-display-num text-lg sm:text-[19px] font-semibold leading-tight"
    : "text-sm sm:text-[15px] font-medium leading-snug";

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className={`precision-tile px-3 py-2 sm:px-4 sm:py-3 ${className}`}
    >
      <div className="mb-1 flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="precision-tile-label truncate">
          {label}
        </label>
        {rightLabel ? (
          <div onClick={(e) => e.stopPropagation()} className="shrink-0">
            {rightLabel}
          </div>
        ) : unit ? (
          <span className="precision-unit-pill shrink-0">{unit}</span>
        ) : null}
      </div>

      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          inputMode={isNumeric ? (integer ? "numeric" : "decimal") : "text"}
          value={isNumeric ? draft : String(value)}
          placeholder={placeholder ?? (isNumeric ? "0" : undefined)}
          required={required}
          onFocus={(e) => {
            setFocused(true);
            if (isNumeric) {
              const el = e.currentTarget;
              requestAnimationFrame(() => el.select());
            }
          }}
          onBlur={() => {
            setFocused(false);
            if (isNumeric) {
              if (draft === "" || draft === ".") {
                const fallback = min !== undefined && min > 0 ? String(min) : "0";
                setDraft(fallback);
                onChange(fallback);
              } else {
                const parsed = Number(draft);
                if (Number.isFinite(parsed)) {
                  const clamped = clampNumeric(parsed, min, max);
                  const str = String(clamped);
                  setDraft(str);
                  onChange(str);
                }
              }
            }
          }}
          onKeyDown={(e) => {
            if (!isNumeric) return;
            if (e.key === "ArrowUp") {
              e.preventDefault();
              applyStep(stepAmount);
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              applyStep(-stepAmount);
            }
          }}
          onChange={(e) => {
            if (isNumeric) {
              handleNumericChange(e.target.value);
            } else {
              onChange(e.target.value);
            }
          }}
          className={`w-full min-w-0 bg-transparent text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-normal focus:outline-none ${valueSizeClass} ${alignClass}`}
        />

        {rightLabel && unit && (
          <span className="precision-unit-pill shrink-0">{unit}</span>
        )}

        {clearable && !isNumeric && String(value).length > 0 && (
          <button
            type="button"
            tabIndex={-1}
            aria-label={`ล้างค่า ${label}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
              inputRef.current?.focus();
            }}
            className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
          >
            <X aria-hidden="true" strokeWidth={1.75} className="h-3.5 w-3.5" />
          </button>
        )}

        {isNumeric && stepper && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="hidden shrink-0 items-center gap-1 sm:flex"
          >
            <button
              type="button"
              tabIndex={-1}
              aria-label={`ลด ${label}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyStep(-stepAmount)}
              className="stepper-btn"
            >
              <Minus aria-hidden="true" strokeWidth={1.75} className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label={`เพิ่ม ${label}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyStep(stepAmount)}
              className="stepper-btn"
            >
              <Plus aria-hidden="true" strokeWidth={1.75} className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
