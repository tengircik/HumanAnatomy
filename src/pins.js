import { Vector3 } from "three";

const pins = new Set(),
  p = new Vector3(),
  q = new Vector3();

// Use the source triangle until detail replacement, then reattach to the
// nearest rest vertex once. Never retain the disposed overview geometry.
function locate(pin) {
  const { mesh, rest } = pin,
    g = mesh.geometry;
  if (g.uuid !== pin.uuid) {
    let best = Infinity,
      index = 0;
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const d = q.fromBufferAttribute(pos, i).distanceToSquared(rest);
      if (d < best) {
        best = d;
        index = i;
      }
    }
    pin.vertices = [[index, 1]];
    pin.uuid = g.uuid;
  }
  p.setScalar(0);
  for (const [index, weight] of pin.vertices)
    p.addScaledVector(mesh.getVertexPosition(index, q), weight);
  return p.applyMatrix4(mesh.matrixWorld);
}

export function placePin(view, hit, text) {
  const { object: mesh, face, barycoord: w } = hit;
  const vertices = w
    ? [
        [face.a, w.x],
        [face.b, w.y],
        [face.c, w.z],
      ]
    : [[face.a, 1]];
  const rest = new Vector3();
  for (const [index, weight] of vertices)
    rest.addScaledVector(
      q.fromBufferAttribute(mesh.geometry.attributes.position, index),
      weight,
    );
  const node = document.createElement("button");
  node.className = "surfacePin";
  node.textContent = text;
  node.title = "Remove pin · " + text;
  const pin = {
    view,
    mesh,
    rest,
    vertices,
    text,
    node,
    uuid: mesh.geometry.uuid,
  };
  node.onclick = () => {
    pins.delete(pin);
    node.remove();
  };
  view.el.append(node);
  pins.add(pin);
}
export function clearPins() {
  for (const pin of pins) pin.node.remove();
  pins.clear();
}
export function updatePins(view) {
  if (!pins.size) return;
  const micro =
    view.study &&
    view.cam.position.distanceTo(view.controls.target) < view.study.start;
  for (const pin of pins) {
    if (pin.view !== view) continue;
    const { mesh, node } = pin;
    const pos = locate(pin);
    node.hidden = !!micro || !mesh.visible || view.clipped(pos);
    if (node.hidden) continue;
    pos.project(view.cam);
    node.hidden =
      Math.max(Math.abs(pos.x), Math.abs(pos.y), Math.abs(pos.z)) > 1;
    if (node.hidden) continue;
    pin.x = (pos.x + 1) / 2;
    pin.y = (1 - pos.y) / 2;
    node.style.left = pin.x * 100 + "%";
    node.style.top = pin.y * 100 + "%";
    node.classList.toggle("leftward", pin.x > 0.5);
  }
}
export function exportPins(view, ctx, offset) {
  const { width, height, clientWidth } = view.canvas;
  ctx.save();
  ctx.translate(offset, 0);
  ctx.beginPath();
  ctx.rect(0, 0, width, height);
  ctx.clip();
  const scale = width / clientWidth;
  ctx.scale(scale, scale);
  ctx.font = "600 12px sans-serif";
  for (const pin of pins) {
    if (pin.view !== view || pin.node.hidden) continue;
    const x = pin.x * clientWidth,
      y = (pin.y * height) / scale;
    const w = Math.min(
      clientWidth * 0.46,
      ctx.measureText(pin.text).width + 18,
    );
    const left = x + (pin.x > 0.5 ? -w - 6 : 6);
    ctx.fillStyle = "#122530";
    ctx.fillRect(left, y - 12, w, 24);
    ctx.fillStyle = "#64e5ce";
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "white";
    ctx.fillText(pin.text, left + 8, y + 4, w - 16);
  }
  ctx.restore();
}
