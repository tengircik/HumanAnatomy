import { test, expect } from "@playwright/test";
import { profiles } from "../src/cellProfiles.js";
import { reference } from "../src/fields.js";
import { readFileSync } from "node:fs";
const fields = JSON.parse(readFileSync("src/fields.json"));
const catalog = JSON.parse(readFileSync("src/catalog.json"));
test("All model and catalogue references resolve", () => {
  expect(Object.keys(profiles)).toHaveLength(65);
  for (const key of Object.keys(profiles))
    expect(fields[reference(key)]).toBeTruthy();
  for (const [table, { cells }] of Object.entries(catalog)) {
    for (const [label, id] of cells)
      if (!fields[reference(table, label, id)])
        throw Error(table + " " + label);
  }
  expect(reference("pancreas", "Beta cell")).toBe("beta");
  expect(reference("pancreas", "Delta cell")).toBe("delta");
  expect(reference("pancreas", "PP cell")).toBe("pancreaticPP");
  expect(reference("pancreas", "Ductal cell")).toBe("ductCK19");
  expect(reference("parathyroid")).toBe("parathyroidChief");
  expect(reference("thyroid", "Delta cell")).toBeUndefined();
  expect(reference("eye", "unknown subtype")).toBe("retinaLayer");
  const annotated = Object.values(fields).filter((field) => field.annotation);
  expect(annotated).toHaveLength(60);
  for (const { x, y, annotation } of annotated) {
    const px = annotation.x * annotation.slideWidth - x * 254;
    const py = annotation.y * annotation.slideWidth - y * 254;
    expect(px >= 0 && px < 762 && py >= 0 && py < 762).toBe(true);
  }
  expect(fields.liver.annotation.sourceId).toBe(
    fields.kupffer.annotation.sourceId,
  );
  expect(fields.liver.annotation.x).not.toBe(fields.kupffer.annotation.x);
});
test("Digestive microscopy retains the record site and evidence", async ({
  page,
}) => {
  expect(reference("large-intestine", "Paneth", "CL:0009009")).toBe("colon");
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.click("#cellAtlas summary");
  for (const [table, label, expected, evidence] of [
    [
      "small-intestine",
      "goblet cell · CL:1000324",
      "duodenalGoblet",
      "Name match",
    ],
    [
      "small-intestine",
      "goblet cell · CL:1000325",
      "intestinalGoblet",
      "Name match",
    ],
    [
      "small-intestine",
      "goblet cell · CL:1000326",
      "intestinalGoblet",
      "Name match",
    ],
    [
      "small-intestine",
      "enterocyte · CL:0000584",
      "duodenalEnterocyte",
      "Name match",
    ],
    ["small-intestine", "enterocytes · CL:0000584", "gut", "Name match"],
    [
      "small-intestine",
      "Paneth cell · CL:1000344",
      "duodenalPaneth",
      "Name match",
    ],
    ["small-intestine", "Paneth · CL:1000344", "paneth", "Name match"],
    [
      "small-intestine",
      "plasma · CL:0000786",
      "intestinalPlasma",
      "Name match",
    ],
    ["large-intestine", "goblet · CL:1000321", "goblet", "Name match"],
    ["large-intestine", "absorptive · CL:0002071", "colon", "Name match"],
    [
      "liver",
      "liver sinusoid endothelial cell · CL:1000398",
      "hepaticSinusoid",
      "Source region",
    ],
  ]) {
    await page.getByLabel("Reference table").selectOption(table);
    await page.getByLabel("ASCT+B cell record").selectOption({ label });
    await page.click("#recordField");
    await expect(page.locator("#fields")).toHaveValue(expected);
    await expect(page.locator("dialog output")).toHaveText("1.0×");
    await expect(page.locator("dialog p").first()).toContainText(evidence);
    await page.click("dialog .close");
  }
});
test("Renal records distinguish tissue regions from named cells", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.click("#cellAtlas summary");
  await page.getByLabel("Reference table").selectOption("kidney");
  for (const [name, id] of [
    ["Mesangial Cell", "renalMesangial"],
    ["Distal Convoluted Tubule Cell", "renalDistal"],
    ["Descending Thin Limb Cell", "henleThin"],
    ["Thick Ascending Limb Cell", "henleThick"],
    ["Collecting Duct Cell", "collecting"],
    ["Glomerular Capillary Endothelial Cell", "renalLoop"],
    ["Parietal Epithelial Cell", "renalCapsule"],
    ["Proximal Tubule Epithelial Cell", "renal"],
  ]) {
    const cell = catalog.kidney.cells.find((c) => c[0] === name);
    await page
      .getByLabel("ASCT+B cell record")
      .selectOption({ label: name + " · " + cell[1] });
    await page.click("#recordField");
    await expect(page.locator("#fields")).toHaveValue(id);
    await expect(page.locator("dialog output")).toHaveText("1.0×");
    await expect(page.locator("dialog p").first()).toContainText(
      id === "renalMesangial" ? "Name match" : "Source region",
    );
    await expect(
      page.getByRole("button", { name: "Source region" }),
    ).toBeVisible();
    await page.click("dialog .close");
  }
  expect(reference("lung", "Mesangial Cell")).toBe("lung");
  expect(reference("kidney", "Connecting Tubule Principal Cell")).not.toBe(
    "collecting",
  );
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
  await page
    .getByLabel("ASCT+B cell record")
    .selectOption({ label: "Delta cell · CL:0000173" });
  await page.click("#recordField");
  await expect(page.locator("#fields")).toHaveValue("delta");
  await expect(page.locator("dialog p").first()).toContainText(
    "Marker-stained reference",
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
  await page.selectOption("#fields", "liver");
  await expect(page.locator("dialog output")).toHaveText("1.0×");
  const region = page.getByRole("button", { name: "Source region" });
  const pixels = () =>
    page.locator("dialog canvas").evaluate((c) => c.toDataURL());
  const hepatocyte = await pixels();
  await region.click();
  const unmarked = await pixels();
  await page.selectOption("#fields", "kupffer");
  await expect(page.locator("dialog output")).toHaveText("1.0×");
  expect((await pixels()) === hepatocyte).toBe(false);
  await region.click();
  expect((await pixels()) === unmarked).toBe(true);
  await page.selectOption("#fields", "chief");
  await expect(page.locator("dialog output")).toHaveText("1.0×");
  await page.screenshot({ path: "release/microscopy-preview.png" });
  await page.click("#closer");
  await expect(page.locator("dialog output")).toHaveText("1.6×");
  await page.click("#fit");
  await expect(page.locator("dialog output")).toHaveText("1.0×");
  expect(errors).toEqual([]);
});

