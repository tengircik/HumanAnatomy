import { trypsinEgg, eggSignal } from "./eggResponse.js";
import { breadGastric, breadRelease } from "./breadGastric.js";
import { sucrosePool } from "./sucrase.js";
import { oralProducts } from "./mastication.js";
import { pancreaticEggFits, solubleProtein } from "./eggPancreas.js";
import { salmonFits, intactSalmon } from "./salmon.js";
import { riceFits, riceDigestibility } from "./riceProtein.js";
import { riceCooking, riceCookingDigestibility } from "./riceCooking.js";
import { gastricStarchFit, gastricShortFraction } from "./gastricStarch.js";
import { pastaDegree } from "./pastaProtein.js";
import { eggFits, eggDegree, eggRate } from "./egg.js";
import { matrixFit, fraction, chickenFits, degree } from "./matrix.js";
import { elapsed, environment, tourTime } from "./physiology.js";
import { transportBalance, dispersedArrival } from "./nutrientTransport.js";
import { hydrolysis, branchShare } from "./brush.js";
import { baseline } from "./food.js";
import {
  parameters,
  conversion,
  enzymeSupply,
  molecularWeights,
} from "./catalysis.js";
export const nutrients = [
  {
    name: "Starch",
    intermediate: "Shorter carbohydrates",
    product: "Glucose",
    route: "Portal blood",
    absorb: 12,
  },
  {
    name: "Protein",
    intermediate: "Peptides",
    product: "Amino acids",
    route: "Portal blood",
    absorb: 15,
  },
  {
    name: "Long-chain fat",
    intermediate: "Partial glycerides",
    product: "Fatty acids + monoacylglycerols",
    route: "Lymph via lacteals",
    absorb: 20,
  },
];
export function digestiveHistory(path, history, hz, food = baseline) {
  const count = history[0].d.length,
    end = 10 * hz + history.length - 1;
  const bulb = path.find("duodenum_superior").start,
    outlet = path.find("duodenum_descending").start;
  const pools = nutrients.map(() => new Float64Array(count * 4));
  const supply = enzymeSupply(food),
    model = parameters(food);
  const fits = Array.from({ length: 9 }, (_, i) => matrixFit(food, i));
  const inaccessible = new Float64Array(count);
  const entered = new Uint8Array(count);
  const gastricFit = gastricStarchFit(food);
  const exposure = gastricFit ? new Float64Array(count) : null;
  const initialShort = gastricFit ? new Float64Array(count).fill(-1) : null;
  let gastricConverted = 0,
    intestinalConverted = 0;
  const branches = new Float64Array(count);
  const gastricMinutes = new Float64Array(count),
    bowelMinutes = new Float64Array(count);
  const salmon = food.key === "salmon",
    pasta = food.key === "pasta",
    rice = food.key === "rice";
  const jam = sucrosePool(food, count, outlet);
  const sucrose = jam ? new Array(end + 1) : null;
  const rateOffset = 66 + eggFits.length;
  const activeOffset = rateOffset + eggFits.length;
  const eggOffset = activeOffset + 1;
  const signalOffset = eggOffset + 1 + pancreaticEggFits.length;
  const breadOffset = signalOffset + 1 + trypsinEgg.length;
  const gastricTransferOffset =
      66 +
      (salmon
        ? salmonFits.length
        : food.study
          ? breadOffset - 66 + 2 * breadGastric.length
          : pasta
            ? 2
            : rice
              ? riceFits.length + riceCooking.length
              : 0),
    phaseOffset = gastricTransferOffset + Number(!!gastricFit),
    phaseMinutes = fits[1]?.minutes,
    stride = phaseOffset + (phaseMinutes ? 3 : 0),
    output = new Float64Array((end + 1) * stride);
  for (let frame = 0; frame <= end; frame++) {
    const t = frame / hz,
      dt = (elapsed(t, food.timing) - elapsed(t - 1 / hz, food.timing)) / 60;
    const positions = history[Math.max(0, frame - 10 * hz)].d;
    if (jam) sucrose[frame] = jam(positions, dt);
    const env = environment(t, food.scale, food.timing),
      offset = frame * stride;
    if (
      (salmon || rice || pasta || food.study || food.key === "chicken") &&
      t > 8.6
    ) {
      for (let i = 0; i < count; i++) {
        if (positions[i] < bulb) gastricMinutes[i] += dt;
        if (positions[i] >= outlet) bowelMinutes[i] += dt;
        if (rice) {
          for (let j = 0; j < riceFits.length; j++)
            output[offset + 66 + j] +=
              riceDigestibility(riceFits[j], gastricMinutes[i]) / count;
          for (let j = 0; j < riceCooking.length; j++)
            output[offset + 66 + riceFits.length + j] +=
              riceCookingDigestibility(
                riceCooking[j],
                gastricMinutes[i],
                bowelMinutes[i],
              ) / count;
          continue;
        }
        if (food.study) {
          for (const [j, trial] of breadGastric.entries()) {
            output[offset + breadOffset + j * 2] +=
              breadRelease(trial, gastricMinutes[i], "starch") / count;
            output[offset + breadOffset + j * 2 + 1] +=
              breadRelease(trial, gastricMinutes[i], "protein") / count;
          }
          const minutes = bowelMinutes[i];
          if (minutes > 0 && minutes <= 300) {
            output[offset + signalOffset]++;
            for (const [j, [, data]] of trypsinEgg.entries())
              output[offset + signalOffset + 1 + j] += eggSignal(
                data,
                minutes,
              ).value;
          }
          if (minutes >= 60 && minutes <= 420) {
            output[offset + eggOffset]++;
            for (const [j, fit] of pancreaticEggFits.entries())
              output[offset + eggOffset + 1 + j] += solubleProtein(
                fit,
                minutes,
              );
          }
          const exposureMinutes = gastricMinutes[i];
          const active = positions[i] < bulb && exposureMinutes < 180;
          if (active) output[offset + activeOffset]++;
          for (let j = 0; j < eggFits.length; j++) {
            output[offset + 66 + j] +=
              eggDegree(eggFits[j], exposureMinutes) / count;
            if (active)
              output[offset + rateOffset + j] +=
                eggRate(eggFits[j], exposureMinutes) / count;
          }
          continue;
        }
        if (salmon) {
          for (const [j, fit] of salmonFits.entries())
            output[offset + 66 + j] +=
              (100 - intactSalmon(fit, gastricMinutes[i], bowelMinutes[i])) /
              count;
          continue;
        }
        if (pasta) {
          output[offset + 66] += pastaDegree(gastricMinutes[i], 0) / count;
          output[offset + 67] +=
            pastaDegree(gastricMinutes[i], bowelMinutes[i]) / count;
          continue;
        }
        for (let j = 0; j < 3; j++)
          output[offset + 63 + j] +=
            degree(chickenFits[j], gastricMinutes[i], bowelMinutes[i]) / count;
      }
    }
    const sites = supply(t, dt, env, output, offset + 21);
    // Only the oligosaccharide fraction leaves the long-polymer pool.
    const oralStep =
      food.mouthful && t <= 1.6
        ? (oralProducts(food.mouthful, elapsed(t, food.timing)).short -
            oralProducts(food.mouthful, elapsed(t - 1 / hz, food.timing))
              .short) /
          count
        : null;
    const activity = [
      t <= 8.6 ? 1 : 0.09 * env.saliva,
      env.pepsin,
      0.55 * env.lipase,
    ];
    for (const [k, n] of nutrients.entries()) {
      const grams = food.mass[k];
      if (!grams) continue;
      const p = pools[k],
        id = k * 3,
        flux = offset + 12 + id;
      // All tracers in a compartment compete for one enzyme pool.
      let upstream = 0,
        downstream = 0,
        short = 0,
        branched = 0;
      for (let i = 0; i < count; i++) {
        if (positions[i] < bulb) upstream += p[4 * i];
        if (positions[i] >= outlet) {
          downstream += p[4 * i];
          short += p[4 * i + 1];
          if (!k) branched += branches[i];
        }
      }
      const upstreamFit =
        (id === 0 && t > 1.6) || (id === 3 && t <= 8.6) ? null : fits[id];
      const stomach = upstreamFit
        ? fraction(upstreamFit, dt)
        : conversion(
            id,
            grams * upstream,
            food.volume,
            sites[id],
            activity[k],
            dt,
            model,
          );
      const bowelVolume = food.volume * 0.65;
      const primary = grams * downstream,
        secondary = grams * short;
      const factor = 1000 / molecularWeights[k];
      output[offset + 48 + id] = (factor * grams * upstream) / food.volume;
      output[offset + 49 + id] =
        (factor * (primary + (k === 2 ? secondary : 0))) / bowelVolume;
      output[offset + 50 + id] =
        k === 2 ? output[offset + 49 + id] : (factor * secondary) / bowelVolume;
      // Both lipid steps draw on the same enzyme and substrate-binding capacity.
      const intestinalFit = fits[id + 1];
      const pancreas = intestinalFit
        ? fraction(intestinalFit, dt)
        : conversion(
            id + 1,
            primary + (k === 2 ? secondary : 0),
            bowelVolume,
            sites[id + 1],
            1,
            dt,
            model,
          );
      let branchFinish = 0;
      const brush =
        k === 0
          ? hydrolysis(
              grams * Math.max(0, short - branched),
              grams * branched,
              bowelVolume,
              dt,
            )
          : null;
      if (brush) {
        output.set(brush.concentrations, offset + 57);
        output.set(brush.rates, offset + 59);
        branchFinish = brush.fractions[1];
      }
      const finish = brush
        ? brush.fractions[0]
        : k === 2
          ? pancreas
          : conversion(id + 2, secondary, bowelVolume, sites[id + 2], 1, dt);
      const uptake = -Math.expm1((-Math.LN2 * dt) / n.absorb);
      for (let i = 0; i < count; i++) {
        const j = i * 4;
        if (!frame) p[j] = 1 / count;
        else {
          const intestinal = positions[i] >= outlet;
          if (!k && intestinal && !entered[i] && intestinalFit) {
            entered[i] = 1;
            inaccessible[i] = p[j] * (1 - intestinalFit.limit);
          }
          // bowelMinutes includes this step. Split the last exposure exactly
          // at the laboratory endpoint, independently for each parcel.
          const activeStep =
            intestinalFit?.minutes && bowelMinutes[i] > intestinalFit.minutes
              ? fraction(
                  intestinalFit,
                  Math.max(0, dt - (bowelMinutes[i] - intestinalFit.minutes)),
                )
              : pancreas;
          let converted = intestinal
            ? Math.max(0, p[j] - (k ? 0 : inaccessible[i])) * activeStep
            : positions[i] < bulb
              ? !k && oralStep !== null
                ? oralStep
                : p[j] * stomach
              : 0;
          if (!k && gastricFit && t > 8.6 && positions[i] < bulb) {
            if (initialShort[i] < 0) initialShort[i] = 1 - count * p[j];
            exposure[i] += dt * env.saliva;
            const target = gastricShortFraction(
              gastricFit,
              initialShort[i],
              exposure[i],
            );
            converted = Math.max(0, p[j] - (1 - target) / count);
            gastricConverted += converted;
          }
          if (!k && intestinal && phaseMinutes) {
            intestinalConverted += converted;
            const pastWindow = bowelMinutes[i] >= phaseMinutes;
            output[offset + phaseOffset + Number(pastWindow)]++;
          }
          const branch = k === 0 ? branches[i] : 0;
          const split = intestinal ? branch * branchFinish : 0;
          const breakdown = intestinal
            ? Math.max(0, p[j + 1] - branch) * finish + split
            : 0;
          // Net G2–G4 from the timed chewing study are linear products.
          if (!k)
            branches[i] +=
              (oralStep === null ? converted * branchShare : 0) - split;
          const absorbed = intestinal ? p[j + 2] * uptake : 0;
          p[j] -= converted;
          p[j + 1] += converted - breakdown;
          p[j + 2] += breakdown - absorbed;
          p[j + 3] += absorbed;
          output[flux + Number(intestinal)] += (100 * converted) / dt;
          output[flux + 2] += (100 * breakdown) / dt;
        }
        for (let b = 0; b < 4; b++) output[offset + k * 4 + b] += p[j + b];
      }
    }
    if (phaseMinutes) output[offset + phaseOffset + 2] = intestinalConverted;
    if (gastricFit) output[offset + gastricTransferOffset] = gastricConverted;
  }
  const arrivalCache = new Map();
  let sampleTimes;
  function distributed(index, delayMinutes) {
    const cached = arrivalCache.get(index);
    if (cached?.delayMinutes === delayMinutes) return cached.arrival;
    sampleTimes ??= Float64Array.from({ length: end + 1 }, (_, i) =>
      elapsed(i / hz, food.timing),
    );
    const masses = Float64Array.from(
      sampleTimes,
      (_, i) => food.mass[index] * output[i * stride + index * 4 + 3],
    );
    const arrival = dispersedArrival(sampleTimes, masses, delayMinutes * 60);
    arrivalCache.set(index, { delayMinutes, arrival });
    return arrival;
  }
  return (time) => {
    const f = Math.min(end, Math.max(0, time * hz)),
      i = Math.floor(f),
      j = Math.min(i + 1, end);
    const read = (b) =>
      output[i * stride + b] +
      (output[j * stride + b] - output[i * stride + b]) * (f - i);
    // Use the last completed frame so eligibility stays a discrete count.
    const eligible = food.study ? output[i * stride + eggOffset] : 0;
    const signalCount = food.study ? output[i * stride + signalOffset] : 0;
    const vector = (start) =>
      Array.from({ length: 9 }, (_, b) => read(start + b));
    return {
      food,
      sucrose: sucrose?.[i],
      oral: food.mouthful
        ? oralProducts(food.mouthful, elapsed(time, food.timing))
        : null,
      nutrients: nutrients.map((_, k) =>
        [0, 1, 2, 3].map((n) => read(k * 4 + n)),
      ),
      intestinalStarch: phaseMinutes
        ? {
            minutes: phaseMinutes,
            total: count,
            within: output[i * stride + phaseOffset],
            completed: output[i * stride + phaseOffset + 1],
            convertedGrams: food.mass[0] * read(phaseOffset + 2),
            gramsPerMinute: (food.mass[0] * read(13)) / 100,
          }
        : null,
      gastricStarch: gastricFit ? read(gastricTransferOffset) : null,
      transport(index, delayMinutes, spread = false) {
        return transportBalance(
          (seconds) => {
            const frame = tourTime(seconds, food.timing) * hz;
            const low = Math.min(end, Math.floor(frame));
            const high = Math.min(end, low + 1);
            const column = index * 4 + 3;
            const a = output[low * stride + column];
            const b = output[high * stride + column];
            return food.mass[index] * (a + (b - a) * (frame - low));
          },
          elapsed(time, food.timing),
          delayMinutes * 60,
          spread && delayMinutes > 0 ? distributed(index, delayMinutes) : null,
        );
      },
      flux: vector(12),
      secretion: vector(21),
      secreted: vector(30),
      sites: vector(39),
      brush: {
        concentrations: [read(57), read(58)],
        rates: [read(59), read(60), read(61), read(62)],
      },
      substrate: vector(48),
      riceProtein: rice ? riceFits.map((_, j) => read(66 + j)) : null,
      riceCooking: rice
        ? riceCooking.map((_, j) => read(66 + riceFits.length + j))
        : null,
      salmonProtein: salmon
        ? salmonFits.map((_, i) => 100 - read(66 + i))
        : null,
      pastaProtein: pasta ? [read(66), read(67)] : null,
      eggResponse: food.study
        ? {
            total: count,
            eligible: signalCount,
            values: trypsinEgg.map((_, j) =>
              signalCount
                ? output[i * stride + signalOffset + 1 + j] / signalCount
                : null,
            ),
          }
        : null,
      pancreaticEgg: food.study
        ? {
            eligible,
            total: count,
            values: pancreaticEggFits.map((_, j) =>
              eligible
                ? output[i * stride + eggOffset + 1 + j] / eligible
                : null,
            ),
          }
        : null,
      eggKinetics: food.study
        ? {
            active: output[i * stride + activeOffset],
            total: count,
            rates: eggFits.map((_, k) => output[i * stride + rateOffset + k]),
          }
        : null,
      egg: food.study ? eggFits.map((_, j) => read(66 + j)) : null,
      cleavage: [read(63), read(64), read(65)],
      breadGastric: food.study
        ? time > 8.6
          ? breadGastric.map((_, j) => [
              read(breadOffset + j * 2),
              read(breadOffset + j * 2 + 1),
            ])
          : []
        : null,
      environment: environment(time, food.scale, food.timing),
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
