import { test, expect } from "@playwright/test";
import {
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Vector3,
  BufferGeometry,
  Float32BufferAttribute,
} from "three";
import { diaphragm } from "../src/diaphragm.js";
import { passages } from "../src/hiatus.js";
import { breathing, isAbdominal } from "../src/breathing.js";

test("Lung clearance only affects combined views and leaves source coordinates intact", () => {
  const make = (name, y) => {
    const g = new BufferGeometry();
    g.setAttribute(
      "position",
      new Float32BufferAttribute([0, y, 0, 0.001, y, 0, 0, y, 0.001], 3),
    );
    g.computeVertexNormals();
    const m = new Mesh(g);
    m.userData = { name, path: [name], sex: "m" };
    return m;
  };
  const lung = make("lungs", 0.413),
    sheet = make("diaphragm", 0.425);
  const animate = breathing([lung, sheet]);
  const height = (m) => m.getVertexPosition(0, new Vector3()).y;
  for (const phase of [0, 1, 0]) {
    animate(phase);
    expect(height(lung)).toBeGreaterThanOrEqual(height(sheet));
  }
  sheet.visible = false;
  animate(0);
  expect(height(lung)).toBeCloseTo(0.413, 6);
  expect(lung.geometry.attributes.position.getY(0)).toBeCloseTo(0.413, 6);
});

for (const sex of ["f", "m"]) {
  test(
    sex + " diaphragm keeps three routes clear and lumbar ends anchored",
    () => {
      const data = [],
        geos = [];
      diaphragm(sex, data, geos);
      const parts = geos.map((g, i) => {
        const m = new Mesh(g, new MeshBasicMaterial({ side: DoubleSide }));
        m.userData = { ...data[i], sex };
        return m;
      });
      const animate = breathing(parts);
      for (const phase of [0, 0.5, 1, 0]) {
        animate(phase);
        const ray = (x, z) =>
          new Raycaster(
            new Vector3(x, 0.65, z),
            new Vector3(0, -1, 0),
          ).intersectObject(parts[0]);
        for (const [x, z, rx, rz] of Object.values(passages(sex === "f"))) {
          for (const sign of [-0.45, 0, 0.45])
            expect(ray(x + rx * sign, z + rz * sign)).toHaveLength(0);
        }
        expect(ray(-0.06, sex === "f" ? -0.06 : 0).length).toBeGreaterThan(0);
        for (const m of parts.slice(1, 3)) {
          const p = m.getVertexPosition(0, new Vector3());
          expect(p.y).toBeCloseTo(m.geometry.attributes.position.getY(0), 6);
        }
      }
    },
  );
  test(
    sex + " organ surfaces move inferiorly, taper near pelvis and recover",
    () => {
      const parts = [
        "liver",
        "gallbladder_",
        "biliary_tree",
        "pancreas",
        "spleen",
        "upper_urinary_tract",
        "colon",
        "small_intestine",
        "visceral_adipose",
      ].map((k) => {
        const g = new BufferGeometry();
        g.setAttribute(
          "position",
          new Float32BufferAttribute(
            [0.02, 0.32, 0, 0.02, 0.03, 0, 0.03, 0.35, 0],
            3,
          ),
        );
        const m = new Mesh(g);
        m.userData = { sex, path: [k], name: k };
        return m;
      });
      expect(isAbdominal({ path: ["colon"], name: "rectum" })).toBe(false);
      const animate = breathing(parts);
      const y = (m, i = 0) => m.getVertexPosition(i, new Vector3()).y;
      animate(1);
      for (const m of parts) {
        expect(y(m)).toBeLessThan(0.319);
        expect(y(m, 1)).toBeCloseTo(0.03, 6);
      }
      expect(y(parts[0])).toBeLessThan(y(parts[5]));
      animate(0);
      for (const m of parts) expect(y(m)).toBeCloseTo(0.32, 6);
    },
  );
}
test("Paired abdominal and superior passage views support pause and resume", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text().slice(0, 200));
  });
  await page.goto("/");
  await page.locator("#focus").waitFor();
  for (const key of ["passages", "abdominal_motion"]) {
    await page.selectOption("#jump", key);
    await expect(page.locator("h1")).toHaveText("Diaphragm");
    await page.waitForTimeout(2400);
    await page.locator("#breath").fill("0");
    await expect(page.locator("#phase")).toHaveText("Exhaled");
    const time = await page.locator("#time").textContent();
    await page.locator("#breath").fill("1.6");
    await expect(page.locator("#phase")).toHaveText("Inhaled");
    await page
      .locator("#views")
      .screenshot({ path: "test-results/" + key + ".png" });
    await expect(page.locator("#time")).toHaveText(time);
    await page.click("#play");
    await expect(page.locator("#time")).not.toHaveText(time);
  }
  expect(errors).toEqual([]);
});
