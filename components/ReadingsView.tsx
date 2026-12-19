"use client";

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LoadingState } from "@josefinaestevez/ui";
import BirthTimeNotice from "@/components/BirthTimeNotice";
import { ForSelfContext, personLanguage } from "@/components/ForSelf";
import NatalChartView from "@/components/NatalChartView";
import ShareChartImage from "@/components/readings/ShareChartImage";
import SaveReading, { type SaveReadingHandle } from "@/components/SaveReading";
import SaveSolarReturn, { solarReturnKey } from "@/components/SaveSolarReturn";
import SolarReturnView, { type ShownReturn } from "@/components/SolarReturnView";
import SaveReadingGuest from "@/components/SaveReadingGuest";
import SiteHeader from "@/components/SiteHeader";
import DetailsSaveMessage from "@/components/readings/DetailsSaveMessage";
import ErrorActions from "@/components/readings/ErrorActions";
import LeaveDialog from "@/components/readings/LeaveDialog";
import { FORM_PAGE_WIDTH } from "@/components/readings/FormWithAbout";
import ReadingAbout from "@/components/readings/ReadingAbout";
import ReadingForm from "@/components/readings/ReadingForm";
import RoundButton from "@/components/readings/RoundButton";
import { SaveIcon } from "@/components/icons";
import ResultsBar, { focusChangeDetails, resultsBarOf } from "@/components/readings/ResultsBar";
import { ChartSettingsSummary } from "@/components/readings/ChartSettings";
import { useChartSettings } from "@/components/readings/useChartSettings";
import TransitsResults from "@/components/readings/TransitsResults";
import { type GuestArrival, useArrival } from "@/components/readings/useArrival";
import { useBirthFormState } from "@/components/readings/useBirthFormState";
import { useDetailsSave } from "@/components/readings/useDetailsSave";
import { useLeaveGuard } from "@/components/readings/useLeaveGuard";
import { useReadingDraft } from "@/components/readings/useReadingDraft";
import { useScreenFocus } from "@/components/readings/useScreenFocus";
import { useScreenHistory, type ReadingScreen } from "@/components/readings/useScreenHistory";
import { useTransits } from "@/components/readings/useTransits";
import { useAuthUser } from "@/components/useAuthUser";
import { useProfiles } from "@/components/useProfiles";
import { readingSnapshot, solarReturnSnapshot } from "@/lib/journal";
import { readGuestSky, readServerGuestSky, saveGuestSky, subscribeGuestSky } from "@/lib/guest-sky";
import { GUEST, type ReadingDraft } from "@/lib/reading-history";
import { journalCopy } from "@/lib/journal-copy";
import {
  isDefaultMeName,
  NEW_PROFILE,
  profileBirthData,
  sameBirthDetails,
  type Profile,
  type ReturnPlace,
} from "@/lib/profiles";
import { profilesCopy } from "@/lib/profiles-copy";
import { addedTimePlan, addedTimeToKeep, withBirthTime } from "@/lib/readings/birth-time";
import { formatDate } from "@/lib/readings/format";
import { returnYears, type ReturnChoice } from "@/lib/readings/solar-return";
import { linkedPersonId, matchingPerson, typedName } from "@/lib/readings/people";
import { checkBirthDetails } from "@/lib/readings/requests";
import { detailsToKeep, type DetailsChoice } from "@/lib/readings/save";
import { leaveDetailsDefaults, unsavedOnPage, type ReadingsView } from "@/lib/readings/unsaved";
import { detailsForSelf, ownResults } from "@/lib/readings/wording";
import { solarReturnCopy } from "@/lib/solar-return-copy";
import TitleIntro from "@/components/readings/TitleIntro";
import { saveSolarReturnPlace } from "@/lib/supabase/profiles";
import { useLanguage } from "./LanguageProvider";
import { localizedHref, pathWithoutLanguage } from "@/lib/localized-href";
import type { BirthData, ChartSettings } from "@/types";

type PageState = "form" | "loading" | "results" | "error";

/**
 * What was submitted: the details, the name and wording they go with, the saved person picked at submit, and the one
 * whose exact details produced these results, if any. Kept as one, so a reset or a restore can't leave a field behind.
 */
type Submitted = Pick<ReadingDraft, "birthData" | "name" | "forSelf" | "submittedProfile" | "resultProfile">;

type SubmitOptions = {
  /** The saved person picked, if any; the form's by default. */
  active?: Profile | null;
  /** Submitted from the form, so its keep choices apply. */
  fromForm?: boolean;
  /** The control used goes away with this submit (the form's button, the results' person switcher), so focus follows. */
  refocus?: boolean;
  /**
   * A recalculation of the results on screen (Add birth time), which keeps their name and wording and saves only
   * `same.keep`, instead of the form's choices.
   */
  same?: { keep: DetailsChoice | null };
  /** The results get their own history entry, so Back returns to what was there before (the form, or someone else). */
  newEntry?: boolean;
  /** Chart settings picked on the form, kept only once the details are accepted (#325). */
  settings?: ChartSettings;
};

