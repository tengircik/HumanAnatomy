import { expect, test } from "@playwright/test";
import { mealProfile, recipes } from "../src/food.js";
import { mealFlow } from "../src/meal.js";
import { tract } from "../src/tract.js";
import { elapsed, tourTime } from "../src/physiology.js";
import { saturation, conversion } from "../src/catalysis.js";
test("Catalytic saturation and finite supply", () => {
  expect(saturation(100, 100)).toBe(0.5);
  expect(saturation(1e8, 100)).toBeCloseTo(1, 5);
  expect(conversion(1, 20, 0.3, 0, 1, 1)).toBe(0);
  const consumed = (g) => g * conversion(1, g, 0.3, 100, 1, 0.01);
  expect(consumed(50)).toBeGreaterThan(consumed(25));
  expect(consumed(50)).toBeLessThan(2 * consumed(25));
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
