"""Register BodyParts3D thyroid and parathyroid surfaces to HRA neck landmarks."""

from pathlib import Path
import gzip
import json
import hashlib
import struct
import numpy as np
from scipy.spatial import ConvexHull
from scipy.interpolate import RegularGridInterpolator
from scipy.ndimage import gaussian_filter
import trimesh
from arms import fetch

ROOT = Path(__file__).resolve().parents[1]


def reference(sex):
    names = {"cricoid_cartilage", "thyroid_cartilage", "trachea"}
    data = gzip.decompress((ROOT / f"public/{sex}-respiratory.bin").read_bytes())
    result = {}
    offset = 0
    for item in json.loads((ROOT / f"public/{sex}.json").read_text()):
        if item["system"] != "respiratory":
            continue
        n, t = struct.unpack_from("<II", data, offset)
        if item["name"] in names:
            v = np.frombuffer(data, "<f4", 3 * n, offset + 8).reshape(-1, 3)
            faces = np.frombuffer(data, "<u4", 3 * t, offset + 8 + 12 * n).reshape(
                -1, 3
            )
            result[item["name"]] = trimesh.Trimesh(
                v.astype(float) * 1000, faces, process=False
            )
        offset += 8 + 12 * (n + t)
    assert offset == len(data) and set(result) == names
    return result


def source():
    result = {}
    for path, digest in json.loads((ROOT / "tools/neck.json").read_text()).items():
        file = fetch(path)
        if hashlib.sha256(file.read_bytes()).hexdigest() != digest:
            raise ValueError(f"Source checksum mismatch for {path}")
        mesh = trimesh.load_mesh(file, process=False, maintain_order=True)
        mesh.vertices = mesh.vertices[:, [0, 2, 1]] * [1, 1, -1]
        result[Path(path).stem.split("_")[0]] = mesh
    return result


def refine(mesh):
    """Split long edges with shared midpoints before the nonlinear fit."""
    v, f = np.asarray(mesh.vertices), np.asarray(mesh.faces)
    while True:
        lengths = np.linalg.norm(v[f] - v[np.roll(f, -1, axis=1)], axis=2)
        active = lengths.max(1) > 2.5
        if not active.any():
            return trimesh.Trimesh(v, f, process=False)
        chosen = np.argmax(lengths[active], axis=1)
        rows = np.arange(len(chosen))
        a, b, c = (f[active][rows, (chosen + i) % 3] for i in range(3))
        edges, ids = np.unique(
            np.sort(np.stack([a, b], axis=1), axis=1), axis=0, return_inverse=True
        )
        mid = len(v) + ids
        v = np.vstack([v, v[edges].mean(1)])
        f = np.vstack(
            [f[~active], np.stack([a, mid, c], axis=1), np.stack([mid, b, c], axis=1)]
        )


def fit(sex, meshes):
    airway = reference(sex)
    cx, cy, cz = airway["cricoid_cartilage"].bounds.mean(0)
    levels = np.arange(-35, 24)
    angles = np.linspace(-np.pi, np.pi, 361)
    rays = np.stack([np.cos(angles), np.sin(angles)])
    radii, origins = [], []
    for h in levels:
        sections = [
            trimesh.intersections.mesh_plane(m, [0, 1, 0], [0, cy + h, 0])
            for m in airway.values()
        ]
        points = np.concatenate(sections).reshape(-1, 3)[:, [0, 2]]
        origin = np.array([cx, cz + np.interp(h, [-35, -18, 0, 23], [-16, -10, 0, 0])])
        hull = ConvexHull(points - origin)
        planes = hull.equations
        assert planes[:, 2].max() < 0
        radii.append(1 / ((planes[:, :2] @ rays) / -planes[:, 2, None]).max(0))
        origins.append(origin[1])
    field = RegularGridInterpolator(
        (levels, angles), gaussian_filter(radii, [1, 2], mode=("nearest", "wrap"))
    )
    mask = np.unpackbits(
        np.frombuffer(
            gzip.decompress((ROOT / f"public/{sex}-envelope.bin").read_bytes()),
            np.uint8,
        )
    ).reshape(144, 640, 384)
    raw = RegularGridInterpolator((levels, angles), radii)
    center = meshes["FJ2440"].bounds.mean(0)
    guard = trimesh.collision.CollisionManager()
    for name, model in airway.items():
        guard.add_object(name, model)
    data = bytearray()
    for key, mesh in meshes.items():
        if key < "FJ3670":
            continue
        x, y, z = (mesh.vertices - center).T
        h = y - 6
        z = z + 5
        angle = np.arctan2(z, x)
        r = np.hypot(x, z)
        # Smooth lower bound around the airway, retaining radial depth ordering.
        floor = field((h, angle)) + 1.8
        radius = floor + (r - 7) * 0.78
        v = np.stack(
            [
                cx + radius * np.cos(angle),
                cy + h,
                np.interp(h, levels, origins) + radius * np.sin(angle),
            ],
            axis=1,
        )
        i, j, k = np.floor((v + [576, 960, 240]) / 3).astype(int).T
        print(
            sex,
            key,
            "outside",
            (~mask[k, j, i].astype(bool)).sum(),
            "radial gap",
            round((radius - raw((h, angle))).min(), 2),
        )
        surface = trimesh.Trimesh((v / 1000).astype("<f4"), mesh.faces, process=False)
        surface.vertices *= 1000
        if not mask[k, j, i].all() or guard.in_collision_single(surface):
            raise ValueError(f"{sex} {key}: outside envelope or touching airway")
        print("Triangle clearance (mm)", round(guard.min_distance_single(surface), 3))
        data.extend(struct.pack("<II", len(v), len(mesh.faces)))
        data.extend(np.asarray(v / 1000, "<f4").tobytes())
        data.extend(np.asarray(mesh.faces, "<u4").tobytes())
    (ROOT / f"public/{sex}-neck.bin").write_bytes(gzip.compress(data, mtime=0))


if __name__ == "__main__":
    meshes = source()
    for key in meshes:
        if key >= "FJ3670":
            meshes[key] = refine(meshes[key])
    for sex in "fm":
        fit(sex, meshes)
    records = []
    for path in json.loads((ROOT / "tools/neck.json").read_text()):
        key, _, code, label = Path(path).stem.split("_", 3)
        if key < "FJ3670":
            continue
        name = label.lower().replace(" ", "_")
        family = "parathyroid_glands" if "parathyroid" in name else "thyroid_gland"
        records.append(
            dict(
                key=key,
                id="FMA:" + code[3:],
                label=label,
                name=name,
                path=[family, name],
                external=True,
                region="neck",
                system="endocrine",
            )
        )
    (ROOT / "src/neck.json").write_text(
        json.dumps(records, indent=2) + "\n", newline="\n"
    )
