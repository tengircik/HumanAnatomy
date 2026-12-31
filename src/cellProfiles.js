import { adipose } from "./adipose.js";
import catalog from "./catalog.json" with { type: "json" };

// label, geometry family, optional specialization. Example morphology is not
// inferred from marker expression or a cell ontology ID.
export const profiles = {
  neural: ["Cortical neuron", "neural"],
  purkinje: ["Cerebellar Purkinje cell", "branch", "fan"],
  motor: ["Spinal motor neuron", "branch", "motor"],
  glia: ["Astrocyte", "branch", "star"],
  nerve: ["Myelinated fiber · Schwann cell", "nerve"],
  cardiac: ["Cardiac muscle · cardiomyocyte", "cardiac"],
  striated: ["Skeletal muscle fiber", "striated"],
  smooth: ["Smooth muscle cell", "smooth"],
  fat: ["Adipocyte · white fat", "fat"],
  bone: ["Osteocyte", "bone"],
  cartilage: ["Chondrocyte", "cartilage", "lacuna"],
  skin: ["Epidermis · keratinocyte", "skin", "junction"],
  vessel: ["Vascular lining · endothelium", "vessel"],
  chief: ["Gastric chief cell", "duct", "pepsinogen"],
  parietal: ["Gastric parietal cell", "gastric", "canaliculi"],
  squamous: ["Esophageal squamous epithelial cell", "oral", "junction"],
  gut: ["Enterocyte", "gut"],
  colon: ["Colonocyte", "colon"],
  airway: ["Airway epithelium · ciliated cell", "airway"],
  lung: ["Alveolar wall · type II pneumocyte", "lung", "lamellar"],
  alveolar: ["Type I pneumocyte", "vessel"],
  renal: ["Renal tubule · proximal cell", "renal"],
  collecting: ["Collecting duct principal cell", "duct", "channels"],
  parathyroid: ["Parathyroid chief cell", "islet", "pth"],
  thyroid: ["Thyroid follicle · thyrocyte", "thyroid"],
  acinar: ["Pancreatic acinus · acinar cell", "acinar", "zymogen"],
  beta: ["Pancreatic beta cell", "islet", "insulin"],
  alpha: ["Pancreatic alpha cell", "islet", "glucagon"],
  delta: ["Pancreatic delta cell", "islet", "somatostatin"],
  pancreaticPP: ["Pancreatic PP cell", "islet", "pancreaticPolypeptide"],
  liver: ["Hepatocyte", "liver", "glycogen"],
  lymph: ["Lymphoid tissue · lymphocyte", "lymph"],
  thymus: ["Thymocyte", "lymph"],
  tonsil: ["Tonsillar B cell", "lymph"],
  bladder: ["Urothelium · umbrella cell", "bladder", "plaques"],
  cornea: ["Corneal epithelium", "cornea", "junction"],
  ovary: ["Ovarian follicle · granulosa cell", "ovary"],
  testis: ["Seminiferous tubule · spermatogonium", "testis"],
  oral: ["Oral squamous epithelial cell", "oral", "junction"],
  connective: ["Fibroblast", "connective"],
  tenocyte: ["Tenocyte", "connective", "collagen"],
  cone: ["Retinal cone", "photoreceptor", "cone"],
  rod: ["Retinal rod", "photoreceptor", "rod"],
  lens: ["Lens epithelial cell", "cornea"],
  pigment: ["Iris pigment epithelium", "skin", "pigment"],
  ciliary: ["Ciliary epithelial cell", "duct"],
  conjunctiva: ["Conjunctival goblet cell", "column", "mucin"],
  duct: ["Cholangiocyte", "duct", "cilia"],
  pancreaticDuct: ["Pancreatic ductal cell", "duct"],
  gall: ["Gallbladder epithelial cell", "gut"],
  tube: ["Uterine tube · ciliated cell", "airway"],
  cervix: ["Endocervical epithelial cell", "column", "mucin"],
  vaginal: ["Vaginal squamous epithelial cell", "oral", "junction"],
  prostate: ["Prostate luminal cell", "acinar", "secretory"],
  breast: ["Mammary secretory epithelial cell", "acinar", "milk"],
  salivary: ["Salivary serous cell", "acinar", "zymogen"],
  epididymis: ["Epididymal principal cell", "duct", "stereo"],
  seminal: ["Seminal vesicle secretory cell", "column", "secretory"],
  urethra: ["Urethral epithelial cell", "column"],
  goblet: ["Goblet cell", "column", "mucin"],
  taste: ["Taste receptor cell", "column", "taste"],
  tooth: ["Odontoblast", "column", "process"],
  endometrium: ["Endometrial gland cell", "duct", "secretory"],
  macrophage: ["Macrophage", "immune", "lysosomes"],
  mast: ["Mast cell", "immune", "histamine"],
};
const organKeys = {
  skin: "skin",
  Allen_brain: "neural",
  eyes: "cornea",
  spinal_cord: "motor",
  stomach: "parietal",
  esophagus: "squamous",
  small_intestine: "gut",
  colon: "colon",
  lungs: "lung",
  tracheobronchial_tree: "airway",
  larynx: "airway",
  liver: "liver",
  parathyroid_glands: "parathyroid",
  thyroid_gland: "thyroid",
  ovary: "ovary",
  testes: "testis",
  uterus: "smooth",
  vagina: "vaginal",
  mouth: "oral",
  fallopian_tube: "tube",
  pancreas: "acinar",
  prostate_gland: "prostate",
  mammary_gland: "breast",
  urinary_bladder: "bladder",
  urethra: "urethra",
  penis: "vessel",
  biliary_tree: "duct",
  gallbladder_: "gall",
  male_genital_duct: "smooth",
  spleen: "lymph",
  palatine_tonsil: "tonsil",
  thymus: "thymus",
  heart: "cardiac",
  upper_urinary_tract: "renal",
  Yao_lymph_node: "lymph",
};
export function keyFor(d, group = false) {
  const k = d.path[0],
    n = d.name.toLowerCase();
  if (group && k === "upper_urinary_tract")
    return d.path[1] === "kidney" ? "renal" : "bladder";
  if (group && organKeys[k]) return organKeys[k];
  if (adipose(d)) return "fat";
  if (k === "Allen_brain")
    return /cerebell/.test(n)
      ? "purkinje"
      : /white_matter|corpus_callosum|optic_chiasm/.test(n)
        ? "glia"
        : "neural";
  if (k === "eyes") {
    if (/retina|macula|fovea/.test(n)) return "cone";
    if (/optic_disc/.test(n)) return "glia";
    if (/conjunctiva/.test(n)) return "conjunctiva";
    if (/sclera|ligament|trabecular/.test(n)) return "connective";
    if (/iris|pupil/.test(n)) return "pigment";
    if (/lens/.test(n)) return "lens";
    if (/muscle/.test(n)) return "smooth";
    if (/ciliary|aqueous/.test(n)) return "ciliary";
    if (/choroid|canal/.test(n)) return "vessel";
    return "cornea";
  }
  if (k === "nerves_of_eye") return /dura/.test(n) ? "connective" : "glia";
  if (/cartilage|meniscus|intervertebral_disc/.test(n)) return "cartilage";
  if (/ligament|retinaculum|fascia|aponeurosis|dura_mater/.test(n))
    return "connective";
  if (/tendon/.test(n)) return "tenocyte";

  if (/smooth_muscle/.test(n)) return "smooth";
  if (k === "upper_urinary_tract") {
    if (/ureter|calyx|renal_pelvis/.test(n)) return "bladder";
    if (/papilla|pyramid/.test(n)) return "collecting";
    if (/capsule/.test(n)) return "connective";
  }
  if (k === "biliary_tree" && /pancreatic_duct/.test(n))
    return "pancreaticDuct";
  if (k === "mouth") {
    if (/gland/.test(n)) return "salivary";
    if (/papillae/.test(n)) return "taste";
    if (/teeth/.test(n)) return "tooth";
  }
  if (k === "uterus" && /cervi/.test(n)) return "cervix";
  if (k === "mammary_gland" && /areola|nipple/.test(n)) return "skin";
  if (/epididym/.test(n)) return "epididymis";
  if (/seminal_vesicle/.test(n)) return "seminal";
  if (/valve/.test(n) && k === "heart") return "connective";
  return (
    organKeys[k] ||
    {
      nervous: "nerve",
      muscular: "striated",
      skeletal: "bone",
      lymphatic: "lymph",
      circulatory: "vessel",
    }[d.system] ||
    "connective"
  );
}
export const profile = (d) => profiles[d.cellKey || keyFor(d)];

