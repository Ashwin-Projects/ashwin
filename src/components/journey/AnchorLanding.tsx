"use client";

import { useEffect } from "react";

// Landing on a section: the menu links, the hero links and a direct address such as /#contact all jump to a section.
// Once the jump has finished, the section's main text (the element marked data-landing) must be fully on screen,
// below the menu. If it is not (the section opens with a gap or a lens window, or the screen is short), the page
// moves just far enough to centre it, or to its top edge when it is taller than the space under the menu.
// Without JavaScript the browser's own jump is used; the contact screen is also an anchor target itself (see
// ContactChapter), so the wide layout lands on its text there too.
export default function AnchorLanding() {
  useEffect(() => {
    let latest = 0;

    // Resolves once the page has stopped scrolling (a smooth jump takes a moment, longer on a busy machine).
    const settled = () =>
      new Promise<void>((done) => {
        let last = scrollY, still = 0, frames = 0;
        const tick = () => {
          if (scrollY === last) still++; else { still = 0; last = scrollY; }
          if (still >= 10 || ++frames > 300) done(); else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });

    const land = async (hash: string, delay: number) => {
      let id = hash.replace(/^#/, "");
      try { id = decodeURIComponent(id); } catch { /* keep the raw id */ }
      const block = id ? document.getElementById(id)?.querySelector<HTMLElement>("[data-landing]") : null;
      if (!block) return;
      const mine = ++latest;
      await new Promise((r) => setTimeout(r, delay));
      await settled();
      if (mine !== latest) return; // a newer jump took over
      const header = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
      const pad = 16;
      const r = block.getBoundingClientRect();
      if (r.top >= header + pad && r.bottom <= innerHeight - pad) return;
      const room = innerHeight - header;
      const delta = r.height + 2 * pad >= room ? r.top - header - pad : r.top + r.height / 2 - (header + room / 2);
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      scrollBy({ top: delta, behavior: calm ? "instant" : "smooth" });
    };

    const click = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href^='#']");
      if (a && !e.defaultPrevented) land(a.getAttribute("href")!, 60);
    };
    const hashchange = () => land(location.hash, 60);
    addEventListener("click", click);
    addEventListener("hashchange", hashchange);

    // A direct address: wait for the page (fonts, images) and the browser's own jump first.
    const first = () => land(location.hash, 400);
    if (document.readyState === "complete") first(); else addEventListener("load", first, { once: true });
    return () => {
      removeEventListener("click", click);
      removeEventListener("hashchange", hashchange);
      removeEventListener("load", first);
    };
  }, []);
  return null;
}
