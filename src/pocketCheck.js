import deacylationShell from "./deacylationShell.json" with { type: "json" };
import acylationShell from "./acylationShell.json" with { type: "json" };
import elastaseShell from "./elastaseShell.json" with { type: "json" };
import trypsinShell from "./trypsinShell.json" with { type: "json" };
import amylaseShell from "./amylaseShell.json" with { type: "json" };
import shells from "./contacts.json" with { type: "json" };

// Return the closest non-hydrogen pair across the modeled reactants and
// the retained protein shell. CB of the first Asp is fixed in both scans.
export function frozenShell(model, frame) {
  if (model.code === "2PTC")
    return model.parentIndices ? deacylationShell : acylationShell;
  if (model.code === "1QIX") return elastaseShell;
  if (model.code === "3VPK") return trypsinShell;
  if (model.code === "3IJ7") return amylaseShell;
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
  const first = ["3VPK", "1QIX", "2PTC"].includes(model.code)
    ? 20
    : model.code === "3IJ7"
      ? 13
      : 15;
  const end =
    model.code === "2PTC" && !model.parentIndices ? 34 : frame.points.length;
  for (const { point, element, residue, name } of shell) {
    for (let i = first; i < end; i++) {
      if (
        model.elements[i] === "H" ||
        (model.parentIndices && i >= 31 && i < 35)
      )
        continue;
      const distance = Math.hypot(
        ...point.map((x, k) => x - frame.points[i][k]),
      );
      if (distance < nearest.distance)
        nearest = { distance, i, point, element, residue, name };
    }
  }
  return nearest;
}
