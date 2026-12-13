import arms from "./arms.json";
import gonads from "./gonads.json";
import { tissue } from "./tissue.js";
import { landmarks, navigation } from "./navigation.js";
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
    .replace(/_([RL])$/, (_, side) => (side === "R" ? " (right)" : " (left)"))
    .replaceAll("_", " ")
    .trim()
    .replace(/^./, (c) => c.toUpperCase());
export const family = (d) => d.path[0];
function pigment(d) {
  const name = d.name;
  if (d.external && !d.arm)
    return family(d) === "testes" ? "#deb49a" : "#b57b66";
  if (/teeth|palate/.test(name)) return "#e0c9a8";
  if (/gingiva|ginviva|mucosa|tongue/.test(name)) return "#b96767";
  if (/sclera/.test(name)) return "#ddd4c3";
  if (family(d) === "heart") return "#a73936";
  if (family(d) === "lungs") return "#c5787c";
  if (family(d) === "small_intestine") return "#d99079";
  if (family(d) === "colon") return "#b26b5a";
  if (d.system === "circulatory" && /vein|vena|portal/.test(name))
    return "#4981bf";
  if (family(d) === "mammary_gland") return "#e0a993";
  if (/adipose|omentum/.test(name)) return "#edc27d";
  if (family(d) === "liver") return "#993f37";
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
async function geometry(sex, key, items) {
  const response = await fetch("./" + sex + "-" + key + ".bin");
  if (!response.ok) throw Error(key);
  const raw = gunzipSync(new Uint8Array(await response.arrayBuffer()));
  const words = new Uint32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  let i = 0;
  return items.map(() => {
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
    g.computeVertexNormals();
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
  el.append(canvas);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  const controls = new OrbitControls(cam, canvas);
  controls.zoomToCursor = false;
  controls.zoomSpeed = 1.6;
  controls.minDistance = 0.003;
  controls.maxDistance = 9;
  const key = new T.DirectionalLight(0xffeee0, 2.65),
    rim = new T.DirectionalLight(0xb8d5ff, 2.2);
  key.position.set(3, 5, 4);
  rim.position.set(-4, 2, -4);
  cam.add(key, rim);
  scene.add(cam, new T.HemisphereLight(0xfff2e7, 0xb09394, 0.87));
  const all = await (await fetch("./" + sex + ".json")).json();
  const [geos, limbs] = await Promise.all([
    geometry(sex, "overview", all),
    geometry(sex, "arms", arms),
  ]);
  all.push(...arms.map((d) => ({ ...d })));
  geos.push(...limbs);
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
  const meshes = all.map((d, i) => {
    d.file = d.external ? "bp3d" : d.system;
    if (d.system === "lower_limb") d.system = "skeletal";
    geos[i].computeBoundingSphere();
    const mesh = new T.Mesh(geos[i], tissue(d));
    mesh.userData = d;
    d.sex = sex;
    scene.add(mesh);
    return mesh;
  });
  const skin = meshes.find((m) => m.userData.name === "skin");
  const floor = new T.Box3().setFromObject(skin).min.y;
  const loaded = new Set();
  async function detail(m) {
    const file = m.userData.file;
    if (file === "bp3d" || file === "endocrine" || loaded.has(file)) return;
    loaded.add(file);
    const list = meshes.filter((m) => m.userData.file === file);
    try {
      const data = await geometry(sex, file, list);
      list.forEach((o, i) => {
        o.geometry.dispose();
        o.geometry = data[i];
        o.userData.full = true;
      });
      events.draw();
    } catch (e) {
      loaded.delete(file);
      events.error("Detail unavailable · using overview");
    }
  }
  const ray = new T.Raycaster();
  function pick(e) {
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
      .filter((h) =>
        renderer.clippingPlanes.every((p) => p.distanceToPoint(h.point) >= 0),
      );
    return (
      hits.find((h) => h.object !== skin || skin.material.opacity > 0.65) ||
      hits[0]
    );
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
      const h = pick(e);
      if (h) events.select(h);
    }
  });
  function frame(list) {
    const box = new T.Box3();
    for (const m of list) box.expandByObject(m);
    const c = box.getCenter(new V()),
      size = box.getSize(new V());
    const dist = Math.max(size.y, size.x / cam.aspect, size.z) * 2.22;
    look(c, dist);
    view.focused = true;
  }
  function look(c, dist) {
    view.nav.reset();
    view.focused = false;
    controls.target.copy(c);
    cam.position.copy(c).add(new V(0, 0, dist));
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
  const moving = ["heart", "lungs", "thyroid_gland"].map((group) => {
    const list = meshes.filter((m) => family(m.userData) === group);
    const box = new T.Box3();
    list.forEach((m) => box.expandByObject(m));
    return { list, center: box.getCenter(new V()) };
  });
  function animate(time, enlarged) {
    const scales = [
      1 - 0.068 * Math.pow((1 - Math.cos(time * 2 * Math.PI * 1.2)) / 2, 3),
      1 + 0.034 * Math.sin(time * Math.PI * 0.5),
      enlarged ? 1.4 : 1,
    ];
    moving.forEach(({ list, center }, i) =>
      list.forEach((m) => {
        m.scale.setScalar(scales[i]);
        m.position.copy(center).multiplyScalar(1 - scales[i]);
      }),
    );
  }
  function paint(state) {
    for (const m of meshes) {
      const d = m.userData,
        mat = m.material;
      m.visible = state.show(m) && !(m === skin && state.opacity === 0);
      mat.color.set(
        m === skin && state.opacity < 0.5
          ? "#a3c9dc"
          : state.art
            ? colors[d.system]
            : pigment(d),
      );
      mat.emissive.set(state.selected(m) ? 0x260907 : 0);
      mat.opacity = m === skin ? state.opacity : 1;
      mat.transparent = mat.opacity < 1;
      mat.depthWrite = !mat.transparent;
      mat.side = mat.transparent ? T.FrontSide : T.DoubleSide;
      mat.roughness = state.art ? 0.94 : mat.userData.roughness;
      mat.userData.strength.value = state.art ? 0 : 1;
    }
    const axis = state.plane - 1;
    renderer.clippingPlanes =
      axis < 0
        ? []
        : [
            new T.Plane(
              new V().setComponent(axis, -1),
              (state.cut - 0.5) * [1.1, 2, 0.5][axis],
            ),
          ];
  }
  const view = {
    arms: meshes.filter((m) => m.userData.arm),
    anchors: landmarks(meshes, floor),
    sex,
    el,
    meshes,
    cam,
    controls,
    canvas,
    detail,
    frame,
    paint,
    animate,
    scene,
    resize,
    floor,
    look,
    render: () => renderer.render(scene, cam),
  };
  view.nav = navigation(view, events, pick);
  return view;
}
