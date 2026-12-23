import { site } from "@/content/site";
import { withBase } from "@/lib/withBase";

const cv = site.hero.links.find((l) => l.label === "CV");

// Small fixed menu: the name (back to the top), the section links and the CV. Plain text on a solid ink bar that
// ends in a short fade, so page text never shows through behind the links. On phones a link with a short label
// shows it (Experience reads "Work"). Below 440px the text is 16px with tighter gaps; below 360px the name link (the
// page heading says the same) gives way, so all five section links fit down to 320px.
export default function Menu() {
  return (
    <>
      <a href="#research" className="sr-only z-50 bg-ink px-4 py-2 text-accent focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to research
      </a>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 bg-ink after:absolute after:inset-x-0 after:top-full after:h-10 after:bg-gradient-to-b after:from-ink after:to-transparent">
        <div className="pointer-events-auto mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 pb-4 pt-5 max-[439px]:gap-3 max-[439px]:px-3 sm:gap-6 sm:px-10">
          <a href="#top" className="text-[1.0625rem] max-[439px]:text-base max-[359px]:hidden text-ink-text/90 transition-colors hover:text-accent">
            {site.hero.name.split(" ")[0]}
          </a>
          <nav aria-label="Sections">
            <ul className="flex gap-x-3 max-[439px]:gap-x-1.5 sm:gap-x-8">
              {site.nav.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="text-[1.0625rem] max-[439px]:text-base text-ink-muted transition-colors hover:text-accent">
                    {"short" in l && l.short ? (
                      <>
                        <span className="sm:hidden">{l.short}</span>
                        <span className="hidden sm:inline">{l.label}</span>
                      </>
                    ) : l.label}
                  </a>
                </li>
              ))}
              {cv && (
                <li>
                  <a href={withBase(cv.href)} className="text-[1.0625rem] max-[439px]:text-base text-ink-muted transition-colors hover:text-accent">{cv.label}</a>
                </li>
              )}
            </ul>
          </nav>
        </div>
      </header>
    </>
  );
}
