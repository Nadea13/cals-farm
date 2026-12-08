"use client";

import { useId, useRef } from "react";
import { formatThaiDate, type CalendarMode } from "@/domain/thaiDate";

interface ThaiDateInputProps {
  value: string;
  onChange: (isoDate: string) => void;
  label?: string;
  calendarMode?: CalendarMode;
  required?: boolean;
}

export function ThaiDateInput({
  value,
  onChange,
  label = "วันที่",
  calendarMode = "BE",
  required = false,
}: ThaiDateInputProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className="precision-tile px-3 py-2 sm:px-4 sm:py-3"
    >
      <div className="mb-1 flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="precision-tile-label">
          {label}
        </label>
        {value && (
          <span className="font-mono-num precision-unit-pill">
            {formatThaiDate(value, calendarMode, "short")}
          </span>
        )}
      </div>
      <input
        ref={inputRef}
        id={inputId}
        type="date"
        value={value}
        required={required}
        onChange={(e) => onChange(e.target.value)}
        className="font-mono-num w-full min-w-0 bg-transparent text-sm font-medium leading-snug text-[var(--text-primary)] focus:outline-none"
      />
    </div>
  );
}
