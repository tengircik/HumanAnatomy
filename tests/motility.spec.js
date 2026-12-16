import { test, expect } from "@playwright/test";
import { tract } from "../src/tract.js";
import { motility, movingWall, duration } from "../src/motility.js";
import { buildWall } from "../src/lumenMesh.js";

for (const sex of ["m", "f"])
  test("Swallow and propagating contractions " + sex, () => {
    const path = tract(sex),
      { scale, swallow } = motility(path);
    expect([0, 2, 5, 10].map((t) => path.at(swallow(t).d).name)).toEqual([
      "mouth",
      "pharynx",
      "esophagus",
      "stomach",
    ]);
    const b = swallow(5);
    expect(scale(b.d - 18, 5, b)).toBeLessThan(0.6);
    expect(scale(b.d + 5, 5, b)).toBeGreaterThan(1);
    for (const name of ["stomach", "jejunum", "ascending_colon"]) {
      const section = path.find(name),
        x = section.start + 0.78 * (section.end - section.start);
      const samples = Array.from({ length: 100 }, (_, i) => scale(x, i / 10));
      expect(Math.min(...samples)).toBeLessThan(0.86);
      expect(Math.max(...samples)).toBeGreaterThan(1);
      expect(scale(x, 0)).toBeCloseTo(scale(x, duration), 9);
    }
    const { tube, row, windowAt } = buildWall(path),
      deform = movingWall(path, tube, row);
    const pos = tube.attributes.position.array,
      rest = pos.slice();
    windowAt(b.d, 7);
    deform("swallow", 5, b);
    expect(pos.some((x, i) => x !== rest[i])).toBe(true);
    windowAt(path.find("jejunum").start, 7);
    deform("waves", 4, null);
    deform("", 0, null);
    expect(pos.every((x, i) => x === rest[i])).toBe(true);
    tube.dispose();
  });
test("Swallow tracking, manual camera and independent motility clock", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#swallow");
  await page.click("#freeze");
  const clock = page.locator("#gutTime");
  await clock.evaluate((el) => {
    el.value = 5;
    el.dispatchEvent(new Event("input"));
  });
  await expect(page.locator("#segment")).toHaveValue("esophagus");
  await expect(page.locator("#gutPhase")).toHaveText("Esophageal transport");
  await page.selectOption("#gutRate", "4");
  await page.click("#freeze");
  await expect(page.locator("#freeze")).toHaveText("Replay swallow", {
    timeout: 12000,
  });
  await expect(page.locator("#segment")).toHaveValue("stomach");
  await page.click("#waves");
  await page.selectOption("#segment", "jejunum");
  await page.click("#freeze");
  const before = await clock.inputValue();
  await page.click("#forward");
  await page.waitForTimeout(300);
  expect(await clock.inputValue()).toBe(before);
  await page.click("#wall");
  await page.click("#resume");
  await expect(clock).toHaveValue(before);
  await page.click("#gutReset");
  await expect(clock).toBeDisabled();
  await expect(page.locator("#gutPhase")).toHaveText("At rest");
  expect(errors).toEqual([]);
});
