import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
for (const sex of ["f", "m"])
  test(sex + " mesh integrity", () => {
    const data = JSON.parse(readFileSync("public/" + sex + ".json"));
    const bits = gunzipSync(readFileSync("public/" + sex + "-envelope.bin"));
    expect(bits.length).toBe(48 * 640 * 144);
    const population = Array.from(
      { length: 256 },
      (_, i) => i.toString(2).replaceAll("0", "").length,
    );
    const volume = bits.reduce((n, b) => n + population[b], 0) * 0.027;
    expect(
      Math.abs(volume - data.find((d) => d.name === "skin").metrics.volume),
    ).toBeLessThan(100);
    const arms = JSON.parse(readFileSync("src/arms.json"));
    const extras = {
      arms,
      regions: JSON.parse(readFileSync("src/" + sex + "-regions.json")),
      ...(sex === "f"
        ? { pelvis: JSON.parse(readFileSync("src/pelvis.json")) }
        : {}),
    };
    for (const side of ["left", "right"])
      expect(
        extras.regions.filter((d) => d.path[0] === side + "_foot"),
      ).toHaveLength(26);
    expect(extras.regions).toHaveLength(sex === "f" ? 301 : 303);
    expect(arms).toHaveLength(261);
    expect(arms.filter((d) => d.system === "skeletal")).toHaveLength(64);
    expect(data.length).toBe(sex === "f" ? 948 : 918);
    for (const layer of new Set([
      ...Object.keys(extras),
      "overview",
      ...data.map((d) => d.system),
    ])) {
      const buf = gunzipSync(
        readFileSync("public/" + sex + "-" + layer + ".bin"),
      );
      let pos = 0;
      for (const d of extras[layer] ??
        data.filter((d) => layer === "overview" || d.system === layer)) {
        const vertices = buf.readUInt32LE(pos),
          faces = buf.readUInt32LE(pos + 4);
        pos += 8;
        if (
          !vertices ||
          !faces ||
          (!d.arm && !d.region && !(d.metrics.area > 0))
        )
          throw Error(d.name);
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
  await expect(
    page.locator("table").filter({ hasText: "Female" }),
  ).toBeVisible();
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
  await search.fill("Ventriculus sinister");
  await expect(page.locator("#hits button").first()).toContainText(
    /ventricle/i,
  );
  await search.fill("UBERON:0002084");
  await search.press("Enter");
  expect((await response).ok()).toBeTruthy();
  await expect(
    page.locator("table").filter({ hasText: "Female" }),
  ).toContainText("Male");
  await search.fill("thyroid gland");
  await search.press("Enter");
  await expect(page.locator("h1")).toHaveText("Thyroid gland");
  await page.click("#isolate");
  await page.click("#goiter");
  await page.locator("#f canvas").hover();
  await page.mouse.wheel(0, -2400);
  await expect(page.locator("#f .scale")).toContainText("Thyroid follicle");
  await expect(page.locator("dialog")).not.toBeVisible();
  await page.click('#panel summary:has-text("Notes & report")');
  await page.fill("textarea", "Study note");
  await page.click("#goiter");
  await expect(page.locator("textarea")).toHaveValue("Study note");
  expect(errors).toEqual([]);
});
test("linked facial zoom and upper limb anatomy", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text().slice(0, 400));
  });
  await page.goto("/");
  await page.locator("#focus").waitFor();
  const male = page.locator("#m canvas");
  const b = await male.boundingBox();
  await page.mouse.move(b.x + b.width * 0.53, b.y + b.height * 0.18);
  await page.mouse.wheel(0, -2400);
  await page.waitForTimeout(800);
  await page.screenshot({ path: "test-results/face.png" });
  await page.click("#home");
  await page.click('[title="Solo skeletal system"]');
  await page.waitForTimeout(300);
  await page.screenshot({ path: "test-results/bones.png" });
  await page.mouse.move(b.x + b.width * 0.713, b.y + b.height * 0.416);
  await page.mouse.wheel(0, -2500);
  await page.waitForTimeout(400);
  await page.screenshot({ path: "test-results/arms.png" });
  await page.click("#resetLayers");
  const search = page.getByRole("searchbox");
  for (const term of [
    "left humerus",
    "right median nerve",
    "left biceps brachii",
    "testes",
  ]) {
    await search.fill(term);
    await search.press("Enter");
    await expect(page.locator("h1")).toContainText(new RegExp(term, "i"));
  }
  await page.click("#isolate");
  await page.click("#micro");
  await expect(page.locator("dialog output")).toHaveText("1.0×");
  await page.click("#closer");
  await expect(page.locator("dialog output")).toHaveText("1.6×");
  expect(errors).toEqual([]);
});
test("microscopy references decode and zoom", async ({ page }) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  const search = page.getByRole("searchbox");
  for (const term of [
    "heart",
    "lungs",
    "liver",
    "brain",
    "skin",
    "kidney",
    "left biceps brachii",
    "thyroid gland",
  ]) {
    await search.fill(term);
    await search.press("Enter");
    await page.locator("#micro").click({ timeout: 5000 });
    await expect(page.locator("dialog output")).toHaveText("1.0×");
    if (term === "thyroid gland") {
      await page.click("#cell");
      await expect(page.locator("dialog output")).toHaveText("1.0×");
    }
    await page.locator("dialog canvas").hover();
    await page.mouse.wheel(0, -500);
    await expect(page.locator("dialog output")).not.toHaveText("1.0×");
    await page.click(".close");
  }
});
