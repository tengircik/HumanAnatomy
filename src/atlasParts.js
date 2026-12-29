import { regionalPair } from "./liverParts.js";
// The male HRA paths include a lower_limb wrapper. Preserve the deposited
// path on each mesh, but use a common side-specific key for knee navigation.
export function kneeGroup(d) {
  if (!["skeletal", "lower_limb"].includes(d.system)) return "";
  const path = d.path,
    i = path[0] === "lower_limb" ? 1 : 0;
  if (!/^lower_limb_[LR]$/.test(path[i])) return "";
  const side = path[i].at(-1);
  if (!["knee_" + side, "ligaments_of_knee_" + side].includes(path[i + 1]))
    return "";
  if (
    path.some((part) =>
      side === "L"
        ? /(?:^|_)(?:right|R)(?:_|$)/.test(part)
        : /(?:^|_)(?:left|L)(?:_|$)/.test(part),
    )
  )
    return "";
  return "knee_" + side;
}

const conduits = {
  inferior_vena_cava: "FMA:10951",
  descending_aorta: "UBERON:0001514",
  left_common_carotid_artery: "UBERON:0001536",
  left_subclavian_artery: "UBERON:0001584",
  brachiocephalic_artery: "UBERON:0001529",
};
// Exact pairs of accession fields in the two pinned assemblies. The same
// accession is sometimes assigned to an artery and a vein in the source.
const paths = {
  superior_rectal_vein: ["UBERON:0035040", "UBERON:0035040"],
  inferior_mesenteric_vein: ["UBERON:0001182", "UBERON:0001215"],
  superior_mesenteric_vein: ["UBERON:0001138", "UBERON:0001182"],
  superior_mesenteric_artery: ["UBERON:0001182", "UBERON:0001182"],
  superior_rectal_artery: ["UBERON:0035040", "UBERON:0035040"],
  right_posterior_bronchus: ["FMA:7399", "FMA:7399"],
  right_superior_bronchus: ["FMA:7416", "FMA:7416"],
  right_apical_bronchus: ["FMA:7398", "FMA:7416"],
  right_anterior_basal_bronchus: ["FMA:7418", "FMA:7399"],
};
// Keep the deposited spelling. FMA:7508 also identifies a separate airway.
const basal = {
  f: [
    "FMA:7380",
    "left_lungs_L/L_lung_lower_lobe",
    "posterior",
    "Left posterior basal bronchopulmonary segment",
  ],
  m: [
    "FMA:7508",
    "lungs_L/lungs_L_lower_lobe",
    "posetrior",
    "Left posterior basal segmental bronchus",
  ],
};
export function pathCandidate(d) {
  if (
    d.system === "respiratory" &&
    d.path[0] === "lungs" &&
    Object.hasOwn(basal, d.sex)
  ) {
    const [id, parent, spelling, label] = basal[d.sex];
    const leaf = "left_" + spelling + "_basal_bronchopulmonary_segment";
    return d.id === id &&
      d.label === label &&
      d.name === leaf &&
      d.path.length === 4 &&
      d.path.join("/") === "lungs/" + parent + "/" + leaf
      ? "left posterior basal bronchopulmonary segment"
      : "";
  }
  const pair = regionalPair(d);
  if (pair) return pair;
  if (
    !Object.hasOwn(paths, d.name) ||
    !["f", "m"].includes(d.sex) ||
    d.id !== paths[d.name][Number(d.sex === "m")]
  )
    return "";
  const bronchus = d.name.endsWith("_bronchus");
  if (d.system !== (bronchus ? "respiratory" : "circulatory")) return "";
  const parent = bronchus
    ? "tracheobronchial_tree/bronchi/bronchi_R/tertiary_bronchi_R"
    : "blood_vasculature/blood_vasculature_of_large_intestine/" +
      (d.name.endsWith("_vein") ? "veins" : "arteries") +
      "_of_large_intestine";
  return d.path.join("/") === parent + "/" + d.name ? d.name : "";
}
export function sourceConflict(d) {
  const key = pathCandidate(d);
  if (!key) return "";
  if (key === "left posterior basal bronchopulmonary segment" && d.sex === "m")
    return "Source conflict · lung segment path, bronchus label";
  if (key === "liver segment II" && d.sex === "f")
    return "Source conflict · lateral parent, medial surface name";
  if (d.name.endsWith("_vein") && d.label?.includes("artery"))
    return "Source conflict · vein path, artery label";
  if (
    d.sex === "m" &&
    ["right_apical_bronchus", "right_anterior_basal_bronchus"].includes(d.name)
  )
    return "Source conflict · bronchial segment labels disagree";
  return "";
}

