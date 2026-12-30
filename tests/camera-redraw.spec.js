import { test, expect } from "@playwright/test";

test("Independent cameras retain the idle buffer during drag and wheel input", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const calls = new WeakMap();
    const gl = WebGL2RenderingContext.prototype;
    const original = gl.clear;
    gl.clear = function (...args) {
      calls.set(this.canvas, (calls.get(this.canvas) ?? 0) + 1);
      return original.apply(this, args);
    };
    window.clearCounts = () =>
      ["f", "m"].map(
        (side) =>
          calls.get(document.querySelector("#" + side + " canvas")) ?? 0,
      );
  });
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.click("#sync");
  await expect(page.locator("#sync")).not.toHaveClass(/active/);
  const counts = () => page.evaluate(() => window.clearCounts());
  const idle = async () => {
    await page.waitForTimeout(350);
    let last = await counts();
    await expect
      .poll(
        async () => {
          const next = await counts();
          const same = next.every((n, i) => n === last[i]);
          last = next;
          return same;
        },
        { intervals: [250], timeout: 15000 },
      )
      .toBe(true);
    return last;
  };
  const male = page.locator("#m canvas");
  const female = page.locator("#f canvas");
  const b = await male.boundingBox();
  const x = b.x + b.width / 2,
    y = b.y + b.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 8, y);
  const before = await idle();
  const pixels = () => female.evaluate((c) => c.toDataURL());
  const still = await pixels();
  const result = await page.evaluate(
    async ({ x, y }) => {
      const canvas = document.querySelector("#m canvas");
      const times = [];
      let previous = performance.now();
      for (let i = 1; i <= 16; i++) {
        canvas.dispatchEvent(
          new PointerEvent("pointermove", {
            bubbles: true,
            pointerType: "mouse",
            pointerId: 1,
            buttons: 1,
            clientX: x + 8 + 3 * i,
            clientY: y,
          }),
        );
        await new Promise(requestAnimationFrame);
        const now = performance.now();
        times.push(now - previous);
        previous = now;
      }
      return times.slice(4).sort((a, b) => a - b);
    },
    { x, y },
  );
  await page.mouse.up();
  const after = await idle();
  console.log(
    "drag clears F/M",
    after.map((n, i) => n - before[i]),
    "median ms",
    result[6],
  );
  expect(after[1]).toBeGreaterThan(before[1]);
  expect.soft((await pixels()) === still).toBe(true);
  expect.soft(after[0]).toBe(before[0]);
  await page.mouse.wheel(0, -320);
  await expect.poll(async () => (await counts())[1]).toBeGreaterThan(after[1]);
  const zoom = await idle();
  console.log(
    "wheel clears F/M",
    zoom.map((n, i) => n - after[i]),
  );
  expect.soft(zoom[0]).toBe(after[0]);
  await page.click("#sync");
  await expect.poll(async () => (await counts())[0]).toBeGreaterThan(zoom[0]);
  expect((await pixels()) === still).toBe(false);
  await page.click("#sync");
  const paused = await idle();
  await page.click("#play");
  await expect
    .poll(async () => (await counts()).every((n, i) => n > paused[i]))
    .toBe(true);
  await expect(page.locator("#time")).not.toHaveText("00:00.0");
  await page.click("#play");
  const stopped = await idle();
  const frameRequests = await page.evaluate(async () => {
    const request = window.requestAnimationFrame;
    let n = 0;
    window.requestAnimationFrame = function (callback) {
      n++;
      return request.call(window, callback);
    };
    try {
      await new Promise((resolve) => setTimeout(resolve, 200));
      return n;
    } finally {
      window.requestAnimationFrame = request;
    }
  });
  expect(await counts()).toEqual(stopped);
  expect(frameRequests).toBe(0);
  // Receive both inputs before the next paint. Neither flight may starve.
  await page.evaluate(() => {
    for (const side of ["f", "m"]) {
      const c = document.querySelector("#" + side + " canvas");
      const b = c.getBoundingClientRect();
      c.dispatchEvent(
        new WheelEvent("wheel", {
          clientX: b.left + 5,
          clientY: b.top + 5,
          deltaY: -260,
          bubbles: true,
          cancelable: true,
        }),
      );
    }
  });
  const moved = await idle();
  expect(moved.every((n, i) => n > stopped[i] + 2)).toBe(true);
});
