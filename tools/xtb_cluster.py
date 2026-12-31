"""Fixed-charge GFN2-xTB cluster calculations and restrained minimization."""

import os

os.environ.update(OMP_NUM_THREADS="1", OPENBLAS_NUM_THREADS="1", MKL_NUM_THREADS="1")
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import subprocess
import numpy as np
from scipy.optimize import minimize


def calculate(folder, x, els, charge):
    N = len(els)
    (folder / "point.xyz").write_text(
        str(N)
        + "\n\n"
        + "".join(f"{e} {a:.10f} {b:.10f} {c:.10f}\n" for e, (a, b, c) in zip(els, x))
    )
    subprocess.run(
        [
            "xtb",
            "point.xyz",
            "--gfn",
            "2",
            "--chrg",
            str(charge),
            "--alpb",
            "water",
            "--grad",
            "--wbo",
            "--acc",
            "0.2",
            "--norestart",
        ],
        cwd=folder,
        check=True,
        capture_output=True,
    )
    lines = (folder / "gradient").read_text().splitlines()
    return float(lines[1].split("SCF energy =")[1].split()[0]), np.loadtxt(
        lines[2 + N : -1]
    ) / 0.529177210903


def restrain(
    frame, x, out, els, charge, seed, free, stiff, pairs, targets, external=None
):
    with TemporaryDirectory() as tmp:
        folder = Path(tmp)

        def objective(coords):
            x[free] = coords.reshape(-1, 3)
            e, g = calculate(folder, x, els, charge)
            delta = (x - seed) * stiff[:, None]
            g += delta
            e += 0.5 * np.sum((x - seed) * delta)
            for (i, j), target in zip(pairs, targets, strict=True):
                v = x[i] - x[j]
                dist = np.linalg.norm(v)
                error = dist - target
                e += 1.4 * error**2
                grad = 2.8 * error * v / dist
                g[i] += grad
                g[j] -= grad
            if external is not None:
                extra, gradient = external(x)
                e += extra
                g += gradient
            return e, g[free].ravel()

        res = minimize(
            objective,
            x[free].ravel(),
            method="L-BFGS-B",
            jac=True,
            options=dict(maxiter=210, gtol=0.001, ftol=1e-11),
        )
        e, g = objective(res.x)
        charges = np.loadtxt(folder / "charges")
        bonds = [
            [int(i) - 1, int(j) - 1, round(float(b), 4)]
            for i, j, b in np.loadtxt(folder / "wbo")
            if b > 0.04
        ]
        order = [next((v for i, j, v in bonds if {i, j} == set(p)), 0) for p in pairs]
        print(frame, res.nit, round(abs(g).max(), 6), order, flush=True)
        if abs(g).max() > 0.002 or abs(charges.sum() - charge) > 1e-5:
            raise ValueError(res.message)
        data = dict(
            points=x.tolist(),
            order=order,
            bonds=bonds,
            charges=charges.tolist(),
            maxGradient=float(abs(g).max()),
        )
        (out / f"{frame}.json").write_text(json.dumps(data))
