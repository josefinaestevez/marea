"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Alert, Button } from "@josefinaestevez/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/LanguageProvider";
import { ForSelfContext, personLanguage } from "@/components/ForSelf";
import { SolarReturnChart } from "@/components/SolarReturnView";
import SynastryCharts from "@/components/synastry/SynastryCharts";
import TransitReading from "@/components/TransitReading";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useConfirmation } from "@/components/useConfirmation";
import LoadFailed from "@/components/LoadFailed";
import { personLabel, readingLabel } from "@/components/journal/entry";
import {
  readingDateSchema,
  readingSnapshotSchema,
  solarReturnSnapshotSchema,
  synastrySnapshotSchema,
  type ReadingSnapshot,
  type SolarReturnSnapshot,
  type SynastrySnapshot,
} from "@/lib/journal";
import { journalCopy } from "@/lib/journal-copy";
import { ChartSettingsSummary } from "@/components/readings/ChartSettings";
import { useChartSettings } from "@/components/readings/useChartSettings";
import { solarReturnCopy } from "@/lib/solar-return-copy";
import type { Language } from "@/lib/language";
import { isDefaultMeName, shownStoredName } from "@/lib/profiles";
import { synastryCopy } from "@/lib/synastry-copy";
import { deleteReading as deleteStoredReading, getReading, type LinkedProfile } from "@/lib/supabase/readings";

type Heading = RefObject<HTMLHeadingElement | null>;

/** A synastry as the journal names it, with the reader's own unnamed details as "You" (#317). */
function synastryLabel([a, b]: readonly [string, string], language: Language) {
  return journalCopy[language].synastry.label(shownStoredName(a, language), shownStoredName(b, language));
}

type SavedView = { calculatedFor: string; person: LinkedProfile } & (
  | { kind: "transits"; reading: ReadingSnapshot }
  | { kind: "solar-return"; reading: SolarReturnSnapshot }
  | { kind: "synastry"; reading: SynastrySnapshot }
);

