import { test, expect } from "@playwright/test";
import { circulation, period } from "../src/circulation.js";
test("Closed circulation conserves blood and converges across the respiratory cycle", () => {
  const model = circulation(),
    fine = circulation({ steps: 2000 }),
    fixed = circulation({ coupled: false });
  let mass = 0,
    reverse = 0,
    error = 0;
  for (let i = 0; i < period * 200; i++) {
    const t = i / 200,
      s = model.sample(t),
      ref = fine.sample(t);
    mass = Math.max(mass, Math.abs(s.volume.reduce((a, b) => a + b) - 5000));
    reverse = Math.min(reverse, ...[0, 2, 3, 5].map((k) => s.flow[k]));
    error = Math.max(
      error,
      ...s.pressure.map((v, j) => Math.abs(v - ref.pressure[j])),
    );
  }
  expect(mass).toBeLessThan(1e-7);
  expect(reverse).toBe(0);
  expect(error).toBeLessThan(0.1);
  expect(model.residual).toBeLessThan(1e-7);
  expect(Math.max(...model.totals) - Math.min(...model.totals)).toBeLessThan(
    1e-7,
  );
  expect(model.output).toBeCloseTo(5.436, 2);
  expect(model.stroke).toBeCloseTo(75.51, 1);
  expect(model.sample(0)).toEqual(model.sample(period));
  expect(model.sample(1.6).air).toBeCloseTo(500);
  expect(model.sample(1.6).pressure[0]).not.toBeCloseTo(
    fixed.sample(1.6).pressure[0],
    1,
  );
});
test("Heart study synchronizes plots, breathing and motion", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("/");
  await page.waitForSelector("#loading", { state: "detached" });
  await page.locator("#jump").selectOption("cardiorespiratory");
  await expect(page.locator("#isolate")).toContainText("Show all");
  await page.locator("#pump input").fill("1.6");
  await expect(page.locator("#pumpClock")).toHaveText("1.60 s");
  await expect(page.locator("#airFlow")).toContainText("500 mL");
  expect(Number(await page.locator("#breath").inputValue())).toBeCloseTo(1.6);
  await page.locator("#pump select").selectOption({ index: 1 });
  await expect(page.locator("#pumpLegend")).toContainText("Pulmonary arteries");
  await page.locator("#play").click();
  await expect(page.locator("#pumpClock")).not.toHaveText("1.60 s");
  await page.locator("#play").click();
  await page.locator("#style button").last().click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: test.info().outputPath("heart.png") });
  expect(errors).toEqual([]);
});

import { register, linkCandidates } from "../src/register.js";
import { salivaData, salivaEstimate } from "../src/saliva.js";
import { pocketCheck } from "../src/pocketCheck.js";
import models from "../src/activeSites.json" with { type: "json" };
test("Pair aliases without guessing a side or resolving duplicates by order", () => {
  const mesh = (name) => ({
    userData: { name, system: "heart", path: ["heart"], id: "UBERON:0002084" },
  });
  const f = { sex: "f", meshes: [mesh("left_ventricle")] },
    m = {
      sex: "m",
      meshes: [mesh("heart_left_ventricle"), mesh("right_ventricle")],
    };
  const views = [f, m],
    pairs = () =>
      linkCandidates(
        views,
        register(
          views,
          () => "heart",
          (s) => s,
        ),
      );
  expect(pairs().get(f.meshes[0].userData)).toBe(m.meshes[0]);
  expect(pairs().get(m.meshes[0].userData)).toBe(f.meshes[0]);
  m.meshes.push(mesh("left_ventricle"));
  expect(pairs().size).toBe(0);
});
test("Collected saliva assay reproduces measured endpoints without extrapolation", () => {
  for (const [name, values] of Object.entries(salivaData))
    values.forEach((y, i) =>
      expect(salivaEstimate(name, i * 5).percent).toBeCloseTo(y),
    );
  expect(salivaEstimate("Pasta", 7.5).percent).toBe(26.5);
  expect(() => salivaEstimate("Bread", 16)).toThrow();
});
test("Check both catalytic pairs against the dry protein shell at every step", () => {
  for (const model of models)
    for (const frame of model.frames) {
      const n = pocketCheck(model, frame);
      expect(model.residues).not.toContain(n.residue);
      expect(n.distance).toBeGreaterThan(2.5);
      expect(frame.maxGradient).toBeLessThan(0.002);
      expect(n.distance).toBeLessThan(10);
    }
});

import { dissection } from "../src/detach.js";
import { Scene, Mesh, Vector3 } from "three";
test("Reversible separation preserves local motion and does not accumulate", () => {
  const state = dissection(),
    scene = new Scene(),
    m = new Mesh();
  scene.add(m);
  m.position.set(0.01, 0.02, 0.03);
  state.set([m], 100, 0, -35);
  state.set([m], 100, 0, -35);
  expect(m.getWorldPosition(new Vector3()).x).toBeCloseTo(0.11);
  m.position.x = 0.02;
  expect(m.getWorldPosition(new Vector3()).x).toBeCloseTo(0.12);
  expect(state.get(m)).toEqual([100, 0, -35]);
  state.reset();
  expect(m.parent).toBe(scene);
  expect(m.position.toArray()).toEqual([0.02, 0.02, 0.03]);
  expect(scene.children.length).toBe(1);
});
test("Move and restore selected surfaces in both views", async ({ page }) => {
  await page.goto("/");
  await page.waitForSelector("#loading", { state: "detached" });
  await page.locator("#detach summary").click();
  const capture = () => page.locator("#views").screenshot();
  const before = await capture();
  await page.locator("#detach input").first().fill("220");
  await expect(page.locator("#detach output").first()).toHaveText("220 mm");
  expect((await capture()).equals(before)).toBeFalsy();
  await page.locator("#detach button").last().click();
  await expect(page.locator("#detach output").first()).toHaveText("0 mm");
  await expect(page.locator("#detach button").last()).toBeDisabled();
});
