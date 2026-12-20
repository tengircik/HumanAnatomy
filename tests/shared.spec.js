import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { sharedSurfaces, spread } from "../tools/shared-surfaces.mjs";
import pairs from "../src/sharedSurfaces.json" with { type: "json" };
import { register } from "../src/register.js";
function views() {
  return ["f", "m"].map((sex) => ({
    sex,
    meshes: JSON.parse(readFileSync("public/" + sex + ".json")).map((d) => ({
      userData: { ...d, sex },
    })),
  }));
}
const rows = (v) =>
  register(
    v,
    (d) => d.path[0],
    (s) => s,
  );
test("Unique full-resolution topology and translation agree for all marked copies", () => {
  expect(sharedSurfaces()).toEqual(pairs);
  expect(pairs).toHaveLength(301);
  expect(spread([0, 0, 0, 1, 1, 1], [1, 1, 1, 2, 2, 2.01])).toBeGreaterThan(
    0.009,
  );
  const inventory = rows(views());
  expect(inventory.filter((r) => r.sharedSpreadNm !== "")).toHaveLength(602);
  expect(
    inventory.filter(
      (r) => r.group === "Yao_lymph_node" && r.sharedSpreadNm !== "",
    ),
  ).toHaveLength(0);
});
test("Lung lobes and pelvic bones retain side, source term and subdivision", () => {
  const v = views(),
    r = rows(v),
    male = r.filter((x) => x.body === "Male");
  const matches = r.filter((x) => x.body === "Female" && x.subdivision);
  expect(matches).toHaveLength(11);
  for (const a of matches) {
    const b = male[a.otherIndex - 1];
    for (const key of ["surface", "subdivision", "ontologyId", "laterality"])
      expect(a[key]).toBe(b[key]);
    expect(b.otherIndex).toBe(a.index);
  }
  expect(
    male.filter(
      (r) =>
        ["pubis", "ischium"].includes(r.subdivision) && r.match === "Unmatched",
    ),
  ).toHaveLength(8);
  const legacy = JSON.parse(readFileSync("src/pelvis.json"));
  v[0].meshes.push(...legacy.map((d) => ({ userData: { ...d, sex: "f" } })));
  const assembled = rows(v);
  const pelvic = assembled.filter((r) => r.group === "pelvis" && r.subdivision);
  expect(pelvic).toHaveLength(24);
  for (const r of pelvic) {
    const partner = pelvic.find(
      (a) => a.body !== r.body && a.index === r.otherIndex,
    );
    expect(partner?.surface).toBe(r.surface);
  }
  const i = matches[0].index - 1;
  v[0].meshes.push(v[0].meshes[i]);
  expect(rows(v)[i].match).toBe("Ambiguous");
  v[0].meshes.pop();
  v[0].meshes[i].userData.path = ["lungs", "unknown", "hilum_L"];
  expect(rows(v)[i].otherIndex).toBe("");
});
test("Shared retina suppresses spurious differences in the inspector and cut plane", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.click("#register summary");
  console.log(await page.locator("#registerStats").textContent());
  await page.fill("#regQuery", "shared geometry");
  await expect(page.locator("#regCount")).toContainText("602 results");
  await page.fill("#regQuery", "FMA:58302");
  await expect(page.locator("#regResults button")).toHaveCount(2);
  await expect(page.locator("#regResults button").first()).toContainText(
    "Shared geometry",
  );
  await page.locator("#regResults button").first().click();
  await page.click("[data-mode=both]");
  await expect(page.locator("#panel")).toContainText("Shared geometry");
  await expect(page.locator("#panel")).not.toContainText("Male − female");
  await page.getByText("Section plane", { exact: true }).click();
  await page.selectOption("#plane", { label: "Transverse" });
  await page.check("#localCut");
  await page.check("#cap");
  await expect(page.locator("#capf")).toContainText("Full detail", {
    timeout: 15000,
  });
  await expect(page.locator("#capm")).toContainText("Full detail", {
    timeout: 15000,
  });
  await expect(page.locator("#areaDelta")).toBeHidden();
});
