"use client";

import { useEffect } from "react";

// Focus-pull reveals: blocks marked data-reveal start soft and come into focus as they enter the view.
// Only armed after this runs, so without JavaScript (or with reduced motion, where .motion is absent) all text shows.
// Also closes an open "Read the full study" panel with Escape.
export default function Reveals() {
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains("motion") || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) (e.target as HTMLElement).dataset.shown = ""; }),
      { rootMargin: "0px 0px -18% 0px", threshold: 0.15 },
    );
    document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));
    root.classList.add("reveal-ready");
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      document.querySelectorAll<HTMLDetailsElement>("details.study-more[open]").forEach((d) => {
        d.open = false;
        d.querySelector<HTMLElement>("summary")?.focus();
      });
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  return null;
}
