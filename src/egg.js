// Table 1 in source order. Protein and enzyme in g/L, a, b, °C and series.
// Each row retains its own fitted parameters. No interpolation between assays.
export const eggSource =
  "https://cjfs.agriculturejournals.cz/pdfs/cjf/2010/05/02.pdf";
export const eggFits = [
  [87.5, 0.1, 19.82, 1.257, 35, "Enzyme"],
  [87.5, 0.3, 49.07, 1.269, 35, "Enzyme"],
  [87.5, 0.5, 85.84, 1.264, 35, "Enzyme"],
  [87.5, 0.8, 113.5, 1.248, 35, "Enzyme"],
  [105, 0.5, 72.74, 1.245, 35, "Protein"],
  [175, 0.5, 50.27, 1.226, 35, "Protein"],
  [262.5, 0.5, 32.85, 1.204, 35, "Protein"],
  [350, 0.5, 18.76, 1.178, 35, "Protein"],
  [105, 0.5, 42.85, 1.261, 30, "Temperature"],
  [105, 0.5, 84.56, 1.248, 35, "Temperature"],
  [105, 0.5, 109.4, 1.232, 40, "Temperature"],
  [105, 0.5, 207.7, 1.218, 45, "Temperature"],
];
// Right derivative of the capped exposure curve in percentage points/min.
export function eggRate([, , a, b], minutes) {
  if (!Number.isFinite(minutes) || minutes < 0)
    throw RangeError("Invalid gastric exposure");
  return minutes >= 180 ? 0 : a / (1 + a * b * minutes);
}
export function eggDegree([, , a, b], minutes) {
  if (!Number.isFinite(minutes) || minutes < 0)
    throw RangeError("Invalid gastric exposure");
  return Math.log1p(a * b * Math.min(180, minutes)) / b;
}

export function eggPanel(parent) {
  const box = document.createElement("div");
  box.id = "eggStudy";
  box.hidden = true;
  box.innerHTML = `<strong>Egg white · pepsin assay</strong>
 <label>Protein / pepsin (g/L) · assay temperature<select aria-label="Egg white and pepsin concentrations">${eggFits.map(([s, e, , , temperature, series], i) => '<option value="' + i + '">' + series + " · " + s + " / " + e + " · " + temperature + " °C</option>").join("")}</select></label>
 <output></output>
 <small class="eggConditions"></small>
 <details><summary>Compare temperature fits</summary>
 <small>105 g/L heat-treated egg white · 0.50 g/L porcine pepsin · pH 2. The two 35 °C fits come from separate series in Table 1.</small>
 <button type="button" aria-pressed="false">Use fixed exposure</button>
 <label hidden>Fixed exposure · <span></span><input aria-label="Pepsin assay minutes" type="range" min="0" max="180" value="60"></label>
 <table><caption>Live gastric exposures</caption><thead><tr><th>Series</th><th>°C</th><th>DH %</th><th>pp/min</th></tr></thead><tbody>${[4, 8, 9, 10, 11].map((i) => '<tr data-fit="' + i + '"><th>' + eggFits[i][5] + "</th><td>" + eggFits[i][4] + "</td><td></td><td></td></tr>").join("")}</tbody></table></details>
 <small>DH is the percentage of peptide bonds cleaved. Rates are percentage points per minute (pp/min). Live values average all tracers. Only gastric exposures below 180 min contribute to the rate. Assay temperatures leave body temperature, meal timing and protein mass balance unchanged.</small>
 <a href="${eggSource}" target="_blank" rel="noopener">Table 1 · Eq. 20 ↗</a>`;
  parent.after(box);
  const select = box.querySelector("select"),
    out = box.querySelector("output");
  select.value = "2";
  const conditions = box.querySelector(".eggConditions");
  const rows = box.querySelectorAll("tbody tr");
  const comparison = box.querySelector("details");
  const probe = comparison.querySelector("input"),
    mode = comparison.querySelector("button"),
    caption = comparison.querySelector("caption");
  let last,
    kinetics,
    fixed = false;
  mode.onclick = () => {
    fixed = !fixed;
    mode.setAttribute("aria-pressed", String(fixed));
    mode.textContent = fixed ? "Use live exposures" : "Use fixed exposure";
    probe.parentElement.hidden = !fixed;
    caption.textContent = fixed
      ? "Single assay exposure"
      : "Live gastric exposures";
    render();
  };
  probe.oninput = render;
  function render() {
    if (!last) return;
    const index = select.selectedIndex;
    const [, , a, b, temperature] = eggFits[index];
    const text =
      last[index].toFixed(2) +
      "% peptide bonds cleaved · " +
      kinetics.rates[index].toFixed(4) +
      " pp/min · " +
      kinetics.active +
      "/" +
      kinetics.total +
      " active tracers";
    if (text !== out.textContent) out.textContent = text;
    const details =
      "Porcine pepsin · pH 2 · " +
      temperature +
      " °C · a = " +
      a +
      " min⁻¹ · b = " +
      b;
    if (conditions.textContent !== details) conditions.textContent = details;
    if (!comparison.open) return;
    const t = probe.valueAsNumber;
    const label = t + " min";
    const clock = probe.parentElement.querySelector("span");
    if (clock.textContent !== label) clock.textContent = label;
    for (const row of rows) {
      const i = Number(row.dataset.fit);
      const values = [
        (fixed ? eggDegree(eggFits[i], t) : last[i]).toFixed(3),
        (fixed ? eggRate(eggFits[i], t) : kinetics.rates[i]).toFixed(4),
      ];
      values.forEach((v, j) => {
        if (row.cells[j + 2].textContent !== v)
          row.cells[j + 2].textContent = v;
      });
    }
  }
  comparison.ontoggle = render;
  select.onchange = render;
  return (values, sample) => {
    last = values;
    kinetics = sample;
    box.hidden = !values;
    render();
  };
}
