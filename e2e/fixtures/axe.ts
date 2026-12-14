import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, type TestInfo } from "@playwright/test";

const BLOCKING_IMPACTS = new Set(["serious", "critical"]);

/** Runs axe on the current page and fails on serious or critical violations, attaching them to the report. */
export async function expectNoSeriousViolations(page: Page, testInfo: TestInfo, label: string) {
  // The Next.js dev tools overlay only exists in development.
  const results = await new AxeBuilder({ page }).exclude("nextjs-portal").analyze();
  const blocking = results.violations.filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ""));
  if (blocking.length > 0) {
    await testInfo.attach(`axe-${label}.json`, {
      body: JSON.stringify(blocking, null, 2),
      contentType: "application/json",
    });
  }
  const summary = blocking.map(
    ({ id, impact, help, nodes }) =>
      `${impact} ${id}: ${help}\n${nodes.map((node) => `  ${node.target.join(" ")}`).join("\n")}`
  );
  expect(summary, `axe on ${label}`).toEqual([]);
}
