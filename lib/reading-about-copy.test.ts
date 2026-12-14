import { describe, expect, it } from "vitest";
import { GLOSSARY } from "./glossary";
import { pageCopy } from "./page-copy";
import { readingAboutCopy } from "./reading-about-copy";
import { READING_PAGES, type ReadingPage } from "./structured-data";

const pages = Object.keys(READING_PAGES) as ReadingPage[];

describe("reading pages' search copy", () => {
  it.each(["en", "es"] as const)("gives each reading page its own title and description (%s)", (language) => {
    const { meta, siteDescription } = pageCopy[language];
    const descriptions = pages.map((page) => meta[page].description);
    expect(new Set(descriptions).size).toBe(pages.length);
    expect(descriptions).not.toContain(siteDescription);
    for (const description of descriptions) expect(description.length).toBeLessThanOrEqual(160);
    expect(new Set(pages.map((page) => meta[page].title)).size).toBe(pages.length);
  });

  it.each(pages)("says what the %s reading is in both languages, linking real glossary terms", (page) => {
    const [en, es] = [readingAboutCopy.en[page], readingAboutCopy.es[page]];
    expect(es.paragraphs).toHaveLength(en.paragraphs.length);
    for (const { paragraphs } of [en, es]) {
      for (const segment of paragraphs.flat()) {
        if (typeof segment !== "string") expect(GLOSSARY[segment.term]).toBeDefined();
      }
    }
    // The same terms are linked in both languages.
    const terms = (copy: typeof en) => copy.paragraphs.flat().flatMap((s) => (typeof s === "string" ? [] : [s.term]));
    expect(terms(es)).toEqual(terms(en));
  });
});
