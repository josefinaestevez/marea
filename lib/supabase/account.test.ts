import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ACCOUNT_API, deleteAccount } from "./account";

const signOut = vi.hoisted(() => vi.fn());
vi.mock("./browser", () => ({ createAuthBrowserClient: () => ({ auth: { signOut } }) }));

const fetchMock = vi.fn();
beforeEach(() => {
  signOut.mockReset().mockResolvedValue({ error: null });
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

it("asks the server to delete the account, then signs out locally", async () => {
  fetchMock.mockResolvedValue(Response.json({ ok: true }));
  expect(await deleteAccount()).toBe(true);
  expect(fetchMock).toHaveBeenCalledWith(ACCOUNT_API, { method: "DELETE", credentials: "same-origin" });
  expect(signOut).toHaveBeenCalledWith({ scope: "local" });
});

it("still answers true when the local sign-out fails, since the account is gone", async () => {
  fetchMock.mockResolvedValue(Response.json({ ok: true }));
  signOut.mockRejectedValue(new Error("storage"));
  expect(await deleteAccount()).toBe(true);
});

it.each([401, 403, 429, 500, 503])("answers false when the server answers %s, and stays signed in", async (status) => {
  fetchMock.mockResolvedValue(Response.json({ error: "x" }, { status }));
  expect(await deleteAccount()).toBe(false);
  expect(signOut).not.toHaveBeenCalled();
});

it("answers false when the request fails", async () => {
  fetchMock.mockRejectedValue(new TypeError("offline"));
  expect(await deleteAccount()).toBe(false);
  expect(signOut).not.toHaveBeenCalled();
});
