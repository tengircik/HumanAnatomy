"""Water attack on the 2PTC ester carried forward from the acylation scan."""

import json
import xtb_cluster
import numpy as np
import acylation_scan as first

root, data, code = first.root, first.data, first.code
name = "humanDeacylation" if first.human else "deacylation"
source = json.loads((root / f"src/{first.name}Scan.json").read_text())
end = source["frames"][-1]
if source["code"] != code or source["elements"] != first.els:
    raise ValueError("First stage changed")

# Remove the complete disconnected leaving fragment, including the original
# serine proton. Model solvent exchange explicitly in the atom ledger.
leaving = {26}
graph = {(i, j) for i, j, v in end["bonds"] if v > 0.5}
while True:
    expanded = leaving.union(
        *(set(edge) for edge in graph if leaving.intersection(edge))
    )
    if expanded == leaving:
        break
    leaving = expanded
if leaving != {26, 27, 28, 58, 64, 65, 66, 67, 68, 69}:
    raise ValueError("Unexpected leaving group")
keep = [i for i in range(len(first.els)) if i not in leaving]
heavy = first.heavy - 3
water, h = len(keep), len(keep) + 1
els = [first.els[i] for i in keep] + ["O", "H", "H"]
labels = [source["labels"][i] for i in keep] + [
    "Modeled water O",
    "Transferred H",
    "Water H",
]
coords = np.array(end["points"]) + source["origin"]
origin = np.array(source["origin"])


def unit(v):
    return v / np.linalg.norm(v)


# Place water in the vacated amine site and direct one hydrogen toward His57.
w = coords[26]
d = unit(coords[5] - w)
side = unit(np.cross(d, coords[20] - w))
seed = np.vstack((coords[keep], w, w + 0.97 * d, w + 0.97 * (-0.25 * d + 0.968 * side)))
free = np.r_[first.free[keep], [True] * 3]
stiff = np.r_[first.stiff[keep], [0.0] * 3]
pairs = np.array([[19, 20], [20, water], [water, h], [5, h], [19, h]])
observed = np.vstack((pairs, [[20, 21], [12, 21], [16, 21]]))
out = root / (
    "release/human-deacylation-scan" if first.human else "release/deacylation-scan"
)


def targets(frame):
    a = min(frame / 12, 1)
    b = max((frame - 12) / 12, 0)
    initial = np.linalg.norm(seed[pairs[:, 0]] - seed[pairs[:, 1]], axis=1)
    intermediate = np.array([1.55, 1.48, 1.97, 1.04, 2.02])
    final = np.array([2.90, 1.38, 2.42, 1.85, 0.98])
    return (1 - a) * initial + (a - b) * intermediate + b * final


def export():
    frames = []
    mapped = {old: new for new, old in enumerate(keep)}
    initial = {(mapped[i], mapped[j]) for i, j in graph if i in mapped and j in mapped}
    initial.update({(water, h), (water, h + 1)})
    for i in range(25):
        raw = json.loads((out / f"{i}.json").read_text())
        xyz = np.array(raw["points"])
        orders = {(a, b): v for a, b, v in raw["bonds"]}
        diff = initial ^ {key for key, v in orders.items() if v > 0.5}
        if diff - {tuple(sorted(p)) for p in pairs}:
            raise ValueError((i, diff))
        if i in [0, 12, 24]:
            expected = {
                0: set(),
                12: {(water, h), (5, h), (20, water)},
                24: {(19, 20), (water, h), (19, h), (20, water)},
            }[i]
            if diff != expected:
                raise ValueError((i, diff))
        frames.append(
            dict(
                points=(xyz - origin).round(5).tolist(),
                bonds=raw["bonds"],
                charges=np.round(raw["charges"], 6).tolist(),
                order=[orders.get(tuple(sorted(p))) for p in observed],
                maxGradient=round(raw["maxGradient"], 7),
            )
        )
    result = dict(
        code=code,
        charge=-1,
        origin=source["origin"],
        elements=els,
        labels=labels,
        deposited=[source["deposited"][i] for i in keep[:heavy]],
        parentIndices=keep + [None] * 3,
        departed=sorted(leaving),
        pairs=observed.tolist(),
        frames=frames,
    )
    if first.human:
        result.update(
            restored=[mapped[i] for i in source["restored"]],
            template="1TRN",
            variant=source["variant"],
        )
    (root / f"src/{name}Scan.json").write_text(
        json.dumps(result, separators=(",", ":"), allow_nan=False) + "\n", newline="\n"
    )


if __name__ == "__main__":
    out.mkdir(exist_ok=True)
    xyz = seed.copy()
    print(len(els), h, targets(0), flush=True)
    for frame in range(25):
        xtb_cluster.restrain(
            frame, xyz, out, els, -1, seed, free, stiff, pairs, targets(frame)
        )
    export()
