import { liverPart } from "./liverParts.js";

import pairs from "./maleLiverPairs.json" with { type: "json" };

// Only audited directed edges qualify for the extended tolerance.
// Keep the original 3 micrometre rule at junctions of these source patches.
const neighbors = new Set([
  "caudate_lobe_of_liver/left_posterolateral_segment",
  "left_anterolateral_segment/left_inferomedial_segment",
  "left_anterolateral_segment/quadrate_lobe_of_liver",
]);
// Recheck distances on the current pose in metres.
const maleEdges = new Set(pairs);
// These two residual three-edge cycles each span three different patches.
// The caudate/quadrate interface has just one exact anchor. Only its
// anchored subedge qualifies. Never extrapolate to the rest of the edge.
const subdivisions = new Map([
  ["caudate_lobe_of_liver:57:56", new Set(["quadrate_lobe_of_liver:521:541"])],
  [
    "right_anteroinferior_segment:1886:1899",
    new Set(["caudate_lobe_of_liver:612:611", "quadrate_lobe_of_liver:93:543"]),
  ],
  [
    "left_superiomedial_segment:405:430",
    new Set([
      "left_anterolateral_segment:457:853",
      "left_inferomedial_segment:280:279",
    ]),
  ],
]);

// Bound both absolute displacement and the difference between edge vectors.
// Short, nearly translated edges can have a large gap relative to length.
export function alignedPair(first, last, gap, length) {
  const drift = Math.hypot(
    ...[0, 1, 2].map((i) => first[i + 3] - first[i] - last[i + 3] + last[i]),
  );
  return (
    gap <= 75e-6 &&
    (gap <= 0.03 * length || (gap < 0.5 * length && drift <= 0.04 * length))
  );
}

function subdivisionGap(long, short) {
  const a = long.edge.split(",").map(Number),
    b = short.edge.split(",").map(Number);
  const sameStart = a.slice(0, 3).every((v, i) => v === b[i]);
  if (!sameStart && !a.slice(3).every((v, i) => v === b[i + 3])) return null;
  const u = [0, 1, 2].map((i) => a[i + 3] - a[i]);
  const v = [0, 1, 2].map((i) => b[i + (sameStart ? 3 : 0)] - a[i]);
  const t =
    u.reduce((sum, x, i) => sum + x * v[i], 0) /
    u.reduce((sum, x) => sum + x * x, 0);
  if (!(t > 0 && t < 1)) return null;
  const d = Math.hypot(...v.map((x, i) => x - t * u[i]));
  return d <= 75e-6 ? d : null;
}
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
  const ids = [a, b].map((s) => s.trace.liverSource + ":" + s.sourceEdge);
  const sub = subdivisions.get(ids[0])?.has(ids[1])
    ? [a, b]
    : subdivisions.get(ids[1])?.has(ids[0])
      ? [b, a]
      : null;
  const key = ids.sort().join("/");
  const female = femaleEdges.has(key),
    paired = maleEdges.has(key);
  if (
    !a.boundary ||
    !b.boundary ||
    !a.trace.liverSource ||
    !b.trace.liverSource ||
    (!female &&
      !paired &&
      !sub &&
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
  if (sub) {
    const distance = subdivisionGap(...sub);
    return distance !== null && cutGap <= 75e-6
      ? Math.max(distance, cutGap)
      : null;
  }
  if (paired)
    return cutGap <= 75e-6 &&
      alignedPair(first, last, gap, Math.min(length, otherLength))
      ? Math.max(gap, cutGap)
      : null;
  const tolerance = female ? 1e-9 : 3e-6;
  return gap <= tolerance &&
    cutGap <= tolerance &&
    gap <= 0.01 * Math.min(length, otherLength)
    ? Math.max(gap, cutGap)
    : null;
}
