"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { User } from "@supabase/supabase-js";
import { Alert, Button, Card, buttonVariants } from "@josefinaestevez/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ConfirmDialog from "@/components/ConfirmDialog";
import EditPersonDialog from "@/components/EditPersonDialog";
import { useLanguage } from "@/components/LanguageProvider";
import LoadFailed from "@/components/LoadFailed";
import SiteHeader from "@/components/SiteHeader";
import { profileLabel } from "@/components/ProfileFields";
import { useAuthUser, useSignInWhenSignedOut } from "@/components/useAuthUser";
import SignInSettings from "@/components/account/SignInSettings";
import { deleteAccountAndReload } from "@/components/account/signOut";
import { useConfirmation } from "@/components/useConfirmation";
import { useProfiles } from "@/components/useProfiles";
import { accountCopy } from "@/lib/account-copy";
import type { GuestSky } from "@/lib/guest-sky";
import { SKY_PARAM, storedSkyFor, takeStoredSky, withoutSkyParam } from "@/lib/guest-sky-handover";
import { journalCopy } from "@/lib/journal-copy";
import type { Profile } from "@/lib/profiles";
import { formatTime } from "@/lib/readings/format";
import { personHref } from "@/lib/readings/person-link";
import { privacyCopy } from "@/lib/privacy-copy";
import { profilesCopy } from "@/lib/profiles-copy";
import { localizedHref } from "@/lib/localized-href";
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
        <h1 className="font-display text-3xl text-text">{account.title}</h1>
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

const HEADING_CLASS = "font-text text-xs font-medium uppercase tracking-widest text-text-muted outline-hidden";

