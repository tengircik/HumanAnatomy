import {
  Color,
  LineBasicMaterial,
  LineSegments,
  Box3,
  Vector2,
  Vector3,
  ShapeUtils,
  BufferGeometry,
  Float32BufferAttribute,
  MeshBasicMaterial,
  DynamicDrawUsage,
  DoubleSide,
  Mesh,
} from "three";
import {
  liverBoundaryEdge,
  liverSeamGap,
  liverSeamSource,
} from "./liverSeams.js";

// Classify each vertex once in the current pose. Only crossing triangles
// need full three-component positions and contour topology.
const sides = new WeakMap();
function classify(mesh, axis, offset) {
  const g = mesh.geometry,
    pos = g.attributes.position;
  if (
    mesh.isSkinnedMesh ||
    mesh.getVertexPosition !== Mesh.prototype.getVertexPosition
  )
    return null;
  const matrix = mesh.matrixWorld.elements;
  if (
    matrix[axis + 4 * ((axis + 1) % 3)] ||
    matrix[axis + 4 * ((axis + 2) % 3)]
  )
    return null;
  const scale = matrix[axis * 5],
    shift = matrix[axis + 12];
  let tags = sides.get(g);
  if (!tags || tags.length !== pos.count) {
    tags = new Uint8Array(pos.count);
    sides.set(g, tags);
  }
  const morph = g.morphAttributes.position;
  for (let i = 0; i < pos.count; i++) {
    const base = pos.getComponent(i, axis);
    let delta = 0;
    if (morph)
      for (let k = 0; k < morph.length; k++) {
        const w = mesh.morphTargetInfluences[k];
        if (w)
          delta +=
            w *
            (morph[k].getComponent(i, axis) -
              (g.morphTargetsRelative ? 0 : base));
      }
    tags[i] = (base + delta) * scale + shift < offset;
  }
  return tags;
}

