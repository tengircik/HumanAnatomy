import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { liverPart, regionalPair } from "../src/liverParts.js";
import { register } from "../src/register.js";
import { surfaces } from "../tools/section-audit.mjs";
import { Vector3 } from "three";
const views = ["f", "m"].map((sex) => ({
  sex,
  meshes: JSON.parse(readFileSync("public/" + sex + ".json")).map((d) => ({
    userData: { ...d, sex },
  })),
}));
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
