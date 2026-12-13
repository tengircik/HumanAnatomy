import * as T from "three";
import routes from "./routes.json";
import { inspect, specimen } from "./microscopy.js";

// Seamless surface relief in tube coordinates. Texture features are synthetic.
function lining(small, length, radius) {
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
      const relief = small ? grain : Math.pow(Math.abs(grain), 4);
      const index = (x + y * size) * 4;
      data[index] = 226 + 10 * wave + 9 * relief;
      data[index + 1] = 216 + 9 * wave - 64 * vessel + 12 * relief;
      data[index + 2] = 208 + 12 * wave - 44 * vessel;
      data[index + 3] = 255;
    }
  const map = new T.DataTexture(data, size, size);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(length / (Math.PI * radius), 2);
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function lumen(article, d, sex, initial) {
  const dialog = article.closest("dialog");
  const key = d.path[0],
    small = key === "small_intestine";
  const points = [],
    sections = [];
  let length = 0;
  for (const [name, route] of Object.entries(routes[sex][key])) {
    sections.push({ name, start: length });
    for (const xyz of route) {
      const point = new T.Vector3(...xyz),
        last = points.at(-1);
      if (last) {
        const delta = last.distanceTo(point);
        if (delta < 0.5) continue;
        length += delta;
      }
      points.push(point);
    }
  }
  const curve = new T.CatmullRomCurve3(points);
  curve.arcLengthDivisions = points.length * 6;
  const radius = small ? 6 : 10;
  const segments = Math.ceil(length / (radius * 0.09)),
    sides = 72;
  const tube = new T.TubeGeometry(curve, segments, 1, sides, false);
  const p = tube.attributes.position;
  const v = new T.Vector3();
  const colors = [];
  for (let i = 0; i <= segments; i++) {
    const center = curve.getPointAt(i / segments),
      z = (i * length) / segments;
    for (let j = 0; j <= sides; j++) {
      const a = (j * Math.PI * 2) / sides,
        index = i * (sides + 1) + j;
      const wave =
        z * (small ? 1.28 : 0.37) +
        0.8 * Math.sin(a * 3 + z * 0.18) +
        0.3 * Math.cos(5 * a - z * 0.28);
      const fold =
        Math.pow(0.5 + 0.5 * Math.cos(wave), 3) *
        (0.72 + 0.28 * Math.cos(a * 2 + z * 0.13));
      const ripple = Math.sin(a * 13 + z * 0.54) * Math.cos(z * 2 + a * 3);
      const r =
        radius *
        (1 - 0.26 * fold + 0.025 * ripple + 0.06 * Math.sin(3 * a + z * 0.12));
      v.fromBufferAttribute(p, index).sub(center).multiplyScalar(r).add(center);
      p.setXYZ(index, v.x, v.y, v.z);
      colors.push(
        0.62 + 0.1 * fold,
        0.17 + 0.085 * fold + 0.015 * ripple,
        0.145 + 0.07 * fold,
      );
    }
  }
  tube.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  tube.computeVertexNormals();
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(85, 1.8, 0.05, radius * 8);
  const map = lining(small, length, radius);
  const material = new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: small ? 0.045 : 0.019,
    vertexColors: true,
    roughness: 0.34,
    side: T.BackSide,
  });
  scene.add(
    new T.Mesh(tube, material),
    camera,
    new T.AmbientLight(0xffb59a, 0.15),
  );
  camera.add(new T.PointLight(0xffeee3, radius ** 2 * 3.9, radius * 6));
  scene.background = new T.Color(0x270c12);
  scene.fog = new T.Fog(0x270c12, radius * 1.1, radius * 5);
  const render = new T.WebGLRenderer({ antialias: true });
  render.setSize(1080, 600, false);
  article.innerHTML = `<h2>${small ? "Small intestine" : "Colon"} · ${sex === "f" ? "Female" : "Male"}</h2>
 <p>Atlas-derived route · illustrative lining and caliber · relative position</p>
 <div id="scope"></div>
 <div class="actions"><select id="segment" aria-label="Bowel segment">${sections.map((s) => `<option value="${s.name}">${s.name.replaceAll("_", " ")}</option>`).join("")}</select>
 <button id="ahead">Face forward</button><button id="wall">Study wall</button><output></output></div>
 <input id="travel" type="range" min="0" max="10000" aria-label="Position along bowel"/>
 <small>Wheel or W / S to travel · Drag to look around · Use the slider to jump</small>`;
  const c = render.domElement;
  article.querySelector("#scope").append(c);
  const slider = article.querySelector("#travel"),
    menu = article.querySelector("#segment");
  const find = (name) => sections.find((s) => s.name === name)?.start || 0;
  let pos =
      initial ??
      find(
        d.name.replace("jejenum", "jejunum").replace("horizonal", "horizontal"),
      ),
    yaw = 0,
    pitch = 0,
    frame;
  function draw() {
    frame = 0;
    const u = pos / length,
      i = Math.min(segments - 1, Math.floor(u * segments));
    curve.getPointAt(u, camera.position);
    camera.up
      .lerpVectors(tube.normals[i], tube.normals[i + 1], u * segments - i)
      .normalize();
    camera.lookAt(curve.getTangentAt(u).add(camera.position));
    camera.rotateY(yaw);
    camera.rotateX(pitch);
    // Ignore remote loops near the camera at a tight bend.
    const span = 110;
    const first = Math.max(0, i - span),
      last = Math.min(segments, i + span);
    tube.setDrawRange(first * sides * 6, (last - first) * sides * 6);
    render.render(scene, camera);
    menu.value = sections.findLast((s) => s.start <= pos).name;
    slider.value = Math.round(u * 10000);
    article.querySelector("output").textContent = (100 * u).toFixed(1) + "%";
  }
  function move(value) {
    pos = T.MathUtils.clamp(value, 0, length);
    if (!frame) frame = requestAnimationFrame(draw);
  }
  slider.oninput = () => move((length * slider.value) / 10000);
  menu.onchange = () => move(find(menu.value));
  c.onwheel = (e) => {
    e.preventDefault();
    move(pos + e.deltaY * (e.deltaMode ? 1 : 0.024));
  };
  c.onpointerdown = (e) => c.setPointerCapture(e.pointerId);
  c.onpointermove = (e) => {
    if (!c.hasPointerCapture(e.pointerId)) return;
    yaw -= e.movementX * 0.007;
    pitch = T.MathUtils.clamp(pitch - e.movementY * 0.007, -1.5, 1.5);
    move(pos);
  };
  article.querySelector("#ahead").onclick = () => {
    yaw = pitch = 0;
    move(pos);
  };
  const keys = (e) => {
    if (["w", "s"].includes(e.key.toLowerCase())) {
      e.preventDefault();
      move(pos + (e.key.toLowerCase() === "w" ? 2 : -2));
    }
  };
  dialog.addEventListener("keydown", keys);
  function dispose() {
    dialog.removeEventListener("keydown", keys);
    dialog.removeEventListener("close", dispose);
    cancelAnimationFrame(frame);
    tube.dispose();
    material.dispose();
    map.dispose();
    render.dispose();
    render.forceContextLoss();
  }
  dialog.addEventListener("close", dispose);
  article.querySelector("#wall").onclick = () => {
    dispose();
    inspect(article, specimen(d));
    const back = document.createElement("button");
    back.textContent = "Return to lumen";
    back.id = "resume";
    back.onclick = () => {
      back.remove();
      lumen(article, d, sex, pos);
    };
    article.before(back);
    dialog.addEventListener("close", () => back.remove(), { once: true });
  };
  if (!dialog.open) dialog.showModal();
  draw();
}
