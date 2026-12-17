import structures from "./brushStructures.json" with { type: "json" };
import { domains } from "./brush.js";

// Orthographic projection of observed coordinates in angstroms. Depth-sort
// short backbone segments and break the trace at missing residues.
function orbit(canvas) {
  const ctx = canvas.getContext("2d");
  let yaw = 0.4,
    pitch = 0.25,
    zoom = 1,
    index = 0;
  const entries = structures.map(({ trace, ligand }) => {
    const mean = (a) =>
      [0, 1, 2].map((i) => a.reduce((t, p) => t + p[i], 0) / a.length);
    const center = mean(trace),
      focus = mean(ligand);
    const radius = Math.max(
      ...trace.map((p) => Math.hypot(...p.map((v, i) => v - center[i]))),
    );
    return { trace, ligand, center, focus, radius };
  });
  function draw() {
    const { trace, ligand, center, focus, radius } = entries[index];
    const scale = (195 * zoom) / radius;
    const origin = center.map(
      (v, i) => v + (focus[i] - v) * Math.min(1, (zoom - 1) / 1.6),
    );
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      cx = Math.cos(pitch),
      sx = Math.sin(pitch);
    function project(p) {
      const [x, y, z] = p.map((v, i) => v - origin[i]),
        d = z * cy - x * sy;
      return [
        280 + scale * (x * cy + z * sy),
        212 + scale * (y * cx - d * sx),
        d * cx + y * sx,
      ];
    }
    ctx.fillStyle = "#071421";
    ctx.fillRect(0, 0, 560, 424);
    const pieces = [];
    let prev;
    for (const p of trace) {
      const v = project(p);
      if (
        prev &&
        Math.hypot(...prev.map((x, i) => (x - v[i]) / (i === 2 ? 1 : scale))) <
          4.4
      )
        pieces.push({ a: prev, b: v, z: (prev[2] + v[2]) / 2 });
      prev = v;
    }
    for (const p of ligand) {
      const a = project(p);
      pieces.push({ a, z: a[2] });
    }
    ctx.lineCap = "round";
    for (const { a, b, z } of pieces.sort((x, y) => x.z - y.z)) {
      const depth = Math.min(1, Math.max(0, 0.5 + z / (2 * radius)));
      if (b) {
        ctx.lineWidth = scale * 1.45;
        ctx.strokeStyle =
          "hsl(" + (index ? 213 : 172) + " 58% " + (20 + depth * 54) + "%)";
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      } else {
        ctx.fillStyle = "hsl(39 97% " + (46 + depth * 34) + "%)";
        ctx.beginPath();
        ctx.arc(a[0], a[1], 1.3 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = "#fff";
    ctx.fillRect(22, 399, scale * 10, 3);
    ctx.font = "20px system-ui";
    ctx.fillText("1 nm", 22, 389);
  }
  canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) {
      yaw += e.movementX * 0.014;
      pitch += e.movementY * 0.014;
      draw();
    }
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom = Math.max(1, Math.min(4, zoom * Math.exp(-0.002 * e.deltaY)));
    draw();
  };
  return (i, close) => {
    index = i;
    zoom = close ? 3 : 1;
    yaw = 0.4;
    pitch = 0.25;
    draw();
  };
}

export function brushView(box, initial, request) {
  const list = box.querySelector("#enzymeList");
  const viewer = document.createElement("section");
  viewer.id = "molecules";
  viewer.innerHTML = `<div class="switchDomain"><button>ntMGAM</button><button>ntSI</button><button>Binding site</button></div>
 <div class="domainName"></div>
 <canvas width="560" height="424" aria-label="Rotatable enzyme backbone"></canvas>
 <div class="crystal"></div>
 <div class="enzymeHint">Drag to rotate · Scroll to zoom · Cα trace</div>
 <table><thead><tr><th>Substrate</th><th>Km</th><th>kcat</th><th>mg/min</th></tr></thead>
 <tbody><tr><td>Maltose</td><td></td><td></td><td></td></tr><tr><td>Isomaltose</td><td></td><td></td><td></td></tr></tbody></table>
 <div class="enzymeHint">Km in mM · kcat in s⁻¹ · <a href="https://doi.org/10.1074/jbc.M109.078980" target="_blank" rel="noopener">Assay at pH 6.5, 37 °C ↗</a></div>
 <div class="brushRate"></div><div class="enzymeHint">Estimated starch equivalents · whole meal</div>`;
  box.append(viewer);
  const toggle = document.createElement("button");
  toggle.id = "brushToggle";
  toggle.textContent = "3D";
  toggle.title = "Explore brush-border enzymes";
  toggle.setAttribute("aria-label", toggle.title);
  box.querySelector(".enzymeHead button").after(toggle);
  const canvas = viewer.querySelector("canvas");
  const reset = orbit(canvas);
  canvas.remove();
  const buttons = viewer.querySelectorAll("button"),
    rows = viewer.querySelectorAll("tbody tr");
  let index = initial?.domain ?? 0,
    close = false;
  function choose(i) {
    index = i;
    const entry = domains[i];
    buttons.forEach((b, j) =>
      b.setAttribute("aria-pressed", String(j === 2 ? close : i === j)),
    );
    viewer.querySelector(".domainName").textContent =
      entry.label + " · N-terminal";
    viewer.querySelector(".crystal").innerHTML =
      '<a target="_blank" rel="noopener" href="https://doi.org/10.2210/pdb' +
      structures[i].code +
      '/pdb">' +
      structures[i].code +
      " ↗</a> · Gold inhibitor · " +
      (i ? "Kotalanol" : "Acarbose");
    rows.forEach((r, j) => {
      r.cells[1].textContent = entry.pairs[j][0];
      r.cells[2].textContent = entry.pairs[j][1];
    });
    reset(i, close);
    request();
  }
  function show(on) {
    viewer.hidden = !on;
    if (on) viewer.querySelector(".crystal").before(canvas);
    else canvas.remove();
    toggle.setAttribute("aria-pressed", String(on));
    if (on) {
      list.hidden = true;
      box.querySelector("#enzymeToggle").setAttribute("aria-expanded", "false");
      choose(index);
    }
  }
  buttons[0].onclick = () => choose(0);
  buttons[1].onclick = () => choose(1);
  buttons[2].onclick = () => {
    close = !close;
    choose(index);
  };
  toggle.onclick = () => show(viewer.hidden);
  viewer.hidden = true;
  if (initial?.molecules) show(true);
  const rate = viewer.querySelector(".brushRate");
  return {
    hide: () => show(false),
    save: () => ({ domain: index, molecules: !viewer.hidden }),
    draw(state) {
      if (viewer.hidden) return;
      rows.forEach(
        (r, j) =>
          (r.cells[3].textContent = (
            1000 * state.brush.rates[index * 2 + j]
          ).toFixed(2)),
      );
      rate.textContent = state.food.mass[0]
        ? "Available · " +
          state.brush.concentrations
            .map((x) => x.toFixed(2) + " mM")
            .join(" / ")
        : "No starch in this meal";
    },
  };
}
