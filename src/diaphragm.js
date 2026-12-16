import { passages, perforate, addPassageModels } from "./hiatus.js";
import {
  BufferGeometry,
  Float32BufferAttribute,
  Color,
  MathUtils,
} from "three";

const { smoothstep } = MathUtils;
const rings = 48,
  sectors = 128;

// Bin lung bases and superior liver and spleen samples once. Keep the resulting teaching surface stable
// when the viewer swaps to higher-resolution lung meshes.
function diaphragmHeight(all, geos) {
  const map = new Map(),
    superior = new Map();
  const key = (x, z) => x * 256 + z;
  all.forEach((d, index) => {
    const below = ["liver", "spleen"].includes(d.path[0]);
    if (!below && d.path[0] !== "lungs") return;
    const p = geos[index].attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = key(Math.round(p.getX(i) * 200), Math.round(p.getZ(i) * 200));
      if (below)
        superior.set(k, Math.max(superior.get(k) ?? -Infinity, p.getY(i)));
      else map.set(k, Math.min(map.get(k) ?? Infinity, p.getY(i)));
    }
  });
  return (x, z, ceiling, radius) => {
    let top = -Infinity;
    const a = x * 200,
      b = z * 200;
    for (let i = Math.round(a) - 4; i <= Math.round(a) + 4; i++)
      for (let j = Math.round(b) - 4; j <= Math.round(b) + 4; j++) {
        const y = map.get(key(i, j));
        const under = superior.get(key(i, j));
        if (under !== undefined)
          top = Math.max(
            top,
            under + 0.002 - 0.00055 * ((a - i) ** 2 + (b - j) ** 2),
          );
        if (y !== undefined)
          ceiling = Math.min(
            ceiling,
            y - 0.003 + 0.00065 * ((a - i) ** 2 + (b - j) ** 2),
          );
      }
    return (
      ceiling + Math.max(0, top - ceiling) * (1 - smoothstep(radius, 0.83, 1))
    );
  };
}

export function diaphragm(sex, all, geos) {
  const female = sex === "f",
    floor = diaphragmHeight(all, geos);
  const xyz = [],
    colors = [];
  const {
    aorta: [ax, az],
    esophagus,
    cava,
  } = passages(female);
  const muscle = new Color("#af5042"),
    tendon = new Color("#decba9"),
    color = new Color();
  const at = (r, s) => (r === 0 ? 0 : 1 + (r - 1) * sectors + (s % sectors));
  for (let r = 0; r <= rings; r++) {
    const radius = r / rings;
    for (let s = 0; s < (r ? sectors : 1); s++) {
      const angle = (2 * Math.PI * s) / sectors;
      const a = Math.cos(angle),
        b = Math.sin(angle);
      const scale =
        radius / (Math.abs(a) ** 3.5 + Math.abs(b) ** 3.5) ** (1 / 3.5);
      const u = scale * a,
        v = scale * b;
      const x = (female ? -0.005 : 0.005) + 0.131 * u;
      const notch = Math.exp(-(((x - ax) / 0.031) ** 2)) * Math.max(0, -v);
      const z =
        (female ? -0.078 : 0.009) +
        (female ? 0.087 : 0.101) * v +
        (az + 0.017 + (female ? 0.165 : 0.092)) * notch;
      const right = Math.exp(
        -(((u + 0.49) / 0.42) ** 2 + ((v - 0.08) / 0.78) ** 2),
      );
      const left = Math.exp(
        -(((u - 0.49) / 0.42) ** 2 + ((v - 0.08) / 0.78) ** 2),
      );
      const y =
        (female ? 0.401 : 0.427) +
        0.037 * right +
        0.03 * left -
        0.046 * radius ** 4 * (1 - 0.72 * notch) +
        0.015 * v +
        0.009 * notch;
      xyz.push(x, floor(x, z, y, radius), z);

      const boundary =
        0.46 + 0.105 * Math.sin(3 * angle) + 0.04 * Math.cos(2 * angle);
      color
        .copy(muscle)
        .lerp(
          tendon,
          1 - smoothstep(radius, boundary - 0.06, boundary + 0.035),
        );
      color.lerp(
        muscle,
        1 -
          smoothstep(
            Math.hypot(x - esophagus[0], z - esophagus[1]),
            0.015,
            0.023,
          ),
      );
      color.lerp(
        tendon,
        1 - smoothstep(Math.hypot(x - cava[0], z - cava[1]), 0.02, 0.029),
      );
      color.multiplyScalar(0.96 + 0.04 * Math.cos(angle * 43) * radius);
      colors.push(color.r, color.g, color.b);
    }
  }
  // Smooth the sampled height field without moving the perimeter.
  for (let pass = 0; pass < 6; pass++) {
    const prev = xyz.slice();
    for (let r = 1; r < rings; r++)
      for (let s = 0; s < sectors; s++) {
        const y = (i, j) => prev[3 * at(i, j) + 1];
        xyz[3 * at(r, s) + 1] =
          (y(r - 1, s) +
            y(r + 1, s) +
            y(r, s + 1) +
            y(r, s + sectors - 1) +
            4 * y(r, s)) /
          8;
      }
  }
  const indices = perforate(female, xyz, colors, at(rings, 0));
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(xyz, 3));
  g.setAttribute("color", new Float32BufferAttribute(colors, 3));

  g.setIndex(indices);
  g.computeVertexNormals();
  all.push({
    name: "diaphragm",
    label: "Diaphragma",
    path: ["diaphragm"],
    system: "muscular",
    illustrative: true,
  });
  geos.push(g);
  addPassageModels(female, all, geos);
}
