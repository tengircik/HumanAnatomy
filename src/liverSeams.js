import { liverPart } from "./liverParts.js";

// Male HRA source seams reviewed in the full-detail liver assembly. Match
// both ends of a 3D edge as well as the cut position. Units are metres.
export const liverSeamTolerance = 0.000003;
const neighbors = new Set([
  "caudate_lobe_of_liver/left_posterolateral_segment",
  "left_anterolateral_segment/left_inferomedial_segment",
  "left_anterolateral_segment/quadrate_lobe_of_liver",
]);
// Two directed pairs in the full male buffers. Adjacent boundary vertices
// follow the reverse chain on the other patch (see the topology test).
const reviewedEdges = new Set([
  "caudate_lobe_of_liver:1413:320/left_posterolateral_segment:134:135",
  "left_anterolateral_segment:847:419/quadrate_lobe_of_liver:333:334",
]);
// Female segments I and III share a reversed boundary chain. Their middle
// vertex differs by 2.36e-11 m, below the 1 nm section grid.
const femaleEdges = new Set([
  "f/caudate_lobe:2669:2671/f/left_anterolateral_segment:254:151",
  "f/caudate_lobe:2671:2746/f/left_anterolateral_segment:252:254",
]);
const boundaryEdges = new WeakMap();
const edgeKey = (a, b) => (a < b ? a + ":" + b : b + ":" + a);

export function liverBoundaryEdge(geometry, a, b) {
  const index = geometry.index;
  if (!index) return false;
  let boundary = boundaryEdges.get(geometry);
  if (!boundary) {
    const counts = new Map();
    for (let i = 0; i < index.count; i += 3) {
      const triangle = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      for (let side = 0; side < 3; side++) {
        const key = edgeKey(triangle[side], triangle[(side + 1) % 3]);
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    }
    boundary = new Set();
    for (const [key, count] of counts) if (count === 1) boundary.add(key);
    boundaryEdges.set(geometry, boundary);
  }
  return boundary.has(edgeKey(a, b));
}

export function liverSeamSource(record) {
  if (!record.full || !record.path || !liverPart(record)) return "";
  if (record.sex === "m") return record.name;
  if (
    record.sex === "f" &&
    ["caudate_lobe", "left_anterolateral_segment"].includes(record.name)
  )
    return "f/" + record.name;
  return "";
}

export function liverSeamGap(a, b) {
  const key = [a, b]
    .map((s) => s.trace.liverSource + ":" + s.sourceEdge)
    .sort()
    .join("/");
  const female = femaleEdges.has(key);
  if (
    !a.boundary ||
    !b.boundary ||
    !a.trace.liverSource ||
    !b.trace.liverSource ||
    (!female &&
      !neighbors.has(
        [a.trace.liverSource, b.trace.liverSource].sort().join("/"),
      ))
  )
    return null;
  if (a.ascending === b.ascending || a.trace === b.trace) return null;
  const first = a.edge.split(",").map(Number);
  const last = b.edge.split(",").map(Number);
  const ends = [0, 3].map((i) =>
    Math.hypot(
      first[i] - last[i],
      first[i + 1] - last[i + 1],
      first[i + 2] - last[i + 2],
    ),
  );
  const gap = Math.max(...ends);
  const length = Math.hypot(
    first[0] - first[3],
    first[1] - first[4],
    first[2] - first[5],
  );
  const otherLength = Math.hypot(
    last[0] - last[3],
    last[1] - last[4],
    last[2] - last[5],
  );
  const split = [a.key, b.key].map((key) => key.split(",").map(Number));
  const cutGap =
    Math.hypot(split[0][0] - split[1][0], split[0][1] - split[1][1]) / 1e9;
  const tolerance = female
    ? 1e-9
    : reviewedEdges.has(key)
      ? 25e-6
      : liverSeamTolerance;
  return gap <= tolerance &&
    cutGap <= tolerance &&
    gap <= 0.01 * Math.min(length, otherLength)
    ? Math.max(gap, cutGap)
    : null;
}
