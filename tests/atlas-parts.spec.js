import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { register } from "../src/register.js";
import {
  pathCandidate,
  kneeGroup,
  renalSeries,
  atlasPart,
} from "../src/atlasParts.js";
import { vesselNames, vesselSeries } from "../src/vesselSeries.js";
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
  expect(rows.filter((r) => r.warning)).toHaveLength(8);
  expect(rows.filter((r) => r.match === "Path candidate")).toHaveLength(34);
  const lungs = rows.filter((r) => r.group === "lungs");
  expect(lungs.filter((r) => r.latin)).toHaveLength(35);
  expect(lungs.find((r) => r.index === 740)).toMatchObject({
    otherIndex: 710,
    latin: "Segmentum basale posterius pulmonis sinistri",
  });
  expect(lungs.find((r) => r.index === 710)).toMatchObject({
    otherIndex: 740,
    latin: "",
    ontologyId: "FMA:7508",
  });
  expect(rows.find((r) => r.body === "Male" && r.index === 745)).toMatchObject({
    otherIndex: 780,
    match: "ID candidate",
    warning: "",
  });
  const male = views[1].meshes[709].userData;
  for (const change of [
    { sex: "f" },
    { id: "FMA:7380" },
    { label: "unknown" },
    { system: "digestive" },
    { path: ["lungs", "lungs_R", ...male.path.slice(2)] },
  ])
    expect(pathCandidate({ ...male, ...change })).toBe("");
  const sets = rows.filter((r) => r.series);
  expect(
    sets.filter((r) => !Object.values(vesselNames).includes(r.series)),
  ).toHaveLength(130);
  expect(sets).toHaveLength(143);
  expect(new Set(sets.map((r) => r.series)).size).toBe(11);
  expect(rows.filter((r) => r.match === "Ambiguous" && !r.series)).toEqual([]);
  for (const [series, female, male] of [
    ["sigmoid_arteries", [675, 676, 677], [633, 634, 635]],
    ["sigmoid_veins", [660, 661, 663], [609]],
    ["coronary_diagonals", [712], [656, 659]],
  ]) {
    for (const [body, expected] of [
      ["Female", female],
      ["Male", male],
    ]) {
      const members = sets.filter(
        (r) => r.body === body && r.series === vesselNames[series],
      );
      expect(members.map((r) => r.index)).toEqual(expected);
      for (const r of members) {
        const d = views[Number(body === "Male")].meshes[r.index - 1].userData;
        expect(r.match).toBe("Ambiguous");
        for (const change of [
          { id: "-" },
          { sex: "unknown" },
          { system: "digestive" },
          { label: "unknown" },
          { path: [...d.path.slice(1)] },
          { name: d.name + "_other" },
        ])
          expect(vesselSeries({ ...d, ...change })).toBe("");
      }
    }
  }
  expect(sets.every((r) => !r.otherIndex)).toBeTruthy();
  const kidney = views[0].meshes.find((m) => renalSeries(m.userData)).userData;
  expect(renalSeries({ ...kidney, id: "" })).toBe("");
});
test("Full detail segment ordering agrees in both assemblies", () => {
  for (const sex of ["f", "m"]) {
    const entries = JSON.parse(readFileSync("public/" + sex + ".json"));
    const y = {};
    const boxes = new Map();
    const [posterior, anterior, opposite, airway] =
      sex === "f" ? [740, 741, 747, 780] : [710, 707, 720, 745];
    for (const { mesh, index } of surfaces(sex, false, false)) {
      const d = entries[index - 1];
      if ([posterior, anterior, opposite, airway].includes(index))
        boxes.set(index, mesh.geometry.boundingBox.clone());
      const part = atlasPart(d);
      if (part)
        y[part.startsWith("source") ? d.name : part] =
          mesh.geometry.boundingBox.getCenter(new Vector3()).y;
    }
    // Compare within each assembly. Their origins differ.
    const center = (index) => boxes.get(index).getCenter(new Vector3());
    expect(center(posterior).x).toBeGreaterThan(0);
    expect(center(opposite).x).toBeLessThan(0);
    expect(center(posterior).z).toBeLessThan(center(anterior).z);
    expect(boxes.get(posterior).containsPoint(center(airway))).toBe(true);
    for (const axis of ["x", "y", "z"])
      expect(boxes.get(posterior).getSize(new Vector3())[axis]).toBeGreaterThan(
        boxes.get(airway).getSize(new Vector3())[axis],
      );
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
  await expect(page.locator("#regCount")).toContainText("34 results");
  await page.fill("#regQuery", "source conflict");
  await expect(page.locator("#regCount")).toContainText("8 results");
  await page.fill("#regQuery", "female inferior mesenteric vein");
  await page.locator("#regResults button").first().click();
  await page.click("[data-mode=both]");
  await expect(page.locator(".sourceWarning")).toContainText("UBERON:0001215");
  await expect(page.locator("#panel")).not.toContainText("Male − female");
  await page.fill("#regQuery", "segmentum basale posterius pulmonis sinistri");
  await expect(page.locator("#regResults button")).toHaveCount(1);
  await page.locator("#regResults button").click();
  await expect(page.locator(".sourceWarning")).toContainText(
    "lung segment path, bronchus label",
  );
  await expect(page.locator(".sourceWarning")).toContainText("FMA:7508");
  await expect(page.locator("#panel")).not.toContainText("Male − female");
});
test("Vessel comparisons preserve source membership across modes and individual inspection", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#focus").waitFor();
  for (const [key, f, m] of [
    ["sigmoid_arteries", 3, 3],
    ["sigmoid_veins", 3, 1],
    ["coronary_diagonals", 1, 2],
  ]) {
    await page.selectOption("#jump", key);
    await expect(page.locator("#panel h1")).toHaveText(vesselNames[key]);
    await expect(page.locator("#vesselStats tbody tr")).toHaveText([
      new RegExp(f + " / " + f),
      new RegExp(m + " / " + m),
    ]);
    await expect(page.locator("#partSelect option")).toHaveCount(1 + f + m);
    await expect(page.locator("#modelType")).toHaveValue("vessel");
    await expect(page.locator("#panel")).not.toContainText("Same kidney");
    await expect(page.locator("#panel")).not.toContainText("Male − female");
    if (key === "sigmoid_veins") {
      await page
        .locator("#panel details")
        .filter({ hasText: "Notes & report" })
        .locator("summary")
        .click();
      const download = page.waitForEvent("download");
      await page.click("#export");
      const report = readFileSync(await (await download).path(), "utf8");
      expect(report).toContain("Female · 3/3 measured · median 1.578 cm²");
      expect(report).toContain("Male · 1/1 measured · median 17.46 cm²");
      for (const id of [660, 661, 663, 609])
        expect(report).toContain("#" + id + " · FMA:15395");
    }
    await page.selectOption("#partSelect", "0");
    await expect(page.locator("#panel")).toContainText(/Female 1.*Male 0/);
    await page.selectOption("#partSelect", "all");
    await page.selectOption("#partSelect", String(f));
    await expect(page.locator("#panel")).toContainText(/Female 0.*Male 1/);
    await page.click("[data-mode=f]");
    await expect(page.locator("#panel h1")).toHaveText(vesselNames[key]);
    await expect(page.locator("#partSelect option")).toHaveCount(1 + f);
    await page.click("[data-mode=m]");
    await expect(page.locator("#partSelect option")).toHaveCount(1 + m);
    await page.click("[data-mode=both]");
  }
  await page.click("#register summary");
  await page.selectOption("#regMatch", "Ambiguous");
  await page.fill("#regQuery", "sigmoid veins");
  await expect(page.locator("#regResults button")).toHaveCount(4);
  expect(errors).toEqual([]);
});
