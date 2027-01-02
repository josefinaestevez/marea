/**
 * Every route under app/api answers errors in the same JSON shape: a non-2xx status and `{ error }`,
 * plus `field` when the birth details are rejected (with `birthDateError` for out-of-range dates and
 * `birthPlaceError` for a place with no timezone); see validationErrorBody in lib/validation.ts. The
 * synastry route takes two people's details and also names whose were rejected (`person`).
 * A new route fails the inventory test until its errors are covered here.
 */
import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TransitInputField } from "@/types";

const failures = vi.hoisted(() => ({ transits: false, chart: false }));
vi.mock("@/lib/transits", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/transits")>();
  return {
    fetchTransits: (...args: Parameters<typeof actual.fetchTransits>) => {
      if (failures.transits) throw new Error("transit failure");
      return actual.fetchTransits(...args);
    },
  };
});
vi.mock("@josefinaestevez/astrology", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@josefinaestevez/astrology")>();
  const failing = <A extends unknown[], R>(calculate: (...args: A) => R) => {
    return (...args: A) => {
      if (failures.chart) throw new Error("chart failure");
      return calculate(...args);
    };
  };
  return {
    ...actual,
    computeNatalChart: failing(actual.computeNatalChart),
    computeSolarReturn: failing(actual.computeSolarReturn),
    computeSynastry: failing(actual.computeSynastry),
  };
});

const API_ROUTES = [
  "account",
  "birth-details",
  "chart",
  "chart/image",
  "feedback",
  "geocode",
  "solar-return",
  "synastry",
  "transits",
] as const;
type ApiRoute = (typeof API_ROUTES)[number];

const ERROR_KEYS = new Set(["error", "field", "birthDateError", "birthPlaceError", "person"]);
const FIELDS: TransitInputField[] = ["birthDate", "birthTime", "birthPlace"];

/** Asserts the agreed error format and returns the parsed body. */
async function expectApiError(res: Response, status: number, field?: TransitInputField) {
  expect(res.status).toBe(status);
  expect(res.headers.get("Content-Type")).toContain("application/json");
  const body = await res.json();
  expect(Object.keys(body).filter((key) => !ERROR_KEYS.has(key))).toEqual([]);
  expect(body.error).toEqual(expect.stringMatching(/\S/));
  if (field) expect(body.field).toBe(field);
  if (body.field !== undefined) expect(FIELDS).toContain(body.field);
  if (body.person !== undefined) expect(["a", "b"]).toContain(body.person);
  if (body.birthDateError !== undefined) {
    expect(body.field).toBe("birthDate");
    expect(["future", "tooEarly"]).toContain(body.birthDateError);
  }
  return body;
}

const valid = {
  birthDate: "1990-06-15",
  birthPlace: "Buenos Aires, Argentina",
  birthTime: "14:30",
  lat: -34.6,
  lon: -58.4,
};

/** Bodies every birth-details route must reject, with the field to highlight. */
const INVALID_BIRTH_DETAILS: [string, unknown, TransitInputField | undefined][] = [
  ["malformed JSON", "{", undefined],
  ["a non-object body", 42, undefined],
  ["a missing birth date", { birthPlace: "Paris" }, "birthDate"],
  ["a missing birth place", { birthDate: "1990-06-15" }, "birthPlace"],
  ["an impossible date", { ...valid, birthDate: "1990-02-30" }, "birthDate"],
  ["a future date", { ...valid, birthDate: "2999-01-01" }, "birthDate"],
  ["a date before 1800", { ...valid, birthDate: "1799-12-31" }, "birthDate"],
  ["a bad time", { ...valid, birthTime: "25:00" }, "birthTime"],
  ["a latitude without longitude", { ...valid, lon: undefined }, "birthPlace"],
  ["an out-of-range latitude", { ...valid, lat: 95 }, "birthPlace"],
  ["an out-of-range longitude", { ...valid, lon: 181 }, "birthPlace"],
];

