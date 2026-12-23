import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test("Phase rates remain separate from enzyme-specific assays", () => {
  const [header, ...lines] = readFileSync("docs/calibration.csv", "utf8")
    .trimEnd()
    .split(/\r?\n/)
    .map((line) => JSON.parse("[" + line + "]"));
  const parameters = new Map();
  const counts = new Map();
  const scenarios = new Set();
  let missing = 0,
    rates = 0;
  expect(lines).toHaveLength(221);
  for (const row of lines) {
    expect(row).toHaveLength(header.length);
    const [meal, enzyme, evidence, k, limit, ref, , , scope, endpoint, id] =
      row;
    scenarios.add(meal + "/" + enzyme);
    expect(scope && endpoint).toBeTruthy();
    expect(Boolean(id)).toBe(Boolean(k));
    expect(Boolean(id)).toBe(Boolean(limit));
    if (scope === "Missing") {
      missing++;
      expect(evidence).toBe("No food-specific fit");
      expect(ref + k).toBe("");
    }
    if (!id) continue;
    rates++;
    expect(+k).toBeGreaterThan(0);
    expect(+limit).toBeGreaterThan(0);
    expect(+limit).toBeLessThanOrEqual(1);
    expect(ref).toMatch(/^https:/);
    const tuple = [k, limit, ref, scope, endpoint];
    if (parameters.has(id)) expect(tuple).toEqual(parameters.get(id));
    parameters.set(id, tuple);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  expect(scenarios.size).toBe(221);
  expect(missing).toBe(93);
  expect(lines.filter((r) => r[2] === "Optional jam proxy")).toHaveLength(3);
  expect(lines.filter((r) => r[9] === "No modeled sucrose")).toHaveLength(10);
  expect(rates).toBe(28);
  expect(parameters.size).toBe(13);
  expect(counts.get("salmon-duodenal")).toBe(7);
  expect(parameters.get("salmon-duodenal")[3]).toBe("Digestive juice");
  expect(counts.get("pasta-oral")).toBe(6);
  const gastric = lines.filter((row) => row[11]);
  expect(gastric).toHaveLength(4);
  expect(gastric.every((row) => row[1] === "Salivary α-amylase")).toBe(true);
});

test("Pancreatic windows integrate to published means and keep two-phase endpoints separate", () => {
  const rows = readFileSync("docs/lipolysis.csv", "utf8")
    .trimEnd()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => line.split(","));
  expect(rows).toHaveLength(12);
  for (const [meal, mean, ends] of [
    [
      "Solid",
      9.7,
      [
        [45.5, 0.7],
        [52.9, 2],
      ],
    ],
    [
      "Liquid",
      17.3,
      [
        [56.5, 0.8],
        [78.2, 4.4],
      ],
    ],
  ]) {
    const series = rows.filter((r) => r[0] === meal);
    const bins = series.slice(0, 3);
    let integral = 0;
    for (const [i, r] of bins.entries()) {
      expect(r.length).toBe(10);
      expect(+r[2]).toBe(30 + 5 * i);
      expect(+r[3]).toBe(35 + 5 * i);
      integral += 5 * Number(r[4]);
      expect(+r[5]).toBeCloseTo(integral, 9);
      expect(r[6]).toBe("");
    }
    expect(bins[2][8]).toContain("Derived");
    expect(integral / 15).toBeCloseTo(mean, 9);
    expect(+series[3][4]).toBe(mean);
    expect(
      series.slice(4).map((r) => [r[1], r[3], r[4], r[5], +r[6], +r[7]]),
    ).toEqual([
      ["Purified", "90", "", "", ...ends[0]],
      ["Juice", "90", "", "", ...ends[1]],
    ]);
  }
});
