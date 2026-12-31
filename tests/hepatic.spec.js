import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { liverPart, regionalPair } from "../src/liverParts.js";
import { register } from "../src/register.js";
import { surfaces } from "../tools/section-audit.mjs";
import { slice, joinSections } from "../src/section.js";
import { alignedPair, liverSeamGap } from "../src/liverSeams.js";
import { maleLiverPairs } from "../tools/liver-pairs.mjs";
import pairs from "../src/maleLiverPairs.json" with { type: "json" };
import { Box3, Vector3 } from "three";
const views = ["f", "m"].map((sex) => ({
  sex,
  meshes: JSON.parse(readFileSync("public/" + sex + ".json")).map((d) => ({
    userData: { ...d, sex },
  })),
}));
test("Female segments I and III close only across reviewed full-detail edges", () => {
  const rows = [...surfaces("f", false, false)].filter((r) =>
    liverPart(views[0].meshes[r.index - 1].userData),
  );
  const box = new Box3();
  for (const { mesh, index } of rows) {
    mesh.userData = { ...views[0].meshes[index - 1].userData, full: true };
    box.union(mesh.geometry.boundingBox);
  }
  const corrected = new Set();
  for (const [axis, start, end] of [
    [0, 540, 551],
    [1, 321, 327],
    [2, 601, 608],
  ]) {
    const min = box.min.getComponent(axis),
      span = box.max.getComponent(axis) - min;
    for (let i = start; i <= end; i++) {
      const offset = min + span * (i / 1000);
      const traces = [];
      for (const { mesh } of rows) {
        const d = { trace: true };
        slice(mesh, axis, offset, false, d);
        if (d.reason === "Open contour") traces.push(d.outline);
      }
      const joined = joinSections(traces, axis, offset);
      expect(joined.flatMap((j) => j.members)).toHaveLength(traces.length);
      const group = joined.find((j) => j.largestGap > 0);
      expect(group.largestGap).toBeLessThan(1e-9);
      for (const [t, points] of group.corrections) {
        for (const seam of t.seams)
          if (points.has(seam.key))
            corrected.add(t.liverSource + ":" + seam.sourceEdge);
      }
      const disabled = traces.map((t) => ({ ...t, liverSource: "" }));
      expect(
        joinSections(disabled, axis, offset).flatMap((j) => j.members).length,
      ).toBeLessThan(traces.length);
    }
  }
  expect([...corrected].sort()).toEqual([
    "f/caudate_lobe:2669:2671",
    "f/caudate_lobe:2671:2746",
    "f/left_anterolateral_segment:252:254",
    "f/left_anterolateral_segment:254:151",
  ]);
});

test("Male liver pairs reproduce in the source and preserve unaligned crossings", () => {
  expect(maleLiverPairs()).toEqual(pairs);
  expect(pairs).toHaveLength(83);
  const rows = [...surfaces("m", false, false)].filter((r) =>
    liverPart(views[1].meshes[r.index - 1].userData),
  );
  const box = new Box3();
  for (const { mesh, index } of rows) {
    mesh.userData = { ...views[1].meshes[index - 1].userData, full: true };
    box.union(mesh.geometry.boundingBox);
  }
  for (const [axis, fraction, area] of [
    [0, 0.7, 50.522978],
    [0, 0.569, 50.030736],
    [1, 0.59, 197.244263],
    [2, 0.51, 129.608074],
    [0, 0.64, 56.973511],
    [1, 0.586, 196.636256],
    [2, 0.582, 120.856399],
    [1, 0.596, 198.028244],
    [2, 0.6, 118.451395],
    [0, 0.564, 52.463338],
    [1, 0.821, 116.309198],
    [2, 0.947, 18.165731],
    [2, 0.629, null],
  ]) {
    const min = box.min.getComponent(axis),
      offset = min + (box.max.getComponent(axis) - min) * fraction;
    for (const reverse of [false, true]) {
      const traces = [];
      for (const { mesh } of rows) {
        const d = { trace: true };
        slice(mesh, axis, offset, reverse, d);
        if (d.reason === "Open contour") traces.push(d.outline);
      }
      expect(traces.length).toBeGreaterThan(1);
      const joins = joinSections(traces, axis, offset, reverse);
      if (area === null) {
        expect(joins).toHaveLength(0);
        continue;
      }
      expect(joins).toHaveLength(1);
      expect(joins[0].members).toHaveLength(traces.length);
      expect(joins[0].result.cm2).toBeCloseTo(area, 5);
      expect(joins[0].largestGap).toBeLessThanOrEqual(75e-6);
    }
  }
});

