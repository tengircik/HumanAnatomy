"""Build a display tree from an H01 proofread SWC archive (see docs/DATA.md)."""

import sys
import zipfile
from pathlib import Path
import numpy as np

with zipfile.ZipFile(sys.argv[1]) as archive:
    data = np.loadtxt(archive.open("3955003482.0.swc"))
data = data[data[:, 0].argsort()]
assert np.array_equal(data[:, 0], np.arange(len(data)))
parent = data[:, 6].astype(int)
assert (parent == -1).sum() == 1
# Keep relative voxel coordinates. Center at the largest radius sample.
coords = data[:, 2:5]
coords -= coords[data[:, 5].argmax()].copy()
# Reduce straight runs and retain every branch point and terminal.
keep = np.bincount(parent[parent >= 0], minlength=len(data)) != 1
keep[parent < 0] = True
keep[data[:, 5].argmax()] = True
for node in np.flatnonzero(keep):
    prev = node
    i = parent[node]
    while i >= 0 and not keep[i]:
        if np.linalg.norm(coords[i] - coords[prev]) > 68:
            keep[i] = True
            prev = i
        i = parent[i]
indices = np.flatnonzero(keep)
links = parent[indices].copy()
while True:
    skip = (links >= 0) & ~keep[links]
    if not skip.any():
        break
    links[skip] = parent[links[skip]]
# Source grid units, radius in source units, remapped parent indices.
values = np.column_stack(
    [
        coords[indices],
        data[indices, 5],
        np.where(links < 0, -1, np.searchsorted(indices, links)),
    ]
)
assert abs(values).max() < 32767
Path("src/cortex.bin").write_bytes(values.round().astype("<i2").tobytes())
print(len(values), values.min(0), values.max(0))
