// Each nutrient starts with one normalized unit distributed across the meal.
// Rates are illustrative per playback second. Pools track nutrient equivalents,
// not molecular weights, calories or an individual's absorption efficiency.
export const nutrients = [
  {
    name: "Starch",
    intermediate: "Shorter carbohydrates",
    product: "Glucose",
    route: "Portal blood",
    oral: 0.15,
    gastric: 0,
    pancreatic: 0.43,
    finish: 0.62,
    absorb: 0.31,
  },
  {
    name: "Protein",
    intermediate: "Peptides",
    product: "Amino acids",
    route: "Portal blood",
    oral: 0,
    gastric: 0.068,
    pancreatic: 0.3,
    finish: 0.38,
    absorb: 0.25,
  },
  {
    name: "Long-chain fat",
    intermediate: "Emulsified fat",
    product: "Fatty acids + monoacylglycerols",
    route: "Lymph via lacteals",
    oral: 0,
    gastric: 0,
    pancreatic: 0.32,
    finish: 0.29,
    absorb: 0.19,
  },
];

export function digestiveHistory(path, history, hz) {
  const count = history[0].d.length,
    size = nutrients.length * 4;
  const end = 10 * hz + history.length - 1;
  const output = new Float64Array((end + 1) * size);
  const bulb = path.find("duodenum_superior").start;
  const outlet = path.find("duodenum_descending").start;
  // From here onward the model includes pancreatic enzymes and bile.
  const pools = nutrients.map(() => new Float64Array(count * 4));
  const rates = nutrients.map((n) =>
    [n.oral, n.gastric, n.pancreatic, n.finish, n.absorb].map(
      (k) => -Math.expm1(-k / hz),
    ),
  );
  for (let frame = 0; frame <= end; frame++) {
    const t = frame / hz;
    const positions = history[Math.max(0, frame - 10 * hz)].d;
    for (let k = 0; k < nutrients.length; k++) {
      const p = pools[k],
        a = rates[k],
        offset = frame * size + k * 4;
      for (let i = 0; i < count; i++) {
        const j = i * 4;
        if (!frame) p[j] = 1 / count;
        else {
          const intestinal = positions[i] >= outlet;
          const conversion =
            p[j] *
            (intestinal
              ? a[2]
              : t <= 1.6
                ? a[0]
                : t > 8.6 && positions[i] < bulb
                  ? a[1]
                  : 0);
          const breakdown = intestinal ? p[j + 1] * a[3] : 0;
          const uptake = intestinal ? p[j + 2] * a[4] : 0;
          p[j] -= conversion;
          p[j + 1] += conversion - breakdown;
          p[j + 2] += breakdown - uptake;
          p[j + 3] += uptake;
        }
        for (let b = 0; b < 4; b++) output[offset + b] += p[j + b];
      }
    }
  }
  return (time) => {
    const f = Math.min(end, Math.max(0, time * hz)),
      i = Math.floor(f),
      j = Math.min(i + 1, end);
    return nutrients.map((_, k) =>
      Array.from({ length: 4 }, (_, n) => {
        const m = i * size + k * 4 + n;
        return output[m] + (output[j * size + k * 4 + n] - output[m]) * (f - i);
      }),
    );
  };
}

export function digestiveStage(path, distance, index) {
  if (distance < path.find("pharynx").start)
    return [
      "Mouth",
      [
        "Salivary amylase begins starch breakdown.",
        "Chewing breaks food into smaller pieces.",
        "This example begins lipid processing in the small intestine.",
      ][index],
      "salivary",
    ];
  if (distance < path.find("stomach").start)
    return [
      "Swallowing",
      "The bolus moves toward the stomach. Chemical conversion pauses in this model.",
      "squamous",
    ];
  if (distance < path.find("duodenum_superior").start)
    return [
      "Stomach",
      [
        "Acid limits salivary amylase activity.",
        "Acid activates pepsin, which cleaves proteins into peptides.",
        "Contractions disperse fat droplets. Gastric lipase is omitted here.",
      ][index],
      "chief",
    ];
  if (distance < path.find("duodenum_descending").start)
    return [
      "Duodenal bulb",
      "The tracked fragment approaches the entry of bile and pancreatic juice.",
      "gut",
    ];
  const duodenum = distance < path.find("jejunum").start;
  return [
    duodenum ? "Duodenum" : "Jejunum",
    [
      "Pancreatic amylase and brush-border enzymes release sugars. Enterocytes take up glucose.",
      "Proteases and peptidases release smaller peptides and amino acids. Uptake is grouped as amino acid equivalents.",
      "Bile salts emulsify fat. Lipase releases digestion products. Enterocytes package absorbed lipids into chylomicrons.",
    ][index],
    duodenum ? "acinar" : "gut",
  ];
}
