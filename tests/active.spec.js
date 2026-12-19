import { test, expect } from "@playwright/test";
import sites from "../src/activeSites.json" with { type: "json" };
import shells from "../src/contacts.json" with { type: "json" };
import { mealFlow } from "../src/meal.js";
import { mealProfile, recipes } from "../src/food.js";
import { tract } from "../src/tract.js";
import { mgPerNmol } from "../src/catalysis.js";
import { lipidRefs } from "../src/assays.js";

test("Two-step anchored scans conserve atoms within each stage", () => {
  expect(sites).toHaveLength(4);
  for (const s of sites) {
    const shell = shells.find((x) => x.code === s.code);
    const key = (i, j) => [Math.min(i, j), Math.max(i, j)].join("-");
    const links = (f) =>
      new Set(f.bonds.filter((b) => b[2] > 0.5).map(([i, j]) => key(i, j)));
    const expected = links(s.frames[0]);
    expect(s.frames).toHaveLength(25);
    for (const f of s.frames) {
      expect(f.charges).toHaveLength(s.elements.length);
      expect(f.charges.reduce((a, b) => a + b, 0)).toBeCloseTo(-1, 4);
    }
    expect(s.frames.at(-1).charges).not.toEqual(s.frames[0].charges);
    expect(s.elements.length).toBe(s.step === 1 ? 60 : 39);
    const fixed = s.step === 1 ? [18, 32, 42] : [18, 20, 30];
    const signs = [s.frames[0], s.frames.at(-1)].map((f) => {
      const c = new Vector3(...f.points[19]);
      const [a, b, d] = fixed.map((i) => new Vector3(...f.points[i]).sub(c));
      return Math.sign(a.cross(b).dot(d));
    });
    expect(signs).toEqual(s.step === 1 ? [1, -1] : [-1, 1]);
    const anchors = s.residues.flatMap((r) =>
      ["CB", "CG"].map(
        (a) => shell.atoms.find((x) => x[2] === r && x[3] === a)[0],
      ),
    );
    for (const frame of s.frames) {
      expect(frame.points).toHaveLength(s.elements.length);
      expect(frame.points.flat().every(Number.isFinite)).toBe(true);
      for (const [k, id] of [0, 1, 7, 8].entries()) {
        const p = frame.points[id].map((x, j) => x - frame.points[0][j]);
        if (
          p.some((x, j) => Math.abs(x - anchors[k][j] + anchors[0][j]) > 0.001)
        )
          throw Error("Anchor drift");
      }
    }
    s.pairs.forEach(([i, j], n) => {
      const bond = key(i, j);
      expect(expected.has(bond)).toBe(n % 2 === 0);
      if (n % 2) expected.add(bond);
      else expected.delete(bond);
    });
    expect(links(s.frames.at(-1))).toEqual(expected);
  }
});
test("Test-meal lipase references change secretion and conserve each recipe", () => {
  const flow = mealFlow(tract("f"));
  for (const key of [...Object.keys(recipes), "full", "half", "quarter"]) {
    const rates = [];
    lipidRefs.forEach(({ data }, lipidRef) => {
      flow.setFood({ ...mealProfile(key), lipidRef });
      const end = flow.sample(40);
      if (key === "mixed")
        data.forEach((r, i) =>
          expect(end.secreted[i + 6] * mgPerNmol).toBeCloseTo(r.mg, 1),
        );
      expect(end.nutrients[2].reduce((s, n) => s + n, 0)).toBeCloseTo(1, 9);
      rates.push(flow.sample(18).flux[6]);
    });
    expect(new Set(rates).size).toBeGreaterThan(1);
  }
});
test("Review register results and reverse a localized section", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.click("#register summary");
  await page.click("#regNext");
  await expect(page.locator("#regCount")).toContainText("41–80");
  await page.click("#regPrev");
  await page.selectOption("#regMatch", "Unmatched");
  await expect(page.locator("#regResults button").first()).toContainText(
    "Unmatched",
  );
  await page.fill("#regQuery", "impossible123");
  await expect(page.locator("#filteredExport")).toBeDisabled();
  await page.selectOption("#regMatch", "");
  await page.fill("#regQuery", "male stomach");
  await expect(page.locator("#regResults button").first()).toContainText(
    "Male #",
  );
  await page.fill("#regQuery", "female stomach");
  await page.locator("#regResults button").first().click();
  await expect(page.locator("#m")).toBeHidden();
  await page.getByText("Section plane", { exact: true }).click();
  await page.selectOption("#plane", { label: "Transverse" });
  await page.check("#localCut");
  await expect(page.locator("#cutPosition")).toContainText("mm");
  await page.check("#cap");
  await expect(page.locator("#capf")).toContainText("F ·");
  const before = await page.locator("#f canvas").first().screenshot();
  await page.check("#reverseCut");
  expect(
    (await page.locator("#f canvas").first().screenshot()).equals(before),
  ).toBe(false);
});
test("Active-site scans, lipid profiles and protein playback coexist", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page
    .locator("#enzymeList > details")
    .first()
    .locator("summary")
    .click();
  await page.selectOption(".salivaStudy select", "Pasta");
  await page.locator(".salivaStudy input").fill("7.5");
  await expect(page.locator(".salivaStudy output")).toContainText("26.5%");
  await page
    .locator("#enzymeList > details")
    .first()
    .locator("summary")
    .click();
  await page.selectOption("#lipidRef", "3");
  await page
    .locator("#enzymeList summary")
    .filter({ hasText: "Gastric lipase" })
    .click();
  await expect(page.locator("#enzymeList details[open] .assay")).toContainText(
    "21.6",
  );
  await page.click("#brushToggle");
  await page.getByText("Binding site", { exact: true }).click();
  await page.click("#siteChemistry");
  await expect(page.locator(".domainName")).toContainText("443");
  await expect(page.locator("#pocketDistance")).toContainText("Å");
  await page.click("#shellView");
  await expect(page.locator("#shellView")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await page.click("#shellView");
  await page.selectOption("#bondScan select", "6");
  await page.click("#chargeMap");
  await page.locator("#bondScan input").press("Home");
  const q = page.locator("#chargeView tbody");
  await expect(q).toContainText("+0.000");
  const initial = await q.textContent();
  await page.locator("#bondScan input").press("End");
  await expect(q).not.toHaveText(initial);
  await page.click("#chargeMap");
  await expect(page.locator("#scanNote")).toContainText("Water replaces");
  await expect(page.locator(".domainName")).toContainText("571");
  await page.screenshot({ path: "release/active24.png" });
  await page.click("#reactionToggle");
  await page.click("#mdStep");
  await expect(page.locator("#mdInfo")).toContainText("0.01 ps");
});

import { Vector3, BoxGeometry, Mesh, PlaneGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { slice } from "../src/section.js";
test("Section fills preserve nested voids, scales and reverse direction", () => {
  const mesh = new Mesh(
    mergeGeometries([
      new BoxGeometry(0.04, 0.04, 0.04),
      new BoxGeometry(0.02, 0.02, 0.02),
    ]),
  );
  for (const axis of [0, 1, 2]) {
    const a = slice(mesh, axis, 0);
    expect(a.cm2).toBeCloseTo(12, 5);
    expect(slice(mesh, axis, 0, true).cm2).toEqual(a.cm2);
    expect(slice(mesh, axis, 0.015).cm2).toBeCloseTo(16, 5);
    expect(slice(mesh, axis, 0.1)).toBeNull();
  }
  mesh.scale.setScalar(2);
  expect(slice(mesh, 2, 0).cm2).toBeCloseTo(48, 5);
  expect(slice(new Mesh(new PlaneGeometry()), 0, 0)).toBeNull();
});
