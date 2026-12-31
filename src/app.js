import { vesselSeries, vesselNames } from "./vesselSeries.js";
import { liverPart, liverParts } from "./liverParts.js";
import {
  renalSeries,
  renalViews,
  kidneySide,
  renalMatch,
  areaSummary,
  kneeGroup,
} from "./atlasParts.js";
import { sourceConflict, pathCandidate, atlasPart } from "./atlasParts.js";
import { version } from "../package.json";
import { dissection, detachControls } from "./detach.js";
import { circulation, period } from "./circulation.js";
import { pumpPanel } from "./pumpPanel.js";
import { sectionSet } from "./sectionSet.js";
import {
  register,
  csv,
  registerBrowser,
  linkCandidates,
  surfaceLatin,
  candidateTerm,
} from "./register.js";
import { placePin, updatePins, clearPins, exportPins } from "./pins.js";
import {
  isAbdominal,
  isPassage,
  cycle,
  inspiration,
  expansion,
} from "./breathing.js";
import { cellControls, keyFor } from "./cellProfiles.js";
import { inspect, specimen } from "./microscopy.js";
import { fieldViewer, fieldSelection } from "./fields.js";
import { adipose } from "./adipose.js";
import { lumen } from "./lumen.js";
import { plate } from "./cells.js";
import { mapPoint, pairedPoint } from "./navigation.js";
import "./style.css";
import { body, colors, title, family, accompanies } from "./body.js";
import { profiles, thyroidInfo } from "./content.js";
import {
  createIcons,
  Fingerprint,
  Search,
  Columns2,
  Sun,
  CircleHelp,
  RotateCcw,
  Plus,
  Minus,
  Scan,
  Link2,
  Layers2,
  Ruler,
  MapPin,
  Camera,
  Activity,
  Play,
  Pause,
  Eye,
  EyeOff,
  Focus,
  Box,
} from "lucide";
import { Box3, Mesh, SphereGeometry, MeshBasicMaterial, Vector3 } from "three";
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const icons = () =>
  createIcons({
    icons: {
      Fingerprint,
      Search,
      Columns2,
      Sun,
      CircleHelp,
      RotateCcw,
      Plus,
      Minus,
      Scan,
      Link2,
      Layers2,
      Ruler,
      MapPin,
      Camera,
      Activity,
      Play,
      Pause,
      Eye,
      EyeOff,
      Focus,
      Box,
    },
  });
const icon = (name) => `<i data-lucide="${name}"></i>`;
const dot = (sys) => `<span class="dot" style="--c:${colors[sys]}"></span>`;
const systems = Object.keys(colors),
  dialog = $("dialog"),
  article = $("article");
let views = [],
  mode = "both",
  active = "f",
  linked = true,
  art = false,
  enabled = new Set(systems),
  isolated = false,
  selected,
  group = true,
  series = "",
  enlarged = false,
  measuring = false,
  point,
  playing = false,
  speed = 1,
  breathTime = 0,
  time = 0,
  dirty = true;
const hidden = new Set();
const fades = new Map();
const overlays = new Set();
const visible = () => views.filter((v) => mode === "both" || v.sex === mode);
let ready = false,
  scheduled = false;
function schedule() {
  if (!ready || scheduled) return;
  scheduled = true;
  requestAnimationFrame(loop);
}
function draw() {
  dirty = true;
  schedule();
}
// Both WebGL canvases preserve their drawing buffers. Camera changes can
// reuse the current pose and section geometry until model data changes.
const cameraViews = new Set();
function cameraChanged(view) {
  cameraViews.add(view);
  schedule();
  if (linked && mode === "both") {
    for (const peer of views) cameraViews.add(peer);
  }
}
let timeout;
function hint(msg, delay = 3600) {
  $("#hint").textContent = msg;
  clearTimeout(timeout);
  if (delay) timeout = setTimeout(() => ($("#hint").textContent = ""), delay);
}
let candidates, inventoryRows;
const sharedGeometry = new WeakSet();
function detailLevel(source) {
  return source.full
    ? "Full detail"
    : source.file === "model" || source.schematic
      ? "Teaching model"
      : source.file === "bp3d"
        ? "Supplement"
        : "Overview";
}
function updateCutReport() {
  const report = $("#cutReport"),
    rows = $("#cutRows");
  const active = visible().filter((v) => v.cap?.rows?.length);
  report.hidden =
    !group ||
    !active.length ||
    !$("#cap").checked ||
    !$("#plane").selectedIndex;
  if (report.hidden || !report.open) return;
  const text = active
    .map((v) =>
      [
        v.sex === "f" ? "Female" : "Male",
        ...v.cap.rows.map(
          ({ source, area, reason }) =>
            title(source.name) +
            " · " +
            detailLevel(source) +
            " · " +
            (reason || area.toPrecision(4) + " cm²"),
        ),
      ].join("\n"),
    )
    .join("\n\n");
  if (rows.textContent !== text) rows.textContent = text;
}

