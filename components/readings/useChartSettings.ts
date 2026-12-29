"use client";

import { useCallback, useSyncExternalStore } from "react";
import { DEFAULT_SETTINGS, parseChartSettings } from "@josefinaestevez/astrology";
import type { ChartSettings } from "@/types";

/** The reader's house system and node, kept on this device so they don't have to pick them for every chart. */
const STORAGE_KEY = "chartSettings";

const listeners = new Set<() => void>();
// The value read last, by its stored text, so each read of an unchanged setting returns the same object.
let cached: { raw: string | null; settings: ChartSettings } = { raw: null, settings: DEFAULT_SETTINGS };

function read(): ChartSettings {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage blocked (private mode, a sandboxed frame): the defaults, as on the server.
  }
  if (raw === cached.raw) return cached.settings;
  let parsed: ChartSettings | null = null;
  try {
    parsed = raw === null ? null : parseChartSettings(JSON.parse(raw));
  } catch {
    // Not JSON: treated like any other value that isn't allowed.
  }
  cached = { raw, settings: parsed ?? DEFAULT_SETTINGS };
  return cached.settings;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab changed them.
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * The chart settings every chart on this device uses: the birth chart, the solar return, synastry and the
 * charts saved in the journal. A change shows at once everywhere they're shown and is kept for next time.
 */
export function useChartSettings(): [ChartSettings, (settings: ChartSettings) => void] {
  const settings = useSyncExternalStore(subscribe, read, () => DEFAULT_SETTINGS);
  const setSettings = useCallback((next: ChartSettings) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Not kept: the change still shows on this page.
      cached = { raw: cached.raw, settings: next };
    }
    listeners.forEach((listener) => listener());
  }, []);
  return [settings, setSettings];
}
