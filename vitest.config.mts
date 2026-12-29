import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    // Node can't resolve next/server from the installed package, and vi.mock("@supabase/ssr") doesn't reach it otherwise.
    server: { deps: { inline: ["@josefinaestevez/auth"] } },
    exclude: [...configDefaults.exclude, "e2e/**"],
    coverage: {
      provider: "v8",
      include: ["lib/**", "app/api/**"],
      reporter: ["text", "text-summary", "json-summary"],
      reportsDirectory: "coverage",
      reportOnFailure: true,
      thresholds: {
        // lib/ lines were at 91.84% after #246 (88.08% when this was added in #30); 90 leaves headroom. Raise it over time.
        "lib/**": { lines: 90 },
      },
    },
  },
});
