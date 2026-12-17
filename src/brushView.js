import { trajectory } from "./dynamics.js";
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
  let frame = null;
  function draw() {
    const { trace, ligand, center, focus, radius } = entries[index];
    const scale = frame ? 18 * zoom : (195 * zoom) / radius;
    const origin = frame
      ? [0, 0, 0]
      : center.map(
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
    if (frame) {
      const points = frame.points.map(project);
      for (const [i, j] of frame.bonds) {
        const a = points[i],
          b = points[j];
        pieces.push({ a, b, z: (a[2] + b[2]) / 2, bond: true });
      }
      points.forEach((a, i) =>
        pieces.push({ a, z: a[2], protein: frame.elements[i] }),
      );
    } else {
      let prev;
      for (const p of trace) {
        const v = project(p);
        if (
          prev &&
          Math.hypot(
            ...prev.map((x, i) => (x - v[i]) / (i === 2 ? 1 : scale)),
          ) < 4.4
        )
          pieces.push({ a: prev, b: v, z: (prev[2] + v[2]) / 2 });
        prev = v;
      }
      for (const p of ligand) {
        const a = project(p);
        pieces.push({ a, z: a[2] });
      }
    }
    ctx.lineCap = "round";
    for (const { a, b, z, protein, bond } of pieces.sort((x, y) => x.z - y.z)) {
      const depth = Math.min(1, Math.max(0, 0.5 + z / (2 * radius)));
      if (b) {
        ctx.lineWidth = scale * (bond ? 0.22 : 1.45);
        ctx.strokeStyle =
          "hsl(" + (index ? 213 : 172) + " 58% " + (20 + depth * 54) + "%)";
        if (bond) ctx.strokeStyle = "#8ba9bd";
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      } else {
        ctx.fillStyle = "hsl(39 97% " + (46 + depth * 34) + "%)";
        ctx.beginPath();
        if (protein)
          ctx.fillStyle = {
            O: "#ff716a",
            C: "#62cfc4",
            N: "#72a7ff",
            H: "#f1f5ff",
            S: "#faca57",
          }[protein];
        const r = (frame ? (protein === "H" ? 0.23 : 0.43) : 1.3) * scale;
        if (protein) {
          const light = ctx.createRadialGradient(
            a[0] - r * 0.35,
            a[1] - r * 0.35,
            0,
            a[0],
            a[1],
            r,
          );
          light.addColorStop(0, "#fff");
          light.addColorStop(0.38, ctx.fillStyle);
          light.addColorStop(1, "#203441");
          ctx.fillStyle = light;
        }
        ctx.arc(a[0], a[1], r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = "#fff";
    const length = scale > 30 ? 5 : 10;
    ctx.fillRect(22, 399, scale * length, 3);
    ctx.font = "20px system-ui";
    ctx.fillText(length / 10 + " nm", 22, 389);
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
  return {
    animate(next) {
      frame = next;
      draw();
    },
    reset(i, close) {
      frame = null;
      index = i;
      zoom = close ? 3 : 1;
      yaw = 0.4;
      pitch = 0.25;
      draw();
    },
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
<div class="switchDomain"><button id="mdPlay">Play MD</button><button id="mdStep">+10 fs</button><button id="mdReset">Reset</button></div>
<input type="range" id="mdTime" aria-label="Molecular trajectory" min="0" max="100" value="0">
<div id="mdInfo" class="enzymeHint">Pocket MD · 310 K · independent clock</div>
 <div class="enzymeHint">Drag to rotate · Scroll to zoom · Reset for Cα trace</div>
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
  const { reset, animate } = orbit(canvas);
  const play = viewer.querySelector("#mdPlay"),
    info = viewer.querySelector("#mdInfo");
  const slider = viewer.querySelector("#mdTime"),
    crystal = viewer.querySelector(".crystal");
  let system = null,
    tick = 0;
  slider.oninput = () => {
    pause();
    advance(0);
    pause();
  };
  function pause() {
    cancelAnimationFrame(tick);
    tick = 0;
    play.textContent = system
      ? +slider.value === 100
        ? "Replay MD"
        : "Resume MD"
      : "Play MD";
  }
  function advance(step = 1) {
    if (!system) {
      reset(index, false);
      system = trajectory(index);
      crystal.textContent =
        "OpenMM · protein only · " +
        system.total.toLocaleString("en-US") +
        " atoms";
      buttons[2].setAttribute("aria-pressed", "false");
      close = false;
    }
    slider.value = String(Math.min(100, Number(slider.value) + step));
    const state = system.sample(+slider.value);
    animate(state);
    info.textContent =
      state.ps.toFixed(2) +
      " ps · RMS displacement " +
      state.rms.toFixed(2) +
      " Å · 310 K · " +
      state.elements.length +
      " pocket atoms";
  }
  function run() {
    if (!canvas.isConnected || !canvas.getClientRects().length) return pause();
    advance();
    if (+slider.value === 100) return pause();
    play.textContent = "Pause MD";
    tick = requestAnimationFrame(run);
  }
  play.onclick = () => {
    if (tick) return pause();
    if (+slider.value === 100) slider.value = "0";
    run();
  };
  viewer.querySelector("#mdStep").onclick = () => {
    pause();
    advance();
    pause();
  };
  viewer.querySelector("#mdReset").onclick = () => choose(index);
  canvas.remove();
  const buttons = viewer.querySelectorAll(".switchDomain:first-child button"),
    rows = viewer.querySelectorAll("tbody tr");
  let index = initial?.domain ?? 0,
    close = false;
  function choose(i) {
    system = null;
    slider.value = "0";
    pause();
    info.textContent = "Pocket MD · 310 K · independent clock";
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
    pause();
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
    pause,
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
