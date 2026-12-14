import { z } from "@/lib/zod";

/** What /api/geocode answers. */
export const geocodeResponseSchema = z.array(
  z.object({
    placeId: z.number(),
    displayName: z.string(),
    lat: z.number(),
    lon: z.number(),
  })
);

/** What the feedback form posts (#76). */
export const FEEDBACK_TYPES = ["bug", "idea", "general"] as const;
export const MAX_FEEDBACK_LENGTH = 1000;

export const feedbackRequestSchema = z.object({
  type: z.enum(FEEDBACK_TYPES),
  message: z.string().trim().min(3).max(MAX_FEEDBACK_LENGTH),
  // No format check: the browser's type="email" already validates, and z.email()
  // rejects addresses it accepts (me@localhost, josé@example.com). CR/LF are
  // stripped because the value ends up in email headers and body.
  email: z
    .string()
    .max(254)
    .transform((value) => value.replace(/[\r\n]+/g, " ").trim() || undefined)
    .optional(),
});

export type FeedbackRequest = z.infer<typeof feedbackRequestSchema>;
