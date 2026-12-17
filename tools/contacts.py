"""Extract the inhibitor contact shell from deposited PDB coordinates."""
from pathlib import Path
from math import dist
from urllib.request import urlopen
import json

root = Path(__file__).resolve().parents[1]


def shell(code, chain, names):
    local = root / "release" / (code + ".pdb")
    raw = local.read_bytes() if local.exists() else urlopen(
        f"https://files.rcsb.org/download/{code}.pdb", timeout=35).read()
    ligand, protein, water = [], [], []
    for line in raw.decode("ascii").splitlines():
        if not line.startswith(("ATOM  ", "HETATM")) or line[16] not in " A":
            continue
        name, ch = line[17:20], line[21]
        if ch == "B" and name in names:
            group = ligand
        elif line.startswith("ATOM") and ch == chain:
            group = protein
        elif name == "HOH":
            group = water
        else:
            continue
        group.append(([float(line[i:i+8]) for i in (30, 38, 46)],
                      line[76:78].strip(), name + " " + line[21:27].strip(),
                      line[12:16].strip()))
    def near(a):
        return any(dist(a[0], b[0]) <= 3.5 for b in ligand)
    residues = {a[2] for a in protein if near(a)}
    atoms = ligand + [a for a in protein if a[2] in residues]
    dry = len(atoms)
    atoms.extend(a for a in water if near(a))
    print(code, len(ligand), len(residues), len(atoms)-dry)
    return dict(code=code, ligand=len(ligand), dry=dry, atoms=atoms)


data = [shell("2QMJ", "A", {"AC1", "GLC"}), shell("3LPP", "B", {"KTL"})]
(root / "src/contacts.json").write_bytes((json.dumps(data, separators=(",", ":"))+"\n").encode())
