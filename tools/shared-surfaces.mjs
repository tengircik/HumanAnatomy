import { surfaces } from "./section-audit.mjs";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

function indexed(sex) {
  const data = JSON.parse(readFileSync("public/" + sex + ".json"));
  const map = new Map();
  for (const { mesh, index } of surfaces(sex, false, false)) {
    const { geometry: g } = mesh;
    const key = createHash("sha256").update(g.index.array).digest("hex");
    map.set(
      key,
      map.has(key)
        ? null
        : { index, d: data[index - 1], v: g.attributes.position.array },
    );
  }
  return map;
}
export function spread(a, b) {
  if (!a.length || a.length !== b.length) return Infinity;
  let max = 0;
  for (let axis = 0; axis < 3; axis++) {
    let lo = Infinity,
      hi = -Infinity;
    for (let i = axis; i < a.length; i += 3) {
      const delta = a[i] - b[i];
      lo = Math.min(lo, delta);
      hi = Math.max(hi, delta);
    }
    max = Math.max(max, hi - lo);
  }
  return max;
}
export function sharedSurfaces() {
  const female = indexed("f"),
    male = indexed("m"),
    pairs = [];
  for (const [key, f] of female) {
    const m = male.get(key);
    if (
      !f ||
      !m ||
      f.d.id !== m.d.id ||
      f.d.system !== m.d.system ||
      f.d.path[0] !== m.d.path[0]
    )
      continue;
    const error = spread(f.v, m.v);
    if (!(error < 1e-6)) continue;
    pairs.push([
      f.index,
      m.index,
      f.d.path[0],
      f.d.name,
      m.d.name,
      f.d.id,
      Math.round(error * 1e9),
    ]);
  }
  return pairs;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const pairs = sharedSurfaces();
  writeFileSync(
    "src/sharedSurfaces.json",
    "[\n" + pairs.map((p) => JSON.stringify(p)).join(",\n") + "\n]\n",
  );
  console.log(
    pairs.length,
    Object.entries(Object.groupBy(pairs, (x) => x[2])).map(([key, a]) => [
      key,
      a.length,
    ]),
  );
}
