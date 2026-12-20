import { test, expect } from "@playwright/test";
import {
  Mesh,
  Scene,
  BoxGeometry,
  Vector3,
  Float32BufferAttribute,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { projectedArea } from "../tools/section-audit.mjs";
import { checkTemplates } from "../tools/template-check.mjs";
import { slice, sectionCap } from "../src/section.js";
import { partnerAnchor } from "../src/navigation.js";

test("Shared template pairs preserve indices across both assemblies", () => {
  const report = checkTemplates();
  expect(report.mapped).toBe(569);
  expect(report.triangles).toBe(1605531);
  expect(report.mismatches).toEqual([]);
  expect(report.missing).toEqual([]);
  expect(report.unpairedMale.sort()).toEqual(["FJ3178", "FJ3290"]);
});
test("Linked anchor uses triangle coordinates only with identical vertex order", () => {
  const a = new Mesh(new BoxGeometry()),
    b = new Mesh(new BoxGeometry());
  a.userData = { key: "shared", name: "a" };
  b.userData = { key: "shared", name: "a" };
  const peer = { counterparts: new Map([[a.userData, b]]) };
  b.position.x = 2;
  const hit = {
    object: a,
    point: new Vector3(),
    faceIndex: 0,
    barycoord: new Vector3(1, 0, 0),
  };
  expect(partnerAnchor(hit, peer).x).toBeCloseTo(2.5);
  b.geometry.index.setX(0, 1);
  expect(partnerAnchor(hit, peer).x).toBeCloseTo(2);
});
test("Cap follows relative and absolute morphs without reallocating on each frame", () => {
  for (const relative of [true, false]) {
    const g = new BoxGeometry(0.04, 0.04, 0.04);
    const pos = g.attributes.position,
      delta = new Float32Array(pos.array);
    for (let i = 0; i < delta.length; i++)
      delta[i] =
        i % 3 === 0 ? delta[i] * (relative ? 1 : 2) : relative ? 0 : delta[i];
    g.morphTargetsRelative = relative;
    g.morphAttributes.position = [new Float32BufferAttribute(delta, 3)];
    const m = new Mesh(g),
      scene = new Scene();
    scene.add(m);
    const cap = sectionCap(scene),
      fill = scene.children.at(-1);
    expect(cap(m, 1, 0, false)).toContain("16.00");
    const geometry = fill.geometry;
    m.morphTargetInfluences[0] = 0.5;
    expect(cap(m, 1, 0, true)).toContain("24.00");
    expect(fill.geometry).toBe(geometry);
    expect(fill.visible).toBe(true);
    expect(slice(m, 0, 0.025)?.cm2).toBeCloseTo(16, 4);
    m.position.y = 0.3;
    expect(cap(m, 1, 0, false)).toContain("No simple");
    expect(fill.visible).toBe(false);
    expect(cap(m, 1, 0.3, false)).toContain("24.00");
    expect(fill.visible).toBe(true);
    expect(cap(null, 1, 0, false)).toBe("");
    expect(fill.visible).toBe(false);
  }
});
test("Reject crossing rings and coincident surfaces", () => {
  const base = new BoxGeometry(0.04, 0.04, 0.04);
  for (const dx of [0, 0.01]) {
    const moved = base.clone().translate(dx, dx, 0);
    const diagnostic = {};
    expect(
      slice(new Mesh(mergeGeometries([base, moved])), 2, 0, false, diagnostic),
    ).toBeNull();
    expect(diagnostic.reason).toBe(
      dx === 0 ? "Duplicate edge" : "Crossing contours",
    );
  }
});
test("Ventricular sections refresh while playing, dragging and reversing", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto("/");
  await page.waitForSelector("#loading", { state: "detached" });
  const search = page.getByRole("searchbox", { name: "Search structures" });
  await search.fill("UBERON:0002084");
  await search.press("Enter");
  await page.click("#isolate");
  await page.getByText("Section plane", { exact: true }).click();
  await page.selectOption("#plane", { label: "Transverse" });
  await page.check("#localCut");
  await page.check("#cap");
  const label = page.locator("#capf");
  await expect(label).toContainText("cm²");
  await expect(label).toContainText("Full detail");
  const original = await label.textContent();
  await page.click("#play");
  await expect
    .poll(async () => {
      const current = await label.textContent();
      return current !== original && current.includes("cm²");
    })
    .toBeTruthy();
  await page.locator("#cut").fill("54");
  await expect(label).toContainText("cm²");
  await page.click("#play");
  const paused = await label.textContent();
  const before = await page.locator("#cutPosition").textContent();
  await page.check("#reverseCut");
  await expect(label).toHaveText(paused);
  await expect(page.locator("#cutPosition")).toHaveText(before);
  await page.click("#faceCut");
  await expect(page.locator("#areaDelta")).toContainText("M − F");
  await page.waitForTimeout(300);
  await page.screenshot({ path: "release/section27.png" });
  await page.uncheck("#cap");
  await expect(page.locator("#areaDelta")).toBeHidden();
  expect(errors).toEqual([]);
});

