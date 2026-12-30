import { intestinalStarchFits } from "./starchAssay.js";
import { salmonFits } from "./salmon.js";
import { salivaData } from "./saliva.js";
import { gastricStarchFit, gastricStarchSource } from "./gastricStarch.js";
// Matrix-level fits. The phase constants describe different assay endpoints.
const source = (id) => "https://pmc.ncbi.nlm.nih.gov/articles/PMC" + id + "/";
const oral = (fraction, name) => ({
  k: -Math.log1p(-fraction) / 0.25,
  limit: 1,
  url: source(2996734),
  note:
    name +
    " · " +
    Math.round(100 * fraction) +
    "% starch affected after chewing. Model assumes 15 s.",
});
export const pastaFits = [
  ["Dry · boiled", 0.029, 0.446],
  ["Dry · refrigerated", 0.031, 0.408],
  ["Dry · reheated", 0.022, 0.444],
  ["Fresh · boiled", 0.034, 0.579],
  ["Fresh · refrigerated", 0.027, 0.391],
  ["Fresh · reheated", 0.021, 0.422],
].map(([name, k, limit]) => ({
  name,
  k,
  limit,
  url: "https://doi.org/10.1039/D0FO00849D",
  note:
    name +
    " pasta · 2 mm · porcine pancreatic α-amylase. Oil omitted in assay.",
}));
const bread = {
  0: oral(salivaData.Bread[0] / 100, "White bread proxy"),
  1: {
    k: 0.038,
    limit: 0.868,
    url: "https://doi.org/10.1016/j.carbpol.2011.10.048",
    note: "White bread · log-of-slope reanalysis. Transferred to incoming starch in each portion. No isolated human enzyme or whole sandwich fit.",
  },
};
export const matrices = {
  full: bread,
  half: bread,
  quarter: bread,
  pasta: {
    0: oral(salivaData.Pasta[0] / 100, "Pasta"),
    1: pastaFits[0],
  },
  rice: {
    0: {
      k: -Math.log1p(-0.0382) / 2,
      limit: 1,
      url: source(7054582),
      note: "Ground cooked Carolino white rice · human salivary α-amylase at 75 U/mL · 3.82 ± 0.32% starch converted at 2 min in vitro. The 15 s estimate assumes first-order kinetics.",
    },
    1: {
      k: 0.082,
      limit: 0.875,
      url: source(12469993),
      note: "Fresh cooked rice · pancreatic α-amylase + amyloglucosidase. Combined rate.",
    },
  },
  salmon: {
    3: {
      k: salmonFits[0].kG,
      limit: 1,
      url: source(4159840),
      note: "Salmon myofibrillar extract · human gastric juice · 41.03% intact at 120 min.",
    },
    4: {
      k: salmonFits[0].kD,
      limit: 1,
      url: source(4159840),
      note: "Human duodenal juice · 9.82% intact after another 60 min. Combined proteases.",
    },
  },
};
export function matrixFit(food, id) {
  if (id === 1 && food.phaseFit) {
    if (food.study) return intestinalStarchFits[0];
    if (food.key === "pasta" && food.preparation === 0)
      return intestinalStarchFits[1];
  }
  if (id === 0 && food.mouthful) return food.mouthful;
  if (food.key === "pasta" && id === 1) return pastaFits[food.preparation ?? 0];
  return matrices[food.key]?.[id];
}
export function fraction(fit, dt) {
  return -Math.expm1(-fit.k * dt);
}
export function evidence(food, id) {
  const fit = matrixFit(food, id);
  if (fit) {
    const gastric = id === 0 ? gastricStarchFit(food) : null;
    return (
      '<a href="' +
      fit.url +
      '" target="_blank" rel="noopener">Food study ↗</a> ' +
      fit.note +
      " Apparent k = " +
      fit.k.toPrecision(3) +
      " min⁻¹" +
      (fit.limit < 1
        ? " · accessible fraction " +
          (100 * fit.limit).toFixed(1) +
          "% of incoming starch"
        : "") +
      (gastric
        ? ' <a href="' +
          gastricStarchSource +
          '" target="_blank" rel="noopener">Gastric assay ↗</a> ' +
          gastric.label +
          " · transferred short-product anchors at 30 and 120 min."
        : "")
    );
  }
  if (food.key === "rice" && id === 3)
    return "See Rice · gastric protein digestibility for three cooking conditions. The study does not isolate human pepsin kinetics.";
  if (food.key === "pasta" && id === 3)
    return "See Wheat pasta · protein hydrolysis for the two-stage assay. All preparations share one reference.";
  if (food.study && id === 3)
    return "See Egg white · pepsin assay for a separate porcine enzyme comparison. Protein mass conversion remains estimated.";
  if (food.key === "chicken" && [3, 4].includes(id))
    return (
      '<a href="' +
      source(13185868) +
      '" target="_blank" rel="noopener">Chicken breast ↗</a> Pepsin for 60 min, then trypsin + α-chymotrypsin for 60 min. Bond cleavage is tracked separately from protein mass.'
    );
  if (id === 2)
    return "Measured disaccharide kinetics · estimated meal exposure.";
  if (id >= 6)
    return "Test-meal activity reference · estimated transfer to this recipe.";
  return id === null
    ? ""
    : "Estimated meal rate · no matched food assay applied.";
}

// Degree of hydrolysis is a fraction of peptide bonds, not a protein mass.
export const chickenFits = [
  ["Stewed", 1.48, 49.73],
  ["Barbecued", 1, 42.24],
  ["Deep-fried", 0.5, 39.54],
].map(([label, g, b]) => ({
  label,
  gastric: -Math.log1p(-g / 100) / 60,
  bowel: -Math.log((100 - b) / (100 - g)) / 60,
}));
export const degree = (fit, g, b) =>
  -100 *
  Math.expm1(-fit.gastric * Math.min(g, 60) - fit.bowel * Math.min(b, 60));
