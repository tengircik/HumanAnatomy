import { vesselSeries, vesselNames } from "./vesselSeries.js";
import { renalSeries, renalNames } from "./atlasParts.js";
import { atlasPart, pathCandidate, sourceConflict } from "./atlasParts.js";
import sharedPairs from "./sharedSurfaces.json" with { type: "json" };
import { profiles } from "./content.js";

// FIPAT TA2, part 4. Retain source labels alongside Latin terms.
const heartTerms = {
  "UBERON:0002084": "Ventriculus sinister",
  "UBERON:0002080": "Ventriculus dexter",
  "UBERON:0002079": "Atrium sinistrum",
  "UBERON:0002078": "Atrium dextrum",
  "UBERON:0002094": "Septum interventriculare",
  "UBERON:0002137": "Valva aortae",
  "UBERON:0002146": "Valva trunci pulmonalis",
  "UBERON:0002135": "Valva atrioventricularis sinistra",
  "UBERON:0002134": "Valva atrioventricularis dextra",
};
// TA2 part 3, 3285–3314. The atlas splits left S1+2 into two
// surfaces. Neither alone represents the combined TA2 segment.
const lungTerms = {
  L: {
    "FMA:7373": "anterius",
    "FMA:7374": "lingulare superius",
    "FMA:7375": "lingulare inferius",
    "FMA:7376": "superius",
    "FMA:7377": "basale mediale",
    "FMA:7378": "basale anterius",
    "FMA:7379": "basale laterale",
    "FMA:7380": "basale posterius",
  },
  R: {
    "FMA:7338": "apicale",
    "FMA:7339": "posterius",
    "FMA:7359": "anterius",
    "FMA:7361": "laterale",
    "FMA:7360": "mediale",
    "FMA:7366": "superius",
    "FMA:7365": "basale mediale",
    "FMA:7364": "basale anterius",
    "FMA:7363": "basale laterale",
    "FMA:7362": "basale posterius",
  },
};
export function surfaceLatin(d) {
  if (d.path[0] === "heart") return heartTerms[d.id] ?? "";
  if (d.system !== "respiratory" || d.path[0] !== "lungs") return "";
  const side = /^(?:left_)?lungs_([LR])$/.exec(d.path[1])?.[1];
  const term = lungTerms[side]?.[d.id];
  if (!term || !/bronchopulmonary segment$/i.test(d.label)) return "";
  return (
    "Segmentum " + term + " pulmonis " + (side === "L" ? "sinistri" : "dextri")
  );
}

// The deposited HRA term is broad. This crosswalk is specific to these two
// meshes and never asserts global equivalence between the source identifiers.
export function candidateTerm(d) {
  if (d.name !== "manubrium" || d.system !== "skeletal") return "";
  if (d.sex === "f" && d.path[0] === "manubrium" && d.id === "UBERON:2001553")
    return "UBERON:0002205";
  if (
    d.sex === "m" &&
    d.path[0] === "thoracic_cage" &&
    d.id === "FMA:7486" &&
    d.key === "FJ3290"
  )
    return "UBERON:0002205";
  return "";
}

// The two pinned Allen assemblies share these specific subdivisions.
// Their parent term alone cannot distinguish the anterior and posterior parts.
export function orbitalTemplate(d) {
  if (
    d.system !== "nervous" ||
    d.id !== "UBERON:0002644" ||
    d.path[0] !== "Allen_brain" ||
    d.path.length !== 3 ||
    d.path[2] !== d.name ||
    !/^Allen_(anterior|posterior)_intermediate_orbital_gyrus_[LR]$/.test(
      d.name,
    ) ||
    d.path[1]?.toLowerCase() !==
      "allen_brain_hemisphere_" + d.name.slice(-1).toLowerCase()
  )
    return "";
  return d.name;
}

// Limit finer distinctions to the two deposited path conventions.
function subdivision(d) {
  const path = d.path,
    side = d.name.slice(-1);
  if (!["L", "R"].includes(side) || path.at(-1) !== d.name) return "";
  if (path[0] === "pelvis" && d.system === "skeletal") {
    const bone = path[1],
      tissue = { "UBERON:0001439": "compact", "UBERON:0002483": "spongy" }[
        d.id
      ];
    if (
      tissue &&
      ["ilium", "pubis", "ischium"].includes(bone) &&
      ((path.length === 4 && path[2] === bone + "_" + tissue + "_bone") ||
        (d.legacy && path.length === 3 && bone !== "ilium")) &&
      d.name === bone + "_" + tissue + "_bone_" + side
    )
      return bone;
  }
  if (
    path[0] === "lungs" &&
    d.system === "respiratory" &&
    d.id === (side === "L" ? "UBERON:0004887" : "UBERON:0004888")
  ) {
    if (
      !["lungs_" + side, ...(side === "L" ? ["left_lungs_L"] : [])].includes(
        path[1],
      )
    )
      return "";
    if (path.length === 3 && d.name === "hilum_" + side) return "whole lung";
    for (const lobe of side === "L"
      ? ["upper", "lower"]
      : ["upper", "middle", "lower"]) {
      if (
        path.length === 4 &&
        d.name === "hilum_" + lobe + "_" + side &&
        [
          side + "_lung_" + lobe + "_lobe",
          "lungs_" + side + "_" + lobe + "_lobe",
        ].includes(path[2])
      )
        return lobe + " lobe";
    }
  }
  return "";
}
function side(d) {
  for (const name of [d.name, ...d.path.slice().reverse(), d.label || ""]) {
    const left = /(^|[_ ])left([_ ]|$)|_L$/i.test(name);
    const right = /(^|[_ ])right([_ ]|$)|_R$/i.test(name);
    if (left !== right) return left ? "left" : "right";
  }
  return "";
}

