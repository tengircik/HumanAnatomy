import { expect, test } from "@playwright/test";
import { mealProfile, recipes } from "../src/food.js";
import { mealFlow } from "../src/meal.js";
import { tract } from "../src/tract.js";
import { elapsed, tourTime } from "../src/physiology.js";
import {
  saturation,
  conversion,
  kinetics,
  molecularWeights,
} from "../src/catalysis.js";
test("Catalytic saturation and finite supply", () => {
  expect(saturation(100, 100)).toBe(0.5);
  expect(saturation(1e8, 100)).toBeCloseTo(1, 5);
  expect(conversion(1, 20, 0.3, 0, 1, 1)).toBe(0);
  const consumed = (g) => g * conversion(1, g, 0.3, 100, 1, 0.01);
  expect(consumed(50)).toBeGreaterThan(consumed(25));
  expect(consumed(50)).toBeLessThan(2 * consumed(25));
});
test("Substrate depletion integrates the rate law across changes in step size", () => {
  for (const grams of [0.001, 1, 200]) {
    for (const dose of [1e-10, 0.1, 1, 100, 200, 500]) {
      const sites = dose / (200 * 60 * 162 * 1e-9);
      const fraction = conversion(1, grams, 0.3, sites, 1, 1);
      expect(fraction).toBeGreaterThan(0);
      expect(fraction).toBeLessThanOrEqual(1);
      if (fraction < 0.99999) {
        const expected =
          grams * fraction - ((80 * 162 * 0.3) / 1000) * Math.log1p(-fraction);
        expect(expected / dose).toBeCloseTo(1, 9);
      }
      let remaining = grams;
      for (let i = 0; i < 60; i++)
        remaining *= 1 - conversion(1, remaining, 0.3, sites, 1, 1 / 60);
      expect(remaining / grams).toBeCloseTo(1 - fraction, 11);
    }
  }
});

test("All generic reaction pools agree with an independent fraction-space bisection", () => {
  let maximumError = 0;
  for (const id of [0, 1, 3, 4, 5, 6, 7, 8]) {
    const [km, turnover] = kinetics[id];
    const mass = molecularWeights[Math.floor(id / 3)];
    for (const volume of [0.1625, 0.26, 0.4, 0.7]) {
      const halfMass = (km * mass * volume) / 1000;
      for (const grams of [1e-12, 1e-6, 0.01, 0.2, 1, 10, 50, 150]) {
        for (const ratio of [1e-10, 0.001, 0.1, 0.5, 0.9, 1, 1.1, 3, 10, 100]) {
          const dose = grams * ratio;
          const sites = dose / (turnover * 60 * mass * 1e-9);
          const actual = conversion(id, grams, volume, sites, 1, 1);
          let low = 0,
            high = 1;
          for (let iteration = 0; iteration < 90; iteration++) {
            const mid = (low + high) / 2;
            if (grams * mid - halfMass * Math.log1p(-mid) < dose) low = mid;
            else high = mid;
          }
          maximumError = Math.max(
            maximumError,
            Math.abs(actual - (low + high) / 2),
          );
        }
      }
    }
  }
  expect(maximumError).toBeLessThan(1e-12);
});

test("Sandwich secretion uses the selected portion's energy and lipid share", () => {
  const flow = mealFlow(tract("m"));
  for (const key of ["quarter", "half", "full"]) {
    const food = mealProfile(key);
    const drive =
      ((1 - Math.exp(-food.kcal / 175)) / (1 - Math.exp(-260 / 175))) *
      (1 + 0.22 * ((9 * food.mass[2]) / food.kcal - 36 / 260));
    flow.setFood(food);
    const sample = flow.sample(tourTime(45 * 60, food.timing));
    expect(sample.secretion[1]).toBeCloseTo((1450 * drive) / 6, 8);
  }
});

test("Portion, composition and mass conservation across recipes", () => {
  const flow = mealFlow(tract("f"));
  for (const key of Object.keys(recipes)) {
    let prior = 0,
      previousDuration = 0;
    for (const amount of [50, 200, 500]) {
      const food = mealProfile(key, amount);
      flow.setFood(food);
      const end = flow.sample(40);
      expect(end.secreted[1]).toBeGreaterThan(prior);
      expect(end.environment.min).toBeGreaterThan(previousDuration);
      prior = end.secreted[1];
      previousDuration = end.environment.min;
      for (const t of [0, 1, 10, 24, 26, 35, 40]) {
        expect(tourTime(elapsed(t, food.scale), food.scale)).toBeCloseTo(t, 8);
        const s = flow.sample(t);
        s.nutrients.forEach((a, k) => {
          expect(Math.min(...a)).toBeGreaterThanOrEqual(0);
          expect(a.reduce((x, y) => x + y, 0)).toBeCloseTo(
            food.mass[k] ? 1 : 0,
            9,
          );
          if (!food.mass[k])
            expect(s.flux.slice(k * 3, k * 3 + 3)).toEqual([0, 0, 0]);
        });
      }
    }
  }
});
test("Food controls preserve paused study and survive microscopy", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.locator("#gutTime").evaluate((el) => {
    el.value = 25;
    el.dispatchEvent(new Event("input"));
  });
  await page.selectOption("#recipe", "salmon");
  await page.locator("#portion").press("End");
  await expect(page.locator("#portionLabel")).toHaveText("500 g");
  await expect(page.locator("#physClock")).not.toHaveText("01:00:00");
  await page.click("#digestion");
  await expect(page.locator("#nutrient")).toHaveValue("1");
  await page.getByText("Pancreatic proteases", { exact: true }).click();
  await expect(page.locator("details[open] .enzymeDose")).toContainText(
    "nmol/min",
  );
  await page.click("#enzymeField");
  await page.click("#resume");
  await expect(page.locator("#portion")).toHaveValue("500");
  await expect(page.locator("#recipe")).toHaveValue("salmon");
  await expect(page.locator("#gutTime")).toHaveValue("25");
});
