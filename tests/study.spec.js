import { readFileSync } from "node:fs";
import { specimen } from "../src/microscopy.js";
import { test, expect } from "@playwright/test";
test("Skin alpha remains adjustable after isolation and an opaque frame", async ({
  page,
}) => {
  page.on("pageerror", (e) => console.log(e.message));
  await page.goto("/");
  await page.waitForSelector("#loading", { state: "detached", timeout: 15000 });
  await page.click("#exterior");
  await page.click("#isolate");
  for (const x of [100, 62, 18, 0, 85]) {
    await page.locator("#opacity").fill(String(x));
    await page.waitForTimeout(450);
    const alpha = await page.locator("#f canvas").evaluate((c) => {
      const gl = c.getContext("webgl2"),
        b = new Uint8Array(4);
      gl.readPixels(
        c.width / 2,
        c.height * 0.57,
        1,
        1,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        b,
      );
      return b[3];
    });
    expect(Math.abs(alpha - x * 2.55)).toBeLessThan(4);
  }
  await page.selectOption("#jump", "subcutaneous_adipose");
  await expect(page.locator("#fat")).toHaveValue("100");
  await page.click("#micro");
  await expect(page.locator("dialog h2")).toContainText("Adipose");
});
test("Brain to neuron and both bowel routes", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 240));
  });
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "Allen_brain");
  await page.locator("#f canvas").hover();
  await page.mouse.wheel(0, -2900);
  await expect(page.locator("#f .scale")).toContainText("H01 trace");
  await expect(page.locator("dialog")).not.toBeVisible();
  await page.click("#micro");
  await expect(page.locator("dialog h2")).toContainText("Neuron networks");
  await expect(page.locator("dialog output")).toHaveText("1.0×");
  await page.screenshot({ path: "test-results/cortex.png" });
  await page.locator("dialog canvas").hover();
  await page.mouse.wheel(0, -1600);
  await expect(page.locator("dialog h2")).toContainText("Neuron ·");
  await page.click(".close");
  for (const [sex, key, section, cell] of [
    ["f", "small_intestine", "jejunum", "Enterocyte"],
    ["m", "colon", "sigmoid_colon", "colonocyte"],
  ]) {
    await page.click('[data-mode="' + sex + '"]');
    await page.selectOption("#jump", key);
    await page.locator("#enterLumen").click({ timeout: 5000 });
    await expect(
      page.locator('#scope canvas[aria-label="Inside the digestive tract"]'),
    ).toBeVisible();
    await page.selectOption("#segment", section);
    await page
      .locator('#scope canvas[aria-label="Inside the digestive tract"]')
      .hover();
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(350);
    const value = await page.inputValue("#travel");
    expect(+value).toBeGreaterThan(1);
    await page.screenshot({ path: "test-results/" + key + ".png" });
    await page.click("#wall");
    await page.click("#cell");
    await expect(page.locator("dialog h2")).toContainText(cell);
    await expect(page.locator("dialog output")).toHaveText("1.0×");
    await page.click("#resume");
    await expect(page.locator("#travel")).toHaveValue(value);
    await page.click(".close");
  }
  expect(errors).toEqual([]);
});

test("Reference surface studies resolve and all generated diagrams decode", async ({
  page,
}) => {
  const sources = new Set();
  for (const sex of ["f", "m"]) {
    const all = JSON.parse(readFileSync("public/" + sex + ".json"));
    for (const d of all) {
      const entry = specimen(d);
      if (!entry?.[1]) throw Error("Missing study for " + d.name);
      for (const study of [entry, entry.next]) {
        if (study?.[2].startsWith("data:")) sources.add(study[2]);
      }
    }
  }
  expect(sources.size).toBeGreaterThan(16);
  await page.evaluate(
    async (urls) => {
      for (const url of urls) {
        const image = new Image();
        image.src = url;
        await image.decode();
      }
    },
    [...sources],
  );
});
