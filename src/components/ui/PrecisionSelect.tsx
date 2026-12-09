"use client";

import { ChevronDown } from "lucide-react";
import { useCallback, useId, useRef, useState } from "react";
import {
  SelectListboxPortal,
  useSelectKeyboard,
  type SelectDropdownOption,
} from "./SelectDropdown";

export type PrecisionSelectOption = SelectDropdownOption;

interface PrecisionSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: PrecisionSelectOption[];
  className?: string;
}

/**
 * Integrated-label select tile backed by Cals Farm's custom floating listbox.
 */
export function PrecisionSelect({
  label,
  value,
  onChange,
  options,
  className = "",
}: PrecisionSelectProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();
  const [open, setOpen] = useState(false);

  const selectedLabel = options.find((opt) => opt.value === value)?.label ?? "";
  const handleClose = useCallback(() => setOpen(false), []);
  const { highlightedIndex, setHighlightedIndex, openMenu, handleTriggerKeyDown } =
    useSelectKeyboard(open, setOpen, options, value, onChange);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={label}
        onClick={() => {
          if (open) setOpen(false);
          else openMenu();
        }}
        onKeyDown={handleTriggerKeyDown}
        className={`precision-tile cursor-pointer px-3 py-2 text-left focus:outline-none sm:px-4 sm:py-3 ${
          open
            ? "!border-[var(--accent)] !bg-[var(--bg-card)] !shadow-[0_0_0_3px_var(--accent-soft)]"
            : ""
        } ${className}`}
      >
        <span className="precision-tile-label mb-1 block truncate">{label}</span>
        <div className="flex w-full items-center justify-between gap-2">
          <span className="truncate text-sm font-medium leading-snug text-[var(--text-primary)]">
            {selectedLabel}
          </span>
          <ChevronDown
            aria-hidden="true"
            strokeWidth={1.75}
            className={`pointer-events-none h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-150 ${
              open ? "rotate-180 text-[var(--text-primary)]" : ""
            }`}
          />
        </div>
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
        listboxId={listboxId}
        ariaLabel={label}
      />
    </>
  );
}
