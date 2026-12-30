# Architecture

The browser and Electron share a Vite entry point. Electron serves bundled assets through an allowlisted local protocol. The renderer has no Node integration. Scientific links open externally on approved sites.

## Data path

1. tools/prepare.py checks the source GLB hashes, applies hierarchical transforms in metres and preserves node order. The custom reader targets these two pinned assets only. Each overview surface uses a simplified mesh when its area is within 8% of the original. This heuristic does not guarantee shape preservation.
2. tools/metrics.py computes measurements from full detail geometry. Metadata in public/f.json and public/m.json follows geometry order. Filtering by source system recovers each detail file's order.
3. Each gzip stream contains consecutive little-endian records. Two uint32 counts give vertex and triangle totals, followed by float32 XYZ positions and uint32 index triples. The decoder checks record sizes, triangle indices and surface counts and accumulates area-weighted normals. Position and index attributes retain disjoint views of the same decoded buffer.
4. src/body.js owns a camera, controls, scene, raycaster and renderer per reference. Focus or close wheel zoom requests a full system file. Geometry stays resident until reload. A two-worker queue shared by both views limits concurrent fetches and decodes. Worker construction failure falls back to local decoding.
5. src/app.js manages visibility, picking, camera linking, motion time and local notes. src/content.js holds teaching summaries and an idealized follicle diagram. src/navigation.js manages zoom anchors. src/tissue.js modifies the standard lighting shader. src/microscopy.js links selected tissues to local micrographs with independent pan and magnification.

## Comparison constraints

Whole-body views share camera distance and floor alignment. Linked focus uses the larger fit distance across two bounding boxes and distinct centres. Wheel zoom keeps a stable target until the pointer moves. Paired landmarks at the feet, knees, body reference origin, ventricles, cricoid, irises and crown define a piecewise mapping. Matching template triangles use barycentric coordinates. Other paired surfaces use relative positions within bounds. Wheel gestures interpolate distance logarithmically. Region presets fit projected vertices to the viewport. These heuristics are approximate, especially after rotation or manual panning. Same-name or shared ontology matches within the source hierarchy are provisional. The female lower-limb group is displayed with skeletal structures. Clipping cuts visible surfaces without creating solid cross-sections. Notes use origin-local browser storage and have no server sync.

## Rendering and overlays

The regional meshes and supplemental female pelvis load alongside the overview. Their binary layouts follow the same record format. Template keys link corresponding structures independently of array order. The tissue shader varies surface color and roughness. The contact pass in src/contact.js samples nearby depths in screen space, so contributions from off-screen surfaces are unavailable.

## Exterior and microscopy in 0.4

The full skin supplies deterministic hair roots sampled by triangle area. The camera-independent skin masks in src/envelope.js use one bit per voxel in a 384 by 640 by 144 grid. The shader and ray selector use the same coordinates. Combined translucent studies discard fragments outside that mask. Opaque exterior views exclude internal meshes. Isolated studies and sections bypass clipping by the skin mask. This is a display mechanism and does not modify anatomical source meshes.

A spatial hash of coronary surface samples provides a distance attribute for atrial and ventricular shading. Anatomical colors and texture coordinates follow the resting mesh through motion. Generated nerve tubes have separate provenance. The slide viewer links local images and original SVG diagrams on a shared canvas with relative pan and zoom.

## Interaction path in 0.8

Workers inflate overview, mask, supplement and detail files and sample hair on a private copy of the active skin. The decoder computes vertex normals and groups large detail triangle sets by 50 mm spatial cells. Ray casting rejects cells outside the ray before testing the remaining triangles. Styled skin uses conservative expanded bounds. Supplementary layers retain source face order for linked triangle selection.

The atlas schedules one frame for pending changes and continues only during playback, a camera flight or renewed work. Model changes and playback redraw all visible bodies. Camera-only updates reuse the current pose and cuts. They redraw the moving view and its pins, including the peer when linked. Each renderer retains its drawing buffer. When the animation loop stops, its timestamp is discarded so restarting does not advance physiology by the idle interval.

The unlinked comparison test in `tests/camera-redraw.spec.js` counts WebGL clears per canvas, verifies that the idle canvas preserves its pixels, and checks relinking and playback. In a local Edge run at 1440 × 900, 16 synthetic moves produced 32 clears on each canvas before the change and 32 on the moving canvas alone afterward. Wheel flight duration in frames depends on scheduling. The idle canvas also had zero clears during the tested wheel flight. These are work counts for a paused comparison, not a general frame rate estimate.

