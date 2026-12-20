import { gunzipSync } from "fflate";
// Spatially group large reference meshes without changing the triangles.
// Supplemental overlays retain original face order for linked picking.
function partition(v, index) {
  const ids = new Int32Array(index.length / 3);
  const cells = new Map();
  for (let j = 0; j < index.length; j += 3) {
    const k = index[j] * 3;
    const key =
      Math.floor(v[k] * 20) +
      64 * Math.floor(v[k + 1] * 20) +
      4096 * Math.floor(v[k + 2] * 20);
    ids[j / 3] = key;
    if (!cells.has(key))
      cells.set(key, {
        start: 0,
        count: 0,
        min: [Infinity, Infinity, Infinity],
        max: [-Infinity, -Infinity, -Infinity],
      });
    cells.get(key).count += 3;
  }
  let next = 0;
  for (const cell of cells.values()) {
    cell.start = next;
    next += cell.count;
    cell.count = 0;
  }
  const sorted = new Uint32Array(index.length);
  for (let j = 0; j < ids.length; j++) {
    const cell = cells.get(ids[j]);
    for (let k = 0; k < 3; k++) {
      const id = index[3 * j + k];
      sorted[cell.start + cell.count++] = id;
      for (let axis = 0; axis < 3; axis++) {
        const value = v[id * 3 + axis];
        cell.min[axis] = Math.min(cell.min[axis], value);
        cell.max[axis] = Math.max(cell.max[axis], value);
      }
    }
  }
  index.set(sorted);
  return [...cells.values()];
}
// Keep inflation and area-weighted normal accumulation off the UI thread.
export function decode({ data, spatial, mask, count }) {
  const raw = gunzipSync(new Uint8Array(data));
  if (mask) return { raw };
  if (raw.byteLength % 4) throw Error("Unaligned mesh data");
  const words = new Uint32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  const normals = [],
    partitions = [];
  let i = 0;
  while (i < words.length) {
    const n = words[i++] * 3,
      t = words[i++] * 3;
    if (!Number.isSafeInteger(t) || i + n + t > words.length)
      throw Error("Truncated mesh data");
    const v = new Float32Array(raw.buffer, raw.byteOffset + i * 4, n),
      normal = new Float32Array(n);
    i += n;
    for (let stop = i + t; i < stop;) {
      const a = words[i++] * 3,
        b = words[i++] * 3,
        c = words[i++] * 3;
      if (a >= n || b >= n || c >= n) throw Error("Invalid triangle");
      const x = v[b] - v[a],
        y = v[b + 1] - v[a + 1],
        z = v[b + 2] - v[a + 2],
        u = v[c] - v[a],
        w = v[c + 1] - v[a + 1],
        r = v[c + 2] - v[a + 2];
      const nx = y * r - z * w,
        ny = z * u - x * r,
        nz = x * w - y * u;
      for (const j of [a, b, c]) {
        normal[j] += nx;
        normal[j + 1] += ny;
        normal[j + 2] += nz;
      }
    }
    for (let j = 0; j < n; j += 3) {
      const k =
        1 /
        (Math.sqrt(normal[j] ** 2 + normal[j + 1] ** 2 + normal[j + 2] ** 2) ||
          1);
      normal[j] *= k;
      normal[j + 1] *= k;
      normal[j + 2] *= k;
    }
    normals.push(normal);
    partitions.push(
      spatial && t > 75000 ? partition(v, words.subarray(i - t, i)) : null,
    );
  }
  if (normals.length !== count) throw Error("Mesh count mismatch");
  return { raw, normals, partitions };
}
