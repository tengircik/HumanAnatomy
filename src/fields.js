import fields from "./fields.json" with { type: "json" };

const modelFields = {
  nerve: "schwann",
  bone: "osteocytes",
  tenocyte: "tenocytes",
  thymus: "thymic",
  rod: "retina",
  pigment: "iris",
  pancreaticDuct: "ductCK19",
  parathyroid: "parathyroidChief",
};
const contexts = {
  "allen-brain": "neural",
  "blood-vasculature": "vessel",
  "bone-marrow": "marrow",
  eye: "retinaLayer",
  "fallopian-tube": "tube",
  heart: "cardiac",
  kidney: "renal",
  knee: "knee",
  "large-intestine": "colon",
  liver: "liver",
  lung: "lung",
  "lymph-node": "node",
  "lymph-vasculature": "node",
  "main-bronchus": "airway",
  mouth: "oral",
  "muscular-system": "striated",
  ovary: "ovary",
  "palatine-tonsil": "tonsil",
  pancreas: "islet",
  "peripheral-nervous-system": "nerve",
  prostate: "prostate",
  skeleton: "bone",
  skin: "skin",
  "small-intestine": "gut",
  "spinal-cord": "motor",
  spleen: "spleen",
  thymus: "thymus",
  trachea: "trachea",
  ureter: "ureter",
  "urethra-female": "urethra",
  "urethra-male": "urethra",
  "urinary-bladder": "bladder",
  uterus: "endometrium",
};
const terms = {
  "b cell": "bcell",
  "t cell": "tcell",
  "natural killer cell": "nk",
  "nk cell": "nk",
  "langerhans cell": "langerhans",
  eosinophil: "eosinophil",
  neutrophil: "neutrophil",
  basophil: "basophil",
  pericyte: "pericyte",
  monocyte: "monocyte",
  platelet: "platelet",
  erythroblast: "erythroblast",
  myelocyte: "myelocyte",
  osteoclast: "osteoclast",
  melanocyte: "melanocyte",
  "retinal cone cell": "cone",
  "retinal rod cell": "retina",
  "lens epithelial cell": "lens",
  "iris pigment epithelial cell": "iris",
  "non-pigmented ciliary epithelial cell": "ciliary",
  "pigmented ciliary epithelial cell": "ciliary",
  "corneal epithelial cell": "cornea",
  "alveolar type i cell": "alveolar",
  "alveolar type ii cell": "lung",
  lymphocyte: "lymph",
  "pancreatic beta cell": "beta",
  "pancreatic alpha cell": "alpha",
  "blood vessel endothelial cell": "vessel",
  "blood vessel smooth muscle cell": "smooth",
  "tracheobronchial chondrocyte": "cartilage",
  "tracheobronchial goblet cell": "goblet",
  "lung multiciliated cell": "airway",
  spermatogonium: "testis",
  tenocyte: "tenocytes",

  "alpha cell": "alpha",
  "beta cell": "beta",
  "acinar cell": "acinar",
  "cardiac muscle cell": "cardiac",
  cardiomyocyte: "cardiac",
  "schwann cell": "schwann",
  "motor neuron": "motor",
  "purkinje cell": "purkinje",
  "mast cell": "mast",
  "smooth muscle cell": "smooth",
  "goblet cell": "goblet",
  "paneth cell": "paneth",
  "plasma cell": "plasma",
  "kupffer cell": "kupffer",
  "sertoli cell": "sertoli",
  "leydig cell": "leydig",
  podocyte: "podocyte",
  hepatocyte: "liver",
  erythrocyte: "red",
  megakaryocyte: "mega",
  adipocyte: "fat",
  fibroblast: "connective",
  osteocyte: "osteocytes",
  chondrocyte: "cartilage",
  astrocyte: "glia",
  macrophage: "macrophage",
  enterocyte: "gut",
  oocyte: "oocyte",
  cholangiocyte: "duct",
  keratinocyte: "skin",
  "endothelial cell": "vessel",
  "basal cell": "basal",
  "type i pneumocyte": "alveolar",
  "type ii pneumocyte": "lung",
};
// HPA names the structure here, without identifying a cellular subtype.
export function regionalField(key, record) {
  const name = record.trim().toLowerCase();
  if (key === "liver") {
    if (name === "liver sinusoid endothelial cell") return "hepaticSinusoid";
    if (name.includes("cholangiocytes")) return "duct";
  }
  if (key !== "kidney") return;
  if (name === "parietal epithelial cell") return "renalCapsule";
  if (name === "glomerular capillary endothelial cell") return "renalLoop";
  if (
    /^proximal tubule (epithelial cell|cell epithelial)( segment [123])?$/.test(
      name,
    )
  )
    return "renal";
  if (/^distal convoluted tubule cell( type [12])?$/.test(name))
    return "renalDistal";
  if (/^(descending|ascending) thin limb cell( type [123])?$/.test(name))
    return "henleThin";
  if (/^((medullary|cortical) )?thick ascending limb cell$/.test(name))
    return "henleThick";
  if (
    /^((cortical|inner medullary|outer medullary) )?collecting duct ((principal|intercalated) )?cell( type [ab])?$/.test(
      name,
    )
  )
    return "collecting";
}

