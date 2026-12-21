import { test, expect } from "@playwright/test";
import { eggSignal, trypsinEgg, eggMinutes } from "../src/eggResponse.js";
import { mealProfile } from "../src/food.js";
import { mealFlow } from "../src/meal.js";
import { tract } from "../src/tract.js";
import data from "../src/scanForces.json" with { type: "json" };
import { readFileSync } from "node:fs";

test("Energy differences reproduce the forces for each transferred H", () => {
  expect(Object.keys(data)).toHaveLength(5);
  for (const [key, { proton, rows }] of Object.entries(data)) {
    const model = JSON.parse(readFileSync("src/" + key + "Scan.json"));
    expect(model.elements[proton]).toBe("H");
    expect(model.pairs[2][1]).toBe(proton);
    expect(rows).toHaveLength(25);
    expect(rows[0].delta).toBe(0);
    for (const [i, r] of rows.entries()) {
      expect([r.delta, ...r.force].every(Number.isFinite)).toBe(true);
      expect(r.force).toHaveLength(3);
      if (i % 12 === 0)
        for (let j = 0; j < 3; j++)
          expect(Math.abs(r.force[j] - r.difference[j])).toBeLessThan(0.007);
    }
  }
});
test("Original signal scale, declining final interval and bounded interpolation", () => {
  expect(eggMinutes).toEqual([0, 60, 120, 240, 300]);
  const rows = [
    [0, 5, 23, 27, 33],
    [0, 39, 41, 49, 52],
    [0, 71, 82, 92, 90],
  ];
  for (const [i, [, series]] of trypsinEgg.entries()) {
    for (const [j, t] of eggMinutes.entries())
      expect(eggSignal(series, t).value).toBeCloseTo(rows[i][j] / 1000, 10);
    for (const t of [-1, 301, NaN, Infinity])
      expect(eggSignal(series, t)).toBeNull();
  }
  expect(eggSignal(trypsinEgg[2][1], 270).value).toBeCloseTo(0.091, 10);
  expect(eggSignal(trypsinEgg[2][1], 270).slope).toBeLessThan(0);
});
for (const sex of ["f", "m"])
  test(sex + " exposure stays bounded and rewinds for all portions", () => {
    const flow = mealFlow(tract(sex));
    for (const key of ["full", "half", "quarter"]) {
      flow.setFood(mealProfile(key));
      const sample = flow.sample(33.67).eggResponse;
      expect(sample.eligible).toBeGreaterThan(0);
      expect(sample.total).toBe(56);
      expect(flow.sample(0).eggResponse.values).toEqual([null, null, null]);
      for (const v of sample.values) expect(v > 0 && v <= 0.092).toBe(true);
      expect(flow.sample(33.67).eggResponse).toEqual(sample);
    }
    flow.setFood(mealProfile("rice"));
    expect(flow.sample(32).eggResponse).toBeNull();
  });
test("Probe is independent and force plot resets at stage exchange", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.selectOption("#recipe", "full");
  await page.click("#eggResponse summary");
  await page.locator("#gutTime").evaluate((el) => {
    el.value = "34";
    el.dispatchEvent(new Event("input"));
  });
  const egg = page.locator("#eggResponse");
  await expect(egg.locator("tbody")).not.toContainText("—");
  await egg.locator("input").fill("270");
  await expect(egg).toContainText("0.0910");
  await expect(page.locator("#gutTime")).toHaveValue("34");
  expect((await egg.locator("svg").boundingBox()).height).toBeGreaterThan(90);
  await egg.screenshot({ path: "release/response340.png" });
  await page.selectOption("#recipe", "mixed");
  await expect(egg).toBeHidden();
  await page.getByText("Pancreatic proteases", { exact: true }).click();
  await page.click("#inspectAcylation");
  await page.click("#cycleMode");
  await page.click("#forceStudy summary");
  const panel = page.locator("#forceStudy");
  await expect(panel).toContainText("F(H59)");
  const slider = page.getByLabel("Reaction coordinate", { exact: true });
  await slider.fill("25");
  await expect(panel).toContainText("ΔE 0.0 kJ/mol · |F(H74)|");
  await slider.fill("37");
  await expect(panel).toContainText("ΔE -47.7");
  expect((await panel.locator("svg").boundingBox()).height).toBeGreaterThan(50);
  await panel.screenshot({ path: "release/force340.png" });
  await page.selectOption("#bondScan select", "0");
  await expect(panel).toBeHidden();
  expect(errors).toEqual([]);
});
