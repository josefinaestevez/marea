import { defineConfig, devices } from "@playwright/test";

const port = 3100;
const baseURL = `http://127.0.0.1:${port}`;
// CI serves a production build (E2E_PRODUCTION=1 does locally): no route waits to compile, so the tests run in
// parallel, and every page carries the Content-Security-Policy production serves. Otherwise `next dev`.
const production = process.env.CI === "true" || process.env.E2E_PRODUCTION === "1";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.spec.ts",
  // Signed-in flows need the local Supabase: playwright.auth.config.ts (npm run test:e2e:auth).
  testIgnore: "signed-in/**",
  forbidOnly: Boolean(process.env.CI),
  // `next dev` compiles each route on first use: one worker shares one warmed server without competing to compile.
  workers: production ? 4 : 1,
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  // A production server has nothing to warm up.
  projects: production
    ? [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }]
    : [
        { name: "warmup", testMatch: "**/*.setup.ts" },
        { name: "chromium", use: { ...devices["Desktop Chrome"] }, dependencies: ["warmup"] },
      ],
  webServer: {
    command: production
      ? `npm run build && npm run start -- --hostname 127.0.0.1 --port ${port}`
      : `npm run dev -- --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: production ? 300_000 : 90_000,
    env: {
      NEXT_TELEMETRY_DISABLED: "1",
      // Every test calls from 127.0.0.1, so the calculation routes' per-client limit would trip (#247).
      CALCULATION_LIMIT_PER_MINUTE: "10000",
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
      NEXT_PUBLIC_KOFI_URL: "https://ko-fi.com/e2e-dummy",
    },
  },
});
