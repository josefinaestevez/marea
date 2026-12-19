"use client";

import { useEffect, useRef, useState } from "react";
import { Alert, Button, Dialog, TextField } from "@josefinaestevez/ui";
import BirthForm from "@/components/BirthForm";
import { useLanguage } from "@/components/LanguageProvider";
import { EARLIEST_BIRTH_DATE } from "@/lib/birth-date";
import { authCopy } from "@/lib/auth-copy";
import {
  isDefaultMeName,
  profileBirthData,
  profileEdit,
  profileFields,
  sameBirthDetails,
  type Profile,
} from "@/lib/profiles";
import { profilesCopy } from "@/lib/profiles-copy";
import { NO_FIELD_ERRORS, afterEdit, type FieldErrors } from "@/lib/readings/field-errors";
import { checkBirthDetails } from "@/lib/readings/requests";
import { insertProfile, updateProfile } from "@/lib/supabase/profiles";
import type { BirthData } from "@/types";

/**
 * Adds or edits a saved person from the account page: name and birth details in the birth form, prefilled when
 * editing. Save checks the details like the form does (/api/birth-details), then inserts or updates the row;
 * Cancel, the close button, Escape leave it unchanged. Changing the details unlinks readings saved for the old
 * ones, so a note says so above Save. `prefill` fills in a new person: a guest's sky carried through sign-up (#385).
 */
