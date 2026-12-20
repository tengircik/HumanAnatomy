import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import elastase from "../src/elastaseScan.json" with { type: "json" };
import trypsin from "../src/trypsinScan.json" with { type: "json" };
import { pocketCheck } from "../src/pocketCheck.js";

for (const scan of [trypsin, elastase])
  test(
    scan.code +
      " preserves the mapped triad, tetrahedral state and catalytic proton",
    () => {
      const porcine = scan === elastase;
      const [water, h, heavy, size] = porcine
        ? [65, 66, 31, 68]
        : [49, 50, 24, 52];
      const chain = porcine ? "B" : "A";
      expect(scan.frames).toHaveLength(25);
      expect(scan.labels).toHaveLength(size);
      expect(scan.labels[5]).toBe("HIS " + chain + " 57 NE2");
      expect(scan.labels[19]).toBe("SER " + chain + " 195 OG");
      expect(scan.labels[20]).toBe(porcine ? "ILE A 7 C" : "GHS A 300 C10");
      expect(scan.labels[water]).toBe(porcine ? "HOH B 2019 O" : "HOH A 507 O");
      const dist = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
      expect(dist(scan.deposited[19], scan.deposited[20])).toBeCloseTo(
        porcine ? 1.42 : 1.44,
        2,
      );
      expect(dist(scan.deposited[heavy], scan.deposited[20])).toBeCloseTo(
        porcine ? 3.05 : 3.02,
        2,
      );
      const graph = (f) =>
        new Set(
          f.bonds.filter((b) => b[2] > 0.5).map((b) => b.slice(0, 2).join("-")),
        );
      const initial = graph(scan.frames[0]);
      const changed = (f) => [...initial.symmetricDifference(graph(f))].sort();
      expect(changed(scan.frames[12])).toEqual(
        ["20-" + water, water + "-" + h, "5-" + h].sort(),
      );
      expect(changed(scan.frames[24])).toEqual([
        "19-20",
        "19-" + h,
        "20-" + water,
        water + "-" + h,
      ]);
      const rows = readFileSync(
        porcine ? "docs/elastase-scan.csv" : "docs/trypsin-scan.csv",
        "utf8",
      )
        .trim()
        .split("\n")
        .slice(1);
      expect(rows.length).toBe(25);
      for (const [i, f] of scan.frames.entries()) {
        expect(f.charges).toHaveLength(size);
        expect(f.charges.reduce((a, b) => a + b, 0)).toBeCloseTo(-1, 4);
        expect(f.maxGradient).toBeLessThan(0.002);
        for (const anchor of [0, 6, 10, 13, 14, 17, ...(porcine ? [30] : [])])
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
    },
  );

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

test("Elastase follows Ile7 and its crystallographic water independently of the meal clock", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.locator("#gutTime").fill("29");
  await expect(page.locator("#physClock")).toHaveText("01:48:00");
  const clock = await page.locator("#physClock").textContent();
  await page.getByText("Pancreatic proteases", { exact: true }).click();
  await page.click("#inspectElastase");
  await expect(page.locator("#bondScan select")).toHaveValue("9");
  await expect(page.locator("#trypsinDetails a")).toHaveAttribute(
    "href",
    /1QIX/,
  );
  await expect(page.locator("#bondReadout")).toContainText("Relay N6–H67");
  await expect(page.locator("#scanNote")).toContainText("Ile7");
  const pair = page.getByRole("button", { name: "Form C21–O66" });
  await pair.click();
  await expect(page.locator("#trackedBond")).toContainText("3.048 Å");
  await expect(pair).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#attackGeometry")).toContainText(
    "89.5° modeled · 94.4° crystal",
  );
  await page.locator("#bondScan input").fill("12");
  await expect(page.locator("#trypsinDetails")).toContainText(
    "Tetrahedral model · His57 holds H67",
  );
  await page
    .locator("#molecules canvas")
    .screenshot({ path: "release/elastase.png" });
  await page.click("#trypsinReference");
  await page
    .locator("#molecules canvas")
    .screenshot({ path: "release/elastase-ref.png" });
  await page.click("#chargeMap");
  await expect(page.locator("#chargeView tbody")).toContainText("H67");
  await expect(page.locator("#trackedBond")).toContainText(
    "1.474 Å · WBO 0.867",
  );
  await page.locator("#bondScan input").press("End");
  await expect(page.locator("#bondReadout")).toContainText("2.89 Å");
  await expect(page.locator("#trackedBond")).toContainText("1.361 Å");
  await pair.click();
  await expect(page.locator("#trackedBond")).toBeHidden();
  await pair.click();
  await page.selectOption("#bondScan select", "8");
  await expect(page.locator("#trackedBond")).toBeHidden();
  await expect(page.locator("#trypsinDetails a")).toHaveAttribute(
    "href",
    /3VPK/,
  );
  await expect(page.locator("#bondReadout")).toContainText("Relay N6–H51");
  await expect(page.locator("#physClock")).toHaveText(clock);
  expect(errors).toEqual([]);
});

test("1QIX retains both Ile7 stereocenters across all minimized structures", () => {
  // Signed triple products use the same ordered neighbors as the deposit.
  for (const [center, ...neighbors] of [
    [22, 20, 23, 27],
    [23, 22, 24, 25],
  ]) {
    function handedness(points) {
      const [[a, b, c], [d, e, f], [g, h, i]] = neighbors.map((id) =>
        points[id].map((v, k) => v - points[center][k]),
      );
      return Math.sign(
        a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g),
      );
    }
    const reference = handedness(elastase.deposited);
    expect(reference).not.toBe(0);
    for (const frame of elastase.frames)
      expect(handedness(frame.points)).toBe(reference);
  }
});
