"use client";

import { useState, type ComponentProps, type ReactNode, type RefObject } from "react";
import { Button, Card } from "@josefinaestevez/ui";
import BirthForm from "@/components/BirthForm";
import { personLanguage } from "@/components/ForSelf";
import { useLanguage } from "@/components/LanguageProvider";
import LoadFailed from "@/components/LoadFailed";
import { KeepFields, WhoFields } from "@/components/ProfileFields";
import { ChartSettingsLine } from "@/components/readings/ChartSettings";
import FormWithAbout from "@/components/readings/FormWithAbout";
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
  about,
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
  /** With the chart settings picked here, if any: the page keeps them once it accepts the details. */
  onSubmit: (data: BirthData, settings?: ChartSettings) => void;
  /** Opened from results: Cancel returns to them, unchanged. One way back, not a back arrow too (#329). */
  onCancel?: () => void;
  /** On the solar return form: its year and place, with the birth details. */
  returnFields?: Omit<ComponentProps<typeof ReturnFields>, "birthDate">;
  /** What the reading is: under the form on phones, beside it on desktop. */
  about: ReactNode;
}) {
  const base = useLanguage();
  const [retried, setRetried] = useState(false);
  // The birth date as typed, for the solar return's years.
  const [birthDate, setBirthDate] = useState("");
  const { language } = base;
  // Worded by whose details are being entered.
  const forSelf = detailsForSelf(signedIn, form.activeProfile, form.keepIsMe);
  const { t, copy } = personLanguage(base, forSelf);
  // The chart settings picked here, kept once the submitted details are accepted: from results (Change details),
  // Cancel leaves them as they were (#325). Unset until one is picked, so it follows the kept settings until then.
  const [settingsDraft, setSettingsDraft] = useState<ChartSettings>();
  const keep = {
    self: ownDetails(savedPeople),
    selected: form.activeProfile,
    defaultIsMe: form.canBeMe,
    value: form.keepChoice,
    onChange: form.setKeepChoice,
  };
  function cancel() {
    setSettingsDraft(undefined);
    onCancel?.();
  }

  return (
    <FormWithAbout
      about={about}
      heading={
        <div className="mb-8">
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
      }
    >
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
            resetKey={form.profileId}
            initial={form.initial ?? (form.activeProfile ? profileBirthData(form.activeProfile) : undefined)}
            submitLabel={
              view === "chart" ? copy.showChart : view === "solar-return" ? copy.showSolarReturn : copy.showTransits
            }
            onSubmit={(data) => onSubmit(data, settingsDraft)}
            isLoading={form.checking || loading}
            invalidField={form.invalidField}
            birthDateError={form.birthDateError}
            birthPlaceError={form.birthPlaceError}
            checkFailed={form.checkFailed}
            onEdit={form.edit}
            onInvalid={form.reject}
            onBirthDateChange={setBirthDate}
            // Who it's for comes first, as on every form (#329): picking a saved person fills in the rest.
            leading={
              signedIn && <WhoFields others={savedPeople.filter((p) => !p.is_self)} onSelect={form.pick} {...keep} />
            }
          >
            {/* The solar return's year and place, with the details it's cast from. */}
            {returnFields && <ReturnFields birthDate={birthDate} {...returnFields} />}
            {/* Whether to keep the details. */}
            {signedIn && <KeepFields {...keep} />}
            {/* The charts' settings, in one line, on every chart's form (#325). Transits use the house system only,
                to place each transit in a birth house (#290), and show no nodes. */}
            <ChartSettingsLine nodes={view !== "transits"} value={settingsDraft} onChange={setSettingsDraft} />
          </BirthForm>
        )}
        {ready && onCancel && (
          <Button
            type="button"
            variant="ghost"

            className="mt-3 w-full"
            disabled={form.checking || loading}
            onClick={cancel}
          >
            {profilesCopy[language].cancel}
          </Button>
        )}
      </Card>
    </FormWithAbout>
  );
}
