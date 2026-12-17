import mgam from "./2QMJ.json" with { type: "json" };
import si from "./3LPP.json" with { type: "json" };

// OpenMM pocket coordinates in hundredths of an angstrom relative to the
// original inhibitor centroid. The simulation itself contains no inhibitor.
export function trajectory(index) {
  const { frames, elements, bonds, total, residues } = [mgam, si][index];
  const center = [0, 1, 2].map(
    (j) =>
      frames[0].reduce((s, v, k) => s + (k % 3 === j ? v : 0), 0) /
      elements.length,
  );
  return {
    count: frames.length,
    total,
    residues,
    sample(i) {
      const coords = frames[i];
      let sum = 0;
      const points = elements.map((_, atom) =>
        [0, 1, 2].map((j) => {
          const k = 3 * atom + j;
          sum += ((coords[k] - frames[0][k]) / 100) ** 2;
          return (coords[k] - center[j]) / 100;
        }),
      );
      return {
        points,
        bonds,
        elements,
        rms: Math.sqrt(sum / elements.length),
        ps: i * 0.01,
      };
    },
  };
}
