// Conservative transport on a moving, lumen-relative 3D grid.
// x spans the lumen, y runs from floor to roof and z follows the tract.
const nx = 5,
  ny = 4,
  area = nx * ny;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function fluidGrid(xs, capacity, outlet, step, hz) {
  const n = xs.length,
    size = n * area;
  const array = () => new Float64Array(size);
  const mass = array(),
    pressure = array(),
    delta = array(),
    u = array(),
    v = array(),
    w = array();
  const slab = new Float64Array(n);
  const edge = xs.findIndex((x) => x >= outlet) - 1;
  const layers = [0.55, 0.33, 0.1, 0.02];
  for (let z = 0; z < n; z++) {
    slab[z] = capacity[z] * (z <= edge ? 0.75 : 0.12);
    for (let j = 0; j < area; j++)
      mass[z * area + j] = (slab[z] * layers[Math.floor(j / nx)]) / nx;
  }
  // Limit each outgoing transfer to < 1/6 of the donor per step, even
  // if all six faces point outward. Equal opposite updates conserve mass.
  function transfer(i, b, speed) {
    const flux = (speed * mass[speed >= 0 ? i : b]) / (step * hz);
    delta[i] -= flux;
    delta[b] += flux;
  }
  function advance(t, open, wall, drive) {
    delta.fill(0);
    for (let z = 0; z < n; z++) {
      const inv = nx / (capacity[z] * wall(xs[z], t) ** 2);
      for (let i = z * area; i < (z + 1) * area; i++)
        pressure[i] = mass[i] * inv;
    }
    for (let z = 0; z < n; z++) {
      const angle = z * 0.13 - t * 2.1,
        roll = Math.sin(angle),
        side = Math.cos(angle * 0.71);
      for (let y = 0; y < ny; y++)
        for (let x = 0; x < nx; x++) {
          const i = z * area + y * nx + x;
          const X = (x - 2) * 0.5,
            Y = (y - 1.5) / 1.5;
          if (x + 1 < nx) {
            const force =
              16 * (pressure[i] - pressure[i + 1]) + 3 * side - 5 * roll * Y;
            u[i] = clamp(u[i] + ((force - u[i]) * 7) / hz, -18, 18);
            transfer(i, i + 1, u[i]);
          }
          if (y + 1 < ny) {
            const force =
              16 * (pressure[i] - pressure[i + nx]) - 3.7 + 4 * roll * X;
            v[i] = clamp(v[i] + ((force - v[i]) * 7) / hz, -18, 18);
            transfer(i, i + nx, v[i]);
          }
          if (z + 1 < n) {
            const force =
              drive[z] * (1.08 - 0.16 * X * X - 0.08 * Y * Y) +
              22 * (pressure[i] - pressure[i + area]);
            w[i] = clamp(w[i] + ((force - w[i]) * 6) / hz, -32, 32);
            if (z === edge) w[i] = Math.max(0, w[i]) * open;
            transfer(i, i + area, w[i]);
          }
        }
    }
    slab.fill(0);
    for (let z = 0; z < n; z++)
      for (let i = z * area; i < (z + 1) * area; i++) {
        mass[i] += delta[i];
        slab[z] += mass[i];
      }
  }
  function velocity(z, x, y, out) {
    const i =
      z * area +
      clamp(Math.floor(y), 0, ny - 1) * nx +
      clamp(Math.floor(x), 0, nx - 1);
    out[0] = u[i];
    out[1] = v[i];
    out[2] = w[i];
  }
  // Retain a lateral depth profile and vertical centroid for reconstruction.
  function snapshot() {
    const result = new Float32Array(n * nx);
    for (let z = 0; z < n; z++)
      for (let x = 0; x < nx; x++) {
        let h = 0;
        for (let y = 0; y < ny; y++)
          h += mass[z * area + y * nx + x] * (1 + 0.24 * y);
        result[z * nx + x] = (nx * h) / capacity[z];
      }
    return result;
  }
  return { advance, velocity, snapshot, slab, mass, u, v, w, nx, ny };
}