test("Subedges require an exact anchor and a bounded interior projection", () => {
  const long = {
    trace: { liverSource: "caudate_lobe_of_liver" },
    sourceEdge: "57:56",
    boundary: true,
    ascending: true,
    key: "0,0",
    edge: "0,0,0,0.003,0,0",
  };
  const short = {
    trace: { liverSource: "quadrate_lobe_of_liver" },
    sourceEdge: "521:541",
    boundary: true,
    ascending: false,
    key: "0,15000",
    edge: "0,0,0,0.002,0.00003,0",
  };
  expect(liverSeamGap(long, short)).toBeCloseTo(30e-6, 10);
  expect(liverSeamGap(short, long)).toBeCloseTo(30e-6, 10);
  for (const change of [
    { boundary: false },
    { sourceEdge: "521:542" },
    { key: "0,75001" },
    { ascending: true },
    { edge: "0,0.000001,0,0.002,0.00003,0" },
    { edge: "0,0,0,0.004,0,0" },
    { edge: "0,0,0,0.002,0.000076,0" },
  ])
    expect(liverSeamGap(long, { ...short, ...change })).toBeNull();
  const edge = [0, 0, 0, 0.0002, 0, 0];
  expect(
    alignedPair(edge, [0, 0.00005, 0, 0.0002, 0.00005, 0], 50e-6, 200e-6),
  ).toBe(true);
  expect(
    alignedPair(edge, [0, 0.00005, 0, 0.0002, 0.00003, 0], 50e-6, 200e-6),
  ).toBe(false);
});

