"""Extract regional cell types from pinned HuBMAP ASCT+B tables (CC BY 4.0)."""

import csv
import hashlib
import io
import json
import re
import tempfile
from pathlib import Path
from urllib.request import urlopen

base = "https://cdn.humanatlas.io/digital-objects/asct-b/"
cache = Path(tempfile.gettempdir()) / "atlas_cells_v07"
cache.mkdir(exist_ok=True)
credits = [
    "# Cell type catalogue",
    "",
    "HuBMAP Human Reference Atlas, [ASCT+B tables](https://humanatlas.io/asctb-tables), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The table below credits the original contributors and links to each pinned distribution. The app groups rows by cell name and identifier, retaining up to three example markers and anatomical lookup keys. Some names are author-defined subtypes without a Cell Ontology identifier. Marker examples are illustrative and cannot establish identity on their own.",
    "",
    "Run `python tools/catalog.py` to reproduce the catalogue from the checksummed files in `tools/tables.json`. The anatomical keys use source identifiers and normalized names. The application labels broader table matches separately from regional matches. The tables provide annotations only. Rendered cell geometry is independent of this catalogue.",
    "",
    "| Table | Authors |",
    "| --- | --- |",
]
catalog = {}
for key, (source, checksum) in json.loads(
    Path("tools/tables.json").read_text()
).items():
    path = cache / (key + ".csv")
    if not path.exists():
        path.write_bytes(urlopen(base + source, timeout=60).read())
    raw = path.read_bytes()
    if hashlib.sha256(raw).hexdigest() != checksum:
        raise ValueError(key)
    rows = csv.reader(io.StringIO(raw.decode("utf-8-sig"), newline=""))
    authors = ""
    for row in rows:
        if not row:
            continue
        if row[0].startswith("Author Name"):
            authors = row[1].replace("|", ",").strip()
        if row[0] == "AS/1":
            header = [k.strip() for k in row]
            break
    assert authors, key
    credits.append(f"| [{key} {source.split('/')[1]}]({base}{source}) | {authors} |")
    table = {"version": source.split("/")[1], "cells": [], "regions": {}}
    cells = {}
    for rawrow in rows:
        if not rawrow:
            continue
        fields = {h: v.strip() for h, v in zip(header, rawrow) if v.strip()}
        ct = [h for h in fields if re.fullmatch(r"CT/\d+", h)]
        if not ct:
            continue
        col = ct[-1]
        name = fields[col]
        if name.lower() in ("noct", "nolink", "n/a", "na", "none"):
            continue
        code = fields.get(col + "/ID", "")
        if not re.fullmatch("CL:[0-9]+", code):
            code = ""
        keyid = (name.lower(), code)
        if keyid not in cells:
            cells[keyid] = len(cells)
            markers = [
                v
                for h, v in fields.items()
                if re.fullmatch(r"B(Gene|Protein)/\d+", h) and len(v) < 45
            ][:3]
            table["cells"].append([name, code, markers])
        for h, v in fields.items():
            if re.fullmatch(r"AS/\d+(/(LABEL|ID))?", h):
                idx = (
                    v.lower()
                    if h.endswith("/ID")
                    else re.sub("[^a-z0-9]+", " ", v.lower()).strip()
                )
                if idx and idx not in ("nolink", "na", "not found"):
                    table["regions"].setdefault(idx, set()).add(cells[keyid])
    table["regions"] = {
        k: sorted(v) for k, v in table["regions"].items() if len(v) < len(cells)
    }
    catalog[key] = table
print(len(catalog), sum(len(v["cells"]) for v in catalog.values()))
Path("src/catalog.json").write_text(
    json.dumps(catalog, separators=(",", ":")) + "\n", encoding="utf8", newline="\n"
)
Path("docs/CELLS.md").write_text(
    "\n".join(credits) + "\n", encoding="utf8", newline="\n"
)
