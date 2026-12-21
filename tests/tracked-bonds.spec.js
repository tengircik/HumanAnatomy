import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test("Pair readouts match exported coordinates and Wiberg orders across all scans", async ({
  page,
}) => {
  const models = [
    "reactions",
    "activeSites",
    "amylaseScan",
    "trypsinScan",
    "elastaseScan",
    "acylationScan",
    "deacylationScan",
  ].flatMap((key) => JSON.parse(readFileSync("src/" + key + ".json", "utf8")));
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  await page.click("#meal");
  await page.getByText("Pancreatic proteases", { exact: true }).click();
  await page.click("#inspectElastase");
  const select = page.getByLabel("Hydrolysis model");
  await expect(select.locator("option")).toHaveCount(models.length);
  for (const [i, model] of models.entries()) {
    await select.selectOption(String(i));
    await expect(page.locator("#trackedBond")).toBeHidden();
    const actual = await page.locator("#bondScan").evaluate((el) => {
      const slider = el.querySelector("input[type=range]");
      const buttons = [...el.querySelectorAll("#bondReadout button")];
      return buttons.map((button) => {
        button.click();
        return [0, 12, 24].map((frame) => {
          slider.value = String(frame);
          slider.dispatchEvent(new Event("input", { bubbles: true }));
          return el.querySelector("#trackedBond").textContent;
        });
      });
    });
    const expected = model.pairs.map(([a, b], j) =>
      [0, 12, 24].map((k) => {
        const f = model.frames[k];
        // Some exporters use zero for absent orders. Resolve the stored bond directly.
        const bond = f.bonds.find(
          ([u, v]) => (a === u && b === v) || (a === v && b === u),
        );
        expect(f.order[j] || null).toBe(bond?.[2] ?? null);
        const d = Math.hypot(...f.points[a].map((x, l) => x - f.points[b][l]));
        return (
          model.elements[a] +
          (a + 1) +
          "–" +
          model.elements[b] +
          (b + 1) +
          " · " +
          d.toFixed(3) +
          " Å · WBO " +
          (bond?.[2].toFixed(3) ?? "—")
        );
      }),
    );
    expect(actual, "model " + i).toEqual(expected);
  }
  expect(errors).toEqual([]);
});
