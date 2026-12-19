"""Compute GFN2-xTB partial charges at the distributed scan coordinates."""

from refine_pocket import ROOT, evaluate
from concurrent.futures import ThreadPoolExecutor
from tempfile import TemporaryDirectory
from pathlib import Path
import json
import numpy as np


def compute(job):
    elements, frame = job
    with TemporaryDirectory() as temp:
        folder = Path(temp)
        evaluate(folder, np.array(frame["points"]), elements)
        q = np.loadtxt(folder / "charges")
        if (
            len(q) != len(elements)
            or not np.all(np.isfinite(q))
            or abs(q.sum() + 1) > 1e-5
        ):
            raise ValueError("Inconsistent cluster charge")
        bonds = {
            (int(i) - 1, int(j) - 1): value
            for i, j, value in np.loadtxt(folder / "wbo")
        }
        delta = max(
            abs(bonds.get((i, j), bonds.get((j, i), 0)) - w)
            for i, j, w in frame["bonds"]
        )
        if delta > 0.005:
            raise ValueError(f"Bond order mismatch {delta}")
        frame["charges"] = q.round(6).tolist()
        return delta


if __name__ == "__main__":
    path = ROOT / "src/activeSites.json"
    models = json.loads(path.read_text())
    jobs = [(m["elements"], f) for m in models for f in m["frames"]]
    with ThreadPoolExecutor(max_workers=3) as pool:
        print(
            len(jobs),
            "frames, maximum retained bond order deviation",
            max(pool.map(compute, jobs)),
        )
    path.write_text(json.dumps(models, separators=(",", ":")) + "\n", newline="\n")
