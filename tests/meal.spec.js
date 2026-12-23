import { test, expect } from "@playwright/test";
import { tract } from "../src/tract.js";
import { mealFlow, mealDuration } from "../src/meal.js";

for (const sex of ["f", "m"])
  test("Meal transport and liquid conservation " + sex, () => {
    const path = tract(sex),
      flow = mealFlow(path);
    const total = (s) => s.mass.reduce((a, b) => a + b, 0);
    let prior = flow.sample(10);
    const initial = total(prior);
    expect(prior.bolus.d).toBe(flow.stomach + 55);
    for (let frame = 1; frame <= (mealDuration - 10) * 60; frame++) {
      const t = 10 + frame / 60,
        s = flow.sample(t);
      if (s.mass.some((x) => !(x >= 0)) || Math.abs(total(s) - initial) > 1e-8)
        throw Error("Liquid balance at " + t);
      if (!(s.liquidFraction <= prior.liquidFraction + 1e-9))
        throw Error("Outlet backflow at " + t);
      for (let j = 0; j < s.particles.length; j++) {
        const p = s.particles[j],
          before = prior.particles[j];
        if (!Number.isFinite(p.d) || Math.abs(p.d - before.d) > 1)
          throw Error("Trajectory jump at " + t);
        if (
          p.d >= flow.outlet &&
          before.d < flow.outlet &&
          (p.fine < 1 || prior.open < 0.35)
        )
          throw Error("Premature emptying at " + t);
      }
      prior = s;
    }
    expect(flow.sample(19).liquidFraction).toBeCloseTo(1, 8);
    expect(prior.liquidFraction).toBeLessThan(0.9);
    expect(prior.particles.every((p) => p.d >= flow.bowel)).toBe(true);
    expect(path.at(prior.bolus.d).name).toBe("jejunum");
    expect(flow.sample(16).particles.some((p) => p.fine < 1)).toBe(true);
  });
test("Follow the same meal on one canvas and resume after inspection", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  const canvas = await page.waitForSelector(
    '#scope canvas[aria-label="Inside the digestive tract"]',
  );
  await page.click("#meal");
  const clock = page.locator("#gutTime");
  const scrub = (t) =>
    clock.evaluate((el, t) => {
      el.value = t;
      el.dispatchEvent(new Event("input"));
    }, t);
  for (const [t, phase] of [
    [5, "Esophageal transport"],
    [11, "Gastric mixing"],
    [17, "Grinding"],
    [22, "Pyloric passage"],
    [26, "Intestinal transit"],
  ]) {
    await scrub(t);
    await expect(page.locator("#gutPhase")).toHaveText(phase);
  }
  await page.selectOption("#segment", "mouth");
  await expect(page.locator("#mealStatus")).toContainText("Refocus");
  await page.click("#mealStatus");
  await expect(page.locator("#segment")).toHaveValue(/duodenum/);
  expect(
    await canvas.evaluate(
      (c) =>
        c ===
        document.querySelector(
          '#scope canvas[aria-label="Inside the digestive tract"]',
        ),
    ),
  ).toBe(true);
  await scrub(39);
  await expect(page.locator("#segment")).toHaveValue("jejunum");
  await page.click("#freeze");
  await expect(page.locator("#freeze")).toHaveText("Replay meal");
  await expect(page.locator("#mealStatus")).toContainText("56/56");
  await page.click("#wall");
  await page.click("#plateField");
  await expect(page.locator("#fields")).toHaveValue("gut");
  await expect(page.locator("dialog output")).toHaveText("1.0×");
  await page.click("#backToPlate");
  await page.click("#resume");
  await expect(clock).toHaveValue("40");
  await page.click("#gutReset");
  await expect(page.locator("#mealStatus")).toBeHidden();
  expect(errors).toEqual([]);
});
