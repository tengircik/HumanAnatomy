import { profiles } from "./content.js";

function side(d) {
  for (const name of [d.name, ...d.path.slice().reverse(), d.label || ""]) {
    const left = /(^|[_ ])left([_ ]|$)|_L$/i.test(name);
    const right = /(^|[_ ])right([_ ]|$)|_R$/i.test(name);
    if (left !== right) return left ? "left" : "right";
  }
  return "";
}

function source(d) {
  if (d.name === "thyroid_gland" || d.illustrative || d.schematic)
    return "Teaching model";
  if (d.external) return "BodyParts3D 4.3";
  return d.legacy ? "HRA 1.5" : "HRA 1.10";
}

// A shared term is a candidate only. Ambiguous matches must remain explicit.
export function register(views, family, title) {
  const rows = views.flatMap((v) =>
    v.meshes.map(({ userData: d }, i) => {
      const group = family(d);
      return {
        body: v.sex === "f" ? "Female" : "Male",
        index: i + 1,
        system: d.system,
        surface: title(d.name),
        group: title(group),
        groupTerm: profiles[group]?.[0] || "",
        laterality: side(d),
        source: source(d),
        sourceLabel: d.label || "",
        ontologyId: /^[A-Za-z]+:\d+$/.test(d.id) ? d.id : "",
        mirrored: !!d.mirror,
        path: d.path.join(" / "),
      };
    }),
  );
  const buckets = new Map();
  const key = (r) =>
    JSON.stringify([
      r.system,
      r.group,
      r.ontologyId || r.surface,
      r.laterality,
    ]);
  for (const row of rows) {
    const id = key(row);
    if (!buckets.has(id)) buckets.set(id, { Female: [], Male: [] });
    buckets.get(id)[row.body].push(row.index);
  }
  for (const row of rows) {
    const pair = buckets.get(key(row)),
      other = pair[row.body === "Male" ? "Female" : "Male"];
    row.match = !other.length
      ? "Unmatched"
      : other.length > 1 || pair[row.body].length > 1
        ? "Ambiguous"
        : row.ontologyId
          ? "ID candidate"
          : "Name candidate";
    row.otherIndex = row.match.endsWith("candidate") ? other[0] : "";
  }
  return rows;
}

export function csv(rows) {
  const keys = Object.keys(rows[0]);
  const quote = (value) => {
    let s = String(value);
    if (/^[=+@-]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  return (
    "\ufeff" +
    [
      keys.join(","),
      ...rows.map((row) => keys.map((k) => quote(row[k])).join(",")),
    ].join("\r\n")
  );
}
