import type { Resend } from "resend";
import type { FeedbackRequest } from "@/lib/schemas";

import { APP_NAME } from "@/lib/brand";
const TYPE_LABELS: Record<FeedbackRequest["type"], string> = {
  bug: "Bug Report",
  idea: "New Idea",
  general: "General Feedback",
};

/** Resend's test sender, which only delivers to the Resend account's own address. */
export const RESEND_TEST_SENDER = "onboarding@resend.dev";

const REPLY_TO_PATTERN = /^[^\s@<>()]+@[^\s@<>()]+\.[A-Za-z]{2,}$/;

/** Conservative check so Resend's strict reply_to validation never rejects the send. */
export function isSafeReplyTo(email: string): boolean {
  return /^[\x21-\x7e]+$/.test(email) && REPLY_TO_PATTERN.test(email);
}

/**
 * Sends feedback, retrying once without replyTo if Resend rejects the address. `fromAddress` must be on a domain
 * verified in Resend; the test sender only reaches the Resend account's own inbox.
 */
export async function sendFeedbackEmail(
  emails: Pick<Resend["emails"], "send">,
  to: string,
  { type, message, email }: FeedbackRequest,
  fromAddress: string = RESEND_TEST_SENDER
): Promise<void> {
  const payload = {
    from: `${APP_NAME} Feedback <${fromAddress}>`,
    to,
    subject: `[${APP_NAME}] ${TYPE_LABELS[type]}`,
    text: [`Type: ${TYPE_LABELS[type]}`, `From: ${email ?? "anonymous"}`, "", message].join("\n"),
  };
  const replyTo = email && isSafeReplyTo(email) ? email : undefined;

  let { error } = await emails.send({ ...payload, replyTo });
  if (error?.name === "validation_error" && replyTo) {
    ({ error } = await emails.send(payload));
  }
  if (error) throw new Error(error.message);
}
