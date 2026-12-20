import { test, expect } from "@playwright/test";
import { mealProfile } from "../src/food.js";
import { mealFlow } from "../src/meal.js";
import { tract } from "../src/tract.js";
import { elapsed, tourTime } from "../src/physiology.js";
import { mouthfuls, oralProducts } from "../src/mastication.js";

test("Timed oral reference reproduces net Table 4 products with no double counting", () => {
  for (const [fit, seconds, values, total, sem] of [
    [mouthfuls.bread, 27, [52, 62, 11, 380], 505, 28],
    [mouthfuls.pasta, 20, [44, 36, 12, 166], 258, 12],
  ]) {
    const s = oralProducts(fit, seconds);
    expect(s.total * 1000).toBeCloseTo(total, 10);
    expect(fit.sem).toBe(sem);
    for (const [i, p] of ["maltose", "triose", "tetraose", "glucans"].entries())
      expect(s[p] * 1000).toBeCloseTo(values[i], 10);
    expect(oralProducts(fit, 500)).toEqual(s);
    expect(oralProducts(fit, 0).total).toBeCloseTo(0);
  }
});
test("Chewing changes the upstream products without shifting later anchors or losing starch", () => {
  const flow = mealFlow(tract("m"));
  for (const key of ["pasta", "full", "half", "quarter"]) {
    const isPasta = key === "pasta",
      sec = isPasta ? 20 : 27;
    const meal = mealProfile(key),
      old = mealProfile(key, 200, 0, false);
    for (const t of [0, 0.1, 1.6, 2, 8.6, 9.9, 10, 21.7, 27.2, 38, 40]) {
      const s = elapsed(t, meal.timing);
      expect(tourTime(s, meal.timing)).toBeCloseTo(t, 9);
      if (t >= 10) expect(s).toBeCloseTo(elapsed(t, old.timing), 9);
    }
    expect(elapsed(1.6, meal.timing)).toBe(sec);
    expect(elapsed(8.6, meal.timing)).toBe(sec + 7);
    flow.setFood(meal);
    const end = flow.sample(1.6);
    expect(end.nutrients[0][1]).toBeCloseTo(isPasta ? 0.092 : 0.125, 9);
    expect(end.nutrients[0][0] - end.oral.glucans).toBeCloseTo(
      1 - end.oral.total,
      9,
    );
    let transfer = 0;
    for (let i = 1; i <= 96; i++)
      transfer += (flow.sample(i / 60).flux[0] * sec) / 96 / 60;
    expect(transfer).toBeCloseTo(end.oral.short * 100, 8);
    for (const t of [0, 0.8, 1.6, 3, 10, 22, 32, 40]) {
      const sample = flow.sample(t);
      const pool = sample.nutrients[0];
      expect(pool.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
      expect(Math.min(...pool)).toBeGreaterThanOrEqual(0);
      if (t <= 1.6) expect(pool[1]).toBeCloseTo(sample.oral.short, 9);
      if (t > 1.6) expect(sample.oral).toEqual(end.oral);
    }
  }
});

test("Pause, switch chewing protocols, rewind and restore the meal", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.selectOption("#recipe", "pasta");
  const set = async (t) =>
    page.locator("#gutTime").evaluate((el, t) => {
      el.value = t;
      el.dispatchEvent(new Event("input"));
    }, t);
  await set(1.6);
  await page
    .locator("#enzymeList > details")
    .first()
    .locator("summary")
    .click();
  const out = page.locator("#oralProducts output");
  await expect(out).toContainText("25.80%");
  await expect(page.locator("#physClock")).toHaveText("00:00:20");
  await page
    .locator("#oralProducts")
    .screenshot({ path: "release/oral310.png" });
  await page.selectOption("#chewingStudy", "legacy");
  await expect(out).toBeHidden();
  await expect(page.locator("#physClock")).toHaveText("00:00:15");
  await page.click("#digestion");
  await page.click("#enzymeField");
  await page.click("#resume");
  await expect(page.locator("#chewingStudy")).toHaveValue("legacy");
  await page.selectOption("#recipe", "half");
  await page.selectOption("#chewingStudy", "timed");
  await expect(page.locator("#physClock")).toHaveText("00:00:27");
  const summary = page
    .locator("#enzymeList > details")
    .first()
    .locator("summary");
  if (!(await out.isVisible())) await summary.click();
  await expect(out).toContainText("50.50%");
  await set(0);
  await expect(out).toContainText("0.00%");
  await page.selectOption("#recipe", "rice");
  await expect(out).toBeHidden();
  await expect(page.locator("#chewingStudy")).toBeHidden();
});
