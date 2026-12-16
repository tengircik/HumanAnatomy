import { Vector3, MathUtils } from "three";
import routes from "./routes.json" with { type: "json" };

// Approximate stations in the same mm frame as the extracted bowel paths.
// Oral and distal stations follow palate, tongue, valve and rectal landmarks.
// Curvature is reduced in the viewer to avoid intersecting neighboring loops.
export function tract(sex) {
  const f = sex === "f",
    { small_intestine: small, colon } = routes[sex];
  const points = [],
    sections = [];
  let length = 0;
  function add(name, group, route) {
    const start = length;
    sections.push({
      name,
      group,
      start,
      label: name.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase()),
    });
    for (const xyz of route) {
      const p = new Vector3(...xyz),
        prev = points.at(-1);
      if (prev) {
        const step = p.distanceTo(prev.p);
        if (step < 0.5) continue;
        length += step;
      }
      points.push({ p, d: length });
    }
  }
  add(
    "mouth",
    "mouth",
    f
      ? [
          [-3, 709, 45],
          [-3, 712, 14],
          [-3, 710, -13],
          [-4, 701, -33],
        ]
      : [
          [3, 736, 114],
          [4, 737, 85],
          [4, 735, 60],
          [2, 728, 39],
        ],
  );
  add(
    "pharynx",
    "pharynx",
    f
      ? [
          [-5, 684, -48],
          [-7, 650, -53],
          [-10, 611, -46],
        ]
      : [
          [0, 710, 23],
          [-1, 675, 16],
          [-2, 642, 12],
        ],
  );
  add(
    "esophagus",
    "esophagus",
    f
      ? [
          [-7, 550, -80],
          [-3, 500, -102],
          [9, 450, -91],
          [23, 399, -72],
          [25, 374, -66],
        ]
      : [
          [0, 590, 1],
          [2, 540, -14],
          [4, 500, -15],
          [13, 426, 11],
          [19, 404, 17],
        ],
  );
  add(
    "stomach",
    "stomach",
    f
      ? [
          [43, 365, -65],
          [68, 349, -62],
          [77, 319, -48],
          [66, 288, -37],
          [40, 270, -28],
          [7, 263, -18],
        ]
      : [
          [40, 401, 22],
          [68, 399, 30],
          [81, 373, 49],
          [70, 344, 63],
          [42, 328, 69],
          [16, 339, 67],
        ],
  );
  add("pylorus", "stomach", [small.duodenum_superior[0]]);
  for (const [name, line] of Object.entries(small))
    add(name, "small_intestine", line);
  add(
    "terminal_ileum",
    "small_intestine",
    f
      ? [
          [-25, 94, -27],
          [-47, 112, -24],
          [-68, 145, -32],
        ]
      : [
          [2, 124, 39],
          [-11, 150, 52],
          [-34, 173, 60],
        ],
  );
  add("ileocecal_valve", "colon", [f ? [-78, 152, -34] : [-44, 175, 61]]);
  add(
    "cecum",
    "colon",
    f
      ? [[-88, 139, -30], [-97, 135, -32], colon.ascending_colon[0]]
      : [[-62, 151, 66], [-81, 153, 65], colon.ascending_colon[0]],
  );
  for (const [name, line] of Object.entries(colon)) add(name, "colon", line);
  add(
    "rectum",
    "colon",
    f
      ? [
          [5, 70, -109],
          [-3, 44, -123],
          [-4, 13, -120],
          [-4, 1, -108],
        ]
      : [
          [0, 85, -40],
          [0, 60, -65],
          [0, 15, -65],
          [0, -16, -50],
        ],
  );
  add(
    "anal_canal",
    "colon",
    f
      ? [
          [-4, -14, -106],
          [-4, -29, -111],
        ]
      : [
          [0, -30, -47],
          [0, -48, -50],
        ],
  );
  sections.forEach((s, i) => (s.end = sections[i + 1]?.start ?? length));
  const at = (d) => sections.findLast((s) => s.start <= d) ?? sections[0];
  const find = (name) => sections.find((s) => s.name === name);
  function startFor(d) {
    const name = d.name
      .replace("jejenum", "jejunum")
      .replace("horizonal", "horizontal")
      .replace("caecum", "cecum");
    const s =
      find(name) ??
      (d.path[0] === "colon"
        ? find("cecum")
        : sections.find((section) => section.group === d.path[0]));
    if (!s) return 0;
    return s.name === "stomach" ? s.start + 0.31 * (s.end - s.start) : s.start;
  }
  function sample(d, target) {
    let low = 0,
      high = points.length - 1;
    while (high - low > 1) {
      const mid = (low + high) >> 1;
      if (points[mid].d <= d) low = mid;
      else high = mid;
    }
    const a = points[low],
      b = points[high];
    return target.lerpVectors(
      a.p,
      b.p,
      MathUtils.clamp((d - a.d) / (b.d - a.d), 0, 1),
    );
  }
  // A monotonic depth coordinate keeps the camera inside a single continuous
  // wall. The smoothed lateral offsets retain gentle bends from the source.
  const a = new Vector3(),
    b = new Vector3();
  function center(d, out) {
    out.set(0, 0, -d);
    for (let j = -3; j <= 3; j++) {
      const t = d + 4 * j;
      sample(t, a);
      sample(t - 38, b);
      const k = 0.022 * (4 - Math.abs(j)) * MathUtils.smoothstep(d, 68, 145);
      out.x += (a.x - b.x) * k;
      out.y += (a.y - b.y + (a.z - b.z) * 0.4) * k;
    }
    return out;
  }
  return { length, sections, at, find, startFor, center };
}

