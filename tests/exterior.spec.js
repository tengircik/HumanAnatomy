import { test, expect } from "@playwright/test";
test("opaque skin, hair and regional nerve studies", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text().slice(0, 450));
  });
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.click("#exterior");
  await expect(page.locator("#pct")).toHaveText("100%");
  await page.waitForTimeout(1500);
  const b = await page.locator("#m canvas").boundingBox();
  await page.mouse.move(b.x + b.width * 0.5, b.y + b.height * 0.176);
  await page.mouse.wheel(0, -2400);
  await page.waitForTimeout(900);
  await page.screenshot({ path: "test-results/hair.png" });
  await page.locator("#density").press("End");
  await page.uncheck("#contour");
  await page.waitForTimeout(400);
  await page.screenshot({ path: "test-results/reference-face.png" });
  await page.check("#contour");
  await page.uncheck("#hair");
  await page.waitForTimeout(350);
  await page.screenshot({ path: "test-results/skin.png" });
  await page.locator("#m canvas").hover();
  await page.mouse.wheel(0, -2750);
  await expect(page.locator("#m .scale")).toContainText("Epidermis");
  await expect(page.locator("dialog")).not.toBeVisible();
  await page.selectOption("#jump", "right_lower_limb_nerves");
  await expect(page.locator("h1")).toHaveText("Right lower limb nerves");
  await expect(page.locator("#panel")).toContainText("Schematic");
  await page.screenshot({ path: "test-results/nerves.png" });
  expect(errors).toEqual([]);
});
test("organ to histology to cell and reverse", async ({ page }) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "heart");
  await page.locator("#m canvas").hover();
  await page.mouse.wheel(0, -2900);
  await expect(page.locator("#m .scale")).toContainText("Cardiac muscle");
  await page.mouse.wheel(0, -3000);
  await expect(page.locator("#m .scale")).toContainText(
    "Cell · Cardiac muscle",
  );
  await expect(page.locator("dialog")).not.toBeVisible();
  await page.mouse.wheel(0, 2100);
  await expect(page.locator("#m .scale")).toContainText(
    "Tissue · Cardiac muscle",
  );
  await page.click("#micro");
  await expect(page.locator("dialog h2")).toHaveText("Cardiac muscle");
  await page.click("#cell");
  await expect(page.locator("dialog h2")).toContainText("Cardiomyocyte");
  await page.click(".close");
  await page.click("#exterior");
  await page.click("#hairSection");
  await expect(page.locator("dialog output")).toHaveText("1.0×");
  await page.screenshot({ path: "test-results/follicle.png" });
  await page.click(".close");
  const search = page.getByRole("searchbox");
  for (const [term, expected] of [
    ["superior occipital gyrus", "Neuron"],
    ["left sciatic nerve", "Schwann"],
  ]) {
    await search.fill(term);
    await search.press("Enter");
    await page.click("#micro");
    await expect(page.locator("dialog h2")).toContainText(expected);
    await expect(page.locator("dialog output")).toHaveText("1.0×");
    await page.click(".close");
  }
});
test("pelvic isolation, exterior presets and density", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text().slice(0, 250));
  });
  await page.goto("/");
  await page.locator("#focus").waitFor();
  for (const key of ["rectum", "vagina", "penis"]) {
    await page.selectOption("#jump", key);
    await expect(page.locator("h1")).toHaveText(
      new RegExp("^" + key + "$", "i"),
    );
    await expect(page.locator("#isolate")).toContainText("Show all");
    if (key === "rectum") {
      await expect(page.locator("#panel")).toContainText(
        /Female 1\s+\/\s+Male 1/,
      );
      await page.waitForTimeout(800);
      await page.screenshot({ path: "test-results/rectum.png" });
    }
  }
  for (const key of ["surface_left_hand", "surface_right_foot"]) {
    await page.selectOption("#jump", key);
    await page.waitForTimeout(1100);
    await page.screenshot({ path: "test-results/" + key + ".png" });
  }
  await expect(page.locator("#outlets")).toHaveCount(0);
  await page.click("#exterior");
  await page.waitForTimeout(1200);
  const range = page.locator("#density");
  await range.press("Home");
  await expect(page.locator("#densityValue")).toHaveText("0%");
  await range.press("End");
  await expect(page.locator("#densityValue")).toHaveText("150%");
  await page.uncheck("#contour");
  await page.click("#resetLayers");
  await expect(page.locator("#groom")).toBeHidden();
  expect(errors).toEqual([]);
});
