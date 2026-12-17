import {
  MathUtils,
  Vector3,
  SphereGeometry,
  Mesh,
  MeshStandardMaterial,
} from "three";

const { smoothstep, lerp } = MathUtils;
const bell = (x) => Math.exp(-x * x);
export const duration = 10;

// Educational time and amplitude controls. Distance follows the unrolled path.
export function motility(path) {
  const start = (name) => path.find(name).start;
  const throat = start("pharynx"),
    esophagus = start("esophagus"),
    stomach = start("stomach"),
    outlet = start("pylorus"),
    bowel = start("duodenum_superior"),
    colon = start("cecum"),
    end = start("rectum");
  function swallow(t) {
    const d =
      t < 1.6
        ? lerp(31, throat, smoothstep(t, 0, 1.6))
        : t < 2.6
          ? lerp(throat, esophagus, t - 1.6)
          : t < 8.6
            ? lerp(esophagus, stomach, (t - 2.6) / 6)
            : lerp(stomach, stomach + 55, smoothstep(t, 8.6, 10));
    return {
      d,
      phase:
        t < 1.6
          ? "Oral propulsion"
          : t < 2.6
            ? "Pharyngeal transfer"
            : t < 8.6
              ? "Esophageal transport"
              : "Gastric entry",
      lift: smoothstep(t, 0, 1.2) * (1 - smoothstep(t, 1.45, 2.2)),
      palate: smoothstep(t, 0.9, 1.65) * (1 - smoothstep(t, 2.1, 2.75)),
    };
  }
  function wave(x, period, t, cycles) {
    const a = 2 * Math.PI * (x / period - (t * cycles) / duration);
    return (
      0.12 * Math.exp(4 * (Math.cos(a - 0.84) - 1)) -
      0.49 * Math.exp(5 * (Math.cos(a) - 1))
    );
  }
  function scale(x, t, bolus) {
    if (bolus) {
      const offset = x - bolus.d;
      const gate =
        smoothstep(x, throat - 10, throat + 18) *
        (1 - smoothstep(x, stomach, stomach + 28)) *
        (1 - smoothstep(t, 9, 10));
      return (
        1 +
        gate *
          (0.22 * bell((offset - 4) / 15) - 0.52 * bell((offset + 18) / 10))
      );
    }
    if (x < stomach || x >= end) return 1;
    const stomachWave =
      wave(x - stomach, 205, t, 1) * smoothstep(x, stomach + 18, outlet);
    const smallWave = wave(x - bowel, 92, t, 2);
    const largeWave = wave(x - colon, 168, t, 1);
    return (
      1 +
      lerp(
        lerp(stomachWave, smallWave, smoothstep(x, outlet, bowel)),
        largeWave,
        smoothstep(x, colon - 20, colon + 20),
      ) *
        (1 - smoothstep(x, end - 35, end))
    );
  }
  return { swallow, scale };
}

// Apply radial deformation to visible rings only. Always read rest coordinates.
export function movingWall(path, tube, row) {
  const pos = tube.attributes.position,
    normal = tube.attributes.normal;
  const xyz = pos.array.slice(),
    normals = normal.array.slice();
  const centers = Array.from({ length: pos.count / row }, (_, i) =>
    path.center(-pos.getZ(i * row), new Vector3()),
  );
  const { scale } = motility(path);

  return (mode, t, bolus, mealWall) => {
    if (!mode) {
      pos.array.set(xyz);
      normal.array.set(normals);
      for (const attr of [pos, normal]) {
        attr.clearUpdateRanges();
        attr.needsUpdate = true;
      }
      return;
    }
    const stride = (row - 1) * 6,
      first = tube.drawRange.start / stride,
      last = first + tube.drawRange.count / stride;
    const factor = (d) =>
      mealWall && t >= 10 ? mealWall(d, t) : scale(d, t, bolus);
    for (let i = first; i <= last; i++) {
      const d = -xyz[3 * i * row + 2],
        k = factor(d),
        slope = (factor(d + 0.34) - factor(d - 0.34)) / 0.68;
      const c = centers[i];
      for (let j = 3 * i * row; j < 3 * (i + 1) * row; j += 3) {
        const x = xyz[j] - c.x,
          y = xyz[j + 1] - c.y;
        pos.array[j] = c.x + x * k;
        pos.array[j + 1] = c.y + y * k;
        normal.array[j + 2] =
          normals[j + 2] * k + slope * (x * normals[j] + y * normals[j + 1]);
      }
    }
    for (const attr of [pos, normal]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(first * row * 3, (last - first + 1) * row * 3);
      attr.needsUpdate = true;
    }
  };
}

export function swallowModel(path, oral, map) {
  const food = new Mesh(
    new SphereGeometry(1, 44, 32),
    new MeshStandardMaterial({
      color: 0xdfad65,
      roughness: 0.4,
      map,
      bumpMap: map,
      bumpScale: 0.28,
    }),
  );
  const v = food.geometry.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i);
    const r =
      1 +
      0.065 * Math.sin(8 * x + 3 * z) * Math.cos(7 * y - 5 * z) +
      0.04 * Math.cos(10 * z + 2 * y);
    v.setXYZ(i, x * r, y * r, z * r);
  }
  food.geometry.computeVertexNormals();
  const tongue = oral.getObjectByName("tongue"),
    palate = oral.getObjectByName("palate"),
    uvula = oral.getObjectByName("uvula");
  const forward = new Vector3();
  function place(b) {
    const lift = b?.lift ?? 0,
      raise = b?.palate ?? 0;
    tongue.position.y = -12 + 3.5 * lift;
    tongue.rotation.x = -0.065 * lift;
    palate.position.y = 13 + 3 * raise;
    uvula.position.y = 7 + 5 * raise;
    uvula.rotation.x = 0.6 * raise;
    food.visible = !!b;
    if (!b) return;
    path.center(b.d, food.position);
    path.center(b.d + 2, forward);
    food.lookAt(forward);
    const oralWeight = 1 - smoothstep(b.d, 45, 80);
    food.position.y += oralWeight * (0.9 + 3.5 * lift);
    food.scale.set(4.4 + 2.1 * oralWeight, 4.2, 10 - 2 * oralWeight);
  }
  return { food, place };
}
