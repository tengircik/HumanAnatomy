"""Extract the trapped human pancreatic amylase adduct from PDB 3IJ7."""

from pathlib import Path
from urllib.request import urlopen
from hashlib import sha256
import json
import math

root = Path(__file__).resolve().parents[1]
path = root / "release/3IJ7.pdb"
digest = "db0d7a9001947214f97c7c0fbfc8262064cb150f2a4b2ee3f24b7bfcf42f86b9"
data = (
    path.read_bytes()
    if path.exists()
    else urlopen("https://files.rcsb.org/download/3IJ7.pdb", timeout=45).read()
)
if sha256(data).hexdigest() != digest:
    raise ValueError("Unexpected 3IJ7 revision")

atoms, edges, serials = [], set(), {}
for line in data.decode("ascii").splitlines():
    if line.startswith("CONECT"):
        start, *ends = map(int, line.split()[1:])
        if start in serials:
            for end in ends:
                if end in serials:
                    edges.add(tuple(sorted((serials[start], serials[end]))))
    if not line.startswith(("ATOM  ", "HETATM")) or line[16] not in " A":
        continue
    residue = line[17:20] + " " + line[21:27].strip()
    if residue not in {
        "ASP A 197",
        "GLU A 233",
        "ASP A 300",
        "B9D B   1",
        "BGC B   2",
        "B8D B   3",
    }:
        continue
    serials[int(line[6:11])] = len(atoms)
    atoms.append(
        (
            [float(line[i : i + 8]) for i in (30, 38, 46)],
            line[76:78].strip(),
            " ".join(residue.split()),
            line[12:16].strip(),
        )
    )


def index(label, name):
    return next(i for i, a in enumerate(atoms) if a[2:] == (label, name))


# Standard protein residue connectivity is implicit in legacy PDB.
for residue in ["ASP A 197", "GLU A 233", "ASP A 300"]:
    pairs = "N-CA CA-C C-O CA-CB CB-CG "
    pairs += "CG-CD CD-OE1 CD-OE2" if residue.startswith("GLU") else "CG-OD1 CG-OD2"
    for pair in pairs.split():
        edges.add(tuple(sorted(index(residue, name) for name in pair.split("-"))))
links = []
for a, b, dist in [
    (("ASP A 197", "OD1"), ("B9D B 1", "C5"), 1.43),
    (("B9D B 1", "O2"), ("BGC B 2", "C1"), 1.42),
    (("BGC B 2", "O4"), ("B8D B 3", "C1"), 1.43),
]:
    i, j = index(*a), index(*b)
    if (i, j) not in edges or abs(math.dist(atoms[i][0], atoms[j][0]) - dist) > 0.006:
        raise ValueError("Covalent link mismatch")
    links.append([i, j])
if __name__ == "__main__":
    print(len(atoms), len(edges), links)
    (root / "src/amylase.json").write_text(
        json.dumps(
            dict(atoms=atoms, bonds=sorted(edges), links=links), separators=(",", ":")
        )
        + "\n",
        newline="\n",
    )
