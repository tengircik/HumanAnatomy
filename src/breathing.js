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

export function breathing(meshes) {
  const parts = meshes.filter(
    ({ userData: d }) =>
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
    const p = g.attributes.position;
    const delta = new BufferAttribute(new Float32Array(p.count * 3), 3);
    for (let i = 0; i < p.count; i++) {
      chestOffset(
        p.getX(i),
        p.getY(i),
        p.getZ(i),
        d.sex === "f",
        pulmonary,
        offset,
      );
      // The costal rim follows the cage while the central sheet descends.
      if (d.name === "diaphragm" || pulmonary) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          female = d.sex === "f";
        const w = descentWeight(x, z, female);
        if (pulmonary) {
          const base =
            1 - smoothstep(y, female ? 0.405 : 0.43, female ? 0.49 : 0.515);
          const dy = offset.y;
          chestOffset(x, y, z, female, false, offset);
          offset.y = dy + (offset.y - dy) * base * (1 - w);
        } else offset.y = offset.y * (1 - w) - 0.014 * w;
      }
      delta.setXYZ(i, offset.x, offset.y, offset.z);
    }
    g.morphTargetsRelative = true;
    g.morphAttributes.position = [delta];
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
        if (!amount && !mesh.geometry.morphAttributes.position) continue;
        prepare(mesh);
      }
      mesh.morphTargetInfluences[0] = amount;
    }
  };
}
