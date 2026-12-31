import wallAcyl from "./humanAcylationWallScan.json" with { type: "json" };
import wallHydro from "./humanDeacylationWallScan.json" with { type: "json" };
import { forcePanel, drawForce } from "./forcePanel.js";
import trypsinReferences from "./trypsinReferences.json" with { type: "json" };
import deacylationScan from "./deacylationScan.json" with { type: "json" };
import humanDeacylationScan from "./humanDeacylationScan.json" with { type: "json" };
import humanTrypsinAudit from "./humanTrypsinAudit.json" with { type: "json" };
import humanAcylationScan from "./humanAcylationScan.json" with { type: "json" };
import acylationScan from "./acylationScan.json" with { type: "json" };
import elastaseScan from "./elastaseScan.json" with { type: "json" };
import trypsinScan from "./trypsinScan.json" with { type: "json" };
import amylaseScan from "./amylaseScan.json" with { type: "json" };
import { amylasePanel } from "./amylase.js";
import { pocketCheck, frozenShell } from "./pocketCheck.js";
import activeSites from "./activeSites.json" with { type: "json" };
import { contactPanel } from "./contacts.js";
import reactions from "./reactions.json" with { type: "json" };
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
    const scale = frame
      ? (frame.scale ?? (frame.site ? 27 : frame.pairs ? 49 : 18)) * zoom
      : (195 * zoom) / radius;
    const origin = frame
      ? (frame.overviewCenter?.map((v) => v * Math.max(0, 2 - zoom)) ?? [
          0, 0, 0,
        ])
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
      if (frame.shell) {
        const env = frame.shell.map((a) => project(a.point));
        ctx.save();
        ctx.lineWidth = 2.5;
        for (let j = 0; j < env.length; j++) {
          const atom = frame.shell[j],
            [x, y, z] = env[j];
          ctx.globalAlpha = Math.max(0.16, Math.min(0.55, 0.32 + z * 0.035));
          ctx.strokeStyle = "#8caccb";
          for (let i = 0; i < j; i++) {
            const prev = frame.shell[i];
            if (prev.residue !== atom.residue) continue;
            const len = Math.hypot(
              ...prev.point.map((v, k) => v - atom.point[k]),
            );
            if (
              len > (prev.element === "S" || atom.element === "S" ? 1.96 : 1.78)
            )
              continue;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(env[i][0], env[i][1]);
            ctx.stroke();
          }
          ctx.fillStyle =
            atom.element === "O"
              ? "#ff8684"
              : atom.element === "N"
                ? "#89b0ff"
                : "#98b7c8";
          ctx.beginPath();
          ctx.arc(x, y, 0.18 * scale, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      const points = frame.points.map(project);
      for (const [i, j, order] of frame.bonds) {
        const a = points[i],
          b = points[j];
        const role = frame.pairs?.findIndex(
          ([x, y]) => (i === x && j === y) || (i === y && j === x),
        );
        if (order !== undefined && order < 0.08) continue;
        pieces.push({ a, b, z: (a[2] + b[2]) / 2, bond: true, role, order });
      }
      points.forEach((a, i) =>
        pieces.push({
          a,
          z: a[2],
          protein: frame.elements[i],
          color:
            frame.neighbor === i
              ? "#ffbf54"
              : (frame.colors?.[i] ??
                (i < frame.ligand
                  ? "#ffbf54"
                  : i >= frame.dry
                    ? "#61d8ff"
                    : null)),
        }),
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
    for (const { a, b, z, protein, color, bond, role, order } of pieces.sort(
      (x, y) => x.z - y.z,
    )) {
      const depth = Math.min(1, Math.max(0, 0.5 + z / (2 * radius)));
      if (b) {
        ctx.lineWidth = scale * (bond ? 0.22 : 1.45);
        ctx.strokeStyle =
          "hsl(" + (index ? 213 : 172) + " 58% " + (20 + depth * 54) + "%)";
        if (bond)
          ctx.strokeStyle =
            frame.protease && role >= 3
              ? role === 4
                ? "#64f8bd"
                : role === 3
                  ? "#cb9fff"
                  : "#8ba9bd"
              : role >= 0
                ? role % 2
                  ? "#64f8bd"
                  : "#ffbc52"
                : "#8ba9bd";
        if (order !== undefined) ctx.lineWidth = scale * 0.19 * order;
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
            F: "#99f250",
          }[protein];
        if (color) ctx.fillStyle = color;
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
    if (frame?.protease) {
      const [x, y] = project(frame.points[frame.proton]);
      ctx.save();
      ctx.strokeStyle = "#cb9fff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 0.37 * scale, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();
    }
    if (frame?.arrow) drawForce(ctx, project, frame);
    if (frame?.comparison) {
      ctx.save();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#ffb773";
      for (const { index, point } of frame.comparison.points) {
        const [x, y] = project(point),
          [u, v] = project(frame.points[index]);
        ctx.beginPath();
        ctx.moveTo(u, v);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.strokeRect(
          x - 0.33 * scale,
          y - 0.33 * scale,
          0.66 * scale,
          0.66 * scale,
        );
      }
      ctx.restore();
    }
    if (frame?.deposited) {
      ctx.save();
      ctx.strokeStyle = "#a5f7ff";
      ctx.lineWidth = 1.6;
      frame.deposited.forEach((point, i) => {
        if (!point) return;
        const [x, y] = project(point);
        const [u, v] = project(
          frame.points[
            !frame.inhibitor && i === frame.deposited.length - 1
              ? frame.water
              : i
          ],
        );
        ctx.beginPath();
        ctx.moveTo(u, v);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, 0.28 * scale, 0, 2 * Math.PI);
        ctx.stroke();
      });
      ctx.restore();
    }
    if (frame?.site || frame?.labels) {
      ctx.save();
      ctx.font = "bold 20px system-ui";
      if (frame.protease) {
        // Keep residue names clear of the catalytic pair during rotation.
        const anchors = frame.labels
          .map(([atom, name]) => {
            const [x, y] = project(frame.points[atom]);
            return { x, y, name };
          })
          .filter(
            ({ x, y }) =>
              x >= 0 && x <= canvas.width && y >= 0 && y <= canvas.height,
          );
        for (const left of [true, false]) {
          const column = anchors
            .filter((a) => a.x < canvas.width / 2 === left)
            .sort((a, b) => a.y - b.y);
          let previous = 0;
          for (const [i, { x, y, name }] of column.entries()) {
            const top = Math.min(
              Math.max(previous + 30, y + 6),
              canvas.height - 62 - 30 * (column.length - i - 1),
            );
            const width = ctx.measureText(name).width;
            const edge = left ? width + 16 : canvas.width - width - 16;
            ctx.strokeStyle = "#ffdf8688";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(edge, top - 7);
            ctx.stroke();
            ctx.strokeStyle = "#071421";
            ctx.lineWidth = 6;
            ctx.fillStyle = "#ffe290";
            const start = left ? 9 : canvas.width - width - 9;
            ctx.strokeText(name, start, top);
            ctx.fillText(name, start, top);
            previous = top;
          }
        }
      } else
        for (const [atom, name] of frame.labels ?? [
          [3, "Asp " + frame.site[0].split(" ").at(-1)],
          [10, "Asp " + frame.site[1].split(" ").at(-1)],
        ]) {
          const [x, y] = project(frame.points[atom]);
          ctx.lineWidth = 5;
          ctx.strokeStyle = "#071421";
          const preferred = (
            frame.labels
              ? x < project([0, 0, 0])[0] ||
                (x === project([0, 0, 0])[0] && atom === frame.selected.i)
              : x > 438
          )
            ? x - ctx.measureText(name).width - 20
            : x + 20;
          if (x < 0 || x > canvas.width || y < 0 || y > canvas.height) continue;
          const left = Math.max(
            9,
            Math.min(preferred, canvas.width - ctx.measureText(name).width - 9),
          );
          const top = Math.max(24, y - 10);
          ctx.strokeText(name, left, top);
          ctx.fillStyle = "#ffe290";
          ctx.fillText(name, left, top);
        }
      ctx.restore();
    }
    if (frame?.omitted) {
      const { point, index } = frame.omitted;
      const [x, y] = project(point);
      const [u, v] = project(frame.points[index]);
      ctx.save();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#ffca63";
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(u, v);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(x, y, 0.4 * scale, 0, 2 * Math.PI);
      ctx.fillStyle = "rgba(255,189,66,0.55)";
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(u, v, 0.54 * scale, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();
    }
    if (frame?.selected) {
      const { i, j } = frame.selected;
      const [a, b] = [i, j].map((k) => project(frame.points[k]));
      ctx.save();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      for (const p of [a, b]) {
        ctx.beginPath();
        ctx.arc(p[0], p[1], scale * 0.57, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.setLineDash([6, 5]);
      ctx.moveTo(...a.slice(0, 2));
      ctx.lineTo(...b.slice(0, 2));
      ctx.stroke();
      if (frame.tracked) {
        ctx.setLineDash([]);
        ctx.font = "bold 20px system-ui";
        ctx.strokeStyle = "#071421";
        ctx.lineWidth = 6;
        ctx.fillStyle = "#fff";
        const leftFirst = a[0] <= b[0];
        for (const [p, k, left] of [
          [a, i, leftFirst],
          [b, j, !leftFirst],
        ]) {
          const name = frame.elements[k] + (k + 1);
          const x = p[0] + (left ? -ctx.measureText(name).width - 16 : 16);
          ctx.strokeText(name, x, p[1] + 7);
          ctx.fillText(name, x, p[1] + 7);
        }
      }
      ctx.restore();
    }
    ctx.fillStyle = "#fff";
    const length = scale > 90 ? 1 : scale > 30 ? 5 : 10;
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
      if (next.labels && !frame?.labels) {
        yaw = next.elastase ? 1.5 : next.protease ? 0.14 : 1.33;
        pitch = next.elastase ? 0.08 : next.protease ? -0.95 : -0.3;
      }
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
 <button id="amylaseToggle">α-Amylase · trapped intermediate</button><button id="reactionToggle" aria-pressed="false">Hydrolysis · bond changes</button>
 <div class="domainName"></div>
 <div class="scanStage">
 <canvas width="560" height="424" aria-label="Rotatable enzyme backbone"></canvas>
 <div id="omittedField" hidden>
 <label>SPINK1 contact<select aria-label="Restored atom"><option value="nearest">Nearest restored atom</option></select></label>
 <output></output>
 <small>Gold · omitted inhibitor atom and distance guide. No force or bond is applied.</small>
 </div></div>
<div id="bondScan" hidden>
 <select aria-label="Hydrolysis model"><option value="0">Carbohydrate · acetal</option><option value="1">Protein · amide</option><option value="2">Fat · ester</option><optgroup label="α-Maltose · active-site models"><option value="3">ntMGAM · 1 · intermediate</option><option value="4">ntMGAM · 2 · water attack</option><option value="5">ntSI · 1 · intermediate</option><option value="6">ntSI · 2 · water attack</option></optgroup><optgroup label="Pancreatic α-amylase"><option value="7">3IJ7 model · water attack</option></optgroup><optgroup label="Human trypsin"><option value="12">7QE8 · modeled peptide acylation</option><option value="13">7QE8 · modeled ester hydrolysis</option></optgroup><optgroup label="Bovine trypsin"><option value="10">2PTC · forced peptide acylation</option><option value="11">2PTC · ester hydrolysis</option><option value="8">3VPK · acyl ester hydrolysis</option></optgroup><optgroup label="Porcine elastase"><option value="9">1QIX · peptide ester hydrolysis</option></optgroup></select>
 <div id="cyclePanel" hidden><button id="cycleMode" aria-pressed="false">Link both stages</button><output id="cyclePhase"></output>
<small>At the boundary 72 atoms carry over. A 10-atom amine leaves with H59. Modeled water enters with O73 and H74–75. Exchange and relaxation are discrete.</small>
<div id="wallStudy" hidden><button aria-pressed="false">Thr40 repulsion</button>
<small>Compare independent minimizations at the same imposed step. A fixed Thr40 oxygen repels six restored atoms. This restraint is a sensitivity test.</small>
<output></output></div>
<div id="cycleCompare" hidden>
<div class="switchDomain"><button data-ref="2AGE" aria-pressed="false">2AGE · ester</button><button data-ref="3FP7" aria-pressed="false">3FP7 · product</button></div>
<small id="cycleDistances"></small></div></div>
 <output id="trackedBond" hidden></output>
 <div id="trypsinDetails" hidden><strong></strong>
 <small id="attackGeometry"></small>
 <button id="trypsinReference" aria-pressed="false">Show crystal positions</button>
 <small>Violet marks the transferred hydrogen. Cyan rings mark deposited heavy atoms. Lines connect modeled positions. <a href="https://doi.org/10.2210/pdb3VPK/pdb" target="_blank" rel="noopener">3VPK ↗</a></small></div>
 <div class="switchDomain"><button id="playScan">Play scan</button><button id="resetScan">Reset scan</button></div>
 <input type="range" aria-label="Reaction coordinate" min="0" max="24" value="0">
 <svg id="orderPlot" role="img" aria-label="Breaking and forming heavy atom bond orders" viewBox="0 0 260 64"></svg><small>Select a pair to track its distance and bond order. Select again to clear.</small><div id="bondReadout"></div>
<div id="chargeView" hidden><button id="chargeMap" aria-pressed="false">Show partial charges</button>
<div hidden><small>Red − · neutral white · blue + · ±0.8 e<br>GFN2-xTB cluster only</small><table><thead><tr><th>Atom</th><th>q (e)</th><th>Δ from start</th></tr></thead><tbody></tbody></table></div></div>
 <div class="enzymeHint">Wiberg bond orders · GFN2-xTB · implicit water<br><span id="scanNote"></span><button id="shellView" aria-pressed="true" hidden>Hide protein shell</button><div id="pocketDistance"></div> A dash indicates an unreported bond order. Steps do not represent elapsed time. Drag to rotate.</div></div>
 <div id="amylaseStudy" hidden></div><div id="contactPanel" hidden><label>Nearest inhibitor contact<select aria-label="Crystal contact"></select></label><label><input type="checkbox" checked> Water oxygens</label> · <span></span><div class="enzymeHint">Gold inhibitor · cyan water · white distance guide. Geometric contacts within 3.5 Å.</div><button id="siteChemistry">Model active-site reaction</button></div><div id="proteinView"><div class="crystal"></div>
<div class="switchDomain"><button id="mdPlay">Play MD</button><button id="mdStep">+10 fs</button><button id="mdReset">Reset</button></div>
<input type="range" id="mdTime" aria-label="Molecular trajectory" min="0" max="100" value="0">
<div id="mdInfo" class="enzymeHint">Pocket MD · 310 K · independent clock</div>
 <div class="enzymeHint">Drag to rotate · Scroll to zoom · Reset for Cα trace</div>
 <table id="substrateRates"><thead><tr><th>Substrate</th><th>Km</th><th>kcat</th><th>mg/min</th></tr></thead>
 <tbody><tr><td>Maltose</td><td></td><td></td><td></td></tr><tr><td>Isomaltose</td><td></td><td></td><td></td></tr></tbody></table>
 <div class="enzymeHint">Km in mM · kcat in s⁻¹ · <a href="https://doi.org/10.1074/jbc.M109.078980" target="_blank" rel="noopener">Assay at pH 6.5, 37 °C ↗</a></div>
 <div class="brushRate"></div><div class="enzymeHint">Estimated starch equivalents · whole meal</div></div>`;
  box.append(viewer);
  const toggle = document.createElement("button");
  toggle.id = "brushToggle";
  toggle.textContent = "3D";
  toggle.title = "Explore brush-border enzymes";
  toggle.setAttribute("aria-label", toggle.title);
  box.querySelector(".enzymeHead button").after(toggle);
  const canvas = viewer.querySelector("canvas");
  const contactPanelElement = viewer.querySelector("#omittedField");
  const contactAtom = contactPanelElement.querySelector("select");
  for (const i of humanAcylationScan.restored)
    contactAtom.add(new Option(humanAcylationScan.labels[i], String(i)));
  contactAtom.add(new Option("Hide contact guide", "off"));
  contactAtom.onchange = () => renderScan();
  const { reset, animate } = orbit(canvas);
  const displayContacts = contactPanel(viewer, animate);
  const amylase = viewer.querySelector("#amylaseStudy"),
    amylaseToggle = viewer.querySelector("#amylaseToggle"),
    displayAmylase = amylasePanel(amylase, animate);
  const play = viewer.querySelector("#mdPlay"),
    info = viewer.querySelector("#mdInfo");
  const slider = viewer.querySelector("#mdTime"),
    crystal = viewer.querySelector(".crystal");
  const rx = viewer.querySelector("#bondScan"),
    protein = viewer.querySelector("#proteinView"),
    switcher = viewer.querySelector("#reactionToggle"),
    select = rx.querySelector("select"),
    coord = rx.querySelector("input"),
    runScan = rx.querySelector("#playScan");
  let tracked = -1,
    currentModel;
  const readout = rx.querySelector("#bondReadout"),
    tracking = rx.querySelector("#trackedBond");
  const cyclePanel = rx.querySelector("#cyclePanel"),
    cycleMode = rx.querySelector("#cycleMode");
  let scanTimer,
    linked = false;
  cycleMode.onclick = () => {
    stopScan();
    const next =
      (+coord.value % 25) +
      (!linked && ["11", "13"].includes(select.value) ? 25 : 0);
    linked = !linked;
    coord.max = linked ? "49" : "24";
    coord.value = String(next);
    renderScan();
  };
  function stopScan() {
    clearInterval(scanTimer);
    scanTimer = null;
    runScan.textContent = "Play scan";
  }
  const crystalToggle = rx.querySelector("#trypsinReference");
  let referenceCode = "";
  const compare = rx.querySelector("#cycleCompare");
  for (const b of compare.querySelectorAll("button"))
    b.onclick = () => {
      referenceCode = referenceCode === b.dataset.ref ? "" : b.dataset.ref;
      renderScan();
    };
  let showCrystal = false;
  crystalToggle.onclick = () => {
    showCrystal = !showCrystal;
    crystalToggle.setAttribute("aria-pressed", String(showCrystal));
    crystalToggle.textContent = showCrystal
      ? "Hide crystal positions"
      : "Show crystal positions";
    renderScan();
  };
  const shellToggle = rx.querySelector("#shellView");
  let shellShown = true;
  shellToggle.onclick = () => {
    shellShown = !shellShown;
    shellToggle.setAttribute("aria-pressed", String(shellShown));
    shellToggle.textContent = shellShown
      ? "Hide protein shell"
      : "Show protein shell";
    renderScan();
  };
  const chargeView = rx.querySelector("#chargeView"),
    chargeToggle = rx.querySelector("#chargeMap");
  let chargesShown = false;
  chargeToggle.onclick = () => {
    chargesShown = !chargesShown;
    chargeToggle.setAttribute("aria-pressed", String(chargesShown));
    chargeToggle.textContent = chargesShown
      ? "Show element colors"
      : "Show partial charges";
    renderScan();
  };
  const forceStudy = forcePanel(rx.querySelector("#bondReadout"), renderScan);
  const study = rx.querySelector("#wallStudy");
  const wallButton = study.querySelector("button");
  let wall = false;
  wallButton.onclick = () => {
    wall = !wall;
    wallButton.setAttribute("aria-pressed", String(wall));
    renderScan();
  };
  function renderScan() {
    const acylModel = wall ? wallAcyl : humanAcylationScan;
    const hydroModel = wall ? wallHydro : humanDeacylationScan;
    const local = +coord.value % 25;
    if (linked) {
      const base = +select.value >= 12 ? 12 : 10;
      select.value = String(base + Number(+coord.value >= 25));
    }
    const model = [
        ...reactions,
        ...activeSites,
        amylaseScan,
        trypsinScan,
        elastaseScan,
        acylationScan,
        deacylationScan,
        acylModel,
        hydroModel,
      ][+select.value],
      frame = model.frames[local];
    const pancreatic = model === amylaseScan;
    const elastase = model === elastaseScan;
    const human = model === acylModel || model === hydroModel;
    const acylation = model === acylationScan || model === acylModel;
    const serine = human ? "Ser200" : "Ser195",
      histidine = human ? "His63" : "His57";
    const deacylation = model === deacylationScan || model === hydroModel;
    const inhibitor = acylation || deacylation;
    const protease = model === trypsinScan || elastase || inhibitor;
    cyclePanel.hidden = !inhibitor;
    compare.hidden = !deacylation || human;
    const comparison = !compare.hidden
      ? trypsinReferences[referenceCode]
      : null;
    for (const b of compare.querySelectorAll("button"))
      b.setAttribute("aria-pressed", String(referenceCode === b.dataset.ref));
    if (!compare.hidden) {
      const display = compare.querySelector("#cycleDistances");
      display.replaceChildren();
      if (comparison) {
        const source = document.createElement("a");
        source.href = "https://www.rcsb.org/structure/" + referenceCode;
        source.target = "_blank";
        source.rel = "noopener";
        source.textContent = referenceCode + " ↗";
        const description =
          referenceCode === "2AGE"
            ? "Bovine trypsin · different acyl ligand. X 526 is water."
            : "Rat S195A · cleaved inhibitor. O/OXT assigned by name, not atom origin.";
        display.append(
          source,
          " · " +
            description +
            " Orange squares · backbone RMSD " +
            comparison.rms.toFixed(3) +
            " Å",
        );
        for (const { point, index, label } of comparison.points) {
          const separation = Math.hypot(
            ...point.map((v, j) => v - frame.points[index][j]),
          );
          display.append(
            document.createElement("br"),
            model.elements[index] +
              (index + 1) +
              " ↔ " +
              label +
              " · " +
              separation.toFixed(3) +
              " Å",
          );
        }
      }
    }
    cycleMode.setAttribute("aria-pressed", String(linked));
    cycleMode.textContent = linked ? "Use single stage" : "Link both stages";
    if (inhibitor)
      rx.querySelector("#cyclePhase").textContent =
        (acylation ? "1 · Acylation" : "2 · Deacylation") +
        " · " +
        (local + 1) +
        "/25";
    coord.setAttribute(
      "aria-valuetext",
      inhibitor ? rx.querySelector("#cyclePhase").textContent : String(local),
    );
    const atom = (i) => model.elements[i] + (i + 1);
    const pairLabel = ([a, b]) => atom(a) + "–" + atom(b);
    const separation = ([a, b]) =>
      Math.hypot(...frame.points[a].map((v, k) => v - frame.points[b][k]));
    if (currentModel !== model) {
      // Preserve a selected pair only when both atom identities survive exchange.
      const oldPair =
        (linked ||
          (human &&
            currentModel?.code === model.code &&
            currentModel.elements.length === model.elements.length)) &&
        currentModel?.pairs[tracked];
      const parent = (m, i) => (m.parentIndices ? m.parentIndices[i] : i);
      const ids = oldPair && oldPair.map((i) => parent(currentModel, i));
      tracked =
        ids && !ids.includes(null)
          ? model.pairs.findIndex((pair) =>
              pair.every((i) => ids.includes(parent(model, i))),
            )
          : -1;
      currentModel = model;
      readout.replaceChildren(
        ...model.pairs.map((pair, i) => {
          const row = document.createElement("div");
          const button = document.createElement("button");
          button.type = "button";
          const action = protease
            ? ["Break", "Form", "Break", "Relay", "Form", "Acyl", "Gly", "Ser"][
                i
              ]
            : i % 2
              ? "Form"
              : "Break";
          button.textContent = action + " " + pairLabel(pair);
          button.onclick = () => {
            tracked = tracked === i ? -1 : i;
            renderScan();
          };
          row.append(
            button,
            document.createElement("span"),
            document.createElement("span"),
          );
          return row;
        }),
      );
    }
    model.pairs.forEach((pair, i) => {
      const [button, distance, order] = readout.children[i].children;
      button.setAttribute("aria-pressed", String(i === tracked));
      distance.textContent = separation(pair).toFixed(2) + " Å";
      order.textContent = frame.order[i] ? frame.order[i].toFixed(2) : "—";
    });
    const target = model.pairs[tracked];
    tracking.hidden = !target;
    if (target)
      tracking.textContent =
        pairLabel(target) +
        " · " +
        separation(target).toFixed(3) +
        " Å · WBO " +
        (frame.order[tracked] ? frame.order[tracked].toFixed(3) : "—");
    const proton = protease ? model.pairs[2][1] : null;
    const water = protease ? model.pairs[2][0] : null;
    const site = !!model.residues;
    const details = rx.querySelector("#trypsinDetails");
    details.hidden = !protease;
    if (protease) {
      const angle = (xyz, w) => {
        const vector = (i) => xyz[i].map((x, j) => x - xyz[20][j]);
        const a = vector(w),
          b = vector(21);
        const dot =
          a.reduce((sum, x, k) => sum + x * b[k], 0) /
          (Math.hypot(...a) * Math.hypot(...b));
        return (
          (Math.acos(Math.max(-1, Math.min(1, dot))) * 180) /
          Math.PI
        ).toFixed(1);
      };
      details.querySelector("#attackGeometry").textContent =
        (acylation ? serine + " O–C21–O22 · " : "Water O–C21–O22 · ") +
        angle(frame.points, water) +
        (deacylation
          ? "° modeled · no crystal water reference"
          : human
            ? "° modeled · Ser Oγ restored from 1TRN"
            : "° modeled · " +
              angle(
                model.deposited,
                acylation ? 19 : model.deposited.length - 1,
              ) +
              "° crystal");
      const source = details.querySelector("a");
      source.href = "https://doi.org/10.2210/pdb" + model.code + "/pdb";
      source.textContent = model.code + " ↗";
      details.querySelector("strong").textContent =
        local < 12
          ? (acylation ? serine + " attack · H" : "Water attack · H") +
            (proton + 1) +
            " moves toward " +
            histidine
          : local === 12
            ? "Tetrahedral model · " + histidine + " holds H" + (proton + 1)
            : acylation
              ? "Peptide cleavage · H" +
                (proton + 1) +
                " moves toward " +
                (human ? "Ile42" : "Ala16")
              : "Ester cleavage · H" + (proton + 1) + " moves toward " + serine;
    }
    rx.querySelector("#bondReadout").classList.toggle("trypsin", protease);
    switcher.textContent = pancreatic
      ? "Return to 3IJ7 structure"
      : protease
        ? "Return to brush border"
        : "Return to protein";
    shellToggle.hidden = human || (!site && !pancreatic && !protease);
    chargeView.hidden = !frame.charges;
    chargeView.lastElementChild.hidden = !chargesShown;
    let colors;
    if (frame.charges && chargesShown) {
      colors = frame.charges.map(
        (q) =>
          "hsl(" +
          (q < 0 ? 3 : 219) +
          " 90% " +
          (98 - 47 * Math.min(1, Math.abs(q) / 0.8)) +
          "%)",
      );
      const signed = (n) => (n >= 0 ? "+" : "−") + Math.abs(n).toFixed(3);
      chargeView.querySelector("tbody").innerHTML = [
        ...new Set(model.pairs.flat()),
      ]
        .map((i) => {
          const q = frame.charges[i];
          return (
            '<tr><th scope="row">' +
            model.elements[i] +
            (i + 1) +
            "</th><td>" +
            signed(q) +
            "</td><td>" +
            signed(q - model.frames[0].charges[i]) +
            "</td></tr>"
          );
        })
        .join("");
    }
    const shell =
      !human && (site || pancreatic || protease)
        ? frozenShell(model, frame)
        : null;
    const near = shell ? pocketCheck(model, frame, shell) : null;
    const stageName = deacylation ? "humanDeacylation" : "humanAcylation";
    const scanKey = stageName + (wall ? "Wall" : "");
    study.hidden = !human;
    const audit = human ? humanTrypsinAudit[scanKey][local] : null;
    if (human) {
      const nearest = (key) =>
        humanTrypsinAudit[key][local].distance.toFixed(2);
      study.querySelector("output").textContent =
        "Closest contact · baseline " +
        nearest(stageName) +
        " Å · restrained " +
        nearest(stageName + "Wall") +
        " Å";
    }
    const contact = audit;
    const guide =
      human && contactAtom.value !== "off"
        ? audit.contacts.find(
            (c) =>
              c.index ===
              (contactAtom.value === "nearest"
                ? audit.index
                : Number(contactAtom.value)),
          )
        : null;
    contactPanelElement.hidden = !human;
    contactPanelElement.querySelector("output").textContent = guide
      ? model.labels[guide.index] +
        " ↔ " +
        guide.label +
        " · " +
        guide.distance.toFixed(2) +
        " Å · " +
        (guide.crystal === null
          ? "7QE8 lacks Ser Oγ"
          : "7QE8 " + guide.crystal.toFixed(2) + " Å") +
        (guide.distance < 2.5 ? " · possible overlap" : "")
      : "";
    const hint = contactPanelElement.querySelector("small");
    hint.hidden = !guide;
    hint.textContent = wall
      ? "Gold · crystal neighbor. Thr40 Oγ1 repulsion enabled."
      : "Gold · omitted inhibitor atom and distance guide. No force or bond is applied.";
    rx.querySelector("#pocketDistance").textContent = contact
      ? "Restored " +
        model.labels[contact.index] +
        " ↔ omitted crystal " +
        contact.label +
        " · " +
        contact.distance.toFixed(2) +
        (wall
          ? " Å. Fixed Thr40 Oγ1 restraint applied."
          : " Å. Omitted atoms exert no force.")
      : near
        ? "Closest shell atom · " +
          near.residue +
          " " +
          near.name +
          " (gold) ↔ " +
          model.elements[near.i] +
          (near.i + 1) +
          " · " +
          near.distance.toFixed(2) +
          " Å. " +
          (near.distance < 2.5 ? "Possible overlap. " : "") +
          (pancreatic || protease
            ? "Crystal neighbors · display only. Max gradient "
            : "Frozen shell · short-range repulsion. Max gradient ") +
          frame.maxGradient.toExponential(2) +
          " Eₕ/Å."
        : "";
    animate({
      ...frame,
      arrow: forceStudy(
        human
          ? scanKey
          : ["amylase", "trypsin", "elastase", "acylation", "deacylation"][
              +select.value - 7
            ],
        local,
      ),
      points: near ? [...frame.points, near.point] : frame.points,
      elements: near ? [...model.elements, near.element] : model.elements,
      colors,
      shell: shellShown ? shell : null,
      omitted: guide,
      neighbor: near ? model.elements.length : null,
      tracked: !!target,
      selected: target
        ? { i: target[0], j: target[1] }
        : near
          ? { i: near.i, j: model.elements.length }
          : null,
      pairs: model.pairs,
      inhibitor,
      comparison,
      scale: inhibitor ? 20 : protease ? 23 : pancreatic ? 26 : undefined,
      protease,
      elastase,
      water,
      proton,
      deposited: protease && showCrystal ? model.deposited : null,
      labels: protease
        ? [
            [0, histidine],
            [6, human ? "Asp107" : "Asp102"],
            [17, serine],
            [13, human ? "Gly198" : "Gly193"],
            ...(deacylation
              ? [
                  [22, human ? "Lys41" : "Lys15"],
                  [31, human ? "Asp194" : "Asp189"],
                ]
              : acylation
                ? [
                    [22, human ? "Lys41" : "Lys15"],
                    [27, human ? "Ile42" : "Ala16"],
                    [34, human ? "Asp194" : "Asp189"],
                  ]
                : []),
          ]
        : pancreatic
          ? [
              [2, "Asp197"],
              [8, "Glu233"],
              [12, "Asp300"],
            ]
          : undefined,
      site: model.residues,
    });
    rx.querySelector("#scanNote").textContent = human
      ? deacylation
        ? "Human trypsin · modeled water attack on the preceding SPINK1-derived ester. The amine exits before the water enters. 7QE8 positions are available for retained deposited atoms."
        : "Human trypsin with SPINK1 · forced Lys41–Ile42 acylation. 7QE8 has S200A and a displaced His63. The active Ser oxygen and His rotamer come from 1TRN. The crystal overlay shows 7QE8 heavy atoms. Steps represent imposed geometries in a truncated cluster."
      : deacylation
        ? "2PTC · forced hydrolysis of the preceding Lys15 ester. Modeled O73 attacks C21. His57 relays H74 to Ser195. The water replaces the removed amine in a truncated inhibitor model. No reaction time or measured turnover."
        : acylation
          ? "2PTC · bovine trypsin bound to a protein inhibitor. Forced acylation of the Lys15–Ala16 bond. Ser195 O20 adds to C21. His57 N6 relays H59 to N27. Implicit solvent and capped fragments. This is a hypothetical path, not observed inhibitor turnover. The 3VPK ester model uses a different ligand."
          : elastase
            ? "Porcine pancreatic elastase · truncated β-casomorphin-7. Water O66 attacks Ile7 C21. His57 N6 relays H67 to Ser195 O20. Restrained model in implicit water. Crystal neighbors are visual references. No human isoform, meal rate or reaction time inferred."
            : protease
              ? "Bovine trypsin · restrained deacylation. Ser195 O20 releases C21 as water O50 adds. His57 N6 transfers H51. N13 and N17 mark the Gly193 and Ser195 backbone donors. Truncated acyl analogue, capped residues and implicit solvent. No meal rate or physical time. "
              : pancreatic
                ? "Restrained model · C15 releases Asp197 O3 as water O47 adds. H48 moves to Glu233 O9. Three capped residues, truncated fluorinated sugar and modeled water. Neighbors exert no forces. "
                : site
                  ? "α-Maltose model · two capped Asp groups · restrained attack. " +
                    (model.step === 1
                      ? "Intermediate forms as glucose leaves."
                      : "Water replaces glucose between scans. The catalyst is regenerated.")
                  : "Constrained models without enzyme.";

    viewer.querySelector(".domainName").textContent = human
      ? "Human trypsin · 7QE8 " +
        (deacylation ? "deacylation" : "acylation") +
        (wall ? " · Thr40 repulsion" : " model")
      : deacylation
        ? "Trypsin · 2PTC deacylation"
        : acylation
          ? "Trypsin · 2PTC acylation"
          : elastase
            ? "Elastase · 1QIX model"
            : protease
              ? "Trypsin · 3VPK model"
              : pancreatic
                ? "α-Amylase · modeled water attack"
                : site
                  ? model.code + " · " + model.residues.join(" / ")
                  : ["Dimethoxymethane", "N-methylacetamide", "Methyl acetate"][
                      +select.value
                    ] + " + H₂O";
    const extent = Number(coord.max);
    const x = 5 + (250 * coord.value) / extent;
    const plot = linked
      ? [
          ...(human ? acylModel : acylationScan).frames,
          ...(human ? hydroModel : deacylationScan).frames,
        ]
      : model.frames;
    rx.querySelector("#orderPlot").innerHTML =
      '<path stroke="#455f72" d="M5 16H255M5 59H255"/>' +
      [0, 1]
        .map(
          (i) =>
            '<path fill="none" stroke="' +
            (i ? "#64f8bd" : "#ffbc52") +
            '" stroke-width="2" d="' +
            plot
              .map((f, j) =>
                f.order[i]
                  ? (plot[j - 1]?.order[i] && j !== 25 ? "L" : "M") +
                    [5 + (250 * j) / extent, 59 - 42 * f.order[i]].join(",")
                  : "",
              )
              .join(" ") +
            '"/>',
        )
        .join("") +
      '<path stroke="#fff" d="M' +
      x +
      ' 2V61"/>';
  }
  function startScan() {
    amylase.hidden = true;
    switcher.hidden = false;
    amylaseToggle.hidden = true;
    displayContacts(index, false);
    pause();
    reset(index, false);
    linked = false;
    referenceCode = "";
    coord.max = "24";
    coord.value = "0";
    rx.hidden = false;
    viewer.scrollTop = 0;
    protein.hidden = true;
    switcher.setAttribute("aria-pressed", "true");
    switcher.textContent = "Return to protein";
    buttons.forEach((b) => b.setAttribute("aria-pressed", "false"));
    renderScan();
  }
  switcher.onclick = () =>
    rx.hidden
      ? startScan()
      : +select.value === 7
        ? openAmylase()
        : choose(index);
  amylase.querySelector("#waterAttack").onclick = () => {
    select.value = "7";
    startScan();
  };
  viewer.querySelector("#siteChemistry").onclick = () => {
    select.value = String(3 + 2 * index);
    startScan();
  };
  select.onchange = startScan;
  rx.querySelector("#resetScan").onclick = () => {
    if (!linked) return startScan();
    stopScan();
    coord.value = "0";
    renderScan();
  };
  coord.oninput = () => {
    stopScan();
    renderScan();
  };
  runScan.onclick = () => {
    if (scanTimer) return stopScan();
    if (coord.value === coord.max) {
      coord.value = "0";
      renderScan();
    }
    runScan.textContent = "Pause scan";
    scanTimer = setInterval(() => {
      if (!canvas.isConnected || !canvas.getClientRects().length)
        return stopScan();
      coord.stepUp();
      renderScan();
      if (coord.value === coord.max) stopScan();
    }, 180);
  };
  let system = null,
    tick = 0;
  slider.oninput = () => {
    pause();
    advance(0);
    pause();
  };
  function pause() {
    stopScan();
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
      displayContacts(index, false);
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
  viewer.querySelector("#mdReset").onclick = () => {
    close = false;
    choose(index);
  };
  canvas.remove();
  const buttons = viewer.querySelectorAll(".switchDomain:first-child button"),
    rows = viewer.querySelectorAll("#substrateRates tbody tr");
  let index = initial?.domain ?? 0,
    close = false;
  function choose(i) {
    amylase.hidden = true;
    amylaseToggle.hidden = false;
    switcher.hidden = false;
    amylaseToggle.textContent = "α-Amylase · trapped intermediate";
    rx.hidden = true;
    protein.hidden = false;
    switcher.setAttribute("aria-pressed", "false");
    switcher.textContent = "Hydrolysis · bond changes";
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
    reset(i, false);
    displayContacts(i, close);
    request();
  }
  function show(on) {
    pause();
    viewer.hidden = !on;
    if (on) viewer.querySelector(".scanStage").prepend(canvas);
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
  function openAmylase() {
    select.value = "0";
    switcher.setAttribute("aria-pressed", "false");
    if (viewer.hidden) show(true);
    pause();
    close = false;
    displayContacts(index, false);
    rx.hidden = protein.hidden = switcher.hidden = true;
    amylase.hidden = false;
    amylaseToggle.hidden = false;
    amylaseToggle.textContent = "Return to brush border";
    viewer.querySelector(".domainName").textContent =
      "Pancreatic α-amylase · 3IJ7";
    buttons.forEach((b) => b.setAttribute("aria-pressed", "false"));
    reset(index, false);
    displayAmylase();
    viewer.scrollTop = 0;
  }
  amylaseToggle.onclick = () =>
    amylase.hidden ? openAmylase() : choose(index);
  toggle.onclick = () => show(viewer.hidden);
  viewer.hidden = true;
  if (initial?.molecules) show(true);
  if (initial?.amylase) openAmylase();
  const rate = viewer.querySelector(".brushRate");
  return {
    pause,
    hide: () => show(false),
    openAmylase,
    openAcylation() {
      if (viewer.hidden) show(true);
      select.value = "10";
      startScan();
    },
    openElastase() {
      if (viewer.hidden) show(true);
      select.value = "9";
      startScan();
    },
    openHumanTrypsin() {
      if (viewer.hidden) show(true);
      select.value = "12";
      startScan();
    },
    openTrypsin() {
      if (viewer.hidden) show(true);
      select.value = "8";
      startScan();
    },
    save: () => ({
      domain: index,
      molecules: !viewer.hidden,
      amylase: !viewer.hidden && !amylase.hidden,
    }),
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