test("Neck surfaces link to the chief cell field and individual FMA records", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "neck_study");
  await expect(page.locator("h1")).toHaveText("Thyroid gland");
  await expect(page.locator("#panel")).toContainText(/Female 3.*Male 3/);
  await page.click("#modelField");
  const gallery = page.locator("#fields");
  await expect(gallery).toHaveValue("thyroid");
  const thyroid = gallery.locator('optgroup[label="thyroid gland"]');
  await expect(thyroid.locator("option")).toHaveCount(4);
  const region = page.getByRole("button", { name: "Source region" });
  await expect(region).toHaveAttribute("aria-pressed", "true");
  await gallery.selectOption("thyroidC");
  await expect(page.locator("dialog p").first()).toContainText(
    "Parafollicular cells",
  );
  await expect(page.locator("dialog output")).toHaveText("1.0×");
  await page.screenshot({ path: "release/thyroidC3410.png" });
  const pixels = () =>
    page.locator("dialog canvas").evaluate((c) => c.toDataURL());
  const marked = await pixels();
  await region.click();
  expect((await pixels()) === marked).toBe(false);
  await region.click();
  expect((await pixels()) === marked).toBe(true);
  await gallery.selectOption("thyroTPO");
  await expect(region).toHaveCount(0);
  await expect(page.locator("dialog p").first()).toContainText(
    "Marker-stained reference · separate specimen",
  );
  await expect(page.locator("dialog p").first()).toContainText(
    "Primary cultured",
  );
  await expect(page.getByRole("link", { name: "CC BY 3.0" })).toHaveAttribute(
    "href",
    "https://creativecommons.org/licenses/by/3.0/",
  );
  await expect(page.locator("dialog output")).toHaveText("1.0×");
  await page.click("dialog .close");
  await page.selectOption("#jump", "parathyroid_glands");
  await expect(page.locator("#panel")).toContainText(/Female 4.*Male 4/);
  await expect(page.locator("#panel")).toContainText("parathyroid hormone");
  await page.click("#modelField");
  await expect(gallery).toHaveValue("parathyroidChief");
  const parathyroid = gallery.locator('optgroup[label="parathyroid gland"]');
  await expect(parathyroid.locator("option")).toHaveCount(4);
  await gallery.selectOption("parathyroidOxyphil");
  await expect(page.locator("dialog p").first()).toContainText(
    "Oxyphil cell cluster",
  );
  await expect(page.locator("dialog output")).toHaveText("1.0×");
  await page.screenshot({ path: "release/oxyphil3410.png" });
  await page.click("dialog .close");
  const box = page.getByRole("searchbox", { name: "Search structures" });
  await box.fill("FMA:55561");
  await box.press("Enter");
  await expect(page.locator("h1")).toHaveText(
    "Left superior parathyroid gland",
  );
  await expect(page.locator("#panel")).toContainText(/Female 1.*Male 1/);
});
