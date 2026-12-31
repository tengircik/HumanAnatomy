import { packager } from "@electron/packager";
import { mkdir, mkdtemp, cp, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
await mkdir("release", { recursive: true });
const dir = await mkdtemp("release/stage-");

for (const file of [
  "desktop.cjs",
  "dist",
  "docs/DATA.md",
  "docs/SCIENCE.md",
  "docs/calibration.csv",
  "docs/lipolysis.csv",
  "docs/egg-assays.csv",
  "docs/egg-trypsin.csv",
  "docs/scan-forces.csv",
  "docs/human-trypsin-contacts.csv",
  "docs/pasta-protein.csv",
  "docs/rice-protein.csv",
  "docs/rice-cooking.csv",
  "docs/bread-gastric.csv",
  "docs/starch-short-products.csv",
  "docs/intestinal-starch.csv",
  "docs/gastric-starch-fit.csv",
  "docs/section-audit.csv",
  "docs/section-groups.csv",
  "docs/section-parts.csv",
  "docs/liver-sections.csv",
  "docs/liver-sweep.csv",
  "docs/amylase-scan.csv",
  "docs/trypsin-scan.csv",
  "docs/acylation-scan.csv",
  "docs/deacylation-scan.csv",
  "docs/elastase-scan.csv",
  "docs/neck-audit.csv",
  "docs/microscopy-coverage.csv",
  "docs/pocket-audit.csv",
  "docs/CELLS.md",
])
  await cp(file, dir + "/" + file, { recursive: true });
const { name, main, version } = require("../package.json");
await writeFile(dir + "/package.json", JSON.stringify({ name, main, version }));
console.log(
  await packager({
    dir,
    name: "HumanAnatomy",
    platform: "win32",
    arch: "x64",
    out: process.argv.includes("--versioned")
      ? `release/${version}`
      : "release",
    overwrite: true,
    prune: false,
    electronVersion: require("electron/package.json").version,
  }),
);
