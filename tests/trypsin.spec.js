import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import scan from "../src/trypsinScan.json" with { type: "json" };
import { pocketCheck } from "../src/pocketCheck.js";

test("3VPK preserves the mapped triad, tetrahedral state and catalytic proton", () => {
  expect(scan.frames).toHaveLength(25);
  expect(scan.labels).toHaveLength(52);
  expect(scan.labels[5]).toBe("HIS A 57 NE2");
  expect(scan.labels[19]).toBe("SER A 195 OG");
  expect(scan.labels[20]).toBe("GHS A 300 C10");
  expect(scan.labels[49]).toBe("HOH A 507 O");
  const dist = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
  expect(dist(scan.deposited[19], scan.deposited[20])).toBeCloseTo(1.44, 2);
  expect(dist(scan.deposited[24], scan.deposited[20])).toBeCloseTo(3.02, 2);
  const graph = (f) =>
    new Set(
      f.bonds.filter((b) => b[2] > 0.5).map((b) => b.slice(0, 2).join("-")),
    );
  const initial = graph(scan.frames[0]);
  const changed = (f) => [...initial.symmetricDifference(graph(f))].sort();
  expect(changed(scan.frames[12])).toEqual(["20-49", "49-50", "5-50"]);
  expect(changed(scan.frames[24])).toEqual([
    "19-20",
    "19-50",
    "20-49",
    "49-50",
  ]);
  const rows = readFileSync("docs/trypsin-scan.csv", "utf8")
    .trim()
    .split("\n")
    .slice(1);
  expect(rows.length).toBe(25);
  for (const [i, f] of scan.frames.entries()) {
    expect(f.charges).toHaveLength(52);
    expect(f.charges.reduce((a, b) => a + b, 0)).toBeCloseTo(-1, 4);
    expect(f.maxGradient).toBeLessThan(0.002);
    for (const anchor of [0, 6, 10, 13, 14, 17])
      expect(f.points[anchor]).toEqual(scan.deposited[anchor]);
    const r = rows[i].split(",");
    expect(+r[0]).toBe(i);
    if ([0, 12, 24].includes(i)) expect(+r[4]).toBeLessThan(0.00001);
    const near = pocketCheck(scan, f);
    expect(near.i + 1).toBe(+r.at(-4));
    expect(near.residue).toBe(r.at(-3));
    expect(near.name).toBe(r.at(-2));
    expect(near.distance).toBeCloseTo(+r.at(-1), 5);
    for (const [j, [a, b]] of scan.pairs.entries()) {
      expect(dist(f.points[a], f.points[b])).toBeCloseTo(+r[5 + 2 * j], 4);
      expect(f.order[j]).toBe(r[6 + 2 * j] ? +r[6 + 2 * j] : null);
    }
  }
  expect(scan.frames[12].order[5]).toBeLessThan(1.4);
  expect(scan.frames[24].order[5]).toBeGreaterThan(1.6);
});

test("Trypsin model supports crystal overlay, rotation, relay and switching to amylase", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.locator("#gutTime").fill("30");
  await expect(page.locator("#physClock")).toHaveText("02:00:00");
  await page.getByText("Pancreatic proteases", { exact: true }).click();
  const clock = await page.locator("#physClock").textContent();
  await page.click("#inspectTrypsin");
  await expect(page.locator("#bondScan select")).toHaveValue("8");
  await expect(page.locator("#bondReadout")).toContainText("Relay N6–H51");
  await expect(page.locator("#trypsinDetails")).toContainText("Water attack");
  const canvas = page.locator("#molecules canvas");
  await page.locator("#bondScan input").fill("12");
  await expect(page.locator("#trypsinDetails")).toContainText("Tetrahedral");
  const a = await canvas.screenshot({ path: "release/trypsin.png" });
  await page.click("#trypsinReference");
  await expect(page.locator("#trypsinReference")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const b = await canvas.screenshot({ path: "release/trypsin-ref.png" });
  expect(a.equals(b)).toBe(false);
  await canvas.hover();
  await page.mouse.down();
  await page.mouse.move(500, 342);
  await page.mouse.up();
  await page.click("#chargeMap");
  await expect(page.locator("#chargeView tbody tr")).toHaveCount(8);
  await page.locator("#bondScan input").press("End");
  await expect(page.locator("#trypsinDetails")).toContainText("Ester cleavage");
  await expect(page.locator("#bondReadout")).toContainText("0.98 Å");
  await page.selectOption("#bondScan select", "7");
  await expect(page.locator("#trypsinDetails")).toBeHidden();
  await expect(page.locator("#scanNote")).toContainText("Asp197");
  await expect(page.locator("#physClock")).toHaveText(clock);
  expect(errors).toEqual([]);
});
