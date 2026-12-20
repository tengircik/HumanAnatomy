import { test, expect } from "@playwright/test";
import { mealProfile } from "../src/food.js";
import { mealFlow } from "../src/meal.js";
import { tract } from "../src/tract.js";
import { pancreaticEggFits, solubleProtein } from "../src/eggPancreas.js";

test("Solubility interpolates only within each published pancreatic enzyme interval", () => {
  const references = [
    [55.8, 95.8],
    [77.6, 95.3],
    [43.3, 79.9],
  ];
  for (const [j, fit] of pancreaticEggFits.entries()) {
    const [first, last] = references[j];
    expect(solubleProtein(fit, 60)).toBeCloseTo(first, 10);
    expect(solubleProtein(fit, 420)).toBeCloseTo(last, 10);
    expect(solubleProtein(fit, 240)).toBeCloseTo(
      100 - Math.sqrt((100 - first) * (100 - last)),
      10,
    );
    for (const t of [59.99, 420.01, NaN, Infinity])
      expect(solubleProtein(fit, t)).toBeNull();
    const slope =
      (solubleProtein(fit, 240.001) - solubleProtein(fit, 239.999)) / 0.002;
    expect(slope).toBeCloseTo(fit.k * (100 - solubleProtein(fit, 240)), 8);
  }
});

for (const sex of ["f", "m"])
  test(
    sex +
      " eligible intestinal tracers are counted independently of gastric pepsin",
    () => {
      const flow = mealFlow(tract(sex));
      const counts = [];
      for (const key of ["full", "half", "quarter"]) {
        flow.setFood(mealProfile(key));
        expect(flow.sample(20).pancreaticEgg).toEqual({
          eligible: 0,
          total: 56,
          values: [null, null, null],
        });
        counts.push(flow.sample(30).pancreaticEgg.eligible);
        const before = flow.sample(35.123).pancreaticEgg;
        const late = flow.sample(40).pancreaticEgg;
        expect(late.eligible).toBeGreaterThan(0);
        expect(late.eligible).toBeLessThanOrEqual(late.total);
        for (const [j, value] of late.values.entries()) {
          expect(value).toBeGreaterThan(pancreaticEggFits[j].early);
          expect(value).toBeLessThanOrEqual(pancreaticEggFits[j].late);
        }
        expect(flow.sample(35.123).pancreaticEgg).toEqual(before);
      }
      expect(new Set(counts).size).toBeGreaterThan(1);
      flow.setFood(mealProfile("mixed"));
      expect(flow.sample(40).pancreaticEgg).toBeNull();
    },
  );

test("Assay slider leaves exposure unchanged and meal rewind clears unsupported values", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.selectOption("#recipe", "full");
  const set = async (t) =>
    page.locator("#gutTime").evaluate((el, t) => {
      el.value = t;
      el.dispatchEvent(new Event("input"));
    }, t);
  await set(39);
  const live = page.locator("#eggPancreas > table");
  await expect(live).toContainText("%");
  const snapshot = await live.textContent();
  await page.click("#eggPancreas summary");
  await page.locator("#eggPancreas input").press("End");
  await expect(page.locator("#eggPancreas details")).toContainText("95.80");
  await expect(live).toHaveText(snapshot);
  await page
    .locator("#eggPancreas details table")
    .screenshot({ path: "release/egg-assays.png" });
  expect(
    await page
      .locator("#eggPancreas")
      .evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(1);
  await expect(page.locator("#gutTime")).toHaveValue("39");
  await set(15);
  await expect(page.locator("#eggPancreas output")).toContainText("0 / 56");
  await expect(live).not.toContainText("%");
  await page.selectOption("#recipe", "salmon");
  await expect(page.locator("#eggPancreas")).toBeHidden();
});
