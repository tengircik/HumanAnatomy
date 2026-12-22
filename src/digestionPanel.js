import { nutrients, digestiveStage } from "./digestion.js";
import { defaultDelayMinutes, nutrientRoutes } from "./nutrientTransport.js";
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
 <label>Assumed transit time <select id="transportDelay"></select></label>
 <dl>
 <dt>Crossed intestinal wall</dt><dd id="transportAbsorbed"></dd>
 <dt>In transit</dt><dd id="transportPending"></dd>
 <dt id="transportDestination"></dt><dd id="transportArrived"></dd>
 <dt>Absorption rate</dt><dd id="transportUptake"></dd>
 <dt>Arrival rate</dt><dd id="transportRate"></dd>
 </dl>
 <small>Grams of original nutrient equivalent. Rates use up to the last physiological minute. Transit times are editable assumptions. Hepatic extraction and the separate sucrose assay are outside this balance.</small>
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
      const { absorbed, inTransit, arrived, uptakeRate, arrivalRate } =
        state.transport(index, assumptions[index]);
      write(el("transportAbsorbed"), absorbed.toFixed(3) + " g");
      write(el("transportPending"), inTransit.toFixed(3) + " g");
      write(el("transportArrived"), arrived.toFixed(3) + " g");
      write(el("transportUptake"), uptakeRate.toFixed(3) + " g/min");
      write(el("transportRate"), arrivalRate.toFixed(3) + " g/min");
    },
  };
}
