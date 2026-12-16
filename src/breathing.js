import { BufferAttribute, BufferGeometry, MathUtils } from "three";

const { smoothstep } = MathUtils;
export const cycle = 4;
export const inspiration = 1.6;

// Smooth reversals at both ends, with a longer passive return.
export function expansion(seconds) {
  const phase = seconds % cycle;
  const u =
    phase < inspiration
      ? phase / inspiration
      : (cycle - phase) / (cycle - inspiration);
  return (1 - Math.cos(Math.PI * u)) / 2;
}

// Reference coordinates are in metres. Share a continuous field across
// cartilage, bone and the chest surface so adjacent endpoints stay together.
export function chestOffset(x, y, z, female, pulmonary, out) {
  const mid = female ? -0.005 : 0.005;
  const apex = female ? 0.59 : 0.615;
  const back = female ? -0.157 : -0.092;
  const depth = female ? 0.153 : 0.19;
  const h = (apex - y) / 0.23;
  const side = Math.abs(x - mid);
  const front = smoothstep((z - back) / depth, 0, 0.98);
  const lateral = smoothstep(side, 0.025, 0.128);
  const lower = smoothstep(h, 0.12, 0.93);
  const weight =
    smoothstep(h, -0.18, 0.16) *
    (1 - smoothstep(h, 1.08, 1.68)) *
    (1 - smoothstep(side, 0.155, 0.212));
  const pump = front * (1 - 0.42 * lower);
  const bucket = lateral * (0.35 + 0.65 * lower);
  out.x = Math.sign(x - mid) * bucket * 0.006 * weight;
  out.z = pump * 0.008 * weight;
  out.y =
    (pulmonary
      ? -0.012 * smoothstep(h, 0.04, 1)
      : 0.006 * pump + 0.005 * bucket) * weight;
  return out;
}

// Blend toward the rib displacement where the lung base approaches the rim.
export function descentWeight(x, z, female) {
  const u = Math.abs((x - (female ? -0.005 : 0.005)) / 0.131);
  const v = Math.abs(
    (z - (female ? -0.078 : 0.009)) / (female ? 0.087 : 0.101),
  );
  return 1 - smoothstep((u ** 3.5 + v ** 3.5) ** (1 / 3.5), 0.64, 1);
}

// One continuous displacement field per organ family keeps component
// surfaces together and tapers bowel and ureter motion toward the pelvis.
const abdominal = new Set([
  "stomach",
  "liver",
  "pancreas",
  "biliary_tree",
  "gallbladder_",
  "spleen",
  "upper_urinary_tract",
  "small_intestine",
  "colon",
  "visceral_adipose",
]);
export const isAbdominal = (d) =>
  abdominal.has(d.path[0]) && d.name !== "rectum";
export const isPassage = (d) =>
  /^(inferior_vena_cava_[ab]|descending_aorta_[ab]|esophagus)$/.test(d.name);
export function abdominalOffset(x, y, z, female, group, out) {
  const h = y - (female ? 0 : 0.027);
  const upper = smoothstep(h, 0.12, 0.395);
  const envelope = smoothstep(h, 0.045, 0.205);
  const w = descentWeight(x, z, female);
  const renal = group === "upper_urinary_tract";
  const excursion = renal ? 0.006 : group === "pancreas" ? 0.007 : 0.01;
  const depth = excursion * envelope * (0.32 + 0.68 * upper);
  const contact = smoothstep(h, 0.335, 0.392);
  out.y = -depth * (1 - contact) - contact * (0.004 + 0.01 * w);
  out.x = 0;
  out.z = 0.003 * envelope * (1 - 0.65 * upper) * (renal ? 0.34 : 1);
  return out;
}

// Sample the sheet in a 2 mm grid. Each vertex contributes a smooth
// neighborhood so coarse and detailed lung surfaces share a contact zone.
function contactField(sheet) {
  const grid = new Float32Array(192 * 192).fill(-1);
  const p = sheet.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * 500 + 96,
      z = p.getZ(i) * 500 + 96;
    for (let a = Math.round(x) - 5; a <= Math.round(x) + 5; a++)
      for (let b = Math.round(z) - 5; b <= Math.round(z) + 5; b++) {
        const k = a * 192 + b;
        const h = p.getY(i) - 0.00024 * ((a - x) ** 2 + (b - z) ** 2);
        grid[k] = Math.max(grid[k], h);
      }
  }
  return (x, y, z) => {
    const a = x * 500 + 96,
      b = z * 500 + 96;
    if (a < 0 || b < 0 || a >= 191 || b >= 191) return 0;
    const u = Math.floor(a),
      v = Math.floor(b),
      i = u * 192 + v;
    const h = MathUtils.lerp(
      MathUtils.lerp(grid[i], grid[i + 192], a - u),
      MathUtils.lerp(grid[i + 1], grid[i + 193], a - u),
      b - v,
    );
    // Smooth the transition into unaffected tissue.
    const penetration = h - y + 0.001;
    return Math.min(
      0.022,
      Math.max(0, penetration + 0.002) ** 2 /
        (0.004 + Math.max(0, penetration)),
    );
  };
}

