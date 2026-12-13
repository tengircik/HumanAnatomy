import { Vector3, Box3, MathUtils } from "three";

// Matched axial landmarks, in ascending order. Coordinates remain in metres.
export function landmarks(meshes, floor) {
  const center = (...names) => {
    const box = new Box3();
    for (const m of meshes)
      if (names.includes(m.userData.name)) box.expandByObject(m);
    if (box.isEmpty()) throw Error("Missing landmark " + names);
    return box.getCenter(new Vector3());
  };
  const eyes = center("iris_L", "iris_R");
  const crown = new Box3().setFromObject(
    meshes.find((m) => m.userData.name === "skin"),
  ).max.y;
  return [
    new Vector3(0, floor, 0),
    center("patella_L", "patella_R"),
    new Vector3(0, floor + 1, -0.025),
    center("left_ventricle", "heart_left_ventricle").setX(0),
    center("cricoid_cartilage"),
    eyes,
    new Vector3(eyes.x, crown, eyes.z - 0.08),
  ];
}

export function mapPoint(point, from, to) {
  let i = 1;
  while (i < from.length - 1 && from[i].y < point.y) i++;
  const t = (point.y - from[i - 1].y) / (from[i].y - from[i - 1].y);
  const interpolate = (arr) => arr[i - 1].clone().lerp(arr[i], t);
  return point.clone().sub(interpolate(from)).add(interpolate(to));
}

// Keep one target per zoom gesture. A stationary cursor must never repeatedly
// shift the axis as the model gets larger.
export function navigation(view, events, pick) {
  const { controls, cam, canvas, anchors, sex } = view;
  let anchor = null,
    timer,
    lastX,
    lastY,
    surface;
  const home = anchors[2];
  function reset() {
    view.pair = null;
    anchor = null;
    surface = null;
    clearTimeout(timer);
  }
  function zoom(factor, e) {
    events.active(sex);
    const offset = cam.position.clone().sub(controls.target);
    const old = offset.length();
    const dist = MathUtils.clamp(
      old * factor,
      controls.minDistance,
      controls.maxDistance,
    );
    const full = Math.max(2.32, 1.08 / cam.aspect) / 0.5735;
    if (
      factor < 1 &&
      e &&
      (!anchor || Math.hypot(e.clientX - lastX, e.clientY - lastY) > 40)
    ) {
      lastX = e.clientX;
      lastY = e.clientY;
      const hit = pick(e);
      surface = hit?.object;
      view.pair = null;
      anchor = controls.target.clone();
      if (hit && !view.focused) {
        const eyes = anchors[5];
        if (old > 0.75 && Math.abs(hit.point.y - eyes.y) < 0.105) {
          anchor.copy(eyes);
        } else if (surface.userData.arm) {
          anchor.copy(hit.point);
          view.pair = {
            index: view.arms.indexOf(surface),
            point: anchor.clone(),
          };
        } else if (old > 0.75) {
          anchor.copy(hit.point);
          anchor.x = 0;
        } else {
          anchor.copy(hit.point);
        }
      }
    }
    if (factor > 1) {
      reset();
      const blend = MathUtils.clamp(
        (dist - old) / Math.max(0.0001, full - old),
        0,
        1,
      );
      controls.target.lerp(home, blend);
      if (dist >= full * 0.9) view.focused = false;
    } else if (anchor) {
      const blend = 1 - Math.pow(dist / old, 2.4);
      controls.target.lerp(anchor, blend);
    }
    cam.position.copy(controls.target).add(offset.setLength(dist));
    controls.update();
    if (factor < 1) {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (dist < 1.65 && surface) events.detail(view, surface);
        if (dist < 0.14) events.zoom(sex, surface);
      }, 120);
    }
  }
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      const delta =
        e.deltaY *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1);
      zoom(Math.exp(MathUtils.clamp(delta * 0.00088, -3, 3)), e);
    },
    { capture: true, passive: false },
  );
  canvas.addEventListener("pointerdown", reset);
  return { zoom, reset };
}
