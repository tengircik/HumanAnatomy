import { pancreaticWindows, lipidSource } from "./lipolysis.js";
// Isolated-substrate references. The food model uses separate effective
// parameters whenever the substrate or assay units differ from meal pools.
const pmc = (id) => "https://pmc.ncbi.nlm.nih.gov/articles/PMC" + id + "/";
const paper = (id) => "https://www.ncbi.nlm.nih.gov/pubmed/" + id;
export const assays = [
  [
    0,
    "Salivary α-amylase",
    "G7-PNP",
    0.27,
    175,
    "https://www.academia.edu/14338149/Structure_function_relationships_in_human_salivary_alpha_amylase_role_of_aromatic_residues",
  ],
  [
    1,
    "Pancreatic α-amylase",
    "CNP-G3 · pH 7 · 10 mM chloride",
    0.74,
    2.98,
    pmc(2279296),
  ],
  [3, "Pepsin", "Abz-KPIEFFRL-Eddnp", 0.00068, 6.3, paper(12694721)],
  [
    4,
    "Trypsin · PRSS1",
    "Z-Gly-Pro-Arg-pNA · 22 °C",
    0.0228,
    81.8,
    paper(39734120),
  ],
  [
    4,
    "Chymotrypsin C",
    "Suc-Ala-Ala-Pro-Phe-pNA · 22 °C",
    0.0153,
    15.4,
    paper(26013824),
  ],
  [
    4,
    "Elastase · CELA3A",
    "Suc-Ala-Ala-Pro-Ala-pNA",
    1.089,
    22.9,
    pmc(5314167),
  ],
  [
    4,
    "Elastase · CELA3B",
    "Suc-Ala-Ala-Pro-Ala-pNA",
    0.374,
    24.8,
    pmc(5314167),
  ],
  [4, "Carboxypeptidase A1", "FA-Phe-Ala · 25 °C", 0.3, 78, paper(20385563)],
  [
    4,
    "Carboxypeptidase B",
    "Hippuryl-L-Arg · 37 °C · patent assay",
    0.18,
    65,
    "https://patentimages.storage.googleapis.com/c4/08/75/e065da8414f3a1/AU701916B2.pdf#page=54",
  ],
  [
    4,
    "Enteropeptidase",
    "Human trypsinogen · reported reference",
    0.0072,
    2.3,
    paper(564906),
  ],
  [5, "Aminopeptidase N", "Ala-ACC", 0.1346, 1.15, pmc(2823418)],
];
export const lipases = [
  { label: "Gastric lipase", activity: 32, mg: 15.2, sd: 5.1 },
  { label: "Pancreatic lipase", activity: 15, mg: 202.9, sd: 96.1 },
];

export const lipidRefs = [
  { name: "Solid · purified", data: lipases },
  {
    name: "Solid · digestive juice",
    data: lipases.map((r, i) => ({ ...r, activity: [33, 12][i] })),
  },
  ...[
    [34, 43],
    [32, 47],
  ].map((rates, j) => ({
    name: "Liquid · " + (j ? "digestive juice" : "purified"),
    data: lipases.map((r, i) => ({
      ...r,
      activity: rates[i],
      mg: [21.6, 253.5][i],
      sd: [14.5, 95.5][i],
    })),
  })),
];
// These profiles share secretion and gastric measurements with the
// initial-rate scenarios. Only the pancreatic exposure window differs.
for (const [i, window] of pancreaticWindows.entries()) {
  const ref = lipidRefs[1 + 2 * i];
  lipidRefs.push({
    name: ref.name + " · HPL 15 min mean",
    data: [ref.data[0], { ...ref.data[1], activity: window.mean }],
  });
}
export function referenceCard(id, refIndex = 0) {
  if (id === null || id === 2) return "";
  if (id >= 6) {
    const profile = lipidRefs[refIndex],
      ref = profile.data[Number(id !== 6)];
    return `<div class="assay"><a target="_blank" rel="noopener" href="${lipidSource}">${profile.name} ↗</a><br>Activity · ${ref.activity} µmol FFA/min/mg<br>${id === 6 ? "Gastric phase" : refIndex >= 4 ? "First 15 min mean" : "Initial activity"} · transferred to meal<br>Reported output · ${ref.mg} ± ${ref.sd} mg</div>`;
  }
  const options = assays
    .map(([group, name], i) =>
      group === id ? `<option value="${i}">${name}</option>` : "",
    )
    .join("");
  return `<div class="assay"><strong>Separate substrate assay</strong><select aria-label="Assay enzyme">${options}</select><a target="_blank" rel="noopener"></a><span></span><input type="range" aria-label="Assay concentration" min="-4" max="1" step=".01" value="-1"><div></div></div>`;
}
export function bindAssays(list) {
  for (const select of list.querySelectorAll(".assay select")) {
    const parent = select.parentElement,
      slider = parent.querySelector("input");
    function update() {
      const [, , substrate, km, turnover, url] = assays[select.value];
      const link = parent.querySelector("a");
      link.href = url;
      link.textContent = substrate + " ↗";
      const c = 10 ** Number(slider.value),
        sat = c / (c + km);
      parent.querySelector("span").textContent =
        "Km " +
        km +
        " mM · " +
        (turnover ? "kcat " + turnover + " s⁻¹" : "kcat unavailable");
      parent.lastElementChild.textContent =
        c.toPrecision(3) +
        " mM · " +
        (100 * sat).toFixed(1) +
        "% saturated" +
        (turnover
          ? " · " + (turnover * sat).toPrecision(3) + " s⁻¹ per site"
          : "");
    }
    select.onchange = slider.oninput = update;
    update();
  }
}

// Recombinant human trypsin-2. Normalized second-order pH-stat fit.
export const dairyFits = [
  ["α-Lactalbumin", 0.0011, 6.8],
  ["β-Casein", 0.0064, 5.3],
];
export function milkHydrolysis([, k, limit], seconds) {
  const x = k * seconds;
  return {
    degree: (limit * x) / (1 + x),
    rate: (60 * limit * k) / (1 + x) ** 2,
  };
}
export function milkPanel(parent) {
  const block = document.createElement("div");
  block.className = "assay";
  block.innerHTML =
    '<strong>Human trypsin-2 · milk proteins</strong><a target="_blank" rel="noopener" href="' +
    pmc(5920921) +
    '">Isolated proteins · 37 °C · pH 8 ↗</a><label>Assay time · <output></output><input aria-label="Milk assay minutes" type="range" min="0" max="180" value="10"></label><div></div><small>Cleaved bonds · change in percentage points/min. Separate from the meal and PRSS1 assay.</small>';
  parent.append(block);
  const slider = block.querySelector("input");
  function update() {
    block.querySelector("output").textContent = slider.value + " min";
    block.querySelector("div").innerHTML = dairyFits
      .map((f) => {
        const { degree, rate } = milkHydrolysis(f, 60 * slider.value);
        return (
          f[0] + " · " + degree.toFixed(2) + "% · +" + rate.toFixed(4) + "/min"
        );
      })
      .join("<br>");
  }
  slider.oninput = update;
  update();
}
