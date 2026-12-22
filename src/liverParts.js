// Exact deposited part names. Slots are display candidates, not vascular territory measurements.
export const liverParts = [
  ["I", "Caudate", "#a97aaa", "caudate_lobe", "caudate_lobe_of_liver"],
  [
    "II",
    "Left lateral · superior",
    "#41a5a7",
    "left_superomedial_segment",
    "left_posterolateral_segment",
  ],
  ["III", "Left lateral · inferior", "#7acbb5", "left_anterolateral_segment"],
  [
    "IVa",
    "Left medial · superior",
    "#bc8057",
    "left_superomedial_segment1",
    "left_superiomedial_segment",
  ],
  ["IVb", "Left medial · inferior", "#f1bb72", "left_inferomedial_segment"],
  ["V", "Right anterior · inferior", "#d78185", "right_anteroinferior_segment"],
  [
    "VI",
    "Right posterior · inferior",
    "#8f95d0",
    "right_posteroinferior_segment",
  ],
  [
    "VII",
    "Right posterior · superior",
    "#666eac",
    "right_posterosuperior_segment",
  ],
  [
    "VIII",
    "Right anterior · superior",
    "#af4959",
    "right_anterosuperior_segment",
  ],
  [
    "Q",
    "Quadrate lobe · surface patch",
    "#d69b59",
    "quadrate_lobe",
    "quadrate_lobe_of_liver",
  ],
];
export function liverPart(d) {
  if (
    d.system !== "digestive" ||
    d.path[0] !== "liver" ||
    d.path[1] !== "couinaud_liver_segment" ||
    !["f", "m"].includes(d.sex)
  )
    return;
  const female = d.sex === "f";
  const part = liverParts.find(
    ([, , , f, m = f]) => d.name === (female ? f : m),
  );
  if (!part) return;
  const code = part[0];
  if (code === "Q") {
    const mid = female ? "liver_left_medial_lobe" : "left_medial_lobe";
    if (
      d.id === "UBERON:0001116" &&
      d.path.slice(2).join("/") ===
        "left_lobe_of_liver/" + mid + "/left_inferomedial_segment/" + d.name
    )
      return part;
    return;
  }
  if (d.id !== (code === "I" ? "UBERON:0001117" : "-")) return;
  const parent =
    code === "I"
      ? female
        ? "right_lobe_of_liver/"
        : ""
      : ["II", "III", "IVa", "IVb"].includes(code)
        ? "left_lobe_of_liver/" +
          (female ? "liver_" : "") +
          "left_" +
          (code.startsWith("IV") ? "medial" : "lateral") +
          "_lobe/"
        : "right_lobe_of_liver/";
  if (d.path.slice(2).join("/") === parent + d.name) return part;
}
export function regionalPair(d) {
  if (!["f", "m"].includes(d.sex)) return "";
  const f = d.sex === "f";
  const segment = liverPart(d)?.[0];
  if (["I", "II", "IVa"].includes(segment)) return "liver segment " + segment;
  const fat = "subcutaneous_abdominal_adipose_tissue";
  if (
    d.system === "integumentary" &&
    d.id === (f ? "-" : "UBERON:0014455") &&
    ["LUQ", "RUQ", "umbilicus"].some(
      (x) => d.name === fat + "_" + x + "_area",
    ) &&
    d.path.join("/") === fat + "/" + d.name
  )
    return d.name;
  if (
    d.system === "circulatory" &&
    /^inferior_rectal_vein_[LR]$/.test(d.name) &&
    d.id ===
      (f ? "FMA:21242" : d.name.endsWith("_L") ? "FMA:21314" : "FMA:21313") &&
    d.path.join("/") ===
      "blood_vasculature/blood_vasculature_of_large_intestine/veins_of_large_intestine/inferior_rectal_vein/" +
        d.name
  )
    return d.name;
  return "";
}
