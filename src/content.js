const knee = [
  "Articulatio genus",
  "The knee connects the femur, tibia and patella. The menisci distribute load. The cruciate and collateral ligaments help stabilize the joint.",
  "Between the thigh and leg. This selection includes adjacent bone and attachment surfaces.",
  "9-6-anatomy-of-selected-synovial-joints",
];
const limb = [
  "Membrum superius",
  "The shoulder positions the upper limb. The elbow supports flexion and extension, the radius rotates around the ulna during pronation and supination, and the hand supports grasp and fine movement.",
  "Pectoral girdle, arm, forearm, wrist and hand.",
  "8-2-bones-of-the-upper-limb",
];
const legNerves = [
  "Nervi membri inferioris",
  "The sciatic nerve divides into tibial and common fibular components. The femoral and obturator nerves supply distinct regions of the thigh. These selected paths omit roots and many terminal branches.",
  "From the pelvis through the thigh, leg and foot.",
  "13-4-the-peripheral-nervous-system",
];
export const profiles = {
  rectum: [
    "Rectum",
    "Stores stool before defecation. The anal canal connects the rectum to the anus, the external opening.",
    "Posterior pelvis, anterior to the sacrum.",
    "23-5-the-small-and-large-intestines",
  ],
  vagina: [
    "Vagina",
    "A muscular canal connecting the cervix to the vaginal opening. The external genital structures are collectively called the vulva.",
    "Between the urinary bladder and rectum.",
    "27-2-anatomy-and-physiology-of-the-female-reproductive-system",
  ],
  penis: [
    "Penis",
    "The paired corpora cavernosa and corpus spongiosum form the erectile tissues. The spongiosum surrounds the spongy urethra and expands distally into the glans.",
    "Anterior perineum. These supplemental tissues and vessels are approximately registered.",
    "27-1-anatomy-and-physiology-of-the-male-reproductive-system",
  ],
  knee_L: knee,
  knee_R: knee,
  left_lower_limb_nerves: legNerves,
  right_lower_limb_nerves: legNerves,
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
  parathyroid_glands: [
    "Glandulae parathyroideae",
    "Chief cells release parathyroid hormone (PTH), which helps regulate blood calcium.",
    "Typically four small glands on the posterior aspect of the thyroid. Number and position vary.",
    "17-5-the-parathyroid-glands",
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
const lowerMuscles =
  "11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs";
for (const side of ["left", "right"]) {
  const regions = {
    foot: [
      "Ossa pedis",
      "The tarsals, metatarsals and phalanges form a load-bearing framework. The arches distribute weight during stance and push-off.",
      "Distal to the ankle, from heel to toes.",
      "8-4-bones-of-the-lower-limb",
    ],
    foot_muscles: [
      "Musculi pedis",
      "Intrinsic muscles help stabilize the arches and control toe position during gait.",
      "Plantar and dorsal surfaces of the foot.",
      lowerMuscles,
    ],
    hip_muscles: [
      "Musculi coxae",
      "Gluteus maximus extends the hip. Gluteus medius and minimus help stabilize the pelvis during single-leg stance.",
      "Around the hip joint, between the pelvis and proximal thigh.",
      lowerMuscles,
    ],
    thigh_muscles: [
      "Musculi femoris",
      "The anterior compartment includes knee extensors, the medial compartment includes hip adductors and the posterior compartment includes knee flexors.",
      "Between the hip and knee.",
      lowerMuscles,
    ],
    leg_muscles: [
      "Musculi cruris",
      "The anterior compartment lifts the forefoot, the lateral compartment everts the foot and the superficial posterior compartment plantarflexes the ankle.",
      "Between the knee and ankle.",
      lowerMuscles,
    ],
    lower_limb_vessels: [
      "Vasa sanguinea membri inferioris",
      "Arteries deliver blood to the limb. Deep and superficial veins return blood toward the pelvis.",
      "Selected vessels of the lower limb.",
      "20-5-circulatory-pathways",
    ],
  };
  for (const [name, profile] of Object.entries(regions))
    profiles[side + "_" + name] = profile;
}
profiles.pelvis = [
  "Pelvis ossea",
  "The bony pelvis transfers upper body loads to the lower limbs and protects pelvic organs.",
  "At the base of the trunk, between the hips.",
  "8-3-the-pelvic-girdle-and-pelvis",
];
profiles.skull = [
  "Cranium",
  "Cranial bones protect the brain. Facial bones support the face and form parts of the orbits and nasal cavity.",
  "Head, above the cervical spine.",
  "7-2-the-skull",
];
profiles.stomach = [
  "Gaster · Ventriculus",
  "Stores and mixes food. Gastric glands release acid, enzymes and protective mucus. The pylorus regulates passage into the duodenum.",
  "In the upper abdomen, between the esophagus and duodenum, beneath the left dome of the diaphragm.",
  "23-4-the-stomach",
];
profiles.esophagus = [
  "Oesophagus",
  "Peristaltic contractions propel swallowed material from the pharynx to the stomach.",
  "Behind the trachea, through the esophageal hiatus and into the upper abdomen.",
  "23-3-the-mouth-pharynx-and-esophagus",
];
profiles.diaphragm = [
  "Diaphragma",
  "During inspiration the diaphragm contracts and draws its central tendon downward, increasing the vertical dimension of the thorax. The domes rise again during relaxed expiration.",
  "Between the thorax and abdomen. The right dome typically sits higher over the liver. The pale central tendon contains the caval opening (T8). The esophagus traverses the muscular hiatus (T10). The aorta passes behind the diaphragm between the lumbar crura (T12). Levels are typical landmarks.",
  "22-3-the-process-of-breathing",
];
profiles.thoracic_cage = [
  "Compages thoracis",
  "The ribs and sternum shield thoracic organs. Rib motion changes thoracic volume during breathing.",
  "Thorax, between the neck and abdomen.",
  "7-4-the-thoracic-cage",
];
