import { CatmullRomCurve3, TubeGeometry, Vector3 } from "three";

// Teaching paths relative to limb centres. These polylines are not segmentations.
// Each station holds longitudinal position, lateral offset and anterior offset.
const split = [0.82, 2, -30],
  fork = [1.07, 32, -14],
  ankle = [1.91, -23, -10],
  sole = [2, -16, 23];
const paths = {
  sciatic: [
    4,
    [-0.27, -57, -32],
    [-0.14, -40, -53],
    [0.02, -13, -54],
    [0.35, -6, -43],
    split,
  ],
  tibial: [
    2.6,
    split,
    [1, 0, -34],
    [1.36, -5, -25],
    [1.75, -13, -14],
    ankle,
    sole,
  ],
  common_fibular: [2.1, split, [0.97, 34, -29], fork],
  deep_fibular: [
    1.25,
    fork,
    [1.17, 25, 10],
    [1.5, 13, 15],
    [1.92, 1, 19],
    [1.99, -8, 79],
    [2.02, -8, 130],
  ],
  superficial_fibular: [
    1.3,
    fork,
    [1.24, 37, 1],
    [1.6, 26, 9],
    [1.9, 17, 15],
    [1.98, 14, 75],
    [2.02, 14, 125],
  ],
  medial_plantar: [1.35, sole, [2.04, -15, 65], [2.06, -19, 128]],
  lateral_plantar: [1.3, sole, [2.05, 14, 54], [2.06, 26, 100]],
  femoral: [
    3,
    [-0.42, -54, 6],
    [-0.19, -46, 15],
    [0.01, -31, 40],
    [0.16, -25, 40],
  ],
  saphenous: [
    1.4,
    [0.16, -25, 40],
    [0.55, -38, 13],
    [0.89, -42, 1],
    [1.18, -31, 1],
    [1.64, -25, 5],
    [1.9, -24, 6],
    [1.99, -26, 53],
  ],
  obturator: [
    1.8,
    [-0.42, -54, 6],
    [-0.21, -64, 7],
    [0.015, -60, 13],
    [0.3, -47, 2],
    [0.48, -39, -2],
  ],
  lateral_femoral_cutaneous: [
    1.25,
    [-0.4, -58, 6],
    [-0.18, 4, 20],
    [0.02, 19, 47],
    [0.32, 46, 25],
    [0.68, 46, 11],
  ],
  sural: [
    1.2,
    [1, 0, -34],
    [1.3, 3, -52],
    [1.66, 13, -37],
    [1.93, 20, -13],
    [2.02, 31, 68],
  ],
};
export function legNerves(sex, all, geos) {
  const f = sex === "f";
  for (const side of [1, -1]) {
    const prefix = side === 1 ? "left_" : "right_";
    for (const [nerve, [radius, ...path]] of Object.entries(paths)) {
      const curve = path.map(([t, x, z]) => {
        const u = Math.min(t, 1),
          v = Math.max(0, Math.min(t - 1, 1));
        const lateral = f ? 99 + u * 38 + v * 2 : 94 + u * 57 + v * 43;
        const depth = f ? -63 - 11 * u - 17 * v : -10 - 8 * u - 54 * v;
        const angle = Math.max(0, t - 1.75) * (f ? 1.35 : 1);
        const y = f
          ? 19 - 388 * u - 355 * (t - u)
          : 30 - 435 * u - 426 * (t - u);
        return new Vector3(
          (side * (lateral + x * Math.cos(angle) - z * Math.sin(angle)) +
            (f ? -10 : 2)) *
            0.001,
          y * 0.001,
          (depth + z * Math.cos(angle) + x * Math.sin(angle)) * 0.001,
        );
      });
      const name = prefix + nerve + "_nerve";
      all.push({
        name,
        label: "Illustrative pathway",
        system: "nervous",
        path: [prefix + "lower_limb_nerves", name],
        key: name,
        schematic: true,
        id: "",
      });
      geos.push(
        new TubeGeometry(
          new CatmullRomCurve3(curve),
          48,
          radius * 0.001,
          8,
          false,
        ),
      );
    }
  }
}
