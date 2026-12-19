import { describe, expect, it } from "vitest";
import { nextToTurnExact } from "@/lib/transits/next-exact";
import type { Transit, TransitTiming } from "@/types";

const now = new Date("2026-12-19T12:00:00Z");

function transit(id: string, timing?: Partial<TransitTiming>): Transit {
  return {
    id,
    timing: timing && { motion: "applying", retrograde: false, ...timing },
  } as Transit;
}

describe("nextToTurnExact", () => {
  it("picks the applying transit whose exact pass comes soonest", () => {
    const transits = [
      transit("later", { exact: "2026-12-24T00:00:00Z" }),
      transit("sooner", { exact: "2026-12-21T08:00:00Z" }),
      transit("latest", { exact: "2027-01-10T00:00:00Z" }),
    ];
    expect(nextToTurnExact(transits, now)?.id).toBe("sooner");
  });

  it("skips separating transits, passes already gone, and transits without timing", () => {
    const transits = [
      transit("separating", { motion: "separating", exact: "2026-12-20T00:00:00Z" }),
      transit("past", { exact: "2026-12-18T00:00:00Z" }),
      transit("never exact", {}),
      transit("old reading"),
      transit("ahead", { exact: "2026-12-30T00:00:00Z" }),
    ];
    expect(nextToTurnExact(transits, now)?.id).toBe("ahead");
  });

  it("is undefined when nothing is on its way to exact", () => {
    expect(nextToTurnExact([transit("past", { exact: "2026-12-01T00:00:00Z" })], now)).toBeUndefined();
    expect(nextToTurnExact([], now)).toBeUndefined();
  });
});
