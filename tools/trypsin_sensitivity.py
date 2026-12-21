"""Leave out each local backbone residue and independently check the full transform."""

import csv
import json
from pathlib import Path
import numpy as np
from rdkit.Numerics import rdAlignment

root = Path(__file__).resolve().parents[1]


def load(file):
    return json.loads((root / "src" / file).read_text())


def coordinates(code):
    atoms = {}
    for line in (root / "release" / (code + ".pdb")).read_text().splitlines():
        if (
            line[:6].strip() not in ("ATOM", "HETATM")
            or line[16] not in (" ", "A")
            or line[26] != " "
        ):
            continue
        key = (line[21], int(line[22:26]), line[12:16].strip())
        atoms[key] = np.array([float(line[k : k + 8]) for k in range(30, 54, 8)])
    return atoms


def rmsd(a, b):
    return np.sqrt(np.sum((a - b) ** 2) / len(a))


model = load("deacylationScan.json")
base = coordinates("2PTC")
anchors = [(n, k) for n in (57, 102, 189, 192, 193, 194, 195) for k in ("N", "CA", "C")]
ref = np.array([base["E", n, k] for n, k in anchors]) - model["origin"]
records = []
for code, entry in load("trypsinReferences.json").items():
    chain, frame = ("X", 0) if code == "2AGE" else ("E", 24)
    raw = coordinates(code)
    moving = np.array([raw[chain, n, k] for n, k in anchors])
    for omit in [None, 57, 102, 189, 192, 193, 194, 195]:
        fit = np.array([n != omit for n, k in anchors])
        _, matrix = rdAlignment.GetAlignmentTransform(
            ref[fit], moving[fit], reflect=False, maxIterations=100
        )

        def transform(points):
            return points @ matrix[:3, :3].T + matrix[:3, 3]

        if not np.isclose(np.linalg.det(matrix[:3, :3]), 1):
            raise ValueError("Improper rotation")
        aligned = transform(moving)
        training = rmsd(ref[fit], aligned[fit])
        if omit is None and abs(training - entry["rms"]) > 1e-5:
            raise ValueError("Backbone RMSD mismatch")
        held_out = rmsd(ref[~fit], aligned[~fit]) if omit else None
        for site in entry["points"]:
            c, num, atom = site["label"].split()
            p = transform(raw[c, int(num), atom])
            if omit is None:
                np.testing.assert_allclose(p, site["point"], rtol=0, atol=1e-5)
            i = site["index"]
            distance = np.linalg.norm(p - model["frames"][frame]["points"][i])
            records.append(
                [
                    code,
                    frame,
                    omit or "None",
                    len(ref[fit]),
                    round(training, 6),
                    round(held_out, 6) if omit else "",
                    site["label"],
                    model["elements"][i] + str(i + 1),
                    round(distance, 6),
                ]
            )
with (root / "docs/trypsin-sensitivity.csv").open("w", newline="") as output:
    writer = csv.writer(output, lineterminator="\n")
    writer.writerow(
        [
            "Reference",
            "Deacylation frame",
            "Omitted residue",
            "Fit atoms",
            "Fit RMSD A",
            "Held-out RMSD A",
            "Reference atom",
            "Model atom",
            "Separation A",
        ]
    )
    writer.writerows(records)
for code, atom in (("2AGE", "O73"), ("3FP7", "C21")):
    values = [
        r[-1] for r in records if r[0] == code and r[-2] == atom and r[2] != "None"
    ]
    print(code, atom, min(values), max(values))
