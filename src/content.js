const limb = [
  "Membrum superius",
  "The shoulder positions the upper limb. The elbow supports flexion and extension, the radius rotates around the ulna during pronation and supination, and the hand supports grasp and fine movement.",
  "Pectoral girdle, arm, forearm, wrist and hand.",
  "8-2-bones-of-the-upper-limb",
];
export const profiles = {
  left_upper_limb: limb,
  right_upper_limb: limb,
  testes: [
    "Testes",
    "Seminiferous tubules support sperm production. Leydig cells in the interstitial tissue secrete testosterone.",
    "Paired gonads located within the scrotum.",
    "27-1-anatomy-and-physiology-of-the-male-reproductive-system",
  ],
  epididymides: [
    "Epididymides",
    "The epididymal duct supports sperm maturation, storage and transport.",
    "Along the posterior aspect of each testis.",
    "27-1-anatomy-and-physiology-of-the-male-reproductive-system",
  ],
  heart: [
    "Cor",
    "The heart pumps blood through pulmonary and systemic circuits. The right ventricle sends blood to the lungs. The left ventricle ejects blood into the aorta.",
    "In the mediastinum, between the lungs.",
    "19-1-heart-anatomy",
  ],
  lungs: [
    "Pulmones",
    "Gas exchange takes place across the respiratory membrane in the alveoli. The right lung usually has three lobes and the left has two.",
    "On either side of the mediastinum, above the diaphragm.",
    "22-2-the-lungs",
  ],
  Allen_brain: [
    "Encephalon",
    "Integrates sensory input and coordinates movement, cognition and autonomic functions.",
    "Within the cranial cavity.",
    "13-2-the-central-nervous-system",
  ],
  spinal_cord: [
    "Medulla spinalis",
    "Conducts ascending sensory and descending motor signals and mediates spinal reflexes.",
    "Within the vertebral canal.",
    "13-2-the-central-nervous-system",
  ],
  skin: [
    "Cutis",
    "Provides a protective barrier and contributes to sensation and temperature regulation.",
    "External body surface.",
    "5-1-layers-of-the-skin",
  ],
  liver: [
    "Hepar",
    "Processes absorbed nutrients, produces bile and synthesizes plasma proteins.",
    "Primarily in the right upper abdomen under the diaphragm.",
    "23-6-accessory-organs-in-digestion-the-liver-pancreas-and-gallbladder",
  ],
  pancreas: [
    "Pancreas",
    "Produces digestive secretions and releases hormones including insulin and glucagon.",
    "In the upper abdomen behind the stomach.",
    "17-9-the-endocrine-pancreas",
  ],
  thyroid_gland: [
    "Glandula thyroidea",
    "Follicular cells produce T₃ and T₄, hormones involved in energy metabolism and growth. Parafollicular cells secrete calcitonin.",
    "Two lobes flank the upper trachea. An isthmus usually joins them anteriorly.",
    "17-4-the-thyroid-gland",
  ],
  urinary_bladder: [
    "Vesica urinaria",
    "Stores urine and expels it through the urethra during voiding.",
    "In the pelvis behind the pubic symphysis.",
    "25-2-gross-anatomy-of-urine-transport",
  ],
  uterus: [
    "Uterus",
    "Supports implantation and gestation. The muscular wall contracts during childbirth.",
    "In the pelvis between the bladder and rectum.",
    "27-2-anatomy-and-physiology-of-the-female-reproductive-system",
  ],
  spleen: [
    "Lien",
    "Filters blood and participates in immune surveillance.",
    "In the left upper abdomen.",
    "21-1-anatomy-of-the-lymphatic-and-immune-systems",
  ],
  vertebral_column: [
    "Columna vertebralis",
    "Supports the trunk and surrounds the spinal canal.",
    "Along the posterior midline of the trunk.",
    "7-3-the-vertebral-column",
  ],
};
export const thyroidInfo = `<h3>Histology</h3><p>Follicular epithelium surrounds a colloid-filled lumen. Thyroglobulin in the colloid stores hormone precursors.</p>
<h3>Blood supply</h3><p>Superior and inferior thyroid arteries, with a variable thyroid ima artery.</p>
<h3>Innervation & drainage</h3><p>Sympathetic fibers from cervical ganglia regulate vascular tone. Lymph drains through prelaryngeal, pretracheal and paratracheal nodes toward deep cervical nodes.</p>
<h3>Development</h3><p>The follicular primordium descends from the floor of the primitive pharynx.</p>
<h3>Clinical context</h3><p>Goiter describes enlargement. Size alone does not establish thyroid hormone status.</p>
<a href="https://www.ncbi.nlm.nih.gov/books/NBK470452/" target="_blank">NCBI · Thyroid anatomy</a>`;
export function follicle(article) {
  article.innerHTML =
    '<h2>Thyroid follicle</h2><p>Illustrative cross-section · no specimen scale</p><canvas width="680" height="500"></canvas><p>Gold · Colloid &nbsp; / &nbsp; Pink · Follicular cells &nbsp; / &nbsp; Violet · Nuclei</p><small>Idealized arrangement. Cell count and proportions are schematic.</small>';
  const c = article.querySelector("canvas").getContext("2d");
  c.translate(340, 250);
  function disc(x, y, r, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  disc(0, 0, 172, "#d89658");
  for (let i = 0; i < 32; i++) {
    c.rotate(Math.PI / 16);
    c.fillStyle = "#eea2a9";
    c.beginPath();
    c.arc(0, 0, 224, -0.095, 0.095);
    c.arc(0, 0, 170, 0.095, -0.095, true);
    c.fill();
    disc(204, 0, 11, "#714979");
    disc(207, 3, 3, "#493050");
  }
}
