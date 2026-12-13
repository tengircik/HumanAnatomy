import * as T from "three";

// Deterministic surface sampling keeps shaft roots attached to the skin.
// Distances below are in millimetres relative to the midpoint of the irises.
export function hair(geometry, eyes, male) {
  let seed = 91;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const positions = [],
    colors = [];
  const { position } = geometry.attributes,
    idx = geometry.index.array;
  const a = new T.Vector3(),
    b = a.clone(),
    c = a.clone(),
    n = a.clone(),
    p = a.clone();
  const color = new T.Color();
  function vertex(x, y, z, light) {
    positions.push(x * 0.001 + eyes.x, y * 0.001 + eyes.y, z * 0.001 + eyes.z);
    colors.push(color.r * light, color.g * light, color.b * light);
  }
  for (let i = 0; i < idx.length; i += 3) {
    a.fromBufferAttribute(position, idx[i]).sub(eyes).multiplyScalar(1000);
    b.fromBufferAttribute(position, idx[i + 1])
      .sub(eyes)
      .multiplyScalar(1000)
      .sub(a);
    c.fromBufferAttribute(position, idx[i + 2])
      .sub(eyes)
      .multiplyScalar(1000)
      .sub(a);
    n.crossVectors(b, c);
    const area = n.length() * 0.5;
    if (!area) continue;
    n.normalize();
    const count = Math.floor(area * (a.y > -155 ? 1.25 : 0.008) + rand());
    for (let j = 0; j < count; j++) {
      const u = Math.sqrt(rand()),
        v = rand();
      p.copy(a)
        .addScaledVector(b, u * (1 - v))
        .addScaledVector(c, u * v);
      const { x, y, z } = p,
        w = Math.abs(x);
      const scalp =
        y > 52 + Math.min(0, z - 10) * 0.84 - 0.002 * w * w + rand() * 5 &&
        y > -76 &&
        w < 86 &&
        !(w > 66 && y < 9 && z > -94);
      const brow =
        w > 13 &&
        w < 54 &&
        z > -8 &&
        Math.abs(y - 18 + 0.012 * (w - 32) ** 2) <
          (male ? 3.1 : 2.4) * (1 - (0.48 * Math.abs(w - 32)) / 22) +
            rand() * 0.7;
      const jitter = rand() * 4;
      const beard =
        male &&
        y < -93 + 0.79 * w + jitter + (w < 29 ? 38 : 0) &&
        y > -132 &&
        z > 1 &&
        w < 68 &&
        ((w < 27 + jitter &&
          Math.abs(y + 59 + w * 0.27) < 2.8 + jitter * 0.49 &&
          w > 1) ||
          (y < -91 + w * 0.014 * w + jitter && y > -124 + 0.33 * w - jitter) ||
          (w > 27 + jitter &&
            y < -116 + 1.16 * w + jitter &&
            y > -118 + 0.38 * w));
      const limb =
        (y < -890 && y > -1510 && w > 70) || (w > 218 && y < -375 && y > -660);
      if (!scalp && !brow && !beard && !limb) continue;
      if (beard && rand() < 0.25) continue;
      if (limb && !male && rand() < 0.65) continue;
      let length =
        (scalp ? (male ? 19 : 28) : beard ? 5 : brow ? 4 : male ? 5 : 2) *
        (0.52 + rand() * 0.67);
      const lift = length * (scalp ? 0.46 : 0.33);
      const dx =
        n.x * lift +
        (brow
          ? Math.sign(x) * length
          : scalp
            ? length *
              (0.08 + 0.25 * Math.sin(y * 0.04 + z * 0.024) + 0.12 * rand())
            : rand() - 0.5);
      const dy =
        n.y * lift +
        length * (scalp ? (z > -24 ? 0.26 : -0.58) : brow ? 0.2 : -0.84);
      const dz = n.z * lift - (scalp ? 0.74 * length : 0);
      color
        .set(scalp || brow || beard ? 0x472e24 : male ? 0xa37d60 : 0xc79c78)
        .multiplyScalar(0.52 + rand() * 0.94);
      vertex(x, y, z, 0.55);
      vertex(
        x + dx * 0.55 + n.x,
        y + dy * 0.55 + n.y,
        z + dz * 0.55 + n.z,
        1.1,
      );
      vertex(
        x + dx * 0.55 + n.x,
        y + dy * 0.55 + n.y,
        z + dz * 0.55 + n.z,
        1.1,
      );
      vertex(x + dx, y + dy, z + dz, 1.4);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const strands = new T.LineSegments(
    geo,
    new T.LineBasicMaterial({ vertexColors: true }),
  );
  strands.name = "Illustrative hair";
  return strands;
}
