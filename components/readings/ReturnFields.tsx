"use client";

import { useId } from "react";
import { inputVariants } from "@josefinaestevez/ui";
import { useLanguage } from "@/components/LanguageProvider";
import PlaceSearch from "@/components/PlaceSearch";
import type { ReturnPlace } from "@/lib/profiles";
import { returnYears } from "@/lib/readings/solar-return";
import { solarReturnCopy } from "@/lib/solar-return-copy";

/**
 * The solar return's year and place, as picked on the form. Undefined year: the current solar year.
 * Undefined place: the one kept on the person, or else the birthplace; null: the birthplace.
 */
export type ReturnChoice = { year?: number; place?: ReturnPlace | null };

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
  const yearId = useId();
  const listed = /^\d{4}-/.test(birthDate) ? returnYears(birthDate) : [];
  // A year picked earlier stays offered, even where a new birth date wouldn't list it.
  const years = value.year === undefined || listed.includes(value.year) ? listed : [value.year, ...listed];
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
            value={value.year ?? ""}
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
          // Starts again on another person's kept place.
          key={place ? `${place.lat},${place.lon}` : "birthplace"}
          id="solar-return-place"
          describedBy="solar-return-place-help"
          initial={place ? { placeId: 0, ...place } : undefined}
          onSelect={(picked) =>
            onChange({ ...value, place: { displayName: picked.displayName, lat: picked.lat, lon: picked.lon } })
          }
          onClear={() => onChange({ ...value, place: null })}
        />
        <p id="solar-return-place-help" className="mt-1.5 font-text text-xs text-text-muted">
          {t.placeHelp}
        </p>
      </div>
    </div>
  );
}
