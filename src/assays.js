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

export function referenceCard(id) {
  if (id === null || id === 2) return "";
  if (id >= 6) {
    const ref = lipases[Number(id !== 6)];
    return `<div class="assay"><a target="_blank" rel="noopener" href="https://doi.org/10.1053/gast.2000.18140">Solid meal reference ↗</a><br>Purified enzyme · ${ref.activity} µmol FFA/min/mg<br>Reported output · ${ref.mg} ± ${ref.sd} mg</div>`;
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
