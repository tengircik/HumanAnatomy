import * as T from "three";
import { tract } from "./tract.js";
import { buildWall, oralLandmarks } from "./lumenMesh.js";
import { inspect, specimen } from "./microscopy.js";

// Seamless surface relief in tube coordinates. Texture features are synthetic.
function lining() {
  const size = 512,
    data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = (x * Math.PI * 2) / size,
        v = (y * Math.PI * 2) / size;
      const wave = Math.sin(5 * u + 3 * v) + 0.7 * Math.sin(8 * v - 3 * u);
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
      data[index] = 226 + 10 * wave + 9 * relief;
      data[index + 1] =
        208 + 12 * wave - 76 * vessel - 36 * branch + 13 * relief;
      data[index + 2] = 202 + 12 * wave - 50 * vessel - 25 * branch;
      data[index + 3] = 255;
    }
  const map = new T.DataTexture(data, size, size);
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
  const { tube, profile, windowAt } = buildWall(path);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(82, 1, 0.06, 320);
  const map = lining();
  const material = new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.038,
    vertexColors: true,
    roughness: 0.42,
    side: T.BackSide,
  });
  const oral = oralLandmarks(map),
    light = new T.PointLight(0xffeee5);
  scene.add(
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
 <div id="scope"><span id="landmark"></span><span id="nextStop"></span></div>
 <div class="routePosition"><input id="travel" type="range" min="0" max="10000" step="1" aria-label="Position along digestive tract"><output></output></div>
 <div class="actions" id="drive">
 <select id="segment" aria-label="Digestive segment">${path.sections.map((s) => '<option value="' + s.name + '">' + s.label + "</option>").join("")}</select>
 <button id="reverse" title="Travel backward">Back</button>
 <button class="primary" id="cruise">Play</button>
 <button id="forward" title="Travel forward">Forward</button>
 <select id="pace" aria-label="Travel speed">${[0.25, 0.5, 1, 2, 4, 8].map((n) => '<option value="' + n + '" ' + (n === 1 ? "selected" : "") + ">" + n + "×</option>").join("")}</select>
 <button id="turn">Turn around</button><button id="ahead">Face forward</button><button id="wall">Study wall</button></div>
 <small>Scroll or hold W / S to travel · Drag to look around · Atlas-guided path with illustrative connections, lining and relative distances</small>`;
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
    const section = path.at(pos),
      [w, h] = profile(pos, shape),
      r = Math.sqrt(w * h);
    path.center(pos, camera.position);
    path.center(pos + 4, look);
    camera.lookAt(look);
    camera.rotateY(yaw);
    camera.rotateX(pitch);
    scene.fog.near = r * 1.25;
    scene.fog.far = r * 6;
    const oralFade = T.MathUtils.smoothstep(pos, 30, 90);
    light.intensity = r * r * (2.15 + 1.2 * oralFade);
    const ahead = pos + r * 1.95;
    path.center(ahead, fill.position);
    fill.intensity = r * r * 1.2;
    fill.distance = 4 * r;
    light.distance = r * 6;
    oral.visible = pos < 245;
    windowAt(pos, r);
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
    article.querySelector("output").textContent =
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
    const dt = Math.min(0.08, (now - last) / 1000);
    last = now;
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
    if (held || auto || pos !== target) frame = requestAnimationFrame(tick);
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
    held = 0;
    target = clamp(target + delta);
    play(false);
    request();
  }
  slider.oninput = () => seek((path.length * slider.value) / 10000);
  menu.onchange = () => {
    const start = path.startFor({ name: menu.value, path: [] });
    menu.value = "";
    yaw = pitch = 0;
    seek(start);
    draw();
  };
  el("cruise").onclick = () => {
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
        resources.add(o.geometry);
        resources.add(o.material);
      }
    });
    resources.forEach((r) => r.dispose());
    render.dispose();
    render.forceContextLoss();
  }
  dialog.addEventListener("close", dispose);
  el("wall").onclick = () => {
    const section = path.at(pos);
    const saved = { pos, yaw, pitch, pace: el("pace").value };
    dispose();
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
  };
  if (!dialog.open) dialog.showModal();
  resize.observe(scope);
  play(false);
  draw();
  c.focus({ preventScroll: true });
}
