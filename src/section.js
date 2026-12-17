import {
  Vector2,
  Vector3,
  ShapeUtils,
  BufferGeometry,
  Float32BufferAttribute,
  MeshBasicMaterial,
  DoubleSide,
  Mesh,
} from "three";

// Reject open or branching contours. Nested loops alternate solid and void.
export function slice(mesh, axis, offset, reverse = false) {
  const g = mesh.geometry,
    index = g.index,
    positions = g.attributes.position;
  const n = index?.count ?? positions.count;
  const u = (axis + 1) % 3,
    v = (axis + 2) % 3;
  const points = new Map(),
    edges = new Map(),
    tri = [new Vector3(), new Vector3(), new Vector3()];
  mesh.updateWorldMatrix(true, false);
  const project = (a, b) => {
    const t =
      (offset - a.getComponent(axis)) /
      (b.getComponent(axis) - a.getComponent(axis));
    const p = new Vector2(a.getComponent(u), a.getComponent(v)).lerp(
      new Vector2(b.getComponent(u), b.getComponent(v)),
      t,
    );
    const key = Math.round(p.x * 1e7) + "," + Math.round(p.y * 1e7);
    points.set(key, p);
    return key;
  };
  for (let i = 0; i < n; i += 3) {
    for (let j = 0; j < 3; j++)
      mesh
        .getVertexPosition(index ? index.getX(i + j) : i + j, tri[j])
        .applyMatrix4(mesh.matrixWorld);
    let first;
    for (let j = 0; j < 3; j++) {
      const a = tri[j],
        b = tri[(j + 1) % 3];
      const belowA = a.getComponent(axis) < offset,
        belowB = b.getComponent(axis) < offset;
      if (belowA === belowB) continue;
      const key = project(a, b);
      if (first === undefined) {
        first = key;
        continue;
      }
      if (first === key) break;
      for (const [x, y] of [
        [first, key],
        [key, first],
      ]) {
        if (!edges.has(x)) edges.set(x, new Set());
        edges.get(x).add(y);
      }
    }
  }
  if (!edges.size || [...edges.values()].some((e) => e.size !== 2)) return null;
  const loops = [];
  while (edges.size) {
    const start = edges.keys().next().value,
      ring = [];
    let prev = null,
      key = start;
    do {
      const edge = edges.get(key);
      if (!edge) return null;
      ring.push(points.get(key));
      edges.delete(key);
      const [a, b] = edge;
      [prev, key] = [key, prev === a ? b : a];
    } while (key !== start);
    if (ring.length < 3) return null;
    loops.push({
      ring,
      area: Math.abs(ShapeUtils.area(ring)),
      depth: 0,
      holes: [],
    });
  }
  function contains(ring, p) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i],
        b = ring[j];
      if (
        a.y > p.y !== b.y > p.y &&
        p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x
      )
        inside = !inside;
    }
    return inside;
  }
  loops.sort((a, b) => b.area - a.area);
  const vertices = [];
  let area = 0;
  for (let i = 0; i < loops.length; i++) {
    const loop = loops[i];
    for (let j = i - 1; j >= 0; j--) {
      const parent = loops[j];
      if (!contains(parent.ring, loop.ring[0])) continue;
      loop.depth = parent.depth + 1;
      if (loop.depth % 2) parent.holes.push(loop.ring);
      break;
    }
    area += loop.area * (loop.depth % 2 ? -1 : 1);
  }
  let filled = 0;
  for (const { ring, depth, holes } of loops) {
    if (depth % 2) continue;
    const coords = ring.concat(...holes);
    for (const face of ShapeUtils.triangulateShape(ring, holes)) {
      filled += Math.abs(ShapeUtils.area(face.map((i) => coords[i])));
      for (const id of face) {
        const a = [];
        a[axis] = offset + (reverse ? 1 : -1) * 0.000005;
        a[u] = coords[id].x;
        a[v] = coords[id].y;
        vertices.push(...a);
      }
    }
  }
  if (!(area > 0) || Math.abs(filled - area) > area * 1e-4) return null;
  return { vertices, cm2: area * 1e4 };
}

export function sectionCap(scene) {
  const cap = new Mesh(
    new BufferGeometry(),
    new MeshBasicMaterial({ color: 0xe9a263, side: DoubleSide }),
  );
  cap.visible = false;
  scene.add(cap);
  let last = "",
    message = "";
  return (mesh, axis, offset, reverse) => {
    cap.visible = false;
    if (!mesh || axis < 0 || offset === null) return "";
    mesh.updateWorldMatrix(true, false);
    const signature = [
      mesh.uuid,
      mesh.geometry.uuid,
      mesh.matrixWorld.elements,
      mesh.morphTargetInfluences,
      axis,
      offset,
      reverse,
    ].join("/");
    if (signature !== last) {
      last = signature;
      const result = slice(mesh, axis, offset, reverse);
      cap.geometry.dispose();
      cap.geometry = new BufferGeometry();
      if (result)
        cap.geometry.setAttribute(
          "position",
          new Float32BufferAttribute(result.vertices, 3),
        );
      message = result
        ? result.cm2.toPrecision(4) + " cm²"
        : "No closed contour";
    }
    cap.visible = !!cap.geometry.attributes.position;
    return message;
  };
}
