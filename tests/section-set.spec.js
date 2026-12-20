import { test, expect } from "@playwright/test";
import { BoxGeometry, Mesh } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { slice } from "../src/section.js";
import { sectionUnion } from "../src/sectionUnion.js";

function cut(meshes, axis = 2, reverse = false) {
  return sectionUnion({
    sets: meshes.map((m) => slice(m, axis, 0, reverse).polygons),
    axis,
    offset: 0,
    reverse,
  });
}
function block(x = 0) {
  const m = new Mesh(new BoxGeometry(0.04, 0.04, 0.04));
  m.position.x = x;
  return m;
}
test("Group area and double coverage count each point once even under triple overlap", () => {
  for (const reverse of [false, true]) {
    for (const [x, area, shared] of [
      [0.05, 32, 0],
      [0.02, 24, 8],
      [0, 16, 16],
    ]) {
      const r = cut([block(), block(x)], 2, reverse);
      expect(r.cm2).toBeCloseTo(area, 4);
      expect(r.shared).toBeCloseTo(shared, 4);
      expect(r.vertices.length > 0).toBe(shared > 0);
      for (let i = 2; i < r.vertices.length; i += 3)
        expect(r.vertices[i]).toBeCloseTo(reverse ? 5e-6 : -5e-6, 9);
    }
    const triple = cut([block(-0.01), block(0), block(0.01)], 1, reverse);
    expect(triple.cm2).toBeCloseTo(24, 4);
    expect(triple.shared).toBeCloseTo(16, 4);
  }
});
test("A second tissue inside a cavity adds area without overlap", () => {
  const outer = new Mesh(
    mergeGeometries([
      new BoxGeometry(0.06, 0.06, 0.06),
      new BoxGeometry(0.04, 0.04, 0.04),
    ]),
  );
  const inner = new Mesh(new BoxGeometry(0.02, 0.02, 0.02));
  for (const axis of [0, 1, 2]) {
    const r = cut([outer, inner], axis);
    expect(r.cm2).toBeCloseTo(24, 4);
    expect(r.shared).toBe(0);
  }
});
test("Group section tracks both heart assemblies through playback, reversal and removal", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "heart");
  await page.click("#isolate");
  await page.getByText("Section plane", { exact: true }).click();
  await page.selectOption("#plane", { label: "Transverse" });
  await page.check("#localCut");
  await page.check("#cap");
  for (const side of ["f", "m"])
    await expect(page.locator("#cap" + side)).toHaveText(/Union [0-9]/, {
      timeout: 18000,
    });
  await expect(page.locator("#areaDelta")).toBeHidden();
  await page.click("#cutReport summary");
  await expect(page.locator("#cutRows")).toContainText("Female");
  await expect(page.locator("#cutRows")).toContainText("Male");
  await expect(page.locator("#cutRows")).toContainText("cm²");
  await page
    .locator("#cutReport")
    .screenshot({ path: "release/cut-report.png" });
  await expect(page.locator("#cutRows")).toContainText("Cyan trace");
  await page.uncheck("#cutTraces");
  await expect(page.locator("#cutRows")).not.toContainText("Cyan trace");
  await expect(page.locator("#capf")).toContainText("Union ");
  await page.check("#cutTraces");
  await expect(page.locator("#cutRows")).toContainText("Cyan trace");
  await page.click("#cutReport summary");
  await page.click("#faceCut");
  await page.waitForTimeout(500);
  console.log(
    await page.locator("#capf").textContent(),
    await page.locator("#capm").textContent(),
  );
  await page.screenshot({ path: "release/section-group.png" });
  await page.click("#play");
  await page.locator("#cut").fill("44");
  await page.check("#reverseCut");
  await page.click("#play");
  await expect(page.locator("#capf")).toHaveText(/Union [0-9]/, {
    timeout: 18000,
  });
  await page.uncheck("#cap");
  await expect(page.locator("#capf")).toBeHidden();
  await expect(page.locator("#cutTraces")).toBeHidden();
  await expect(page.locator("#cutReport")).toBeHidden();
  expect(errors).toEqual([]);
});
