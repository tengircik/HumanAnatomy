"""Fetch unchanged microscopic fields from the pinned source manifests."""
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
from urllib.request import Request, urlopen
from time import sleep
from hashlib import sha256

folder = Path("public/fields")
folder.mkdir(exist_ok=True)


def fetch(job):
    path, url = job
    if path.exists():
        return
    request = Request(url, headers={"User-Agent": "HumanAnatomy/0.15 (https://github.com/tengircik/HumanAnatomy)"})
    for attempt in range(3):
        try:
            with urlopen(request, timeout=30) as response:
                data = response.read()
            if not data.startswith((b"\xff\xd8", b"\x89PNG")):
                raise ValueError(url)
            path.write_bytes(data)
            return
        except Exception:
            if attempt == 2:
                raise
            sleep(2 ** attempt)


jobs = []
for key, field in json.loads(Path("src/fields.json").read_text()).items():
    if "file" in field:
        jobs.append((folder / field["file"], field["url"]))
        continue
    for i in range(9):
        x, y = field["x"] + i % 3, field["y"] + i // 3
        url = f'{field["dzi"][:-4]}_files/{field["z"]}/{x}_{y}.jpg'
        jobs.append((folder / f"{key}-{i}.jpg", url))

with ThreadPoolExecutor(5) as pool:
    list(pool.map(fetch, jobs))
checksums = {p.name: sha256(p.read_bytes()).hexdigest() for p, _ in jobs}
manifest = Path("tools/fields.sha256.json")
if manifest.exists() and json.loads(manifest.read_text()) != checksums:
    raise ValueError("Microscopy checksums differ from the pinned set")
manifest.write_bytes((json.dumps(checksums, indent=2, sort_keys=True) + "\n").encode())
