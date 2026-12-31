import { eggMinutes, trypsinEgg, eggSignal } from "../src/eggResponse.js";
import {
  pancreaticWindows,
  pancreasAssay,
  lipidSource,
} from "../src/lipolysis.js";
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
import { eggSource, eggFits, eggDegree, eggRate } from "../src/egg.js";
import { writeFileSync } from "node:fs";
import {
  assayExposure,
  gastricStarchFits,
  gastricStarchFit,
  gastricShortFraction,
} from "../src/gastricStarch.js";
import { mouthfuls, oralProducts } from "../src/mastication.js";
import {
  fitIntestinalStarch,
  intestinalStarchFits,
  intestinalCheck,
  gastricAssayEnd,
  starchAssays,
  starchAssaySource,
} from "../src/starchAssay.js";
import {
  breadGastric,
  breadAssayPH,
  breadGastricSource,
} from "../src/breadGastric.js";
import {
  phaseMinutes,
  riceCooking,
  riceCookingSource,
} from "../src/riceCooking.js";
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
    "Transferred gastric short-product fit",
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
        status =
          "Apparent gastric digestibility · Bao endpoints and Liu cooking comparators";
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
        endpoint =
          id === 6
            ? "Test meal gastric activity per enzyme mass"
            : "Test meal initial activity or 15 min juice mean. See lipolysis.csv";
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
        id === 0 && gastricStarchFit(food) ? starchAssaySource : "",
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
    "Series",
    ...minutes.map((m) => "Capped model rate pp/min at " + m + " min"),
    "Equation 20 and Table 1",
  ],
];
for (const fit of eggFits) {
  const [s, e, a, b, temperature, series] = fit;
  eggTable.push([
    s,
    e,
    2,
    temperature,
    a,
    b,
    ...minutes.map((t) => eggDegree(fit, t).toFixed(5)),
    series,
    ...minutes.map((t) => eggRate(fit, t).toFixed(7)),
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

const lipidTable = [
  "Test meal,Preparation,Assay start min,Assay end min,Activity umol FFA per min per mg HPL,Cumulative umol FFA per mg HPL since min 30,Acyl hydrolysis percent,Reported spread percentage points,Evidence,Source",
];
for (const [i, { pure, juice, mean }] of pancreaticWindows.entries()) {
  const meal = i ? "Liquid" : "Solid";
  for (let j = 0; j < 3; j++) {
    const { rates, released } = pancreasAssay(i, 5 * (j + 1));
    lipidTable.push(
      [
        meal,
        "Juice",
        30 + 5 * j,
        35 + 5 * j,
        rates[j].toFixed(1),
        released.toFixed(1),
        "",
        "",
        j === 2
          ? "Derived final bin and integral"
          : i
            ? "Reported rate and derived integral"
            : "Stable 10 min rate split into bins and integrated",
        lipidSource,
      ].join(","),
    );
  }
  lipidTable.push(
    [
      meal,
      "Juice",
      30,
      45,
      mean,
      "",
      "",
      "",
      "Reported 15 min mean",
      lipidSource,
    ].join(","),
  );
  for (const [name, pair] of [
    ["Purified", pure],
    ["Juice", juice],
  ])
    lipidTable.push(
      [
        meal,
        name,
        0,
        90,
        "",
        "",
        ...pair,
        "Reported two-phase endpoint",
        lipidSource,
      ].join(","),
    );
}
writeFileSync(
  new URL("../docs/lipolysis.csv", import.meta.url),
  lipidTable.join("\n") + "\n",
);

writeFileSync(
  new URL("../docs/gastric-starch-fit.csv", import.meta.url),
  [
    "Food,Gastric minutes,Effective minutes,Oral short fraction,Digitized short percent,Fitted short percent,Residual percentage points,Role",
    ...gastricStarchFits.flatMap((fit, i) => {
      const mouthful = mouthfuls[i ? "pasta" : "bread"];
      // The report conditions on the same net oral fraction as the simulation.
      const oralFraction = oralProducts(mouthful, mouthful.seconds).short;
      return starchAssays[i].points
        .filter((p) => p.minute <= gastricAssayEnd)
        .map((p) => {
          const exposure = assayExposure(p.minute);
          const prediction =
            100 * gastricShortFraction(fit, oralFraction, exposure);
          return [
            fit.label,
            p.minute,
            exposure.toFixed(6),
            oralFraction.toFixed(6),
            p.short.toFixed(4),
            prediction.toFixed(4),
            (prediction - p.short).toFixed(4),
            p.minute === 30 || p.minute === gastricAssayEnd
              ? "Anchor"
              : "Held-out from same experiment",
          ].join(",");
        });
    }),
  ].join("\n") + "\n",
);

writeFileSync(
  new URL("../docs/starch-short-products.csv", import.meta.url),
  [
    "Food,Assay minute,Phase,Released percent approx,Short products percent approx,Released marker Y,Short marker Y,Axis zero Y,Axis 100 Y,Source Figure 3",
    ...starchAssays.flatMap((assay) =>
      assay.points.map((p) =>
        [
          assay.label,
          p.minute,
          p.minute <= gastricAssayEnd ? "Gastric" : "Intestinal",
          p.released.toFixed(1),
          p.short.toFixed(1),
          p.releasedY,
          p.shortY,
          assay.zero,
          assay.full,
          starchAssaySource,
        ].join(","),
      ),
    ),
  ].join("\n") + "\n",
);

writeFileSync(
  new URL("../docs/bread-gastric.csv", import.meta.url),
  [
    "Trial,Gastric min approx,Replicates,Protocol pH,Starch released percent approx,Protein released percent approx,Starch marker Y,Protein marker Y,Axis zero Y,Axis 100 Y,Figure 4",
    ...breadGastric.flatMap((t) =>
      t.points.map((p) =>
        [
          t.key,
          p.minute,
          t.replicates,
          breadAssayPH(t, p.minute).toFixed(2),
          p.starch.toFixed(1),
          p.protein.toFixed(1),
          p.starchY,
          p.proteinY,
          t.zero,
          t.full,
          breadGastricSource,
        ].join(","),
      ),
    ),
  ].join("\n") + "\n",
);

writeFileSync(
  new URL("../docs/rice-cooking.csv", import.meta.url),
  [
    "Cultivar,Preparation,Gastric minutes,Intestinal minutes,Gastric percent approx,Final percent approx,Gastric rate per min,Intestinal mixture rate per min,Gastric bar Y,Final bar Y,Axis zero Y,Axis 80 Y,Source Figure 1",
    ...riceCooking.map((f) =>
      [
        f.cultivar,
        f.cooking,
        phaseMinutes,
        phaseMinutes,
        (f.gastric * 100).toFixed(1),
        (f.final * 100).toFixed(1),
        f.gastricRate.toFixed(8),
        f.intestinalRate.toFixed(8),
        f.gastricY,
        f.finalY,
        f.zero,
        f.eighty,
        riceCookingSource,
      ].join(","),
    ),
  ].join("\n") + "\n",
);

writeFileSync(
  new URL("../docs/egg-trypsin.csv", import.meta.url),
  [
    "Egg white,Bovine trypsin min,Delta OD570,Preceding interval delta OD570 per minute,Pepsin min at 37 C,Source table 3",
    ...trypsinEgg.flatMap(([name, series]) =>
      eggMinutes.map((t, j) =>
        [
          name,
          t,
          series[j].toFixed(3),
          j ? eggSignal(series, t).slope.toFixed(9) : "",
          60,
          "https://www.jstage.jst.go.jp/article/jsnfs1983/44/3/44_3_195/_pdf#page=6",
        ].join(","),
      ),
    ),
  ].join("\n") + "\n",
);

// Perturb each of the three marker centers separately by up to one pixel.
// Keep the axes fixed and report the range over all 27 combinations.
writeFileSync(
  new URL("../docs/intestinal-starch.csv", import.meta.url),
  [
    "Food,k per min,Lower k one pixel,Upper k one pixel,Accessible fraction,Check minute,Observed percent,Predicted percent,Error pp,Figure 3",
    ...starchAssays.flatMap((trial, i) => {
      const fit = intestinalStarchFits[i];
      const rates = Array.from({ length: 27 }, (_, n) => {
        const points = [120, 150, 240].map((minute, j) => {
          const p = trial.points.find((row) => row.minute === minute);
          const dy = (Math.floor(n / 3 ** j) % 3) - 1;
          return {
            minute,
            short:
              (100 * (trial.zero - p.shortY - dy)) / (trial.zero - trial.full),
          };
        });
        return fitIntestinalStarch({ points }).k;
      });
      return intestinalCheck(trial, fit).map((r) =>
        [
          trial.label,
          fit.k.toFixed(6),
          Math.min(...rates).toFixed(6),
          Math.max(...rates).toFixed(6),
          fit.limit.toFixed(6),
          r.minute,
          r.observed.toFixed(3),
          r.predicted.toFixed(3),
          r.error.toFixed(3),
          starchAssaySource,
        ].join(","),
      );
    }),
  ].join("\n") + "\n",
);
