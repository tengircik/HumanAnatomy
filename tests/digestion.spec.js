import { test, expect } from "@playwright/test";
import { mealFlow, mealDuration } from "../src/meal.js";
import { tract } from "../src/tract.js";
import { digestiveStage } from "../src/digestion.js";

for (const sex of ["f", "m"])
  test("Conservative digestion along fragment trajectories " + sex, () => {
    const path = tract(sex),
      flow = mealFlow(path),
      at = (t) => flow.sample(t).nutrients;
    const early = at(2),
      gastric = at(17);
    expect(early[0][1]).toBeGreaterThan(0);
    expect(early[1][1]).toBe(0);
    expect(gastric[1][1]).toBe(0);
    expect(at(23)[1][1]).toBeGreaterThan(0);
    expect(gastric[2][1]).toBeGreaterThan(0);
    expect(gastric[0][1]).toBeGreaterThan(early[0][1]);
    const outlet = path.find("duodenum_descending").start;
    let prior = at(0);
    for (let i = 0; i <= mealDuration * 5; i++) {
      const state = flow.sample(i / 5),
        entered =
          state.particles.filter((p) => p.d >= outlet).length /
          state.particles.length;
      for (const [k, pools] of state.nutrients.entries()) {
        expect(Math.min(...pools)).toBeGreaterThanOrEqual(0);
        expect(pools.reduce((s, x) => s + x, 0)).toBeCloseTo(1, 10);
        expect(pools[3]).toBeGreaterThanOrEqual(prior[k][3]);
        expect(pools[3] + pools[2]).toBeLessThanOrEqual(entered + 1e-10);
      }
      prior = state.nutrients;
    }
    expect(prior.every((p) => p[3] > 0 && p[3] < 1)).toBeTruthy();
    expect(at(17)).toEqual(gastric);
    expect(
      [0, 4, 17, 26, 39].map(
        (t) => digestiveStage(path, flow.sample(t).bolus.d, 1)[2],
      ),
    ).toEqual(["salivary", "squamous", "chief", "acinar", "gut"]);
  });

test("Study digestion and return to the same meal", async ({ page }) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  const seek = (t) =>
    page.locator("#gutTime").evaluate((el, value) => {
      el.value = value;
      el.dispatchEvent(new Event("input"));
    }, t);
  await seek(17);
  await page.click("#digestion");
  await page.selectOption("#nutrient", "1");
  await expect(page.locator("#reaction")).toContainText("pepsin");
  await page.click("#enzymeField");
  await expect(page.locator("#fields")).toHaveValue("chief");
  await expect(page.locator("dialog output")).toContainText("1.0");
  await page.click("#resume");
  await expect(page.locator("#nutrient")).toHaveValue("1");
  await expect(page.locator("#gutTime")).toHaveValue("17");
  await expect(page.locator("#freeze")).toHaveText("Resume motion");
  await expect(page.locator("#mealStatus")).toContainText("Tracking");
  await seek(39);
  await page.selectOption("#nutrient", "2");
  await expect(page.locator("#reaction")).toContainText("chylomicrons");
  await expect(page.locator(".poolRow").last()).toContainText("Lymph");
  await expect(page.locator(".poolRow b").last()).not.toHaveText("0.0%");
  await seek(1);
  await expect(page.locator(".poolRow b").last()).toHaveText("0.0%");
  await page.click("#gutReset");
  await expect(page.locator("#pools")).toBeHidden();
});
