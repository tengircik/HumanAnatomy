import { test, expect } from "@playwright/test";
import { mealProfile } from "../src/food.js";
import { mealFlow } from "../src/meal.js";
import { tract } from "../src/tract.js";
import { referenceMeals, elapsed, tourTime } from "../src/physiology.js";
import { trajectory } from "../src/dynamics.js";
import { assays } from "../src/assays.js";
import { mgPerNmol } from "../src/catalysis.js";

test("Every assay has an individual substrate, source and kinetic pair", () => {
  expect(new Set(assays.map((a) => a[1])).size).toBe(11);
  for (const [, name, substrate, km, turnover, source] of assays) {
    expect(name && substrate && source.startsWith("https://")).toBeTruthy();
    expect(km).toBeGreaterThan(0);
    expect(turnover).toBeGreaterThan(0);
  }
});
test("Reference timing, secretion and tracer balance", () => {
  const flow = mealFlow(tract("f"));
  const { secreted } = flow.sample(40);
  expect(secreted[6] * mgPerNmol).toBeCloseTo(15.2, 1);
  expect(secreted[7] * mgPerNmol).toBeCloseTo(202.9, 1);
  for (const key of Object.keys(referenceMeals)) {
    const food = mealProfile(key);
    flow.setFood(food);
    expect(elapsed(27.2, food.timing) / 60).toBeCloseTo(food.study[2], 6);
    for (let t = 0; t <= 40; t += 0.25) {
      expect(tourTime(elapsed(t, food.timing), food.timing)).toBeCloseTo(t, 7);
      const s = flow.sample(t);
      expect(s.flux.every((x) => Number.isFinite(x) && x >= 0)).toBe(true);
    }
  }
});
test("Both bodies reproduce the fitted retention points within three percentage points", () => {
  for (const sex of ["f", "m"]) {
    const flow = mealFlow(tract(sex));
    for (const key of Object.keys(referenceMeals)) {
      const food = mealProfile(key);
      flow.setFood(food);
      for (const [i, m] of [30, 60, 120, 180, 240].entries()) {
        const { particles } = flow.sample(tourTime(m * 60, food.timing));
        expect(particles).toHaveLength(56);
        const retained = particles.filter((x) => x.d < flow.outlet).length / 56;
        expect(Math.abs(retained - food.study[4][i] / 100)).toBeLessThan(0.03);
      }
    }
  }
});
test("Both pocket trajectories have finite coordinates and intact bonds", () => {
  for (const index of [0, 1]) {
    const md = trajectory(index);
    expect(md.total).toBeGreaterThan(13000);
    expect(md.count).toBe(101);
    for (let i = 0; i < md.count; i++) {
      const s = md.sample(i);
      expect(s.rms).toBeLessThan(2);
      if (i) expect(s.rms).toBeGreaterThan(0);
      for (const [a, b] of s.bonds) {
        const d = Math.hypot(...s.points[a].map((v, k) => v - s.points[b][k]));
        if (!(d > 0.6 && d < 2.5)) throw Error("Invalid bond distance " + d);
      }
    }
  }
});
test("Switch meal, assay and independent atom playback", async ({ page }) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.locator("#gutTime").evaluate((el) => {
    el.value = 27.2;
    el.dispatchEvent(new Event("input"));
  });
  await page.selectOption("#recipe", "half");
  await expect(page.locator("#physClock")).toHaveText("01:06:36");
  await expect(page.locator("#foodSummary")).toContainText(
    "Starch proxy 13.7 g",
  );
  const assay = page.locator("#eggStudy");
  await expect(assay.locator("output")).toContainText(
    "% peptide bonds cleaved",
  );
  const travel = page.locator(".routePosition output");
  await expect(travel).toHaveText(/^\d+\.\d%$/);
  const position = await travel.textContent();
  const before = await assay.locator("output").textContent();
  await assay.locator("select").selectOption("0");
  await expect(assay.locator("output")).not.toHaveText(before);
  await expect(page.locator("#physClock")).toHaveText("01:06:36");
  await expect(travel).toHaveText(position);
  await page.getByText("Pancreatic proteases", { exact: true }).click();
  await page
    .locator("details[open] .assay select")
    .selectOption({ label: "Elastase · CELA3B" });
  await expect(page.locator("details[open] .assay:has(select)")).toContainText(
    "24.8",
  );
  await page.click("#brushToggle");
  await page.click("#mdStep");
  await expect(page.locator("#mdInfo")).toContainText("0.01 ps");
  await page.click("#mdPlay");
  await expect(page.locator("#mdInfo")).toContainText("1.00 ps", {
    timeout: 15000,
  });
  await expect(page.locator("#physClock")).toHaveText("01:06:36");
  await page.click("#mdReset");
  await expect(page.locator(".crystal")).toContainText("2QMJ");
});

import { eggDegree, eggFits } from "../src/egg.js";
test("Pepsin assay follows fragment exposure, caps each tracer and supports rewind", () => {
  expect(eggDegree(eggFits[2], 60)).toBeCloseTo(
    Math.log(1 + 85.84 * 1.264 * 60) / 1.264,
    10,
  );
  expect(eggDegree(eggFits[0], 250)).toBe(eggDegree(eggFits[0], 180));
  for (const sex of ["f", "m"]) {
    const flow = mealFlow(tract(sex));
    for (const key of ["full", "half", "quarter"]) {
      flow.setFood(mealProfile(key));
      expect(flow.sample(8.6).egg).toEqual(eggFits.map(() => 0));
      const snapshot = flow.sample(27.2).egg;
      expect(snapshot[0]).toBeLessThan(snapshot[3]);
      const end = flow.sample(40).egg;
      for (const [j, value] of end.entries()) {
        expect(value).toBeGreaterThanOrEqual(snapshot[j]);
        expect(value).toBeLessThanOrEqual(eggDegree(eggFits[j], 180) + 1e-8);
      }
      expect(flow.sample(27.2).egg).toEqual(snapshot);
    }
    flow.setFood(mealProfile("rice"));
    expect(flow.sample(27).egg).toBeNull();
  }
});

import { pastaDegree } from "../src/pastaProtein.js";
test("Pepsin exposure and pancreatin time select independent pasta endpoints", () => {
  for (const [g, ...values] of [
    [0, 0, 14, 28, 61],
    [30, 3.2, 22, 30, 62],
    [180, 8.1, 26, 37, 66],
  ]) {
    [0, 10, 30, 180].forEach((b, j) =>
      expect(pastaDegree(g, b)).toBeCloseTo(values[j], 10),
    );
  }
  expect(pastaDegree(15, 20)).toBeCloseTo(23.5, 10);
  expect(pastaDegree(200, 200)).toBe(66);
  expect(() => pastaDegree(-1, 0)).toThrow();
  for (const sex of ["f", "m"]) {
    const flow = mealFlow(tract(sex));
    flow.setFood(mealProfile("pasta"));
    expect(flow.sample(8.6).pastaProtein).toEqual([0, 0]);
    const mid = flow.sample(25).pastaProtein;
    const [gastric, total] = flow.sample(40).pastaProtein;
    expect(gastric).toBeGreaterThan(0);
    expect(gastric).toBeLessThanOrEqual(8.10001);
    expect(total).toBeGreaterThan(gastric);
    expect(total).toBeLessThanOrEqual(66.00001);
    expect(flow.sample(25).pastaProtein).toEqual(mid);
    flow.setFood(mealProfile("rice"));
    expect(flow.sample(40).pastaProtein).toBeNull();
  }
});
