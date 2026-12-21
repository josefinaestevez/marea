/**
 * What the feedback form offers (#76), without Zod: the form imports these, and the request schema in
 * lib/schemas.ts checks against them on the server.
 */
export const FEEDBACK_TYPES = ["bug", "idea", "general"] as const;
export type FeedbackType = (typeof FEEDBACK_TYPES)[number];
export const MIN_FEEDBACK_LENGTH = 3;
export const MAX_FEEDBACK_LENGTH = 1000;

/**
 * A hidden trap field (#445): people never see or reach it, so a message that fills it comes from a bot. The server
 * then answers as if it had sent the message, and sends nothing. The name is one autofill and password managers
 * don't recognise (not website, url or homepage), so they never fill it for a person.
 */
export const FEEDBACK_TRAP_FIELD = "feedback_extra";
