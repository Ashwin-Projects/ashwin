"use client";

import { useEffect } from "react";

const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Projects stage (motion only): each project holds still while it is read, then the next one is pulled into focus
// as the current one goes soft. The lens behind rests out of focus, a little softer while the focus changes.
// Keyboard: when a link in a project that is not on screen gets focus (also the first one, arriving from above),
// the page goes straight to that project.
// Only while the stage is pinned (wide screens, see globals.css); otherwise the slides are left in page flow.
export default function ProjectsFocus() {
  useEffect(() => {
    const root = document.documentElement;
    const track = document.querySelector<HTMLElement>(".projects-track");
    if (!track || !root.classList.contains("motion")) return;
    const slides = Array.from(track.querySelectorAll<HTMLElement>(".project-slide"));
    const n = slides.length;
    const pin = track.querySelector<HTMLElement>(".projects-pin");
    const pinned = () => !!pin && getComputedStyle(pin).position === "sticky";
    let raf = 0, lastBlur = -1;
    const progress = () => {
      const r = track.getBoundingClientRect();
      return { r, p: Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))) * (n - 1) };
    };
    const update = () => {
      raf = 0;
      if (!pinned()) {
        slides.forEach((el) => { el.style.opacity = ""; el.style.filter = ""; el.style.pointerEvents = ""; el.style.zIndex = ""; });
        if (lastBlur !== 0) { lastBlur = 0; root.style.removeProperty("--lens-blur"); }
        return;
      }
      const { r, p } = progress();
      slides.forEach((el, i) => {
        const vis = 1 - sm(0.3, 0.62, Math.abs(p - i));          // fully sharp while read, soft in the hand-over
        el.style.opacity = vis.toFixed(3);
        el.style.filter = vis > 0.995 ? "" : `blur(${((1 - vis) * 16).toFixed(1)}px)`;
        el.style.pointerEvents = vis > 0.5 ? "" : "none";
        el.style.zIndex = vis > 0.5 ? "1" : "0";
      });
      const inView = sm(0.15, 0.9, (innerHeight - r.top) / innerHeight) * sm(0.15, 0.9, r.bottom / innerHeight);
      const handOver = sm(0.2, 0.5, Math.abs(p - Math.round(p)));
      const blur = Math.round(inView * (5 + 4 * handOver) * 10) / 10;
      if (blur !== lastBlur) {
        lastBlur = blur;
        if (blur > 0) root.style.setProperty("--lens-blur", `${blur}px`); else root.style.removeProperty("--lens-blur");
      }
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
    const focus = (e: FocusEvent) => {
      if (!pinned()) return;
      const i = slides.findIndex((s) => s.contains(e.target as Node));
      const { r, p } = progress();
      const onStage = r.top <= 1 && r.bottom >= innerHeight - 1; // progress is clamped outside the pinned range
      if (i < 0 || (onStage && Math.abs(p - i) < 0.3)) return;
      const top = track.getBoundingClientRect().top + scrollY;
      window.scrollTo({ top: top + (i / (n - 1)) * (track.offsetHeight - innerHeight), behavior: "instant" });
      update(); // show the focused project now, not a frame later
    };
    update();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    track.addEventListener("focusin", focus);
    return () => {
      removeEventListener("scroll", queue); removeEventListener("resize", queue); track.removeEventListener("focusin", focus);
      cancelAnimationFrame(raf); root.style.removeProperty("--lens-blur");
    };
  }, []);
  return null;
}
