import * as T from "three";
import { mealFlow } from "./meal.js";
import { profiles } from "./tract.js";

const { smoothstep, lerp } = T.MathUtils;
export function mealView(path, scene, map) {
  const flow = mealFlow(path),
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
  group.add(crumbs, lead, liquid);
  const slices = Array.from({ length: rows + 1 }, (_, i) => {
    const d = flow.stomach + i;
    const [w, h, , , , shift] = profile(d, []);
    return { d, w, h, shift, c: path.center(d, new T.Vector3()) };
  });
  function surface(i, state, t) {
    const s = slices[i],
      k = flow.wall(s.d, t);
    const j = Math.floor(i / 4),
      next = Math.min(j + 1, state.mass.length - 1);
    const fill =
      lerp(
        state.mass[j] / flow.capacity[j],
        state.mass[next] / flow.capacity[next],
        i / 4 - j,
      ) /
      (k * k);
    const depth =
      -0.78 + 0.53 * (1 - Math.exp(-fill)) - 0.4 * (1 - smoothstep(i, 0, 24));
    return { k, depth };
  }
  function draw(t, food) {
    const state = flow.sample(t),
      { bolus, broken, particles } = state;
    group.visible = t >= 8.6;
    if (!group.visible) return state;
    const wet = Math.max(10, t);
    for (let i = 0; i <= rows; i++) {
      const { c, d, w, h, shift } = slices[i],
        { k, depth } = surface(i, state, wet);
      for (let j = 0; j <= cols; j++) {
        const u = (2 * j) / cols - 1;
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
    points.needsUpdate = true;
    geo.computeVertexNormals();
    const drop = smoothstep(t, 10, 12);
    function position(target, p, j) {
      const f = p.d - flow.stomach,
        i = Math.floor(f),
        a = surface(i, state, wet),
        b = surface(Math.min(i + 1, rows), state, wet);
      const [w, h, , , , shift] = profile(p.d, []);
      const k = lerp(a.k, b.k, f - i),
        depth = lerp(a.depth, b.depth, f - i);
      path.center(p.d, target);
      const angle = j * 2.4 + t * 1.4;
      target.x +=
        drop *
        k *
        (0.45 * shift + w * (j === 0 ? 0.04 : 0.31) * Math.sin(angle));
      target.y +=
        drop *
        k *
        h *
        (depth + (j === 0 ? 0.14 : 0.044 + 0.085 * Math.cos(angle * 0.7)));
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
