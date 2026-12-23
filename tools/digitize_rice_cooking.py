"""Digitize mean bars in Liu et al. Figure 1 from the pinned OA JPEG."""

from hashlib import sha256
import json
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parents[1]
source = root / "release/rice884-fig1.jpg"
digest = "caa72893c5ef0ffe0bfd18192182d023b140b8495dc3d7693a3355e2a07ef1a0"
if sha256(source.read_bytes()).hexdigest() != digest:
    raise ValueError("Unexpected Figure 1 bytes")
image = Image.open(source).convert("L")
centers = [132, 168, 234, 270, 335, 371, 437, 473, 538, 574, 640, 675]
labels = [
    "Raw",
    "Washed",
    "Soaked",
    "Normal cooking",
    "Pressure cooking",
    "Microwave cooking",
]
rows = []
for cultivar, zero, eighty, approximate_tops in [
    ("X2", 487, 54.5, [205, 132, 196, 129, 197, 128, 231, 190, 240, 188, 234, 191]),
    ("T15", 974, 580.5, [678, 597, 672, 598, 672, 596, 727, 664, 745, 667, 734, 658]),
]:
    tops = []
    for center, guess in zip(centers, approximate_tops, strict=True):
        # Count the full-width dark stroke. Error-bar caps are narrower.
        top = next(
            y
            for y in range(guess - 3, guess + 4)
            if sum(
                image.getpixel((x, y)) < 115 for x in range(center - 11, center + 12)
            )
            == 23
        )
        tops.append(top)
    for index, name in enumerate(labels):
        first, last = tops[2 * index : 2 * index + 2]
        rows.append([cultivar, name, first, last, zero, eighty])
(root / "src/riceCookingData.json").write_text(
    json.dumps(rows, separators=(",", ":")) + "\n", newline="\n"
)
