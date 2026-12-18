// Table 1, 35 °C enzyme and substrate series only. Concentrations in g/L.
// Each row retains its own fitted parameters. No interpolation between assays.
export const eggSource =
  "https://cjfs.agriculturejournals.cz/pdfs/cjf/2010/05/02.pdf";
export const eggFits = [
  [87.5, 0.1, 19.82, 1.257],
  [87.5, 0.3, 49.07, 1.269],
  [87.5, 0.5, 85.84, 1.264],
  [87.5, 0.8, 113.5, 1.248],
  [105, 0.5, 72.74, 1.245],
  [175, 0.5, 50.27, 1.226],
  [262.5, 0.5, 32.85, 1.204],
  [350, 0.5, 18.76, 1.178],
];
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
 <label>Protein / enzyme (g/L)<select aria-label="Egg white and pepsin concentrations">${eggFits.map(([s, e], i) => '<option value="' + i + '">' + s + " / " + e + "</option>").join("")}</select></label>
 <output></output>
 <small>Porcine pepsin · pH 2 · 35 °C · heat-treated egg white. Mean over gastric exposures capped at 180 min. Separate from protein mass conversion.</small>
 <a href="${eggSource}" target="_blank" rel="noopener">Table 1 · Eq. 20 ↗</a>`;
  parent.after(box);
  const select = box.querySelector("select"),
    out = box.querySelector("output");
  select.value = "2";
  let last;
  function render() {
    if (!last) return;
    const text =
      last[select.selectedIndex].toFixed(2) + "% peptide bonds cleaved";
    if (text !== out.textContent) out.textContent = text;
  }
  select.onchange = render;
  return (values) => {
    last = values;
    box.hidden = !values;
    render();
  };
}
