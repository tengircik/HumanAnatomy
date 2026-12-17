import shells from "./contacts.json" with { type: "json" };

export function contacts(index, wet = true) {
  const { atoms, dry, ligand } = shells[index];
  const shown = atoms.slice(0, wet ? atoms.length : dry);
  // Keep the same pivot and scale when hiding waters.
  const center = [0, 1, 2].map((d) => {
    const axis = atoms.map((a) => a[0][d]);
    return (Math.min(...axis) + Math.max(...axis)) / 2;
  });
  const all = atoms.map(([v]) => v.map((x, d) => x - center[d]));
  const points = all.slice(0, shown.length);
  const scale = 192 / (0.6 + Math.max(...all.map((p) => Math.hypot(...p))));
  const elements = shown.map((a) => a[1]);
  const bonds = [],
    candidates = new Map();
  const distance = (i, j) =>
    Math.hypot(...points[i].map((v, d) => v - points[j][d]));
  for (let j = 1; j < shown.length; j++) {
    for (let i = 0; i < j; i++) {
      const d = distance(i, j);
      if (i < ligand && j >= ligand) {
        if (d > 3.5) continue;
        const key = atoms[j][2];
        if (candidates.has(key) && candidates.get(key).d <= d) continue;
        candidates.set(key, {
          i,
          j,
          d,
          label:
            key +
            " · " +
            atoms[j][3] +
            " ↔ " +
            atoms[i][2] +
            " " +
            atoms[i][3] +
            " · " +
            d.toFixed(2) +
            " Å",
        });
      } else if (
        j < dry &&
        (j < ligand || atoms[i][2] === atoms[j][2]) &&
        d < ([elements[i], elements[j]].includes("S") ? 1.96 : 1.78)
      )
        bonds.push([i, j]);
    }
  }
  const choices = [...candidates.values()].sort((a, b) => a.d - b.d);
  return {
    scale,
    points,
    elements,
    bonds,
    ligand,
    dry,
    choices,
    water: shown.length - dry,
  };
}

export function contactPanel(viewer, animate) {
  const panel = viewer.querySelector("#contactPanel"),
    select = panel.querySelector("select"),
    wet = panel.querySelector("input");
  let frame, domain;
  function focus() {
    animate({ ...frame, selected: frame.choices[+select.value] });
  }
  function update() {
    const prior = select.selectedOptions[0]?.textContent;
    frame = contacts(domain, wet.checked);
    select.replaceChildren(
      ...frame.choices.map((c, i) => new Option(c.label, i)),
    );
    select.selectedIndex = Math.max(
      0,
      frame.choices.findIndex((c) => c.label === prior),
    );
    panel.querySelector("span").textContent =
      frame.water +
      " water O · " +
      (frame.choices.length - frame.water) +
      " residues";
    focus();
  }
  select.onchange = focus;
  wet.onchange = update;
  return (index, open) => {
    panel.hidden = !open;
    if (open) {
      domain = index;
      update();
    }
  };
}
