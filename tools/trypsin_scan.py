"""Two restrained stages of water attack on 3VPK or 1QIX acyl ester clusters."""

from pathlib import Path
from hashlib import sha256
from urllib.request import urlopen
import json
import sys
import xtb_cluster
import numpy as np
from rdkit import Chem

root = Path(__file__).resolve().parents[1]
elastase = sys.argv[1:] == ["--elastase"]
if sys.argv[1:] not in ([], ["--trypsin"], ["--elastase"]):
    raise SystemExit("Usage: python tools/trypsin_scan.py [--elastase]")
name = "elastase" if elastase else "trypsin"
code = "1QIX" if elastase else "3VPK"
path = root / f"release/{code}.pdb"
path.parent.mkdir(exist_ok=True)
data = (
    path.read_bytes()
    if path.exists()
    else urlopen(f"https://files.rcsb.org/download/{code}.pdb", timeout=30).read()
)
if sha256(data).hexdigest() != (
    "6fd23e1afd50e3e9198c0386cbcc0e5ca1c18239bb898c376ee397176fa3cc87"
    if elastase
    else "5292daba57bd6f9860ad5bbc021b83e280b002b5cb0c431387c1ced93cd60909"
):
    raise ValueError(code + " changed")
if not path.exists():
    path.write_bytes(data)
pos = {}
for line in data.decode("ascii").splitlines():
    if (
        line.startswith(("ATOM  ", "HETATM"))
        and line[21] in ("AB" if elastase else "A")
        and line[16] in " A"
    ):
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
        ("HIS A 57", "CB CG ND1 CD2 CE1 NE2"),
        ("ASP A 102", "CB CG OD1 OD2"),
        ("GLN A 192", "C O"),
        ("GLY A 193", "N CA"),
        ("ASP A 194", "C O"),
        ("SER A 195", "N CA CB OG"),
        ("GHS A 300", "C10 O11 C9 C8"),
    ]
    for name in names.split()
]
if elastase:
    labels = (
        [s.replace(" A ", " B ") for s in labels[:20]]
        + ["ILE A 7 " + atom for atom in "C O CA CB CG1 CG2 CD1 N".split()]
        + ["PRO A 6 " + atom for atom in "C O CA".split()]
    )
heavy = len(labels)
mol = Chem.RWMol()
conf = Chem.Conformer(len(labels))
for i, label in enumerate(labels):
    atom = Chem.Atom(label.split()[-1][0])
    if i == 9:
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
    (19, 20),
    (20, 22),
    (22, 23),
]:
    mol.AddBond(i, j, Chem.BondType.SINGLE)
for i, j in [(1, 3), (4, 5), (7, 8), (10, 11), (14, 15), (20, 21)]:
    mol.AddBond(i, j, Chem.BondType.DOUBLE)
if elastase:
    for i, j in [(23, 24), (23, 25), (24, 26), (22, 27), (27, 28), (28, 30)]:
        mol.AddBond(i, j, Chem.BondType.SINGLE)
    mol.AddBond(28, 29, Chem.BondType.DOUBLE)
mol.AddConformer(conf)
Chem.SanitizeMol(mol)
full = Chem.AddHs(mol, addCoords=True)
els = [a.GetSymbol() for a in full.GetAtoms()] + ["O", "H", "H"]
x = full.GetConformer().GetPositions()
water_label = "HOH B 2019 O" if elastase else "HOH A 507 O"
w = pos[water_label]


def unit(v):
    return v / np.linalg.norm(v)


d = unit(x[5] - w)
side = unit(np.cross(d, x[20] - w))
water = len(x)
h = water + 1
seed = np.vstack((x, w, w + 0.96 * d, w + 0.96 * (-0.25 * d + 0.968 * side)))
free = np.ones(len(els), dtype=bool)
free[[0, 6, 10, 13, 14, 17]] = False
stiff = np.zeros(len(els))
if elastase:
    free[30] = False
stiff[:heavy] = 0.055
stiff[[5, 19, 20, 21]] = 0.012
pairs = np.array([[19, 20], [20, water], [water, h], [5, h], [19, h]])
out = root / f"release/{name}-scan"


def targets(frame):
    a = min(frame / 12, 1)
    b = max((frame - 12) / 12, 0)
    return [
        (1.42 + 0.13 * a if elastase else 1.44 + 0.11 * a) + 1.35 * b,
        (3.05 - 1.57 * a if elastase else 3.02 - 1.54 * a) - 0.10 * b,
        0.97 + 1.0 * a + 0.45 * b,
        (2.05 - 1.01 * a if elastase else 1.98 - 0.94 * a) + 0.81 * b,
        np.linalg.norm(seed[h] - seed[19]) * (1 - a) + 2.02 * a - 1.04 * b,
    ]


# Carbonyl and two oxyanion-hole donor distances are monitored, never forced.
observed = np.vstack((pairs, [[20, 21], [12, 21], [16, 21]]))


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
            assert (19, 20) in graph and (water, h) in graph
        if (graph ^ initial) - {tuple(sorted(p)) for p in pairs}:
            raise ValueError("Unexpected covalent change")
        if i == 12:
            assert graph ^ initial == {(water, h), (5, h), (20, water)}
        if i == 24:
            assert graph ^ initial == {(19, 20), (water, h), (19, h), (20, water)}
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
        deposited=[
            (p - seed[20]).round(5).tolist() for p in [*seed[:heavy], seed[water]]
        ],
        code=code,
        charge=-1,
        origin=seed[20].tolist(),
        elements=els,
        labels=labels
        + ["Modeled H"] * (water - len(labels))
        + [water_label, "Transferred H", "Water H"],
        pairs=observed.tolist(),
        frames=frames,
    )
    (root / f"src/{name}Scan.json").write_text(
        json.dumps(result, separators=(",", ":"), allow_nan=False) + "\n", newline="\n"
    )


if __name__ == "__main__":
    out.mkdir(exist_ok=True)
    xyz = seed.copy()
    print(len(els), els, targets(0), flush=True)
    for frame in range(25):
        xtb_cluster.restrain(
            frame, xyz, out, els, -1, seed, free, stiff, pairs, targets(frame)
        )
    export()
