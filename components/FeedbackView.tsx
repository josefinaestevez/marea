"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Button, TextField, inputVariants } from "@josefinaestevez/ui";
import { useLanguage } from "@/components/LanguageProvider";
import SiteHeader from "@/components/SiteHeader";
import { feedbackCopy } from "@/lib/feedback-copy";
import { FEEDBACK_TYPES, MAX_FEEDBACK_LENGTH, MIN_FEEDBACK_LENGTH, type FeedbackType } from "@/lib/feedback";

type Status = "idle" | "sending" | "success" | "error";

export default function FeedbackView() {
  const { language, href } = useLanguage();
  const copy = feedbackCopy[language];
  const [type, setType] = useState<FeedbackType>("general");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  // Shown once Send is pressed with too short a message: the button stays enabled, so it says what's missing (#307).
  const [messageError, setMessageError] = useState(false);
  const successHeading = useRef<HTMLHeadingElement>(null);
  const messageInput = useRef<HTMLTextAreaElement>(null);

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
    setStatus("sending");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, message, email: email.trim() || undefined }),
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
            <h1 ref={successHeading} tabIndex={-1} className="font-display text-2xl text-accent focus:outline-none">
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
            <h1 className="text-center font-display text-3xl text-text">{copy.title}</h1>
            <p className="mt-3 text-center text-text-secondary">{copy.intro}</p>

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

              <div>
                <label htmlFor="feedback-message" className="mb-2 block text-sm text-text-secondary">
                  {copy.message}
                </label>
                <textarea
                  ref={messageInput}
                  id="feedback-message"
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
                  aria-invalid={messageError || undefined}
                  aria-describedby="feedback-message-hint"
                  rows={5}
                  maxLength={MAX_FEEDBACK_LENGTH}
                  required
                  className={inputVariants({ className: "min-h-11 resize-y rounded-xl p-4 leading-relaxed" })}
                />
                {/* Sized like the TextField hints, such as the email one below (#314). */}
                {messageError ? (
                  <p id="feedback-message-hint" role="alert" className="mt-1.5 font-text text-sm text-danger">
                    {copy.messageError}
                  </p>
                ) : (
                  <p id="feedback-message-hint" className="mt-1.5 font-text text-xs text-text-muted">
                    {copy.messageHint}
                  </p>
                )}
              </div>

              <TextField
                id="feedback-email"
                type="email"
                label={copy.email}
                hint={copy.emailHint}
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />

              {status === "error" && (
                <p role="alert" className="text-sm text-danger">
                  {copy.error}
                </p>
              )}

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
