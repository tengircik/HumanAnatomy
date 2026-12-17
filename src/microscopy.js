import { teaching } from "./histology.js";
import { fieldViewer } from "./fields.js";
import fields from "./fields.json" with { type: "json" };
const slideFields = {
  8: "liver",
  13: "renal",
  25: "skin",
  26: "lung",
  2: "testis",
  31: "cardiac",
  34: "striated",
  neuron: "neural",
  nerve: "schwann",
  adipocyte: "fat",
  small: "gut",
  smallCell: "gut",
  colonCell: "colon",
  ciliated: "airway",
  uro: "bladder",
  umbrella: "bladder",
  smoothCell: "smooth",
  vesselCell: "vessel",
  osteocyte: "bone",
  lymphocyte: "lymph",
  acinus: "acinar",
  fibroblast: "connective",
};
import { plate } from "./cells.js";
import { follicle } from "./content.js";
const slides = {
  heart: [
    31,
    "Cardiac muscle",
    "Cardiac muscle01.JPG",
    "Andrea Mazza",
    "by-sa/3.0",
  ],
  muscle: [
    34,
    "Skeletal muscle fibers",
    "Skeletal Muscle Tissue.jpg",
    "Community College Bioscience",
    "zero/1.0",
  ],
  thyroid_gland: [
    1,
    "Thyroid follicles",
    "Histology of Thyroid gland.jpg",
    "Bhavya akula",
  ],
  testes: [
    2,
    "Testicular tissue",
    "Histology image of testis.jpg",
    "Bhavya akula",
  ],
  liver: [8, "Hepatocytes", "Liver-H&E.jpg", "Paulo Abrahamsohn"],
  Allen_brain: [
    6,
    "Human cerebellum",
    "Human cerebellum under a microscope.jpg",
    "Nicolò Gennari",
    "by/4.0",
  ],
  kidney: [
    13,
    "Renal cortex",
    "Histology-kidney.jpg",
    "Uwe Gille",
    "by-sa/3.0",
  ],
  skin: [25, "Thick skin", "Histology of thick skin.jpg", "Bhavya akula"],
  lungs: [
    26,
    "Alveolar tissue",
    "Lung histology 200x unlabelled.png",
    "RWhitwam · Michael Hortsch & University of Michigan Medical School",
  ],
  cell: [
    0,
    "Cultured thyroid cell · SEM",
    "Normal Thyroid cell.jpg",
    "ChronakiDimitra",
  ],
};
export function specimen(d, group = false) {
  if (!d) return;
  if (d.schematic || (d.arm && d.system === "nervous")) return plate("nerve");
  if (["spinal_cord", "nerves_of_eye"].includes(d.path[0]))
    return plate("neuron");
  if (d.path[0] === "Allen_brain")
    return !group && /cerebell/.test(d.name) ? slides.Allen_brain : teaching(d);
  if (d.path.some((x) => /kidney|renal_cortex/.test(x))) return slides.kidney;
  if (
    d.system === "muscular" &&
    !/tendon|retinaculum|membrane|ligament/.test(d.name)
  )
    return slides.muscle;
  return slides[d.path[0]] || teaching(d);
}
export function inspect(article, slide, previous = null) {
  const [id, name, file, author, license = "by-sa/4.0"] = slide;
  const diagram = file.startsWith("data:");
  const next =
    slide.next ||
    (diagram || id === 0
      ? null
      : id === 1
        ? slides.cell
        : plate(id === 6 ? "neuron" : id));
  const advance = () => inspect(article, next, slide);
  article.innerHTML = `<h2>${name}</h2><p>${diagram ? "Teaching model · separate example · not to scale" : "Reference microscopy · separate specimen · no spatial registration"}</p>
 <canvas width="1440" height="840" aria-label="${name}"></canvas>
 <div class="actions"><button id="fit">Fit</button><button id="closer">Zoom in</button><output></output>
 ${previous ? '<button id="previous">Back to tissue</button>' : ""}
 ${next && id !== 1 ? '<button id="cell">Cell diagram</button>' : ""}
 ${id === "neural" ? '<button id="cerebellum">Human cerebellum · slide</button>' : ""}
 ${id === 25 ? '<button id="follicle">Hair follicle diagram</button>' : ""}
 ${id === 1 ? '<button id="cell">Single cell · SEM</button><button id="schema">Diagram</button>' : id === 0 && !previous ? '<button id="tissue">Follicles</button>' : ""}</div>
 <p>Scroll to magnify · Drag to pan · Relative zoom ${next ? "· Continue past 8× to enter the cell view." : "· Scroll out at 1× to go back."}</p>
 <small><a href="https://commons.wikimedia.org/wiki/File:${diagram ? "" : encodeURIComponent(file)}" target="_blank">${diagram ? "" : file}</a> · ${author} · <a href="https://creativecommons.org/${id === 34 ? "publicdomain" : "licenses"}/${license}/" target="_blank">${id === 34 ? "CC0" : "CC " + license.toUpperCase().replace("/", " ")}</a></small>`;
  if (diagram) {
    const key = slideFields[id] ?? id;
    if (fields[key]) {
      const button = document.createElement("button");
      button.id = "plateField";
      button.textContent = "View micrograph";
      button.onclick = () =>
        fieldViewer(article, key, name, false, () =>
          inspect(article, slide, previous),
        );
      article.querySelector(".actions").append(button);
    }
    article.querySelector("small").textContent =
      "Original teaching illustration. Cell shape and organelle positions are generalized.";
  }
  if (id === "neural")
    article.querySelector("#cerebellum").onclick = () =>
      inspect(article, slides.Allen_brain);
  if (previous)
    article.querySelector("#previous").onclick = () =>
      inspect(article, previous);
  if (next) article.querySelector("#cell").onclick = advance;
  if (id === 25)
    article.querySelector("#follicle").onclick = () =>
      inspect(article, plate("follicle"), slide);
  const c = article.querySelector("canvas"),
    out = article.querySelector("output"),
    ctx = c.getContext("2d"),
    image = new Image();
  let scale = 1,
    x = 0,
    y = 0,
    drag = false;
  function draw() {
    if (!image.naturalWidth) return;
    const k = Math.min(c.width / image.width, c.height / image.height) * scale,
      w = image.width * k,
      h = image.height * k;
    const clamp = (p, size) =>
      Math.sign(p) * Math.min(Math.abs(p), Math.max(0, size / 2));
    x = clamp(x, w - c.width);
    y = clamp(y, h - c.height);
    ctx.fillStyle = "#10131a";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(image, (c.width - w) / 2 + x, (c.height - h) / 2 + y, w, h);
    out.textContent = scale.toFixed(1) + "×";
  }
  function zoom(next, px = 0, py = 0) {
    if (next > 8 && article.querySelector("#cell")) return advance();
    if (next < 0.94 && previous) return inspect(article, previous);
    if (next < 0.94 && scale === 1 && !previous)
      return article.closest("dialog").close();
    next = Math.max(1, Math.min(12, next));
    x = px - ((px - x) * next) / scale;
    y = py - ((py - y) * next) / scale;
    scale = next;
    draw();
  }
  c.onwheel = (e) => {
    e.preventDefault();
    const b = c.getBoundingClientRect();
    zoom(
      scale * Math.exp(-e.deltaY * 0.0015),
      ((e.clientX - b.left) / b.width - 0.5) * c.width,
      ((e.clientY - b.top) / b.height - 0.5) * c.height,
    );
  };
  c.onpointerdown = (e) => {
    c.setPointerCapture(e.pointerId);
    drag = true;
  };
  c.onlostpointercapture = () => (drag = false);
  c.onpointermove = (e) => {
    if (drag) {
      x += (e.movementX * c.width) / c.clientWidth;
      y += (e.movementY * c.height) / c.clientHeight;
      draw();
    }
  };
  article.querySelector("#fit").onclick = () => zoom(1);
  article.querySelector("#closer").onclick = () => zoom(scale * 1.6);
  if (id === 1) {
    article.querySelector("#schema").onclick = () => follicle(article);
  }
  if (id === 0 && !previous)
    article.querySelector("#tissue").onclick = () =>
      inspect(article, slides.thyroid_gland);
  image.onload = draw;
  image.onerror = () => (out.textContent = "Slide unavailable");
  image.src = diagram ? file : "./slides/" + id + (id === 26 ? ".png" : ".jpg");
}
