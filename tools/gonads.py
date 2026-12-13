"""Place four BodyParts3D meshes in approximate HRA male coordinates.
Adapted mesh data remain under CC BY-SA 2.1 JP, DBCLS.
"""
import json
from pathlib import Path
import urllib.request

revision = "fd527e6f4daf732fd814314d9257df5877b844bc"
root = f"https://media.githubusercontent.com/media/olivercase/body_parts_3d_api/{revision}/meshes/"
sources = [
    ("FJ3138_BP22947_FMA7212", "Left testis"),
    ("FJ3142_BP22902_FMA7211", "Right testis"),
    ("FJ3136_BP23180_FMA18257", "Left epididymis"),
    ("FJ3141_BP23020_FMA18256", "Right epididymis"),
]
result = []
for stem, label in sources:
    url = root + stem + "_" + label.replace(" ", "%20") + ".obj"
    vertices, indices = [], []
    for line in urllib.request.urlopen(url).read().decode().splitlines():
        if line.startswith("v "):
            x, y, z = map(float, line.split()[1:])
            vertices.extend([round(a / 1000, 8) for a in (x+1.5, z-786, -y-84)])
        if line.startswith("f "):
            indices.extend(int(a.split("/")[0])-1 for a in line.split()[1:])
    assert len(indices) % 3 == 0 and max(indices) < len(vertices)/3
    result.append(dict(label=label, id=stem.split("_")[-1].replace("FMA","FMA:"), vertices=vertices, indices=indices))
Path("src/gonads.json").write_text(json.dumps(result))
