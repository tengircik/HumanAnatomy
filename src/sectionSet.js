import {
  Box3,
  BufferGeometry,
  BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  DoubleSide,
} from "three";
import { sectionCap, joinSections } from "./section.js";
import UnionWorker from "./sectionUnion.worker.js?worker&inline";

export function sectionSet(scene, draw) {
  const fills = new Map();
  let priorTraces = [],
    composites = [];
  const bounds = new Box3(),
    box = new Box3();
  const overlay = new Mesh(
    new BufferGeometry(),
    new MeshBasicMaterial({
      color: 0xffc42b,
      side: DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    }),
  );
  overlay.visible = false;
  overlay.frustumCulled = false;
  overlay.renderOrder = 2;
  scene.add(overlay);
  let previous = [],
    timer,
    worker,
    job = null,
    result = null,
    failed = false;

  function cancel() {
    clearTimeout(timer);
    job = null;
    if (worker) worker.terminate();
    worker = null;
    result = null;
    failed = false;
    overlay.visible = false;
    if (overlay.geometry.hasAttribute("position")) {
      overlay.geometry.dispose();
      overlay.geometry = new BufferGeometry();
    }
  }

  function request(data) {
    job = data;
    // Defer expensive polygon operations while the plane or tissue moves.
    timer = setTimeout(() => {
      if (job !== data) return;
      function finish(answer) {
        if (job !== data) return;
        job = null;
        worker?.terminate();
        worker = null;
        if (!answer || answer.error) failed = true;
        else {
          result = answer;
          if (answer.vertices.length) {
            overlay.geometry.setAttribute(
              "position",
              new BufferAttribute(answer.vertices, 3),
            );
          }
        }
        draw();
      }
      try {
        worker = new UnionWorker();
        worker.onmessage = (e) => finish(e.data);
        worker.onerror = worker.onmessageerror = () => finish(null);
        worker.postMessage(data);
      } catch {
        finish(null);
      }
    }, 140);
  }

  function update(
    list,
    axis,
    offset,
    reverse,
    illustration,
    showTraces = true,
  ) {
    const active = new Set(),
      sets = [],
      openings = new Map();
    let message = "",
      invalid = 0,
      area = 0,
      largest = 0;
    bounds.makeEmpty();
    update.rows = [];
    update.area = null;
    update.bounds = null;
    for (const m of list) {
      if (offset === null || axis < 0) break;
      // Only static geometry can use a fixed local bounding box.
      if (
        list.length > 1 &&
        !m.isSkinnedMesh &&
        !m.geometry.morphAttributes.position
      ) {
        m.updateWorldMatrix(true, false);
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        box.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
        if (
          offset < box.min.getComponent(axis) ||
          offset > box.max.getComponent(axis)
        )
          continue;
      }
      active.add(m);
      if (!fills.has(m)) fills.set(m, sectionCap(scene));
      const fill = fills.get(m);
      message = fill(m, axis, offset, reverse, illustration, showTraces);
      if (fill.traceBounds) bounds.union(fill.traceBounds);
      if (fill.bounds || fill.reason !== "No intersection")
        update.rows.push({
          source: m.userData,
          area: fill.area,
          reason: fill.reason + (fill.traceInfo ? " · " + fill.traceInfo : ""),
        });
      if (fill.open)
        openings.set(fill.open, { mesh: m, fill, row: update.rows.at(-1) });
      if (fill.bounds) {
        bounds.union(fill.bounds);
        sets.push(fill.polygons);
        area += fill.area;
        largest = Math.max(largest, fill.area);
      } else if (fill.reason !== "No intersection") invalid++;
    }
    const traces = [...openings.keys()];
    if (
      traces.length !== priorTraces.length ||
      traces.some((item, i) => item !== priorTraces[i])
    ) {
      const prior = composites;
      composites = joinSections(traces, axis, offset, reverse).map(
        (join, index) => ({
          ...join,
          cap: prior[index]?.cap ?? sectionCap(scene),
        }),
      );
      for (let i = composites.length; i < prior.length; i++)
        prior[i].cap.dispose();
      priorTraces = traces;
    }
    for (const [
      idx,
      { members, result: combined, cap, largestGap },
    ] of composites.entries()) {
      const lead = openings.get(members[0]).mesh;
      cap(lead, axis, offset, reverse, illustration, false, combined);
      for (const member of members) {
        const { fill, row } = openings.get(member);
        fill.hideTrace();
        row.reason =
          "Shared cut " +
          (idx + 1) +
          " · " +
          members.length +
          " surfaces · " +
          combined.cm2.toPrecision(4) +
          " cm² combined" +
          (largestGap
            ? largestGap < 1e-9
              ? " · source seams aligned within 1 nm"
              : " · source seams aligned within " +
                (largestGap * 1e6).toFixed(2) +
                " μm"
            : "");
      }
      bounds.union(cap.bounds);
      sets.push(combined.polygons);
      area += combined.cm2;
      largest = Math.max(largest, combined.cm2);
      invalid -= members.length;
    }
    for (const [m, fill] of fills)
      if (!active.has(m)) {
        fill.dispose();
        fills.delete(m);
      }
    if (
      sets.length !== previous.length ||
      sets.some((x, i) => x !== previous[i])
    ) {
      cancel();
      previous = sets;
    }
    if (!bounds.isEmpty()) update.bounds = bounds;
    if (list.length <= 1) {
      if (sets.length) update.area = area;
      return message;
    }
    const prefix =
      sets.length +
      " filled" +
      (composites.length ? " · " + composites.length + " joined" : "") +
      (invalid
        ? " · " +
          invalid +
          (showTraces ? " traced · partial" : " invalid · partial")
        : "");
    if (!sets.length) return invalid ? prefix : "No intersection";
    if (sets.length === 1) update.area = area;
    else if (
      result &&
      result.cm2 >= largest - 1e-6 &&
      result.cm2 <= area + 1e-6
    ) {
      update.area = result.cm2;
      overlay.visible = result.vertices.length > 0;
    } else if (failed || result) return prefix + " · Union unavailable";
    else {
      if (!job) request({ sets, axis, offset, reverse });
      return prefix + " · Measuring when still";
    }
    return (
      prefix +
      " · Union " +
      (update.area < 0.01
        ? update.area.toPrecision(3)
        : update.area.toFixed(2)) +
      " cm²" +
      (result?.shared > 0
        ? " · Yellow overlap " + result.shared.toPrecision(3) + " cm²"
        : "")
    );
  }
  return update;
}
