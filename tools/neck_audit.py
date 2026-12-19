"""Measure contacts and open edges in the exact packed neck bundles."""

import csv
import gzip
import json
import struct
import numpy as np
import trimesh
from neck import ROOT, reference

# These are contacts in the source template. Confirmation of a contact
# does not establish that the depth of overlap is anatomically correct.
LOBE_LINKS = {
    "FJ3670": {"FJ3671", "FJ3672"},
    "FJ3673": {"FJ3671"},
    "FJ3674": {"FJ3671"},
    "FJ3675": {"FJ3672"},
    "FJ3676": {"FJ3672"},
}
EXPECTED = {frozenset((a, b)) for a, targets in LOBE_LINKS.items() for b in targets}


def unpack(sex):
    raw = gzip.decompress((ROOT / f"public/{sex}-neck.bin").read_bytes())
    cursor = 0
    glands = {}
    for item in json.loads((ROOT / "src/neck.json").read_text()):
        n, t = struct.unpack_from("<II", raw, cursor)
        points = np.frombuffer(raw, "<f4", 3 * n, cursor + 8).reshape(-1, 3)
        faces = np.frombuffer(raw, "<u4", 3 * t, cursor + 8 + 12 * n).reshape(-1, 3)
        cursor += 8 + 12 * (n + t)
        if faces.max() >= n or not np.isfinite(points).all():
            raise ValueError(item["key"])
        m = trimesh.Trimesh(points.astype(float) * 1000, faces, process=False)
        m.merge_vertices()
        glands[item["key"]] = m
    if cursor != len(raw) or len(glands) != 7:
        raise ValueError("Unexpected neck bundle")
    return glands


def audit(sex):
    glands = unpack(sex)
    airway = reference(sex)
    observed = set()
    rows = []
    for key, mesh in glands.items():
        guard = trimesh.collision.CollisionManager()
        guard.add_object(key, mesh)
        counts = np.bincount(mesh.edges_unique_inverse)
        if np.any(counts > 2):
            raise ValueError(f"{key} nonmanifold edge")
        for label, other in {**glands, **airway}.items():
            if key == label:
                continue
            distance = guard.min_distance_single(other)
            if not np.isfinite(distance):
                raise ValueError("Invalid separation")
            contact = guard.in_collision_single(other)
            if contact:
                observed.add(frozenset((key, label)))
            rows.append(
                [
                    sex,
                    key,
                    len(mesh.faces),
                    int(np.sum(counts == 1)),
                    label,
                    f"{distance:.5f}",
                    "Review contact" if contact else "Separated",
                ]
            )
    if observed != EXPECTED:
        raise ValueError(f"Changed contact set in {sex}: {observed ^ EXPECTED}")
    return rows


if __name__ == "__main__":
    rows = [row for sex in "fm" for row in audit(sex)]
    with (ROOT / "docs/neck-audit.csv").open("w", newline="") as output:
        writer = csv.writer(output, lineterminator="\n")
        writer.writerow(
            [
                "Assembly",
                "Template",
                "Triangles",
                "Boundary edges",
                "Other mesh",
                "Minimum triangle distance mm",
                "Review status",
            ]
        )
        writer.writerows(rows)
    print(len(rows), "directed comparisons across two assemblies")
