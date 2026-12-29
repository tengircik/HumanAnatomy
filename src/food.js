import { mouthfuls } from "./mastication.js";
import { pastaFits } from "./matrix.js";
import { referenceMeals, studyClock, chewingClock } from "./physiology.js";
// Teaching recipes, in grams of modeled substrates per 100 g of prepared food.
export const recipes = {
  mixed: ["Mixed plate", 20, 8, 2],
  rice: ["Rice bowl", 27, 3, 0.4],
  chicken: ["Chicken breast", 0, 30, 4],
  salmon: ["Salmon fillet", 0, 22, 13],
  pasta: ["Pasta with oil", 24, 5, 8],
};
function secretionDrive(kcal, fatKcal) {
  const response = (x) => -Math.expm1(-x / 175);
  return (
    (response(kcal) / response(260)) * (1 + 0.22 * (fatKcal / kcal - 36 / 260))
  );
}

export function mealProfile(
  key = "mixed",
  grams = 200,
  preparation = 0,
  timed = true,
) {
  if (Object.hasOwn(referenceMeals, key)) {
    const row = referenceMeals[key],
      fraction = row[1];
    // Preserve the experimental portion fraction. The 74 kcal jam is a separate carbohydrate proxy outside starch hydrolysis.
    const grams = 200 * fraction;
    const mouthful = timed ? mouthfuls.bread : null;
    return {
      grams,
      volume: 0.2 + grams * 0.001,
      preparation: 0,
      drive: secretionDrive(255 * fraction, 5.1 * fraction),
      mouthful,
      key,
      study: row,
      timing: timed
        ? chewingClock(studyClock(row), mouthful.seconds)
        : studyClock(row),
      kcal: 255 * fraction,
      fiberKcal: 255 * 0.02 * fraction,
      jamCarbohydrate: (74 / 4) * fraction,
      mass: [45.9 - 74 / 4, 15.3, 5.1 / 9].map((x) => x * fraction),
      scale: row[2] / 86.4,
    };
  }
  if (
    !Object.hasOwn(recipes, key) ||
    (key === "pasta" &&
      (!Number.isInteger(preparation) || !pastaFits[preparation])) ||
    !Number.isFinite(grams) ||
    grams < 50 ||
    grams > 500
  )
    throw RangeError("Invalid meal");
  const mass = recipes[key].slice(1).map((x) => (x * grams) / 100);
  const kcal = 4 * (mass[0] + mass[1]) + 9 * mass[2];
  const fatty = (9 * mass[2]) / kcal;
  const scale =
    (0.43 + 0.57 * (kcal / 260) ** 0.74) * (1 + 0.24 * (fatty - 36 / 260));
  const drive = secretionDrive(kcal, 9 * mass[2]);
  const mouthful = timed && key === "pasta" ? mouthfuls.pasta : null;
  const volume = 0.2 + grams * 0.001;
  return {
    key,
    preparation: key === "pasta" ? preparation : 0,
    grams,
    mass,
    kcal,
    scale,
    mouthful,
    timing: mouthful ? chewingClock(scale, mouthful.seconds) : scale,
    volume,
    drive,
  };
}
export const baseline = mealProfile();
