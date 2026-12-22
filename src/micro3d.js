import * as T from "three";
import traceUrl from "./cortex.bin?url";
import { profile } from "./cellProfiles.js";

// The trace has its own coordinate system. It is never registered to an atlas voxel.
const V = T.Vector3;
let trace;
const tree = () =>
  (trace ??= fetch(traceUrl)
    .then(async (response) => {
      if (!response.ok) throw Error("H01 data unavailable");
      return new Int16Array(await response.arrayBuffer());
    })
    .catch(() => null));

function build([label, type, feature], draw) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.2, 1800);
  const light = new T.DirectionalLight(0xffefd8, 2.05),
    rim = new T.DirectionalLight(0xafe7ff, 2.4);
  light.position.set(-4, 5, 4);
  rim.position.set(4, 2, -3);
  camera.add(light, rim);
  scene.add(camera, new T.HemisphereLight(0xffecdd, 0x512849, 1.17));
  scene.background = new T.Color(0x1c101e);
  scene.fog = new T.FogExp2(0x241523, 0.0034);
  const tissue = new T.Group(),
    cell = new T.Group(),
    inside = new T.Group();
  scene.add(tissue, cell, inside);
  let seed = 2987;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const isletColors = {
    insulin: 0x79b5a1,
    glucagon: 0xd99f70,
    somatostatin: 0xa99cce,
    pancreaticPolypeptide: 0xb5ba76,
  };
  const pancreaticIslet = Object.hasOwn(isletColors, feature);
  const color =
    isletColors[feature] ??
    {
      neural: 0xe7a266,
      fat: 0xe6b255,
      bone: 0xe2bf99,
      lymph: 0xbb8fc9,
      liver: 0xc47558,
      cardiac: 0xd06a65,
      nerve: 0x83c9bf,
      lung: 0xe69890,
      skin: 0xe3a183,
    }[type] ??
    0xd88c92;
  const obj = new T.Object3D(),
    axis = new V(0, 1, 0);
  function batch(group, geo, tint, count, alpha = 1) {
    const mat = new T.MeshStandardMaterial({
      color: tint,
      roughness: 0.46,
      transparent: alpha < 1,
      opacity: alpha,
      depthWrite: alpha === 1,
    });
    mat.userData.alpha = alpha;
    const mesh = new T.InstancedMesh(geo, mat, count);
    mesh.count = 0;
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  }
  function put(mesh, p, x, y, z, q) {
    obj.position.copy(p);
    obj.scale.set(x, y, z);
    obj.quaternion.copy(q || identity);
    obj.updateMatrix();
    mesh.setMatrixAt(mesh.count++, obj.matrix);
  }
  const identity = new T.Quaternion(),
    q = new T.Quaternion(),
    dir = new V(),
    mid = new V();
  function segment(mesh, a, b, r) {
    dir.subVectors(b, a);
    const l = dir.length();
    if (l < 0.00001) return;
    q.setFromUnitVectors(axis, dir.normalize());
    put(mesh, mid.lerpVectors(a, b, 0.5), r, l + r * 0.35, r, q);
  }
  const sphere = (res = 12) =>
    new T.SphereGeometry(1, res, Math.max(6, (res * 0.67) | 0));
  const fiber = (group, c, count) =>
    batch(group, new T.CylinderGeometry(1, 1, 1, 6, 1, true), c, count);
  const somas = batch(tissue, sphere(), color, 2100, 0.81);
  const nuclei = batch(tissue, sphere(9), 0x63355e, 2100);
  const strands = fiber(
    tissue,
    color,
    ["neural", "branch", "bone"].includes(type) ? 8000 : 2200,
  );
  const narrow = ["gut", "colon", "airway", "renal"].includes(type);
  const muscle = ["cardiac", "striated", "smooth", "connective"].includes(type);
  const ring = [
    "renal",
    "duct",
    "thyroid",
    "gastric",
    "acinar",
    "ovary",
    "testis",
    "vessel",
    "lung",
  ].includes(type);
  const flat = ["skin", "bladder", "oral", "cornea", "vessel", "lung"].includes(
    type,
  );
  const shape =
    type === "photoreceptor"
      ? [3.6, 7.8, 3.6]
      : type === "column"
        ? [5.5, 9, 5.5]
        : type === "duct"
          ? [5.8, 6.9, 6]
          : type === "branch"
            ? [7, 6, 6]
            : type === "nerve"
              ? [15, 3.4, 3.4]
              : muscle
                ? [14, 4, 4]
                : narrow
                  ? [5, 10, 5]
                  : flat
                    ? [8, 5, 6]
                    : [7, 7, 7];
  const origin = new V();
  const nu =
    type === "fat"
      ? new V(0, -5.8, 0)
      : type === "nerve"
        ? new V(0, -2.45, 0)
        : new V(
            0,
            narrow || type === "column" || type === "photoreceptor" ? -3 : 0,
            0,
          );
  function neighbor(p, s = 1, rot) {
    put(somas, p, ...shape.map((v) => v * s), rot);
    const offset = nu.clone().applyQuaternion(rot || identity);
    put(
      nuclei,
      p.clone().addScaledVector(offset, s),
      2.85 * s,
      type === "fat" ? 0.68 * s : 2.5 * s,
      2.55 * s,
      rot,
    );
  }
  if (pancreaticIslet) {
    // A cutaway opens toward the selected cell at the origin.
    const branches = [
      [
        [-62, -30, -19],
        [-35, -10, -24],
        [-5, 5, -26],
        [24, 11, -20],
        [62, 39, -16],
      ],
      [
        [-35, -10, -24],
        [-24, 16, -34],
        [-11, 39, -38],
        [3, 62, -34],
      ],
      [
        [24, 11, -20],
        [32, -13, -29],
        [26, -34, -31],
        [51, -47, -32],
      ],
    ].map((branch) => branch.map((xyz) => new V(...xyz)));
    const vessels = fiber(tissue, 0xa75566, 80);
    const walls = batch(tissue, sphere(), 0xa75566, 57);
    const paths = branches.map((points) =>
      new T.CatmullRomCurve3(points).getPoints(18),
    );
    const corridors = paths.flatMap((points) =>
      points.slice(1).map((p, i) => new T.Line3(points[i], p)),
    );
    for (const { start, end } of corridors) {
      segment(vessels, start, end, 3.1);
    }
    for (const point of paths.flat()) {
      // Endpoints meet at branch junctions. Segments overlap between samples.
      put(walls, point, 3.1, 3.1, 3.1);
    }
    const groups = Object.values(isletColors).map((tint) =>
      batch(tissue, sphere(), tint, 420, 0.87),
    );
    const closest = new V();
    for (let layer = 0; layer < 6; layer++)
      for (let row = -6; row <= 6; row++)
        for (let col = -7; col <= 7; col++) {
          const p = new V(
            12 * col + 6 * ((row + layer) & 1) + (rand() - 0.5) * 2,
            11 * row + 3 * (layer & 1) + (rand() - 0.5) * 2,
            -10.5 * layer + (rand() - 0.5) * 2,
          );
          const boundary =
            (p.x / 76) ** 2 + (p.y / 58) ** 2 + ((p.z + 19) / 43) ** 2;
          if (
            boundary > 0.92 + rand() * 0.16 ||
            p.length() < 15 ||
            corridors.some(
              (edge) =>
                edge
                  .closestPointToPoint(p, true, closest)
                  .distanceToSquared(p) < 94,
            )
          )
            continue;
          // Mixed populations with modest local enrichment and no universal mantle.
          const bias = 0.08 * Math.sin(p.x * 0.08 + p.y * 0.07);
          const selector = rand();
          const family =
            selector < 0.6 + bias
              ? 0
              : selector < 0.89
                ? 1
                : selector < 0.97
                  ? 2
                  : 3;
          const size = 5.3 + rand() * 0.65;
          put(groups[family], p, size, size * 0.94, size * 0.95);
          put(nuclei, p, 2.5, 2.4, 2.55);
        }
  } else if (ring) {
    const contents = batch(
      tissue,
      sphere(),
      type === "vessel" ? 0xb3293a : 0xf4c087,
      180,
      0.57,
    );
    for (let y = -3; y <= 3; y++)
      for (let x = -4; x <= 4; x++) {
        const radius = type === "lung" ? 30 : type === "acinar" ? 12 : 21;
        const center = new V(
          (x + 0.46 * (y % 2)) * (radius * 2 + 12) + radius,
          y * (radius * 2 + 7),
          -Math.abs(y) * 4,
        );
        const count = type === "lung" ? 15 : type === "acinar" ? 7 : 11;
        if (type === "thyroid" || type === "ovary")
          put(contents, center, 14, 14, 12);
        if (type === "vessel")
          for (let j = 0; j < 2; j++)
            put(
              contents,
              center.clone().add(new V(j * 9 - 4, j * 7 - 4, 0)),
              5,
              4,
              1.5,
            );
        for (let i = 0; i < count; i++) {
          if (!x && !y && !i) continue;
          const a = (i * 2 * Math.PI) / count;
          const radial = new V(
            -Math.cos(a) * radius,
            Math.sin(a) * radius,
            rand() * 4 - 2,
          );
          const spin = q.setFromAxisAngle(new V(0, 0, 1), Math.PI / 2 - a);
          neighbor(radial.add(center), 0.97, spin);
          neighbor(radial.clone().add(new V(1, 1, -13)), 0.95, spin);
        }
      }
  } else if (type === "bone") {
    const lamellae = fiber(tissue, 0xb9966f, 2400);
    for (let ring = 1; ring <= 8; ring++) {
      const r = ring * 18,
        count = ring * 6;
      const at = (a) => new V(Math.cos(a) * r - 36, Math.sin(a) * r, 0);
      for (let i = 0; i < count; i++) {
        const a = (i * 2 * Math.PI) / count;
        if (ring !== 2 || i !== 0) neighbor(at(a), 0.7);
        for (let j = 0; j < 6; j++)
          segment(
            lamellae,
            at(a + (j * Math.PI) / (3 * count)),
            at(a + ((j + 1) * Math.PI) / (3 * count)),
            1.3,
          );
        segment(
          strands,
          at(a),
          at(a).add(new V(18 * Math.cos(a), 18 * Math.sin(a), 0)),
          0.42,
        );
      }
    }
  } else if (type === "neural" || type === "branch") {
    for (let i = 0; i < 260; i++) {
      const p = new V(
        (rand() - 0.5) * 430,
        (rand() - 0.5) * 380,
        -10 - rand() * 100,
      );
      neighbor(p, 0.46 + rand() * 0.53);
      for (let j = 0; j < 5; j++) {
        let a = p;
        const axis = new V(
          rand() - 0.5,
          rand() - 0.5,
          rand() - 0.5,
        ).normalize();
        for (let l = 0; l < 6; l++) {
          const b = a
            .clone()
            .addScaledVector(axis, 5 + rand() * 5)
            .add(new V(rand() * 4 - 2, rand() * 4 - 2, rand() * 4 - 2));
          segment(strands, a, b, 0.82 - l * 0.115);
          a = b;
        }
      }
    }
  } else {
    for (let y = -12; y <= 12; y++)
      for (let x = -19; x <= 19; x++) {
        if (!x && !y) continue;
        const p = new V(
          (x + 0.45 * (y % 2)) * shape[0] * 1.95,
          y * shape[1] * 1.91,
          Math.sin(x * 0.4 + y * 0.8) * 2.3 + rand() * 1.5,
        );
        if (narrow) p.y += Math.sin(x * 0.52) * 6;
        if (
          ["immune", "islet", "cartilage", "branch", "lymph", "fat"].includes(
            type,
          )
        )
          p.add(new V(rand() * 6 - 3, rand() * 6 - 3, rand() * 9 - 4));
        if (type === "liver") p.y += Math.sin(x * 0.73) * 5;
        if (muscle) p.y += Math.sin(x * 0.6 + y * 0.2) * 2;
        neighbor(p, 0.92 + rand() * 0.16);
        neighbor(
          p
            .clone()
            .add(new V(shape[0] * 0.6, shape[1] * 0.52, -shape[2] * 1.8)),
          0.98,
        );
        if (type === "cardiac" && rand() < 0.19)
          segment(strands, p, p.clone().add(new V(15, 8, -2)), 2.4);
        if (type === "connective")
          segment(strands, p, p.clone().add(new V(34, rand() * 5, 2)), 0.75);
      }
  }

  const membrane = batch(cell, sphere(72), color, 1, 0.58);
  membrane.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
    float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
    float grain=fract(sin(dot(gl_FragCoord.xy,vec2(11.23,8.9)))*2945.);
    diffuseColor.a=clamp(diffuseColor.a*(.58+.14*grain)+.8*edge,0.,1.);
    outgoingLight+=vec3(.5,.33,.19)*edge;
    #include <opaque_fragment>`,
    );
  };
  put(membrane, origin, ...shape);
  const nucleus = batch(inside, sphere(38), 0x90508b, 1, 0.72);
  put(
    nucleus,
    nu,
    3.05,
    type === "fat" || type === "nerve" ? 0.81 : 2.78,
    type === "nerve" ? 1.26 : 2.9,
  );
  const dots = batch(inside, sphere(), 0xe7a4cb, 145);
  for (let i = 0; i < 140; i++) {
    const p = new V(rand() - 0.5, rand() - 0.5, rand() - 0.5)
      .normalize()
      .multiplyScalar(rand() * 2.64);
    if (type === "fat" || type === "nerve") p.y *= 0.25;
    if (type === "nerve") p.z *= 0.42;
    put(dots, p.add(nu), 0.084, 0.08, 0.09);
  }
  put(
    dots,
    nu.clone().add(new V(0.46, 0.14, 1)),
    0.79,
    type === "fat" ? 0.28 : 0.7,
    0.8,
  );
  const mito = batch(inside, sphere(16), 0xee8450, 48, 0.68);
  const cristae = fiber(inside, 0xffcf86, 600);
  const fibers = fiber(cell, color, 2100);
  const mitochondrialLabel =
    "Mitochondrion · Produces ATP through cellular respiration.";
  mito.name = cristae.name = mitochondrialLabel;
  nucleus.name = dots.name = "Nucleus · Contains most of the cell’s DNA.";
  membrane.name = "Plasma membrane · Regulates exchange with the surroundings.";
  if (type === "fat") {
    const droplet = batch(inside, sphere(32), 0xffd983, 1);
    droplet.name = "Lipid droplet · Stores neutral lipids.";
    put(droplet, new V(0, 0.56, 0), 6, 5.55, 6);
  } else if (type === "nerve") {
    const sheath = fiber(inside, 0x3e9d9b, 8);
    const axon = fiber(inside, 0xf59a60, 1);
    axon.name = "Axon · Conducts electrical signals.";
    sheath.name = "Myelin · Insulates the axon.";
    segment(axon, new V(-21, 0, 0), new V(21, 0, 0), 1.18);
    for (let x = -15; x < 16; x += 11)
      segment(sheath, new V(x, 0, 0), new V(x + 9.6, 0, 0), 1.84);
  } else {
    // Curved cisternae and ribosomes around the nucleus.
    const sheets = batch(inside, sphere(20), 0x61aba9, 200, 0.89);
    const granules = batch(inside, sphere(7), 0xffcd91, 850);
    sheets.name =
      "Rough endoplasmic reticulum · Processes newly synthesized proteins.";
    granules.name = "Ribosome · Translates messenger RNA into protein.";
    for (let j = 0; j < 6; j++) {
      for (let i = 0; i < 24; i++) {
        const a = i * 0.105 + j * 0.3;
        const r = 3.24 + j * 0.145 + 0.13 * Math.sin(a * 6 + j);
        const p = new V(
          r * Math.cos(a),
          r * Math.sin(a),
          0.42 * Math.sin(3 * a + j * 0.8) + 0.4 * (j - 2),
        ).add(nu);
        if (
          (p.x / shape[0]) ** 2 +
            (p.y / shape[1]) ** 2 +
            (p.z / shape[2]) ** 2 >
          0.81
        )
          continue;
        put(
          sheets,
          p,
          0.098,
          0.45,
          0.48,
          q.setFromAxisAngle(new V(0, 0, 1), a),
        );
        for (let k = 0; k < 4; k++)
          put(
            granules,
            p
              .clone()
              .add(
                new V(
                  rand() * 0.28 - 0.14,
                  rand() * 0.28 - 0.14,
                  rand() * 0.3 + 0.24,
                ),
              ),
            0.052,
            0.052,
            0.052,
          );
      }
    }
    for (let i = 0; i < 520; i++) {
      const p = new V(rand() - 0.5, rand() - 0.5, rand() - 0.5)
        .normalize()
        .multiplyScalar(0.57 + 0.4 * rand())
        .multiply(new V(...shape));
      if (p.distanceTo(nu) > 3.25) put(granules, p, 0.045, 0.045, 0.045);
    }
    for (let i = 0; i < 45; i++) {
      const p = new V(rand() - 0.5, rand() - 0.5, rand() - 0.5)
        .normalize()
        .multiplyScalar(0.65 + rand() * 0.15);
      p.multiply(new V(...shape));
      if (p.distanceTo(nu) < 3.7) continue;
      const spin = q.setFromEuler(
        new T.Euler(rand() * 3, rand() * 3, rand() * 3),
      );
      put(mito, p, 0.34, 0.83, 0.36, spin);
      for (let j = -2; j <= 2; j++) {
        const a = new V(-0.21, j * 0.22, 0.06).applyQuaternion(spin).add(p);
        const b = new V(0.21, j * 0.22 + 0.12, 0.06)
          .applyQuaternion(spin)
          .add(p);
        segment(cristae, a, b, 0.045);
      }
    }
  }
  // Local specializations are normalized teaching geometry. Their sizes
  // and densities have no calibration to a particular specimen.
  if (feature === "canaliculi") {
    const canals = fiber(inside, 0xf6c072, 80);
    canals.name =
      "Intracellular canaliculi · Carry acid toward the gastric gland lumen.";
    for (const side of [-1, 1]) {
      let last = new V(0, 6.8, 0);
      for (let i = 1; i <= 24; i++) {
        const a = i * 0.102;
        const next = new V(
          side * 4.2 * Math.sin(a),
          5.3 * Math.cos(a),
          0.7 * Math.sin(a * 3),
        );
        segment(canals, last, next, 0.28);
        if (i % 3 === 0)
          segment(canals, next, next.clone().multiplyScalar(1.24), 0.16);
        last = next;
      }
    }
  }
  const granuleTypes = {
    pepsinogen: [
      "Zymogen granule · Stores pepsinogen, the precursor of pepsin.",
      0xd85565,
    ],
    zymogen: ["Secretory granule", 0xd85565],
    pth: ["PTH secretory granule", 0xdfac65],
    insulin: ["Insulin granule", 0x64cbbc],
    glucagon: ["Glucagon granule", 0xf9a653],
    somatostatin: ["Somatostatin granule", 0xba9fdb],
    pancreaticPolypeptide: ["Pancreatic polypeptide granule", 0xc8ce77],
    mucin: ["Mucin vesicle", 0x7bc7c7],
    pigment: ["Melanosome", 0x492b1b],
    lysosomes: ["Lysosome", 0xc680c1],
    glycogen: ["Glycogen cluster", 0xf4bb72],
    secretory: ["Secretory vesicle", 0x9dc5d3],
    histamine: ["Mast cell granule", 0x8858ae],
    milk: ["Lipid droplet", 0xfdd585],
  };
  if (granuleTypes[feature]) {
    const [name, tint] = granuleTypes[feature];
    const vesicles = batch(inside, sphere(12), tint, 160, 0.91);
    vesicles.name = name;
    for (let i = 0; i < 160; i++) {
      const p = new V(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
      if (
        ["mucin", "pepsinogen", "zymogen", "milk", "secretory"].includes(
          feature,
        )
      )
        p.y = Math.abs(p.y);
      p.multiplyScalar(0.56 + rand() * 0.32).multiply(new V(...shape));
      if (p.distanceTo(nu) < 3.45) continue;
      const r =
        (0.14 + rand() * 0.34) *
        (feature === "glycogen" ? 0.48 : feature === "mucin" ? 1.48 : 1);
      put(vesicles, p, r, r, r);
    }
  }
  if (type === "photoreceptor") {
    const disks = batch(
      inside,
      new T.CylinderGeometry(1, 1, 1, 24),
      0x76d6cf,
      42,
    );
    disks.name = "Photoreceptor outer segment";
    for (let j = 0; j < 42; j++) {
      const r = feature === "cone" ? 2.4 - 0.047 * j : 1.54;
      put(disks, new V(0, 7.7 + 0.215 * j, 0), r, 0.16, r);
    }
    segment(fibers, new V(0, -6, 0), new V(0, -12, 0), 0.36);
    put(batch(cell, sphere(), color, 1), new V(0, -12, 0), 1.94, 1.25, 1.92);
  }
  if (type === "branch") {
    const fan = feature === "fan";
    function branch(p, angle, length, level) {
      const b = p
        .clone()
        .add(
          new V(
            Math.sin(angle),
            Math.cos(angle),
            fan ? 0.06 * (rand() - 0.5) : rand() - 0.5,
          ).multiplyScalar(length),
        );
      segment(fibers, p, b, 0.105 + level * 0.097);
      if (level)
        for (const side of [-1, 1])
          branch(
            b,
            angle + side * (0.14 + 0.51 * rand()),
            length * 0.78,
            level - 1,
          );
    }
    const count = fan ? 3 : feature === "star" ? 11 : 6;
    for (let i = 0; i < count; i++)
      branch(
        origin,
        fan ? (i - 1) * 0.65 : (i * 2 * Math.PI) / count,
        fan ? 15 : 10,
        fan ? 7 : 5,
      );
    if (feature !== "star")
      segment(fibers, new V(0, -5, 0), new V(3, -76, 1), 0.35);
  }
  if (feature === "lamellar") {
    const layers = batch(inside, sphere(14), 0x83c6cf, 72);
    layers.name = "Lamellar body";
    for (let i = 0; i < 9; i++) {
      const angle = (i * Math.PI * 2) / 9;
      for (let j = 0; j < 8; j++) {
        const r = 0.98 * Math.sqrt(1 - ((j - 3.5) / 4) ** 2);
        put(
          layers,
          new V(
            4.65 * Math.cos(angle),
            4.65 * Math.sin(angle) + j * 0.2 - 0.7,
            1.7,
          ),
          r,
          0.08,
          r,
        );
      }
    }
  }
  if (feature === "lacuna") {
    put(batch(cell, sphere(36), 0xa8cfdb, 1, 0.19), origin, 8.2, 8.5, 8.2);
  }
  if (["junction", "plaques", "channels"].includes(feature)) {
    const sites = batch(inside, sphere(9), 0x97ded3, 120);
    sites.name =
      feature === "junction"
        ? "Cell junction"
        : feature === "plaques"
          ? "Apical membrane plaque"
          : "Membrane channel";
    for (let i = 0; i < 120; i++) {
      const p = new V(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
      if (feature !== "junction") p.y = Math.abs(p.y);
      p.multiply(new V(...shape));
      put(sites, p, feature === "plaques" ? 0.45 : 0.13, 0.1, 0.16);
    }
  }
  if (feature === "collagen") {
    for (let i = 0; i < 18; i++) {
      let p = new V(-23, Math.sin(i) * 5, Math.cos(i) * 5);
      for (let j = 1; j < 30; j++) {
        const b = new V(
          -23 + j * 1.6,
          Math.sin(i) * 5 + 0.33 * Math.sin(j * 0.6),
          Math.cos(i) * 5,
        );
        segment(fibers, p, b, 0.11);
        p = b;
      }
    }
  }
  if (feature === "process")
    segment(fibers, new V(0, 8, 0), new V(0.6, 40, 1), 0.65);
  if (feature === "cilia")
    segment(fibers, new V(0, 6, 0), new V(0.8, 11, 1), 0.24);
  if (feature === "stereo" || feature === "taste") {
    for (let i = 0; i < 68; i++) {
      const p = new V(rand() * 3 - 1.5, shape[1] - 0.4, rand() * 3 - 1.5);
      segment(
        fibers,
        p,
        p
          .clone()
          .add(
            new V(
              rand() - 0.5,
              1 + rand() * (feature === "taste" ? 1 : 4),
              rand() - 0.5,
            ),
          ),
        0.11,
      );
    }
  }
  if (narrow) {
    for (let i = 0; i < 480; i++) {
      const a = rand() * Math.PI * 2,
        r = 4.1 * Math.sqrt(rand());
      const p = new V(
        r * Math.cos(a),
        10 * Math.sqrt(1 - (r * r) / 25),
        r * Math.sin(a),
      );
      segment(
        fibers,
        p,
        p
          .clone()
          .add(new V(0.12, type === "airway" ? 3 : 1.1 + rand() * 0.52, 0)),
        0.096,
      );
    }
  }
  if (muscle || type === "nerve") {
    for (let i = 0; i < 50; i++) {
      const angle = i * 0.126,
        radius = muscle ? 3.6 : 2.1;
      if (Math.sin(angle) > 0.18) continue;
      const p = new V(-13, radius * Math.cos(angle), radius * Math.sin(angle));
      segment(fibers, p, p.clone().setX(13), 0.102);
    }
    if (type === "striated" || type === "cardiac") {
      for (let i = -13; i <= 13; i++) {
        const ring = new T.Mesh(
          new T.TorusGeometry(3.65, 0.065, 6, 32, Math.PI),
          new T.MeshStandardMaterial({ color: 0xa33e50 }),
        );
        ring.rotation.set(0, Math.PI / 2, -Math.PI / 2);
        ring.position.x = i;
        cell.add(ring);
      }
    }
  }
  if (type === "bone") {
    for (let i = 0; i < 28; i++) {
      const ray = new V(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
      let p = ray.clone().multiplyScalar(6);
      for (let j = 0; j < 12; j++) {
        const b = p
          .clone()
          .addScaledVector(ray, 2)
          .add(new V(rand() - 0.5, rand() - 0.5, rand() - 0.5));
        segment(fibers, p, b, 0.29 - 0.018 * j);
        p = b;
      }
    }
  }
  let disposed = false,
    traced = false;
  if (type === "neural")
    tree().then((data) => {
      if (disposed || !data) return;
      const branches = fiber(tissue, 0xf4b575, data.length / 5);
      const joints = batch(tissue, sphere(9), 0xf4b575, 3800);
      const point = (i, v) => v.fromArray(data, i * 5).multiplyScalar(0.032);
      const a = new V(),
        b = new V();
      for (let i = 0; i < data.length / 5; i++) {
        const parent = data[i * 5 + 4];
        if (parent < 0) continue;
        point(i, a);
        point(parent, b);
        if (a.length() < 6.9 || b.length() < 6.9) continue;
        const radius = Math.min(
          1.26,
          Math.max(0.12, data[i * 5 + 3] * 0.00073),
        );
        segment(branches, a, b, radius);
        if (radius > 0.45 && joints.count < 3800)
          put(joints, a, radius, radius, radius);
      }
      traced = true;
      draw();
    });
  const picker = new T.Raycaster();
  return {
    scene,
    camera,
    identify(pointer) {
      picker.setFromCamera(pointer, camera);
      const hits = picker.intersectObjects(inside.children, false);
      const feature = hits.find((h) => h.object.name)?.object;
      return (
        feature?.name ||
        (picker.intersectObject(membrane, false).length ? membrane.name : null)
      );
    },
    update(cam, distance) {
      camera.aspect = cam.aspect;
      camera.updateProjectionMatrix();
      camera.quaternion.copy(cam.quaternion);
      camera.position.set(0, 0, distance).applyQuaternion(cam.quaternion);
      const haze = T.MathUtils.smoothstep(distance, 32, 135);
      scene.fog.density = 0.74 / (distance + 75);
      tissue.visible = haze > 0.001;
      for (const mesh of tissue.children) {
        mesh.material.transparent = true;
        mesh.material.depthWrite =
          mesh.material.userData.alpha === 1 && haze > 0.88;
        mesh.material.opacity = mesh.material.userData.alpha * haze;
      }
      membrane.material.opacity = 0.23 + 0.49 * haze;
      const source = traced && haze > 0.01 ? "H01 trace + model" : "3D model";
      return (
        (distance < 70 ? "Cell" : "Tissue") + " · " + label + " · " + source
      );
    },
    dispose() {
      disposed = true;
      scene.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose();
          o.material.dispose();
          if (o.isInstancedMesh) o.dispose();
        }
      });
    },
  };
}

