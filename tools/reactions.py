"""Generate constrained hydrolysis scans using RDKit and the xTB executable."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
import numpy as np
from rdkit import Chem
from rdkit.Chem import AllChem

ROOT = Path(__file__).resolve().parents[1]
os.environ.update(OMP_NUM_THREADS="1", OPENBLAS_NUM_THREADS="1")
MODELS = [
    ("Acetal", "COCOC", 2, 3, 1.41),
    ("Amide", "CC(=O)NC", 1, 3, 1.36),
    ("Ester", "CC(=O)OC", 1, 3, 1.35),
]


def scan(name, smiles, c, leaving, initial):
    mol = Chem.AddHs(Chem.MolFromSmiles(smiles))
    assert AllChem.EmbedMolecule(mol, randomSeed=731) == 0
    AllChem.MMFFOptimizeMolecule(mol)
    pos = mol.GetConformer().GetPositions()
    w = len(pos)
    h = w + 1
    axis = (pos[leaving] - pos[c]) / np.linalg.norm(pos[leaving] - pos[c])
    perp = np.cross(axis, pos[0] - pos[c])
    perp /= np.linalg.norm(perp)
    oxygen = pos[c] + 2.8 * perp + 0.4 * axis
    coords = np.vstack([pos, oxygen, oxygen + .96 * axis, oxygen - .28 * axis + .92 * perp])
    elements = [a.GetSymbol() for a in mol.GetAtoms()] + ["O", "H", "H"]
    pairs = [(c, leaving), (c, w), (w, h), (leaving, h)]
    frames = []
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        for t in np.linspace(0, 1, 25):
            targets = [(1-t)*initial+t*2.85, (1-t)*2.85+t*initial, .97+t*1.45, 2.42-t*1.43]
            (folder / "control").write_text("$constrain\n force constant=1.5\n" +
                "".join(f" distance: {i+1},{j+1},{d:.6f}\n" for (i,j),d in zip(pairs,targets)) + "$end\n")
            (folder / "start.xyz").write_text(str(len(elements))+"\n\n"+
                "".join(f"{e} {x} {y} {z}\n" for e,(x,y,z) in zip(elements,coords)))
            def run(*args):
                return subprocess.run(["xtb", *args, "--gfn", "2", "--alpb", "water"],
                    cwd=folder, check=True, capture_output=True, text=True, encoding='utf8', errors='replace').stdout
            log = run("start.xyz", "--input", "control", "--opt", "loose")
            assert "GEOMETRY OPTIMIZATION CONVERGED" in log, log[-900:]
            coords = np.loadtxt(folder / "xtbopt.xyz", skiprows=2, usecols=(1,2,3))
            run("xtbopt.xyz", "--wbo")
            bonds = [[int(i)-1,int(j)-1,round(b,4)] for i,j,b in np.loadtxt(folder/"wbo") if b>.04]
            order = [next((b for i,j,b in bonds if {i,j}==set(pair)),0) for pair in pairs]
            print(name, round(t,3),order,flush=True)
            frames.append(dict(points=(coords-coords[c]).round(4).tolist(), bonds=bonds, order=order))
    return dict(name=name, smiles=smiles, elements=elements, pairs=pairs, frames=frames)


if __name__ == "__main__":
    data = [scan(*model) for model in MODELS]
    (ROOT / "src/reactions.json").write_bytes((json.dumps(data,separators=(",",":"))+"\n").encode())
