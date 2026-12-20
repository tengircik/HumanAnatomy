"""Imposed acylation in a truncated 2PTC trypsin-inhibitor interface."""

from pathlib import Path
from hashlib import sha256
from urllib.request import urlopen
import json
import xtb_cluster
import numpy as np
from rdkit import Chem

root = Path(__file__).resolve().parents[1]

code = "2PTC"
name = "acylation"
path = root / f"release/{code}.pdb"
path.parent.mkdir(exist_ok=True)
data = (
    path.read_bytes()
    if path.exists()
    else urlopen(f"https://files.rcsb.org/download/{code}.pdb", timeout=30).read()
)
if (
    sha256(data).hexdigest()
    != "0b3880b05cfba506159267e7e2f3c851b89ea736e9ce822e0c0102d720e26ee9"
):
    raise ValueError(code + " changed")
if not path.exists():
    path.write_bytes(data)
pos = {}
for line in data.decode("ascii").splitlines():
    if line.startswith(("ATOM  ", "HETATM")) and line[21] in "EI" and line[16] in " A":
        label = (
            line[17:20]
            + " "
            + line[21]
            + " "
            + line[22:26].strip()
            + " "
            + line[12:16].strip()
        )
        pos[label] = np.array([float(line[i : i + 8]) for i in (30, 38, 46)])
labels = [
    res + " " + name
    for res, names in [
        ("HIS E 57", "CB CG ND1 CD2 CE1 NE2"),
        ("ASP E 102", "CB CG OD1 OD2"),
        ("GLN E 192", "C O"),
        ("GLY E 193", "N CA"),
        ("ASP E 194", "C O"),
        ("SER E 195", "N CA CB OG"),
        ("LYS I 15", "C O CA CB N"),
        ("CYS I 14", "C"),
        ("ALA I 16", "N CA CB"),
        ("CYS I 14", "O"),
        ("LYS I 15", "CG CD CE NZ"),
        ("ASP E 189", "CB CG OD1 OD2"),
    ]
    for name in names.split()
]
heavy = len(labels)
mol = Chem.RWMol()
conf = Chem.Conformer(len(labels))
for i, label in enumerate(labels):
    atom = Chem.Atom(label.split()[-1][0])
    if i == 33:
        atom.SetFormalCharge(1)
    if i in (9, 37):
        atom.SetFormalCharge(-1)
    mol.AddAtom(atom)
    conf.SetAtomPosition(i, pos[label])
for i, j in [
    (0, 1),
    (1, 2),
    (2, 4),
    (3, 5),
    (6, 7),
    (7, 9),
    (10, 12),
    (12, 13),
    (14, 16),
    (16, 17),
    (17, 18),
    (18, 19),
    (20, 26),
    (26, 27),
    (27, 28),
    (22, 24),
    (24, 25),
    (23, 30),
    (30, 31),
    (31, 32),
    (32, 33),
    (34, 35),
    (35, 37),
    (20, 22),
    (22, 23),
]:
    mol.AddBond(i, j, Chem.BondType.SINGLE)
for i, j in [(1, 3), (4, 5), (7, 8), (10, 11), (14, 15), (20, 21), (25, 29), (35, 36)]:
    mol.AddBond(i, j, Chem.BondType.DOUBLE)

mol.AddConformer(conf)
Chem.SanitizeMol(mol)
full = Chem.AddHs(mol, addCoords=True)
els = [a.GetSymbol() for a in full.GetAtoms()]
seed = full.GetConformer().GetPositions()
(h,) = [
    a.GetIdx() for a in full.GetAtomWithIdx(19).GetNeighbors() if a.GetSymbol() == "H"
]
direction = seed[5] - seed[19]
seed[h] = seed[19] + 0.97 * direction / np.linalg.norm(direction)
free = np.ones(len(els), dtype=bool)
free[[0, 6, 10, 13, 14, 17, 25, 34]] = False
stiff = np.zeros(len(els))
stiff[:heavy] = 0.055
stiff[[5, 19, 20, 21, 26]] = 0.012
pairs = np.array([[20, 26], [20, 19], [19, h], [5, h], [26, h]])
observed = np.vstack((pairs, [[20, 21], [12, 21], [16, 21]]))
out = root / "release/acylation-scan"


def targets(frame):
    a = min(frame / 12, 1)
    b = max((frame - 12) / 12, 0)
    initial = np.linalg.norm(seed[pairs[:, 0]] - seed[pairs[:, 1]], axis=1)
    intermediate = np.array([1.48, 1.49, 1.92, 1.04, 1.97])
    final = np.array([2.86, 1.39, 2.48, 1.92, 1.02])
    return (1 - a) * initial + (a - b) * intermediate + b * final


def export():
    frames = []
    initial = None
    for i in range(25):
        raw = json.loads((out / f"{i}.json").read_text())
        xyz = np.array(raw["points"])
        graph = {(a, b) for a, b, v in raw["bonds"] if v > 0.5}
        orders = {(a, b): v for a, b, v in raw["bonds"]}
        if initial is None:
            initial = graph
            assert (20, 26) in graph and (19, h) in graph
        if (graph ^ initial) - {tuple(sorted(p)) for p in pairs}:
            raise ValueError("Unexpected covalent change")
        if i == 12:
            assert graph ^ initial == {(19, h), (5, h), (19, 20)}
        if i == 24:
            assert graph ^ initial == {(20, 26), (19, h), (26, h), (19, 20)}
        frames.append(
            dict(
                points=(xyz - seed[20]).round(5).tolist(),
                bonds=raw["bonds"],
                charges=np.round(raw["charges"], 6).tolist(),
                order=[orders.get(tuple(sorted(p))) for p in observed],
                maxGradient=round(raw["maxGradient"], 7),
            )
        )
    # Coordinates for the heavy atom overlay are unrelaxed PDB positions.
    result = dict(
        deposited=[(p - seed[20]).round(5).tolist() for p in seed[:heavy]],
        code=code,
        charge=-1,
        origin=seed[20].tolist(),
        elements=els,
        labels=labels
        + ["Transferred H" if i == h else "Modeled H" for i in range(heavy, len(els))],
        pairs=observed.tolist(),
        frames=frames,
    )
    (root / f"src/{name}Scan.json").write_text(
        json.dumps(result, separators=(",", ":"), allow_nan=False) + "\n", newline="\n"
    )


if __name__ == "__main__":
    out.mkdir(exist_ok=True)
    xyz = seed.copy()
    print(len(els), h, targets(0), flush=True)
    for frame in range(25):
        xtb_cluster.restrain(
            frame, xyz, out, els, -1, seed, free, stiff, pairs, targets(frame)
        )
    export()
