import { nutrients, digestiveStage } from "./digestion.js";
import {
  defaultDelayMinutes,
  nutrientRoutes,
  firstPass,
} from "./nutrientTransport.js";
import fields from "./fields.json" with { type: "json" };

const delayChoices = [
  [0, 0.25, 0.5, 1],
  [0, 0.25, 0.5, 1],
  [0, 15, 30, 60],
];

export function digestionPanel(scope, path, initial, request, study) {
  scope.insertAdjacentHTML(
    "beforeend",
    `
 <div id="chemistry" hidden>
 <button id="digestion" aria-controls="pools">Digestion</button>
 <section id="pools" aria-label="Chemical digestion" hidden>
 <select id="nutrient" aria-label="Nutrient">${nutrients.map((n, i) => '<option value="' + i + '">' + n.name + "</option>").join("")}</select>
 <div class="poolCaption">Whole meal · illustrative shares</div>
 <div class="poolBar" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
 ${Array.from({ length: 4 }, () => '<div class="poolRow"><span></span><b></b></div>').join("")}
 <div id="fragmentStage"></div>
 <div id="reaction"></div>
 <button id="enzymeField"></button>
 <details id="nutrientTransport">
 <summary>After absorption</summary>
 <p id="transportRoute"></p>
 <label>Transit pattern <select id="transportPattern"><option value="fixed">Fixed delay</option><option value="spread">Distributed transit</option></select></label>
 <label>Mean transit time <select id="transportDelay"></select></label>
 <dl>
 <dt>Crossed intestinal wall</dt><dd id="transportAbsorbed"></dd>
 <dt>In transit</dt><dd id="transportPending"></dd>
 <dt id="transportDestination"></dt><dd id="transportArrived"></dd>
 <dt>Absorption rate</dt><dd id="transportUptake"></dd>
 <dt>Arrival rate</dt><dd id="transportRate"></dd>
 </dl>
 <div id="hepaticBalance" hidden>
 <label>First-pass uptake <select id="hepaticFraction"><option value="0">0% · bypass uptake</option><option value="5">5% · scenario</option><option value="10">10% · scenario</option></select></label>
 <dl>
 <dt>Liver uptake</dt><dd id="hepaticMass"></dd>
 <dt>To systemic blood</dt><dd id="systemicMass"></dd>
 <dt>Hepatic uptake rate</dt><dd id="hepaticRate"></dd>
 <dt>Systemic entry rate</dt><dd id="systemicRate"></dd>
 </dl>
 <small>Starch-derived glucose only. Oral glucose studies inform the range. The selected share is an assumption for this meal. Uptake is cumulative, with no subsequent release modeled.</small>
 <a href="https://doi.org/10.1017/S0954422407315175" target="_blank" rel="noopener">Hepatic glucose review ↗</a>
 </div>
 <small>Original nutrient equivalents in grams. Rates average up to the last physiological minute. Distributed transit passes through two mixing compartments. Transit times are assumptions. The separate sucrose assay is excluded.</small>
 <a href="https://openstax.org/books/anatomy-and-physiology-2e/pages/23-7-chemical-digestion-and-absorption-a-closer-look" target="_blank" rel="noopener">Absorption pathways ↗</a>
 </details>
 </section></div>`,
  );
  const el = (id) => scope.querySelector("#" + id),
    select = el("nutrient"),
    panel = el("pools"),
    toggle = el("digestion");
  const rows = [...panel.querySelectorAll(".poolRow")],
    bars = [...panel.querySelectorAll("i")];
  const transport = el("nutrientTransport"),
    delay = el("transportDelay"),
    pattern = el("transportPattern"),
    hepatic = el("hepaticFraction"),
    assumptions = defaultDelayMinutes.map((min, index) => {
      const saved = initial?.transportDelays?.[index];
      return delayChoices[index].includes(saved) ? saved : min;
    });
  let field, transportIndex;
  select.value = initial?.nutrient ?? "0";
  function expand(open) {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    request();
  }
  toggle.onclick = () => expand(panel.hidden);
  select.onchange = request;
  transport.ontoggle = request;
  pattern.value = initial?.distributedTransit ? "spread" : "fixed";
  hepatic.value = ["0", "5", "10"].includes(initial?.hepaticPercent)
    ? initial.hepaticPercent
    : "0";
  pattern.onchange = hepatic.onchange = request;
  delay.onchange = () => {
    assumptions[transportIndex] = Number(delay.value);
    request();
  };
  el("enzymeField").onclick = () => study(field);
  panel.hidden = !initial?.expanded;
  transport.open = !!initial?.transportOpen;
  toggle.setAttribute("aria-expanded", String(!panel.hidden));
  const write = (node, value) => {
    if (node.textContent !== value) node.textContent = value;
  };
  return {
    sync(active) {
      el("chemistry").hidden = !active;
    },
    save() {
      return {
        expanded: !panel.hidden,
        nutrient: select.value,
        transportOpen: transport.open,
        distributedTransit: pattern.value === "spread",
        hepaticPercent: hepatic.value,
        transportDelays: [...assumptions],
      };
    },
    draw(state) {
      if (panel.hidden) return;
      for (const option of select.options)
        option.disabled = !state.food.mass[option.value];
      if (!state.food.mass[select.value])
        select.value = String(state.food.mass.findIndex((x) => x > 0));
      const index = Number(select.value),
        n = nutrients[index],
        values = state.nutrients[index];
      write(
        panel.querySelector(".poolCaption"),
        "Whole meal · " +
          state.food.mass[index].toFixed(1) +
          " g · estimated shares",
      );
      const labels = [
        "Intact " + n.name.toLowerCase(),
        n.intermediate,
        n.product,
        "Absorbed · " + n.route,
      ];
      let total = 0,
        previous = 0;
      values.forEach((v, i) => {
        total += v;
        const rounded = Math.round(total * 1000);
        bars[i].style.width = (rounded - previous) / 10 + "%";
        write(rows[i].firstChild, labels[i]);
        write(rows[i].lastChild, ((rounded - previous) / 10).toFixed(1) + "%");
        previous = rounded;
      });
      const [region, text, id] = digestiveStage(path, state.bolus.d, index);
      field = id;
      write(el("fragmentStage"), "Tracked fragment · " + region);
      write(el("reaction"), text);
      write(el("enzymeField"), "Microscopy · " + fields[id].label);
      if (!transport.open) return;
      if (transportIndex !== index) {
        transportIndex = index;
        const lipid = index === 2;
        delay.replaceChildren(
          ...delayChoices[index].map(
            (min) => new Option(min > 1 ? min + " min" : min * 60 + " s", min),
          ),
        );
        delay.value = assumptions[index];
        write(el("transportRoute"), nutrientRoutes[index]);
        write(
          el("transportDestination"),
          lipid ? "Reached venous blood" : "Reached liver",
        );
      }
      const balance = state.transport(
        index,
        assumptions[index],
        pattern.value === "spread",
      );
      const { absorbed, inTransit, arrived, uptakeRate, arrivalRate } = balance;
      el("hepaticBalance").hidden = index !== 0;
      if (index === 0) {
        const liver = firstPass(balance, Number(hepatic.value) / 100);
        write(el("hepaticMass"), liver.retained.toFixed(3) + " g");
        write(el("systemicMass"), liver.systemic.toFixed(3) + " g");
        write(el("hepaticRate"), liver.retainedRate.toFixed(3) + " g/min");
        write(el("systemicRate"), liver.systemicRate.toFixed(3) + " g/min");
      }
      write(el("transportAbsorbed"), absorbed.toFixed(3) + " g");
      write(el("transportPending"), inTransit.toFixed(3) + " g");
      write(el("transportArrived"), arrived.toFixed(3) + " g");
      write(el("transportUptake"), uptakeRate.toFixed(3) + " g/min");
      write(el("transportRate"), arrivalRate.toFixed(3) + " g/min");
    },
  };
}
