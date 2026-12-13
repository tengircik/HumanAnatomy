import { test, expect } from "@playwright/test";
test("linked drag and wheel preserve the transparent canvas", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  const c = page.locator("#m canvas");
  const b = await c.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  const sample = async (gesture) =>
    page.evaluate(async (gesture) => {
      const views = [...document.querySelectorAll(".view canvas")];
      const read = (c) => {
        const gl = c.getContext("webgl2");
        const pixel = new Uint8Array(4);
        gl.readPixels(
          4,
          gl.drawingBufferHeight - 4,
          1,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          pixel,
        );
        return pixel[3];
      };
      const c = document.querySelector("#m canvas"),
        b = c.getBoundingClientRect();
      const args = {
        clientX: b.left + b.width * 0.5 + 37,
        clientY: b.top + b.height * 0.5,
        bubbles: true,
        cancelable: true,
      };
      c.dispatchEvent(
        gesture === "wheel"
          ? new WheelEvent("wheel", { ...args, deltaY: -190 })
          : new PointerEvent("pointermove", {
              ...args,
              pointerType: "mouse",
              pointerId: 1,
              buttons: 1,
            }),
      );
      const frames = [];
      for (let i = 0; i < 4; i++) {
        await new Promise(requestAnimationFrame);
        frames.push(views.map(read));
      }
      return frames;
    }, gesture);
  const drag = await sample("drag");
  await page.mouse.up();
  await page.waitForTimeout(400);
  const wheel = await sample("wheel");
  console.log({ drag, wheel });
  for (const frame of [...drag, ...wheel]) expect(frame).toEqual([0, 0]);
});
