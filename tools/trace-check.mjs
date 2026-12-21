import { Vector3, Plane, Line3 } from "three";
import assert from "node:assert/strict";

// Reconstruct a set of unordered segments from the source triangles using
// Three's plane/line intersection. No graph traversal or cap triangulation.
export function checkTrace(mesh, axis, offset, outline) {
  const p = mesh.geometry.attributes.position,
    indices = mesh.geometry.index.array;
  const plane = new Plane(new Vector3().setComponent(axis, 1), -offset);
  const line = new Line3(),
    hit = new Vector3();
  const axes = [0, 1, 2].filter((i) => i !== axis);
  const key = (v) =>
    axes.map((i) => Math.round(v.getComponent(i) * 1e9)).join(",");
  const pair = (a, b) => [a, b].sort().join("/");
  const lines = [];
  const segments = new Map(),
    degree = new Map();
  const v = [new Vector3(), new Vector3(), new Vector3()];
  for (let i = 0; i < indices.length; i += 3) {
    const distances = v.map((a, j) =>
      plane.distanceToPoint(a.fromBufferAttribute(p, indices[i + j])),
    );
    if (distances.every((d) => d < 0) || distances.every((d) => d >= 0))
      continue;
    const points = [];
    for (let j = 0; j < 3; j++) {
      const k = (j + 1) % 3;
      if (distances[j] < 0 === distances[k] < 0) continue;
      assert(plane.intersectLine(line.set(v[j], v[k]), hit));
      points.push(hit.clone());
    }
    const [a, b] = points.map(key);
    if (a === b || segments.has(pair(a, b))) continue;
    lines.push(
      points.map((v) =>
        [(axis + 1) % 3, (axis + 2) % 3].map(
          (k) => Math.round(v.getComponent(k) * 1e9) / 1e9,
        ),
      ),
    );
    segments.set(pair(a, b), points[0].distanceTo(points[1]));
    for (const id of [a, b]) degree.set(id, (degree.get(id) ?? 0) + 1);
  }
  assert(segments.size > 0);
  assert.equal(outline.vertices.length, segments.size * 6);
  assert.equal(
    outline.ends,
    [...degree.values()].filter((n) => n === 1).length,
  );
  const mm = [...segments.values()].reduce((a, b) => a + b, 0) * 1000;
  assert(Math.abs(mm - outline.mm) < 1e-5);
  for (let i = 0; i < outline.vertices.length; i += 6) {
    const id = pair(
      ...[i, i + 3].map((j) => key(hit.fromArray(outline.vertices, j))),
    );
    assert(segments.delete(id), "Unexpected trace segment " + id);
  }
  assert.equal(segments.size, 0);
  return lines;
}
