import crystal from "./amylase.json" with { type: "json" };

export function amylaseFrame(link) {
  const { atoms, bonds, links } = crystal;
  const [i, j] = links[link];
  const center = atoms[i][0].map((x, k) => (x + atoms[j][0][k]) / 2);
  const points = atoms.map(([p]) => p.map((x, k) => x - center[k]));
  const name = (k) => atoms[k][2] + " " + atoms[k][3];
  return {
    points,
    bonds,
    elements: atoms.map((a) => a[1]),
    colors: atoms.map(([, e, r]) =>
      e === "F" ? "#99f250" : e === "C" && r.includes(" B ") ? "#ffbd63" : null,
    ),
    labels: [
      [i, atoms[i][3]],
      [j, atoms[j][3]],
    ],
    selected: { i, j },
    scale: 15,
    overviewCenter: [0, 1, 2].map((k) => {
      const coordinates = points.map((p) => p[k]);
      return (Math.min(...coordinates) + Math.max(...coordinates)) / 2;
    }),
    title: name(i) + " ↔ " + name(j),
    distance: Math.hypot(...points[i].map((x, k) => x - points[j][k])),
  };
}

export function amylasePanel(panel, animate) {
  panel.innerHTML = `<label>Deposited bond<select aria-label="Amylase covalent link">
 <option>Enzyme–sugar intermediate</option><option>First sugar linkage</option><option>Second sugar linkage</option>
 </select></label><output></output>
 <button id="waterAttack">Model water attack</button>
 <p>Human pancreatic α-amylase · Asp197 forms the covalent intermediate. Glu233 is the acid/base catalyst. Gold carbon marks the sugar chain and green marks fluorine. Drag to rotate and scroll to zoom.</p>
 <p>Trapped fluorinated analogue · X-ray model at 2.00 Å. The dashed line marks a deposited covalent link. Atom names follow the PDB entry. This static structure does not measure a rate.</p>
 <a target="_blank" rel="noopener" href="https://www.rcsb.org/structure/3IJ7">PDB 3IJ7 ↗</a>`;
  const select = panel.querySelector("select");
  function update() {
    const frame = amylaseFrame(select.selectedIndex);
    panel.querySelector("output").textContent =
      frame.title + " · " + frame.distance.toFixed(2) + " Å";
    animate(frame);
  }
  select.onchange = update;
  return update;
}
