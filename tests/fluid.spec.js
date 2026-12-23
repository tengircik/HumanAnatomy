import { test, expect } from "@playwright/test";
import { fluidGrid } from "../src/fluid.js";
import { mealFlow } from "../src/meal.js";
import { tract } from "../src/tract.js";
import { profiles } from "../src/cellProfiles.js";
import { reference, namedField } from "../src/fields.js";
import fields from "../src/fields.json" with { type: "json" };
test("Model profiles use distinct microscopy sources", () => {
  const ids = Object.keys(profiles).map((k) => reference(k));
  const signatures = ids.map((id) => {
    const f = fields[id];
    return f.url ?? [f.dzi, f.z, f.x, f.y].join("/");
  });
  expect(new Set(signatures).size).toBe(ids.length);
  expect(namedField("eye", "retinal cone cell")).toBe("cone");
  expect(namedField("allen-brain", "Mgl_4")).toBeUndefined();
});
test("An isolated liquid voxel spreads on all axes without leakage", () => {
  const g = fluidGrid([0, 4, 8, 12, 16], [1, 1, 1, 1, 1], 12, 4, 60);
  g.mass.fill(0);
  const origin = 2 * g.nx * g.ny + g.nx + 2;
  g.mass[origin] = 1;
  const drive = new Float64Array(5);
  g.advance(10, 0, () => 1, drive);
  for (const offset of [-1, 1, -g.nx, g.nx, -g.nx * g.ny])
    expect(g.mass[origin + offset]).toBeGreaterThan(0);
  for (let i = 0; i < 600; i++) g.advance(10 + i / 60, 0, () => 1, drive);
  expect(g.slab[3]).toBe(0);
  expect(g.mass.every((v) => v >= 0)).toBe(true);
  expect(g.mass.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
});
test("Rewinding restores the cross section, flow and food trajectories", () => {
  const flow = mealFlow(tract("f"));
  const snapshot = () => {
    const state = flow.sample(16.55);
    return [
      state.particles,
      Array.from({ length: state.columns }, (_, j) =>
        state.depth(13 * state.columns + j),
      ),
      Array.from({ length: 24 }, (_, j) => state.vector(13 * 24 + j)),
    ];
  };
  const before = snapshot();
  flow.sample(38);
  expect(snapshot()).toEqual(before);
  expect(new Set(before[1]).size).toBeGreaterThan(1);
  expect(
    before[0].some((p) => Math.abs(p.x) > 0.1 && Math.abs(p.y) > 0.1),
  ).toBe(true);
});
test("3D flow overlay can be paused, inspected and reset", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.locator("#gutTime").evaluate((s) => {
    s.value = 15.5;
    s.dispatchEvent(new Event("input"));
  });
  await page.click("#flowVectors");
  await expect(page.locator("#flowVectors")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const c = page.locator(
    '#scope canvas[aria-label="Inside the digestive tract"]',
  );
  const on = await c.screenshot();
  await page.screenshot({ path: "release/flow-preview.png" });
  await page.click("#flowVectors");
  expect((await c.screenshot()).equals(on)).toBe(false);
  await expect(page.locator("#gutTime")).toHaveValue("15.5");
  await page.click("#gutReset");
  await expect(page.locator("#flowVectors")).toBeHidden();
  expect(errors).toEqual([]);
});
