"use client";

import { useState, type ComponentProps, type RefObject } from "react";
import { Button, Card } from "@josefinaestevez/ui";
import BirthForm from "@/components/BirthForm";
import { personLanguage } from "@/components/ForSelf";
import { useLanguage } from "@/components/LanguageProvider";
import LoadFailed from "@/components/LoadFailed";
import { KeepDetailsFields } from "@/components/ProfileFields";
import { ChartSettingsLine } from "@/components/readings/ChartSettings";
import { useChartSettings } from "@/components/readings/useChartSettings";
import ReturnFields from "@/components/readings/ReturnFields";
import { profileBirthData, type Profile } from "@/lib/profiles";
import { profilesCopy } from "@/lib/profiles-copy";
import { ownDetails } from "@/lib/readings/people";
import { solarReturnCopy } from "@/lib/solar-return-copy";
import type { ReadingsView } from "@/lib/readings/unsaved";
import { detailsForSelf } from "@/lib/readings/wording";
import type { BirthData, ChartSettings } from "@/types";
import type { useBirthFormState } from "./useBirthFormState";

/** The readings pages' first screen: the birth form, with saved people for signed-in readers. */
export default function ReadingForm({
  form,
  view,
  headingRef,
  ready,
  signedIn,
  savedPeople,
  peopleFailed,
  peopleLoading,
  onRetryPeople,
  loading,
  onSubmit,
  onCancel,
  returnFields,
}: {
  form: ReturnType<typeof useBirthFormState>;
  view: ReadingsView | "solar-return";
  headingRef: RefObject<HTMLHeadingElement | null>;
  /** Known whether to show the form or open saved results; until then it says it's loading. */
  ready: boolean;
  signedIn: boolean;
  savedPeople: Profile[];
  peopleFailed: boolean;
  peopleLoading: boolean;
  onRetryPeople: () => void;
  loading: boolean;
  onSubmit: (data: BirthData) => void;
  /** Opened from results: the back arrow and Cancel return to them, unchanged. */
  onCancel?: () => void;
  /** On the solar return form: its year and place, with the birth details. */
  returnFields?: Omit<ComponentProps<typeof ReturnFields>, "birthDate">;
}) {
  const base = useLanguage();
  const [retried, setRetried] = useState(false);
  // The birth date as typed, for the solar return's years.
  const [birthDate, setBirthDate] = useState("");
  const { language } = base;
  // Worded by whose details are being entered.
  const forSelf = detailsForSelf(signedIn, form.activeProfile, form.keepIsMe);
  const { t, copy } = personLanguage(base, forSelf);
  // The chart settings picked here, kept when the form is submitted: from results (Change details), Cancel leaves
  // them as they were (#325). Unset until one is picked, so it follows the kept settings until then.
  const [, keepSettings] = useChartSettings();
  const [settingsDraft, setSettingsDraft] = useState<ChartSettings>();
  function cancel() {
    setSettingsDraft(undefined);
    onCancel?.();
  }

  return (
    <>
      {onCancel && (
        <button
          type="button"
          onClick={cancel}
          disabled={form.checking || loading}
          aria-label={profilesCopy[language].backToResults}
          title={profilesCopy[language].backToResults}
          className="-ml-3 mb-2 inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full text-text-muted hover:text-accent focus-ring disabled:cursor-default disabled:opacity-50"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M19 12H5m0 0 6-6m-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}
      <div className="mb-8 text-center">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="mb-2 font-display font-light text-3xl text-text focus:outline-none"
        >
          {view === "chart"
            ? t.chart.title
            : view === "solar-return"
              ? solarReturnCopy[language].title(forSelf)
              : copy.title}
        </h1>
        <p className="font-text text-text-secondary">
          {view === "chart" ? copy.chartIntro : view === "solar-return" ? copy.solarReturnIntro : copy.intro}
        </p>
      </div>
      <Card className="p-6 sm:p-8">
        {!ready && (
          <p role="status" className="text-center text-sm text-text-secondary">
            {profilesCopy[language].loading}
          </p>
        )}
        {/* Above the form: it changes what the form can offer. */}
        {ready && peopleFailed && (
          <div className="mb-5">
            <LoadFailed
              message={profilesCopy[language].loadFailed}
              onRetry={() => {
                headingRef.current?.focus();
                setRetried(true);
                onRetryPeople();
              }}
            />
          </div>
        )}
        {ready && retried && peopleLoading && (
          <p role="status" className="mb-5 text-sm text-text-secondary">
            {profilesCopy[language].loading}
          </p>
        )}
        {ready && (
          <BirthForm
            // Changes only when the reader picks someone, so typed input is never replaced.
            key={form.profileId}
            initial={form.initial ?? (form.activeProfile ? profileBirthData(form.activeProfile) : undefined)}
            submitLabel={
              view === "chart" ? copy.showChart : view === "solar-return" ? copy.showSolarReturn : copy.showTransits
            }
            onSubmit={(data) => {
              if (settingsDraft) keepSettings(settingsDraft);
              onSubmit(data);
            }}
            isLoading={form.checking || loading}
            invalidField={form.invalidField}
            birthDateError={form.birthDateError}
            birthPlaceError={form.birthPlaceError}
            checkFailed={form.checkFailed}
            onEdit={form.edit}
            onInvalid={form.reject}
            onBirthDateChange={setBirthDate}
          >
            {/* The solar return's year and place, with the details it's cast from. */}
            {returnFields && <ReturnFields birthDate={birthDate} {...returnFields} />}
            {/* Who the details are for, and whether to keep them. */}
            {signedIn && (
              <KeepDetailsFields
                self={ownDetails(savedPeople)}
                others={savedPeople.filter((p) => !p.is_self)}
                selected={form.activeProfile}
                onSelect={form.pick}
                defaultIsMe={form.canBeMe}
                value={form.keepChoice}
                onChange={form.setKeepChoice}
              />
            )}
            {/* The charts' settings, in one line, on every chart's form (#325). Transits use the house system only,
                to place each transit in a birth house (#290), and show no nodes. */}
            <ChartSettingsLine nodes={view !== "transits"} value={settingsDraft} onChange={setSettingsDraft} />
          </BirthForm>
        )}
        {ready && onCancel && (
          <Button
            type="button"
            variant="ghost"

            className="mt-3 min-h-11 w-full"
            disabled={form.checking || loading}
            onClick={cancel}
          >
            {profilesCopy[language].cancel}
          </Button>
        )}
      </Card>
    </>
  );
}
