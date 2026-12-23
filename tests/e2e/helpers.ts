import type { Page } from "@playwright/test";

// A phone number by shape: 10 or more digits, optionally split by spaces or hyphens (not by line breaks).
export const PHONE_LIKE = /\d(?:[ \u00a0-]?\d){9,}/;

// Collect console errors and uncaught page errors for a test.
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

// Report a capable device so the scene choice does not depend on the test machine.
export async function asCapableDevice(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 8 });
    Object.defineProperty(navigator, "deviceMemory", { get: () => 8 });
  });
}

