"""Constrained two-Asp model scans. Requires xTB, RDKit and NumPy."""

import json
import os
import subprocess
from pathlib import Path

import numpy as np
from rdkit import Chem

ROOT = Path(__file__).resolve().parents[1]
os.environ.update(OMP_NUM_THREADS="1", OPENBLAS_NUM_THREADS="1")
shells = json.loads((ROOT / "src/contacts.json").read_text())


def unit(v):
    return v / np.linalg.norm(v)


def acetate(shell, residue, target):
    atom = {
        name: np.array(x) for x, _, label, name in shell["atoms"] if label == residue
    }
    oxy = sorted([atom["OD1"], atom["OD2"]], key=lambda x: np.linalg.norm(x - target))
    heavy = [atom["CB"], atom["CG"], oxy[1], oxy[0]]
    mol = Chem.MolFromSmiles("CC(=O)[O-]")
    conf = Chem.Conformer(4)
    for i, p in enumerate(heavy):
        conf.SetAtomPosition(i, p)
    mol.AddConformer(conf)
    return Chem.AddHs(mol, addCoords=True).GetConformer().GetPositions()


def optimize(folder, xyz, elements, pairs, targets):
    # Retain the trial sugar pose outside the anomeric center.
    ctl = "$fix\n atoms: 1,2,8,9,17,18,33,35\n$end\n$constrain\n force constant=1.5\n"
    ctl += "".join(
        f" distance: {i + 1},{j + 1},{d:.6f}\n" for (i, j), d in zip(pairs, targets)
    )
    if len(elements) == 39:
        ctl = ctl.replace("33,35", "21,23")
    else:
        ctl = ctl.replace("33,35", "33,35,25,30")
    # Favor opposite sides of C1 in the two displacement scans.
    ctl += f" angle: {pairs[0][1] + 1},20,{pairs[1][1] + 1},155.0\n"
    (folder / "control").write_text(ctl + "$end\n")
    (folder / "start.xyz").write_text(
        str(len(elements))
        + "\n\n"
        + "".join(
            f"{e} {x} {y} {z}\n" for e, (x, y, z) in zip(elements, xyz, strict=True)
        )
    )

    def run(*args):
        return subprocess.run(
            ["xtb", *args, "--gfn", "2", "--chrg", "-1", "--alpb", "water"],
            cwd=folder,
            check=True,
            capture_output=True,
            text=True,
            encoding="utf8",
            errors="replace",
        ).stdout

    log = run("start.xyz", "--input", "control", "--opt", "loose")
    assert "GEOMETRY OPTIMIZATION CONVERGED" in log, log[-900:]
    coords = np.loadtxt(folder / "xtbopt.xyz", skiprows=2, usecols=(1, 2, 3))
    run("xtbopt.xyz", "--wbo")
    bonds = [
        [int(i) - 1, int(j) - 1, round(b, 4)]
        for i, j, b in np.loadtxt(folder / "wbo")
        if b > 0.04
    ]
    return coords, bonds
