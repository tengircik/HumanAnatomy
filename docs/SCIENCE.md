# Scientific scope

The educational summaries draw on [OpenStax Anatomy and Physiology 2e](https://openstax.org/details/books/anatomy-and-physiology-2e). Individual profiles link to relevant chapters, including [heart anatomy](https://openstax.org/books/anatomy-and-physiology-2e/pages/19-1-heart-anatomy) and [lung anatomy](https://openstax.org/books/anatomy-and-physiology-2e/pages/22-2-the-lungs).

Both assemblies use the same BodyParts3D thyroid template with independent fits around the cricoid, thyroid cartilage and trachea. Its follicular diagram shows epithelium around colloid. The enlargement control multiplies each dimension by 1.4 for visibility. It has no diagnostic threshold or hormonal output. See [NCBI thyroid anatomy](https://www.ncbi.nlm.nih.gov/books/NBK470452/), [The thyroid gland](https://www.ncbi.nlm.nih.gov/books/NBK28/) and [OpenStax 17.4](https://openstax.org/books/anatomy-and-physiology-2e/pages/17-4-the-thyroid-gland).

## Cell selection in 0.8

The [source catalogue](CELLS.md) lists table versions, authors and licenses. Source names and IDs refer to the selected table. An entry can describe a subtype with no assigned Cell Ontology identifier. Marker examples cannot serve as classifiers. An anatomical match can cover several cell populations. The example chosen for the 3D viewport is independent of record selection. Reference tables provide cell identities and associations, without measured 3D shapes.

Morphology examples draw on Histology Guide studies of the [retina](https://www.histologyguide.com/slideview/MHS-226-eye/20-slide-1.html), [hyaline cartilage](https://histologyguide.com/slideview/MH-136-trachea/05-slide-1.html), [oviduct](https://www.histologyguide.com/slideview/MHS-224-ovary-and-oviduct/18-slide-2.html) and [gallbladder surface](https://www.histologyguide.com/EM-view/EM-078-gallbladder/02-photo-1.html). The models emphasize recognizable features such as outer segments, lacunae, cilia and microvilli. Shapes, relative organelle counts, colors and dimensions remain illustrative. For spaces, fluids or composite surfaces, a nearby lining or other regional example can appear. A single representative cell cannot describe a whole organ.

## Continuous navigation in 0.7

The transition between the atlas and a local 3D field is an educational change of scale. The millimeter label applies only to the target plane of the macroscopic camera. Local fields use representative arrangements such as rings, sheets, fibers and branching networks. Their contents, colors and dimensions cannot be used to infer cell counts, physical sizes, individual variation or sex differences. Some selections share a general tissue model. The [H01 trace](DATA.md) represents a separate human cortical specimen, including when accessed from other brain regions. No source data establish the exact cells at the cursor.

Organelles are simplified for recognition. See OpenStax on [cytoplasm and organelles](https://openstax.org/books/anatomy-and-physiology-2e/pages/3-2-the-cytoplasm-and-cellular-organelles) and [the nucleus](https://openstax.org/books/anatomy-and-physiology-2e/pages/3-3-the-nucleus-and-dna-replication). Optional reference slides remain separate.

The chest uses a display fit of the shared BodyParts3D template with different lateral, superior and anterior adjustments for the two assemblies. Its alignment with the sternum, spine and moving organs is approximate. Contact and overlap may remain. Shoulder and foot fat coverage extends the illustrative skin inset. No separate fat pads or measured boundaries are implied.

## Geometry metrics

Triangle areas are summed on unanimated full detail meshes. Volume uses the absolute signed tetrahedral sum only when each directed edge appears once with one reverse edge and no self-edge. This checks orientation and closure but cannot exclude intersections, nested components or inaccurate segmentation. Of the reference surfaces, 399 female and 394 male meshes passed the edge test. No aggregation across overlapping organ parts is attempted. Ruler distances use the current rendered geometry, which may be simplified or animated.

The motion presets use 72 cardiac and 15 respiratory cycles per simulated minute. The amplitudes and waveforms are teaching choices. Phase, flow, pressure and gas exchange have no clinical calibration.

## Regional studies

Regional summaries draw on OpenStax Anatomy and Physiology 2e, sections 7.2, 7.4, 8.3, 8.4, 11.6 and 20.5. Each summary links to its chapter. A regional function does not describe every selected component.

The lower limb overlays use approximate registration. Gaps, skin penetration and intersections can occur. Vascular and nerve coverage is incomplete. Neither sex differences nor joint mechanics can be inferred from these overlays. Pigmentation, fiber patterns and contact shadows are visual aids. They do not encode pathology or measured tissue properties.

## Tissue studies and bowel navigation in 0.6

The new illustrations use examples of [cortical neurons](https://www.histologyguide.com/slideview/MHS-284-brain/06-slide-1.html?page=2), [white adipose tissue](https://www.histologyguide.com/slideview/MHS-213-lymph-nodes/03-slide-1.html?x=38917&y=20676&z=4), [jejunal villi](https://www.histologyguide.com/slideview/MHS-219-jejunum/14-slide-1.html) and [pancreatic acini](https://histologyguide.com/slideview/MH-132-pancreas/12-slide-1.html). A cortical example can be opened from other brain sites. The neuron drawing represents a general cell type. Cell numbers, distribution and branching patterns are illustrative.

Other references include [respiratory epithelium](https://www.histologyguide.com/slideview/MHS-222-trachea/02-slide-1.html), [urothelium](https://www.histologyguide.com/slideview/MHS-214-bladder/02-slide-1.html), [vascular lining](https://histologyguide.com/slideview/MHS-261-common-bile-duct/02-quiz-1.html) and [smooth muscle morphology](https://www.histologyguide.com/slideview/MH-053-smooth-muscle/04-slide-1.html). Some teaching references use animal specimens. The shared fibroblast study illustrates connective tissue only. It cannot identify an organ or establish the cell type under the pointer.

The digestive tour uses estimated centerlines from selected duodenal, jejunal, ileal and colonic segments. Illustrative waypoints extend the route through the upper tract, ileocecal junction, rectum and anal canal. The [OpenStax small and large intestine chapter](https://openstax.org/books/anatomy-and-physiology-2e/pages/23-5-the-small-and-large-intestines) describes the bowel sequence and regional features. The camera follows a partly straightened route so distant loops do not cross the view. Oral landmarks, wall folds, caliber, illumination and patent junctions are synthetic. The route is independent of the exterior surfaces. Position percentages cannot be used to measure clinical length.

The subcutaneous model is an inset surface, with no segmented fat volume, measured thickness or body composition estimate.

## External surfaces and microscopic studies in 0.4

Skin masks are sampled at 3 mm. They clip visible fragments and picks in the combined translucent view. They cannot repair an underlying registration error. Section planes and isolated layers can reveal intersections. Hair density, color, distribution, skin pigmentation and face accents are illustrative choices. A thick skin slide and a separate [hair follicle diagram](https://pubmed.ncbi.nlm.nih.gov/1880235/) illustrate different body sites. The latter shows an anagen follicle. The model does not simulate follicle growth.

The lower limb paths illustrate a subset of the [nerves supplying the distal limb](https://www.ncbi.nlm.nih.gov/books/NBK546698/). Their radii and branch points are approximate. The [Schwann cell study](https://www.ncbi.nlm.nih.gov/books/NBK544316/) shows myelinated peripheral axon segments. A generic neuron diagram is used for non-cerebellar brain selections. The whole-brain study offers a cerebellar slide as one regional example.

Cell illustrations highlight selected structures, including the [proximal tubule brush border](https://histologyguide.com/EM-view/EM-364-renal-corpuscle/16-photo-1.html), [type II pneumocytes](https://www.ncbi.nlm.nih.gov/books/NBK557542/) and [spermatogonia](https://www.histologyguide.com/slideview/MH-178a-testis/19-slide-1.html). No slide or cell is registered to a picked point. Zoom thresholds are interface choices.

The [epicardial fat distribution](https://pmc.ncbi.nlm.nih.gov/articles/PMC13691726/) motivates warm accents near coronary surfaces. Their extent is procedural and carries no quantitative or diagnostic meaning.

## Exterior rendering and pelvic anatomy

The [rectum](https://my.clevelandclinic.org/health/body/24785-rectum-function) is internal. The anus is the external opening at the end of the anal canal. The [vaginal opening](https://my.clevelandclinic.org/health/body/22469-vagina) lies in the vulva and is distinct from the urethral opening. The [penile study](https://my.clevelandclinic.org/health/body/penis) displays erectile tissues and selected vessels. The skin markings are approximate visual landmarks. No continuous luminal reconstruction or pelvic floor simulation is provided.

The exterior preset is an artistic variation. It does not model sex-specific norms or body fat percentages. Hair regions, opening locations, nail shapes and crease directions are illustrative. Eye markings on the closed source skin do not simulate eyelid movement. Turn off Styled contour to restore reference shape before measuring. Ruler readings use rendered mesh positions, while reported surface metrics remain the original values.

## Upper gastrointestinal tract

The [OpenStax stomach chapter](https://openstax.org/books/anatomy-and-physiology/pages/23-4-the-stomach) describes the anatomical connections and secretory roles. The [Columbia stomach histology guide](https://histologylab.ctl.columbia.edu/lab16/stomach/) describes gland cells. The models illustrate parietal cell canaliculi, chief cell granules and esophageal squamous epithelium. They share generic intracellular geometry. The tissue view is schematic and has no microscopic registration.

At rest, the nearest stomach vertices to the approximate proximal duodenal reference points are 2.7 mm away in the female assembly and 0.8 mm in the male assembly. Tests also check for a stomach vertex within 1 mm of the distal esophageal surface and a transverse esophageal center within 5 mm of the designated hiatus center. These are internal placement checks on selected landmarks. The source surfaces can intersect or leave gaps. The continuous tour has a separate illustrative motion model.

## Swallowing and digestive motility in 0.14

The [NCBI Bookshelf overview of swallowing](https://www.ncbi.nlm.nih.gov/books/NBK554405/) describes the oral, pharyngeal and esophageal phases. The [NIDDK digestive system overview](https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works) describes regional mixing and propulsion. These references guide the sequence of events.

**Swallow** raises the tongue and soft palate, moves a representative food bolus through the pharynx and esophagus and ends at gastric entry. A local narrowing trails the bolus and the wall expands ahead of it. **Peristalsis** runs a separate repeating demonstration of distal gastric, small intestinal and colonic waves. Each demonstration uses ten seconds of teaching time at normal playback. Speeds, amplitudes, radii, phase boundaries and surface textures are illustrative. The camera path remains open to allow inspection.

The standalone **Swallow** and **Peristalsis** modes prescribe motion directly. The exterior atlas is static with respect to these demonstrations.

## Following a meal in 0.16

The [review of gastric emptying and its regulation](https://pmc.ncbi.nlm.nih.gov/articles/PMC6615897/) describes antral grinding, retention of larger solids and transfer of smaller particles. **Follow meal** compresses oral processing, swallowing, mixing, intermittent emptying and intestinal transport into a 40-second tour. A representative golden fragment guides the camera. The other particles empty in batches. The model stops in the jejunum.

The liquid domain extends from the stomach into the jejunum. Each longitudinal station contains five lateral columns and four vertical layers. Each voxel has a liquid amount and exchanges fluid across its six faces. A fill-dependent pressure proxy, prescribed pumping, lateral forcing, downward bias and damping drive the three velocity components. An upwind scheme transfers equal and opposite amounts across a shared face. At the model step of 1/60 tour second, the velocity cap keeps total outgoing flux below the donor amount. The two ends are sealed. A one-way pyloric gate restricts downstream flux. The displayed percentage measures the fraction of original gastric liquid remaining upstream.

The camera shows a surface reconstructed from weighted column fill with decorative ripples. Optional arrows sample velocities at two depths and three lateral positions per station. Their colors encode the sign of axial velocity. Coordinates are relative to the partially straightened channel. The grid uses approximate regional capacity and normalized cross sections. It does not resolve the individual folds or impose an incompressibility constraint. The display has no clinical velocity or pressure units.

### Nutrient conversion and uptake

The [OpenStax overview of chemical digestion and absorption](https://openstax.org/books/anatomy-and-physiology-2e/pages/23-7-chemical-digestion-and-absorption-a-closer-look) informs the pathways. Salivary amylase begins starch digestion. Gastric pepsin produces peptides. The intestinal stage groups pancreatic and brush-border reactions. Glucose and amino acid equivalents follow a portal route. Long-chain fat passes through a partial glyceride pool and lipase products before uptake and packaging into chylomicrons for lymphatic transport. The route label describes the subsequent pathway. The simulation stops counting transfers at uptake.

The model assigns each fragment an equal share of each nutrient. Percentages describe the whole meal for one nutrient at a time. The mouth and stomach use scripted entry times. Each fragment starts intestinal processing at the beginning of the descending duodenum, a simplified proxy for exposure to pancreatic juice and bile. Gastric lipase contributes before pyloric passage. The tracked fragment determines the explanatory text and related reference specimen. The pancreatic field illustrates the source of digestive enzymes, separate from the duodenal lining.

**Clock and gastric emptying.** The mixed plate tour maps 15 seconds of oral handling and seven seconds of swallowing onto the first 8.6 tour seconds. The 200 g reference study ends at 270 minutes. Real time at 1× advances one physiological second per second. The specific oral duration, transit through individual small bowel segments and endpoint are scenario choices. The [reference solid meal study](https://pmc.ncbi.nlm.nih.gov/articles/PMC11972169/) reports earlier median retention values of 69%, 24% and 1.2% at 60, 120 and 240 minutes. We interpolate the inverse emptied fraction, group crossings into pulses and count at the pyloric entrance. The overlay counts at the downstream end of the pylorus. The liquid grid and visible contractions run on the tour coordinate. They are schematic and do not reproduce physiological wave frequencies.

**Chemical environment.** [Human upper GI pH measurements](https://pubmed.ncbi.nlm.nih.gov/2395805/) inform the peak of 6.7 and return toward fasting acidity within two hours. The intermediate points and activity curves are estimates. [Salivary amylase experiments](https://pubmed.ncbi.nlm.nih.gov/3652896/) motivate the sharp loss of activity between pH 3.8 and 3.3. The shared [pancreatic secretion profile](https://www.gutcancer.org.nz/site_files/38992/upload_files/squarespacedoc1.pdf#page=10) peaks at 30–60 minutes. Its amplitude is relative to the modeled peak. No flux means the model has no conversion for this step, even if secretion continues. The diagram highlights pathways associated with current reactions, including salivary enzyme already swallowed. GB denotes gallbladder. See [salivary ducts](https://www.ncbi.nlm.nih.gov/sites/books/NBK551688/) and [pancreatic activation and biliary anatomy](https://openstax.org/books/anatomy-and-physiology/pages/23-6-accessory-organs-in-digestion-the-liver-pancreas-and-gallbladder). The diagram shows common routes and omits anatomical variants.

**Food and portion scenarios.** [Limited meal scintigraphy](https://pubmed.ncbi.nlm.nih.gov/39971826/) supports faster fractional emptying for smaller portions. [Keller and Layer](https://gut.bmj.com/content/gutjnl/54/suppl_6/1.full.pdf) describe meal-dependent pancreatic output, including a leveling of the peak response and a longer duration with increasing energy. The relationships below implement those trends as assumptions. They are not fitted patient data.

The presets in `src/food.js` are simplified solid meals. Only starch, protein and long-chain fat contribute to modeled energy, using 4, 4 and 9 kcal/g respectively. Names suggest composition. The presets do not reproduce measured recipes, food texture, processing, fiber or free sugars. The 200 g reference contains 40 g starch, 16 g protein and 4 g fat. Let E denote modeled kcal and F the fraction of energy from fat. Post-swallow time scales by (0.43 + 0.57 × (E/260)^0.74) × (1 + 0.24 × (F − 36/260)). The displayed midpoint uses the first batch that reaches at least 50% through the pyloric entrance. Discrete particles cross in batches. A changed portion recomputes elapsed time at the same tour position, including the intestinal segment. The 56 trajectories represent fractions of the portion. Food geometry and liquid volume remain illustrative.

The pancreatic peak multiplier is (1 − exp(−E/175)) / (1 − exp(−260/175)) × (1 + 0.22 × (F − 36/260)). The late response stretches with residence time. Gastric output scales with the square root of that multiplier. Salivary output scales with portion mass to the power 0.45 relative to 200 g. These phenomenological gains do not distinguish hormonal pathways. The modeled secretory pools share first-order removal within each region. The cumulative quantity integrates delivery before clearance. No secretion is assigned to membrane enzymes. Two lipid steps share the same pancreatic lipase pool.

The sandwich presets use 255 kcal and 5.1 kcal from fat for the full portion. Both values scale with the portion. Their secretion estimates use these values and their clocks use the study anchors. The portion response remains an assumption.

**Effective enzyme kinetics.** For reactions using the generic capacity model, saturation is S / (Km + S) at substrate equivalent concentration S. Effective turnover, available site moles, activity and equivalent molar mass determine the maximum mass rate. During each interval the model holds this capacity and volume fixed while substrate declines. With starting mass M, half-saturation mass K and maximum mass rate times interval D, the [integrated Michaelis–Menten equation](https://educons.edu.rs/wp-content/uploads/2020/05/2018-ENZYMES-Catalysis-Kinetics-And-Mechanisms.pdf#page=210) gives M f − K ln(1 − f) = D for the converted fraction f. The solver uses the logarithm of the initial-to-remaining mass ratio to keep small transfers accurate. All tracers in a compartment share its capacity. The two pancreatic lipid reactions compete in proportion to their substrate pools. Uptake retains first-order half-times of 12, 15 and 20 minutes. Food-specific phase fits and brush-border competition use their own equations.

The assumed masses of starch residues, amino acid residues and triglyceride equivalents are 162, 110 and 885 g/mol. Effective mixing volumes are 0.2 L plus 1 mL per gram of food upstream and 65% of that downstream. The concentration and nmol readings refer to model equivalents. Km, turnover, site inventories, volumes, activity and clearance factors in `src/catalysis.js` and `src/digestion.js` are illustrative. Assay values depend on substrate and conditions, as illustrated by [human salivary amylase measurements](https://doi.org/10.3109/14756366.2016.1161619). The meal model omits explicit molecular motion, lipid interfaces, most enzyme isoforms and transport saturation. Do not use these values for enzyme dosing.

Reference gastric transfer is checked against the approximate scale of [pepsin contribution](https://naspghan.org/files/documents/pdfs/training/curriculum-resources/physiology-series/Protein_Digestion_NASPGHAN.pdf#page=11) and [gastric lipolysis](https://pubmed.ncbi.nlm.nih.gov/8359655/). The latter measures acyl chains in a liquid meal. These measurements do not validate absolute modeled enzyme amounts. Differences between assemblies reflect simulated paths and have no interpretation as sex-specific absorption rates. The sequence ends while digestion is still in progress.

### Scintigraphy and assay references

[Parkman et al., Table 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC11972169/) report a within-subject study of 24 volunteers. The three egg sandwich options preserve the observed portions and use the published group means for gastric retention. T½ is a separately fitted half-emptying time. Dispersion is the reported standard deviation across individuals. The smaller portions have overlapping estimates. A quarter portion is not guaranteed to empty faster than half.

| Portion | T½ (min) | 30 min | 60 min | 120 min | 180 min | 240 min |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Full | 94.1 ± 21.3 | 90.1% | 74.5% | 30.5% | 9.5% | 2.2% |
| Half | 66.6 ± 19.3 | 85.5% | 53.0% | 14.6% | 3.3% | 1.9% |
| Quarter | 68.6 ± 28.5 | 81.0% | 52.1% | 18.3% | 4.6% | 3.2% |

The clock inverts the existing continuous emptied fraction at those retention levels and adds the midpoint of the 56-tracer sequence. The visible counts are rounded by batching. This is a fit to the same data. The scripted leading lag, end of the tour and intestinal travel are outside these measurements. The full test meal supplies 255 kcal. The simulator treats 74 kcal from jam as a separate carbohydrate proxy outside the amylase model. The remaining carbohydrate is a starch proxy. The study's 2% fiber allocation is retained as a separate energy term. Fiber and jam sugar digestion are omitted. Secretion drive and effective volume use a mixed-meal proxy at the same portion fraction.

The following counts give the number of tracers still upstream of the pylorus out of 56. Both atlas bodies use the same group data. The largest absolute difference from the fitted observations is 2.6 percentage points across 15 comparisons. This measures numerical agreement after discretization and gives no estimate of prediction error for another meal or person.

| Portion | 30 min | 60 min | 120 min | 180 min | 240 min |
| --- | ---: | ---: | ---: | ---: | ---: |
| Full | 49 | 42 | 16 | 6 | 2 |
| Half | 47 | 29 | 8 | 2 | 1 |
| Quarter | 44 | 29 | 10 | 2 | 2 |

[Carrière et al.](https://pubmed.ncbi.nlm.nih.gov/11040182/) measured purified gastric and pancreatic lipase activities of 32 and 15 µmol free fatty acids per minute per mg on solid-meal triglycerides. We use these as capacity scales, with a nominal 50 kDa mass. They are substrate-specific activities, not intrinsic kcat measurements. Integrated delivery in the default mixed scenario is normalized to the study totals of 15.2 and 202.9 mg respectively. Its gastric accessibility factor of 0.55 preserves the earlier approximate gastric contribution. Saturation constants, residence times, pH weights, emulsion properties and scaling to other meals remain assumptions.

The assay sliders evaluate single-substrate saturation over 0.0001–10 mM and multiply by the published turnover where available. Slider extremes may extrapolate beyond measured concentrations. Probe kinetics do not substitute for cleavage of food protein or starch. The following records are benchmark calculations separate from the meal clock.

- [Salivary amylase](https://www.academia.edu/14338149/Structure_function_relationships_in_human_salivary_alpha_amylase_role_of_aromatic_residues) and [pancreatic amylase](https://pmc.ncbi.nlm.nih.gov/articles/PMC2279296/) use different labeled oligosaccharides.
- [Pepsin](https://pubmed.ncbi.nlm.nih.gov/12694721/), [trypsin](https://catlog.structf.studio/ec/3.4.21.4), [chymotrypsin C](https://catlog.structf.studio/paper/26013824) and [elastases 3A and 3B](https://pmc.ncbi.nlm.nih.gov/articles/PMC5314167/) use specific peptide reporters. Temperatures and pH vary across experiments.
- [Carboxypeptidase A1](https://catlog.structf.studio/ec/3.4.17.1), [carboxypeptidase B](https://patentimages.storage.googleapis.com/c4/08/75/e065da8414f3a1/AU701916B2.pdf#page=54) and [aminopeptidase N](https://pmc.ncbi.nlm.nih.gov/articles/PMC2823418/) use terminal cleavage substrates. The recombinant carboxypeptidase B pair comes from patent reference example 11 and has lower evidentiary weight than a peer-reviewed study. The [enteropeptidase](https://pmc.ncbi.nlm.nih.gov/articles/PMC1420407/) card uses the earlier human cationic trypsinogen reference in Table 1. Whole-meal zymogen activation, colipase binding and intracellular peptide processing are not individually calibrated.

### Brush-border catalysis

The terminal starch step uses the recombinant human N-terminal domain measurements of [Sim et al., 2010, Table 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC2878540/#T2), also indexed in [CatLog](https://catlog.structf.studio/paper/20356844). The assay conditions were pH 6.5 and 37 °C. The constants come from separate substrate assays.

| Domain | Substrate | Km (mM) | kcat (s⁻¹) |
| --- | --- | ---: | ---: |
| ntMGAM | Maltose | 4.3 | 111 |
| ntMGAM | Isomaltose | 227 | 13 |
| ntSI | Maltose | 7.1 | 137 |
| ntSI | Isomaltose | 11.1 | 97 |

The simulation approximates short carbohydrates with 95% linear and 5% branch-derived disaccharide equivalents by dry starch mass. It tracks both fractions separately on every tracer. Each substrate weight is its compartment concentration divided by its Km for that domain. The modeled rate is proportional to that weight divided by one plus the sum of both weights. Each domain has 725 nmol of modeled sites. The competition rule, pool sizes and split are assumptions. No other catalytic domains are resolved. Protein and fat pathways continue to use illustrative parameters.

The displayed rates are mg of dry starch equivalent per physiological minute. Each disaccharide equivalent represents two glucose residues (324 g/mol on this basis). The model excludes added water mass. At each step both rates for a substrate share the same depletion correction. Their sum over both substrates equals the transfer to the glucose pool before uptake. These estimates cannot establish an individual's enzyme activity.

The structural viewer shows a separate experimental specimen. Gold marks crystallographic inhibitors, which have no effect on simulated food conversion. The Cα trace omits side chains and the viewer does not predict binding or reaction trajectories.

### Molecular dynamics playback

**Play MD** presents a precomputed 1 ps segment following minimization. Each run includes a complete isolated N-terminal protein chain with hydrogens. PDBFixer reconstructed missing atoms and an internal glutamine in 2QMJ. The simulations use Amber ff14SB protein parameters, pH 6.5 protonation assignment, a 310 K Langevin middle integrator with friction 2/ps, 1 fs steps, constrained covalent bonds involving hydrogen and a 1 nm nonperiodic cutoff. Cα positions have harmonic restraints with stiffness 1000 kJ/mol/nm². Both systems omit solvent molecules, crystallographic inhibitors, glycans and other heterogens.

The viewer retains 101 snapshots at 10 fs intervals for whole residues with a heavy atom within 3.6 Å of an original inhibitor atom. It displays 242 atoms from the 13,534-atom 2QMJ system and 160 from the 13,749-atom 3LPP system. Coordinates are rounded to 0.01 Å. The RMS value is an unaligned displacement from the first minimized frame over displayed atoms. The independent slider does not integrate new trajectories. The short restrained segments depict initial thermal motion only. They do not establish equilibrium, ligand affinity, catalytic rates or chemical bond changes.

### Meal tracers

The 56 fragments are visual tracers with prescribed size reduction, mixing and drift influenced by simulated flow. Only sufficiently reduced tracers can exit through an open gate. Their count measures simulated passage, not digested mass. The transport model omits secretion volumes, pressure calibration, validated tissue and fluid coupling and individual transit prediction. Timing, fractional liquid retention and gate motion are teaching parameters.

## Breathing motion

The model illustrates the pump-handle and bucket-handle components described in [Anatomy, Thorax, Wall Movements](https://www.ncbi.nlm.nih.gov/books/NBK526023/). Both assemblies use the same illustrative four-second cycle with 1.6 seconds of inspiration and 2.4 seconds of expiration. The field is fitted to the approximate lung bounds in each assembly. Anterior and lateral chest displacement accompanies inferior expansion at the lung bases. The slider reports animation phase. Timing and displacement are teaching choices, with no patient-specific calibration. The model does not solve joint mechanics, tissue contact, pressure or airflow. Reference surface measurements remain unchanged.

The diaphragm is an illustrative surface shaped using lung bases and superior liver and spleen samples from the two overview meshes. Its asymmetric domes and central descent follow [Anatomy, Thorax: Diaphragm](https://www.ncbi.nlm.nih.gov/books/NBK519558/). When the diaphragm is visible, a 2 mm sampling grid applies up to 22 mm of local clearance to the displayed lung bases to reduce overlap. Hiding the diaphragm removes this fit. Source meshes and reference metrics stay unchanged. A shared peripheral motion field blends the lung bases and diaphragm toward the rib motion. The 14 mm central excursion is an animation parameter. The color boundary approximates the central tendon. The caval opening and esophageal hiatus are holes in the mesh. A posterior arch between paired crura accommodates the aorta. The three levels shown in the inspector are typical landmarks. The assembly uses approximate passage centers based on the atlas vessel surfaces and a fitted BodyParts3D esophagus. It omits minor apertures, individual nerve branches and exact muscle insertions. The right and left crura taper toward lumbar landmarks.

The abdominal animation uses a reversible vertical and anterior displacement field driven by the breath slider. Motion diminishes toward the pelvis. Renal, pancreatic and other visceral weights are illustrative. The general approach reflects [MRI observations of upper abdominal motion](https://pubmed.ncbi.nlm.nih.gov/12885454/) and [measurements during free breathing](https://pubmed.ncbi.nlm.nih.gov/33104294/). The coefficients are design choices. The model does not estimate individual excursion, ventilation or pressure. The supplemental stomach follows the abdominal displacement field. Gaps or overlaps can remain between independently sampled surfaces, particularly near vessels and attachments.

## Food-specific kinetics and bond scans

### Meal transport

A fitted phase removes a fraction 1 − exp(−k Δt) from the available pool during each interval in minutes. Its apparent rate replaces the generic capacity term for that phase. Displayed enzyme secretion remains an independent estimate. A constant fractional rate scales the mass flux with available substrate. It cannot predict changes caused by enzyme depletion, individual secretion, pH or food preparation. Other phases retain the prior model. Differences in preparation, digest medium, time or assay readout limit transfer to humans.

| Scenario | Observation and model use |
| --- | --- |
| Pasta and sandwich (15 s option) | [Chewing study, Table 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC2996734/) reports starch affected immediately after chewing, 15% for pasta and 13% for white bread. The oral phase uses k = −ln(1 − fraction)/0.25. The 15 s duration and bread proxy for sandwich carbohydrate are assumptions. Salivary activity after swallowing reverts to the earlier model. |
| Pasta | [Boiled dry pasta, small particles](https://doi.org/10.1039/D0FO00849D) supplies k = 0.029/min and a limiting extent of 44.6% for porcine pancreatic amylase. Oil, particle dispersion and human enzyme differences are unresolved. |
| Rice | [Cooked rice, Table 3](https://pmc.ncbi.nlm.nih.gov/articles/PMC12469993/) supplies k = 0.082/min and a limiting extent of 87.5% in the fresh control with pancreatic amylase and amyloglucosidase. This combined endpoint approximates access to starch. It cannot isolate either enzyme. |
| Salmon | [Salmon protein extracts, Table 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC4159840/) report intact myofibrillar fractions of 0.4103 after 120 min in human gastric juice and 0.0982 after 60 more minutes in duodenal juice. Single-endpoint first-order fits give −ln(0.4103)/120 and −ln(0.0982/0.4103)/60 per minute. The meal approximates all fillet protein by this extract. The rates describe the combined juices. |

At intestinal entry each tracer reserves the inaccessible fraction of its remaining starch. The in vitro plateau applies to incoming starch and does not establish permanent resistance to digestion. The model continues to route accessible material through short carbohydrates and brush-border conversion. Actual assay products and glucose equivalents can differ. The fitted constants can extrapolate beyond the observation window. No independent population validation has been performed.

### Bond hydrolysis experiments

[Chicken breast digestion](https://pmc.ncbi.nlm.nih.gov/articles/PMC13185868/) used pepsin followed by trypsin with α-chymotrypsin. Each phase lasted 60 min. Gastric and cumulative percentages were 1.48 and 49.73 for stewed meat, 1.00 and 42.24 for barbecued meat, and 0.50 and 39.54 for deep-fried meat. Each phase uses a first-order survival fit to the remaining peptide bonds. We cap each exposure at 60 min per tracer and average across tracers. Applying the second phase to a partially digested tracer assumes the same fractional rate. Cooking comparisons share transit times. Degree of hydrolysis measures bonds cleaved, so these curves stay separate from the protein mass pools.

[Human trypsin-2, equation 2 and Figure 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC5920921/) used 1% protein, enzyme to substrate mass ratio 1:100, pH 8 and 37 °C. The independent assay reports DH = Lkt/(1+kt) and its derivative 60Lk/(1+kt)² in percentage points per minute with t in seconds. For α-lactalbumin, k = 0.0011/s and L = 6.8%. For β-casein, k = 0.0064/s and L = 5.3%. Neither isolated substrate represents a complete milk meal.

Matched whole-food rate measurements remain unavailable in this release for the individual pancreatic proteases, brush-border peptide processing and the separate contributions of each amylase or lipase across recipes. Enteropeptidase acts on trypsinogen. Assigning it a direct dietary protein conversion would misrepresent activation. Synthetic-substrate assays remain independent.

### Constrained bond scans

Run `python tools/reactions.py` with xTB 6.8.0 on PATH, Python 3.13, RDKit 2026.09.3 and NumPy. The generator writes `src/reactions.json`. RDKit embeds a neutral substrate with explicit hydrogens and seed 731. Each scan starts with one water molecule. [GFN2-xTB](https://doi.org/10.1021/acs.jctc.8b01176) with implicit ALPB water relaxes each structure using four [distance restraints](https://xtb-docs.readthedocs.io/en/latest/xcontrol.html) and the previous geometry. A separate electronic calculation at each geometry gives Wiberg bond orders. The export retains entries above 0.04 from the sparse xTB bond list. Missing entries are unknown. They appear as gaps in the graph and dashes in the table. The renderer suppresses lines below 0.08. The horizontal axis spans 25 constrained geometries. The vertical axis gives the two heavy-atom bond orders. Atom numbers remain fixed across frames.

- Dimethoxymethane models an acetal linkage. The scan ends at a hemiacetal and methanol.
- N-methylacetamide models an amide linkage. The neutral products are acetic acid and methylamine.
- Methyl acetate models an ester linkage. The neutral products are acetic acid and methanol.

The scans impose cleavage, nucleophilic approach and proton transfer. They illustrate changes in electronic bonding on a prescribed path. They do not locate a transition state, establish a catalytic mechanism, simulate an enzyme-bound substrate, or measure a reaction time or barrier. Playback speed is arbitrary. The OpenMM pocket trajectories remain independent. Tests check atom counts, finite coordinates, endpoint connectivity, fitted endpoints and rewinding.

## Crystal contacts and pasta preparation

**Binding site** reads observed heavy atoms from [2QMJ](https://doi.org/10.2210/pdb2QMJ/pdb) chain A with acarbose and [3LPP](https://doi.org/10.2210/pdb3LPP/pdb) chain B with kotalanol. Run `python tools/contacts.py` to rebuild the contact shells. The extractor accepts blank and A alternate locations. Each complete displayed residue has at least one deposited atom within 3.5 Å of an inhibitor atom. Only deposited atoms are retained. The view includes 11 and 9 protein residues respectively, plus six nearby water oxygens per structure. The selector lists the shortest heavy-atom separation per residue or water in the deposited coordinates. It does not include symmetry mates. Sticks infer local connectivity from proximity. Distance alone does not establish a hydrogen bond, binding energy or catalytic role. Ordered water positions are distinct from simulation solvent.

The [pasta digestion experiment](https://doi.org/10.1039/D0FO00849D) reports porcine pancreatic amylase fits for small particles. Values below apply to the fraction of incoming intestinal starch. Refrigeration lasted 24 hours. Reheating used a microwave after refrigeration.

| Preparation | k (per minute) | Limiting extent (%) |
| --- | ---: | ---: |
| Dry, boiled | 0.029 | 44.6 |
| Dry, refrigerated | 0.031 | 40.8 |
| Dry, reheated | 0.022 | 44.4 |
| Fresh, boiled | 0.034 | 57.9 |
| Fresh, refrigerated | 0.027 | 39.1 |
| Fresh, reheated | 0.021 | 42.2 |

The scenarios use group point estimates. The paper found no significant treatment or pasta-type effect on the rate constant. The modeled contrast also depends on the limiting extent. The atlas holds portion, recipe, transit and oral processing fixed to isolate this comparison. Oil and individual differences were not calibrated. These are experimental scenarios and do not predict an individual's glycemic response.

## Inspection and calibration in 0.24

### Surface correspondence and cross sections

Register searches combine terms with AND. The words male and female match the exact body column. Correspondences remain unreviewed. Surface differences subtract female from male reference values when each side has a single candidate. Both sets may contain the same template. No population inference or uncertainty estimate is supported.

Fit to selection maps a slider fraction to the selected bounding box on each side. The offset in mm is relative to each atlas origin. Equal fractions need not identify homologous planes. The fill tool follows visible surfaces in the selected structure or group during playback and manual scrubbing. Bounds stay fixed until the selection, displacement or axis changes. For every intersected triangle it interpolates a pair of points on the cut plane after mesh morphs and world transforms. It joins endpoints on a 1 nm numerical grid for matching endpoints only (this does not imply nanometer image resolution), rejects branching, crossing, coincident or open contours and alternates fill by nesting depth. It checks triangulated area against the signed sum of loop areas. A 5 µm rendering offset keeps the cap inside the clipping plane. This construction cannot validate self-intersections, registration, mesh accuracy or shader-only displacement. The printed area describes the loaded mesh, which can change after a detail upgrade. The fill has no anatomical thickness. Face shading and hatching indicate a cut. They do not represent histology. The M − F display subtracts the two areas without statistical inference.

### Human lipase experiment

[Figure 3 and accompanying text](https://www.gastrojournal.org/article/S0016508500984427/pdf#page=5) describe an in vitro pancreatic phase starting at minute 30. With digestive juices, mean pancreatic lipase activity over the next 15 min was 9.7 for solid and 17.3 for liquid in µmol FFA/min/mg HPL. The solid rate stayed near 12 over the first ten minutes. The liquid values were 47 and 1 in the first two five-minute intervals. We reconstruct the third bin as three times the mean minus the two earlier rates. The implied 5.1 and 3.9 depend on rounding. Integrating those bins gives free fatty acid release per mg HPL. Holding the initial rate fixed gives a separate comparison. The panel stops at minute 45.

[Reported 90 min outcomes](https://www.gastrojournal.org/article/S0016508500984427/pdf#page=6) include both phases and measure the fraction of acyl chains hydrolyzed. These are separate observations. Neither the 15 min integral nor the viewer's lumped mass fractions determine that endpoint. The [audit CSV](lipolysis.csv) is generated by `node tools/calibration.mjs`. The two additional menu choices transfer the published 15 min mean as a constant capacity parameter for the viewer. They do not reproduce the assay timetable or establish kinetics for individual recipes.

[Carrière et al.](https://pubmed.ncbi.nlm.nih.gov/11040182/) reported specific activities in µmol free fatty acid per minute per mg on two experimental meals. Gastric and pancreatic values are respectively 32 and 15 for purified enzymes on solid meal triglycerides, 33 and 12 for digestive juices on solid, 34 and 43 for purified enzymes on liquid and 32 and 47 for digestive juices on liquid. Integrated output targets in mg are 15.2 ± 5.1 and 202.9 ± 96.1 for solid, 21.6 ± 14.5 and 253.5 ± 95.5 for liquid. The assay switch applies these to the existing capacity and secretion model. It keeps the current meal clock, composition and transit, so choosing the liquid calibration does not create a liquid meal. Only the baseline mixed scenario is normalized to these totals. Transfer to individual foods, dose scaling and the two lipid stages remain approximations.

Run `node tools/calibration.mjs` to produce [the evidence table](calibration.csv). Its 13 scenarios include six preparations of pasta and three sandwich portions. Its 16 rows per scenario include individual enzyme assays, catalytic domains and a separate trypsin-2 comparator. A shared phase constant is repeated for relevant enzymes to explain the phase model. Never add those repeated rates. The table distinguishes activation, absent substrates, proxy activities, endpoint fits and missing evidence. A missing fit describes this release's coverage.

### Catalytic pairs and α-maltose

The [M-CSA mechanism](https://www.ebi.ac.uk/thornton-srv/m-csa/entry/976/) identifies Asp443 as nucleophile and Asp542 as acid/base in human ntMGAM. The corresponding ntSI residues are Asp472 and Asp571 in the [ntSI complex study](https://pmc.ncbi.nlm.nih.gov/articles/PMC2878540/). The geometry anchors come from chains A of 2QMJ and B of 3LPP. Their crystallographic inhibitors and waters are removed. The model retains two acetate-like side chains, fixing the β and γ carbon coordinates of each. The starting pair consists of one carboxylate and one carboxylic acid. Overall charge is −1.

The [α-maltose structure](https://www.ebi.ac.uk/chebi/CHEBI:18167) is embedded with explicit hydrogens, seed 731 and MMFF relaxation. Version 0.25 ranks rigid orientations against capped groups and nearby dry protein atoms. A least-squares refinement varies translation, rotation and two glycosidic torsions. The objective penalizes close contacts, departure from the initial attack angle and deviations from donor and acceptor distance targets. Selected sugar carbons remain fixed during the seed scans. Version 0.26 relaxes these positions during a second optimization against a frozen contact shell. Step 1 models departure of glucose and a glucosyl–aspartate intermediate. Step 2 removes the leaving glucose and inserts water near the former glycosidic oxygen. These separate systems contain 60 and 39 atoms. The exchanged oxygen position is a starting guess. There is no continuous molecular trajectory across the exchange.

Generate seed frames from the contact shells using `python -B tools/maltose.py` with the xTB setup above and SciPy. Each scan has 25 relaxed GFN2-xTB geometries with ALPB water. Four distance targets guide the heavy-atom exchange and proton transfer. The leaving oxygen, anomeric carbon and incoming oxygen have a 155° angle restraint. In an exploratory distance-only scan, the ntSI cluster changed connectivity without stereochemical inversion. This motivated the angular constraint. Signed volumes at C1 test inversion in each step and retention overall. These are internal consistency checks on a prescribed mechanism. The quantum calculation omits the protein environment beyond two side chains, thermal sampling and experimental substrate coordinates. Neither activation barriers nor reaction rates are inferred from the scans.

## Cardiac terminology and surface selection

Nine cardiac surfaces have Latin terms from [FIPAT, Terminologia Anatomica, second edition, part 4](https://static1.squarespace.com/static/669598fd52f64700fa511b29/t/682391ece2763f3c1aeb4ab7/1747161581610/FIPAT-TA2-Part-4.pdf). The inventory and global search include them alongside source identifiers. Linked selection and navigation use reciprocal singleton candidates from the register. Explicit mesh keys must also agree if present. Unmatched or ambiguous surfaces have no mesh-level counterpart. Landmark navigation is approximate.

When a structure moves, a parent transform holds its world-axis offset. Local motion, original geometry and reference areas remain intact. Displacement bypasses the envelope mask only on moved meshes. Translations are for inspection and may intersect neighbors.

### Interaction sample

On 2026-12-18 the comparison drag test ran in headless Edge at 1440 × 900 on Windows with an AMD Ryzen 7 5700X and an installed NVIDIA GeForce RTX 3060. After four warm-up samples it retained 20 requestAnimationFrame intervals per mode. Median and p95 were 17.4 and 20.8 ms in the atlas and 12.3 and 14.6 ms in the exterior. The test permits SwiftShader and did not record the active graphics backend. This short run excludes initial loading and cannot establish general hardware performance or speedup.

## Pocket geometry checks

For each of 100 frames, align the fixed nucleophile CB to its deposited position and compare non-hydrogen atoms of the sugar, leaving group and attacking water with the dry [2QMJ](https://www.rcsb.org/structure/2QMJ) or [3LPP](https://www.rcsb.org/structure/3LPP) shell. Exclude both modeled Asp residues and the crystallographic inhibitor. The inspector marks the closest pair and warns below 2.5 Å. This uniform screening threshold is an implementation choice. It cannot establish steric compatibility.

| Model and stage | Minimum separation (Å) | Frames below 2 Å out of 25 |
| --- | ---: | ---: |
| ntMGAM intermediate | 2.583 | 0 |
| ntMGAM water attack | 2.721 | 0 |
| ntSI intermediate | 2.630 | 0 |
| ntSI water attack | 2.663 | 0 |

### Frozen-shell refinement in 0.26

Each saved geometry comes from a separate L-BFGS-B optimization. The quantum region uses GFN2-xTB, charge −1 and ALPB water. The two Asp CB and CG pairs remain fixed. The external potential adds harmonic terms with the following spring constants in Hartree/Å² for distances and Hartree/rad² for angles.

- Four exchange distances use 2.8 with the same linear targets as the seed scan. The attack angle uses 1.5 at 155 degrees.
- Non-exchanging sugar atoms use 0.012 relative to their seed positions. The catalytic fragments have no positional tether beyond the anchors.
- Reactant atoms experience one-sided repulsion of 0.22 against heavy atoms of the non-catalytic dry shell within 2.85 Å for heavy atoms and 1.95 Å for hydrogen. The displayed shell shows these fixed reference positions and approximate within-residue connections.

These are modeling choices. The surrounding residues do not relax, exchange charge or participate in the quantum calculation. Separate minima can jump between conformations. The two steps still use different atom sets.

From the project root, run `python tools/maltose.py` and then `python tools/refine_pocket.py release/seed-sites.json release/refined` with xTB on PATH. The second script writes a candidate activeSites.json into the output directory. After copying it to src, run `python tools/check_refinement.py`, `node tools/pocket-audit.mjs` and the active-site tests. The [frame report](pocket-audit.csv) includes the largest absolute free-coordinate gradient component before coordinate rounding. All 100 frames were below 0.002 Hartree/Å. At each stage midpoint a finite-difference test checked every external term together and a separate random direction checked the xTB gradient. Maximum absolute discrepancies were below 2e−10 and 2e−6 Hartree/Å respectively.

The v0.25 baseline had 75 frames with contacts below 2.5 Å. The current scans have zero. At a Wiberg threshold of 0.5 no bonds outside the four prescribed exchanges changed connectivity within a stage. The contact threshold is a diagnostic on selected atom pairs and cannot validate experimental binding, catalytic rates or free energies.

## Egg white comparator in 0.26

[Pepsin kinetics, Eq. 20 and Table 1](https://cjfs.agriculturejournals.cz/pdfs/cjf/2010/05/02.pdf) supply twelve coefficient pairs from three experimental series for heat-denatured egg white in porcine pepsin at pH 2. The comparator uses h(t) = ln(1 + abt) / b in percentage points, with t in minutes. The enzyme and protein series use 35 °C. The temperature series covers 30, 35, 40 and 45 °C. At 105 g/L protein, 0.50 g/L enzyme and 35 °C, Table 1 lists (a, b) = (72.74, 1.245) in the protein series and (84.56, 1.248) in the temperature series. Both are retained with their series labels. The paper does not resolve this difference.

### Live pepsin assay rates in 0.34.22

Open **Compare temperature fits** for an egg sandwich. The live rate is the mean of a / (1 + abt) across all tracers in percentage points per minute. Only tracers still in the stomach with less than 180 minutes of exposure contribute a nonzero slope. After exit or the exposure limit, each tracer retains its accumulated degree of hydrolysis. The active count and rate use the most recent completed simulation frame. The displayed degree is interpolated between frames.

**Use fixed exposure** compares the fits at a single time without advancing the meal. At 180 minutes the capped model has a zero right derivative by construction. This is a model boundary, not evidence of enzyme exhaustion. Values at time zero are fitted initial slopes. The temperature selection applies only to the laboratory comparison. No interpolation to a human body temperature or adjustment to human pepsin secretion is inferred.

Run `node tools/calibration.mjs` to export the [assay coefficients and predicted degrees of hydrolysis](egg-assays.csv). Each of the 56 tracers accumulates time in the stomach. The model averages h over the tracer exposures, each capped at 180 min. The study condition is selectable independently of the three sandwich portion clocks. This accounts for differing residence times. It does not measure the meal's enzyme concentration or the digestion of intact cooked sandwich protein. The assay is separate from the protein mass balance. All three entries in the coverage table use this single comparator.

## Food measurements in 0.25

The [oral breakdown study, Table 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC2996734/) reports percentages of starch converted to glucose or dextrins in bread, pasta, chickpeas, wheat and potato at chewing and after standing for 5, 10 and 15 minutes. The viewer linearly interpolates rounded observations and shows the signed change in percentage points per minute. Some series decline. These measurements cannot support irreversible rate fitting over the entire interval. The legacy chewing option uses only the initial bread and pasta endpoints with an assumed 15 seconds of chewing.

For rice, [Table 1 and Equations 4–6](https://pmc.ncbi.nlm.nih.gov/articles/PMC7054582/) define the rapidly digestible fraction as the starch hydrolyzed at two minutes. The cooked ground Carolino white rice mean was 3.82% with a standard deviation of 0.32 percentage points at 75 U/mL [human salivary α-amylase](https://b2b.sigmaaldrich.com/US/en/product/sigma/a1031). The proxy uses k = −ln(1 − 0.0382) / 2 per minute. A 15-second mouth phase gives about 0.486% conversion. This extrapolates a single in vitro endpoint to the rice recipe. It cannot identify enzyme saturation, individual chewing behavior or another cultivar's response.

For the three sandwich portions, [the test meal](https://pmc.ncbi.nlm.nih.gov/articles/PMC11972169/) contains white bread and jam. The model reserves 18.5 g of the full portion's 45.9 g carbohydrate estimate for jam using 4 kcal/g. The remaining 27.4 g is a starch proxy scaled by portion. [Butterworth et al., Table 1](https://doi.org/10.1016/j.carbpol.2011.10.048) reanalyzed white bread hydrolysis. The log-of-slope fit pairs 0.038 per minute with an asymptote of 86.8%. Both parameters apply to starch arriving in the intestinal phase. This transfers one bread assay across portions. The experiment does not establish whole-sandwich conversion or human pancreatic enzyme-specific activity. The original fit of 0.04 per minute and 77.8% illustrates uncertainty from the fitting method.

## Coupled circulation and ventilation

The [six-compartment cardiovascular equations and parameter table](https://pmc.ncbi.nlm.nih.gov/articles/PMC12105793/) and [companion pressure-unit table](https://pmc.ncbi.nlm.nih.gov/articles/PMC12145504/) inform this implementation. Both views use the same 5,000 mL adult blood volume. Ordered compartments are left ventricle, systemic arteries, systemic veins, right ventricle, pulmonary arteries and pulmonary veins. Pressure is stressed volume divided by compliance plus external pressure. The systemic arteries receive one third of the pleural term and the systemic veins receive none. Four ideal valves permit only forward flow. The two peripheral resistances allow signed flow.

At 72 beats/min, ventricular elastance rises over 33% of a beat and relaxes over another 16.5%. A prescribed [500 mL tidal excursion](https://www.ncbi.nlm.nih.gov/books/NBK482502/) over four seconds drives pleural pressure from −5 to −8 cm H₂O, converted at 0.73556 mmHg per cm H₂O. See [respiratory pressure changes](https://www.ncbi.nlm.nih.gov/books/NBK538183/). The waveform, common timing and heart surface scaling are illustrative. Airflow is the derivative of excursion. There is no feedback to breathing, gas exchange, atrial chamber, autonomic regulation or individual calibration.

Run `node tools/cardiac.mjs` for numerical checks. The midpoint solver advances at 1 ms, discards 60 s and records 20 s at 200 Hz. The largest sampled pressure difference when halving the step is 0.020 mmHg. The maximum compartment closure error is below 1e−7 mL. All six integrated transfers agree at 1,812.154 mL over the cycle. Mean output is 5.436 L/min and mean stroke volume is 75.51 mL.

| Pressure (mmHg) | Simulation | [MSD comparison](https://www.msdmanuals.com/professional/multimedia/table/normal-pressures-in-the-heart-and-great-vessels) |
| --- | ---: | ---: |
| Left ventricular peak | 116.989 | 90–140 |
| Left ventricular activation onset | 6.155–8.753 | 5–12 end diastolic |
| Right ventricular peak | 23.681 | 15–30 |
| Right ventricular activation onset | −0.379–1.114 | 0–8 end diastolic |
| Pulmonary artery peak | 23.178 | 15–30 |
| Pulmonary artery mean | 16.039 | 9–16 |

Activation onset approximates end diastole. Some right ventricular onset pressures fall below the listed range and mean pulmonary pressure slightly exceeds it. Range checks and numerical convergence do not establish clinical validity.

## Neck registration checks

The isthmus, two lobes and four parathyroids use the same continuous transformation within an assembly. The source cricoid midpoint anchors an empirical 6 mm inferior and 5 mm anterior adjustment. Horizontal convex hulls around three airway surfaces are sampled at 1 mm intervals. A smoothed radial field and a 0.78 depth multiplier bend the surfaces around the reference airway. These are visual registration choices. The female and male models do not provide independent gland specimens.

At rest, all exported vertices fall inside the 3 mm envelope mask. FCL triangle tests against the three reference airway meshes give minimum separations of approximately 1.02 mm and 1.62 mm for the female and male assemblies respectively. These distances describe the fit. They are not patient measurements or guarantees of clearance from other tissues. The [packed surface audit](neck-audit.csv) reports 126 directed comparisons. Each assembly retains six gland contacts present in the source. The isthmus contacts both lobes. Each parathyroid contacts its corresponding lobe. Contact includes intersections, and the depth of overlap remains unverified. The isthmus and two lobes have boundary edges, so their enclosed volumes are unavailable. Enlarging the thyroid is illustrative and can intersect neighboring structures. The parathyroid model uses generic endocrine geometry with illustrative granules. See [OpenStax on parathyroid function](https://openstax.org/books/anatomy-and-physiology-2e/pages/17-5-the-parathyroid-glands).

## Atomic partial charges

After refinement, run `python tools/charges.py` with xTB on PATH. Each of the 100 distributed structures is evaluated independently using GFN2-xTB, ALPB water and charge −1. The script checks the exported [partial charges](https://github.com/grimme-lab/xtb/issues/668) against the cluster total before rounding and compares retained Wiberg orders against refinement. The largest absolute order difference was below 0.00016. The pocket shell only affected the earlier geometry restraints. It contributes no electronic charges to these single points.

Red and blue indicate negative and positive modeled atomic charges with saturation at ±0.8 e. The numeric readout shows participating atom indices and changes from frame zero within each stage. The two stages contain different atoms. These population estimates are method-dependent. A scan coordinate supplies neither an elapsed time nor a measured catalytic rate.

## Pasta protein exposure

[Petitot, chapter 3](https://www.supagro.fr/theses/extranet/09-0016_PETITOT.pdf#page=115), Table 3.3 and the adjacent results supply [twelve degree-of-hydrolysis values](pasta-protein.csv). The experiment used cooked durum pasta, a prior amylase step, porcine pepsin at pH 2 and mixed pancreatin at pH 7. The endpoints refer to released amino groups relative to total hydrolysis. They do not measure absorbed protein, substrate disappearance or individual human intestinal protease rates.

The zero-intestinal-time column uses the gastric means. The remaining columns use the rounded cumulative means reported for each gastric pretreatment. Bilinear interpolation preserves each knot. Exposure stops accumulating at the last experimental time for each axis. Both stages are evaluated separately for each fragment before averaging. The cumulative result already includes the gastric contribution. Oil, refrigeration, reheating and fresh versus dry preparation have no separate protein calibration in this dataset. The comparison does not alter the nutrient balance. Rebuild the tables with `node tools/calibration.mjs`.

## Section area checks

Run `node tools/section-audit.mjs` to regenerate [the plane inventory](section-audit.csv). Input consists of the 399 female and 394 male full-detail HRA surfaces with oriented edge closure recorded by tools/metrics.py. For each axis, sample 25%, 50% and 75% of each bounding interval. The second calculation sums the signed projections of the fractions of each triangle below the plane. Since a closed surface has zero net projected area, the absolute residual estimates the area needed to close the cut. This calculation does not join points or triangulate loops. The allowed difference is the larger of 0.0000001 cm² and 0.01% of the projected estimate.

All 7,092 returned areas passed. Eight sections had no intersection. The renderer withheld 35 crossing contours and two duplicate edges. Reversing the direction of edge interpolation consistently and reducing the rounding interval restored both male optic nerve midplane cuts. Among 5,593 comparisons with different triangle counts and both areas present, absolute overview versus full-detail differences had median 0.01247 cm² and 95th percentile 0.20955 cm². This measures sensitivity to mesh simplification. It does not bound anatomical error. The audit excludes motion, supplemental meshes and surfaces lacking an oriented closure record.

## Rice gastric reference

[Bao et al., PMID 43145529](https://pubmed.ncbi.nlm.nih.gov/43145529/) report apparent gastric protein digestibility in cooked rice. The [three quantified endpoints](rice-protein.csv) are for conventional cooking and two excess-water regimes. The abstract gives no numerical EW1 endpoint and reports no significant difference between EW2 and EW3. Regimes combine several cooking changes.

For endpoint fraction D at 120 minutes, assume a unit asymptote and compute k = −ln(1 − D) / 120. The comparator averages 100 × (1 − exp(−kt)) over individual gastric residence times capped at 120 minutes. The separate control also shows a linear interpolation to the endpoint. Neither intermediate curve was measured. This experiment cannot resolve an isolated human pepsin turnover rate or the fraction of meal protein absorbed. Meal mass, transport and secretion remain independent of this comparison.

## Pancreatic amylase intermediate

[3IJ7](https://www.rcsb.org/structure/3IJ7) captures a fluorinated analogue at 2.00 Å resolution. The displayed distances follow the three deposited inter-residue links, including Asp197 OD1 to B9D C5. They are computed from coordinates rounded by the source. The number of displayed decimals does not establish measurement precision. See [PDB-101](https://pdb101.rcsb.org/global-health/diabetes-mellitus/drugs/alpha-glucosidase-inhibitors/target/alpha-glucosidase) for the roles of Asp197 and Glu233. The structure supplies a trapped intermediate for pancreatic amylase. The two existing simulated maltose reaction paths describe other enzymes.

## Pancreatic amylase water attack model

**Question.** Can a small cluster derived from the trapped [3IJ7 intermediate](https://www.rcsb.org/structure/3IJ7) support a modeled second displacement with proton transfer? [A published QM/MM mechanism study](https://pubmed.ncbi.nlm.nih.gov/26575550/) motivates the choice of Asp197, Glu233 and Asp300. This application does not reproduce that study.

The model keeps the B9D fluorinated residue. It caps the O2 linkage as a hydroxyl and clips the three side chains at their beta carbons. Asp197 starts as an ester. Glu233 and Asp300 start as carboxylates. The cluster charge is −2. The starting position for the attacking oxygen comes from HOH A 735, serial 4238. Its orientation and assignment as attacking water are hypotheses. The deposited oxygen is about 4.21 Å from B9D C5. The restraint moves it to about 3.05 Å in the first modeled frame. The experimental view and modeled scan therefore have different coordinates.

The [49-atom calculation](amylase-scan.csv) uses GFN2-xTB with implicit ALPB water. Four anchors retain the deposited coordinates. Harmonic restraints keep spectator heavy atoms near the starting geometry. Four distance targets vary linearly over 25 constrained minimizations, starting each from the previous result. The plot shows C15–O3 (sugar to Asp197) and C15–O47 (sugar to water). The table also follows the O47–H48 bond and O9–H48 bond to Glu233. With a 0.5 Wiberg threshold only these four connections change between endpoints. The stereochemical orientation at C15 reverses. Four spectator stereocenters retain their signs. The approach imposes a reaction coordinate and does not infer a free energy, rate, preferred water, native starch trajectory or full-protein mechanism.

Rebuild with `python tools/amylase.py`, `python tools/amylase_scan.py` and `python tools/amylase_audit.py` using the xTB and RDKit environment described above. The audit recomputes electronic properties from rounded coordinates and checks the unrestrained electronic directional derivative at frames 0, 12 and 24. The largest discrepancy in these three checks was below 0.000001 Hartree/Å. The restrained gradient column uses the original optimizer output. Agreement on recalculation is a numerical check only.

### Neighbor display and numerical limits

For each frame, compare the 12 B9D heavy atoms and modeled water oxygen to non-hydrogen ATOM records in chain A outside residues 197, 233 and 300. Only blank and A alternate locations are retained. Display the union of residues approaching within 4 Å in any frame. This gives 78 atoms across eight residues. The nearest external distance ranges from 3.069903 to 3.132847 Å. The nearest pair remains marked when the surrounding layer is hidden. The layer is a geometric reference and contributes no forces. This differs from the maltose scans with frozen-shell repulsion.

Across 25 structures the maximum absolute difference from recomputation was 0.00005725 for retained bond orders and 0.00000806 e for atomic partial charges. These figures compare numerical calculations under the same Hamiltonian. They do not estimate uncertainty relative to experimental chemistry.

## Salmon extract survival

[Table 2 of the salmon hydrolysate study](https://doi.org/10.3390/ijms150814077) supplies eight endpoints with reported standard deviations across two protein fractions and two sequential digestion protocols. The comparator tracks the percentage of intact protein. It does not measure peptide bond cleavage, absorbed mass or enzyme-specific turnover. Each row starts at 100. Let G and D be percentages remaining after 120 gastric minutes and a further 60 intestinal minutes. For residence times g and d in minutes, the model uses

    100 × (G / 100) ^ min(g / 120, 1) × (D / G) ^ min(d / 60, 1)

Each tracer contributes equally. Applying D/G to shorter gastric exposures is an assumption. The fixed endpoints cannot identify intermediate kinetics or support extrapolation. The human myofibrillar condition continues to supply the existing phase proxy. The other three curves are independent readouts and leave mass transport unchanged. No individual enzyme and whole-food calibration is inferred. A displayed SD of 0.00 reflects published precision.

## Group section area

A group reports the planar union of the accepted fills. The overlap is the area covered by two or more accepted surfaces, counted once regardless of multiplicity. A yellow patch can reflect nested annotations, deformation or a registration error. It is not a diagnosis. The display lists invalid contours and marks the result partial if any were excluded. The reported group area cannot measure omitted tissue. Single-surface differences are suppressed for groups and the shared orbital templates.

The [group audit](section-groups.csv) samples each principal axis at 25%, 50% and 75% of the static bounding box for each full-detail HRA source group with at least two surfaces. Source groups can differ from interactive selections. The audit covers 603 planes. Of those, 196 have fewer than two accepted fills. The other 407 agree with GEOS on both union and overlap area within 0.000001 cm² absolute or 0.00001% relative tolerance. Of the 407, 153 exclude at least one invalid contour and 240 show overlap above 0.000001 cm². Both implementations start from the same accepted contours. This checks the polygon operations only. It does not independently establish the underlying anatomy, pose or completeness.

## Egg-white precipitate and pancreatic proteases

[Graszkiewicz, Żelazko and Trziszka](https://journal.pan.olsztyn.pl/pdf-98242-30957?filename=30957.pdf#page=3) report separate assays on precipitated egg-white protein. The results text gives the soluble percentage after 60 and 420 minutes, respectively.

| Enzyme | 60 min | 420 min |
| --- | ---: | ---: |
| Bovine trypsin | 55.8 | 95.8 |
| Bovine α-chymotrypsin | 77.6 | 95.3 |
| Porcine elastase | 43.3 | 79.9 |

The measured quantity is the fraction of total protein soluble in trichloroacetic acid. The independent interpolation for each enzyme assumes exponential loss of insoluble protein between the two measurements. For endpoints A and B in percent, k = ln((100 − A) / (100 − B)) / 360 per minute. The modeled instantaneous change at soluble percentage S is k(100 − S) percentage points per minute. Two endpoints cannot validate this time course.

The three reference sandwich portions apply intestinal exposure time to this separate comparison. Exposure begins downstream of the modeled pancreatic outlet. Only tracers with 60 to 420 minutes of exposure contribute. An empty cohort shows dashes. The panel reports the mean of individual rates for the eligible cohort. Cohort membership can change, so this value can differ from the slope of the displayed mean. No rates are assigned to human PRSS1, PRSS2, CTRC, CELA3A or CELA3B. These data do not describe a whole sandwich or the products of the separate gastric pepsin assay. The coverage inventory remains unchanged.

## Bovine trypsin acyl ester hydrolysis

[3VPK](https://www.rcsb.org/structure/3VPK) is the 1.94 Å X-ray structure of bovine 6-guanidinohexanoyl trypsin reported by [Masuda et al.](https://doi.org/10.1002/prot.24206). The crystal overlay uses chain A coordinates for 24 retained heavy atoms and the oxygen of water 507. The Ser195 OG to GHS300 C10 link measures 1.44 Å. The modeled water starts with its oxygen 3.02 Å from the acyl carbon. Hydrogen positions and the reaction path are computational choices.

The 52-atom cluster retains parts of His57, Asp102, Gln192, Gly193, Asp194 and Ser195. Hydrogen caps terminate the fragments. The acyl group ends at C8, omitting the distal guanidino group. Asp102 is anionic and His57 starts neutral with ND1 protonated. Net charge is −1. Six heavy atoms remain fixed. The model uses GFN2-xTB with ALPB water and one explicit reacting water. The 91 additional protein atoms from 15 residues provide visual context only. The shell includes remaining atoms of residues within 6 Å of the retained acyl group or water oxygen in any frame.

Five restrained distances guide 25 successive minimizations. During steps 0–12, O50 approaches C21 and H51 moves toward His57 N6. Steps 12–24 separate Ser195 O20 from C21 and transfer H51 to O20. The carbonyl and two backbone donor distances are monitored independently of those five targets. The carbonyl Wiberg index changes from 1.723 through 1.286 to 1.694. Dashes indicate absent values in the bond export, which retains indices above 0.04. These quantities describe the chosen cluster under restraints. They cannot establish a transition state, physiological timescale, human isoform activity or substrate-specific digestion rate.

The [frame audit](trypsin-scan.csv) recalculates charges, bond indices and gradients at rounded positions. The three directional derivative errors are below 0.000001 hartree per Å. The closest heavy-atom distance from the retained acyl group or water oxygen to the remaining protein spans 2.89–3.36 Å. These are numerical and geometric checks. Independent experimental validation remains open.

## Counting meal rate parameters

Regenerate [the inventory](calibration.csv) with `node tools/calibration.mjs`. Group numeric rows by **Shared phase parameter ID** before counting distinct model parameters. In the 221-row inventory, 28 rows use 13 sets of phase parameters. Seven rows share the same duodenal salmon extract measurement, six share an oral pasta estimate and three sandwich portions share both bread estimates. The six pasta starch preparations have separate parameter IDs. Each ID identifies a model input, not an independent validation experiment.

**Meal evidence scope** and **Measurement or assumption** describe the food model. The separate substrate and source columns document other assays. A blank phase rate leaves room for an independent comparator, an activation step or an estimated rate in the simulator. It must never be interpreted as a measured zero. In particular, the mixed chicken intestinal assay supplies no individual elastase or carboxypeptidase rate.

## Unfilled intersection traces (0.30.2)

Run `python tools/section_groups.py` with Shapely 2. The exporter checks every rejected, intersecting group member against a second implementation using Three.js Plane and Line3. It compares undirected segment sets at the same 1 nm coordinate grid, degree-one endpoint counts and total segment length (absolute tolerance 0.00001 mm). The check uses the same mesh and plane, so it cannot establish anatomical accuracy. It precedes the separate GEOS union check.

Of 1,399 individually withheld intersections, 1,308 were classified as open, 50 as crossing, 32 as duplicate edges and nine as branch points. A contour can have multiple defects. The recorded reason reflects the first check that failed. A trace shows the complete graph with identical edges counted once. Length includes all components and any closed loops on that surface. The renderer offsets traces by 5 μm along the plane normal to avoid depth conflicts. No area, tissue thickness or gap length is inferred.

## Timed chewing and sucrose (0.31.0)

[Hoebler et al., Tables 2 and 4](https://doi.org/10.1017/S0007114598001494) report net product yields and salivary activity for 12 participants. The protocol uses 27 s for bread and 20 s for spaghetti. The corresponding affected fractions are 0.505 and 0.258. Of the initial starch, 0.125 and 0.092 respectively appear as maltose through maltotetraose. The remaining affected material stays in the long polymer pool. The three short products enter the linear pool and later use a disaccharide-equivalent approximation. Activated saliva activity is displayed as a reference, with no conversion to molar enzyme concentration.

The apparent rate in the inventory is −ln(1 − affected fraction) divided by chewing minutes. The model holds product ratios fixed during chewing. These are endpoint reconstructions. No measurements identify the intervening trajectory. Each model mouthful represents the entire portion in parallel. The model retains seven seconds of swallowing and rejoins the prior clock at tour coordinate 10. Bread and spaghetti serve as proxies for the sandwich starch and all six pasta preparations. The earlier 15 s option uses different foods and endpoints and is unsuitable as a controlled time-only comparison.

[Recombinant human SI, Figure 2 and Table 1](https://academic.oup.com/bbb/article/89/7/990/8114802) supplies the sucrose constants. Select a fraction of the sandwich jam carbohydrate proxy to activate a separate single-substrate calculation. No extra carbohydrate is added. A fraction of zero is distinct from missing composition. Each tracer contributes once on arrival at the descending duodenum. For each interval the simulator integrates Michaelis–Menten depletion of the previously delivered amount. It uses 342.30 mg/mmol, an illustrative 725 nmol enzyme amount, and a constant effective volume of 65% of the model meal volume. New arrivals join at the end of the interval. If the pool ever exceeds the measured 100 mM ceiling, subsequent states are withheld until rewind or recomputation.

The display reports mmol of each product before uptake and the instantaneous cleavage rate in mmol/min. Hydrolysis yields equimolar glucose and fructose. The model omits competitive occupancy, liquid-specific jam transport, absorption and pH correction. The sandwich study did not measure the jam sucrose fraction, enzyme abundance or individual hydrolysis rates. The separate N-terminal starch model remains unchanged by this comparator.

## Porcine pancreatic elastase (0.32.0)

[The 1QIX deposit](https://www.rcsb.org/structure/1QIX) and [the primary publication](https://doi.org/10.1038/nsb0697-456) describe an ester between Ser195 of porcine pancreatic elastase and the terminal isoleucine of human β-casomorphin-7. The 1.9 Å structure was obtained at pH 5. Ser195 OG and Ile7 C are 1.42 Å apart. The oxygen labeled HOH B 2019 in the downloaded coordinates is 3.05 Å from Ile7 C and 3.01 Å from His57 NE2. These are deposited positions. The viewer's water O–C–O angle is computed from the water oxygen, acyl carbon and carbonyl oxygen, with the crystal geometry shown alongside the selected frame.

The cluster retains the Ile7 heavy atoms, an acetyl cap from Pro6, parts of His57, Asp102, Gln192, Gly193, Asp194 and Ser195, and the water oxygen. Added hydrogens, the −1 charge, initial water orientation and protonation are modeling choices. Seven heavy atoms are fixed. Five restrained distances guide a GFN2-xTB scan in implicit water. The 120 displayed neighboring atoms from 20 chain B residues contribute no forces. The cluster omits the rest of the peptide and protein environment.

Water O66 approaches Ile7 C21 while His57 N6 accepts H67. The imposed second stage separates Ser195 O20 from C21 and transfers H67 to O20. At steps 0, 12 and 24 the unrestrained C21–O22 Wiberg index is 1.703, 1.258 and 1.674 respectively. The [independent recalculation](elastase-scan.csv) reports per-frame distances, Wiberg indices, charge differences and gradients. The three electronic directional derivative checks differ by less than 0.000001 hartree/Å. The closest distance between the modeled peptide or water heavy atoms and the remaining enzyme is 2.96–3.07 Å.

These checks establish consistency with the specified calculation. The selected pathway is a hypothesis. It omits initial peptide cleavage and does not estimate a free-energy barrier, elapsed reaction time or a meal-specific rate for human CELA3A or CELA3B.

### Bovine trypsin acylation model

The [2PTC structure](https://www.rcsb.org/structure/2PTC) supplies a bound protein inhibitor. Its Lys15–Ala16 peptide is retained as a truncated amide. The scan imposes a path toward an ester at Ser195. It does not establish that the intact inhibitor follows that path. The 3VPK calculation uses a different substrate and cannot be joined to this one as a trajectory.

The 82-atom cluster contains 38 deposited heavy atoms and 44 added hydrogens. It retains His57, Asp102 and Ser195 fragments, two backbone donors, the Lys15 side chain and the Asp189 carboxylate. The inhibitor fragment ends at the retained Ala16 alpha and beta carbons with hydrogen caps. The truncation removes the Ala16 carbonyl and its alpha stereocenter. The Lys15 alpha configuration is checked throughout. Two anionic carboxylates and protonated lysine give charge −1. Atoms are numbered from one in the viewer and from zero in the generator.

Five distances bias the peptide C21–N27 bond, incoming Ser195 O20, and transfer of H59 from O20 through His57 N6 to N27. Frame 12 represents a tetrahedral geometry. The carbonyl bond and both donor distances are measured without pair restraints. Eight heavy centers stay fixed. Remaining heavy atoms have positional springs. The 25 GFN2-xTB optimizations use ALPB water. Neither an activation barrier nor elapsed time follows from this coordinate. The 141 external enzyme atoms in the displayed shell exert no forces. The nearest external contact is measured over retained inhibitor heavy atoms only. Other inhibitor residues are omitted.

Run `python tools/acylation_scan.py` with RDKit, NumPy, SciPy and xTB on PATH, then `python tools/amylase_audit.py --acylation`. The [audit](acylation-scan.csv) re-evaluates the rounded displayed geometries using the same electronic method. It compares charges, Wiberg orders and restrained gradients and tests a finite difference direction at frames 0, 12 and 24. Last digits may vary by platform. This numerical check does not validate the imposed path experimentally.

### Linked 2PTC calculations

The second scan starts from the last 2PTC acylation geometry. Connectivity is classified at Wiberg order greater than 0.5. The disconnected, neutral ethylamine fragment contains ten atoms including the original serine hydrogen. We remove this fragment, carry 72 atoms forward and put water oxygen at the vacated amine nitrogen site. The 75-atom cluster is then relaxed. The retained atoms and the water are identified separately in the zero-based parentIndices array. Water has no deposited position in this model. The two stages share an acyl group but do not represent continuous dynamics. In particular, removing the amine bypasses steric constraints and competition from peptide resynthesis in an intact inhibitor. See [Zakharova et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC2708782/).

Water O73 attacks C21. His57 N6 receives H74 and transfers it to Ser195 O20 as the ester separates. The other water hydrogen remains attached to O73. Atom numbers are local to each stage. H59 on the leaving group and H74 from water are distinct. The product models a neutral acid with no further proton equilibration. The resulting path depends on the imposed distances, protonation and fragment boundaries. Energy barriers and food-specific kinetics cannot be inferred. The linkage check accounts for both the outgoing fragment and the incoming water over 85 atom identities. Charge changes in the display are relative to the start of the current stage.

Run `python tools/deacylation_scan.py` after the first scan, then `python tools/amylase_audit.py --deacylation` and `node tools/donor-audit.mjs`. The [second audit](deacylation-scan.csv) includes water in the nearest-contact calculation and omits the Asp189 cut boundary. Recreate the comparison layers with `python tools/trypsin_references.py`. A proper rotation and translation minimize squared error over 21 backbone N, CA and C atoms of residues 57, 102, 189 and 192–195. No ligand or water atoms enter the fit.

The 2AGE backbone RMSD is 0.191 Å. In the first relaxed second-stage frame O73 lies 0.362 Å from the aligned X 526 water oxygen. The 3FP7 backbone RMSD is 0.171 Å. In the final frame the Lys15 carbonyl carbon differs by 1.475 Å. Product oxygens are compared to O and OXT by name, without experimental assignment of oxygen origin. The overlaid points are comparisons across different complexes. The product discrepancy limits structural interpretation and remains visible.

### Shared section geometry

Some source models split a single surface into adjacent named pieces. At an open endpoint we recover the 3D world coordinates of the triangle edge crossing the plane. A join requires identical coordinates for both ends of that edge on a second surface and opposite traversal. No proximity threshold joins different edges. The existing within-slice point keys use a nanometer grid. Vertex hits, ambiguous matches and incomplete components cannot supply a join. Combined graphs must pass the same degree, intersection, nesting and triangulation checks as individual caps. This creates no new line segments. Hiding, moving or replacing a member invalidates its combined result. A combined area belongs to the joined region and cannot be assigned to a single member. A closed cut proves neither a sealed volume nor anatomical completeness.

The source-group audit now uses 703 of the 1,399 individually withheld traces to form 217 combined cuts. Another 696 traces remain unfilled. Separately, the [regional audit](section-parts.csv) covers 216 planes in 24 sets. The original 180 planes now have 66 multi-surface unions, including 19 partial results. The additional 36 unilateral kidney planes have 36 unions with seven partial results. These audits can sample the same geometry and should not be pooled. For each combined cut, the checker rebuilds line segments directly from the source triangles with Three.js plane intersections, snaps them to the point-key grid and uses GEOS build_area. The symmetric difference from the viewer polygons must not exceed 0.00001 cm². Run `python tools/section_groups.py` and repeat with `--parts`.

Tissue colors on renal cuts distinguish the outer cortex and columns, the medullary pyramids and papillae, and the collecting calyces and pelvis. They are illustrative. A shared cut inherits its first participating material and does not estimate internal boundaries.

## Active-site forces and egg-white response (0.34.0)

Run `python tools/scan_forces.py` with the scan environment and xTB on PATH. The script evaluates the saved coordinates at their distributed precision using GFN2-xTB with ALPB water. Each of the five 25-frame series uses the charge and composition recorded for that cluster. The first geometry defines a separate energy zero per series. The two 2PTC stages have different atoms and cannot share an energy zero. No minimization, restraint potential or protein shell contributes to this additional evaluation. The geometries still reflect the imposed path. Energy differences along it cannot establish a transition state, activation free energy or catalytic rate.

[Force audit](scan-forces.csv) uses the negative energy gradient of the transferring hydrogen in the original Cartesian axes, converted from hartree per bohr to kJ/(mol·Å). The graph shows the energy change in kJ/mol. For frames 0, 12 and 24 in each stage, moving only that H by ±0.001 Å along each axis gives an independent numerical derivative of the same energy function. The maximum absolute component difference over 45 checks is 0.006 kJ/(mol·Å) at export precision. This tests gradient implementation and units. It gives no experimental validation of the path.

[Fukunaga, Koga and Nakahara (1991), Table 3](https://www.jstage.jst.go.jp/article/jsnfs1983/44/3/44_3_195/_pdf#page=6) measured the ninhydrin absorbance increment at 570 nm for bovine trypsin after pepsin pretreatment. [Measurements and interval slopes](egg-trypsin.csv) retain the final decrease for hard-cooked white. Run `node tools/calibration.mjs` to regenerate the table. Linear interpolation is confined to 0–300 min. Each live curve averages over tracers with positive intestinal exposure up to 300 min at the last completed frame. Membership changes with time, so the mean can shift as tracers enter or leave. Each comparison assumes 60 min of pepsin exposure at 37 °C regardless of the simulated gastric residence. All portions share the same assay. No animal assay is assigned to PRSS1 or PRSS2. Neither the estimated nutrient pools nor the count of food-specific fits changes.

## Intestinal nutrient transport (0.34.2)

The digestive tour samples the existing cumulative uptake curve in physiological seconds. For a fixed transit delay, the cumulative arrival equals uptake at the earlier time and the in-transit mass equals their difference. The model conserves original meal nutrient equivalents. Rates are backward differences averaged over the last physiological minute or the available duration near the start. Zero transit time gives instantaneous arrival.

Glucose equivalents from starch and amino acid equivalents from protein travel from villus capillaries through the hepatic portal vein. The long-chain fat pool takes the chylomicron route through lacteals and the thoracic duct to venous blood. The default delays of 30 seconds and 30 minutes are illustrative scenario inputs. Different delays leave digestion and epithelial uptake unchanged. The original fixed-delay ledger ends at first arrival. Version 0.34.17 adds optional dispersion and first-pass glucose uptake. Blood concentrations, systemic redistribution and the separate sucrose assay remain outside this balance.

[OpenStax absorption pathways](https://openstax.org/books/anatomy-and-physiology-2e/pages/23-7-chemical-digestion-and-absorption-a-closer-look)

## Human trypsin and SPINK1 (0.34.4)

[7QE8](https://www.rcsb.org/structure/7QE8) supplies the bound interface (trypsin chain A and SPINK1 chain D, 2.90 Å resolution). The deposited enzyme contains the S200A substitution. The deposited His63 rotamer faces away from the catalytic serine. The reconstruction uses donor coordinates from [1TRN](https://www.rcsb.org/structure/1TRN), aligning N, CA, C and CB separately at each side chain. It replaces the missing serine Oγ and transfers the His imidazole rotamer to a catalytic starting hypothesis. The overlay displays the deposited 7QE8 histidine and leaves the missing serine oxygen blank.

Run `python tools/acylation_scan.py --human`, then `python tools/deacylation_scan.py --human` and `python tools/scan_forces.py` in the scan environment. The GFN2-xTB examples use implicit water, restrained distance targets and truncated active-site and inhibitor residues. The peptide atoms begin at the Lys41–Ile42 interface of SPINK1, with model caps at the truncation boundaries. Water replaces the departed amine at the handoff. Each stage has a separate energy zero. The result is a modeled two-stage path for a reference inhibitor. Estimating catalytic rates for the full enzyme and actual foods requires separate experimental evidence.

Run `node tools/human-trypsin-audit.mjs` to regenerate the [contact audit](human-trypsin-contacts.csv) against omitted SPINK1 chain D heavy atoms. At frame 0, the nearest pair is His63 CD2–Thr40 OG1 at 1.94 Å. His63 NE2 is 2.05 Å from the same oxygen. This close contact shows why the restored rotamer and the fixed inhibitor pose require further refinement. Omitted atoms exert no forces in the cluster calculation. The exported energy uses the same cluster composition within each stage. No free energy or kinetic rate is fitted.

In the human trypsin viewer, use **SPINK1 contact** to track one of the six reconstructed atoms or follow the closest pair. Gold marks the nearest omitted inhibitor heavy atom for that selection. The dashed line shows separation in the model. The 2.5 Å warning is a visual screening threshold and does not account for element-specific radii. The nearest overall contact remains listed independently of the selection.

The CSV reports six distances for each of 50 frames per scenario. Its crystal column measures the same pair using deposited coordinates, even when a different neighbor would be closer in the crystal. The 50 Ser200 Oγ comparisons per scenario are blank because 7QE8 contains alanine at that position. Reusing a single crystal structure across frames does not provide independent observations of the reaction.

### Thr40 repulsion (0.34.19)

Open **Pancreatic proteases**, inspect human trypsin and toggle **Thr40 repulsion**. The baseline omits the inhibitor environment beyond the truncated ligand. The alternative starts separately from each exported baseline geometry with identical reaction targets, anchor positions and positional restraints. Both hydrolysis series use the baseline acylation endpoint to define the water placement and restraints. The alternative does not propagate a trajectory across the handoff.

For each restored heavy atom the additional energy is ½ k min(0, d − r)². The distance d is measured to fixed 7QE8 Thr40 OG1 in chain D. The illustrative cutoffs are 3.1 Å for carbon and 2.7 Å for nitrogen and oxygen, with k = 0.25 hartree/Å². This one-sided penalty represents only local exclusion. It omits polarization, attractive interactions and relaxation of Thr40. The closest restored atom to any omitted SPINK1 heavy atom lies 1.93–2.07 Å away across the baseline series and 2.79–2.89 Å away with the restraint. The change reflects the imposed potential. It cannot establish the native rotamer or a catalytic rate.

Run `python tools/trypsin_wall.py --human` after generating both human scans, followed by `python tools/scan_forces.py` and `node tools/human-trypsin-audit.mjs`. The export checks 900 gradient components against centered differences with a 0.00001 Å displacement. At steps 0, 12 and 24 of each stage the bond graph at a Wiberg threshold of 0.5 agrees with the baseline. The energy plot and hydrogen force use isolated single-point evaluations without any external penalty. Each series starts from its own energy zero.

## Rice cultivar and preparation (0.34.5)

Liu et al. measured trichloroacetic-acid-soluble protein after 120 minutes of pepsin and after a further 120 minutes with a pancreatic enzyme preparation at 37 °C. The gastric assay uses acid and the intestinal phase starts at pH 8.0. We digitize Figure 1 for X2 and T15 under six preparations each. The [24 endpoints and fits](rice-cooking.csv) report values at approximately 0.2 percentage points per image pixel. [Liu et al., methods and Figure 1](https://doi.org/10.1002/fsn3.884)

To reproduce, save the [PMC Open Access JPEG](https://pmc-oa-opendata.s3.amazonaws.com/PMC6392838.1/FSN3-7-608-g001.jpg) as release/rice884-fig1.jpg, run python tools/digitize_rice_cooking.py with Pillow and run node tools/calibration.mjs. The digitizer checks SHA-256, reads the bar tops and maps y to the labeled 0–80% scale. For pressure-cooked X2, the final bar gives a relative decline of about 15.8% from raw, while the text reports 17.1%. The plotted bar is retained and flagged.

Each fitted constant describes the decay of the remaining insoluble fraction across its phase, with exposure capped at 120 minutes. The live value averages across meal fragments. The interpolated curve has no additional measured time points. The visual comparison leaves the nutrient mass pools and enzyme secretion unchanged. It applies to the assay endpoints for the rice samples and cannot identify the independent pancreatic enzyme contributions.

## Baguette oral and gastric release (0.34.6)

Figure 4 of Freitas et al. reports released starch and protein in the supernatant of a dynamic bread digest. Three conditions include human saliva. The matched snack control uses water. The constant-pH saliva trial holds pH at 6. Snack and lunch protocols reduce pH from 6 to 2 over 30 and 60 min respectively. The snack and lunch saliva trials have three replicates each. The two controls were run once. [Primary article](https://doi.org/10.1039/C7FO01484H)

The [exported points](bread-gastric.csv) retain manually read marker centers from the 1690 × 1100 image in Figure 4 on PDF page 7 of the [HAL copy](https://hal.inrae.fr/hal-02628760). The audit uses the 0 and 100% y-axis pixels for each panel. Times come from the plotted x-axis and include additional visible markers at about 6 and 25 min. Figure 4 sets gastric time zero after 2.5 min of laboratory bolus preparation. Lines linearly interpolate the plotted means. Live values hold the last point after the measured window and stop accumulating gastric exposure when fragments exit. The on-screen pH follows the nominal study protocol, while live exposure follows the simulation clock.

Starch release includes solubilized starch and hydrolysis products. Protein release reflects the supernatant signal and includes solubilization. The baguette comparisons do not change the sandwich mass pools, salivary activity or pepsin rates. The assay curves remain unregistered to the modeled tissues. Regenerate the CSV with node tools/calibration.mjs.

## Oligosaccharide release across gastric and intestinal phases (0.34.7)

Freitas and Le Feunteun report dynamic triplicate digestions of white bread, wheat spaghetti and gluten-free spaghetti. Their assay estimates short products with degrees of polymerization up to 10. It measures total released starch separately. The intestinal phase adds pancreatin and adjusts pH to 7 at 120 min. This preparation contains multiple enzymes. The simulation's portion clock and digestive compartments are separate from the fixed laboratory phases. [Study and methods](https://doi.org/10.1016/j.foodchem.2018.09.025)

The [digitized reference](starch-short-products.csv) uses ten selected Figure 3 markers per food and per signal. Coordinates are from the [HAL copy](https://hal.inrae.fr/hal-02627826), PDF page 29, rendered at 3.6× with the clip (80.1, 431.2, 531.85, 615.35) points using PyMuPDF. Marker centers and axis references are retained. A pixel corresponds to approximately 0.24 percentage points. Rebuild the CSV with node tools/calibration.mjs. The gluten-free plot ends at roughly 108% total release although the text rounds it to 100%. The figure reading remains visible and should not be interpreted as mass conversion above 100%.

The probe uses piecewise linear interpolation and reports the mean short-product change of the adjacent interval within a phase. The exported subset leaves a gap between the gastric endpoint at 120 min and the intestinal point at 150 min. Earlier intestinal samples exist in the paper. The application leaves the selected gap empty, keeps all fitted meal pools unchanged and displays modeled starch that entered the shorter-product pool separately. The modeled fraction and analytical short-product signal have different definitions.

## Gastric starch transfer model (0.34.8)

The starch pools now use the Freitas and Le Feunteun Figure 3 short-product observations at 30 and 120 gastric minutes for three egg sandwich portions and the dry boiled pasta preset. The bread crumb and plain wheat spaghetti assays are transfers to those starch components. Short products extracted by the assay are the observable proxy. The model conditions on net short products already generated during chewing. Intestinal conversion, brush-border breakdown and uptake continue from the new gastric output.

Effective minutes equal the integral of the existing relative salivary activity at the simulated gastric pH. The laboratory protocol reduces pH from 6 to 2 over 90 min and yields approximately 23.55 effective minutes at the first anchor and 34.83 at the final anchor. The two fitted first-order hazards act on remaining long starch and saturate at the last anchor. Gastric conversion is frozen when a fragment exits or effective exposure stops. The workflow keeps products and unconverted starch in the same conserved mass ledger.

The [fit audit](gastric-starch-fit.csv) includes four unused gastric measurements per food from the same experiment. Largest residuals are 5.17 percentage points for bread and 1.17 for wheat spaghetti. These are within-study interpolation checks and do not establish predictive accuracy for whole meals, different cooking methods or purified enzyme turnover. The simulation's pH response and portion-dependent residence times are model inputs. Individual digestive responses require independent experiments. [Source study](https://doi.org/10.1016/j.foodchem.2018.09.025)

## Intestinal starch transfer (0.34.14)

Choose **Starch · pancreatin assay** on a sandwich or dry boiled pasta to replace the standard intestinal starch fit. The assay food selector remains an independent probe. Gluten-free spaghetti has no matching meal. Changing to an unsupported preparation resets the model.

[Freitas and Le Feunteun, Figure 3](https://doi.org/10.1016/j.foodchem.2018.09.025) supplies the digitized fraction of short products. The last gastric observation sets S₀. At intestinal time t in minutes, S(t) = S₀ + (100 − S₀)L(1 − exp(−kt)). For x = exp(−30k), the ratio of gains at 120 and 30 minutes is 1 + x + x² + x³. Bisection gives x and the 120-minute gain gives the accessible fraction L. The two intermediate readings are withheld. [Residuals and sensitivity](intestinal-starch.csv) include all 27 combinations of shifting each of the three anchor markers by −1, 0 or +1 pixel with axes fixed. This range describes digitization sensitivity only.

The live panel reports grams transferred by the intestinal model, its current rate in g/min and parcel counts within and beyond the assay window. Counts use the last completed simulation step. Parcels upstream of the descending duodenum contribute to the total only. The counts describe simulated parcels and do not measure mass.

Each parcel uses its own incoming long starch pool in place of 100 − S₀. The first 120 minutes of exposure after arrival at the descending duodenum use the fitted rate. Further conversion by this proxy stops at the observation limit. Brush-border conversion and absorption continue. This cutoff limits extrapolation and has no physiological interpretation. The assay mixture does not isolate pancreatic amylase. Oil, sandwich additions and dynamic transit differ from the assay. Remaining short products in a moving meal cannot be equated with the assay signal.

## Distributed transit and first-pass uptake (0.34.17)

**Digestion → After absorption** keeps the fixed-delay mode as the default. The distributed option treats each pathway as two identical mixing compartments with total mean residence time τ. Their masses A and B follow dA/dt = u − kA and dB/dt = k(A − B), where k = 2/τ and u is the rate of intestinal uptake. Each interval uses the exact constant-input solution between consecutive physiological time samples. Cumulative delivery equals cumulative uptake minus A and B. Zero mean transit gives immediate delivery. The two compartments represent dispersion without identifying anatomical vessel segments.

For starch, the selected first-pass fraction splits cumulative portal arrival and its rate between hepatic uptake and systemic entry. The [review of hepatic nutrient handling](https://doi.org/10.1017/S0954422407315175) reports first-pass uptake of up to about 10% in human oral glucose tracer studies. The 0%, 5% and 10% settings are sensitivity scenarios. The default 0% leaves the original mass unpartitioned by hepatic uptake. Applying these fractions to arriving starch equivalents assumes complete conversion of the absorbed fraction to glucose and ignores intestinal metabolism. Oral glucose data do not calibrate a mixed meal. The liver term tracks cumulative first-pass removal, with no later release, glycogen synthesis or insulin feedback. Systemic entry is a cumulative flux integral, not the amount currently in blood.

The transport test compares a rectangular input with independent numerical integration of the residence-time distribution, checks both assemblies across eight meal profiles, and tests rewind and microscopy restoration. These are mathematical and software checks only.
