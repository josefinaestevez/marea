import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const createBrowserClient = vi.hoisted(() => vi.fn());
vi.mock("@supabase/ssr", () => ({ createBrowserClient }));

const URL_ = "https://abcdefghij.supabase.co";

async function loadModule({ configured = true } = {}) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", configured ? URL_ : "");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  return import("./browser");
}

beforeEach(() => {
  createBrowserClient.mockReset().mockImplementation(() => ({ id: Symbol("client") }));
  vi.stubGlobal("window", { location: new URL("https://example.com/chart") });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("loadAuthBrowserClient", () => {
  it("is null without Supabase, and loads nothing", async () => {
    const { loadAuthBrowserClient } = await loadModule({ configured: false });
    expect(await loadAuthBrowserClient()).toBeNull();
    expect(createBrowserClient).not.toHaveBeenCalled();
  });

  it("creates the client once, with the session finishing in the server callback", async () => {
    const { loadAuthBrowserClient } = await loadModule();
    const [first, second] = await Promise.all([loadAuthBrowserClient(), loadAuthBrowserClient()]);
    expect(first).not.toBeNull();
    expect(second).toBe(first);
    expect(await loadAuthBrowserClient()).toBe(first);
    expect(createBrowserClient).toHaveBeenCalledTimes(1);
    expect(createBrowserClient).toHaveBeenCalledWith(URL_, "sb_publishable_test", {
      auth: { detectSessionInUrl: false },
      cookieOptions: { secure: true },
    });
  });

  it("is null when the download fails, and tries again next time", async () => {
    vi.doMock("@supabase/ssr", () => {
      throw new Error("chunk failed to load");
    });
    const { loadAuthBrowserClient } = await loadModule();
    expect(await loadAuthBrowserClient()).toBeNull();
    vi.doMock("@supabase/ssr", () => ({ createBrowserClient }));
    expect(await loadAuthBrowserClient()).not.toBeNull();
  });

  it("is null when the client can't be created, and tries again next time", async () => {
    const { loadAuthBrowserClient } = await loadModule();
    createBrowserClient.mockImplementationOnce(() => {
      throw new Error("bad URL");
    });
    expect(await loadAuthBrowserClient()).toBeNull();
    expect(await loadAuthBrowserClient()).not.toBeNull();
  });
});

describe("whenAuthBrowserClientLoads", () => {
  it("waits for something else to load the client, without loading it", async () => {
    const { loadAuthBrowserClient, whenAuthBrowserClientLoads } = await loadModule();
    const listener = vi.fn();
    whenAuthBrowserClientLoads(listener);
    await Promise.resolve();
    expect(createBrowserClient).not.toHaveBeenCalled();
    expect(listener).not.toHaveBeenCalled();

    const client = await loadAuthBrowserClient();
    expect(listener).toHaveBeenCalledExactlyOnceWith(client);
  });

  it("answers at once when the client is already loaded", async () => {
    const { loadAuthBrowserClient, whenAuthBrowserClientLoads } = await loadModule();
    const client = await loadAuthBrowserClient();
    const listener = vi.fn();
    whenAuthBrowserClientLoads(listener);
    expect(listener).toHaveBeenCalledExactlyOnceWith(client);
  });

  it("tells every listener, even after one throws", async () => {
    const { loadAuthBrowserClient, whenAuthBrowserClientLoads } = await loadModule();
    const listener = vi.fn();
    whenAuthBrowserClientLoads(() => {
      throw new Error("listener failed");
    });
    whenAuthBrowserClientLoads(listener);
    const client = await loadAuthBrowserClient();
    expect(client).not.toBeNull();
    expect(listener).toHaveBeenCalledExactlyOnceWith(client);
  });

  it("can be cancelled", async () => {
    const { loadAuthBrowserClient, whenAuthBrowserClientLoads } = await loadModule();
    const listener = vi.fn();
    whenAuthBrowserClientLoads(listener)();
    await loadAuthBrowserClient();
    expect(listener).not.toHaveBeenCalled();
  });
});

describe("hasAuthSessionCookie", async () => {
  const { hasAuthSessionCookie } = await import("./browser");

  it.each([
    "sb-abcdefghij-auth-token=base64-abc",
    "lang=es; sb-abcdefghij-auth-token.0=base64-abc; sb-abcdefghij-auth-token.1=def",
    "sb-abcdefghij-auth-token.12=x",
  ])("finds the session in %s", (cookies) => {
    expect(hasAuthSessionCookie(cookies, URL_)).toBe(true);
  });

  it.each([
    "",
    "lang=es",
    // The PKCE verifier Google and Apple sign-in leave behind is not a session.
    "sb-abcdefghij-auth-token-code-verifier=abc",
    "sb-otherproject-auth-token=abc",
    "sb-abcdefghij-auth-token.x=abc",
  ])("finds no session in %j", (cookies) => {
    expect(hasAuthSessionCookie(cookies, URL_)).toBe(false);
  });

  it("names the cookie after the project, also for the local Supabase", () => {
    expect(hasAuthSessionCookie("sb-127-auth-token=abc", "http://127.0.0.1:54321")).toBe(true);
  });
});