export function namedField(key, record, ontologyId) {
  const normalized = record.toLowerCase().trim();
  // The pinned small intestine table uses singular labels for duodenal
  // enterocytes and Paneth cells. Goblet records share a label across sites.
  if (key === "small-intestine") {
    if (normalized === "goblet cell")
      return ontologyId === "CL:1000324"
        ? "duodenalGoblet"
        : "intestinalGoblet";
    if (normalized === "enterocyte" && ontologyId === "CL:0000584")
      return "duodenalEnterocyte";
    if (normalized === "paneth cell" && ontologyId === "CL:1000344")
      return "duodenalPaneth";
    if (normalized === "enterocytes" && ontologyId === "CL:0000584")
      return "gut";
    if (normalized === "paneth" && ontologyId === "CL:1000344") return "paneth";
    if (normalized === "plasma" && ontologyId === "CL:0000786")
      return "intestinalPlasma";
  }
  if (key === "large-intestine") {
    if (normalized === "goblet" && ontologyId === "CL:1000321") return "goblet";
    if (normalized === "absorptive" && ontologyId === "CL:0002071")
      return "colon";
    if (normalized.startsWith("paneth")) return;
  }
  if (key === "kidney" && normalized === "mesangial cell")
    return "renalMesangial";
  if (key === "pancreas") {
    const immunostains = {
      "delta cell": "delta",
      "pp cell": "pancreaticPP",
      "ductal cell": "ductCK19",
    };
    if (Object.hasOwn(immunostains, normalized))
      return immunostains[normalized];
  }
  if (
    key !== "pancreas" &&
    ["acinar cell", "alpha cell", "beta cell"].includes(normalized)
  )
    return;
  return Object.hasOwn(terms, normalized) ? terms[normalized] : undefined;
}
export function fieldSelection(key, record, ontologyId) {
  if (!record) return { id: modelFields[key] ?? key, basis: false };
  const named = namedField(key, record, ontologyId);
  if (named) return { id: named, basis: "named" };
  const region = regionalField(key, record);
  if (region) return { id: region, basis: "region" };
  return { id: contexts[key], basis: true };
}
export function reference(key, record, ontologyId) {
  return fieldSelection(key, record, ontologyId).id;
}

async function loadImage(file) {
  const image = new Image();
  image.src = "./fields/" + file;
  await image.decode();
  return image;
}
export async function fieldImage(id) {
  const field = fields[id];
  if (field.file) return loadImage(field.file);
  const images = await Promise.all(
    Array.from({ length: 9 }, (_, i) => loadImage(id + "-" + i + ".jpg")),
  );
  // Deep Zoom tiles share a one-pixel border. Retain the original field pixels.
  const mosaic = document.createElement("canvas");
  mosaic.width = mosaic.height = 762;
  const ctx = mosaic.getContext("2d");
  images.forEach((image, i) =>
    ctx.drawImage(
      image,
      1,
      1,
      254,
      254,
      (i % 3) * 254,
      Math.floor(i / 3) * 254,
      254,
      254,
    ),
  );
  return mosaic;
}

