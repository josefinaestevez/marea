import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ACCOUNT_API, deleteAccount } from "./account";

const signOut = vi.hoisted(() => vi.fn());
vi.mock("./browser", () => ({ loadAuthBrowserClient: async () => ({ auth: { signOut } }) }));

const fetchMock = vi.fn();
beforeEach(() => {
  signOut.mockReset().mockResolvedValue({ error: null });
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

it("asks the server to delete the account, then signs out locally", async () => {
  fetchMock.mockResolvedValue(Response.json({ ok: true }));
  expect(await deleteAccount()).toBe("deleted");
  expect(fetchMock).toHaveBeenCalledWith(ACCOUNT_API, { method: "DELETE", credentials: "same-origin" });
  expect(signOut).toHaveBeenCalledWith({ scope: "local" });
});

it("still answers true when the local sign-out fails, since the account is gone", async () => {
  fetchMock.mockResolvedValue(Response.json({ ok: true }));
  signOut.mockRejectedValue(new Error("storage"));
  expect(await deleteAccount()).toBe("deleted");
});

it("answers signedOut when the server found no session", async () => {
  fetchMock.mockResolvedValue(Response.json({ error: "x" }, { status: 401 }));
  expect(await deleteAccount()).toBe("signedOut");
  expect(signOut).not.toHaveBeenCalled();
});

it.each([403, 429, 500, 503])("answers failed when the server answers %s, and stays signed in", async (status) => {
  fetchMock.mockResolvedValue(Response.json({ error: "x" }, { status }));
  expect(await deleteAccount()).toBe("failed");
  expect(signOut).not.toHaveBeenCalled();
});

it("answers failed when the request fails", async () => {
  fetchMock.mockRejectedValue(new TypeError("offline"));
  expect(await deleteAccount()).toBe("failed");
  expect(signOut).not.toHaveBeenCalled();
});
