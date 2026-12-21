import * as z from "@/lib/zod";
import { FEEDBACK_TRAP_FIELD, FEEDBACK_TYPES, MAX_FEEDBACK_LENGTH, MIN_FEEDBACK_LENGTH } from "@/lib/feedback";

/** What the feedback form posts (#76). */
export const feedbackRequestSchema = z.object({
  type: z.enum(FEEDBACK_TYPES),
  message: z.string().check(z.trim(), z.minLength(MIN_FEEDBACK_LENGTH), z.maxLength(MAX_FEEDBACK_LENGTH)),
  // No format check: the browser's type="email" already validates, and z.email()
  // rejects addresses it accepts (me@localhost, josé@example.com). CR/LF are
  // stripped because the value ends up in email headers and body. Guests must give
  // one (#443); the route checks that, since a signed-in reader's comes from the account.
  email: z.optional(
    z.pipe(
      z.string().check(z.maxLength(254)),
      z.transform((value) => value.replace(/[\r\n]+/g, " ").trim() || undefined)
    )
  ),
  // The hidden trap field (#445): any value means a bot. Any string is accepted, so bots aren't told it failed.
  [FEEDBACK_TRAP_FIELD]: z.optional(z.string()),
});

export type FeedbackRequest = z.infer<typeof feedbackRequestSchema>;
