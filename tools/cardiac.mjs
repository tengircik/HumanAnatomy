import { beat, circulation, period } from "../src/circulation.js";
const model = circulation(),
  fine = circulation({ steps: 2000 });
const times = Array.from({ length: period * 200 }, (_, i) => i / 200);
const series = times.map(model.sample);
const endDiastole = Array.from({ length: Math.round(period / beat) }, (_, i) =>
  model.sample(i * beat),
);
function stats(values) {
  return [
    Math.min(...values),
    values.reduce((x, y) => x + y) / values.length,
    Math.max(...values),
  ]
    .map((x) => x.toFixed(3))
    .join(" / ");
}
for (const [i, name] of ["LV", "SA", "SV", "RV", "PA", "PV"].entries()) {
  console.log(
    name,
    "mmHg min / mean / max",
    stats(series.map((s) => s.pressure[i])),
    "at activation onset",
    stats(endDiastole.map((s) => s.pressure[i])),
  );
}
console.log("Output L/min", model.output, "Stroke mL", model.stroke);
console.log(
  "Peak pressure discrepancy with half step (mmHg)",
  Math.max(
    ...times.map((t, i) =>
      Math.max(
        ...fine
          .sample(t)
          .pressure.map((v, j) => Math.abs(v - series[i].pressure[j])),
      ),
    ),
  ),
);
console.log(
  "Closure error mL",
  model.residual,
  "Flow integrals mL",
  Array.from(model.totals),
);
