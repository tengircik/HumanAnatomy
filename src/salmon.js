// Table 2. Intact protein remaining as percent of the original extract, mean and SD.
export const salmonSource = "https://doi.org/10.3390/ijms150814077";
export const salmonFits = [
  ["Human juices", "Myofibrillar", 41.03, 1.77, 9.82, 1.54],
  ["Human juices", "Sarcoplasmic", 20.06, 0.28, 1.09, 0],
  ["Pepsin A + CPP", "Myofibrillar", 27.73, 2.7, 2.49, 0.85],
  ["Pepsin A + CPP", "Sarcoplasmic", 5.23, 1.17, 0.44, 0.14],
].map(([protocol, protein, gastric, gastricSD, final, finalSD]) => ({
  protocol,
  protein,
  gastric,
  gastricSD,
  final,
  finalSD,
  kG: -Math.log(gastric / 100) / 120,
  kD: -Math.log(final / gastric) / 60,
}));

// Exposure beyond each studied phase holds its endpoint. Earlier exit transfers
// the same conditional survival ratio to the residual pool as a model assumption.
export function intactSalmon(fit, g, d) {
  if (!Number.isFinite(g) || !Number.isFinite(d) || g < 0 || d < 0)
    throw RangeError("Invalid salmon exposure");
  return 100 * Math.exp(-fit.kG * Math.min(g, 120) - fit.kD * Math.min(d, 60));
}

export function salmonPanel(parent) {
  const box = document.createElement("div");
  box.id = "salmonProtein";
  box.hidden = true;
  box.innerHTML = `<strong>Salmon · intact protein remaining</strong>
  <small>Fragment mean · isolated extracts. Human gastric then duodenal juices, or porcine pepsin A then Corolase PP (CPP).</small>
  <table><thead><tr><th>Protocol</th><th>Extract</th><th>Now</th></tr></thead>
  <tbody>${salmonFits.map((f) => "<tr><th>" + f.protocol + "</th><td>" + f.protein + "</td><td><output></output></td></tr>").join("")}</tbody></table>
  <details><summary>Measured endpoints · % ± SD</summary>
  <table><thead><tr><th>Extract</th><th>120 min gastric</th><th>+60 min intestinal</th></tr></thead>
  <tbody>${salmonFits.map((f) => "<tr><th>" + f.protocol + " · " + f.protein + "</th><td>" + f.gastric.toFixed(2) + " ± " + f.gastricSD.toFixed(2) + "</td><td>" + f.final.toFixed(2) + " ± " + f.finalSD.toFixed(2) + "</td></tr>").join("")}</tbody></table>
  <small>First-order interpolation stops at each phase limit. Earlier gastric exit assumes the same intestinal survival ratio. These comparisons do not change uptake or estimate individual protease rates.</small>
  <a href="${salmonSource}" target="_blank" rel="noopener">Table 2 · salmon hydrolysates ↗</a></details>`;
  parent.after(box);
  const outputs = box.querySelectorAll("output");
  return (values) => {
    box.hidden = !values;
    if (values)
      outputs.forEach((el, i) => {
        const text = values[i].toFixed(2) + "%";
        if (el.textContent !== text) el.textContent = text;
      });
  };
}
