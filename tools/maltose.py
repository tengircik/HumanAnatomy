"""Build a trial maltose pose and four restrained catalytic-pair scans."""

import json
import tempfile
from pathlib import Path

import numpy as np
from active_sites import ROOT, acetate, optimize, shells, unit
from rdkit import Chem
from rdkit.Chem import AllChem
from scipy.spatial.transform import Rotation
from scipy.optimize import least_squares
from scipy.spatial.distance import cdist

SMILES = "OC[C@H]1O[C@H](O[C@H]2[C@H](O)[C@@H](O)[C@@H](O)O[C@@H]2CO)[C@H](O)[C@@H](O)[C@@H]1O"


def pose(shell, residues):
    cgs = [
        next(np.array(p) for p, _, r, a in shell["atoms"] if r == label and a == "CG")
        for label in residues
    ]
    nu = acetate(shell, residues[0], cgs[1])
    acid = acetate(shell, residues[1], cgs[0])
    fixed = np.vstack((nu, acid))
    mol = Chem.AddHs(Chem.MolFromSmiles(SMILES))
    assert AllChem.EmbedMolecule(mol, randomSeed=731) == 0
    AllChem.MMFFOptimizeMolecule(mol)
    xyz = mol.GetConformer().GetPositions()
    elements = [a.GetSymbol() for a in mol.GetAtoms()]
    assert elements[4:7] == ["C", "O", "C"]
    axis = unit(acid[3] - nu[3])
    side = unit(np.cross(axis, nu[1] - nu[3]))
    surroundings = np.array([
        p for p, e, r, name in shell["atoms"][shell["ligand"]:shell["dry"]]
        if r not in residues and e != "H"
    ])
    heavy = xyz[:mol.GetNumHeavyAtoms()]
    environment = np.vstack([surroundings, fixed[[0, 1, 2, 3, 7, 8, 9, 10]]])
    candidates = []
    # Search rigid orientations. Prefer a near-inline attack, leave room for proton transfer.
    for theta in np.arange(0, 2 * np.pi, np.pi / 10):
        normal = Rotation.from_rotvec(theta * axis).apply(side)
        pos = nu[3] + 2.72 * axis + 1.0 * normal
        d = unit(0.92 * axis - 0.39 * normal)
        turn = Rotation.align_vectors(d, unit(xyz[5] - xyz[4]))[0]
        for phi in np.arange(0, 2 * np.pi, np.pi / 12):
            trial = Rotation.from_rotvec(phi * d).apply(turn.apply(xyz - xyz[4])) + pos
            cost = np.maximum(0, 2.85 - cdist(environment, trial[:len(heavy)]))
            candidates.append(((cost**2).sum(), trial))

    ring = [i for i in range(len(xyz)) if 6 <= i <= 16 or
            (elements[i] == "H" and 6 <= mol.GetAtomWithIdx(i).GetNeighbors()[0].GetIdx() <= 16)]

    def refine(start):
        def move(x):
            pose = start.copy()
            for a, b, angle in [(4, 5, x[6]), (5, 6, x[7])]:
                twist = Rotation.from_rotvec(unit(pose[b] - pose[a]) * angle)
                pose[ring] = twist.apply(pose[ring] - pose[a]) + pose[a]
            return Rotation.from_rotvec(x[:3]).apply(pose - pose[4]) + pose[4] + x[3:6]

        def penalties(x):
            pos = move(x)[:len(heavy)]
            nu_axis = unit(pos[4] - nu[3])
            leaving = unit(pos[5] - pos[4])
            return np.r_[
                np.maximum(0, 2.95 - cdist(environment, pos)).flatten(),
                np.maximum(0, 2.75 - cdist(pos[:4], pos[7:17])).flatten(),
                np.maximum(0, 2.75 - cdist(pos[17:], pos[7:17])).flatten(),
                3 * (np.linalg.norm(pos[4] - nu[3]) - 2.78),
                3 * (np.linalg.norm(pos[5] - acid[3]) - 2.9),
                3 * (np.dot(nu_axis, leaving) - np.cos(np.deg2rad(25))),
            ]

        fit = least_squares(penalties, np.zeros(8), max_nfev=80)
        return fit.cost, move(fit.x)

    ranked = sorted(candidates, key=lambda item: item[0])
    score, trial = min((refine(t) for _, t in ranked[:160:5]), key=lambda item: item[0])
    print("pose", score, flush=True)
    proton = acid[3] + unit(trial[5] - acid[3])
    frag = Chem.RWMol(mol)
    frag.RemoveBond(4, 5)
    retained = next(ids for ids in Chem.GetMolFrags(frag) if 4 in ids)
    return (
        np.vstack([fixed, proton, trial]),
        list("CCOOHHH" * 2 + "H") + elements,
        retained,
    )


def scan(shell, residues):
    xyz, elements, retained = pose(shell, residues)
    center = (xyz[3] + xyz[10]) / 2
    anchor = xyz[[0, 1, 7, 8]].copy()
    result = []
    for step in (1, 2):
        if step == 1:
            pairs = [[19, 20], [19, 3], [10, 14], [20, 14]]
        else:
            keep = list(range(15)) + [15 + i for i in retained]
            w = len(keep)
            xyz = np.vstack(
                [xyz[keep], xyz[20], xyz[20] + unit(xyz[21] - xyz[20]) * 0.97]
            )
            elements = [elements[i] for i in keep] + ["O", "H"]
            pairs = [[19, 3], [19, w], [w, 14], [10, 14]]
        frames = []
        with tempfile.TemporaryDirectory() as tmp:
            for t in np.linspace(0, 1, 25):
                xyz, bonds = optimize(
                    Path(tmp),
                    xyz,
                    elements,
                    pairs,
                    [
                        1.43 + 1.35 * t,
                        2.78 - 1.35 * t,
                        0.98 + 1.14 * t,
                        2.12 - 1.14 * t,
                    ],
                )
                assert np.max(abs(xyz[[0, 1, 7, 8]] - anchor)) < 0.001
                order = [
                    next((b for i, j, b in bonds if {i, j} == set(pair)), 0)
                    for pair in pairs
                ]
                frames.append(
                    {
                        "points": (xyz - center).round(4).tolist(),
                        "bonds": bonds,
                        "order": order,
                    }
                )
                print(
                    shell["code"],
                    step,
                    round(t, 2),
                    list(map(float, order)),
                    flush=True,
                )
        links = lambda f: {(i, j) for i, j, v in f["bonds"] if v > 0.5}
        diff = links(frames[0]) ^ links(frames[-1])
        assert diff == {tuple(sorted(pair)) for pair in pairs}, diff
        neighbors = [18, 32, 42] if step == 1 else [18, 20, 30]
        for frame, expected in zip(
            [frames[0], frames[-1]], ([1, -1] if step == 1 else [-1, 1])
        ):
            points = np.array(frame["points"])
            assert expected * np.linalg.det(points[neighbors] - points[19]) > 1
        result.append(
            {
                "code": shell["code"],
                "residues": residues,
                "step": step,
                "elements": elements,
                "pairs": pairs,
                "frames": frames,
            }
        )
    return result


if __name__ == "__main__":
    data = scan(shells[0], ["ASP A 443", "ASP A 542"]) + scan(
        shells[1], ["ASP B 472", "ASP B 571"]
    )
    (ROOT / "release").mkdir(exist_ok=True)
    (ROOT / "release/seed-sites.json").write_bytes(
        (json.dumps(data, separators=(",", ":")) + "\n").encode()
    )