type PostRoute = Exclude<ApiRoute, "geocode" | "account">;
const routeModules: Record<PostRoute, () => Promise<{ POST: (req: NextRequest) => Promise<Response> }>> = {
  "birth-details": () => import("./birth-details/route"),
  chart: () => import("./chart/route"),
  "chart/image": () => import("./chart/image/route"),
  "solar-return": () => import("./solar-return/route"),
  feedback: () => import("./feedback/route"),
  synastry: () => import("./synastry/route"),
  transits: () => import("./transits/route"),
};

let ip = 0;
async function post(route: PostRoute, body: unknown, headers: Record<string, string> = {}) {
  const { POST } = await routeModules[route]();
  return POST(
    new NextRequest(`http://localhost/api/${route}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-real-ip": `10.9.0.${++ip}`, ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    })
  );
}

beforeEach(() => {
  failures.transits = false;
  failures.chart = false;
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("covers every route under app/api", () => {
  const dir = fileURLToPath(new URL(".", import.meta.url));
  const routes = readdirSync(dir, { recursive: true, encoding: "utf8" })
    .map((file) => file.split(path.sep).join("/"))
    .filter((file) => /(^|\/)route\.(ts|tsx|js|mjs)$/.test(file))
    .map((file) => file.replace(/\/?route\.(ts|tsx|js|mjs)$/, ""))
    .sort();
  expect(routes).toEqual([...API_ROUTES].sort());
});

describe.each(["birth-details", "chart", "chart/image", "solar-return", "transits"] as const)(
  "POST /api/%s validation errors",
  (route) => {
    it.each(INVALID_BIRTH_DETAILS)("rejects %s with 400", async (_case, body, field) => {
      const res = await post(route, body);
      const json = await expectApiError(res, 400, field);
      if (!field) expect(json.field).toBeUndefined();
    });

    it("localizes the date-range message and names the range error", async () => {
      const json = await expectApiError(
        await post(route, { ...valid, birthDate: "2999-01-01", language: "es" }),
        400,
        "birthDate"
      );
      expect(json.birthDateError).toBe("future");
      expect(json.error).toMatch(/fecha de nacimiento/);
    });
  }
);

describe.each(["synastry"] as const)("POST /api/%s validation errors", (route) => {
  it.each(INVALID_BIRTH_DETAILS)("rejects %s for either person with 400", async (_case, details, field) => {
    if (typeof details !== "object") {
      const json = await expectApiError(await post(route, details), 400);
      expect(json.field).toBeUndefined();
      return;
    }
    for (const person of ["a", "b"] as const) {
      const body = { a: valid, b: valid, [person]: details };
      const json = await expectApiError(await post(route, body), 400, field);
      expect(json.person).toBe(person);
    }
  });

  it("localizes the date-range message and names the range error", async () => {
    const body = { a: valid, b: { ...valid, birthDate: "2999-01-01" }, language: "es" };
    const json = await expectApiError(await post(route, body), 400, "birthDate");
    expect(json).toMatchObject({ birthDateError: "future", person: "b" });
    expect(json.error).toMatch(/fecha de nacimiento/);
  });
});

describe("POST /api/synastry", () => {
  it("answers a calculation failure with 500", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    failures.chart = true;
    await expectApiError(await post("synastry", { a: valid, b: valid }), 500);
  });
});

describe("POST /api/transits", () => {
  it("answers a calculation failure with 500", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    failures.transits = true;
    await expectApiError(await post("transits", valid), 500);
  });
});

describe("POST /api/chart", () => {
  it("answers a calculation failure with 500", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    failures.chart = true;
    await expectApiError(await post("chart", valid), 500);
  });
});

describe("POST /api/chart/image", () => {
  it("has its own, lower limit, and answers 429 with Retry-After once a client is over it", async () => {
    const headers = { "x-real-ip": "192.0.2.91" };
    for (let i = 0; i < 10; i++) expect((await post("chart/image", valid, headers)).status).toBe(200);
    const res = await post("chart/image", valid, headers);
    await expectApiError(res, 429);
    expect(Number(res.headers.get("Retry-After"))).toBeGreaterThan(0);
    // The calculations themselves are unaffected.
    expect((await post("chart", valid, headers)).status).toBe(200);
  }, 60_000);

  it("answers a calculation failure with 500", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    failures.chart = true;
    await expectApiError(await post("chart/image", valid), 500);
  });
});

describe("the calculation routes", () => {
  it("share one per-client limit, and answer 429 with Retry-After once a client is over it", async () => {
    const headers = { "x-real-ip": "192.0.2.90" };
    for (let i = 0; i < 60; i++) expect((await post("birth-details", valid, headers)).status).toBe(200);
    for (const route of ["birth-details", "chart", "chart/image", "solar-return", "synastry", "transits"] as const) {
      const res = await post(route, route === "synastry" ? { a: valid, b: valid } : valid, headers);
      await expectApiError(res, 429);
      expect(Number(res.headers.get("Retry-After"))).toBeGreaterThan(0);
    }
    // Other clients are unaffected.
    expect((await post("chart", valid)).status).toBe(200);
  });
});

describe("POST /api/feedback", () => {
  const body = { type: "bug", message: "Something is off", email: "reader@example.com" };

  afterEach(() => vi.unstubAllEnvs());

  it.each([
    ["malformed JSON", "{"],
    ["an unknown type", { ...body, type: "praise" }],
    ["a too-short message", { ...body, message: "hi" }],
    ["a guest without an email", { type: "bug", message: "Something is off" }],
  ])("rejects %s with 400 and no field", async (_case, invalid) => {
    const json = await expectApiError(await post("feedback", invalid), 400);
    expect(json.field).toBeUndefined();
  });

  it("answers 503 when sending is not configured", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("FEEDBACK_TO_EMAIL", "");
    await expectApiError(await post("feedback", body), 503);
  });

  it("answers 429 with Retry-After once a client is over its limit", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const headers = { "x-real-ip": "192.0.2.60" };
    let res: Response | undefined;
    for (let i = 0; i < 6; i++) res = await post("feedback", body, headers);
    await expectApiError(res!, 429);
    expect(res!.headers.get("Retry-After")).toBeTruthy();
  });
});

describe("DELETE /api/account", () => {
  // Without a session cookie or Supabase settings; the happy path and Supabase failures are in account/route.test.ts.
  const remove = async (headers: Record<string, string>) => {
    const { DELETE } = await import("./account/route");
    return DELETE(new NextRequest("http://localhost/api/account", { method: "DELETE", headers }));
  };

  afterEach(() => vi.unstubAllEnvs());

  it("answers another site's request with 403", async () => {
    await expectApiError(await remove({ Origin: "https://evil.example", "x-real-ip": "192.0.2.80" }), 403);
  });

  it("answers 503 when accounts are not configured", async () => {
    vi.stubEnv("SUPABASE_SECRET_KEY", "");
    await expectApiError(await remove({ Origin: "http://localhost", "x-real-ip": "192.0.2.81" }), 503);
  });

  it("answers 429 with Retry-After once a client is over its limit", async () => {
    vi.stubEnv("SUPABASE_SECRET_KEY", "");
    const headers = { Origin: "http://localhost", "x-real-ip": "192.0.2.82" };
    let res: Response | undefined;
    for (let i = 0; i < 6; i++) res = await remove(headers);
    await expectApiError(res!, 429);
    expect(res!.headers.get("Retry-After")).toBeTruthy();
  });
});

describe("GET /api/geocode", () => {
  async function freshGeocode() {
    vi.resetModules();
    return (await import("./geocode/route")).GET;
  }
  const search = (q: string, ip: string) =>
    new NextRequest(`http://localhost/api/geocode?q=${encodeURIComponent(q)}`, {
      headers: { "x-real-ip": ip },
    });

  it("answers an upstream failure with 502", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("", { status: 503 }))
    );
    const GET = await freshGeocode();
    await expectApiError(await GET(search("Nowhere", "198.51.100.1")), 502);
  });

  it("answers 429 with Retry-After when the client is over its limit", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({}))
    );
    const GET = await freshGeocode();
    for (let i = 0; i < 40; i++) {
      expect((await GET(search(`Place ${i}`, "198.51.100.2"))).status).toBe(200);
    }
    const res = await GET(search("Place 40", "198.51.100.2"));
    await expectApiError(res, 429);
    expect(res.headers.get("Retry-After")).toBeTruthy();
  });
});
