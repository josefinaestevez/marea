import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  deleteMyData,
  deleteProfile,
  insertProfile,
  listProfiles,
  saveSolarReturnPlace,
  updateProfile,
} from "./profiles";
import { fakeClient } from "./test-client";

const create = vi.hoisted(() => vi.fn());
vi.mock("./browser", () => ({ loadAuthBrowserClient: async () => create() }));

const answerWith = (...answers: Parameters<typeof fakeClient>) => {
  const fake = fakeClient(...answers);
  create.mockReturnValue(fake.client);
  return fake;
};
const signal = new AbortController().signal;
const fields = { name: "Ana", birth_date: "1990-01-01", birth_time: null, birth_place: "Lima", lat: 0, lon: 0 };

beforeEach(() => create.mockReset());

describe("insertProfile", () => {
  it("returns the new id", async () => {
    answerWith({ data: { id: "p" } });
    expect(await insertProfile("u", fields, false)).toEqual({ id: "p" });
  });

  it.each([
    ["23505", false, "duplicate"],
    ["23505", true, "selfExists"],
    ["PH001", false, "full"],
    ["500", false, "failed"],
  ] as const)("answers %s (own: %s) with %s", async (code, isSelf, outcome) => {
    answerWith({ error: { code } });
    expect(await insertProfile("u", fields, isSelf)).toBe(outcome);
  });
});

it("lists, updates and deletes", async () => {
  answerWith({ data: [] });
  expect(await listProfiles("u", signal)).toEqual([]);
  answerWith({ error: {} });
  expect(await listProfiles("u", signal)).toBe("error");
  answerWith({ data: [{ id: "p" }] });
  expect(await updateProfile("u", "p", fields)).toBe("saved");
  answerWith({ data: [] });
  expect(await updateProfile("u", "p", fields)).toBe("gone");
  answerWith({});
  expect(await deleteProfile("u", "p")).toBe(true);
  answerWith({ error: {} });
  expect(await deleteMyData()).toBe(false);
});

it("reports a dropped connection as a failure", async () => {
  const offline = () => answerWith(new Error("offline"));
  offline();
  expect(await listProfiles("u", signal)).toBe("error");
  offline();
  expect(await insertProfile("u", fields, false)).toBe("failed");
  offline();
  expect(await updateProfile("u", "p", fields)).toBe("failed");
  offline();
  expect(await deleteProfile("u", "p")).toBe(false);
  offline();
  expect(await deleteMyData()).toBe(false);
});

it("does nothing without Supabase configured", async () => {
  create.mockReturnValue(null);
  expect(await listProfiles("u", signal)).toBe("error");
  expect(await insertProfile("u", fields, false)).toBe("failed");
  expect(await updateProfile("u", "p", fields)).toBe("failed");
  expect(await deleteProfile("u", "p")).toBe(false);
  expect(await deleteMyData()).toBe(false);
});

describe("saveSolarReturnPlace", () => {
  const place = { displayName: "Lima, Peru", lat: -12.05, lon: -77.04, extra: "dropped" };

  it("keeps only the place's name and coordinates, on the owner's row", async () => {
    const fake = answerWith({ data: [{ id: "p" }] });
    expect(await saveSolarReturnPlace("u", "p", place)).toBe(true);
    expect(fake.calls).toContainEqual([
      "update",
      { solar_return_place: { displayName: "Lima, Peru", lat: -12.05, lon: -77.04 } },
    ]);
    expect(fake.calls).toContainEqual(["eq", "id", "p"]);
    expect(fake.calls).toContainEqual(["eq", "user_id", "u"]);
  });

  it("clears it back to the birthplace with null", async () => {
    const fake = answerWith({ data: [{ id: "p" }] });
    expect(await saveSolarReturnPlace("u", "p", null)).toBe(true);
    expect(fake.calls).toContainEqual(["update", { solar_return_place: null }]);
  });

  it("fails when the person is gone, the write fails, the connection drops or Supabase is off", async () => {
    answerWith({ data: [] });
    expect(await saveSolarReturnPlace("u", "p", null)).toBe(false);
    answerWith({ error: {} });
    expect(await saveSolarReturnPlace("u", "p", null)).toBe(false);
    answerWith(new Error("offline"));
    expect(await saveSolarReturnPlace("u", "p", null)).toBe(false);
    create.mockReturnValue(null);
    expect(await saveSolarReturnPlace("u", "p", null)).toBe(false);
  });
});
