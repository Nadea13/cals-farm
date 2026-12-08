"use client";

import { ChevronDown } from "lucide-react";

export interface PrecisionSelectOption {
  value: string;
  label: string;
}

interface PrecisionSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: PrecisionSelectOption[];
  className?: string;
}

/**
 * Integrated-label select tile with crisp Lucide indicator and full accessibility.
 * Zero double-arrow browser chrome clutter.
 */
export function PrecisionSelect({
  label,
  value,
  onChange,
  options,
  className = "",
}: PrecisionSelectProps) {
  const selectedLabel = options.find((opt) => opt.value === value)?.label ?? "";

  return (
    <div className={`precision-tile cursor-pointer px-3 py-2 sm:px-4 sm:py-3 ${className}`}>
      <span className="precision-tile-label mb-1 block truncate">{label}</span>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-sm font-medium leading-snug text-[var(--text-primary)]">
          {selectedLabel}
        </span>
        <ChevronDown
          aria-hidden="true"
          strokeWidth={1.75}
          className="pointer-events-none h-4 w-4 shrink-0 text-[var(--text-muted)]"
        />
      </div>

      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      >
        {options.map((opt) => (
          <option
            key={opt.value}
            value={opt.value}
            className="bg-[var(--bg-card)] text-[var(--text-primary)]"
          >
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
