/**
 * What the feedback form offers (#76), without Zod: the form imports these, and the request schema in
 * lib/schemas.ts checks against them on the server.
 */
export const FEEDBACK_TYPES = ["bug", "idea", "general"] as const;
export type FeedbackType = (typeof FEEDBACK_TYPES)[number];
export const MIN_FEEDBACK_LENGTH = 3;
export const MAX_FEEDBACK_LENGTH = 1000;
