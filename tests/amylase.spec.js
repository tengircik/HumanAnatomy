import { test, expect } from "@playwright/test";
import { amylaseFrame } from "../src/amylase.js";
test("3IJ7 keeps all three crystallographic links and preserves lengths when refocused", () => {
  const initial = amylaseFrame(0);
  expect(initial.points).toHaveLength(60);
  expect(initial.elements.filter((x) => x === "F")).toHaveLength(1);
  expect(initial.title).toBe("ASP A 197 OD1 ↔ B9D B 1 C5");
  [1.43, 1.42, 1.43].forEach((length, i) => {
    const f = amylaseFrame(i);
    const { i: a, j: b } = f.selected;
    expect(f.bonds).toContainEqual([a, b]);
    for (const p of f.points)
      expect(
        Math.hypot(...p.map((v, i) => v - f.overviewCenter[i])) * f.scale,
      ).toBeLessThan(185);
    expect(f.distance).toBeCloseTo(length, 2);
    f.points[a].forEach((x, k) =>
      expect(x + f.points[b][k]).toBeCloseTo(0, 10),
    );
    for (const [x, y] of f.bonds) {
      const distance = (m) =>
        Math.hypot(...m.points[x].map((v, k) => v - m.points[y][k]));
      expect(distance(f)).toBeCloseTo(distance(initial), 10);
    }
  });
});
test("Amylase view reuses molecular canvas and leaves the meal clock alone", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.locator("#gutTime").evaluate((el) => {
    el.value = 30;
    el.dispatchEvent(new Event("input"));
  });
  await page
    .locator("#enzymeList summary")
    .filter({ hasText: "Pancreatic α-amylase" })
    .click();
  const time = await page.locator("#physClock").textContent();
  await page.click("#inspectAmylase");
  const box = page.locator("#amylaseStudy");
  await expect(box.locator("output")).toContainText("1.43 Å");
  await expect(page.locator("#proteinView")).toBeHidden();
  await expect(page.locator("#reactionToggle")).toBeHidden();
  await expect(page.locator("#bondScan")).toBeHidden();
  await page
    .locator("#molecules")
    .screenshot({ path: "release/amylase271.png" });
  await box.locator("select").selectOption({ index: 1 });
  await expect(box.locator("output")).toContainText("1.42 Å");
  await page.click("#amylaseToggle");
  await expect(box).toBeHidden();
  await page.click("#reactionToggle");
  await expect(page.locator("#bondScan")).toBeVisible();
  await page.click("#reactionToggle");
  await page.click("#amylaseToggle");
  await page.getByText("ntSI", { exact: true }).click();
  await expect(box).toBeHidden();
  await expect(page.locator("#proteinView")).toBeVisible();
  await expect(page.locator("#physClock")).toHaveText(time);
  expect(errors).toEqual([]);
});