function AccountData({ user, accountDeletionEnabled }: { user: User; accountDeletionEnabled: boolean }) {
  const { language } = useLanguage();
  const copy = profilesCopy[language];
  const account = accountCopy[language];
  const owner = user.id;
  const { profiles, reload } = useProfiles(owner);
  const [busy, setBusy] = useState<string>();
  // "failed:<key>" says which action failed, so the message shows next to it. Saves and deletes are confirmed in a
  // toast (#356).
  const [message, setMessage] = useState<RowMessage>();
  const confirm = useConfirmation();
  // A saved person's id, or a new person to add: your own details or someone else's.
  const [editing, setEditing] = useState<string | "addSelf" | "addOther">();
  const adding = editing === "addSelf" || editing === "addOther";
  const editingProfile = Array.isArray(profiles) ? profiles.find((p) => p.id === editing) : undefined;

  // What the dialog is asking about: a saved person, all the data, or the whole account.
  const [confirming, setConfirming] = useState<Profile | "all" | "account">();
  const youHeading = useRef<HTMLHeadingElement>(null);
  const peopleHeading = useRef<HTMLHeadingElement>(null);
  // The section heading to focus once the button that asked is gone: a deleted person's row, or "Add your details".
  const [focusAfterDelete, setFocusAfterDelete] = useState<{ heading: RefObject<HTMLHeadingElement | null> }>();

  useEffect(() => {
    focusAfterDelete?.heading.current?.focus();
  }, [focusAfterDelete]);

  const loaded = Array.isArray(profiles) ? profiles : undefined;
  const self = loaded?.find((profile) => profile.is_self);
  const others = loaded?.filter((profile) => !profile.is_self);

  // A guest who pressed "Create a free account" on their sky comes back here with its nonce (#385): once the saved
  // details have loaded, the add-your-details form opens filled in with it, unless their own details are already
  // saved. Only rendered in the browser (signed in), so the address can be read here.
  const router = useRouter();
  const [skyNonce] = useState(() => new URLSearchParams(window.location.search).get(SKY_PARAM));
  const [skyChecked, setSkyChecked] = useState(false);
  const [prefill, setPrefill] = useState<GuestSky>();
  if (skyNonce && loaded && !skyChecked) {
    setSkyChecked(true);
    const kept = self ? null : storedSkyFor(skyNonce);
    if (kept) {
      setPrefill(kept);
      setEditing("addSelf");
    }
  }
  // Then the copy is removed either way, and the nonce dropped from the address.
  useEffect(() => {
    if (!skyNonce || !skyChecked) return;
    takeStoredSky(skyNonce);
    router.replace(withoutSkyParam(`${window.location.pathname}${window.location.search}${window.location.hash}`), {
      scroll: false,
    });
  }, [skyNonce, skyChecked, router]);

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
    setMessage(ok ? undefined : `failed:${key}`);
    setBusy(undefined);
    setConfirming(undefined);
    if (ok) {
      const deleted =
        target === "all"
          ? copy.deletedAll
          : target.is_self
            ? copy.mineDeleted
            : copy.personDeleted(profileLabel(target, language));
      confirm(deleted);
    }
    // A deleted person's row, with the button that asked, is about to go. Otherwise closing the
    // dialog returns focus to the button.
    if (ok && target !== "all") setFocusAfterDelete({ heading: target.is_self ? youHeading : peopleHeading });
    reload();
  }

  function startAdding(kind: "addSelf" | "addOther") {
    setMessage(undefined);
    setEditing(kind);
  }

  function personRow(profile: Profile) {
    return (
      <PersonRow
        profile={profile}
        message={message}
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
        {message === "editGone" && <Alert appearance="inline">{copy.editGone}</Alert>}
        {profiles === "error" && (
          <LoadFailed
            message={copy.loadFailed}
            onRetry={() => {
              youHeading.current?.focus();
              reload();
            }}
          />
        )}
        {loaded && !self && (
          <div className="space-y-3">
            <p className="text-sm text-text-secondary">{account.noSelf}</p>
            <AddButton label={copy.addMine} disabled={Boolean(busy)} onClick={() => startAdding("addSelf")} />
          </div>
        )}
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
          <AddButton label={copy.addPerson} disabled={Boolean(busy)} onClick={() => startAdding("addOther")} />
        </section>
      )}
      {adding && (
        <EditPersonDialog
          key={editing}
          profile={null}
          adding={{ isSelf: editing === "addSelf" }}
          prefill={editing === "addSelf" ? prefill : undefined}
          owner={owner}
          // Adding your own details removes the button that opened the dialog, so focus goes to the section's heading.
          onSaved={(saved) => {
            confirm(editing === "addSelf" ? copy.mineSavedNow : copy.editSaved(saved));
            if (editing === "addSelf") setFocusAfterDelete({ heading: youHeading });
            setPrefill(undefined);
            setEditing(undefined);
            reload();
          }}
          onGone={() => setEditing(undefined)}
          onClose={() => {
            // Cancelled: "Add your details" opens empty from now on, like any other time.
            setPrefill(undefined);
            setEditing(undefined);
          }}
        />
      )}
      {editingProfile && (
        <EditPersonDialog
          key={editingProfile.id}
          profile={editingProfile}
          owner={owner}
          onSaved={(saved) => {
            setEditing(undefined);
            confirm(editingProfile.is_self ? copy.mineSavedNow : copy.editSaved(saved));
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
          <p className="text-sm">{copy.analytics}</p>
          <p className="text-sm">
            <Link href={localizedHref("/privacy", language)} className="text-accent underline underline-offset-4">
              {privacyCopy[language].accountLink}
            </Link>
          </p>
        </div>
        <div className="space-y-2">
          <Button variant="danger" isLoading={busy === "all"} onClick={() => ask("all")}>
            {copy.deleteAll}
          </Button>
          <p className="text-xs text-text-secondary">{copy.deleteAllHelp}</p>
          {message === "failed:all" && <Alert appearance="inline">{copy.deleteFailed}</Alert>}
        </div>
        {accountDeletionEnabled && (
          <div className="space-y-2">
            <Button variant="danger" isLoading={busy === "account"} onClick={() => ask("account")}>
              {copy.deleteAccount}
            </Button>
            <p className="text-xs text-text-secondary">{copy.deleteAccountHelp}</p>
            {message === "failed:account" && <Alert appearance="inline">{copy.deleteAccountFailed}</Alert>}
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

type RowMessage = `failed:${string}` | "editGone" | undefined;

/** One saved person, yours or someone else's: links to their transits and birth chart, Edit and Delete. */
function PersonRow({
  profile,
  message,
  busy,
  onEdit,
  onDelete,
}: {
  profile: Profile;
  message: RowMessage;
  busy: string | undefined;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { language, locale, href } = useLanguage();
  const copy = profilesCopy[language];
  const name = profileLabel(profile, language);
  const born = new Date(`${profile.birth_date}T00:00:00`).toLocaleDateString(locale, { dateStyle: "long" });
  const linkClass = buttonVariants({ variant: "link", size: "sm", className: "min-h-11" });
  return (
    <Card className="space-y-2 p-4 sm:p-4">
      <div className="min-w-0 wrap-anywhere">
        <p className="text-text">{name}</p>
        {message === `failed:${profile.id}` && (
          <Alert appearance="inline" className="text-xs">
            {copy.deleteFailed}
          </Alert>
        )}
        <p className="text-xs text-text-secondary">
          {copy.born}: {born}
          {profile.birth_time && ` · ${formatTime(profile.birth_time, locale)}`} · {profile.birth_place}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-6">
        {/* Straight to their readings, opened for them (lib/readings/person-link.ts). */}
        <div className="flex flex-wrap gap-x-5">
          <Link
            href={href(personHref("/transits", profile.id))}
            className={linkClass}
            aria-label={copy.openTransits(name)}
          >
            {copy.transits}
          </Link>
          <Link href={href(personHref("/chart", profile.id))} className={linkClass} aria-label={copy.openChart(name)}>
            {copy.chart}
          </Link>
        </div>
        <div className="flex flex-wrap gap-x-5">
          {/* One way to change a person: name and birth details together. */}
          <Button
            variant="link"
            tone="muted"
            size="sm"
            aria-label={profile.is_self ? copy.editMine : copy.editPerson(name)}
            aria-haspopup="dialog"
            // Not while a delete runs: the person may be about to go.
            disabled={Boolean(busy)}
            onClick={onEdit}
          >
            {copy.edit}
          </Button>
          <Button
            variant="link"
            tone="danger"
            size="sm"
            aria-label={profile.is_self ? copy.deleteMine : copy.deletePerson(name)}
            isLoading={busy === profile.id}
            onClick={onDelete}
          >
            {copy.delete}
          </Button>
        </div>
      </div>
    </Card>
  );
}

/** "Add a person" or "Add your details", which opens the add dialog. */
function AddButton({ label, disabled, onClick }: { label: string; disabled: boolean; onClick: () => void }) {
  return (
    <Button variant="ghost" aria-haspopup="dialog" disabled={disabled} onClick={onClick}>
      <span aria-hidden="true">+</span>
      {label}
    </Button>
  );
}
