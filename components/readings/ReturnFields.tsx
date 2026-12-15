"use client";

import { useContext, useId } from "react";
import { ForSelfContext } from "@/components/ForSelf";
import { inputVariants } from "@josefinaestevez/ui";
import { useLanguage } from "@/components/LanguageProvider";
import PlaceSearch from "@/components/PlaceSearch";
import type { ReturnPlace } from "@/lib/profiles";
import { EARLIEST_BIRTH_DATE } from "@/lib/birth-date";
import { returnYears, type ReturnChoice } from "@/lib/readings/solar-return";
import { solarReturnCopy } from "@/lib/solar-return-copy";

export type { ReturnChoice };

/**
 * On the solar return form, with the birth details: the year and where the person is on their birthday,
 * so all of a return's details are changed in one place (Change details).
 */
export default function ReturnFields({
  birthDate,
  value,
  onChange,
  keptPlace,
}: {
  /** The birth date as typed: the years start after it. */
  birthDate: string;
  value: ReturnChoice;
  onChange: (value: ReturnChoice) => void;
  /** The place the chosen person keeps for their return, shown while no other is picked. */
  keptPlace: ReturnPlace | null;
}) {
  const { language } = useLanguage();
  const t = solarReturnCopy[language];
  const forSelf = useContext(ForSelfContext);
  const yearId = useId();
  // Only for a whole, possible date: while a year is typed digit by digit the date reads e.g. 0019-06-15.
  const dated = /^\d{4}-\d{2}-\d{2}$/.test(birthDate) && birthDate >= EARLIEST_BIRTH_DATE;
  const years = dated ? returnYears(birthDate) : [];
  // A year the birth date rules out isn't offered; submitting then casts the current one.
  const year = value.year !== undefined && years.includes(value.year) ? value.year : undefined;
  const place = value.place !== undefined ? value.place : keptPlace;

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor={yearId} className="mb-1.5 block font-text text-sm text-text-secondary">
          {t.year}
        </label>
        <div className="relative">
          <select
            id={yearId}
            // The native arrow ignores the dark theme, so it's replaced by the chevron below.
            className={inputVariants({ className: "min-h-11 cursor-pointer appearance-none pr-11" })}
            value={year ?? ""}
            onChange={(event) =>
              onChange({ ...value, year: event.target.value ? Number(event.target.value) : undefined })
            }
          >
            <option value="">{t.currentYear}</option>
            {years.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 stroke-current text-text-secondary"
          >
            <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
          </svg>
        </div>
      </div>
      <div>
        <label htmlFor="solar-return-place" className="mb-1.5 block font-text text-sm text-text-secondary">
          {t.placeLabel}
        </label>
        <PlaceSearch
          id="solar-return-place"
          describedBy="solar-return-place-help"
          initial={place ? { placeId: 0, ...place } : undefined}
          onSelect={(picked) =>
            onChange({ ...value, place: { displayName: picked.displayName, lat: picked.lat, lon: picked.lon } })
          }
          onClear={() => onChange({ ...value, place: null })}
        />
        <p id="solar-return-place-help" className="mt-1.5 font-text text-xs text-text-muted">
          {t.placeHelp(forSelf)}
        </p>
      </div>
    </div>
  );
}