const submittedOf = ({ birthData, name, forSelf, submittedProfile, resultProfile }: Submitted): Submitted => ({
  birthData,
  name,
  forSelf,
  submittedProfile,
  resultProfile,
});

/** The page a path shows, for the three readings paths. */
const pageOf = (path: string): ReadingsView | null =>
  path === "/chart" ? "chart" : path === "/solar-return" ? "solar-return" : path === "/transits" ? "transits" : null;
const openOnly = (page: ReadingsView): Record<ReadingsView, boolean> => ({
  transits: page === "transits",
  chart: page === "chart",
  "solar-return": page === "solar-return",
});

/**
 * The view comes from the path: /transits, /chart or /solar-return. These pages share this component through
 * their layout, so moving between them keeps the results on screen.
 */
export default function ReadingsView({ sessionCookie }: { sessionCookie: boolean }) {
  const user = useAuthUser();
  const id = user === undefined ? undefined : (user?.id ?? null);
  const [session, setSession] = useState<{ id: string | null | undefined; generation: number }>({ id, generation: 0 });
  if (id !== undefined && id !== session.id) {
    // A guest who signs in with a password keeps their results (to save them); Google and email
    // links leave the page, so those start over. Signing out, here or in another tab, or switching
    // account clears everything entered, so the next person sees none of it.
    const wasSignedIn = typeof session.id === "string";
    setSession({ id, generation: wasSignedIn ? session.generation + 1 : session.generation });
  }
  return <Readings key={session.generation} sessionCookie={sessionCookie} />;
}

/**
 * Composes the readings pages: the birth form, then the results. Each concern has its own hook in
 * components/readings/; this component decides what happens on submit, reset and switching person.
 */
