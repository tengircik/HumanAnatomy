import { lipidRefs } from "./assays.js";
import { pastaFits } from "./matrix.js";
import { mealProfile, recipes } from "./food.js";
import { enzymePanel } from "./enzymePanel.js";
import { elapsed, tourTime, referenceMeals } from "./physiology.js";
import { digestionPanel } from "./digestionPanel.js";
import { fieldViewer } from "./fields.js";
import { mealView } from "./mealView.js";
import { mealDuration } from "./meal.js";
import { motility, movingWall, swallowModel, duration } from "./motility.js";
import * as T from "three";
import { tract } from "./tract.js";
import { buildWall, oralLandmarks } from "./lumenMesh.js";
import { inspect, specimen } from "./microscopy.js";

// Seamless surface relief in tube coordinates. Texture features are synthetic.
function lining() {
  const size = 512,
    data = new Uint8ClampedArray(size * size * 4);
  // Periodic value noise keeps the circumferential seam continuous.
  let seed = 177;
  const random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const field = Float32Array.from({ length: 256 * 256 }, () => random() - 0.5);
  function noise(x, y, n) {
    const u = (x * n) / size,
      v = (y * n) / size,
      i = Math.floor(u),
      j = Math.floor(v);
    const a = T.MathUtils.smoothstep(u - i, 0, 1),
      b = T.MathUtils.smoothstep(v - j, 0, 1);
    const at = (x, y) => field[(x % n) + 256 * (y % n)];
    return T.MathUtils.lerp(
      T.MathUtils.lerp(at(i, j), at(i + 1, j), a),
      T.MathUtils.lerp(at(i, j + 1), at(i + 1, j + 1), a),
      b,
    );
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = (x * Math.PI * 2) / size,
        v = (y * Math.PI * 2) / size;
      const wave =
        2 * noise(x, y, 6) + 0.75 * noise(x, y, 18) + 0.32 * noise(x, y, 38);
      const fleck =
        22 * noise(x, y, 65) + 25 * noise(x, y, 155) + 14 * (random() - 0.5);
      const vessel = Math.exp(
        -32 *
          Math.abs(Math.sin(u * 3 + v + wave * 0.51 + 0.08 * Math.sin(v * 23))),
      );
      const grain = Math.sin(71 * u + wave * 3) * Math.sin(67 * v + wave * 4);
      const relief =
        grain +
        0.35 *
          Math.sin(137 * u + Math.sin(v * 51) * 5) *
          Math.cos(131 * v + Math.sin(u * 61) * 4);
      const branch = Math.exp(
        -35 *
          Math.abs(
            Math.sin(
              v * 4 + u * 6 + 0.9 * Math.cos(v * 8) + 0.7 * Math.sin(u * 10),
            ),
          ),
      );
      const index = (x + y * size) * 4;
      data[index] = 224 + 18 * wave + 4 * relief + fleck;
      data[index + 1] =
        205 + 35 * wave - 108 * vessel - 55 * branch + 4 * relief + fleck;
      data[index + 2] = 199 + 26 * wave - 69 * vessel - 35 * branch + fleck;
      data[index + 3] = 255;
    }
  const map = new T.DataTexture(new Uint8Array(data.buffer), size, size);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function lumen(article, d, sex, initial) {
  const dialog = article.closest("dialog"),
    path = tract(sex);
  const { tube, profile, windowAt, row } = buildWall(path);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(82, 1, 0.06, 320);
  const map = lining();
  const material = new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.095,
    vertexColors: true,
    roughnessMap: map,
    roughness: 0.405,
    side: T.BackSide,
  });
  const oral = oralLandmarks(map),
    light = new T.PointLight(0xffeee5);
  const model = motility(path),
    swallow = swallowModel(path, oral, map);
  let deform, meal;
  scene.add(
    swallow.food,
    new T.Mesh(tube, material),
    oral,
    camera,
    new T.AmbientLight(0xffc4ab, 0.26),
  );
  light.position.set(0.7, 1, -0.9);
  camera.add(light);
  const fill = new T.PointLight(0xffb49d);
  scene.add(fill);
  scene.background = new T.Color(0x23090e);
  scene.fog = new T.Fog(0x23090e, 12, 120);
  const render = new T.WebGLRenderer({ antialias: true });
  const c = render.domElement;
  article.innerHTML = `<div class="tractTitle"><small>Digestive tract · ${sex === "f" ? "Female" : "Male"}</small><h2></h2></div>
 <div id="foodControls" hidden>
<select id="recipe" aria-label="Food type">${Object.entries({
    ...recipes,
    ...referenceMeals,
  })
    .map(([key, [name]]) => '<option value="' + key + '">' + name + "</option>")
    .join("")}</select>
<select id="pastaPrep" aria-label="Pasta preparation" hidden>${pastaFits.map((fit, i) => '<option value="' + i + '">' + fit.name + "</option>").join("")}</select>
<select id="starchModel" aria-label="Intestinal starch model" hidden><option value="standard">Starch · standard matrix</option><option value="phase">Starch · pancreatin assay</option></select>
<select id="chewingStudy" aria-label="Chewing protocol" hidden><option value="timed">Chewing · timed study</option><option value="legacy">Chewing · assumed 15 s</option></select>
<select id="sucroseShare" aria-label="Jam sucrose share" hidden><option value="">Jam · unknown</option>${[0, 25, 50, 75, 100].map((n) => '<option value="' + n + '">Jam · ' + n + "% sucrose</option>").join("")}</select>
<select id="lipidRef" aria-label="Lipase calibration" title="Transfer test-meal lipase activity and output to this scenario. Transit stays fixed.">${lipidRefs.map((r, i) => '<option value="' + i + '">Lipase · ' + r.name + "</option>").join("")}</select>
<label>Portion <input id="portion" type="range" min="50" max="500" step="25"><span id="portionLabel"></span></label>
<span id="foodSummary"></span>
</div>
<div id="scope"><span id="landmark"></span><span id="nextStop"></span><button id="flowVectors" hidden>Flow vectors</button><button id="mealStatus" hidden></button></div>
 <div class="routePosition"><input id="travel" type="range" min="0" max="10000" step="1" aria-label="Position along digestive tract"><output></output></div>
 <div class="actions" id="drive">
 <select id="segment" aria-label="Digestive segment">${path.sections.map((s) => '<option value="' + s.name + '">' + s.label + "</option>").join("")}</select>
 <button id="reverse" title="Travel backward">Back</button>
 <button class="primary" id="cruise">Play</button>
 <button id="forward" title="Travel forward">Forward</button>
 <select id="pace" aria-label="Travel speed">${[0.25, 0.5, 1, 2, 4, 8].map((n) => '<option value="' + n + '" ' + (n === 1 ? "selected" : "") + ">" + n + "×</option>").join("")}</select>
 <button id="turn">Turn around</button><button id="ahead">Face forward</button><button id="wall">Study wall</button></div>
 <div id="gutMotion" class="actions">
 <button id="meal" title="Follow a meal from swallowing through gastric emptying">Follow meal</button><button id="swallow">Swallow</button><button id="waves">Peristalsis</button>
 <button id="freeze">Pause motion</button>
 <select id="gutRate" aria-label="Motion speed"><option value="0.25">0.25×</option><option value="0.5">0.5×</option><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select>
 <input type="range" aria-label="Motion time" id="gutTime" min="0" max="10" step=".01">
 <span id="gutPhase"></span><button id="gutReset">Reset motion</button></div>
 <small>Illustrative motion · Scroll or hold W / S to travel · Drag to look around · Atlas-guided path with illustrative connections, lining and relative distances</small>`;
  const el = (id) => article.querySelector("#" + id),
    slider = el("travel"),
    menu = el("segment"),
    scope = el("scope");
  c.tabIndex = 0;
  c.setAttribute("aria-label", "Inside the digestive tract");
  scope.prepend(c);
  const shape = [],
    look = new T.Vector3();
  let pos = initial?.pos ?? path.startFor(d),
    target = pos,
    frame = 0,
    last = 0,
    held = 0,
    auto = false;
  let yaw = initial?.yaw ?? 0,
    pitch = initial?.pitch ?? 0,
    disposed = false;
  el("pace").value = initial?.pace ?? "1";
  let motion = initial?.motion ?? "",
    time = initial?.time ?? 0,
    running = false,
    follow = initial?.follow ?? false;
  const clock = el("gutTime"),
    rate = el("gutRate");
  rate.value = initial?.rate ?? "1";
  const total = () => (motion === "meal" ? mealDuration : duration);
  let food = initial?.food ?? mealProfile();
  el("lipidRef").value = food.lipidRef ?? 0;
  el("lipidRef").onchange = updateFood;
  el("recipe").value = food.key;
  el("pastaPrep").value = food.preparation ?? 0;
  el("starchModel").value = food.phaseFit ? "phase" : "standard";
  el("starchModel").onchange = updateFood;
  el("pastaPrep").onchange = updateFood;
  el("chewingStudy").value = initial?.chewingStudy ?? "timed";
  el("chewingStudy").onchange = updateFood;
  el("sucroseShare").value = initial?.sucroseShare ?? "";
  el("sucroseShare").onchange = updateFood;
  el("portion").value = food.grams;
  function updateFood() {
    const next = mealProfile(
      el("recipe").value,
      Number(el("portion").value),
      +el("pastaPrep").value,
      el("chewingStudy").value === "timed",
    );
    const eligible =
      !!next.study || (next.key === "pasta" && next.preparation === 0);
    el("starchModel").hidden = !eligible;
    if (!eligible) el("starchModel").value = "standard";
    next.phaseFit = eligible && el("starchModel").value === "phase";
    el("chewingStudy").hidden = !next.study && next.key !== "pasta";
    el("sucroseShare").hidden = !next.study;
    if (next.study && el("sucroseShare").value !== "")
      next.sucroseShare = +el("sucroseShare").value / 100;
    next.lipidRef = +el("lipidRef").value;
    el("pastaPrep").hidden = next.key !== "pasta";
    if (
      !!food.phaseFit !== next.phaseFit ||
      food.sucroseShare !== next.sucroseShare ||
      food.mouthful !== next.mouthful ||
      food.lipidRef !== next.lipidRef ||
      food.preparation !== next.preparation ||
      food.key !== next.key ||
      food.grams !== next.grams
    ) {
      food = next;
      meal?.flow.setFood(food);
      request();
    }
    const [s, p, f] = food.mass.map((x) => Number(x.toFixed(1)));
    el("portion").parentElement.hidden = !!food.study;
    if (food.study) {
      el("foodSummary").innerHTML =
        '<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC11972169/" target="_blank" rel="noopener">Scintigraphy ↗</a> · ' +
        food.kcal +
        " kcal · 50% emptied " +
        food.study[2] +
        " ± " +
        food.study[3] +
        " min (mean ± SD, n = 24) · Starch proxy " +
        s +
        " g · Jam proxy " +
        food.jamCarbohydrate.toFixed(1) +
        ' g outside amylase model <span id="retained"></span>';
      return;
    }
    el("portionLabel").textContent = food.grams + " g";
    el("foodSummary").textContent =
      "≈ " +
      Math.round(food.kcal) +
      " kcal · Starch " +
      s +
      " g · Protein " +
      p +
      " g · Fat " +
      f +
      " g · Model midpoint ≈ " +
      Math.round(elapsed(27.2, food.timing) / 60) +
      " min";
  }
  el("recipe").onchange = updateFood;
  el("portion").oninput = () => {
    el("portionLabel").textContent = el("portion").value + " g";
  };
  el("portion").onchange = updateFood;
  updateFood();
  const enzymes = enzymePanel(scope, initial, request);
  const panel = digestionPanel(scope, path, initial, request, study);
  let vectors = initial?.vectors ?? false;
  el("flowVectors").onclick = () => {
    vectors = !vectors;
    syncMotion();
    request();
  };
  function syncMotion() {
    el("foodControls").hidden = motion !== "meal";
    enzymes.sync(motion === "meal");
    panel.sync(motion === "meal");
    el("flowVectors").hidden = motion !== "meal";
    el("flowVectors").setAttribute("aria-pressed", String(vectors));
    el("flowVectors").textContent = vectors
      ? "Teal · forward / Pink · reverse"
      : "Flow vectors";
    clock.max = total();
    el("meal").setAttribute("aria-pressed", String(motion === "meal"));
    el("mealStatus").hidden = motion !== "meal";
    el("freeze").disabled = clock.disabled = !motion;
    el("freeze").textContent = running
      ? "Pause motion"
      : motion === "meal" && time >= mealDuration
        ? "Replay meal"
        : motion === "swallow" && time >= duration
          ? "Replay swallow"
          : "Resume motion";
    el("swallow").setAttribute("aria-pressed", String(motion === "swallow"));
    el("waves").setAttribute("aria-pressed", String(motion === "waves"));
  }
  function startMotion(mode) {
    motion = mode;
    time = 0;
    running = !!mode;
    follow = mode === "swallow" || mode === "meal";
    if (follow) {
      seek(0);
      yaw = pitch = 0;
    } else if (
      mode === "waves" &&
      (pos < path.find("stomach").start || pos >= path.find("rectum").start)
    ) {
      seek(path.startFor({ name: "stomach" }));
      yaw = pitch = 0;
    }
    syncMotion();
    request();
  }
  el("meal").onclick = () => startMotion("meal");
  el("mealStatus").onclick = () => {
    seek(pos);
    follow = true;
    yaw = pitch = 0;
  };
  el("swallow").onclick = () => startMotion("swallow");
  el("waves").onclick = () => startMotion("waves");
  el("gutReset").onclick = () => startMotion("");
  el("freeze").onclick = () => {
    if (!running && time >= total() && motion !== "waves")
      return startMotion(motion);
    running = !running;
    syncMotion();
    request();
  };
  clock.oninput = () => {
    time = Number(clock.value);
    running = false;
    syncMotion();
    request();
  };
  syncMotion();
  const clamp = (v) => T.MathUtils.clamp(v, 0, path.length);
  const names = {
    mouth: "Tongue · dental arches · palate",
    pharynx: "Passage to the esophagus",
    esophagus: "Longitudinal folds",
    stomach: "Gastric folds · rugae",
    pylorus: "Pyloric outlet",
    ileocecal_valve: "Junction with the large intestine",
    cecum: "Cecal pouch",
    rectum: "Rectal ampulla",
    anal_canal: "End of the digestive tract",
  };
  function draw() {
    const tracking = motion === "meal";
    if (tracking && !meal) meal = mealView(path, scene, map, food);
    if (meal && !tracking) meal.group.visible = false;
    const bolus =
      motion === "swallow" || tracking
        ? model.swallow(Math.min(time, 10))
        : null;
    swallow.place(bolus);
    const state = tracking ? meal.draw(time, swallow.food, vectors) : null;
    if (state) {
      if (food.study)
        el("retained").textContent =
          " · " +
          Math.round(
            (100 *
              state.particles.filter((p) => p.d < meal.flow.outlet).length) /
              state.particles.length,
          ) +
          "% before pylorus";
      enzymes.draw(state);
      panel.draw(state);
      Object.assign(bolus, state.bolus);
      const passed = state.particles.filter(
        (p) => p.d >= meal.flow.bowel,
      ).length;
      el("mealStatus").textContent =
        (follow ? "Tracking" : "Refocus") +
        " · " +
        passed +
        "/" +
        state.particles.length +
        " in bowel · " +
        Math.round(100 * state.liquidFraction) +
        "% gastric liquid left";
    }
    if (bolus && follow)
      pos = target = Math.max(
        0,
        bolus.d -
          31 +
          9 *
            T.MathUtils.smoothstep(time, 2, 3) *
            (1 - T.MathUtils.smoothstep(time, 8, 9.5)),
      );
    if (tracking && follow && time > 10) {
      const gap = T.MathUtils.lerp(
        31,
        11,
        T.MathUtils.smoothstep(
          bolus.d,
          meal.flow.outlet - 65,
          meal.flow.outlet + 5,
        ),
      );
      pos = target = bolus.d - gap;
    }
    if (motion && !deform) deform = movingWall(path, tube, row);
    clock.value = time;
    el("gutPhase").textContent =
      bolus?.phase ?? (motion ? "Propulsive waves" : "At rest");
    const section = path.at(pos),
      [w, h] = profile(pos, shape),
      r = Math.sqrt(w * h);
    path.center(pos, camera.position);
    path.center(pos + 4, look);
    if (tracking && follow && time > 10) {
      const subject = state.broken === 1 ? meal.lead : swallow.food;
      look.lerp(subject.position, T.MathUtils.smoothstep(time, 10, 11));
    }
    camera.lookAt(look);
    camera.rotateY(yaw);
    camera.rotateX(pitch);
    scene.fog.near = r * 1.25;
    scene.fog.far = r * 6;
    const oralFade = T.MathUtils.smoothstep(pos, 30, 90);
    light.intensity =
      r * r * (1.85 + 1.1 * oralFade) * (bolus && follow ? 0.78 : 1);
    const ahead = pos + r * 1.95;
    path.center(ahead, fill.position);
    fill.intensity = r * r * (bolus && follow ? 0.65 : 1.2);
    fill.distance = 4 * r;
    light.distance = r * 6;
    oral.visible = pos < 245;
    windowAt(pos, r);
    deform?.(motion, time, bolus, tracking ? meal.flow.wall : null);
    if (!motion) deform = undefined;
    render.render(scene, camera);
    if (
      menu.value !== section.name ||
      !article.querySelector("h2").textContent
    ) {
      article.querySelector("h2").textContent = section.label;
      menu.value = section.name;
      el("landmark").textContent =
        names[section.name] ??
        (section.group === "small_intestine"
          ? "Circular folds"
          : "Colonic folds · haustra");
      const next = path.sections[path.sections.indexOf(section) + 1];
      el("nextStop").textContent = next
        ? "Next · " + next.label
        : "Final segment";
      el("wall").disabled =
        !["small_intestine", "colon"].includes(section.group) ||
        ["anal_canal", "ileocecal_valve"].includes(section.name);
    }
    if (!auto)
      el("cruise").textContent = pos === path.length ? "Replay" : "Play";
    slider.value = Math.round((pos / path.length) * 10000);
    article.querySelector(".routePosition output").textContent =
      ((100 * pos) / path.length).toFixed(1) + "%";
  }
  function play(on) {
    auto = on;
    el("cruise").textContent = on
      ? "Pause"
      : pos === path.length
        ? "Replay"
        : "Play";
    el("cruise").setAttribute("aria-pressed", String(auto));
  }
  function tick(now) {
    frame = 0;
    const lastTick = last;
    const dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    if (running) {
      const advance = Math.max(0, dt) * Number(rate.value);
      time =
        motion === "meal" && enzymes.real()
          ? tourTime(
              elapsed(time, food.timing) +
                Math.max(0, (now - lastTick) / 1000) * Number(rate.value),
              food.timing,
            )
          : time + advance;
      if (time >= total()) {
        if (motion === "waves") time %= duration;
        else {
          time = total();
          running = false;
          syncMotion();
        }
      }
    }
    if ((held || auto) && dt > 0) {
      target = pos = clamp(
        pos + (held || 1) * Math.min(8, dt * 42 * Number(el("pace").value)),
      );
      if (pos === path.length || pos === 0) {
        held = 0;
        play(false);
      }
    } else {
      pos += (target - pos) * (1 - Math.exp(-dt * 25));
      if (Math.abs(target - pos) < 0.015) pos = target;
    }
    draw();
    if (running || held || auto || pos !== target)
      frame = requestAnimationFrame(tick);
  }
  function request() {
    if (frame || disposed) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function seek(value) {
    held = 0;
    target = pos = clamp(value);
    play(false);
    request();
  }
  function nudge(delta) {
    follow = false;
    held = 0;
    target = clamp(target + delta);
    play(false);
    request();
  }
  slider.oninput = () => {
    follow = false;
    seek((path.length * slider.value) / 10000);
  };
  menu.onchange = () => {
    follow = false;
    const start = path.startFor({ name: menu.value, path: [] });
    menu.value = "";
    yaw = pitch = 0;
    seek(start);
    draw();
  };
  el("cruise").onclick = () => {
    follow = false;
    if (pos === path.length) {
      pos = 0;
      yaw = pitch = 0;
    }
    held = 0;
    target = pos;
    play(!auto);
    request();
  };
  el("turn").onclick = () => {
    yaw += Math.PI;
    pitch = -pitch;
    request();
  };
  el("ahead").onclick = () => {
    yaw = pitch = 0;
    request();
  };
  c.onwheel = (e) => {
    e.preventDefault();
    nudge(
      e.deltaY * (e.deltaMode === 1 ? 1.2 : e.deltaMode === 2 ? 48 : 0.068),
    );
  };
  c.onpointerdown = (e) => {
    c.focus({ preventScroll: true });
    c.setPointerCapture(e.pointerId);
  };
  c.onpointermove = (e) => {
    if (!c.hasPointerCapture(e.pointerId)) return;
    yaw -= e.movementX * 0.007;
    pitch = T.MathUtils.clamp(pitch - e.movementY * 0.007, -1.52, 1.52);
    request();
  };
  function hold(dir) {
    follow = false;
    play(false);
    held = dir;
    pos = target = clamp(pos + dir * 1.8);
    request();
  }
  function release() {
    held = 0;
  }
  for (const [id, dir] of [
    ["reverse", -1],
    ["forward", 1],
  ]) {
    const button = el(id);
    button.onpointerdown = (e) => {
      button.setPointerCapture(e.pointerId);
      hold(dir);
    };
    button.onlostpointercapture = release;
    button.onclick = (e) => {
      if (!e.detail) nudge(dir * 6);
    };
  }
  const key = (e) => ({ w: 1, s: -1 })[e.key.toLowerCase()];
  function down(e) {
    if (!key(e) || e.ctrlKey || e.altKey || e.metaKey) return;
    e.preventDefault();
    if (!e.repeat) hold(key(e));
  }
  function up(e) {
    if (key(e) === held) release();
  }
  function pause() {
    running = false;
    syncMotion();
    held = 0;
    target = pos;
    play(false);
  }
  const resize = new ResizeObserver(() => {
    if (disposed || !scope.clientWidth || !scope.clientHeight) return;
    const width = scope.clientWidth,
      height = scope.clientHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    render.setPixelRatio(Math.min(1.75, devicePixelRatio));
    render.setSize(width, height, false);
    request();
  });
  dialog.addEventListener("keydown", down);
  dialog.addEventListener("keyup", up);
  window.addEventListener("blur", pause);
  function dispose() {
    enzymes.pause();
    disposed = true;
    resize.disconnect();
    cancelAnimationFrame(frame);
    dialog.removeEventListener("keydown", down);
    dialog.removeEventListener("keyup", up);
    window.removeEventListener("blur", pause);
    dialog.removeEventListener("close", dispose);
    const resources = new Set([map]);
    scene.traverse((o) => {
      if (o.isMesh) {
        if (o.isInstancedMesh) resources.add(o);
        resources.add(o.geometry);
        resources.add(o.material);
      }
    });
    resources.forEach((r) => r.dispose());
    render.dispose();
    render.forceContextLoss();
  }
  dialog.addEventListener("close", dispose);
  el("wall").onclick = () => study();
  function study(field) {
    const section = path.at(pos);
    const saved = {
      pos,
      yaw,
      pitch,
      motion,
      time,
      vectors,
      follow,
      ...panel.save(),
      ...enzymes.save(),
      food,
      chewingStudy: el("chewingStudy").value,
      sucroseShare: el("sucroseShare").value,
      rate: rate.value,
      pace: el("pace").value,
    };
    dispose();
    if (field) fieldViewer(article, field, "Digestive histology");
    else
      inspect(
        article,
        specimen({
          path: [section.group],
          name: section.name,
          system: "digestive",
        }),
      );
    const back = document.createElement("button");
    back.textContent = "Return to lumen";
    back.id = "resume";
    const remove = () => {
      back.remove();
      dialog.removeEventListener("close", remove);
    };
    back.onclick = () => {
      remove();
      lumen(article, d, sex, saved);
    };
    article.before(back);
    dialog.addEventListener("close", remove);
  }
  if (!dialog.open) dialog.showModal();
  resize.observe(scope);
  play(false);
  draw();
  c.focus({ preventScroll: true });
}
