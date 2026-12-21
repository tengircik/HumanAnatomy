import data from "./scanForces.json" with { type: "json" };

export function forcePanel(parent, refresh) {
  const el = document.createElement("details");
  el.id = "forceStudy";
  el.innerHTML = `<summary>Energy and hydrogen force</summary>
 <output></output><svg viewBox="0 0 250 72" role="img" aria-label="Cluster energy relative to the first geometry in this stage"></svg>
 <small>ΔE in kJ/mol from this stage’s start. The pink arrow shows projected force direction at fixed 3D length. Rotate to inspect. Energies exclude restraint penalties. These constrained geometries do not give a free energy barrier or a rate.</small>`;
  parent.after(el);
  const plot = el.querySelector("svg");
  el.ontoggle = () => {
    if (!el.hidden && !parent.closest("[hidden]")) refresh();
  };
  return (name, i) => {
    const series = data[name];
    el.hidden = !series;
    if (!series || !el.open) return null;
    const { rows, proton } = series;
    const { delta, force } = rows[i],
      norm = Math.hypot(...force);
    const values = rows.map((r) => r.delta),
      lo = Math.floor(Math.min(...values)),
      hi = Math.ceil(Math.max(...values));
    const x = (j) => 36 + 8.5 * j,
      y = (e) => 9 + (54 * (hi - e)) / (hi - lo);
    el.querySelector("output").textContent =
      "ΔE " +
      delta.toFixed(1) +
      " kJ/mol · |F(H" +
      (proton + 1) +
      ")| " +
      norm.toFixed(1) +
      " kJ/(mol·Å)";
    plot.innerHTML = `<path stroke="#526777" d="M36 ${y(0)}H240"/>
 <g fill="currentColor" font-size="10"><text x="0" y="12">${hi}</text><text x="0" y="66">${lo}</text></g>
 <polyline fill="none" stroke="#83d6ff" stroke-width="1.8" points="${values.map((e, j) => [x(j), y(e)]).join(" ")}"/>
 <path stroke="white" d="M${x(i)} 2V70"/><circle fill="white" cx="${x(i)}" cy="${y(delta)}" r="3"/>`;
    return norm ? { proton, direction: force.map((v) => v / norm) } : null;
  };
}

export function drawForce(ctx, project, frame) {
  const { proton, direction } = frame.arrow,
    point = frame.points[proton];
  const [x, y] = project(point),
    [u, v] = project(point.map((p, i) => p + 2 * direction[i]));
  const length = Math.hypot(u - x, v - y);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(v - y, u - x));
  ctx.strokeStyle = "#ff8cc8";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, 2 * Math.PI);
  if (length > 9) {
    ctx.moveTo(5, 0);
    ctx.lineTo(length, 0);
    ctx.moveTo(length - 7, -5);
    ctx.lineTo(length, 0);
    ctx.lineTo(length - 7, 5);
  }
  ctx.stroke();
  ctx.restore();
}
