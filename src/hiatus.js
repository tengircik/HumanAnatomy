import Delaunator from "delaunator";
import { BufferGeometry, Float32BufferAttribute, MathUtils } from "three";

// Approximate passage centres and radii in the two atlas coordinate frames.
// The aorta runs behind the sheet between the crura.
export function passages(female) {
  return female
    ? {
        cava: [-0.01, -0.089, 0.018, 0.018],
        esophagus: [0.023, -0.072, 0.011, 0.01],
        aorta: [0.026, -0.108, 0.014, 0.014],
      }
    : {
        cava: [-0.021, -0.004, 0.019, 0.019],
        esophagus: [0.013, 0.011, 0.012, 0.011],
        aorta: [0.013, -0.023, 0.012, 0.012],
      };
}

function distance(x, z, [cx, cz, rx, rz]) {
  return Math.hypot((x - cx) / rx, (z - cz) / rz);
}

// Keep the two inner loops circular in normalized coordinates. Exclude
// triangles spanning the posterior arch as well as the two lumens.
export function perforate(female, xyz, colors, edge) {
  const { cava, esophagus } = passages(female);
  const holes = [cava, esophagus],
    points = [],
    rgb = [];
  const posterior = new Map();
  for (let i = 0; i < xyz.length; i += 3) {
    const x = xyz[i],
      z = xyz[i + 2];
    if (i >= edge * 3) {
      const key = Math.round(x * 1e6);
      posterior.set(key, Math.min(posterior.get(key) ?? Infinity, z));
    }
    if (holes.some((h) => distance(x, z, h) < 1.07)) continue;
    points.push(xyz.slice(i, i + 3));
    rgb.push(...colors.slice(i, i + 3));
  }
  const outline = [...posterior].sort((a, b) => a[0] - b[0]);
  function inside(x, z) {
    if (z > (female ? -0.07 : 0.011)) return true;
    const u = x * 1e6;
    const i = outline.findIndex(([k]) => k >= u);
    if (i <= 0) return true;
    const [a, b] = outline[i - 1],
      [c, d] = outline[i];
    return z >= b + ((d - b) * (u - a)) / (c - a) - 0.0001;
  }
  for (const hole of holes) {
    const [cx, cz, rx, rz] = hole;
    for (let j = 0; j < 64; j++) {
      const angle = (j * Math.PI) / 32,
        x = cx + rx * Math.cos(angle),
        z = cz + rz * Math.sin(angle);
      let y = 0,
        total = 0;
      for (let i = 0; i < xyz.length; i += 3) {
        const w =
          Math.max(
            0,
            1 - ((xyz[i] - x) ** 2 + (xyz[i + 2] - z) ** 2) / 0.000064,
          ) ** 2;
        y += xyz[i + 1] * w;
        total += w;
      }
      points.push([x, y / total, z]);
      rgb.push(...(hole === cava ? [0.77, 0.63, 0.43] : [0.43, 0.09, 0.06]));
    }
  }
  const mesh = Delaunator.from(
      points,
      (p) => p[0],
      (p) => p[2],
    ),
    indices = [];
  for (let i = 0; i < mesh.triangles.length; i += 3) {
    const a = mesh.triangles[i],
      b = mesh.triangles[i + 1],
      c = mesh.triangles[i + 2];
    const mean = (k) => (points[a][k] + points[b][k] + points[c][k]) / 3;
    const x = mean(0),
      z = mean(2);
    if (inside(x, z) && holes.every((h) => distance(x, z, h) > 0.999))
      indices.push(a, b, c);
  }
  xyz.length = colors.length = 0;
  points.forEach((p) => xyz.push(...p));
  colors.push(...rgb);
  return indices;
}

// Tapered elliptical cross sections, with the proximal ends embedded in
// the posterior sheet. The longer right crus extends toward L3.
export function addPassageModels(female, all, geos) {
  const {
    aorta: [ax, az],
    esophagus: [ex, ez],
  } = passages(female);
  const base = female ? 0.399 : 0.426;
  function add(name, label, section) {
    const xyz = [],
      ids = [],
      tube = name === "esophageal_segment";
    for (let i = 0; i <= 40; i++) {
      const [x, y, z, w, d] = section(i / 40);
      for (let j = 0; j < 32; j++) {
        const a = (j * Math.PI) / 16;
        xyz.push(x + w * Math.cos(a), y, z + d * Math.sin(a));
        const k = i * 32 + j,
          l = i * 32 + ((j + 1) % 32);
        if (i) ids.push(k - 32, k, l, l, l - 32, k - 32);
      }
    }
    if (!tube) {
      for (let j = 1; j < 31; j++) {
        ids.push(0, j + 1, j, 1280, 1280 + j, 1281 + j);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(xyz, 3));
    g.setIndex(ids);
    g.computeVertexNormals();
    all.push({
      name,
      label,
      path: tube ? [name] : ["diaphragm", name],
      system: tube ? "digestive" : "muscular",
      illustrative: true,
    });
    geos.push(g);
  }
  for (const sign of [-1, 1]) {
    const right = sign < 0;
    const tx = ax + sign * 0.025,
      tz = az - 0.004;
    const sheet =
      geos[all.findIndex((d) => d.name === "diaphragm")].attributes.position;
    let nearest = Infinity,
      top = base;
    for (let i = 0; i < sheet.count; i++) {
      const distance = Math.hypot(sheet.getX(i) - tx, sheet.getZ(i) - tz);
      if (distance < nearest) {
        nearest = distance;
        top = sheet.getY(i);
      }
    }
    add(
      right ? "right_crus_of_diaphragm" : "left_crus_of_diaphragm",
      right ? "Crus dextrum" : "Crus sinistrum",
      (t) => {
        const u = MathUtils.smoothstep(t, 0, 1);
        const endX = (female ? -0.005 : 0) + sign * 0.018;
        const x = MathUtils.lerp(endX, ax + sign * 0.025, u);
        const z = MathUtils.lerp(female ? -0.089 : -0.006, az - 0.004, u);
        const taper = 0.18 + 0.82 * Math.sin(Math.PI * t * 0.93);
        return [
          x,
          MathUtils.lerp(right ? 0.237 : 0.273, top + 0.001, t),
          z,
          (right ? 0.012 : 0.009) * taper,
          0.006 * taper,
        ];
      },
    );
  }
  add(
    "esophageal_segment",
    "Pars abdominalis and adjacent thoracic esophagus",
    (t) => [
      ex + 0.009 * (1 - t) ** 3,
      base - 0.032 + 0.087 * t,
      ez + 0.007 * (1 - t) ** 3 - 0.013 * t ** 3,
      0.008,
      0.0065,
    ],
  );
}
