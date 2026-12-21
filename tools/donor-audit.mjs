// Report backbone donor geometry without thresholding a hydrogen bond.
import { readFileSync, writeFileSync } from "node:fs";
import { Vector3 } from "three";
import { fileURLToPath } from "node:url";

export function donorAudit() {
  const rows = [
    [
      "Structure",
      "Frame",
      "Donor",
      "H atom (1-based)",
      "N to O angstrom",
      "H to O angstrom",
      "N-H-O degrees",
      "Acyl oxygen charge e",
      "Carbonyl WBO",
      "Scan",
    ],
  ];
  for (const name of ["acylation", "deacylation", "trypsin", "elastase"]) {
    const model = JSON.parse(
      readFileSync(new URL("../src/" + name + "Scan.json", import.meta.url)),
    );
    const oxygen = 21;
    for (const n of [12, 16]) {
      const donor = model.labels[n];
      const hydrogen = (frame) => {
        const candidates = frame.bonds
          .filter(([a, b, v]) => (a === n || b === n) && v > 0.5)
          .map(([a, b]) => (a === n ? b : a))
          .filter((i) => model.elements[i] === "H");
        if (candidates.length !== 1) throw Error("Ambiguous backbone hydrogen");
        return candidates[0];
      };
      const h = hydrogen(model.frames[0]);
      for (const [frame, f] of model.frames.entries()) {
        if (hydrogen(f) !== h) throw Error("Donor hydrogen changed");
        const [N, H, O] = [n, h, oxygen].map(
          (i) => new Vector3(...f.points[i]),
        );
        const angle =
          (N.clone().sub(H).angleTo(O.clone().sub(H)) * 180) / Math.PI;
        const wbo = f.bonds.find(([a, b]) => a === 20 && b === oxygen)?.[2];
        if (!wbo || !Number.isFinite(angle))
          throw Error("Missing carbonyl geometry");
        rows.push([
          model.code,
          frame,
          donor,
          h + 1,
          N.distanceTo(O).toFixed(5),
          H.distanceTo(O).toFixed(5),
          angle.toFixed(3),
          f.charges[oxygen],
          wbo,
          name,
        ]);
      }
    }
  }
  return rows.map((row) => row.join(",")).join("\n") + "\n";
}
if (process.argv[1] === fileURLToPath(import.meta.url))
  writeFileSync(
    new URL("../docs/donor-geometry.csv", import.meta.url),
    donorAudit(),
  );
