import data from "@/content/figures/rapid-recall.json";

// Redraw of the RAPiD report's Figure 1 for the dark study panel, from its Tables 1 and 2: recall at IoU 0.30 and
// confidence 0.25 with 95% clip bootstrap intervals. Labels use one decimal, as everywhere on the site.

type Row = { label: string; recall: number; low: number; high: number };
const f1 = (v: number) => v.toFixed(1);
const pos = (v: number) => `${v}%`; // the axis runs 0..100% recall

function Panel({ title, rows, first }: { title: string; rows: Row[]; first?: boolean }) {
  return (
    <div data-panel>
      <h4 className="text-[1.0625rem] font-semibold leading-snug">{title}</h4>
      <div className="relative mt-4">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          {[0, 20, 40, 60, 80, 100].map((t) => <div key={t} className="absolute inset-y-0 border-l border-rule" style={{ left: pos(t) }} />)}
          <div className="absolute inset-y-0 border-l-2 border-dashed border-[#9c9384]" style={{ left: pos(50) }} />
        </div>
        <ul className="relative space-y-5">
          {rows.map((r, i) => (
            <li key={r.label} title={`${r.label}: ${f1(r.recall)}% [${f1(r.low)}, ${f1(r.high)}]`}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <span className={`bg-[#0f0d0c]/90 text-[0.9375rem] ${first && i === 0 ? "font-semibold text-text" : ""}`}>{r.label}</span>
                <span className="bg-[#0f0d0c]/90 whitespace-nowrap text-[0.9375rem] tabular-nums text-muted">{f1(r.recall)}% [{f1(r.low)}, {f1(r.high)}]</span>
              </div>
              <div className="relative mt-2 h-4">
                <div className="absolute top-1/2 h-[2px] -translate-y-1/2 bg-[#efe6d6]" style={{ left: pos(r.low), width: `${(r.high - r.low).toFixed(2)}%` }} />
                <div className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#efe6d6] ring-2 ring-[#0f0d0c]" style={{ left: pos(r.recall) }} />
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="relative mt-1 h-6 text-[0.9375rem] tabular-nums text-muted" aria-hidden>
        {[0, 20, 40, 60, 80, 100].map((t) => (
          <span key={t} className="absolute top-0" style={{ left: pos(t), transform: t === 0 ? "none" : t === 100 ? "translateX(-100%)" : "translateX(-50%)" }}>{t}%</span>
        ))}
      </div>
      <p className="mt-2 text-center text-[0.9375rem]">Recall</p>
    </div>
  );
}

export default function RapidFigure({ alt }: { alt: string }) {
  return (
    <div role="img" aria-label={alt} data-testid="rapid-chart" className="grid gap-12 rounded-sm border border-rule p-5 sm:p-8 @2xl:grid-cols-2">
      <Panel title="A. All 200 frames" rows={data.full} first />
      <Panel title="B. RAPiD by radial band (172 frames)" rows={data.radial} />
      <p className="text-[0.9375rem] text-muted @2xl:col-span-2">Points: pooled recall. Bars: 95% clip bootstrap intervals. Dashed line: 50%.</p>
    </div>
  );
}
