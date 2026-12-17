"""Extract observed C-alpha traces and inhibitor coordinates from PDB entries."""
from pathlib import Path
import json
from math import dist
from urllib.request import urlopen

def extract(code, residues):
    url = f"https://files.rcsb.org/download/{code}.pdb"
    with urlopen(url, timeout=45) as response:
        lines = response.read().decode("ascii").splitlines()
    trace, ligand = [], []
    for line in lines:
        if not line.startswith(("ATOM  ", "HETATM")) or line[16] not in " A":
            continue
        xyz = [float(line[i:i+8]) for i in (30, 38, 46)]
        if line.startswith("ATOM") and line[21] == ("A" if code == "2QMJ" else "B") and line[12:16] == " CA ":
            trace.append(xyz)
        if line.startswith("HETATM") and line[21] == "B" and line[17:20] in residues:
            ligand.append(xyz)
    assert len(trace) > 800 and len(ligand) > 20
    assert max(min(dist(p, q) for p in trace) for q in ligand) < 12
    return dict(code=code, trace=trace, ligand=ligand)

if __name__ == "__main__":
    entries = [extract("2QMJ", {"GLC", "AC1"}), extract("3LPP", {"KTL"})]
    path = Path(__file__).resolve().parents[1] / "src" / "brushStructures.json"
    path.write_bytes((json.dumps(entries, separators=(",", ":")) + "\n").encode("ascii"))
