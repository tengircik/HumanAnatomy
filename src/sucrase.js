import { brushSites } from "./brush.js";

// Recombinant human SI, Table 1 and Figure 2. mmol/L, 1/s and nmol.
// Enzyme abundance is an illustrative scenario parameter, not a study result.
export const sucrase = {
  km: 9.75,
  turnover: 12.2,
  sites: brushSites / 2,
  max: 100,
  source: "https://academic.oup.com/bbb/article/89/7/990/8114802",
};
const mgPerMmol = 342.3;
const vmax = (sucrase.turnover * sucrase.sites * 60) / 1e6; // mmol/min
// Closed pool over one interval. Solve d + Km*V*ln(S0/(S0-d)) = Vmax*dt
// in log concentration space to avoid cancellation as substrate runs out.
export function sucroseStep(mmol, litres, minutes) {
  if (
    ![mmol, litres, minutes].every(Number.isFinite) ||
    mmol < 0 ||
    litres <= 0 ||
    minutes < 0
  )
    throw RangeError("Invalid sucrose exposure");
  if (mmol / litres > sucrase.max) return null;
  if (!mmol || !minutes) return 0;
  const capacity = vmax * minutes;
  let lo = 0,
    hi = capacity / (sucrase.km * litres);
  for (let i = 0; i < 44; i++) {
    const x = (lo + hi) / 2;
    if (sucrase.km * litres * x - mmol * Math.expm1(-x) < capacity) lo = x;
    else hi = x;
  }
  return -mmol * Math.expm1(-(lo + hi) / 2);
}

export function sucrosePool(food, count, outlet) {
  if (!food.study || food.sucroseShare == null) return null;
  const share = food.sucroseShare;
  if (!Number.isFinite(share) || share < 0 || share > 1)
    throw RangeError("Invalid sucrose share");
  const total = (food.jamCarbohydrate * share * 1000) / mgPerMmol;
  const volume = food.volume * 0.65;
  const entered = new Uint8Array(count);
  let delivered = 0,
    products = 0,
    exceeded = false;
  return (positions, minutes) => {
    let incoming = 0;
    for (let i = 0; i < count; i++)
      if (!entered[i] && positions[i] >= outlet) {
        entered[i] = 1;
        incoming++;
      }
    delivered += (incoming * total) / count;
    const available = Math.max(0, delivered - products);
    // Newly arrived tracers become available at the end of this interval.
    const hydrolysed = exceeded
      ? null
      : sucroseStep(
          Math.max(0, available - (incoming * total) / count),
          volume,
          minutes,
        );
    if (hydrolysed !== null) products += hydrolysed;
    const remaining = Math.max(0, delivered - products);
    exceeded ||= hydrolysed === null || remaining / volume > sucrase.max;
    if (exceeded) return { exceeded: true };
    return {
      delivered,
      remaining,
      total,
      products,
      concentration: remaining / volume,
      rate: (vmax * remaining) / (sucrase.km * volume + remaining),
    };
  };
}

export function sucrasePanel(row) {
  const panel = document.createElement("div");
  panel.id = "sucraseStudy";
  panel.hidden = true;
  panel.innerHTML = `<strong>Jam · sucrose hydrolysis</strong>
  <p>Brush border · sucrose + water → glucose + fructose</p>
  <output></output>
  <small>Assumed sucrose share of jam carbohydrate. Delivery follows solid tracers. Products are cumulative before absorption. Estimated SI amount ${sucrase.sites} nmol.</small>
  <p>Recombinant human SI · pH 6 · 37 °C · 0–100 mM. Km 9.75 ± 1.17 mM · kcat 12.2 ± 0.8 s⁻¹ (SD). Separate from the N-terminal starch model.</p>
  <a href="${sucrase.source}" target="_blank" rel="noopener">Single-substrate kinetics ↗</a>`;
  row.append(panel);
  const out = panel.querySelector("output");
  return (food, s) => {
    panel.hidden = !food.study;
    if (panel.hidden) return;
    const value = !s
      ? "Choose a jam sucrose share to simulate. Composition unknown."
      : s.exceeded
        ? "Calculation withheld after leaving the 0–100 mM assay range."
        : [
            "Delivered " +
              s.delivered.toFixed(2) +
              " / " +
              s.total.toFixed(2) +
              " mmol",
            "Sucrose left in bowel " +
              s.remaining.toFixed(2) +
              " mmol · " +
              s.concentration.toFixed(2) +
              " mM",
            "Cleavage " + s.rate.toFixed(4) + " mmol/min",
            "Glucose + fructose " + s.products.toFixed(2) + " mmol each",
          ].join("\n");
    if (out.textContent !== value) out.textContent = value;
  };
}