Rotation, pan and zoom use a single full-resolution render path. Detail loading replaces the original geometry and releases its GPU resources. The same multisampling and contact pass run during motion and at rest. The blend target uses the drawing-buffer dimensions. A pixel regression test compares a held drag with the same camera pose after settling. The benchmark in tests/benchmark.spec.js simulates a short linked camera drag in two modes and reports requestAnimationFrame intervals after warmup. Browser scheduling, GPU, viewport and device load affect the results. It cannot establish a universal speedup.

The exterior view uses deterministic samples and seed-based buckets. The density slider changes the indexed draw range, keeping existing roots stationary. The silhouette is a separate copy of the skin geometry. Nails use projected patches and do not contribute to source measurements.

## Cell studies in 0.8

`src/cellProfiles.js` routes individual surfaces and organ groups to representative profiles. Geometry families, specializations and source annotations are separate. The catalogue uses the deepest available CT column per source row and keys records by normalized name and Cell Ontology ID within each table. An anatomical match includes nested rows below the matching structure. Only one example marker set per record is retained. The catalogue is bundled locally. Source navigation is optional.

## Same-canvas navigation in 0.7

The zoom controller keeps one scale threshold per study. Below it, each viewport blends its macro pass with a local camera in `src/micro3d.js`. The local camera inherits the orbit orientation. At full blend the macro pass is skipped. Each viewport owns one reusable render target and one current instanced tissue model. Changing the tissue family disposes of old geometry and materials. A shared promise loads the packed H01 trace on demand. Linked cameras explicitly synchronize at short distances, where orbit change detection can miss small displacements. Reference images remain opt-in.

## Study transitions in 0.6

Wheel navigation requests the target geometry as the zoom goal crosses the detail threshold. The vertical field is computed at the orbit target plane. The microscopy viewer uses independent image coordinates. Its tissue registry in `src/histology.js` caches illustrated fields with links to cell diagrams. A general connective tissue example covers selections without a specific study.

Run `python tools/routes.py` with NumPy and SciPy to rebuild `src/routes.json` from the local digestive binaries. A graph Laplacian with fixed end rings provides a longitudinal coordinate. The generator averages edge intersections along level sets, smooths the result and checks adjacent endpoints. `src/tract.js` joins the bowel samples with illustrative waypoints, maps distance to a partially straightened axis and interpolates regional profiles. `src/lumenMesh.js` builds one indexed wall with shared rings across all segment boundaries. `src/lumen.js` moves the camera along the same centerline and restricts the draw range to nearby rings. `src/motility.js` evaluates a guided bolus trajectory or periodic regional wave functions. Only visible rings receive position and normal updates from immutable resting buffers. Reset restores every ring, including those outside the current draw range. Manual travel cancels camera tracking while the motion clock remains independent. `src/meal.js` advances `src/fluid.js` at 60 Hz on demand. The solver stores liquid amount per voxel and three face velocities across a moving 5 by 4 cross section. The viewer interpolates surface and velocity samples stored at 10 Hz and food trajectories stored at 60 Hz. Run `node tools/microscopy-coverage.mjs` to regenerate the reference coverage report. `src/mealView.js` interpolates that history at the motion clock, updates a translucent surface and instances the secondary fragments. The primary fragment shares its position with the camera target. The viewer disposes of geometry, material, texture, event handlers and WebGL context on exit.

## Meal chemistry

`src/digestion.js` precomputes a normalized balance for each nutrient and tracer at 60 Hz. Each update uses a physiological time interval from `src/physiology.js` and moves a fraction 1 − exp(−k Δt) of each starting pool one step downstream. The history includes aggregate nutrient balances, fluxes, substrate concentrations, delivery and site inventories. Changing a recipe or portion in `src/food.js` rebuilds only the chemistry history using `src/catalysis.js`. The liquid grid and reference trajectories are reused. `src/enzymePanel.js` reads the same history to display concurrent pathways. The inverse clock maps real-time playback back to the existing tour coordinate. Prescribed solid exit quantiles constrain the last approach to the pylorus. Linear interpolation shares the transport clock so seeking and replay require no reintegration. Chemistry reads the transport trajectories without changing their velocity or the liquid volume. `src/digestionPanel.js` separates whole-meal totals from tracked-fragment annotations and links to offline histology. Returning from a field reconstructs the same study in a paused state.

