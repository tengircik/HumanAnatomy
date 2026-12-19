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
  ],
];
for (const [key, [name]] of Object.entries({ ...recipes, ...referenceMeals })) {
  for (const [i, prep] of (key === "pasta" ? pastaFits : [null]).entries()) {
    const food = mealProfile(key, 200, i);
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
              : "Oral endpoint with assumed duration"
            : id === 1 && key === "pasta"
              ? "Porcine enzyme fit on pasta"
              : id === 1 && food.study
                ? "Transferred white bread phase fit"
                : "Combined phase fit only";
      rows.push([
        name + (prep ? " · " + prep.name : ""),
        enzyme,
        status,
        apply ? fit.k : "",
        apply ? fit.limit : "",
        ref || "",
        substrate,
        url,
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
