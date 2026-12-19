import { test, expect } from "@playwright/test";
import { riceFits, riceDigestibility } from "../src/riceProtein.js";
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
    }
    flow.setFood(mealProfile("pasta"));
    expect(flow.sample(24).riceProtein).toBeNull();
  }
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
  await panel.locator("summary").click();
  const time = await page.locator("#physClock").textContent();
  const live = await panel.locator("tbody").textContent();
  await page.getByLabel("Rice assay minutes").press("End");
  await expect(panel.locator("output")).toContainText("49.49 / 49.49");
  await expect(page.locator("#physClock")).toHaveText(time);
  expect(await panel.locator("tbody").textContent()).toBe(live);
  await page.locator("#portion").press("End");
  await expect(panel.locator("output")).toContainText("120 min");
  await expect(panel.locator("tbody")).not.toHaveText(live);
  await page.selectOption("#recipe", "pasta");
  await expect(panel).toBeHidden();
  await expect(page.locator("#pastaProtein")).toBeVisible();
  expect(errors).toEqual([]);
});
