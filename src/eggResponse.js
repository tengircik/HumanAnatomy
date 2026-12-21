// Fukunaga, Koga and Nakahara (1991), Table 3. Ninhydrin absorbance increments.
export const eggMinutes = [0, 60, 120, 240, 300];
export const trypsinEgg = [
  ["Raw", [0, 0.005, 0.023, 0.027, 0.033]],
  ["Soft-cooked", [0, 0.039, 0.041, 0.049, 0.052]],
  ["Hard-cooked", [0, 0.071, 0.082, 0.092, 0.09]],
];
export function eggSignal(series, t) {
  if (!Number.isFinite(t) || t < 0 || t > 300) return null;
  const j = Math.max(
    1,
    eggMinutes.findIndex((x) => x >= t),
  );
  const slope =
    (series[j] - series[j - 1]) / (eggMinutes[j] - eggMinutes[j - 1]);
  return { value: series[j - 1] + slope * (t - eggMinutes[j - 1]), slope };
}
export function eggResponsePanel(parent) {
  const box = document.createElement("details");
  box.id = "eggResponse";
  box.hidden = true;
  box.innerHTML = `<summary>Egg white · trypsin after pepsin</summary>
 <small>Bovine trypsin after 60 min of pepsin at 37 °C. Ninhydrin signal (ΔOD₅₇₀) for each preparation.</small>
 <output></output>
 <table><thead><tr><th>White</th><th>Live mean</th><th>Probe</th></tr></thead>
 <tbody>${trypsinEgg.map(([name]) => "<tr><th>" + name + "</th><td>—</td><td></td></tr>").join("")}</tbody></table>
 <small>Live means use intestinal exposure only. All tracers assume the same laboratory pretreatment. The signal cannot determine protein mass or human enzyme rates.</small>
 <svg viewBox="0 0 240 122" role="img" aria-label="Measured absorbance increments at five assay times connected by linear interpolation">
 <g stroke="currentColor" opacity=".25"><path d="M31 8H231M31 55H231M31 102H231"/></g>
 <g fill="currentColor" font-size="10"><text x="0" y="12">0.10</text><text x="0" y="59">0.05</text><text x="0" y="105">0.00</text>
 ${eggMinutes.map((t) => '<text text-anchor="middle" x="' + (31 + (t * 2) / 3) + '" y="118">' + t + "</text>").join("")}</g>
 ${trypsinEgg
   .map(([, data], i) => {
     const pts = data.map((v, j) => [
       31 + (eggMinutes[j] * 2) / 3,
       102 - v * 940,
     ]);
     return (
       '<g stroke="var(--egg' +
       i +
       ')"><polyline fill="none" stroke-width="1.6" points="' +
       pts.join(" ") +
       '"/>' +
       pts
         .map(
           ([x, y]) =>
             '<circle fill="#102c39" stroke-width="1.7" cx="' +
             x +
             '" cy="' +
             y +
             '" r="2.6"/>',
         )
         .join("") +
       "</g>"
     );
   })
   .join("")}
 <line y1="5" y2="102" stroke="white" stroke-dasharray="3 3"/></svg>
 <label>Probe · <span></span><input aria-label="Trypsin assay minutes" type="range" min="0" max="300" value="120"></label>
 <small>Dots show measurements. Lines connect adjacent samples. The probe leaves meal time unchanged.</small>
 <a href="https://www.jstage.jst.go.jp/article/jsnfs1983/44/3/44_3_195/_pdf#page=6" target="_blank" rel="noopener">Fukunaga et al. · Table 3 ↗</a>`;
  const group = document.createElement("div");
  group.append(box);
  parent.after(group);
  const rows = box.querySelectorAll("tbody tr"),
    slider = box.querySelector("input"),
    out = box.querySelector("output");
  slider.oninput = () => {
    const t = slider.valueAsNumber;
    box.querySelector("span").textContent =
      t + " min · " + (eggMinutes.includes(t) ? "measured" : "interpolated");
    const line = box.querySelector("line");
    for (const key of ["x1", "x2"]) line.setAttribute(key, 31 + (t * 2) / 3);
    rows.forEach((row, i) => {
      row.cells[2].textContent = eggSignal(trypsinEgg[i][1], t).value.toFixed(
        4,
      );
    });
  };
  slider.oninput();
  let current;
  const draw = () => {
    if (!current || !box.open) return;
    const write = (el, value) => {
      if (el.textContent !== value) el.textContent = value;
    };
    write(
      out,
      current.eligible + " / " + current.total + " tracers · >0 to 300 min",
    );
    rows.forEach((row, i) =>
      write(row.cells[1], current.values[i]?.toFixed(4) ?? "—"),
    );
  };
  box.ontoggle = draw;
  return (sample) => {
    current = sample;
    box.hidden = !sample;
    draw();
  };
}
