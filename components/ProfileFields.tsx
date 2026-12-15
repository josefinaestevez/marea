"use client";

import { useEffect, useId, useRef, useState } from "react";
import { TextField, inputVariants } from "@josefinaestevez/ui";
import { CheckIcon, ChevronIcon, PlusIcon } from "@/components/icons";
import { useLanguage } from "@/components/LanguageProvider";
import { profilesCopy } from "@/lib/profiles-copy";
import { NEW_PROFILE, UNSAVED_RESULTS, menuIndex, profileLabel, shownPerson, type Profile } from "@/lib/profiles";
import type { KeepChoice } from "@/lib/readings/people";
import { keepFieldsState } from "@/lib/readings/save";

export { NEW_PROFILE, profileLabel } from "@/lib/profiles";

/** Switches the form between saved people. */
export function ProfilePicker({
  profiles,
  value,
  onChange,
  label,
}: {
  profiles: Profile[];
  value: string;
  onChange: (id: string) => void;
  /** Defaults to "Whose birth details?". */
  label?: string;
}) {
  const { language } = useLanguage();
  const copy = profilesCopy[language];
  const id = useId();

  return (
    <div className="mb-5">
      <label htmlFor={id} className="mb-1.5 block font-text text-sm text-text-secondary">
        {label ?? copy.whose}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          // The native arrow ignores the dark theme, so it's replaced by the chevron below.
          className={inputVariants({ className: "cursor-pointer appearance-none pr-11" })}
        >
          {profiles.map((profile) => (
            <option key={profile.id} value={profile.id}>
              {profileLabel(profile, language)}
            </option>
          ))}
          <option value={NEW_PROFILE}>{copy.someoneElse}</option>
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
  );
}

/**
 * The "whose results" menu for the results header: a button naming whose results these are, opening the saved
 * people and "Someone else…". Choosing one (a click, or Enter or Space) switches at once: a saved person shows
 * their results, "Someone else…" goes back to the form (#289). The arrow keys only move between them, so a keyboard
 * user passing people on the way doesn't load a reading for each (WCAG 3.2.2), which a native select can't promise.
 * Results for details that aren't saved show as the name typed, or "Entered details".
 */
