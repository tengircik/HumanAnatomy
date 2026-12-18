// Table 2. Percent of total starch converted to glucose or dextrins.
// The post-chewing samples stood outside the body. Keep this assay clock
// separate from the swallowing, gastric and intestinal clocks.
export const salivaData = {
  Bread: [13, 23, 34, 38],
  Pasta: [15, 28, 25, 24],
  Chickpea: [0, 2, 2, 2],
  Wheat: [27, 28, 26, 28],
  Potato: [20, 39, 43, 38],
};
export function salivaEstimate(name, minute) {
  const y = salivaData[name];
  if (!y || !Number.isFinite(minute) || minute < 0 || minute > 15)
    throw RangeError("Outside oral assay");
  const i = Math.min(2, Math.floor(minute / 5));
  const slope = (y[i + 1] - y[i]) / 5;
  return { percent: y[i] + slope * (minute - i * 5), slope, i };
}
export function salivaPanel(row) {
  const panel = document.createElement("div");
  panel.className = "salivaStudy";
  panel.innerHTML = `<strong>Human saliva · food study</strong>
 <select aria-label="Chewed food">${Object.keys(salivaData)
   .map((name) => "<option>" + name + "</option>")
   .join("")}</select>
 <input type="range" min="0" max="15" step=".5" value="0" aria-label="Minutes after chewing">
 <output></output><table><thead><tr><th>Minutes</th><th>0</th><th>5</th><th>10</th><th>15</th></tr></thead><tbody></tbody></table>
 <p>Starch converted to glucose or dextrins in collected samples. Linear interpolation between rounded measurements. Decreases reflect sample variation. These slopes do not set digestive rates.</p>
 <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC2996734/#T2" target="_blank" rel="noopener">Food study · Table 2 ↗</a>`;
  const select = panel.querySelector("select"),
    slider = panel.querySelector("input");
  function update() {
    const t = Number(slider.value),
      name = select.value;
    const { percent, slope, i } = salivaEstimate(name, t);
    panel.querySelector("output").textContent =
      t +
      " min · " +
      percent.toFixed(1) +
      "% · " +
      i * 5 +
      "–" +
      (i * 5 + 5) +
      " min change " +
      slope.toFixed(1) +
      " percentage points/min";
    panel.querySelector("tbody").innerHTML =
      "<tr><td>Measured</td>" +
      salivaData[name].map((y) => "<td>" + y + "%</td>").join("") +
      "</tr>";
  }
  select.onchange = slider.oninput = update;
  update();
  row.append(panel);
}
