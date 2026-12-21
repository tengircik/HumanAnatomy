"""Align different trypsin complexes by seven local enzyme backbone triplets."""

from pathlib import Path
from hashlib import sha256
from urllib.request import urlopen
import json
import numpy as np

root = Path(__file__).resolve().parents[1]
hashes = {
    "2PTC": "0b3880b05cfba506159267e7e2f3c851b89ea736e9ce822e0c0102d720e26ee9",
    "3FP7": "a83322dd6249d0241a3bfe365f4aa2d4f74ec1555d26fa3627bb71194f2f74e9",
    "2AGE": "57df1ebb1361d1a387d17fd49602fc748e45dede016f730d248af754b6f81322",
}


def record(code):
    path = root / "release" / (code + ".pdb")
    path.parent.mkdir(exist_ok=True)
    raw = (
        path.read_bytes()
        if path.exists()
        else urlopen(
            "https://files.rcsb.org/download/" + code + ".pdb", timeout=30
        ).read()
    )
    if sha256(raw).hexdigest() != hashes[code]:
        raise ValueError("Changed input " + code)
    if not path.exists():
        path.write_bytes(raw)
    return {
        (line[21], int(line[22:26]), line[12:16].strip()): np.array(
            [float(line[i : i + 8]) for i in [30, 38, 46]]
        )
        for line in raw.decode("ascii").splitlines()
        if line.startswith(("ATOM  ", "HETATM"))
        and line[16] in " A"
        and line[26] == " "
    }


def anchors(atoms, chain):
    return np.array(
        [
            atoms[chain, n, k]
            for n in [57, 102, 189, 192, 193, 194, 195]
            for k in ["N", "CA", "C"]
        ]
    )


model = json.loads((root / "src/deacylationScan.json").read_text())
target = anchors(record("2PTC"), "E") - model["origin"]
result = {}
for code, chain, sites in [
    (
        "2AGE",
        "X",
        [
            (20, "A", 5, "C"),
            (21, "A", 5, "O"),
            (19, "X", 195, "OG"),
            (72, "X", 526, "O"),
        ],
    ),
    (
        "3FP7",
        "E",
        [
            (20, "I", 15, "C"),
            (21, "I", 15, "O"),
            (72, "I", 15, "OXT"),
            (22, "I", 15, "CA"),
        ],
    ),
]:
    raw = record(code)
    source = anchors(raw, chain)
    x = source - source.mean(0)
    y = target - target.mean(0)
    u, _, vt = np.linalg.svd(x.T @ y)
    rotation = u @ np.diag([1, 1, np.sign(np.linalg.det(u @ vt))]) @ vt
    if not np.isclose(np.linalg.det(rotation), 1):
        raise ValueError("Reflection")
    rms = float(np.sqrt(np.mean(np.sum((x @ rotation - y) ** 2, axis=1))))
    points = []
    for index, c, n, k in sites:
        p = (raw[c, n, k] - source.mean(0)) @ rotation + target.mean(0)
        points.append(
            dict(index=index, label=f"{c} {n} {k}", point=p.round(6).tolist())
        )
    result[code] = dict(rms=round(rms, 6), points=points)
    xyz = np.array(model["frames"][0 if code == "2AGE" else 24]["points"])
    print(
        code,
        rms,
        [
            (a["label"], round(float(np.linalg.norm(xyz[a["index"]] - a["point"])), 3))
            for a in points
        ],
    )
(root / "src/trypsinReferences.json").write_text(
    json.dumps(result, indent=2) + "\n", newline="\n"
)
