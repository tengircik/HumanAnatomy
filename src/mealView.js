import * as T from "three";
import { mealFlow } from "./meal.js";
import { profiles } from "./tract.js";

const { smoothstep, lerp } = T.MathUtils;
export function mealView(path, scene, map, food) {
  const flow = mealFlow(path, food),
    profile = profiles(path),
    group = new T.Group();
  scene.add(group);
  const shape = new T.IcosahedronGeometry(1, 1);
  const v = shape.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i);
    const r =
      1 +
      0.24 * Math.sin(7 * x + 3 * z) * Math.cos(8 * y - 3 * z) +
      0.11 * Math.sin(9 * z - 2 * y);
    v.setXYZ(i, x * r, y * r, z * r);
  }
  shape.computeVertexNormals();
  const crumbs = new T.InstancedMesh(
    shape,
    new T.MeshStandardMaterial({ color: 0xe8a55e, roughness: 0.38, map }),
    flow.sample(10).particles.length - 1,
  );
  for (let i = 0; i < crumbs.count; i++)
    crumbs.setColorAt(
      i,
      new T.Color().setHSL(
        0.078 + 0.032 * Math.cos(i * 7),
        0.58,
        0.48 + 0.15 * Math.cos(i * 1.5),
      ),
    );
  crumbs.frustumCulled = false;
  const lead = new T.Mesh(
    shape,
    new T.MeshStandardMaterial({
      color: 0xffda64,
      emissive: 0xcd7407,
      roughness: 0.34,
    }),
  );
  const obj = new T.Object3D();
  // A translucent surface spans the lower lumen. Height follows local liquid fill.
  const cols = 20,
    rows = (flow.xs.length - 1) * 4;
  const geo = new T.PlaneGeometry(1, 1, cols, rows);
  const points = geo.attributes.position;
  const liquid = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      color: 0xc28e45,
      roughness: 0.19,
      transparent: true,
      opacity: 0.68,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  liquid.frustumCulled = false;
  const arrows = new T.InstancedMesh(
    new T.ConeGeometry(0.29, 1, 7),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.94 }),
    flow.xs.length * 6,
  );
  arrows.frustumCulled = false;
  const direction = new T.Vector3(),
    up = new T.Vector3(0, 1, 0),
    color = new T.Color();
  group.add(crumbs, lead, liquid, arrows);
  const slices = Array.from({ length: rows + 1 }, (_, i) => {
    const d = flow.stomach + i;
    const [w, h, , , , shift] = profile(d, []);
    return { d, w, h, shift, c: path.center(d, new T.Vector3()) };
  });
  function surface(i, state, t, u = 0, k = flow.wall(slices[i].d, t)) {
    const z = i / 4,
      j = Math.floor(z),
      x = ((u + 1) * (state.columns - 1)) / 2,
      l = Math.floor(x);
    const column = (row) =>
      lerp(
        state.depth(row * state.columns + l),
        state.depth(row * state.columns + Math.ceil(x)),
        x - l,
      );
    const fill = lerp(column(j), column(Math.ceil(z)), z - j) / (k * k);
    const depth =
      -0.78 + 0.53 * (1 - Math.exp(-fill)) - 0.4 * (1 - smoothstep(i, 0, 24));
    return { k, depth };
  }
  function draw(t, food, showFlow) {
    const state = flow.sample(t),
      { bolus, broken, particles } = state;
    group.visible = t >= 8.6;
    if (!group.visible) return state;
    const wet = Math.max(10, t);
    for (let i = 0; i <= rows; i++) {
      const { c, d, w, h, shift } = slices[i],
        k = flow.wall(d, wet);
      for (let j = 0; j <= cols; j++) {
        const u = (2 * j) / cols - 1;
        const { depth } = surface(i, state, wet, u, k);
        const ripple =
          0.034 * Math.sin(0.53 * d - 4 * wet + 3 * u) +
          0.018 * Math.cos(11 * u + 0.31 * d - 3 * wet) +
          0.02 * Math.sin(19 * u - 0.64 * d + 2 * wet);
        points.setXYZ(
          i * (cols + 1) + j,
          c.x + k * (shift + 1.23 * w * u),
          c.y + k * h * (depth + ripple + 0.045 * u * u),
          -d,
        );
      }
    }
    arrows.visible = showFlow && t >= 10;
    liquid.material.opacity = arrows.visible ? 0.32 : 0.68;
    if (arrows.visible) {
      let count = 0;
      for (let z = 0; z < flow.xs.length; z++) {
        const i = 4 * z,
          { c, w, h, shift } = slices[i];
        for (let j = 0; j < 6; j++) {
          const b = (z * 6 + j) * 4;
          if (state.vector(b + 3) < 0.007) continue;
          direction.set(
            state.vector(b),
            state.vector(b + 1),
            -state.vector(b + 2),
          );
          const speed = direction.length();
          if (speed < 0.4) continue;
          const x = ((j % 3) - 1) * 0.34,
            { k, depth } = surface(i, state, wet, x);
          obj.position.set(
            c.x + k * (shift + w * x),
            c.y + k * h * lerp(-0.78, depth, j < 3 ? 0.24 : 0.88),
            c.z,
          );
          obj.quaternion.setFromUnitVectors(up, direction.normalize());
          const width = Math.min(1.6, w * k * 0.16);
          obj.scale.set(width, 0.6 + 0.074 * speed, width);
          obj.updateMatrix();
          arrows.setMatrixAt(count, obj.matrix);
          arrows.setColorAt(
            count++,
            color.setHex(direction.z <= 0 ? 0x46f6e7 : 0xff7799),
          );
        }
      }
      arrows.count = count;
      arrows.instanceMatrix.needsUpdate = true;
      if (arrows.instanceColor) arrows.instanceColor.needsUpdate = true;
    }
    points.needsUpdate = true;
    geo.computeVertexNormals();
    const drop = smoothstep(t, 10, 12);
    function position(target, p, j) {
      const f = p.d - flow.stomach,
        i = Math.floor(f),
        u = p.x * (j === 0 ? 0.14 : 0.42),
        a = surface(i, state, wet, u),
        b = surface(Math.min(i + 1, rows), state, wet, u);
      const [w, h, , , , shift] = profile(p.d, []);
      const k = lerp(a.k, b.k, f - i),
        depth = lerp(a.depth, b.depth, f - i);
      path.center(p.d, target);
      target.x += drop * k * (0.45 * shift + w * u);
      target.y += drop * k * h * (depth + (j === 0 ? 0.14 : 0.05) + 0.1 * p.y);
    }
    if (t >= 10) {
      position(food.position, particles[0], 0);
      food.scale.multiplyScalar(Math.cbrt(1 - broken));
      food.visible = broken < 1;
    }
    lead.visible = crumbs.visible = broken > 0;
    if (broken > 0) {
      particles.forEach((p, j) => {
        position(obj.position, p, j);
        const size =
          Math.cbrt(broken) *
          lerp(1.5, 0.48, p.fine) *
          (j === 0 ? 1.26 : 0.78 + 0.23 * Math.sin(j));
        obj.scale.set(
          size,
          size * (0.64 + 0.16 * Math.cos(j)),
          size * (1.1 + 0.36 * Math.sin(3 * j)),
        );
        obj.rotation.set(j + t, t * 0.8 + j, j * 0.1);
        obj.updateMatrix();
        if (j === 0)
          lead.matrix
            .copy(obj.matrix)
            .decompose(lead.position, lead.quaternion, lead.scale);
        else crumbs.setMatrixAt(j - 1, obj.matrix);
      });
      crumbs.instanceMatrix.needsUpdate = true;
    }
    return state;
  }
  return { group, flow, draw, lead };
}
