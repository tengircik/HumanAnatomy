// Petitot, chapter 3, table 3.3 and accompanying results. Percent DH.
// Columns are cumulative after the two stages, never additive yields.
export const pastaProteinSource =
  "https://www.supagro.fr/theses/extranet/09-0016_PETITOT.pdf#page=115";
export const gastricAxis = [0, 30, 180];
export const intestinalAxis = [0, 10, 30, 180];
export const proteinDH = [
  [0, 14, 28, 61],
  [3.2, 22, 30, 62],
  [8.1, 26, 37, 66],
];

function interval(axis, t) {
  if (!Number.isFinite(t) || t < 0)
    throw RangeError("Invalid pasta assay exposure");
  let i = 0;
  while (i < axis.length - 2 && t >= axis[i + 1]) i++;
  return [i, Math.min(1, (t - axis[i]) / (axis[i + 1] - axis[i]))];
}
export function pastaDegree(stomach, bowel) {
  const [i, u] = interval(gastricAxis, stomach),
    [j, v] = interval(intestinalAxis, bowel);
  const lower = proteinDH[i],
    upper = proteinDH[i + 1];
  const left = lower[j] + u * (upper[j] - lower[j]);
  const right = lower[j + 1] + u * (upper[j + 1] - lower[j + 1]);
  return left + v * (right - left);
}

export function pastaProteinPanel(parent) {
  const box = document.createElement("div");
  box.id = "pastaProtein";
  box.hidden = true;
  box.innerHTML = `<strong>Wheat pasta · protein hydrolysis</strong>
 <output></output><small>Mean over fragments. Porcine pepsin (pH 2) followed by mixed pancreatin (pH 7). Interpolated within 180 min per stage. One pooled reference across preparations. Added oil and individual intestinal enzymes were not tested separately. Independent of the mass balance.</small>
 <details><summary>Measured hydrolysis (%)</summary>
 <table><caption>Pepsin minutes ↓ · pancreatin minutes →</caption>
 <thead><tr><th scope="col">min</th>${intestinalAxis.map((t) => '<th scope="col">' + t + "</th>").join("")}</tr></thead>
 <tbody>${proteinDH.map((row, i) => '<tr><th scope="row">' + gastricAxis[i] + "</th>" + row.map((n) => "<td>" + n + "</td>").join("") + "</tr>").join("")}</tbody></table>
 <a href="${pastaProteinSource}" target="_blank" rel="noopener">Petitot · Table 3.3 and results ↗</a></details>`;
  parent.after(box);
  const out = box.querySelector("output");
  return (values) => {
    box.hidden = !values;
    if (!values) return;
    const text =
      "Pepsin " +
      values[0].toFixed(2) +
      "% · cumulative " +
      values[1].toFixed(2) +
      "%";
    if (text !== out.textContent) out.textContent = text;
  };
}
