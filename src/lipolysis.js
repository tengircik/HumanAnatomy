// Carrière et al. (2000), Fig. 3 and accompanying text. Pancreatic juice
// and bile enter at assay minute 30. Rates are µmol FFA/min/mg HPL.
export const lipidSource = "https://doi.org/10.1053/gast.2000.18140";
export const pancreaticWindows = [
  { mean: 9.7, first: 12, second: 12, pure: [45.5, 0.7], juice: [52.9, 2] },
  { mean: 17.3, first: 47, second: 1, pure: [56.5, 0.8], juice: [78.2, 4.4] },
];
export function pancreasAssay(liquid, minutes) {
  if (!Number.isFinite(minutes) || minutes < 0 || minutes > 15)
    throw RangeError("Outside measured pancreatic interval");
  const { mean, first, second } = pancreaticWindows[Number(liquid)];
  // Reconstruct the last bin from rounded means. The solid-meal initial
  // rate was reported stable over ten minutes. No intervening samples.
  const rates = [first, second, 3 * mean - first - second];
  const released = rates.reduce(
    (sum, rate, i) => sum + rate * Math.min(5, Math.max(0, minutes - 5 * i)),
    0,
  );
  return { rates, released, mean, constant: first * minutes };
}

export function lipolysisPanel(parent) {
  const box = document.createElement("div");
  box.id = "lipolysisStudy";
  box.className = "assay";
  box.innerHTML =
    '<strong>Pancreatic juice · first 15 min</strong><a target="_blank" rel="noopener" href="' +
    lipidSource +
    '">Human digestive juices · Fig. 3 ↗</a><label>Minutes after bile and pancreatic juice enter <output></output><input aria-label="Pancreatic assay minutes" type="range" min="0" max="15" step="0.5" value="15"></label><div></div><small>µmol free fatty acids per mg pancreatic lipase. Independent assay clock starts at study minute 30. Constant rates within bins. The last rate is inferred from the rounded 15 min mean.</small><strong>Acyl chains hydrolyzed at 90 min</strong><div></div><small>Measured endpoints include the gastric phase. No extrapolation of early rates. Meal controls use transferred activity, not these endpoints.</small>';
  const [bins, endpoints] = box.querySelectorAll("div");
  const input = box.querySelector("input");
  const pair = ([value, spread]) =>
    value.toFixed(1) + " ± " + spread.toFixed(1) + "%";
  function draw() {
    const t = input.valueAsNumber;
    box.querySelector("output").textContent = t.toFixed(1) + " min";
    bins.innerHTML = ["Solid", "Liquid"]
      .map((name, i) => {
        const { rates, released, constant, mean } = pancreasAssay(i, t);
        return (
          "<b>" +
          name +
          " · " +
          released.toFixed(1) +
          " µmol/mg</b><br>" +
          "Initial rate held fixed · " +
          constant.toFixed(1) +
          "<br>" +
          rates
            .map(
              (v, j) =>
                '<div class="lipidBin"><span>' +
                5 * j +
                "–" +
                (5 * j + 5) +
                ' min</span><progress aria-label="' +
                name +
                " activity at " +
                5 * j +
                ' minutes" max="50" value="' +
                v +
                '"></progress><span>' +
                v.toFixed(1) +
                (j === 2 ? "*" : "") +
                "</span></div>",
            )
            .join("") +
          "15 min mean · " +
          mean +
          " µmol/min/mg"
        );
      })
      .join("<hr>");
  }
  endpoints.innerHTML = pancreaticWindows
    .map(
      ({ pure, juice }, i) =>
        (i ? "Liquid" : "Solid") +
        " · purified " +
        pair(pure) +
        "<br>Digestive juices " +
        pair(juice),
    )
    .join("<hr>");
  input.oninput = draw;
  parent.append(box);
  draw();
}
