import { test, expect } from "@playwright/test";
import { transportBalance } from "../src/nutrientTransport.js";
import { mealProfile, recipes } from "../src/food.js";
import { mealFlow } from "../src/meal.js";
import { tract } from "../src/tract.js";
import { elapsed, referenceMeals, tourTime } from "../src/physiology.js";

test("Transport routes preserve mass through changes in the physiological clock", () => {
  const linear = transportBalance((s) => Math.max(0, s - 10) / 60, 120, 30);
  for (const [key, value] of Object.entries({
    absorbed: 110 / 60,
    arrived: 80 / 60,
    inTransit: 0.5,
    uptakeRate: 1,
    arrivalRate: 1,
  }))
    expect(linear[key]).toBeCloseTo(value, 12);
  for (const sex of ["f", "m"]) {
    const flow = mealFlow(tract(sex));
    for (const key of Object.keys({ ...recipes, ...referenceMeals })) {
      const food = mealProfile(key);
      flow.setFood(food);
      for (const index of [0, 1, 2]) {
        const delay = index === 2 ? 30 : 0.5;
        let previous = 0;
        for (let time = 0; time <= 40; time += 0.25) {
          const state = flow.sample(time),
            route = state.transport(index, delay);
          const earlier = flow.sample(
            tourTime(elapsed(time, food.timing) - delay * 60, food.timing),
          );
          expect(route.arrived).toBeCloseTo(
            earlier.nutrients[index][3] * food.mass[index],
            9,
          );
          expect(route.inTransit + route.arrived).toBeCloseTo(
            state.nutrients[index][3] * food.mass[index],
            9,
          );
          expect(route.arrived + 1e-10).toBeGreaterThanOrEqual(previous);
          expect(route.uptakeRate).toBeGreaterThanOrEqual(-1e-10);
          expect(route.arrivalRate).toBeGreaterThanOrEqual(-1e-10);
          previous = route.arrived;
        }
        expect(flow.sample(0).transport(index, delay).arrived).toBe(0);
      }
    }
  }
});

test("Meal scrub and nutrient switches update the route and its mass ledger", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.click("#digestion");
  await page.click("#nutrientTransport summary");
  const clock = page.locator("#gutTime");
  await clock.fill("36");
  await expect(page.locator("#transportRoute")).toContainText(
    "hepatic portal vein",
  );
  await expect(page.locator("#transportArrived")).not.toHaveText("0.000 g");
  await page.selectOption("#nutrient", "2");
  await expect(page.locator("#transportRoute")).toContainText("thoracic duct");
  await expect(page.locator("#transportPending")).not.toHaveText("0.000 g");
  await page.selectOption("#transportDelay", "0");
  await expect(page.locator("#transportPending")).toHaveText("0.000 g");
  await expect(page.locator("#transportArrived")).toHaveText(
    await page.locator("#transportAbsorbed").textContent(),
  );
  await expect(clock).toHaveValue("36");
  await clock.fill("0");
  await expect(page.locator("#transportArrived")).toHaveText("0.000 g");
});
