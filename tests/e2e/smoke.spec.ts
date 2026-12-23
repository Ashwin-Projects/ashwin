import { expect, test, type Page } from "@playwright/test";
import { PHONE_LIKE, asCapableDevice, watchErrors } from "./helpers";

// The site as it is now: one fixed lens canvas behind the whole page (a still image without WebGL, with reduced
// motion and without JavaScript), seven chapters, and a "Read the full study" panel per study.

const HERO_LINKS = ["Research", "CV", "GitHub"];
const STUDIES = ["fisheye-distortion", "detector-misses", "rapid-wepdtof"];

// Software WebGL on a test machine can be slow to draw its first frames.
const frames = (page: Page) => page.evaluate(() => window.__heroFrames ?? 0);

// Wait until a smooth scroll has stopped (scroll position unchanged across two checks), then for fade-ins.
// Waits until the page has stopped scrolling: three readings in a row at the same place (a smooth scroll can
// pause for a frame or two when the machine is busy, so one repeated reading is not enough).
async function settled(page: Page) {
  let last = -1, same = 0;
  for (let i = 0; i < 60 && same < 3; i++) {
    const y = await page.evaluate(() => scrollY);
    same = y === last ? same + 1 : 0;
    last = y;
    await page.waitForTimeout(150);
  }
  await page.waitForTimeout(500);
}

test("loads without console errors and draws the lens", async ({ page }) => {
  const errors = watchErrors(page);
  await asCapableDevice(page);
  await page.goto("./");
  await expect(page.locator("[data-hero-mode=canvas]")).toBeAttached();
  await expect.poll(() => frames(page), { timeout: 30_000 }).toBeGreaterThan(5);
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  await page.waitForTimeout(1500);
  expect(errors).toEqual([]);
});

test("hero shows the name, role and three working links", async ({ page, request }) => {
  await page.goto("./");
  await expect(page.locator("h1")).toHaveText("Ashwin Lakshminarasimhan");
  await expect(page.getByTestId("hero")).toContainText("AI security and computer vision");
  const hero = page.getByRole("navigation", { name: "Hero" });
  for (const name of HERO_LINKS) await expect(hero.getByRole("link", { name })).toBeVisible();
  await expect(hero.getByRole("link", { name: "Research" })).toHaveAttribute("href", "#research");
  await expect(hero.getByRole("link", { name: "GitHub" })).toHaveAttribute("href", "https://github.com/Ashwin-Projects");
  const res = await request.get((await hero.getByRole("link", { name: "CV" }).getAttribute("href"))!);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("application/pdf");
});

test("menu links reach their chapters, and the CV opens", async ({ page, request }) => {
  await page.goto("./");
  const menu = page.getByRole("navigation", { name: "Sections" });
  for (const [name, id] of [["Research", "research"], ["Experience", "experience"], ["Projects", "projects"], ["Contact", "contact"]]) {
    await expect(menu.getByRole("link", { name })).toHaveAttribute("href", `#${id}`);
    await expect(page.locator(`#${id}`)).toHaveCount(1);
  }
  const cv = await menu.getByRole("link", { name: "CV" }).getAttribute("href");
  expect((await request.get(cv!)).status()).toBe(200);
});

test("every link works: in-page targets exist, files load, outside links are the approved ones", async ({ page, request }) => {
  await page.goto("./");
  const hrefs = await page.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href")!));
  expect(hrefs.length).toBeGreaterThan(20);
  for (const h of new Set(hrefs)) {
    if (h.startsWith("#")) {
      await expect(page.locator(`[id="${h.slice(1)}"]`), `target of ${h}`).toHaveCount(1);
    } else if (/^https?:\/\//.test(h)) {
      expect(h, "outside link").toMatch(/^https:\/\/(github\.com\/(Ashwin-Projects|Shaurr0)(\/|$)|www\.linkedin\.com\/in\/ashwin0024\/?$)/);
    } else if (h.startsWith("mailto:")) {
      expect(h).toMatch(/^mailto:[^@\s]+@[^@\s]+$/);
    } else {
      expect((await request.get(h)).status(), h).toBe(200);
    }
  }
  const srcs = await page.$$eval("img[src], source[srcset]", (els) => els.map((e) => e.getAttribute("src") ?? e.getAttribute("srcset")!));
  for (const s of new Set(srcs)) expect((await request.get(s)).status(), s).toBe(200);
});

