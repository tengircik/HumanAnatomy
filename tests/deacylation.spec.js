import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import first from "../src/acylationScan.json" with { type: "json" };
import second from "../src/deacylationScan.json" with { type: "json" };
import { pocketCheck } from "../src/pocketCheck.js";

const atomIds = second.parentIndices.map(
  (i, j) => i ?? first.elements.length + j - 72,
);
const edge = (a, b) => [a, b].sort((x, y) => x - y).join("-");
const graph = (f, ids) =>
  new Set(
    f.bonds.filter((b) => b[2] > 0.5).map(([a, b]) => edge(ids[a], ids[b])),
  );
const parent = first.elements.map((_, i) => i);
const products = second.departed;
const departing = graph(first.frames.at(-1), parent);
const removed = new Set(
  [...departing].filter((e) => e.split("-").some((i) => products.includes(+i))),
);
const water = ["82-83", "82-84"];

test("The two 2PTC stages conserve atoms, the ester and the proton identity across exchange", () => {
  expect([...atomIds, ...products].sort((a, b) => a - b)).toEqual(
    Array.from({ length: 85 }, (_, i) => i),
  );
  expect(atomIds.slice(-3)).toEqual([82, 83, 84]);
  expect(second.elements.slice(-3)).toEqual(["O", "H", "H"]);
  expect(second.elements.slice(0, 72)).toEqual(
    atomIds.slice(0, 72).map((i) => first.elements[i]),
  );
  expect(second.deposited).toEqual(
    atomIds.slice(0, 35).map((i) => first.deposited[i]),
  );
  expect(removed.size).toBe(9);
  expect(removed.has("26-58")).toBe(true);
  expect(
    [...removed].every((e) => e.split("-").every((i) => products.includes(+i))),
  ).toBeTruthy();
  expect(graph(second.frames[0], atomIds)).toEqual(
    departing.difference(removed).union(new Set(water)),
  );
  const start = graph(first.frames[0], parent).union(new Set(water));
  const end = graph(second.frames.at(-1), atomIds).union(removed);
  expect([...start.symmetricDifference(end)].sort()).toEqual([
    "19-58",
    "19-83",
    "20-26",
    "20-82",
    "26-58",
    "82-83",
  ]);
  expect(second.frames).toHaveLength(25);
  expect(graph(second.frames[12], atomIds).has("5-83")).toBe(true);
  const audit = readFileSync("docs/deacylation-scan.csv", "utf8")
    .trim()
    .split("\n")
    .slice(1);
  expect(audit).toHaveLength(25);
  for (const [i, f] of second.frames.entries()) {
    const row = audit[i].split(",");
    expect(f.charges.reduce((a, b) => a + b, 0)).toBeCloseTo(-1, 4);
    expect(f.maxGradient).toBeLessThan(0.002);
    expect(+row[2]).toBeLessThan(0.005);
    expect(+row[3]).toBeLessThan(0.001);
    for (const [j, [a, b]] of second.pairs.entries()) {
      const length = Math.hypot(
        ...f.points[a].map((v, k) => v - f.points[b][k]),
      );
      expect(length).toBeCloseTo(+row[5 + 2 * j], 4);
      expect(f.order[j]).toBe(row[6 + 2 * j] ? +row[6 + 2 * j] : null);
    }
    const near = pocketCheck(second, f);
    expect(near.distance).toBeCloseTo(+row.at(-1), 5);
    expect(near.i + 1).toBe(+row.at(-4));
  }
});
test("Follow an ester across exchange in either direction, drop the departing amine and restore single scans", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.getByText("Pancreatic proteases", { exact: true }).click();
  await page.click("#inspectAcylation");
  const slider = page.getByLabel("Reaction coordinate", { exact: true });
  const track = page.locator("#trackedBond");
  await page.click("#cycleMode");
  await expect(slider).toHaveAttribute("max", "49");
  await page.getByRole("button", { name: "Form C21–O20" }).click();
  await slider.fill("24");
  await expect(track).toContainText("1.373 Å");
  await slider.fill("25");
  await expect(track).toContainText("1.357 Å");
  await expect(page.locator("#attackGeometry")).toContainText(
    "no crystal water",
  );
  await page.click("#trypsinReference");
  await page.click('[data-ref="2AGE"]');
  await expect(page.locator("#cycleDistances")).toContainText(
    "O73 ↔ X 526 O · 0.362 Å",
  );
  await slider.fill("37");
  await expect(page.locator("#trypsinDetails")).toContainText(
    "His57 holds H74",
  );
  await page
    .locator("#molecules canvas")
    .screenshot({ path: "release/deacyl.png" });
  await slider.fill("24");
  await expect(track).toContainText("1.373 Å");
  await page.getByRole("button", { name: "Break C21–N27" }).click();
  await slider.fill("25");
  await expect(track).toBeHidden();
  await slider.fill("48");
  await page.click("#playScan");
  await expect(slider).toHaveValue("49");
  await page.click('[data-ref="3FP7"]');
  await expect(page.locator("#cycleDistances")).toContainText(
    "C21 ↔ I 15 C · 1.475 Å",
  );
  await expect(page.locator("#trypsinDetails")).toContainText(
    "H74 moves toward Ser195",
  );
  await page.click("#cycleMode");
  await expect(slider).toHaveValue("24");
  await expect(slider).toHaveAttribute("max", "24");
  await page.selectOption("#bondScan select", "8");
  await expect(page.locator("#cyclePanel")).toBeHidden();
  expect(errors).toEqual([]);
});

test("Independent fits retain the endpoint discrepancy after dropping each anchor", () => {
  const rows = readFileSync("docs/trypsin-sensitivity.csv", "utf8")
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((s) => s.split(","));
  expect(rows).toHaveLength(64);
  for (const [code, atom, frame, baseline, low, high] of [
    ["2AGE", "O73", 0, 0.362, 0.319, 0.427],
    ["3FP7", "C21", 24, 1.475, 1.446, 1.486],
  ]) {
    const sample = rows.filter((r) => r[0] === code && r[7] === atom);
    expect(sample.map((r) => r[2])).toEqual([
      "None",
      "57",
      "102",
      "189",
      "192",
      "193",
      "194",
      "195",
    ]);
    expect(sample.every((r) => +r[1] === frame)).toBe(true);
    expect(+sample[0][3]).toBe(21);
    expect(+sample[0][8]).toBeCloseTo(baseline, 3);
    const reduced = sample.slice(1);
    expect(reduced.every((r) => +r[3] === 18 && +r[5] > 0)).toBe(true);
    const distances = reduced.map((r) => +r[8]);
    expect(Math.min(...distances)).toBeCloseTo(low, 3);
    expect(Math.max(...distances)).toBeCloseTo(high, 3);
  }
});
