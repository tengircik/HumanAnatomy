import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
for (const sex of ["f", "m"])
  test(sex + " mesh integrity", () => {
    const data = JSON.parse(readFileSync("public/" + sex + ".json"));
    expect(data.length).toBe(sex === "f" ? 948 : 918);
    for (const layer of new Set(["overview", ...data.map((d) => d.system)])) {
      const buf = gunzipSync(
        readFileSync("public/" + sex + "-" + layer + ".bin"),
      );
      let pos = 0;
      for (const d of data.filter(
        (d) => layer === "overview" || d.system === layer,
      )) {
        const vertices = buf.readUInt32LE(pos),
          faces = buf.readUInt32LE(pos + 4);
        pos += 8;
        if (!vertices || !faces || !(d.metrics.area > 0)) throw Error(d.name);
        for (let i = 0; i < vertices * 3; i++, pos += 4)
          if (!(Math.abs(buf.readFloatLE(pos)) < 2)) throw Error(d.name);
        for (let i = 0; i < faces * 3; i++, pos += 4)
          if (buf.readUInt32LE(pos) >= vertices) throw Error(d.name);
      }
      expect(pos).toBe(buf.length);
    }
  });
test("comparison, surface picking, controls and motion", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.locator("h1")).toHaveText("Heart", { timeout: 30000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: "test-results/atlas.png" });
  await page.click("[data-mode=m]");
  await expect(page.locator("#f")).toBeHidden();
  await page.click("[data-mode=both]");
  await page.click("#sync");
  await page.click("#overlay");
  await expect(page.locator("#views")).toHaveClass("over");
  await page.click("#overlay");
  await page.click('[title="Solo circulatory system"]');
  await expect(page.locator(".layer.off")).toHaveCount(10);
  await page.click("#resetLayers");
  await page.click("#isolate");
  await page.locator("#f canvas").click();
  await expect(page.locator("table")).toBeVisible();
  await page.click("#removePart");
  await page.click("#restore");
  await page.click("aside:first-child summary");
  await page.selectOption("#plane", { label: "Sagittal" });
  await page.click("#resetLayers");
  await page.getByText("2×", { exact: true }).click();
  await page.click("#play");
  await expect(page.locator("#time")).not.toHaveText("00:00.0");
  await page.click("#play");
  const t = await page.locator("#time").textContent();
  await page.waitForTimeout(200);
  expect(await page.locator("#time").textContent()).toBe(t);
  expect(errors).toEqual([]);
});
test("search, high detail, thyroid illustration and notes", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#focus").waitFor();
  const search = page.getByRole("searchbox");
  const response = page.waitForResponse((r) =>
    r.url().endsWith("f-circulatory.bin"),
  );
  await search.fill("UBERON:0002084");
  await search.press("Enter");
  expect((await response).ok()).toBeTruthy();
  await expect(page.locator("table")).toContainText("Male");
  await search.fill("thyroid gland");
  await search.press("Enter");
  await expect(page.locator("h1")).toHaveText("Thyroid gland");
  await page.click("#isolate");
  await page.click("#goiter");
  await page.locator("#f canvas").hover();
  await page.mouse.wheel(0, -2400);
  await expect(page.locator("dialog canvas")).toBeVisible();
  await page.click(".close");
  await page.click("#panel summary");
  await page.fill("textarea", "Study note");
  await page.click("#goiter");
  await expect(page.locator("textarea")).toHaveValue("Study note");
  expect(errors).toEqual([]);
});
