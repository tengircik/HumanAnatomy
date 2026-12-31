import { eggResponsePanel } from "./eggResponse.js";
import { lipolysisPanel } from "./lipolysis.js";
import { sucrasePanel } from "./sucrase.js";
import { oralPanel } from "./mastication.js";
import { eggPancreasPanel } from "./eggPancreas.js";
import { salmonPanel } from "./salmon.js";
import { ricePanel } from "./riceProtein.js";
import { breadGastricPanel } from "./breadGastric.js";
import { starchAssayPanel } from "./starchAssay.js";
import { pastaProteinPanel } from "./pastaProtein.js";
import { eggPanel } from "./egg.js";
import { salivaPanel } from "./saliva.js";
import { matrixFit, evidence, chickenFits } from "./matrix.js";
import { referenceCard, bindAssays, milkPanel } from "./assays.js";
import { brushView } from "./brushView.js";
import { parameters, saturation, mgPerNmol } from "./catalysis.js";
import { formatElapsed } from "./physiology.js";

const pancreas =
  "Pancreatic acini → main pancreatic duct (Wirsung) → major papilla in D2";
const chief = "Chief cells → gastric glands → pits → stomach lumen";
const border = "Enterocytes → apical membrane · no duct";
const intestinal = "Duodenum & jejunum";
const routes = [
  [
    "Salivary α-amylase",
    0,
    "Parotid → Stensen duct · Submandibular → Wharton duct",
    "Mouth",
    "Starch → dextrins and maltose. Swallowed with the bolus. Acid progressively inactivates the enzyme.",
  ],
  [
    "Pepsin",
    3,
    chief,
    "Stomach",
    "Parietal cells release HCl locally. Acid activates pepsinogen. Pepsin cleaves proteins into peptides.",
  ],
  [
    "Gastric lipase",
    6,
    chief,
    "Stomach",
    "Triglycerides → diglycerides and free fatty acids.",
  ],
  [
    "Pancreatic α-amylase",
    1,
    pancreas,
    intestinal,
    "Starch → maltose, maltotriose and limit dextrins. Duct cells supply bicarbonate to buffer gastric acid.",
  ],
  [
    "Maltase-glucoamylase · sucrase-isomaltase",
    2,
    border,
    "Intestinal brush border",
    "Short starch fragments → glucose at the microvilli.",
  ],
  [
    "Pancreatic proteases",
    4,
    pancreas,
    intestinal,
    "Brush-border enteropeptidase activates trypsinogen. Trypsin activates more trypsinogen, chymotrypsinogen, proelastase and procarboxypeptidases. Proteins → peptides.",
  ],
  [
    "Peptidases",
    5,
    border,
    "Brush border & enterocytes",
    "Aminopeptidases and intracellular peptidases help convert peptides to amino acids. Small peptides can enter cells before cleavage.",
  ],
  [
    "Pancreatic lipase + colipase",
    7,
    pancreas,
    intestinal,
    "Trypsin activates procolipase. Colipase anchors lipase to fat droplets. Lipase releases fatty acids and monoacylglycerols.",
  ],
  [
    "Lipase · second cleavage",
    8,
    pancreas,
    intestinal,
    "Further hydrolysis of partial glycerides yields absorbable products. These two lipase rates are consecutive transfers.",
  ],
  [
    "Bile salts · nonenzymatic",
    null,
    "Liver → hepatic ducts · gallbladder via cystic duct → common bile duct → major papilla",
    intestinal,
    "Bile salts aid emulsification and mixed micelle formation. They do not hydrolyze fat.",
  ],
];
export function enzymePanel(scope, initial, request) {
  const box = document.createElement("div");
  box.id = "enzymes";
  box.hidden = true;
  box.innerHTML = `<div class="enzymeHead"><button id="enzymeToggle" aria-controls="enzymeList">Enzymes</button><time id="physClock"></time><button id="realTime" title="Toggle between an accelerated tour and physiological time at the selected speed"></button></div>
 <section id="enzymeList" aria-label="Enzyme activity">
 <div id="conditions"></div><div id="cleavage" hidden></div>
 <svg viewBox="0 0 280 94" id="routes" role="img" aria-label="Highlighted pathways have substrate in the model">
 ${[
   ["Salivary", "Salivary ducts", "Bolus"],
   ["Gastric", "Glands & pits", "Stomach"],
   ["Pancreas", "Main duct", "Duodenum"],
   ["Liver / GB", "Bile duct", "Duodenum"],
   ["Enterocyte", "Membrane", "Brush border"],
 ]
   .map(
     ([from, via, to], i) =>
       `<g transform="translate(0 ${i * 19 + 9})"><text y="4">${from}</text><path d="M63 0h27m-4 -3l4 3-4 3M177 0h27m-4 -3l4 3-4 3"/><text x="133" y="4" text-anchor="middle">${via}</text><text x="210" y="4">${to}</text></g>`,
   )
   .join("")}
 </svg>
 <div class="enzymeHint">% of starting nutrient per minute · select for modeled site equivalents and assumed kinetics</div>
 ${routes.map(([name, id, route, site, note]) => `<details><summary><strong>${name}</strong><b></b><div class="enzymePath">${route}</div><div class="enzymeSite">${site}</div></summary><span class="enzymeDose"></span><div class="enzymeNote">${note}<div class="matrixEvidence"></div><span class="kineticInfo"></span>${name.startsWith("Bile") ? "" : '<progress max="1" aria-label="Substrate saturation"></progress>'}${referenceCard(id)}</div></details>`).join("")}
 </section>`;
  scope.append(box);
  bindAssays(box);
  const list = box.querySelector("section"),
    toggle = box.querySelector("#enzymeToggle"),
    mode = box.querySelector("#realTime"),
    clock = box.querySelector("time"),
    conditions = box.querySelector("#conditions");
  const cleavageBox = box.querySelector("#cleavage");
  cleavageBox.innerHTML =
    "Peptide bonds cleaved · fitted estimate" +
    chickenFits
      .map(
        (f) =>
          "<div>" +
          f.label +
          '<progress max="100"></progress><span></span></div>',
      )
      .join("") +
    "<small>Each phase capped at 60 min of exposure</small>";

  const showEggResponse = eggResponsePanel(cleavageBox);
  const showEggPancreas = eggPancreasPanel(cleavageBox);
  const showEgg = eggPanel(cleavageBox);
  const bars = [...cleavageBox.querySelectorAll("progress")];
  const branches = [...box.querySelectorAll("#routes g")];
  const rows = [...list.querySelectorAll(":scope > details")];
  const showRice = ricePanel(cleavageBox);
  const showBreadGastric = breadGastricPanel(cleavageBox);
  const showStarchAssay = starchAssayPanel(cleavageBox);
  const showSalmon = salmonPanel(cleavageBox);
  const showPastaProtein = pastaProteinPanel(cleavageBox);
  const showSucrose = sucrasePanel(rows[routes.findIndex((r) => r[1] === 2)]);
  const showOral = oralPanel(rows[routes.findIndex((r) => r[1] === 0)]);
  salivaPanel(rows[routes.findIndex((r) => r[1] === 0)]);
  let lastFood;
  let real = initial?.real ?? false;
  function show(open) {
    list.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
  }
  show(initial?.enzymes ?? true);
  const molecular = brushView(box, initial, request);
  const trypsin = document.createElement("button");
  trypsin.id = "inspectTrypsin";
  trypsin.textContent = "Bovine trypsin · 3VPK water attack";
  trypsin.onclick = molecular.openTrypsin;
  rows[routes.findIndex(([, id]) => id === 4)]
    .querySelector(".enzymeNote")
    .append(trypsin);
  const elastase = document.createElement("button");
  elastase.id = "inspectElastase";
  elastase.textContent = "Porcine elastase · 1QIX water attack";
  elastase.onclick = molecular.openElastase;
  trypsin.after(elastase);
  const acylation = document.createElement("button");
  acylation.id = "inspectAcylation";
  acylation.textContent = "Bovine trypsin · 2PTC forced acylation";
  acylation.onclick = molecular.openAcylation;
  trypsin.before(acylation);
  const humanTrypsin = document.createElement("button");
  humanTrypsin.id = "inspectHumanTrypsin";
  humanTrypsin.textContent = "Human trypsin · 7QE8 peptide model";
  humanTrypsin.onclick = molecular.openHumanTrypsin;
  acylation.before(humanTrypsin);
  const adduct = document.createElement("button");
  adduct.id = "inspectAmylase";
  adduct.textContent = "View covalent intermediate · 3IJ7";
  adduct.onclick = molecular.openAmylase;
  rows[routes.findIndex(([, id]) => id === 1)]
    .querySelector(".enzymeNote")
    .append(adduct);
  toggle.onclick = () => {
    molecular.hide();
    show(list.hidden);
    request();
  };
  function setMode() {
    mode.textContent = real ? "Real time" : "Fast tour";
    mode.setAttribute("aria-pressed", String(real));
  }
  setMode();
  mode.onclick = () => {
    real = !real;
    setMode();
    request();
  };
  const write = (node, value) => {
    if (node.textContent !== value) node.textContent = value;
  };
  const refs = rows.map((row) => [
    row.querySelector("b"),
    row.querySelector(".enzymeSite"),
    row.querySelector(".enzymeDose"),
    row.querySelector(".kineticInfo"),
    row.querySelector("progress"),
  ]);
  lipolysisPanel(
    rows[routes.findIndex(([, id]) => id === 7)].querySelector(".enzymeNote"),
  );
  milkPanel(
    rows[routes.findIndex(([, id]) => id === 4)].querySelector(".enzymeNote"),
  );
  rows.forEach((row) => (row.ontoggle = request));
  return {
    pause: molecular.pause,
    real: () => real,
    save: () => ({ real, enzymes: !list.hidden, ...molecular.save() }),
    sync(active) {
      if (!active) molecular.pause();
      box.hidden = !active;
    },
    draw({
      time,
      flux,
      environment: env,
      food,
      cleavage,
      egg,
      eggKinetics,
      eggResponse,
      pancreaticEgg,
      riceProtein,
      riceCooking,
      breadGastric,
      nutrients,
      gastricStarch,
      intestinalStarch,
      sucrose,
      oral,
      salmonProtein,
      pastaProtein,
      secretion,
      secreted,
      sites,
      substrate,
      brush,
    }) {
      molecular.draw({ food, brush });
      write(clock, formatElapsed(time, food.timing));
      if (list.hidden) return;
      showSucrose(food, sucrose);
      showOral(food, oral);
      showEgg(egg, eggKinetics);
      showEggPancreas(pancreaticEgg);
      showEggResponse(eggResponse);
      showRice(riceProtein, riceCooking);
      showBreadGastric(breadGastric);
      showStarchAssay({ food, nutrients, gastricStarch, intestinalStarch });
      showSalmon(salmonProtein);
      showPastaProtein(pastaProtein);
      cleavageBox.hidden = food.key !== "chicken";
      if (!cleavageBox.hidden)
        bars.forEach((b, i) => {
          b.value = cleavage[i];
          write(b.nextElementSibling, cleavage[i].toFixed(2) + "%");
        });
      if (lastFood !== food) {
        lastFood = food;
        rows.forEach((row, i) => {
          const id = routes[i][1];
          if (id >= 6)
            row.querySelector(".assay").outerHTML = referenceCard(
              id,
              food.lipidRef,
            );
        });
        rows.forEach(
          (r, i) =>
            (r.querySelector(".matrixEvidence").innerHTML = evidence(
              food,
              routes[i][1],
            )),
        );
      }
      const stomach = time >= 8.6,
        active = flux[1] > 0 || flux[4] > 0 || flux[7] > 0;
      write(
        conditions,
        (stomach
          ? "Gastric pH ≈ " + env.gastricPH.toFixed(1)
          : "Oral phase & transit") +
          " · Pancreatic delivery ≈ " +
          Math.round(env.delivery * food.drive * 100) +
          "% of reference peak",
      );
      [flux[0], flux[3] + flux[6], active, active, flux[2] + flux[5]].forEach(
        (v, i) => {
          const g = branches[i];
          if (g.classList.contains("lit") !== !!v)
            g.classList.toggle("lit", !!v);
        },
      );
      rows.forEach((row, i) => {
        const id = routes[i][1];
        const rate = id === null ? Number(active) : flux[id];
        const on = rate > 0;
        if (row.classList.contains("working") !== on)
          row.classList.toggle("working", on);
        const [value, site, dose, info, bar] = refs[i];
        if (id === 2) {
          write(dose, "Brush border · two catalytic domains");
          write(
            info,
            "Maltose and isomaltose compete for each domain. Choose 3D to inspect the measured constants and modeled rates.",
          );
          bar.hidden = true;
        } else if (id !== null) {
          const [km, kcat] = parameters(food)[id];
          const local = id === 2 || id === 5;
          const source =
            id === 8
              ? "Shared pancreatic lipase pool"
              : id >= 6
                ? "Model secretion ≈ " +
                  (secretion[id] * mgPerNmol).toFixed(3) +
                  " mg/min · Σ " +
                  (secreted[id] * mgPerNmol).toFixed(2) +
                  " mg"
                : local
                  ? "Local enzyme · no duct"
                  : "Model secretion ≈ " +
                    secretion[id].toFixed(1) +
                    " nmol/min · Σ " +
                    secreted[id].toFixed(0) +
                    " nmol";
          write(dose, source);
          const fraction = saturation(substrate[id], km);
          const gastricModel = id === 0 && time > 8.6 && gastricStarch !== null;
          const fitted =
            gastricModel || (matrixFit(food, id) && (id !== 0 || time <= 1.6));
          bar.hidden = !!fitted;
          if (row.open) bar.value = fraction;
          write(
            info,
            fitted
              ? (gastricModel
                  ? "Gastric short-product model · "
                  : "Matrix model · ") +
                  ((rate * food.mass[Math.floor(id / 3)]) / 100).toFixed(3) +
                  " g/min · supply tracked separately"
              : "Substrate " +
                  substrate[id].toFixed(1) +
                  " mM · saturation " +
                  (fraction * 100).toFixed(1) +
                  "% · apparent Km " +
                  km +
                  " mM · model turnover " +
                  kcat +
                  " s⁻¹ · " +
                  sites[id].toFixed(1) +
                  " nmol sites · " +
                  ((rate * food.mass[Math.floor(id / 3)]) / 100).toFixed(3) +
                  " g/min",
          );
        }
        write(
          value,
          !on
            ? "No flux"
            : id === null
              ? "Present"
              : rate < 0.01
                ? "<0.01%"
                : rate.toFixed(2) + "%",
        );
        if (!i)
          write(
            site,
            stomach
              ? "Buffered food in stomach"
              : time < 1.6
                ? "Mouth"
                : "Swallowed bolus",
          );
      });
    },
  };
}
