import shells from "./contacts.json" with { type: "json" };

// Return the closest non-hydrogen pair across the modeled reactants and
// the retained protein shell. CB of the first Asp is fixed in both scans.
export function frozenShell(model, frame) {
  const shell = shells.find((s) => s.code === model.code);
  const anchor = shell.atoms.find(
    (a) => a[2] === model.residues[0] && a[3] === "CB",
  )[0];
  const offset = anchor.map((x, k) => x - frame.points[0][k]);
  const points = [];
  for (const [p, element, residue, name] of shell.atoms.slice(
    shell.ligand,
    shell.dry,
  )) {
    if (model.residues.includes(residue) || element === "H") continue;
    const point = p.map((x, k) => x - offset[k]);
    points.push({ point, element, residue, name });
  }
  return points;
}

export function pocketCheck(model, frame, shell = frozenShell(model, frame)) {
  let nearest = { distance: Infinity };
  for (const { point, element, residue, name } of shell) {
    for (let i = 15; i < frame.points.length; i++) {
      if (model.elements[i] === "H") continue;
      const distance = Math.hypot(
        ...point.map((x, k) => x - frame.points[i][k]),
      );
      if (distance < nearest.distance)
        nearest = { distance, i, point, element, residue, name };
    }
  }
  return nearest;
}
