import { sucrase } from "../src/sucrase.js";
import {
  riceStudy,
  riceFits,
  riceMinutes,
  riceDigestibility,
} from "../src/riceProtein.js";
import {
  pastaProteinSource,
  proteinDH,
  gastricAxis,
  intestinalAxis,
} from "../src/pastaProtein.js";
import { eggSource, eggFits, eggDegree } from "../src/egg.js";
import { writeFileSync } from "node:fs";
import { assays, lipases } from "../src/assays.js";
import { recipes, mealProfile } from "../src/food.js";
import { referenceMeals } from "../src/physiology.js";
import { domains } from "../src/brush.js";
import { pastaFits, matrixFit } from "../src/matrix.js";
const enzymes = [
  ...assays,
  ...domains.map((d) => [
    2,
    d.name + " · N-terminal",
    "Maltose and isomaltose",
    null,
    null,
    "https://doi.org/10.1074/jbc.M109.078980",
  ]),
  ...lipases.map((l, i) => [
    6 + i,
    l.label,
    "Test-meal triglycerides",
    null,
    null,
    "https://pubmed.ncbi.nlm.nih.gov/11040182/",
  ]),
  [
    4,
    "Trypsin-2 · PRSS2",
    "α-Lactalbumin and β-casein",
    null,
    null,
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC5920921/",
  ],
];
const rows = [
  [
    "Scenario",
    "Enzyme",
    "Meal evidence",
    "Phase k per minute",
    "Limiting fraction",
    "Phase reference",
    "Separate assay substrate",
    "Assay source",
    "Meal evidence scope",
    "Measurement or assumption",
    "Shared phase parameter ID",
  ],
];
for (const [key, [name]] of Object.entries({ ...recipes, ...referenceMeals })) {
  for (const [i, prep] of (key === "pasta" ? pastaFits : [null]).entries()) {
    const food = mealProfile(key, 200, i);
    const scenario = name + (prep ? " · " + prep.name : "");
    rows.push([
      scenario,
      "Sucrase-isomaltase · sucrose",
      food.study ? "Optional jam proxy" : "No modeled substrate",
      "",
      "",
      "",
      "Sucrose · 0–100 mM · pH 6 · 37 °C",
      sucrase.source,
      food.study ? "Isolated substrate" : "Absent pool",
      food.study
        ? "Unknown jam composition. User-selected sucrose share. Km " +
          sucrase.km +
          " mM and kcat " +
          sucrase.turnover +
          " per second. Assumed enzyme amount"
        : "No modeled sucrose",
      "",
    ]);
    for (const [id, enzyme, substrate, , , url] of enzymes) {
      const fit = matrixFit(food, id);
      let status = "No food-specific fit",
        ref = fit?.url,
        apply = !!fit;
      if (enzyme === "Enteropeptidase") {
        status = "Activation only";
        apply = false;
        ref = "";
      } else if (!food.mass[Math.floor(id / 3)])
        status = "No modeled substrate";
      else if (id >= 6) {
        status = "Transferred test-meal activity";
        ref = url;
      } else if (id === 2) {
        status = "Disaccharide assay applied to modeled pools";
        ref = url;
      } else if (key === "rice" && id === 3) {
        status = "Apparent gastric digestibility · three cooking comparators";
        ref = riceStudy;
        apply = false;
      } else if (key === "pasta" && id === 3) {
        status = "Shared durum pasta protein DH · porcine pepsin comparator";
        ref = pastaProteinSource;
        apply = false;
      } else if (food.study && id === 3) {
        status = "Egg white bond hydrolysis · porcine pepsin comparator";
        ref = eggSource;
      } else if (key === "chicken" && [3, 4].includes(id)) {
        status = "Separate peptide bond assay at phase level";
        ref = "https://pmc.ncbi.nlm.nih.gov/articles/PMC13185868/";
      } else if (fit)
        status =
          id === 0
            ? key === "rice"
              ? "Ground rice oral assay · single 2 min endpoint"
              : "Timed chewing endpoint · transferred starch component"
            : id === 1 && key === "pasta"
              ? "Porcine enzyme fit on pasta"
              : id === 1 && food.study
                ? "Transferred white bread phase fit"
                : "Combined phase fit only";
      // An enzyme row may point to an entire digestive phase. Keep its
      // parameter identity stable across preparations, portions and isoforms.
      let scope,
        endpoint,
        parameter = "";
      if (enzyme === "Enteropeptidase") {
        scope = "Activation";
        endpoint = "No food conversion measured";
      } else if (!food.mass[Math.floor(id / 3)]) {
        scope = "Absent pool";
        endpoint = "No modeled substrate";
      } else if (id >= 6) {
        scope = "Transferred activity";
        endpoint = "Test meal fatty acid release per enzyme mass";
      } else if (id === 2) {
        scope = "Isolated substrate";
        endpoint = "Disaccharide turnover on estimated pools";
      } else if (fit) {
        if (id === 0) {
          scope = key === "rice" ? "Single endpoint" : "Timed chewing study";
          endpoint =
            key === "rice"
              ? "Ground rice starch conversion at 2 min extrapolated to 15 s"
              : fit.name +
                " · " +
                fit.seconds +
                " s. Total products including long glucans. Short share " +
                (100 * fit.shortShare).toFixed(3) +
                "%";
          parameter = food.study ? "bread-oral" : key + "-oral";
        } else if (id === 1 && key === "pasta") {
          scope = "Animal enzyme";
          endpoint = "Pasta starch hydrolysis without added oil";
          parameter = "pasta-starch-" + i;
        } else if (id === 1 && food.study) {
          scope = "Transferred matrix";
          endpoint = "White bread starch hydrolysis";
          parameter = "bread-starch";
        } else if (key === "rice" && id === 1) {
          scope = "Enzyme mixture";
          endpoint = "Cooked rice starch conversion with amyloglucosidase";
          parameter = "rice-starch";
        } else if (key === "salmon") {
          scope = "Digestive juice";
          endpoint =
            "Intact myofibrillar protein remaining in human " +
            (id === 3 ? "gastric" : "duodenal") +
            " juice";
          parameter = id === 3 ? "salmon-gastric" : "salmon-duodenal";
        } else throw Error("Unclassified phase fit: " + key + "/" + enzyme);
      } else if (key === "chicken" && id === 4) {
        scope = "Enzyme mixture";
        endpoint =
          "Peptide bond cleavage by trypsin and alpha-chymotrypsin combined. No isoform attribution";
      } else if (key === "chicken" && id === 3) {
        scope = "Phase comparator";
        endpoint = "Gastric peptide bond cleavage at 60 min";
      } else if (id === 3 && key === "rice") {
        scope = "Phase comparator";
        endpoint = "Apparent gastric protein digestibility";
      } else if (id === 3 && (key === "pasta" || food.study)) {
        scope = "Animal comparator";
        endpoint =
          (food.study ? "Egg white" : "Durum pasta") +
          " peptide bond hydrolysis with porcine pepsin";
      } else {
        scope = "Missing";
        endpoint = "No food-specific rate";
      }
      if (apply !== Boolean(parameter))
        throw Error("Phase ID mismatch: " + key);
      rows.push([
        scenario,
        enzyme,
        status,
        apply ? fit.k : "",
        apply ? fit.limit : "",
        ref || "",
        substrate,
        url,
        scope,
        endpoint,
        parameter,
      ]);
    }
  }
}
writeFileSync(
  new URL("../docs/calibration.csv", import.meta.url),
  rows
    .map((r) => r.map((x) => JSON.stringify(String(x))).join(","))
    .join("\n") + "\n",
);
console.log(rows.length - 1, "enzyme and scenario pairs");