## Inspection and reference data in 0.27

The neck bundle follows the regional geometry format. A template key participates in the reciprocal register before triangle coordinates can be reused. A crosswalk between different source meshes does not grant shared topology. Section caps reuse buffers and preclassify vertex distances at each plane. The UI retains section bounds during movement and exposes the difference only when both individual cap areas exist.

The active-site viewer reads one vector of partial charges per stored cluster frame. The digestive history allocates two extra columns for pasta. They accumulate the pepsin-only and cumulative protein hydrolysis comparators across trajectories. These columns do not change the normalized nutrient pools.

Version 0.27.1 reserves three additional history columns only for the rice recipe. Each stores a different cooking comparison evaluated at the same fragment exposures. The independent assay slider does not mutate those histories.

## Molecular viewer in 0.28

The pancreatic amylase structure and the water attack scan share the rotatable canvas. The deposited view uses src/amylase.json. The independent scan uses src/amylaseScan.json with the deposited B9D C5 position as its fixed coordinate origin. The audit builds src/amylaseShell.json in that coordinate system. The viewer checks nearest contacts using the sugar and water heavy atoms. Missing bond orders leave gaps in the graph. The coordinate control never advances the meal clock.

## Interaction measurement

Version 0.27.1 was tested in headless Edge at 1440 × 900 on Windows with an AMD Ryzen 7 5700X and an NVIDIA GeForce RTX 3060 installed. The Playwright launch allowed SwiftShader, so the actual rendering backend was not established. In one run of tests/benchmark.spec.js, the median and 95th percentile requestAnimationFrame intervals were 14.4 and 15.5 ms in atlas comparison and 10.6 and 13.5 ms in exterior comparison. The test dispatches synthetic drag input, discards four warmup intervals and measures twenty intervals per view. It does not measure GPU completion, input latency or the cost of loading a new level of detail.

## Detail transitions

The browser Performance API retains the latest measure for each specimen and layer. `atlas:decode:*` measures inflation, normal generation and optional spatial partitioning after fetch. Its detail records compressed fetch time, decoded bytes and whether a worker ran. `atlas:detail:*` spans the full request through geometry installation, including queue time. The install interval excludes deferred hair sampling, measured separately under `atlas:hair:*`. None measures GPU presentation. The loader regression test checks both specimens, source triangle order and agreement with Three.js normals. The queue limits concurrent work without evicting previously installed detail.

## Multi-surface sections

Each view reuses one fill per intersecting selection member. After 140 ms without contour changes, an inline worker merges accepted polygons in a balanced tree. Each node carries its union and the union of both children's overlap sets with their mutual intersection. A change in the contour references cancels pending work and discards the prior overlay. Group totals are never computed by adding individual areas.

Run `python tools/section_groups.py` from the repository root with Shapely 2.1.2 and Node 22 or later. The exporter streams unposed HRA groups to the checker. GEOS uses a spatial index and a union of pairwise intersections to validate multiply covered area. The report is bundled in the desktop package. Third-party notices for the polygon worker are in `public/section-licenses.txt`.

## Acyl enzyme calculations

With the amylase calculation dependencies available and xTB on PATH, run `python tools/trypsin_scan.py` followed by `python tools/amylase_audit.py --trypsin`. The generator checks the 3VPK download against its pinned digest. The audit exports the display shell and frame table. Running the audit without arguments checks 3IJ7. Both models share the minimizer in `tools/xtb_cluster.py`. The UI numbers atoms from one while JSON pair indices start at zero.

### Porcine elastase calculation

Run `python tools/trypsin_scan.py --elastase` followed by `python tools/amylase_audit.py --elastase` with the same RDKit, SciPy and GFN2-xTB environment as the trypsin model. The two proteases share a cluster generator. It checks the PDB digest before selecting chain-specific atoms. For 1QIX the export includes 31 non-water heavy atoms, 34 added hydrogens and a water molecule. The audit resolves the source labels independently and searches chain B for external protein atoms. The crystal water is the last entry in the deposited overlay. The scan pair indices identify its oxygen and the proton in the relay. The larger elastase cluster has different indices from trypsin.
