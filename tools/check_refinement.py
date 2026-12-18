"""Numerical consistency checks on the external terms of the pocket scans."""
import json
import numpy as np
from tempfile import TemporaryDirectory
from pathlib import Path
from refine_pocket import ROOT, evaluate, restraints, surroundings

models = json.loads((ROOT / "src/activeSites.json").read_text())
rng = np.random.default_rng(417)
for model in models:
    seed = np.array(model["frames"][12]["points"])
    shell = surroundings(model, seed)
    cutoff = np.array([1.95 if e == "H" else 2.85 for e in model["elements"][15:]])
    x = seed + rng.normal(0, 0.07, seed.shape)
    args = seed, shell, cutoff, model["pairs"], [2.105, 2.105, 1.55, 1.55]
    _, analytic = restraints(x, *args)
    numeric = np.empty_like(x)
    for index in np.ndindex(x.shape):
        shift = np.zeros_like(x)
        shift[index] = 1e-6
        numeric[index] = (restraints(x+shift, *args)[0] - restraints(x-shift, *args)[0]) / 2e-6
    error = abs(numeric-analytic).max()
    print(model["code"], model["step"], "external gradient max error", error)
    assert error < 1e-6

    # Verify the executable's unit conversion independently along one direction.
    direction = rng.normal(size=seed.shape)
    direction[[0, 1, 7, 8]] = 0
    direction /= np.linalg.norm(direction)
    step = 1e-3
    with TemporaryDirectory() as folder:
        def xtb(point):
            return evaluate(Path(folder), point, model["elements"])

        _, g = xtb(seed)
        plus, _ = xtb(seed + step * direction)
        minus, _ = xtb(seed - step * direction)
        error = abs((plus - minus) / (2 * step) - np.sum(g * direction))
        print("xTB directional gradient error", error)
        assert error < 1e-4
