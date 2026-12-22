import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { register } from "../src/register.js";
import { kneeGroup, renalSeries, atlasPart } from "../src/atlasParts.js";
import { surfaces } from "../tools/section-audit.mjs";
import { Vector3 } from "three";

test("Source subdivisions preserve side and reject ambiguous renal members", () => {
  const views = ["f", "m"].map((sex) => ({
    sex,
    meshes: JSON.parse(readFileSync("public/" + sex + ".json")).map((d) => ({
      userData: {
        ...d,
        sex,
        system: d.system === "lower_limb" ? "skeletal" : d.system,
      },
    })),
  }));
  const rows = register(
    views,
    (d) => kneeGroup(d) || d.path[0],
    (s) => s,
  );
  const knees = rows.filter((r) => /^knee_[LR]$/.test(r.group));
  expect(knees).toHaveLength(104);
  expect(
    knees.every((r) =>
      knees.some(
        (o) =>
          o.body !== r.body &&
          o.group === r.group &&
          o.index === r.otherIndex &&
          o.otherIndex === r.index,
      ),
    ),
  ).toBeTruthy();
  expect(rows.filter((r) => r.warning)).toHaveLength(7);
  expect(rows.filter((r) => r.match === "Path candidate")).toHaveLength(32);
  const sets = rows.filter((r) => r.series);
  expect(sets).toHaveLength(130);
  expect(new Set(sets.map((r) => r.series)).size).toBe(8);
  expect(sets.every((r) => !r.otherIndex)).toBeTruthy();
  const kidney = views[0].meshes.find((m) => renalSeries(m.userData)).userData;
  expect(renalSeries({ ...kidney, id: "" })).toBe("");
});
test("Full detail segment ordering agrees in both assemblies", () => {
  for (const sex of ["f", "m"]) {
    const entries = JSON.parse(readFileSync("public/" + sex + ".json"));
    const y = {};
    for (const { mesh, index } of surfaces(sex, false, false)) {
      const d = entries[index - 1];
      const part = atlasPart(d);
      if (part)
        y[part.startsWith("source") ? d.name : part] =
          mesh.geometry.boundingBox.getCenter(new Vector3()).y;
    }
    expect(y.dome).toBeGreaterThan(y.base);
    for (const v of ["inferior_vena_cava", "descending_aorta"])
      expect(y[v + "_a"]).toBeGreaterThan(y[v + "_b"]);
    for (const v of [
      "left_common_carotid_artery",
      "left_subclavian_artery",
      "brachiocephalic_artery",
    ])
      expect(y[v + "_a"]).toBeLessThan(y[v + "_b"]);
  }
});
test("Browse paired knees, unequal renal sets and conflicting records", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  for (const side of ["R", "L"]) {
    await page.selectOption("#jump", "knee_" + side);
    await expect(page.locator("#partSelect option")).toHaveCount(27);
    await expect(page.locator("#panel")).toContainText(/Female 26.*Male 26/);
  }
  await page.selectOption(
    "#partSelect",
    "anterior_cruciate_ligament_of_knee_L",
  );
  await expect(page.locator("#panel")).toContainText(/Female 1.*Male 1/);
  await page.selectOption("#jump", "renal_pyramid_L");
  await expect(page.locator("#panel h1")).toHaveText("Renal pyramids (left)");
  await expect(page.locator("#renalStats tbody tr")).toHaveText([
    /11 [/] 11/,
    /9 [/] 9/,
  ]);
  await page.selectOption("#partSelect", "major_calyx_R");
  await expect(page.locator("#panel")).toContainText(/Female 3.*Male 2/);
  await page.click("[data-mode=m]");
  await expect(page.locator("#renalStats")).toBeVisible();
  await page.click("#register summary");
  await page.selectOption("#regMatch", "Path candidate");
  await expect(page.locator("#regCount")).toContainText("32 results");
  await page.fill("#regQuery", "source conflict");
  await expect(page.locator("#regCount")).toContainText("7 results");
  await page.fill("#regQuery", "female inferior mesenteric vein");
  await page.locator("#regResults button").first().click();
  await page.click("[data-mode=both]");
  await expect(page.locator(".sourceWarning")).toContainText("UBERON:0001215");
  await expect(page.locator("#panel")).not.toContainText("Male − female");
});