export default function SavedReading({ owner, id, heading }: { owner: string; id: string; heading: Heading }) {
  const base = useLanguage();
  const { language, locale } = base;
  const journal = journalCopy[language];
  const router = useRouter();
  const confirm = useConfirmation();
  const [snapshot, setSnapshot] = useState<SavedView | "error">();
  const [deletion, setDeletion] = useState<"deleting" | "failed">();
  const [confirming, setConfirming] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const deletingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    void getReading(owner, id, controller.signal).then((data) => {
      if (controller.signal.aborted) return;
      const date = readingDateSchema.safeParse(data?.calculatedFor);
      const solarReturn = solarReturnSnapshotSchema.safeParse(data?.reading);
      const synastry = synastrySnapshotSchema.safeParse(data?.reading);
      const reading = readingSnapshotSchema.safeParse(data?.reading);
      setSnapshot(
        !data || !date.success
          ? "error"
          : synastry.success
            ? { kind: "synastry", calculatedFor: date.data, reading: synastry.data, person: data.person }
            : solarReturn.success
              ? { kind: "solar-return", calculatedFor: date.data, reading: solarReturn.data, person: data.person }
              : reading.success
                ? { kind: "transits", calculatedFor: date.data, reading: reading.data, person: data.person }
                : "error"
      );
    });
    return () => controller.abort();
  }, [id, owner, attempt]);

  async function deleteReading() {
    if (deletingRef.current) return;
    deletingRef.current = true;
    setDeletion("deleting");
    // The dialog stays open while leaving; on failure it closes and focus returns to Delete reading.
    if (await deleteStoredReading(owner, id)) {
      // Shown once the dialog goes with this page, and kept through the move to the list (#356).
      confirm(journal.deleted);
      router.replace("/journal");
      return;
    }
    deletingRef.current = false;
    setDeletion("failed");
    setConfirming(false);
  }

  return (
    <>
      <Link
        href="/journal"
        className="inline-flex min-h-11 items-center rounded-sm text-accent underline-offset-4 hover:underline focus-ring"
      >
        ← {journal.back}
      </Link>
      {!snapshot && (
        <p role="status" className="text-text-secondary">
          {journal.loading}
        </p>
      )}
      {snapshot === "error" && (
        <LoadFailed
          message={journal.readFailed}
          onRetry={() => {
            heading.current?.focus();
            setSnapshot(undefined);
            setAttempt((n) => n + 1);
          }}
        />
      )}
      {snapshot && snapshot !== "error" && (
        // Worded "your" only for the reader's own readings; unlinked ones aren't known to be theirs, and
        // a synastry keeps whether its first person was the reader (older ones don't).
        <ForSelfContext.Provider
          value={
            snapshot.kind === "synastry" ? (snapshot.reading.forSelf ?? false) : (snapshot.person?.is_self ?? false)
          }
        >
          <div>
            <h2 className="mb-6 font-display text-2xl text-text">
              {snapshot.kind === "synastry"
                ? synastryLabel(snapshot.reading.names, language)
                : snapshot.kind === "solar-return"
                  ? `${solarReturnCopy[language].title(snapshot.person?.is_self ?? false)} ${snapshot.reading.year}`
                  : personLanguage(base, snapshot.person?.is_self ?? false).copy.datedTitle(
                      new Date(snapshot.calculatedFor).toLocaleDateString(locale, { dateStyle: "long" })
                    )}
            </h2>
            {snapshot.person && (
              <p className="-mt-4 mb-6 break-words text-text-secondary">{personLabel(snapshot.person, language)}</p>
            )}
            {snapshot.kind === "synastry" ? (
              <SavedSynastry snapshot={snapshot.reading} calculatedFor={snapshot.calculatedFor} />
            ) : snapshot.kind === "solar-return" ? (
              <SavedSolarReturn snapshot={snapshot.reading} />
            ) : (
              // The reading opens with the same question the transits page asked that day (on the reader's own).
              <TransitReading {...snapshot.reading} calculatedFor={snapshot.calculatedFor} />
            )}
            <div className="mt-8 space-y-2">
              <Button
                variant="ghost"
                onClick={() => {
                  // A retry starts afresh: the last failure's message goes while the dialog asks again.
                  setDeletion(undefined);
                  setConfirming(true);
                }}
              >
                {journal.delete}
              </Button>
              {deletion === "failed" && <Alert appearance="inline">{journal.deleteFailed}</Alert>}
            </div>
            {confirming && (
              <ConfirmDialog
                title={journal.confirmDeleteTitle}
                body={
                  snapshot.kind === "synastry"
                    ? journal.synastry.confirmDeleteBody(
                        readingLabel(
                          {
                            kind: "synastry",
                            names: snapshot.reading.names,
                            calculated_for: snapshot.calculatedFor,
                            profile: snapshot.person,
                          },
                          language,
                          locale
                        )
                      )
                    : snapshot.kind === "solar-return"
                      ? journal.solarReturn.confirmDeleteBody(
                          readingLabel(
                            {
                              kind: "solar-return",
                              year: snapshot.reading.year,
                              timezone: snapshot.reading.timezone,
                              calculated_for: snapshot.reading.moment,
                              profile: snapshot.person,
                            },
                            language,
                            locale
                          )
                        )
                      : journal.transits.confirmDeleteBody(
                          readingLabel(
                            { kind: "transits", calculated_for: snapshot.calculatedFor, profile: snapshot.person },
                            language,
                            locale
                          )
                        )
                }
                confirmLabel={journal.delete}
                busy={deletion === "deleting"}
                onConfirm={() => void deleteReading()}
                onCancel={() => setConfirming(false)}
              />
            )}
          </div>
        </ForSelfContext.Provider>
      )}
    </>
  );
}

/** A saved solar return, as it was when saved: the wheel and positions, with no calculation. */
function SavedSolarReturn({ snapshot }: { snapshot: SolarReturnSnapshot }) {
  const { language } = useLanguage();
  const t = solarReturnCopy[language];
  const [settings] = useChartSettings();
  return (
    <>
      <div className="-mt-2 mb-6 flex flex-wrap items-center justify-between gap-x-4 font-text text-sm text-text-secondary">
        <p>
          {t.place}: {snapshot.placeName ?? t.birthplace}
        </p>
        <ChartSettingsSummary hasHouses={Boolean(snapshot.chart.houses)} />
      </div>
      <SolarReturnChart solarReturn={snapshot} settings={settings} />
    </>
  );
}

/** A saved synastry, as it was when saved: both charts, with no calculation. */
function SavedSynastry({ snapshot, calculatedFor }: { snapshot: SynastrySnapshot; calculatedFor: string }) {
  const { language, locale } = useLanguage();
  const [settings] = useChartSettings();
  // Comparisons saved before #317 may call the reader's own unnamed details "Me": the readings word them as
  // "Person 1" or "Person 2" instead, as for anyone compared without a name.
  const names = snapshot.names.map((name, index) =>
    isDefaultMeName(name) ? synastryCopy[language].fallbackName(index) : name
  ) as [string, string];
  return (
    <>
      <div className="-mt-2 mb-6 flex flex-wrap items-center justify-between gap-x-4 font-text text-sm text-text-secondary">
        <p>
          <time dateTime={calculatedFor}>
            {new Date(calculatedFor).toLocaleDateString(locale, { dateStyle: "long" })}
          </time>
        </p>
        <ChartSettingsSummary hasHouses={Boolean(snapshot.a.houses || snapshot.b.houses)} nodes={false} />
      </div>
      <SynastryCharts names={names} reading={snapshot} settings={settings} />
    </>
  );
}