export function atlasPart(d) {
  const { path, name, system, id } = d;
  if (path.at(-1) !== name) return "";
  if (kneeGroup(d)) {
    const facet = name.match(
      /^(?:medial_condyle_of_(?:left|right)_femur_(sup|inf)|lateral_condyle_of_femur_(sup|inf|frontal)_[LR])$/,
    );
    if (facet)
      return { sup: "superior", inf: "inferior", frontal: "frontal" }[
        facet[1] || facet[2]
      ];
  }
  if (system === "urinary" && id === "UBERON:0006082") {
    const key = path.join("/");
    if (key === "urinary_bladder/fundus_of_urinary_bladder_dome") return "dome";
    if (
      key === "urinary_bladder/fundus_of_urinary_bladder_base" ||
      key ===
        "urinary_bladder/fundus_of_urinary_bladder/fundus_of_urinary_bladder_base1"
    )
      return "base";
  }
  if (
    system === "circulatory" &&
    path[0] === "blood_vasculature" &&
    path[1] === "blood_vasculature_of_heart"
  ) {
    const vessel = name.slice(0, -2);
    if (
      !/_[ab]$/.test(name) ||
      !Object.hasOwn(conduits, vessel) ||
      conduits[vessel] !== id
    )
      return "";
    const parent =
      vessel === "inferior_vena_cava"
        ? "veins_of_heart/vena_cava"
        : "arteries_of_heart/aorta";
    const folder = path.slice(2, -1).join("/");
    if (
      folder === parent + "/" + vessel ||
      (vessel === "brachiocephalic_artery" && folder === parent)
    )
      return "source segment " + name.at(-1).toUpperCase();
  }
  return "";
}

// A renal series is comparable as a set even when the source counts differ.
// Never infer a pairing from the alphabetic suffix on an individual mesh.
const renalClasses = {
  "UBERON:0001226": ["major_calyx", "Major calyces"],
  "UBERON:0001227": ["minor_calyx", "Minor calyces"],
  "UBERON:0001228": ["renal_papilla", "Renal papillae"],
  "UBERON:0004200": ["renal_pyramid", "Renal pyramids"],
};
export const renalNames = Object.fromEntries(
  Object.values(renalClasses).flatMap(([name, label]) =>
    ["L", "R"].map((side) => [
      name + "_" + side,
      label + (side === "L" ? " (left)" : " (right)"),
    ]),
  ),
);
export function renalSeries(d) {
  if (
    d.system !== "urinary" ||
    !Object.hasOwn(renalClasses, d.id) ||
    d.path[0] !== "upper_urinary_tract"
  )
    return "";
  const [root] = renalClasses[d.id];
  const p = d.path,
    side = p[4]?.slice(-1);
  if (
    !["L", "R"].includes(side) ||
    p.length !== 6 ||
    p[5] !== d.name ||
    p[4] !== root + "_" + side
  )
    return "";
  if (p[1] === "kidney") {
    if (
      !root.startsWith("renal_") ||
      p[2] !== (side === "L" ? "left_kidney" : "right_kidney") ||
      p[3] !== "renal_medulla_" + side
    )
      return "";
  } else if (
    !root.endsWith("_calyx") ||
    p[1] !== "renal_pelvis_ureter" ||
    p[2] !== p[1] + "_" + side ||
    !["renal_calyx_", "kidney_calyx_", "calyx_"].includes(p[3].slice(0, -1)) ||
    !p[3].endsWith(side)
  )
    return "";
  return p[4];
}

export function areaSummary(items) {
  const areas = items
    .map((d) => d.metrics?.area)
    .filter((v) => Number.isFinite(v) && v > 0)
    .sort((a, b) => a - b);
  const n = areas.length;
  return {
    total: items.length,
    measured: n,
    median: n
      ? (areas[Math.floor(n / 2)] + areas[Math.floor((n - 1) / 2)]) / 2
      : null,
  };
}

export const renalViews = {
  kidney_L: "Kidney (left)",
  kidney_R: "Kidney (right)",
  ...renalNames,
};
export function kidneySide(d) {
  if (d.system !== "urinary" || d.path[0] !== "upper_urinary_tract") return "";
  const member = renalSeries(d);
  if (member) return "kidney_" + member.at(-1);
  const side = d.name.slice(-1);
  if (!["L", "R"].includes(side) || d.path.at(-1) !== d.name) return "";
  const [, , region] = d.path;
  if (
    d.path[1] === "kidney" &&
    region === (side === "L" ? "left_kidney" : "right_kidney") &&
    /^(kidney_capsule|hilum_of_kidney|outer_cortex_of_kidney|renal_column)_[LR]$/.test(
      d.name,
    )
  )
    return "kidney_" + side;
  if (
    d.path[1] === "renal_pelvis_ureter" &&
    region === "renal_pelvis_ureter_" + side &&
    d.name === "renal_pelvis_" + side
  )
    return "kidney_" + side;
  return "";
}
export function renalMatch(d, key) {
  return key.startsWith("kidney_")
    ? kidneySide(d) === key
    : renalSeries(d) === key;
}
