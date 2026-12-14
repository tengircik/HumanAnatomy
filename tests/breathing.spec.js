import { test, expect } from "@playwright/test";
import { expansion, chestOffset } from "../src/breathing.js";

test("Breath reverses smoothly with a stable posterior attachment", () => {
  expect(expansion(0)).toBe(0);
  expect(expansion(1.6)).toBe(1);
  expect(expansion(4)).toBe(0);
  expect(expansion(0.8)).toBeCloseTo(expansion(2.8));
  for (const female of [true, false]) {
    const at = (x, y, z, lung = false) =>
      chestOffset(x, y, z, female, lung, {});
    const back = female ? -0.157 : -0.092;
    expect(Math.hypot(...Object.values(at(0, 0.5, back)))).toBe(0);
    expect(at(0, 0.5, 0.105).z).toBeGreaterThan(0.004);
    expect(at(0.13, 0.43, 0).x).toBeGreaterThan(0.004);
    expect(at(-0.13, 0.43, 0).x).toBeLessThan(-0.004);
    expect(at(0.1, 0.4, 0, true).y).toBeLessThan(-0.009);
    expect(at(0.1, 0.4, 0).y).toBeGreaterThan(0);
  }
});

test("Breathing study expands both rib cages and scrubbing pauses motion", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text().slice(0, 250));
  });
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "breathing");
  await expect(page.locator("#time")).not.toHaveText("00:00.0");
  const slider = page.locator("#breath");
  const frame = async (t, label) => {
    await slider.fill(t);
    await expect(page.locator("#phase")).toHaveText(label);
    await page.waitForTimeout(450);
    return page.locator("#views canvas").evaluateAll((canvases) =>
      canvases.map((c) => {
        const gl = c.getContext("webgl2"),
          w = c.width,
          h = c.height;
        const p = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, p);
        let left = w,
          right = 0;
        for (let i = 3; i < p.length; i += 4)
          if (p[i] > 128) {
            const x = (i >> 2) % w;
            left = Math.min(left, x);
            right = Math.max(right, x);
          }
        return right - left;
      }),
    );
  };
  const rest = await frame("0", "Exhaled");
  const time = await page.locator("#time").textContent();
  const peak = await frame("1.6", "Inhaled");
  await page
    .locator("#views")
    .screenshot({ path: "test-results/breathing.png" });
  expect(errors).toEqual([]);
  expect(rest).toHaveLength(2);
  for (let i = 0; i < 2; i++) {
    expect(rest[i]).toBeGreaterThan(100);
    expect(peak[i]).toBeGreaterThan(rest[i] + 2);
  }
  expect(await frame("4", "Exhaled")).toEqual(rest);
  await expect(page.locator("#time")).toHaveText(time);
  await page.click("#play");
  await expect(page.locator("#time")).not.toHaveText(time);
});
