# Development roadmap

## Status at 0.34.25

Version 0.34.25 closes 91 more male liver positions in the [slider sweep](docs/liver-sweep.csv). Assess the remaining 149 open cuts and check the moving assemblies separately.

Version 0.34.24 uses the table, record label and Cell Ontology identifier to select [digestive microscopy](docs/CELLS.md). The gallery now contains 120 fields. Of 1,719 records, 1,493 still have only broad tissue context. Subtype verification and spatial registration remain open.

Version 0.34.23 adds three [vascular comparisons](docs/DATA.md#vessel-series-in-03423). The 13 vascular records and 130 renal records cover all 143 ambiguous entries as sets. Individual correspondence, unmatched records and independent review remain open.

Version 0.34.22 includes all twelve [egg white pepsin fits](docs/egg-assays.csv) from Ruan et al. and compares temperature series at live or fixed exposures. Human enzyme secretion and meal-specific protein conversion remain open.

Version 0.34.21 closes 494 additional male positions in the [liver sweep](docs/liver-sweep.csv). Review the remaining 240 open positions and validate moving surfaces separately.

Version 0.34.20 adds a [liver section sweep](docs/liver-sweep.csv) at 0.1 percentage point intervals. All 2,997 unposed female cuts close. The male assembly retains 734 positions with open traces. Review those boundaries before extending the correction rules.

Version 0.34.19 adds a [Thr40 sensitivity experiment](docs/SCIENCE.md#thr40-repulsion-03419) to both human trypsin stages. A fixed oxygen restraint reduces the short contact. The surrounding inhibitor, solvent dynamics and enzyme-specific food turnover remain open.

Version 0.34.18 compares six restored human trypsin atoms with omitted SPINK1 neighbors across both reaction stages. The [contact distances](docs/human-trypsin-contacts.csv) expose a persistent close approach. Refining the interface and validating food-specific rates remain open.

Version 0.34.17 adds distributed transit and a [first-pass glucose scenario](docs/SCIENCE.md#distributed-transit-and-first-pass-uptake-03417). It accounts for systemic entry without predicting blood glucose concentrations. Meal-specific extraction, recirculation and independent validation remain open.

Version 0.34.16 isolates independent camera redraws and suspends the atlas frame loop at rest. The [interaction checks](ARCHITECTURE.md#interaction-measurement) cover both independent and linked controls. Device-wide performance and complete section coverage remain open.

Version 0.34.15 adds six [kidney microscopy fields](docs/CELLS.md#microscopy-register). The source identifies a mesangial cell by name. Twenty-seven other records now point to specific renal structures with no claim of subtype verification.

Version 0.34.14 adds three [intestinal starch fits](docs/intestinal-starch.csv) with six withheld readings from the same experiment. The optional bread and wheat pasta modes transfer mixture-level rates to individual parcels. Independent food studies and enzyme-specific validation remain open.

| Milestone | Status | Next evidence needed |
| --- | --- | --- |
| M1 · Viewer | Implemented | Continue desktop and browser regression checks |
| M2 · Anatomy | In progress | Review unmatched and ambiguous structures and register organ surfaces |
| M3 · Inspection | In progress | Verify closed sections, material quality and interaction performance |
| M4 · Tissue to molecule | In progress | Distinguish observed contacts from enzyme-bound reaction paths and verify cell subtypes |
| M5 · Physiology | In progress | Validate food-specific kinetics on independent data and expand organ coupling |
| M6 · Individual variation | Planned | Define supported cohorts and test landmark alignment before adding controls |

Milestones overlap. Counts of meshes and experiments measure coverage only.

### Current evidence

Version 0.34.11 integrates substrate depletion within each generic Michaelis–Menten reaction step and uses sandwich-specific energy and fat inputs for secretion. The numerical checks cover fixed enzyme activity. Independent food-specific kinetic and secretion measurements remain open.

Version 0.34.10 adds six [thyroid and parathyroid microscopy references](docs/CELLS.md#microscopy-register), including three fields centered on labelled cells and three immunostains. The gallery groups fields from the same tissue. Specimen registration and exhaustive cell-type coverage remain open.

Version 0.34.8 transfers the white bread and wheat spaghetti gastric short-product anchors to three sandwich portions and the dry boiled pasta preset. It integrates the existing salivary pH response and preserves mass. Held-out points from the same experiment reveal up to 5.17 percentage points of deviation for bread. Other foods and preparation-specific rates remain open.

Version 0.34.7 adds 60 starch and short-product readings for three foods across gastric and intestinal assay phases. It separates measured short products from total solubilization and exposes within-phase interval changes. Pancreatin is an enzyme mixture. The assay remains a comparison to the existing meal model.

Version 0.34.6 adds four dynamic bread comparators and 86 digitized starch and protein measurements. A matched water control helps distinguish saliva-associated release from background solubilization. The transfer to a sandwich is a reference comparison. Calibration of whole-meal conversion remains open.

Version 0.34.5 adds 12 two-phase rice protein comparators derived from 24 digitized Figure 1 means. It tracks each cooking condition along the meal trajectory and flags the X2 pressure-cooking source discrepancy. The intestinal assay uses an enzyme mixture. Individual enzyme and whole-meal kinetics remain open.

Version 0.34.4 adds a linked human PRSS1–SPINK1 cluster model from the 7QE8 interface and 1TRN catalytic coordinates. This extends atomic bond tracking to a human protease. The imposed reaction path uses a reference inhibitor. Full-protein reactive dynamics and independent food-substrate kinetics remain open.

Version 0.34.3 adds a mixed pancreatic islet cutaway and marker-stained micrographs for delta cells, PP cells and duct epithelium. The microscopy catalogue has 114 references and 65 example 3D cell profiles. Unregistered imaging and incomplete subtype coverage remain open.

Version 0.34.2 connects intestinal uptake to a conserved transport balance. The portal route terminates at liver arrival and the lymphatic route at venous entry. The model uses configurable transit delays. Measuring meal-specific transit, first-pass extraction and systemic redistribution remains open.

Version 0.34.1 adds eight [regional candidates](docs/DATA.md#liver-surface-study-and-regional-correspondence-in-0341) and 0.34.12 adds one provisional lung segment pair for a total of 1,408. The register has 71 unmatched and 76 ambiguous female records, and 55 unmatched and 67 ambiguous male records. All 18 [sampled liver cuts](docs/liver-sections.csv) close in 0.34.13. GEOS checks the areas and an alternate closure of the raw outlines. Other plane offsets can still have unresolved seams. Segment labels and portal territories require independent review.

Version 0.34.0 adds [energy and force checks](docs/scan-forces.csv) for five constrained active-site scans and [three egg-white response curves](docs/egg-trypsin.csv) following fixed pepsin pretreatment. Human isoform and whole-food calibration gaps remain open.

- M2 adds seven thyroid and parathyroid surfaces per assembly, audits 569 supplementary template pairs and four shared Allen brain subdivisions and proposes a separate manubrium crosswalk. It uses reciprocal singleton candidates for linked selection and navigation. It provides a searchable, paginated register with filtered exports and candidate differences. Independent correspondence review and anatomy corrections are outstanding.
- M3 includes localized cuts, reverse clipping and animated single and group caps with face-on viewing and area differences. Static dissection offsets and depth contours are available. Of 7,137 sampled planes on closed HRA meshes, 7,092 area results agree with projected flux, 37 have invalid contours and eight miss the mesh. Version 0.29 validates 375 group unions and overlap areas against GEOS. Of these, 181 are partial due to invalid contours. Version 0.30.2 displays unfilled intersections and checks 1,399 traces against an independent triangle edge calculation. Version 0.32.1 samples a further 180 knee and renal planes. All 59 multi-surface unions and overlap areas agree with GEOS, including 38 partial results. The independent edge calculation checks 336 open traces. Version 0.33.2 recovers 703 open traces as 217 shared cuts in the same 603 source-group planes. GEOS agrees on 407 unions, including 153 partial results. A separate regional audit now includes both kidneys as complete side selections. Additional irregular mesh validation and broader material studies remain open.
- M4 includes a restrained water attack model derived from the pancreatic amylase intermediate (3IJ7) plus two maltose models with frozen pocket repulsion. The amylase calculation covers the second displacement only. Bovine trypsin (3VPK) and porcine pancreatic elastase (1QIX) include restrained ester deacylation scans. Their animal templates and imposed proton routes limit transfer to human digestion. Full protein simulations of catalysis, substrate pose validation and independent cell subtype checks remain open.
- M5 compares eight measured salmon extract endpoints and couples a shared six-compartment circulation to breathing and includes a rice oral endpoint, a five-food saliva study, four initial lipase references and two 15 min mean options from the same study and an [enzyme coverage inventory](docs/calibration.csv). The 28 rows with numeric phase rates use 13 parameter sets. Version 0.31.0 adds two human chewing endpoints with product profiles and a separate sucrose model for sandwich studies. Of 221 enzyme and scenario pairs, 93 are marked as having no food-specific fit. One rice entry compares three cooking regimes at a single gastric endpoint. Six pasta preparations share one porcine pepsin comparator with mixed pancreatin follow-up. It does not establish preparation-specific kinetics. Three sandwich pepsin entries share an egg white comparator. Three sandwich entries use one transferred bread fit. Other rows include transferred or pooled measurements, missing substrates and activation only. Whole-meal validation and additional organ systems remain open.

## M1 · Reference viewer (implemented)

Web and Windows clients, independent and linked cameras, reference comparison, layer visibility, picking, overview and detail meshes, section planes, straight-line measurements, surface metrics, notes, exports, illustrative cardiorespiratory motion and a thyroid teaching example. Browser and desktop checks cover representative workflows.

## M2 · Coverage and correspondence (in progress)

Version 0.32.1 retains the previous 1,327 reciprocal candidates and adds 72, including 52 across the knees. At that release the register had 80 unmatched and 76 ambiguous female entries and 64 unmatched and 67 ambiguous male entries. The renal series cover 130 ambiguous entries without guessing one-to-one links. See [source rules](docs/DATA.md#reference-correspondence-in-0321).

Version 0.13 connects 20 digestive segments in a single navigable surface for each reference. Direct registration to the outer organ surfaces and expert review of the connecting paths remain open.

Version 0.12 adds a runtime surface inventory with CSV export, candidate correspondence flags and upper digestive tract overlays. In 0.30.1 the register reports 1,555 female and 1,530 male surfaces. Under the current candidate rule, 134 female and 117 male entries are unmatched, with a further 94 and 86 ambiguous entries respectively. Matching subdivisions of the lung hila and pelvis resolved 19 ambiguous pairs. A geometry audit flagged 301 pairs as shared across assemblies. These counts include teaching geometry. Comprehensive terminology and reviewed correspondence remain open. Versions 0.9–0.11 introduced coordinated thoracic, diaphragmatic and abdominal motion.

Version 0.8 adds full-resolution interaction, more tissue-specific geometry and a versioned ASCT+B catalogue. Comprehensive microscopy, expert review of the mappings and registration across scales remain open. Version 0.7 adds same-canvas 3D tissue navigation, one human cortical neuron trace and illustrative cell interiors. Region-specific volumetric microscopy and validated microscopic registration remain open. Version 0.6 adds independent adipose opacity, atlas-derived bowel routes and more tissue-to-cell examples. Organ-specific slide coverage, spatial registration, calibrated cellular scales and validated adipose volumes remain open. Version 0.5 improves exterior presentation, regional studies and interaction performance. The styled contour is an illustration. Validated body-composition models and continuous pelvic channels remain open. Version 0.4 adds skin masks, hair, nerve pathways and cell illustrations. Full peripheral nerve segmentation, registered histology and validated surface textures remain open. Version 0.3 expands lower limb, pelvic, skull and thoracic coverage and introduces regional studies. Version 0.2 adds approximate bilateral arm overlays, male gonadal anatomy, linked landmark navigation, procedural shading and a reference microscopy viewer. Expert validation, individual variation and complete coverage remain open.

- Inventory every organ against an English and Latin terminology register. Track laterality, provenance, ontology mappings and unmatched structures for each body.
- Prioritize skull, ribs, upper limbs, hands, feet, muscles, peripheral nerves, vasculature and endocrine glands. Evaluate redistributable sources and quantify landmark alignment before merging them.
- Obtain independent review of the fitted thyroid and parathyroids, resolve open edges and check the six gland contact pairs. Validate organ positions and flag overlaps. Add per-structure references, histology, supply, drainage, innervation, development and clinical context. Require expert review before marking content verified.
- Replace name matching with reviewed correspondence tables. Preserve true scale on focus and add measured difference overlays with uncertainty.

## M3 · Inspection and rendering (in progress)

Version 0.12 adds session pins with PNG export and selected-surface opacity. Pins follow motion and reattach approximately after detail changes. Validate detachment, contours and capped sections across organs. Improve material fidelity. A [named machine benchmark](ARCHITECTURE.md#interaction-measurement) covers synthetic drag intervals. Version 0.28.1 shares two decoding workers and records detail transitions and hair preparation. Bound resident geometry and measure time to presentation. Version 0.30.2 passes the 14 section and shared geometry tests in Edge and Firefox. Add visual regression baselines and extend browser coverage beyond these tests.

## M4 · Tissue to molecule

Version 0.30 adds a 52-atom bovine trypsin deacylation model with a crystal overlay. Version 0.33.0 adds a separate 82-atom imposed acylation path for the 2PTC inhibitor complex. Version 0.33.1 carries the 2PTC acyl group into a 75-atom deacylation scan with explicit atom accounting and comparisons to 2AGE and 3FP7. Exchange is imposed. A fully dynamic cycle with a food substrate and human protease kinetics remain open. Version 0.28 adds a 49-atom pancreatic amylase calculation, a proton transfer readout and an independent recalculation at each exported geometry. Version 0.23 adds two experimental inhibitor contact shells with crystallographic waters. Version 0.22 adds semiempirical scans for three functional groups. Enzyme-bound reaction paths and independent validation remain open. Version 0.21 includes two restrained protein trajectories with pocket playback. Explicit solvent, substrate binding and reactive chemistry remain open. Version 0.20 adds experimental N-terminal brush-border domain traces for two digestive enzymes. Version 0.16 assigns 62 distinct examples from a 98-field gallery. The current catalogue includes 188 name matches, three marker associations, 27 regional references and 1,501 broader tissue references. Exact cell subtype verification, review of field selection and registration to the 3D specimens remain open. Version 0.13 preserves the route position and viewing direction during bowel wall studies. Version 0.12 includes 62 representative profiles, including three upper digestive tract examples. Extend the existing thyroid examples with a licensed, annotated histology series. Link organs, tissue sections, cell types, organelles and molecular structures with explicit scale bars and source boundaries. Expand to other tissues. Use experimentally supported molecular and atomic structures where available. Never imply continuity across unrelated specimens.

## M5 · Physiological models

Version 0.29 compares three nonhuman pancreatic assays on egg-white precipitate within their measured time interval. Version 0.28.1 compares intact salmon protein across four sequential extract assays. Version 0.27.1 adds three cooked rice endpoints and compares two interpolations per regime. Version 0.27 adds a two-stage pasta protein comparator. Version 0.23 applies six pasta preparation fits to intestinal starch conversion. Version 0.22 adds oral starch endpoints, intestinal starch fits, salmon protein kinetics, chicken bond hydrolysis and human trypsin-2 milk protein assays. Version 0.21 introduces three meal-specific gastric reference curves, two lipase benchmarks and separate substrate assays. Matching kinetic and secretion data for individual foods, intestinal transit and each protease remain open. Version 0.20 uses measured kinetic constants for four enzyme and substrate pairs in the terminal starch step. Whole-meal scaling and remaining pathways need independent validation. Version 0.19 adds five meal scenarios, portion-dependent clocks, finite catalytic capacity and secretion histories. Version 0.18 adds reference solid retention, physiological playback, a gastric pH curve and live enzyme routes. Version 0.17 tracks starch, protein and long-chain fat conversion and uptake per fragment, with links to digestive histology. Version 0.16 adds a three-dimensional liquid grid and velocity overlay. Version 0.15 extends the guided swallow and peristaltic waves from 0.14 with an illustrative gastric emptying model, conservative axial liquid transfer and tracking into the jejunum. Quantitative validation, airway coordination, meal-specific pH, measured enzyme kinetics and validated coupling of tissue and fluid mechanics remain open.

Develop synchronized cardiac, respiratory and circulation models with documented units and published validation ranges. Extend to nerve signaling, muscle contraction, digestion, endocrine feedback, cellular metabolism and immune response. Test conservation constraints, pause, time scaling and numerical stability separately.

## M6 · Variation and secondary pathology

Introduce age, height, mass and body composition only within supported cohorts and anatomically tested parameter ranges. Check joint alignment, tissue collisions and organ volumes. Keep pathology opt-in. Validate thyroid examples before adding additional disease models. Publish the constraints and evidence for each scenario.

## Release criteria

Retain source licenses, reproducible builds, geometry checks, browser and packaged desktop tests at each milestone. Record evidence gaps. Completeness and accuracy require separate measurement.
