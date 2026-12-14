import { config } from "zod/mini";

/**
 * Zod, set up for this app: `import * as z from "@/lib/zod"`, never from "zod" or "zod/mini" (ESLint enforces it).
 *
 * It is Zod Mini (#242), the same library with a function-based API (`z.optional(schema)`,
 * `z.string().check(z.maxLength(n))`). The schemas in `lib/journal.ts`, `lib/profiles.ts` and `lib/geocode.ts` run
 * in the browser, where the full build cost the reading pages about 90 KB gzipped; Mini costs them about 28 KB.
 * The server uses the same build, so there is one API to learn.
 *
 * Zod checks whether it may compile parsers with `new Function` when it builds an object schema. The policy forbids
 * eval in the browser (lib/security-headers.ts), so the check shows up as a CSP violation on every page. Its
 * interpreted parsers are fast enough here. Every schema module imports this one, so the setting is in place before
 * any schema is built.
 */
config({ jitless: true });

// Re-exported name by name, not as one `z` object, so the bundler keeps only the parts a module uses.
export * from "zod/mini";
