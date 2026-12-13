import { test } from "@playwright/test";
test("compare drag benchmark", async ({ page }) => {
  await page.goto("/");
  await page.locator("#focus").waitFor();
  await page.waitForTimeout(500);
  for (const mode of ["atlas", "exterior"]) {
    if (mode === "exterior") {
      await page.click("#exterior");
      await page.waitForTimeout(2300);
    }
    const b = await page.locator("#m canvas").boundingBox();
    const x = b.x + b.width * 0.5,
      y = b.y + b.height * 0.5;
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let i = 0; i < 5; i++) await page.mouse.move(x + i * 3, y);
    const ms = await page.evaluate(async () => {
      const c = document.querySelector("#m canvas");
      const r = c.getBoundingClientRect();
      const times = [];
      let last = performance.now();
      for (let i = 0; i < 24; i++) {
        c.dispatchEvent(
          new PointerEvent("pointermove", {
            bubbles: true,
            pointerId: 1,
            pointerType: "mouse",
            buttons: 1,
            clientX: r.left + r.width * 0.5 + 12 + Math.sin(i * 0.26) * 66,
            clientY: r.top + r.height * 0.5,
          }),
        );
        await new Promise(requestAnimationFrame);
        const now = performance.now();
        times.push(now - last);
        last = now;
      }
      return times.slice(4).sort((a, b) => a - b);
    });
    await page.mouse.up();
    console.log(
      mode,
      "frame ms median / p95",
      ms[10].toFixed(1),
      ms[18].toFixed(1),
    );
  }
});
