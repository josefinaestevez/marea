"use client";

import { useCallback, useSyncExternalStore } from "react";

/** How the reader likes to see a chart: the wheel or a table (#294). */
export type ChartLayout = "wheel" | "table";

/** Kept on this device, like the chart settings, so the next chart opens the way the reader left the last one. */
const STORAGE_KEY = "chartLayout";

const listeners = new Set<() => void>();
// Set when the choice couldn't be stored (storage blocked or full), so it still shows on this page.
let unsaved: ChartLayout | null = null;

function read(): ChartLayout {
  if (unsaved) return unsaved;
  try {
    return localStorage.getItem(STORAGE_KEY) === "table" ? "table" : "wheel";
  } catch {
    return "wheel";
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
    try {
      localStorage.setItem(STORAGE_KEY, next);
      unsaved = null;
    } catch {
      // Not kept: the change still shows on this page.
      unsaved = next;
    }
    listeners.forEach((listener) => listener());
  }, []);
  return [layout, setLayout];
}
