import { describe, expect, it } from "vitest";
import { personHref, requestedPerson, withoutPerson } from "@/lib/readings/person-link";

const ID = "0b7f1c2e-4a5d-4e6f-8a9b-0c1d2e3f4a5b";

describe("person links", () => {
  it("round-trips a saved person's id", () => {
    const href = personHref("/chart", ID);
    expect(href).toBe(`/chart?person=${ID}`);
    expect(requestedPerson(href.slice(href.indexOf("?")))).toBe(ID);
  });

  it.each(["", "?person=", "?person=abc", "?person=../x", "?other=1"])("asks for no one with %j", (search) => {
    expect(requestedPerson(search)).toBeUndefined();
  });

  it("drops only the person from the query", () => {
    expect(withoutPerson(`?person=${ID}&utm=x`)).toBe("?utm=x");
    expect(withoutPerson(`?person=${ID}`)).toBe("");
  });
});
