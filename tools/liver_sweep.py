"""Check every interior slider position for the unposed full-detail liver."""

import csv
import json
import math
import subprocess
from contextlib import contextmanager
from pathlib import Path
import sys

from shapely import MultiLineString, MultiPolygon, Polygon, build_area, union_all
from section_groups import bridge_reference


@contextmanager
def source():
    if len(sys.argv) == 2:
        with open(sys.argv[1], encoding="utf-8") as stream:
            yield stream
    else:
        with subprocess.Popen(
            ["node", "tools/section-groups.mjs", "--liver-sweep"],
            stdout=subprocess.PIPE,
            encoding="utf-8",
        ) as process:
            yield process.stdout
            if process.wait():
                raise RuntimeError("Section extraction failed")


def verify(r, sensitivity):
    if r["invalid"]:
        return "Open"
    if not r["sets"]:
        return "Empty"
    composites = []
    for lines, polygons, cm2 in zip(
        r["lines"],
        r["sets"][len(r["sets"]) - r["joined"] :],
        r["joinedAreas"],
        strict=True,
    ):
        region = build_area(MultiLineString(lines))
        actual = MultiPolygon([Polygon(p[0], p[1:]) for p in polygons])
        composites.append(actual)
        if region.is_empty or not region.is_valid or not actual.is_valid:
            return "Invalid"
        if (
            not math.isclose(region.area * 1e4, cm2, abs_tol=1e-5, rel_tol=1e-7)
            or region.symmetric_difference(actual).area * 1e4 > 1e-5
        ):
            return "Disagreement"
    if r["gapMicrometres"]:
        # Reconstruct from raw endpoints without using midpoint adjustments.
        direct = bridge_reference(r["rawLiver"], 75e-6 if r["sex"] == "m" else 1e-9)
        difference = direct.symmetric_difference(union_all(composites)).area * 1e4
        sensitivity.append((difference, r["sex"], r["axis"], r["fraction"]))
        if difference > 0.001:
            return "Disagreement"
    return "Joined" if r["joined"] else "Single surfaces"


def main():
    runs = []
    sensitivity = []
    expected = (
        (sex, axis, i) for sex in "fm" for axis in "xyz" for i in range(1, 1000)
    )
    with source() as stream:
        for (sex, axis, i), line in zip(expected, stream, strict=True):
            r = json.loads(line)
            if (r["sex"], r["axis"], r["fraction"], r["name"]) != (
                sex,
                axis,
                i / 1000,
                "liver_segments",
            ):
                raise ValueError("Unexpected plane")
            try:
                status = verify(r, sensitivity)
            except ValueError as exc:
                raise ValueError((sex, axis, i, str(exc))) from exc
            if not runs or runs[-1][:3] != [sex, axis, status]:
                runs.append([sex, axis, status, i / 10, i / 10, 0])
            runs[-1][4] = i / 10
            runs[-1][5] += 1
    with Path("docs/liver-sweep.csv").open("w", newline="") as file:
        writer = csv.writer(file, lineterminator="\n")
        writer.writerow(
            ["Assembly", "Axis", "Status", "First percent", "Last percent", "Positions"]
        )
        writer.writerows(runs)
    print(
        "Direct bridge checks",
        len(sensitivity),
        "Largest difference",
        max(sensitivity, default=None),
    )
    for sex in "fm":
        for status in sorted(set(r[2] for r in runs)):
            print(
                sex, status, sum(r[5] for r in runs if r[0] == sex and r[2] == status)
            )
    if any(r[2] in {"Disagreement", "Invalid", "Empty"} for r in runs):
        raise ValueError("Review sweep results")


if __name__ == "__main__":
    main()
