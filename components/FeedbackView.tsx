"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Alert, Button, TextAreaField, TextField } from "@josefinaestevez/ui";
import { useLanguage } from "@/components/LanguageProvider";
import { useAuthUser } from "@/components/useAuthUser";
import SiteHeader from "@/components/SiteHeader";
import { feedbackCopy } from "@/lib/feedback-copy";
import {
  FEEDBACK_TRAP_FIELD,
  FEEDBACK_TYPES,
  MAX_FEEDBACK_LENGTH,
  MIN_FEEDBACK_LENGTH,
  type FeedbackType,
} from "@/lib/feedback";

type Status = "idle" | "sending" | "success" | "error";

export default function FeedbackView() {
  const { language, href } = useLanguage();
  const copy = feedbackCopy[language];
  const [type, setType] = useState<FeedbackType>("general");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  // The hidden trap field (#445): only a bot fills it.
  const [trap, setTrap] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  // Shown once Send is pressed with too short a message: the button stays enabled, so it says what's missing (#307).
  const [messageError, setMessageError] = useState(false);
  const [emailError, setEmailError] = useState(false);
  const successHeading = useRef<HTMLHeadingElement>(null);
  const messageInput = useRef<HTMLTextAreaElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  // Signed in, replies go to the account's address, so there's nothing to ask (#442). undefined while checking.
  const user = useAuthUser();
  const accountEmail = user?.email;

  // The form, with the button just pressed, gives way to the thanks: focus follows.
  useEffect(() => {
    if (status === "success") successHeading.current?.focus();
  }, [status]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (message.trim().length < MIN_FEEDBACK_LENGTH) {
      setMessageError(true);
      messageInput.current?.focus();
      return;
    }
    // A guest's email is required, so every message can be answered (#443). While the session is still loading
    // (user undefined), the reader holds a session cookie, so the server takes the address from the session.
    if (user === null && !email.trim()) {
      setEmailError(true);
      emailInput.current?.focus();
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The server takes a signed-in reader's address from the session; this one is a fallback should that fail.
        body: JSON.stringify({
          type,
          message,
          email: accountEmail ?? (user === null ? email.trim() || undefined : undefined),
          [FEEDBACK_TRAP_FIELD]: trap || undefined,
        }),
      });
      setStatus(res.ok ? "success" : "error");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="flex-1">
      <SiteHeader active={null} />
      <main className="mx-auto max-w-lg px-4 py-12">
        {status === "success" ? (
          <div className="space-y-4 text-center">
            <h1 ref={successHeading} tabIndex={-1} className="font-display text-2xl text-accent outline-hidden">
              {copy.successTitle}
            </h1>
            <p role="status" className="text-sm text-text-secondary">
              {copy.successMessage}
            </p>
            <Link
              href={href("/")}
              className="inline-flex min-h-11 items-center text-sm text-text-secondary underline hover:text-text"
            >
              {copy.back}
            </Link>
          </div>
        ) : (
          <>
            <h1 className="font-display text-3xl text-text">{copy.title}</h1>
            <p className="mt-3 text-text-secondary">{copy.intro}</p>

            <form onSubmit={submit} className="mt-8 space-y-6">
              <fieldset>
                <legend className="mb-2 text-sm text-text-secondary">{copy.type}</legend>
                <div className="flex flex-wrap gap-2">
                  {FEEDBACK_TYPES.map((value) => (
                    <label
                      key={value}
                      className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-5 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
                        type === value
                          ? "border-accent/50 bg-accent/10 text-accent"
                          : "border-accent/20 text-text-secondary hover:text-text"
                      }`}
                    >
                      <input
                        type="radio"
                        name="feedback-type"
                        value={value}
                        checked={type === value}
                        onChange={() => setType(value)}
                        className="sr-only"
                      />
                      {copy.types[value]}
                    </label>
                  ))}
                </div>
              </fieldset>

              <TextAreaField
                ref={messageInput}
                id="feedback-message"
                label={copy.message}
                value={message}
                onChange={(event) => {
                  setMessage(event.target.value);
                  setMessageError(false);
                }}
                onInvalid={(event) => {
                  // An empty message: show the same error as a too short one, not the browser's bubble.
                  event.preventDefault();
                  setMessageError(true);
                  event.currentTarget.focus();
                }}
                // In an alert, so the error is announced when it appears, as before. It replaces the hint.
                error={messageError ? <span role="alert">{copy.messageError}</span> : undefined}
                hint={messageError ? undefined : copy.messageHint}
                rows={5}
                maxLength={MAX_FEEDBACK_LENGTH}
                required
                textareaClassName="resize-y"
              />

              {accountEmail ? (
                <p className="text-sm text-text-secondary">{copy.replyTo(accountEmail)}</p>
              ) : user === null ? (
                <TextField
                  ref={emailInput}
                  id="feedback-email"
                  type="email"
                  label={copy.email}
                  autoComplete="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setEmailError(false);
                  }}
                  onInvalid={(event) => {
                    // Empty: our own error, like the message's, not the browser's bubble. A malformed address keeps
                    // the browser's, which says what's wrong with it.
                    if (!event.currentTarget.validity.valueMissing) return;
                    event.preventDefault();
                    setEmailError(true);
                    // Both missing: show both, focus the first.
                    if (message.trim().length < MIN_FEEDBACK_LENGTH) {
                      setMessageError(true);
                      messageInput.current?.focus();
                    } else {
                      event.currentTarget.focus();
                    }
                  }}
                  error={emailError ? <span role="alert">{copy.emailError}</span> : undefined}
                  hint={emailError ? undefined : copy.emailHint}
                  required
                />
              ) : null}

              {/* The trap (#445): off screen rather than display:none, which some bots skip; out of the tab order and
                  hidden from screen readers, so people never reach it. */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                <input
                  type="text"
                  name={FEEDBACK_TRAP_FIELD}
                  tabIndex={-1}
                  autoComplete="off"
                  value={trap}
                  onChange={(event) => setTrap(event.target.value)}
                />
              </div>

              {status === "error" && <Alert appearance="inline">{copy.error}</Alert>}

              <Button type="submit" isLoading={status === "sending"}>
                {status === "sending" ? copy.sending : copy.submit}
              </Button>
            </form>
          </>
        )}
      </main>
    </div>
  );
}
