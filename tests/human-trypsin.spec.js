import wallAcyl from "../src/humanAcylationWallScan.json" with { type: "json" };
import wallHydro from "../src/humanDeacylationWallScan.json" with { type: "json" };
import { test, expect } from "@playwright/test";
import acyl from "../src/humanAcylationScan.json" with { type: "json" };
import hydro from "../src/humanDeacylationScan.json" with { type: "json" };
import audit from "../src/humanTrypsinAudit.json" with { type: "json" };

test("Human cluster preserves the ester and atom identities across solvent exchange", () => {
  expect(acyl.code).toBe("7QE8");
  expect(acyl.template).toBe("1TRN");
  expect(acyl.deposited[19]).toBeNull();
  expect(acyl.deposited[5]).not.toEqual(acyl.frames[0].points[5]);
  expect(acyl.labels[20]).toBe("LYS D 41 C");
  expect(acyl.labels[26]).toBe("ILE D 42 N");
  expect(hydro.departed).toHaveLength(10);
  expect(hydro.departed).toContain(58);
  expect(hydro.parentIndices.slice(-3)).toEqual([null, null, null]);
  expect(hydro.elements.slice(-3)).toEqual(["O", "H", "H"]);
  const retained = hydro.parentIndices.filter(Number.isInteger);
  expect(new Set([...retained, ...hydro.departed]).size).toBe(
    acyl.elements.length,
  );
  expect(retained.map((i) => acyl.elements[i])).toEqual(
    hydro.elements.slice(0, -3),
  );
  for (const model of [acyl, hydro]) {
    expect(model.frames).toHaveLength(25);
    expect(model.frames[0].order[0]).toBeGreaterThan(0.8);
    const last = model.frames.at(-1);
    expect(last.order[0] ?? 0).toBeLessThan(0.5);
    expect(last.order[1]).toBeGreaterThan(0.8);
    for (const frame of model.frames) {
      expect(frame.points).toHaveLength(model.elements.length);
      expect(frame.charges.reduce((sum, q) => sum + q, 0)).toBeCloseTo(-1, 4);
      expect(frame.maxGradient).toBeLessThan(0.002);
    }
  }
  expect(acyl.frames.at(-1).order[4]).toBeGreaterThan(0.5);
  expect(hydro.frames.at(-1).order[4]).toBeGreaterThan(0.5);
  expect(audit.humanAcylation[0].distance).toBeCloseTo(1.94137, 4);
  for (const [name, model] of [
    ["humanAcylation", acyl],
    ["humanDeacylation", hydro],
    ["humanAcylationWall", wallAcyl],
    ["humanDeacylationWall", wallHydro],
  ]) {
    expect(audit[name]).toHaveLength(25);
    for (const [i, row] of audit[name].entries()) {
      expect(row.contacts.map((c) => c.index)).toEqual(model.restored);
      expect(Math.min(...row.contacts.map((c) => c.distance))).toBe(
        row.distance,
      );
      for (const c of row.contacts) {
        const distance = (p) =>
          Math.hypot(
            ...p.map(
              (v, j) => v + model.origin[j] - [23.667, -16.522, -2.068][j],
            ),
          );
        expect(c.label).toBe("THR D 40 OG1");
        expect(distance(c.point)).toBeCloseTo(0, 9);
        expect(distance(model.frames[i].points[c.index])).toBeCloseTo(
          c.distance,
          4,
        );
        if (c.index === 19) expect(c.crystal).toBeNull();
        else
          expect(distance(model.deposited[c.index])).toBeCloseTo(c.crystal, 4);
      }
    }
    expect(
      audit[name].every(
        (row) =>
          model.restored.includes(row.index) && Number.isFinite(row.distance),
      ),
    ).toBe(true);
  }
});

