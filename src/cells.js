// Original teaching plates. All coordinates are diagram units.
const labels = (items) =>
  items
    .map(([x, y, text], i) => {
      const dest = 105 + i * 95;
      return `<path d="M${x} ${y} L660 ${dest}h25" stroke="#d8f6fc" stroke-width="1.2" opacity=".85" fill="none"/><circle cx="${x}" cy="${y}" r="4" fill="#fff"/><text x="695" y="${dest + 6}" fill="#eefaff" font-family="Arial" font-size="18">${text}</text>`;
    })
    .join("");
const repeat = (count, fn) =>
  Array.from({ length: count }, (_, i) => fn(i)).join("");
const nucleus = (x, y, r = 44) =>
  `<g transform="translate(${x} ${y}) scale(${r / 44})"><circle r="44" fill="url(#violet)" stroke="#cc9bd4" stroke-width="3"/><circle cx="9" cy="4" r="12" fill="#3c275e"/>${repeat(36, (i) => `<circle cx="${Math.cos(i * 2.4) * 6 * Math.sqrt(i)}" cy="${Math.sin(i * 2.4) * 6 * Math.sqrt(i)}" r="2" fill="#f1aae7" opacity=".35"/>`)}</g>`;
const plates = {
  outlets: [
    "Perineum · external landmarks",
    `
 <g fill="#deebf3" font-family="Arial" text-anchor="middle" font-size="18">
 <text x="173" y="41">Anal region · both references</text><text x="487" y="41">Vulva and perineum</text>
 <text x="487" y="75" font-size="14">ANTERIOR</text>
 <text x="487" y="493" font-size="14">POSTERIOR</text></g>
 <g stroke-linejoin="round">
 <path d="M140 110Q83 151 130 203T146 305L148 384Q172 407 194 384L195 305Q255 222 211 177T212 110" fill="#c87d72" stroke="#f7b8a3" stroke-width="5"/>
 <path d="M171 308V386" stroke="#7a3841" stroke-width="13"/>
 <g fill="#eaf4fb" font-family="Arial" font-size="17">
 <text x="17" y="206">Rectum</text><path d="M85 200H154M116 336H173" stroke="#eaf4fb"/>
 <text x="18" y="343">Anal canal</text><text x="148" y="427">Anus</text></g>
 <ellipse cx="485" cy="245" rx="106" ry="148" fill="url(#rose)"/>
 <path d="M485 135 Q391 233 485 358Q579 233 485 135Z" fill="#854856" stroke="#edb3aa" stroke-width="12"/>
 <circle cx="485" cy="150" r="11" fill="#efbbad"/>
 <circle cx="485" cy="208" r="7" fill="#321f33"/>
 <ellipse cx="485" cy="279" rx="19" ry="30" fill="#472336"/>
 <circle cx="485" cy="429" r="17" fill="#452738" stroke="#bc7769" stroke-width="9"/></g>`,
    [
      [485, 150, "Clitoral glans"],
      [485, 208, "Urethral opening"],
      [485, 279, "Vaginal opening"],
      [485, 429, "Anus"],
    ],
  ],
  follicle: [
    "Hair follicle · anagen",
    `
 <path fill="#976258" d="M60 133H580V505H60Z"/><path fill="#efb58c" d="M60 133H580V166H60Z"/>
 <path d="M238 89L320 385" stroke="#eb9f89" stroke-width="56"/>
 <path d="M230 64L320 385" stroke="#131e29" stroke-width="68"/>
 <path d="M251 138L320 385" stroke="#ffb493" stroke-width="62"/>
 <circle cx="323" cy="402" r="66" fill="url(#rose)" stroke="#ffb293" stroke-width="6"/>
 <path d="M254 142L317 375" stroke="#974b61" stroke-width="32"/>
 <path d="M220 22L314 376" stroke="#412c2b" stroke-width="17"/>
 ${repeat(15, (i) => nucleus(323 + 46 * Math.cos(2.8 + i * 0.26), 411 + 41 * Math.sin(2.8 + i * 0.26), 8))}
 <path fill="#ffd5a5" d="M302 468Q286 379 323 397Q356 399 343 468Z"/>
 <path d="M324 502Q322 470 319 434Q324 406 332 434L354 503" stroke="#c84354" stroke-width="6" fill="none"/>`,
    [
      [225, 42, "Hair shaft"],
      [450, 150, "Epidermis"],
      [309, 247, "Outer root sheath"],
      [353, 384, "Matrix cells"],
      [322, 424, "Dermal papilla"],
    ],
  ],
  nerve: [
    "Myelinating Schwann cell",
    `
 <rect x="33" y="254" width="591" height="58" rx="28" fill="#ee9863"/>
 ${[38, 339]
   .map(
     (
       x,
     ) => `<g transform="translate(${x} 0)"><rect y="185" width="267" height="196" rx="65" fill="url(#teal)"/>
 ${repeat(10, (i) => `<rect x="${i * 1.7}" y="${208 + i * 4.5}" width="${267 - i * 3.4}" height="${150 - i * 9}" rx="28" fill="#317c84" stroke="#a2e1cb" stroke-width="2"/>`)}
 <rect y="254" width="267" height="58" fill="#ee9863"/>${nucleus(139, 188, 21)}</g>`,
   )
   .join("")}`,
    [
      [478, 188, "Schwann cell nucleus"],
      [476, 225, "Myelin lamellae"],
      [481, 283, "Axon"],
      [322, 287, "Node of Ranvier"],
    ],
  ],
  neuron: [
    "Neuron · generalized morphology",
    `
 ${repeat(8, (i) => `<g transform="rotate(${i * 38 + 40} 260 274)" fill="none" stroke="#f19695" stroke-linecap="round"><path d="M260 274Q335 235 380 274" stroke-width="15"/><path d="M380 274l45 -32 29 -8M380 274l42 39 35 5M419 248l16 -39M410 302l8 33" stroke-width="5"/></g>`)}
 <path d="M265 274 Q377 309 465 277T595 286" fill="none" stroke="#ffa376" stroke-width="12"/>
 <path d="M585 285l35 -42m-35 42 39 35m-39 -35 45 -7" stroke="#ffa376" stroke-width="6"/>
 <circle cx="260" cy="274" r="78" fill="url(#rose)"/>${nucleus(261, 274, 38)}`,
    [
      [305, 122, "Dendrite"],
      [293, 226, "Cell body"],
      [261, 274, "Nucleus"],
      [482, 274, "Axon"],
      [621, 318, "Terminal branch"],
    ],
  ],
};
const cells = {
  8: ["Hepatocyte", "Liver"],
  13: ["Proximal tubular cell", "Renal cortex"],
  25: ["Keratinocyte", "Epidermis"],
  26: ["Type II pneumocyte", "Alveolar epithelium"],
  2: ["Spermatogonium", "Seminiferous epithelium"],
  31: ["Cardiomyocyte", "Cardiac muscle"],
  34: ["Skeletal muscle fiber", "Skeletal muscle"],
};
for (const [id, [name, region]] of Object.entries(cells)) {
  const muscle = id === "31" || id === "34";
  const skeletal = id === "34";
  const nx = skeletal ? 405 : 322,
    ny = skeletal ? 204 : 275;
  const features = {
    13: [
      `<rect x="123" y="109" width="394" height="332" rx="28" fill="url(#rose)" stroke="#ffcbab" stroke-width="5"/>${repeat(52, (i) => `<path d="M${149 + i * 6.7} 109v-${29 + (i % 7)}" stroke="#ffcdad" stroke-linecap="round" stroke-width="4"/>`)}`,
      [446, 89, "Brush border"],
    ],
    2: [
      '<ellipse cx="320" cy="275" rx="204" ry="181" fill="url(#rose)" stroke="#ffb9ab" stroke-width="5"/><path d="M65 462H580" stroke="#91cbb3" stroke-width="9"/>',
      [432, 462, "Basement membrane"],
    ],
    26: [
      `<rect x="115" y="112" width="407" height="330" rx="100" fill="url(#rose)" stroke="#fcb486" stroke-width="6"/>${repeat(5, (i) => repeat(5, (j) => `<circle cx="${212 + 54 * i}" cy="${182 + (i % 2) * 16}" r="${22 - j * 4}" fill="#634876" stroke="#d1aee1" stroke-width="2"/>`))}`,
      [428, 182, "Lamellar body"],
    ],
    25: [
      `<path d="M125 163L335 95 512 185 510 346 345 462 127 386Z" fill="url(#rose)" stroke="#ffb9ab" stroke-width="5"/>${repeat(17, (i) => `<path d="M147 ${200 + i * 10}Q291 ${65 + i * 21} 496 ${228 + i * 6}" stroke="#fac992" fill="none" stroke-width="2"/>`)}`,
      [438, 262, "Keratin filaments"],
    ],
  }[id];
  const body = muscle
    ? `<rect x="35" y="171" width="580" height="208" rx="40" fill="url(#rose)" stroke="#ffb9ab" stroke-width="4"/>
 ${repeat(25, (i) => `<rect x="${55 + 22 * i}" y="187" width="8" height="176" fill="#913b56" opacity=".38"/>`)}
 ${skeletal ? nucleus(137, 348, 19) : '<path stroke="#692f49" stroke-width="6" fill="none" d="M510 172v67l13 6v68l-12 5v60"/>'}`
    : `<path d="M150 207Q153 178 185 156L312 83Q343 74 371 92L502 185Q523 208 510 249L484 392Q478 420 434 435L270 465Q235 472 212 442L120 324Q103 308 115 275Z" fill="url(#rose)" stroke="#ffc6b5" stroke-width="6"/>`;
  const organelles = repeat(
    17,
    (i) =>
      `<g transform="translate(${315 + (muscle ? 235 : 143) * Math.cos(i * 0.37)} ${275 + (muscle ? 62 : 125) * Math.sin(i * 0.37)}) rotate(${i * 47})"><ellipse rx="22" ry="9" fill="#f3bd80" stroke="#a34e41" stroke-width="2"/><path d="M-15 2l5 -7 5 10 5 -10 5 10 5 -9 5 6" stroke="#af5542" fill="none" stroke-width="2"/></g>`,
  );
  plates[id] = [
    name + " · " + region,
    (features?.[0] ?? body) +
      organelles +
      nucleus(nx, ny, skeletal ? 20 : muscle ? 36 : id === "2" ? 96 : 68),
    [
      [
        muscle ? 496 : ({ 2: 464, 13: 486, 26: 465, 25: 474 }[id] ?? 463),
        muscle ? 172 : ({ 2: 147, 13: 109, 26: 122, 25: 166 }[id] ?? 158),
        muscle ? "Sarcolemma" : "Cell membrane",
      ],
      [muscle ? 550 : 458, 275, "Mitochondrion"],
      [nx, ny, "Nucleus"],
      features?.[1] ?? [
        muscle ? 479 : 403,
        326,
        muscle ? "Myofibrils" : "Cytoplasm",
      ],
    ],
  ];
}
export function plate(key) {
  const [name, body, points] = plates[key];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1050" viewBox="0 0 900 525">
 <defs>${[
   ["rose", "#fac1a4", "#ba5369"],
   ["violet", "#b477c9", "#553666"],
   ["teal", "#86d8c7", "#2c676f"],
 ]
   .map(
     ([id, a, b]) =>
       `<radialGradient id="${id}" cx="38%" cy="32%" r="74%"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`,
   )
   .join("")}</defs>
 <rect width="900" height="525" fill="#131e29"/>${body}${labels(points)}</svg>`;
  return [
    key,
    name,
    "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg),
  ];
}
