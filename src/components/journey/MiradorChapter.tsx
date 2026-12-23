import { site } from "@/content/site";
import LensWindow from "@/components/journey/LensWindow";

// Chapter 4: the camera flies through the barrel. The internship's three projects come into focus one by one,
// set at different depths: different sizes and softness, like planes along the lens axis. Text stays on the left,
// on the same left edge as the rest of the page; the barrel sits to the right.
const DEPTH = [
  { size: "text-[clamp(1.9rem,3.2vw,2.75rem)]", width: "max-w-[34rem]" },
  { size: "text-[clamp(1.6rem,2.5vw,2.1rem)]", width: "max-w-[30rem]" },
  { size: "text-[clamp(2.1rem,3.8vw,3.25rem)]", width: "max-w-[36rem]" },
];

export default function MiradorChapter() {
  const { heading, roles } = site.experience;
  const m = roles[0];
  return (
    <section id="experience" data-stage="3" aria-labelledby="experience-h" className="text-ink-text">
      {/* Taller than one screen: the camera flies through the barrel while the title is on screen. */}
      <div className="mx-auto flex min-h-[160svh] max-w-7xl flex-col justify-center px-6 py-24 sm:px-10 lg:flex-row lg:items-center lg:justify-start">
        <LensWindow className="mb-10" />
        <div data-reveal data-landing className="readable max-w-[40rem]">
          <h2 id="experience-h" className="text-[1.0625rem] font-normal text-label">{heading}</h2>
          <p className="mt-5 text-[clamp(2.4rem,5vw,4.25rem)] font-light leading-[1.04] tracking-[-0.03em] [font-family:var(--font-heading)]">{m.org}</p>
          <div className="mt-8 h-px w-16 bg-accent/70" aria-hidden />
          <p className="mt-7 text-lg text-ink-text/85">{m.role} &middot; {m.place} &middot; {m.dates}</p>
          <p className="mt-1 text-[1.0625rem] text-ink-muted">{m.kind}</p>
        </div>
      </div>
      {m.projects.map((p, i) => {
        const d = DEPTH[i % DEPTH.length];
        const cut = p.text.indexOf("Reported ");
        const body = cut > 0 ? p.text.slice(0, cut).trim() : p.text;
        const score = cut > 0 ? p.text.slice(cut) : "";
        return (
          <div key={p.name} className="chapter-screen mx-auto flex max-w-7xl flex-col justify-center px-6 py-24 sm:px-10 lg:flex-row lg:items-center lg:justify-start">
            <LensWindow className="mb-10" />
            <article data-reveal data-depth={i} className={`readable lg:mr-auto ${d.width}`}>
              <h3 className={`${d.size} font-light leading-[1.1] tracking-[-0.02em]`}>{p.name}</h3>
              <div className="mt-6 h-px w-12 bg-accent/60" aria-hidden />
              <p className="mt-6 text-[1.0625rem] leading-[1.7] text-ink-text/85">{body}</p>
              {score && <p className="mt-5 text-lg leading-[1.6] text-accent">{score}</p>}
            </article>
          </div>
        );
      })}
    </section>
  );
}
