"""Re-evaluate exported GFN2-xTB structures independently of the distance scan."""

import sys
import xtb_cluster
from pathlib import Path
from tempfile import TemporaryDirectory
import numpy as np
import json
import csv

if sys.argv[1:] in (["--trypsin"], ["--elastase"]):
    from trypsin_scan import (
        data as pdb_bytes,
        root,
        els,
        observed as pairs,
        name,
        code,
        heavy,
        water,
        seed,
        free,
        stiff,
        targets as restraints,
    )

    charge, excluded, targets = -1, set(), [*range(20, heavy), water]

    def calculate(folder, xyz):
        return xtb_cluster.calculate(folder, xyz, els, charge)
elif sys.argv[1:] in (["--acylation"], ["--deacylation"]):
    if sys.argv[1] == "--deacylation":
        import deacylation_scan as stage
    else:
        import acylation_scan as stage

    pdb_bytes, root, els, pairs = stage.data, stage.root, stage.els, stage.observed
    name, code, heavy = stage.name, stage.code, stage.heavy
    seed, free, stiff, restraints = stage.seed, stage.free, stage.stiff, stage.targets
    # Do not compare Asp189 against the covalently adjacent enzyme backbone.
    charge, excluded = -1, set()
    targets = list(range(20, heavy - 4))
    if name == "deacylation":
        targets.append(stage.water)
    water = None  # No experimental water positions in either model

    def calculate(folder, xyz):
        return xtb_cluster.calculate(folder, xyz, els, charge)
elif not sys.argv[1:]:
    from amylase import data as pdb_bytes
    from amylase_scan import calculate, root, els, pairs, seed, free

    name, charge, excluded, targets = (
        "amylase",
        -2,
        {197, 233, 300},
        [*range(13, 25), 46],
    )
else:
    raise SystemExit(
        "Usage: python tools/amylase_audit.py [--trypsin | --elastase | --acylation | --deacylation]"
    )

model = json.loads((root / f"src/{name}Scan.json").read_text())
assert (
    len(model["frames"]) == 25
    and model["charge"] == charge
    and model["pairs"] == pairs.tolist()
)
if name != "amylase":
    # Resolve each displayed reference atom directly from the pinned record.
    observed = {
        f"{line[17:20]} {line[21]} {int(line[22:26])} {line[12:16].strip()}": [
            float(line[i : i + 8]) for i in (30, 38, 46)
        ]
        for line in pdb_bytes.decode("ascii").splitlines()
        if line.startswith(("ATOM  ", "HETATM")) and line[16] in " A"
    }
    labels = model["labels"][:heavy]
    if water is not None:
        labels.append(model["labels"][water])
    if len(set(labels)) != heavy + int(water is not None) or model["code"] != code:
        raise ValueError("Unexpected reference mapping")
    np.testing.assert_allclose(
        np.asarray(model["deposited"]) + model["origin"],
        [observed[label] for label in labels],
        rtol=0,
        atol=1e-6,
    )
# Compare all frames to the remaining protein atoms. Keep the union of
# neighbors for a stable display. This is a post hoc measurement only.
protein = []
for line in pdb_bytes.decode("ascii").splitlines():
    if (
        not line.startswith("ATOM  ")
        or line[16] not in " A"
        or line[21]
        != {"elastase": "B", "acylation": "E", "deacylation": "E"}.get(name, "A")
        or (name == "amylase" and int(line[22:26]) in excluded)
        or (
            name != "amylase"
            and line[17:20]
            + " "
            + line[21]
            + " "
            + line[22:26].strip()
            + " "
            + line[12:16].strip()
            in model["labels"]
        )
    ):
        continue
    element = line[76:78].strip()
    if element == "H":
        continue
    protein.append(
        dict(
            point=np.round(
                np.array([float(line[i : i + 8]) for i in (30, 38, 46)])
                - model["origin"],
                5,
            ).tolist(),
            element=element,
            residue=line[17:20] + " " + line[22:26].strip(),
            name=line[12:16].strip(),
        )
    )
