import { test, expect } from "@playwright/test";
import { profiles } from "../src/cellProfiles.js";
import { reference } from "../src/fields.js";
import { readFileSync } from "node:fs";
const fields = JSON.parse(readFileSync("src/fields.json"));
const catalog = JSON.parse(readFileSync("src/catalog.json"));
test("All model and catalogue references resolve", () => {
  expect(Object.keys(profiles)).toHaveLength(62);
  for (const key of Object.keys(profiles))
    expect(fields[reference(key)]).toBeTruthy();
  for (const [table, { cells }] of Object.entries(catalog)) {
    for (const [label] of cells)
      if (!fields[reference(table, label)]) throw Error(table + " " + label);
  }
  expect(reference("pancreas", "Beta cell")).toBe("beta");
  expect(reference("eye", "unknown subtype")).toBe("retinaLayer");
});
test("Offline microscopy gallery decodes and magnifies real images", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#focus").waitFor();
  const box = page.getByRole("searchbox");
  await box.fill("pancreas");
  await box.press("Enter");
  await page.click("#cellAtlas summary");
  await page
    .getByLabel("ASCT+B cell record")
    .selectOption({ label: "Beta cell · CL:0000169" });
  await page.click("#recordField");
  await expect(page.locator("#fields")).toHaveValue("beta");
  await expect(page.locator("dialog p").first()).toContainText(
    "subtype unverified",
  );
  await page.click("dialog .close");
  await page.click("#modelField");
  for (const key of Object.keys(fields)) {
    await page.selectOption("#fields", key);
    await expect(page.locator("dialog output"), key).toHaveText("1.0×");
    const source = await page
      .locator("dialog small a")
      .first()
      .getAttribute("href");
    expect(source).toBe(fields[key].source);
  }
  await page.selectOption("#fields", "chief");
  await expect(page.locator("dialog output")).toHaveText("1.0×");
  await page.screenshot({ path: "release/microscopy-preview.png" });
  await page.click("#closer");
  await expect(page.locator("dialog output")).toHaveText("1.6×");
  await page.click("#fit");
  await expect(page.locator("dialog output")).toHaveText("1.0×");
  expect(errors).toEqual([]);
});
