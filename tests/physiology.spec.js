import { test, expect } from "@playwright/test";
import { elapsed, tourTime, environment } from "../src/physiology.js";
import { tract } from "../src/tract.js";
import { mealFlow } from "../src/meal.js";
test("Physiological clock and secretion envelope", () => {
  for (let i = 0; i <= 400; i++)
    expect(tourTime(elapsed(i / 10))).toBeCloseTo(i / 10, 8);
  expect(elapsed(8.6) - elapsed(1.6)).toBe(7);
  expect(environment(25).delivery).toBe(1);
  expect(environment(30).delivery).toBeLessThan(1);
  expect(environment(30).saliva).toBe(0);
  expect(environment(10).pepsin).toBe(0);
});
for (const sex of ["f", "m"])
  test("Solid retention and gastric contributions " + sex, () => {
    const flow = mealFlow(tract(sex));
    for (const [minutes, target] of [
      [60, 0.69],
      [120, 0.24],
      [240, 0.012],
    ]) {
      const s = flow.sample(tourTime(minutes * 60));
      const retained =
        s.particles.filter((x) => x.d < flow.outlet).length /
        s.particles.length;
      expect(Math.abs(retained - target)).toBeLessThan(0.025);
    }
    let protein = 0,
      fat = 0,
      prior = 0;
    for (let i = 1; i <= 2400; i++) {
      const s = flow.sample(i / 60),
        dt = s.environment.min - prior;
      prior = s.environment.min;
      protein += s.flux[3] * dt;
      fat += s.flux[6] * dt;
      if (!s.flux.every((x) => Number.isFinite(x) && x >= 0))
        throw Error("Invalid flux");
    }
    expect(protein).toBeGreaterThan(10);
    expect(protein).toBeLessThan(20);
    expect(fat).toBeGreaterThan(8);
    expect(fat).toBeLessThan(14);
  });
test("Live pathways and real-time playback", async ({ page }) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  const seek = (t) =>
    page.locator("#gutTime").evaluate((el, t) => {
      el.value = t;
      el.dispatchEvent(new Event("input"));
    }, t);
  await seek(1);
  expect((await page.locator("#routes").boundingBox()).height).toBeGreaterThan(
    70,
  );
  await expect(page.locator("#routes .lit")).toHaveCount(1);
  await expect(page.locator(".working")).toContainText("Stensen");
  await seek(26);
  await expect(page.locator("#routes .lit")).toHaveCount(4);
  await expect(page.locator("#enzymeList .working").first()).toContainText(
    "Pepsin",
  );
  await page.getByText("Pancreatic proteases", { exact: true }).click();
  await expect(page.getByText(/Brush-border enteropeptidase/)).toBeVisible();
  await seek(25);
  await expect(page.locator("#physClock")).toHaveText("01:00:00");
  await page.click("#realTime");
  await page.click("#freeze");
  await expect(page.locator("#physClock")).toHaveText("01:00:01");
  await page.click("#freeze");
  await page.click("#gutReset");
  await expect(page.locator("#enzymes")).toBeHidden();
});
