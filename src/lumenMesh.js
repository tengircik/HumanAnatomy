import * as T from "three";
import { profiles } from "./tract.js";

// A shared indexed surface spans every junction. Only nearby rings are drawn.
export function buildWall(path) {
  const profile = profiles(path),
    sides = 96,
    row = sides + 1,
    from = -30;
  const rings = Math.ceil((path.length + 60) / 0.68),
    step = (path.length + 60) / rings;
  const n = (rings + 1) * row;
  const xyz = new Float32Array(n * 3),
    colors = new Float32Array(n * 3),
    uv = new Float32Array(n * 2);
  const indices = new Uint32Array(rings * sides * 6);
  const center = new T.Vector3(),
    shape = [];
  let k = 0;
  for (let i = 0; i <= rings; i++) {
    const d = from + step * i;
    path.center(d, center);
    const [w, h, long, circ, sac, shift, tint] = profile(d, shape);
    for (let j = 0; j <= sides; j++) {
      const theta = (j * Math.PI * 2) / sides,
        c = Math.cos(theta),
        s = Math.sin(theta);
      const a = i * row + j;
      const warp =
        0.36 * Math.sin(theta * 4 + d * 0.085) +
        0.22 * Math.cos(d * 0.16 - theta * 2);
      const ridges =
        (0.5 +
          0.5 *
            Math.sin(
              9 * theta +
                2.2 * warp +
                0.065 * d +
                1.4 * Math.sin(4 * theta + 0.06 * d),
            )) **
        3;
      const fold =
        (0.5 +
          0.5 *
            Math.cos(
              1.23 * d +
                warp +
                0.75 * Math.sin(theta * 3 + d * 0.18) +
                0.35 * Math.cos(5 * theta - d * 0.28),
            )) **
        3;
      const pocket =
        (0.5 +
          0.5 * Math.cos(0.31 * d + 1.25 * Math.cos(3 * theta + d * 0.03))) **
        2;
      const ripple =
        Math.sin(theta * 13 + d * 0.54) * Math.cos(d * 1.93 + theta * 3);
      const relief =
        long * 0.155 * ridges + circ * 0.26 * fold + sac * 0.26 * pocket;
      const r =
        1 -
        relief +
        0.018 * ripple +
        0.047 * Math.sin(3 * theta + d * 0.1) +
        sac * 0.09 * Math.cos(3 * theta + 0.03 * d);
      xyz[3 * a] = center.x + shift + w * r * c;
      xyz[3 * a + 1] = center.y + h * r * s;
      xyz[3 * a + 2] = -d;
      colors[a * 3] = tint * (0.59 + 0.14 * relief + 0.035 * ripple);
      colors[a * 3 + 1] =
        tint * (0.146 + 0.064 * circ + 0.036 * sac + 0.105 * relief);
      colors[a * 3 + 2] =
        tint * (0.13 + 0.035 * long + 0.045 * sac + 0.045 * relief);
      uv[2 * a] = d / 31 + 0.043 * warp;
      uv[2 * a + 1] = (j * 2) / sides + 0.019 * Math.sin(d * 0.42 + theta * 4);
      if (i < rings && j < sides) {
        indices[k++] = a;
        indices[k++] = a + row;
        indices[k++] = a + 1;
        indices[k++] = a + row;
        indices[k++] = a + row + 1;
        indices[k++] = a + 1;
      }
    }
  }
  const tube = new T.BufferGeometry();
  tube.setIndex(new T.BufferAttribute(indices, 1));
  for (const [key, data, size] of [
    ["position", xyz, 3],
    ["color", colors, 3],
    ["uv", uv, 2],
  ])
    tube.setAttribute(key, new T.BufferAttribute(data, size));
  tube.computeVertexNormals();
  const normal = tube.attributes.normal,
    other = new T.Vector3();
  for (let i = 0; i <= rings; i++) {
    const a = i * row,
      b = a + sides;
    center
      .fromBufferAttribute(normal, a)
      .add(other.fromBufferAttribute(normal, b))
      .normalize();
    for (const idx of [a, b]) normal.setXYZ(idx, center.x, center.y, center.z);
  }
  function windowAt(pos, radius) {
    const i = Math.floor((pos - from) / step),
      span = Math.ceil((radius * 7 + 26) / step);
    const first = Math.max(0, i - span),
      last = Math.min(rings, i + span);
    tube.setDrawRange(first * sides * 6, (last - first) * sides * 6);
  }
  return { tube, profile, windowAt, row };
}

export function oralLandmarks(map) {
  const group = new T.Group();
  const enamel = new T.MeshStandardMaterial({
    color: 0xffedce,
    roughness: 0.29,
  });
  const pink = new T.MeshStandardMaterial({
    color: 0xd47b76,
    map,
    bumpMap: map,
    bumpScale: 0.18,
    roughness: 0.44,
  });
  const tongue = new T.MeshStandardMaterial({
    color: 0xc76064,
    map,
    bumpMap: map,
    bumpScale: 0.46,
    roughness: 0.46,
  });
  const sphere = new T.SphereGeometry(1, 36, 24);
  const crown = sphere.clone(),
    p = crown.attributes.position;
  const round = (v) => Math.sign(v) * Math.abs(v) ** 0.53;
  for (let i = 0; i < p.count; i++) {
    const x = round(p.getX(i)),
      z = round(p.getZ(i)),
      y = round(p.getY(i));
    const groove = 0.13 * Math.exp(-13 * x * x) + 0.09 * Math.exp(-13 * z * z);
    p.setXYZ(i, x * (1 - 0.15 * y * y), y * (1 - groove), z);
  }
  crown.computeVertexNormals();
  function part(mat, x, y, z, w, h, d, geo = sphere) {
    const mesh = new T.Mesh(geo, mat);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  for (const side of [-1, 1]) {
    for (const top of [-1, 1]) {
      part(pink, side * 23, top * 11, -32, 7, 8, 30);
      for (let i = 0; i < 6; i++) {
        const x = side * (16 + 5 * Math.sin(i * 0.53));
        const tooth = part(
          enamel,
          x,
          top * 6.9,
          -(10 + 8 * i),
          3.05 + 0.22 * i,
          4.1 + 0.32 * Math.cos(i * 2),
          3.4 + 0.105 * i,
          crown,
        );
        tooth.rotation.y = side * (i - 3) * 0.105;
        tooth.rotation.z = side * top * 0.15;
      }
    }
    part(pink, side * 13, 4, -64, 4, 10, 6).rotation.z = side * 0.35;
  }
  const dorsum = new T.SphereGeometry(1, 160, 120),
    v = dorsum.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i);
    const papillae =
      Math.sin(x * 128 + 6 * Math.cos(31 * z)) *
      Math.cos(168 * z + Math.sin(x * 52));
    v.setY(
      i,
      y + Math.max(0, y) * (0.024 * papillae - 0.105 * Math.exp(-180 * x * x)),
    );
  }
  dorsum.computeVertexNormals();
  part(tongue, 0, -12, -36, 18, 8, 32, dorsum).name = "tongue";
  part(pink, 0, 20, -31, 23, 6.3, 32);
  for (let i = 0; i < 5; i++)
    for (const side of [-1, 1]) {
      const ridge = part(
        pink,
        side * 6.5,
        14.5 + 0.35 * Math.cos(i),
        -16 - i * 4.1,
        7.8,
        1,
        0.95,
      );
      ridge.rotation.y = side * 0.34;
    }
  part(pink, 0, 13, -61, 14, 4, 9).name = "palate";
  part(pink, 0, 7, -66, 2.6, 6, 3).name = "uvula";
  return group;
}
