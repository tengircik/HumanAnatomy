import { test, expect } from "@playwright/test";
import { mealProfile } from "../src/food.js";
import { digestiveHistory } from "../src/digestion.js";
import { matrixFit } from "../src/matrix.js";
import { elapsed } from "../src/physiology.js";
import {
  fitIntestinalStarch,
  predictedShort,
  intestinalCheck,
  intestinalStarchFits,
  starchAssayAt,
  starchAssays,
} from "../src/starchAssay.js";

test("Pancreatin fits reserve two readings and reject incompatible anchors", () => {
  const residuals = [];
  for (const trial of starchAssays) {
    const fit = fitIntestinalStarch(trial);
    for (const time of [0, 30, 120])
      expect(predictedShort(fit, time)).toBeCloseTo(
        starchAssayAt(trial, 120 + time).short,
        10,
      );
    expect(predictedShort(fit, 121)).toBeNull();
    const checks = intestinalCheck(trial, fit);
    expect(checks.map((c) => c.minute)).toEqual([60, 90]);
    residuals.push(...checks.map((c) => Number(c.error.toFixed(3))));
    const points = trial.points.filter((p) => ![180, 210].includes(p.minute));
    expect(fitIntestinalStarch({ ...trial, points })).toEqual(fit);
    expect(() =>
      fitIntestinalStarch({ ...trial, points: points.slice(0, -1) }),
    ).toThrow();
  }
  expect(residuals).toEqual([0.438, -0.943, 3.825, -2.434, 2.965, 4.564]);
});
test("Each parcel exhausts its own 120 minute window and preserves starch mass", () => {
  for (const key of ["full", "half", "quarter", "pasta"]) {
    const food = { ...mealProfile(key, 300), phaseFit: true };
    const fit = matrixFit(food, 1);
    expect(fit).toBe(intestinalStarchFits[Number(key === "pasta")]);
    const hz = 10;
    const path = {
      find: (name) => ({ start: name === "duodenum_superior" ? 1 : 2 }),
    };
    const run = (entry) =>
      digestiveHistory(
        path,
        Array.from({ length: 301 }, (_, i) => ({
          d: entry.map((t) => (i >= t ? 2 : 0)),
        })),
        hz,
        food,
      );
    const both = run([10, 75]),
      single = [10, 75].map((t) => run([t]));
    expect(both(10).intestinalStarch).toMatchObject({
      within: 0,
      completed: 0,
      convertedGrams: 0,
    });
    expect(both(11.05).intestinalStarch.within).toBe(1);
    expect(both(17.5).intestinalStarch.within).toBe(2);
    expect(both(40).intestinalStarch).toMatchObject({
      within: 0,
      completed: 2,
      gramsPerMinute: 0,
    });
    const entryStarch =
      (single[0](10.9).nutrients[0][0] + single[1](17.4).nutrients[0][0]) / 2;
    expect(both(40).intestinalStarch.convertedGrams).toBeCloseTo(
      (entryStarch - both(40).nutrients[0][0]) * food.mass[0],
      9,
    );
    for (const [j, t] of [10.9, 17.4].entries()) {
      const initial = single[j](t).nutrients[0][0];
      for (const end of [20, 25, 30, 35, 40]) {
        const minutes = Math.min(
          120,
          (elapsed(end, food.timing) - elapsed(t, food.timing)) / 60,
        );
        const expected =
          initial * (1 - fit.limit * (1 - Math.exp(-fit.k * minutes)));
        expect(single[j](end).nutrients[0][0]).toBeCloseTo(expected, 10);
        const pools = both(end).nutrients[0];
        expect(pools[0]).toBeCloseTo(
          single.reduce((sum, s) => sum + s(end).nutrients[0][0] / 2, 0),
          9,
        );
        expect(pools.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
        expect(Math.min(...pools)).toBeGreaterThanOrEqual(0);
      }
    }
  }
});
test("Short products remain distinct from total recovery across both phases", () => {
  for (const trial of starchAssays) {
    expect(trial.points).toHaveLength(10);
    for (const point of trial.points) {
      expect(starchAssayAt(trial, point.minute)).toBe(point);
      expect(point.short).toBeLessThan(point.released);
    }
    for (const time of [0, 121, 149, 241, NaN])
      expect(starchAssayAt(trial, time)).toBeNull();
    expect(starchAssayAt(trial, 195).short).toBeCloseTo(
      (starchAssayAt(trial, 180).short + starchAssayAt(trial, 210).short) / 2,
    );
  }
  const [bread, wheat, glutenFree] = starchAssays;
  expect(starchAssayAt(bread, 120).short).toBeGreaterThan(50);
  expect(starchAssayAt(wheat, 120).short).toBeLessThan(20);
  expect(starchAssayAt(wheat, 240).released).toBeCloseTo(94.1, 0);
  expect(starchAssayAt(glutenFree, 240).released).toBeGreaterThan(100);
});

test("Laboratory observations can be probed separately from the simulated portion", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.selectOption("#recipe", "pasta");
  await page.locator("#gutTime").fill("24");
  await page.locator("#starchAssay summary").click();
  await expect(page.locator("#starchAssay select")).toHaveValue(
    "Wheat spaghetti",
  );
  await expect(page.locator("#starchMealContext")).toContainText("Meal now");
  await expect(page.locator("#starchMealContext")).toContainText(
    "Gastric assay fit",
  );
  await expect(page.locator("#starchChecks tr")).toHaveCount(2);
  await expect(page.locator("#intestinalRate")).toContainText("0.0707");
  await page.selectOption("#starchModel", "phase");
  await expect(page.locator("#starchMealContext")).toContainText(
    "Pancreatin proxy (wheat spaghetti)",
  );
  await expect(page.locator("#starchWindow")).toContainText(
    "Parcels within 120 min",
  );
  const probe = page.getByLabel("Starch assay minutes");
  await probe.fill("135");
  await expect(
    page.locator("#starchAssay table:first-of-type tbody td"),
  ).toHaveText(["—", "—"]);
  await probe.fill("240");
  await expect(
    page.locator("#starchAssay table:first-of-type tbody td").first(),
  ).toHaveText("94.1%");
  await expect(page.locator("#starchAssayRate")).toContainText("210–240 min");
  await expect(page.locator("#gutTime")).toHaveValue("24");
  await page.selectOption("#recipe", "full");
  await expect(page.locator("#starchAssay select")).toHaveValue("White bread");
  await page
    .locator("#starchAssay")
    .screenshot({ path: "release/starch347.png" });
  await expect(page.locator("#starchMealContext")).toContainText(
    "Pancreatin proxy (white bread)",
  );
  await page.selectOption("#recipe", "pasta");
  await page.selectOption("#pastaPrep", "1");
  await expect(page.locator("#starchModel")).toBeHidden();
  await expect(page.locator("#starchWindow")).toBeHidden();
  await expect(page.locator("#starchMealContext")).toContainText(
    "Standard matrix",
  );
  await page.selectOption("#recipe", "rice");
  await expect(page.locator("#starchAssay")).toBeHidden();
});
