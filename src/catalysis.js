import { lipases, lipidRefs } from "./assays.js";
import { brushSites } from "./brush.js";
// Lumped substrate equivalents. Parameters are scenario assumptions, not
// purified enzyme constants. One unit of turnover moves one equivalent.
export const molecularWeights = [162, 110, 885];
// [apparent Km (mM), effective turnover (1/s), peak active sites (nmol)]
// Convert micromoles of FFA per minute per mg to equivalent events
// per second at an assumed 50 kDa. Reference integrated secretion at
// one nmol/min peak is 124.759 min gastric and 171.944 min pancreatic.
export const mgPerNmol = 0.05;
const lipid = (i, km, minutes, residence, refs = lipases) => [
  km,
  (refs[i].activity * 1000 * mgPerNmol) / 60,
  ((refs[i].mg / mgPerNmol) * residence) / minutes,
];
export const kinetics = [
  [100, 200, 4000],
  [80, 200, 1450],
  [null, null, brushSites],
  [150, 40, 310],
  [80, 65, 1160],
  [60, 55, 1250],
  lipid(0, 10, 124.759, 9),
  lipid(1, 8, 171.944, 6),
  lipid(1, 8, 171.944, 6),
];
const sets = lipidRefs.map(({ data }) => [
  ...kinetics.slice(0, 6),
  lipid(0, 10, 124.759, 9, data),
  lipid(1, 8, 171.944, 6, data),
  lipid(1, 8, 171.944, 6, data),
]);
export const parameters = (food) => sets[food.lipidRef ?? 0];
export const saturation = (s, km) => s / (km + s);
export function conversion(
  id,
  grams,
  liters,
  sites,
  activity,
  minutes,
  model = kinetics,
) {
  if (!grams || !sites || !minutes || !activity) return 0;
  const [km, kcat] = model[id],
    mw = molecularWeights[Math.floor(id / 3)];
  const capacity = kcat * sites * 60 * mw * 1e-9 * activity;
  const dose = minutes * capacity;
  const halfMass = (km * mw * liters) / 1000;
  // Integrated Michaelis–Menten in mass units. Solve for log(initial / remaining)
  // to retain precision for very small conversions and near depletion.
  let loss = Math.max(dose / (grams + halfMass), (dose - grams) / halfMass);
  for (let step = 0; step < 16; step++) {
    if (loss >= 38) return 1;
    const fraction = -Math.expm1(-loss);
    const residual = dose - (grams * fraction + halfMass * loss);
    if (Math.abs(residual) <= 1e-13 * dose) return fraction;
    loss += residual / (grams * (1 - fraction) + halfMass);
  }
  return -Math.expm1(-loss);
}

// Secreted activity is delivered to a finite pool with first-order clearance.
// Indices 2 and 5 represent membrane/local activity. Index 8 shares lipase.
export function enzymeSupply(food) {
  const sites = new Float64Array(9),
    cumulative = new Float64Array(9);
  const pancreatic = food.drive;
  const oral = (food.grams / 200) ** 0.45;
  const gastric = Math.sqrt(food.drive);
  return (t, dt, env, output, start) => {
    const rates = [
      t <= 1.6 ? oral : 0,
      pancreatic * env.delivery,
      0,
      t > 8.6 ? gastric * Math.exp(-env.min / (150 * food.scale)) : 0,
      pancreatic * env.delivery,
      0,
      t > 8.6 ? gastric * Math.exp(-env.min / (150 * food.scale)) : 0,
      pancreatic * env.delivery,
      0,
    ];
    for (let i = 0; i < 8; i++) {
      const local = i === 2 || i === 5;
      const residence = i === 0 ? 0.12 : i % 3 === 0 ? 9 : 6;
      const peak = parameters(food)[i][2];
      const rate = (peak * rates[i]) / residence;
      cumulative[i] += rate * dt;
      if (local) sites[i] = peak;
      else if (i === 0 && t > 1.6) sites[i] *= Math.exp(-dt / 70);
      else
        sites[i] += (peak * rates[i] - sites[i]) * -Math.expm1(-dt / residence);
      output[start + i] = rate;
      output[start + 9 + i] = cumulative[i];
      output[start + 18 + i] = sites[i];
    }
    sites[8] = sites[7];
    output[start + 26] = sites[8];
    return sites;
  };
}
