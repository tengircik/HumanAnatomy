// First column is the tour coordinate, second is elapsed physiological seconds.
const clock = [
  [0, 0],
  [1.6, 15],
  [8.6, 22],
  [10, 60],
  [21.7, 1200],
  [25, 3600],
  [30, 7200],
  [38, 14400],
  [40, 16200],
];
function interpolate(table, x, axis = 0) {
  const j = 1 - axis;
  for (let i = 1; i < table.length; i++) {
    const a = table[i - 1],
      b = table[i];
    if (x <= b[axis])
      return (
        a[j] + (b[j] - a[j]) * Math.max(0, (x - a[axis]) / (b[axis] - a[axis]))
      );
  }
  return table.at(-1)[j];
}
// Scale only post-swallow residence. The tour coordinate stays reversible.
const stretch = (s, scale) => (s <= 22 ? s : 22 + (s - 22) * scale);
export const elapsed = (t, scale = 1) =>
  Array.isArray(scale)
    ? interpolate(scale, t)
    : stretch(interpolate(clock, t), scale);
export const tourTime = (seconds, scale = 1) =>
  Array.isArray(scale)
    ? interpolate(scale, seconds, 1)
    : interpolate(clock, stretch(seconds, 1 / scale), 1);
export const formatElapsed = (t, scale = 1) =>
  new Date(Math.round(elapsed(t, scale)) * 1000).toISOString().slice(11, 19);

// Quantile of the solid fraction crossing the pylorus. Group nearby exits into pulses.
const emptied = [
  [0, 20],
  [0.31, 60],
  [0.76, 120],
  [0.988, 240],
  [1, 251],
];
export function passage(rank, count) {
  const t = tourTime(60 * interpolate(emptied, (rank + 0.5) / count));
  return 21.7 + Math.round((t - 21.7) * 2) / 2;
}
// Parkman et al., PMID 39971826, Table 1. Step anchors refer to the
// continuous gastric emptying curve, before quantizing the 56 visible tracers.
export const referenceMeals = {
  full: ["Egg sandwich · full", 1, 94.1, 21.3, [90.1, 74.5, 30.5, 9.5, 2.2]],
  half: ["Egg sandwich · half", 0.5, 66.6, 19.3, [85.5, 53, 14.6, 3.3, 1.9]],
  quarter: [
    "Egg sandwich · quarter",
    0.25,
    68.6,
    28.5,
    [81, 52.1, 18.3, 4.6, 3.2],
  ],
};
export function studyClock(row) {
  const anchors = row[4].map((retained, i) => [
    tourTime(60 * interpolate(emptied, 1 - retained / 100)),
    60 * [30, 60, 120, 180, 240][i],
  ]);
  return [
    ...clock.slice(0, 5),
    ...anchors.slice(0, 2),
    [27.2, 60 * row[2]],
    ...anchors.slice(2),
    [40, 16200],
  ];
}
// Hold oesophageal transit and all anchors from t=10 onward fixed.
export function chewingClock(timing, seconds) {
  const base = Array.isArray(timing)
    ? timing
    : clock.map(([t]) => [t, elapsed(t, timing)]);
  if (!(seconds > 0 && seconds + 7 < base[3][1]))
    throw RangeError("Invalid chewing duration");
  return [[0, 0], [1.6, seconds], [8.6, seconds + 7], ...base.slice(3)];
}
export const salivaryActivity = (pH) =>
  interpolate(
    [
      [3.3, 0],
      [3.8, 0.35],
      [5.5, 0.85],
      [6.7, 1],
    ],
    pH,
  );

export function environment(t, scale = 1, timing = scale) {
  const min = elapsed(t, timing) / 60;
  const gastricPH = interpolate(
    [
      [0, 6.7],
      [10, 5.5],
      [30, 4],
      [60, 2.7],
      [110, 1.7],
    ],
    min / Math.sqrt(scale),
  );
  // Relative secretion envelope, not an assay of enzyme concentration.
  const delivery = interpolate(
    [
      [0, 0],
      [10, 0.6],
      [30, 1],
      [60, 1],
      [120, 0.7],
      [240, 0.35],
      [270, 0.25],
    ],
    min <= 60 ? min : 60 + (min - 60) / scale,
  );
  const saliva = salivaryActivity(gastricPH);
  const pepsin = interpolate(
    [
      [1.7, 1],
      [2.5, 0.9],
      [4, 0.35],
      [4.5, 0],
    ],
    gastricPH,
  );
  const lipase = interpolate(
    [
      [1.7, 0.2],
      [3, 0.75],
      [5, 1],
      [6.7, 0.25],
    ],
    gastricPH,
  );
  return { min, gastricPH, delivery, saliva, pepsin, lipase };
}
