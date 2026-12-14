import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // lib/zod.ts picks Zod Mini (#242) and re-exports it name by name.
    ignores: ["lib/zod.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [{ name: "zod", message: "Import * as z from @/lib/zod (Zod Mini)." }],
          patterns: [{ group: ["zod/*"], message: "Import * as z from @/lib/zod (Zod Mini)." }],
        },
      ],
      // importNames would also reject `import * as z`, so the z object is caught by syntax instead.
      "no-restricted-syntax": [
        "error",
        {
          selector: "ImportDeclaration[source.value='@/lib/zod'] > ImportSpecifier[imported.name='z']",
          message: "Import * as z from @/lib/zod: the z object brings all of Zod Mini into the bundle.",
        },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