function match(m) {
  const d = m.userData;
  if (series === "liver_segments") return !!liverPart(d);
  if (Object.hasOwn(vesselNames, series)) return vesselSeries(d) === series;
  if (series) return renalMatch(d, series);
  if (group)
    return family(d) === family(selected) || accompanies(family(selected), d);
  return d === selected || candidates.get(selected) === m;
}
const detached = dissection();
function paint() {
  const opacity = +$("#opacity").value / 100;
  $("#fatPct").textContent = $("#fat").value + "%";
  $("#groom").hidden = opacity !== 1;
  $("#densityValue").textContent = $("#density").value + "%";
  $("#pct").textContent = Math.round(opacity * 100) + "%";
  const axis = $("#plane").selectedIndex - 1;
  const offsets = [];
  for (const v of views) {
    let offset = 0;
    if (axis >= 0) {
      let lo = -[0.55, 1, 0.25][axis],
        hi = -lo;
      const local = $("#localCut").checked;
      if (!local) v.cutFit = null;
      if (local) {
        if (
          !v.cutFit ||
          v.cutFit.selected !== selected ||
          v.cutFit.group !== group ||
          v.cutFit.series !== series ||
          v.cutFit.axis !== axis
        ) {
          const bounds = new Box3();
          for (const m of v.meshes) if (match(m)) bounds.expandByObject(m);
          v.cutFit = { selected, group, series, axis, bounds };
        }
        const box = v.cutFit.bounds;
        if (box.isEmpty()) {
          offset = null;
        } else {
          lo = box.min.getComponent(axis);
          hi = box.max.getComponent(axis);
        }
      }
      if (offset !== null)
        offset = lo + ((hi - lo) * Number($("#cut").value)) / 100;
      if (visible().includes(v))
        offsets.push(
          (v.sex === "f" ? "F" : "M") +
            " " +
            (offset === null ? "no match" : (offset * 1000).toFixed(1) + " mm"),
        );
    }
    if (v.el.hidden) $("#cap" + v.sex).hidden = true;
    if (axis < 0) v.cutFit = null;
    v.section = { axis, offset, reverse: $("#reverseCut").checked };
    v.paint({
      show: (m) =>
        !hidden.has(m) &&
        ((isolated ? match(m) : enabled.has(m.userData.system)) ||
          overlays.has(m)),
      fades,
      fat: +$("#fat").value / 100,
      opacity,
      hair: $("#hair").checked,
      density: +$("#density").value,
      contour: $("#contour").checked,
      context: !isolated && enabled.size > 1,
      art,
      hepatic: series === "liver_segments",
      selected: match,
      plane: offset === null ? 0 : axis + 1,
      offset,
      reverse: $("#reverseCut").checked,
    });
  }
  $("#traceOption").hidden = axis < 0 || !$("#cap").checked;
  $("#faceCut").hidden = axis < 0;
  $("#cutPosition").textContent =
    axis < 0 ? "" : offsets.join(" · ") + " · atlas origin";
  draw();
}
function layers() {
  $("#layers").innerHTML = systems
    .map(
      (s) =>
        `<div class="row layer ${enabled.has(s) ? "" : "off"}"><button title="Solo ${s} system">${dot(s)}${title(s)}</button><button title="Toggle ${s}">${icon(enabled.has(s) ? "eye" : "eye-off")}</button></div>`,
    )
    .join("");
  $$(".layer").forEach((el, i) => {
    const s = systems[i];
    el.firstChild.onclick = () => {
      hidden.clear();
      enabled =
        enabled.size === 1 && enabled.has(s) ? new Set(systems) : new Set([s]);
      isolated = false;
      overlays.clear();
      layers();
      panel();
      home();
    };
    el.lastChild.onclick = () => {
      enabled.has(s) ? enabled.delete(s) : enabled.add(s);
      isolated = false;
      overlays.clear();
      layers();
      panel();
    };
  });
  icons();
  paint();
}
let moving = false;
function home() {
  moving = true;
  for (const v of visible()) {
    v.resize();
    const height = Math.max(2.42, 1.12 / v.cam.aspect);
    v.look(v.anchors[2], height / 0.5735);
  }
  moving = false;
  draw();
}
function focus() {
  const k = family(selected);
  const dir = new Vector3(0, 0, 1);
  if (["rectum", "penis", "vagina"].includes(k)) dir.set(0.92, -0.22, 0.35);
  if (/_foot(?:_muscles)?$/.test(k))
    dir.set(k.startsWith("left") ? 0.28 : -0.28, 1.6, 0.62);
  if (
    /hip_muscles/.test(k) ||
    /gluteus|soleus|gastrocnemius|calcaneal_tendon/.test(selected.name)
  )
    dir.set(k.startsWith("left") ? 0.36 : -0.36, 0.12, -1);
  dir.normalize();
  moving = true;
  for (const v of visible()) {
    const list = v.meshes.filter(match);
    v.focused = false;
    if (list.length) {
      v.frame(list, dir);
      v.focusCenter = v.controls.target.clone();
      list.forEach((m) => v.detail(m));
    } else
      hint(
        "No matching surface in the " +
          (v.sex === "m" ? "male" : "female") +
          " set.",
      );
  }
  if (linked && mode === "both" && views.every((v) => v.focused)) {
    const distance = Math.max(
      ...views.map((v) => v.cam.position.distanceTo(v.controls.target)),
    );
    for (const v of views) {
      v.cam.position.copy(v.controls.target).addScaledVector(dir, distance);
      v.controls.update();
    }
  }
  moving = false;
  draw();
}
function choose(d, asGroup = false, zoom = false, seriesKey = "") {
  series = seriesKey;
  if (isolated) overlays.clear();
  if (adipose(d) && +$("#fat").value === 0)
    $("#fat").value = isolated ? 100 : 45;
  selected = d;
  group = asGroup;
  for (const m of hidden) if (match(m)) hidden.delete(m);
  if (d.name !== "skin" && +$("#opacity").value === 100 && !isolated)
    $("#opacity").value = 18;
  enabled.add(d.system);
  if (d.name === "skin" && +$("#opacity").value === 0) $("#opacity").value = 18;
  layers();
  panel();
  if (zoom) {
    focus();
    $("#panel").scrollTop = 0;
  }
}
function download(url, name) {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
}
function microscope(d = selected, asGroup = group) {
  inspect(article, specimen(d, asGroup));
  dialog.showModal();
}
function pairWarning(d) {
  const partner = candidates?.get(d)?.userData;
  return sourceConflict(d) || (partner && sourceConflict(partner)) || "";
}
function sourceNote(d) {
  if (group) return "";
  const other = candidates?.get(d)?.userData;
  const warning = pairWarning(d);
  if (warning) {
    const records = [d, other]
      .filter(Boolean)
      .map(
        (item) =>
          (item.sex === "f" ? "Female" : "Male") +
          " · " +
          (surfaceLatin(item) ? surfaceLatin(item) + " · " : "") +
          (item.label === "-" ? title(item.name) : item.label) +
          " · " +
          item.id,
      );
    return (
      '<div class="sourceWarning"><b>' +
      warning +
      "</b><br>" +
      records.join("<br>") +
      "<br>Source labels shown verbatim. Path-based alignment only. Anatomical review pending.</div>"
    );
  }
  if (other && pathCandidate(d))
    return "<small>Path candidate · source-based alignment, unreviewed</small>";
  const part = atlasPart(d);
  return part ? "<small>Source subdivision · " + part + "</small>" : "";
}
function vesselReport() {
  const records = [
    "HRA 1.10 · source sets including hidden members. Individual branch correspondence is unverified.",
  ];
  for (const v of views) {
    const members = v.meshes.filter(match).map((m) => m.userData);
    const { median, total, measured } = areaSummary(members);
    records.push(
      (v.sex === "f" ? "Female" : "Male") +
        " · " +
        measured +
        "/" +
        total +
        " measured · median " +
        (median === null ? "—" : Number(median.toPrecision(4))) +
        " cm²",
    );
    for (const [index, m] of v.meshes.entries()) {
      if (!match(m)) continue;
      const d = m.userData;
      records.push(
        "#" +
          (index + 1) +
          " · " +
          d.id +
          " · " +
          (d.metrics?.area ?? "—") +
          " cm² · " +
          d.path.join(" / "),
      );
    }
  }
  return records;
}
function seriesTable() {
  const vascular = Object.hasOwn(vesselNames, series);
  const rows = views.map((v) => {
    const { measured, total, median } = areaSummary(
      v.meshes.filter(match).map((m) => m.userData),
    );
    return (
      "<tr><td>" +
      (v.sex === "f" ? "Female" : "Male") +
      "</td><td>" +
      measured +
      " / " +
      total +
      "</td><td>" +
      (median === null ? "—" : Number(median.toPrecision(4))) +
      "</td></tr>"
    );
  });
  return (
    '<h3>Surface series</h3><table id="' +
    (vascular ? "vesselStats" : "renalStats") +
    '"><thead><tr><th>Set</th><th>Measured</th><th>Median cm²</th></tr></thead><tbody>' +
    rows.join("") +
    "</tbody></table><small>Reference surface areas across the whole series, including hidden members. Source labels do not establish individual matches.</small>"
  );
}
function comparison() {
  if (series.startsWith("kidney_") || series === "liver_segments") return "";
  if (series) return seriesTable();
  if (group || !selected.metrics) return "";
  const measured = [];
  const rows = views.map((v) => {
    const list = v.meshes.filter(match);
    const metrics = list.length === 1 ? list[0].userData.metrics : null;
    measured.push(metrics);
    return (
      "<tr><td>" +
      (v.sex === "f" ? "Female" : "Male") +
      "</td><td>" +
      (metrics ? Number(metrics.area.toPrecision(4)) : "—") +
      "</td><td>" +
      (metrics?.volume ? Number(metrics.volume.toPrecision(4)) : "—") +
      "</td></tr>"
    );
  });
  return (
    "<h3>Surface comparison</h3><table><thead><tr><th>Set</th><th>cm²</th><th>mL</th></tr></thead><tbody>" +
    rows.join("") +
    "</tbody></table>" +
    (pairWarning(selected)
      ? "<small>Difference withheld due to conflicting source labels.</small>"
      : sharedGeometry.has(selected)
        ? "<small>" +
          (selected.path[0] === "Allen_brain"
            ? "Shared Allen template"
            : "Shared geometry") +
          ". The full-detail surfaces match after translation within 1 μm per axis. These measurements cannot establish a sex difference.</small>"
        : measured.length === 2 && measured.every(Boolean)
          ? "<small>Male − female · " +
            (measured[1].area - measured[0].area).toPrecision(3) +
            " cm²" +
            (measured.every((m) => m.volume)
              ? " · " +
                (measured[1].volume - measured[0].volume).toPrecision(3) +
                " mL"
              : "") +
            " · candidate pair, uncertainty unknown</small>"
          : "") +
    "<small>Reference meshes only. A dash indicates an ambiguous match, missing data or an unverified enclosure.</small>"
  );
}
const cardiovascular = circulation();
let pumpTime = 0;
const monitor = pumpPanel(cardiovascular, (t) => {
  playing = false;
  pumpTime = t % period;
  breathTime = pumpTime % cycle;
  $("#breath").value = breathTime;
  updatePlay();
  draw();
});
function panel() {
  const d = selected,
    k = family(d),
    profile = profiles[k],
    thy = k === "thyroid_gland";
  const hepatic = series === "liver_segments";
  const name = hepatic
    ? "Liver segments"
    : vesselNames[series] || renalViews[series] || title(group ? k : d.name);
  const noteKey = Object.hasOwn(vesselNames, series)
    ? "atlas:series:" + series
    : "atlas:" + d.sex + ":" + (series || (group ? k : d.name));
  const counts = views.map((v) => v.meshes.filter(match).length);
  $("#panel").innerHTML = `<div class="eyebrow">Structure inspector</div>
 <h1>${name}</h1>
 ${k === "skin" ? "<small>Eyes, nails and external openings are illustrative. Styled contour changes only the exterior. Hair density is relative to a preset, not a measured hair count.</small>" : ""}
 ${group && profile && !series ? "<em>" + profile[0] + "</em>" : !group && !pairWarning(d) ? "<small>" + [surfaceLatin(d), d.label, d.id, candidateTerm(d) ? "Proposed match · " + candidateTerm(d) : ""].filter((a) => a && a !== "-").join(" · ") + "</small>" : ""}
 ${sourceNote(d)}
 <div class="tag">${dot(d.system)}${title(d.system)} system</div>
 <div class="actions"><button class="primary" id="focus">${icon("focus")}Focus</button><button id="isolate">${icon("box")}${isolated ? "Show all" : "Isolate"}</button></div>
 ${!group && d.path.length > 1 ? '<button id="parent">Explore ' + title(k) + "</button>" : ""}
 <div id="surfaceControls"></div>
 <div class="actions dissection"><button id="removePart">Hide</button><button id="restore">Restore (${hidden.size})</button></div> <hr><small>${k === "diaphragm" ? "Illustrative diaphragm · modeled openings and lumbar attachments" : d.illustrative ? "Illustrative subcutaneous layer derived from skin · no measured thickness or volume" : d.schematic ? "Schematic nerve path · approximate course" : d.external ? "BodyParts3D · approximate placement" + (d.arm || d.region ? " · shared male template" : "") + (d.mirror && !group ? " · mirrored" : "") : d.legacy ? "HRA v1.5 · female pelvis" : k === "pelvis" ? "HRA v1.10 + v1.5 · pelvic surfaces" : "HRA v1.10 · matching surfaces"}<br>Female ${counts[0]} &nbsp; / &nbsp; Male ${counts[1]}</small>${comparison()}
 <div id="partPicker"></div>
 <section id="cellStudy"><h3>Cell study</h3></section>
 <button id="cellView" class="primary">Zoom to 3D cell</button>
 <small>Representative 3D model · unregistered${k === "Allen_brain" ? " · H01 cortical trace, shared by both views" : ""}</small>
 ${!series && specimen(d, group) && !(group && d.arm) ? '<button id="micro">Reference · ' + specimen(d, group)[1] + "</button>" : ""}
 ${["mouth", "esophagus", "stomach", "small_intestine", "colon", "rectum"].includes(k) ? '<button id="enterLumen">Explore lumen</button>' : ""}
 ${thy ? '<button id="goiter">' + (enlarged ? "Reset enlargement" : "Goiter · illustrate enlargement") + "</button>" : ""}
 ${hepatic ? "<h3>Segment study</h3><p>Surface patches only. The quadrate patch belongs to the inferior medial region. Colors identify proposed territories. Portal boundaries are unverified. Segment II has conflicting source names.</p><p>The brown cut face spans the outer contour. Internal segment boundaries are unavailable. Cyan traces indicate incomplete cuts.</p>" : series.startsWith("kidney_") ? "<h3>Kidney sections</h3><p>Includes the renal pelvis and calyces. Use Section plane, Fit to selection and Fill selected surfaces to compare cuts. Overlapping regions count once in the union. In Tissue mode, dark red marks pyramids and papillae, salmon marks cortex and columns, and tan marks calyces and pelvis. Shared cuts use the first contributing surface color.</p>" : vesselNames[series] ? "<h3>Comparison scope</h3><p>Each set includes all source surfaces for this vessel class. Surface counts depend on how the atlas divides each vessel. Individual branches have no verified counterpart.</p>" : series ? "<h3>Comparison scope</h3><p>Same kidney side and structure class. Each row describes the entire source set. Select a surface in the viewer to inspect its individual record.</p>" : profile ? `<h3>${group ? "Function" : title(k) + " · organ context"}</h3><p>${profile[1]}</p><h3>Location</h3><p>${profile[2]}</p>${thy ? thyroidInfo : ""}<p><a target="_blank" href="https://openstax.org/books/anatomy-and-physiology-2e/pages/${profile[3]}">OpenStax · Anatomy & Physiology ↗</a></p>` : "<h3>Reference path</h3><p>" + d.path.map(title).join(" › ") + "</p><small>Functional description pending review.</small>"}
 <hr><details><summary>Notes & report</summary><textarea placeholder="Local notes..." rows="4"></textarea><button id="export">Export text report</button></details>`;
  if (k === "heart") $("#surfaceControls").after(monitor.panel);
  const kidney = kidneySide(d);
  const vessel = vesselSeries(d);
  if (k === "liver") {
    const holder = $("#partPicker");
    const picker = document.createElement("select");
    picker.id = "partSelect";
    picker.setAttribute("aria-label", "Browse liver segments");
    picker.add(new Option("All liver segments", "liver_segments"));
    if (!hepatic) picker.add(new Option("Browse liver segments…", ""));
    const source = views.find((v) => v.sex === d.sex);
    const members = source.meshes.filter((m) => liverPart(m.userData));
    const legend = document.createElement("div");
    legend.id = "hepaticLegend";
    for (const [code, label, color] of liverParts) {
      if (!members.some((m) => liverPart(m.userData)[0] === code)) continue;
      const text =
        code === "Q"
          ? label
          : code + " · " + label + (code === "II" ? " *" : "");
      picker.add(new Option(text, code));
      const button = document.createElement("button");
      button.style.borderLeft = "6px solid " + color;
      button.textContent = text;
      button.onclick = () => selectPart(code);
      legend.append(button);
    }
    function selectPart(key) {
      if (!key) return;
      const all = key === "liver_segments";
      const item = all
        ? members[0]
        : members.find((m) => liverPart(m.userData)[0] === key);
      if (item) {
        isolated = true;
        choose(item.userData, all, true, all ? key : "");
      }
    }
    picker.value = hepatic ? series : group ? "" : liverPart(d)?.[0] || "";
    picker.onchange = () => selectPart(picker.value);
    holder.append(picker);
    if (hepatic) {
      const note = document.createElement("small");
      note.textContent =
        "* Segment II is provisional. The female source name conflicts with its parent.";
      holder.append(note, legend);
    }
  } else if (vessel && (!group || series === vessel)) {
    const picker = document.createElement("select");
    picker.id = "partSelect";
    picker.setAttribute("aria-label", "Inspect vessel surfaces");
    picker.add(new Option("All " + vesselNames[vessel].toLowerCase(), "all"));
    const members = [];
    for (const v of visible()) {
      for (const [i, m] of v.meshes.entries()) {
        if (vesselSeries(m.userData) !== vessel) continue;
        const record = m.userData;
        const option = new Option(
          (v.sex === "f" ? "Female" : "Male") +
            " #" +
            (i + 1) +
            " · " +
            title(record.name),
          String(members.length),
        );
        option.selected = !group && record === d;
        members.push(record);
        picker.add(option);
      }
    }
    picker.onchange = () => {
      isolated = true;
      const all = picker.value === "all";
      choose(
        all ? members[0] : members[Number(picker.value)],
        all,
        true,
        all ? vessel : "",
      );
    };
    $("#partPicker").append(picker);
  } else if (kidney || kneeGroup(d)) {
    const picker = document.createElement("select");
    picker.id = "partSelect";
    picker.setAttribute("aria-label", "Browse related surfaces");
    picker.add(
      new Option(kidney ? "Browse renal series…" : "Browse knee surfaces…", ""),
    );
    if (kidney) {
      for (const [key, label] of Object.entries(renalViews))
        picker.add(new Option(label, key));
    } else {
      const source = views.find((v) => v.sex === d.sex);
      const members = source.meshes.filter((m) => family(m.userData) === k);
      for (const m of members)
        picker.add(new Option(title(m.userData.name), m.userData.name));
    }
    picker.onchange = () => {
      if (!picker.value) return;
      const source = views.find((v) => v.sex === d.sex);
      const mesh = source.meshes.find((m) =>
        kidney
          ? renalMatch(m.userData, picker.value)
          : family(m.userData) === k && m.userData.name === picker.value,
      );
      if (mesh) {
        isolated = true;
        choose(mesh.userData, !!kidney, true, kidney ? picker.value : "");
      }
    };
    $("#partPicker").append(picker);
  }
  icons();
  const targets = visible().flatMap((v) =>
    v.meshes.filter(
      (m) => match(m) && !adipose(m.userData) && m.userData.name !== "skin",
    ),
  );
  if (targets.length) {
    const holder = $("#surfaceControls");
    holder.innerHTML =
      '<div class="row"><label for="surfaceOpacity">Selection opacity</label><output id="surfacePct"></output></div><input id="surfaceOpacity" type="range" min="0" max="100" step="1"><button id="clearFades">Reset all surface opacities</button>';
    const slider = $("#surfaceOpacity");
    function refresh() {
      const values = new Set(targets.map((m) => fades.get(m) ?? 1));
      const value = Math.round(values.values().next().value * 100);
      slider.value = value;
      $("#surfacePct").textContent = values.size > 1 ? "Mixed" : value + "%";
      $("#clearFades").hidden = !fades.size;
    }
    slider.oninput = () => {
      for (const m of targets) {
        if (+slider.value === 100) fades.delete(m);
        else fades.set(m, +slider.value / 100);
      }
      refresh();
      paint();
    };
    $("#clearFades").onclick = () => {
      fades.clear();
      refresh();
      paint();
    };
    refresh();
    detachControls(holder, detached, targets, () => {
      for (const v of views) v.cutFit = null;
      clearPoint();
      paint();
    });
  }
  $("#removePart").onclick = () => {
    for (const v of visible())
      for (const m of v.meshes) if (match(m)) hidden.add(m);
    isolated = false;
    paint();
    panel();
  };
  $("#restore").onclick = () => {
    hidden.clear();
    isolated = false;
    paint();
    panel();
  };
  $("#focus").onclick = () => {
    for (const m of hidden) if (match(m)) hidden.delete(m);
    enabled.add(selected.system);
    layers();
    panel();
    focus();
  };
  $("#isolate").onclick = () => {
    overlays.clear();
    isolated = !isolated;
    if (!isolated) {
      enabled = new Set(systems);
      hidden.clear();
    }
    layers();
    panel();
    isolated ? focus() : home();
  };
  if ($("#parent")) $("#parent").onclick = () => choose(d, true, true);
  if (k === "skin") {
    const button = document.createElement("button");
    button.textContent = "Hair follicle · section";
    button.id = "hairSection";
    button.onclick = () => {
      inspect(article, plate("follicle"));
      dialog.showModal();
    };
    $("#micro").after(button);
  }
  if ($("#enterLumen"))
    $("#enterLumen").onclick = () =>
      lumen(
        article,
        group && k !== "rectum" ? { ...d, name: "" } : d,
        mode === "both" ? active : mode,
      );
  cellControls(
    $("#cellStudy"),
    d,
    group,
    (cellKey) => {
      const current = visible().filter(
        (v) =>
          v.study &&
          (v.focused || v.study.d.name === d.name) &&
          v.cam.position.distanceTo(v.controls.target) < v.study.start,
      );
      if (!current.length) return $("#cellView").click();
      for (const v of current) v.study = { ...v.study, d: { ...d, cellKey } };
      draw();
    },
    (key, title, record = false, ontologyId) => {
      const { id, basis } = fieldSelection(
        key,
        record ? title : null,
        ontologyId,
      );
      fieldViewer(
        article,
        id,
        ontologyId ? title + " · " + ontologyId : title,
        basis,
      );
      dialog.showModal();
    },
  );
  $("#cellView").onclick = () => {
    focus();
    for (const v of visible()) {
      if (!v.focused) continue;
      v.nav.zoom(0.00001);
      if (linked) break;
    }
  };
  if ($("#micro")) $("#micro").onclick = () => microscope();
  if (thy) {
    $("#goiter").onclick = () => {
      enlarged = !enlarged;
      panel();
      draw();
      focus();
    };
  }
  const notes = $("textarea");
  notes.value = localStorage.getItem(noteKey) || "";
  notes.oninput = () => localStorage.setItem(noteKey, notes.value);
  $("#export").onclick = () => {
    const url = URL.createObjectURL(
      new Blob(
        [
          [
            name,
            k === "diaphragm"
              ? "Illustrative diaphragm"
              : d.illustrative
                ? "Illustrative subcutaneous layer"
                : d.schematic
                  ? "Schematic nerve path"
                  : d.external
                    ? "BodyParts3D · approximate placement"
                    : d.legacy
                      ? "HRA v1.5"
                      : "HRA v1.10",
            group ? "" : d.id,
            ...(Object.hasOwn(vesselNames, series)
              ? vesselReport()
              : profile?.slice(0, 3) || []),
            notes.value,
          ].join("\n"),
        ],
        { type: "text/plain" },
      ),
    );
    download(url, "anatomy.txt");
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
}
function setMode(value) {
  mode = value;
  active = value === "m" ? "m" : "f";
  views.forEach((v) => (v.el.hidden = mode !== "both" && mode !== v.sex));
  $("#views").classList.remove("over");
  $("#overlay").classList.remove("active");
  $$("#modes button").forEach((b) =>
    b.classList.toggle("active", b.dataset.mode === mode),
  );
  if (mode !== "both" && selected.sex !== mode) {
    const vessel = vesselSeries(selected);
    if (!group && vessel) {
      const counterpart = visible()[0].meshes.find(
        (m) => vesselSeries(m.userData) === vessel,
      );
      if (counterpart) {
        choose(counterpart.userData, true, true, vessel);
        return;
      }
    }
    const equivalent = visible()[0].meshes.find(match);
    if (equivalent) selected = equivalent.userData;
    else {
      selected = visible()[0].meshes.find(
        (m) => family(m.userData) === "heart",
      ).userData;
      group = true;
      series = "";
      isolated = false;
    }
  }
  // The newly visible partner may still have only the simplified geometry.
  if (!group)
    for (const v of visible()) {
      const surface = v.meshes.find(match);
      if (surface) v.detail(surface);
    }
  panel();
  paint();
  if (Object.hasOwn(vesselNames, series)) focus();
  else home();
}
function search() {
  const input = $("#search input"),
    hits = $("#hits");
  input.oninput = () => {
    const q = input.value
      .trim()
      .toLowerCase()
      .replace(/^testicles?$/, "testes")
      .replace(/^feet$/, "foot")
      .replace(/^kidneys$/, "kidney")
      .replace(/^ribs?$/, "thoracic cage")
      .replace(/^((?:left |right )?)hip$/, "$1hip muscles")
      .replace(/^((?:left |right )?)calf$/, "$1leg muscles")
      .replace("achilles", "calcaneal")
      .replace(
        /^((left|right) )?arm$/,
        (_, side) => (side || "") + "upper limb",
      );
    hits.replaceChildren();
    if (!q) return;
    const entries = new Map();
    for (const v of visible())
      for (const { userData: d } of v.meshes) {
        const k = family(d);
        for (const g of [true, false]) {
          const name = title(g ? k : d.name);
          const text = g
            ? name + " " + (profiles[k]?.[0] || "")
            : [name, surfaceLatin(d), d.label, d.id, candidateTerm(d)].join(
                " ",
              );
          if (text.toLowerCase().includes(q) && !entries.has(name))
            entries.set(name, { d, g });
        }
      }
    for (const [name, { d, g }] of [...entries]
      .sort(([a], [b]) => a.length - b.length)
      .slice(0, 60)) {
      const el = document.createElement("button");
      el.textContent = name;
      el.onclick = () => {
        const k = family(d);
        if (["rectum", "penis", "vagina"].includes(k)) {
          isolated = true;
          $("#plane").selectedIndex = 0;
          if (k !== "rectum" && mode !== d.sex) setMode(d.sex);
        }
        choose(d, g, true);
        input.value = "";
        hits.replaceChildren();
        input.blur();
      };
      hits.append(el);
    }
    if (!hits.children.length) hits.textContent = "No matching surface";
  };
  input.onkeydown = (e) => {
    if (e.key === "Enter") hits.firstElementChild?.click();
    if (e.key === "Escape") hits.replaceChildren();
  };
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#search")) hits.replaceChildren();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !e.target.matches("input,textarea") && !dialog.open) {
      e.preventDefault();
      input.focus();
    }
  });
}
function sync(source) {
  if (!linked || moving || mode !== "both") return;
  moving = true;
  const target = views.find((v) => v !== source);
  const offset = source.cam.position.clone().sub(source.controls.target);
  if (source.pair) {
    target.controls.target.copy(pairedPoint(source, target));
  } else if (
    source.focused &&
    target.focused &&
    source.focusCenter &&
    target.focusCenter
  ) {
    target.controls.target
      .copy(source.controls.target)
      .sub(source.focusCenter)
      .add(target.focusCenter);
  } else {
    target.focused = false;
    target.controls.target.copy(
      mapPoint(source.controls.target, source.anchors, target.anchors),
    );
  }
  target.nav.reset();
  target.study = source.focused && !target.focused ? null : source.study;
  target.cam.position.copy(target.controls.target).add(offset);
  target.controls.update();
  moving = false;
}
function clearPoint() {
  if (point) {
    point.removeFromParent();
    point.geometry.dispose();
    point.material.dispose();
    point = null;
    draw();
  }
}
function pinMode(on) {
  $("#pinForm").hidden = !on;
  $("#pin").classList.toggle("active", on);
  $("#pin").setAttribute("aria-pressed", String(on));
}
function select(hit) {
  const { object, point: p } = hit;
  if (!$("#pinForm").hidden) {
    const input = $("#pinForm input");
    placePin(
      views.find((v) => v.sex === object.userData.sex),
      hit,
      input.value.trim() || title(object.userData.name),
    );
    input.value = "";
    pinMode(false);
    draw();
    return;
  }
  if (!measuring) {
    // Preserve the surrounding anatomy while inspecting a multi-organ study.
    const keep =
      isolated &&
      overlays.size > 0 &&
      !adipose(object.userData) &&
      object.userData.name !== "skin"
        ? views.flatMap((v) =>
            v.meshes.filter((m) => match(m) || overlays.has(m)),
          )
        : [];
    choose(object.userData);
    if (keep.length) {
      for (const m of keep) if (!match(m)) overlays.add(m);
      paint();
    }
    return;
  }
  const view = views.find((v) => v.sex === object.userData.sex);
  if (point && point.parent === view.scene) {
    hint(
      "Reference distance · " +
        (p.distanceTo(point.position) * 1000).toFixed(1) +
        " mm",
      0,
    );
    clearPoint();
  } else {
    clearPoint();
    point = new Mesh(
      new SphereGeometry(0.003),
      new MeshBasicMaterial({ color: 0x00ffcd, depthTest: false }),
    );
    point.position.copy(p);
    view.scene.add(point);
    hint("Pick a second point on the same body", 0);
    draw();
  }
}
function bind() {
  const inventory = $("#register");
  let rows;
  inventory.ontoggle = () => {
    if (!inventory.open || rows) return;
    rows = inventoryRows;
    const summary = ["Female", "Male"].map((body) => {
      const list = rows.filter((r) => r.body === body);
      return (
        body +
        " · " +
        list.length +
        " surfaces · " +
        list.filter((r) => r.match === "Unmatched").length +
        " unmatched · " +
        list.filter((r) => r.match === "Ambiguous").length +
        " ambiguous"
      );
    });
    $("#registerStats").textContent = summary.join("\n");
    const exportRows = (rows) => {
      const url = URL.createObjectURL(
        new Blob([csv(rows)], { type: "text/csv;charset=utf-8" }),
      );
      download(url, "surface-register.csv");
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    $("#registerExport").onclick = () => exportRows(rows);
    registerBrowser(
      rows,
      (r) => {
        const v = views.find(
          (v) => v.sex === (r.body === "Female" ? "f" : "m"),
        );
        if (mode !== v.sex) setMode(v.sex);
        choose(v.meshes[r.index - 1].userData, false, true);
      },
      exportRows,
    );
  };
  $("#jump").onchange = (e) => {
    if (e.target.value !== "digestive_tour") detached.reset();
    if (e.target.value === "digestive_tour") {
      e.target.selectedIndex = 0;
      lumen(
        article,
        { name: "mouth", path: ["mouth"] },
        mode === "both" ? active : mode,
      );
      return;
    }
    const foregut = e.target.value === "foregut";
    const uncaged = e.target.value === "respiratory_motion";
    const cardio = e.target.value === "cardiorespiratory";
    const study = e.target.value === "breathing";
    const abdomen = e.target.value === "abdominal_motion",
      passages = e.target.value === "passages";
    const neckStudy = e.target.value === "neck_study";
    const k = neckStudy
      ? "thyroid_gland"
      : cardio
        ? "heart"
        : foregut
          ? "stomach"
          : abdomen || passages
            ? "diaphragm"
            : study
              ? "thoracic_cage"
              : uncaged
                ? "lungs"
                : e.target.value;
    if (k.startsWith("surface_")) {
      e.target.selectedIndex = 0;
      $("#exterior").click();
      moving = true;
      for (const v of visible()) {
        const f = v.sex === "f",
          left = k.includes("left"),
          hand = k.includes("hand");
        const center = hand
          ? new Vector3(
              left ? (f ? 0.413 : 0.454) : f ? -0.426 : -0.454,
              0.031,
              f ? -0.009 : 0.023,
            )
          : new Vector3(
              left ? (f ? 0.139 : 0.216) : f ? -0.159 : -0.216,
              f ? -0.766 : -0.88,
              f ? 0.054 : 0.045,
            );
        const dir = hand ? new Vector3(0, -0.06, -1) : new Vector3(0, 1, 0.45);
        v.look(center, Math.max(0.44, 0.31 / v.cam.aspect), dir.normalize());
        v.focused = true;
        v.focusCenter = center;
      }
      moving = false;
      draw();
      return;
    }
    if (k === "penis" && mode !== "m") setMode("m");
    if (k === "vagina" && mode !== "f") setMode("f");
    const hepatic = k === "liver_segments";
    const renal = Object.hasOwn(renalViews, k);
    const vascular = Object.hasOwn(vesselNames, k);
    const entry = visible()[0].meshes.find((m) =>
      vascular
        ? vesselSeries(m.userData) === k
        : hepatic
          ? liverPart(m.userData)
          : renal
            ? renalMatch(m.userData, k)
            : family(m.userData) === k,
    );
    e.target.selectedIndex = 0;
    if (entry) {
      isolated = true;
      $("#plane").selectedIndex = 0;
      choose(entry.userData, true, true, renal || hepatic || vascular ? k : "");
      if (
        neckStudy ||
        cardio ||
        study ||
        uncaged ||
        abdomen ||
        passages ||
        foregut
      ) {
        for (const v of views)
          for (const m of v.meshes)
            if (
              (neckStudy &&
                ((m.userData.region === "neck" &&
                  family(m.userData) === "parathyroid_glands") ||
                  [
                    "thyroid_cartilage",
                    "cricoid_cartilage",
                    "trachea",
                  ].includes(m.userData.name))) ||
              (cardio &&
                (family(m.userData) === "lungs" ||
                  family(m.userData) === "diaphragm")) ||
              (foregut &&
                (m.userData.name === "esophagus" ||
                  m.userData.name.startsWith("duodenum_"))) ||
              ((study || uncaged) && family(m.userData) === "diaphragm") ||
              (abdomen &&
                isAbdominal(m.userData) &&
                m.userData.path[0] !== "visceral_adipose") ||
              (passages && isPassage(m.userData)) ||
              (study &&
                (family(m.userData) === "lungs" ||
                  accompanies("lungs", m.userData)))
            ) {
              hidden.delete(m);
              overlays.add(m);
            }
        paint();
        if (cardio || abdomen || passages || uncaged || foregut) {
          moving = true;
          for (const v of visible()) {
            const list = v.meshes.filter((m) => match(m) || overlays.has(m));
            for (const m of list) v.detail(m);
            v.frame(
              list,
              passages
                ? new Vector3(0.1, 1, 0.34).normalize()
                : new Vector3(0, uncaged ? 0 : 0.15, 1).normalize(),
            );
            v.focusCenter = v.controls.target.clone();
          }
          if (linked && mode === "both") {
            const dist = Math.max(
              ...views.map((v) => v.cam.position.distanceTo(v.controls.target)),
            );
            for (const v of views) {
              const direction = v.cam.position
                .clone()
                .sub(v.controls.target)
                .normalize();
              v.cam.position
                .copy(v.controls.target)
                .addScaledVector(direction, dist);
              v.focusDistance = dist;
              v.controls.update();
            }
          }
          moving = false;
        }
        if (!foregut) {
          playing = true;
          updatePlay();
        }
      }
    }
  };
  for (const v of views)
    v.controls.addEventListener("change", () => {
      sync(v);
      cameraChanged(v);
    });
  $$("#modes button").forEach(
    (b) => (b.onclick = () => setMode(b.dataset.mode)),
  );
  $("#resetLayers").onclick = () => {
    detached.reset();
    fades.clear();
    overlays.clear();
    hidden.clear();
    enabled = new Set(systems);
    isolated = false;
    $("#opacity").value = 18;
    $("#fat").value = 0;
    $("#plane").selectedIndex = 0;
    layers();
    panel();
    home();
  };
  $("#hair").onchange = $("#contour").onchange = $("#density").oninput = paint;
  $("#exterior").onclick = () => {
    detached.reset();
    overlays.clear();
    $("#opacity").value = 100;
    $("#plane").selectedIndex = 0;
    isolated = false;
    choose(
      visible()[0].meshes.find((m) => m.userData.name === "skin").userData,
      true,
    );
    home();
  };
  function reveal(input, predicate) {
    for (const v of views)
      for (const m of v.meshes)
        if (predicate(m.userData)) {
          if (+input.value > 0) {
            hidden.delete(m);
            if (
              isolated
                ? !adipose(selected) || !adipose(m.userData)
                : !enabled.has(m.userData.system)
            )
              overlays.add(m);
          } else overlays.delete(m);
        }
    paint();
  }
  $("#opacity").oninput = (e) => reveal(e.target, (d) => d.name === "skin");
  $("#fat").oninput = (e) => {
    if (+e.target.value && +$("#opacity").value === 100)
      $("#opacity").value = 18;
    reveal(e.target, adipose);
  };
  $("#faceCut").onclick = () => {
    const axis = $("#plane").selectedIndex - 1;
    if (axis < 0) return;
    const dir = new Vector3().setComponent(
      axis,
      $("#reverseCut").checked ? -1 : 1,
    );
    // Avoid OrbitControls' polar singularity when looking along Y.
    if (axis === 1) dir.z = 0.00001;
    dir.normalize();
    const targets = [];
    let distance = 0.01;
    for (const v of visible()) {
      if (v.section.offset === null) continue;
      let box = v.cap?.bounds;
      if (!box) {
        box = new Box3();
        for (const m of v.meshes)
          if (m.visible && match(m)) box.expandByObject(m);
      }
      if (box.isEmpty()) continue;
      const center = box
        .getCenter(new Vector3())
        .setComponent(axis, v.section.offset);
      const size = box.getSize(new Vector3());
      const width = axis === 0 ? size.z : size.x,
        height = axis === 1 ? size.z : size.y;
      const fit =
        Math.max(width / v.cam.aspect, height) /
        (1.6 * Math.tan((v.cam.fov * Math.PI) / 360));
      distance = Math.max(distance, fit);
      targets.push({ v, center });
    }
    if (!targets.length)
      return hint("Select a visible structure at the section plane");
    moving = true;
    for (const { v, center } of targets) {
      v.look(center, distance, dir);
      v.focused = true;
      v.focusCenter = center.clone();
      v.focusDistance = distance;
    }
    moving = false;
    draw();
  };
  $("#cutReport").ontoggle = draw;
  $("#cut").oninput = paint;
  $("#cutTraces").onchange =
    $("#cap").onchange =
    $("#localCut").onchange =
    $("#reverseCut").onchange =
    $("#plane").onchange =
      paint;
  $$("#style button").forEach(
    (b, i) =>
      (b.onclick = () => {
        art = !!i;
        $$("#style button").forEach((el) =>
          el.classList.toggle("active", el === b),
        );
        paint();
      }),
  );
  $("#home").onclick = home;
  $("#theme").onclick = () =>
    document.documentElement.classList.toggle("light");
  $("#sync").onclick = () => {
    if ($("#views").classList.contains("over")) return;
    linked = !linked;
    $("#sync").classList.toggle("active", linked);
    sync(views.find((v) => v.sex === active));
    if (linked) draw();
  };
  $("#overlay").onclick = () => {
    if (mode !== "both") setMode("both");
    const on = $("#views").classList.toggle("over");
    $("#overlay").classList.toggle("active", on);
    if (on) {
      linked = true;
      active = "f";
      $("#sync").classList.add("active");
      hint("Overlay · aligned at the feet · female picking");
    }
    home();
  };
  $("#pin").onclick = () => {
    if (measuring) $("#measure").click();
    pinMode($("#pinForm").hidden);
    if (!$("#pinForm").hidden) $("#pinForm input").focus();
  };
  $("#clearPins").onclick = () => {
    clearPins();
    pinMode(false);
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") pinMode(false);
  });
  $("#measure").onclick = () => {
    pinMode(false);
    measuring = !measuring;
    clearPoint();
    $("#measure").classList.toggle("active", measuring);
    hint(
      measuring
        ? detached.size
          ? "Displaced surfaces · pick two points"
          : "Pick two surface points"
        : "",
      0,
    );
    if (measuring) playing = false;
    updatePlay();
  };
  for (const id of ["plus", "minus"])
    $("#" + id).onclick = () => {
      const v = views.find((v) => v.sex === active);
      v.nav.zoom(id === "plus" ? 0.75 : 1 / 0.75);
    };
  $("#photo").onclick = () => {
    const c = document.createElement("canvas"),
      ctx = c.getContext("2d"),
      over = $("#views").classList.contains("over");
    c.width = visible()[0].canvas.width * (over ? 1 : visible().length);
    const microExport = visible().some(
      (v) =>
        v.study && v.cam.position.distanceTo(v.controls.target) < v.study.start,
    );
    c.height = visible()[0].canvas.height + (microExport ? 62 : 44);
    ctx.fillStyle = "#141e2a";
    ctx.fillRect(0, 0, c.width, c.height);
    visible().forEach((v, i) => {
      ctx.globalAlpha = over && i ? 0.5 : 1;
      ctx.drawImage(v.canvas, over ? 0 : i * v.canvas.width, 0);
    });
    ctx.globalAlpha = 1;
    visible().forEach((v, i) =>
      exportPins(v, ctx, over ? 0 : i * v.canvas.width),
    );
    ctx.fillStyle = "white";
    ctx.font = "12px sans-serif";
    if (microExport)
      ctx.fillText(
        "3D teaching models · Cortical trace adapted from H01, Shapson-Coe et al. · CC BY 4.0 · h01-release.storage.googleapis.com",
        6,
        c.height - 47,
        c.width - 12,
      );
    ctx.fillText(
      "BodyParts3D · DBCLS · adapted · CC BY-SA 2.1 JP",
      6,
      c.height - 39,
      c.width - 12,
    );
    ctx.fillText(
      "Adapted from HRA v1.10 and female pelvis v1.5 · Browne & Schlehlein · CC BY 4.0",
      6,
      c.height - 24,
      c.width - 12,
    );
    ctx.fillText(
      "doi:10.48539/HBM637.DWBM.744 + 10.48539/HBM833.WZWN.425 · BodyParts3D · DBCLS",
      6,
      c.height - 7,
      c.width - 12,
    );
    download(c.toDataURL(), "atlas.png");
  };
  $("#info").onclick = () => {
    article.innerHTML = `<h2>Human Anatomy · ${version}</h2><p>Use Adipose opacity to reveal regional atlas surfaces and a schematic subcutaneous layer. Explore a region to study them separately. Click a surface to inspect it. Use the map pin tool to label a point. Click a label to remove it. Pins last for this session and appear in PNG exports. Use Selection opacity to see deeper layers. Reset layers clears all surface overrides. Choose Esophagus to duodenum for a combined view. Click a system name to solo it or the eye to toggle visibility. Scroll over a surface to enter a 3D tissue model. Keep scrolling to approach the central cell. Click its internal structures for a short description. Reverse to return. Cell records show regional or table-level HuBMAP Human Reference Atlas ASCT+B annotations (CC BY 4.0). Use the separate model selector to switch 3D examples. Reference slides are separate specimens. 3D cell studies use teaching models. Cortical branching includes a simplified H01 trace from Shapson-Coe et al. (CC BY 4.0, <a target="_blank" href="https://doi.org/10.1126/science.adk4858">study</a>). Choose Digestive tract · start at mouth to explore the entire route. Play moves forward automatically. Scroll, hold W or S, or use the slider to move in either direction. Drag to look around. The wall is illustrative.</p><p>Partial reference atlas for education. Heart and breathing motion are schematic. Choose Breathing for the full chest, Lungs and diaphragm for the lung bases, or Breathing · abdominal organs for the view below the diaphragm. Diaphragm · passages shows the major openings from above. Drag the breathing slider to pause at any phase. Distance is a straight line in reference space. Missing surfaces do not imply anatomical absence. No clinical use.</p><p>Adapted from Kristen Browne & Heidi Schlehlein, HuBMAP HRA v1.10 · <a target="_blank" href="https://doi.org/10.48539/HBM637.DWBM.744">Female</a> · <a target="_blank" href="https://doi.org/10.48539/HBM833.WZWN.425">Male</a> · <a target="_blank" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Simplified, recolored and regrouped. Additional thyroid, parathyroid, limb, skull, thorax, esophagus, stomach and male reproductive surfaces adapted from BodyParts3D, DBCLS · <a target="_blank" href="https://creativecommons.org/licenses/by-sa/2.1/jp/">CC BY-SA 2.1 JP</a>. Placement is approximate. Both overlays use one male template. The female pelvis includes HRA v1.5 surfaces. Double-click to focus. Some right structures are mirrored. Microscopy uses separate specimens.</p>`;
    dialog.showModal();
  };
  $("#breath").oninput = (e) => {
    playing = false;
    const prior = breathTime;
    breathTime = Number(e.target.value);
    pumpTime = (pumpTime + breathTime - prior + period) % period;
    updatePlay();
    draw();
  };
  $("#play").onclick = () => {
    playing = !playing;
    updatePlay();
    draw();
  };
  for (const rate of [0.25, 0.5, 1, 2, 4]) {
    const b = document.createElement("button");
    b.textContent = rate + "×";
    b.classList.toggle("active", rate === 1);
    b.onclick = () => {
      speed = rate;
      $$("#speeds button").forEach((el) =>
        el.classList.toggle("active", el === b),
      );
    };
    $("#speeds").append(b);
  }
  search();
}
function updatePlay() {
  $("#play").innerHTML = icon(playing ? "pause" : "play");
  icons();
}
let last;
function loop(now) {
  // Keep the current frame scheduled while controls dispatch change events.
  // Step every flight even if another independent view also needs a frame.
  let flying = false;
  for (const view of visible()) if (view.nav.step(now)) flying = true;
  last ??= now;
  if (playing) {
    const dt = Math.min(0.1, (now - last) / 1000) * speed;
    time += dt;
    pumpTime = (pumpTime + dt) % period;
    breathTime = pumpTime % cycle;
    $("#time").textContent =
      String(Math.floor(time / 60)).padStart(2, "0") +
      ":" +
      (time % 60).toFixed(1).padStart(4, "0");
  }
  last = now;
  if (dirty || playing) {
    cameraViews.clear();
    dirty = false;
    const state = cardiovascular.sample(pumpTime);
    monitor.draw(pumpTime, state);
    const amount = expansion(breathTime);
    const phase =
      amount < 0.001
        ? "Exhaled"
        : amount > 0.999
          ? "Inhaled"
          : breathTime < inspiration
            ? "Inhaling"
            : "Exhaling";
    if ($("#phase").textContent !== phase) $("#phase").textContent = phase;
    if (playing) $("#breath").value = breathTime;
    $("#breath").setAttribute(
      "aria-valuetext",
      phase + " · " + Math.round(amount * 100) + "% expansion",
    );
    for (const v of visible()) {
      v.animate(state, enlarged, amount);
      const section = v.section;
      if (section) {
        const on = $("#cap").checked && section.axis >= 0;
        const list = on ? v.meshes.filter((m) => m.visible && match(m)) : [];
        if (on && !v.cap) v.cap = sectionSet(v.scene, draw);
        const result = v.cap?.(
          list,
          section.axis,
          section.offset,
          section.reverse,
          art,
          $("#cutTraces").checked,
        );
        const text = on ? result || "Select a visible surface" : "";
        const label = $("#cap" + v.sex);
        label.hidden = !on;
        const source = list.length === 1 ? list[0].userData : null;
        const level = source && detailLevel(source);
        const caption =
          (v.sex === "f" ? "F · " : "M · ") +
          text +
          (source && v.cap?.bounds ? " · " + level : "");
        if (label.textContent !== caption) label.textContent = caption;
      }
      v.render();
      updatePins(v);
    }
    updateCutReport();
    const delta = $("#areaDelta");
    const comparable =
      mode === "both" &&
      !group &&
      !sharedGeometry.has(selected) &&
      !pairWarning(selected) &&
      views.every((v) => Number.isFinite(v.cap?.area));
    delta.hidden = !comparable;
    if (comparable) {
      const caption =
        "M − F · " +
        (views[1].cap.area - views[0].cap.area).toFixed(2) +
        " cm² · reference sections, alignment unverified";
      if (delta.textContent !== caption) delta.textContent = caption;
    }
  } else if (cameraViews.size) {
    const pending = visible().filter((v) => cameraViews.has(v));
    cameraViews.clear();
    for (const v of pending) {
      v.render();
      updatePins(v);
    }
  }
  scheduled = false;
  if (playing || flying || dirty || cameraViews.size) schedule();
  else last = undefined;
}
async function start() {
  icons();
  const events = {
    active: (s) => (active = s),
    peer: (sex) =>
      linked && mode === "both" ? views.find((v) => v.sex !== sex) : null,
    focus: (d) => {
      if (!measuring) choose(d, false, true);
    },
    draw,
    cameraChanged,
    select,
    hint,
    error: hint,
    detail: (view, surface) => {
      view.detail(surface);
      if (linked && mode === "both") {
        const other = views.find((v) => v !== view);
        const d = surface.userData;
        const partner =
          candidates.get(d) ||
          (!renalSeries(d) &&
            !vesselSeries(d) &&
            other.meshes.find((m) => family(m.userData) === family(d)));
        if (partner) other.detail(partner);
      }
    },
    sync,
    inspectStudy(d) {
      if (!isolated && selected !== d) {
        selected = d;
        group = false;
        series = "";
        panel();
      }
    },
    study: (v, surface) => {
      if (v.focused)
        return group && selected.arm && surface
          ? surface.userData
          : {
              ...selected,
              cellKey: $("#modelType")?.value || keyFor(selected, group),
            };
      return surface?.userData;
    },
  };
  views = await Promise.all(["f", "m"].map((s) => body(s, events)));
  inventoryRows = register(views, family, title);
  for (const row of inventoryRows)
    if (row.sharedSpreadNm !== "")
      sharedGeometry.add(
        views[row.body === "Female" ? 0 : 1].meshes[row.index - 1].userData,
      );
  candidates = linkCandidates(views, inventoryRows);
  for (const v of views) v.counterparts = candidates;
  selected = views[0].meshes.find(
    (m) => family(m.userData) === "heart",
  ).userData;

  bind();
  layers();
  panel();
  home();
  $("#loading").remove();
  ready = true;
  draw();
}
start().catch((e) => {
  console.error(e);
  $("#loading").textContent =
    "Could not load atlas. Check WebGL 2 and data files.";
});
