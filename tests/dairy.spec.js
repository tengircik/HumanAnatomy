import { test, expect } from "@playwright/test";
import { dairyFits, milkHydrolysis } from "../src/assays.js";
test("Milk protein fits report the second-order endpoint and derivative", () => {
  for (const fit of dairyFits) {
    const [, k, limit] = fit;
    expect(milkHydrolysis(fit, 0).degree).toBe(0);
    expect(milkHydrolysis(fit, 1 / k).degree).toBeCloseTo(limit / 2, 8);
    const delta =
      milkHydrolysis(fit, 600.01).degree - milkHydrolysis(fit, 599.99).degree;
    expect(milkHydrolysis(fit, 600).rate).toBeCloseTo((60 * delta) / 0.02, 7);
  }
});
test("Chicken and isolated trypsin-2 views stay independent", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.selectOption("#recipe", "chicken");
  await page.locator("#gutTime").evaluate((el) => {
    el.value = 31;
    el.dispatchEvent(new Event("input"));
  });
  await expect(page.locator("#cleavage")).toContainText("Stewed");
  await expect(page.locator("#cleavage progress").first()).toHaveJSProperty(
    "max",
    100,
  );
  const snapshot = await page.locator("#cleavage").textContent();
  await page.getByText("Pancreatic proteases", { exact: true }).click();
  const milk = page.getByLabel("Milk assay minutes");
  await milk.press("Home");
  await expect(
    page.locator(".assay").filter({ hasText: "Human trypsin-2" }),
  ).toContainText("β-Casein · 0.00%");
  await milk.press("End");
  await expect(
    page.locator(".assay").filter({ hasText: "Human trypsin-2" }),
  ).toContainText("β-Casein · 5.22%");
  await expect(page.locator("#cleavage")).toHaveText(snapshot);
  await page.selectOption("#recipe", "rice");
  await expect(page.locator("#cleavage")).toBeHidden();
});
