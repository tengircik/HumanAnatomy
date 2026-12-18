"""Refine the restrained xTB scans against a frozen, dry contact shell."""
import json
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory

os.environ.update(OMP_NUM_THREADS="1", OPENBLAS_NUM_THREADS="1")
import numpy as np
from scipy.optimize import minimize

ROOT = Path(__file__).resolve().parents[1]
SHELLS = json.loads((ROOT / "src/contacts.json").read_text())
BOHR = 0.529177210903


def surroundings(model, xyz):
    shell = next(s for s in SHELLS if s["code"] == model["code"])
    origin = next(np.array(p) for p, _, r, a in shell["atoms"]
                  if r == model["residues"][0] and a == "CB") - xyz[0]
    return np.array([p for p, e, r, _ in shell["atoms"][shell["ligand"]:shell["dry"]]
                     if r not in model["residues"] and e != "H"]) - origin


def restraints(x, seed, shell, cutoff, pairs, targets):
    # All coordinates in angstrom, energy in Hartree. Keep the spectator
    # sugar atoms near their initial pose without freezing their motion.
    stiffness = np.full((len(x), 1), 0.012)
    stiffness[:15] = 0
    stiffness[np.unique(pairs)] = 0
    grad = stiffness * (x - seed)
    energy = 0.5 * np.sum(grad * (x - seed))
    delta = x[15:, None, :] - shell[None, :, :]
    d = np.linalg.norm(delta, axis=2)
    penetration = np.minimum(0.0, d - cutoff[:, None])
    energy += 0.11 * np.sum(penetration**2)
    grad[15:] += 0.22 * np.einsum("ij,ijk->ik", penetration / d, delta)
    for (a, b), target in zip(pairs, targets, strict=True):
        v = x[a] - x[b]
        length = np.linalg.norm(v)
        err = length - target
        energy += 1.4 * err**2
        g = 2.8 * err * v / length
        grad[a] += g
        grad[b] -= g
    a, b = pairs[0][1], pairs[1][1]
    u, v = x[a] - x[19], x[b] - x[19]
    lu, lv = np.linalg.norm(u), np.linalg.norm(v)
    u, v = u / lu, v / lv
    cosine = np.clip(u @ v, -1+1e-10, 1-1e-10)
    angle = np.arccos(cosine) - np.deg2rad(155)
    energy += 0.75 * angle**2
    k = -1.5 * angle / np.sqrt(1-cosine**2)
    ga, gb = k * (v - cosine*u) / lu, k * (u - cosine*v) / lv
    grad[a] += ga
    grad[b] += gb
    grad[19] -= ga + gb
    return energy, grad


def evaluate(folder, xyz, elements):
    path = folder / "trial.xyz"
    path.write_text(str(len(xyz)) + "\n\n" + "".join(
        f"{e} {x:.10f} {y:.10f} {z:.10f}\n"
        for e, (x, y, z) in zip(elements, xyz, strict=True)))
    for name in ("gradient", "wbo"):
        (folder / name).unlink(missing_ok=True)
    subprocess.run(["xtb", path.name, "--gfn", "2", "--chrg", "-1", "--alpb",
                    "water", "--grad", "--wbo", "--acc", "0.2", "--norestart"],
                   cwd=folder, check=True, capture_output=True)
    lines = (folder / "gradient").read_text().splitlines()
    energy = float(lines[1].split("SCF energy =")[1].split()[0])
    grad = np.loadtxt(lines[2+len(xyz):-1]) / BOHR
    return energy, grad


def refine(task):
    model, index, dest = task
    stage = model["step"]
    cache = dest / f"{model['code']}-{stage}-{index}.json"
    seed = np.array(model["frames"][index]["points"])
    shell = surroundings(model, seed)
    elements = model["elements"]
    cutoff = np.array([1.95 if e == "H" else 2.85 for e in elements[15:]])
    free = np.ones(len(seed), dtype=bool)
    free[[0, 1, 7, 8]] = False
    t = index / 24
    targets = [1.43 + 1.35*t, 2.78 - 1.35*t, 0.98 + 1.14*t, 2.12 - 1.14*t]
    pairs = model["pairs"]
    x = seed.copy()
    with TemporaryDirectory() as tmp:
        folder = Path(tmp)

        def objective(pos):
            x[free] = pos.reshape(-1, 3)
            e, g = evaluate(folder, x, elements)
            b, h = restraints(x, seed, shell, cutoff, pairs, targets)
            return e + b, (g+h)[free].ravel()

        result = minimize(objective, x[free].ravel(), method="L-BFGS-B", jac=True,
                          options={"maxiter": 180, "gtol": 0.001, "ftol": 1e-11})
        _, gradient = objective(result.x)
        residual = float(abs(gradient).max())
        assert result.success and residual < 0.002, (cache, result.message, residual)
        bonds = [[int(i)-1, int(j)-1, round(float(b), 4)]
                 for i, j, b in np.loadtxt(folder / "wbo") if b > 0.04]
        order = [next((v for i, j, v in bonds if {i, j} == set(p)), 0) for p in pairs]
        frame = dict(points=x.round(4).tolist(), bonds=bonds, order=order,
                     maxGradient=round(residual, 7))
        cache.write_text(json.dumps(frame))
        print(cache.name, result.nit, residual, flush=True)
        return frame


def run(models, dest):
    dest.mkdir(exist_ok=True, parents=True)
    tasks = [(m, i, dest) for m in models for i in range(len(m["frames"]))]
    with ThreadPoolExecutor(max_workers=4) as workers:
        frames = list(workers.map(refine, tasks))
    for n, model in enumerate(models):
        model["frames"] = frames[25*n:25*(n+1)]
    (dest / "activeSites.json").write_text(json.dumps(models, separators=(",", ":")) + "\n", newline="\n")


if __name__ == "__main__":
    run(json.loads(Path(sys.argv[1]).read_text()), Path(sys.argv[2]))