function source(d) {
  if (d.illustrative || d.schematic) return "Teaching model";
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
        subdivision: subdivision(d),
        sourcePart: atlasPart(d),
        series:
          renalNames[renalSeries(d)] || vesselNames[vesselSeries(d)] || "",
        pathCandidate: pathCandidate(d),
        warning: sourceConflict(d),
        sharedSpreadNm: "",
        source: source(d),
        sourceKey: d.key || "",
        sharedTemplate: orbitalTemplate(d),
        proposedTerm: candidateTerm(d),
        latin: surfaceLatin(d),
        sourceLabel: d.label || "",
        ontologyId: /^[A-Za-z]+:\d+$/.test(d.id) ? d.id : "",
        mirrored: !!d.mirror,
        path: d.path.join(" / "),
      };
    }),
  );
  const buckets = new Map();
  const key = (r) =>
    r.pathCandidate
      ? "path:" + r.pathCandidate
      : r.proposedTerm
        ? "candidate:" + r.proposedTerm
        : JSON.stringify([
            r.system,
            r.group,
            r.ontologyId || r.surface,
            r.laterality,
            r.subdivision,
            r.sourcePart,
            r.sharedTemplate,
            r.sourceKey ? [r.sourceKey, r.surface, r.source, r.mirrored] : null,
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
        : row.pathCandidate
          ? "Path candidate"
          : row.proposedTerm
            ? "Crosswalk candidate"
            : row.sourceKey || row.sharedTemplate
              ? "Template candidate"
              : row.ontologyId
                ? "ID candidate"
                : "Name candidate";
    row.otherIndex = row.match.endsWith("candidate") ? other[0] : "";
  }
  // A validated copy can annotate an existing reciprocal pair only.
  const female = rows.filter((r) => r.body === "Female"),
    male = rows.filter((r) => r.body === "Male");
  for (const [i, j, root, a, b, id, nm] of sharedPairs) {
    const f = female[i - 1],
      m = male[j - 1];
    if (
      f?.otherIndex !== j ||
      m?.otherIndex !== i ||
      f.ontologyId !== (id === "-" ? "" : id) ||
      m.ontologyId !== f.ontologyId ||
      f.surface !== title(a) ||
      m.surface !== title(b) ||
      !f.path.startsWith(root + " / ") ||
      !m.path.startsWith(root + " / ")
    )
      continue;
    for (const r of [f, m]) {
      r.sharedSpreadNm = nm;
      r.sharedTemplate = a;
      r.match = "Template candidate";
    }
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

export function registerBrowser(rows, open, exportRows) {
  const get = (id) => document.getElementById(id);
  const index = rows.map((r) => [
    r,
    Object.values(r).join(" ").toLowerCase() +
      (r.sharedSpreadNm !== "" ? " shared geometry" : ""),
  ]);
  const query = get("regQuery"),
    match = get("regMatch"),
    list = get("regResults");
  let filtered,
    start = 0;
  function render() {
    const terms = query.value.toLowerCase().trim().split(/\s+/);
    filtered = index
      .filter(
        ([r, s]) =>
          (!match.value || match.value === r.match) &&
          terms.every((t) =>
            ["female", "male"].includes(t)
              ? r.body.toLowerCase() === t
              : s.includes(t),
          ),
      )
      .map(([r]) => r);
    get("regCount").textContent =
      filtered.length +
      " results" +
      (filtered.length > 40
        ? " · " + (start + 1) + "–" + Math.min(start + 40, filtered.length)
        : "");
    get("regPrev").disabled = !start;
    get("regNext").disabled = start + 40 >= filtered.length;
    get("filteredExport").disabled = !filtered.length;
    list.replaceChildren(
      ...filtered.slice(start, start + 40).map((r) => {
        const b = document.createElement("button");
        b.textContent = r.body + " #" + r.index + " · " + r.surface;
        const info = document.createElement("small");
        info.textContent = [
          r.match + (r.otherIndex ? " → #" + r.otherIndex : ""),
          r.laterality,
          r.subdivision,
          r.sourcePart,
          r.latin,
          r.warning,
          r.series,
          r.sharedSpreadNm !== "" ? "Shared geometry" : "",
          r.ontologyId,
          r.sourceKey,
          r.sharedTemplate,
          r.proposedTerm,
          r.source,
        ]
          .filter(Boolean)
          .join(" · ");
        b.append(info);
        b.onclick = () => open(r);
        return b;
      }),
    );
  }
  query.oninput = match.onchange = () => {
    start = 0;
    list.scrollTop = 0;
    render();
  };
  get("regPrev").onclick = () => {
    start -= 40;
    render();
    list.scrollTop = 0;
  };
  get("regNext").onclick = () => {
    start += 40;
    render();
    list.scrollTop = 0;
  };
  get("filteredExport").onclick = () => exportRows(filtered);
  render();
}

// Only reciprocal singletons can guide navigation. Index by identity because
// multiple meshes in one assembly can share a display name or an ontology ID.
export function linkCandidates(views, rows) {
  const female = views.find((v) => v.sex === "f"),
    male = views.find((v) => v.sex === "m");
  const pairs = new Map();
  for (const r of rows) {
    if (r.body !== "Female" || !r.otherIndex) continue;
    const a = female.meshes[r.index - 1],
      b = male.meshes[r.otherIndex - 1];
    if (
      !r.proposedTerm &&
      (a.userData.key || b.userData.key) &&
      a.userData.key !== b.userData.key
    )
      continue;
    pairs.set(a.userData, b);
    pairs.set(b.userData, a);
  }
  return pairs;
}
