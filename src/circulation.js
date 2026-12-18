import { cycle, expansion, inspiration } from "./breathing.js";

// Clockwise compartments: left ventricle, systemic arteries and veins,
// right ventricle, pulmonary arteries and veins. Units: mL, mmHg, s.
const unstressed = [15, 715, 2500, 15, 90, 490];
const resistance = [0.006, 1, 0.05, 0.003, 0.08, 0.01];
export const beat = 60 / 72,
  period = 20;
const frames = 200 * period;

export function respiratoryState(t) {
  const phase = t % cycle;
  const filling = expansion(t);
  const length = phase < inspiration ? inspiration : cycle - inspiration;
  return {
    air: 500 * filling,
    airflow:
      ((250 * Math.PI) / length) *
      Math.sin(
        (Math.PI * (phase < inspiration ? phase : phase - inspiration)) /
          length,
      ) *
      (phase < inspiration ? 1 : -1),
    pleural: -(5 + 3 * filling) * 0.73556,
  };
}
function evaluate(v, t, thorax, p, q) {
  const x = (t % beat) / (beat * 0.33);
  const activation =
    x < 1
      ? (1 - Math.cos(Math.PI * x)) / 2
      : x < 1.5
        ? (1 + Math.cos(2 * Math.PI * (x - 1))) / 2
        : 0;
  p[0] = (v[0] - unstressed[0]) * (0.1 + 2.4 * activation) + thorax;
  p[1] = (v[1] - unstressed[1]) / 1.6 + thorax / 3;
  p[2] = (v[2] - unstressed[2]) / 100;
  p[3] =
    (v[3] - unstressed[3]) * (0.05 + (0.833333333333 - 0.05) * activation) +
    thorax;
  p[4] = (v[4] - unstressed[4]) / 4.3 + thorax;
  p[5] = (v[5] - unstressed[5]) / 8.4 + thorax;
  for (let i = 0; i < 6; i++) {
    const flow = (p[i] - p[(i + 1) % 6]) / resistance[i];
    q[i] = i === 1 || i === 4 ? flow : Math.max(0, flow);
  }
}
function transfer(out, v, q, dt) {
  for (let i = 0; i < 6; i++) out[i] = v[i] + dt * (q[(i + 5) % 6] - q[i]);
}
export function circulation({ steps = 1000, coupled = true } = {}) {
  if (!Number.isInteger(steps) || steps < 1000 || steps % 200)
    throw RangeError("Use a multiple of 200 Hz at or above 1000 Hz");
  const dt = 1 / steps;
  const volumes = [125, 860, 2920, 125, 165, 805];
  const p = new Float64Array(6),
    q = new Float64Array(6),
    mid = new Float64Array(6);
  const data = new Float64Array(frames * 18);
  const pleural = (t) => (coupled ? -(5 + 3 * expansion(t)) * 0.73556 : -4);
  const totals = new Float64Array(6);
  let start;
  // Use a fixed time step independent of rendering. Discard settling cycles.
  for (let i = 0; i < 4 * period * steps; i++) {
    const t = i * dt,
      record = i - 3 * period * steps;
    if (!record) start = [...volumes];
    evaluate(volumes, t, pleural(t), p, q);
    if (record >= 0 && record % (steps / 200) === 0) {
      const k = (record / (steps / 200)) * 18;
      data.set(volumes, k);
      data.set(p, k + 6);
      data.set(q, k + 12);
    }
    transfer(mid, volumes, q, dt / 2);
    evaluate(mid, t + dt / 2, pleural(t + dt / 2), p, q);
    if (record >= 0) for (let j = 0; j < 6; j++) totals[j] += dt * q[j];
    transfer(volumes, volumes, q, dt);
  }
  const residual = Math.max(...start.map((a, j) => Math.abs(a - volumes[j])));
  function sample(seconds) {
    const f = (((seconds % period) + period) % period) * 200;
    const i = Math.floor(f) % frames,
      j = (i + 1) % frames,
      u = f - Math.floor(f);
    const series = (offset) =>
      Array.from(
        { length: 6 },
        (_, k) =>
          data[18 * i + offset + k] * (1 - u) + data[18 * j + offset + k] * u,
      );
    const volume = series(0),
      pressure = series(6),
      flow = series(12);
    const air = respiratoryState(((seconds % period) + period) % period);
    if (!coupled) air.pleural = -4;
    return { volume, pressure, flow, ...air };
  }
  return {
    sample,
    residual,
    totals,
    output: (totals[0] * 0.06) / period,
    stroke: (totals[0] * beat) / period,
  };
}
