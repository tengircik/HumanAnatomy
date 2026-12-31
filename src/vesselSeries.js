export const vesselNames = {
  sigmoid_arteries: "Sigmoid arteries",
  sigmoid_veins: "Sigmoid veins",
  coronary_diagonals: "Left coronary diagonal branches",
};

// These keys denote collections of source surfaces. A suffix or a shared
// accession does not identify a particular branch in the other assembly.
export function vesselSeries(d) {
  if (
    d.system !== "circulatory" ||
    !["f", "m"].includes(d.sex) ||
    d.path[0] !== "blood_vasculature" ||
    d.path.at(-1) !== d.name
  )
    return "";
  const parent = d.path.slice(1, -1).join("/");
  const colon = "blood_vasculature_of_large_intestine/";
  if (
    d.id === "UBERON:0035180" &&
    d.label === "sigmoid artery" &&
    parent === colon + "arteries_of_large_intestine/sigmoid_artery" &&
    /^sigmoid_artery_[abc]$/.test(d.name)
  )
    return "sigmoid_arteries";
  if (d.id === "FMA:15395" && d.label === "sigmoid vein") {
    const veins = colon + "veins_of_large_intestine";
    if (
      d.sex === "m"
        ? parent === veins && d.name === "sigmoid_vein"
        : (parent === veins && d.name === "sigmoid_vein_b") ||
          (parent === veins + "/sigmoid_vein" &&
            /^sigmoid_vein_[ac]$/.test(d.name))
    )
      return "sigmoid_veins";
  }
  const cardiac = "blood_vasculature_of_heart/arteries_of_heart";
  if (
    d.id === "FMA:3860" &&
    d.label ===
      "Diagonal branch of anterior descending branch of left coronary artery" &&
    parent === (d.sex === "m" ? cardiac + "/cardiac_artery" : cardiac) &&
    (d.name === "diagonal_branch_of_left_anterior_descending_artery" ||
      (d.sex === "m" &&
        d.name ===
          "diagonal_branch_of_anterior_descending_branch_of_left_coronary_artery"))
  )
    return "coronary_diagonals";
  return "";
}