positions = np.array([a["point"] for a in protein])
neighbors = set()
rows = []
rng = np.random.default_rng(735)
for index, frame in enumerate(model["frames"]):
    xyz = np.array(frame["points"]) + model["origin"]
    if (
        not np.allclose(xyz[~free], seed[~free], atol=1e-5, rtol=0)
        or model["elements"] != els
    ):
        raise ValueError("Source mismatch")
    with TemporaryDirectory() as tmp:
        folder = Path(tmp)
        _, gradient = calculate(folder, xyz)
        wbo = {(int(a) - 1, int(b) - 1): o for a, b, o in np.loadtxt(folder / "wbo")}
        charges = np.loadtxt(folder / "charges")
        max_error = max(
            abs(wbo.get((a, b), 0) - order) for a, b, order in frame["bonds"]
        )
        charge_error = np.max(np.abs(charges - frame["charges"]))
        if (
            abs(charges.sum() - charge) > 1e-5
            or max_error > 0.005
            or charge_error > 0.001
        ):
            raise ValueError((index, max_error, charge_error))
        if name != "amylase":
            residual = gradient + (xyz - seed) * stiff[:, None]
            for (a, b), target in zip(pairs[:5], restraints(index), strict=True):
                v = xyz[a] - xyz[b]
                force = 2.8 * (1 - target / np.linalg.norm(v)) * v
                residual[a] += force
                residual[b] -= force
            if (
                np.max(np.abs(residual[free])) > 0.002
                or not np.isfinite(residual).all()
            ):
                raise ValueError("Restrained gradient failed")
            for (a, b), value in zip(pairs, frame["order"], strict=True):
                measured = wbo.get(tuple(sorted((a, b))), 0)
                if abs(measured - (value or 0)) > 0.005:
                    raise ValueError("Readout mismatch")
        check = ""
        if index in [0, 12, 24]:
            direction = rng.standard_normal(xyz.shape)
            direction[~free] = 0
            direction /= np.linalg.norm(direction)
            h = 1e-4
            plus = calculate(folder, xyz + h * direction)[0]
            minus = calculate(folder, xyz - h * direction)[0]
            check = abs((plus - minus) / (2 * h) - np.sum(direction * gradient))
            if check > 1e-5:
                raise ValueError((index, check))
        data = [
            index,
            frame["maxGradient"],
            f"{max_error:.8f}",
            f"{charge_error:.8f}",
            check,
        ]
        for (i, j), order in zip(pairs, frame["order"], strict=True):
            data.extend([f"{np.linalg.norm(xyz[i] - xyz[j]):.5f}", order])
        distances = np.linalg.norm(
            np.array(frame["points"])[targets, None, :] - positions, axis=2
        )
        i, j = np.unravel_index(distances.argmin(), distances.shape)
        neighbors.update(
            protein[k]["residue"]
            for k in np.where(
                distances.min(axis=0) <= (6.0 if name != "amylase" else 4.0)
            )[0]
        )
        data.extend(
            [
                targets[i] + 1,
                protein[j]["residue"],
                protein[j]["name"],
                f"{distances[i, j]:.6f}",
            ]
        )
        rows.append(data)
header = [
    "Frame",
    "Max restrained gradient Eh per angstrom",
    "Max absolute WBO difference",
    "Max partial charge difference e",
    "Electronic directional derivative error Eh per angstrom",
]
for i, j in pairs:
    label = f"{els[i]}{i + 1}-{els[j]}{j + 1}"
    header.extend([label + " angstrom", label + " WBO"])
header.extend(
    [
        "Nearest cluster atom",
        "Nearest external residue",
        "External atom",
        "Distance angstrom",
    ]
)
shell = [a for a in protein if a["residue"] in neighbors]
(root / f"src/{name}Shell.json").write_text(
    json.dumps(shell, separators=(",", ":")) + "\n", newline="\n"
)
print(len(shell), "atoms in", len(neighbors), "residues")
with (root / f"docs/{name}-scan.csv").open("w", newline="") as out:
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(header)
    writer.writerows(rows)
print("Recomputed", len(rows), "frames")
