import { test, expect } from "@playwright/test";
import { Vector3 } from "three";
import { tract } from "../src/tract.js";
import { buildWall } from "../src/lumenMesh.js";

const order =
  "mouth pharynx esophagus stomach pylorus duodenum_superior duodenum_descending duodenum_horizontal duodenum_ascending jejunum ileum terminal_ileum ileocecal_valve cecum ascending_colon transverse_colon descending_colon sigmoid_colon rectum anal_canal".split(
    " ",
  );
for (const sex of ["f", "m"])
  test("Connected digestive surface " + sex, () => {
    const path = tract(sex);
    expect(path.sections.map((s) => s.name)).toEqual(order);
    const { tube, windowAt, profile } = buildWall(path);
    expect(tube.attributes.position.array.every(Number.isFinite)).toBe(true);
    // Check containment by ray crossing, including concave gastric folds.
    const vertices = tube.attributes.position,
      center = new Vector3();
    let row = 1;
    while (row < vertices.count && vertices.getZ(row) === vertices.getZ(0))
      row++;
    expect(row).toBeLessThan(vertices.count);
    let seam = 0;
    for (let i = 0; i < vertices.count; i += row) {
      const last = i + row - 1;
      seam = Math.max(
        seam,
        Math.hypot(
          vertices.getX(i) - vertices.getX(last),
          vertices.getY(i) - vertices.getY(last),
        ),
      );
      const d = -vertices.getZ(i);
      path.center(d, center);
      let inside = false;
      for (let j = i; j < last; j++) {
        const y = vertices.getY(j) - center.y,
          nextY = vertices.getY(j + 1) - center.y;
        if (y > 0 === nextY > 0) continue;
        const x = vertices.getX(j);
        if (x - (y * (vertices.getX(j + 1) - x)) / (nextY - y) > center.x)
          inside = !inside;
      }
      if (!inside) throw Error("Camera outside wall at " + d);
    }
    expect(seam).toBeLessThan(0.0001);
    let end = 0;
    for (const s of path.sections) {
      expect(s.start).toBe(end);
      expect(s.end - s.start).toBeGreaterThan(8);
      expect(path.at(s.start).name).toBe(s.name);
      const [w, h] = profile(s.start, []);
      expect(Math.min(w, h)).toBeGreaterThan(0);
      windowAt(s.start, Math.sqrt(w * h));
      expect(tube.drawRange.count).toBeGreaterThan(0);
      expect(tube.drawRange.start + tube.drawRange.count).toBeLessThanOrEqual(
        tube.index.count,
      );
      end = s.end;
    }
    expect(end).toBe(path.length);
    expect(path.at(end).name).toBe("anal_canal");
    tube.dispose();
  });

test("One canvas plays every digestive segment and reverses", async ({
  page,
}) => {
  await page.setViewportSize({ width: 960, height: 640 });
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.selectOption("#jump", "digestive_tour");
  const canvas = await page.waitForSelector(
    '#scope canvas[aria-label="Inside the digestive tract"]',
  );
  await page.evaluate(() => {
    const menu = document.querySelector("#segment");
    window.stops = [menu.value];
    new MutationObserver(() => window.stops.push(menu.value)).observe(
      document.querySelector("dialog h2"),
      { childList: true },
    );
  });
  await page.selectOption("#pace", "8");
  await page.click("#cruise");
  await expect(page.locator("#cruise")).toHaveText("Replay", {
    timeout: 65000,
  });
  expect(await page.evaluate(() => window.stops)).toEqual(order);
  await expect(page.locator("#travel")).toHaveValue("10000");
  await page.keyboard.down("s");
  await expect(page.locator("#segment")).toHaveValue("rectum");
  await page.keyboard.up("s");
  await page.click("#turn");
  await page.click("#ahead");
  expect(
    await canvas.evaluate(
      (c) =>
        c ===
        document.querySelector(
          '#scope canvas[aria-label="Inside the digestive tract"]',
        ),
    ),
  ).toBe(true);
  await page.selectOption("#segment", "stomach");
  await expect(page.locator("#wall")).toBeDisabled();
  await page.selectOption("#segment", "ileum");
  await expect(page.locator("#wall")).toBeEnabled();
});
