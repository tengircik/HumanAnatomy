import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

for (const sex of ["f", "m"])
  test(
    sex + " fitted foregut reaches hiatus, cardia and duodenal reference",
    () => {
      const raw = gunzipSync(readFileSync("public/" + sex + "-foregut.bin"));
      let offset = 0;
      function read() {
        const count = raw.readUInt32LE(offset),
          faces = raw.readUInt32LE(offset + 4);
        const data = new Float32Array(
          raw.buffer,
          raw.byteOffset + offset + 8,
          count * 3,
        );
        const ids = new Uint32Array(
          raw.buffer,
          raw.byteOffset + offset + 8 + count * 12,
          faces * 3,
        );
        expect(
          data.every(Number.isFinite) && ids.every((i) => i < count),
        ).toBeTruthy();
        offset += 8 + (count + faces) * 12;
        return Array.from({ length: count }, (_, i) =>
          Array.from(data.subarray(i * 3, i * 3 + 3), (v) => v * 1000),
        );
      }
      const esophagus = read(),
        stomach = read(),
        female = sex === "f";
      expect(offset).toBe(raw.length);
      const dist = ([a, b, c]) =>
        stomach.reduce(
          (best, [x, y, z]) => Math.min(best, Math.hypot(x - a, y - b, z - c)),
          Infinity,
        );
      const [cx, cy, cz] = female ? [23, 399, -72] : [13, 426, 11];
      const section = esophagus.filter((v) => Math.abs(v[1] - cy) < 3);
      const center = (k) =>
        (Math.max(...section.map((p) => p[k])) +
          Math.min(...section.map((p) => p[k]))) /
        2;
      expect(Math.hypot(center(0) - cx, center(2) - cz)).toBeLessThan(5);
      expect(
        dist(female ? [-24.6, 255.8, -10.6] : [-4.1, 354.2, 61.1]),
      ).toBeLessThan(3);
      const low = Math.min(...esophagus.map((v) => v[1]));
      expect(
        Math.min(...esophagus.filter((v) => v[1] < low + 10).map(dist)),
      ).toBeLessThan(1);
    },
  );
test("Foregut layers, linked pins and gastric cell study", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text().slice(0, 200));
  });
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "foregut");
  await expect(page.locator("h1")).toHaveText("Stomach");
  await page.waitForTimeout(1200);
  await page.locator("#views").screenshot({ path: "test-results/foregut.png" });
  const slider = page.locator("#surfaceOpacity");
  await slider.fill("32");
  await expect(page.locator("#surfacePct")).toHaveText("32%");
  await page.selectOption("#jump", "esophagus");
  await expect(slider).toHaveValue("100");
  await page.selectOption("#jump", "stomach");
  await expect(slider).toHaveValue("32");
  await page.click("#clearFades");
  await expect(slider).toHaveValue("100");
  await page.click("#pin");
  await page.fill("#pinForm input", "Gastric wall");
  const canvas = page.locator("#m canvas");
  const box = await canvas.boundingBox();
  await canvas.click({
    position: { x: box.width * 0.63, y: box.height * 0.46 },
  });
  const pin = page.locator("#m .surfacePin");
  await expect(pin).toHaveText("Gastric wall");
  const pos = await pin.boundingBox();
  await page.locator("#breath").fill("1.6");
  await expect
    .poll(async () => (await pin.boundingBox()).y)
    .toBeGreaterThan(pos.y);
  await page.screenshot({ path: "test-results/inspection.png" });
  const image = page.waitForEvent("download");
  await page.click("#photo");
  expect((await image).suggestedFilename()).toBe("atlas.png");
  await slider.fill("0");
  await expect(pin).toBeHidden();
  await slider.fill("100");
  await expect(pin).toBeVisible();
  await page.click("#cellView");
  await expect(page.locator("#m .scale")).toContainText("Gastric parietal");
  await expect(pin).toBeHidden();
  await page.selectOption("#modelType", "chief");
  await expect(page.locator("#m .scale")).toContainText("Gastric chief");
  await page.selectOption("#jump", "stomach");
  await pin.click();
  await expect(pin).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("Surface register exports both assemblies including unshown organs", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.click("[data-mode=m]");
  await page.click("#register summary");
  await expect(page.locator("#registerStats")).toContainText("Female");
  console.log(await page.locator("#registerStats").textContent());
  const file = page.waitForEvent("download");
  await page.click("#registerExport");
  const csv = readFileSync(await (await file).path(), "utf8");
  expect(csv).toContain("FMA:7148");
  expect(csv).toContain("FMA:7131");
  expect(csv).toContain("Unmatched");
  expect(csv).toContain("ID candidate");
  expect(csv).toContain("BodyParts3D 4.3");
  expect(csv).toContain("Teaching model");
});
