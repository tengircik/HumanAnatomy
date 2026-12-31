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
for (const stage of [
  "humanAcylation",
  "humanDeacylation",
  "humanAcylationWall",
  "humanDeacylationWall",
]) {
  const model = JSON.parse(readFileSync("src/" + stage + "Scan.json"));
  // Use the entire modeled predecessor to exclude departed ligand atoms too.
  const acyl = JSON.parse(readFileSync("src/humanAcylationScan.json"));
  const omitted = inhibitor.filter(({ label }) => !acyl.labels.includes(label));
  audit[stage] = model.frames.map(({ points }) => {
    const contacts = model.restored.map((index) => {
      let best;
      for (const { label, position } of omitted) {
        const point = position.map((v, axis) =>
          Number((v - model.origin[axis]).toFixed(3)),
        );
        const measure = (xyz) => Math.hypot(...xyz.map((v, i) => v - point[i]));
        const distance = measure(points[index]);
        if (!best || distance < best.distance) {
          const deposited = model.deposited[index];
          best = {
            index,
            label,
            point,
            distance,
            crystal: deposited ? Number(measure(deposited).toFixed(5)) : null,
          };
        }
      }
      if (!best) throw Error("Missing SPINK1 coordinates");
      return { ...best, distance: Number(best.distance.toFixed(5)) };
    });
    const { index, label, distance } = contacts.reduce((a, b) =>
      a.distance < b.distance ? a : b,
    );
    return { index, label, distance, contacts };
  });
}
writeFileSync("src/humanTrypsinAudit.json", JSON.stringify(audit) + "\n");
writeFileSync(
  "docs/human-trypsin-contacts.csv",
  [
    "Stage,Frame,Catalytic atom (1-based),Omitted crystal atom,Distance (A),Same pair in 7QE8 (A),Nearest overall",
    ...Object.entries(audit).flatMap(([stage, rows]) =>
      rows.flatMap((row, i) =>
        row.contacts.map((c) =>
          [
            stage,
            i,
            c.index + 1,
            c.label,
            c.distance,
            c.crystal ?? "",
            c.index === row.index,
          ].join(","),
        ),
      ),
    ),
  ].join("\n") + "\n",
);