test("page contains no phone number", async ({ page }) => {
  await page.goto("./");
  expect(await page.locator("body").innerText()).not.toMatch(PHONE_LIKE);
  const html = await page.content();
  expect(html).not.toMatch(/tel:\s*\+?\d/i);
  expect(html).not.toContain("+91");
});

test("each study has its headline, test condition, a visible limit and a full-study panel", async ({ page }) => {
  await page.goto("./");
  for (const h of ["772 people.", "65.6% to 5.9% recall.", "54.1% vs 18.6% recall."]) {
    await expect(page.locator("#research h3", { hasText: h })).toHaveCount(1);
  }
  const limits = page.locator("#research p", { hasText: /^Limit\./ });
  await expect(limits).toHaveCount(3);
  await expect(page.locator("details.study-more")).toHaveCount(3);
});

test("the full-study panel opens solid over the page, keeps limits visible, and closes with Close or Escape", async ({ page }) => {
  await page.goto("./");
  const more = page.locator("details.study-more").first();
  const summary = more.locator(":scope > summary");
  await summary.scrollIntoViewIfNeeded();
  await summary.click();
  const panel = more.locator(".study-panel");
  await expect(panel).toBeVisible();
  expect(await panel.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(15, 13, 12)");
  const card = panel.locator("article#fisheye-distortion");
  await expect(card.locator("h3")).toHaveText("Does fisheye distortion add adversarial vulnerability beyond smaller apparent size?");
  await expect(card.getByTestId("limits")).toBeVisible();
  await expect(card.getByRole("link", { name: "Paper (PDF)" })).toHaveAttribute("href", "https://github.com/Ashwin-Projects/yolo-fisheye-reliability/blob/main/paper/paper.pdf");
  await expect(card.getByRole("link", { name: "Paper and results" })).toHaveAttribute("href", "https://github.com/Ashwin-Projects/yolo-fisheye-reliability");
  await expect(card.getByRole("link", { name: "Code" })).toHaveAttribute("href", "https://github.com/Ashwin-Projects/yolo-reliability-shift-attacks/tree/rapid-comparison-protocol");
  // Full numbers stay folded until asked for.
  const full = card.locator("details");
  await expect(full.locator("summary")).toHaveText("Full numbers");
  await expect(full.locator("table")).toBeHidden();
  await full.locator("summary").click();
  await expect(full.locator("table")).toContainText("2.77e-11");
  // Close returns focus to the summary; Escape closes too.
  await panel.getByRole("button", { name: "Close" }).click();
  await expect(panel).toBeHidden();
  await expect(summary).toBeFocused();
  await summary.press("Enter");
  await expect(panel).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
});

test("the redrawn charts show their data in every panel", async ({ page }) => {
  await page.goto("./");
  const ids = ["fisheye-chart", "detector-chart", "rapid-chart"];
  const panels = page.locator("details.study-more");
  for (let i = 0; i < STUDIES.length; i++) {
    const summary = panels.nth(i).locator(":scope > summary");
    await summary.scrollIntoViewIfNeeded();
    await summary.click();
    const chart = panels.nth(i).getByTestId(ids[i]);
    await expect(chart).toBeVisible();
    if (i === 0) {
      await expect(chart.locator("[data-bar]")).toHaveCount(40);
      await expect(chart).toContainText("edge vs same size at centre");
      await expect(chart).not.toContainText("center_shrunk");
    }
    await page.keyboard.press("Escape");
    await expect(chart).toBeHidden();
  }
});

async function openFisheyePanel(page: Page) {
  const more = page.locator("details.study-more").first();
  await more.locator(":scope > summary").scrollIntoViewIfNeeded();
  await more.locator(":scope > summary").click();
  await expect(more.locator(".study-panel")).toBeVisible();
  return more.locator("article#fisheye-distortion");
}

test("fisheye chart spans the card's content width, below the finding", async ({ page }) => {
  await page.goto("./");
  const card = await openFisheyePanel(page);
  const chart = card.getByTestId("fisheye-chart");
  await chart.scrollIntoViewIfNeeded();
  const [c, f, finding] = await Promise.all([card.boundingBox(), chart.boundingBox(), card.getByTestId("finding").boundingBox()]);
  expect(f!.width).toBeGreaterThan(c!.width * 0.95);
  expect(f!.y).toBeGreaterThan(finding!.y + finding!.height - 1);
});

test("fisheye chart panels stack on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  const card = await openFisheyePanel(page);
  const panels = card.getByTestId("fisheye-chart").locator("[data-panel]");
  await expect(panels).toHaveCount(2);
  await panels.nth(0).scrollIntoViewIfNeeded();
  const [a, b] = await Promise.all([panels.nth(0).boundingBox(), panels.nth(1).boundingBox()]);
  expect(b!.y).toBeGreaterThan(a!.y + a!.height - 1);
});

