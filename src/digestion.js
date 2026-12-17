import { elapsed, environment } from "./physiology.js";
// Effective half-times in physiological minutes. See docs/SCIENCE.md.
export const nutrients = [
  {
    name: "Starch",
    intermediate: "Shorter carbohydrates",
    product: "Glucose",
    route: "Portal blood",
    gastric: 40,
    pancreatic: 9,
    finish: 8,
    absorb: 12,
  },
  {
    name: "Protein",
    intermediate: "Peptides",
    product: "Amino acids",
    route: "Portal blood",
    gastric: 220,
    pancreatic: 13,
    finish: 12,
    absorb: 15,
  },
  {
    name: "Long-chain fat",
    intermediate: "Partial glycerides",
    product: "Fatty acids + monoacylglycerols",
    route: "Lymph via lacteals",
    gastric: 360,
    pancreatic: 15,
    finish: 12,
    absorb: 20,
  },
];

export function digestiveHistory(path, history, hz) {
  const count = history[0].d.length,
    end = 10 * hz + history.length - 1;
  const bulb = path.find("duodenum_superior").start,
    outlet = path.find("duodenum_descending").start;
  const pools = nutrients.map(() => new Float64Array(count * 4));
  // Store four pools and three conversion fluxes per nutrient. Fluxes are
  // percentage points of the initial nutrient per physiological minute.
  const stride = 21,
    output = new Float64Array((end + 1) * stride);
  for (let frame = 0; frame <= end; frame++) {
    const t = frame / hz,
      dt = (elapsed(t) - elapsed(t - 1 / hz)) / 60;
    const positions = history[Math.max(0, frame - 10 * hz)].d;
    const env = environment(t);
    const fraction = (half, activity = 1) =>
      -Math.expm1((-Math.LN2 * dt * activity) / half);
    for (const [k, n] of nutrients.entries()) {
      const p = pools[k],
        offset = frame * stride,
        flux = offset + 12 + k * 3;
      const stomach =
        t <= 8.6
          ? k === 0
            ? fraction(4)
            : 0
          : fraction(n.gastric, [env.saliva, env.pepsin, env.lipase][k]);
      const pancreas = fraction(n.pancreatic, env.delivery);
      const finish = fraction(n.finish, k === 2 ? env.delivery : 1),
        uptake = fraction(n.absorb);
      for (let i = 0; i < count; i++) {
        const j = i * 4;
        if (!frame) p[j] = 1 / count;
        else {
          const intestinal = positions[i] >= outlet;
          const conversion =
            p[j] * (intestinal ? pancreas : positions[i] < bulb ? stomach : 0);
          const breakdown = intestinal ? p[j + 1] * finish : 0;
          const absorbed = intestinal ? p[j + 2] * uptake : 0;
          p[j] -= conversion;
          p[j + 1] += conversion - breakdown;
          p[j + 2] += breakdown - absorbed;
          p[j + 3] += absorbed;
          output[flux + Number(intestinal)] += (100 * conversion) / dt;
          output[flux + 2] += (100 * breakdown) / dt;
        }
        for (let b = 0; b < 4; b++) output[offset + k * 4 + b] += p[j + b];
      }
    }
  }
  return (time) => {
    const f = Math.min(end, Math.max(0, time * hz)),
      i = Math.floor(f),
      j = Math.min(i + 1, end);
    const read = (b) =>
      output[i * stride + b] +
      (output[j * stride + b] - output[i * stride + b]) * (f - i);
    return {
      nutrients: nutrients.map((_, k) =>
        [0, 1, 2, 3].map((n) => read(k * 4 + n)),
      ),
      flux: Array.from({ length: 9 }, (_, b) => read(12 + b)),
      environment: environment(time),
      time,
    };
  };
}

export function digestiveStage(path, distance, index) {
  if (distance < path.find("pharynx").start)
    return [
      "Mouth",
      [
        "Salivary amylase begins starch breakdown.",
        "Chewing breaks food into smaller pieces.",
        "Chewing disperses fat. This model starts lipid hydrolysis in the stomach.",
      ][index],
      "salivary",
    ];
  if (distance < path.find("stomach").start)
    return [
      "Swallowing",
      "The bolus carries saliva into the stomach. Salivary amylase can continue acting during transit.",
      "squamous",
    ];
  if (distance < path.find("duodenum_superior").start)
    return [
      "Stomach",
      [
        "Salivary amylase continues acting until acidity inhibits it.",
        "As pH falls, acid activates pepsin, which cleaves proteins into peptides.",
        "Gastric lipase begins hydrolysis while contractions disperse fat droplets.",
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
