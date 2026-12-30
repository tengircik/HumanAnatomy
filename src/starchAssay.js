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

// Fit the gain in DP ≤ 10 products relative to starch remaining at the
// switch. With x = exp(-30k), gain120/gain30 = 1 + x + x² + x³.
export function fitIntestinalStarch(trial) {
  const value = (t) =>
    trial.points.find((p) => p.minute === gastricAssayEnd + t)?.short;
  const start = value(0),
    first = value(30) - start,
    last = value(120) - start;
  if (!(
    start >= 0 &&
    first > 0 &&
    first < last &&
    last < 4 * first &&
    last <= 100 - start
  ))
    throw RangeError("Incompatible intestinal starch anchors");
  let lo = 0,
    hi = 1;
  for (let n = 0; n < 55; n++) {
    const x = (lo + hi) / 2;
    if (1 + x * (1 + x * (1 + x)) < last / first) lo = x;
    else hi = x;
  }
  const k = -Math.log((lo + hi) / 2) / 30;
  const limit = last / ((100 - start) * -Math.expm1(-120 * k));
  if (!(limit > 0 && limit <= 1))
    throw RangeError("Invalid accessible starch fraction");
  return {
    start,
    k,
    limit,
    minutes: 120,
    url: starchAssaySource,
    note:
      trial.label +
      " · pancreatin mixture, short products up to 10 units. Transferred to incoming starch for at most 120 min per parcel. Excludes meal additions.",
  };
}
export const intestinalStarchFits = starchAssays.map(fitIntestinalStarch);
export function predictedShort(fit, minutes) {
  if (!Number.isFinite(minutes) || minutes < 0 || minutes > fit.minutes)
    return null;
  return (
    fit.start + (100 - fit.start) * fit.limit * -Math.expm1(-fit.k * minutes)
  );
}
export function intestinalCheck(trial, fit) {
  return trial.points
    .filter((p) => [60, 90].includes(p.minute - gastricAssayEnd))
    .map((p) => {
      const minute = p.minute - gastricAssayEnd;
      const predicted = predictedShort(fit, minute);
      return {
        minute,
        predicted,
        observed: p.short,
        error: predicted - p.short,
      };
    });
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
  <output id="intestinalRate"></output>
  <table aria-label="Intestinal holdout readings"><thead><tr><th>Gut min</th><th>Observed</th><th>Fit</th><th>Δ pp</th></tr></thead><tbody id="starchChecks"></tbody></table>
  <small>Pancreatin mixture · fit at 30 and 120 intestinal minutes after the switch. Checks use two other readings from the same experiment. Δ is fit minus observation in percentage points.</small>
  <output id="starchMealContext"></output>
  <output id="starchWindow" hidden></output>
  <small>Percent of starting starch. Short products have up to 10 glucose units. Recovery can exceed 100% in the figure. The laboratory adds pancreatin after 120 min. The gap after the switch covers unselected early samples.</small>
  <a href="${starchAssaySource}" target="_blank" rel="noopener">Freitas and Le Feunteun · Figure 3 ↗</a>`;
  holder.append(panel);
  parent.after(holder);
  const select = panel.querySelector("select"),
    input = panel.querySelector("input"),
    phase = panel.querySelector("#starchAssayPhase"),
    rate = panel.querySelector("#starchAssayRate"),
    coverage = panel.querySelector("#starchWindow"),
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
    const fit = intestinalStarchFits[select.selectedIndex];
    write(
      panel.querySelector("#intestinalRate"),
      "Intestinal k · " +
        fit.k.toFixed(4) +
        " min⁻¹ · accessible " +
        (100 * fit.limit).toFixed(1) +
        "% of remaining starch",
    );
    panel.querySelector("#starchChecks").innerHTML = intestinalCheck(trial, fit)
      .map(
        (r) =>
          "<tr><th>" +
          r.minute +
          "</th><td>" +
          r.observed.toFixed(1) +
          "%</td><td>" +
          r.predicted.toFixed(1) +
          "%</td><td>" +
          r.error.toFixed(2) +
          "</td></tr>",
      )
      .join("");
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
    const phaseState = state.intestinalStarch;
    coverage.hidden = !phaseState;
    if (phaseState) {
      const {
        minutes,
        within,
        completed,
        total,
        convertedGrams,
        gramsPerMinute,
      } = phaseState;
      write(
        coverage,
        "Meal · intestinal starch conversion " +
          convertedGrams.toFixed(2) +
          " g · " +
          gramsPerMinute.toFixed(3) +
          " g/min. Parcels within " +
          minutes +
          " min: " +
          within +
          " of " +
          total +
          " · exposure complete: " +
          completed +
          ". Conversion by this model stops at the time limit. Absorption continues.",
      );
    }
    const model = (100 * (1 - state.nutrients[0][0])).toFixed(1);
    write(
      meal,
      "Meal now · " +
        (state.food.phaseFit
          ? "Pancreatin proxy (" +
            (state.food.study ? "white bread" : "wheat spaghetti") +
            ") · "
          : "Standard matrix · ") +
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
