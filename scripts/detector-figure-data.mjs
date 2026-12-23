// Build the detector card's chart data from the study's committed results table. Values are copied, never edited.
// Source: github.com/Ashwin-Projects/yolo11n-detector-reliability, results/table.csv
// (columns used: condition, recall_025, mean_conf_tp; the same values the report's Figure 1 plots).
// Usage: node scripts/detector-figure-data.mjs <path to table.csv> <commit>
import { readFileSync, writeFileSync } from "node:fs";

const [file, commit] = process.argv.slice(2);
if (!file || !commit) throw new Error("usage: node scripts/detector-figure-data.mjs <table.csv> <commit>");
const [head, ...lines] = readFileSync(file, "utf8").trim().split(/\r?\n/);
const keys = head.split(",");
const rows = lines.map((l) => Object.fromEntries(l.split(",").map((v, i) => [keys[i], v])));
const point = (condition) => {
  const r = rows.find((x) => x.condition === condition);
  if (!r) throw new Error(`missing condition ${condition}`);
  return { condition, recall: Number(r.recall_025), meanConfTp: Number(r.mean_conf_tp) };
};

// One panel per corruption family, from clean to the strongest level (fisheye has two levels).
const families = [
  { key: "blur", label: "Blur", prefix: "gaussian_blur", levels: 3 },
  { key: "noise", label: "Noise", prefix: "gaussian_noise", levels: 3 },
  { key: "lowLight", label: "Low light", prefix: "low_light", levels: 3 },
  { key: "jpeg", label: "JPEG", prefix: "jpeg", levels: 3 },
  { key: "fisheye", label: "Fisheye", prefix: "fisheye", levels: 2 },
].map((f) => ({ key: f.key, label: f.label, points: [point("clean"), ...Array.from({ length: f.levels }, (_, i) => point(`${f.prefix}_s${i + 1}`))] }));

const data = { source: { repo: "Ashwin-Projects/yolo11n-detector-reliability", commit, file: "results/table.csv" }, families };
writeFileSync("src/content/figures/detector-silent.json", JSON.stringify(data, null, 2) + "\n");
console.log(families.map((f) => `${f.label}: ${f.points.map((p) => `${(100 * p.recall).toFixed(1)}%/${p.meanConfTp.toFixed(3)}`).join(" ")}`).join("\n"));
