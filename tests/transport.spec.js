import assert from "node:assert/strict";
import { test, expect } from "@playwright/test";
import {
  transportBalance,
  dispersedArrival,
  firstPass,
} from "../src/nutrientTransport.js";
import { mealProfile, recipes } from "../src/food.js";
import { mealFlow } from "../src/meal.js";
import { tract } from "../src/tract.js";
import { elapsed, referenceMeals, tourTime } from "../src/physiology.js";

test("Distributed arrival agrees with the integrated impulse response and drains after the last sample", () => {
  const arrival = dispersedArrival(
    [0, 0.01, 7, 21, 60, 91, 120],
    [0, 0.01, 7, 21, 60, 60, 60],
    30,
  );
  // Unit input from 0 to 60 seconds, then zero. Independently integrate
  // the residence-time CDF over the input interval using midpoint quadrature.
  for (const t of [0, 0.01, 3, 7, 12.4, 60, 73, 91, 100, 120, 360, 900, 14]) {
    const length = Math.min(t, 60),
      step = length / 20000;
    let expected = 0;
    for (let j = 0; j < 20000; j++) {
      const x = (t - (j + 0.5) * step) / 15;
      expected += step * (1 - (1 + x) * Math.exp(-x));
    }
    expect(arrival(t)).toBeCloseTo(expected, 6);
  }
  expect(() => dispersedArrival([0, 1, 2], [0, 2, 1], 1)).toThrow();
  expect(() => dispersedArrival([0, 0], [0, 1], 30)).toThrow();
  expect(() => firstPass({ arrived: 1, arrivalRate: 2 }, 1.01)).toThrow();
});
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
        let previous = 0,
          previousSpread = 0;
        for (let time = 0; time <= 40; time += 0.25) {
          const state = flow.sample(time),
            route = state.transport(index, delay);
          const earlier = flow.sample(
            tourTime(elapsed(time, food.timing) - delay * 60, food.timing),
          );
          // Use native assertions in the dense time sweep to avoid recording
          // a browser test step for each numerical operation.
          const near = (a, b, tol = 1e-10) =>
            assert(
              Math.abs(a - b) <= tol,
              [sex, key, index, time, a, b].join(" / "),
            );
          near(route.arrived, earlier.nutrients[index][3] * food.mass[index]);
          near(
            route.inTransit + route.arrived,
            state.nutrients[index][3] * food.mass[index],
          );
          assert(route.arrived + 1e-10 >= previous);
          assert(route.uptakeRate >= -1e-10 && route.arrivalRate >= -1e-10);
          const spread = state.transport(index, delay, true);
          assert.equal(spread.absorbed, route.absorbed);
          near(spread.arrived + spread.inTransit, route.absorbed);
          assert(
            spread.arrivalRate >= 0 && spread.arrived + 1e-10 >= previousSpread,
          );
          previousSpread = spread.arrived;
          if (index === 0) {
            const liver = firstPass(spread, 0.1);
            near(
              liver.retained + liver.systemic + spread.inTransit,
              route.absorbed,
            );
            near(
              liver.retainedRate + liver.systemicRate,
              spread.arrivalRate,
              1e-11,
            );
          }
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
  await page.selectOption("#transportPattern", "spread");
  await page.selectOption("#hepaticFraction", "10");
  await expect(page.locator("#hepaticMass")).not.toHaveText("0.000 g");
  const grams = async (id) =>
    parseFloat(await page.locator("#" + id).textContent());
  const original = await grams("systemicMass");
  expect(original).toBeCloseTo(0.9 * (await grams("transportArrived")), 2);
  await clock.fill("12");
  await expect(page.locator("#systemicMass")).toHaveText("0.000 g");
  await clock.fill("36");
  await expect(page.locator("#systemicMass")).toHaveText(
    original.toFixed(3) + " g",
  );
  await page.click("#enzymeField");
  await page.click("#resume");
  await expect(page.locator("#hepaticFraction")).toHaveValue("10");
  await expect(page.locator("#transportPattern")).toHaveValue("spread");
  await expect(page.locator("#systemicMass")).toHaveText(
    original.toFixed(3) + " g",
  );
  await page.selectOption("#nutrient", "2");
  await expect(page.locator("#hepaticBalance")).toBeHidden();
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
