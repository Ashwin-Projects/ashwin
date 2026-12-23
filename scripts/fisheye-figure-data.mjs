// Build the fisheye card's chart data from the study's committed result files. Values are copied, never edited.
// Source: github.com/Ashwin-Projects/yolo-reliability-shift-attacks, branch rapid-comparison-protocol,
//         results_confirmatory/results/confirmatory/{targets.csv, summary.csv, summary_confidence_control.csv}
// Usage: node scripts/fisheye-figure-data.mjs <folder with those three files> <commit>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [dir, commit] = process.argv.slice(2);
if (!dir || !commit) throw new Error("usage: node scripts/fisheye-figure-data.mjs <folder> <commit>");

const csv = (f) => {
  const [head, ...lines] = readFileSync(join(dir, f), "utf8").trim().split(/\r?\n/);
  const keys = head.split(",");
  return lines.map((l) => Object.fromEntries(l.split(",").map((v, i) => [keys[i], v])));
};
const pick = (rows, section, name, stat, col = "metric_or_section") =>
  Number(rows.find((r) => r[col] === section && r.name === name && r.statistic === stat).value);

// Per-person paired difference: AUC at the edge minus AUC at the centre, shrunk to the same box size.
const auc = {};
for (const r of csv("targets.csv").filter((r) => r.eligible === "True")) (auc[r.image_id] ??= {})[r.condition] = Number(r.auc);
const diffs = Object.values(auc).map((a) => a.edge - a.center_shrunk);

// Histogram as in the paper's Figure 1a: bins of 0.02 on [-0.4, 0.4]; values outside go in the end bins.
const BIN = 0.02, MIN = -0.4, NBINS = 40;
const counts = new Array(NBINS).fill(0);
for (const d of diffs) counts[Math.min(NBINS - 1, Math.max(0, Math.floor((d - MIN) / BIN)))]++;
const outside = diffs.filter((d) => d < MIN || d > -MIN).length;

const s = csv("summary.csv"), cc = csv("summary_confidence_control.csv");
const med = (name) => ({
  value: pick(s, "auc", name, "median_diff"), low: pick(s, "auc", name, "ci_low"), high: pick(s, "auc", name, "ci_high"),
});
const sorted = [...diffs].sort((a, b) => a - b);
const recomputedMedian = (sorted[385] + sorted[386]) / 2;

const data = {
  source: { repo: "Ashwin-Projects/yolo-reliability-shift-attacks", branch: "rapid-comparison-protocol", commit,
    files: ["targets.csv", "summary.csv", "summary_confidence_control.csv"] },
  n: diffs.length,
  histogram: { binWidth: BIN, min: MIN, max: -MIN, counts, outside },
  primary: med("edge - center_shrunk"),
  estimates: {
    edgeVsSameSizeMedian: med("edge - center_shrunk"),
    edgeVsSameSizeIntercept: {
      value: pick(cc, "regression_auc_on_clean_conf", "edge - center_shrunk", "intercept", "section"),
      low: pick(cc, "regression_auc_on_clean_conf", "edge - center_shrunk", "intercept_ci_low", "section"),
      high: pick(cc, "regression_auc_on_clean_conf", "edge - center_shrunk", "intercept_ci_high", "section"),
    },
    edgeVsOriginalMedian: med("edge - center"),
    sameSizeVsOriginalMedian: med("center_shrunk - center"),
  },
};

// Checks against the paper (Figure 1 caption, Table 1, Section 4).
const assert = (ok, what) => { if (!ok) throw new Error(`check failed: ${what}`); };
assert(data.n === 772, "n = 772");
assert(counts.reduce((a, b) => a + b, 0) === 772, "every person counted once");
assert(outside === 12, "12 differences outside +-0.4");
assert(Math.abs(recomputedMedian - data.primary.value) < 1e-12, "median recomputed from targets.csv equals summary.csv");
assert(diffs.filter((d) => d < 0).length === 481 && diffs.filter((d) => d > 0).length === 291, "481 smaller / 291 larger");

writeFileSync("src/content/figures/fisheye-auc.json", JSON.stringify(data, null, 2) + "\n");
console.log("wrote src/content/figures/fisheye-auc.json", JSON.stringify(data.estimates));
