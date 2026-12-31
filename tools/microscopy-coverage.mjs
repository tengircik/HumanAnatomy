// Regenerate an auditable list of cell references and missing subtype evidence.
import { writeFileSync } from "node:fs";
import { fieldSelection, reference } from "../src/fields.js";
import { profiles } from "../src/cellProfiles.js";
import catalog from "../src/catalog.json" with { type: "json" };
import fields from "../src/fields.json" with { type: "json" };

const lines = [
  [
    "Collection",
    "Table",
    "Cell",
    "Ontology ID",
    "Reference basis",
    "Field",
    "Source annotation",
    "Source",
  ],
];
function add(kind, table, label, cl, basis, key) {
  const field = fields[key];
  if (!field) throw Error("Missing field for " + label);
  lines.push([kind, table, label, cl, basis, key, field.label, field.source]);
}
for (const [key, [name]] of Object.entries(profiles)) {
  add("3D model", key, name, "", "Selected example", reference(key));
}
let matches = 0,
  markers = 0,
  regions = 0,
  total = 0;
for (const [table, { cells }] of Object.entries(catalog)) {
  for (const [name, id] of cells) {
    const { id: field, basis } = fieldSelection(table, name, id);
    const region = basis === "region";
    const term = basis === "named";
    regions += Number(region);
    const stained = term && !!fields[field].immunostain;
    matches += Number(term && !stained);
    markers += Number(stained);
    total++;
    add(
      "ASCT+B",
      table,
      name,
      id,
      stained
        ? "Marker-stained field"
        : term
          ? "Name match"
          : region
            ? "Source region"
            : "Tissue context",
      field,
    );
  }
}
const quote = (value) => '"' + String(value).replaceAll('"', '""') + '"';
writeFileSync(
  "docs/microscopy-coverage.csv",
  lines.map((row) => row.map(quote).join(",")).join("\n") + "\n",
);
console.log({
  models: Object.keys(profiles).length,
  records: total,
  nameMatches: matches,
  markerFields: markers,
  sourceRegions: regions,
  tissueContext: total - matches - markers - regions,
});
