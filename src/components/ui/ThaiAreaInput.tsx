"use client";

import { Minus, Plus } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  raiNganWahToSqWah,
  sqWahToRaiDecimal,
  sqWahToRaiNganWah,
  sqWahToSqMeters,
} from "@/domain/area";

interface AreaSegmentCellProps {
  label: string;
  value: number;
  max?: number;
  onCommit: (next: number) => void;
}

function AreaSegmentCell({ label, value, max, onCommit }: AreaSegmentCellProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(() => String(value));

  useEffect(() => {
    if (!focused) {
      setDraft(String(value));
    }
  }, [value, focused]);

  const applyDelta = (delta: number) => {
    const base = Number(draft === "" ? value : draft) || 0;
    let next = Math.max(0, base + delta);
    if (typeof max === "number") next = Math.min(max, next);
    setDraft(String(next));
    onCommit(next);
  };

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className="flex min-w-0 cursor-text flex-col justify-between px-3 py-2 transition-colors hover:bg-[var(--bg-input-hover)] focus-within:bg-[var(--bg-card)] sm:px-4 sm:py-3"
    >
      <div className="mb-1 flex items-center justify-between gap-1">
        <span className="text-[11px] font-medium text-[var(--text-muted)]">{label}</span>
        <div
          onClick={(e) => e.stopPropagation()}
          className="hidden items-center gap-1 sm:flex"
        >
          <button
            type="button"
            tabIndex={-1}
            aria-label={`ลด ${label}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyDelta(-1)}
            className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-raised)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Minus aria-hidden="true" strokeWidth={1.75} className="h-3 w-3" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label={`เพิ่ม ${label}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyDelta(1)}
            className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-raised)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Plus aria-hidden="true" strokeWidth={1.75} className="h-3 w-3" />
          </button>
        </div>
      </div>

      <input
        ref={inputRef}
        type="text"
        inputMode="numeric"
        aria-label={label}
        value={draft}
        placeholder="0"
        onFocus={(e) => {
          setFocused(true);
          const el = e.currentTarget;
          requestAnimationFrame(() => el.select());
        }}
        onBlur={() => {
          setFocused(false);
          if (draft === "") {
            setDraft("0");
            onCommit(0);
          } else {
            let num = Math.max(0, Number(draft) || 0);
            if (typeof max === "number") num = Math.min(max, num);
            setDraft(String(num));
            onCommit(num);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp") {
            e.preventDefault();
            applyDelta(1);
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            applyDelta(-1);
          }
        }}
        onChange={(e) => {
          const cleaned = e.target.value.replace(/,/g, "");
          if (!/^\d*$/.test(cleaned)) return;
          setDraft(cleaned);
          let num = cleaned === "" ? 0 : Number(cleaned);
          if (typeof max === "number") num = Math.min(max, num);
          onCommit(num);
        }}
        className="font-display-num w-full min-w-0 bg-transparent text-xl font-semibold leading-tight text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none sm:text-2xl"
      />
    </div>
  );
}

interface ThaiAreaInputProps {
  valueSqWah: number;
  onChangeSqWah: (sqWah: number) => void;
  label?: string;
  headerAction?: ReactNode;
}

export function ThaiAreaInput({
  valueSqWah,
  onChangeSqWah,
  label = "ขนาดพื้นที่ (ไร่ - งาน - ตร.ว.)",
  headerAction,
}: ThaiAreaInputProps) {
  const { rai, ngan, sqWah } = sqWahToRaiNganWah(valueSqWah);

  const updatePart = (part: "rai" | "ngan" | "sqWah", num: number) => {
    const next = {
      rai: part === "rai" ? num : rai,
      ngan: part === "ngan" ? num : ngan,
      sqWah: part === "sqWah" ? num : sqWah,
    };
    onChangeSqWah(raiNganWahToSqWah(next));
  };

  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <span className="field-label !mb-0">{label}</span>
        {headerAction}
      </div>
      <div className="overflow-hidden rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-input)] shadow-[var(--shadow-input-inset)] transition-[border-color,box-shadow] focus-within:border-[var(--accent)] focus-within:shadow-[0_0_0_3px_var(--accent-soft)]">
        <div className="grid grid-cols-3 divide-x divide-[var(--border-hairline)]">
          <AreaSegmentCell
            label="ไร่"
            value={rai}
            onCommit={(n) => updatePart("rai", n)}
          />
          <AreaSegmentCell
            label="งาน"
            value={ngan}
            max={99}
            onCommit={(n) => updatePart("ngan", n)}
          />
          <AreaSegmentCell
            label="ตร.ว."
            value={sqWah}
            max={999}
            onCommit={(n) => updatePart("sqWah", n)}
          />
        </div>
        <div className="font-mono-num flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-[var(--border-hairline)] bg-[var(--bg-raised)]/55 px-3 py-2 text-[11px] text-[var(--text-secondary)] sm:px-4">
          <span>รวม {sqWahToRaiDecimal(valueSqWah).toLocaleString("th-TH")} ไร่</span>
          <span>
            {sqWahToSqMeters(valueSqWah).toLocaleString("th-TH")} ตร.ม. •{" "}
            {valueSqWah.toLocaleString("th-TH")} ตร.ว.
          </span>
        </div>
      </div>
    </div>
  );
}
