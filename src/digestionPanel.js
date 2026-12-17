import { nutrients, digestiveStage } from "./digestion.js";
import fields from "./fields.json" with { type: "json" };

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
 </section></div>`,
  );
  const el = (id) => scope.querySelector("#" + id),
    select = el("nutrient"),
    panel = el("pools"),
    toggle = el("digestion");
  const rows = [...panel.querySelectorAll(".poolRow")],
    bars = [...panel.querySelectorAll("i")];
  let field;
  select.value = initial?.nutrient ?? "0";
  function expand(open) {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    request();
  }
  toggle.onclick = () => expand(panel.hidden);
  select.onchange = request;
  el("enzymeField").onclick = () => study(field);
  panel.hidden = !initial?.expanded;
  toggle.setAttribute("aria-expanded", String(!panel.hidden));
  const write = (node, value) => {
    if (node.textContent !== value) node.textContent = value;
  };
  return {
    sync(active) {
      el("chemistry").hidden = !active;
    },
    save() {
      return { expanded: !panel.hidden, nutrient: select.value };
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
    },
  };
}
