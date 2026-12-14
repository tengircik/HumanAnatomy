import { test, expect } from "@playwright/test";
test("continuous 3D cortex, rib cage and fat layer", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text().slice(0, 300));
  });
  await page.goto("/");
  await page.locator("#focus").waitFor();
  const shot = async (name) => {
    await page.waitForTimeout(600);
    await page
      .locator("#views")
      .screenshot({ path: "test-results/" + name + ".png" });
  };
  await shot("ribs");
  const b = await page.locator("#f canvas").boundingBox();
  await page.mouse.move(b.x + b.width * 0.47, b.y + b.height * 0.36);
  await page.mouse.wheel(0, -1580);
  await shot("chest");
  await page.selectOption("#jump", "thoracic_cage");
  await shot("cage");
  await page.selectOption("#jump", "subcutaneous_adipose");
  await shot("mantle");
  await page.selectOption("#jump", "Allen_brain");
  const c = page.locator("#f canvas");
  await c.hover();
  for (const [i, dy] of [-2900, -2100, -1800, -2800, 3200, 3200].entries()) {
    await page.mouse.wheel(0, dy);
    await shot("depth" + i);
    for (const side of ["#f", "#m"])
      await expect(page.locator(side + " .scale")).toContainText(
        ["Tissue", "Tissue", "Cell", "Cell", "Tissue", "Vertical field"][i],
      );
    if (i === 3) {
      const x = b.x + b.width / 2,
        y = b.y + b.height / 2;
      await page.mouse.click(x, y);
      await expect(page.locator("#hint")).toContainText(
        /Nucleus|Mitochondrion|reticulum|Ribosome/,
      );
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 100, y + 65, { steps: 5 });
      await page.mouse.up();
      await shot("rotateCell");
    }
    await expect(page.locator("dialog")).not.toBeVisible();
  }
  await page.selectOption("#jump", "heart");
  await page.click("#cellView");
  await shot("heartCell");
  await expect(page.locator("#f .scale")).toContainText("Cardiac");
  expect(errors).toEqual([]);
});

test("Representative 3D studies stay in the same canvas across systems", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.click("[data-mode=f]");
  const search = page.getByRole("searchbox");
  for (const [name, label] of [
    ["lungs", "Alveolar"],
    ["liver", "Hepatocyte"],
    ["pancreas", "acinus"],
    ["small intestine", "Enterocyte"],
    ["colon", "Colonocyte"],
    ["uterus", "Smooth muscle"],
    ["ovary", "Ovarian"],
    ["spleen", "Lymphoid"],
    ["urinary bladder", "Urothelium"],
    ["kidney", "Renal"],
    ["left humerus", "Osteocyte"],
    ["left sciatic nerve", "Myelinated"],
    ["left biceps brachii", "Skeletal muscle"],
    ["skin", "Epidermis"],
    ["subcutaneous adipose", "Adipocyte"],
  ]) {
    await search.fill(name);
    await search.press("Enter");
    await page.locator("#cellView").click();
    await expect(page.locator("#f .scale"), name).toContainText("Cell");
    await expect(page.locator("#f .scale"), name).toContainText(label);
    await expect(page.locator("#f canvas")).toHaveCount(1);
    await expect(page.locator("dialog")).not.toBeVisible();
  }
  expect(errors).toEqual([]);
});
