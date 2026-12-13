import * as T from "three";
import nails from "./nails.json";

export function nailPlates(sex) {
  const xyz = [],
    indices = [],
    colors = [];
  for (const patch of nails[sex]) {
    const offset = xyz.length / 3;
    patch.forEach(([x, y, z], i) => {
      xyz.push(x / 1000, y / 1000, z / 1000);
      const a = i % 9,
        b = Math.floor(i / 9);
      const col = new T.Color(
        b === 8
          ? "#f3e0c8"
          : b < 2 && Math.abs(a - 4) < 3
            ? "#edd3bd"
            : "#dba590",
      );
      if (a === 0 || a === 8 || b === 0) col.multiplyScalar(0.68);
      colors.push(col.r, col.g, col.b);
      if (a < 8 && b < 8) {
        const k = i + offset;
        indices.push(k, k + 9, k + 1, k + 1, k + 9, k + 10);
      }
    });
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.32,
    }),
  );
}

// A reversible presentation preset independent of the anatomical study geometry.
export function contour(source, male) {
  const g = source.clone(),
    p = g.attributes.position;
  const bell = (t) => Math.exp(-t * t);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * 1000,
      y = p.getY(i) * 1000,
      z = p.getZ(i) * 1000;
    const dx = x - (male ? 1 : -5),
      dy = y - (male ? 811 : 765),
      dz = z - (male ? 93 : 29);
    const jaw = bell((dy + 83) / 35) * bell((dz + 4) / 62);
    p.setX(i, (x + dx * jaw * (male ? 0.018 : -0.022)) / 1000);
    p.setZ(
      i,
      (z +
        (male ? 6 : -4) * jaw +
        bell((dy + 106) / 15) *
          bell(dx / 22) *
          (male ? 6 : 2) *
          bell(dz / 60)) /
        1000,
    );
    // Shape the presentation mesh only. Blend the orbital ridge, lids,
    // cheek pads and lips into the anterior surface of each reference.
    if (dy > -139 && dy < 46 && dz > -23 && Math.abs(dx) < 72) {
      const h = dx - (male ? 5.5 : -1.5),
        w = Math.abs(h);
      const blend =
        Math.min(1, Math.max(0, (dz + 23) / 25)) *
        Math.min(1, (72 - Math.abs(dx)) / 14);
      const ex = w - (male ? 33 : 31.5),
        ey = dy + (male ? 11 : 8) - 0.07 * ex;
      const orbit = bell(ex / 19) * bell((ey + 2) / 12);
      const cheek = bell((w - 37) / 21) * bell((dy + 32) / 21);
      const nose = bell((dy + (male ? 44 : 40)) / 23) * bell(h / 18);
      const muzzle = bell(h / 21) * bell((dy + (male ? 78 : 72)) / 15);
      const lip = dy + (male ? 78 : 72) - 0.0014 * w * w;
      const mouth =
        bell(h / 19) *
        (1.55 * bell((lip - 3) / 3) +
          1.9 * bell((lip + 3.6) / 3) -
          0.72 * bell(lip / 1.4));
      const lift =
        orbit * 3.6 +
        cheek * 3.4 +
        mouth -
        1.6 * muzzle +
        1.1 * bell(ex / 19) * bell((ey - 12) / 5);
      p.setZ(i, p.getZ(i) + blend * lift * 0.001);
      p.setX(i, p.getX(i) - blend * nose * h * 0.00017);
    }
    if (y < (male ? -845 : -721) && z > 0) {
      const offset = x > 0 ? 5 : 15;
      const toes = nails[male ? "m" : "f"];
      let groove = 0;
      for (let j = 0; j < 4; j++) {
        const a = toes[offset + j][40],
          b = toes[offset + j + 1][40];
        const w = j === 0 ? 0.57 : 0.5;
        const dz = z - a[2] * (1 - w) - b[2] * w;
        const delta =
          Math.abs(x) - Math.abs(a[0] * (1 - w) + b[0] * w) + dz * 0.35;
        groove = Math.max(
          groove,
          bell(delta / 2.6) * Math.min(1, Math.max(0, (dz + 22) / 21)),
        );
      }
      p.setZ(i, (z - 6 * groove) / 1000);
      p.setY(
        i,
        (y - 3 * groove * Math.tanh((y + (male ? 890 : 774)) * 0.1)) / 1000,
      );
    }
    if (!male && y < 590 && y > -220) {
      const torso = bell((x + 8) / 137) * bell((y - 223) / 125);
      const taper = bell((Math.abs(x) - 123) / 66) * bell((y - 249) / 105);
      p.setZ(i, (z - 0.205 * (z + 62) * torso) / 1000);
      p.setX(i, (x - 0.12 * x * taper) / 1000);
    }
  }
  g.computeVertexNormals();
  return g;
}
