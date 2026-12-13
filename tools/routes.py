import gzip
import json
import struct
import numpy as np
from pathlib import Path
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import laplacian
from scipy.sparse.linalg import spsolve


def gut(s):
    raw = gzip.decompress(Path(f"public/{s}-digestive.bin").read_bytes())
    i = 0
    for d in json.loads(Path(f"public/{s}.json").read_bytes()):
        if d["system"] != "digestive":
            continue
        n, m = struct.unpack_from("<II", raw, i)
        i += 8
        v = np.frombuffer(raw, "<f4", n * 3, i).reshape(-1, 3) * 1000
        i += 12 * n
        f = np.frombuffer(raw, "<u4", m * 3, i).reshape(-1, 3)
        i += 12 * m
        if d["path"][0] not in ["colon", "small_intestine"]:
            continue
        name = (
            d["name"].replace("jejenum", "jejunum").replace("horizonal", "horizontal")
        )
        yield name, v, f


def rims(v, f):
    e = np.sort(np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), axis=1)
    u, k = np.unique(e, axis=0, return_counts=True)
    edges = u[k == 1]
    sets = {}
    for a, b in edges:
        s = sets.get(a, {a})
        r = sets.get(b, {b})
        if s is not r:
            if len(s) < len(r):
                s, r = r, s
            s.update(r)
            for j in r:
                sets[j] = s
            sets[a] = sets[b] = s
    return [
        np.array(list(s))
        for s in {id(s): s for s in sets.values()}.values()
        if len(s) > 5
    ]


def centerline(v, f, seed):
    # Harmonic coordinate between open ends. Average edge intersections
    # on successive level sets, including both sheets if present.
    rings = sorted(rims(v, f), key=lambda r: np.linalg.norm(v[r].mean(0) - seed))
    assert len(rings) in (2, 4)
    start, end = np.split(
        np.concatenate(rings), [sum(map(len, rings[: len(rings) // 2]))]
    )
    assert np.linalg.norm(v[start].mean(0) - seed) < 8
    edges = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    A = csr_matrix((np.ones(len(edges)), edges.T), shape=(len(v),) * 2)
    A = A + A.T
    A.data[:] = 1
    L = laplacian(A).tocsr()
    free = np.setdiff1d(np.arange(len(v)), np.r_[start, end])
    h = np.zeros(len(v))
    h[end] = 1
    h[free] = spsolve(L[free, :][:, free], -(L @ h)[free])
    assert np.isfinite(h).all()
    a, b = A.nonzero()
    line = [v[start].mean(0)]
    for t in np.linspace(0, 1, max(12, len(v) // 24))[1:-1]:
        k = (h[a] < t) & (h[b] >= t)
        x, y = a[k], b[k]
        p = v[x] + (v[y] - v[x]) * ((t - h[x]) / (h[y] - h[x]))[:, None]
        line.append(p.mean(0))
    line.append(v[end].mean(0))
    from scipy.ndimage import gaussian_filter1d

    points = np.array(line)
    points[1:-1] = gaussian_filter1d(points, 1.2, axis=0)[1:-1]
    return points.round(2)


if __name__ == "__main__":
    out = {}
    for s in "fm":
        data = {name: (v, f) for name, v, f in gut(s)}
        out[s] = {}
        for key, names, seed in [
            (
                "small_intestine",
                "duodenum_superior duodenum_descending duodenum_horizontal duodenum_ascending jejunum ileum",
                [-25, 254, -12] if s == "f" else [-5, 352, 61],
            ),
            (
                "colon",
                "ascending_colon transverse_colon descending_colon sigmoid_colon",
                [-100, 151, -39] if s == "f" else [-85, 180, 62],
            ),
        ]:
            segments = {}
            for name in names.split():
                pts = centerline(*data[name], seed)
                seed = pts[-1]
                length = np.linalg.norm(np.diff(pts, axis=0), axis=1)
                print(s, name, len(pts), round(length.sum()), round(length.max()))
                segments[name] = pts.tolist()
            out[s][key] = segments
    Path("src/routes.json").write_text(
        json.dumps(out, separators=(",", ":"), allow_nan=False) + "\n"
    )
