import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // lib/zod.ts picks Zod Mini (#242) and sets it up for the Content-Security-Policy.
    ignores: ["lib/zod.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: ["zod", "zod/mini"].map((name) => ({
            name,
            message: "Import * as z from @/lib/zod: Zod Mini, set up for the CSP.",
          })),
          patterns: [{ group: ["zod/*"], message: "Import * as z from @/lib/zod: Zod Mini, set up for the CSP." }],
        },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
