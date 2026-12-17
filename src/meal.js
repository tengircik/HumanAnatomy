import { passage } from "./physiology.js";
import { digestiveHistory } from "./digestion.js";
import { fluidGrid } from "./fluid.js";
import { MathUtils } from "three";
import { profiles } from "./tract.js";
import { motility } from "./motility.js";

const { lerp, smoothstep, clamp } = MathUtils;
export const mealDuration = 40;
const hz = 60,
  count = 56,
  step = 4,
  tau = 2 * Math.PI;
export function mealFlow(path, food) {
  const stomach = path.find("stomach").start,
    outlet = path.find("pylorus").start,
    bowel = path.find("duodenum_superior").start,
    finish = path.find("jejunum").start + 210;
  const n = Math.ceil((finish - stomach) / step) + 1;
  const profile = profiles(path),
    { swallow, scale } = motility(path);
  const xs = Array.from({ length: n }, (_, i) => stomach + i * step);
  const capacity = xs.map((x) => Math.max(0.55, profile(x, [])[1] / 15));
  const gate = (t) =>
    smoothstep(t, 19, 21) *
    (t < 21.7
      ? smoothstep(t, 20, 21.7)
      : smoothstep(Math.cos(tau * (t - 21.7) * 2), -0.9, 0.1));
  function wall(x, t) {
    if (t < 10) return scale(x, t, swallow(t));
    const pinch = Math.exp(-(((x - outlet - 5) / 11) ** 2));
    return (
      1 +
      smoothstep(t, 10, 12) *
        ((scale(x, ((t - 10) * 10) / 6, null) - 1) * (1 - pinch) -
          0.54 * pinch * (1 - gate(t)))
    );
  }
  const sizes = Array.from({ length: count }, (_, i) =>
    i === 0 ? 0 : ((i * 37) % count) / count,
  );
  const exits = sizes.map((k) => passage(Math.round(k * count), count));
  const grid = fluidGrid(xs, capacity, outlet, step, hz),
    mass = grid.slab;
  const lateral = Float64Array.from(sizes, (_, j) => 0.58 * Math.sin(2.4 * j)),
    vertical = new Float64Array(count),
    speedAt = new Float64Array(3),
    pumpField = new Float64Array(n);
  const surfaces = [],
    vectors = [];
  function saveField() {
    surfaces.push(grid.snapshot());
    // Sample three columns at two depths for the optional velocity overlay.
    const data = new Float32Array(n * 6 * 4);
    for (let z = 0; z < n; z++)
      for (let j = 0; j < 6; j++) {
        const k =
          z * grid.nx * grid.ny + Math.floor(j / 3) * grid.nx + 1 + (j % 3);
        const b = (z * 6 + j) * 4;
        data[b] = grid.u[k];
        data[b + 1] = grid.v[k];
        data[b + 2] = grid.w[k];
        data[b + 3] = grid.mass[k] / capacity[z];
      }
    vectors.push(data);
  }
  const upstream = (values) =>
    values.reduce((sum, v, i) => sum + (xs[i] < outlet ? v : 0), 0);
  const initialLiquid = upstream(mass);
  const d = new Float64Array(count).fill(stomach + 55);
  const history = [];
  for (let frame = 0; frame <= (mealDuration - 10) * hz; frame++) {
    const t = 10 + frame / hz,
      open = gate(t);
    history.push({
      mass: mass.slice(),
      d: d.slice(),
      lateral: lateral.slice(),
      vertical: vertical.slice(),
    });
    if (frame % 6 === 0) saveField();
    for (let i = 0; i < n; i++) {
      const x = xs[i];
      const antrum = smoothstep(x, stomach + 40, outlet - 36);
      const pump =
        12 +
        10 * Math.cos(tau * ((x - stomach) / 205 - (t - 10) / 6)) -
        antrum * 27 * (1 - open) * smoothstep(x, outlet - 62, outlet - 8);
      const drive = lerp(
        pump,
        17 + 6 * Math.sin(x * 0.07 - t * 2),
        smoothstep(x, outlet - 5, bowel),
      );
      pumpField[i] = drive;
    }
    grid.advance(t, open, wall, pumpField);
    for (let j = 0; j < count; j++) {
      const x = d[j],
        i = Math.floor((x - stomach) / step),
        k = sizes[j];
      grid.velocity(i, 2.5 + lateral[j] * 2, 1.5 + vertical[j], speedAt);
      const u = speedAt[2];
      lateral[j] = clamp(
        lateral[j] +
          (0.13 * speedAt[0] -
            0.6 * lateral[j] +
            0.55 * Math.sin(j + t * 1.5)) /
            hz,
        -0.95,
        0.95,
      );
      vertical[j] = clamp(
        vertical[j] +
          (0.22 * speedAt[1] - 0.75 * vertical[j] + 0.4 * Math.cos(j + t)) / hz,
        -0.9,
        0.9,
      );
      const fine = smoothstep(t, 14 + 7 * k, 20 + 7 * k);
      const mixing = (1 - fine) * 9 * Math.sin(1.7 * t + j);
      let speed =
        x < outlet ? 0.51 * u + 7 + mixing - 4 * k : 15 + u * 0.42 - 5 * k;
      const remaining = exits[j] - t;
      if (x < outlet && remaining <= 1.8) {
        // Approach the scheduled opening continuously from the mixing pool.
        speed = clamp((outlet - x) / Math.max(remaining, 1 / hz), 0, 54);
      } else if (x < outlet) {
        const near = smoothstep(x, outlet - 45, outlet - 6);
        speed = lerp(speed, -9 - (1 - open) * 6, near);
      } else speed = clamp(speed + 30 * smoothstep(t, 22.7, 24), 12, 54);
      d[j] = clamp(x + speed / hz, stomach + 22, finish - 12 * k);
    }
  }
  let chemistry = digestiveHistory(path, history, hz, food);
  function setFood(next) {
    chemistry = digestiveHistory(path, history, hz, next);
  }
  function sample(t) {
    const f = clamp((t - 10) * hz, 0, history.length - 1),
      i = Math.floor(f),
      a = history[i],
      b = history[Math.min(i + 1, history.length - 1)];
    const mix = (x, j) => lerp(a[x][j], b[x][j], f - i);
    const particles = sizes.map((k, j) => ({
      d: mix("d", j),
      x: mix("lateral", j),
      y: mix("vertical", j),
      fine: smoothstep(t, 14 + 7 * k, 20 + 7 * k),
    }));
    const bolus = swallow(Math.min(t, 10)),
      lead = particles[0].d;
    if (t >= 10) {
      bolus.d = lead;
      bolus.phase =
        lead >= bowel
          ? "Intestinal transit"
          : lead >= outlet
            ? "Pyloric passage"
            : t < 14
              ? "Gastric mixing"
              : t < 20
                ? "Grinding"
                : "Emptying pulses";
    }
    const liquid = xs.map((x, j) => mix("mass", j));
    return {
      columns: grid.nx,
      vector: (index) =>
        lerp(
          vectors[Math.floor(f / 6)][index],
          vectors[Math.ceil(f / 6)][index],
          (f / 6) % 1,
        ),
      depth: (index) =>
        lerp(
          surfaces[Math.floor(f / 6)][index],
          surfaces[Math.ceil(f / 6)][index],
          (f / 6) % 1,
        ),
      ...chemistry(t),
      liquidFraction: upstream(liquid) / initialLiquid,
      bolus,
      particles,
      open: gate(t),
      broken: smoothstep(t, 10, 15),
      mass: liquid,
    };
  }
  return {
    setFood,
    sample,
    wall,
    xs,
    capacity,
    stomach,
    outlet,
    bowel,
    finish,
  };
}
