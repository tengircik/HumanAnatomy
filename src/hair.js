import * as T from "three";
// Stratified surface samples in millimetres. The same roots persist as density changes.
export function sampleHair({ vertices, idx, eyes, male }) {
  let seed = 37;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const coords = [],
    colors = [],
    buckets = Array.from({ length: 150 }, () => []);
  const position = new T.BufferAttribute(vertices, 3);
  const a = new T.Vector3(),
    b = a.clone(),
    c = a.clone(),
    n = a.clone(),
    p = a.clone(),
    d = a.clone(),
    curl = a.clone(),
    q = a.clone();
  const col = new T.Color();
  const bell = (t) => Math.exp(-t * t);
  const vertex = (v, l) => {
    coords.push(v.x * 0.001, v.y * 0.001, v.z * 0.001);
    colors.push(col.r * l, col.g * l, col.b * l);
  };
  for (let i = 0; i < idx.length; i += 3) {
    a.fromBufferAttribute(position, idx[i]).multiplyScalar(1000);
    b.fromBufferAttribute(position, idx[i + 1])
      .multiplyScalar(1000)
      .sub(a);
    c.fromBufferAttribute(position, idx[i + 2])
      .multiplyScalar(1000)
      .sub(a);
    n.crossVectors(b, c);
    const area = 0.5 * n.length();
    if (!area) continue;
    n.normalize();
    const head = a.y > eyes.y * 1000 - 155;
    const pelvic = Math.abs(a.x) < 125 && a.y < 180 && a.y > -80;
    const rate = head ? 1.55 : pelvic ? 0.44 : 0.045;
    const count = Math.floor(area * rate + rand());
    for (let j = 0; j < count; j++) {
      const u = Math.sqrt(rand()),
        v = rand();
      p.copy(a)
        .addScaledVector(b, u * (1 - v))
        .addScaledVector(c, u * v);
      const x = p.x - eyes.x * 1000,
        y = p.y - eyes.y * 1000,
        z = p.z - eyes.z * 1000,
        w = Math.abs(x);
      const scalp =
        y >
          52 +
            Math.min(0, z - 10) * 0.84 -
            0.002 * w * w +
            2 * Math.sin(x * 0.13) +
            rand() * 6 &&
        y > -74 &&
        w < 86 &&
        !(w > 66 && y < 9 && z > -94) &&
        (y > -48 || (z < -98 && w < 58));
      const lateral = Math.abs(x - (male ? 5.5 : -1.5));
      const brow =
        lateral > 12 &&
        lateral < 53 &&
        z > -8 &&
        Math.abs(y - (male ? 9 : 12) + 0.013 * (lateral - 33) ** 2) <
          (male ? 3.5 : 2.5) * (1 - (0.7 * Math.abs(lateral - 30)) / 23) +
            rand();
      const beard =
        male &&
        z > 0 &&
        w < 70 &&
        y < -28 &&
        y > -132 &&
        !(lateral < 27 && Math.abs(y + 78 - 0.004 * lateral * lateral) < 8)
          ? Math.max(
              1.35 * bell((y + 65 + 0.13 * lateral) / 5) * bell(lateral / 24),
              1.12 * bell((y + 108 - 0.43 * lateral) / 17) * bell(lateral / 64),
              0.62 * bell((lateral - 49) / 14) * bell((y + 72) / 21),
            )
          : 0;
      const pubic =
        pelvic && p.z > (male ? 58 : -12)
          ? bell((p.y - (male ? 27 : 12) - w * 0.28) / (male ? 46 : 33)) *
            bell(w / 54)
          : 0;
      const axilla =
        bell((w - (male ? 186 : 162)) / 24) *
        bell((p.y - (male ? 455 : 420)) / 31);
      const leg =
        p.y < -40 && p.y > (male ? -838 : -719) && w > 46 && w < 267
          ? bell((p.y + 461) / 317)
          : 0;
      const arm = w > 204 && p.y > 74 ? bell((w - 317) / 107) : 0;
      const chest =
        p.z > (male ? 52 : 4) ? bell(w / 67) * bell((p.y - 389) / 85) : 0;
      const trunk = p.z > 40 ? bell(w / 26) * bell((p.y - 175) / 131) : 0;
      const density = scalp
        ? 1.38
        : brow
          ? 1.46
          : head
            ? beard
            : pubic * 0.41 +
              axilla * 0.04 +
              (arm * 0.022 + leg * 0.026 + chest * 0.031 + trunk * 0.035) *
                (male ? 1 : 0.21);
      if (rand() * rate > density) continue;
      const dark = scalp || brow || beard > 0.01 || pubic > 0.1;
      const len =
        (scalp
          ? male
            ? 17
            : 30
          : brow
            ? 4
            : beard > 0.01
              ? 0.96
              : pubic > 0.1
                ? 13
                : male
                  ? 6
                  : 3) *
        (0.57 + rand() * 0.71);
      const wave = rand() * Math.PI * 2;
      if (scalp)
        d.set(
          0.2 * Math.sin(y * 0.058) + 0.13 * Math.sin(z * 0.06) + 0.09 * rand(),
          -0.48 + 0.62 * Math.tanh((z + 51) / 46),
          -0.78,
        );
      else if (brow) d.set(Math.sign(x), 0.07 - 0.018 * (w - 32), 0.1);
      else
        d.set(
          0.14 * Math.sin(p.y * 0.1) + 0.35 * (rand() - 0.5),
          -0.86,
          0.2 * (rand() - 0.5),
        );
      d.addScaledVector(n, -d.dot(n)).normalize();
      curl.crossVectors(d, n);
      col
        .set(
          scalp
            ? male
              ? 0x3b291f
              : 0x503024
            : beard > 0.01
              ? 0x48312c
              : dark
                ? 0x56372b
                : 0x80553c,
        )
        .multiplyScalar(0.64 + rand() * 0.85);
      const segments = dark ? 3 : 2;
      const bucket = buckets[Math.floor(rand() * 150)];
      for (let k = 0; k <= segments; k++) {
        const t = k / segments;
        q.copy(p)
          .addScaledVector(d, t * len)
          .addScaledVector(
            n,
            len * (0.09 * t + 0.14 * Math.sin(t * Math.PI)) + 0.07,
          )
          .addScaledVector(
            curl,
            len * (pubic > 0.1 ? 0.23 : 0.055) * t * Math.sin(wave + 5 * t),
          );
        if (k) bucket.push(coords.length / 3 - 1, coords.length / 3);
        vertex(q, scalp ? 0.58 + 0.18 * t : 0.63 + 0.58 * t);
      }
    }
  }
  return {
    coords: new Float32Array(coords),
    colors: new Float32Array(colors),
    indices: new Uint32Array(buckets.flat()),
  };
}

export function hair({ coords, colors, indices }) {
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(coords, 3));
  geo.setAttribute("color", new T.BufferAttribute(colors, 3));
  geo.setIndex(new T.BufferAttribute(indices, 1));
  const mesh = new T.LineSegments(
    geo,
    new T.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.76,
      depthWrite: true,
    }),
  );
  mesh.userData.setDensity = (value) =>
    geo.setDrawRange(0, 2 * Math.floor((geo.index.count * value) / 300));
  return mesh;
}
