import { test, expect } from "@playwright/test";
import { contacts } from "../src/contacts.js";
import { mealProfile } from "../src/food.js";
import { mealFlow } from "../src/meal.js";
import { tract } from "../src/tract.js";
import { matrixFit } from "../src/matrix.js";

test("Contact shell uses deposited atoms and removable waters", () => {
  for (const i of [0, 1]) {
    const wet = contacts(i),
      dry = contacts(i, false);
    expect(dry.choices).toHaveLength(i ? 9 : 11);
    expect(wet.water).toBe(6);
    expect(wet.choices[0].d).toBeCloseTo(i ? 2.335 : 2.468, 3);
    for (const c of wet.choices) {
      expect(c.i).toBeLessThan(wet.ligand);
      expect(c.j).toBeGreaterThanOrEqual(wet.ligand);
      expect(c.d).toBeLessThanOrEqual(3.5);
    }
    expect(wet.points.slice(0, wet.dry)).toEqual(dry.points);
    expect(wet.bonds).toEqual(dry.bonds);
  }
});
test("Six preparations preserve meal mass and vary intestinal hydrolysis", () => {
  const flow = mealFlow(tract("f"));
  const residual = [];
  for (let i = 0; i < 6; i++) {
    const meal = mealProfile("pasta", 200, i);
    expect(matrixFit(meal, 1).k).toEqual(
      [0.029, 0.031, 0.022, 0.034, 0.027, 0.021][i],
    );
    flow.setFood(meal);
    const end = flow.sample(40).nutrients[0];
    expect(end.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
    expect(flow.sample(1.6).nutrients[0][1]).toBeCloseTo(0.092, 6);
    residual.push(end[0]);
  }
  expect(new Set(residual).size).toBe(6);
  expect(residual[3]).toBeLessThan(residual[4]);
  expect(() => mealProfile("pasta", 200, 6)).toThrow();
});
test("Preparation updates the assay and crystal contacts switch back to MD", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.selectOption("#recipe", "pasta");
  await page.selectOption("#pastaPrep", "4");
  await expect(page.locator("#pastaProtein output")).toContainText(
    "cumulative",
  );
  await page.click("#pastaProtein summary");
  await expect(page.locator("#pastaProtein tbody tr")).toHaveCount(3);
  await page.click("#pastaProtein summary");
  await page
    .locator("#enzymeList summary")
    .filter({ hasText: "Pancreatic α-amylase" })
    .click();
  await expect(
    page.locator("#enzymeList details[open] .matrixEvidence"),
  ).toContainText("39.1%");
  await page.selectOption("#pastaPrep", "3");
  await expect(
    page.locator("#enzymeList details[open] .matrixEvidence"),
  ).toContainText("57.9%");
  await page.click("#brushToggle");
  await page.getByText("Binding site", { exact: true }).click();
  await expect(page.locator("#contactPanel option")).toHaveCount(17);
  await page.selectOption("#contactPanel select", "2");
  await page.locator("#contactPanel input").uncheck();
  await expect(page.locator("#contactPanel option")).toHaveCount(11);
  await page.getByText("ntSI", { exact: true }).click();
  await expect(page.locator("#contactPanel option")).toHaveCount(9);
  await page.locator("#contactPanel input").check();
  await expect(page.locator("#contactPanel option")).toHaveCount(15);
  await page.click("#mdStep");
  await expect(page.locator("#contactPanel")).toBeHidden();
  await expect(page.locator("#mdInfo")).toContainText("0.01 ps");
});