test("keyboard: the skip link comes first and every focused element can be seen", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("./");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to research" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  const count = await page.$$eval("a[href], button, summary", (els) => els.filter((e) => !e.closest("details:not([open]) > :not(summary)")).length);
  const hidden: string[] = [];
  for (let i = 0; i < count; i++) {
    await page.keyboard.press("Tab");
    await settled(page); // focus scrolls smoothly, and chapters fade in as they arrive
    const seen = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return "body";
      const r = el.getBoundingClientRect();
      const onScreen = r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight;
      let o = 1;
      for (let n: HTMLElement | null = el; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity);
      return onScreen && o > 0.5 ? "" : `${el.tagName} "${el.textContent?.trim().slice(0, 40)}" opacity ${o.toFixed(2)}`;
    });
    if (seen && seen !== "body") hidden.push(seen);
  }
  expect(hidden).toEqual([]);
});

test("the live lens tilts toward the cursor, and stops drawing while the tab is hidden", async ({ page }) => {
  await asCapableDevice(page);
  await page.goto("./");
  const canvas = page.locator("canvas");
  await expect(canvas).toBeAttached({ timeout: 15_000 });
  await expect.poll(() => frames(page), { timeout: 30_000 }).toBeGreaterThan(30);
  await page.mouse.move(100, 100);
  await page.waitForTimeout(1500);
  const a = await canvas.screenshot();
  await page.mouse.move(1340, 800, { steps: 10 });
  await page.waitForTimeout(1500);
  expect(Buffer.compare(a, await canvas.screenshot())).not.toBe(0);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(500);
  const f1 = await frames(page);
  await page.waitForTimeout(1000);
  expect(await frames(page)).toBe(f1);
});

test("declares a favicon that loads", async ({ page, request }) => {
  await page.goto("./");
  const icon = await page.locator('link[rel="icon"]').first().getAttribute("href");
  expect((await request.get(icon!)).status()).toBe(200);
});

test("declares a description and a 1200x630 share image for link previews", async ({ page, request }) => {
  await page.goto("./");
  const meta = (sel: string) => page.locator(sel).first().getAttribute("content");
  expect(await meta('meta[name="description"]')).toBeTruthy();
  expect(await meta('meta[property="og:title"]')).toBe("Ashwin Lakshminarasimhan | AI Security and Computer Vision");
  expect(await meta('meta[property="og:description"]')).toBe(await meta('meta[name="description"]'));
  expect(await meta('meta[name="twitter:card"]')).toBe("summary_large_image");
  expect(await meta('meta[property="og:image:width"]')).toBe("1200");
  expect(await meta('meta[property="og:image:height"]')).toBe("630");
  expect(await meta('meta[property="og:image:alt"]')).toBeTruthy();
  const image = new URL((await meta('meta[property="og:image"]'))!);
  expect(image.href).toBe("https://ashwin-projects.github.io/ashwin/share.png"); // the live address, so LinkedIn can fetch it
  expect(image.pathname).toMatch(/\/share\.png$/);
  expect(await meta('meta[name="twitter:image"]')).toBe(image.href);
  const res = await request.get(image.pathname);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("image/png");
});

