import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  config: { value: null as { url: string; publishableKey: string } | null },
  getUser: vi.fn(),
  maybeSingle: vi.fn(),
  eq: vi.fn(),
  from: vi.fn(),
  createServerClient: vi.fn(),
}));

vi.mock("./config", () => ({
  get supabaseConfig() {
    return mocks.config.value;
  },
}));
vi.mock("@supabase/ssr", () => ({ createServerClient: mocks.createServerClient }));

import { feedbackSender } from "./feedback-sender";

const confirmed = { id: "user-1", email: "ada@example.com", email_confirmed_at: "2026-12-01T00:00:00Z" };

function request({ origin = "https://marea.example", cookie = "sb-ref-auth-token=abc; lang=es" } = {}) {
  const headers: Record<string, string> = { Cookie: cookie };
  if (origin) headers.Origin = origin;
  return new NextRequest("https://marea.example/api/feedback", { method: "POST", headers });
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.config.value = { url: "https://ref.supabase.co", publishableKey: "sb_publishable_test" };
  const query = { select: () => query, eq: mocks.eq, maybeSingle: mocks.maybeSingle };
  mocks.eq.mockReturnValue(query);
  mocks.from.mockReturnValue(query);
  mocks.createServerClient.mockReturnValue({ auth: { getUser: mocks.getUser }, from: mocks.from });
  mocks.getUser.mockResolvedValue({ data: { user: confirmed }, error: null });
  mocks.maybeSingle.mockResolvedValue({ data: { name: "Ada\r\nLovelace " }, error: null });
});

describe("feedbackSender", () => {
  it("returns the account's email and the name on the reader's own chart", async () => {
    expect(await feedbackSender(request())).toEqual({
      sender: { email: "ada@example.com", name: "Ada Lovelace" },
      refreshed: [],
    });
    expect(mocks.from).toHaveBeenCalledWith("marea_profiles");
    expect(mocks.eq).toHaveBeenCalledWith("user_id", "user-1");
    expect(mocks.eq).toHaveBeenCalledWith("is_self", true);
  });

  it("returns the email alone without an own chart, or when reading it fails", async () => {
    mocks.maybeSingle.mockResolvedValueOnce({ data: null, error: null });
    expect((await feedbackSender(request())).sender).toEqual({ email: "ada@example.com" });
    mocks.maybeSingle.mockRejectedValueOnce(new Error("offline"));
    expect((await feedbackSender(request())).sender).toEqual({ email: "ada@example.com" });
  });

  it("passes on the cookies of a refreshed session", async () => {
    const cookie = { name: "sb-ref-auth-token", value: "new", options: { path: "/" } };
    mocks.createServerClient.mockImplementation((_url, _key, { cookies }) => ({
      auth: {
        getUser: async () => {
          cookies.setAll([cookie]);
          return { data: { user: confirmed }, error: null };
        },
      },
      from: mocks.from,
    }));
    expect((await feedbackSender(request())).refreshed).toEqual([cookie]);
  });

  it.each([
    ["Supabase isn't configured", () => (mocks.config.value = null), request()],
    ["there's no session cookie", () => {}, request({ cookie: "lang=es" })],
    ["the request comes from another site", () => {}, request({ origin: "https://evil.example" })],
  ])("treats the reader as a guest, without asking Supabase, when %s", async (_case, setUp, req) => {
    setUp();
    expect(await feedbackSender(req)).toEqual({ sender: null, refreshed: [] });
    expect(mocks.createServerClient).not.toHaveBeenCalled();
  });

  it.each([
    ["signed out", async () => ({ data: { user: null }, error: null })],
    ["unconfirmed", async () => ({ data: { user: { ...confirmed, email_confirmed_at: null } }, error: null })],
    [
      "unreachable",
      async () => {
        throw new Error("offline");
      },
    ],
  ])("treats a session that is %s as a guest", async (_case, getUser) => {
    mocks.getUser.mockImplementation(getUser);
    expect((await feedbackSender(request())).sender).toBeNull();
  });
});
