import { test, expect } from "@playwright/test";
import { mealProfile } from "../src/food.js";
import { fraction, matrices, degree, chickenFits } from "../src/matrix.js";
import { mealFlow } from "../src/meal.js";
import { tract } from "../src/tract.js";
import scans from "../src/reactions.json" with { type: "json" };
test("Measured endpoints and compartment gates", () => {
  const flow = mealFlow(tract("f"));
  for (const [key, target] of [
    ["pasta", 0.15],
    ["full", 0.13],
    ["quarter", 0.13],
    ["half", 0.13],
  ]) {
    flow.setFood(mealProfile(key,200,0,false));
    expect(flow.sample(1.6).nutrients[0][1]).toBeCloseTo(target, 6);
  }
  for (const key of ["full", "half", "quarter"]) {
    const food = mealProfile(key);
    const [starch, protein, fat] = food.mass;
    expect(
      4 * (starch + protein + food.jamCarbohydrate) + 9 * fat + food.fiberKcal,
    ).toBeCloseTo(food.kcal, 9);
    expect(starch).toBeCloseTo(27.4 * food.study[1], 9);
    const fit = matrices[key][1];
    expect(fit.limit * fraction(fit, 30)).toBeCloseTo(
      0.868 * (1 - Math.exp(-1.14)),
      9,
    );
  }
  flow.setFood(mealProfile("salmon"));
  expect(flow.sample(8).nutrients[1][0]).toBeCloseTo(1, 8);
  const intact = 1 - fraction(matrices.salmon[3], 120);
  expect(intact).toBeCloseTo(0.4103, 6);
  expect(intact * (1 - fraction(matrices.salmon[4], 60))).toBeCloseTo(
    0.0982,
    6,
  );
  expect(fraction(matrices.rice[0], 2)).toBeCloseTo(0.0382, 10);
  flow.setFood(mealProfile("rice"));
  expect(flow.sample(1.6).nutrients[0][1]).toBeCloseTo(
    1 - 0.9618 ** (1 / 8),
    6,
  );
  for (const key of ["pasta", "rice"]) {
    flow.setFood(mealProfile(key));
    const fit = matrices[key][1];
    const intake = flow.sample(19).nutrients[0][0];
    const residual = flow.sample(40).nutrients[0][0];
    expect(residual).toBeGreaterThan(0);
    expect(residual).toBeLessThan(intake);
  }
});
test("All three scans preserve atoms and exchange exactly two covalent bonds", () => {
  for (const m of scans) {
    expect(m.frames).toHaveLength(25);
    const key = (i, j) => [Math.min(i, j), Math.max(i, j)].join("-");
    const links = (f) =>
      new Set(f.bonds.filter((b) => b[2] > 0.5).map(([i, j]) => key(i, j)));
    const expected = links(m.frames[0]);
    for (const frame of m.frames) {
      expect(frame.points).toHaveLength(m.elements.length);
      expect(frame.points.flat().every(Number.isFinite)).toBeTruthy();
      expect(frame.order.every(Number.isFinite)).toBeTruthy();
    }
    m.pairs.forEach(([i, j], idx) => {
      const p = key(i, j);
      expect(expected.has(p)).toBe(idx % 2 === 0);
      if (idx % 2) expected.add(p);
      else expected.delete(p);
    });
    expect(links(m.frames.at(-1))).toEqual(expected);
  }
});
test("Food evidence and independent reversible reaction scan", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.selectOption("#recipe", "pasta");
  await page
    .locator("#enzymeList summary")
    .filter({ hasText: "Pancreatic α-amylase" })
    .click();
  await expect(page.locator("details[open] .matrixEvidence")).toContainText(
    "0.029",
  );
  await page.click("#brushToggle");
  await page.click("#reactionToggle");
  await page.selectOption("#bondScan select", "1");
  await expect(page.locator("#bondReadout")).toContainText("Break C2–N4");
  await page.click("#playScan");
  await expect(page.locator("#bondScan input")).toHaveValue("24", {
    timeout: 12000,
  });
  await page.click("#resetScan");
  await expect(page.locator("#bondScan input")).toHaveValue("0");
  await page.click("#reactionToggle");
  await page.click("#mdStep");
  await expect(page.locator("#mdInfo")).toContainText("0.01 ps");
});

test("Chicken peptide-bond endpoints, exposure caps and rewind", () => {
  for (const [i, fit] of chickenFits.entries()) {
    expect(degree(fit, 60, 0)).toBeCloseTo([1.48, 1, 0.5][i], 6);
    expect(degree(fit, 60, 60)).toBeCloseTo([49.73, 42.24, 39.54][i], 6);
    expect(degree(fit, 200, 200)).toEqual(degree(fit, 60, 60));
  }
  const flow = mealFlow(tract("m"));
  flow.setFood(mealProfile("chicken"));
  const late = flow.sample(37).cleavage;
  expect(late[0]).toBeGreaterThan(late[1]);
  expect(flow.sample(8).cleavage).toEqual([0, 0, 0]);
  expect(flow.sample(37).cleavage).toEqual(late);
});
