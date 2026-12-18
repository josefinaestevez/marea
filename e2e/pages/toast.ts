import type { Page } from "@playwright/test";

/** The confirmation toast's message (#356), in either language; filter by `text`, which matches part of it. */
export function toast(page: Page, text?: string | RegExp) {
  const message = page.getByRole("region", { name: /^(Notifications|Avisos)$/ }).locator("p");
  return text === undefined ? message : message.filter({ hasText: text });
}
