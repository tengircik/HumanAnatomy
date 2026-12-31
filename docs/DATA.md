# Data attribution

See [cell catalogue credits](CELLS.md) for the 33 ASCT+B distributions included in version 0.8.

## Supplemental esophagus and stomach in 0.12

BodyParts3D, © The Database Center for Life Science (DBCLS). Adapted from the [pinned 4.3 distribution](https://github.com/olivercase/body_parts_3d_api/tree/fd527e6f4daf732fd814314d9257df5877b844bc) under [CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/). The adapted f-foregut.bin and m-foregut.bin retain that license. The esophagus (FJ2563, FMA 7131) and stomach (FJ2564, FMA 7148) use one male template. Both fits are illustrative. The HRA data and software are separate.

Run `python tools/foregut.py` with NumPy and the existing Windows download helper. The script checks source hashes, welds coincident vertices, subdivides and smooths triangles, then applies separate coordinate transforms using the hiatus, gastric impression and duodenum as guides. Each binary stores esophagus then stomach. The transformations preserve neither source scale nor clinical measurements.

## Human cortical trace in 0.7

Shapson-Coe et al., [A petavoxel fragment of human cerebral cortex reconstructed at nanoscale resolution](https://doi.org/10.1126/science.adk4858), Science (2024). The [H01 release](https://h01-release.storage.googleapis.com/data.html) by the Lichtman Lab at Harvard and Google Research distributes the proofread reconstructions under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [segment metadata](https://h01-release.storage.googleapis.com/data/20210601/proofread_104/segment_properties/info) tags 3955003482 as a pyramidal neuron.

To regenerate `src/cortex.bin`, download the [SWC archive](https://h01-release.storage.googleapis.com/data/20210601/proofread_104/skeletons/104_proofread_neurons_swc.zip) and run `python tools/h01.py path/to/archive.zip` with NumPy. The script uses only component `3955003482.0.swc`. It centers on the widest sample, simplifies paths between branches and quantizes coordinates and radii. The renderer uses relative display units, limits branch widths and substitutes a modeled cell body. Surrounding cells, colors and internal structures are illustrative. Keep these credits with adaptations.

## Reference assemblies

Kristen Browne and Heidi Schlehlein (2026). HuBMAP Human Reference Atlas, [3D Reference Object Library](https://humanatlas.io/3d-reference-library), based on the National Library of Medicine Visible Human data.

* [3D Reference Organ Set for United, Female, v1.10](https://doi.org/10.48539/HBM637.DWBM.744)
* [3D Reference Organ Set for United, Male, v1.10](https://doi.org/10.48539/HBM833.WZWN.425)

The HRA data in public/ are distributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes include baking transforms, omitting placental and umbilical groups, welding coincident positions on selected meshes, extracting node metadata, simplifying overview meshes, splitting and compressing geometry, recomputing normals and assigning new colors. No endorsement is implied. Keep attribution with copies. These are composite reference assemblies with partial coverage, including only selected bones, nerves and muscles. Node counts measure selectable surfaces, not independent organs.

To regenerate from pinned source GLBs, install NumPy and fast-simplification 0.2.0 in Python and run `python tools/prepare.py` followed by `python tools/metrics.py`. Expect over 600 MB of downloads. The converter checks both source hashes.


## Additional reference geometry in 0.2

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International. See the [official database terms](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html). The [4.3 distribution used here](https://github.com/olivercase/body_parts_3d_api/tree/fd527e6f4daf732fd814314d9257df5877b844bc) carries [CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/). The adapted arm and gonadal mesh files retain that share-alike license. The code and HRA assets are separate.

- Run `python tools/arms.py` with NumPy and Windows curl to fetch the 230 OBJ files in tools/arms.json and regenerate public/f-arms.bin, public/m-arms.bin and src/arms.json. Each side uses a thin-plate spline fitted to manually estimated control points. Right nerve segments and two right artery segments are reflected from the left and tagged in metadata. Each body contains 261 upper limb surfaces including 31 reflections as of 0.4.
- Run `python tools/gonads.py` to regenerate src/gonads.json. A rigid transform places the bilateral testes and epididymides approximately in the male assembly. No connection to a complete ductal tree is implied.
- Both upper limb overlays originate from a single male template. They support identification and spatial orientation. They are unsuitable for inferring sex-specific biological dimensions. Alignment, contacts and skin containment have not been clinically verified.

## Microscopy files

The following unmodified Wikimedia Commons files are served locally. Each description page links to the original file and license. The viewer rescales the display. No spatial correspondence to the HRA specimen or inference about the sex of a sample is intended.

| File in public/slides | Source | Credit | License |
| --- | --- | --- | --- |
| 0.jpg | [Normal Thyroid cell](https://commons.wikimedia.org/wiki/File:Normal_Thyroid_cell.jpg) | ChronakiDimitra | BY-SA 4.0 |
| 1.jpg | [Histology of Thyroid gland](https://commons.wikimedia.org/wiki/File:Histology_of_Thyroid_gland.jpg) | Bhavya akula | BY-SA 4.0 |
| 2.jpg | [Histology image of testis](https://commons.wikimedia.org/wiki/File:Histology_image_of_testis.jpg) | Bhavya akula | BY-SA 4.0 |
| 6.jpg | [Human cerebellum under a microscope](https://commons.wikimedia.org/wiki/File:Human_cerebellum_under_a_microscope.jpg) | Nicolò Gennari | BY 4.0 |
| 8.jpg | [Liver section](https://commons.wikimedia.org/wiki/File:Liver-H%26E.jpg) | Paulo Abrahamsohn | BY-SA 4.0 |
| 13.jpg | [Kidney cortex](https://commons.wikimedia.org/wiki/File:Histology-kidney.jpg) | Uwe Gille | BY-SA 3.0 |
| 25.jpg | [Histology of thick skin](https://commons.wikimedia.org/wiki/File:Histology_of_thick_skin.jpg) | Bhavya akula | BY-SA 4.0 |
| 26.png | [Lung histology](https://commons.wikimedia.org/wiki/File:Lung_histology_200x_unlabelled.png) | RWhitwam, Michael Hortsch and University of Michigan Medical School | BY-SA 4.0 |
| 31.jpg | [Cardiac muscle](https://commons.wikimedia.org/wiki/File:Cardiac_muscle01.JPG) | Andrea Mazza | BY-SA 3.0 |
| 34.jpg | [Skeletal muscle](https://commons.wikimedia.org/wiki/File:Skeletal_Muscle_Tissue.jpg) | Community College Bioscience | CC0 |

[BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) · [BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/)

## Supplemental assets in 0.5

The male penile study includes three tissue and four vessel surfaces from the same pinned BodyParts3D 4.3 distribution, DBCLS, CC BY-SA 2.1 Japan. Run `python tools/penis.py` to download, transform and pack them. The supplemental structures are approximately positioned. The HRA urethra is a separate reference.

Run `python tools/nails.py` after preparing both full HRA skin files. It projects manually placed illustrative grids onto the HRA v1.10 skin surfaces. The resulting coordinates in src/nails.json and the runtime styled HRA silhouette retain the HRA attribution and CC BY 4.0 license above.

For the fitted arms and regions, install NumPy and SciPy. Run tools/arms.py and tools/regions.py to produce fresh BodyParts3D layers, then run tools/fit.py once with the HRA envelope files present. It overwrites those four supplemental binary layers with registration adjustments and inward soft-tissue offsets. Rebuild from the source layers before applying the fit again. The adapted layers retain their share-alike license. Surface fitting uses approximate constraints and does not validate organ contact or individual proportions.

## Additional assets in 0.4

The expanded arm manifests retain the BodyParts3D 4.3 license above. The two envelope binaries are derived from the HRA v1.10 skin surfaces under CC BY 4.0. Run `python tools/envelope.py` after preparing both full-resolution references to rasterize, bit-pack and compress them.

Scalp, brow, facial and limb hair, surface colors, cell and follicle illustrations, and lower limb nerve paths are generated teaching aids. The cell diagrams are original drawings. No new specimen images were added. See [scientific scope](SCIENCE.md) for sources and limitations.

## Regional reference geometry in 0.3

Run python tools/regions.py to rebuild public/f-regions.bin, public/m-regions.bin and their metadata from tools/regions.json and the BodyParts3D 4.3 distribution credited above. These adaptations retain CC BY-SA 2.1 Japan. We converted axes and units, transformed the skull and thorax, and interpolated offsets, rotations and scale along each lower limb. The shared male template contributes 52 foot bones, 124 muscle and connective tissue surfaces, 63 vessels and 18 skull surfaces per reference. Thoracic additions include 44 surfaces per reference and two more for the male assembly.

Run python tools/pelvis.py to rebuild public/f-pelvis.bin and src/pelvis.json from the hash-checked [HuBMAP HRA United Female v1.5 GLB](https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.5/assets/3d-vh-f-united.glb), CC BY 4.0 under the HRA attribution above. We extracted and compressed eight bilateral pubic and ischial surfaces with their original assembly transforms. These supplement v1.10 and retain a separate provenance flag.

## Bowel routes and adipose overlay in 0.6

The route coordinates in `src/routes.json` and model surface generated by `src/adipose.js` derive from the HRA v1.10 female and male reference sets credited above under CC BY 4.0. The former uses interpolated contours from digestive meshes. The latter crops and offsets overview skin. No thickness measurements or patient-specific data were added. The microscopic drawings and lumen texture are original illustrations.

## Brush-border crystal structures

The [wwPDB archive](https://www.wwpdb.org/about/usage-policies) distributes coordinate data under CC0 1.0. Run `python tools/brush_border.py` to regenerate `src/brushStructures.json` from the deposited PDB files using the Python standard library. The extractor keeps observed protein alpha carbons and inhibitor positions in angstroms, using blank and primary alternate locations.

- [2QMJ](https://doi.org/10.2210/pdb2QMJ/pdb), human maltase-glucoamylase N-terminal domain, chain A with acarbose residues GLC and AC1 on chain B. X-ray resolution 1.90 angstroms. [Sim et al.](https://doi.org/10.1016/j.jmb.2007.10.069)
- [3LPP](https://doi.org/10.2210/pdb3LPP/pdb), human sucrase-isomaltase N-terminal domain, chain B with kotalanol KTL on chain B. X-ray resolution 2.15 angstroms. [Sim et al.](https://doi.org/10.1074/jbc.M109.078980)

### Molecular trajectory data

The two protein-only trajectories derive from the same structures. Rebuild them with `python tools/pocket_md.py` in a separate environment with Python 3.13, OpenMM 8.6.1, PDBFixer 1.12.0 and NumPy 2.5.5. The script uses local PDB files under `release/` if available, otherwise downloads the archive entries. See [OpenMM](https://openmm.org/) and [PDBFixer](https://github.com/openmm/pdbfixer). Fixed seeds aid repeatability but minimization, hardware and parallel force accumulation can change the trajectory.

The renderer breaks the backbone trace across distances greater than or equal to 4.4 angstroms. Its orthographic scale bar measures projected distance. Colors distinguish the domains and inhibitors. Backbone thickness and marker radii are display choices.

## Neck surfaces and correspondence in 0.27

The adapted f-neck.bin and m-neck.bin assets retain [CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/). Credit BodyParts3D, © The Database Center for Life Science. The [4.3 mirror](https://github.com/olivercase/body_parts_3d_api/tree/fd527e6f4daf732fd814314d9257df5877b844bc) supplies the male template for both bodies. Run `python tools/neck.py` after generating the HRA respiratory and envelope files. Dependencies include NumPy, SciPy, trimesh 5.2.5 and python-fcl 0.7.0.11. The ten OBJ checksums are in tools/neck.json. FJ3670–76 preserve separate FMA identifiers. The converter subdivides long edges, bends the template around each airway and rejects collisions with the reference trachea and the thyroid and cricoid cartilages.

Run `python tools/neck_audit.py` to reproduce [the contact and boundary inventory](neck-audit.csv) directly from the distributed binaries.

Run `node tools/template-check.mjs` to compare ordered face arrays in 569 arm, regional and neck pairs (1,605,531 triangles). This test excludes anatomy outside those supplements. FJ3178 and FJ3290 lack female copies in these layers. The proposed match from female HRA manubrium UBERON:2001553 to male FJ3290 uses the [UBERON:0002205](https://www.ebi.ac.uk/ols4/ontologies/uberon/classes/http%253A%252F%252Fpurl.obolibrary.org%252Fobo%252FUBERON_0002205) cross-reference to FMA:7486. Both source terms remain visible. This local exception requires anatomical review.

## Pancreatic amylase intermediate

[Zhang et al., 3IJ7](https://www.rcsb.org/structure/3IJ7) supplies the experimental coordinates ([publication](https://pubmed.ncbi.nlm.nih.gov/19803533/), [wwPDB terms](https://www.wwpdb.org/about/usage-policies)). Rebuild src/amylase.json with `python tools/amylase.py`. The SHA-256 check pins the legacy PDB file. The selection includes chain A residues 197, 233 and 300 and all three chain B sugars. The viewer omits the rest of the protein, other ligands and solvent. Connectivity uses CONECT records for the analogue and standard covalent connectivity within each amino acid. Retain the deposited atom names when comparing coordinates, particularly B9D C5.

## Allen orbital gyrus correspondence

The female and male assemblies both contain four surfaces labeled UBERON:0002644. The export retains this parent term and the original source name. The sharedTemplate column identifies the anterior and posterior subdivisions within the matching left or right hemisphere paths. No new ontology terms are inferred. At both overview and full resolution the corresponding index arrays are identical. The range of coordinate differences along each axis is below 0.000001 m after accounting for a constant translation. The tests in tests/orbital.spec.js check these constraints and reject duplicate assignments. The surface inspector omits a sex difference for these shared reconstructions. Independent anatomical review is pending.

## Shared surfaces and subdivisions (0.30.1)

Run `node tools/shared-surfaces.mjs` from the repository root to regenerate the shared surface inventory. The audit uses full-detail reference meshes before animation. It requires unique matches on source group, system, identifier field and triangle index data. For each axis the range of displacements between corresponding vertices must be below 1 μm. The exported spread is the largest of these ranges rounded to nanometres. An empty spread means the test did not establish shared geometry. It does not establish independence.

There are 282 Allen brain pairs, 14 eye pairs and five extraocular muscle pairs. A translated copy supplies no independent evidence of sex differences. The seven lung hilum pairs and twelve pelvic bone pairs use additional source path distinctions for correspondence, including eight female pelvic surfaces from the earlier supplement. These remain candidate matches pending anatomical review.

## Elastase coordinate source

[Protein Data Bank entry 1QIX](https://doi.org/10.2210/pdb1QIX/pdb) supplies the porcine enzyme in chain B, the peptide in chain A and the water coordinate used in the deacylation model. The source digest and exact atom names are in `tools/trypsin_scan.py`. See [RCSB data usage policies](https://www.rcsb.org/pages/policies) and the [original study](https://doi.org/10.1038/nsb0697-456). Computed trajectories, fitted hydrogens and partial charges are derived model outputs.

## Vessel series in 0.34.23

Choose **Vessel series** in the region menu. Use the surface selector to inspect an individual record or restore the set. Switching directly from a single member to the other body opens the corresponding set. The register and CSV retain the individual ambiguity flags. The text report includes all source members regardless of visibility.

| Series | HRA source accession | Female indices | Male indices |
| --- | --- | --- | --- |
| Sigmoid arteries | UBERON:0035180 | 675, 676, 677 | 633, 634, 635 |
| Sigmoid veins | FMA:15395 | 660, 661, 663 | 609 |
| Left coronary diagonal branches | FMA:3860 | 712 | 656, 659 |

The classifier checks the assembly, system, exact source label, accession, parent hierarchy and leaf. The female venous B record sits directly under the large intestine veins. The other two have a sigmoid vein parent. The male coronary paths include an extra cardiac artery level. Counts reflect source segmentation. Surface medians use finite positive reference areas in cm². Different segment boundaries and unverified branch identities preclude individual comparisons based on matching suffixes or inferred sex differences.

## Reference correspondence in 0.32.1

The HRA paths in the bundled metadata remain unchanged. The knee lookup accepts the additional lower limb folder in the male assembly and checks laterality before grouping. Condyle subdivisions use the facet labels. The vessel A/B distinction is limited to five named vessels with matching identifiers and source paths. The full-detail bounding box centers have the same vertical order in each assembly. This test also checks the bladder dome and base. It cannot establish equal segment boundaries.

Eight candidate pairs use exact paths and assembly-specific accession checks. Four vein records carry artery labels and two male bronchial records disagree with the proposed segment. The inspector exposes both labels. The register CSV preserves sourcePart, series, pathCandidate and warning. The superior rectal artery has no accepted counterpart.

Renal series require matching class, side, accession and parent path. The median uses positive finite reference areas in cm² and includes hidden surfaces. Counts are mesh counts. The same letter on two renal surfaces provides insufficient evidence for pairing. Independent anatomical review remains open.

## Trypsin inhibitor interface

[Protein Data Bank entry 2PTC](https://doi.org/10.2210/pdb2PTC/pdb) supplies bovine trypsin chain E and inhibitor chain I. See the [structure record](https://www.rcsb.org/structure/2PTC) and [RCSB usage policies](https://www.rcsb.org/pages/policies). The generator in `tools/acylation_scan.py` pins the input SHA-256 digest and enumerates the retained atoms. Cyan reference positions are translations of deposited coordinates. Added hydrogens, reaction frames, bond orders and charges are computational results.

## Two-stage comparison structures

[2AGE](https://www.rcsb.org/structure/2AGE) provides an experimental bovine trypsin acyl enzyme with a different ligand and water X 526. [3FP7](https://www.rcsb.org/structure/3FP7) provides cleaved BPTI bound to inactive rat trypsin S195A. The generator `tools/trypsin_references.py` checks file hashes for both entries and 2PTC before computing rigid transforms. See [RCSB usage policies](https://www.rcsb.org/pages/policies) and the [study of peptide resynthesis](https://pmc.ncbi.nlm.nih.gov/articles/PMC2708782/). Coordinates are derived from deposited heavy atoms. None of these records supplies a trajectory.

## Liver surface study and regional correspondence in 0.34.1

The register now contains 1,407 reciprocal candidates. The previous 1,399 associations are unchanged. Eight new pairs are keyed to exact records in the two shipped assemblies. Numbers are one-based surface indices.

| Region | Female | Male | Basis |
| --- | --- | --- | --- |
| Abdominal fat near umbilicus, right upper quadrant, left upper quadrant | 1, 2, 3 | 3, 2, 1 | Identical site paths. Only male records have an accession. |
| Caudate | 479 | 444 | UBERON:0001117 and matching label. The female path places it under the right lobe. |
| Left lateral superior candidate | 471 | 450 | Conflicting female name. Both source groups are lateral and the patches lie above the anterolateral surfaces. |
| Left medial superior candidate | 472 | 451 | Medial parent and superior location, different spellings. |
| Inferior rectal veins, left and right | 652, 653 | 617, 618 | Same side-specific path. The female records use a broader term. |

The liver view uses the [Couinaud segment scheme](https://radiologyassistant.nl/abdomen/liver/segmental-anatomy) as a teaching key. The two source assemblies store a separate quadrate patch under the inferior medial segment. It is included to preserve source edges. It is not an additional numbered territory. Slots II and IVa use source parent groups and bounding-box ordering. For II the inspector displays both surface names and suppresses measurement differences. Segment boundaries have no independent portal vessel registration. The rendered patches do not enclose individual segment volumes.

Reproduce the [liver area checks](liver-sections.csv) with `python tools/section_groups.py --parts` using Shapely 2. Each of the three axes is sampled at 25%, 50% and 75% of the full-detail surface extent before motion. Shared fills span multiple surfaces and convey no internal boundaries. The broader [region audit](section-parts.csv) records these single contours as “Not multiple” because no inter-contour union is required.

Version 0.34.9 closes three additional male contours. The check accepts only uniquely paired, oppositely directed boundary edges at three reviewed male HRA source interfaces. Both edge endpoints and the plane intersection must agree within 3 μm. The endpoint discrepancy must also fit within 1% of the shorter edge. Each accepted pair shares a midpoint in the planar contour. The source meshes retain their original vertices. GEOS polygonizes independently intersected triangle segments using these same planar corrections. Sixteen of 18 sampled cuts close with agreement on area (nine female and seven male). The largest recorded gap is 2.496 μm. The sagittal and frontal male cuts at 75% still have unresolved edges and their areas remain blank.

Version 0.34.13 permits up to 25 μm on two directed male boundary pairs only. Caudate 1413→320 opposes posterolateral 134→135. Anterolateral 847→419 opposes quadrate 333→334. Indices are zero-based within each full-detail source patch. The test checks six consecutive boundary edges on each side in opposite order. The 1% edge-length limit, unique correspondence and cut-distance checks still apply. All other eligible pairs retain the 3 μm limit.

### Male liver boundaries in 0.34.25

The [slider sweep](liver-sweep.csv) now records 2,682 joined male positions, 166 individual closures and 149 open positions. All 91 changes from 0.34.21 went from open to joined. Female results are unchanged. Among 1,023 corrected positions the maximum area of the symmetric difference against direct GEOS connectors was 0.000734 cm². This is a numerical consistency check on static source geometry. Moving cuts and anatomical validity require separate review.

The [pair generator](../tools/liver-pairs.mjs) retains the reversed chain and nearest-neighbor checks below. Sixteen additional pairs pass a near-translation test. The difference between corresponding edge vectors must be at most 4% of the shorter length and the endpoint gap must be less than half that length. The 75 µm absolute cap applies at both endpoints and at the cut.

Five [directed subedge combinations](../src/liverSeams.js) are checked separately. Two residual boundary triangles span three patches apiece. A third interface has only one reviewed subedge. An exact shared endpoint is required. The other short-edge vertex must project strictly inside the long edge within 75 µm. The same limit applies to cut separation. Each check uses the current geometry. Ambiguous joins and crossings still prevent the fill.

### Male liver boundaries in 0.34.21

Run `node tools/liver-pairs.mjs` before the slider sweep to rebuild the [directed edge list](../src/maleLiverPairs.json). Removing exactly opposing edges leaves 179 directed edges. Across different patches the generator requires reciprocal unique nearest vertices at both ends, reversed orientation and a continuation of the reversed chain on at least one side. For the 67 eligible pairs, the endpoint gaps must stay within both 75 µm and 3% of the shorter edge. At runtime the cut intersections must also lie within 75 µm. The original 3 µm rule remains available at junctions on three patch interfaces. These bounds are numerical choices for the deposited geometry. They do not establish anatomical accuracy.

Before midpoint alignment the viewer checks the raw traces and direct connectors for crossings. For example, the male coronal cut at 62.9% remains open. The audit separately constructs a GEOS polygon with direct connectors between unique raw endpoints. Across 932 corrected positions the largest symmetric difference from midpoint alignment was 0.000734 cm², below the 0.001 cm² review threshold. This measures sensitivity to the joining method on the same source data.

Of the 2,997 male positions, 2,591 now include joined fills, 166 close individually and 240 remain open. All previously closed positions remain closed in both assemblies. The following section describes the earlier baseline.

### Liver slider sweep in 0.34.20

Run `python tools/liver_sweep.py` with Shapely 2 to regenerate the [inclusive position ranges](liver-sweep.csv). Each axis uses the full-detail, unposed extent of the ten liver patches. Percentages run from 0.1 through 99.9 in steps of 0.1. The two tangent endpoints are excluded. A joined position has at least one composite fill and no outstanding trace. Each such fill is checked against GEOS area and symmetric difference using the independently intersected segments after runtime seam alignment. Single surfaces closed individually without a composite. These positions do not undergo the composite area check. Open means at least one trace is unresolved, even if other fills succeed.

Two directed edges on the female caudate patch, 2669→2671→2746, oppose 252→254→151 on the left anterolateral patch. The middle vertices differ by about 2.35 × 10⁻¹¹ m. Only these two pairs can use a 1 nm tolerance on both edge endpoints and the cut intersection. This closes 12 sagittal, seven transverse and eight coronal positions. Across the female assembly 2,813 positions use joined contours and 184 close individually. The male assembly has 2,097 joined, 166 individual and 734 open positions. Motion, arbitrary orientations and clinical accuracy are outside this check.

### Three-position liver check

All 18 sampled cuts now close. The additional GEOS check connects unique raw endpoints within 25 μm by straight lines independently of the runtime seam mapping. It requires complete boundary coverage. The largest symmetric difference between this fill and the midpoint fill was 0.000048692 cm². This tests sensitivity to the closure method on the sampled planes only. It does not validate anatomical boundaries or unsampled cuts.

## Lung segment correspondence in 0.34.12

[TA2 part 3, entries 3285–3314](https://cdn.dal.ca/content/dam/dalhousie/pdf/library/FIPAT/TA2/FIPAT-TA2-Part-3.pdf#page=19) supplies terms for 35 surfaces. The atlas separates left apical and posterior surfaces, so neither receives the combined apicoposterior term.

Female #740 (FMA:7380) and male #710 (FMA:7508) form a provisional left lower-lobe pair. The latter has a segment path with the deposited spelling “posetrior” but a bronchus label. Its area is 161.69 cm² compared with 37.62 cm² for the separately deposited male airway #745. Area alone cannot establish identity. The exact paths and source fields constrain navigation to the pinned records. The female #780 and male #745 airway pair remains independent. No ontology equivalence or clinical measurement is inferred.
