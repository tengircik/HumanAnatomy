"""Evaluate isolated scan geometries with the external restraints switched off."""

from pathlib import Path
from tempfile import TemporaryDirectory
import csv
import json
from xtb_cluster import calculate
import numpy as np

src = Path(__file__).resolve().parents[1] / "src"
kj = 2625.49964


def evaluate(name, folder):
    model = json.loads((src / (name + "Scan.json")).read_text())
    elements = model["elements"]
    proton = model["pairs"][2][1]
    assert elements[proton] == "H"
    rows = []
    for i, frame in enumerate(model["frames"]):
        points = np.array(frame["points"])

        def sample(x):
            return calculate(folder, x, elements, model["charge"])

        e, g = sample(points)
        if not rows:
            start = e
        force = -g[proton] * kj
        row = dict(delta=round((e - start) * kj, 3), force=np.round(force, 3).tolist())
        if i in (0, 12, 24):
            # Check each component against the displaced single-point energies.
            check = []
            step = 0.001
            for axis in range(3):
                shift = np.zeros_like(points)
                shift[proton, axis] = step
                check.append(
                    (sample(points - shift)[0] - sample(points + shift)[0])
                    * kj
                    / (2 * step)
                )
            row["difference"] = np.round(check, 3).tolist()
            print(name, i, row, flush=True)
        rows.append(row)
    return dict(proton=proton, rows=rows)


if __name__ == "__main__":
    with TemporaryDirectory() as tmp:
        data = {
            name: evaluate(name, Path(tmp))
            for name in (
                "acylation",
                "deacylation",
                "trypsin",
                "elastase",
                "amylase",
                "humanAcylation",
                "humanDeacylation",
                "humanAcylationWall",
                "humanDeacylationWall",
            )
        }
    (src / "scanForces.json").write_text(
        json.dumps(data, separators=(",", ":"), allow_nan=False) + "\n", newline="\n"
    )

    with (src.parent / "docs/scan-forces.csv").open("w", newline="") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(
            ["Stage", "Frame", "Hydrogen ID (1-based)", "Delta E (kJ/mol)"]
            + [
                f"{method} {axis} (kJ/mol/A)"
                for method in ("Force", "Finite difference")
                for axis in "xyz"
            ]
        )
        for name, scan in data.items():
            for i, row in enumerate(scan["rows"]):
                writer.writerow(
                    [
                        name,
                        i,
                        scan["proton"] + 1,
                        row["delta"],
                        *row["force"],
                        *row.get("difference", [""] * 3),
                    ]
                )
