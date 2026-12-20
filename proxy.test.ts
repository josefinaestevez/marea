import { AuthApiError, AuthRetryableFetchError, AuthSessionMissingError } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  config: { value: null as { url: string; publishableKey: string } | null },
  createServerClient: vi.fn(),
  getUser: vi.fn(),
}));

vi.mock("@/lib/supabase/config", () => ({
  get supabaseConfig() {
    return mocks.config.value;
  },
}));
vi.mock("@supabase/ssr", () => ({ createServerClient: mocks.createServerClient }));

import { proxy } from "./proxy";

function request(path: string, init: { method?: string; cookie?: string } = {}) {
  return new NextRequest(`https://marea.example${path}`, {
    method: init.method ?? "GET",
    headers: init.cookie ? { Cookie: init.cookie } : {},
  });
}

const signedIn = { data: { user: { id: "u", email_confirmed_at: "2026-01-01T00:00:00Z" } }, error: null };
const signedOut = { data: { user: null }, error: new AuthSessionMissingError() };

describe("proxy: private pages", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.config.value = { url: "https://marea-project.example", publishableKey: "sb_publishable_test" };
    mocks.createServerClient.mockImplementation(() => ({ auth: { getUser: mocks.getUser } }));
  });

  it.each(["/journal", "/journal/abc?page=2", "/account"])(
    "sends a signed-out visitor of %s to sign in, returning there",
    async (path) => {
      mocks.getUser.mockResolvedValue(signedOut);
      const response = await proxy(request(path));
      expect(response.status).toBe(307);
      const location = new URL(response.headers.get("location")!);
      expect(location.origin).toBe("https://marea.example");
      expect(location.pathname).toBe("/sign-in");
      expect(location.searchParams.get("next")).toBe(path);
      expect(response.headers.get("cache-control")).toBe("private, no-store");
    }
  );

  it("sends a visitor whose session Auth refuses to sign in, and keeps the cookies the refresh cleared", async () => {
    mocks.createServerClient.mockImplementation((_url, _key, { cookies }) => ({
      auth: {
        async getUser() {
          cookies.setAll([{ name: "sb-test-auth-token", value: "", options: { path: "/", maxAge: 0 } }], {});
          return { data: { user: null }, error: new AuthApiError("refresh token revoked", 400, undefined) };
        },
      },
    }));
    const response = await proxy(request("/journal", { cookie: "sb-test-auth-token=stale" }));
    expect(response.status).toBe(307);
    expect(response.cookies.get("sb-test-auth-token")?.value).toBe("");
  });

  it("serves the page to a signed-in reader, with the refreshed session and its policy", async () => {
    mocks.createServerClient.mockImplementation((_url, _key, { cookies }) => ({
      auth: {
        async getUser() {
          cookies.setAll([{ name: "sb-test-auth-token", value: "fresh", options: { path: "/" } }], {
            "Cache-Control": "private, no-cache, no-store, must-revalidate, max-age=0",
          });
          return signedIn;
        },
      },
    }));
    const response = await proxy(request("/journal"));
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(response.cookies.get("sb-test-auth-token")?.value).toBe("fresh");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("content-security-policy")).toContain("nonce-");
  });

  it.each([
    ["Auth is unreachable", new AuthRetryableFetchError("offline", 0)],
    ["Auth is down", new AuthApiError("unavailable", 503, undefined)],
    ["Auth is rate limiting", new AuthApiError("slow down", 429, undefined)],
  ])("lets the page decide when %s", async (_case, error) => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error });
    const response = await proxy(request("/journal"));
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("shows a failed sign-in that returned to a private page on the sign-in page, not in its return path", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    const response = await proxy(request("/account?auth_error=1&tab=x"));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "https://marea.example/sign-in?next=%2Faccount%3Ftab%3Dx&auth_error=1"
    );
  });

  // Only if "Confirm email" is ever turned off: Supabase then gives such an account a session (#189).
  it("sends an account whose email isn't confirmed to sign in", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "u", email_confirmed_at: null } }, error: null });
    const response = await proxy(request("/journal"));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://marea.example/sign-in?next=%2Fjournal");
  });

  it("lets the page decide when Auth doesn't answer in time", async () => {
    vi.useFakeTimers();
    try {
      mocks.getUser.mockReturnValue(new Promise(() => {}));
      const pending = proxy(request("/journal"));
      await vi.advanceTimersByTimeAsync(3000);
      const response = await pending;
      expect(response.headers.get("location")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("guards a percent-encoded private address too", async () => {
    mocks.getUser.mockResolvedValue(signedOut);
    const response = await proxy(request("/journa%6C"));
    expect(new URL(response.headers.get("location")!).searchParams.get("next")).toBe("/journal");
  });

  it("lets the page render with the refreshed session", async () => {
    mocks.createServerClient.mockImplementation((_url, _key, { cookies }) => ({
      auth: {
        async getUser() {
          cookies.setAll([{ name: "sb-test-auth-token", value: "fresh", options: { path: "/" } }], {});
          return signedIn;
        },
      },
    }));
    const response = await proxy(request("/account", { cookie: "sb-test-auth-token=stale; other=1" }));
    expect(response.headers.get("x-middleware-request-cookie")).toContain("sb-test-auth-token=fresh");
  });

  it("lets the page decide when the Auth client throws", async () => {
    mocks.getUser.mockRejectedValue(new Error("network"));
    const response = await proxy(request("/account"));
    expect(response.headers.get("location")).toBeNull();
  });

  it("does not ask Supabase about public pages, other methods, or without the Supabase settings", async () => {
    await proxy(request("/transits"));
    await proxy(request("/journal", { method: "POST" }));
    mocks.config.value = null;
    const unconfigured = await proxy(request("/journal"));
    expect(unconfigured.headers.get("location")).toBeNull();
    expect(mocks.createServerClient).not.toHaveBeenCalled();
  });

  it("sends /es/journal to /journal first, keeping one address for both languages", async () => {
    const response = await proxy(request("/es/journal?page=2"));
    expect(response.status).toBe(307);
    expect(
      new URL(response.headers.get("location")!).pathname + new URL(response.headers.get("location")!).search
    ).toBe("/journal?page=2");
    expect(mocks.createServerClient).not.toHaveBeenCalled();
  });
});

describe("proxy: sign-in page", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.config.value = { url: "https://marea-project.example", publishableKey: "sb_publishable_test" };
    mocks.createServerClient.mockImplementation(() => ({ auth: { getUser: mocks.getUser } }));
  });

  it("sends a signed-in reader on to next", async () => {
    mocks.getUser.mockResolvedValue(signedIn);
    const response = await proxy(request("/sign-in?next=%2Fjournal%2Fabc%3Fpage%3D2"));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://marea.example/journal/abc?page=2");
  });

  it.each(["", "?next=%2F%2Fevil.com", "?next=https%3A%2F%2Fevil.com", "?next=%2Fsign-in"])(
    "sends a signed-in reader home for %j",
    async (query) => {
      mocks.getUser.mockResolvedValue(signedIn);
      const response = await proxy(request(`/sign-in${query}`));
      expect(response.headers.get("location")).toBe("https://marea.example/");
    }
  );

  it("shows the form to a signed-out visitor, or when Auth can't answer", async () => {
    mocks.getUser.mockResolvedValueOnce(signedOut);
    mocks.getUser.mockResolvedValueOnce({ data: { user: null }, error: new AuthApiError("down", 503, undefined) });
    for (const response of [await proxy(request("/sign-in?next=/journal")), await proxy(request("/sign-in"))]) {
      expect(response.headers.get("location")).toBeNull();
      expect(response.headers.get("cache-control")).toBe("private, no-store");
    }
  });
});

describe("proxy: the language cookie's name before the rename (#224)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.config.value = null;
  });

  it("keeps the language saved under the old name, and moves it to the new one", async () => {
    const response = await proxy(request("/chart", { cookie: "phase-language=es" }));
    expect(response.status).toBe(307);
    expect(new URL(response.headers.get("location")!).pathname).toBe("/es/chart");
    expect(response.cookies.get("marea-language")).toMatchObject({ value: "es", path: "/", httpOnly: true });
    expect(response.cookies.get("phase-language")).toMatchObject({ value: "", maxAge: 0, path: "/" });
  });

  it("prefers the new name when both are set, and clears the old one", async () => {
    const response = await proxy(request("/glossary", { cookie: "marea-language=en; phase-language=es" }));
    expect(response.headers.get("location")).toBeNull();
    expect(response.cookies.get("marea-language")).toBeUndefined();
    expect(response.cookies.get("phase-language")).toMatchObject({ value: "", maxAge: 0 });
  });

  it("leaves a visitor without the old cookie alone", async () => {
    const response = await proxy(request("/glossary", { cookie: "marea-language=en" }));
    expect(response.cookies.getAll()).toEqual([]);
  });
});
