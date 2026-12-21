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

/** What the email says: the form's type and message, and who sent it. */
export type FeedbackEmail = Pick<FeedbackRequest, "type" | "message"> & {
  email?: string;
  /** The name on a signed-in reader's own chart, if they added one. */
  name?: string;
  /** Whether the email is a signed-in account's own (confirmed), rather than one a guest typed (#442). */
  signedIn?: boolean;
};

/** The sender, as lines of the email: the name on its own line, so it can't pass for another address. */
function senderLines({ email, name, signedIn }: FeedbackEmail): string[] {
  if (!email) return ["From: anonymous"];
  return [`From: ${email} (${signedIn ? "signed in" : "guest"})`, ...(name ? [`Name: ${name}`] : [])];
}

/**
 * Sends feedback, retrying once without replyTo if Resend rejects the address. `fromAddress` must be on a domain
 * verified in Resend; the test sender only reaches the Resend account's own inbox.
 */
export async function sendFeedbackEmail(
  emails: Pick<Resend["emails"], "send">,
  to: string,
  feedback: FeedbackEmail,
  fromAddress: string = RESEND_TEST_SENDER
): Promise<void> {
  const { type, message, email } = feedback;
  const payload = {
    from: `${APP_NAME} Feedback <${fromAddress}>`,
    to,
    subject: `[${APP_NAME}] ${TYPE_LABELS[type]}`,
    text: [`Type: ${TYPE_LABELS[type]}`, ...senderLines(feedback), "", message].join("\n"),
  };
  const replyTo = email && isSafeReplyTo(email) ? email : undefined;

  let { error } = await emails.send({ ...payload, replyTo });
  if (error?.name === "validation_error" && replyTo) {
    ({ error } = await emails.send(payload));
  }
  if (error) throw new Error(error.message);
}
