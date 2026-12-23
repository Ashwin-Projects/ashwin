import { site } from "@/content/site";
import { withBase } from "@/lib/withBase";
import LensWindow from "@/components/journey/LensWindow";

// Server-rendered: name, tagline and links are real HTML, visible before (and without) the 3D lens.
// Desktop: text on the left, the lens large on the right. Phones: the lens in the space above, the text at the bottom.
export default function Hero() {
  const { name, role, tagline, links } = site.hero;
  const [first, ...rest] = name.split(" ");
  return (
    <section id="top" data-stage="0" data-testid="hero" className="text-ink-text">
      <div className="mx-auto flex min-h-[100svh] max-w-7xl flex-col justify-end px-6 pb-14 pt-20 sm:px-10 lg:flex-row lg:items-center lg:justify-start lg:pb-0 lg:pt-0">
        <LensWindow fill className="mb-8" />
        <div className="max-w-[36rem]">
          <p className="text-[1.0625rem] text-label">{role}</p>
          <h1 className="mt-5 text-[clamp(2.05rem,8.6vw,3rem)] font-light leading-[0.98] tracking-[-0.03em] [overflow-wrap:anywhere] lg:text-[clamp(2.6rem,3.7vw,3.4rem)] lg:[overflow-wrap:normal]">
            <span className="block">{first}</span> <span className="block">{rest.join(" ")}</span>
          </h1>
          <div className="mt-8 h-px w-16 bg-accent/70" aria-hidden />
          <p className="mt-7 max-w-md text-lg leading-relaxed text-ink-text/85 sm:text-xl">{tagline}</p>
          <nav aria-label="Hero" className="mt-9 flex flex-wrap gap-x-9 gap-y-3">
            {links.map((l, i) => (
              <a
                key={l.label}
                href={withBase(l.href)}
                className={`border-b py-1.5 text-[1.0625rem] transition-colors ${
                  i === 0 ? "border-accent/70 text-accent hover:border-accent" : "border-ink-text/25 text-ink-text hover:border-accent hover:text-accent"
                }`}
              >
                {l.label}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </section>
  );
}
