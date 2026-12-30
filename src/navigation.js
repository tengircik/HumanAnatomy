import { Vector3, Box3, MathUtils } from "three";

// Corresponding overlays share triangle order even when the two reference
// assemblies have different mesh counts. Preserve the hit within that triangle.
export function partnerAnchor(hit, peer) {
  const mesh = hit.object,
    d = mesh.userData;
  const other = peer.counterparts.get(d);
  if (!other || d.name === "skin") return;
  if (
    d.key &&
    hit.barycoord &&
    other.userData.key === d.key &&
    mesh.geometry.index &&
    other.geometry.index &&
    Number.isInteger(hit.faceIndex) &&
    hit.faceIndex >= 0 &&
    hit.faceIndex * 3 + 2 < mesh.geometry.index.count &&
    other.geometry.attributes.position.count ===
      mesh.geometry.attributes.position.count &&
    other.geometry.index.count === mesh.geometry.index.count &&
    [0, 1, 2].every(
      (i) =>
        other.geometry.index.getX(hit.faceIndex * 3 + i) ===
        mesh.geometry.index.getX(hit.faceIndex * 3 + i),
    )
  ) {
    const p = new Vector3(),
      v = new Vector3();
    for (let i = 0; i < 3; i++) {
      other.getVertexPosition(
        other.geometry.index.getX(hit.faceIndex * 3 + i),
        v,
      );
      p.addScaledVector(v, hit.barycoord.getComponent(i));
    }
    return other.localToWorld(p);
  }
  const bounds = new Box3().setFromObject(mesh);
  const normalized = bounds.getParameter(hit.point, new Vector3());
  if (!normalized.toArray().every(Number.isFinite)) return;
  const dest = new Box3().setFromObject(other);
  return dest.getSize(new Vector3()).multiply(normalized).add(dest.min);
}
export function pairedPoint(source, target) {
  const { delta, weight } = source.pair;
  return source.controls.target.clone().addScaledVector(delta, weight);
}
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
    new Vector3(0, floor + 0.93, -0.025),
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

// Interpolate projected scale in log space and always derive both positions
// from a stable anchor. Repeated wheel events do not accumulate pan.
export function navigation(view, events, pick) {
  const { controls, cam, canvas, anchors, sex } = view;
  let flight, lock, cursor;
  const distance = () => cam.position.distanceTo(controls.target);
  const home = anchors[2];
  const full = () => Math.max(2.42, 1.12 / cam.aspect) / 0.5735;
  function reset() {
    view.pair = null;
    lock = flight = cursor = null;
  }
  function acquire(e, old) {
    const hit = e && pick(e),
      origin = controls.target.clone();
    const target = origin.clone();
    const peer = events.peer(sex);
    let other = peer?.controls.target.clone();
    if (hit) {
      const eyes = anchors[5];
      if (
        !view.focused &&
        hit.object.userData.path[0] !== "Allen_brain" &&
        old > 0.75 &&
        Math.abs(hit.point.y - eyes.y) < 0.105
      ) {
        target.copy(eyes);
        other = peer?.anchors[5].clone();
      } else if (
        !view.focused ||
        old < 0.8 ||
        hit.object.userData.path[0] === "Allen_brain"
      ) {
        target.copy(hit.point);
        if (peer)
          other =
            partnerAnchor(hit, peer) || mapPoint(target, anchors, peer.anchors);
      }
    }
    const from = peer
      ? peer.controls.target.clone().sub(origin)
      : new Vector3();
    return {
      surface: hit?.object,
      origin,
      target,
      from,
      to: other ? other.sub(target) : new Vector3(),
      base: old,
    };
  }
  function zoom(factor, e) {
    events.active(sex);
    const current = distance(),
      old = flight?.goal ?? current;
    let goal = MathUtils.clamp(
      old * factor,
      controls.minDistance,
      Math.max(full(), controls.maxDistance),
    );
    if (
      !lock ||
      (e &&
        (!cursor ||
          Math.hypot(e.clientX - cursor.x, e.clientY - cursor.y) > 32) &&
        factor < 1)
    ) {
      lock = acquire(factor < 1 ? e : null, current);
      cursor = e ? { x: e.clientX, y: e.clientY } : null;
    }
    if (factor < 1 && (!view.study || current > view.study.start)) {
      const d = events.study(view, lock.surface);
      view.study = d
        ? { d, start: Math.min(0.055, (view.focusDistance || full()) * 0.52) }
        : null;
    }
    if (view.study) {
      goal = Math.max(goal, view.study.start * 0.019);
      if (
        !view.focused &&
        goal < view.study.start &&
        current >= view.study.start
      )
        events.inspectStudy(view.study.d);
    }
    const peer = events.peer(sex);
    let target, delta;
    if (goal >= lock.base) {
      const t = MathUtils.clamp(
        (goal - lock.base) / Math.max(0.00001, full() - lock.base),
        0,
        1,
      );
      target = lock.origin.clone().lerp(home, t);
      delta = lock.from
        .clone()
        .lerp(peer ? peer.anchors[2].clone().sub(home) : new Vector3(), t);
    } else {
      const t = 1 - Math.pow(goal / lock.base, 2.5);
      target = lock.origin.clone().lerp(lock.target, t);
      delta = lock.from.clone().lerp(lock.to, t);
    }
    if (factor < 1 && goal < 1.65 && lock.surface && !lock.requested) {
      events.detail(view, lock.surface);
      lock.requested = true;
    }
    const start = controls.target.clone();
    const initial = peer
      ? peer.controls.target.clone().sub(start)
      : new Vector3();
    flight = {
      now: performance.now(),
      // Give longer jumps enough frames to pass through the tissue scale.
      duration: MathUtils.clamp(
        145 + 55 * Math.abs(Math.log(goal / current)),
        145,
        540,
      ),
      current,
      goal,
      start,
      target,
      initial,
      delta,
      direction: cam.position.clone().sub(start).normalize(),
    };
    events.cameraChanged(view);
  }
  function step(now) {
    if (!flight) return;
    const f = flight;
    const t = MathUtils.clamp((now - f.now) / f.duration, 0, 1);
    const ease = t * (2 - t);
    const distance = f.current * Math.pow(f.goal / f.current, ease);
    controls.target.lerpVectors(f.start, f.target, ease);
    cam.position.copy(controls.target).addScaledVector(f.direction, distance);
    view.pair = { delta: f.initial.clone().lerp(f.delta, ease), weight: 1 };
    controls.update();
    if (distance < 0.1) events.sync(view);
    events.cameraChanged(view);
    if (t < 1) return true;
    flight = null;
    if (f.goal >= full() * 0.98) {
      view.focused = false;
      view.study = null;
      reset();
      return;
    }
  }
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      const pixels =
        e.deltaY *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1);
      if (pixels) zoom(Math.exp(MathUtils.clamp(pixels * 0.00094, -3, 3)), e);
    },
    { capture: true, passive: false },
  );
  canvas.addEventListener("pointerdown", reset);
  return { zoom, step, reset };
}