test("Extended seams follow opposing source boundaries in both directions", () => {
  const meshes = new Map(
    [...surfaces("m", false, false)]
      .filter((r) => r.group === "liver")
      .map((r) => [r.name, r.mesh]),
  );
  function chain(name, ids) {
    const mesh = meshes.get(name);
    const index = mesh.geometry.index;
    for (let k = 1; k < ids.length; k++) {
      const a = ids[k - 1],
        b = ids[k];
      let forward = 0,
        backward = 0;
      for (let i = 0; i < index.count; i++) {
        const u = index.getX(i),
          v = index.getX(i % 3 === 2 ? i - 2 : i + 1);
        if (u === a && v === b) forward++;
        if (u === b && v === a) backward++;
      }
      expect([forward, backward]).toEqual([1, 0]);
    }
    return ids.map((i) => mesh.getVertexPosition(i, new Vector3()));
  }
  for (const [first, second] of [
    [
      chain("caudate_lobe_of_liver", [151, 153, 1413, 320, 322, 1416, 483]),
      chain("left_posterolateral_segment", [130, 128, 753, 134, 135, 136, 76]),
    ],
    [
      chain("left_anterolateral_segment", [453, 454, 847, 419, 420, 415, 416]),
      chain("quadrate_lobe_of_liver", [548, 118, 120, 333, 334, 335, 337]),
    ],
  ]) {
    second.reverse();
    for (const [i, p] of first.entries()) {
      const gap = p.distanceTo(second[i]);
      expect(gap).toBeLessThan(i === 2 || i === 3 ? 25e-6 : 40e-6);
      expect(second.filter((q) => p.distanceTo(q) <= gap)).toHaveLength(1);
    }
  }
});
test("Hepatic slots and regional candidates use pinned source paths", () => {
  const rows = register(
    views,
    (d) => d.path[0],
    (s) => s,
  );
  for (const [f, m] of [
    [1, 3],
    [2, 2],
    [3, 1],
    [471, 450],
    [472, 451],
    [479, 444],
    [652, 617],
    [653, 618],
  ]) {
    const a = views[0].meshes[f - 1].userData,
      b = views[1].meshes[m - 1].userData;
    expect(regionalPair(a)).toBeTruthy();
    expect(regionalPair(b)).toBe(regionalPair(a));
    for (const [d, i, j] of [
      [a, f, m],
      [b, m, f],
    ]) {
      expect(regionalPair({ ...d, id: "unknown" })).toBe("");
      expect(
        regionalPair({ ...d, path: ["unknown", ...d.path.slice(1)] }),
      ).toBe("");
      expect(
        rows.find(
          (r) =>
            r.body === (d.sex === "f" ? "Female" : "Male") && r.index === i,
        ).otherIndex,
      ).toBe(j);
    }
  }
  for (const v of views) {
    const slots = new Map();
    for (const { mesh, index } of surfaces(v.sex, false, false)) {
      const d = v.meshes[index - 1].userData;
      const p = liverPart(d);
      const c = mesh.geometry.boundingBox.getCenter(new Vector3());
      if (p) slots.set(p[0], c);
      if (regionalPair(d) && !p) {
        if (/_L$|_LUQ_/.test(d.name)) expect(c.x).toBeGreaterThan(0);
        else if (/_R$|_RUQ_/.test(d.name)) expect(c.x).toBeLessThan(0);
        else expect(Math.abs(c.x)).toBeLessThan(0.01);
      }
    }
    expect(slots.size).toBe(10);
    for (const [top, bottom] of [
      ["II", "III"],
      ["IVa", "IVb"],
      ["VIII", "V"],
      ["VII", "VI"],
    ])
      expect(slots.get(top).y).toBeGreaterThan(slots.get(bottom).y);
    for (const [front, back] of [
      ["V", "VI"],
      ["VIII", "VII"],
    ])
      expect(slots.get(front).z).toBeGreaterThan(slots.get(back).z);
    expect(slots.get("II").x).toBeGreaterThan(slots.get("IVa").x);
  }
});
test("Inspect all liver patches, source conflict, shared cuts and return to the organ", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "liver_segments");
  await expect(page.locator("#hepaticLegend button")).toHaveCount(10);
  await expect(page.locator("#panel")).toContainText(/Female 10.*Male 10/);
  await page.waitForFunction(() =>
    document.querySelector("#f .scale")?.textContent.includes("mm"),
  );
  await page.screenshot({ path: "release/liver341.png" });
  await page
    .locator("#hepaticLegend button")
    .filter({ hasText: "Left lateral · superior" })
    .click();
  await expect(page.locator(".sourceWarning")).toContainText("lateral parent");
  await expect(page.locator(".sourceWarning")).toContainText(
    "Left posterolateral segment",
  );
  await expect(page.locator("#panel")).not.toContainText("Male − female");
  for (const key of ["IVa", "I", "III", "IVb", "V", "VI", "VII", "VIII", "Q"]) {
    await page.selectOption("#partSelect", key);
    await expect(page.locator("#panel")).toContainText(/Female 1.*Male 1/);
  }
  await page.selectOption("#partSelect", "liver_segments");
  await page.getByText("Section plane", { exact: true }).click();
  await page.selectOption("#plane", { label: "Transverse" });
  await page.check("#localCut");
  await page.check("#cap");
  await page.locator("#cut").fill("50");
  await page.click("#cutReport summary");
  await expect(page.locator("#cutRows")).toContainText("Shared cut", {
    timeout: 20000,
  });
  await expect(page.locator("#capf")).toContainText("joined");
  await expect(page.locator("#capm")).toContainText(/joined.*149\.2/);
  await expect(page.locator("#cutRows")).toContainText(
    "source seams aligned within 2.50 μm",
  );
  await page.selectOption("#plane", { label: "Sagittal" });
  await page.locator("#cut").fill("54");
  await expect(page.locator("#cutRows")).toContainText("within 1 nm");
  await page.locator("#cut").fill("70");
  await expect(page.locator("#capm")).toContainText(/joined.*50\.52/);
  await expect(page.locator("#cutRows")).toContainText("48.34 μm");
  await page.locator("#cut").fill("75");
  await expect(page.locator("#capm")).toContainText(/joined.*38\.94/);
  await expect(page.locator("#cutRows")).toContainText("18.52 μm");
  await page.selectOption("#plane", { label: "Coronal" });
  await expect(page.locator("#capm")).toContainText(/joined.*86\.69/);
  await expect(page.locator("#cutRows")).toContainText("23.82 μm");
  await page.selectOption("#plane", { label: "Transverse" });
  await page.locator("#cut").fill("50");
  await expect(page.locator("#capm")).toContainText("joined");
  await page.click("#faceCut");
  await page.screenshot({ path: "release/liverCut349.png" });
  await page.selectOption("#partSelect", "I");
  await page.click("#parent");
  await expect(page.locator("#panel h1")).toHaveText("Liver");
  await expect(page.locator("#hepaticLegend")).toHaveCount(0);
  expect(errors).toEqual([]);
});
