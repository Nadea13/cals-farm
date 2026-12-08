"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useTopSheet } from "@/components/layout/TopSheetContext";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  maxWidthClass?: string;
}

const EXIT_DURATION_MS = 220;

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = "max-w-2xl",
}: ModalProps) {
  const sheetId = useId();
  const { hasProvider, registerSheet } = useTopSheet();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [rendered, setRendered] = useState(open);

  useEffect(() => {
    if (open) {
      setRendered(true);
      return;
    }
    if (!rendered) return;
    const timer = window.setTimeout(() => {
      setRendered(false);
    }, EXIT_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [open, rendered]);

  useEffect(() => {
    if (!open || !hasProvider) return;
    return registerSheet(sheetId, onCloseRef);
  }, [open, hasProvider, registerSheet, sheetId]);

  // Fallback Escape key handler when rendered outside TopSheetProvider
  useEffect(() => {
    if (!open || hasProvider) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, hasProvider]);

  if (!open && !rendered) return null;

  const isClosing = !open && rendered;

  return (
    <div
      onClick={() => {
        if (!isClosing) onClose();
      }}
      className={`no-print fixed inset-x-0 top-[72px] bottom-0 z-[45] flex flex-col justify-start overflow-hidden bg-black/60 backdrop-blur-[3px] sm:top-[80px] lg:top-20 ${
        isClosing ? "animate-backdrop-fade-out pointer-events-none" : "animate-backdrop-fade"
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ boxShadow: "var(--shadow-float)" }}
        className={`flex max-h-full w-full flex-col overflow-hidden rounded-b-[24px] border-t border-b border-[var(--border-strong)] bg-[var(--bg-card)] ${
          isClosing ? "animate-top-sheet-exit" : "animate-top-sheet"
        }`}
      >
        <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-sidebar)] px-4 py-3.5 sm:px-6">
          <div className={`mx-auto flex w-full items-start justify-between gap-3 ${maxWidthClass}`}>
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">{title}</h2>
              {subtitle && <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{subtitle}</p>}
            </div>
            {!hasProvider && (
              <button
                type="button"
                onClick={onClose}
                className="btn-field btn-ghost h-9 w-9 min-h-0 shrink-0 p-0"
                aria-label="ปิดหน้าต่าง"
              >
                <X aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
        <div className="overflow-y-auto px-4 pt-4 pb-[max(20px,env(safe-area-inset-bottom))] sm:px-6 sm:pt-5">
          <div className={`mx-auto w-full ${maxWidthClass}`}>{children}</div>
        </div>
      </div>
    </div>
  );
}
