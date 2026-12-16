"""Fit the BodyParts3D 4.3 foregut to each reference. See docs/DATA.md."""
import gzip
import hashlib
import struct
from pathlib import Path

import numpy as np
from arms import fetch

SOURCES = {
    "FJ2563_BP22674_FMA7131_Esophagus": "4dd22252e8c28e1c6f2bbc6c2fc7ce6b9613518ff9cbd38f43cb856f189d3417",
    "FJ2564_BP22633_FMA7148_Stomach": "7dbab763e256f4cbbbb38417cf0a306eb62a46ae177fa728a613476dd77a063b",
}


def load(name, digest):
    path = fetch("meshes/" + name + ".obj")
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(name)
    lines = path.read_text().splitlines()
    v = np.array([l.split()[1:] for l in lines if l.startswith("v ")], float)
    f = np.array([[int(i.split("/")[0])-1 for i in l.split()[1:]]
                  for l in lines if l.startswith("f ")])
    # Weld coincident positions before edge subdivision.
    points, ids = np.unique(v[:, [0, 2, 1]] * [1, 1, -1], axis=0, return_inverse=True)
    return points, ids.ravel()[f]


def refine(v, f):
    edges, ids = np.unique(np.sort(f[:, [[0, 1], [1, 2], [2, 0]]], axis=2).reshape(-1, 2),
                           axis=0, return_inverse=True)
    a, b, c = f.T
    ab, bc, ca = ids.reshape(-1, 3).T + len(v)
    # Light Laplacian smoothing preserves the broad folds of the source.
    i, j = np.vstack((edges, edges[:, ::-1])).T
    avg = np.column_stack([np.bincount(i, col[j]) for col in v.T]) / np.bincount(i)[:, None]
    return (np.vstack((v * .76 + avg * .24, v[edges].mean(1))),
            np.hstack([np.array(t) for t in [(a, ab, ca), (ab, b, bc),
                                             (ca, bc, c), (ab, bc, ca)]]).T)


def fit(v, female):
    # Shared transform across the cardia. Coordinates here are millimetres.
    x, y, z = v.T
    levels = [1040, 1066, 1120, 1145, 1195, 1270, 1390]
    height = np.interp(y, levels, [277, 311, 375, 399, 447, 509, 611] if female
                       else [302, 335, 404, 425, 468, 530, 642])
    lateral = np.interp(y, levels, [1, 2, 10, 17, 8, -5, -10] if female
                        else [10, 9, 5, 7, 3, 0, -2])
    depth = np.interp(y, levels, [-170, -170, -168, -167, -162, -168, -129] if female
                      else [-94, -94, -85, -83, -80, -81, -71])
    # Blend the outlet toward the proximal duodenum without moving the fundus.
    outlet = np.clip((18-x)/44, 0, 1)**2 * np.clip((1110-y)/30, 0, 1)
    height += outlet * (-34 if female else 19)
    lateral += outlet * (0 if female else 12)
    depth += outlet * (25 if female else 16)
    # Fit the crossing near the hiatus while keeping the lower junction
    # continuous. The esophageal and gastric surfaces use the same warp.
    lateral += np.interp(y, [1120, 1135, 1145, 1160, 1200],
                         [0, -2, 2, 5, 0] if female else [0, -3, -1, 2, 0])
    depth += np.interp(y, [1120, 1135, 1145, 1160, 1200],
                       [0, -3, 1, 9, 0] if female else [0, -6, -2, 7, 0])
    height -= np.clip((x-25)/25, 0, 1) * np.clip((y-1110)/42, 0, 1) * (18 if female else 9)
    # Tilt the anterior wall along the gastric impression of the female
    # liver. A smooth shear preserves thickness across the transition.
    if female:
        anterior = np.logaddexp(0, (z-119)/4)*4
        height -= .60 * anterior
        depth -= .24 * anterior
    x = x*.91 + lateral
    z = z*.9 + depth
    return np.column_stack((x, height, z)) / 1000


def build():
    meshes = [load(*src) for src in SOURCES.items()]
    for sex in "fm":
        data = bytearray()
        for raw, faces in meshes:
            v, f = refine(*refine(raw, faces))
            v = fit(v, sex == "f")
            assert np.isfinite(v).all() and f.min() >= 0 and f.max() < len(v)
            data.extend(struct.pack("<II", len(v), len(f)))
            data.extend(v.astype("<f4").tobytes())
            data.extend(f.astype("<u4").tobytes())
        Path(f"public/{sex}-foregut.bin").write_bytes(gzip.compress(data, mtime=0))


if __name__ == "__main__":
    build()
