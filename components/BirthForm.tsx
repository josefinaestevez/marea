"use client";

import { useEffect, useEffectEvent, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Alert, Button, TextField } from "@josefinaestevez/ui";
import { EARLIEST_BIRTH_DATE, spelledBirthDate, type BirthDateRangeError } from "@/lib/birth-date";
import PlaceSearch from "./PlaceSearch";
import { useLanguage } from "./LanguageProvider";
import type { BirthData, BirthPlaceError, TransitInputField } from "@/types";
import type { GeocodeResult } from "@/app/api/geocode/route";

interface BirthFormProps {
  onSubmit: (data: BirthData) => void;
  isLoading: boolean;
  invalidField: TransitInputField | null;
  birthDateError?: BirthDateRangeError;
  birthPlaceError?: BirthPlaceError;
  checkFailed: boolean;
  onEdit: (field: TransitInputField) => void;
  onInvalid: (field: TransitInputField, dateError?: BirthDateRangeError, placeError?: BirthPlaceError) => void;
  /** Prefilled details, e.g. a saved profile. Change `resetKey` (or remount the form) to apply new ones. */
  initial?: BirthData;
  /**
   * Starts the birth details over from `initial` when it changes (e.g. another person picked), keeping the fields
   * in `leading` and `children` as they are, so a picker there keeps focus.
   */
  resetKey?: string;
  /** Label of the submit button; defaults to "Show my transits". */
  submitLabel?: string;
  /** Label of the submit button while `isLoading`; defaults to "Calculating…". */
  loadingLabel?: string;
  /** Extra fields shown before the birth date (they take part in the form's validation). */
  leading?: ReactNode;
  /** Extra fields shown above the submit button (they take part in the form's validation). */
  children?: ReactNode;
  /**
   * A Cancel button shown beside the submit button. The two then stay in view at the bottom of a scrolling dialog,
   * so a long form on a phone can be saved or left without scrolling down to them.
   */
  cancel?: ReactNode;
  /** Called with the details as typed (null until a date and a place are chosen), on mount and on every change. */
  onDetailsChange?: (data: BirthData | null) => void;
  /** Told the birth date as typed, even before the rest is filled in (the solar return's years follow it). */
  onBirthDateChange?: (birthDate: string) => void;
  /** Prefixes the fields' ids, for a page with two forms (synastry's two people). */
  idPrefix?: string;
}

function initialPlace(data?: BirthData): GeocodeResult | undefined {
  if (!data || data.lat == null || data.lon == null) return undefined;
  return { placeId: 0, displayName: data.birthPlace, lat: data.lat, lon: data.lon };
}

/** The details as typed, once a date and a place are chosen. */
function formDetails(birthDate: string, birthTime: string, place: GeocodeResult | null): BirthData | null {
  if (!birthDate || !place) return null;
  return {
    birthDate,
    birthPlace: place.displayName,
    birthTime: birthTime || undefined,
    lat: place.lat,
    lon: place.lon,
  };
}