// Sweep in the section plane. Reject touching or crossing non-neighbor
// edges, including intersections between otherwise well-formed rings.
function intersects(loops, open = false) {
  const segments = [];
  const orient = (p, q, r) =>
    (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  for (const { ring } of loops)
    for (let i = 0; i < ring.length - Number(open); i++) {
      const a = ring[i],
        b = ring[(i + 1) % ring.length];
      segments.push({
        a,
        b,
        x: Math.min(a.x, b.x),
        right: Math.max(a.x, b.x),
        lo: Math.min(a.y, b.y),
        hi: Math.max(a.y, b.y),
      });
    }
  segments.sort((a, b) => a.x - b.x);
  for (let i = 0; i < segments.length; i++) {
    const s = segments[i],
      { a, b } = s;
    for (let j = i + 1; j < segments.length && segments[j].x <= s.right; j++) {
      const t = segments[j],
        { a: c, b: d } = t;
      if (
        t.hi < s.lo ||
        t.lo > s.hi ||
        a === c ||
        a === d ||
        b === c ||
        b === d
      )
        continue;
      if (
        orient(a, b, c) * orient(a, b, d) <= 0 &&
        orient(c, d, a) * orient(c, d, b) <= 0
      )
        return true;
    }
  }
  return false;
}

// Reject open or branching contours. Nested loops alternate solid and void.
export function slice(mesh, axis, offset, reverse = false, diagnostic) {
  function reject(reason) {
    if (diagnostic) diagnostic.reason = reason;
    // Preserve the actual plane intersections. Never bridge a gap or infer
    // a solid from a non-simple graph. Each undirected segment appears once.
    if (diagnostic?.trace && edges.size) {
      const vertices = [];
      let length = 0,
        ends = 0;
      for (const [key, neighbors] of edges) {
        if (neighbors.size === 1) ends++;
        for (const other of neighbors) {
          if (key >= other) continue;
          const a = points.get(key),
            b = points.get(other);
          length += a.distanceTo(b);
          for (const point of [a, b]) {
            const xyz = [];
            xyz[axis] = offset + (reverse ? 1 : -1) * 0.000005;
            xyz[u] = point.x;
            xyz[v] = point.y;
            vertices.push(...xyz);
          }
        }
      }
      const seams = [];
      const liverSource = liverSeamSource(mesh.userData);
      if (reason === "Open contour") {
        for (const [key, neighbors] of edges) {
          if (neighbors.size === 2) continue;
          if (neighbors.size !== 1) {
            seams.length = 0;
            break;
          }
          const edge = points.get(key).edge;
          if (edge === undefined) continue;
          const next = edge % 3 === 2 ? edge - 2 : edge + 1;
          const vertex = (i) =>
            mesh
              .getVertexPosition(index ? index.getX(i) : i, new Vector3())
              .applyMatrix4(mesh.matrixWorld);
          const a = vertex(edge),
            b = vertex(next);
          // Do not infer correspondence at a shared vertex or a tangent.
          if (
            a.getComponent(axis) === offset ||
            b.getComponent(axis) === offset
          )
            continue;
          const ascending = a.getComponent(axis) < b.getComponent(axis);
          const raw = ascending ? [a, b] : [b, a];
          seams.push({
            key,
            ascending,
            edge: raw.flatMap((v) => v.toArray()).join(","),
            sourceEdge:
              liverSource && index
                ? [index.getX(edge), index.getX(next)].join(":")
                : "",
            boundary:
              !!liverSource &&
              !!index &&
              liverBoundaryEdge(
                mesh.geometry,
                index.getX(edge),
                index.getX(next),
              ),
          });
        }
      }
      diagnostic.outline = {
        vertices,
        ends,
        seams,
        mm: length * 1000,
        liverSource,
      };
    }
    return null;
  }
  if (diagnostic) {
    diagnostic.reason = "";
    delete diagnostic.outline;
  }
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
  const project = (a, b, edge) => {
    // Evaluate a shared edge in a consistent direction on both faces.
    if (a.getComponent(axis) > b.getComponent(axis)) [a, b] = [b, a];
    const t =
      (offset - a.getComponent(axis)) /
      (b.getComponent(axis) - a.getComponent(axis));
    const p = new Vector2(a.getComponent(u), a.getComponent(v)).lerp(
      new Vector2(b.getComponent(u), b.getComponent(v)),
      t,
    );
    const key = Math.round(p.x * 1e9) + "," + Math.round(p.y * 1e9);
    if (diagnostic?.trace) p.edge = edge;
    points.set(key, p);
    return key;
  };
  let duplicate = false;
  const tags = classify(mesh, axis, offset);
  for (let i = 0; i < n; i += 3) {
    if (tags) {
      const side = tags[index ? index.getX(i) : i];
      if (
        side === tags[index ? index.getX(i + 1) : i + 1] &&
        side === tags[index ? index.getX(i + 2) : i + 2]
      )
        continue;
    }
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
      const key = project(a, b, i + j);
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
        if (edges.get(x).has(y)) duplicate = true;
        edges.get(x).add(y);
      }
    }
  }
  if (duplicate) return reject("Duplicate edge");
  if (!edges.size) return reject("No intersection");
  for (const edge of edges.values())
    if (edge.size !== 2)
      return reject(edge.size > 2 ? "Branch point" : "Open contour");
  return triangulate(points, edges, axis, offset, reverse, reject);
}

// Check the unsnapped intersection graph with direct segments between each
// pair of endpoints. A midpoint correction must never hide a crossing.
function crossesBeforeAlignment(members, axis, partners, linksByTrace) {
  const points = new Map(),
    lines = [];
  function point(key) {
    if (!points.has(key)) {
      const [x, y] = key.split(",").map(Number);
      points.set(key, new Vector2(x, y));
    }
    return points.get(key);
  }
  for (const member of members) {
    const v = member.vertices;
    const at = (i) =>
      point(
        [1, 2].map((j) => Math.round(v[i + ((axis + j) % 3)] * 1e9)).join(","),
      );
    for (let i = 0; i < v.length; i += 6)
      lines.push({ ring: [at(i), at(i + 3)] });
    for (const link of linksByTrace.get(member).values()) {
      const { other } = partners.get(link);
      if (link.key < other.key)
        lines.push({ ring: [point(link.key), point(other.key)] });
    }
  }
  return intersects(lines, true);
}

