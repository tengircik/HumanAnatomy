// Recombinant N-terminal domains, Sim et al. (2010), Table 2.
// Pairs are [Km in mM, kcat in s^-1] for maltose and isomaltose.
export const domains = [
  {
    name: "ntMGAM",
    label: "Maltase-glucoamylase",
    pairs: [
      [4.3, 111],
      [227, 13],
    ],
  },
  {
    name: "ntSI",
    label: "Sucrase-isomaltase",
    pairs: [
      [7.1, 137],
      [11.1, 97],
    ],
  },
];
// Teaching assumptions for active sites and branch-derived equivalents.
export const brushSites = 1450,
  branchShare = 0.05;
// Two glucose residues per disaccharide, conserving dry starch equivalents.
const mass = 324;
export function hydrolysis(linear, branch, volume, dt) {
  const sugars = [linear, branch];
  const concentrations = sugars.map((g) => (1000 * g) / (mass * volume));
  const contributions = domains.map(({ pairs }) => {
    const weights = pairs.map(([km], i) => concentrations[i] / km);
    const denominator = 1 + weights[0] + weights[1];
    return pairs.map(
      ([, turnover], i) =>
        (((weights[i] / denominator) * turnover * brushSites) / 2) *
        60 *
        mass *
        1e-9,
    );
  });
  const fractions = sugars.map((grams, i) => {
    const total = contributions[0][i] + contributions[1][i];
    if (!total || !dt) return 0;
    const f = -Math.expm1((-dt * total) / grams);
    for (const row of contributions) row[i] *= (f * grams) / (dt * total);
    return f;
  });
  return { fractions, concentrations, rates: contributions.flat() };
}
