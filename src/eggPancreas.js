// Graszkiewicz et al., results text. The endpoint is TCA-soluble protein.
export const pancreaticEggSource =
  "https://journal.pan.olsztyn.pl/pdf-98242-30957?filename=30957.pdf#page=3";
export const pancreaticEggFits = [
  ["Bovine trypsin", 55.8, 95.8],
  ["Bovine α-chymotrypsin", 77.6, 95.3],
  ["Porcine elastase", 43.3, 79.9],
].map(([enzyme, early, late]) => ({
  enzyme,
  early,
  late,
  k: Math.log((100 - early) / (100 - late)) / 360,
}));

export function solubleProtein(fit, minutes) {
  if (!Number.isFinite(minutes) || minutes < 60 || minutes > 420) return null;
  return 100 - (100 - fit.early) * Math.exp(-fit.k * (minutes - 60));
}

export function eggPancreasPanel(parent) {
  const box = document.createElement("div");
  box.id = "eggPancreas";
  box.hidden = true;
  box.innerHTML = `<strong>Egg white · pancreatic assays</strong>
 <small>Separate animal enzymes · TCA-soluble protein (% of total). Tracers with 60–420 min of intestinal exposure only.</small>
 <output></output>
 <table><thead><tr><th>Enzyme</th><th>Now</th><th>pp/min</th></tr></thead><tbody>${pancreaticEggFits.map((f) => "<tr><th>" + f.enzyme + "</th><td>—</td><td>—</td></tr>").join("")}</tbody></table>
 <details><summary>Measured values and interpolation</summary>
 <small>Egg-white precipitate · pH 7.8 · 37 °C. Percentage points per minute describe the modeled change in solubility. The rate assumes first-order loss of the insoluble fraction between two measurements. No extrapolation.</small>
 <label>Assay time <span></span><input type="range" min="60" max="420" step="1" value="60" aria-label="Egg precipitate assay minutes"></label>
 <table><thead><tr><th>Enzyme</th><th>60 min</th><th>420 min</th><th>Model</th></tr></thead><tbody>${pancreaticEggFits.map((f) => "<tr><th>" + f.enzyme + "</th><td>" + f.early.toFixed(1) + "</td><td>" + f.late.toFixed(1) + "</td><td></td></tr>").join("")}</tbody></table>
 <small>The slider leaves meal time unchanged. These extracts were tested independently of gastric digestion. The comparison does not alter nutrient uptake or predict human isoform activity.</small>
 <a href="${pancreaticEggSource}" target="_blank" rel="noopener">Graszkiewicz et al. · Results ↗</a></details>`;
  parent.after(box);
  const slider = box.querySelector("input"),
    label = box.querySelector("span");
  const preview = box.querySelectorAll("details tbody tr");
  slider.oninput = () => {
    const t = slider.valueAsNumber;
    label.textContent = t + " min";
    preview.forEach(
      (row, i) =>
        (row.cells[3].textContent = solubleProtein(
          pancreaticEggFits[i],
          t,
        ).toFixed(2)),
    );
  };
  slider.oninput();
  const exposure = box.querySelector("output"),
    live = box.querySelectorAll(":scope > table tbody tr");
  function update(el, s) {
    if (el.textContent !== s) el.textContent = s;
  }
  return (sample) => {
    box.hidden = !sample;
    if (!sample) return;
    update(
      exposure,
      sample.eligible + " / " + sample.total + " tracers in range",
    );
    live.forEach((row, i) => {
      const y = sample.values[i];
      update(row.cells[1], y === null ? "—" : y.toFixed(2) + "%");
      update(
        row.cells[2],
        y === null ? "—" : ((100 - y) * pancreaticEggFits[i].k).toFixed(3),
      );
    });
  };
}
