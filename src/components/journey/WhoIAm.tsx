import { site } from "@/content/site";
import LensWindow from "@/components/journey/LensWindow";

// Chapter 2: while the camera moves slowly along the barrel, Research focus, Planned research and Research approach come into focus
// one at a time, each in its own screen of clear space on the left.
export default function WhoIAm() {
  const a = site.about;
  const Block = ({ children, label, strong = false }: { children: React.ReactNode; label: string; strong?: boolean }) => (
    <div className="chapter-screen mx-auto flex max-w-7xl flex-col justify-center px-6 py-24 sm:px-10 lg:flex-row lg:items-center lg:justify-start">
      <LensWindow className="mb-10" />
      <div data-reveal className={`readable max-w-[34rem] ${strong ? "readable-strong" : ""}`}>
        <p className="text-[1.0625rem] text-label">{label}</p>
        <div className="mt-6 h-px w-16 bg-accent/70" aria-hidden />
        {children}
      </div>
    </div>
  );
  return (
    <section id="about" data-stage="1" aria-label="Who I am" className="text-ink-text">
      <Block label={a.heading}>
        <p className="mt-7 max-w-[30rem] text-[clamp(1.5rem,2.4vw,2rem)] font-light leading-[1.35] tracking-[-0.01em]">{a.body}</p>
        <p className="mt-6 text-[1.0625rem] leading-[1.7] text-ink-muted">{a.areas}</p>
      </Block>
      <Block label={a.plannedHeading} strong>
        <p className="mt-7 text-[clamp(1.5rem,2.4vw,2rem)] font-light leading-[1.35] tracking-[-0.01em]">{a.planned}</p>
      </Block>
      <Block label={a.approachHeading}>
        <ol className="mt-7 space-y-6">
          {a.approach.map((line, i) => {
            const [lead, ...rest] = line.split(". ");
            return (
              <li key={i} className="grid grid-cols-[2rem_1fr] gap-x-3 border-t border-ink-text/15 pt-5">
                <span className="text-[1.0625rem] tabular-nums text-accent">{i + 1}</span>
                <p className="text-[1.0625rem] leading-[1.7] text-ink-text/85">
                  <span className="text-ink-text">{lead}.</span> {rest.join(". ")}
                </p>
              </li>
            );
          })}
        </ol>
      </Block>
    </section>
  );
}
