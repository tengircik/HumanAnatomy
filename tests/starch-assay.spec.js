import { test, expect } from "@playwright/test";
import { starchAssayAt, starchAssays } from "../src/starchAssay.js";

test("Short products remain distinct from total recovery across both phases", () => {
  for (const trial of starchAssays) {
    expect(trial.points).toHaveLength(10);
    for (const point of trial.points) {
      expect(starchAssayAt(trial, point.minute)).toBe(point);
      expect(point.short).toBeLessThan(point.released);
    }
    for (const time of [0, 121, 149, 241, NaN])
      expect(starchAssayAt(trial, time)).toBeNull();
    expect(starchAssayAt(trial, 195).short).toBeCloseTo(
      (starchAssayAt(trial, 180).short + starchAssayAt(trial, 210).short) / 2,
    );
  }
  const [bread, wheat, glutenFree] = starchAssays;
  expect(starchAssayAt(bread, 120).short).toBeGreaterThan(50);
  expect(starchAssayAt(wheat, 120).short).toBeLessThan(20);
  expect(starchAssayAt(wheat, 240).released).toBeCloseTo(94.1, 0);
  expect(starchAssayAt(glutenFree, 240).released).toBeGreaterThan(100);
});

test("Laboratory observations can be probed separately from the simulated portion", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.selectOption("#recipe", "pasta");
  await page.locator("#gutTime").fill("24");
  await page.locator("#starchAssay summary").click();
  await expect(page.locator("#starchAssay select")).toHaveValue(
    "Wheat spaghetti",
  );
  await expect(page.locator("#starchMealContext")).toContainText("Meal now");
  await expect(page.locator("#starchMealContext")).toContainText(
    "Gastric assay fit",
  );
  const probe = page.getByLabel("Starch assay minutes");
  await probe.fill("135");
  await expect(page.locator("#starchAssay tbody td")).toHaveText(["—", "—"]);
  await probe.fill("240");
  await expect(page.locator("#starchAssay tbody td").first()).toHaveText(
    "94.1%",
  );
  await expect(page.locator("#starchAssayRate")).toContainText("210–240 min");
  await expect(page.locator("#gutTime")).toHaveValue("24");
  await page.selectOption("#recipe", "full");
  await expect(page.locator("#starchAssay select")).toHaveValue("White bread");
  await page
    .locator("#starchAssay")
    .screenshot({ path: "release/starch347.png" });
  await page.selectOption("#recipe", "rice");
  await expect(page.locator("#starchAssay")).toBeHidden();
});