const tables = {
  Allen_brain: "allen-brain",
  spinal_cord: "spinal-cord",
  eyes: "eye",
  small_intestine: "small-intestine",
  colon: "large-intestine",
  lungs: "lung",
  tracheobronchial_tree: "trachea",
  upper_urinary_tract: "kidney",
  prostate_gland: "prostate",
  fallopian_tube: "fallopian-tube",
  Yao_lymph_node: "lymph-node",
  palatine_tonsil: "palatine-tonsil",
  urinary_bladder: "urinary-bladder",
  blood_vasculature: "blood-vasculature",
  biliary_tree: "liver",
};
const alternatives = {
  eyes: ["cone", "rod", "pigment", "cornea", "lens", "ciliary", "conjunctiva"],
  Allen_brain: ["neural", "purkinje", "glia"],
  spinal_cord: ["motor", "glia"],
  stomach: ["parietal", "chief", "smooth"],
  esophagus: ["squamous", "smooth", "striated"],
  small_intestine: ["gut", "goblet"],
  colon: ["colon", "goblet"],
  pancreas: [
    "acinar",
    "beta",
    "alpha",
    "delta",
    "pancreaticPP",
    "pancreaticDuct",
  ],
  uterus: ["smooth", "endometrium", "cervix"],
  upper_urinary_tract: ["renal", "collecting", "bladder"],
  lungs: ["lung", "alveolar", "macrophage"],
  liver: ["liver", "duct", "macrophage"],
  heart: ["cardiac", "vessel"],
  mouth: ["oral", "salivary", "taste", "tooth"],
  skin: ["skin", "mast", "fat"],
  tracheobronchial_tree: ["airway", "goblet", "cartilage"],
  urinary_bladder: ["bladder", "smooth"],
  testes: ["testis", "epididymis"],
};
export function lookup(d, group) {
  const k = d.path[0],
    key = keyFor(d, group);
  const table =
    k === "urethra"
      ? d.sex === "f"
        ? "urethra-female"
        : "urethra-male"
      : k === "upper_urinary_tract" && !group && /ureter/.test(d.name)
        ? "ureter"
        : k === "tracheobronchial_tree" && !group && /bronch/.test(d.name)
          ? "main-bronchus"
          : /lower_limb|knee/.test(k) && key === "cartilage"
            ? "knee"
            : tables[k] ||
              (Object.hasOwn(catalog, k)
                ? k
                : {
                    nerve: "peripheral-nervous-system",
                    striated: "muscular-system",
                    vessel: "blood-vasculature",
                    bone: "skeleton",
                  }[key]);
  const data = catalog[table];
  if (!data) return;
  const norm = (s) =>
    s
      ?.toLowerCase()
      .replace(/^allen_/, "")
      .replace(/_[lr]$/, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const keys = [d.id?.toLowerCase(), norm(d.name), norm(d.label)];
  const region = group
    ? null
    : keys.map((id) => data.regions[id]).find(Array.isArray);
  const cells = (region ? region.map((i) => data.cells[i]) : data.cells)
    .slice()
    .sort(([a], [b]) => a.localeCompare(b, "en"));
  return { table, version: data.version, cells, regional: !!region };
}
export function cellControls(host, d, group, choose, microscopy) {
  const key = keyFor(d, group),
    k = d.path[0];
  const options = [...new Set([key, ...(alternatives[k] || [])])];
  const select = document.createElement("select");
  select.id = "modelType";
  select.setAttribute("aria-label", "Representative 3D cell");
  for (const id of options) select.add(new Option(profiles[id][0], id));
  select.onchange = () => choose(select.value);
  select.disabled = options.length === 1;
  host.append(select);
  if (k === "pancreas") {
    const legend = document.createElement("small");
    legend.textContent =
      "Islet model colors · teal beta, orange alpha, violet delta, olive PP. Dark red marks capillaries.";
    host.append(legend);
    const showLegend = () => {
      legend.hidden = !["beta", "alpha", "delta", "pancreaticPP"].includes(
        select.value,
      );
    };
    select.addEventListener("change", showLegend);
    showLegend();
  }
  const image = document.createElement("button");
  image.id = "modelField";
  image.textContent = "View micrograph";
  image.onclick = () => microscopy(select.value, profiles[select.value][0]);
  host.append(image);
  const result = lookup(d, group);
  const details = document.createElement("details");
  details.id = "cellAtlas";
  details.innerHTML =
    '<summary></summary><select aria-label="Reference table"></select><small></small><select aria-label="ASCT+B cell record"></select><p></p><a target="_blank" rel="noopener">HRA · ASCT+B ↗</a>';
  const [tables, list] = details.querySelectorAll("select");
  const context = document.createElement("button");
  context.id = "recordField";
  context.textContent = "Related microscopy";
  context.hidden = true;
  details.querySelector("a").before(context);
  const summary = details.querySelector("summary");
  summary.textContent = result
    ? "Cell records (" + result.cells.length + ")"
    : "Browse cell atlas";
  function populate() {
    const table = tables.value;
    const current = table === "";
    const { cells, version } = current ? result : catalog[table];
    const name = current ? result.table : table;
    const scope = current
      ? result.regional
        ? "Region match"
        : "Table overview"
      : "Independent reference";
    details.querySelector("small").textContent =
      scope +
      " · " +
      name.replaceAll("-", " ") +
      " " +
      version +
      " · separate from 3D models";
    details.querySelector("a").href =
      "https://cdn.humanatlas.io/digital-objects/asct-b/" +
      name +
      "/" +
      version +
      "/";
    list.replaceChildren(
      ...cells.map(([label, id]) => new Option(label + (id ? " · " + id : ""))),
    );
    list.onchange = () => {
      const [label, id, markers] = cells[list.selectedIndex];
      context.hidden = false;
      context.onclick = () => microscopy(name, label, true, id);
      details.querySelector("p").textContent = [
        label,
        id,
        markers.length ? "Marker examples · " + markers.join(", ") : "",
      ]
        .filter(Boolean)
        .join(" · ");
    };
    list.onchange();
  }
  details.ontoggle = () => {
    if (!details.open || tables.length) return;
    tables.add(
      new Option(
        result ? "Selected structure" : "Choose a reference table",
        "",
      ),
    );
    for (const table of Object.keys(catalog))
      tables.add(new Option(table.replaceAll("-", " "), table));
    tables.onchange = () => {
      if (result || tables.value) populate();
      else list.replaceChildren();
    };
    if (result) populate();
    else {
      tables.options[0].disabled = true;
      details.querySelector("small").textContent =
        "No matching table for this structure.";
      list.hidden = true;
      details.querySelector("a").hidden = true;
      tables.addEventListener("change", () => {
        list.hidden = false;
        details.querySelector("a").hidden = false;
      });
    }
  };
  host.append(details);
}
