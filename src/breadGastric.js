export const breadGastricSource = "https://doi.org/10.1039/C7FO01484H";

// Figure 4 marker centers in the 1690 × 1100 embedded image. The first
// sample is plotted at gastric time zero after laboratory bolus preparation.
const samples = [
  {
    key: "SWB",
    label: "Water bolus · snack control",
    zero: 434,
    full: 36,
    acidMinutes: 30,
    replicates: 1,
    starch: [418, 400, 391, 391, 388, 386, 386, 353, 343, 365],
    protein: [397, 364, 345, 325, 327, 308, 249, 177, 157, 134],
  },
  {
    key: "SSB",
    label: "Saliva bolus · snack",
    zero: 434,
    full: 36,
    acidMinutes: 30,
    replicates: 3,
    starch: [350, 195, 165, 149, 141, 121, 137, 132, 135, 141],
    protein: [377, 341, 341, 337, 332, 315, 285, 202, 195, 165],
  },
  {
    key: "LSB",
    label: "Saliva bolus · lunch",
    zero: 434,
    full: 36,
    acidMinutes: 60,
    replicates: 3,
    starch: [372, 213, 171, 152, 127, 126, 128, 119, 127, 122, 110, 123, 112],
    protein: [365, 337, 342, 343, 341, 339, 351, 348, 353, 229, 192, 188, 175],
  },
  {
    key: "CSB",
    label: "Saliva bolus · constant pH",
    zero: 1001,
    full: 606,
    acidMinutes: null,
    replicates: 1,
    starch: [947, 825, 757, 732, 722, 731, 706, 700, 695, 712],
    protein: [960, 896, 896, 889, 889, 884, 890, 877, 882, 873],
  },
];
const minutes = [0, 3, 6, 9, 12, 15, 20, 30, 45, 60];
const lunchMinutes = [0, 3, 6, 9, 12, 15, 20, 25, 30, 45, 60, 75, 90];
export const breadGastric = samples.map(({ starch, protein, ...trial }) => ({
  ...trial,
  points: (trial.key === "LSB" ? lunchMinutes : minutes).map((minute, i) => ({
    minute,
    starchY: starch[i],
    proteinY: protein[i],
    starch: (100 * (trial.zero - starch[i])) / (trial.zero - trial.full),
    protein: (100 * (trial.zero - protein[i])) / (trial.zero - trial.full),
  })),
}));

export function breadRelease(trial, minutes, nutrient) {
  const points = trial.points;
  if (minutes <= 0) return points[0][nutrient];
  for (let i = 1; i < points.length; i++) {
    const end = points[i];
    if (minutes > end.minute) continue;
    const start = points[i - 1];
    const fraction = (minutes - start.minute) / (end.minute - start.minute);
    return start[nutrient] + fraction * (end[nutrient] - start[nutrient]);
  }
  return points.at(-1)[nutrient];
}

export function breadAssayPH(trial, minutes) {
  return trial.acidMinutes
    ? 6 - 4 * Math.min(minutes / trial.acidMinutes, 1)
    : 6;
}

export function breadGastricPanel(parent) {
  const panel = document.createElement("details");
  panel.id = "breadGastric";
  panel.hidden = true;
  panel.innerHTML = `<summary>Baguette · oral and gastric assay</summary>
  <label>Trial<select>${breadGastric.map((t) => "<option>" + t.label + "</option>").join("")}</select></label>
  <output id="breadLive"></output>
  <label>Assay probe<input type="range" min="0" value="30" aria-label="Baguette assay minutes"></label>
  <output id="breadProbe"></output>
  <canvas width="560" height="230" role="img" aria-label="Starch and protein release in the selected baguette assay"></canvas>
  <small>Teal · starch. Amber · protein. Dots are digitized observations. The first sample follows 2.5 min of bolus preparation. Starch release includes dissolved starch. Live comparison uses each fragment's gastric exposure. Assay pH is shown separately from the meal model.</small>
  <a href="${breadGastricSource}" target="_blank" rel="noopener">Freitas et al. · Figure 4 and methods ↗</a>`;
  const holder = document.createElement("div");
  holder.append(panel);
  parent.after(holder);
  const select = panel.querySelector("select"),
    input = panel.querySelector("input"),
    live = panel.querySelector("#breadLive"),
    probe = panel.querySelector("#breadProbe"),
    ctx = panel.querySelector("canvas").getContext("2d");
  select.selectedIndex = 1;
  let current;

  function showLive() {
    if (!panel.open || !current) return;
    const shown = current[select.selectedIndex];
    const text = shown
      ? "Meal comparison · " +
        shown[0].toFixed(1) +
        "% starch · " +
        shown[1].toFixed(1) +
        "% protein released"
      : "Waiting for gastric exposure";
    if (live.textContent !== text) live.textContent = text;
  }
  function drawProbe() {
    const trial = breadGastric[select.selectedIndex],
      end = trial.points.at(-1).minute;
    input.max = String(end);
    const time = input.valueAsNumber;
    probe.textContent =
      time +
      " min · pH " +
      breadAssayPH(trial, time).toFixed(1) +
      " · " +
      breadRelease(trial, time, "starch").toFixed(1) +
      "% starch · " +
      breadRelease(trial, time, "protein").toFixed(1) +
      "% protein · n=" +
      trial.replicates;
    showLive();
    if (!ctx) return;
    const x = (minute) => 55 + (478 * minute) / end,
      y = (value) => 197 - (172 * value) / 100;
    ctx.clearRect(0, 0, 560, 230);
    ctx.font = "21px system-ui";
    ctx.lineWidth = 2;
    for (const value of [0, 50, 100]) {
      ctx.strokeStyle = "#486573";
      ctx.beginPath();
      ctx.moveTo(55, y(value));
      ctx.lineTo(533, y(value));
      ctx.stroke();
      ctx.fillStyle = "#c1dbe7";
      ctx.fillText(value, 3, y(value) + 6);
    }
    ctx.fillText("0", 54, 224);
    ctx.fillText(end + " min", 461, 224);
    for (const [nutrient, color] of [
      ["starch", "#83ead9"],
      ["protein", "#ffc385"],
    ]) {
      ctx.beginPath();
      ctx.strokeStyle = ctx.fillStyle = color;
      trial.points.forEach((p, i) =>
        i
          ? ctx.lineTo(x(p.minute), y(p[nutrient]))
          : ctx.moveTo(x(p.minute), y(p[nutrient])),
      );
      ctx.stroke();
      for (const point of trial.points) {
        ctx.beginPath();
        ctx.arc(x(point.minute), y(point[nutrient]), 4.5, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    ctx.strokeStyle = "#f4f7ff";
    ctx.beginPath();
    ctx.moveTo(x(time), 18);
    ctx.lineTo(x(time), 198);
    ctx.stroke();
  }
  input.oninput = select.onchange = panel.ontoggle = drawProbe;
  return (values) => {
    current = values;
    panel.hidden = !values;
    showLive();
  };
}
