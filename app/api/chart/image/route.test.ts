import { describe, expect, it, vi } from "vitest";
import { CHART_IMAGE_SIZE } from "@/lib/chart-image";
import { POST } from "./route";

// The shared limit is tested in app/api/error-format.test.ts; here every call goes through.
vi.mock("@/lib/calculation-limit", () => ({ calculationLimit: async () => null, chartImageLimit: async () => null }));

function post(body: unknown) {
  return POST(
    new Request("http://localhost/api/chart/image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    })
  );
}

const valid = {
  birthDate: "1990-03-25",
  birthPlace: "Berlin, Germany",
  birthTime: "03:30",
  lat: 52.52,
  lon: 13.405,
};

/** Width and height from a PNG's IHDR chunk. */
async function pngSize(res: Response) {
  const bytes = new DataView(await res.arrayBuffer());
  expect(bytes.getUint32(0)).toBe(0x89504e47);
  return { width: bytes.getUint32(16), height: bytes.getUint32(20) };
}

describe("POST /api/chart/image", () => {
  it.each([
    ["English, with a name and settings", { ...valid, name: "Ana", language: "en", houseSystem: "whole-sign" }],
    ["Spanish, without a birth time", { ...valid, birthTime: undefined, language: "es" }],
  ])(
    "draws a 9:16 PNG (%s), kept out of shared caches",
    async (_, body) => {
      const res = await post(body);
      expect(res.status).toBe(200);
      expect(res.headers.get("Content-Type")).toBe("image/png");
      expect(res.headers.get("Cache-Control")).toBe("private, no-store");
      expect(await pngSize(res)).toEqual(CHART_IMAGE_SIZE);
    },
    30_000
  );

  it("rejects invalid birth details as /api/chart does", async () => {
    expect((await post("not json")).status).toBe(400);
    const res = await post({ ...valid, birthDate: "1990-02-30" });
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ field: "birthDate" });
  });

  it.each([
    ["an unknown language", { language: "fr" }],
    ["an unknown house system", { houseSystem: "topocentric" }],
    ["a name that isn't text", { name: 42 }],
    ["a name over 80 characters", { name: "a".repeat(81) }],
  ])("rejects %s", async (_, extra) => {
    expect((await post({ ...valid, ...extra })).status).toBe(400);
  });
});
