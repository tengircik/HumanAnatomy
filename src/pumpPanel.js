import { period, beat } from "./circulation.js";

const labels = [
  "Left ventricle",
  "Systemic arteries",
  "Systemic veins",
  "Right ventricle",
  "Pulmonary arteries",
  "Pulmonary veins",
];
const outlets = [
  "Aortic valve",
  "Body tissues",
  "Tricuspid valve",
  "Pulmonary valve",
  "Lung capillaries",
  "Mitral valve",
];
const colors = [
  "#ff938b",
  "#ffc466",
  "#a7bade",
  "#83baff",
  "#54ded0",
  "#e9a8cd",
];

export function pumpPanel(model, seek) {
  const panel = document.createElement("section");
  panel.id = "pump";
  panel.innerHTML = `<div class="row"><strong>Circulation</strong><output id="pumpClock"></output></div>
 <div class="pumpMetrics"><span>Heart rate<b>72 bpm</b></span><span>Mean output<b>${model.output.toFixed(2)} L/min</b></span><span>Stroke<b>${model.stroke.toFixed(1)} mL</b></span></div>
 <select aria-label="Circulation plot"><option>Left heart · mmHg</option><option>Right heart · mmHg</option><option>Ventricles · mL</option><option>Ventilation · mL</option></select>
 <canvas width="620" height="272" aria-label="Four seconds of simulated physiology"></canvas>
 <div id="pumpLegend"></div>
 <input type="range" min="0" max="20" step=".005" value="0" aria-label="Circulation time in seconds">
 <small>Scrub 20 s to pause · playback controls below</small>
 <table><thead><tr><th>Compartment</th><th>mmHg</th><th>mL</th></tr></thead><tbody>${labels.map((name, i) => '<tr><td style="color:' + colors[i] + '">' + name + "</td><td></td><td></td></tr>").join("")}</tbody></table>
 <div id="valveFlow"></div><div id="airFlow"></div>
 <details><summary>Flow and assumptions</summary><div id="flowList"></div>
 <p>Shared 5 L adult reference · closed loop with ideal valves. Pleural pressure follows the breathing cycle. Atria, gas exchange and reflex control are omitted. The heart motion illustrates ventricular emptying.</p><a target="_blank" rel="noopener" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC12105793/">Six-compartment model ↗</a></details>`;
  const select = panel.querySelector("select"),
    clock = panel.querySelector("output"),
    slider = panel.querySelector("input"),
    canvas = panel.querySelector("canvas"),
    ctx = canvas.getContext("2d");
  const cells = Array.from(panel.querySelectorAll("tbody tr"), (r) => r.cells);
  const legend = panel.querySelector("#pumpLegend"),
    valves = panel.querySelector("#valveFlow"),
    air = panel.querySelector("#airFlow"),
    flowList = panel.querySelector("#flowList");
  slider.oninput = () => seek(+slider.value);
  const table = Array.from({ length: 2000 }, (_, i) => model.sample(i / 100));
  const plots = [
    ["pressure", [0, 1], -5, 135],
    ["pressure", [3, 4], -6, 30],
    ["volume", [0, 3], 30, 155],
    ["air", [4], 0, 550],
  ];
  let last = 0;
  const set = (node, text) => {
    if (node.textContent !== text) node.textContent = text;
  };
  function draw(time, s) {
    last = time;
    if (!panel.isConnected) return;
    const pos = ((time % period) + period) % period;
    slider.value = pos;
    set(clock, pos.toFixed(2) + " s");
    const [field, lines, lo, hi] = plots[select.selectedIndex];
    ctx.fillStyle = "#071720";
    ctx.fillRect(0, 0, 620, 272);
    const y = (v) => 239 - (217 * (v - lo)) / (hi - lo);
    ctx.font = "21px system-ui";
    ctx.textAlign = "right";
    for (let i = 0; i <= 4; i++) {
      const n = lo + (i * (hi - lo)) / 4;
      ctx.strokeStyle = "#27404a";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(58, y(n));
      ctx.lineTo(600, y(n));
      ctx.stroke();
      ctx.fillStyle = "#9cb1be";
      ctx.fillText(Math.round(n), 51, y(n) + 6);
    }
    for (let i = 0; i <= 4; i++) {
      const x = 58 + i * 135;
      ctx.beginPath();
      ctx.moveTo(x, 22);
      ctx.lineTo(x, 239);
      ctx.stroke();
      ctx.fillText(i === 4 ? "Now" : i - 4 + "s", x + 11, 265);
    }
    lines.forEach((i) => {
      ctx.beginPath();
      ctx.lineWidth = 4;
      ctx.strokeStyle = colors[i];
      for (let j = 0; j <= 400; j++) {
        const state = table[(Math.floor(pos * 100) + 1600 + j) % 2000];
        const v = field === "air" ? state.air : state[field][i];
        ctx.lineTo(58 + j * 1.35, y(v));
      }
      ctx.stroke();
    });
    cells.forEach((cell, i) => {
      set(cell[1], s.pressure[i].toFixed(1));
      set(cell[2], s.volume[i].toFixed(0));
    });
    const phase = pos % beat;
    set(
      valves,
      s.flow[0] > 0
        ? "LV · ejection"
        : s.flow[5] > 0
          ? "LV · filling"
          : phase < 0.275
            ? "LV · isovolumic contraction"
            : "LV · isovolumic relaxation",
    );
    set(
      air,
      "Tidal excursion " +
        s.air.toFixed(0) +
        " mL · " +
        (s.airflow >= 0 ? "in " : "out ") +
        Math.abs(s.airflow).toFixed(0) +
        " mL/s",
    );
    if (panel.querySelector("details").open)
      set(
        flowList,
        outlets
          .map((label, i) => label + "  " + s.flow[i].toFixed(1) + " mL/s")
          .join("\n") +
          "\nPleural pressure  " +
          s.pleural.toFixed(2) +
          " mmHg",
      );
  }
  select.onchange = () => {
    const [field, lines] = plots[select.selectedIndex];
    legend.innerHTML = lines
      .map(
        (i) =>
          '<span style="color:' +
          colors[i] +
          '">━ ' +
          (field === "air" ? "Air above resting expiration" : labels[i]) +
          "</span>",
      )
      .join(" ");
    draw(last, model.sample(last));
  };
  select.onchange();
  panel.querySelector("details").ontoggle = () =>
    draw(last, model.sample(last));
  return { panel, draw };
}
