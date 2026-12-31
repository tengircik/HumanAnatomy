"""Check section unions and multiply covered areas with GEOS via Shapely 2."""

import argparse
import csv
import json
import math
import subprocess
from collections import Counter

from shapely import (
    MultiLineString,
    build_area,
    MultiPolygon,
    Polygon,
    STRtree,
    union_all,
)


def bridge_reference(lines, tolerance=25e-6):
    """Connect unique open ends directly, without using runtime midpoint corrections."""
    degrees = Counter(tuple(point) for line in lines for point in line)
    if any(n > 2 for n in degrees.values()):
        raise ValueError("Branched liver outline")
    ends = [p for p, n in degrees.items() if n == 1]
    bridges = []
    for p in ends:
        matches = [q for q in ends if q != p and math.dist(p, q) <= tolerance]
        if len(matches) != 1:
            raise ValueError("Ambiguous liver bridge")
        if p < matches[0]:
            bridges.append([p, matches[0]])
    outline = MultiLineString(lines + bridges)
    region = build_area(outline)
    if region.is_empty or not region.is_valid or not region.boundary.equals(outline):
        raise ValueError("Incomplete liver bridge polygon")
    return region


def check(row):
    shapes = [
        MultiPolygon([Polygon(r[0], r[1:]) for r in polygons])
        for polygons in row["sets"]
    ]
    if len(shapes) < 2:
        return "", "", "Not multiple"
    if not all(s.is_valid for s in shapes):
        return "", "", "Invalid input"
    tree = STRtree(shapes)
    pairs = [
        s.intersection(shapes[j])
        for i, s in enumerate(shapes)
        for j in tree.query(s)
        if j > i
    ]
    union = union_all(shapes).area * 1e4
    overlap = union_all(pairs).area * 1e4
    status = "Withheld"
    if row["cm2"] is not None:
        matches = all(
            math.isclose(a, b, abs_tol=1e-6, rel_tol=1e-7)
            for a, b in [(row["cm2"], union), (row["shared"], overlap)]
        )
        status = "Agreement" if matches else "Review"
    return round(union, 9), round(overlap, 9), status


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--parts", action="store_true", help="Audit knee, liver and renal groups"
    )
    parts = parser.parse_args().parts
    command = ["node", "tools/section-groups.mjs"]
    if parts:
        command.append("--parts")
    output = "docs/section-parts.csv" if parts else "docs/section-groups.csv"
    counts = Counter()
    rows = []
    hepatic = []
    with subprocess.Popen(command, stdout=subprocess.PIPE, encoding="utf-8") as process:
        for line in process.stdout:
            r = json.loads(line)
            reference = None
            for segments, polygons, area in zip(
                r["lines"], r["sets"][len(r["sets"]) - r["joined"] :],
                r["joinedAreas"], strict=True
            ):
                expected = build_area(MultiLineString(segments))
                actual = MultiPolygon([Polygon(poly[0], poly[1:]) for poly in polygons])
                if expected.is_empty or not actual.is_valid or not expected.is_valid:
                    raise ValueError("Invalid joined geometry")
                if expected.symmetric_difference(actual).area * 1e4 > 1e-5:
                    raise ValueError((r["name"], "Joined region mismatch"))
                reference = expected.area * 1e4
                if not math.isclose(area, reference, abs_tol=1e-5, rel_tol=1e-7):
                    raise ValueError((r["name"], "Joined area mismatch"))
            if parts and r["name"] == "liver_segments":
                if len(r["sets"]) != r["joined"] or r["joined"] > 1:
                    raise ValueError("Check liver contour count")
                closed = bool(r["joined"]) and not r["invalid"]
                difference = None
                if closed:
                    bridged = bridge_reference(r["rawLiver"])
                    difference = bridged.symmetric_difference(actual).area * 1e4
                    if difference > 0.001:
                        raise ValueError(("Liver closure sensitivity", difference))
                hepatic.append([
                    r["sex"], r["axis"], r["fraction"], r["recovered"], r["invalid"],
                    round(r["joinedAreas"][0], 7) if closed else "",
                    round(reference, 7) if closed else "",
                    "Closed" if closed else "Withheld",
                    round(r["gapMicrometres"], 6) if closed else "",
                    round(difference, 9) if closed else "",
                ])
            union, overlap, status = check(r)
            counts[status] += 1
            rows.append(
                [
                    r["sex"],
                    r["name"],
                    r["axis"],
                    r["fraction"],
                    round(r["offset"] * 1000, 6),
                    len(r["sets"]),
                    r["invalid"],
                    r["cm2"],
                    r["shared"],
                    union,
                    overlap,
                    status,
                    r["joined"],
                    r["recovered"],
                ]
            )
        if process.wait():
            raise RuntimeError("Section export failed")
    with open(output, "w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file, lineterminator="\n")
        writer.writerow(
            [
                "Assembly",
                "Source group",
                "Axis",
                "Fraction",
                "Offset mm",
                "Filled",
                "Invalid",
                "Union cm2",
                "Overlap cm2",
                "GEOS union cm2",
                "GEOS overlap cm2",
                "Result",
                "Joined cuts",
                "Joined traces",
            ]
        )
        writer.writerows(rows)
    if parts:
        if len(hepatic) != 18:
            raise ValueError("Missing hepatic planes")
        with open("docs/liver-sections.csv", "w", newline="", encoding="utf-8") as file:
            writer = csv.writer(file, lineterminator="\n")
            writer.writerow(["Assembly", "Axis", "Fraction", "Joined traces",
                             "Open traces", "Area cm2", "GEOS area cm2", "Status",
                             "Maximum corrected gap um", "Bridge symmetric difference cm2"])
            writer.writerows(hepatic)
    print(counts, len(rows))
    if (
        counts["Review"]
        or counts["Invalid input"]
        or counts["Withheld"]
        or not counts["Agreement"]
    ):
        raise ValueError("Review section group audit")


if __name__ == "__main__":
    main()