export default function EditPersonDialog({
  profile,
  adding,
  prefill,
  owner,
  onSaved,
  onGone,
  onClose,
  focus,
}: {
  /** The person to edit; null to add one. */
  profile: Profile | null;
  /** When adding: the reader's own details, or someone else's. */
  adding?: { isSelf: boolean };
  /** When adding: details (and a name) to start from, still checked and saved only on Save. */
  prefill?: { birthData: BirthData; name?: string };
  owner: string;
  /** Saved, under this name. */
  onSaved: (name: string) => void;
  /** The person was no longer saved (deleted meanwhile, e.g. in another tab). */
  onGone: () => void;
  onClose: () => void;
  /** A field to start on instead of the first: the birth time, from the Ascendant's ask on Your day (#384). */
  focus?: "birthTime";
}) {
  const { language } = useLanguage();
  const copy = profilesCopy[language];
  const isSelf = profile ? profile.is_self : Boolean(adding?.isSelf);
  const saved = profile ? profileBirthData(profile) : undefined;
  const start = saved ?? prefill?.birthData;
  // Own details saved without a name are called "Me": start empty rather than "Me".
  const [name, setName] = useState(
    !profile ? (prefill?.name ?? "") : profile.is_self && isDefaultMeName(profile.name) ? "" : profile.name
  );
  const [details, setDetails] = useState<BirthData | null>(start ?? null);
  const [errors, setErrors] = useState<FieldErrors>(NO_FIELD_ERRORS);
  const { invalidField, birthDateError, birthPlaceError } = errors;
  const [checkFailed, setCheckFailed] = useState(false);
  const [state, setState] = useState<"saving" | "failed" | "taken" | "nameMissing" | "full" | "selfExists">();
  const nameInput = useRef<HTMLInputElement>(null);
  const content = useRef<HTMLDivElement>(null);
  // Only complete details that differ: clearing the place to search again isn't a change yet.
  const detailsChanged = saved !== undefined && details !== null && !sameBirthDetails(saved, details);

  // The form is disabled while saving, so Save loses focus. When a save doesn't go through, focus
  // goes to the field to fix (a taken name, a rejected time or place; BirthForm focuses a rejected
  // date) or back to Save.
  const refocus = useRef(false);
  useEffect(() => {
    if (state === "saving" || !refocus.current) return;
    refocus.current = false;
    const active = document.activeElement;
    if (active && active !== document.body && content.current?.contains(active)) return;
    const field =
      state === "taken" || state === "nameMissing"
        ? nameInput.current
        : invalidField && invalidField !== "birthDate"
          ? document.getElementById(invalidField)
          : content.current?.querySelector<HTMLElement>("button[type=submit]");
    field?.focus();
  });

  // After the dialog opens (its own effect runs first and focuses the first field).
  useEffect(() => {
    if (focus) content.current?.querySelector<HTMLElement>(`#${focus}`)?.focus();
  }, [focus]);

  async function save(data: BirthData) {
    if (state === "saving") return;
    const edit = profile ? profileEdit(profile, data, name) : newPerson(data, name);
    // The browser checks these first, so this rarely shows; when it does, it marks the field to fix.
    if ("invalid" in edit) {
      refocus.current = true;
      if (edit.invalid === "name") return setState("nameMissing");
      const tooEarly = edit.invalid === "birthDate" && data.birthDate < EARLIEST_BIRTH_DATE;
      setErrors({ invalidField: edit.invalid, birthDateError: tooEarly ? "tooEarly" : undefined });
      return;
    }
    if (edit.unchanged) return onClose();
    setState("saving");
    setCheckFailed(false);
    refocus.current = true;

    // New details get the same check as the form's before they're written.
    if (edit.detailsChanged) {
      const check = await checkBirthDetails(data, language);
      if (check.status === "invalid") {
        setState(undefined);
        const { field, birthDateError, birthPlaceError } = check;
        setErrors({ invalidField: field, birthDateError, birthPlaceError });
        return;
      }
      if (check.status === "failed") {
        setState(undefined);
        setCheckFailed(true);
        return;
      }
    }

    if (!profile) {
      const added = await insertProfile(owner, edit.changes, isSelf);
      if (typeof added === "object") return onSaved(edit.changes.name);
      return setState(added === "duplicate" ? "taken" : added);
    }
    const outcome = await updateProfile(owner, profile.id, edit.changes);
    if (outcome === "saved") return onSaved(edit.changes.name);
    if (outcome === "gone") return onGone();
    setState(outcome);
  }

  return (
    <Dialog
      open
      // Escape and Cancel close without saving; there's no backdrop click, so edits aren't lost by
      // accident. Not while saving: closing wouldn't stop the save, and its result would go unseen.
      onOpenChange={(open) => {
        if (!open && state !== "saving") onClose();
      }}
      closeLabel={authCopy[language].close}
      closeOnBackdropClick={false}
      title={
        profile
          ? profile.is_self
            ? copy.editMineTitle
            : copy.editTitle(profile.name)
          : isSelf
            ? copy.addMineTitle
            : copy.addTitle
      }
      className="max-w-md"
    >
      <div ref={content}>
        <BirthForm
          initial={start}
          submitLabel={profile ? copy.saveChanges : copy.saveDetails}
          loadingLabel={copy.saving}
          onSubmit={(data) => void save(data)}
          onDetailsChange={setDetails}
          isLoading={state === "saving"}
          invalidField={invalidField}
          birthDateError={birthDateError}
          birthPlaceError={birthPlaceError}
          checkFailed={checkFailed}
          onEdit={(field) => {
            setCheckFailed(false);
            if (state === "failed") setState(undefined);
            setErrors((current) => afterEdit(current, field));
          }}
          onInvalid={(field, dateError, placeError) => {
            setCheckFailed(false);
            setErrors({ invalidField: field, birthDateError: dateError, birthPlaceError: placeError });
          }}
          cancel={
            <Button type="button" variant="ghost" className="px-4" disabled={state === "saving"} onClick={onClose}>
              {copy.cancel}
            </Button>
          }
          leading={
            <TextField
              ref={nameInput}
              label={<>{copy.name}</>}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (state && state !== "saving") setState(undefined);
              }}
              required
              maxLength={80}
              // Must contain a non-space character.
              pattern=".*\S.*"
              // The error under the field, in the page's language, instead of the browser's bubble (#378).
              onInvalid={(event) => {
                event.preventDefault();
                setState("nameMissing");
                event.currentTarget.focus();
              }}
              autoComplete="off"
              placeholder={isSelf ? copy.yourNamePlaceholder : copy.namePlaceholder}
              error={
                state === "taken" || state === "nameMissing" ? (
                  <span role="alert">{state === "taken" ? copy.nameTaken : copy.nameRequired}</span>
                ) : undefined
              }
            />
          }
        >
          <div className="space-y-2 font-text text-xs">
            {/* Announced when it appears, i.e. as soon as the date, time or place changes. */}
            <p aria-live="polite" className="text-text empty:hidden">
              {detailsChanged && copy.readingsUnlinked}
            </p>
            <p className="text-text-muted">{copy.storedNote}</p>
          </div>
          {(state === "failed" || state === "full" || state === "selfExists") && (
            <Alert appearance="inline">
              {state === "full" ? copy.peopleFull : state === "selfExists" ? copy.mineAlreadySaved : copy.editFailed}
            </Alert>
          )}
        </BirthForm>
      </div>
    </Dialog>
  );
}

/** A new person's row, checked like an edit: every saved person needs a name and complete details. */
function newPerson(data: BirthData, typedName: string) {
  const fields = profileFields(data, typedName);
  if (!fields) {
    const invalid = !typedName.trim() ? "name" : data.lat == null || data.lon == null ? "birthPlace" : "birthDate";
    return { invalid } as const;
  }
  return { changes: fields, detailsChanged: true, unchanged: false };
}
