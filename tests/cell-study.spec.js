import { test, expect } from "@playwright/test";

test("Detailed geometry renders identically during a held rotation and at rest", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "Allen_brain");
  await page.waitForTimeout(1250);
  const canvas = page.locator("#m canvas");
  const rect = await canvas.boundingBox();
  await page.mouse.move(rect.x + rect.width * 0.5, rect.y + rect.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(
    rect.x + rect.width * 0.68,
    rect.y + rect.height * 0.47,
    { steps: 4 },
  );
  const result = await canvas.evaluate(async (c) => {
    const next = () => new Promise(requestAnimationFrame);
    const read = () => {
      const gl = c.getContext("webgl2");
      const data = new Uint8Array(
        gl.drawingBufferWidth * gl.drawingBufferHeight * 4,
      );
      gl.readPixels(
        0,
        0,
        gl.drawingBufferWidth,
        gl.drawingBufferHeight,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        data,
      );
      return data;
    };
    await next();
    const moving = read();
    await new Promise((resolve) => setTimeout(resolve, 330));
    const idle = read();
    let changed = 0,
      visible = 0;
    for (let i = 0; i < moving.length; i += 4) {
      if (moving[i + 3] > 128) visible++;
      if (
        moving[i] !== idle[i] ||
        moving[i + 1] !== idle[i + 1] ||
        moving[i + 2] !== idle[i + 2] ||
        moving[i + 3] !== idle[i + 3]
      )
        changed++;
    }
    return { changed, visible };
  });
  await page.mouse.up();
  expect(result.visible).toBeGreaterThan(12000);
  expect(result.changed).toBe(0);
});

test("Organ models, regional records and cell selection use one viewport", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.click("[data-mode=f]");
  const find = async (name) => {
    const box = page.getByRole("searchbox");
    await box.fill(name);
    await box.press("Enter");
  };
  await find("pancreas");
  await page.click("#cellAtlas summary");
  await page
    .getByLabel("ASCT+B cell record")
    .selectOption({ label: "Beta cell · CL:0000169" });
  await expect(page.locator("#cellAtlas p")).toContainText("Insulin");
  await page.selectOption("#modelType", "beta");
  await expect(page.locator("#f .scale")).toContainText(
    "Cell · Pancreatic beta",
  );
  await page.waitForTimeout(500);
  await page.screenshot({ path: "test-results/beta.png" });
  await page.selectOption("#modelType", "alpha");
  await expect(page.locator("#f .scale")).toContainText(
    "Cell · Pancreatic alpha",
  );
  await page.selectOption("#modelType", "delta");
  await expect(page.locator("#f .scale")).toContainText(
    "Cell · Pancreatic delta",
  );
  await page.selectOption("#modelType", "pancreaticPP");
  await expect(page.locator("#f .scale")).toContainText("Cell · Pancreatic PP");
  await find("retina");
  await page.click("#cellAtlas summary");
  await expect(page.locator("#cellAtlas small")).toContainText("Region match");
  await page.selectOption("#modelType", "rod");
  await expect(page.locator("#f .scale")).toContainText("Cell · Retinal rod");
  await page.selectOption("#jump", "Allen_brain");
  await page.selectOption("#modelType", "purkinje");
  await expect(page.locator("#f .scale")).toContainText("Cell · Cerebellar");
  await expect(page.locator("dialog")).not.toBeVisible();
  expect(errors).toEqual([]);
});