export default function BirthForm({
  onSubmit,
  isLoading,
  invalidField,
  birthDateError,
  birthPlaceError,
  checkFailed,
  onEdit,
  onInvalid,
  initial,
  resetKey,
  submitLabel,
  loadingLabel,
  leading,
  children,
  cancel,
  onDetailsChange,
  onBirthDateChange,
  idPrefix = "",
}: BirthFormProps) {
  const { copy, locale } = useLanguage();
  const [birthDate, setBirthDate] = useState(initial?.birthDate ?? "");
  const [birthTime, setBirthTime] = useState(initial?.birthTime ?? "");
  const [startPlace, setStartPlace] = useState(() => initialPlace(initial));
  const [place, setPlace] = useState<GeocodeResult | null>(startPlace ?? null);
  const [shownKey, setShownKey] = useState(resetKey);
  if (shownKey !== resetKey) {
    setShownKey(resetKey);
    setBirthDate(initial?.birthDate ?? "");
    setBirthTime(initial?.birthTime ?? "");
    const restart = initialPlace(initial);
    setStartPlace(restart);
    setPlace(restart ?? null);
  }
  const dateInput = useRef<HTMLInputElement>(null);
  const timeInput = useRef<HTMLInputElement>(null);
  const timeField = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isLoading && invalidField === "birthDate") dateInput.current?.focus();
  }, [invalidField, isLoading]);

  const details = formDetails(birthDate, birthTime, place);
  const reportDetails = useEffectEvent(() => onDetailsChange?.(formDetails(birthDate, birthTime, place)));
  useEffect(() => {
    reportDetails();
  }, [birthDate, birthTime, place]);
  const reportBirthDate = useEffectEvent(() => onBirthDateChange?.(birthDate));
  useEffect(() => {
    reportBirthDate();
  }, [birthDate]);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isLoading) return;
    // The submit button stays enabled (#307): the browser checks the date and the other native fields first, and a
    // place typed but not picked from the list is reported here, under its field.
    if (!details) {
      onInvalid("birthPlace", undefined, "notChosen");
      document.getElementById(`${idPrefix}birthPlace`)?.focus();
      return;
    }
    onSubmit(details);
  }

  const descriptionId = invalidField ? `${idPrefix}${invalidField}-error` : undefined;

  function errorMessage(field: TransitInputField) {
    if (invalidField !== field) return undefined;
    if (field === "birthDate" && birthDateError) return copy.birthDateRange[birthDateError];
    if (field === "birthPlace" && birthPlaceError) return copy.birthPlaceError[birthPlaceError];
    return copy.fieldError[field];
  }

  return (
    <form onSubmit={handleSubmit} aria-busy={isLoading}>
      <fieldset disabled={isLoading} className="min-w-0 space-y-5">
        {leading}
        <TextField
          ref={dateInput}
          id={`${idPrefix}birthDate`}
          type="date"
          label={copy.birthDate}
          // The field shows its date in the browser's order, which may not be the page's (mm/dd on /es in an
          // English browser), so the date is also spelled out in the page's language once picked (#314), except
          // while an error for it shows.
          hint={invalidField === "birthDate" ? undefined : spelledBirthDate(birthDate, locale)}
          required
          min={EARLIEST_BIRTH_DATE}
          value={birthDate}
          onChange={(event) => {
            setBirthDate(event.target.value);
            onEdit("birthDate");
          }}
          onInvalid={(event) => {
            event.preventDefault();
            onInvalid("birthDate", event.currentTarget.validity.rangeUnderflow ? "tooEarly" : undefined);
            event.currentTarget.focus();
          }}
          error={invalidField === "birthDate" ? <span role="alert">{errorMessage("birthDate")}</span> : undefined}
        />

        <div ref={timeField} tabIndex={-1} className="outline-hidden">
          <TextField
            ref={timeInput}
            id={`${idPrefix}birthTime`}
            type="time"
            label={
              <>
                {copy.birthTime} <span className="text-text-muted">{copy.optional}</span>
              </>
            }
            value={birthTime}
            onChange={(event) => {
              setBirthTime(event.target.value);
              onEdit("birthTime");
            }}
            onInvalid={(event) => {
              event.preventDefault();
              onInvalid("birthTime");
              event.currentTarget.focus();
            }}
            error={invalidField === "birthTime" ? <span role="alert">{errorMessage("birthTime")}</span> : undefined}
            hint={birthTime ? undefined : copy.birthTimeHint}
          />
          {/* The iPhone time wheel has no way to empty the field once a time is picked (#426). */}
          {birthTime && (
            <Button
              type="button"
              variant="link"
              tone="muted"
              size="sm"
              // Where the hint was, in the hint's line (a 24px target over it), so the form keeps its height.
              className="-mb-1 mt-0.5 flex h-auto min-h-6 w-fit px-0 py-1 text-xs leading-4 underline underline-offset-2"
              onClick={() => {
                setBirthTime("");
                onEdit("birthTime");
                // Focusing the input on a touch screen opens the time wheel again, which would put a time
                // back, so focus goes to the field's wrapper there instead.
                if (window.matchMedia("(pointer: coarse)").matches) timeField.current?.focus();
                else timeInput.current?.focus();
              }}
            >
              {copy.clearBirthTime}
            </Button>
          )}
        </div>

        {/* Birth place */}
        <div>
          <label htmlFor={`${idPrefix}birthPlace`} className="mb-1.5 block font-text text-sm text-text-secondary">
            {copy.birthPlace}
            <span aria-hidden="true" className="ml-1 text-accent">
              *
            </span>
          </label>
          <PlaceSearch
            // Takes its starting place only when it mounts.
            key={resetKey}
            id={`${idPrefix}birthPlace`}
            required
            initial={startPlace}
            onSelect={(result) => {
              setPlace(result);
              onEdit("birthPlace");
            }}
            onClear={() => {
              setPlace(null);
              onEdit("birthPlace");
            }}
            invalid={invalidField === "birthPlace"}
            describedBy={invalidField === "birthPlace" ? descriptionId : undefined}
          />
          {invalidField === "birthPlace" && (
            <p id={descriptionId} role="alert" className="mt-1.5 font-text text-sm text-danger">
              {errorMessage("birthPlace")}
            </p>
          )}
          <p className="mt-1.5 font-text text-xs text-text-muted">
            {copy.placeHint} {copy.placeCredit}{" "}
            <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" className="underline">
              Open-Meteo.com
            </a>
            .
          </p>
        </div>

        {children}

        {checkFailed && <Alert appearance="inline">{copy.birthDetailsCheckFailed}</Alert>}
        {cancel ? (
          <div className="sticky bottom-0 -mx-1 flex gap-3 bg-surface px-1 py-2">
            {cancel}
            <Button type="submit" disabled={isLoading} className="flex-1 whitespace-nowrap px-4">
              {isLoading ? (loadingLabel ?? copy.shortCalculating) : (submitLabel ?? copy.showTransits)}
            </Button>
          </div>
        ) : (
          <Button type="submit" disabled={isLoading} className="w-full">
            {isLoading ? (loadingLabel ?? copy.shortCalculating) : (submitLabel ?? copy.showTransits)}
          </Button>
        )}
      </fieldset>
    </form>
  );
}
