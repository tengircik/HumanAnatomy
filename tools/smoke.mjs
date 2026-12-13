import { _electron as electron } from "playwright";
const app = await electron.launch(
  process.argv[2]
    ? { executablePath: process.argv[2], args: ["--smoke"] }
    : { args: [".", "--smoke"] },
);
try {
  const page = await app.firstWindow();
  page.on("console", (e) => {
    if (e.type() === "error") console.log(e.text());
  });
  await page.locator("#focus").waitFor({ timeout: 30000 });
  await page.locator("#search input").fill("thyroid gland");
  await page.locator("#hits button").first().click();
  await page.locator("#micro").click();
  await page.getByText("1.0×", { exact: true }).waitFor({ timeout: 10000 });
  await page.click("#cell");
  await page.getByText("1.0×", { exact: true }).waitFor({ timeout: 10000 });
  await page.click("dialog .close");
  await page.selectOption("#jump", "right_foot");
  await page
    .getByRole("heading", { name: "Right foot", exact: true })
    .waitFor({ timeout: 5000 });
  await page.click("#exterior");
  await page.click("#hairSection");
  await page.getByText("1.0×", { exact: true }).waitFor({ timeout: 10000 });
  await page.click("dialog .close");
  await page.selectOption("#jump", "left_lower_limb_nerves");
  await page.click("#micro");
  await page.getByText("1.0×", { exact: true }).waitFor({ timeout: 10000 });
  console.log("Desktop atlas, microscopy, foot, skin and nerve studies ready");
} finally {
  await app.close();
}
