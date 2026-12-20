"""Re-evaluate exported GFN2-xTB structures independently of the distance scan."""

from amylase import data as pdb_bytes
from amylase_scan import calculate, root, els, pairs, seed, free
from pathlib import Path
from tempfile import TemporaryDirectory
import numpy as np
import json
import csv

model = json.loads((root / "src/amylaseScan.json").read_text())
# Compare all frames to every other protein residue. Keep the union of
# neighbors for a stable display. This is a post hoc measurement only.
protein = []
for line in pdb_bytes.decode("ascii").splitlines():
    if (
        not line.startswith("ATOM  ")
        or line[16] not in " A"
        or line[21] != "A"
        or int(line[22:26]) in {197, 233, 300}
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
targets = [*range(13, 25), 46]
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
        if abs(charges.sum() + 2) > 1e-5 or max_error > 0.005 or charge_error > 0.001:
            raise ValueError((index, max_error, charge_error))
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
            protein[k]["residue"] for k in np.where(distances.min(axis=0) <= 4.0)[0]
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
(root / "src/amylaseShell.json").write_text(
    json.dumps(shell, separators=(",", ":")) + "\n", newline="\n"
)
print(len(shell), "atoms in", len(neighbors), "residues")
with (root / "docs/amylase-scan.csv").open("w", newline="") as out:
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(header)
    writer.writerows(rows)
print("Recomputed", len(rows), "frames")
