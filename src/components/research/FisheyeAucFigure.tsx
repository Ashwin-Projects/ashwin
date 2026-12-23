import data from "@/content/figures/fisheye-auc.json";
import type { ChartText } from "@/content/site";

// Redraw of the fisheye study's Figure 1 from its committed result files (see scripts/fisheye-figure-data.mjs).
// Plain HTML and CSS: text stays readable at any width, and each mark has a hover title.

// Colours for the dark study panel (#0f0d0c).
const INK = "#efe6d6"; // decision-rule estimates, warm ivory (15.4:1 on the panel)
const GREY = "#9c9384"; // secondary estimates and the zero line (6.4:1)
const BAR = "#a39178"; // histogram bars (6.2:1)
const BAND = "#4a4136"; // confidence-interval band behind the median line

type Estimate = { value: number; low: number; high: number };
const estimates = data.estimates as Record<string, Estimate>;

// Unicode minus, fixed decimals, and "0" for zero.
function fmt(v: number, digits: number) {
  if (Math.abs(v) < 1e-12) return "0";
  return (v < 0 ? "\u2212" : "") + Math.abs(v).toFixed(digits);
}

// Position on an axis as a CSS percentage, rounded to 0.001% (far below a pixel).
const pct = (v: number, lo: number, hi: number) => `${Math.round(((v - lo) / (hi - lo)) * 1e5) / 1e3}%`;

// Tick labels along an axis: a tick on the left or right end of the axis is aligned inward; the rest are centred on their value.
function XTicks({ ticks, lo, hi, digits }: { ticks: number[]; lo: number; hi: number; digits: number }) {
  return (
    <div className="relative mt-1 h-6 text-[0.9375rem] text-muted tabular-nums" aria-hidden>
      {ticks.map((t) => (
        <span
          key={t}
          className="absolute top-0 whitespace-nowrap"
          style={{
            left: pct(t, lo, hi),
            transform: t === lo ? "none" : t === hi ? "translateX(-100%)" : "translateX(-50%)",
          }}
        >
          {fmt(t, digits)}
        </span>
      ))}
    </div>
  );
}

function Histogram({ text }: { text: ChartText["panelA"] }) {
  const { counts, min, max, binWidth } = data.histogram;
  const yMax = 200;
  const yTicks = [0, 50, 100, 150, 200];
  const xTicks = [-0.4, -0.2, 0, 0.2, 0.4];
  const med = data.primary;
  return (
    <div data-panel>
      <h4 className="text-[1.0625rem] font-semibold leading-snug">{text.title}</h4>
      <div className="mt-4 grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-2">
        <span className="self-end pb-1 text-[0.9375rem] text-muted">{text.yLabel}</span>
        {/* median label sits above the plot so it never covers the tallest bars */}
        <div className="relative h-7 text-[0.9375rem] font-medium tabular-nums">
          <span className="absolute bottom-1 whitespace-nowrap" style={{ left: pct(med.value, min, max), transform: "translateX(-50%)" }}>
            {text.medianLabel}
          </span>
        </div>

        <div className="relative h-60 text-right text-[0.9375rem] text-muted tabular-nums" aria-hidden>
          {yTicks.map((t) => (
            <span key={t} className="absolute right-0 translate-y-1/2" style={{ bottom: `${((t / yMax) * 100).toFixed(3)}%` }}>{t}</span>
          ))}
        </div>
        <div className="relative h-60 border-b border-ink-text/40">
          {yTicks.slice(1).map((t) => (
            <div key={t} className="absolute inset-x-0 border-t border-rule" style={{ bottom: `${((t / yMax) * 100).toFixed(3)}%` }} />
          ))}
          <div className="absolute inset-y-0" style={{ left: pct(med.low, min, max), width: pct(med.high - med.low + min, min, max), background: BAND }} />
          <div className="absolute inset-y-0 border-l-2 border-dashed" style={{ left: pct(0, min, max), borderColor: GREY }} />
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {counts.map((c, i) => {
              const lo = min + i * binWidth;
              const edge = i === 0 || i === counts.length - 1 ? " (includes differences beyond \u00b10.4)" : "";
              return (
                <div key={i} data-bar className="relative h-full flex-1" title={`${fmt(lo, 2)} to ${fmt(lo + binWidth, 2)}: ${c} ${c === 1 ? "person" : "people"}${edge}`}>
                  <div className="absolute inset-x-0 bottom-0 rounded-t-[3px]" style={{ height: `${Math.round((c / yMax) * 1e5) / 1e3}%`, background: BAR }} />
                </div>
              );
            })}
          </div>
          <div className="pointer-events-none absolute inset-y-0 w-[2px] -translate-x-1/2 bg-text" style={{ left: pct(med.value, min, max) }} />
        </div>

        <span />
        <div>
          <XTicks ticks={xTicks} lo={min} hi={max} digits={1} />
          <div className="flex justify-between gap-4 text-[0.9375rem] text-muted">
            <span>{text.left}</span>
            <span className="text-right">{text.right}</span>
          </div>
          <p className="mt-2 text-center text-[0.9375rem]">{text.xLabel}</p>
        </div>
      </div>
      <p className="mt-3 text-[0.9375rem] text-muted">{text.note}</p>
    </div>
  );
}

function Estimates({ text }: { text: ChartText["panelB"] }) {
  const lo = -0.03;
  const hi = 0.005;
  const ticks = [-0.03, -0.02, -0.01, 0];
  return (
    <div data-panel>
      <h4 className="text-[1.0625rem] font-semibold leading-snug">{text.title}</h4>
      <div className="relative mt-4">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          {ticks.map((t) => (
            <div
              key={t}
              className={t === 0 ? "absolute inset-y-0 border-l-2 border-dashed" : "absolute inset-y-0 border-l border-rule"}
              style={{ left: pct(t, lo, hi), borderColor: t === 0 ? GREY : undefined }}
            />
          ))}
        </div>
        <ul className="relative space-y-5">
          {text.rows.map((r) => {
            const e = estimates[r.key];
            const color = r.primary ? INK : GREY;
            return (
              <li key={r.key} data-estimate title={`${r.label}: ${r.reported}`}>
                <div className="flex flex-col gap-x-4 sm:flex-row sm:items-baseline sm:justify-between">
                  <span className="bg-[#0f0d0c]/90 text-[0.9375rem] leading-snug">{r.label}</span>
                  <span className="bg-[#0f0d0c]/90 whitespace-nowrap text-[0.9375rem] tabular-nums text-muted">{r.reported}</span>
                </div>
                <div className="relative mt-2 h-4">
                  <div className="absolute top-1/2 h-[2px] -translate-y-1/2" style={{ left: pct(e.low, lo, hi), width: pct(e.high - e.low + lo, lo, hi), background: color }} />
                  <div
                    className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-[#0f0d0c]"
                    style={{ left: pct(e.value, lo, hi), background: color }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <XTicks ticks={ticks} lo={lo} hi={hi} digits={2} />
      <p className="mt-2 text-center text-[0.9375rem]">{text.xLabel}</p>
      <p className="mt-3 text-[0.9375rem] text-muted">{text.note}</p>
    </div>
  );
}

export default function FisheyeAucFigure({ text, alt }: { text: ChartText; alt: string }) {
  return (
    <div role="img" aria-label={alt} data-testid="fisheye-chart" className="grid gap-12 rounded-sm border border-rule p-5 sm:p-8 @5xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <Histogram text={text.panelA} />
      <Estimates text={text.panelB} />
    </div>
  );
}
