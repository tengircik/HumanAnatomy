# Human Anatomy

An interactive 3D anatomy atlas for the web and Windows x64. Compare female and male reference assemblies, isolate surfaces and inspect their source labels. Version 0.34.25 is an educational prototype with partial anatomical coverage.

## Liver segments

Choose **Liver segments** from the region menu. Select a color in the inspector to isolate the corresponding surface in both bodies. Choose **All liver segments** to restore the complete set. Under **Section plane**, select **Transverse**, **Fit to selection** and **Fill selected surfaces**. Brown indicates a shared cut across the outer surface. Cyan traces show unfilled contours. See [data and limitations](docs/DATA.md#liver-surface-study-and-regional-correspondence-in-0341).

## Enzyme studies

Choose pasta or a sandwich and expand **Starch · short products by phase**. The assay time control compares short products and total starch release for three foods. The live meal percentage uses the simulator’s own clock. Sandwiches and dry boiled pasta use the gastric short-product fit. Other preparations display the assay as a comparison.

Choose an egg sandwich in the digestive tour and expand **Baguette · oral and gastric assay**. Compare the saliva trials with the water control. The probe moves independently of the live meal comparison.

In **Pancreatic proteases**, open **Human trypsin · 7QE8 peptide model**. Link the acylation and hydrolysis stages to follow the inhibitor peptide bond, ester and water oxygen. Toggle crystal positions to inspect where the model differs from the deposited interface.

In the digestive tour, open **Digestion**, select a nutrient and expand **After absorption**. The panel tracks intestinal uptake, mass in transit and arrival at the liver or venous blood. Choose a fixed delay or distributed transit with the same mean. For starch, vary the assumed first-pass uptake to see how much reaches systemic blood. Values track original nutrient equivalents.

In the digestive tour, enable the meal and choose an egg sandwich. Expand **Egg white · trypsin after pepsin** to compare measured responses. The probe moves independently of the meal. In the pancreatic protease reaction viewer, expand **Energy and hydrogen force** and scrub the reaction coordinate. Each stage starts at its own zero. See [methods and scope](docs/SCIENCE.md).

## Comparing knees and kidneys

Choose **Left knee** or **Right knee** in the region menu, then browse the 26 surfaces for that side in the inspector. In Compare mode the linked selection uses reciprocal candidates. The renal entries compare counts and median surface areas by side and class. Selecting a pyramid, papilla or calyx does not imply an individual match across bodies. In the register, filter by **Path candidate** and search for **source conflict** to review inconsistent labels.

Choose **Left kidney** or **Right kidney** to include the cortex, columns, pyramids, papillae, calyces and pelvis on one side. Enable **Section plane → Fit to selection → Fill selected surfaces**, then select **View cut face**. Shared cuts use visible pieces whose source edges match exactly in opposite directions. Each shared area contributes once to the union. The same combined value is shown next to each participating surface. Cyan traces remain unfilled. The colors are illustrative.

Run `python tools/section_groups.py --parts` with Shapely 2 and the project dependencies to reproduce the [knee and renal section audit](docs/section-parts.csv). Each of the 24 reference sets is sampled at three fractions along each axis. “Not multiple” indicates fewer than two filled contours from separate surfaces. “Agreement” applies only to the included polygons. Check the Invalid column before interpreting a union.

## Pancreatic lipase

Open the digestive tour, start a meal and expand **Pancreatic lipase + colipase**. Move the independent study clock to compare early free fatty acid release in solid and liquid test meals. Choose **HPL 15 min mean** in the lipase menu to use the corresponding mean activity in both modeled cleavage steps. [Measurements and derived values](docs/lipolysis.csv) distinguish the early rates from the separate 90 min endpoints.

## Molecular and tissue studies

- Expand **Pancreatic α-amylase** and choose **View covalent intermediate · 3IJ7**. Select any of the three deposited links to highlight its atoms, then drag to rotate or scroll to magnify. Choose **Model water attack** to open the separate 49-atom calculation. Move the coordinate slider to follow the sugar–enzyme bond and the water proton. **Return to 3IJ7 structure** restores the deposited coordinates. See the [calculation audit](docs/amylase-scan.csv).

- Choose **Rice bowl** while following a meal. Compare conventional and excess-water cooking and open **How the estimates change**. Move the independent slider to compare two assumptions that reproduce the same [120-minute endpoints](docs/rice-protein.csv).

- In the digestive tour, follow a meal and choose **Pasta with oil**. Expand **Measured hydrolysis (%)** to see the [wheat protein assay](docs/pasta-protein.csv). The live values average each fragment’s gastric and intestinal exposures. All six preparations share this comparator.
- Open **Binding site**, choose **Model active-site reaction**, then **Show partial charges**. Drag the reaction slider to inspect the changes at the breaking and forming bonds. The two reaction stages use separate starting structures. These are restrained cluster calculations.

## Heart, lungs and circulation

Select **Heart, lungs and circulation** from the region menu. Use the inspector to switch between left and right pressures, ventricular volumes and tidal excursion. Drag the 20-second timeline to pause at any phase. Open **Flow and assumptions** for individual flows. Both bodies share one reference model. See [model checks and limitations](docs/SCIENCE.md#coupled-circulation-and-ventilation).

## Surface review and sections

Use **Separate structures** on a selected internal surface or group to move it along the three world axes. **Return selection** restores only those surfaces. **Return all**, resetting layers or choosing another region restores all offsets. Displaced structures retain their animated transforms. Measurements follow the displayed positions. **Illustration** adds depth contours.

Open **Surface register** to filter by body, source, anatomy, identifier or correspondence status. Select a row to focus its reference body. Export the entire register or the filtered subset. In **Section plane**, choose an axis and enable **Fit to selection** to align the slider range to each selected bounding box. **Reverse cut** reveals the opposite side. Choose **Fill selected surfaces** to follow individual structures or a group such as the heart. Pause motion and stop dragging to measure the union. Yellow marks regions covered by at least two surfaces. Expand **Surface measurements** to inspect loaded detail, areas and exclusions. Choose **View cut face** for a perpendicular view. In Compare, M − F is the reference section area difference for a single matched pair. Plane correspondence remains unverified. The area label identifies the loaded geometry. Invalid contours show a reason in place of the area. The [group audit](docs/section-groups.csv) checks the union and overlap of the accepted contours. The [section audit](docs/section-audit.csv) compares 7,137 sampled planes against an independent calculation.

## Food kinetics and bond changes

Select an egg sandwich portion in the digestive tour to compare eight porcine pepsin assays with the simulated gastric exposure times.

Under **Enzymes**, expand **Salivary α-amylase** to compare collected samples across five foods. The rice bowl uses a separate in vitro endpoint. In **3D**, select **Binding site** and then **Model active-site reaction**. Gold marks the closest dry-shell atom outside the modeled catalytic pair. Toggle the frozen protein shell to inspect its relationship to the two modeled residues. The poses lack experimental validation. See [the evidence inventory](docs/calibration.csv) for missing fits.

The **Lipase** selector transfers one of four test-meal calibrations to the current recipe without changing its transit. The [coverage table](docs/calibration.csv) records the evidence and gaps for 16 enzymes or domains across 13 scenarios.

In **3D → Binding site**, choose **Model active-site reaction** to inspect the α-maltose model. Step 1 shows the covalent intermediate. Step 2 starts after glucose has been exchanged for water. Both use constrained catalytic fragments. The initial substrate pose is modeled and the two steps have separate atom inventories.


Start **Digestive tract → Follow meal**. Choose rice, pasta, an egg sandwich or salmon and expand the relevant enzyme in **Enzymes** to see the fit and its source. Choose chicken to compare peptide bond hydrolysis for three cooking methods. Open **Pancreatic proteases** for a separate human trypsin-2 time course on milk proteins.

For **Pasta with oil**, choose dry or fresh pasta and a heat treatment. Expand **Pancreatic α-amylase** to inspect the applied study parameters. The six scenarios share the same nutrient composition.

Under [**3D → Binding site**](docs/contacts.png), choose a protein residue or water oxygen to see its closest inhibitor atom and distance. Switch between ntMGAM and ntSI or hide water oxygens. The structures show bound inhibitors. **Play MD** switches to the separate protein-only simulation.

Choose **3D → Hydrolysis · bond changes**. Select a model and press **Play scan**, drag the slider or rotate the molecule. Amber marks bonds being broken and green marks bonds being formed. The plot follows the two heavy-atom bonds. The readout includes hydrogen transfer. These constrained small-molecule calculations omit enzymes. See [assumptions and reproducibility](docs/SCIENCE.md#food-specific-kinetics-and-bond-scans).

![Amide hydrolysis scan](docs/hydrolysis.png)

## Upper digestive tract and inspection

Choose **Esophagus to duodenum** to compare the [combined study](docs/foregut.png). Choose **Stomach** and scroll inward to explore representative parietal and chief cells. Both assemblies use separate fits of a shared BodyParts3D template. The joints remain approximate. The combined view shows exterior surfaces only.

- **Selection opacity** affects the selected structure or group in the displayed views. Select a single body to adjust it separately. **Mixed** indicates different overrides. **Reset layers** clears all overrides. Skin and fat retain their own controls.
- Choose the map pin, optionally type a label and click a surface. Click a label to remove it or open the tool and choose **Clear pins**. Labels belong to one body and remain for this session. Visible labels appear in PNG exports. Pins are projected over the model and can remain visible behind nearer structures.
- **Surface register** exports both complete surface lists as CSV regardless of visibility. The file includes source, group term where available, inferred laterality and possible counterparts. A candidate requires a unique pairing within a system, group and side by identifier or, when absent, surface name. Candidates need manual review. The register reports coverage of this build only.

## Breathing study

Choose **Breathing · ribs, lungs and diaphragm** in the region menu to start playback. Rotate to a side view to see the sternum move forward. Compare the lower ribs from the front. Drag the breathing slider to pause and scrub a single cycle in both views. Press Play to resume at the selected speed. The timer tracks playback time and stays fixed while scrubbing.

Choose **Lungs and diaphragm** to hide the rib cage or **Diaphragm** to inspect the muscle alone. Use the slider to compare the domes at the start and peak of inspiration. The pale region represents the central tendon.

Choose **Diaphragm · passages** for a superior view of the vena cava, esophagus and aorta. Rotate underneath to follow the paired lumbar crura. **Breathing · abdominal organs** shows the diaphragm and abdominal surfaces moving together. Hide overlying structures to see the kidneys or pancreas.

[Inspect the passages](docs/passages.png) · [View abdominal motion](docs/abdominal_motion.png) · [View the lung bases and diaphragm](docs/lung-bases.png) · [Compare the two assemblies during inspiration](docs/breathing.png)

![Two HRA reference assemblies in comparison mode](docs/atlas.png)

The image uses adapted [HuBMAP Human Reference Atlas data](docs/DATA.md), Kristen Browne and Heidi Schlehlein, CC BY 4.0, and adapted BodyParts3D meshes, DBCLS, CC BY-SA 2.1 JP.

## Run locally

Use Node.js 22.12+ and npm. The source checkout includes all prepared meshes. No API keys or paid services are required.

| Command | Result |
| --- | --- |
| `npm ci` | Install locked dependencies |
| `npm run dev` | Start the browser app at the URL printed by Vite |
| `npm run build` | Produce a static site in dist/ for an HTTP server |
| `npm run desktop` | Build and launch Electron |
| `npm run package` | Produce an unsigned Windows x64 application in release/HumanAnatomy-win32-x64 |
| `npm test` | Build, check geometry and run browser tests in installed Microsoft Edge |
| `npm run smoke` | Check the desktop build after npm run build |

Keep the packaged executable with its supporting files. WebGL 2 is required. The packaged atlas works offline except for external references. A first build requires network access for dependencies and Electron.

## Try a study

1. Choose **Compare**. Drag to rotate, right-drag to pan and scroll over a structure to zoom. The chain button toggles linked navigation. Overlay aligns the feet and uses the female viewport for picking.
2. Choose a system name to view it alone. Use the eye to toggle individual layers. Use **Adipose opacity** to reveal fat surfaces. **Restore** clears individually hidden surfaces.
3. Search for **Heart**, select **Isolate** and click a chamber. Search also accepts ontology identifiers such as UBERON:0002084. **Focus** loads higher detail. Use the ruler to select two surface points on the same body.
4. Search for **Thyroid gland** and isolate it. Scroll into a 3D model of a follicle. The two lobes and isthmus share a BodyParts3D template. Enlargement is illustrative. For a wider study, choose **Neck · thyroid and parathyroids**. Choose **Parathyroid glands** to isolate four glands and open the chief cell field. Open **Reference** to examine a separate tissue specimen and switch to **Single cell · SEM** for a cultured thyroid cell. The diagram remains available for orientation.
5. Use the play button to animate the heart and lungs. Pause at any time or choose a speed between 0.25× and 4×. Notes stay in this browser profile. Export a text report or a PNG of the view.

To package alongside a running desktop build, use `npm run package -- --versioned`. The executable and supporting files go under `release/<version>/HumanAnatomy-win32-x64/`.

## New in 0.8

- Rotate, pan and zoom at the same drawing resolution used for a stationary view. Loaded high-detail geometry stays active during interaction. Larger zoom steps take longer so you can follow the transition into the tissue.
- Search **Pancreas**. Under **Cell study**, choose **Pancreatic beta cell** and rotate the [3D example](docs/beta.png). Switch to an alpha cell without leaving the current scale. Other examples include retinal rods and cones, cartilage, cerebellar Purkinje cells and ciliated cells of the uterine tube.
- Choose **View micrograph** under **Cell study** to inspect an offline specimen for any of the 65 model profiles. Each profile opens a distinct reference. The [coverage report](docs/microscopy-coverage.csv) distinguishes cell name matches from tissue context in the catalogue. Scroll to zoom, drag to pan and switch fields using **Browse microscopy**. **Related microscopy** under **Cell records** shows a reference for the selected cell family or tissue. A reference does not establish the precise subtype. See the [microscopy register](docs/CELLS.md#microscopy-register) for sources and reuse terms.
- Expand **Cell records** to inspect [HuBMAP ASCT+B annotations](docs/CELLS.md). The record selector shows cell names, available Cell Ontology IDs and example markers. Select a different reference table for independent browsing. A regional match uses a name or identifier. A table overview covers a broader structure.
- The 63 teaching profiles share geometry families. The 1,719 table entries include overlapping cell types and subtypes across sources. There are 606 distinct Cell Ontology IDs. The app does not contain 1,719 reconstructed cell meshes.

## Added in 0.7

- Choose **Explore a region → Brain**. Scroll continuously from the organ through a 3D tissue example to the [central cell](docs/cell3d.png). Drag to rotate and scroll out to return. **Zoom to 3D cell** takes you directly there. Click the nucleus, mitochondria or rough endoplasmic reticulum for a description.
- The cortical study combines a simplified [H01 pyramidal neuron trace](docs/DATA.md) with modeled surroundings. Models use relative scales and share examples across both assemblies. The transition is visual. Individual cells have no registered position in the organs.
- The [thoracic cage](docs/chest.png) stays opaque in combined views. Select **Thoracic cage** to inspect ribs and cartilage. Toggle **Skeletal** to expose structures beneath. The illustrative fat layer now covers shoulder caps, hands and feet.

## Added in 0.6

- Choose **Explore a region → Brain**. Click **Reference** to open a [cortical teaching field](docs/cortex.png). Continue past 8× to see a neuron or choose **Human cerebellum · slide** for a separate specimen. Scroll out to step back. The vertical field label measures the view at the 3D target plane. Magnification inside the study window is relative to the fitted image.
- Choose **Digestive tract · start at mouth** in the region menu. Travel from the [mouth](docs/route-mouth.png) through the pharynx, esophagus, [stomach](docs/route-stomach.png), small intestine and large intestine to the anal canal in one view. **Explore lumen** also starts at supported regions.
- Scroll or hold **W/S** to move along the route. Drag to look around. **Turn around** reverses the view while forward travel still follows the digestive sequence. Use **Play** at 0.25× to 8×, pause, jump to any of 20 segments or scrub the position slider. In supported bowel segments, **Study wall** opens a representative tissue example. **Return to lumen** restores your position and viewing direction.
- Choose **Follow meal** for a continuous 40-second teaching sequence. Watch the bolus enter the stomach, [break into fragments](docs/meal.png) and pass through the pylorus in batches. The camera follows one golden fragment through the duodenum into the jejunum. The heading identifies the camera region. The lower phase label follows the food.
- **Follow meal** opens [**Enzymes**](docs/enzymes.png). Read the clock in hours, minutes and seconds. Switch **Fast tour** to **Real time** for physiological time at the selected playback multiplier. At 1× the 200 g mixed reference spans 4 h 30 min. Pause or use the nonlinear time slider to jump between stages.
- [Choose a food and portion](docs/meals.png) from 50 to 500 g. Release the slider to compare the same stage with updated elapsed time, energy and gastric half-emptying time. Expand an enzyme row to inspect estimated secretion, cumulative site equivalents, substrate saturation and conversion. These are teaching scenarios.
- Choose **Egg sandwich** at full, half or quarter size to replay a gastric clock fitted to group measurements. The listed midpoint is a group mean with standard deviation. Other meal times are estimates.
- Expand **Pancreatic proteases** in **Enzymes** to compare isolated assays. The concentration slider changes only the selected experiment. Each row links to its source.
- Choose [**Play MD**](docs/atoms.png) in **3D** to replay a 1 ps OpenMM trajectory for the current domain. Step by 10 fs, pause, drag or scrub without moving the meal clock. **Reset** restores the crystal trace. Red marks oxygen, blue nitrogen, teal carbon, white hydrogen and yellow sulfur.
- Open [**3D**](docs/brush.png) beside **Enzymes** during **Follow meal**. Pick a starch-containing meal and scrub into intestinal transit. Switch between ntMGAM and ntSI, drag to rotate, scroll to zoom, or choose **Binding site**. Gold marks the inhibitor from the crystal structure. The rate table models food digestion separately. Select **Enzymes** to return.
- Highlighted paths show where modeled conversions occur across the meal. Scroll to review all enzymes and select any row to inspect its origin, route and role. Rates are estimated fractions of the original nutrient per physiological minute. See [assumptions and calibration](docs/SCIENCE.md#nutrient-conversion-and-uptake).
- Open [**Digestion**](docs/digestion.png) during **Follow meal** and choose starch, protein or long-chain fat. The bar tracks the entire meal. The text below follows one fragment. Scrub to compare stages, then choose **Microscopy** to inspect a separate reference specimen. **Return to lumen** restores the paused study.
- Select [**Flow vectors**](docs/flow.png) during **Follow meal**. Teal arrows show local forward flow and pink arrows show reverse flow. Arrow direction includes sideways and vertical motion. Pause or scrub after gastric entry to compare phases.
- The overlay counts simulated fragments in the small intestine and shows the fraction of starting gastric liquid still upstream. Move freely, then click **Refocus** on that overlay to reacquire the fragment. Use the lower slider to rewind. These are illustrative model values with compressed timing.
- Select **Swallow** to follow a [food bolus](docs/swallow.png) from the tongue into the stomach. Moving along the route manually releases the camera from the bolus. Select **Swallow** again to restart tracking.
- Select **Peristalsis** to see [traveling contractions](docs/waves.png) in the stomach and intestines. Starting outside these regions moves the camera to the stomach. **Pause motion** freezes the wall and bolus independently of camera travel. Scrub the lower slider to inspect a phase, adjust motion speed from 0.25× to 4× or choose **Reset motion** for a resting view.
- Each reference has its own partly straightened route. Connections, lining and distances are illustrative. The percentage tracks progress along the model.
- **Adipose opacity** reveals abdominal, visceral and available mammary fat plus an illustrative layer over the trunk and limbs. Use the region menu to isolate individual studies. Moving **Skin opacity** can bring skin back over an isolated structure.
- Every individual surface has a study entry. Coverage ranges from reference slides to specific diagrams and a shared supporting-tissue example. Microscopy does not reveal the actual cells at the selected coordinate. See [scientific scope](docs/SCIENCE.md).

## Added in 0.5

- Choose **Exterior**. Use **Hair density** from 0% to 150% to vary scalp, facial and body hair. At 100% the preset uses regional sampling weights, including denser pubic hair than limb hair. The slider describes rendered coverage. It does not measure an individual's follicle density.
- **Styled contour** starts on in the opaque exterior view. Turn it off to restore the source silhouette. Eyes, nails, skin accents and hair remain illustrations. The preset changes the jaw and waist appearance and toe contours. It has no effect on internal anatomy or stored measurements.
- In **Explore a region**, try [Left fingernails](docs/hand.png), [Right toenails](docs/foot.png) or [Rectum](docs/rectum.png). The pelvic shortcuts isolate organs and switch to the matching reference where needed. The skin accents do not form open channels.
- The reduced-resolution interaction preview introduced here was retired in 0.8.

## Added in 0.4

- Click **Exterior** to load the detailed skin. Toggle **Hair** for scalp hair, eyebrows, limb hair and facial hair on the male model. Select **Hair follicle · section** for a [labeled schematic](docs/follicle.png). Skin at 100% hides internal structures unless a section is active. Use **Reset** or reduce skin opacity to return to the internal layers.
- Choose **Heart** in **Explore a region** and click **Reference** to open a micrograph. Continue past 8× in the image to see a [cardiomyocyte diagram](docs/cardiomyocyte.png). Scroll back out to return. Relative zoom describes image magnification only. The slides are separate specimens and the diagrams are illustrative. Only the thyroid study includes a single-cell electron micrograph.
- Search **brachial nerve plexus** or select **Right leg nerves**. The arm overlays include 40 additional surfaces per body. Each leg shows 12 selectable schematic pathways. Select a peripheral nerve to study a myelinating Schwann cell.
- The [heart](docs/heart.png), lungs, liver, kidneys and brain use additional procedural surface detail. An approximate interior mask reduces protrusions in transparent combined views. Isolated layers preserve the original surfaces.

## Added in 0.3

- Choose **Explore a region** to frame the [foot](docs/right_foot.png), [pelvis](docs/pelvis.png), hip muscles, thigh, lower leg or another region. Feet open from above and hip muscles from behind. Click a part to inspect it or double-click to focus.
- Each foot has 26 selectable bones. New layers also include lower limb muscles, connective tissues and vessels, plus selected cranial and thoracic bones. Both bodies use adaptations of one male template for these overlays. Eight additional female pelvic surfaces come from an earlier HRA release.
- Wheel zoom eases into a stable target. Linked cameras use corresponding triangle positions on matching template meshes. Other surfaces rely on approximate correspondence.
- The [heart study](docs/heart.png) includes coronary vessels. Tissue shading and contact shadows help distinguish folds and adjacent surfaces.

## Added in 0.2

- [Linked facial view](docs/face.png) and [upper limb skeleton](docs/bones.png) with [elbow comparison](docs/arms.png). Scroll over a face or an arm to compare corresponding regions. Use **Focus** for small structures. The reset control returns to the full assembly.
- Search **left arm**, **right arm**, **humerus**, **median nerve**, **biceps brachii**, **testes** or **epididymis**. Both arm overlays adapt one male BodyParts3D template. The two upper limbs initially added 221 selectable surfaces per reference. The male reference also gains four testicular and epididymal surfaces. Placement is approximate.
- Ten [microscopy images](docs/DATA.md) cover nine teaching topics. For supported selections, press **Reference**. Scroll in the viewer to enlarge the image, drag to pan and use **Fit** to reset. A label identifies the actual specimen type. A cerebellum or thick skin image illustrates one region only.

## Interpretation

The 948 female and 918 male HRA v1.10 surfaces include subregions and overlapping surfaces. They do not represent 1,866 distinct organs. Eleven layer controls include a custom illustrative endocrine layer. Selected groups have short context profiles. Many other parts currently provide source labels and identifiers only. Missing or unmatched parts cannot establish sex differences. Tissue mode adds procedural surface variation and material-dependent lighting. Illustration mode uses a simpler palette. Neither provides measured surface textures.

The atlas has no clinical validation. Motion uses periodic scaling and surface deformation. The meal simulation adds a simplified liquid grid and illustrative nutrient transfers. Neither predicts individual physiology. Surface dimensions describe the models. Do not use them for diagnosis, treatment decisions or patient measurements.

[Roadmap](ROADMAP.md) · [Architecture](ARCHITECTURE.md) · [Data and licenses](docs/DATA.md) · [Scientific sources](docs/SCIENCE.md) · [Changelog](CHANGELOG.md)

In the digestive tour, follow a meal and select **Salmon fillet**. The live protein panel compares four extract and enzyme combinations. Expand **Measured endpoints** for experimental means, standard deviations and the source.

Select an **Egg sandwich** portion for the separate pancreatic assays. The live comparison includes only fragments with 60–420 minutes of intestinal exposure. Open **Measured values and interpolation** to explore the interval without moving the meal clock.

In the digestive tour, follow a meal, expand **Pancreatic proteases** and choose **Bovine trypsin · 3VPK water attack**. Drag the reaction slider through the central tetrahedral model. Violet follows the transferred proton. **Show crystal positions** overlays the original heavy atoms in cyan. The scan is independent of meal time. See the [calculation audit](docs/trypsin-scan.csv).

### Inspecting unfilled sections

Select a structure or region, choose a section plane and enable **Fill selected surfaces**. Cyan lines show intersections that cannot safely be filled. Toggle **Trace unfilled cuts in cyan** to compare with the filled area alone. For a region, expand **Surface measurements** to identify the affected surfaces. Open traces report the total length of unique segments in millimetres and the number of open ends. Length is measured along the cut and cannot be used as a perimeter for an incomplete boundary.

For Firefox verification, run `npx playwright install firefox`, set `ATLAS_BROWSER=firefox` in the environment and run `npm test`. The default local browser is Microsoft Edge.

### Timed starch and sugar studies

In **Follow meal**, choose pasta or an egg sandwich and expand **Salivary α-amylase**. Scrub the motion clock through swallowing to see the four product estimates. **Chewing · assumed 15 s** restores the previous oral model.

For a sandwich, select a share of the jam carbohydrate to treat as sucrose. Expand **Maltase-glucoamylase · sucrase-isomaltase** to follow intestinal sucrose and cumulative glucose and fructose release. The initial unknown setting leaves this model off. These are transferred experimental references with illustrative meal assumptions.

### Following a catalytic atom pair

The [alignment sensitivity audit](docs/trypsin-sensitivity.csv) uses a second implementation and omits each anchor residue in turn. Run `python tools/trypsin_references.py` followed by `python tools/trypsin_sensitivity.py` with NumPy and RDKit. The seven reduced fits place water O73 between 0.319 and 0.427 Å from the 2AGE position at the start of deacylation. The C21 discrepancy against 3FP7 persists at the last frame (1.446–1.486 Å). These ranges quantify alignment sensitivity only.

In **Follow meal → Pancreatic proteases → Bovine trypsin · 2PTC forced acylation**, click **Link both stages** and select **Form C21–O20**. Play or scrub through both 25-frame scans. The ester becomes the breaking bond in the second stage. The viewer keeps the selected atoms across the boundary when they have surviving counterparts. The amine is removed and water is inserted between scans. This exchange is imposed. Neither diffusion nor physical time is simulated.

During the second stage use **2AGE · ester** or **3FP7 · product** to compare aligned experimental coordinates (orange squares) with the current model. The references have a different ligand or a different enzyme. See [numerical checks](docs/deacylation-scan.csv) and [comparison limits](docs/SCIENCE.md#linked-2ptc-calculations).

Open **Follow meal → Pancreatic proteases → Bovine trypsin · 2PTC forced acylation**. Select **Break C21–N27** to follow the inhibitor peptide bond. At frame 12, inspect the tetrahedral model and the hydrogen on His57. Move to frame 24 to inspect the newly formed acyl ester and protonated leaving group. Use **Show crystal positions** to compare the model with the [2PTC inhibitor complex](https://www.rcsb.org/structure/2PTC). This imposed path and the separate 3VPK scan use different ligands. See the [numerical checks](docs/acylation-scan.csv) and [backbone donor measurements](docs/donor-geometry.csv). Run `node tools/donor-audit.mjs` to recompute both N–H···O geometries from each of the 100 protease frames. The hydrogen positions are modeled. Distances and angles alone do not determine stabilization energies.

Open **Follow meal → Pancreatic proteases → Porcine elastase · 1QIX water attack**. Select **Form C21–O66** below the bond plot. Move the slider to step 12 to inspect the tetrahedral model, then to 24 to see the separated ester. White rings track the selected pair. The readout gives distance in ångströms and Wiberg bond order (WBO). Select the same pair again to clear it. The pair selector works across the hydrolysis scans.

The crystal overlay compares retained atoms with [PDB 1QIX](https://www.rcsb.org/structure/1QIX). This porcine model is independent of the human meal simulation. See the [elastase calculation audit](docs/elastase-scan.csv).
