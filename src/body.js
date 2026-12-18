import { diaphragm } from "./diaphragm.js";
import { breathing } from "./breathing.js";
import { microView } from "./micro3d.js";
import DecodeWorker from "./decode.worker.js?worker&inline";
import { nailPlates, contour } from "./exterior.js";
import penile from "./penis.json";
import { coronaryField } from "./coronary.js";
import { envelope } from "./envelope.js";
import { hair } from "./hair.js";
import { legNerves } from "./nerves.js";
import { contactLighting } from "./contact.js";
import pelvis from "./pelvis.json";
import femaleRegions from "./f-regions.json";
import maleRegions from "./m-regions.json";
import arms from "./arms.json";
import gonads from "./gonads.json";
import { tissue } from "./tissue.js";
import { landmarks, navigation } from "./navigation.js";
import { adipose, mantle } from "./adipose.js";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { gunzipSync } from "fflate";

export const colors = {
  integumentary: "#dbb69c",
  skeletal: "#efe2c4",
  muscular: "#dc6964",
  nervous: "#efbe68",
  circulatory: "#e65061",
  respiratory: "#da94ac",
  digestive: "#c77955",
  endocrine: "#b68bed",
  lymphatic: "#82c891",
  urinary: "#e4a354",
  reproductive: "#699feb",
};
const V = T.Vector3;
export const title = (s) =>
  s
    .replace(/^Allen_/, "")
    .replace("jejenum", "jejunum")
    .replace("horizonal", "horizontal")
    .replace(/_([RL])$/, (_, side) => (side === "R" ? " (right)" : " (left)"))
    .replaceAll("_", " ")
    .trim()
    .replace(/^./, (c) => c.toUpperCase());
export const coronary = (d) =>
  d.path[1] === "blood_vasculature_of_heart" &&
  (d.path[3] === "cardiac_vein" ||
    (d.path[2] === "arteries_of_heart" &&
      !["pulmonary_artery", "aorta"].includes(d.path[3])));
const proximal = new Set([
  "ascending_aorta",
  "aortic_arch",
  "superior_vena_cava",
  "pulmonary_trunk",
  "pulmonary_artery_L",
  "pulmonary_artery_R",
]);
export const family = (d) =>
  d.name === "rectum"
    ? "rectum"
    : d.path[1] === "kidney"
      ? "kidney"
      : coronary(d)
        ? "heart"
        : d.path[0];