export function PersonSwitcher({
  people,
  value,
  unsavedLabel,
  onChange,
}: {
  people: Profile[];
  /** The saved person the results belong to, if any. */
  value?: string;
  /** What to call results for details that aren't saved, e.g. the name typed in the form. */
  unsavedLabel?: string;
  onChange: (id: string) => void;
}) {
  const { language } = useLanguage();
  const copy = profilesCopy[language];
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [open, setOpen] = useState(false);
  const current = shownPerson(
    people.map((person) => person.id),
    value
  );
  // Results for details that aren't saved are listed first, as chosen, so the menu always holds whoever is shown.
  const items = [
    ...(current === UNSAVED_RESULTS ? [{ id: UNSAVED_RESULTS, label: unsavedLabel || copy.enteredDetails }] : []),
    ...people.map((person) => ({ id: person.id, label: profileLabel(person, language) })),
    { id: NEW_PROFILE, label: copy.someoneElse },
  ];
  const currentLabel = items.find((item) => item.id === current)?.label ?? "";

  // Opening moves focus to whoever is shown, so Enter on the trigger and then Enter again changes nothing.
  const focusShown = () => itemRefs.current[items.findIndex((item) => item.id === current)]?.focus();
  useEffect(() => {
    if (!open) return;
    focusShown();
    function onPointer(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
    // Only on opening: the list doesn't change while it's open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function close() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function choose(id: string) {
    close();
    if (id !== current) onChange(id);
  }

  return (
    <div
      ref={containerRef}
      className="relative min-w-0 max-w-full"
      // Tabbing out of the open menu closes it. Only when focus lands elsewhere: Safari doesn't focus a clicked
      // button, so a click on an item blurs to nothing first (a click outside closes it on pointerdown).
      onBlur={(event) => {
        const next = event.relatedTarget as Node | null;
        if (open && next && !containerRef.current?.contains(next)) setOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && open) {
            event.preventDefault();
            setOpen(false);
          } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            // Already open (e.g. Shift+Tab back to the button): back into the list.
            if (open) focusShown();
            else setOpen(true);
          }
        }}
        // A light, squared border: clearly a menu, without a pill's weight in the bar.
        className={inputVariants({
          className:
            "inline-flex min-h-11 w-auto max-w-48 cursor-pointer items-center gap-2 rounded-md py-1.5 pl-2.5 pr-2 text-left text-sm font-medium",
        })}
      >
        <span className="min-w-0 truncate">
          <span className="sr-only">{copy.whoseResults}: </span>
          {currentLabel}
        </span>
        <ChevronIcon open={open} className="text-text-secondary" />
      </button>
      {open && (
        <ul
          id={menuId}
          // Safari drops the list role of a list styled without bullets unless it's set.
          role="list"
          aria-label={copy.whoseResults}
          className="absolute left-0 top-full z-20 mt-1 w-60 max-w-[calc(100vw-2rem)] space-y-0.5 rounded-xl border border-accent/20 bg-surface p-1.5 shadow-2xl"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              close();
              return;
            }
            const from = itemRefs.current.findIndex((item) => item === document.activeElement);
            const to = menuIndex(event.key, from, items.length);
            if (to === undefined) return;
            event.preventDefault();
            itemRefs.current[to]?.focus();
          }}
        >
          {items.map((item, index) => {
            const isNew = item.id === NEW_PROFILE;
            const chosen = item.id === current;
            return (
              <li key={item.id} className={isNew ? "mt-1.5 border-t border-accent/10 pt-1.5" : undefined}>
                <button
                  ref={(node) => {
                    itemRefs.current[index] = node;
                  }}
                  type="button"
                  aria-current={chosen || undefined}
                  onClick={() => choose(item.id)}
                  className={`flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-accent/10 focus:bg-accent/10 focus-ring ${isNew ? "text-text-secondary" : "text-text"}`}
                >
                  <span className="w-4 shrink-0 text-accent">
                    {isNew ? <PlusIcon size={16} /> : chosen && <CheckIcon size={16} />}
                  </span>
                  <span className="min-w-0 wrap-anywhere">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * Inside the birth form, last: whose details these are, the optional name for someone new, and
 * whether to keep them. The reader's own new details, and changes to a saved person, are always
 * kept; someone else's new details only when ticked.
 */
export function KeepDetailsFields({
  self,
  others,
  selected,
  onSelect,
  defaultIsMe,
  value,
  onChange,
}: {
  /** The reader's own saved details, if any. */
  self?: Profile;
  /** Other saved people. */
  others: Profile[];
  /** The saved person the form shows, if any. */
  selected: Profile | null;
  onSelect: (id: string) => void;
  /** Whether "Mine" starts selected for new details. */
  defaultIsMe: boolean;
  value: KeepChoice;
  onChange: (value: KeepChoice) => void;
}) {
  const { language, copy: page } = useLanguage();
  const copy = profilesCopy[language];
  const noteId = useId();
  const whoseId = useId();
  // Whose details these are, from one place: the person picked, if any; otherwise the reader's
  // choice for new details (only offered until their own are saved).
  const { isMe, alwaysKept, nameRequired } = keepFieldsState({
    picked: selected,
    hasOwnDetails: Boolean(self),
    choice: value,
    defaultIsMe,
  });
  const checkbox = "h-4 w-4 accent-accent";
  const row = "flex min-h-11 items-center gap-2 font-text text-sm text-text";

  return (
    <div className="space-y-3">
      {/* Asked only until the reader's own details are saved; after that, new details are someone else's. */}
      {!self && (
        <fieldset aria-labelledby={whoseId}>
          <p id={whoseId} className="mb-1.5 font-text text-sm text-text-secondary">
            {copy.whose}
          </p>
          <div className="flex flex-wrap gap-x-5">
            {([true, false] as const).map((mine) => (
              <label key={String(mine)} className={row}>
                <input
                  type="radio"
                  name={whoseId}
                  checked={isMe === mine}
                  className={checkbox}
                  onChange={() => {
                    // "Mine" leaves a saved person picked below for new details of the reader's own.
                    if (mine && selected) onSelect(NEW_PROFILE);
                    onChange({ ...value, isMe: mine });
                  }}
                />
                {mine ? copy.mine : copy.someoneElses}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {/* Once the reader's own details are saved, one picker covers everyone: them, others, or new. */}
      {self ? (
        <ProfilePicker profiles={[self, ...others]} value={selected?.id ?? NEW_PROFILE} onChange={onSelect} />
      ) : (
        !isMe &&
        others.length > 0 && (
          <ProfilePicker
            label={copy.savedPerson}
            profiles={others}
            value={selected?.id ?? NEW_PROFILE}
            onChange={onSelect}
          />
        )
      )}
      {!selected && (
        <TextField
          label={
            <>
              {copy.name}
              {!nameRequired && (
                <>
                  {" "}
                  <span className="text-text-muted">{page.optional}</span>
                </>
              )}
            </>
          }
          value={value.name}
          onChange={(event) => onChange({ ...value, name: event.target.value })}
          required={nameRequired}
          maxLength={80}
          // Must contain a non-space character; `title` is the browser's validation message.
          pattern=".*\S.*"
          title={copy.nameRequired}
          autoComplete="off"
          placeholder={isMe ? copy.yourNamePlaceholder : copy.whoIsThis}
        />
      )}
      {!alwaysKept && (
        <label className={row}>
          <input
            type="checkbox"
            checked={value.keep}
            aria-describedby={value.keep ? noteId : undefined}
            onChange={(event) => onChange({ ...value, keep: event.target.checked })}
            className={`${checkbox} shrink-0`}
          />
          <span className="wrap-anywhere">{copy.offer}</span>
        </label>
      )}
      {selected ? (
        <p className="wrap-anywhere font-text text-xs text-text-muted">
          {selected.is_self ? copy.changesUpdateMine : copy.changesUpdate(profileLabel(selected, language))}{" "}
          {copy.readingsUnlinked}
        </p>
      ) : (
        (value.keep || alwaysKept) && (
          <p id={noteId} className="font-text text-xs text-text-muted">
            {alwaysKept && <>{copy.mineSaved} </>}
            {copy.storedNote}
          </p>
        )
      )}
    </div>
  );
}
