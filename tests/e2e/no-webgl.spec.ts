import { expect, test } from "@playwright/test";
import { asCapableDevice, watchErrors } from "./helpers";

test("without WebGL the still lens stays, the page reads in full and nothing errors", async ({ page }) => {
  const errors = watchErrors(page);
  await asCapableDevice(page);
  await page.goto("./");
  await page.waitForTimeout(2000);
  await expect(page.locator("[data-hero-mode=poster]")).toBeAttached();
  await expect(page.locator("canvas")).toHaveCount(0);
  expect(await page.locator("[data-hero-mode=poster] img").evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  await expect(page.locator("h1")).toHaveText("Ashwin Lakshminarasimhan");
  for (const id of ["research", "experience", "projects", "contact"]) await expect(page.locator(`#${id}`)).toBeAttached();
  expect(errors).toEqual([]);
});
