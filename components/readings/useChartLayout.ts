"use client";

import { useCallback, useSyncExternalStore } from "react";

/** How the reader likes to see a chart: the wheel or a table (#294). */
export type ChartLayout = "wheel" | "table";

/** Kept on this device, like the chart settings, so the next chart opens the way the reader left the last one. */
const STORAGE_KEY = "chartLayout";

const listeners = new Set<() => void>();
// Used when storage is blocked, so a change still shows on this page.
let fallback: ChartLayout = "wheel";

function read(): ChartLayout {
  try {
    return localStorage.getItem(STORAGE_KEY) === "table" ? "table" : "wheel";
  } catch {
    return fallback;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab changed it.
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** The wheel or table view every chart on this device opens with; the wheel until the reader picks the table. */
export function useChartLayout(): [ChartLayout, (layout: ChartLayout) => void] {
  const layout = useSyncExternalStore(subscribe, read, () => "wheel" as const);
  const setLayout = useCallback((next: ChartLayout) => {
    fallback = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Not kept: the change still shows on this page.
    }
    listeners.forEach((listener) => listener());
  }, []);
  return [layout, setLayout];
}
