"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { User } from "@supabase/supabase-js";
import { Button, Card } from "@josefinaestevez/ui";
import ConfirmDialog from "@/components/ConfirmDialog";
import EditPersonDialog from "@/components/EditPersonDialog";
import { useLanguage } from "@/components/LanguageProvider";
import LoadFailed from "@/components/LoadFailed";
import SiteHeader from "@/components/SiteHeader";
import { profileLabel } from "@/components/ProfileFields";
import { useAuthUser, useSignInWhenSignedOut } from "@/components/useAuthUser";
import SignInSettings from "@/components/account/SignInSettings";
import { deleteAccountAndReload } from "@/components/account/signOut";
import { useProfiles } from "@/components/useProfiles";
import { accountCopy } from "@/lib/account-copy";
import { journalCopy } from "@/lib/journal-copy";
import type { Profile } from "@/lib/profiles";
import { profilesCopy } from "@/lib/profiles-copy";
import { supabaseConfig } from "@/lib/supabase/config";
import { deleteMyData, deleteProfile } from "@/lib/supabase/profiles";

/**
 * The account page: your own birth details, the people you saved, how you sign in, and what is kept (with the
 * deletes). `accountDeletionEnabled` is decided on the server (SUPABASE_SECRET_KEY): without the key, the server
 * can't delete accounts, so it isn't offered.
 */
export default function AccountView({ accountDeletionEnabled }: { accountDeletionEnabled: boolean }) {
  const { language } = useLanguage();
  const account = accountCopy[language];
  const journal = journalCopy[language];
  const user = useAuthUser();
  useSignInWhenSignedOut(user);

  return (
    <div className="flex-1">
      <SiteHeader active={null} />
      <main className="mx-auto max-w-2xl space-y-10 px-4 py-12">
        <h1 className="text-center font-display text-3xl text-text">{account.title}</h1>
        {!supabaseConfig && <p className="text-text-secondary">{journal.unavailable}</p>}
        {supabaseConfig && !user && (
          <p role="status" className="text-text-secondary">
            {account.loading}
          </p>
        )}
        {user && <AccountData key={user.id} user={user} accountDeletionEnabled={accountDeletionEnabled} />}
      </main>
    </div>
  );
}

const HEADING_CLASS = "font-text text-xs font-medium uppercase tracking-widest text-text-muted focus:outline-none";

