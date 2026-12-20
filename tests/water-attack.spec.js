import { pocketCheck } from "../src/pocketCheck.js";
import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
import scan from "../src/amylaseScan.json" with { type: "json" };
import crystal from "../src/amylase.json" with { type: "json" };
import { Vector3 } from "three";
test("Pancreatic amylase conserves the cluster and exchanges the four specified links", () => {
  expect(scan.frames).toHaveLength(25);
  expect(scan.elements).toHaveLength(49);
  expect(scan.elements.slice(-3)).toEqual(["O", "H", "H"]);
  expect(scan.pairs).toEqual([
    [14, 2],
    [14, 46],
    [46, 47],
    [8, 47],
  ]);
  const graph = (f) =>
    new Set(f.bonds.filter((b) => b[2] > 0.5).map(([a, b]) => a + "-" + b));
  const reactant = graph(scan.frames[0]);
  const product = new Set(reactant);
  product.delete("2-14");
  product.delete("46-47");
  product.add("14-46");
  product.add("8-47");
  expect(graph(scan.frames.at(-1))).toEqual(product);
  const other = (g) =>
    [...g]
      .filter((x) => !["2-14", "14-46", "46-47", "8-47"].includes(x))
      .sort();
  const fixed = other(reactant);
  function signed(f, k, a, b, c) {
    const d = (i) =>
      new Vector3(...f.points[i]).sub(new Vector3(...f.points[k]));
    return Math.sign(d(a).cross(d(b)).dot(d(c)));
  }
  expect(signed(scan.frames[0], 14, 13, 16, 2)).toBe(1);
  expect(signed(scan.frames.at(-1), 14, 13, 16, 46)).toBe(-1);
  for (const f of scan.frames) {
    expect(f.points.flat().filter(Number.isFinite)).toHaveLength(147);
    expect(f.charges).toHaveLength(49);
    expect(f.charges.reduce((a, b) => a + b)).toBeCloseTo(-2, 4);
    expect(f.maxGradient).toBeLessThan(0.002);
    expect(other(graph(f))).toEqual(fixed);
    for (const [i, k] of [
      [0, 4],
      [4, 12],
      [5, 13],
      [9, 21],
    ]) {
      const absolute = f.points[i].map(
        (x, j) => +(x + scan.origin[j]).toFixed(3),
      );
      expect(absolute).toEqual(crystal.atoms[k][0]);
    }
    for (const args of [
      [16, 14, 17, 18],
      [18, 16, 19, 20],
      [20, 18, 21, 22],
      [22, 13, 15, 20],
    ]) {
      expect(signed(f, ...args)).toBe(signed(scan.frames[0], ...args));
    }
  }
});

test("A paused meal opens the water scan and returns to the experimental adduct", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.locator("#gutTime").evaluate((el) => {
    el.value = 30;
    el.dispatchEvent(new Event("input"));
  });
  await expect(page.locator("#physClock")).toHaveText("02:00:00");
  const time = await page.locator("#physClock").textContent();
  await page.click("#brushToggle");
  await page.click("#amylaseToggle");
  await page.click("#waterAttack");
  await expect(page.locator("#bondScan select")).toHaveValue("7");
  await expect(page.locator("#pocketDistance")).toContainText("ARG 195");
  await expect(page.locator("#pocketDistance")).toContainText("display only");
  await page.click("#shellView");
  await expect(page.locator("#shellView")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await expect(page.locator("#amylaseStudy")).toBeHidden();
  await expect(page.locator("#scanNote")).toContainText("Glu233");
  await expect(page.locator("#bondReadout")).toContainText("Break C15–O3");
  await expect(page.locator("#bondReadout")).toContainText("—");
  await page.locator("#bondScan input").press("End");
  await expect(page.locator("#bondReadout")).toContainText("0.96");
  await page.click("#chargeMap");
  await expect(page.locator("#chargeView tbody")).toContainText("H48");
  await page.click("#chargeMap");
  await page
    .locator("#molecules")
    .screenshot({ path: "release/amylase-scan.png" });
  await page.click("#reactionToggle");
  await expect(page.locator("#amylaseStudy output")).toContainText("1.43 Å");
  await expect(page.locator("#physClock")).toHaveText(time);
  expect(errors).toEqual([]);
});

test("Displayed nearest amylase contacts match the complete external protein search", () => {
  const rows = readFileSync("docs/amylase-scan.csv", "utf8")
    .trim()
    .split("\n")
    .slice(1);
  expect(rows).toHaveLength(scan.frames.length);
  for (const [i, f] of scan.frames.entries()) {
    const [id, residue, name, d] = rows[i].split(",").slice(-4);
    const near = pocketCheck(scan, f);
    expect(near.i + 1).toBe(+id);
    expect(near.residue).toBe(residue);
    expect(near.name).toBe(name);
    expect(near.distance).toBeCloseTo(+d, 5);
  }
});