// Blend wall character on both sides of each junction, including the camera light.
export function profiles(path) {
  const stop = (name, fraction = 0) => {
    const s = path.find(name);
    return s.start + (s.end - s.start) * fraction;
  };
  // distance, horizontal/vertical radii, longitudinal relief, circular relief,
  // colonic sacculation, lateral offset, brightness
  const stations = [
    [-35, 24, 16, 0, 0, 0, 0, 1],
    [0, 24, 16, 0, 0, 0, 0, 1],
    [stop("mouth", 0.44), 30, 19, 0, 0, 0, 0, 1],
    [stop("mouth", 0.8), 23, 16, 0.12, 0, 0, 0, 0.98],
    [stop("pharynx"), 15, 13, 0.3, 0, 0, 0, 0.95],
    [stop("pharynx", 0.67), 10, 9, 0.65, 0, 0, 0, 1],
    [stop("esophagus"), 7, 6, 0.9, 0, 0, 0, 1],
    [stop("esophagus", 0.91), 8, 7, 1, 0, 0, 0, 1],
    [stop("stomach"), 7, 6, 0.65, 0, 0, 0, 0.95],
    [stop("stomach", 0.21), 28, 23, 1.7, 0, 0, 5, 0.85],
    [stop("stomach", 0.44), 36, 29, 1.9, 0, 0, 9, 0.87],
    [stop("stomach", 0.71), 25, 20, 1.6, 0, 0, 3, 0.93],
    [stop("pylorus"), 11, 10, 0.55, 0.22, 0, 0, 0.96],
    [stop("pylorus", 0.65), 4.2, 4, 0.13, 0.32, 0, 0, 0.93],
    [stop("duodenum_superior"), 7, 7, 0, 0.48, 0, 0, 1],
    [stop("duodenum_descending"), 7, 7, 0, 0.86, 0, 0, 1],
    [stop("jejunum"), 6.6, 6.6, 0, 1, 0, 0, 1],
    [stop("ileum"), 6, 6, 0, 0.75, 0, 0, 1],
    [stop("terminal_ileum"), 5.6, 5.6, 0, 0.42, 0, 0, 1],
    [stop("ileocecal_valve"), 5, 3, 0, 0.28, 0, 0, 0.94],
    [stop("cecum", 0.35), 15, 14, 0, 0, 0.45, 0, 0.95],
    [stop("ascending_colon"), 12, 12, 0, 0, 1, 0, 0.98],
    [stop("sigmoid_colon"), 10, 10, 0, 0, 1, 0, 0.96],
    [stop("rectum"), 11, 11, 0, 0, 0.6, 0, 1],
    [stop("rectum", 0.46), 15, 15, 0, 0.18, 0, 0, 1],
    [stop("anal_canal"), 7, 7, 0.75, 0, 0, 0, 0.96],
    [path.length, 4, 4, 0.55, 0, 0, 0, 0.88],
    [path.length + 30, 3, 3, 0, 0, 0, 0, 0.4],
  ];
  return (d, out) => {
    const i = Math.max(
      1,
      d >= path.length + 30
        ? stations.length - 1
        : stations.findIndex((s) => s[0] >= d),
    );
    const a = stations[i - 1],
      b = stations[i],
      t = MathUtils.smoothstep(d, a[0], b[0]);
    for (let k = 1; k < a.length; k++)
      out[k - 1] = MathUtils.lerp(a[k], b[k], t);
    return out;
  };
}
