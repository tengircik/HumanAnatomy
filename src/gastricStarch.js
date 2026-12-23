import { salivaryActivity } from "./physiology.js";
import { starchAssays, starchAssaySource } from "./starchAssay.js";

export { starchAssaySource as gastricStarchSource };

// Protocol pH fell from 6 to 2 in 90 min. Integrate the piecewise linear
// activity function at its crossings during that decline.
const protocolKnots = [
  0,
  ...[5.5, 3.8, 3.3, 2].map((pH) => (90 * (6 - pH)) / 4),
];
export function assayExposure(minutes) {
  const limit = Math.max(0, Math.min(90, minutes));
  const activity = (t) => salivaryActivity(6 - (4 * t) / 90);
  let exposure = 0;
  for (let i = 1; i < protocolKnots.length; i++) {
    const start = protocolKnots[i - 1],
      end = Math.min(protocolKnots[i], limit);
    if (end <= start) break;
    exposure += ((end - start) * (activity(start) + activity(end))) / 2;
  }
  return exposure;
}

const earlyExposure = assayExposure(30),
  finalExposure = assayExposure(120);
export const gastricStarchFits = starchAssays.slice(0, 2).map((assay) => ({
  label: assay.label,
  early: assay.points.find((point) => point.minute === 30).short / 100,
  final: assay.points.find((point) => point.minute === 120).short / 100,
}));

export function gastricStarchFit(food) {
  if (food.study) return gastricStarchFits[0];
  if (food.key === "pasta" && food.preparation === 0)
    return gastricStarchFits[1];
  return null;
}

// Condition on the starch already converted on entry to the stomach.
// No starch is removed from the short pool if the oral fraction is larger
// than an assay anchor.
export function gastricShortFraction(fit, oral, exposure) {
  const initial = 1 - oral;
  if (initial <= 0 || oral >= fit.final) return oral;
  const earlyFraction = Math.max(oral, fit.early);
  const progress = Math.min(exposure, earlyExposure) / earlyExposure;
  const late = Math.max(
    0,
    Math.min((exposure - earlyExposure) / (finalExposure - earlyExposure), 1),
  );
  const earlyHazard = Math.log(initial / (1 - earlyFraction));
  const lateHazard = Math.log((1 - earlyFraction) / (1 - fit.final));
  return (
    oral - initial * Math.expm1(-earlyHazard * progress - lateHazard * late)
  );
}
