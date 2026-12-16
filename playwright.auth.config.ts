import { defineConfig, devices } from "@playwright/test";
import { localSupabaseIfRunning } from "./e2e/signed-in/local-supabase";

// Signed-in flows against the local Supabase (`npm run supabase:start`), on their own dev server
// so the guest suite (playwright.config.ts, port 3100) keeps running without Supabase.
const port = 3101;
const baseURL = `http://127.0.0.1:${port}`;
// Not required just to list tests (e.g. editor test discovery); globalSetup stops a run without it.
const supabase = localSupabaseIfRunning();
// As in playwright.config.ts: a production build in CI (or with E2E_PRODUCTION=1), with parallel workers.
const production = process.env.CI === "true" || process.env.E2E_PRODUCTION === "1";

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/signed-in/global-setup.ts",
  forbidOnly: Boolean(process.env.CI),
  // One test account per worker; `next dev` gets one worker, so routes don't compile while tests wait on them.
  workers: production ? 4 : 1,
  use: {
    baseURL,
    locale: "en-US",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    ...(production ? [] : [{ name: "warmup", testMatch: "warmup.setup.ts" }]),
    {
      name: "signed-in",
      testMatch: "signed-in/**/*.spec.ts",
      use: { ...devices["Desktop Chrome"] },
      dependencies: production ? [] : ["warmup"],
    },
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
      NEXT_PUBLIC_SUPABASE_URL: supabase?.url ?? "",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: supabase?.publishableKey ?? "",
      // The local stack's secret key, so the account page can delete accounts (app/api/account).
      SUPABASE_SECRET_KEY: supabase?.secretKey ?? "",
      NEXT_PUBLIC_KOFI_URL: "",
      // Shows "Continue with Apple"; its authorize request is stubbed (e2e/signed-in/apple-sign-in.spec.ts).
      NEXT_PUBLIC_APPLE_SIGN_IN: "1",
    },
  },
});
