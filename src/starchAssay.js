export const starchAssaySource =
  "https://doi.org/10.1016/j.foodchem.2018.09.025";
export const gastricAssayEnd = 120;

// Central markers read in Figure 3 (HAL PDF page 29, clipped image).
// Select reported sample times with distinguishable markers in each panel.
const times = [30, 45, 60, 75, 90, 120, 150, 180, 210, 240];
export const starchAssays = [
  [
    "White bread",
    524,
    99,
    [183, 181, 178, 186, 180, 170, 152, 155, 152, 149],
    [322, 310, 322, 307, 307, 300, 239, 238, 232, 236],
  ],
  [
    "Wheat spaghetti",
    526,
    99,
    [425, 401, 395, 386, 378, 337, 146, 131, 129, 124],
    [461, 461, 458, 455, 454, 459, 231, 220, 190, 200],
  ],
  [
    "Gluten-free spaghetti",
    526,
    99,
    [427, 409, 407, 401, 392, 390, 132, 87, 75, 65],
    [463, 462, 454, 457, 457, 454, 192, 149, 144, 122],
  ],
].map(([label, zero, full, released, short]) => ({
  label,
  zero,
  full,
  points: times.map((minute, i) => ({
    minute,
    releasedY: released[i],
    shortY: short[i],
    released: (100 * (zero - released[i])) / (zero - full),
    short: (100 * (zero - short[i])) / (zero - full),
  })),
}));

export function starchAssayAt(assay, minutes) {
  const points = assay.points;
  if (
    !Number.isFinite(minutes) ||
    minutes < points[0].minute ||
    minutes > points.at(-1).minute
  )
    return null;
  const endIndex = points.findIndex((point) => point.minute >= minutes);
  if (points[endIndex].minute === minutes) return points[endIndex];
  const left = points[endIndex - 1],
    right = points[endIndex];
  // The step at phase change has no observation at intestinal time zero.
  // Keep the gap visible instead of interpolating across the pH/enzyme switch.
  if (left.minute === gastricAssayEnd) return null;
  const progress = (minutes - left.minute) / (right.minute - left.minute);
  return {
    minute: minutes,
    released: left.released + progress * (right.released - left.released),
    short: left.short + progress * (right.short - left.short),
  };
}

export function starchAssayPanel(parent) {
  const holder = document.createElement("div");
  const panel = document.createElement("details");
  panel.id = "starchAssay";
  panel.hidden = true;
  panel.innerHTML = `<summary>Starch · short products by phase</summary>
  <label>Assay food<select>${starchAssays.map(({ label }) => "<option>" + label + "</option>").join("")}</select></label>
  <label>Laboratory time<input type="range" min="30" max="240" value="120" aria-label="Starch assay minutes"></label>
  <output id="starchAssayPhase"></output>
  <table><thead><tr><th>Sample</th><th>Released</th><th>Short</th></tr></thead>
  <tbody><tr><th>Assay probe</th><td></td><td></td></tr></tbody></table>
  <output id="starchAssayRate"></output>
  <output id="starchMealContext"></output>
  <small>Percent of starting starch. Short products have up to 10 glucose units. Recovery can exceed 100% in the figure. The laboratory adds pancreatin after 120 min. The gap after the switch covers unselected early samples.</small>
  <a href="${starchAssaySource}" target="_blank" rel="noopener">Freitas and Le Feunteun · Figure 3 ↗</a>`;
  holder.append(panel);
  parent.after(holder);
  const select = panel.querySelector("select"),
    input = panel.querySelector("input"),
    phase = panel.querySelector("#starchAssayPhase"),
    rate = panel.querySelector("#starchAssayRate"),
    meal = panel.querySelector("#starchMealContext"),
    [released, short] = panel.querySelectorAll("td");
  let key, state;
  const write = (node, value) => {
    if (node.textContent !== value) node.textContent = value;
  };
  function probe() {
    if (!panel.open) return;
    const minutes = input.valueAsNumber;
    const trial = starchAssays[select.selectedIndex],
      assay = starchAssayAt(trial, minutes);
    write(
      phase,
      minutes +
        " min · " +
        (minutes <= gastricAssayEnd ? "Gastric" : "Intestinal"),
    );
    write(released, assay ? assay.released.toFixed(1) + "%" : "—");
    write(short, assay ? assay.short.toFixed(1) + "%" : "—");
    const rightIndex = trial.points.findIndex(
      (point) => point.minute >= minutes,
    );
    const right = trial.points[rightIndex],
      left = trial.points[rightIndex - 1];
    const slope =
      assay && left && left.minute !== gastricAssayEnd
        ? (right.short - left.short) / (right.minute - left.minute)
        : null;
    write(
      rate,
      slope === null
        ? "Short-product change · —"
        : "Short-product change · " +
            slope.toFixed(2) +
            " percentage points/min · " +
            left.minute +
            "–" +
            right.minute +
            " min",
    );
  }
  function compareMeal() {
    if (!panel.open || !state) return;
    const model = (100 * (1 - state.nutrients[0][0])).toFixed(1);
    write(
      meal,
      "Meal now · " +
        model +
        "% of starch has entered modeled shorter products." +
        (state.gastricStarch === null
          ? " This preparation uses the baseline gastric model."
          : " Gastric assay fit accounts for " +
            (100 * state.gastricStarch).toFixed(1) +
            " percentage points."),
    );
  }
  panel.ontoggle = () => {
    probe();
    compareMeal();
  };
  select.onchange = input.oninput = probe;
  return (sample) => {
    state = sample.food.study || sample.food.key === "pasta" ? sample : null;
    panel.hidden = !state;
    if (!state) return;
    if (key !== state.food.key) {
      key = state.food.key;
      select.selectedIndex = key === "pasta" ? 1 : 0;
      probe();
    }
    compareMeal();
  };
}
