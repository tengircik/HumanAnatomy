import clipping from "polygon-clipping";
import { ShapeUtils, Vector2 } from "three";

// Combine subtrees in pairs. A point has coverage >= 2 if either subtree
// already covers it twice, or each subtree covers it at least once.
function combine(sets, lo, hi) {
  if (hi - lo === 1) return { footprint: sets[lo], overlap: [] };
  const mid = (lo + hi) >> 1;
  const a = combine(sets, lo, mid),
    b = combine(sets, mid, hi);
  const both = clipping.intersection(a.footprint, b.footprint);
  const parts = [a.overlap, b.overlap, both].filter((x) => x.length);
  return {
    footprint: clipping.union(a.footprint, b.footprint),
    overlap: parts.length > 1 ? clipping.union(...parts) : (parts[0] ?? []),
  };
}

function area(polys) {
  let sum = 0;
  for (const polygon of polys)
    for (const [i, ring] of polygon.entries()) {
      const base = ring[0];
      let twice = 0;
      for (let j = 2; j < ring.length; j++) {
        const a = ring[j - 1],
          b = ring[j];
        twice +=
          (a[0] - base[0]) * (b[1] - base[1]) -
          (b[0] - base[0]) * (a[1] - base[1]);
      }
      sum += (i ? -1 : 1) * Math.abs(twice) * 5000;
    }
  return sum;
}

export function sectionUnion({ sets, axis, offset, reverse }) {
  if (!sets.length) throw Error("No contours");
  const { footprint, overlap } = combine(sets, 0, sets.length);
  const cm2 = area(footprint),
    shared = area(overlap),
    vertices = [];
  let triangles = 0;
  for (const polygon of overlap) {
    const [outer, ...holes] = polygon.map((r) =>
      r.slice(0, -1).map((p) => new Vector2(...p)),
    );
    const coords = outer.concat(...holes);
    for (const face of ShapeUtils.triangulateShape(outer, holes)) {
      triangles += Math.abs(ShapeUtils.area(face.map((i) => coords[i]))) * 1e4;
      for (const i of face) {
        const p = [];
        p[axis] = offset + (reverse ? 1 : -1) * 0.000005;
        p[(axis + 1) % 3] = coords[i].x;
        p[(axis + 2) % 3] = coords[i].y;
        vertices.push(...p);
      }
    }
  }
  if (!(
    cm2 > 0 &&
    shared >= 0 &&
    shared <= cm2 + 1e-7 &&
    Math.abs(triangles - shared) <= Math.max(1e-7, shared * 1e-4)
  ))
    throw Error("Inconsistent union");
  return { cm2, shared, vertices: new Float32Array(vertices) };
}
