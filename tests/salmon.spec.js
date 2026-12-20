import { test, expect } from "@playwright/test";
import { mealProfile } from "../src/food.js";
import { mealFlow } from "../src/meal.js";
import { tract } from "../src/tract.js";
import { salmonFits, intactSalmon } from "../src/salmon.js";

test("Salmon survival uses conditional intestinal retention and caps both phases", () => {
  const table = [
    [41.03, 9.82],
    [20.06, 1.09],
    [27.73, 2.49],
    [5.23, 0.44],
  ];
  for (const [i, fit] of salmonFits.entries()) {
    const [g, d] = table[i];
    expect(intactSalmon(fit, 0, 0)).toBe(100);
    expect(intactSalmon(fit, 120, 0)).toBeCloseTo(g, 9);
    expect(intactSalmon(fit, 120, 60)).toBeCloseTo(d, 9);
    expect(intactSalmon(fit, 130, 90)).toBeCloseTo(d, 9);
    expect(intactSalmon(fit, 60, 30)).toBeCloseTo(Math.sqrt(100 * d), 9);
    expect(() => intactSalmon(fit, NaN, 1)).toThrow();
  }
});

test("Salmon readouts rewind with both specimens and clear on recipe changes", () => {
  for (const sex of ["f", "m"]) {
    const flow = mealFlow(tract(sex));
    flow.setFood(mealProfile("salmon"));
    expect(flow.sample(8).salmonProtein).toEqual([100, 100, 100, 100]);
    const mid = flow.sample(25).salmonProtein;
    const late = flow.sample(40).salmonProtein;
    for (const [i, x] of mid.entries()) {
      expect(x).toBeLessThan(100);
      expect(late[i]).toBeLessThanOrEqual(x);
      expect(late[i]).toBeGreaterThanOrEqual(salmonFits[i].final - 1e-8);
    }
    expect(flow.sample(25).salmonProtein).toEqual(mid);
    flow.setFood(mealProfile("rice"));
    expect(flow.sample(25).salmonProtein).toBeNull();
  }
});

test("Salmon study shows four protocols and their measured uncertainty", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.selectOption("#recipe", "salmon");
  await expect(page.locator("#salmonProtein output")).toHaveCount(4);
  await page.click("#salmonProtein summary");
  await expect(page.locator("#salmonProtein details")).toContainText(
    "20.06 ± 0.28",
  );
  await page.selectOption("#recipe", "rice");
  await expect(page.locator("#salmonProtein")).toBeHidden();
});
