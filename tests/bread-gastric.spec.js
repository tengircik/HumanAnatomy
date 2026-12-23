import { test, expect } from "@playwright/test";
import { mealFlow } from "../src/meal.js";
import { mealProfile } from "../src/food.js";
import { tract } from "../src/tract.js";
import {
  breadGastric,
  breadAssayPH,
  breadRelease,
} from "../src/breadGastric.js";

test("The four trials preserve observations, control conditions and measured limits", () => {
  expect(breadGastric.reduce((n, trial) => n + trial.points.length, 0)).toBe(
    43,
  );
  const [water, snack, lunch, fixed] = breadGastric;
  expect(breadAssayPH(snack, 30)).toBe(2);
  expect(breadAssayPH(lunch, 30)).toBe(4);
  expect(breadAssayPH(fixed, 30)).toBe(6);
  expect(
    breadRelease(snack, 30, "starch") - breadRelease(water, 30, "starch"),
  ).toBeGreaterThan(50);
  for (const trial of breadGastric) {
    for (const nutrient of ["starch", "protein"]) {
      for (const point of trial.points)
        expect(breadRelease(trial, point.minute, nutrient)).toBeCloseTo(
          point[nutrient],
          9,
        );
      expect(breadRelease(trial, 110, nutrient)).toBe(
        trial.points.at(-1)[nutrient],
      );
    }
  }
});

test("Gastric release uses each meal fragment and rewinds on both bodies", () => {
  for (const sex of ["f", "m"]) {
    const flow = mealFlow(tract(sex));
    flow.setFood(mealProfile("full"));
    expect(flow.sample(0).breadGastric).toEqual([]);
    const values = flow.sample(24).breadGastric;
    expect(values).toHaveLength(4);
    expect(values[1][0]).toBeGreaterThan(values[0][0]);
    flow.sample(40);
    expect(flow.sample(24).breadGastric).toEqual(values);
    flow.setFood(mealProfile("rice"));
    expect(flow.sample(24).breadGastric).toBeNull();
  }
});

test("Assay trial and probe leave the meal clock fixed", async ({ page }) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.selectOption("#recipe", "full");
  await page.locator("#gutTime").fill("24");
  await page.locator("#breadGastric summary").click();
  await expect(page.locator("#breadLive")).toContainText("Meal comparison");
  await page.locator("#breadGastric select").selectOption({ index: 2 });
  await page.getByLabel("Baguette assay minutes").fill("30");
  await expect(page.locator("#breadProbe")).toContainText("pH 4.0");
  await expect(page.locator("#gutTime")).toHaveValue("24");
  await page
    .locator("#breadGastric")
    .screenshot({ path: "release/bread346.png" });
  await page.selectOption("#recipe", "rice");
  await expect(page.locator("#breadGastric")).toBeHidden();
});
