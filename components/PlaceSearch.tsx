"use client";

import { useState, useEffect, useRef } from "react";
import { Combobox } from "@josefinaestevez/ui";
import type { GeocodeResult } from "@/app/api/geocode/route";
import type { Language } from "@/lib/language";
import { geocodeResponseSchema } from "@/lib/geocode";
import { useLanguage } from "./LanguageProvider";

interface PlaceSearchProps {
  id?: string;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
  required?: boolean;
  /** A place already chosen, e.g. from a saved profile. Remount to change it. */
  initial?: GeocodeResult;
  onSelect: (result: GeocodeResult) => void;
  onClear: () => void;
}

// Places are searched for once the reader pauses typing; Enter searches straight away (and retries).
const MIN_QUERY_LENGTH = 3;
const TYPING_PAUSE_MS = 350;
// Longer than the server's own limit on the place search, so its answer arrives first.
const REQUEST_TIMEOUT_MS = 10_000;
type SearchMessage = { kind: "noPlaces" | "placeFailed" } | { kind: "placeBusy"; seconds: number };

function splitDisplayName(displayName: string): { primary: string; secondary: string } {
  const idx = displayName.indexOf(",");
  if (idx === -1) return { primary: displayName, secondary: "" };
  return {
    primary: displayName.slice(0, idx).trim(),
    secondary: displayName.slice(idx + 1).trim(),
  };
}

export default function PlaceSearch({
  id,
  placeholder,
  invalid,
  describedBy,
  required,
  initial,
  onSelect,
  onClear,
}: PlaceSearchProps) {
  const { copy, language, locale } = useLanguage();
  const [inputValue, setInputValue] = useState(initial?.displayName ?? "");
  const [suggestions, setSuggestions] = useState<GeocodeResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchLanguage, setSearchLanguage] = useState<Language>();
  const [isConfirmed, setIsConfirmed] = useState(Boolean(initial));
  const [message, setMessage] = useState<SearchMessage | null>(null);
  const searchRef = useRef<AbortController | null>(null);

  const query = inputValue.trim();
  const isSearching = isLoading && searchLanguage === language;
  const canSearch = query.length >= MIN_QUERY_LENGTH && !isSearching && !isConfirmed;
  // Results found in another language are kept but not offered until it comes back.
  const shown = searchLanguage === language ? suggestions : [];

  // Search once the reader pauses typing. `search` is read through a ref, so a pending timer runs
  // the latest one; only a changed query, language or choice restarts the wait.
  const pauseRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const searchNow = useRef<() => Promise<void>>(async () => {});
  useEffect(() => {
    searchNow.current = search;
  });
  useEffect(() => {
    if (query.length < MIN_QUERY_LENGTH || isConfirmed) return;
    pauseRef.current = setTimeout(() => void searchNow.current(), TYPING_PAUSE_MS);
    return () => clearTimeout(pauseRef.current);
  }, [query, language, isConfirmed]);

  async function search() {
    clearTimeout(pauseRef.current);
    if (!canSearch) return;
    searchRef.current?.abort();
    const controller = new AbortController();
    searchRef.current = controller;
    // Aborted by a newer search or edit (through `controller`) or by the timeout, which still fails
    // this search. Not AbortSignal.any, which older iOS Safari lacks.
    const request = new AbortController();
    controller.signal.addEventListener("abort", () => request.abort());
    const timeout = setTimeout(() => request.abort(), REQUEST_TIMEOUT_MS);
    setSearchLanguage(language);
    setIsLoading(true);
    setSuggestions([]);
    setMessage(null);
    try {
      const params = new URLSearchParams({ q: query, language });
      const res = await fetch(`/api/geocode?${params}`, {
        signal: request.signal,
      });
      if (controller.signal.aborted) return;
      if (!res.ok) {
        setSuggestions([]);
        setMessage(
          res.status === 429
            ? { kind: "placeBusy", seconds: Number(res.headers.get("Retry-After")) }
            : { kind: "placeFailed" }
        );
        return;
      }

      const results = geocodeResponseSchema.parse(await res.json());
      if (controller.signal.aborted) return;
      // New results open the list with the first highlighted (Combobox).
      setSuggestions(results);
      if (results.length === 0) setMessage({ kind: "noPlaces" });
    } catch {
      if (controller.signal.aborted) return;
      setSuggestions([]);
      setMessage({ kind: "placeFailed" });
    } finally {
      clearTimeout(timeout);
      if (!controller.signal.aborted) setIsLoading(false);
    }
  }

  function handleInputChange(value: string) {
    searchRef.current?.abort();
    setIsLoading(false);
    setInputValue(value);
    setSuggestions([]);
    setMessage(null);
    if (isConfirmed) {
      setIsConfirmed(false);
      onClear();
    }
  }

  function handleSelect(result: GeocodeResult) {
    setInputValue(result.displayName);
    setIsConfirmed(true);
    setSuggestions([]);
    onSelect(result);
  }

  const statusText =
    message?.kind === "placeBusy" && Number.isFinite(message.seconds) && message.seconds > 0
      ? copy.placeRetryAfter(
          message.seconds.toLocaleString(locale, { style: "unit", unit: "second", unitDisplay: "long" })
        )
      : message && copy[message.kind];

  return (
    <Combobox
      id={id}
      value={inputValue}
      onValueChange={handleInputChange}
      options={shown.map((result) => {
        const { primary, secondary } = splitDisplayName(result.displayName);
        return { id: String(result.placeId), label: primary, description: secondary || undefined };
      })}
      onSelect={(option) => {
        const result = shown.find((place) => String(place.placeId) === option.id);
        if (result) handleSelect(result);
      }}
      // Enter searches straight away (and retries); once a place is chosen it submits the form.
      onEnter={isConfirmed ? undefined : () => void search()}
      listLabel={copy.matchingPlaces}
      loading={isSearching}
      loadingLabel={copy.searching}
      status={searchLanguage === language ? statusText : null}
      confirmed={isConfirmed}
      placeholder={placeholder ?? copy.placePlaceholder}
      // aria-required, not required: the form checks that a place was chosen (not just
      // typed) and shows its own translated error instead of the browser's.
      aria-required={required || undefined}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
    />
  );
}
