import { Group } from "three";

// Preserve local transforms: cardiac motion and respiratory deformation
// continue in the original mesh space. Translation lives on the parent.
export function dissection() {
  const offsets = new Map();
  function set(meshes, x, y, z) {
    for (const m of meshes) {
      let parent = offsets.get(m);
      if (x === 0 && y === 0 && z === 0) {
        if (!parent) continue;
        parent.parent.add(m);
        parent.removeFromParent();
        offsets.delete(m);
      } else {
        if (!parent) {
          parent = new Group();
          m.parent.add(parent);
          parent.add(m);
          offsets.set(m, parent);
        }
        parent.position.set(x / 1000, y / 1000, z / 1000);
      }
      m.updateWorldMatrix(true, false);
    }
  }
  return {
    set,
    get: (mesh) =>
      offsets
        .get(mesh)
        ?.position.toArray()
        .map((n) => Math.round(n * 1000)) ?? [0, 0, 0],
    reset: () => set([...offsets.keys()], 0, 0, 0),
    get size() {
      return offsets.size;
    },
  };
}

export function detachControls(holder, state, targets, change) {
  const box = document.createElement("details");
  box.id = "detach";
  box.innerHTML =
    "<summary>Separate structures</summary>" +
    ["Left / right", "Down / up", "Back / front"]
      .map(
        (label, i) =>
          "<label>" +
          label +
          ' <output></output><input aria-label="' +
          label +
          ' offset in mm" type="range" min="-400" max="400" step="1" value="0"></label>',
      )
      .join("") +
    "<button>Return selection</button><button>Return all</button><small>World axes · offsets replace prior positions. Measurements use displaced surfaces.</small>";
  holder.append(box);
  const sliders = [...box.querySelectorAll("input")],
    outputs = box.querySelectorAll("output"),
    [reset, all] = box.querySelectorAll("button");
  function refresh() {
    const values = targets.map(state.get);
    sliders.forEach((s, i) => {
      const mixed = values.some((v) => v[i] !== values[0][i]);
      s.value = mixed ? 0 : values[0][i];
      outputs[i].textContent = mixed ? "Mixed" : s.value + " mm";
    });
    all.disabled = !state.size;
    reset.disabled = !values.some((v) => v.some(Boolean));
  }
  function commit() {
    refresh();
    change();
  }
  sliders.forEach(
    (s, i) =>
      (s.oninput = () => {
        const n = Number(s.value);
        for (const m of targets) {
          const v = state.get(m);
          v[i] = n;
          state.set([m], ...v);
        }
        commit();
      }),
  );
  reset.onclick = () => {
    state.set(targets, 0, 0, 0);
    commit();
  };
  all.onclick = () => {
    state.reset();
    commit();
  };
  refresh();
}
