"""Matched minimizations with a fixed Thr40 oxygen exclusion restraint."""

from concurrent.futures import ThreadPoolExecutor
import json
import sys

if "--human" not in sys.argv:
    raise SystemExit("Use --human to load the 7QE8 model")
import acylation_scan as ac
import deacylation_scan as de
import numpy as np

oxygen = ac.pos["THR D 40 OG1"]
# Illustrative lower bounds in angstroms, not fitted interaction parameters.
limits = {"C": 3.1, "N": 2.7, "O": 2.7}
spring = 0.25  # Hartree per square angstrom


def wall(x, indices, bounds):
    delta = x[indices] - oxygen
    distance = np.linalg.norm(delta, axis=1)
    gap = np.minimum(0, distance - bounds)
    gradient = np.zeros_like(x)
    gradient[indices] = spring * (gap / distance)[:, None] * delta
    return 0.5 * spring * (gap @ gap), gradient


def sample(task):
    stage, i, model = task
    out = ac.root / "release" / (stage.name + "-wall")
    out.mkdir(exist_ok=True)
    x = np.array(model["frames"][i]["points"]) + model["origin"]
    indices = np.array(model["restored"])
    bounds = np.array([limits[stage.els[j]] for j in indices])
    ac.xtb_cluster.restrain(
        i,
        x,
        out,
        stage.els,
        -1,
        stage.seed,
        stage.free,
        stage.stiff,
        stage.pairs,
        stage.targets(i),
        lambda p: wall(p, indices, bounds),
    )


def check_gradient(stage, model, raw):
    indices = np.array(model["restored"])
    bounds = np.array([limits[stage.els[j]] for j in indices])
    x = np.array(raw["points"])
    gradient = wall(x, indices, bounds)[1]
    for j in indices:
        for axis in range(3):
            shift = np.zeros_like(x)
            shift[j, axis] = 1e-5
            diff = (
                wall(x + shift, indices, bounds)[0]
                - wall(x - shift, indices, bounds)[0]
            ) / 2e-5
            if not np.isclose(gradient[j, axis], diff, atol=1e-8, rtol=0):
                raise ValueError("Exclusion gradient mismatch")


def export(stage, model):
    frames = []
    for i in range(25):
        path = ac.root / "release" / (stage.name + "-wall") / f"{i}.json"
        raw = json.loads(path.read_text())
        check_gradient(stage, model, raw)
        orders = {(a, b): v for a, b, v in raw["bonds"]}

        def graph(bonds):
            return {(a, b) for a, b, v in bonds if v > 0.5}

        changes = graph(raw["bonds"]) ^ graph(model["frames"][i]["bonds"])
        allowed = {tuple(sorted(pair)) for pair in stage.pairs}
        if changes - allowed or (i in (0, 12, 24) and changes):
            raise ValueError((stage.name, i, changes))
        frames.append(
            dict(
                points=(np.array(raw["points"]) - model["origin"]).round(5).tolist(),
                bonds=raw["bonds"],
                charges=np.round(raw["charges"], 6).tolist(),
                order=[orders.get(tuple(sorted(pair))) for pair in stage.observed],
                maxGradient=round(raw["maxGradient"], 7),
            )
        )
    result = dict(
        model,
        frames=frames,
        restraint=dict(
            atom="THR D 40 OG1", position=oxygen.tolist(), spring=spring, limits=limits
        ),
    )
    (ac.root / "src" / (stage.name + "WallScan.json")).write_text(
        json.dumps(result, separators=(",", ":"), allow_nan=False) + "\n", newline="\n"
    )


if __name__ == "__main__":
    models = {
        stage: json.loads((ac.root / "src" / (stage.name + "Scan.json")).read_text())
        for stage in (ac, de)
    }
    if "--export-only" not in sys.argv:
        tasks = [
            (stage, i, model) for stage, model in models.items() for i in range(25)
        ]
        with ThreadPoolExecutor(max_workers=6) as pool:
            list(pool.map(sample, tasks))
    for stage, model in models.items():
        export(stage, model)
