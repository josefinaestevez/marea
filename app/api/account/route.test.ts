import { AuthApiError, AuthSessionMissingError } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  config: { value: null as { url: string; publishableKey: string } | null },
  getUser: vi.fn(),
  deleteUser: vi.fn(),
  createServerClient: vi.fn(),
  createClient: vi.fn(),
}));

vi.mock("@/lib/supabase/config", () => ({
  get supabaseConfig() {
    return mocks.config.value;
  },
}));
vi.mock("@supabase/ssr", () => ({ createServerClient: mocks.createServerClient }));
vi.mock("@supabase/supabase-js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@supabase/supabase-js")>()),
  createClient: mocks.createClient,
}));

import { DELETE } from "./route";

const SECRET = "sb_secret_test-key";
const confirmed = { id: "user-1", email: "ada@example.com", email_confirmed_at: "2026-12-01T00:00:00Z" };
let ip = 0;

function request({
  origin = "https://phase.example",
  cookie = "sb-ref-auth-token=abc; sb-ref-auth-token.1=def; lang=es",
} = {}) {
  const headers: Record<string, string> = { "x-real-ip": `10.20.0.${++ip}`, Cookie: cookie };
  if (origin) headers.Origin = origin;
  return new NextRequest("https://phase.example/api/account", { method: "DELETE", headers });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("SUPABASE_SECRET_KEY", SECRET);
  mocks.config.value = { url: "https://ref.supabase.co", publishableKey: "sb_publishable_test" };
  mocks.createServerClient.mockReturnValue({ auth: { getUser: mocks.getUser } });
  mocks.createClient.mockReturnValue({ auth: { admin: { deleteUser: mocks.deleteUser } } });
  mocks.getUser.mockResolvedValue({ data: { user: confirmed }, error: null });
  mocks.deleteUser.mockResolvedValue({ data: {}, error: null });
});

afterEach(() => vi.unstubAllEnvs());

describe("DELETE /api/account", () => {
  it("deletes the signed-in user with the secret key and clears the session cookies", async () => {
    const res = await DELETE(request());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(mocks.createClient).toHaveBeenCalledWith("https://ref.supabase.co", SECRET, expect.anything());
    expect(mocks.deleteUser).toHaveBeenCalledWith("user-1");
    // Every piece of the session cookie is cleared; other cookies are left alone.
    const cleared = res.cookies.getAll().map(({ name, value }) => [name, value]);
    expect(cleared).toEqual([
      ["sb-ref-auth-token", ""],
      ["sb-ref-auth-token.1", ""],
    ]);
  });

  it("also clears a PKCE verifier left by an unfinished sign-in", async () => {
    const res = await DELETE(request({ cookie: "sb-ref-auth-token=abc; sb-ref-auth-token-code-verifier=v" }));
    expect(res.cookies.getAll().map(({ name }) => name)).toEqual([
      "sb-ref-auth-token",
      "sb-ref-auth-token-code-verifier",
    ]);
  });

  it("keeps a session refreshed while checking it when the account stays", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.createServerClient.mockImplementation((_url, _key, { cookies }) => ({
      auth: {
        getUser: async () => {
          cookies.setAll([{ name: "sb-ref-auth-token", value: "refreshed", options: { path: "/" } }], {});
          return { data: { user: confirmed }, error: null };
        },
      },
    }));
    mocks.deleteUser.mockResolvedValue({ data: null, error: new AuthApiError("db", 500, "unexpected_failure") });
    const res = await DELETE(request());
    expect(res.status).toBe(500);
    expect(res.cookies.get("sb-ref-auth-token")?.value).toBe("refreshed");
  });

  it("reads the session from the request's cookies with the publishable key", async () => {
    await DELETE(request());
    const [url, key, options] = mocks.createServerClient.mock.calls[0];
    expect([url, key]).toEqual(["https://ref.supabase.co", "sb_publishable_test"]);
    expect(options.cookies.getAll().map(({ name }: { name: string }) => name)).toContain("sb-ref-auth-token");
  });

  it.each([
    ["no Origin", { origin: "" }],
    ["another site's Origin", { origin: "https://evil.example" }],
  ])("refuses a request with %s (403), deleting nothing", async (_case, options) => {
    const res = await DELETE(request(options));
    expect(res.status).toBe(403);
    expect(mocks.getUser).not.toHaveBeenCalled();
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });

  it.each([
    ["no session", { data: { user: null }, error: new AuthSessionMissingError() }],
    ["a revoked session", { data: { user: null }, error: new AuthApiError("gone", 403, "session_not_found") }],
    ["an unconfirmed email", { data: { user: { ...confirmed, email_confirmed_at: null } }, error: null }],
  ])("answers 401 for %s", async (_case, answer) => {
    mocks.getUser.mockResolvedValue(answer);
    const res = await DELETE(request());
    expect(res.status).toBe(401);
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });

  it("answers 503 when Supabase Auth can't say who is signed in", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: new AuthApiError("down", 502, "unexpected") });
    expect((await DELETE(request())).status).toBe(503);
    mocks.getUser.mockRejectedValue(new TypeError("fetch failed"));
    expect((await DELETE(request())).status).toBe(503);
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });

  it.each([
    ["no secret key", () => vi.stubEnv("SUPABASE_SECRET_KEY", "")],
    ["a key that isn't a secret key", () => vi.stubEnv("SUPABASE_SECRET_KEY", "sb_publishable_oops")],
    ["no Supabase settings", () => (mocks.config.value = null)],
  ])("answers 503 with %s", async (_case, setUp) => {
    setUp();
    const res = await DELETE(request());
    expect(res.status).toBe(503);
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });

  it("answers 500 when the Admin API fails, keeping the session cookies", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.deleteUser.mockResolvedValueOnce({ data: null, error: new AuthApiError("db", 500, "unexpected_failure") });
    let res = await DELETE(request());
    expect(res.status).toBe(500);
    expect(res.cookies.getAll()).toEqual([]);
    mocks.deleteUser.mockRejectedValueOnce(new TypeError("fetch failed"));
    res = await DELETE(request());
    expect(res.status).toBe(500);
  });

  it("answers 429 once a client is over its limit", async () => {
    const headers = { "x-real-ip": "192.0.2.70", Origin: "https://phase.example" };
    let res: Response | undefined;
    for (let i = 0; i < 6; i++) {
      res = await DELETE(new NextRequest("https://phase.example/api/account", { method: "DELETE", headers }));
    }
    expect(res!.status).toBe(429);
    expect(res!.headers.get("Retry-After")).toBeTruthy();
  });
});
