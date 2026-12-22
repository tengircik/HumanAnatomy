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
  ]) {
    expect(audit[name]).toHaveLength(25);
    expect(
      audit[name].every(
        (row) =>
          model.restored.includes(row.index) && Number.isFinite(row.distance),
      ),
    ).toBe(true);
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
  await page.screenshot({ path: "release/humanTrypsin344.png" });
  await control.fill("12");
  await expect(page.locator("#trypsinDetails")).toContainText(
    "His63 holds H59",
  );
  await expect(page.locator("#forceStudy")).toContainText("F(H59)");
  expect(errors).toEqual([]);
});