// Exact edges always take precedence. Only the reviewed liver interfaces
// admit a small correction when both directions have a unique partner.
export function joinSections(traces, axis, offset, reverse = false) {
  const byPoint = new Map(),
    seen = new Set(),
    joined = [],
    linksByTrace = new Map(),
    partners = new Map();
  for (const trace of traces) {
    const local = new Map();
    linksByTrace.set(trace, local);
    for (const seam of trace.seams) {
      if (!byPoint.has(seam.key)) byPoint.set(seam.key, []);
      const link = { trace, ...seam };
      byPoint.get(seam.key).push(link);
      local.set(seam.key, link);
    }
  }
  for (const links of byPoint.values()) {
    if (links.length !== 2) continue;
    const [a, b] = links;
    if (
      a.trace !== b.trace &&
      a.ascending !== b.ascending &&
      a.edge === b.edge
    ) {
      partners.set(a, { other: b });
      partners.set(b, { other: a });
    }
  }
  const unmatched = [...byPoint.values()]
    .flat()
    .filter(
      (link) =>
        link.trace.liverSource &&
        !partners.has(link) &&
        byPoint.get(link.key).length <= 2,
    );
  const candidates = new Map(unmatched.map((link) => [link, []]));
  for (let i = 0; i < unmatched.length; i++)
    for (let j = i + 1; j < unmatched.length; j++) {
      const a = unmatched[i],
        b = unmatched[j];
      const gap = liverSeamGap(a, b);
      if (gap === null) continue;
      candidates.get(a).push({ other: b, gap });
      candidates.get(b).push({ other: a, gap });
    }
  for (const [link, options] of candidates) {
    if (options.length !== 1 || candidates.get(options[0].other).length !== 1)
      continue;
    const { other, gap } = options[0];
    const a = link.key.split(",").map(Number),
      b = other.key.split(",").map(Number);
    const point = a.map((v, i) => Math.round((v + b[i]) / 2));
    partners.set(link, { other, gap, point });
  }
  for (const start of traces) {
    if (seen.has(start)) continue;
    const members = [],
      stack = [start];
    const corrections = new Map();
    let ok = true,
      largestGap = 0;
    while (stack.length) {
      const trace = stack.pop();
      if (seen.has(trace)) continue;
      seen.add(trace);
      members.push(trace);
      if (!trace.ends || trace.ends !== trace.seams.length) ok = false;
      for (const seam of trace.seams) {
        const partner = partners.get(linksByTrace.get(trace).get(seam.key));
        if (!partner) {
          ok = false;
          continue;
        }
        if (partner.point) {
          if (!corrections.has(trace)) corrections.set(trace, new Map());
          corrections.get(trace).set(seam.key, partner.point);
          largestGap = Math.max(largestGap, partner.gap);
        }
        stack.push(partner.other.trace);
      }
    }
    if (!ok || members.length < 2) continue;
    if (
      largestGap &&
      crossesBeforeAlignment(members, axis, partners, linksByTrace)
    )
      continue;
    const points = new Map(),
      edges = new Map();
    for (const member of members) {
      const { vertices } = member;
      const key = (i) => {
        const p = new Vector2(
          vertices[i + ((axis + 1) % 3)],
          vertices[i + ((axis + 2) % 3)],
        );
        let k = Math.round(p.x * 1e9) + "," + Math.round(p.y * 1e9);
        const corrected = corrections.get(member)?.get(k);
        if (corrected) {
          p.set(corrected[0] / 1e9, corrected[1] / 1e9);
          k = corrected.join(",");
        }
        points.set(k, p);
        return k;
      };
      for (let i = 0; i < vertices.length; i += 6) {
        const a = key(i),
          b = key(i + 3);
        if (!edges.has(a)) edges.set(a, new Set());
        if (!edges.has(b)) edges.set(b, new Set());
        if (a === b || edges.get(a).has(b)) ok = false;
        edges.get(a).add(b);
        edges.get(b).add(a);
      }
    }
    if (!ok || [...edges.values()].some((e) => e.size !== 2)) continue;
    const result = triangulate(
      points,
      edges,
      axis,
      offset,
      reverse,
      () => null,
    );
    if (result) joined.push({ members, result, corrections, largestGap });
  }
  return joined;
}

