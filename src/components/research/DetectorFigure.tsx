import data from "@/content/figures/detector-silent.json";

// Redraw of the detector report's Figure 1 for the dark study panel, from the committed results table
// (scripts/detector-figure-data.mjs). One small panel per image-change family: each point is one strength of that
// change, from clean to the strongest, placed by recall (across) and the mean confidence of correct detections (up).

const IVORY = "#efe6d6", MUTED = "#b5a994", GRID = "rgba(239,230,214,0.14)";
const X0 = 46, X1 = 270, Y0 = 16, Y1 = 176;           // plot area in the 280 x 214 drawing
const r2 = (v: number) => Math.round(v * 100) / 100;   // drawing units to 0.01, so the markup has no long float tails
const xs = (r: number) => r2(X0 + (r / 0.7) * (X1 - X0));  // recall 0..70%
const ys = (c: number) => r2(Y1 - ((c - 0.45) / 0.25) * (Y1 - Y0)); // confidence 0.45..0.70
const pct1 = (r: number) => `${(100 * r).toFixed(1)}%`;

export default function DetectorFigure({ alt }: { alt: string }) {
  return (
    <div role="img" aria-label={alt} data-testid="detector-chart" className="rounded-sm border border-rule p-5 sm:p-8">
      <div className="grid gap-x-6 gap-y-8 @lg:grid-cols-2 @3xl:grid-cols-3">
        {data.families.map((f) => (
          <div key={f.key}>
            <h4 className="text-[1.0625rem] font-semibold">{f.label}</h4>
            <svg viewBox="0 0 280 214" className="mt-2 w-full" aria-hidden>
              {[0.5, 0.6, 0.7].map((c) => (
                <g key={c}>
                  <line x1={X0} x2={X1} y1={ys(c)} y2={ys(c)} stroke={GRID} />
                  <text x={X0 - 8} y={ys(c) + 5} textAnchor="end" fontSize="14" fill={MUTED}>{c.toFixed(2)}</text>
                </g>
              ))}
              {[0, 0.2, 0.4, 0.6].map((r) => (
                <g key={r}>
                  <line x1={xs(r)} x2={xs(r)} y1={Y0} y2={Y1} stroke={GRID} />
                  <text x={xs(r)} y={Y1 + 22} textAnchor="middle" fontSize="14" fill={MUTED}>{Math.round(100 * r)}%</text>
                </g>
              ))}
              <polyline points={f.points.map((p) => `${xs(p.recall)},${ys(p.meanConfTp)}`).join(" ")} fill="none" stroke={IVORY} strokeOpacity="0.55" strokeWidth="2" />
              {f.points.map((p, i) => (
                <circle key={p.condition} cx={xs(p.recall)} cy={ys(p.meanConfTp)} r={i === 0 ? 5 : 4.5}
                  fill={i === 0 ? "#0f0d0c" : IVORY} stroke={IVORY} strokeWidth="2">
                  <title>{`${f.label}, ${i === 0 ? "clean" : `strength ${i} of ${f.points.length - 1}`}: recall ${pct1(p.recall)}, mean confidence ${p.meanConfTp.toFixed(3)}`}</title>
                </circle>
              ))}
            </svg>
          </div>
        ))}
        <div className="self-center text-[0.9375rem] leading-relaxed text-muted">
          <p><span className="text-text">Across:</span> recall at confidence &ge; 0.25.</p>
          <p className="mt-2"><span className="text-text">Up:</span> mean confidence of correct detections.</p>
          <p className="mt-2">Hollow point: clean images. Filled points: the change at increasing strength.</p>
        </div>
      </div>
    </div>
  );
}
