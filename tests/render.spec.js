import { test, expect } from "@playwright/test";
test("organ study", async ({ page }) => {
  const errors = [];
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text().slice(0, 500));
  });
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.click("[data-mode=m]");
  await page.click("#isolate");
  for (const q of [
    "heart",
    "liver",
    "lungs",
    "left foot",
    "left hip muscles",
    "skull",
  ]) {
    const s = page.getByRole("searchbox");
    await s.fill(q);
    await s.press("Enter");
    await expect(page.locator("h1")).toHaveText(new RegExp("^" + q + "$", "i"));
    await page.waitForTimeout(950);
    await page
      .locator("#views")
      .screenshot({ path: "test-results/" + q + ".png" });
  }
  expect(errors).toEqual([]);
});

test("paired lower limb navigation and pelvic recovery", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#focus").waitFor();
  const jump = page.locator("#jump");
  for (const [key, name] of [
    ["pelvis", "Pelvis"],
    ["left_hip_muscles", "Left hip muscles"],
    ["right_foot", "Right foot"],
  ]) {
    await jump.selectOption(key);
    await expect(page.locator("h1")).toHaveText(name);
    await page.waitForTimeout(450);
    await page.screenshot({ path: "test-results/" + key + ".png" });
    if (key === "pelvis")
      await expect(page.locator("#panel")).toContainText(
        /Female 14\s+\/\s+Male 14/,
      );
  }
  await page.click("#resetLayers");
  const b = await page.locator("#m canvas").boundingBox();
  await page.mouse.move(b.x + b.width * 0.642, b.y + b.height * 0.866);
  await page.mouse.wheel(0, -2350);
  await page.waitForTimeout(850);
  await page.screenshot({ path: "test-results/feet-zoom.png" });
  expect(errors).toEqual([]);
});
