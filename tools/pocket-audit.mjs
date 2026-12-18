import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import scans from "../src/activeSites.json" with { type: "json" };
import { pocketCheck } from "../src/pocketCheck.js";

const rows = [
  [
    "PDB",
    "Stage",
    "Frame",
    "Closest protein residue",
    "Protein atom",
    "Reactant atom",
    "Max gradient Eh/A",
    "Distance A",
    "Below 2 A",
    "Below 2.5 A",
    "Breaking order",
    "Forming order",
    "Proton donor order",
    "Proton acceptor order",
  ],
];
const pair = (a, b) => Math.min(a, b) + "-" + Math.max(a, b);
for (const scan of scans) {
  const exchanges = new Set(scan.pairs.map(([a, b]) => pair(a, b)));
  const graph = (f) =>
    f.bonds
      .filter(([a, b, order]) => order > 0.5 && !exchanges.has(pair(a, b)))
      .map(([a, b]) => pair(a, b))
      .sort();
  const initial = graph(scan.frames[0]);
  const distances = [];
  for (const [step, f] of scan.frames.entries()) {
    assert.deepEqual(
      graph(f),
      initial,
      scan.code +
        " stage " +
        scan.step +
        " frame " +
        step +
        " changed a spectator bond",
    );
    const near = pocketCheck(scan, f);
    assert.ok(Number.isFinite(near.distance));
    distances.push(near.distance);
    rows.push([
      scan.code,
      scan.step,
      step,
      near.residue,
      near.name,
      scan.elements[near.i] + (near.i + 1),
      f.maxGradient,
      near.distance.toFixed(5),
      near.distance < 2,
      near.distance < 2.5,
      ...f.order.map((v) => v || "<=0.04"),
    ]);
  }
  console.log(
    scan.code,
    scan.step,
    "minimum A",
    Math.min(...distances).toFixed(3),
    "below 2 A",
    distances.filter((x) => x < 2).length,
    "below 2.5 A",
    distances.filter((x) => x < 2.5).length,
  );
}
writeFileSync(
  new URL("../docs/pocket-audit.csv", import.meta.url),
  rows.map((r) => r.join(",")).join("\n") + "\n",
);
