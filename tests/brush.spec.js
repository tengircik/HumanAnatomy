import { test, expect } from "@playwright/test";
import { hydrolysis, brushSites } from "../src/brush.js";
import { mealFlow } from "../src/meal.js";
import { tract } from "../src/tract.js";
import { mealProfile } from "../src/food.js";
import structures from "../src/brushStructures.json" with { type: "json" };
test("Single-substrate half-saturation, competition and limited pools", () => {
  const half = hydrolysis(4.3 * 0.324, 0, 1, 1e-7);
  expect(half.rates[0]).toBeCloseTo(
    ((0.5 * 111 * brushSites) / 2) * 60 * 324e-9,
    7,
  );
  const both = hydrolysis(4.3 * 0.324, 1, 1, 1e-7);
  expect(both.rates[0]).toBeLessThan(half.rates[0]);
  expect(both.rates[3]).toBeGreaterThan(both.rates[1]);
  expect(hydrolysis(0, 0, 1, 1).rates).toEqual([0, 0, 0, 0]);
  expect(
    hydrolysis(1, 1, 1, 100).fractions.every((f) => f <= 1 && f > 0),
  ).toBeTruthy();
});
test("Domain rates match live glucose production", () => {
  const f = mealFlow(tract("f"));
  for (const t of [1, 19, 24.123, 27, 30, 35.87, 40]) {
    const s = f.sample(t);
    expect(s.brush.rates.reduce((x, y) => x + y, 0)).toBeCloseTo(
      (s.flux[2] * s.food.mass[0]) / 100,
      8,
    );
  }
  expect(f.sample(30).brush.rates.every((x) => x > 0)).toBeTruthy();
  f.setFood(mealProfile("salmon"));
  expect(f.sample(30).brush.rates).toEqual([0, 0, 0, 0]);
  for (const { trace, ligand } of structures) {
    expect(trace.length).toBeGreaterThan(800);
    expect(ligand.length).toBeGreaterThan(20);
    for (const p of ligand)
      expect(
        trace.some((q) => Math.hypot(...p.map((v, i) => v - q[i])) < 12),
      ).toBeTruthy();
  }
});
test("Rotate experimental structures while meal stays paused", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.locator("#gutTime").evaluate((el) => {
    el.value = 30;
    el.dispatchEvent(new Event("input"));
  });
  await page.click("#brushToggle");
  const canvas = page.locator("#molecules canvas");
  const before = await canvas.screenshot();
  await canvas.hover();
  await page.mouse.down();
  const rect = await canvas.boundingBox();
  await page.mouse.move(rect.x + 30, rect.y + 30, { steps: 5 });
  await page.mouse.up();
  const rotated = await canvas.screenshot();
  expect(rotated.equals(before)).toBe(false);
  await page.mouse.wheel(0, -150);
  expect((await canvas.screenshot()).equals(rotated)).toBe(false);
  await page.getByText("Binding site", { exact: true }).click();
  expect((await canvas.screenshot()).equals(before)).toBe(false);
  await page.getByText("ntSI", { exact: true }).click();
  await expect(page.locator(".crystal")).toContainText("3LPP");
  await expect(page.locator("#substrateRates tbody")).toContainText("11.1");
  await page.click("#digestion");
  await page.click("#enzymeField");
  await page.click("#resume");
  await expect(page.locator(".crystal")).toContainText("3LPP");
  await page.click("#enzymeToggle");
  await expect(page.locator("#enzymeList")).toBeVisible();
  await expect(page.locator("#gutTime")).toHaveValue("30");
});