function Readings({ sessionCookie }: { sessionCookie: boolean }) {
  // The same view at either language's address: /chart and /es/chart.
  const pathname = pathWithoutLanguage(usePathname());
  // Written out, not through pageOf: the React Compiler can't tell a call's result from shared state.
  const view: ReadingsView =
    pathname === "/chart" ? "chart" : pathname === "/solar-return" ? "solar-return" : "transits";
  const router = useRouter();
  const base = useLanguage();
  const { copy, locale, language } = base;
  const user = useAuthUser();
  const owner = user?.id;

  const [pageState, setPageState] = useState<PageState>("form");
  // While the arrival person's details are checked, before their results take over. Back on the form, it's over.
  const [autoOpening, setAutoOpening] = useState(false);
  // The details the results on screen were calculated for, with who they belong to (null: nothing submitted).
  const [submitted, setSubmitted] = useState<Submitted | null>(null);
  const submittedData = submitted?.birthData ?? null;
  const submittedName = submitted?.name;
  // The saved person selected at submit, and the one whose exact details produced this result, if any.
  const submittedProfile = submitted?.submittedProfile ?? null;
  const resultProfile = submitted?.resultProfile;
  // Whether the submitted details were the reader's own, for wording ("your" or neutral).
  const submittedForSelf = submitted?.forSelf ?? true;
  const [chartSettings, keepChartSettings] = useChartSettings();
  // The form was opened from results (Change details, Someone else), so it offers to go back to them.
  // The path it was opened on: another tab's copy of the form has no results one step back.
  const [formFromResults, setFormFromResults] = useState<string | null>(null);
  // Where a submission from that form returns it if the details are rejected after its entry was added.
  const submittedFrom = useRef<string | null>(null);

  const { profiles, reload: reloadProfiles } = useProfiles(owner);
  const savedPeople = Array.isArray(profiles) ? profiles : [];
  // Who is signed in and who they've saved are both settled.
  const peopleKnown = user === null || (user !== undefined && profiles !== "loading");
  const form = useBirthFormState(owner, savedPeople);

  // Increments on every submit and reset, so late answers and saves can tell they're stale.
  const submission = useRef(0);
  useEffect(
    () => () => {
      submission.current += 1;
    },
    []
  );
  // The submission whose transits were already requested.
  const transitsRequested = useRef(-1);

  const transits = useTransits({
    owner,
    submission,
    onLoaded: () => setPageState("results"),
    // Chart already shown: keep it, and let the transits view offer to change the details.
    onInvalid: (field) => {
      form.setInvalidField(field);
      setPageState((state) => (state === "results" ? "results" : "form"));
      setFormFromResults(submittedFrom.current);
    },
    // Already showing the chart: keep it, and let the transits view show the failure.
    onFailed: () => setPageState((state) => (state === "results" ? "results" : "error")),
  });
  const { result, savedToday } = transits;

  const details = useDetailsSave({
    owner,
    submission,
    onSaved: ({ id, added, current }) => {
      reloadProfiles();
      if (!current) return;
      setSubmitted((shown) => shown && { ...shown, resultProfile: id });
      // Change details then edits (and can update) the person just saved, not a blank new one.
      if (added) form.choose(id);
    },
  });

  // Whose saved details produced these results. Also matched once saved people load, for a guest
  // who signs in after calculating.
  const linkedProfile = linkedPersonId(savedPeople, { resultProfile, submittedData, submittedName });
  const linkedPerson = savedPeople.find((p) => p.id === linkedProfile);
  // The name on the shareable chart image; own details saved without a name ("Me") go without one.
  const shownName = linkedPerson?.name ?? submittedName;
  const imageName = shownName && !isDefaultMeName(shownName) ? shownName : undefined;
  // Where each saved person's solar return was last cast, as picked here since the people loaded (#184).
  const [pickedPlaces, setPickedPlaces] = useState<Record<string, ReturnPlace | null>>({});
  const keptPlace = linkedPerson
    ? linkedPerson.id in pickedPlaces
      ? pickedPlaces[linkedPerson.id]
      : (linkedPerson.solar_return_place ?? null)
    : undefined;
  // One write at a time, in the order picked, so a quick second pick can't be overtaken by the first.
  const placeWrites = useRef<Promise<unknown>>(Promise.resolve());
  const keepPlace = useCallback(
    (place: ReturnPlace | null) => {
      if (!user || !linkedProfile) return;
      setPickedPlaces((all) => ({ ...all, [linkedProfile]: place }));
      const owner = user.id;
      placeWrites.current = placeWrites.current.then(() => saveSolarReturnPlace(owner, linkedProfile, place));
    },
    [user, linkedProfile]
  );

  const snapshot = useMemo(
    () => (user && result && submittedData && !savedToday ? readingSnapshot(result, submittedData) : null),
    [user, result, submittedData, savedToday]
  );
  // The solar return on screen, for the Save button; its snapshot is what the journal keeps.
  const [shownReturn, setShownReturn] = useState<ShownReturn | null>(null);
  const returnSnapshot = useMemo(
    () =>
      shownReturn && submittedData
        ? solarReturnSnapshot(shownReturn.solarReturn, submittedData, shownReturn.placeName)
        : null,
    [shownReturn, submittedData]
  );
  // Which solar return is in the journal (by its key), so a different year or place counts as unsaved.
  const [savedReturnKeys, setSavedReturnKeys] = useState<string[]>([]);
  const returnKey = useMemo(
    () => (user && returnSnapshot ? solarReturnKey(user.id, returnSnapshot) : null),
    [user, returnSnapshot]
  );
  const markReturnSaved = useCallback(
    (saved: boolean, key: string) =>
      setSavedReturnKeys((keys) =>
        saved ? (keys.includes(key) ? keys : [...keys, key]) : keys.filter((saved) => saved !== key)
      ),
    []
  );
  // Whether these transits are in the journal goes with their save attempt, which Back and Change
  // details keep with the results, so results brought back still show as saved (#291).
  const saveAttempt = transits.saveAttempt;
  const [readingSaved, setReadingSaved] = useState(false);
  const markReadingSaved = useCallback(
    (saved: boolean) => {
      saveAttempt.markSaved(saved);
      setReadingSaved(saved);
    },
    [saveAttempt]
  );
  // Today's transits not in the journal: never asked about (#331), but Back and Forward still bring them back.
  const transitsUnsaved = view === "transits" && Boolean(snapshot) && !readingSaved;
  const [journalFull, setJournalFull] = useState(false);
  // Ask before anything replaces or leaves what this page shows and isn't saved (see unsavedOnPage).
  const unsavedKind = unsavedOnPage(view, {
    signedIn: Boolean(user),
    hasSubmittedData: Boolean(submittedData),
    peopleLoaded: Array.isArray(profiles),
    linkedPersonId: linkedProfile,
    detailsSave: details.status,
    hasReturn: Boolean(returnKey),
    returnSaved: returnKey !== null && savedReturnKeys.includes(returnKey),
  });
  const leave = useLeaveGuard({ unsavedKind });
  const saveReturn = useRef<SaveReadingHandle>(null);
  // The results bar's row for the solar return's year and place.
  const [returnControls, setReturnControls] = useState<HTMLElement | null>(null);
  // The solar return's year and place: as on the form (draft), and as submitted with the details. Undefined
  // year: the current one; undefined place: the one kept on the person, or the birthplace.
  const [returnDraft, setReturnDraft] = useState<ReturnChoice>({});
  const [returnChoice, setReturnChoice] = useState<ReturnChoice>({});
  // The place the form's person keeps for their solar return, which the form starts on.
  const formPerson = form.activeProfile;
  // Another person picked on the form starts on their own year and place, not the last person's.
  const [draftFor, setDraftFor] = useState(formPerson?.id);
  if (draftFor !== formPerson?.id) {
    setDraftFor(formPerson?.id);
    setReturnDraft({});
  }
  const formKeptPlace = formPerson
    ? formPerson.id in pickedPlaces
      ? pickedPlaces[formPerson.id]
      : (formPerson.solar_return_place ?? null)
    : null;

  const keptDraft = useMemo(
    () =>
      (unsavedKind || transitsUnsaved) && owner && submittedData
        ? {
            owner,
            birthData: submittedData,
            name: submittedName,
            forSelf: submittedForSelf,
            submittedProfile,
            resultProfile,
            transits: transitsUnsaved && result ? { result, saveAttempt: transits.saveAttempt, savedToday } : undefined,
          }
        : null,
    [
      unsavedKind,
      transitsUnsaved,
      owner,
      submittedData,
      submittedName,
      submittedForSelf,
      submittedProfile,
      resultProfile,
      result,
      transits.saveAttempt,
      savedToday,
    ]
  );
  const draftCopy = useReadingDraft(keptDraft);

  const guestSky = useSyncExternalStore(subscribeGuestSky, readGuestSky, readServerGuestSky);
  const [arrival, setArrival] = useArrival({
    owner,
    known: peopleKnown,
    savedPeople,
    guest: user === null ? guestSky : null,
    onRestore: restoreKept,
    // Back or Forward from another page: what this entry showed when the reader left it.
    onRestoreScreen: (kept) => {
      if (kept.kind === "results") return restoreKept({ owner: owner ?? GUEST, ...kept.reading });
      form.setInitial(kept.initial);
      if (owner && kept.chosen) form.restoreChosen(owner, kept.chosen);
      setFormFromResults(kept.fromResults);
    },
  });

  /** Shows results kept for a history entry. Sets state only, so it can run during render. */
  function restoreKept(draft: ReadingDraft) {
    setPageState("results");
    setSubmitted(submittedOf(draft));
    form.setInitial(draft.birthData);
    if (draft.submittedProfile) form.restoreChosen(draft.owner, draft.submittedProfile.id);
    if (draft.transits) transits.restore(draft.transits);
  }

  // Each view's content loads the first time it's shown, then stays mounted.
  const [opened, setOpened] = useState<Record<ReadingsView, boolean>>(() => openOnly(view));
  if (!opened[view]) setOpened({ ...opened, [view]: true });

  // The chart and the solar return don't depend on transits: they show while transits load or after they fail.
  const showResults =
    Boolean(submittedData) &&
    (pageState === "results" || (view !== "transits" && (pageState === "loading" || pageState === "error")));
  const focus = useScreenFocus({
    showResults,
    showError: pageState === "error",
    showForm: pageState === "form" && !form.checking,
  });

  /** Calculates `data` and shows its results; see SubmitOptions for where it came from. */
  async function handleFormSubmit(
    data: BirthData,
    {
      active = form.activeProfile,
      fromForm = false,
      refocus = fromForm,
      same,
      newEntry = fromForm,
      settings,
    }: SubmitOptions = {}
  ) {
    draftCopy.resume();
    // A new submission replaces any focus move still waiting from an earlier one.
    focus.move(null);
    const token = ++submission.current;
    // Back on the form (Change details, or the API rejecting a field), it shows these details.
    if (active) form.choose(active.id);
    form.setInitial(active && sameBirthDetails(data, profileBirthData(active)) ? undefined : data);
    form.clearErrors();
    form.setChecking(true);

    // Saved people can skip the form, and a profile save can start before a
    // calculation. Apply the same range check to both before opening results.
    const check = await checkBirthDetails(data, language);
    if (submission.current !== token) return;
    if (check.status !== "ok") {
      handleReset();
      // The form stays: BirthForm focuses a rejected date; otherwise focus goes to its heading.
      if (refocus) focus.move("form");
      if (check.status === "invalid") form.reject(check.field, check.birthDateError, check.birthPlaceError);
      else form.setCheckFailed(true);
      return;
    }
    form.setChecking(false);
    if (settings) keepChartSettings(settings);
    // A guest's form is always their own details: the home page's "Your sky" and the other readings use them too,
    // for the rest of this visit (#374).
    if (fromForm && user === null) saveGuestSky({ birthData: data });

    // The readings layout can stay mounted if the reader changes tabs while
    // validation is in flight. Start only the calculation they're looking at.
    const submittedView = pageOf(pathWithoutLanguage(window.location.pathname));
    if (!submittedView) return;
    if (newEntry) screenHistory.push();
    submittedFrom.current = formFromResults;
    setFormFromResults(null);

    const name = same ? submittedName : typedName(active, form.keepChoice.name);
    // Link the reading to a person only if these are someone's saved details (the selected person
    // first); a successful save links it too.
    const matching = matchingPerson(savedPeople, data, active, name);
    // Saved alongside the calculation: the reader's own new details and changes to a saved person
    // always; someone else's new details only when ticked in the form.
    const keep = same
      ? same.keep
      : detailsToKeep({
          fromForm,
          signedIn: Boolean(user),
          picked: active,
          pickedChanged: matching !== active,
          choice: form.keepChoice,
          isMe: form.keepIsMe,
          name,
          meName: profilesCopy[language].me,
        });
    if (fromForm) form.setKeepChoice((choice) => ({ ...choice, keep: false }));
    details.setStatus(undefined);
    // Committed: the form gives way to the results, so focus follows once they show.
    if (refocus) focus.move("results");
    setSubmitted({
      birthData: data,
      name,
      // A recalculation keeps the wording of the results on screen.
      forSelf: same ? submittedForSelf : detailsForSelf(Boolean(user), active, form.keepIsMe),
      submittedProfile: active,
      resultProfile: matching?.id,
    });
    // The year and place go with the details from the form; other ways in start on the defaults.
    if (fromForm && submittedView === "solar-return") {
      // A year these details rule out (born that year or later) isn't sent: the current one is cast.
      const { year, place } = returnDraft;
      setReturnChoice({
        year: year !== undefined && returnYears(data.birthDate).includes(year) ? year : undefined,
        place,
      });
    } else if (!same) setReturnChoice({});
    setOpened(openOnly(submittedView));
    transits.startOver();
    form.setInvalidField(null);
    if (keep) void details.save(keep, data, active);
    // Each page calculates only what it shows: the chart and the solar return load on their own, and
    // transits wait until the Transits page is opened.
    if (submittedView !== "transits") return setPageState("results");
    setPageState("loading");
    transitsRequested.current = token;
    await transits.load(data, matching?.id, token);
  }

  /**
   * Recalculates only the transits, keeping the chart and anything already shown. `from` is where
   * Try again was pressed: the full-page error (focus then follows to the results or the error) or
   * the transits section of results already shown (focus stays in that section).
   */
  function retryTransits(from: "page" | "section") {
    // Nothing to retry with: back to the form, with focus on it.
    if (!submittedData) return changeDetails();
    focus.move(from === "page" ? "results" : "transits");
    setPageState((state) => (state === "error" ? "loading" : state));
    transits.retry(submittedData);
  }

  /**
   * Back to the form with the submitted details, from a control that disappears with the results.
   * The form gets its own history entry, so Back (or its Cancel) returns to the results.
   */
  function changeDetails() {
    const fromResults = Boolean(submittedData);
    // The form shows the solar return's year and place as they are on screen.
    if (view === "solar-return" && shownReturn) {
      setReturnDraft({ year: shownReturn.solarReturn.year, place: shownReturn.place });
    }
    handleReset();
    if (fromResults) {
      screenHistory.push();
      setFormFromResults(pathname);
    }
    focus.move("form");
  }

  /** Back to an empty form state. Drops any focus move still waiting; callers that want one set it after. */
  function handleReset() {
    submission.current += 1;
    focus.move(null);
    setPageState("form");
    setAutoOpening(false);
    transits.clear();
    details.setStatus(undefined);
    form.clearErrors();
    form.setChecking(false);
    setSubmitted(null);
    setOpened(openOnly(view));
  }

  // Opens the arrival person's results once. Deferred so it starts outside the effect body; the
  // cleanup cancels a run that's superseded (e.g. React's development double-run).
  const autoRan = useRef(false);
  const openSaved = useEffectEvent((opening: Profile | GuestArrival) => {
    setAutoOpening(true);
    const submitted =
      "guest" in opening
        ? handleFormSubmit(opening.guest.birthData, { active: null })
        : handleFormSubmit(profileBirthData(opening), { active: opening });
    void submitted.finally(() => setAutoOpening(false));
  });
  useEffect(() => {
    if (autoRan.current || typeof arrival !== "object") return;
    const timer = setTimeout(() => {
      autoRan.current = true;
      openSaved(arrival);
      // From here on, coming back to the form ("Calculate for someone else") shows it as usual.
      setArrival("form");
    });
    return () => clearTimeout(timer);
  }, [arrival, setArrival]);

  // A reader who is probably signed in sees a spinner, not the guest form, until it's known whether their own
  // results open; one opening them never sees the form at all.
  const awaitingArrival =
    pageState === "form" && ((sessionCookie && arrival === "pending") || typeof arrival === "object" || autoOpening);

  // What this history entry shows, so Back and Forward bring it back (see useScreenHistory).
  const chosenId = form.activeProfile?.id;
  const screen = useMemo<ReadingScreen | null>(() => {
    // Not decided yet: this entry may have something to bring back, which a blank form would replace.
    if (awaitingArrival || arrival === "pending") return null;
    if (pageState === "form") {
      return { kind: "form", initial: form.initial, chosen: chosenId, fromResults: formFromResults };
    }
    if (!submittedData) return null;
    return {
      kind: "results",
      reading: {
        birthData: submittedData,
        name: submittedName,
        forSelf: submittedForSelf,
        submittedProfile,
        resultProfile,
        returnChoice,
        transits: result ? { result, saveAttempt: transits.saveAttempt, savedToday } : undefined,
      },
    };
  }, [
    awaitingArrival,
    arrival,
    pageState,
    form.initial,
    chosenId,
    formFromResults,
    submittedData,
    submittedName,
    submittedForSelf,
    submittedProfile,
    resultProfile,
    result,
    returnChoice,
    transits.saveAttempt,
    savedToday,
  ]);

  /** Back or Forward reached another entry: show what it showed, as it was. */
  function restoreScreen(target: ReadingScreen) {
    if (target.kind === "form") {
      handleReset();
      form.setInitial(target.initial);
      form.choose(target.chosen ?? NEW_PROFILE);
      setFormFromResults(target.fromResults);
      focus.move("form");
      return;
    }
    const reading = target.reading;
    // Already showing these results (e.g. a tab switch): keep what has loaded since.
    if (
      pageState === "results" &&
      submittedData &&
      JSON.stringify(submittedData) === JSON.stringify(reading.birthData) &&
      submittedName === reading.name &&
      submittedProfile?.id === reading.submittedProfile?.id &&
      JSON.stringify(returnChoice) === JSON.stringify(reading.returnChoice ?? {})
    ) {
      return;
    }
    submission.current += 1;
    transitsRequested.current = -1;
    focus.move("results");
    form.clearErrors();
    form.setChecking(false);
    setAutoOpening(false);
    setFormFromResults(null);
    details.setStatus(undefined);
    setPageState("results");
    setSubmitted(submittedOf(reading));
    setReturnChoice(reading.returnChoice ?? {});
    setOpened(openOnly(view));
    const picked = reading.submittedProfile;
    form.choose(picked?.id ?? NEW_PROFILE);
    form.setInitial(
      picked && sameBirthDetails(reading.birthData, profileBirthData(picked)) ? undefined : reading.birthData
    );
    if (reading.transits) {
      transits.clear();
      transits.restore(reading.transits);
    } else transits.startOver();
  }
  const screenHistory = useScreenHistory({ owner, current: screen, path: pathname, onRestore: restoreScreen });

  // Transits for details submitted on the chart page: calculated the first time Transits is opened.
  const startTransits = useEffectEvent(() => {
    if (!submittedData || transitsRequested.current === submission.current) return;
    transitsRequested.current = submission.current;
    void transits.load(submittedData, resultProfile, submission.current);
  });
  const needsTransits =
    view === "transits" && pageState === "results" && Boolean(submittedData) && !result && !transits.failed;
  useEffect(() => {
    if (needsTransits) startTransits();
  }, [needsTransits]);

  // "Your"/"my" for the reader's own details, neutral for someone else's.
  const resultsForSelf = ownResults(Boolean(user), linkedPerson, submittedForSelf);
  const resultsText = personLanguage(base, resultsForSelf);

  // Opening the reader's own results is one wait for them, so it reads as their reading being calculated, not as
  // saved people loading (#287); while it's still checked whether any open, a neutral label.
  const arrivalLabel =
    arrival === "pending" && !autoOpening
      ? base.t.opening
      : view === "chart"
        ? base.t.chart.loading
        : view === "solar-return"
          ? solarReturnCopy[language].loading
          : base.copy.calculating;

  // Results calculated without a birth time explain what that changes and offer to add one (#19).
  const birthTimeMissing = Boolean(submittedData) && !submittedData?.birthTime;
  // The person the time is added for is the one whose saved details get it.
  const timePlan = addedTimePlan(Boolean(user), submittedProfile, linkedPerson);

  /**
   * Add birth time: recalculates the results on screen with the time, as a new reading (a reading
   * saved without it stays as it was). The person they belong to stays picked, and the time is
   * saved to their details (#281), as the notice says. Today's unsaved transits are simply calculated again (#331).
   */
  function addBirthTime(time: string) {
    const data = submittedData && withBirthTime(submittedData, time);
    if (!data) return;
    void handleFormSubmit(data, {
      active: timePlan.person,
      refocus: true,
      same: { keep: addedTimeToKeep(timePlan.saveTarget) },
    });
  }

  /** From the results' person dropdown: someone saved shows their results, "Someone else" the form. */
  function switchPerson(id: string) {
    const person = savedPeople.find((p) => p.id === id);
    // The switcher goes away with the results it belongs to, so focus follows to what replaces them.
    if (person)
      return void handleFormSubmit(profileBirthData(person), { active: person, refocus: true, newEntry: true });
    changeDetails();
    form.pick(NEW_PROFILE);
    setReturnDraft({});
  }

  return (
    <div className="flex-1">
      <SiteHeader active={view} />

      <main>
        {/* Inside main, so it is in a landmark. */}
        {showResults && submittedData && (
          <ResultsBar
            people={savedPeople}
            personId={linkedProfile}
            name={submittedName}
            birthData={submittedData}
            onSwitch={(id) => leave.afterConfirm(() => switchPerson(id))}
            onChangeDetails={() => leave.afterConfirm(changeDetails)}
            // The charts' settings, read-only (#325); transits use the house system only, to place each transit in a
            // birth house (#290), and show no nodes.
            settings={
              <ChartSettingsSummary
                nodes={view !== "transits"}
                // A solar return has houses even without a birth time (cast for its place and moment).
                hasHouses={
                  view === "solar-return"
                    ? !shownReturn || Boolean(shownReturn.solarReturn.chart.houses)
                    : Boolean(submittedData.birthTime)
                }
              />
            }
            controlsRef={view === "solar-return" ? setReturnControls : undefined}
            renderAction={(noteTarget) => (
              // Kept mounted on the Birth chart tab (hidden), so what it knows about the save isn't lost.
              <>
                <div className={view === "transits" ? "contents" : "hidden"}>
                  {result && opened.transits && user === null && (
                    <SaveReadingGuest
                      noteTarget={view === "transits" ? noteTarget : null}
                      // Kept for a sign-in that leaves the page (#348), with this reading's row.
                      leavingSave={() =>
                        submittedData && {
                          reading: readingSnapshot(result, submittedData),
                          calculatedFor: result.calculatedFor,
                          id: transits.saveAttempt.getId(),
                        }
                      }
                    />
                  )}
                  {result && opened.transits && user && snapshot && (
                    <SaveReading
                      noteTarget={view === "transits" ? noteTarget : null}
                      onSavedChange={markReadingSaved}
                      onFullChange={setJournalFull}
                      // A new mount for each reading, so one reading's save never updates another's row.
                      key={`${user.id}:${saveAttempt.getId()}`}
                      alreadySaved={saveAttempt.isSaved()}
                      owner={user.id}
                      calculatedFor={result.calculatedFor}
                      reading={snapshot}
                      saveAttempt={transits.saveAttempt}
                      profileId={linkedProfile}
                      // Wait for a pending person save, so the reading links to them.
                      disabled={details.status === "saving"}
                    />
                  )}
                </div>
                {/* Solar return: the return shown, kept as it is; each year and place is its own reading. */}
                <div className={view === "solar-return" ? "contents" : "hidden"}>
                  {returnSnapshot && opened["solar-return"] && user === null && (
                    <SaveReadingGuest
                      kind="solar-return"
                      noteTarget={view === "solar-return" ? noteTarget : null}
                      leavingSave={() => ({ reading: returnSnapshot, calculatedFor: returnSnapshot.moment })}
                    />
                  )}
                  {returnSnapshot && opened["solar-return"] && user && (
                    <SaveSolarReturn
                      key={solarReturnKey(user.id, returnSnapshot)}
                      ref={saveReturn}
                      alreadySaved={
                        Boolean(shownReturn?.saved) || savedReturnKeys.includes(solarReturnKey(user.id, returnSnapshot))
                      }
                      stored={shownReturn?.saved ?? undefined}
                      onSavedChange={markReturnSaved}
                      onFullChange={setJournalFull}
                      owner={user.id}
                      snapshot={returnSnapshot}
                      profileId={linkedProfile}
                      disabled={details.status === "saving"}
                      noteTarget={view === "solar-return" ? noteTarget : null}
                    />
                  )}
                </div>
                {/* Birth chart: the birth details, which the chart is drawn from. */}
                <div className={view !== "transits" ? "contents" : "hidden"}>
                  {view === "chart" && (
                    <ShareChartImage
                      birthData={submittedData}
                      settings={chartSettings}
                      name={imageName}
                      noteTarget={noteTarget}
                    />
                  )}
                  {user === null && view === "chart" && <SaveReadingGuest kind="details" noteTarget={noteTarget} />}
                  {user && unsavedKind === "chart" && (
                    <RoundButton
                      primary
                      label={profilesCopy[language].saveDetails}
                      icon={<SaveIcon />}
                      isLoading={details.status === "saving"}
                      onClick={(event) => {
                        // Saved, the button goes: focus moves on to Change details (#302).
                        const bar = resultsBarOf(event.currentTarget);
                        void leave
                          .askToLeave("chart", true)
                          .then((ok) => ok && requestAnimationFrame(() => focusChangeDetails(bar)));
                      }}
                    />
                  )}
                </div>
              </>
            )}
          />
        )}

        {/* Wider with the form shown, for its About beside it on desktop (#395). */}
        <div
          className={`mx-auto max-w-2xl px-4 py-12 ${pageState === "form" && !awaitingArrival ? FORM_PAGE_WIDTH : ""}`}
        >
          {/* FORM */}
          {awaitingArrival && <LoadingState label={arrivalLabel} />}
          {(pageState === "form" || pageState === "loading") && (
            <div hidden={pageState === "loading" || awaitingArrival}>
              <ReadingForm
                form={form}
                view={view}
                headingRef={focus.refs.form}
                ready={arrival === "form"}
                signedIn={Boolean(user)}
                savedPeople={savedPeople}
                peopleFailed={profiles === "error"}
                peopleLoading={Boolean(user) && profiles === "loading"}
                onRetryPeople={reloadProfiles}
                loading={pageState === "loading"}
                onSubmit={(data, settings) => void handleFormSubmit(data, { fromForm: true, settings })}
                onCancel={formFromResults === pathname ? screenHistory.back : undefined}
                returnFields={
                  view === "solar-return"
                    ? { value: returnDraft, onChange: setReturnDraft, keptPlace: formKeptPlace }
                    : undefined
                }
                // What the reading is, with the form only (#249): not while hidden, before the page knows whether to
                // open saved results instead.
                about={
                  pageState === "form" &&
                  !awaitingArrival && <ReadingAbout page={view === "solar-return" ? "solarReturn" : view} />
                }
              />
            </div>
          )}

          {/* LOADING */}
          {pageState === "loading" && !showResults && (
            <div className="text-center">
              <LoadingState label={resultsText.copy.calculating} />
              <p className="font-text text-sm text-text-muted">{resultsText.copy.computing}</p>
            </div>
          )}

          {/* ERROR */}
          {pageState === "error" && !showResults && (
            <div className="text-center">
              <div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-full border border-danger/40 bg-danger/10">
                <span className="text-danger">!</span>
              </div>
              {/* The page's only heading in this state, so it's the h1. */}
              <h1
                ref={focus.refs.error}
                tabIndex={-1}
                className="mb-2 font-display font-light text-xl text-text outline-hidden"
              >
                {copy.errorTitle}
              </h1>
              <p className="mb-6 font-text text-sm text-text-secondary">{resultsText.copy.transitError}</p>
              <ErrorActions onRetry={() => retryTransits("page")} onChangeDetails={changeDetails} />
            </div>
          )}

          {/* RESULTS */}
          {showResults && submittedData && (
            <ForSelfContext.Provider value={resultsForSelf}>
              <div>
                <div className="mb-8">
                  <h1
                    ref={focus.refs.results}
                    tabIndex={-1}
                    className="mb-1 font-display font-light text-2xl text-text outline-hidden"
                  >
                    {view === "chart"
                      ? resultsText.t.chart.title
                      : view === "solar-return"
                        ? solarReturnCopy[language].title(resultsForSelf)
                        : result
                          ? resultsText.copy.datedTitle(formatDate(new Date(result.calculatedFor), locale))
                          : resultsText.copy.title}
                  </h1>
                  {/* Under the date it's about: today's reading, reopened from the journal. */}
                  {view === "transits" && result && savedToday && (
                    <p className="font-text text-sm text-text-secondary">{journalCopy[language].savedToday}</p>
                  )}
                  {/* The reading's "What is…?" belongs to the title, so it sits right under it (#340); keyed so each tab keeps
                      its own open or closed state. */}
                  <TitleIntro key={view} view={view} transitsShown={Boolean(result?.transits.length)} />
                </div>

                <DetailsSaveMessage status={details.status} />

                {birthTimeMissing && (
                  <BirthTimeNotice
                    // Other details (e.g. another person picked) start with the time field closed.
                    key={JSON.stringify(submittedData)}
                    busy={form.checking}
                    view={view}
                    signedIn={Boolean(user)}
                    saveTarget={timePlan.saveTarget}
                    onAdd={addBirthTime}
                  />
                )}

                <div
                  ref={focus.refs.transits}
                  tabIndex={-1}
                  role="region"
                  aria-label={copy.transits}
                  hidden={view !== "transits"}
                  className="outline-hidden"
                >
                  {!result &&
                    (transits.failed || pageState === "error" ? (
                      <div className="text-center">
                        <p className="mb-6 font-text text-sm text-text-secondary">{resultsText.copy.transitError}</p>
                        <ErrorActions
                          // Rejected details fail the same way every time: only changing them helps.
                          onRetry={transits.failed !== "invalid" ? () => retryTransits("section") : undefined}
                          onChangeDetails={() =>
                            leave.afterConfirm(() => {
                              // Back on the form, the rejected field stays marked.
                              const field = form.invalidField;
                              changeDetails();
                              form.setInvalidField(field);
                            })
                          }
                        />
                      </div>
                    ) : (
                      <LoadingState label={resultsText.copy.calculating} />
                    ))}
                  {result && (
                    <TransitsResults
                      result={result}
                      birthData={submittedData}
                      timeNoticeShown={birthTimeMissing}
                      onOpenChart={() =>
                        leave.afterConfirm(() => {
                          router.push(localizedHref("/chart", language), { scroll: false });
                          window.scrollTo({ top: 0 });
                          // The button is about to be hidden: move focus to the results heading.
                          requestAnimationFrame(() => focus.refs.results.current?.focus());
                        })
                      }
                    ></TransitsResults>
                  )}
                </div>

                <div hidden={view !== "chart"}>
                  {opened.chart && <NatalChartView birthData={submittedData} settings={chartSettings} />}
                </div>

                <div hidden={view !== "solar-return"}>
                  {opened["solar-return"] && (
                    <SolarReturnView
                      owner={owner}
                      birthData={submittedData}
                      settings={chartSettings}
                      onResult={setShownReturn}
                      keptPlace={keptPlace}
                      placeKnown={peopleKnown}
                      onPlaceChange={keepPlace}
                      year={returnChoice.year}
                      chosenPlace={returnChoice.place}
                      controlsTarget={returnControls}
                    />
                  )}
                </div>
              </div>
            </ForSelfContext.Provider>
          )}
        </div>
      </main>
      {leave.prompt && (
        <LeaveDialog
          kind={leave.prompt.kind}
          saveOnly={leave.prompt.saveOnly}
          journalFull={journalFull}
          // A details save in progress holds the reading save, so it can link to that person.
          saveDisabled={details.status === "saving"}
          details={{
            submitted: submittedProfile,
            // Only details submitted as the reader's own default to "mine".
            ...leaveDetailsDefaults(savedPeople, submittedForSelf, submittedName),
            status: details.status,
          }}
          onSave={(choice) => {
            if (leave.prompt?.kind === "chart") {
              return details.save(choice ?? { isSelf: false, name: "" }, submittedData, submittedProfile);
            }
            return saveReturn.current?.save() ?? Promise.resolve(false);
          }}
          onClose={(ok) => {
            if (ok) draftCopy.discard();
            leave.answer(ok);
          }}
        />
      )}
    </div>
  );
}
