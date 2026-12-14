/**
 * Zod for this app: `import * as z from "@/lib/zod"`, never from "zod" or "zod/mini" (ESLint enforces it).
 *
 * It is Zod Mini (#242), the same library with a function-based API (`z.optional(schema)`,
 * `z.string().check(z.maxLength(n))`). The schemas in `lib/journal.ts`, `lib/profiles.ts` and `lib/geocode.ts` run
 * in the browser, where the full build cost the reading pages about 90 KB gzipped; Mini costs them about 28 KB.
 * The server uses the same build, so there is one API to learn.
 *
 * Mini also suits the Content-Security-Policy, which forbids eval in the browser (lib/security-headers.ts): it never
 * compiles parsers with `new Function`, so it needs no `jitless` setting, unlike the full build's object schemas.
 *
 * Names are re-exported one by one, so the bundler keeps only the parts a module uses. Mini's own `z` object would
 * bring all of it back, so ESLint forbids `import { z } from "@/lib/zod"`.
 */
export * from "zod/mini";