test("served from /ashwin/: fonts, images, the CV and the share image load there, and a wrong address gets the 404 page", async ({ page, request, baseURL }) => {
  const host = new URL(baseURL!).host;
  const local: string[] = [];
  page.on("response", (r) => { const u = new URL(r.url()); if (u.host === host) local.push(`${r.status()} ${u.pathname}`); });
  await asCapableDevice(page);
  await page.goto("./");
  await page.waitForLoadState("networkidle");
  expect(local.filter((r) => !/^(200|304) \/ashwin\//.test(r))).toEqual([]);
  expect(local.some((r) => r.endsWith(".woff2")), "fonts").toBe(true);
  expect(local.some((r) => /\.(jpg|png)$/.test(r)), "images").toBe(true);
  for (const f of ["Ashwin_Lakshminarasimhan_CV.pdf", "share.png", "hero-poster.jpg", "hero-poster-portrait.jpg", "projects/prepline-overview.png", "icon.svg"]) {
    expect((await request.get(`/ashwin/${f}`)).status(), f).toBe(200);
  }
  expect((await request.get("/share.png")).status(), "nothing at the site root").toBe(404);
  const missing = await page.goto("./no-such-page/");
  expect(missing!.status()).toBe(404);
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator("main a")).toHaveAttribute("href", "/ashwin/");
});

// Ashwin's professional wording (2026-12-23): every new line is on the page, and none of the old casual ones.
const NEW_WORDING = [
  "CSE undergrad researching where and why vision models fail.",
  "Research focus",
  "Camera systems that count people in shops, offices and stations can fail when an image is altered in ways a person would not notice. They can also miss people in images from wide-angle fisheye lenses. I study when and why these failures occur, with the aim of making such systems more reliable.",
  "Areas: adversarial robustness, distribution shift and reliability of object detectors.",
  "Planned research",
  "Typographic and scene-text attacks on vision-language models, where text in a scene, such as a sign or a note, can mislead the model.",
  "Research approach",
  "Design before implementation. Each study begins with a written plan covering the question, method and analysis.",
  "Pre-registered confirmatory experiments. After any exploratory pilot and before the main run, the analysis plan and decision rule are fixed in timestamped git commits (not an external registry). Pilot results are reported separately.",
  "Review and reproducibility. Code and papers go through separate AI-assisted reviews, identified problems are logged, and reported numbers can be traced to committed result files.",
  "Three studies on how and when person detectors fail.",
  "Does detector confidence indicate missed people?",
  "Missed detections",
  "and verifies its own output",
  "My contribution:",
  "detects duplicate photos",
  "For questions about my research, please get in touch.",
];
const OLD_WORDING = [
  "obsessed", "What I do", "For specialists", "How I work", "Does a person detector know", "Detector misses",
  "checks its own output", "trust it", "My part:", "catches duplicate", "Questions about my research?", "Email me.",
  "Three studies of where", "Nothing here",
];
test("professional wording: every new line is shown and no old phrase remains, on the page and the 404 page", async ({ page }) => {
  await page.goto("./");
  const text = (await page.evaluate(() => document.body.textContent ?? "")).replace(/\s+/g, " ");
  for (const s of NEW_WORDING) expect(text, s).toContain(s);
  await expect(page.locator("#about").getByText("Planned research", { exact: true })).toHaveCount(1);
  const html = await page.content();
  for (const s of OLD_WORDING) expect(html.toLowerCase(), s).not.toContain(s.toLowerCase());
  await page.goto("./no-such-page/");
  await expect(page.locator("h1")).toHaveText("Page not found");
  expect(await page.content()).not.toContain("Nothing here");
});

test.describe("on a phone", () => {
  for (const width of [320, 360, 390, 414]) {
    test(`menu shows every section (Experience as Work) with nothing cut off at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 740 });
      await page.goto("./");
      const menu = page.getByRole("navigation", { name: "Sections" });
      await expect(menu.getByRole("link", { name: "Work" })).toHaveAttribute("href", "#experience");
      for (const name of ["Research", "Work", "Projects", "Contact", "CV"]) await expect(menu.getByRole("link", { name, exact: true })).toBeVisible();
      const boxes = await page.locator("header a").evaluateAll((as) => as.map((a) => { const r = a.getBoundingClientRect(); return { t: a.textContent, l: r.left, r: r.right, sw: a.scrollWidth, cw: a.clientWidth }; }));
      for (const b of boxes) {
        expect(b.l, b.t!).toBeGreaterThanOrEqual(0);
        expect(b.r, b.t!).toBeLessThanOrEqual(width);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }

  test("the Full numbers table scrolls by keyboard, with a label and a visible focus ring", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("./");
    const card = await openFisheyePanel(page);
    const full = card.locator("details");
    await full.locator("summary").click();
    await full.locator("summary").focus();
    await page.keyboard.press("Tab");
    const region = full.getByRole("region");
    await expect(region).toBeFocused();
    await expect(region).toHaveAccessibleName(/Full numbers table/);
    await expect(full.getByText("Scroll sideways to see every column.")).toBeVisible();
    expect(await region.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none");
    for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowRight");
    await expect.poll(() => region.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  });

  for (const width of [320, 360]) {
    test(`Contact text, including the email address, is not cut off at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      await page.goto("./");
      // Measures the text inside each element, not only its box: a long unbroken address can spill past its box.
      const cut = await page.locator("#contact").evaluate((sec) =>
        [...sec.querySelectorAll("p, a, li")]
          .filter((el) => !el.closest(".sr-only") && el.textContent!.trim())
          .filter((el) => {
            const range = document.createRange();
            range.selectNodeContents(el);
            const r = range.getBoundingClientRect();
            return r.right > innerWidth + 0.5 || el.scrollWidth > el.clientWidth + 1;
          })
          .map((el) => el.textContent!.trim().slice(0, 40)),
      );
      expect(cut).toEqual([]);
      await expect(page.locator("#contact").getByText("ashwinlakshminarasimhan46@gmail.com")).toBeVisible();
    });
  }

  test("Parsley's terminal, study status lines, chart labels and table text are at least 15px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto("./");
    await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
    const smallest = (sel: string) => page.evaluate((sel) => {
      let min = Infinity;
      for (const root of document.querySelectorAll(sel)) {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let n; (n = walker.nextNode()); ) {
          const el = n.parentElement!;
          if (!n.textContent!.trim() || el.closest("title")) continue;
          let px = parseFloat(getComputedStyle(el).fontSize);
          const svg = el.closest("svg");
          if (svg) px *= svg.getBoundingClientRect().width / svg.viewBox.baseVal.width; // drawn text scales with the drawing
          min = Math.min(min, px);
        }
      }
      return min === Infinity ? 0 : min; // nothing found counts as a failure
    }, sel);
    for (const sel of ["#projects pre", "[data-testid=status]", "[data-testid=detector-chart]", "[data-testid=fisheye-chart]", "[data-testid=rapid-chart]", "article table"]) {
      expect(await smallest(sel), sel).toBeGreaterThanOrEqual(15);
    }
  });
});

