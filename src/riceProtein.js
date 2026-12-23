import { riceCooking, riceCookingSource } from "./riceCooking.js";

// Bao et al., PMID 43145529. The abstract supplies only three numeric endpoints.
export const riceStudy = "https://doi.org/10.1002/jsfa.71301";
export const riceMinutes = 120;
export const riceFits = [
  ["CON", 39.02],
  ["EW2", 47.26],
  ["EW3", 49.49],
].map(([name, percent]) => ({
  name,
  percent,
  k: -Math.log1p(-percent / 100) / riceMinutes,
}));

export function riceDigestibility(fit, minutes) {
  if (!Number.isFinite(minutes) || minutes < 0)
    throw RangeError("Invalid gastric exposure");
  return -100 * Math.expm1(-fit.k * Math.min(minutes, riceMinutes));
}

export function ricePanel(parent) {
  const box = document.createElement("div");
  box.id = "riceProtein";
  box.hidden = true;
  box.innerHTML = `<strong>Rice · gastric protein digestibility</strong>
    <small>Apparent digestibility (%) · mean over fragments</small>
    <table><thead><tr><th scope="col">Cooking</th><th scope="col">Model now</th><th scope="col">Assay at 120 min</th></tr></thead>
    <tbody>${riceFits.map((f) => '<tr><th scope="row">' + f.name + "</th><td></td><td>" + f.percent.toFixed(2) + "</td></tr>").join("")}</tbody></table>
    <small>CON · conventional. EW2 and EW3 · excess water. Their measured difference was not statistically significant.</small>
    <details><summary>How the estimates change</summary>
    <p>Each estimate assumes first-order digestion with a 100% limit. Only the 120 min values are measured. Individual clocks stop at gastric exit or 120 min. The alternative uses a straight line to the same endpoint.</p>
    <label>Exposure (min)<input type="range" aria-label="Rice assay minutes" min="0" max="120" value="60"></label>
    <output></output>
    <p>These cooking comparisons are independent of meal protein mass and pepsin secretion. EW1 has no numerical endpoint in the abstract.</p>
    <a target="_blank" rel="noopener" href="${riceStudy}">Bao et al. · gastric study ↗</a></details>
    <details id="riceCooking"><summary>Cultivar and cooking · two-phase assay</summary>
    <label>Rice sample<select id="riceCookingSample">
    ${riceCooking.map((fit, i) => '<option value="' + i + '">' + fit.cultivar + " · " + fit.cooking + "</option>").join("")}
    </select></label>
    <output id="riceCookingLive"></output>
    <small id="riceCookingEnds"></small>
    <small>First-order interpolation by fragment. Pepsin then a pancreatic enzyme mixture, 120 min per phase at 37 °C. Apparent digestibility measures soluble protein. Values read from Figure 1 are approximate.</small>
    <small id="riceCookingDiscrepancy" hidden>X2 pressure-cooked endpoint differs between Figure 1 and the text. This estimate uses the figure.</small>
    <a target="_blank" rel="noopener" href="${riceCookingSource}">Liu et al. · methods and Figure 1 ↗</a>
    </details>`;
  parent.after(box);
  const live = box.querySelectorAll("tbody tr td:first-of-type");
  const input = box.querySelector("input"),
    output = box.querySelector("output");
  input.oninput = () => {
    const t = input.valueAsNumber;
    output.textContent =
      t +
      " min · first-order / linear (%)\n" +
      riceFits
        .map(
          (f) =>
            f.name +
            " · " +
            riceDigestibility(f, t).toFixed(2) +
            " / " +
            ((f.percent * t) / riceMinutes).toFixed(2),
        )
        .join("\n");
  };
  input.oninput();
  const cookingDetails = box.querySelector("#riceCooking"),
    sample = box.querySelector("#riceCookingSample"),
    now = box.querySelector("#riceCookingLive"),
    ends = box.querySelector("#riceCookingEnds"),
    discrepancy = box.querySelector("#riceCookingDiscrepancy");
  sample.value = "3";
  let sampleValues;
  function drawCooking() {
    if (!cookingDetails.open || !sampleValues) return;
    const index = Number(sample.value),
      fit = riceCooking[index];
    const current = "Model now · " + sampleValues[index].toFixed(1) + "%";
    discrepancy.hidden =
      fit.cultivar !== "X2" || fit.cooking !== "Pressure cooking";
    if (now.textContent !== current) now.textContent = current;
    const endpoints =
      "Assay · ~" +
      (fit.gastric * 100).toFixed(1) +
      "% after pepsin · ~" +
      (fit.final * 100).toFixed(1) +
      "% after both phases";
    if (ends.textContent !== endpoints) ends.textContent = endpoints;
  }
  sample.onchange = cookingDetails.ontoggle = drawCooking;
  return (values, cooking) => {
    box.hidden = !values;
    sampleValues = cooking;
    drawCooking();
    if (values)
      live.forEach((cell, i) => {
        const s = values[i].toFixed(2);
        if (cell.textContent !== s) cell.textContent = s;
      });
  };
}
