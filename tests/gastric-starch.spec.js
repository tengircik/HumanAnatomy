import { test, expect } from "@playwright/test";
import { mealProfile } from "../src/food.js";
import { mealFlow } from "../src/meal.js";
import { tract } from "../src/tract.js";
import { elapsed } from "../src/physiology.js";
import {
  assayExposure,
  gastricStarchFits,
  gastricShortFraction,
} from "../src/gastricStarch.js";

test("Gastric fit reaches both anchors with continuous, pH-limited conversion", () => {
  expect(assayExposure(0)).toBe(0);
  expect(assayExposure(30)).toBeLessThan(assayExposure(120));
  expect(assayExposure(120)).toBe(assayExposure(180));
  for (const [i, fit] of gastricStarchFits.entries()) {
    const oral = [0.125, 0.092][i];
    expect(gastricShortFraction(fit, oral, 0)).toBe(oral);
    expect(gastricShortFraction(fit, oral, assayExposure(30))).toBeCloseTo(
      fit.early,
      10,
    );
    expect(gastricShortFraction(fit, oral, assayExposure(120))).toBeCloseTo(
      fit.final,
      10,
    );
    expect(gastricShortFraction(fit, 0.9, assayExposure(120))).toBe(0.9);
    let previous = oral;
    for (let minute = 0; minute <= 120; minute++) {
      const n = gastricShortFraction(fit, oral, assayExposure(minute));
      expect(n + 1e-10).toBeGreaterThanOrEqual(previous);
      previous = n;
    }
  }
});

test("Gastric conversion conserves starch and reports the salivary flux", () => {
  for (const sex of ["f", "m"]) {
    const flow = mealFlow(tract(sex));
    for (const [key, size] of [
      ["full", 200],
      ["half", 100],
      ["quarter", 50],
      ["pasta", 200],
    ]) {
      const food = mealProfile(key, size);
      flow.setFood(food);
      const swallowed = flow.sample(8.6);
      const mid = flow.sample(23);
      expect(swallowed.gastricStarch).toBe(0);
      expect(mid.gastricStarch).toBeGreaterThan(0);
      let integrated = 0;
      for (let frame = 517; frame <= 1380; frame++) {
        const t = frame / 60,
          previous = (frame - 1) / 60;
        integrated +=
          (flow.sample(t).flux[0] *
            (elapsed(t, food.timing) - elapsed(previous, food.timing))) /
          6000;
      }
      expect(integrated).toBeCloseTo(mid.gastricStarch, 8);
      for (const t of [9, 20, 30, 40]) {
        const parts = flow.sample(t).nutrients[0];
        expect(parts.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
        expect(Math.min(...parts)).toBeGreaterThanOrEqual(0);
      }
      expect(flow.sample(23).gastricStarch).toBe(mid.gastricStarch);
    }
    flow.setFood(mealProfile("pasta", 200, 1));
    expect(flow.sample(23).gastricStarch).toBeNull();
  }
});