const OFFICE = {
  label: "Office Resource Predictor: estimates daily office energy and water use, trained on synthetic data",
  href: "https://github.com/Ashwin-Projects/office-resource-predictor",
};
for (const [w, h] of [[320, 640], [360, 780], [390, 844], [1440, 900]]) {
  test(`Other projects starts with Office Resource Predictor, with no figures, and the line fits at ${w}px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto("./");
    const list = page.locator("h2", { hasText: /^Other projects$/ }).locator("xpath=following-sibling::ul");
    const first = list.locator("li a").first();
    await expect(first).toHaveAttribute("href", OFFICE.href);
    await expect(first).toHaveText(new RegExp(`^${OFFICE.label}`));
    await expect(list.getByRole("link", { name: /BugBoulevard/ })).toHaveCount(0);
    expect(await first.innerText(), "no accuracy figures").not.toMatch(/\d|R²|%/);
    const fit = await first.evaluate((a) => {
      const r = a.getBoundingClientRect();
      return { left: r.left, right: r.right, overflow: a.scrollWidth - a.clientWidth };
    });
    expect(fit.left).toBeGreaterThanOrEqual(0);
    expect(fit.right).toBeLessThanOrEqual(w);
    expect(fit.overflow, "text cut off inside the link").toBeLessThanOrEqual(0);
  });
}

test.describe("widths from 320 to 1920 px", () => {
  for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1024, 1366], [1280, 800], [1440, 900], [1920, 1080]]) {
    test(`no sideways scrolling at ${w}px`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto("./");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
      const body = await page.locator("body").evaluate((b) => getComputedStyle(b).fontSize);
      expect(parseFloat(body)).toBeGreaterThanOrEqual(17);
    });
  }
});

// ---- Landing: a jump to a section shows the section's main text ------------------------------------------------
// The menu links, the keyboard and a direct address such as /#contact must all arrive where the section's main text
// (the block marked data-landing: its label or heading, its lines, its links) is fully on screen, below the menu and
// in focus. Before this was checked, /#contact on a wide screen stopped at an empty gap with only the lens showing.
const SECTIONS: [id: string, name: string][] = [["research", "Research"], ["experience", "Experience"], ["projects", "Projects"], ["contact", "Contact"]];
const SCREENS: [label: string, width: number, height: number][] = [
  ["desktop 1280x720", 1280, 720], ["desktop 1440x900", 1440, 900], ["desktop 1920x1080", 1920, 1080],
  ["phone 390x844", 390, 844], ["phone 360x800", 360, 800],
];
type Shown = { text: string; ok: boolean; top: number; bottom: number };
// Each line, heading and link of the section's main text: fully inside the screen below the menu, and fully opaque.
const mainTextShown = (page: Page, id: string) => page.evaluate((id) => {
  const header = document.querySelector("header")!.getBoundingClientRect().bottom;
  const block = document.getElementById(id)!.querySelector("[data-landing]")!;
  const parts = [...block.querySelectorAll(":scope > p, :scope > h2, :scope > h3, :scope > ul a, :scope > a, :scope > details > summary")];
  return parts.filter((el) => el.getClientRects().length).map((el): Shown => {
    const r = el.getBoundingClientRect();
    let opacity = 1;
    for (let n: Element | null = el; n; n = n.parentElement) opacity *= parseFloat(getComputedStyle(n).opacity);
    return { text: el.textContent!.trim().slice(0, 30), ok: r.top >= header - 1 && r.bottom <= innerHeight + 1 && r.width > 0 && opacity > 0.95, top: Math.round(r.top), bottom: Math.round(r.bottom) };
  });
}, id);

test.describe("landing on a section shows its main text", () => {
  for (const [label, width, height] of SCREENS) {
    for (const [id, name] of SECTIONS) {
      for (const how of ["menu click", "menu keyboard", "direct address"] as const) {
        test(`${label}: ${name}, by ${how}`, async ({ page }) => {
          await page.setViewportSize({ width, height });
          await asCapableDevice(page);
          if (how === "direct address") {
            await page.goto(`./#${id}`);
          } else {
            await page.goto("./");
            await page.waitForTimeout(800);
            const link = page.getByRole("navigation", { name: "Sections" }).locator(`a[href="#${id}"]`);
            if (how === "menu click") await link.click();
            else { await link.focus(); await page.keyboard.press("Enter"); }
          }
          await settled(page);
          // Fade-ins take a moment after the page stops moving.
          await expect.poll(async () => (await mainTextShown(page, id)).filter((x) => !x.ok), { timeout: 8000, message: `${name} text not fully shown` }).toEqual([]);
          expect((await mainTextShown(page, id)).length, "the main text was found").toBeGreaterThanOrEqual(3);
        });
      }
    }
  }
});

