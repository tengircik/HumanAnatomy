import { plate, nucleus, illustration } from "./cells.js";
import { adipose } from "./adipose.js";

const series = (n, draw) =>
  Array.from({ length: n }, (_, i) => draw(i)).join("");
const group = (x, y, s, body) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
const cache = new Map();
const disc = (x, y, r, fill = "url(#rose)") =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="#ffd6b2" stroke-width="2"/>`;
const branch =
  '<path d="M0 6L0 -53L-18 -78M0 -33L23 -64M-7 1L-36 -18L-44 -36M-36 -18L-52 -11M6 3L39 -8L50 -25M39 -8L50 0M0 2Q12 43 0 75" fill="none" stroke="#e5977f" stroke-width="3"/>';
function field(type) {
  if (type === "neural")
    return [
      "Neuron networks · cortical example",
      series(145, (i) =>
        disc(
          48 + ((i * 179) % 556),
          39 + ((i * 131) % 446),
          3 + (i % 4),
          "url(#violet)",
        ),
      ) +
        series(12, (i) =>
          group(
            104 + (i % 4) * 139 + Math.sin(i) * 25,
            106 + Math.floor(i / 4) * 154,
            0.82 + (i % 3) * 0.16,
            branch +
              '<path d="M0 -35L-21 9Q0 19 21 9Z" fill="url(#rose)"/>' +
              nucleus(0, -2, 8),
          ),
        ),
      [
        [521, 53, "Apical dendrite"],
        [524, 104, "Cell body"],
        [566, 253, "Basal dendrite"],
        [501, 444, "Axon"],
      ],
      plate("neuron"),
    ];
  if (type === "fat") {
    const fat =
      disc(0, 0, 62) +
      disc(-1, -4, 55, "#ffe5ab") +
      '<ellipse cx="0" cy="55" rx="16" ry="5" fill="#764080"/>';
    return [
      "Adipose tissue",
      series(20, (i) =>
        group(
          87 + (i % 5) * 114 + (Math.floor(i / 5) % 2) * 32,
          90 + Math.floor(i / 5) * 113,
          0.93 + 0.07 * Math.cos(i),
          fat,
        ),
      ),
      [
        [543, 90, "Lipid droplet"],
        [575, 255, "Peripheral nucleus"],
      ],
      illustration("adipocyte", "White adipocyte", group(319, 250, 3.6, fat), [
        [489, 139, "Lipid droplet"],
        [510, 349, "Cytoplasm"],
        [319, 448, "Nucleus"],
      ]),
    ];
  }
  if (type === "small" || type === "colon") {
    const small = type === "small";
    const lining = small
      ? "M0 340C0 -30 86 -30 86 340"
      : "M0 84V370Q0 456 72 370V84";
    const line = (color, width) =>
      `<path d="${lining}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
    return [
      small ? "Small intestine · villi" : "Colon · crypts",
      series(5, (i) =>
        group(
          60 + i * 118,
          18,
          1,
          line("#ffc194", 36) +
            line("#ce6876", 30) +
            line("#663e7a", 7) +
            series(12, (j) =>
              disc(j % 2 ? (small ? 86 : 72) : 0, 133 + j * 18, 6, "#a4e3de"),
            ),
        ),
      ),
      [
        [496, 50, "Lumen"],
        [532, 151, "Epithelium"],
        [small ? 618 : 604, 277, "Goblet cell"],
      ],
      illustration(
        type + "Cell",
        small ? "Enterocyte" : "Absorptive colonocyte",
        '<rect x="209" y="84" width="215" height="364" rx="18" fill="url(#rose)"/>' +
          series(
            36,
            (i) =>
              `<path d="M${214 + i * 5.8} 90v-32" stroke="#f7c294" stroke-width="4"/>`,
          ) +
          nucleus(318, 362, 62) +
          series(9, (i) =>
            group(
              253 + (i % 3) * 61,
              153 + Math.floor(i / 3) * 54,
              1,
              '<ellipse rx="10" ry="19" fill="#a33e56" stroke="#ffca99" stroke-width="2"/>',
            ),
          ),
        [
          [375, 65, "Microvilli"],
          [374, 206, "Mitochondrion"],
          [319, 361, "Nucleus"],
        ],
      ),
    ];
  }
  return supportingField(type);
}
function tissueType(d) {
  const k = d.path[0];
  if (adipose(d)) return "fat";
  if (k === "tracheobronchial_tree") return "airway";
  if (k === "urinary_bladder" || d.name.startsWith("ureter")) return "uro";
  if (d.system === "circulatory") return "vessel";
  if (["uterus", "vagina", "fallopian_tube"].includes(k)) return "smooth";
  if (k === "Allen_brain") return "neural";
  if (k === "small_intestine") return "small";
  if (k === "colon") return "colon";
  if (k === "pancreas") return "acinus";
  if (
    d.system === "skeletal" &&
    !/ligament|cartilage|disc|meniscus/.test(d.name)
  )
    return "bone";
  if (d.system === "lymphatic") return "lymph";
  return "stroma";
}
export function teaching(d) {
  const type = tissueType(d);
  if (!cache.has(type)) {
    const [name, body, labels, next] = field(type);
    const slide = illustration(type, name, body, labels);
    slide.next = next;
    cache.set(type, slide);
  }
  return cache.get(type);
}
function supportingField(type) {
  if (type === "airway") {
    const cilia = series(
      12,
      (i) =>
        `<path d="M${i * 4 - 22} -80q-4 -12 2 -24" fill="none" stroke="#ffdb9e" stroke-width="2"/>`,
    );
    const shaft =
      '<rect x="-25" y="-80" width="50" height="180" rx="9" fill="url(#rose)" stroke="#f1bc94"/>';
    return [
      "Tracheal epithelium · example",
      series(11, (i) =>
        group(
          75 + i * 50,
          228,
          1,
          shaft + cilia + nucleus(0, 20 + Math.sin(i * 2) * 35, 16),
        ),
      ) + '<path d="M50 330H600" stroke="#99dacc" stroke-width="9"/>',
      [
        [570, 130, "Cilia"],
        [575, 280, "Nucleus"],
        [560, 330, "Basement membrane"],
      ],
      illustration(
        "ciliated",
        "Ciliated epithelial cell",
        group(310, 265, 2.1, shaft + cilia + nucleus(0, 35, 18)),
        [
          [344, 74, "Cilia"],
          [310, 338, "Nucleus"],
        ],
      ),
    ];
  }
  if (type === "uro") {
    const cap =
      '<path d="M-65 23Q-70 -60 0 -55Q70 -60 65 23Z" fill="url(#rose)" stroke="#ffc69f"/>' +
      nucleus(0, -12, 21);
    return [
      "Urothelium · bladder example",
      series(27, (i) =>
        group(
          93 + (i % 9) * 58,
          240 + Math.floor(i / 9) * 56,
          1,
          disc(0, 0, 32) + nucleus(0, 0, 14),
        ),
      ) + series(4, (i) => group(157 + i * 130, 188, 1, cap)),
      [
        [543, 169, "Umbrella cell"],
        [554, 350, "Basal layer"],
      ],
      illustration("umbrella", "Umbrella cell", group(316, 309, 4, cap), [
        [317, 92, "Apical surface"],
        [318, 261, "Nucleus"],
      ]),
    ];
  }
  if (type === "smooth" || type === "vessel") {
    const vessel = type === "vessel";
    const cell =
      (vessel
        ? '<rect x="-96" y="-21" width="192" height="42" rx="20" fill="url(#teal)" stroke="#adfada"/>'
        : '<path d="M-135 0Q0 -42 135 0Q0 42 -135 0" fill="url(#rose)" stroke="#fdc49b"/>') +
      group(0, 0, 1, '<ellipse rx="25" ry="10" fill="url(#violet)"/>');
    const name = vessel ? "Endothelial cell" : "Smooth muscle cell";
    return [
      vessel
        ? "Vascular endothelium · surface view"
        : "Smooth muscle · example",
      series(24, (i) =>
        group(
          120 + (i % 3) * 193 + (Math.floor(i / 3) % 2) * 33,
          94 + Math.floor(i / 3) * 45,
          0.98,
          cell,
        ),
      ),
      [
        [506, 94, "Nucleus"],
        [563, 229, name],
      ],
      illustration(type + "Cell", name, group(320, 255, 2.25, cell), [
        [320, 255, "Central nucleus"],
        [420, 259, "Cytoplasm"],
      ]),
    ];
  }
  if (type === "bone") {
    const ring =
      series(7, (i) =>
        disc(
          0,
          0,
          108 - 15 * i,
          i === 6 ? "#502937" : i % 2 ? "#c77e6f" : "#dc9d78",
        ),
      ) +
      series(32, (i) =>
        disc(
          Math.cos(i * 2.4) * (37 + (i % 4) * 15),
          Math.sin(i * 2.4) * (37 + (i % 4) * 15),
          4,
          "#62314d",
        ),
      );
    return [
      "Compact bone · osteons",
      series(6, (i) =>
        group(128 + (i % 3) * 195, 146 + Math.floor(i / 3) * 215, 0.89, ring),
      ),
      [
        [596, 108, "Lamellae"],
        [518, 146, "Central canal"],
      ],
      illustration(
        "osteocyte",
        "Osteocyte",
        series(
          24,
          (i) =>
            `<path d="M318 258l${Math.sin(i) * 221} ${Math.cos(i) * 221}" stroke="#ebaa87" stroke-width="4"/>`,
        ) +
          disc(318, 258, 85) +
          nucleus(318, 258),
        [
          [481, 119, "Cell process"],
          [319, 258, "Nucleus"],
        ],
      ),
    ];
  }
  if (type === "lymph") {
    const cell = disc(0, 0, 38, "url(#teal)") + nucleus(-3, 0, 30);
    return [
      "Lymphoid tissue · example",
      series(42, (i) =>
        group(
          72 + (i % 7) * 82 + 11 * Math.cos(i),
          71 + Math.floor(i / 7) * 78,
          1,
          cell,
        ),
      ),
      [[563, 73, "Lymphocyte"]],
      illustration("lymphocyte", "Small lymphocyte", group(319, 258, 5, cell), [
        [473, 172, "Cytoplasm"],
        [317, 240, "Nucleus"],
      ]),
    ];
  }
  if (type === "acinus") {
    const cell =
      '<path d="M-50 39L-18 -34H18L50 39Z" fill="url(#rose)" stroke="#fab48d"/>' +
      nucleus(0, 20, 15) +
      series(7, (i) => disc(Math.sin(i * 2) * 14, -26 + i * 3, 4, "#a73949"));
    return [
      "Exocrine pancreas · acini",
      series(6, (i) =>
        group(
          134 + (i % 3) * 191,
          139 + Math.floor(i / 3) * 212,
          1,
          series(
            7,
            (j) =>
              `<g transform="rotate(${(j * 360) / 7}) translate(0 52)">${cell}</g>`,
          ),
        ),
      ),
      [
        [516, 140, "Acinar lumen"],
        [517, 210, "Nucleus"],
      ],
      illustration(
        "acinar",
        "Pancreatic acinar cell",
        group(321, 247, 5, cell),
        [
          [356, 147, "Secretory granules"],
          [318, 349, "Nucleus"],
        ],
      ),
    ];
  }
  const fibro =
    '<path d="M-110 0Q-30 -5 0 -21Q46 -5 110 0Q31 6 0 21Q-40 4 -110 0" fill="url(#teal)"/>' +
    nucleus(0, 0, 14);
  return [
    "Supporting tissue · general example",
    series(
      56,
      (i) =>
        `<path d="M43 ${42 + i * 8}q180 -65 290 0t285 0" stroke="${i % 2 ? "#c77278" : "#91415d"}" stroke-width="7" fill="none"/>`,
    ) +
      series(9, (i) =>
        group(
          134 + (i % 3) * 180,
          94 + Math.floor(i / 3) * 142 + Math.sin(i) * 32,
          0.87,
          fibro,
        ),
      ),
    [
      [531, 124, "Fibroblast"],
      [543, 258, "Collagen bundles"],
    ],
    illustration("fibroblast", "Fibroblast", group(325, 247, 2.7, fibro), [
      [442, 249, "Cytoplasm"],
      [325, 247, "Nucleus"],
    ]),
  ];
}
