import { MathUtils } from "three";
import { profiles } from "./tract.js";
import { motility } from "./motility.js";

const { lerp, smoothstep, clamp } = MathUtils;
export const mealDuration = 40;
const hz = 60,
  count = 56,
  step = 4,
  tau = 2 * Math.PI;
export function mealFlow(path) {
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
    smoothstep(Math.cos((tau * (t - 22)) / 6), -0.26, 0.6);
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
  const mass = Float64Array.from(
    xs,
    (x, i) => capacity[i] * (x < outlet ? 0.75 : 0.12),
  );
  const upstream = (values) =>
    values.reduce((sum, v, i) => sum + (xs[i] < outlet ? v : 0), 0);
  const initialLiquid = upstream(mass);
  const velocity = new Float64Array(n),
    head = new Float64Array(n),
    delta = new Float64Array(n);
  const d = new Float64Array(count).fill(stomach + 55);
  const history = [];
  // Conservative upwind transport. Each cell exchanges liquid only with its two
  // neighbors. Damped flow responds to the free surface slope and a traveling pump.
  for (let frame = 0; frame <= (mealDuration - 10) * hz; frame++) {
    const t = 10 + frame / hz,
      open = gate(t);
    history.push({ mass: mass.slice(), d: d.slice() });
    for (let i = 0; i < n; i++)
      head[i] = mass[i] / (capacity[i] * wall(xs[i], t) ** 2);
    delta.fill(0);
    for (let i = 0; i < n - 1; i++) {
      const x = xs[i],
        dist = outlet - x;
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
      const force = drive + 22 * (head[i] - head[i + 1]);
      velocity[i] = clamp(
        velocity[i] + ((force - velocity[i]) * 6) / hz,
        -32,
        32,
      );
      if (dist >= 0 && dist < step)
        velocity[i] = Math.max(0, velocity[i]) * open;
      const flux =
        (velocity[i] * mass[velocity[i] >= 0 ? i : i + 1]) / (step * hz);
      delta[i] -= flux;
      delta[i + 1] += flux;
    }
    for (let i = 0; i < n; i++) mass[i] += delta[i];
    for (let j = 0; j < count; j++) {
      const x = d[j],
        i = Math.floor((x - stomach) / step),
        k = sizes[j];
      const u = velocity[i];
      const fine = smoothstep(t, 14 + 7 * k, 20 + 7 * k);
      const mixing = (1 - fine) * 9 * Math.sin(1.7 * t + j);
      let speed =
        x < outlet ? 0.51 * u + 7 + mixing - 4 * k : 15 + u * 0.42 - 5 * k;
      if (x < outlet && (fine < 1 || open < 0.35)) {
        const near = smoothstep(x, outlet - 45, outlet - 6);
        speed = lerp(speed, -9 - (1 - open) * 6, near);
      } else if (x < outlet) speed += 12 * open;
      d[j] = clamp(x + speed / hz, stomach + 22, finish - 12 * k);
    }
  }
  function sample(t) {
    const f = clamp((t - 10) * hz, 0, history.length - 1),
      i = Math.floor(f),
      a = history[i],
      b = history[Math.min(i + 1, history.length - 1)];
    const mix = (x, j) => lerp(a[x][j], b[x][j], f - i);
    const particles = sizes.map((k, j) => ({
      d: mix("d", j),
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
      liquidFraction: upstream(liquid) / initialLiquid,
      bolus,
      particles,
      open: gate(t),
      broken: smoothstep(t, 10, 15),
      mass: liquid,
    };
  }
  return { sample, wall, xs, capacity, stomach, outlet, bowel, finish };
}
