import { test, expect } from "@playwright/test";
import { pancreasAssay } from "../src/lipolysis.js";
import { mealFlow } from "../src/meal.js";
import { mealProfile } from "../src/food.js";
import { tract } from "../src/tract.js";

test("Rounded bins reconstruct the two juice means without extending past the assay", () => {
  for (const [liquid, values] of [
    [false, [0, 60, 120, 145.5]],
    [true, [0, 235, 240, 259.5]],
  ]) {
    values.forEach((v, i) =>
      expect(pancreasAssay(liquid, 5 * i).released).toBeCloseTo(v, 9),
    );
    expect(pancreasAssay(liquid, 15).released / 15).toBeCloseTo(
      liquid ? 17.3 : 9.7,
      10,
    );
  }
  for (const t of [-1, 15.1, NaN, Infinity])
    expect(() => pancreasAssay(true, t)).toThrow();
});
test("Changing the pancreatic window preserves output and changes both lipid steps", () => {
  const flow = mealFlow(tract("m"));
  const state = (lipidRef) => {
    flow.setFood({ ...mealProfile("salmon"), lipidRef });
    return [19, 22, 26, 30].map((t) => {
      const s = flow.sample(t);
      return [
        ...s.flux.slice(7, 9),
        s.secreted[7],
        s.flux[6],
        s.nutrients[2].reduce((a, b) => a + b, 0),
      ];
    });
  };
  for (const [early, mean] of [
    [1, 4],
    [3, 5],
  ]) {
    const a = state(early),
      b = state(mean);
    for (const step of [0, 1])
      expect(
        a.some((v, i) => Math.abs(v[step] - b[i][step]) > 1e-9),
      ).toBeTruthy();
    a.forEach((v, i) => {
      expect(b[i][2]).toBe(v[2]);
      expect(b[i][3]).toBeCloseTo(v[3], 10);
      expect(b[i][4]).toBeCloseTo(1, 9);
    });
  }
});
test("Independent pancreatic time and meal parameters survive a profile switch", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page
    .locator("#enzymeList summary")
    .filter({ hasText: "Pancreatic lipase + colipase" })
    .click();
  const study = page.locator("#lipolysisStudy");
  await expect(study).toContainText("259.5 µmol/mg");
  await expect(study).toContainText("78.2 ± 4.4%");
  await study.locator("input").fill("10");
  await page.selectOption("#lipidRef", "5");
  await expect(study).toContainText("240.0 µmol/mg");
  await expect(page.locator("#enzymeList details[open]")).toContainText(
    "17.3 µmol FFA/min/mg",
  );
  await study.locator("input").fill("0");
  await expect(study).toContainText("Liquid · 0.0");
  await study.locator("input").fill("15");
  await study.scrollIntoViewIfNeeded();
  await study.screenshot({ path: "release/lipid322.png" });
});