// Composite in the existing WebGL canvas. No extra context or dialog.
export function microView(renderer, draw) {
  const screen = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const buffer = new T.WebGLRenderTarget(1, 1, {
    colorSpace: T.SRGBColorSpace,
    samples: Math.min(4, renderer.capabilities.maxSamples),
  });
  const blend = new T.MeshBasicMaterial({
    map: buffer.texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), blend));
  let model, kind;
  const size = new T.Vector2();
  const render = (cam, study, ratio) => {
    const type = profile(study);
    if (type !== kind) {
      model?.dispose();
      model = build(type, draw);
      kind = type;
    }
    const text = model.update(cam, Math.max(27, 555 * Math.pow(ratio, 0.76)));
    const planes = renderer.clippingPlanes;
    renderer.clippingPlanes = [];
    try {
      if (ratio <= 0.37) {
        renderer.render(model.scene, model.camera);
        return text;
      }
      renderer.getDrawingBufferSize(size);
      buffer.setSize(size.x, size.y);
      renderer.setRenderTarget(buffer);
      renderer.render(model.scene, model.camera);
      renderer.setRenderTarget(null);
      blend.opacity = 1 - T.MathUtils.smoothstep(ratio, 0.37, 1);
      renderer.autoClear = false;
      renderer.render(screen, ortho);
      return text;
    } finally {
      renderer.setRenderTarget(null);
      renderer.autoClear = true;
      renderer.clippingPlanes = planes;
    }
  };
  render.identify = (pointer) => model?.identify(pointer);
  return render;
}
