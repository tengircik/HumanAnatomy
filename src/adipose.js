import { Vector3 } from "three";

export const adipose = (d) =>
  d.path[0].includes("adipose") || /^fat_[LR]$/.test(d.name);

// A teaching surface only. Keep the source skin and its metrics unchanged.
export function mantle(all, geos) {
  const geo = geos[all.findIndex((d) => d.name === "skin")].clone();
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox;
  const { position: p, normal: n } = geo.attributes;
  const v = new Vector3(),
    normal = new Vector3(),
    index = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const h = (v.y - min.y) / (max.y - min.y);
    const depth =
      h < 0.075 || (h < 0.51 && Math.abs(v.x) > 0.31)
        ? 0.0012
        : 0.002 + 0.004 * Math.exp(-(((h - 0.49) / 0.14) ** 2));
    v.addScaledVector(normal.fromBufferAttribute(n, i), -depth);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  const keep = (i) => {
    const h = (p.getY(i) - min.y) / (max.y - min.y);
    return h < 0.861;
  };
  const ids = geo.index.array;
  for (let i = 0; i < ids.length; i += 3) {
    if (keep(ids[i]) && keep(ids[i + 1]) && keep(ids[i + 2]))
      index.push(ids[i], ids[i + 1], ids[i + 2]);
  }
  geo.setIndex(index);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geos.push(geo);
  all.push({
    name: "subcutaneous_fat_model",
    path: ["subcutaneous_adipose", "subcutaneous_fat_model"],
    system: "integumentary",
    illustrative: true,
  });
}
