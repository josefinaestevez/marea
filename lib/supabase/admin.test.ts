import { afterEach, expect, it, vi } from "vitest";

const config = vi.hoisted(() => ({ value: null as { url: string; publishableKey: string } | null }));
vi.mock("./config", () => ({
  get supabaseConfig() {
    return config.value;
  },
}));

import { createAdminClient, isAccountDeletionConfigured } from "./admin";

afterEach(() => {
  vi.unstubAllEnvs();
  config.value = null;
});

it("needs the Supabase settings and a secret key", () => {
  vi.stubEnv("SUPABASE_SECRET_KEY", "sb_secret_abc");
  expect(isAccountDeletionConfigured()).toBe(false);
  expect(createAdminClient()).toBeNull();

  config.value = { url: "https://ref.supabase.co", publishableKey: "sb_publishable_x" };
  expect(isAccountDeletionConfigured()).toBe(true);
  expect(createAdminClient()).not.toBeNull();
});

it.each(["", "sb_publishable_abc", "eyJhbGciOiJIUzI1NiJ9.legacy.jwt"])("refuses %j as the secret key", (key) => {
  config.value = { url: "https://ref.supabase.co", publishableKey: "sb_publishable_x" };
  vi.stubEnv("SUPABASE_SECRET_KEY", key);
  expect(isAccountDeletionConfigured()).toBe(false);
  expect(createAdminClient()).toBeNull();
});
