import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { orbitalTemplate, register, linkCandidates } from "../src/register.js";

function assembly(sex, file) {
  const data = gunzipSync(readFileSync("public/" + sex + "-" + file + ".bin"));
  let p = 0;
  const meshes = [];
  for (const d of JSON.parse(readFileSync("public/" + sex + ".json"))) {
    if (file !== "overview" && d.system !== file) continue;
    const n = data.readUInt32LE(p),
      f = data.readUInt32LE(p + 4);
    p += 8;
    if (d.id === "UBERON:0002644")
      meshes.push({
        userData: { ...d, sex },
        v: new Float32Array(data.buffer, data.byteOffset + p, n * 3),
        faces: data.subarray(p + n * 12, p + (n + f) * 12),
      });
    p += (n + f) * 12;
  }
  expect(p).toBe(data.length);
  return { sex, meshes };
}

for (const file of ["overview", "nervous"])
  test(
    file +
      " orbital subdivisions share topology and differ by translation within 1 µm",
    () => {
      const views = ["f", "m"].map((sex) => assembly(sex, file));
      const rows = register(
        views,
        (d) => d.path[0],
        (s) => s,
      );
      expect(rows).toHaveLength(8);
      expect(rows.every((r) => r.match === "Template candidate")).toBe(true);
      const pairs = linkCandidates(views, rows);
      for (const a of views[0].meshes) {
        const d = a.userData,
          b = pairs.get(d);
        expect(b.userData.name).toBe(d.name);
        expect(pairs.get(b.userData)).toBe(a);
        expect(a.faces.equals(b.faces)).toBe(true);
        expect(a.v.length).toBe(b.v.length);
        for (let j = 0; j < 3; j++) {
          let min = Infinity,
            max = -Infinity;
          for (let i = j; i < a.v.length; i += 3) {
            const diff = a.v[i] - b.v[i];
            min = Math.min(min, diff);
            max = Math.max(max, diff);
          }
          expect(max - min).toBeLessThan(1e-6);
        }
        expect(
          orbitalTemplate({ ...d, path: [d.path[0], "other", d.name] }),
        ).toBe("");
      }
      views[0].meshes.push(views[0].meshes[0]);
      const dup = register(
        views,
        (d) => d.path[0],
        (s) => s,
      );
      expect(dup.filter((r) => r.match === "Ambiguous")).toHaveLength(3);
    },
  );

test("Orbitofrontal shared templates carry the comparison warning", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.click("#register summary");
  console.log(await page.locator("#registerStats").textContent());
  await page.selectOption("#regMatch", "Template candidate");
  await page.fill("#regQuery", "UBERON:0002644");
  await expect(page.locator("#regResults button")).toHaveCount(8);
  await page.locator("#regResults button").first().click();
  await expect(page.locator("#panel")).toContainText("Shared Allen template");
});
