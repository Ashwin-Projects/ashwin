import type { Study } from "@/content/site";
import { withBase } from "@/lib/withBase";
import DetectorFigure from "./DetectorFigure";
import FisheyeAucFigure from "./FisheyeAucFigure";
import RapidFigure from "./RapidFigure";

// One study, in reading order: question and finding in words, the figure at full width,
// limits (always visible), exact statistics behind "Full numbers", then links.
export default function ResearchCard({ study }: { study: Study }) {
  const { title, status, question, finding, details, definition, limits, figure, chartText, fullNumbers, links } = study;
  return (
    <article id={study.id} className="border-t border-rule pt-10">
      <div className="max-w-3xl">
        <p data-testid="status" className="text-[0.9375rem] font-medium tracking-wide text-muted">{status}</p>
        <h3 className="mt-3 text-2xl font-semibold leading-snug sm:text-[1.75rem]">{title}</h3>
        <p className="mt-5 text-muted">
          <span className="font-semibold text-text">Question. </span>
          {question}
        </p>
        <p className="mt-4" data-testid="finding">
          <span className="font-semibold">Finding. </span>
          {finding}
        </p>
      </div>

      <figure className="@container mt-8">
        {figure.chart === "fisheye-auc" && chartText ? (
          <FisheyeAucFigure text={chartText} alt={figure.alt} />
        ) : figure.chart === "detector-silent" ? (
          <DetectorFigure alt={figure.alt} />
        ) : figure.chart === "rapid-recall" ? (
          <RapidFigure alt={figure.alt} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={withBase(figure.src ?? "")} alt={figure.alt} loading="lazy" className="w-full rounded-sm border border-rule bg-white" />
        )}
        <figcaption className="mt-3 max-w-3xl text-base text-muted">
          {figure.caption}{" "}
          <a href={figure.sourceUrl} className="text-signal-ink underline underline-offset-4">{figure.sourceLabel ?? "Figure source"}</a>
        </figcaption>
      </figure>

      <div className="mt-8 max-w-3xl">
        <p data-testid="limits">
          <span className="font-semibold">Limits. </span>
          {limits}
        </p>

        <details className="group mt-6 border-y border-rule py-4">
          <summary className="cursor-pointer font-medium text-signal-ink underline-offset-4 hover:underline">Full numbers</summary>
          <div className="mt-4 space-y-3 text-muted">
            {definition && <p>{definition}</p>}
            {fullNumbers && (
              // A narrow screen shows the table in a box that scrolls sideways: it takes keyboard focus (arrow keys
              // scroll it, the site's focus ring shows), has a name, and says so in a line shown only while it is narrow.
              <div className="@container">
                <p className="mb-2 text-[0.9375rem] @min-[40rem]:hidden">Scroll sideways to see every column.</p>
                <div role="region" aria-label="Full numbers table, scrolls sideways" tabIndex={0} className="overflow-x-auto">
                <table className="w-full min-w-[40rem] border-collapse text-left text-[0.9375rem] tabular-nums">
                  <caption className="mb-2 text-left">{fullNumbers.caption}</caption>
                  <thead>
                    <tr className="border-b border-rule text-text">
                      {fullNumbers.columns.map((c) => <th key={c} scope="col" className="py-2 pr-4 font-semibold">{c}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {fullNumbers.rows.map((r) => (
                      <tr key={r[0]} className="border-b border-rule">
                        {r.map((cell, i) => i === 0
                          ? <th key={i} scope="row" className="py-2 pr-4 font-normal text-text">{cell}</th>
                          : <td key={i} className="py-2 pr-4 whitespace-nowrap">{cell}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            )}
            {fullNumbers?.note && <p>{fullNumbers.note}</p>}
            {details.map((d) => <p key={d}>{d}</p>)}
          </div>
        </details>

        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
          {links.map((l) => (
            <li key={l.label}>
              <a href={l.href} className="font-medium text-signal-ink underline decoration-1 underline-offset-4 hover:decoration-2">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