// The fitted curve and experimental inputs stay distinct in the export.
const minutes = [0, 5, 15, 30, 60, 90, 120, 180];
const eggTable = [
  [
    "Protein g/L",
    "Porcine pepsin g/L",
    "pH",
    "Temperature C",
    "a per min",
    "b",
    ...minutes.map((m) => "Computed DH percent " + m + " min"),
    "Equation 20 and Table 1",
  ],
];
for (const fit of eggFits) {
  const [s, e, a, b] = fit;
  eggTable.push([
    s,
    e,
    2,
    35,
    a,
    b,
    ...minutes.map((t) => eggDegree(fit, t).toFixed(5)),
    eggSource,
  ]);
}
writeFileSync(
  new URL("../docs/egg-assays.csv", import.meta.url),
  eggTable.map((r) => r.join(",")).join("\n") + "\n",
);

writeFileSync(
  new URL("../docs/pasta-protein.csv", import.meta.url),
  [
    "Porcine pepsin min,Pancreatin min,Cumulative DH percent,Source",
    ...proteinDH.flatMap((row, i) =>
      row.map((n, j) =>
        [gastricAxis[i], intestinalAxis[j], n, pastaProteinSource].join(","),
      ),
    ),
  ].join("\n") + "\n",
);

writeFileSync(
  new URL("../docs/rice-protein.csv", import.meta.url),
  [
    "Regime,Exposure min,Measured digestibility percent,Apparent k per minute,First-order estimate percent,Linear estimate percent,Source",
    ...riceFits.flatMap((f) =>
      [0, 15, 30, 60, 90, 120].map((t) =>
        [
          f.name,
          t,
          t === riceMinutes ? f.percent : "",
          f.k,
          riceDigestibility(f, t).toFixed(4),
          ((f.percent * t) / riceMinutes).toFixed(4),
          riceStudy,
        ].join(","),
      ),
    ),
  ].join("\n") + "\n",
);
