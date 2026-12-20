// Hoebler et al., Tables 2–4. Products are net g/kg total starch.
// The participants chewed individual mouthfuls, not an entire meal.
export const masticationSource = "https://doi.org/10.1017/S0007114598001494";
function protocol(
  name,
  seconds,
  maltose,
  triose,
  tetraose,
  glucans,
  sem,
  activity,
  activitySEM,
) {
  const total = maltose + triose + tetraose + glucans;
  return {
    name,
    seconds,
    maltose,
    triose,
    tetraose,
    glucans,
    total,
    sem,
    activity,
    activitySEM,
    shortShare: 1 - glucans / total,
    k: (-Math.log1p(-total / 1000) * 60) / seconds,
    limit: 1,
    url: masticationSource,
    note:
      name +
      " · human chewing, n = 12. " +
      seconds +
      " s per mouthful. " +
      total / 10 +
      " ± " +
      sem / 10 +
      "% starch products (mean ± SEM). Transferred to the starch portion only. One endpoint with assumed first-order timing.",
  };
}
export const mouthfuls = {
  bread: protocol("Bread", 27, 52, 62, 11, 380, 28, 3500, 823),
  pasta: protocol("Cooked spaghetti", 20, 44, 36, 12, 166, 12, 3983, 647),
};

// The unmeasured path assumes constant product ratios. The recorded oral
// contribution freezes at swallowing even as digestion continues downstream.
export function oralProducts(fit, seconds) {
  const t = Math.max(0, Math.min(seconds, fit.seconds));
  const total = -Math.expm1((-fit.k * t) / 60);
  const scale = total / fit.total;
  return {
    seconds: t,
    total,
    short: total * fit.shortShare,
    maltose: fit.maltose * scale,
    triose: fit.triose * scale,
    tetraose: fit.tetraose * scale,
    glucans: fit.glucans * scale,
  };
}

export function oralPanel(row) {
  const panel = document.createElement("div");
  panel.id = "oralProducts";
  panel.hidden = true;
  panel.innerHTML = `<strong>Chewing · starch products</strong>
  <output></output>
  <table><thead><tr><th>Product</th><th>Starch %</th><th>g equiv.</th></tr></thead><tbody>${["Maltose", "Maltotriose", "Maltotetraose", "Large α-glucans"].map((n) => "<tr><th>" + n + "</th><td></td><td></td></tr>").join("")}</tbody></table>
  <small></small>
  <p>Estimated between endpoints with fixed product ratios. Large glucans stay in the polymer pool. The live reaction rate counts transfer to short products only. Values freeze at swallowing.</p>
  <a href="${masticationSource}" target="_blank" rel="noopener">Hoebler et al. · Tables 2–4 ↗</a>`;
  row.append(panel);
  const rows = panel.querySelectorAll("tbody tr"),
    output = panel.querySelector("output"),
    note = panel.querySelector("small");
  const write = (el, text) => {
    if (el.textContent !== text) el.textContent = text;
  };
  return (food, sample) => {
    panel.hidden = !sample;
    if (!sample) return;
    const fit = food.mouthful;
    write(
      output,
      fit.name +
        " · " +
        sample.seconds.toFixed(1) +
        " / " +
        fit.seconds +
        " s · " +
        (100 * sample.total).toFixed(2) +
        "% affected",
    );
    ["maltose", "triose", "tetraose", "glucans"].forEach((key, i) => {
      write(rows[i].cells[1], (sample[key] * 100).toFixed(2));
      write(rows[i].cells[2], (food.mass[0] * sample[key]).toFixed(3));
    });
    write(
      note,
      "Activated saliva · " +
        fit.activity +
        " ± " +
        fit.activitySEM +
        " μkat/L (mean ± SEM). Study reference only. Gram equivalents scale to the modeled starch portion.",
    );
  };
}
