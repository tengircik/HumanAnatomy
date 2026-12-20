"""Restrained water attack on a truncated 3IJ7 analogue. No kinetic interpretation."""

import os

os.environ.update(OMP_NUM_THREADS="1", OPENBLAS_NUM_THREADS="1", MKL_NUM_THREADS="1")
from pathlib import Path
import xtb_cluster
import json
import numpy as np
from rdkit import Chem

root = Path(__file__).resolve().parents[1]
model = json.loads((root / "src/amylase.json").read_text())
atoms = model["atoms"]
# Three capped side chains and a terminal B9D with a hydroxyl cap at O2.
# Link the selectors to deposited atom names to catch changes in export order.
indices = [4, 5, 6, 7, 12, 13, 14, 15, 16, 21, 22, 23, 24, *range(25, 37)]
labels = [atoms[i][2] + " " + atoms[i][3] for i in indices]
assert [labels[i] for i in [2, 8, 12, 14, 21]] == [
    "ASP A 197 OD1",
    "GLU A 233 OE2",
    "ASP A 300 OD2",
    "B9D B 1 C5",
    "B9D B 1 O2",
]
mol = Chem.RWMol()
for i in indices:
    a = Chem.Atom(atoms[i][1])
    if i in [16, 24]:
        a.SetFormalCharge(-1)
    mol.AddAtom(a)
for a, b in model["bonds"]:
    if a in indices and b in indices:
        mol.AddBond(
            indices.index(a),
            indices.index(b),
            Chem.BondType.DOUBLE if b in [7, 15, 23] else Chem.BondType.SINGLE,
        )
conf = Chem.Conformer(len(indices))
for j, i in enumerate(indices):
    conf.SetAtomPosition(j, atoms[i][0])
mol.AddConformer(conf)
Chem.SanitizeMol(mol)
full = Chem.AddHs(mol, addCoords=True)
els = [a.GetSymbol() for a in full.GetAtoms()] + ["O", "H", "H"]
x = full.GetConformer().GetPositions()
# Deposited HOH A 735 oxygen, serial 4238. Orientation is modeled.
w = np.array([8.394, 17.707, 43.390])


def unit(v):
    return v / np.linalg.norm(v)


d = unit(x[8] - w)
side = unit(np.cross(d, x[14] - w))
x = np.vstack((x, w, w + 0.96 * d, w + 0.96 * (-0.25 * d + 0.968 * side)))
N = len(x)
pairs = np.array([[14, 2], [14, N - 3], [N - 3, N - 2], [8, N - 2]])
free = np.ones(N, dtype=bool)
free[[0, 4, 5, 9]] = False
seed = x.copy()
stiff = np.zeros(N)
stiff[:25] = 0.035
stiff[[2, 8, 14]] = 0
stiff[21] = 0.11


def calculate(folder, x):
    return xtb_cluster.calculate(folder, x, els, -2)


def scan(frame, x, out):
    t = frame / 24
    targets = [1.43 + 1.45 * t, 3.05 - 1.62 * t, 0.98 + 1.02 * t, 1.83 - 0.85 * t]
    xtb_cluster.restrain(frame, x, out, els, -2, seed, free, stiff, pairs, targets)


def export(out):
    frames = []
    initial = None

    def graph(frame):
        return {(a, b) for a, b, order in frame["bonds"] if order > 0.5}

    center = seed[14]
    signs = None
    expected = {(2, 14), (14, 46), (46, 47), (8, 47)}
    for frame in range(25):
        entry = json.loads((out / f"{frame}.json").read_text())
        xyz = np.array(entry["points"])
        if (
            not np.isfinite(xyz).all()
            or xyz.shape != (49, 3)
            or not np.allclose(xyz[~free], seed[~free], rtol=0, atol=1e-8)
        ):
            raise ValueError("Cluster size or anchor mismatch")
        if entry["maxGradient"] >= 0.002 or abs(sum(entry["charges"]) + 2) > 1e-5:
            raise ValueError("Gradient or charge mismatch")
        if initial is None:
            initial = graph(entry)
        if (graph(entry) ^ initial) - expected:
            raise ValueError("Unexpected bond change")
        handed = [
            int(np.sign(np.linalg.det(xyz[ids] - xyz[i])))
            for i, ids in [
                (16, [14, 17, 18]),
                (18, [16, 19, 20]),
                (20, [18, 21, 22]),
                (22, [13, 15, 20]),
            ]
        ]
        if signs is None:
            signs = handed
        if handed != signs or 0 in handed:
            raise ValueError("Spectator inversion")
        frames.append(
            dict(
                points=(xyz - center).round(5).tolist(),
                bonds=entry["bonds"],
                charges=np.round(entry["charges"], 6).tolist(),
                order=[value or None for value in entry["order"]],
                maxGradient=round(entry["maxGradient"], 7),
            )
        )
    if graph(frames[-1]) ^ initial != expected:
        raise ValueError("Wrong product connectivity")
    result = dict(
        code="3IJ7",
        charge=-2,
        origin=center.tolist(),
        elements=els,
        labels=labels,
        pairs=pairs.tolist(),
        frames=frames,
    )
    (root / "src/amylaseScan.json").write_text(
        json.dumps(result, separators=(",", ":"), allow_nan=False) + "\n", newline="\n"
    )


if __name__ == "__main__":
    out = root / "release/amy-scan"
    out.mkdir(exist_ok=True, parents=True)
    print(N, els, flush=True)
    for k in range(25):
        scan(k, x, out)
    export(out)
