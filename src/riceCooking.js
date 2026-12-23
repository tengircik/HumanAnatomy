import barRows from "./riceCookingData.json" with { type: "json" };

export const riceCookingSource = "https://doi.org/10.1002/fsn3.884";
export const phaseMinutes = 120;
export const riceCooking = barRows.map(
  ([cultivar, cooking, gastricY, finalY, zero, eighty]) => {
    const fraction = (y) => (0.8 * (zero - y)) / (zero - eighty);
    const gastric = fraction(gastricY);
    const final = fraction(finalY);
    return {
      cultivar,
      cooking,
      gastric,
      final,
      gastricY,
      finalY,
      zero,
      eighty,
      gastricRate: -Math.log1p(-gastric) / phaseMinutes,
      intestinalRate: Math.log((1 - gastric) / (1 - final)) / phaseMinutes,
    };
  },
);

export function riceCookingDigestibility(fit, gastric, intestinal) {
  return (
    -100 *
    Math.expm1(
      -fit.gastricRate * Math.min(gastric, phaseMinutes) -
        fit.intestinalRate * Math.min(intestinal, phaseMinutes),
    )
  );
}
