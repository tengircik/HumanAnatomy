import { test, expect } from "@playwright/test";
import { decode } from "../src/decode.js";
import { readFileSync } from "node:fs";
import { gzipSync, gunzipSync } from "node:zlib";
import { BufferGeometry, BufferAttribute } from "three";

for (const sex of ["f", "m"])
  test(sex + " preserves linked triangle order and normals", () => {
    const data = readFileSync("public/" + sex + "-regions.bin");
    const count = JSON.parse(
      readFileSync("src/" + sex + "-regions.json"),
    ).length;
    const { raw, normals, partitions } = decode({
      data,
      count,
      spatial: false,
    });
    expect(Buffer.compare(raw, gunzipSync(data))).toBe(0);
    expect(partitions.every((x) => x === null)).toBe(true);
    const words = new Uint32Array(raw.buffer, raw.byteOffset, raw.length / 4);
    let i = 0,
      max = 0;
    for (const normal of normals) {
      const n = words[i++] * 3,
        t = words[i++] * 3;
      const g = new BufferGeometry();
      g.setAttribute(
        "position",
        new BufferAttribute(
          new Float32Array(raw.buffer, raw.byteOffset + i * 4, n),
          3,
        ),
      );
      i += n;
      g.setIndex(new BufferAttribute(words.subarray(i, i + t), 1));
      i += t;
      g.computeVertexNormals();
      const ref = g.attributes.normal.array;
      for (let j = 0; j < n; j++)
        max = Math.max(max, Math.abs(ref[j] - normal[j]));
    }
    expect(max).toBeLessThan(1e-5);
  });

test("reject corrupt anatomy before replacing the overview", () => {
  const pack = (...values) =>
    gzipSync(Buffer.from(new Uint32Array(values).buffer));
  expect(() => decode({ data: pack(2, 1), count: 1 })).toThrow("Truncated");
  expect(() =>
    decode({ data: pack(1, 1, 0, 0, 0, 0, 0, 1), count: 1 }),
  ).toThrow("Invalid triangle");
  expect(() => decode({ data: pack(0, 0), count: 2 })).toThrow(
    "count mismatch",
  );
});

test("both specimens share two decoders through exterior upgrade", async ({
  page,
}) => {
  let workers = 0;
  page.on("worker", () => workers++);
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.click("#exterior");
  await page.waitForFunction(() =>
    ["f", "m"].every(
      (s) =>
        performance.getEntriesByName("atlas:detail:" + s + "-integumentary")
          .length,
    ),
  );
  await page.waitForFunction(() =>
    ["f", "m"].every((s) =>
      performance
        .getEntriesByName("atlas:hair:" + s + "-styled")
        .some((e) => e.detail.worker && e.detail.segments > 0),
    ),
  );
  const entries = await page.evaluate(() =>
    performance
      .getEntriesByType("measure")
      .filter((e) => e.name.startsWith("atlas:"))
      .map((e) => [
        e.name,
        e.detail.worker,
        Math.round(e.duration),
        Math.round(e.detail.installMs ?? 0),
      ]),
  );
  for (const sex of ["f", "m"])
    for (const key of [
      "overview",
      "regions",
      "arms",
      "envelope",
      "integumentary",
    ])
      expect(
        entries.find((e) => e[0] === "atlas:decode:" + sex + "-" + key)?.[1],
      ).toBe(true);
  expect(workers).toBe(2);
  console.log(JSON.stringify(entries));
});
