import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { BoxGeometry, Mesh } from "three";
import { joinSections, slice } from "../src/section.js";

function pieces() {
  return [0, 1].map((i) => {
    const box = new BoxGeometry(0.04, 0.06, 0.08);
    // Split off the positive X face. The two cuts share both vertical edges.
    box.setIndex(
      Array.from(box.index.array).filter((_, j) => (i ? j >= 6 : j < 6)),
    );
    return new Mesh(box);
  });
}
function trace(mesh, reverse = false) {
  const d = { trace: true };
  expect(slice(mesh, 1, 0, reverse, d)).toBeNull();
  expect(d.reason).toBe("Open contour");
  return d.outline;
}

test("Only exact, opposed source seams close a divided box in either direction", () => {
  const [face, rest] = pieces();
  for (const reverse of [false, true]) {
    const a = trace(face, reverse),
      b = trace(rest, reverse);
    const cuts = joinSections([a, b], 1, 0, reverse);
    expect(cuts).toHaveLength(1);
    expect(cuts[0].result.cm2).toBeCloseTo(32, 5);
    expect(cuts[0].result.vertices[1]).toBeCloseTo(reverse ? 5e-6 : -5e-6, 9);
    expect(joinSections([a], 1, 0)).toHaveLength(0);
    expect(joinSections([a, b, trace(face)], 1, 0)).toHaveLength(0);
  }
  // Same intersection coordinates but entirely different crossing edges.
  face.scale.y = 1.2;
  expect(joinSections([trace(face), trace(rest)], 1, 0)).toHaveLength(0);
  face.scale.y = 1;
  face.position.x = 1e-11;
  expect(joinSections([trace(face), trace(rest)], 1, 0)).toHaveLength(0);
  face.position.x = 0;
  face.geometry.setIndex(Array.from(face.geometry.index.array).reverse());
  expect(joinSections([trace(face), trace(rest)], 1, 0)).toHaveLength(0);
});

test("Knee cuts include visible matching surfaces and remove stale group caps on isolation", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "knee_R");
  await page.getByText("Section plane", { exact: true }).click();
  await page.selectOption("#plane", { label: "Transverse" });
  await page.check("#localCut");
  await page.check("#cap");
  await page.locator("#cut").fill("50");
  await page.click("#cutReport summary");
  await expect(page.locator("#cutRows")).toContainText("Shared cut", {
    timeout: 20000,
  });
  for (const side of ["f", "m"])
    await expect(page.locator("#cap" + side)).toContainText(
      /joined.*Union [0-9]/,
      { timeout: 15000 },
    );
  await page.click("#faceCut");
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  await page.screenshot({ path: "release/knee332.png" });
  await page.selectOption("#partSelect", "femur_R");
  await expect(page.locator("#cutReport")).toBeHidden();
  await expect(page.locator("#capf")).not.toContainText("joined");
  await page.selectOption("#jump", "kidney_L");
  await expect(page.locator("#panel")).toContainText(/Female 41.*Male 35/);
  await page.selectOption("#partSelect", "kidney_R");
  await expect(page.locator("#panel")).toContainText(/Female 38.*Male 36/);
  await page.selectOption("#plane", { label: "Transverse" });
  await expect(page.locator("#capf")).toContainText("Union ", {
    timeout: 15000,
  });
  await page.click("#faceCut");
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  await page.screenshot({ path: "release/renal332.png" });
  expect(errors).toEqual([]);
});

test("Reviewed liver edges must be boundary edges and have one close opposed partner", () => {
  const [face, rest] = pieces();
  function liverTrace(mesh, name, reverse = false) {
    const caudate = name === "caudate_lobe_of_liver";
    mesh.userData = {
      system: "digestive",
      sex: "m",
      full: true,
      id: caudate ? "UBERON:0001117" : "-",
      path: [
        "liver",
        "couinaud_liver_segment",
        ...(caudate ? [] : ["left_lobe_of_liver", "left_lateral_lobe"]),
        name,
      ],
      name,
    };
    return trace(mesh, reverse);
  }
  const faceName = "caudate_lobe_of_liver";
  const restName = "left_posterolateral_segment";
  face.position.x = 2e-6;
  for (const reverse of [false, true]) {
    const a = liverTrace(face, faceName, reverse);
    const b = liverTrace(rest, restName, reverse);
    const cuts = joinSections([a, b], 1, 0, reverse);
    expect(cuts).toHaveLength(1);
    expect(cuts[0].largestGap).toBeCloseTo(2e-6, 9);
    // Each corrected corner tapers to the next side vertex, at mid-depth.
    expect(cuts[0].result.cm2).toBeCloseTo(32.0012, 5);
    expect(
      joinSections([a, b, liverTrace(rest, restName, reverse)], 1, 0, reverse),
    ).toHaveLength(0);
    a.seams[0].boundary = false;
    expect(joinSections([a, b], 1, 0, reverse)).toHaveLength(0);
  }
  face.position.x = 4e-6;
  expect(
    joinSections(
      [liverTrace(face, faceName), liverTrace(rest, restName)],
      1,
      0,
    ),
  ).toHaveLength(0);
});

test("Group and region audits retain exact seams and mark incomplete unions", () => {
  for (const [name, total, valid, partial, joined, recovered] of [
    ["groups", 603, 407, 153, 217, 703],
    ["parts", 234, 102, 26, 118, 390],
  ]) {
    const rows = readFileSync("docs/section-" + name + ".csv", "utf8")
      .trim()
      .split(/\r?\n/)
      .slice(1)
      .map((r) => r.split(","));
    expect(rows).toHaveLength(total);
    const accepted = rows.filter((r) => r[11] === "Agreement");
    expect(accepted).toHaveLength(valid);
    expect(accepted.filter((r) => +r[6] > 0)).toHaveLength(partial);
    expect(rows.reduce((a, r) => a + Number(r[12]), 0)).toBe(joined);
    expect(rows.reduce((a, r) => a + Number(r[13]), 0)).toBe(recovered);
    expect(
      rows.every(
        (r) =>
          +r[13] >= 2 * Number(r[12]) &&
          +r[5] >= +r[12] &&
          (+r[5] < 2 ? r[11] === "Not multiple" : r[11] === "Agreement"),
      ),
    ).toBeTruthy();
  }
});
