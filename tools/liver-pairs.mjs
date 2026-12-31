import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { Vector3 } from "three";
import { surfaces } from "./section-audit.mjs";
import { alignedPair } from "../src/liverSeams.js";
import { liverPart } from "../src/liverParts.js";

// Extract unmatched directed edges after removing the exact reversed pairs
// across all ten source patches. Match 3D vertices before considering any cut.
export function maleLiverPairs() {
  const parts = JSON.parse(readFileSync("public/m.json"));
  const edges = new Map();
  for (const { mesh, index, name } of surfaces("m", false, false)) {
    if (!liverPart({ ...parts[index - 1], sex: "m" })) continue;
    const indices = mesh.geometry.index.array;
    const vertex = (i) =>
      mesh.getVertexPosition(i, new Vector3()).toArray().join(",");
    for (let i = 0; i < indices.length; i++) {
      const a = indices[i],
        b = indices[i % 3 === 2 ? i - 2 : i + 1];
      const start = vertex(a),
        end = vertex(b);
      if (edges.delete(end + "/" + start)) continue;
      const id = start + "/" + end;
      if (edges.has(id)) throw Error("Duplicate directed liver edge");
      edges.set(id, { start, end, key: name + ":" + a + ":" + b, name });
    }
  }
  const next = new Map(),
    prev = new Map(),
    points = new Map();
  for (const { start, end } of edges.values()) {
    if (next.has(start) || prev.has(end))
      throw Error("Branched liver boundary");
    next.set(start, end);
    prev.set(end, start);
    points.set(start, new Vector3(...start.split(",").map(Number)));
  }
  const nearest = new Map();
  for (const [key, p] of points) {
    const candidates = [...points]
      .filter(([k]) => k !== key)
      .map(([k, q]) => [k, p.distanceTo(q)])
      .sort((a, b) => a[1] - b[1]);
    if (candidates[0][1] < candidates[1][1] && candidates[0][1] <= 75e-6)
      nearest.set(key, candidates[0][0]);
  }
  const pairs = new Map();
  for (const [a, b] of nearest) if (nearest.get(b) === a) pairs.set(a, b);
  const result = [];
  for (const { start, end, key, name } of edges.values()) {
    const a = pairs.get(end),
      b = pairs.get(start);
    const other = edges.get(a + "/" + b);
    if (!other || other.name === name || key >= other.key) continue;
    // Require continuation along the reversed chain on at least one side.
    if (
      pairs.get(prev.get(start)) !== next.get(b) &&
      pairs.get(next.get(end)) !== prev.get(a)
    )
      continue;
    const length = (i, j) => points.get(i).distanceTo(points.get(j));
    const gap = Math.max(length(start, b), length(end, a));
    if (
      !alignedPair(
        [start, end].flatMap((k) => points.get(k).toArray()),
        [b, a].flatMap((k) => points.get(k).toArray()),
        gap,
        Math.min(length(start, end), length(a, b)),
      )
    )
      continue;
    result.push(key + "/" + other.key);
  }
  return result.sort();
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  writeFileSync(
    "src/maleLiverPairs.json",
    JSON.stringify(maleLiverPairs(), null, 2) + "\n",
  );