export function breathing(meshes) {
  const sheet = meshes.find((m) => m.userData.name === "diaphragm");
  let clearance;
  const parts = meshes.filter(
    ({ userData: d }) =>
      isAbdominal(d) ||
      d.path[0] === "diaphragm" ||
      d.name === "esophagus" ||
      ["thoracic_cage", "lungs", "tracheobronchial_tree"].includes(d.path[0]) ||
      [
        "diaphragm",
        "sternum",
        "manubrium",
        "skin",
        "subcutaneous_fat_model",
      ].includes(d.name),
  );
  const prepared = new WeakSet();
  const offset = {};
  function prepare(mesh) {
    const g = mesh.geometry,
      d = mesh.userData;
    const pulmonary = ["lungs", "tracheobronchial_tree"].includes(d.path[0]);
    const abdomen = isAbdominal(d);
    const lung = sheet && d.path[0] === "lungs";
    if (lung) clearance ??= contactField(sheet);
    const p = g.attributes.position;
    const delta = new BufferAttribute(new Float32Array(p.count * 3), 3);
    const fit = lung
      ? new BufferAttribute(new Float32Array(p.count * 3), 3)
      : null;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        female = d.sex === "f";
      if (fit && y < 0.49) fit.setY(i, clearance(x, y, z));
      if (abdomen) {
        abdominalOffset(x, y, z, female, d.path[0], offset);
        delta.setXYZ(i, offset.x, offset.y, offset.z);
        continue;
      }
      chestOffset(x, y, z, female, pulmonary, offset);
      // The costal rim follows the cage while the central sheet descends.
      if (d.name === "skin" || d.name === "subcutaneous_fat_model") {
        const h = y - (female ? 0 : 0.027);
        const front = smoothstep(
          z,
          female ? -0.065 : 0.025,
          female ? 0.008 : 0.099,
        );
        offset.z +=
          0.006 *
          front *
          smoothstep(h, 0.06, 0.235) *
          (1 - smoothstep(h, 0.26, 0.397)) *
          (1 - smoothstep(Math.abs(x), 0.106, 0.18));
      }
      if (d.name === "esophagus") {
        abdominalOffset(x, y, z, female, "stomach", offset);
        const distal =
          1 - smoothstep(y, female ? 0.397 : 0.424, female ? 0.454 : 0.481);
        offset.y *= distal;
        offset.z *= distal;
      }
      if (d.path[0] === "diaphragm" || pulmonary) {
        const w = descentWeight(x, z, female);
        if (pulmonary) {
          const base =
            1 - smoothstep(y, female ? 0.405 : 0.43, female ? 0.49 : 0.515);
          const dy = offset.y;
          chestOffset(x, y, z, female, false, offset);
          offset.y = dy + (offset.y - dy) * base * (1 - w);
        } else {
          const anchor = smoothstep(y, 0.3, female ? 0.383 : 0.41);
          offset.x *= anchor;
          offset.z *= anchor;
          offset.y = (offset.y * (1 - w) - 0.014 * w) * anchor;
        }
      }
      delta.setXYZ(i, offset.x, offset.y, offset.z);
    }
    g.morphTargetsRelative = true;
    g.morphAttributes.position = fit ? [delta, fit] : [delta];
    if (d.name === "diaphragm") {
      // Change the light response as the domes flatten. Only build once.
      const peak = new BufferGeometry();
      const positions = p.clone();
      for (let i = 0; i < positions.array.length; i++)
        positions.array[i] += delta.array[i];
      peak.setAttribute("position", positions);
      peak.setIndex(g.index);
      peak.computeVertexNormals();
      const normals = peak.attributes.normal;
      for (let i = 0; i < normals.array.length; i++)
        normals.array[i] -= g.attributes.normal.array[i];
      g.morphAttributes.normal = [normals];
    }
    g.computeBoundingBox();
    g.computeBoundingSphere();
    mesh.updateMorphTargets();
    prepared.add(g);
  }
  return (amount) => {
    for (const mesh of parts) {
      if (!mesh.visible) continue;
      if (!prepared.has(mesh.geometry)) {
        if (
          !amount &&
          !mesh.geometry.morphAttributes.position &&
          !(sheet?.visible && mesh.userData.path[0] === "lungs")
        )
          continue;
        prepare(mesh);
      }
      mesh.morphTargetInfluences[0] = amount;
      if (mesh.morphTargetInfluences.length === 2)
        mesh.morphTargetInfluences[1] = sheet.visible ? 1 : 0;
    }
  };
}
