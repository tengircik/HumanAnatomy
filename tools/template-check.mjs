import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import assert from "node:assert/strict";
import { register, linkCandidates } from "../src/register.js";
function part(sex, group) {
  const data = gunzipSync(readFileSync("public/" + sex + "-" + group + ".bin"));
  const meta = JSON.parse(
    readFileSync(
      group === "neck"
        ? "src/neck.json"
        : group === "arms"
          ? "src/arms.json"
          : "src/" + sex + "-regions.json",
    ),
  );
  let start = 0;
  const rows = meta.map((d, i) => {
    const count = data.readUInt32LE(start),
      tri = data.readUInt32LE(start + 4);
    start += 8 + count * 12;
    const faces = data.subarray(start, start + tri * 12);
    start += tri * 12;
    return {
      count,
      faces,
      userData: { ...d, key: group === "arms" ? "arm-" + i : d.key },
    };
  });
  assert.equal(start, data.length);
  return rows;
}
export function checkTemplates() {
  const views = ["f", "m"].map((sex) => ({
    sex,
    meshes: [
      ...part(sex, "arms"),
      ...part(sex, "regions"),
      ...part(sex, "neck"),
    ],
  }));
  const rows = register(
    views,
    (d) => d.path[0],
    (s) => s,
  );
  const pairs = linkCandidates(views, rows);
  const mismatches = [],
    missing = [];
  let mapped = 0,
    triangles = 0;
  for (const mesh of views[0].meshes) {
    const peer = pairs.get(mesh.userData);
    if (!peer) {
      missing.push(mesh.userData.key);
      continue;
    }
    assert.equal(pairs.get(peer.userData), mesh);
    assert.equal(mesh.userData.key, peer.userData.key);
    if (mesh.count !== peer.count || !mesh.faces.equals(peer.faces))
      mismatches.push(mesh.userData.key);
    else triangles += mesh.faces.length / 12;
    mapped++;
  }
  return {
    mapped,
    triangles,
    mismatches,
    missing,
    unpairedMale: views[1].meshes
      .filter((m) => !pairs.has(m.userData))
      .map((m) => m.userData.key),
  };
}
if (import.meta.main) console.log(checkTemplates());
