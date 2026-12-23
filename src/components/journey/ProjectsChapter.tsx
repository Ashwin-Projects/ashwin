import { site } from "@/content/site";
import { withBase } from "@/lib/withBase";

type Card = (typeof site.projects.cards)[number];

// How each real screenshot is shown: its natural size, the most readable area to show (a crop by layout only;
// the file is unchanged), and for the light-theme DataDignity app, which has no dark mode, a slight warm tone so the
// white card sits with the page's warm light (shown smaller, being the brightest picture).
const VIEW: Record<string, { size: [number, number]; crop: [number, number, number, number]; warm?: boolean }> = {
  "/projects/prepline-overview.png": { size: [1366, 768], crop: [222, 8, 1124, 700] },      // without the sidebar
  "/projects/resqlink-dashboard.png": { size: [1440, 900], crop: [255, 15, 1160, 600] },    // without the sidebar and the empty lower part
  "/projects/datadignity-inactivity.png": { size: [646, 1248], crop: [0, 0, 646, 610], warm: true }, // the inactivity switch
};

// The picture: a real screenshot (cropped by layout), or real terminal output. Both come into focus with the scene.
function Media({ c }: { c: Card }) {
  if ("image" in c && c.image) {
    const v = VIEW[c.image.src];
    const [W] = v?.size ?? [1, 1];
    const [x, y, w, h] = v?.crop ?? [0, 0, 1, 1];
    return (
      <figure className="project-media">
        <div
          className="relative overflow-hidden rounded-[3px] border border-ink-text/15 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)]"
          style={{ aspectRatio: `${w} / ${h}`, width: `min(100%, calc(${v?.warm ? 54 : 64}svh * ${(w / h).toFixed(4)}))` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={withBase(c.image.src)}
            alt={c.image.alt}
            loading="lazy"
            className="absolute max-w-none"
            style={{ width: `${((100 * W) / w).toFixed(3)}%`, left: `${((-100 * x) / w).toFixed(3)}%`, top: `${((-100 * y) / h).toFixed(3)}%`, filter: v?.warm ? "sepia(0.2) saturate(0.95) brightness(0.92)" : undefined }}
          />
        </div>
        <figcaption className="mt-3 text-[1.0625rem] text-ink-muted">
          Screenshot{v?.warm ? ", shown with a slight warm tone" : ""}. <a href={c.image.sourceUrl} className="underline decoration-ink-text/30 underline-offset-4 hover:text-accent">Source</a>
        </figcaption>
      </figure>
    );
  }
  if ("terminal" in c && c.terminal) {
    // Long lines wrap on narrow screens instead of scrolling sideways, so no line is cut off.
    return (
      <figure className="project-media">
        <pre className="whitespace-pre-wrap [overflow-wrap:anywhere] rounded-[3px] border border-ink-text/15 bg-[#0c0a09] p-5 font-mono text-[0.9375rem] leading-[1.6] text-ink-text/90 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)]">
          {c.terminal.lines.join("\n")}
        </pre>
        <figcaption className="mt-3 text-[1.0625rem] text-ink-muted">
          {c.terminal.caption} <a href={c.terminal.sourceUrl} className="underline decoration-ink-text/30 underline-offset-4 hover:text-accent">Source</a>
        </figcaption>
      </figure>
    );
  }
  // No screenshot: the project's own summary, typeset. Its first sentence large, the rest as a short paragraph,
  // the stack on a thin rule. No box and no stand-in picture.
  const [first, ...rest] = c.summary.split(/(?<=\.)\s+/);
  return (
    <div className="project-media max-w-[44rem]">
      <div className="h-px w-16 bg-accent/70" aria-hidden />
      <p className="mt-8 text-[clamp(2rem,3.4vw,3rem)] font-light leading-[1.12] tracking-[-0.025em] text-ink-text [font-family:var(--font-heading)]">{first}</p>
      <p className="mt-7 max-w-[36rem] text-lg leading-[1.7] text-ink-text/85">{rest.join(" ")}</p>
      <ul className="mt-9 flex flex-wrap gap-x-7 gap-y-2 border-t border-ink-text/15 pt-4 text-[1.0625rem] text-ink-muted">
        {c.stack.map((s) => <li key={s}>{s}</li>)}
      </ul>
    </div>
  );
}

// Chapter 5: one pinned stage. Each project holds still long enough to read, then a focus pull hands over to the
// next (ProjectsFocus drives it); the screenshot is the largest thing on screen, the lens rests blurred at the
// lower right edge, never behind the text. Without motion (reduced motion, no JavaScript) it is ordinary page flow.
export default function ProjectsChapter() {
  const { heading, cards } = site.projects;
  return (
    <section id="projects" data-stage="4" aria-labelledby="projects-h" className="projects-track text-ink-text" style={{ "--n": cards.length } as React.CSSProperties}>
      <h2 id="projects-h" className="sr-only">{heading}</h2>
      <div className="projects-pin">
        {cards.map((c, i) => {
          const hasPicture = ("image" in c && c.image) || ("terminal" in c && c.terminal);
          return (
            <article key={c.name} className="project-slide" data-slide={i} aria-label={c.name}>
              <div className="projects-grid grid w-full grid-cols-[minmax(0,1fr)] items-center gap-10 py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)] lg:gap-14">
                <div className="max-w-[28rem]" {...(i === 0 ? { "data-landing": "" } : {})}>
                  {i === 0 && <p className="mb-4 text-[1.0625rem] text-label" aria-hidden>{heading}</p>}
                  <h3 className="text-[clamp(2rem,3.4vw,3rem)] font-light leading-[1.05] tracking-[-0.025em]">{c.name}</h3>
                  <div className="mt-6 h-px w-12 bg-accent/60" aria-hidden />
                  {hasPicture && <p className="mt-6 text-lg leading-[1.65] text-ink-text/85">{c.line}</p>}
                  {"role" in c && c.role && <p className="mt-6 text-[1.0625rem] leading-[1.7] text-ink-text/85">{c.role}</p>}
                  {"note" in c && c.note && <p className="mt-4 text-[1.0625rem] text-ink-muted">{c.note}</p>}
                  {hasPicture && <p className="mt-4 text-[1.0625rem] text-ink-muted">{c.stack.join(" \u00b7 ")}</p>}
                  <a href={c.href} className="mt-7 inline-block border-b border-accent/70 py-1.5 text-[1.0625rem] text-accent hover:border-accent">
                    GitHub<span className="sr-only">: {c.name}</span> <span aria-hidden>&rarr;</span>
                  </a>
                </div>
                <Media c={c} />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
