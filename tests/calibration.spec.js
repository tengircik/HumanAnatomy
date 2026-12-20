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
});
