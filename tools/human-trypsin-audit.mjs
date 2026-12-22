import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const crystal = readFileSync("release/7QE8.pdb");
if (
  createHash("sha256").update(crystal).digest("hex") !==
  "fe0426ba0bf181ac790539b912aca6063228da207005c5c9a432de661fab9204"
)
  throw Error("Unexpected 7QE8 coordinates");

const inhibitor = crystal
  .toString("ascii")
  .split(/\r?\n/)
  .flatMap((line) => {
    if (
      !line.startsWith("ATOM") ||
      line[21] !== "D" ||
      ![" ", "A"].includes(line[16]) ||
      line[26] !== " " ||
      line.slice(76, 78).trim() === "H"
    )
      return [];
    return [
      {
        label: [
          line.slice(17, 20),
          "D",
          line.slice(22, 26).trim(),
          line.slice(12, 16).trim(),
        ].join(" "),
        position: [30, 38, 46].map((start) =>
          Number(line.slice(start, start + 8)),
        ),
      },
    ];
  });

const audit = {};
for (const stage of ["humanAcylation", "humanDeacylation"]) {
  const model = JSON.parse(readFileSync("src/" + stage + "Scan.json"));
  // Use the entire modeled predecessor to exclude departed ligand atoms too.
  const acyl = JSON.parse(readFileSync("src/humanAcylationScan.json"));
  const omitted = inhibitor.filter(({ label }) => !acyl.labels.includes(label));
  audit[stage] = model.frames.map(({ points }) => {
    let nearest = { distance: Infinity };
    for (const index of model.restored) {
      for (const { label, position } of omitted) {
        const distance = Math.hypot(
          ...points[index].map(
            (v, axis) => v + model.origin[axis] - position[axis],
          ),
        );
        if (distance < nearest.distance) nearest = { index, label, distance };
      }
    }
    return { ...nearest, distance: Number(nearest.distance.toFixed(5)) };
  });
}
writeFileSync("src/humanTrypsinAudit.json", JSON.stringify(audit) + "\n");
writeFileSync(
  "docs/human-trypsin-contacts.csv",
  [
    "Stage,Frame,Catalytic atom (1-based),Omitted crystal atom,Distance (A)",
    ...Object.entries(audit).flatMap(([stage, rows]) =>
      rows.map((row, i) =>
        [stage, i, row.index + 1, row.label, row.distance].join(","),
      ),
    ),
  ].join("\n") + "\n",
);