function triangulate(points, edges, axis, offset, reverse, reject) {
  const u = (axis + 1) % 3,
    v = (axis + 2) % 3;
  const loops = [],
    visited = new Set();
  for (const start of edges.keys()) {
    if (visited.has(start)) continue;
    const ring = [];
    let prev = null,
      key = start;
    do {
      const edge = edges.get(key);
      if (!edge || visited.has(key)) return reject("Broken loop");
      ring.push(points.get(key));
      visited.add(key);
      const [a, b] = edge;
      [prev, key] = [key, prev === a ? b : a];
    } while (key !== start);
    if (ring.length < 3) return reject("Degenerate loop");
    loops.push({
      ring,
      area: Math.abs(ShapeUtils.area(ring)),
      depth: 0,
      holes: [],
    });
  }
  if (intersects(loops)) return reject("Crossing contours");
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
  const polygons = [];
  let filled = 0;
  for (const { ring, depth, holes } of loops) {
    if (depth % 2) continue;
    polygons.push([ring, ...holes].map((r) => r.map((p) => [p.x, p.y])));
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
  if (!(area > 0) || Math.abs(filled - area) > area * 1e-4)
    return reject("Triangulation mismatch");
  return { vertices, cm2: area * 1e4, polygons };
}

// Illustrative cut material. The screen derivative fades fine markings
// before they become narrower than a pixel. Coordinates are in millimeters.
function cutMaterial() {
  const material = new MeshBasicMaterial({ color: 0xe9a263, side: DoubleSide });
  const settings = { value: new Vector3() };
  material.userData.cut = settings;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.cutSettings = settings;
    shader.vertexShader =
      "varying vec3 cutPosition;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ncutPosition=position*1000.;",
      );
    shader.fragmentShader =
      `varying vec3 cutPosition;
  uniform vec3 cutSettings;
  float cutHash(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
  }
  float cutNoise(vec2 p){
   vec2 a=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   return mix(mix(cutHash(a),cutHash(a+vec2(1,0)),f.x),mix(cutHash(a+vec2(0,1)),cutHash(a+vec2(1)),f.x),f.y);
  }
  ` +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
   vec2 uvCut=cutSettings.x<.5?cutPosition.yz:cutSettings.x<1.5?cutPosition.zx:cutPosition.xy;
   float widthCut=length(fwidth(uvCut));
   float coarse=cutNoise(uvCut*.16)-.5;
   float grain=(cutNoise(uvCut*3.)-.5)*(1.-smoothstep(.25,.9,widthCut));
   float pattern=sin(dot(uvCut,vec2(1.5,1.5)))*(1.-smoothstep(.5,1.8,widthCut));
   if(cutSettings.z>.5){
    diffuseColor.rgb*=1.-.19*smoothstep(.45,.95,pattern);
   }else{
    float fiber=0.;
    if(cutSettings.y==1.||cutSettings.y==2.){
     fiber=.105*sin(uvCut.y*7.+uvCut.x*2.+9.*coarse)*(1.-smoothstep(.12,.55,widthCut));
    }
    diffuseColor.rgb*=1.+.30*coarse+.34*grain+fiber;
   }
  `,
      );
  };
  return material;
}
// Illustrative compartment colors on cut surfaces only.
const renalTint = {
  "UBERON:0004200": 0x9b5051, // Pyramid
  "UBERON:0001228": 0x9b5051, // Papilla
  "UBERON:0002189": 0xd78e78, // Cortex
  "UBERON:0001284": 0xd78e78, // Column
  "UBERON:0001224": 0xe8bb96, // Pelvis
  "UBERON:0001226": 0xe8bb96, // Major calyx
  "UBERON:0001227": 0xe8bb96, // Minor calyx
};
export function sectionCap(scene) {
  const cap = new Mesh(new BufferGeometry(), cutMaterial());
  cap.visible = false;
  cap.frustumCulled = false;
  scene.add(cap);
  let outline, info;
  let last = "",
    message = "";
  const cutTint = new Color(0xf5b493);
  const bounds = new Box3();
  function update(
    mesh,
    axis,
    offset,
    reverse,
    illustration = false,
    showTraces = true,
    composite = null,
  ) {
    if (outline) outline.visible = false;
    update.traceBounds = null;
    update.traceInfo = "";
    cap.visible = false;
    update.bounds = null;
    update.area = null;
    if (!mesh || axis < 0 || offset === null) return "";
    cap.material.userData.cut.value.set(
      axis,
      mesh.material.userData.kind ?? 0,
      Number(illustration),
    );
    // A joined liver contour contains no internal segment boundaries.
    if (composite && mesh.userData.path?.[1] === "couinaud_liver_segment")
      cap.material.color.setHex(0x99554b);
    else if (illustration) cap.material.color.setHex(0xe9a263);
    else if (
      mesh.userData.system === "urinary" &&
      Object.hasOwn(renalTint, mesh.userData.id)
    )
      cap.material.color.setHex(renalTint[mesh.userData.id]);
    else cap.material.color.copy(mesh.material.color).lerp(cutTint, 0.21);
    cap.material.opacity = mesh.material.opacity;
    const transparent = mesh.material.opacity < 1;
    if (transparent !== cap.material.transparent) {
      cap.material.transparent = transparent;
      cap.material.depthWrite = !transparent;
      cap.material.needsUpdate = true;
    }
    mesh.updateWorldMatrix(true, false);
    const signature = [
      mesh.uuid,
      mesh.geometry.uuid,
      mesh.geometry.index?.version,
      mesh.geometry.attributes.position.version,
      mesh.geometry.morphAttributes.position?.map((a) => a.version),
      mesh.matrixWorld.elements,
      mesh.morphTargetInfluences,
      axis,
      offset,
      reverse,
    ].join("/");
    if (signature !== last || update.composite !== composite) {
      update.composite = composite;
      last = signature;
      const diagnostic = { trace: true };
      const result =
        composite ?? slice(mesh, axis, offset, reverse, diagnostic);
      update.polygons = result?.polygons;
      update.reason = diagnostic.reason;
      const trace = diagnostic.outline;
      update.open = diagnostic.reason === "Open contour" ? trace : null;
      info = "";
      if (trace) {
        if (!outline) {
          outline = new LineSegments(
            new BufferGeometry(),
            new LineBasicMaterial({
              color: 0x29e4ff,
              transparent: true,
              depthWrite: false,
            }),
          );
          outline.frustumCulled = false;
          outline.renderOrder = 3;
          scene.add(outline);
        }
        bounds.setFromArray(trace.vertices);
        info =
          "Cyan trace · " +
          trace.vertices.length / 6 +
          " segments" +
          (diagnostic.reason === "Open contour"
            ? " · " +
              trace.ends +
              " open ends · " +
              trace.mm.toPrecision(4) +
              " mm total"
            : "");
      }
      const target = trace ? outline : cap;
      const vertices = trace?.vertices ?? result?.vertices;
      const length = vertices?.length ?? 0;
      let attr = target.geometry.attributes.position;
      if (length && (!attr || attr.array.length < length)) {
        target.geometry.dispose();
        target.geometry = new BufferGeometry();
        attr = new Float32BufferAttribute(
          new Float32Array(3 * 2 ** Math.ceil(Math.log2(length / 3))),
          3,
        ).setUsage(DynamicDrawUsage);
        target.geometry.setAttribute("position", attr);
      }
      if (length) {
        if (result) {
          bounds.setFromArray(vertices);
          cap.userData.area = result.cm2;
        }
        attr.array.set(vertices);
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, length);
        attr.needsUpdate = true;
      }
      target.geometry.setDrawRange(0, length / 3);
      message = result
        ? result.cm2.toPrecision(4) + " cm²"
        : "No simple closed contour · " + diagnostic.reason;
    }
    if (info && showTraces) {
      outline.visible = true;
      outline.material.opacity = mesh.material.opacity;
      update.traceBounds = bounds;
      update.traceInfo = info;
      return message + " · " + info;
    }
    cap.visible = !!update.polygons && cap.geometry.drawRange.count > 0;
    if (cap.visible) {
      update.bounds = bounds;
      update.area = cap.userData.area;
    }
    return message;
  }
  update.hideTrace = () => {
    if (outline) outline.visible = false;
  };
  update.dispose = () => {
    if (outline) {
      scene.remove(outline);
      outline.geometry.dispose();
      outline.material.dispose();
    }
    scene.remove(cap);
    cap.geometry.dispose();
    cap.material.dispose();
  };
  return update;
}
