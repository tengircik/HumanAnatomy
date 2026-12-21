import { donorAudit } from "../tools/donor-audit.mjs";
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import model from "../src/acylationScan.json" with { type: "json" };
import { pocketCheck } from "../src/pocketCheck.js";
import { Vector3 } from "three";

test("2PTC tracks amide loss, acyl formation, proton relay and Lys15 stereochemistry", () => {
  const rows = readFileSync("docs/acylation-scan.csv", "utf8")
    .trim()
    .split("\n")
    .slice(1);
  expect(model.elements).toHaveLength(82);
  expect(model.deposited).toHaveLength(38);
  expect([19, 20, 26, 33, 58].map((i) => model.labels[i])).toEqual([
    "SER E 195 OG",
    "LYS I 15 C",
    "ALA I 16 N",
    "LYS I 15 NZ",
    "Transferred H",
  ]);
  expect(rows).toHaveLength(25);
  expect(model.frames).toHaveLength(25);
  const graph = (f) =>
    new Set(f.bonds.filter((b) => b[2] > 0.5).map(([i, j]) => i + "-" + j));
  const initial = graph(model.frames[0]);
  expect(initial.has("20-26") && initial.has("19-58")).toBe(true);
  const diff = (f) => [...initial.symmetricDifference(graph(f))].sort();
  expect(diff(model.frames[12])).toEqual(["19-20", "19-58", "5-58"]);
  expect(diff(model.frames[24])).toEqual(["19-20", "19-58", "20-26", "26-58"]);
  for (const [i, f] of model.frames.entries()) {
    const row = rows[i].split(",");
    expect(f.points.length).toBe(82);
    expect(
      diff(f).filter(
        (key) => !["19-20", "19-58", "20-26", "26-58", "5-58"].includes(key),
      ),
    ).toEqual([]);
    for (const [j, [a, b]] of model.pairs.entries()) {
      const d = new Vector3(...f.points[a]).distanceTo(
        new Vector3(...f.points[b]),
      );
      expect(d).toBeCloseTo(+row[5 + 2 * j], 4);
      expect(f.order[j]).toBe(row[6 + 2 * j] ? +row[6 + 2 * j] : null);
    }
    expect(f.charges.reduce((a, b) => a + b, 0)).toBeCloseTo(-1, 4);
    expect(f.maxGradient).toBeLessThan(0.002);
    expect(+row[2]).toBeLessThan(0.005);
    expect(+row[3]).toBeLessThan(0.001);
    if ([0, 12, 24].includes(i)) {
      expect(row[4]).not.toBe("");
      expect(+row[4]).toBeLessThan(1e-5);
    }
    for (const a of [0, 6, 10, 13, 14, 17, 25, 34])
      expect(f.points[a]).toEqual(model.deposited[a]);
    const near = pocketCheck(model, f);
    expect(near.distance).toBeCloseTo(+row.at(-1), 5);
    expect(near.i + 1).toBe(+row.at(-4));
    for (const [center, ...neighbors] of [[22, 24, 20, 23]]) {
      const sign = (pts) => {
        const [a, b, c] = neighbors.map((j) =>
          new Vector3(...pts[j]).sub(new Vector3(...pts[center])),
        );
        return Math.sign(a.cross(b).dot(c));
      };
      expect(sign(f.points)).toBe(sign(model.deposited));
    }
  }
});
test("Acylation is accessible from the protease row and tracks H59", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.getByText("Pancreatic proteases", { exact: true }).click();
  await page.click("#inspectAcylation");
  await expect(page.locator("#bondScan select")).toHaveValue("10");
  await expect(page.locator("#scanNote")).toContainText("inhibitor");
  await expect(page.locator("#trypsinDetails a")).toHaveAttribute(
    "href",
    /2PTC/,
  );
  await expect(page.locator("#attackGeometry")).toContainText("Ser195 O");
  await page.getByRole("button", { name: "Break C21–N27" }).click();
  await expect(page.locator("#trackedBond")).toContainText("1.291 Å");
  await page.locator("#bondScan input").fill("12");
  await expect(page.locator("#trypsinDetails")).toContainText(
    "His57 holds H59",
  );
  await page
    .locator("#molecules canvas")
    .screenshot({ path: "release/acylation.png" });
  await page.click("#trypsinReference");
  await page
    .locator("#molecules canvas")
    .screenshot({ path: "release/acylation-ref.png" });
  await page.click("#chargeMap");
  await expect(page.locator("#chargeView tbody")).toContainText("H59");
  await page.locator("#bondScan input").press("End");
  await expect(page.locator("#trypsinDetails")).toContainText(
    "moves toward Ala16",
  );
  await expect(page.locator("#trackedBond")).toContainText("2.844 Å");
});

test("Both backbone donor vectors agree with the three protease audits", () => {
  const csv = readFileSync("docs/donor-geometry.csv", "utf8").replaceAll(
    "\r\n",
    "\n",
  );
  expect(donorAudit()).toBe(csv);
  const rows = csv
    .trim()
    .split("\n")
    .slice(1)
    .map((r) => r.split(","));
  expect(rows).toHaveLength(200);
  for (const [code, key] of [
    ["2PTC", "acylation"],
    ["2PTC", "deacylation"],
    ["3VPK", "trypsin"],
    ["1QIX", "elastase"],
  ]) {
    const audit = readFileSync("docs/" + key + "-scan.csv", "utf8")
      .trim()
      .split("\n")
      .slice(1);
    const records = rows.filter((r) => r[0] === code && r[9] === key);
    expect(records).toHaveLength(50);
    for (const [, i, donor, , distance, hydrogen, angle, , wbo] of records) {
      const row = audit[i].split(",");
      expect(+distance).toBeCloseTo(+row[donor.startsWith("GLY") ? 17 : 19], 4);
      expect(+wbo).toBe(+row[16]);
      expect(+hydrogen).toBeGreaterThan(0);
      expect(+angle).toBeGreaterThan(0);
      expect(+angle).toBeLessThanOrEqual(180);
    }
  }
});