test("Thr40 restraint reduces close approaches without changing anchor connectivity", () => {
  const graph = (f) =>
    f.bonds
      .filter((b) => b[2] > 0.5)
      .map(([a, b]) => a + "-" + b)
      .sort();
  for (const [base, variant, key] of [
    [acyl, wallAcyl, "humanAcylation"],
    [hydro, wallHydro, "humanDeacylation"],
  ]) {
    expect(variant.labels).toEqual(base.labels);
    expect(variant.restraint.position).toEqual([23.667, -16.522, -2.068]);
    expect(variant.frames).toHaveLength(25);
    for (const [i, f] of variant.frames.entries()) {
      expect(f.maxGradient).toBeLessThan(0.002);
      expect(f.charges.reduce((a, b) => a + b, 0)).toBeCloseTo(-1, 4);
      expect(audit[key + "Wall"][i].distance).toBeGreaterThan(2.75);
      expect(audit[key + "Wall"][i].distance).toBeGreaterThan(
        audit[key][i].distance,
      );
      if (i % 12 === 0) expect(graph(f)).toEqual(graph(base.frames[i]));
    }
  }
});

test("Human stages scrub in both directions without borrowing bovine crystals", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.getByText("Pancreatic proteases", { exact: true }).click();
  await page.click("#inspectHumanTrypsin");
  await expect(page.locator("#trypsinDetails")).toContainText(
    "restored from 1TRN",
  );
  await expect(page.locator("#pocketDistance")).toContainText(
    "omitted crystal",
  );
  const guide = page.locator("#omittedField output");
  const atom = page.getByLabel("Restored atom");
  await expect(guide).toContainText("1.94 Å · 7QE8 3.69 Å");
  const canvas = page.locator("#molecules canvas");
  await expect(canvas).toBeInViewport({ ratio: 0.95 });
  const guidePixels = () =>
    canvas.evaluate((c) => {
      const { data } = c.getContext("2d").getImageData(0, 0, c.width, c.height);
      let count = 0;
      for (let i = 0; i < data.length; i += 4)
        if (
          data[i] > 245 &&
          Math.abs(data[i + 1] - 202) < 8 &&
          Math.abs(data[i + 2] - 99) < 8
        )
          count++;
      return count;
    });
  const marked = await guidePixels();
  await atom.selectOption("off");
  const unmarked = await guidePixels();
  expect(marked).toBeGreaterThan(unmarked + 15);
  await atom.selectOption("5");
  await expect(guide).toContainText("2.05 Å · 7QE8 4.30 Å");
  await atom.selectOption("19");
  await expect(guide).toContainText("7QE8 lacks Ser");
  await atom.selectOption("nearest");
  expect(await guidePixels()).toBeGreaterThan(unmarked + 15);
  const toggle = page.locator("#wallStudy button");
  await toggle.click();
  await expect(guide).toContainText("2.89 Å");
  await expect(page.locator("#pocketDistance")).toContainText(
    "restraint applied",
  );
  await toggle.click();
  await expect(guide).toContainText("1.94 Å");
  await page.click("#trypsinReference");
  await page.click("#cycleMode");
  const control = page.getByLabel("Reaction coordinate", { exact: true });
  await control.fill("24");
  await expect(page.locator("#trypsinDetails")).toContainText("Ile42");
  await page.getByRole("button", { name: "Form C21–O20" }).click();
  await control.fill("25");
  await expect(page.locator("#trackedBond")).toBeVisible();
  await expect(page.locator("#cycleCompare")).toBeHidden();
  await control.fill("49");
  await expect(page.locator("#trypsinDetails")).toContainText("Ser200");
  await page.click("#forceStudy summary");
  await expect(page.locator("#forceStudy")).toContainText("F(H74)");
  await expect(guide).toContainText("1.97 Å · 7QE8 3.69 Å");
  const energy = page.locator("#forceStudy output");
  const before = await energy.textContent();
  await toggle.click();
  await expect(energy).not.toHaveText(before);
  await expect(guide).toContainText("2.84 Å");
  await expect(control).toHaveValue("49");
  await expect(page.locator("#trackedBond")).toBeVisible();
  await page
    .locator("#molecules")
    .evaluate((el) => (el.scrollTop = el.scrollHeight));
  await expect(page.locator("#molecules canvas")).toBeInViewport();
  await page.screenshot({ path: "release/humanTrypsin3419.png" });
  await control.fill("12");
  await expect(page.locator("#trypsinDetails")).toContainText(
    "His63 holds H59",
  );
  await expect(page.locator("#forceStudy")).toContainText("F(H59)");
  expect(errors).toEqual([]);
});
