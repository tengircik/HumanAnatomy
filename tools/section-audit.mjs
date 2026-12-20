// Independent check of full-detail HRA sections using projected surface flux.
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { BufferGeometry, BufferAttribute, Mesh } from "three";
import { slice } from "../src/section.js";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

// The signed projection of a closed boundary vanishes. Sum the contribution
// below the plane. The missing cap cancels it. No contour stitching is used.
export function projectedArea(geometry, axis, level) {
  const p = geometry.attributes.position.array,
    indices = geometry.index.array;
  const u = (axis + 1) % 3,
    v = (axis + 2) % 3;
  let total = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const a = 3 * indices[i],
      b = 3 * indices[i + 1],
      c = 3 * indices[i + 2];
    let lo = p[a + axis],
      mid = p[b + axis],
      hi = p[c + axis];
    if (lo > mid) [lo, mid] = [mid, lo];
    if (mid > hi) [mid, hi] = [hi, mid];
    if (lo > mid) [lo, mid] = [mid, lo];
    if (level <= lo) continue;
    const fraction =
      level >= hi
        ? 1
        : level < mid
          ? (level - lo) ** 2 / ((mid - lo) * (hi - lo))
          : 1 - (hi - level) ** 2 / ((hi - lo) * (hi - mid));
    const cross =
      (p[b + u] - p[a + u]) * (p[c + v] - p[a + v]) -
      (p[b + v] - p[a + v]) * (p[c + u] - p[a + u]);
    total += cross * fraction;
  }
  return Math.abs(total) * 5000;
}

export function* surfaces(sex, overview = false, closedOnly = true) {
  const meta = JSON.parse(readFileSync("public/" + sex + ".json"));
  for (const system of overview
    ? ["overview"]
    : new Set(meta.map((d) => d.system))) {
    const buf = gunzipSync(
      readFileSync("public/" + sex + "-" + system + ".bin"),
    );
    let offset = 0;
    for (const [i, d] of meta.entries()) {
      if (!overview && d.system !== system) continue;
      const n = buf.readUInt32LE(offset),
        t = buf.readUInt32LE(offset + 4);
      offset += 8;
      const base = buf.byteOffset + offset;
      offset += 12 * (n + t);
      if (closedOnly && !Object.hasOwn(d.metrics, "volume")) continue;
      const g = new BufferGeometry();
      g.setAttribute(
        "position",
        new BufferAttribute(new Float32Array(buf.buffer, base, 3 * n), 3),
      );
      g.setIndex(
        new BufferAttribute(
          new Uint32Array(buf.buffer, base + 12 * n, 3 * t),
          1,
        ),
      );
      g.computeBoundingBox();
      yield {
        mesh: new Mesh(g),
        name: d.name,
        group: d.path[0],
        system,
        index: i + 1,
      };
    }
    assert.equal(offset, buf.length);
  }
}

export function auditSections() {
  const rows = [
    [
      "Assembly",
      "HRA index",
      "System",
      "Surface",
      "Axis",
      "Fraction",
      "Flux cm2",
      "Cap cm2",
      "Result",
      "Reason",
      "Overview cap cm2",
      "Overview reason",
      "Overview minus full cm2",
      "Triangle count changed",
    ],
  ];
  const counts = {};
  const differences = [];
  for (const sex of ["f", "m"]) {
    const preview = new Map(
      [...surfaces(sex, true)].map((r) => [r.index, r.mesh]),
    );
    for (const { mesh, name, system, index } of surfaces(sex)) {
      const { min, max } = mesh.geometry.boundingBox;
      const low = preview.get(index);
      const changed = low.geometry.index.count !== mesh.geometry.index.count;
      for (let axis = 0; axis < 3; axis++) {
        for (const step of [0.25, 0.5, 0.75]) {
          const level =
            min.getComponent(axis) * (1 - step) + max.getComponent(axis) * step;
          const ref = projectedArea(mesh.geometry, axis, level);
          const diagnostic = {};
          const result = slice(mesh, axis, level, false, diagnostic);
          const issue = {};
          const sample = slice(low, axis, level, false, issue);
          const delta = sample && result ? sample.cm2 - result.cm2 : null;
          if (changed && delta !== null) differences.push(Math.abs(delta));
          const status = !result
            ? ref < 1e-8
              ? "No net area"
              : "Withheld"
            : Math.abs(result.cm2 - ref) <= Math.max(1e-7, 1e-4 * ref)
              ? "Agreement"
              : "Review";
          counts[status] = (counts[status] || 0) + 1;
          rows.push([
            sex,
            index,
            system,
            name,
            "xyz"[axis],
            step,
            ref.toFixed(9),
            result?.cm2.toFixed(9) ?? "",
            status,
            diagnostic.reason,
            sample?.cm2.toFixed(9) ?? "",
            issue.reason,
            delta?.toFixed(9) ?? "",
            changed,
          ]);
        }
      }
    }
  }
  differences.sort((a, b) => a - b);
  return { counts, rows, differences };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const { counts, rows, differences } = auditSections();
  console.log(
    "Different triangle count, paired areas",
    differences.length,
    "median and p95 absolute delta (cm²)",
    ...[0.5, 0.95].map(
      (q) => differences[Math.ceil(q * differences.length) - 1],
    ),
  );
  writeFileSync(
    "docs/section-audit.csv",
    rows
      .map((row) => row.map((v) => JSON.stringify(String(v))).join(","))
      .join("\n") + "\n",
  );
  console.log(counts, rows.length - 1);
  assert.equal(
    counts.Review ?? 0,
    0,
    "Cap area disagrees with projected surface flux",
  );
}
