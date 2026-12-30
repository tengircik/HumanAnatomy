export const nutrientRoutes = [
  "Villus capillaries → hepatic portal vein → liver",
  "Villus capillaries → hepatic portal vein → liver",
  "Chylomicrons → lacteals → thoracic duct → venous blood",
];

// Delays are scenario settings. The uptake history comes from digestiveHistory.
export const defaultDelayMinutes = [0.5, 0.5, 30];

// Two equal, well-mixed transit compartments. For constant input u over a
// time step, solve A'=u-kA and B'=k(A-B) exactly, k=2/mean residence time.
// Store the state at each sample so rewinding never integrates backwards.
export function dispersedArrival(times, masses, meanSeconds) {
  if (
    !(meanSeconds > 0 && Number.isFinite(meanSeconds)) ||
    times.length !== masses.length ||
    !times.length ||
    times[0] !== 0 ||
    masses[0] !== 0
  )
    throw RangeError("Invalid transit history");
  const first = new Float64Array(times.length);
  const second = new Float64Array(times.length);
  const k = 2 / meanSeconds;
  function advance(i, dt) {
    const u = (masses[i + 1] - masses[i]) / (times[i + 1] - times[i]);
    const x = k * dt,
      decay = Math.exp(-x),
      loss = -Math.expm1(-x);
    // 1 - (1+x) exp(-x) loses precision on short frames.
    const through =
      x < 1e-3
        ? x * x * (0.5 + x * (-1 / 3 + x * (1 / 8 - x / 30)))
        : loss - x * decay;
    return [
      first[i] * decay + (u * loss) / k,
      (second[i] + first[i] * x) * decay + (u * through) / k,
    ];
  }
  for (let i = 1; i < times.length; i++) {
    const dt = times[i] - times[i - 1];
    if (
      !(dt > 0 && Number.isFinite(dt)) ||
      !Number.isFinite(masses[i]) ||
      masses[i] < masses[i - 1]
    )
      throw RangeError("Invalid transit sample");
    [first[i], second[i]] = advance(i - 1, dt);
  }
  return (seconds) => {
    if (seconds <= 0) return 0;
    let lo = 0,
      hi = times.length - 1;
    while (hi - lo > 1) {
      const i = (lo + hi) >>> 1;
      if (times[i] <= seconds) lo = i;
      else hi = i;
    }
    if (seconds >= times[hi]) {
      const x = k * (seconds - times[hi]);
      return Math.max(
        0,
        masses[hi] - (first[hi] * (1 + x) + second[hi]) * Math.exp(-x),
      );
    }
    const dt = seconds - times[lo];
    const [a, b] = advance(lo, dt);
    const mass =
      masses[lo] + ((masses[hi] - masses[lo]) * dt) / (times[hi] - times[lo]);
    return Math.max(0, mass - a - b);
  };
}

export function firstPass(balance, extraction) {
  if (!Number.isFinite(extraction) || extraction < 0 || extraction > 1)
    throw RangeError("Invalid extraction fraction");
  const retained = balance.arrived * extraction;
  const retainedRate = balance.arrivalRate * extraction;
  return {
    retained,
    systemic: balance.arrived - retained,
    retainedRate,
    systemicRate: balance.arrivalRate - retainedRate,
  };
}

export function transportBalance(
  cumulative,
  seconds,
  delaySeconds,
  distributed,
) {
  const now = cumulative(seconds);
  const delivered = distributed ?? ((t) => cumulative(t - delaySeconds));
  const arrived = Math.min(now, delivered(seconds));
  const before = Math.max(0, seconds - 60);
  const minutes = (seconds - before) / 60;
  return {
    absorbed: now,
    arrived,
    inTransit: Math.max(0, now - arrived),
    uptakeRate: minutes ? (now - cumulative(before)) / minutes : 0,
    arrivalRate: minutes
      ? Math.max(0, arrived - delivered(before)) / minutes
      : 0,
  };
}
