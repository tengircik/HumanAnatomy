import { test, expect } from "@playwright/test";
import { riceFits, riceDigestibility } from "../src/riceProtein.js";
import { riceCooking, riceCookingDigestibility } from "../src/riceCooking.js";
import { mealProfile } from "../src/food.js";
import { mealFlow } from "../src/meal.js";
import { tract } from "../src/tract.js";
import { readFileSync } from "node:fs";

test("Rice controls reproduce the three reported endpoints without inventing a fourth", () => {
  const target = [39.02, 47.26, 49.49];
  expect(riceFits.map((f) => f.name)).toEqual(["CON", "EW2", "EW3"]);
  riceFits.forEach((f, i) => {
    expect(riceDigestibility(f, 0)).toBeCloseTo(0, 10);
    expect(riceDigestibility(f, 120)).toBeCloseTo(target[i], 10);
    expect(riceDigestibility(f, 150)).toBeCloseTo(target[i], 10);
    expect(riceDigestibility(f, 60)).toBeCloseTo(
      100 * (1 - Math.sqrt(1 - target[i] / 100)),
      10,
    );
    expect(() => riceDigestibility(f, -1)).toThrow();
  });
  const rows = readFileSync("docs/rice-protein.csv", "utf8")
    .trim()
    .split("\n")
    .slice(1)
    .map((l) => l.split(","));
  expect(rows).toHaveLength(18);
  expect(rows.filter((r) => r[2]).map((r) => [+r[1], +r[2]])).toEqual(
    target.map((n) => [120, n]),
  );
});
test("Rice estimates follow gastric residence on both trajectories and rewind exactly", () => {
  for (const sex of ["f", "m"]) {
    const flow = mealFlow(tract(sex));
    for (const portion of [50, 200, 500]) {
      flow.setFood(mealProfile("rice", portion));
      expect(flow.sample(8.6).riceProtein).toEqual([0, 0, 0]);
      expect(flow.sample(8.6).riceCooking).toEqual(Array(12).fill(0));
      const middle = flow.sample(24).riceProtein;
      expect(middle[0]).toBeGreaterThan(0);
      expect(middle[1]).toBeGreaterThan(middle[0]);
      expect(middle[2]).toBeGreaterThan(middle[1]);
      const end = flow.sample(40).riceProtein;
      for (const [i, n] of end.entries()) {
        expect(n).toBeGreaterThanOrEqual(middle[i]);
        expect(n).toBeLessThanOrEqual(riceFits[i].percent + 1e-8);
      }
      expect(flow.sample(24).riceProtein).toEqual(middle);
      const cooking = flow.sample(24).riceCooking;
      for (const [i, final] of flow.sample(40).riceCooking.entries()) {
        expect(final).toBeGreaterThan(cooking[i]);
        expect(final).toBeLessThanOrEqual(riceCooking[i].final * 100 + 1e-8);
      }
      expect(flow.sample(24).riceCooking).toEqual(cooking);
    }
    flow.setFood(mealProfile("pasta"));
    expect(flow.sample(24).riceProtein).toBeNull();
    expect(flow.sample(24).riceCooking).toBeNull();
  }
});
test("Both rice populations reproduce their endpoint bars and the reported X2 change", () => {
  expect(riceCooking).toHaveLength(12);
  for (const fit of riceCooking) {
    expect(riceCookingDigestibility(fit, 120, 0)).toBeCloseTo(
      fit.gastric * 100,
      10,
    );
    expect(riceCookingDigestibility(fit, 120, 120)).toBeCloseTo(
      fit.final * 100,
      10,
    );
    expect(riceCookingDigestibility(fit, 140, 160)).toBeCloseTo(
      fit.final * 100,
      10,
    );
  }
  for (const [i, gastric, final] of [
    [3, 9.4, 16.5],
    [4, 12.6, 15.8],
    [5, 10.3, 16.8],
  ]) {
    expect(
      Math.abs(
        100 * (1 - riceCooking[i].gastric / riceCooking[0].gastric) - gastric,
      ),
    ).toBeLessThan(0.4);
    expect(
      Math.abs(100 * (1 - riceCooking[i].final / riceCooking[0].final) - final),
    ).toBeLessThan(0.4);
  }
  // The prose gives 17.1% for X2 pressure cooking. Keep the digitized bar.
  expect(
    Math.abs(100 * (1 - riceCooking[4].final / riceCooking[0].final) - 17.1),
  ).toBeGreaterThan(1);
});
test("Rice assay time is independent of the meal and survives a portion change", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.selectOption("#recipe", "rice");
  await page.locator("#gutTime").evaluate((el) => {
    el.value = 24;
    el.dispatchEvent(new Event("input"));
  });
  const panel = page.locator("#riceProtein");
  await expect(panel.locator("tbody tr")).toHaveCount(3);
  await panel.getByText("How the estimates change").click();
  const time = await page.locator("#physClock").textContent();
  const live = await panel.locator("tbody").textContent();
  await page.getByLabel("Rice assay minutes").press("End");
  await expect(panel.locator("output").first()).toContainText("49.49 / 49.49");
  await expect(page.locator("#physClock")).toHaveText(time);
  expect(await panel.locator("tbody").textContent()).toBe(live);
  await page.locator("#portion").press("End");
  await expect(panel.locator("output").first()).toContainText("120 min");
  await expect(panel.locator("tbody")).not.toHaveText(live);
  await panel.getByText("Cultivar and cooking · two-phase assay").click();
  await page.selectOption("#riceCookingSample", "9");
  await expect(panel.locator("#riceCookingEnds")).toContainText("~63.0%");
  await expect(panel.locator("#riceCookingLive")).not.toHaveText(
    "Model now · 0.0%",
  );
  await expect(panel.locator("#riceCookingDiscrepancy")).toBeHidden();
  await page.selectOption("#riceCookingSample", "4");
  await expect(panel.locator("#riceCookingDiscrepancy")).toBeVisible();
  await page.selectOption("#recipe", "pasta");
  await expect(panel).toBeHidden();
  await expect(page.locator("#pastaProtein")).toBeVisible();
  expect(errors).toEqual([]);
});