export function accompanies(group, d) {
  return (
    (group === "colon" && d.name === "rectum") ||
    (group === "heart" && proximal.has(d.name)) ||
    (group === "lungs" && d.path[0] === "tracheobronchial_tree") ||
    (group === "thoracic_cage" && ["sternum", "manubrium"].includes(d.name)) ||
    (group === "left_foot" && d.path[0] === "left_foot_muscles") ||
    (group === "right_foot" && d.path[0] === "right_foot_muscles")
  );
}
function pigment(d) {
  const name = d.name;
  if (adipose(d)) return "#edbe67";
  if (name === "stomach") return "#ba695b";
  if (name === "esophagus") return "#c98577";
  if (name === "rectum") return "#b36657";
  if (name === "vagina") return "#b56881";
  if (family(d) === "penis" && d.system === "reproductive")
    return name.startsWith("glans")
      ? "#c88587"
      : name.includes("spongiosum")
        ? "#b47987"
        : "#88506a";
  if (proximal.has(name))
    return /pulmonary|vena/.test(name) ? "#644864" : "#b95c4a";
  if (coronary(d)) return d.path[3] === "cardiac_vein" ? "#563349" : "#bd5243";
  if (/cartilage|meniscus/.test(name)) return "#afc4be";
  if (
    /tendon|ligament|tract$|interosseous_membrane/.test(name) &&
    d.system !== "nervous"
  )
    return "#d7c4a1";
  if (d.system === "muscular") return "#a14640";
  if (d.external && !d.arm && !d.region)
    return family(d) === "testes" ? "#deb49a" : "#b57b66";
  if (/teeth|palate/.test(name)) return "#e0c9a8";
  if (/gingiva|ginviva|mucosa|tongue/.test(name)) return "#b96767";
  if (/sclera/.test(name)) return "#ddd4c3";
  if (family(d) === "heart") return "#89322d";
  if (family(d) === "lungs") return "#b77a78";
  if (family(d) === "small_intestine") return "#d99079";
  if (family(d) === "colon") return "#b26b5a";
  if (d.system === "circulatory" && /vein|vena|portal/.test(name))
    return "#4981bf";
  if (family(d) === "mammary_gland") return "#e0a993";
  if (/adipose|omentum/.test(name)) return "#edc27d";
  if (family(d) === "liver") return "#70322c";
  if (family(d) === "Allen_brain") return "#e5b398";
  if (/bronch|trachea/.test(name) && family(d) !== "lungs") return "#bed2d5";
  if (/renal|kidney/.test(name)) return "#b15549";
  return colors[d.system];
}
function thyroid(sex) {
  const [x, y, z] =
    sex === "f" ? [-0.01, 0.599, -0.021] : [-0.002, 0.624, 0.047];
  const parts = [-1, 1].map((k) =>
    new T.SphereGeometry(1, 40, 28)
      .scale(0.009, 0.022, 0.009)
      .rotateZ(-k * 0.16)
      .translate(x + k * 0.014, y, z - 0.006),
  );
  parts.push(
    new T.SphereGeometry(1, 40, 28)
      .scale(0.015, 0.005, 0.003)
      .translate(x, y - 0.005, z + 0.005),
  );
  return mergeGeometries(parts);
}
function acceleratePicking(mesh, partitions) {
  const original = mesh.raycast,
    local = new T.Ray(),
    inverse = new T.Matrix4();
  const cells = partitions.map(({ start, count, min, max }) => ({
    start,
    count,
    box: new T.Box3(new V(...min), new V(...max)).expandByScalar(0.024),
  }));
  mesh.raycast = function (raycaster, hits) {
    const g = this.geometry;
    local
      .copy(raycaster.ray)
      .applyMatrix4(inverse.copy(this.matrixWorld).invert());
    const { start, count } = g.drawRange;
    try {
      for (const cell of cells) {
        if (!local.intersectsBox(cell.box)) continue;
        g.setDrawRange(cell.start, cell.count);
        original.call(this, raycaster, hits);
      }
    } finally {
      g.setDrawRange(start, count);
    }
  };
}
async function geometry(sex, key, items) {
  const response = await fetch("./" + sex + "-" + key + ".bin");
  if (!response.ok) throw Error(key);
  const bytes = await response.arrayBuffer();
  let raw, normals, partitions;
  if (
    bytes.byteLength > 500000 &&
    !["overview", "arms", "regions"].includes(key)
  ) {
    const worker = new DecodeWorker();
    try {
      ({ raw, normals, partitions } = await new Promise((resolve, reject) => {
        worker.onmessage = (e) => resolve(e.data);
        worker.onerror = reject;
        worker.postMessage(bytes, [bytes]);
      }));
    } finally {
      worker.terminate();
    }
  } else raw = gunzipSync(new Uint8Array(bytes));
  const words = new Uint32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  let i = 0;
  return items.map((_, index) => {
    const n = words[i++] * 3,
      t = words[i++] * 3;
    const g = new T.BufferGeometry();
    g.setAttribute(
      "position",
      new T.BufferAttribute(
        new Float32Array(raw.buffer, raw.byteOffset + i * 4, n),
        3,
      ),
    );
    i += n;
    g.setIndex(new T.BufferAttribute(words.slice(i, i + t), 1));
    i += t;
    if (partitions?.[index]) g.partitions = partitions[index];
    if (normals)
      g.setAttribute("normal", new T.BufferAttribute(normals[index], 3));
    else g.computeVertexNormals();
    return g;
  });
}
export async function body(sex, events) {
  const el = document.querySelector("#" + sex),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(32, 1, 0.0001, 30);
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  const canvas = renderer.domElement;
  const scale = document.createElement("span");
  scale.className = "scale";
  el.append(canvas, scale);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  const controls = new OrbitControls(cam, canvas);
  controls.zoomToCursor = false;
  controls.zoomSpeed = 1.6;
  controls.minDistance = 0.000075;
  controls.maxDistance = 9;
  const key = new T.DirectionalLight(0xfff0e3, 2.32),
    rim = new T.DirectionalLight(0xc6dcff, 1.54);
  key.position.set(-3, 4, 4);
  rim.position.set(4, 2, -3);
  cam.add(key, rim);
  scene.add(cam, new T.HemisphereLight(0xfff2e7, 0xb09394, 0.87));
  const all = await (await fetch("./" + sex + ".json")).json();
  const regions = sex === "f" ? femaleRegions : maleRegions;
  const foregut = ["esophagus", "stomach"].map((name, i) => ({
    name,
    system: "digestive",
    path: [name],
    label: title(name),
    id: i ? "FMA:7148" : "FMA:7131",
    external: true,
    region: "foregut",
  }));
  const [geos, limbs, additional, hip, mask, upperGI] = await Promise.all([
    geometry(sex, "overview", all),
    geometry(sex, "arms", arms),
    geometry(sex, "regions", regions),
    sex === "f" ? geometry(sex, "pelvis", pelvis) : [],
    envelope(sex),
    geometry(sex, "foregut", foregut),
  ]);
  // Align the shared thorax template with each assembly's pulmonary envelope.
  additional.forEach((g, i) => {
    if (regions[i].region !== "chest") return;
    const p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j),
        y = p.getY(j),
        z = p.getZ(j);
      const lateral = T.MathUtils.smoothstep(Math.abs(x), 0.013, 0.068);
      const high = T.MathUtils.smoothstep(y, 0.345, 0.53);
      const front = T.MathUtils.smoothstep(
        z,
        sex === "f" ? -0.16 : -0.1,
        sex === "f" ? -0.05 : 0.045,
      );
      if (sex === "f") {
        const rise = T.MathUtils.smoothstep(y, 0.435, 0.55);
        const lift = 0.01 * high + 0.036 * rise;
        // Blend the medial cartilage ends into the separate HRA sternum.
        const medial = front * (1 - lateral);
        const right = 1 - T.MathUtils.smoothstep(x, -0.012, 0.006);
        p.setXYZ(
          j,
          x +
            (x + 0.006) * lateral * (0.048 + 0.104 * high) +
            medial * (0.011 * right - 0.002),
          y + 0.032 * high * (1 - front * 0.85),
          z +
            front * (lift * (0.37 + 0.63 * lateral) + 0.009 * lateral) -
            0.005 * medial * (1 - rise),
        );
      } else {
        const rise = T.MathUtils.smoothstep(y, 0.43, 0.53);
        const side = T.MathUtils.smoothstep(x, -0.08, 0.09);
        p.setXYZ(
          j,
          x + (0.055 * x + 0.003) * lateral,
          y + 0.012 * high * (1 - front),
          z +
            front *
              (0.008 +
                0.007 * rise +
                lateral * (0.003 + 0.011 * side + 0.008 * rise)),
        );
      }
    }
    g.computeVertexNormals();
  });
  all.push(...arms.map((d, index) => ({ ...d, key: "arm-" + index })));
  geos.push(...limbs, ...additional);
  all.push(...regions.map((d) => ({ ...d })));
  if (sex === "f") {
    geos.push(...hip);
    all.push(...pelvis.map((d) => ({ ...d })));
  }
  all.push({
    name: "thyroid_gland",
    system: "endocrine",
    path: ["thyroid_gland"],
    label: "Thyroid gland",
    id: "",
  });
  geos.push(thyroid(sex));
  if (sex === "m")
    for (const { label, id, vertices, indices } of gonads) {
      const name = label.toLowerCase().replace(" ", "_");
      all.push({
        name,
        label,
        id,
        path: [name.endsWith("testis") ? "testes" : "epididymides", name],
        system: "reproductive",
        external: true,
      });
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
      g.setIndex(indices);
      g.computeVertexNormals();
      geos.push(g);
    }
  if (sex === "m") {
    geos.push(...(await geometry(sex, "penis", penile)));
    all.push(...penile.map((d) => ({ ...d })));
  }
  all.push(...foregut);
  geos.push(...upperGI);
  legNerves(sex, all, geos);
  mantle(all, geos);
  diaphragm(sex, all, geos);
  const meshes = all.map((d, i) => {
    d.file = d.illustrative
      ? "model"
      : d.schematic || d.external || d.legacy
        ? "bp3d"
        : d.system;
    if (d.system === "lower_limb") d.system = "skeletal";
    geos[i].computeBoundingSphere();
    d.sex = sex;
    const mesh = new T.Mesh(geos[i], tissue(d, mask));
    if (d.name === "diaphragm") mesh.material.vertexColors = true;
    mesh.userData = d;
    scene.add(mesh);
    return mesh;
  });
  function cardiacShading() {
    const sample = coronaryField(meshes, coronary);
    for (const m of meshes) {
      if (!m.material.defines.CARDIAC_WALL) continue;
      const p = m.geometry.attributes.position;
      const values = new Float32Array(p.count);
      for (let i = 0; i < p.count; i++)
        values[i] = sample(
          p.getX(i) * 1000,
          p.getY(i) * 1000,
          p.getZ(i) * 1000,
        );
      m.geometry.setAttribute("proximity", new T.BufferAttribute(values, 1));
    }
  }
  cardiacShading();
  const skin = meshes.find((m) => m.userData.name === "skin");
  const floor = new T.Box3().setFromObject(skin).min.y;
  const nails = nailPlates(sex);
  nails.visible = false;
  scene.add(nails);
  let original,
    styled,
    exterior = false,
    custom = false,
    density = 100,
    showHair = false;
  const coats = new Map();
  const loaded = new Set();
  async function detail(m) {
    const file = m.userData.file;
    if (
      file === "model" ||
      file === "bp3d" ||
      file === "endocrine" ||
      loaded.has(file)
    )
      return;
    loaded.add(file);
    const list = meshes.filter((m) => m.userData.file === file);
    try {
      const data = await geometry(sex, file, list);
      list.forEach((o, i) => {
        o.geometry.dispose();
        o.geometry = data[i];
        if (o.geometry.partitions) acceleratePicking(o, o.geometry.partitions);
        o.userData.full = true;
      });
      if (list.some((m) => family(m.userData) === "heart")) cardiacShading();
      if (list.includes(skin)) updateHair();
      events.draw();
    } catch (e) {
      loaded.delete(file);
      events.error("Detail unavailable · using overview");
    }
  }
  const ray = new T.Raycaster();
  function pick(e) {
    if (
      view.study &&
      cam.position.distanceTo(controls.target) < view.study.start
    )
      return;
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(
      {
        x: ((e.clientX - b.left) / b.width) * 2 - 1,
        y: 1 - ((e.clientY - b.top) / b.height) * 2,
      },
      cam,
    );
    const hits = ray
      .intersectObjects(
        meshes.filter((m) => m.visible),
        false,
      )
      .filter(
        (h) =>
          (!h.object.material.userData.mask.active.value ||
            h.object === skin ||
            mask.contains(h.point)) &&
          renderer.clippingPlanes.every((p) => p.distanceToPoint(h.point) >= 0),
      );
    return hits.find((h) => h.object.material.opacity > 0.65) || hits[0];
  }
  let start;
  canvas.addEventListener("pointerdown", (e) => {
    start = e;
    events.active(sex);
  });
  canvas.addEventListener("pointerup", (e) => {
    if (
      start &&
      e.button === 0 &&
      Math.hypot(start.clientX - e.clientX, start.clientY - e.clientY) < 5
    ) {
      if (
        view.study &&
        cam.position.distanceTo(controls.target) < view.study.start * 0.37
      ) {
        const b = canvas.getBoundingClientRect();
        const hit = micro.identify(
          new T.Vector2(
            ((e.clientX - b.left) * 2) / b.width - 1,
            1 - ((e.clientY - b.top) * 2) / b.height,
          ),
        );
        if (hit) events.hint(hit, 5500);
        return;
      }
      const h = pick(e);
      if (h) events.select(h);
    }
  });
  canvas.addEventListener("dblclick", (e) => {
    const hit = pick(e);
    if (hit) events.focus(hit.object.userData);
  });
  function frame(list, dir) {
    const box = new T.Box3();
    for (const m of list) box.expandByObject(m);
    const c = box.getCenter(new V());
    // Fit the projected vertices, including depth. Leave space for controls.
    const right = new V().crossVectors(cam.up, dir).normalize();
    const up = new V().crossVectors(dir, right);
    const p = new V();
    let dist = 0.009;
    const slope = Math.tan(T.MathUtils.degToRad(cam.fov / 2));
    for (const m of list) {
      const points = m.geometry.attributes.position;
      for (let i = 0; i < points.count; i++) {
        p.fromBufferAttribute(points, i).applyMatrix4(m.matrixWorld).sub(c);
        dist = Math.max(
          dist,
          p.dot(dir) +
            Math.max(
              Math.abs(p.dot(right)) / (cam.aspect * 0.87),
              Math.abs(p.dot(up)) / 0.74,
            ) /
              slope,
        );
      }
    }
    look(c, dist, dir);
    view.focused = true;
    view.focusDistance = dist;
  }
  function look(c, dist, dir = new V(0, 0, 1)) {
    view.nav.reset();
    view.study = null;
    view.focusDistance = null;
    view.focused = false;
    controls.target.copy(c);
    cam.position.copy(c).addScaledVector(dir, dist);
    controls.update();
  }
  function resize() {
    if (!el.clientWidth) return;
    cam.aspect = el.clientWidth / el.clientHeight;
    cam.updateProjectionMatrix();
    renderer.setSize(el.clientWidth, el.clientHeight, false);
    events.draw();
  }
  new ResizeObserver(resize).observe(el);
  resize();
  const breathe = breathing(meshes);
  const moving = ["heart", "thyroid_gland"].map((group) => {
    const list = meshes.filter((m) => family(m.userData) === group);
    const box = new T.Box3();
    list.forEach((m) => box.expandByObject(m));
    return { list, center: box.getCenter(new V()) };
  });
  function animate(state, enlarged, expansion) {
    breathe(expansion);
    const scales = [
      1 -
        0.068 *
          T.MathUtils.clamp(
            (270 - state.volume[0] - state.volume[3]) / 162,
            0,
            1,
          ),
      enlarged ? 1.4 : 1,
    ];
    moving.forEach(({ list, center }, i) =>
      list.forEach((m) => {
        m.scale.setScalar(scales[i]);
        m.position.copy(center).multiplyScalar(1 - scales[i]);
      }),
    );
  }
  function updateHair() {
    skin.material.userData.hair.value = showHair ? density * 0.01 : 0;
    if (!skin.userData.full) return;
    original ??= skin.geometry;
    skin.geometry = custom
      ? (styled ??= contour(original, sex === "m"))
      : original;
    if (custom && !styled.partitions && original.partitions) {
      // The styled silhouette moves vertices by less than 40 mm.
      styled.partitions = original.partitions.map((cell) => ({
        ...cell,
        min: cell.min.map((v) => v - 0.04),
        max: cell.max.map((v) => v + 0.04),
      }));
    }
    if (original.partitions && skin.pickGeometry !== skin.geometry) {
      skin.pickGeometry = skin.geometry;
      skin.raycast = T.Mesh.prototype.raycast;
      acceleratePicking(skin, skin.geometry.partitions);
    }
    nails.visible = exterior;
    if (showHair && !coats.has(custom)) {
      const coat = hair(skin.geometry, view.anchors[5], sex === "m");
      coats.set(custom, coat);
      scene.add(coat);
    }
    for (const [key, coat] of coats) {
      coat.visible = showHair && key === custom;
      coat.userData.setDensity(density);
    }
  }
  let ink = false;
  function paint(state) {
    ink = state.art;
    exterior = state.show(skin) && state.opacity === 1 && !state.plane;
    mask.active.value =
      state.context &&
      state.show(skin) &&
      state.opacity > 0 &&
      !exterior &&
      !state.plane;
    custom = exterior && state.contour;
    density = state.density;
    showHair = exterior && state.hair && density > 0;
    if (exterior) detail(skin);
    updateHair();
    for (const m of meshes) {
      const d = m.userData,
        mat = m.material;
      mat.userData.mask.active.value = mask.active.value && m.parent === scene;
      m.visible =
        (!exterior || m === skin) &&
        state.show(m) &&
        state.fades.get(m) !== 0 &&
        !(m === skin && state.opacity === 0) &&
        !(adipose(d) && state.fat === 0);
      mat.color.set(
        d.name === "diaphragm"
          ? "#ffffff"
          : state.art
            ? colors[d.system]
            : pigment(d),
      );
      if (m === skin)
        mat.color.lerp(
          new T.Color("#a3c9dc"),
          1 - T.MathUtils.smoothstep(state.opacity, 0.2, 0.9),
        );
      mat.emissive.set(state.selected(m) && state.context ? 0x100503 : 0);
      const ghost = state.context && d.region === "skull" && !state.selected(m);
      mat.opacity =
        m === skin
          ? state.opacity
          : adipose(d)
            ? state.fat
            : (state.fades.get(m) ?? (ghost ? 0.24 : 1));
      if (mat.transparent !== mat.opacity < 1) mat.needsUpdate = true;
      mat.transparent = mat.opacity < 1;
      m.renderOrder = m === skin ? 3 : d.illustrative ? 2 : adipose(d) ? 1 : 0;
      mat.depthWrite = !mat.transparent;
      mat.side = mat.transparent ? T.FrontSide : T.DoubleSide;
      mat.roughness = state.art ? 0.94 : mat.userData.roughness;
      mat.userData.strength.value = state.art
        ? 0
        : m === skin
          ? T.MathUtils.smoothstep(state.opacity, 0.25, 0.85)
          : 1;
    }
    const axis = state.plane - 1;
    renderer.clippingPlanes =
      axis < 0
        ? []
        : [
            new T.Plane(
              new V().setComponent(axis, state.reverse ? 1 : -1),
              state.offset * (state.reverse ? -1 : 1),
            ),
          ];
  }
  const micro = microView(renderer, events.draw);
  const shade = contactLighting(renderer, scene, cam);
  const view = {
    anchors: landmarks(meshes, floor),
    sex,
    el,
    meshes,
    cam,
    controls,
    canvas,
    clipped: (point) =>
      renderer.clippingPlanes.some((plane) => plane.distanceToPoint(point) < 0),
    detail,
    frame,
    paint,
    animate,
    scene,
    resize,
    floor,
    look,
    render: () => {
      const ratio = view.study
        ? cam.position.distanceTo(controls.target) / view.study.start
        : Infinity;
      if (ratio > 0.37) view.macro();
      if (ratio < 1) {
        const label = micro(cam, view.study.d, ratio);
        if (scale.textContent !== label) scale.textContent = label;
      }
    },
    macro: () => {
      const dist = cam.position.distanceTo(controls.target);
      const field =
        2 * dist * Math.tan(T.MathUtils.degToRad(cam.fov / 2)) * 1000;
      const text =
        dist < 1.65
          ? "Vertical field · " + field.toFixed(field < 10 ? 1 : 0) + " mm"
          : "";
      if (scale.textContent !== text) scale.textContent = text;
      cam.near = Math.min(0.035, dist * 0.025);
      cam.updateProjectionMatrix();
      shade(ink);
    },
  };
  view.nav = navigation(view, events, pick);
  return view;
}
