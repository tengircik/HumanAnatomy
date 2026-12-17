// Teaching recipes, in grams of modeled substrates per 100 g of prepared food.
export const recipes = {
  mixed: ["Mixed plate", 20, 8, 2],
  rice: ["Rice bowl", 27, 3, 0.4],
  chicken: ["Chicken breast", 0, 30, 4],
  salmon: ["Salmon fillet", 0, 22, 13],
  pasta: ["Pasta with oil", 24, 5, 8],
};
export function mealProfile(key = "mixed", grams = 200) {
  if (
    !Object.hasOwn(recipes, key) ||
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
  const response = (x) => 1 - Math.exp(-x / 175);
  const drive =
    (response(kcal) / response(260)) * (1 + 0.22 * (fatty - 36 / 260));
  const volume = 0.2 + grams * 0.001;
  return { key, grams, mass, kcal, scale, volume, drive };
}
export const baseline = mealProfile();
