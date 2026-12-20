import { describe, expect, it } from "vitest";
import { GLOSSARY_TERMS } from "./glossary";
import { glossaryData, readingData, websiteData } from "./structured-data";

describe("structured data", () => {
  it("describes the site", () => {
    expect(websiteData("es", "https://marea.example")).toMatchObject({
      "@type": "WebSite",
      url: "https://marea.example/es",
      inLanguage: "es",
      sameAs: ["https://www.instagram.com/marea.astrology/"],
    });
  });

  it.each([
    ["en", "https://marea.example/", "https://marea.example/glossary"],
    ["es", "https://marea.example/es", "https://marea.example/es/glossary"],
  ] as const)("gives the %s pages their own address", (language, home, glossary) => {
    expect(websiteData(language, "https://marea.example")).toMatchObject({ url: home, inLanguage: language });
    const data = glossaryData(language, "https://marea.example");
    expect(data).toMatchObject({ url: glossary, inLanguage: language });
    for (const term of data.hasDefinedTerm) expect(term.url.startsWith(`${glossary}#`)).toBe(true);
  });

  it.each(["en", "es"] as const)("lists every glossary term with its own link (%s)", (language) => {
    const terms = glossaryData(language, "https://marea.example").hasDefinedTerm;
    expect(terms).toHaveLength(GLOSSARY_TERMS.length);
    expect(new Set(terms.map((term) => term.url)).size).toBe(terms.length);
    for (const term of terms) {
      expect(term.url).toMatch(/^https:\/\/marea\.example\/(es\/)?glossary#\S+$/);
      expect(term.name && term.description).toBeTruthy();
    }
  });

  it.each([
    ["en", "chart", "https://marea.example/chart"],
    ["es", "solarReturn", "https://marea.example/es/solar-return"],
    ["en", "transits", "https://marea.example/transits"],
    ["es", "synastry", "https://marea.example/es/synastry"],
  ] as const)("describes the %s %s page as a free web app", (language, page, url) => {
    expect(readingData(page, language, "https://marea.example")).toMatchObject({
      "@type": "WebApplication",
      url,
      inLanguage: language,
      operatingSystem: "Any",
      offers: { "@type": "Offer", price: "0" },
    });
  });
});
