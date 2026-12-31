import { liverPart } from "../src/liverParts.js";
import { readFileSync } from "node:fs";
import { kneeGroup, renalSeries, kidneySide } from "../src/atlasParts.js";
import { checkTrace } from "./trace-check.mjs";
import { surfaces } from "./section-audit.mjs";
import { slice, joinSections } from "../src/section.js";
import { sectionUnion } from "../src/sectionUnion.js";
import { Box3 } from "three";

const reasons = {};
const sweep = process.argv.includes("--liver-sweep");
const fractions = sweep
  ? Array.from({ length: 999 }, (_, i) => (i + 1) / 1000)
  : [0.25, 0.5, 0.75];
// Stream unposed full-resolution HRA sections to the independent GEOS check.
for (const sex of ["f", "m"]) {
  const parts =
    sweep || process.argv.includes("--parts")
      ? JSON.parse(readFileSync("public/" + sex + ".json"))
      : null;
  const groups = Map.groupBy(surfaces(sex, false, false), (s) => {
    if (!parts) return s.group;
    const entry = parts[s.index - 1];
    return liverPart({ ...entry, sex })
      ? "liver_segments"
      : kneeGroup(entry) || renalSeries(entry);
  });
  if (parts) {
    const kidneys = Map.groupBy([...groups.values()].flat(), (s) =>
      kidneySide(parts[s.index - 1]),
    );
    groups.delete("");
    if (groups.size !== 11 || groups.get("liver_segments")?.length !== 10)
      throw Error("Missing knee, hepatic or renal group");
    for (const side of ["kidney_L", "kidney_R"]) {
      const members = kidneys.get(side);
      if (!members?.length) throw Error("Missing kidney");
      groups.set(side, members);
    }
  }
  for (const [name, rows] of groups) {
    if (rows.length < 2 || (sweep && name !== "liver_segments")) continue;
    const box = new Box3();
    for (const { mesh } of rows) box.union(mesh.geometry.boundingBox);
    for (const axis of [0, 1, 2])
      for (const fraction of fractions) {
        const min = box.min.getComponent(axis),
          max = box.max.getComponent(axis);
        const offset = min + (max - min) * fraction;
        const sets = [],
          traces = [];
        let invalid = 0;
        for (const { mesh, index } of rows) {
          if (parts) mesh.userData = { ...parts[index - 1], sex, full: true };
          const b = mesh.geometry.boundingBox;
          if (
            offset < b.min.getComponent(axis) ||
            offset > b.max.getComponent(axis)
          )
            continue;
          const diagnostic = { trace: true };
          const r = slice(mesh, axis, offset, false, diagnostic);
          if (r) sets.push(r.polygons);
          else if (diagnostic.reason !== "No intersection") {
            diagnostic.outline.independent = checkTrace(
              mesh,
              axis,
              offset,
              diagnostic.outline,
            );
            reasons[diagnostic.reason] = (reasons[diagnostic.reason] ?? 0) + 1;
            if (diagnostic.reason === "Open contour")
              traces.push(diagnostic.outline);
            invalid++;
          }
        }
        const joins = joinSections(traces, axis, offset);
        for (const { members, result } of joins) {
          sets.push(result.polygons);
          invalid -= members.length;
        }
        let cm2 = null,
          shared = null;
        if (sets.length > 1) {
          try {
            ({ cm2, shared } = sectionUnion({
              sets,
              axis,
              offset,
              reverse: false,
            }));
          } catch {
            /* Record withheld unions for review. */
          }
        }
        const row = {
          sex,
          name,
          axis: "xyz"[axis],
          fraction,
          offset,
          invalid,
          rawLiver:
            name === "liver_segments"
              ? joins.flatMap((j) => j.members.flatMap((t) => t.independent))
              : undefined,
          lines: joins.map((j) =>
            j.members.flatMap((trace) =>
              trace.independent.map((segment) =>
                segment.map((point) => {
                  const key = point
                    .map((value) => Math.round(value * 1e9))
                    .join(",");
                  const snap = j.corrections.get(trace)?.get(key);
                  return snap ? snap.map((value) => value / 1e9) : point;
                }),
              ),
            ),
          ),
          gapMicrometres: Math.max(0, ...joins.map((j) => j.largestGap * 1e6)),
          joinedAreas: joins.map((j) => j.result.cm2),
          joined: joins.length,
          recovered: joins.reduce((n, j) => n + j.members.length, 0),
          cm2,
          shared,
          sets,
        };
        if (!process.stdout.write(JSON.stringify(row) + "\n"))
          await new Promise((resolve) => process.stdout.once("drain", resolve));
      }
  }
}

console.error("Verified traces", reasons);
