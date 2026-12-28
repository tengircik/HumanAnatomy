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
  await page.click("#register summary");
  await page.fill("#regQuery", "shared geometry");
  await page.locator("#regCount").filter({ hasText: "602 results" }).waitFor();
  await page.fill("#regQuery", "FMA:58302");
  await page.locator("#regResults button").first().click();
  await page.click("[data-mode=both]");
  await page.locator("#panel").filter({ hasText: "Shared geometry" }).waitFor();
  await page.selectOption("#jump", "liver_segments");
  if ((await page.locator("#hepaticLegend button").count()) !== 10)
    throw Error("Incomplete hepatic surface set");
  await page.selectOption("#partSelect", "II");
  await page
    .locator(".sourceWarning")
    .filter({ hasText: "lateral parent" })
    .waitFor();
  await page.selectOption("#jump", "knee_L");
  if ((await page.locator("#partSelect option").count()) !== 27)
    throw Error("Incomplete knee list");
  await page.selectOption("#jump", "renal_pyramid_L");
  await page.locator("#renalStats").filter({ hasText: "11 / 11" }).waitFor();
  await page.selectOption("#jump", "knee_R");
  await page.getByText("Section plane", { exact: true }).click();
  await page.selectOption("#plane", { label: "Transverse" });
  await page.check("#localCut");
  await page.check("#cap");
  await page
    .locator("#capf")
    .filter({ hasText: "joined" })
    .waitFor({ timeout: 20000 });
  await page.selectOption("#jump", "heart");
  await page.selectOption("#plane", { label: "Transverse" });
  for (const id of ["#capf", "#capm"])
    await page
      .locator(id)
      .filter({ hasText: /Union [0-9]/ })
      .waitFor({ timeout: 20000 });
  await page.click("#cutReport summary");
  await page.locator("#cutRows").filter({ hasText: "cm²" }).waitFor();
  const traces = page.locator("#cutRows").filter({ hasText: "Cyan trace" });
  await traces.waitFor();
  await page.uncheck("#cutTraces");
  await traces.waitFor({ state: "hidden" });
  await page.check("#cutTraces");
  await traces.waitFor();
  console.log("Desktop heart section traces verified");
  await page.click("#cutReport summary");
  await page.uncheck("#cap");
  await page.uncheck("#localCut");
  await page.selectOption("#plane", { label: "Off" });
  await page.getByText("Section plane", { exact: true }).click();
  await page.selectOption("#jump", "parathyroid_glands");
  await page.click("#modelField");
  if ((await page.inputValue("#fields")) !== "parathyroidChief")
    throw Error("Incorrect parathyroid field");
  const imageReady = page.locator("dialog output").filter({ hasText: "1.0×" });
  await imageReady.waitFor({ timeout: 8000 });
  await page.selectOption("#fields", "parathyroidOxyphil");
  await imageReady.waitFor({ timeout: 8000 });
  await page.click("dialog .close");
  await page.locator("#search input").fill("thyroid gland");
  await page.locator("#hits button").first().click();
  await page.click("#modelField");
  await page
    .locator("dialog output")
    .filter({ hasText: "1.0×" })
    .waitFor({ timeout: 8000 });
  await page.selectOption("#fields", "cone");
  await page
    .locator("dialog output")
    .filter({ hasText: "1.0×" })
    .waitFor({ timeout: 8000 });
  await page.click("dialog .close");
  await page.locator("#micro").click();
  await page.getByText("1.0×", { exact: true }).waitFor({ timeout: 10000 });
  await page.click("#cell");
  await page.getByText("1.0×", { exact: true }).waitFor({ timeout: 10000 });
  await page.click("dialog .close");
  await page.selectOption("#jump", "cardiorespiratory");
  await page.locator("#pump input").fill("1.6");
  await page.locator("#airFlow").filter({ hasText: "500 mL" }).waitFor();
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
  await page.click("dialog .close");
  await page.selectOption("#jump", "Allen_brain");
  await page.locator("#f canvas").hover();
  await page.mouse.wheel(0, -2900);
  await page
    .locator("#f .scale")
    .filter({ hasText: "H01 trace" })
    .waitFor({ timeout: 12000 });
  await page.click("#cellView");
  await page
    .locator("#f .scale")
    .filter({ hasText: "Cell · Cortical neuron" })
    .waitFor({ timeout: 5000 });
  await page.locator("#search input").fill("pancreas");
  await page.locator("#search input").press("Enter");
  await page.click("#cellAtlas summary");
  await page
    .getByLabel("ASCT+B cell record")
    .selectOption({ label: "Beta cell · CL:0000169" });
  await page
    .locator("#cellAtlas p")
    .filter({ hasText: "Insulin" })
    .waitFor({ timeout: 5000 });
  await page.selectOption("#modelType", "beta");
  await page
    .locator("#f .scale")
    .filter({ hasText: "Cell · Pancreatic beta" })
    .waitFor({ timeout: 8000 });
  await page.selectOption("#modelType", "delta");
  await page
    .locator("#f .scale")
    .filter({ hasText: "Cell · Pancreatic delta" })
    .waitFor();
  await page.click("#modelField");
  await page.locator("dialog output").filter({ hasText: "1.0×" }).waitFor();
  if ((await page.locator("#fields").inputValue()) !== "delta")
    throw Error("Missing delta microscopy");
  await page.click("dialog .close");
  await page.selectOption("#jump", "breathing");
  await page.locator("#breath").fill("1.6");
  await page
    .locator("#phase")
    .filter({ hasText: "Inhaled" })
    .waitFor({ timeout: 8000 });
  await page.selectOption("#jump", "respiratory_motion");
  await page.selectOption("#jump", "diaphragm");
  await page
    .locator("h1")
    .filter({ hasText: "Diaphragm" })
    .waitFor({ timeout: 8000 });
  await page.locator("#breath").fill("0");
  await page.selectOption("#jump", "passages");
  await page.selectOption("#jump", "abdominal_motion");
  await page.locator("#breath").fill("1.6");
  await page
    .locator("#phase")
    .filter({ hasText: "Inhaled" })
    .waitFor({ timeout: 8000 });
  await page.selectOption("#jump", "foregut");
  await page
    .getByRole("heading", { name: "Stomach", exact: true })
    .waitFor({ timeout: 8000 });
  await page.locator("#surfaceOpacity").fill("30");
  await page.click("#clearFades");
  await page.selectOption("#modelType", "chief");
  await page.click("#cellView");
  await page
    .locator("#f .scale")
    .filter({ hasText: "Gastric chief" })
    .waitFor({ timeout: 8000 });
  await page.selectOption("#jump", "rectum");
  await page
    .getByRole("heading", { name: "Rectum", exact: true })
    .waitFor({ timeout: 5000 });
  await page.selectOption("#jump", "digestive_tour");
  await page
    .locator('#scope canvas[aria-label="Inside the digestive tract"]')
    .waitFor();
  await page.click("#meal");
  const pancreatic = page
    .locator("#enzymeList summary")
    .filter({ hasText: "Pancreatic lipase + colipase" });
  await pancreatic.click();
  await page.selectOption("#lipidRef", "5");
  await page
    .locator("#lipolysisStudy")
    .filter({ hasText: "259.5 µmol/mg" })
    .waitFor();
  await page.selectOption("#lipidRef", "0");
  await pancreatic.click();
  await page.click("#brushToggle");
  await page.click("#amylaseToggle");
  await page
    .locator("#amylaseStudy output")
    .filter({ hasText: "1.43 Å" })
    .waitFor({ timeout: 5000 });
  await page.click("#waterAttack");
  await page.selectOption("#bondScan select", "8");
  await page.locator("#bondScan input").fill("12");
  await page
    .locator("#trypsinDetails strong")
    .filter({ hasText: "Tetrahedral" })
    .waitFor({ timeout: 5000 });
  await page.click("#trypsinReference");
  await page.selectOption("#bondScan select", "9");
  await page.getByRole("button", { name: "Form C21–O66" }).click();
  await page.locator("#bondScan input").fill("12");
  await page
    .locator("#trypsinDetails strong")
    .filter({ hasText: "His57 holds H67" })
    .waitFor();
  await page.locator("#bondScan input").press("End");
  await page.locator("#bondReadout").filter({ hasText: "2.89 Å" }).waitFor();
  await page.locator("#trackedBond").filter({ hasText: "1.361 Å" }).waitFor();
  console.log("Elastase ester cleavage ready");
  await page.selectOption("#bondScan select", "10");
  await page.locator("#bondScan input").press("End");
  await page
    .locator("#trypsinDetails")
    .filter({ hasText: "moves toward Ala16" })
    .waitFor();
  await page.click("#cycleMode");
  await page.click("#forceStudy summary");
  await page.locator("#bondScan input").press("End");
  await page
    .locator("#trypsinDetails")
    .filter({ hasText: "H74 moves toward Ser195" })
    .waitFor();
  await page
    .locator("#forceStudy output")
    .filter({ hasText: "F(H74)" })
    .waitFor();
  await page.selectOption("#bondScan select", "12");
  await page
    .locator("#trypsinDetails")
    .filter({ hasText: "restored from 1TRN" })
    .waitFor();
  await page.click("#cycleMode");
  await page.locator("#bondScan input").press("End");
  await page
    .locator("#trypsinDetails")
    .filter({ hasText: "moves toward Ser200" })
    .waitFor();
  await page.selectOption("#bondScan select", "7");
  await page.locator("#bondScan input").press("End");
  await page
    .locator("#bondReadout")
    .filter({ hasText: "0.96" })
    .waitFor({ timeout: 5000 });
  await page.click("#reactionToggle");
  await page.click("#amylaseToggle");
  await page.locator("#molecules canvas").waitFor({ timeout: 5000 });
  await page.getByText("ntSI", { exact: true }).click();
  await page
    .locator(".crystal")
    .filter({ hasText: "3LPP" })
    .waitFor({ timeout: 5000 });
  await page.getByText("Binding site", { exact: true }).click();
  await page
    .locator("#contactPanel span")
    .filter({ hasText: "6 water" })
    .waitFor({ timeout: 5000 });
  await page.click("#siteChemistry");
  await page.click("#chargeMap");
  await page.locator("#chargeView tbody tr").first().waitFor({ timeout: 5000 });
  await page.click("#chargeMap");
  await page
    .locator("#scanNote")
    .filter({ hasText: "two capped Asp" })
    .waitFor({ timeout: 5000 });
  await page.click("#shellView");
  await page
    .locator("#pocketDistance")
    .filter({ hasText: "Max gradient" })
    .waitFor({ timeout: 5000 });
  await page.selectOption("#bondScan select", "2");
  await page
    .locator("#bondReadout")
    .filter({ hasText: "Break C2–O4" })
    .waitFor();
  await page.click("#reactionToggle");
  await page.click("#mdStep");
  await page
    .locator("#mdInfo")
    .filter({ hasText: "0.01 ps" })
    .waitFor({ timeout: 5000 });
  await page.click("#enzymeToggle");
  await page.selectOption("#recipe", "salmon");
  await page
    .locator("#salmonProtein output")
    .nth(3)
    .filter({ hasText: "%" })
    .waitFor();
  await page.selectOption("#recipe", "pasta");
  await page
    .locator("#pastaProtein output")
    .filter({ hasText: "cumulative" })
    .waitFor({ timeout: 5000 });
  await page.waitForFunction(() =>
    document
      .querySelector("#oralProducts output")
      ?.textContent.includes("Cooked spaghetti"),
  );
  await page.selectOption("#recipe", "full");
  await page.selectOption("#sucroseShare", "25");
  await page.waitForFunction(() =>
    document
      .querySelector("#sucraseStudy output")
      ?.textContent.includes("13.51 mmol"),
  );
  console.log("Timed chewing and sucrose comparator ready");
  await page
    .locator("#eggPancreas output")
    .filter({ hasText: "tracers in range" })
    .waitFor({ timeout: 5000 });
  await page
    .locator("#eggStudy output")
    .filter({ hasText: "peptide bonds cleaved" })
    .waitFor({ timeout: 5000 });
  await page
    .locator("#foodSummary")
    .filter({ hasText: "94.1" })
    .waitFor({ timeout: 5000 });
  await page.click("#eggResponse summary");
  await page
    .locator("#eggResponse tbody")
    .filter({ hasText: "0.0820" })
    .waitFor();
  await page.click("#breadGastric summary");
  await page.locator("#breadGastric select").selectOption({ index: 2 });
  await page.getByLabel("Baguette assay minutes").fill("30");
  await page.locator("#breadProbe").filter({ hasText: "pH 4.0" }).waitFor();
  await page.click("#breadGastric summary");
  await page.click("#starchAssay summary");
  await page
    .locator("#starchMealContext")
    .filter({ hasText: "Gastric assay fit" })
    .waitFor();
  await page.getByLabel("Starch assay minutes").fill("240");
  await page
    .locator("#starchAssay tbody")
    .filter({ hasText: "88.2%" })
    .waitFor();
  await page.click("#starchAssay summary");
  await page.selectOption("#recipe", "rice");
  await page
    .locator("#riceProtein tbody")
    .filter({ hasText: "49.49" })
    .waitFor({ timeout: 5000 });
  await page.locator("#riceCooking summary").click();
  await page.selectOption("#riceCookingSample", "4");
  await page.locator("#riceCookingDiscrepancy").waitFor();
  await page.selectOption("#riceCookingSample", "9");
  await page
    .locator("#riceCookingEnds")
    .filter({ hasText: "~63.0%" })
    .waitFor();
  await page.locator("#riceCooking summary").click();
  await page.locator("#portion").press("End");
  await page
    .locator("#portionLabel")
    .filter({ hasText: "500 g" })
    .waitFor({ timeout: 5000 });
  await page.selectOption("#recipe", "mixed");
  await page.locator("#physClock").waitFor({ timeout: 5000 });
  await page.click("#realTime");
  await page
    .locator('#realTime[aria-pressed="true"]')
    .waitFor({ timeout: 5000 });
  await page.click("#realTime");
  await page.click("#flowVectors");
  await page.locator('#flowVectors[aria-pressed="true"]').waitFor();
  await page.click("#digestion");
  await page.selectOption("#nutrient", "2");
  await page.getByText("Absorbed · Lymph via lacteals").waitFor();
  await page.click("#nutrientTransport summary");
  await page
    .locator("#transportRoute")
    .filter({ hasText: "thoracic duct" })
    .waitFor();
  await page.click("#digestion");
  await page.locator("#gutTime").press("End");
  await page
    .locator("#gutPhase")
    .filter({ hasText: "Intestinal transit" })
    .waitFor({ timeout: 5000 });
  await page.click("#swallow");
  await page.click("#freeze");
  await page.click("#waves");
  await page.click("#gutReset");
  for (const name of ["stomach", "anal_canal"]) {
    await page.selectOption("#segment", name);
    await page
      .locator("dialog h2")
      .filter({ hasText: name.replace("_", " ") })
      .waitFor({ timeout: 5000 });
  }
  await page.click("dialog .close");
  await page.selectOption("#jump", "small_intestine");
  await page.click("#enterLumen");
  await page.selectOption("#segment", "ileum");
  await page.click("#wall");
  await page.click("#cell");
  await page
    .getByRole("heading", { name: "Enterocyte", exact: true })
    .waitFor({ timeout: 5000 });
  await page.click("#resume");
  await page.click("dialog .close");
  await page.selectOption("#jump", "surface_left_hand");
  await page.locator("#density").press("End");
  await page.getByText("150%", { exact: true }).waitFor({ timeout: 5000 });
  if ((await page.locator("#hint").textContent()).includes("unavailable"))
    throw Error("Detailed geometry failed");
  console.log(
    "Desktop atlas, microscopy, limbs, pelvic study, hair and skin ready",
  );
} finally {
  await app.close();
}