// ---- Planned research: no lens scale mark behind the words ------------------------------------------------------
// On wide screens the engraved scale on the barrel passes behind this text. The text is made transparent (the ink
// behind it stays), the screen is photographed and the brightest pixel under every line is measured: the scale's
// marks are bright (about 110 to 200 of 255 before the fix), the barrel and ink behind the words are not (up to ~35 after).
const MARK_LIMIT = 60;
for (const [width, height] of [[1280, 720], [1440, 900], [1920, 1080]] as const) {
  test(`Planned research at ${width}px: no scale mark shows behind its words`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await asCapableDevice(page);
    await page.goto("./");
    await expect.poll(() => frames(page), { timeout: 30_000 }).toBeGreaterThan(5);
    const block = page.locator("#about .chapter-screen").nth(1);
    await expect(block).toContainText("Planned research");
    const top = await block.evaluate((el) => el.getBoundingClientRect().top + scrollY);
    // The camera moves with the scroll, so look at the text a little above, at and below the middle of the screen.
    for (const f of [-0.15, 0, 0.15]) {
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), Math.round(top + f * height));
      await settled(page);
      await page.waitForTimeout(1500);
      const lines = await block.locator(".readable").evaluate((el) => {
        const out: { x: number; y: number; w: number; h: number }[] = [];
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let n; (n = walk.nextNode()); ) {
          if (!n.textContent!.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(n);
          for (const q of range.getClientRects()) if (q.width > 1) out.push({ x: q.x, y: q.y, w: q.width, h: q.height });
        }
        return out;
      });
      const visible = lines.filter((l) => l.y > 70 && l.y + l.h < height);
      expect(visible.length, `lines on screen at offset ${f}`).toBeGreaterThanOrEqual(4);
      const hide = await page.addStyleTag({ content: ".readable, .readable * { color: transparent !important; background-color: transparent !important; border-color: transparent !important; }" });
      await page.waitForTimeout(250);
      const shot = await page.screenshot();
      await hide.evaluate((el) => (el as Element).remove());
      const brightest = await page.evaluate(async ({ b64, lines }) => {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const canvas = document.createElement("canvas");
        canvas.width = img.width; canvas.height = img.height;
        const g = canvas.getContext("2d")!;
        g.drawImage(img, 0, 0);
        const k = img.width / innerWidth;
        let max = 0;
        for (const l of lines) {
          const x = Math.max(0, Math.floor((l.x - 2) * k)), y = Math.max(0, Math.floor((l.y - 2) * k));
          const w = Math.min(img.width - x, Math.ceil((l.w + 4) * k)), h = Math.min(img.height - y, Math.ceil((l.h + 4) * k));
          const d = g.getImageData(x, y, w, h).data;
          for (let i = 0; i < d.length; i += 4) max = Math.max(max, 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]);
        }
        return Math.round(max);
      }, { b64: shot.toString("base64"), lines: visible });
      expect(brightest, `brightest pixel behind the words at offset ${f}`).toBeLessThan(MARK_LIMIT);
    }
  });
}

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("shows the still lens, no canvas, and every chapter in ordinary page flow", async ({ page }) => {
    const errors = watchErrors(page);
    await asCapableDevice(page);
    await page.goto("./");
    await page.waitForTimeout(1500);
    await expect(page.locator("[data-hero-mode=poster]")).toBeAttached();
    await expect(page.locator("canvas")).toHaveCount(0);
    expect(await page.locator("[data-hero-mode=poster] img").evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
    expect(await page.locator("html").getAttribute("class")).not.toContain("motion");
    for (const id of ["research", "experience", "projects", "contact"]) await expect(page.locator(`#${id}`)).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("shows the still lens, the hero links, the studies with their full cards, and the contact links", async ({ page }) => {
    await page.goto("./");
    await expect(page.locator("h1")).toHaveText("Ashwin Lakshminarasimhan");
    await expect(page.getByRole("navigation", { name: "Hero" }).getByRole("link")).toHaveCount(3);
    expect(await page.locator("[data-hero-mode=poster] img").evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
    for (const id of STUDIES) await expect(page.locator(`article#${id}`)).toBeAttached();
    const more = page.locator("details.study-more").first();
    await more.locator(":scope > summary").click();
    await expect(more.locator("article")).toBeVisible();
    for (const name of ["Email", "LinkedIn", "GitHub"]) await expect(page.locator("#contact").getByRole("link", { name })).toBeVisible();
  });

  test("the #contact address itself lands on the contact links on a wide screen, with no script to help", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("./#contact");
    await page.waitForTimeout(800);
    for (const name of ["Email", "LinkedIn", "GitHub"]) await expect(page.locator("#contact").getByRole("link", { name })).toBeInViewport({ ratio: 1 });
  });
});