test("Sternal manubrium crosswalk retains two source IDs and excludes the body", async ({
  page,
}) => {
  await page.goto("/");
  await page.waitForSelector("#loading", { state: "detached" });
  await page.click("#register summary");
  await page.selectOption("#regMatch", "Crosswalk candidate");
  await expect(page.locator("#regResults button")).toHaveCount(2);
  for (const id of ["FMA:7486", "UBERON:2001553"])
    await expect(page.locator("#regResults")).toContainText(id);
  const search = page.getByRole("searchbox", { name: "Search structures" });
  await search.fill("UBERON:0002205");
  await search.press("Enter");
  await expect(page.locator("h1")).toHaveText("Manubrium");
  await expect(page.locator("#panel")).toContainText(/Female 1.*Male 1/);
  await expect(page.locator("#panel")).toContainText("Proposed match");
});

test("Projected flux agrees with oblique cuts and preserves cavities", () => {
  const shell = new BoxGeometry(0.04, 0.08, 0.12);
  const inner = new BoxGeometry(0.02, 0.04, 0.06);
  const ids = inner.index.array;
  for (let i = 0; i < ids.length; i += 3)
    [ids[i], ids[i + 1]] = [ids[i + 1], ids[i]];
  const geo = mergeGeometries([shell, inner]);
  expect(projectedArea(geo, 2, 0)).toBeCloseTo(24, 5);
  geo.rotateX(0.34).rotateZ(0.21);
  const mesh = new Mesh(geo);
  for (let a = 0; a < 3; a++)
    for (const x of [-0.009, 0, 0.009]) {
      const ref = projectedArea(geo, a, x);
      expect(ref).toBeGreaterThan(0);
      expect(slice(mesh, a, x).cm2).toBeCloseTo(ref, 5);
      expect(slice(mesh, a, x, true).cm2).toBeCloseTo(ref, 5);
    }
});

test("Unfilled intersections retain true segments without inventing area", () => {
  const scene = new Scene(),
    cap = sectionCap(scene);
  const mesh = new Mesh(new BoxGeometry(0.04, 0.04, 0.04).toNonIndexed());
  const original = mesh.geometry;
  // Remove both triangles on one face of the box.
  mesh.geometry = original.clone();
  mesh.geometry.setAttribute(
    "position",
    new Float32BufferAttribute(original.attributes.position.array.slice(18), 3),
  );
  const diagnostic = { trace: true };
  expect(slice(mesh, 1, 0, false, diagnostic)).toBeNull();
  expect(diagnostic.reason).toBe("Open contour");
  expect(diagnostic.outline.ends).toBe(2);
  expect(diagnostic.outline.mm).toBeCloseTo(120, 4);
  expect(cap(mesh, 1, 0, false)).toContain("6 segments");
  const line = scene.children.find((o) => o.isLineSegments);
  expect(line.visible).toBe(true);
  expect(line.geometry.drawRange.count).toBe(12);
  expect(cap.traceBounds.min.y).toBeCloseTo(-5e-6, 10);
  expect(cap.area).toBeNull();
  expect(cap(mesh, 1, 0, false, false, false)).not.toContain("Cyan");
  expect(line.visible).toBe(false);
  expect(cap.traceBounds).toBeNull();
  mesh.scale.z = 2;
  expect(cap(mesh, 1, 0, true)).toContain("160.0 mm");
  expect(cap.traceBounds.min.y).toBeCloseTo(5e-6, 10);
  mesh.geometry = original;
  expect(cap(mesh, 1, 0, true)).toContain("32.00");
  expect(line.visible).toBe(false);
  expect(slice(mesh, 1, 0, false, diagnostic)).toBeTruthy();
  expect(diagnostic.outline).toBeUndefined();
  cap.dispose();
  expect(scene.children).toHaveLength(0);
});