function AccountData({ user, accountDeletionEnabled }: { user: User; accountDeletionEnabled: boolean }) {
  const { language } = useLanguage();
  const copy = profilesCopy[language];
  const account = accountCopy[language];
  const owner = user.id;
  const { profiles, reload } = useProfiles(owner);
  const [busy, setBusy] = useState<string>();
  // "failed:<key>" says which action failed, and "saved:<id>" who was edited, so the message shows next to it.
  const [message, setMessage] = useState<RowMessage>();
  // The name an edit was saved under, for its message (the list shows it once reloaded).
  const [savedName, setSavedName] = useState("");
  const [editing, setEditing] = useState<string>();
  const editingProfile = Array.isArray(profiles) ? profiles.find((p) => p.id === editing) : undefined;

  // What the dialog is asking about: a saved person, all the data, or the whole account.
  const [confirming, setConfirming] = useState<Profile | "all" | "account">();
  const youHeading = useRef<HTMLHeadingElement>(null);
  const peopleHeading = useRef<HTMLHeadingElement>(null);
  // The section heading to focus once a deleted person's row (with the button that asked) is gone.
  const [focusAfterDelete, setFocusAfterDelete] = useState<{ heading: RefObject<HTMLHeadingElement | null> }>();

  useEffect(() => {
    focusAfterDelete?.heading.current?.focus();
  }, [focusAfterDelete]);

  const loaded = Array.isArray(profiles) ? profiles : undefined;
  const self = loaded?.find((profile) => profile.is_self);
  const others = loaded?.filter((profile) => !profile.is_self);

  function ask(target: Profile | "all" | "account") {
    if (busy) return;
    setMessage(undefined);
    setConfirming(target);
  }

  async function confirmDelete(target: Profile | "all" | "account") {
    if (busy) return;
    if (target === "account") {
      setBusy("account");
      // On success the home page loads, signed out; the dialog stays busy until then.
      await deleteAccountAndReload({
        onFailed: () => {
          setMessage("failed:account");
          setBusy(undefined);
          setConfirming(undefined);
        },
      });
      return;
    }
    const key = target === "all" ? "all" : target.id;
    setBusy(key);
    const ok = target === "all" ? await deleteMyData() : await deleteProfile(owner, target.id);
    setMessage(ok ? (target === "all" ? "deletedAll" : undefined) : `failed:${key}`);
    setBusy(undefined);
    setConfirming(undefined);
    // A deleted person's row, with the button that asked, is about to go. Otherwise closing the
    // dialog returns focus to the button.
    if (ok && target !== "all") setFocusAfterDelete({ heading: target.is_self ? youHeading : peopleHeading });
    reload();
  }

  function personRow(profile: Profile) {
    return (
      <PersonRow
        profile={profile}
        message={message}
        savedName={savedName}
        busy={busy}
        onEdit={() => {
          setMessage(undefined);
          setEditing(profile.id);
        }}
        onDelete={() => ask(profile)}
      />
    );
  }

  return (
    <>
      <section aria-labelledby="account-you" className="space-y-3">
        <h2 id="account-you" ref={youHeading} tabIndex={-1} className={HEADING_CLASS}>
          {account.you}
        </h2>
        {profiles === "loading" && (
          <p role="status" className="text-text-secondary">
            {copy.loading}
          </p>
        )}
        {message === "editGone" && (
          <p role="alert" className="text-sm text-danger">
            {copy.editGone}
          </p>
        )}
        {profiles === "error" && (
          <LoadFailed
            message={copy.loadFailed}
            onRetry={() => {
              youHeading.current?.focus();
              reload();
            }}
          />
        )}
        {loaded && !self && <p className="text-sm text-text-secondary">{account.noSelf}</p>}
        {self && personRow(self)}
      </section>

      {others && (
        <section aria-labelledby="account-people" className="space-y-3">
          <h2 id="account-people" ref={peopleHeading} tabIndex={-1} className={HEADING_CLASS}>
            {copy.people}
          </h2>
          {others.length === 0 && <p className="text-sm text-text-secondary">{account.noOthers}</p>}
          {others.length > 0 && (
            <ul className="space-y-3">
              {others.map((profile) => (
                <li key={profile.id}>{personRow(profile)}</li>
              ))}
            </ul>
          )}
        </section>
      )}
      {editingProfile && (
        <EditPersonDialog
          key={editingProfile.id}
          profile={editingProfile}
          owner={owner}
          onSaved={(saved) => {
            setEditing(undefined);
            setSavedName(saved);
            setMessage(`saved:${editingProfile.id}`);
            reload();
          }}
          onGone={() => {
            setEditing(undefined);
            setMessage("editGone");
            reload();
          }}
          onClose={() => setEditing(undefined)}
        />
      )}

      <section aria-labelledby="account-sign-in" className="space-y-3">
        <h2 id="account-sign-in" className={HEADING_CLASS}>
          {account.signIn}
        </h2>
        <SignInSettings user={user} />
      </section>

      <section aria-labelledby="account-privacy" className="space-y-6">
        <h2 id="account-privacy" className={HEADING_CLASS}>
          {account.privacy}
        </h2>
        <div className="space-y-3 text-text-secondary">
          <p>{copy.intro}</p>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {copy.stored.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
        <div className="space-y-2">
          <Button variant="danger" isLoading={busy === "all"} onClick={() => ask("all")}>
            {copy.deleteAll}
          </Button>
          <p className="text-xs text-text-secondary">{copy.deleteAllHelp}</p>
          {message === "deletedAll" && (
            <p role="status" className="text-sm text-text-secondary">
              {copy.deletedAll}
            </p>
          )}
          {message === "failed:all" && (
            <p role="alert" className="text-sm text-danger">
              {copy.deleteFailed}
            </p>
          )}
        </div>
        {accountDeletionEnabled && (
          <div className="space-y-2">
            <Button variant="danger" isLoading={busy === "account"} onClick={() => ask("account")}>
              {copy.deleteAccount}
            </Button>
            <p className="text-xs text-text-secondary">{copy.deleteAccountHelp}</p>
            {message === "failed:account" && (
              <p role="alert" className="text-sm text-danger">
                {copy.deleteAccountFailed}
              </p>
            )}
          </div>
        )}
      </section>
      {confirming && (
        <ConfirmDialog
          title={
            confirming === "all"
              ? copy.confirmDeleteAllTitle
              : confirming === "account"
                ? copy.confirmDeleteAccountTitle
                : confirming.is_self
                  ? copy.confirmDeleteMineTitle
                  : copy.confirmDeletePersonTitle(profileLabel(confirming, language))
          }
          body={
            confirming === "all"
              ? copy.confirmDeleteAll
              : confirming === "account"
                ? copy.confirmDeleteAccount
                : confirming.is_self
                  ? copy.confirmDeleteMine
                  : copy.confirmDeletePerson(profileLabel(confirming, language))
          }
          confirmLabel={
            confirming === "all" ? copy.deleteAll : confirming === "account" ? copy.deleteAccount : copy.confirmDelete
          }
          busy={Boolean(busy)}
          onConfirm={() => void confirmDelete(confirming)}
          onCancel={() => setConfirming(undefined)}
        />
      )}
    </>
  );
}

type RowMessage = `failed:${string}` | `saved:${string}` | "editGone" | "deletedAll" | undefined;

/** One saved person, yours or someone else's, with Edit and Delete. */
function PersonRow({
  profile,
  message,
  savedName,
  busy,
  onEdit,
  onDelete,
}: {
  profile: Profile;
  message: RowMessage;
  savedName: string;
  busy: string | undefined;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { language, locale } = useLanguage();
  const copy = profilesCopy[language];
  const name = profileLabel(profile, language);
  const born = new Date(`${profile.birth_date}T00:00:00`).toLocaleDateString(locale, { dateStyle: "long" });
  return (
    <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-4">
      <div className="min-w-0 flex-1 wrap-anywhere">
        <p className="text-text">{name}</p>
        {message === `failed:${profile.id}` && (
          <p role="alert" className="text-xs text-danger">
            {copy.deleteFailed}
          </p>
        )}
        <p className="text-xs text-text-secondary">
          {copy.born}: {born}
          {profile.birth_time && ` · ${profile.birth_time.slice(0, 5)}`} · {profile.birth_place}
        </p>
        {message === `saved:${profile.id}` && (
          <p role="status" className="text-xs text-accent">
            {profile.is_self ? copy.mineSavedNow : copy.editSaved(savedName)}
          </p>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        {/* One way to change a person: name and birth details together. */}
        <Button
          variant="ghost"
          size="sm"
          className="min-h-11"
          aria-label={profile.is_self ? copy.editMine : copy.editPerson(name)}
          aria-haspopup="dialog"
          // Not while a delete runs: the person may be about to go.
          disabled={Boolean(busy)}
          onClick={onEdit}
        >
          {copy.edit}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="min-h-11"
          aria-label={profile.is_self ? copy.deleteMine : copy.deletePerson(name)}
          isLoading={busy === profile.id}
          onClick={onDelete}
        >
          ✕
        </Button>
      </div>
    </Card>
  );
}
