"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";

interface SheetEntry {
  id: string;
  onCloseRef: RefObject<() => void>;
}

interface TopSheetContextValue {
  hasProvider: boolean;
  hasOpenSheet: boolean;
  registerSheet: (id: string, onCloseRef: RefObject<() => void>) => () => void;
  closeTopSheet: () => void;
  closeAllSheets: () => void;
}

const NOOP_CONTEXT: TopSheetContextValue = {
  hasProvider: false,
  hasOpenSheet: false,
  registerSheet: () => () => undefined,
  closeTopSheet: () => undefined,
  closeAllSheets: () => undefined,
};

const TopSheetContext = createContext<TopSheetContextValue>(NOOP_CONTEXT);

export function TopSheetProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [sheets, setSheets] = useState<SheetEntry[]>([]);
  const sheetsRef = useRef<SheetEntry[]>(sheets);
  sheetsRef.current = sheets;

  const registerSheet = useCallback((id: string, onCloseRef: RefObject<() => void>) => {
    setSheets((prev) => {
      const filtered = prev.filter((item) => item.id !== id);
      return [...filtered, { id, onCloseRef }];
    });
    return () => {
      setSheets((prev) => prev.filter((item) => item.id !== id));
    };
  }, []);

  const closeTopSheet = useCallback(() => {
    const current = sheetsRef.current;
    const top = current[current.length - 1];
    top?.onCloseRef.current?.();
  }, []);

  const closeAllSheets = useCallback(() => {
    const current = [...sheetsRef.current].reverse();
    for (const entry of current) {
      entry.onCloseRef.current?.();
    }
  }, []);

  const hasOpenSheet = sheets.length > 0;

  // Close topmost sheet on Escape
  useEffect(() => {
    if (!hasOpenSheet) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeTopSheet();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hasOpenSheet, closeTopSheet]);

  // Lock body scroll while a top sheet is open
  useEffect(() => {
    if (typeof document === "undefined" || !hasOpenSheet) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [hasOpenSheet]);

  // Close any open sheet cleanly if route changes
  useEffect(() => {
    if (sheetsRef.current.length > 0) {
      closeAllSheets();
    }
  }, [pathname, closeAllSheets]);

  return (
    <TopSheetContext.Provider
      value={{
        hasProvider: true,
        hasOpenSheet,
        registerSheet,
        closeTopSheet,
        closeAllSheets,
      }}
    >
      {children}
    </TopSheetContext.Provider>
  );
}

export function useTopSheet(): TopSheetContextValue {
  return useContext(TopSheetContext);
}
