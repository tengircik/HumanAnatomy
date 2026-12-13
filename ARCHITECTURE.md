# Architecture

The browser and Electron share a Vite entry point. Electron serves bundled assets through an allowlisted local protocol. The renderer has no Node integration. Scientific links open externally on approved sites.

## Data path

1. tools/prepare.py checks the source GLB hashes, applies hierarchical transforms in metres and preserves node order. The custom reader targets these two pinned assets only. Each overview surface uses a simplified mesh when its area is within 8% of the original. This heuristic does not guarantee shape preservation.
2. tools/metrics.py computes measurements from full detail geometry. Metadata in public/f.json and public/m.json follows geometry order. Filtering by source system recovers each detail file's order.
3. Each gzip stream contains consecutive little-endian records. Two uint32 counts give vertex and triangle totals, followed by float32 XYZ positions and uint32 index triples. Normals are recomputed in Three.js.
4. src/body.js owns a camera, controls, scene, raycaster and renderer per reference. Focus or close wheel zoom requests a full system file. Geometry stays resident until reload. Synchronous decoding can stall interaction on slow hardware.
5. src/app.js manages visibility, picking, camera linking, motion time and local notes. src/content.js holds teaching summaries and an idealized follicle diagram.

## Comparison constraints

Whole-body views share camera distance and floor alignment. Focus fits each bounding box independently, so apparent size in focused views is unsuitable for quantitative comparison. Same-name or shared ontology matches within the source hierarchy are provisional. The female lower-limb group is displayed with skeletal structures. Clipping cuts visible surfaces without creating solid cross-sections. Notes use origin-local browser storage and have no server sync.
