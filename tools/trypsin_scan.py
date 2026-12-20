"""Two restrained stages of water attack on a truncated 3VPK acyl ester."""

from pathlib import Path
from hashlib import sha256
from urllib.request import urlopen
import json
import xtb_cluster
import numpy as np
from rdkit import Chem

root = Path(__file__).resolve().parents[1]
path = root / "release/3VPK.pdb"
path.parent.mkdir(exist_ok=True)
data = (
    path.read_bytes()
    if path.exists()
    else urlopen("https://files.rcsb.org/download/3VPK.pdb", timeout=30).read()
)
if (
    sha256(data).hexdigest()
    != "5292daba57bd6f9860ad5bbc021b83e280b002b5cb0c431387c1ced93cd60909"
):
    raise ValueError("3VPK changed")
if not path.exists():
    path.write_bytes(data)
pos = {}
for line in data.decode("ascii").splitlines():
    if line.startswith(("ATOM  ", "HETATM")) and line[21] == "A" and line[16] in " A":
        label = line[17:20] + " A " + line[22:26].strip() + " " + line[12:16].strip()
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
mol.AddConformer(conf)
Chem.SanitizeMol(mol)
full = Chem.AddHs(mol, addCoords=True)
els = [a.GetSymbol() for a in full.GetAtoms()] + ["O", "H", "H"]
x = full.GetConformer().GetPositions()
w = pos["HOH A 507 O"]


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
stiff[:24] = 0.055
stiff[[5, 19, 20, 21]] = 0.012
pairs = np.array([[19, 20], [20, water], [water, h], [5, h], [19, h]])
out = root / "release/trypsin-scan"


def targets(frame):
    a = min(frame / 12, 1)
    b = max((frame - 12) / 12, 0)
    return [
        1.44 + 0.11 * a + 1.35 * b,
        3.02 - 1.54 * a - 0.10 * b,
        0.97 + 1.0 * a + 0.45 * b,
        1.98 - 0.94 * a + 0.81 * b,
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
            assert (19, 20) in graph and (49, 50) in graph
        if (graph ^ initial) - {tuple(sorted(p)) for p in pairs}:
            raise ValueError("Unexpected covalent change")
        if i == 12:
            assert graph ^ initial == {(49, 50), (5, 50), (20, 49)}
        if i == 24:
            assert graph ^ initial == {(19, 20), (49, 50), (19, 50), (20, 49)}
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
        deposited=[(p - seed[20]).round(5).tolist() for p in [*seed[:24], seed[water]]],
        code="3VPK",
        charge=-1,
        origin=seed[20].tolist(),
        elements=els,
        labels=labels
        + ["Modeled H"] * (water - len(labels))
        + ["HOH A 507 O", "Transferred H", "Water H"],
        pairs=observed.tolist(),
        frames=frames,
    )
    (root / "src/trypsinScan.json").write_text(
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