export function fieldViewer(article, id, title, record = false, back) {
  const field = fields[id];
  article.innerHTML = `<h2></h2><p></p><canvas width="1440" height="840" aria-label="Reference micrograph"></canvas>
 <div class="actions"><button id="fit">Fit</button><button id="closer">Zoom in</button><output>Loading…</output>
 <select id="fields" aria-label="Browse microscopy"></select></div>
 <p>Scroll to magnify · Drag to pan · Relative zoom · Separate specimen</p>
 <small><a target="_blank" rel="noopener">Source ↗</a> · <span></span> · <a target="_blank" rel="noopener"></a></small>`;
  article.querySelector("h2").textContent = title;
  const caption = field.tissue
    ? field.tissue.replaceAll("+", " ") + " · " + field.label
    : field.label;
  article.querySelector("p").textContent =
    (record !== true && field.immunostain
      ? "Marker-stained reference · separate specimen · "
      : record === "region"
        ? "Source region · record subtype unverified · "
        : record === "named"
          ? "Name match · record subtype unverified · "
          : record
            ? "Related field only · record subtype unverified · "
            : "Reference field · ") + caption;
  const [source, license] = article.querySelectorAll("small a");
  source.href = field.source;
  article.querySelector("small span").textContent =
    field.author ?? "Human Protein Atlas · normal histology · selected field";
  license.textContent = field.license ?? "CC BY 4.0";
  license.href =
    field.licenseUrl ||
    (field.license
      ? field.source
      : "https://creativecommons.org/licenses/by/4.0/");
  const select = article.querySelector("#fields");
  const entries = Object.entries(fields).sort((a, b) =>
    a[1].label.localeCompare(b[1].label),
  );
  const sameTissue = ([, candidate]) =>
    field.tissue && candidate.tissue === field.tissue;
  const related = entries.filter(sameTissue);
  if (related.length > 1) {
    const group = document.createElement("optgroup");
    group.label = field.tissue.replaceAll("+", " ");
    group.append(...related.map(([key, v]) => new Option(v.label, key)));
    select.add(group);
  }
  for (const [key, v] of entries) {
    if (related.length <= 1 || !sameTissue([key, v]))
      select.add(new Option(v.label, key));
  }
  select.value = id;
  select.onchange = () =>
    fieldViewer(article, select.value, fields[select.value].label, false, back);
  if (back) {
    const button = document.createElement("button");
    button.textContent = "Back to model";
    button.id = "backToPlate";
    button.onclick = back;
    select.after(button);
  }
  const canvas = article.querySelector("canvas"),
    out = article.querySelector("output");
  const ctx = canvas.getContext("2d");
  const annotation = field.annotation;
  let showRegion = !!annotation;
  if (annotation) {
    const toggle = document.createElement("button");
    toggle.textContent = "Source region";
    toggle.setAttribute("aria-pressed", "true");
    toggle.onclick = () => {
      showRegion = !showRegion;
      toggle.setAttribute("aria-pressed", String(showRegion));
      draw();
    };
    select.before(toggle);
  }
  let image,
    x = 0,
    y = 0,
    zoom = 1;
  function draw() {
    if (!image) return;
    const scale =
      zoom * Math.min(canvas.width / image.width, canvas.height / image.height);
    const w = image.width * scale,
      h = image.height * scale;
    const limit = (v, s) =>
      Math.sign(v) * Math.min(Math.abs(v), Math.max(0, s / 2));
    x = limit(x, w - canvas.width);
    y = limit(y, h - canvas.height);
    ctx.fillStyle = "#10131a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(
      image,
      (canvas.width - w) / 2 + x,
      (canvas.height - h) / 2 + y,
      w,
      h,
    );
    if (showRegion) {
      // HPA expresses both axes in units of the full-resolution slide width.
      const unit = annotation.slideWidth * scale;
      const left = (canvas.width - w) / 2 + x - field.x * 254 * scale;
      const top = (canvas.height - h) / 2 + y - field.y * 254 * scale;
      const px = left + annotation.x * unit;
      const py = top + annotation.y * unit;
      ctx.save();
      ctx.beginPath();
      ctx.rect(left + field.x * 254 * scale, top + field.y * 254 * scale, w, h);
      ctx.clip();
      ctx.beginPath();
      if (annotation.angle !== undefined) {
        // Keep the arrow readable at any zoom. Its tip stays on the source point.
        ctx.translate(px, py);
        ctx.rotate(annotation.angle);
        ctx.moveTo(58, 0);
        ctx.lineTo(0, 0);
        ctx.lineTo(16, -9);
        ctx.moveTo(0, 0);
        ctx.lineTo(16, 9);
      } else if (annotation.rx)
        ctx.ellipse(
          px,
          py,
          annotation.rx * unit,
          annotation.ry * unit,
          0,
          0,
          Math.PI * 2,
        );
      else ctx.rect(px, py, annotation.width * unit, annotation.height * unit);
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#122231";
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#68ffed";
      ctx.stroke();
      ctx.restore();
    }
    out.textContent = zoom.toFixed(1) + "×";
  }
  function magnify(factor, a = 0, b = 0) {
    const next = Math.max(1, Math.min(12, zoom * factor));
    x = a - ((a - x) * next) / zoom;
    y = b - ((b - y) * next) / zoom;
    zoom = next;
    draw();
  }
  canvas.onwheel = (e) => {
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    magnify(
      Math.exp(-e.deltaY * 0.0015),
      ((e.clientX - r.left) / r.width - 0.5) * canvas.width,
      ((e.clientY - r.top) / r.height - 0.5) * canvas.height,
    );
  };
  canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    x += (e.movementX * canvas.width) / canvas.clientWidth;
    y += (e.movementY * canvas.height) / canvas.clientHeight;
    draw();
  };
  article.querySelector("#fit").onclick = () => {
    zoom = 1;
    x = y = 0;
    draw();
  };
  article.querySelector("#closer").onclick = () => magnify(1.6);
  fieldImage(id)
    .then((value) => {
      image = value;
      draw();
    })
    .catch(() => (out.textContent = "Micrograph unavailable"));
}
