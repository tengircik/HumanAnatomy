import { test, expect } from "@playwright/test";
import { sucroseStep, sucrosePool, sucrase } from "../src/sucrase.js";
import { mealProfile } from "../src/food.js";
import { mealFlow } from "../src/meal.js";
import { tract } from "../src/tract.js";

test("SI kinetics at half saturation, integrated substrate loss and study limits", () => {
  const vmax = (12.2 * 725 * 60) / 1e6;
  expect(sucroseStep(9.75, 1, 1e-6) / 1e-6).toBeCloseTo(vmax / 2, 7);
  for (const s of [0.01, 1, 9.75, 80, 100]) {
    const d = sucroseStep(s, 1, 3);
    expect(d + 9.75 * Math.log(s / (s - d))).toBeCloseTo(3 * vmax, 9);
    const step = sucroseStep(s, 1, 1);
    expect(step + sucroseStep(s - step, 1, 2)).toBeCloseTo(d, 9);
  }
  expect(sucroseStep(101, 1, 1)).toBeNull();
  expect(sucroseStep(0, 1, 1)).toBe(0);
  expect(() => sucroseStep(1, 0, 1)).toThrow();
  expect(sucrosePool(mealProfile("full"), 2, 1)).toBeNull();
  expect(sucrase.km).toBe(9.75);
});

test("Each jam tracer arrives once and the measured range gates later predictions", () => {
  const food = mealProfile("full");
  const pool = sucrosePool({ ...food, sucroseShare: 0.25 }, 2, 1);
  const first = pool([1, 0], 1);
  expect(first.products).toBe(0);
  const second = pool([0, 0], 2);
  expect(second.products).toBeGreaterThan(0);
  expect(pool([1, 0], 2).delivered).toBeCloseTo(first.delivered, 10);
  const end = pool([1, 1], 2);
  expect(end.total).toBeCloseTo(end.products + end.remaining, 9);
  const high = sucrosePool({ ...food, sucroseShare: 1 }, 2, 1);
  expect(high([1, 1], 1).exceeded).toBe(true);
  expect(high([1, 1], 1000).exceeded).toBe(true);
});
test("Jam follows sandwich portions and preserves separate starch history", () => {
  const flow = mealFlow(tract("f"));
  for (const key of ["full", "half", "quarter"]) {
    const food = mealProfile(key);
    flow.setFood(food);
    const before = flow.sample(30);
    expect(before.sucrose).toBeUndefined();
    flow.setFood({ ...food, sucroseShare: 0.25 });
    expect(flow.sample(30).nutrients).toEqual(before.nutrients);
    let last = 0;
    for (let t = 0; t <= 40; t += 0.25) {
      const s = flow.sample(t).sucrose;
      expect(s.total).toBeCloseTo((food.jamCarbohydrate * 250) / 342.3, 8);
      expect(s.remaining + s.products).toBeCloseTo(s.delivered, 9);
      expect(s.products).toBeGreaterThanOrEqual(last);
      last = s.products;
    }
    expect(last).toBeGreaterThan(0);
    expect(flow.sample(0).sucrose.products).toBe(0);
  }
});
test("Human SI panel stays off for unknown jam and follows a paused meal", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.selectOption("#recipe", "full");
  await page
    .locator("#enzymeList summary")
    .filter({ hasText: "Maltase-glucoamylase" })
    .click();
  const out = page.locator("#sucraseStudy output");
  await expect(out).toContainText("Composition unknown");
  await page.selectOption("#sucroseShare", "25");
  const set = async (t) =>
    page.locator("#gutTime").evaluate((el, t) => {
      el.value = t;
      el.dispatchEvent(new Event("input"));
    }, t);
  await set(28);
  await expect(out).toContainText("13.51 mmol");
  await expect(out).not.toContainText("0.00 mmol each");
  await page.locator("#sucraseStudy").screenshot({ path: "release/si310.png" });
  await set(0);
  await expect(out).toContainText("0.00 mmol each");
  await page.selectOption("#recipe", "rice");
  await expect(out).toBeHidden();
  await expect(page.locator("#sucroseShare")).toBeHidden();
});

test("Analytic depletion agrees with fourth-order Runge–Kutta over 126 exposures", () => {
  for (const volume of [0.1625, 0.195, 0.26])
    for (const concentration of [0.0001, 0.1, 1, 9.75, 20, 50, 100])
      for (const dt of [1e-5, 0.05, 0.1, 0.5, 2, 6]) {
        const initial = volume * concentration,
          h = dt / 2048;
        // 12.2 s⁻¹ at the assumed 725 nmol gives 0.5307 mmol/min.
        const f = (x) => (-0.5307 * x) / (9.75 * volume + x);
        let x = initial;
        for (let i = 0; i < 2048; i++) {
          const a = f(x),
            b = f(x + (h * a) / 2),
            c = f(x + (h * b) / 2),
            d = f(x + h * c);
          x += (h * (a + 2 * b + 2 * c + d)) / 6;
        }
        const removed = sucroseStep(initial, volume, dt);
        expect(removed).not.toBeNull();
        expect(removed).toBeCloseTo(initial - x, 9);
      }
});
