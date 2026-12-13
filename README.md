# Human Anatomy

An interactive 3D anatomy atlas for the web and Windows x64. Compare female and male reference assemblies, isolate surfaces and inspect their source labels. Version 0.1 is an educational prototype with partial anatomical coverage.

![Two HRA reference assemblies in comparison mode](docs/atlas.png)

The image uses adapted [HuBMAP Human Reference Atlas data](docs/DATA.md), Kristen Browne and Heidi Schlehlein, CC BY 4.0.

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
2. Choose a system name to view it alone. Use the eye to toggle individual layers. Abdominal adipose samples start hidden to expose the bowel. **Restore** reveals hidden surfaces.
3. Search for **Heart**, select **Isolate** and click a chamber. Search also accepts ontology identifiers such as UBERON:0002084. **Focus** loads higher detail. Use the ruler to select two surface points on the same body.
4. Search for **Thyroid gland** and isolate it. Zoom in further or choose **View follicular cells**. The thyroid, enlargement and cellular cross-section are explicitly schematic.
5. Use the play button to animate the heart and lungs. Pause at any time or choose a speed between 0.25× and 4×. Notes stay in this browser profile. Export a text report or a PNG of the view.

## Interpretation

The 948 female and 918 male HRA surfaces include subregions and overlapping surfaces. They do not represent 1,866 distinct organs. Eleven layer controls include a custom illustrative endocrine layer. Twelve groups have short context profiles. Many other parts currently provide source labels and identifiers only. Missing or unmatched parts cannot establish sex differences. Tissue and illustration modes are color treatments of the same geometry.

The atlas has no clinical validation. Motion uses periodic scaling, with no fluid solver or physiological feedback. Surface dimensions describe the models. Do not use them for diagnosis, treatment decisions or patient measurements.

[Roadmap](ROADMAP.md) · [Architecture](ARCHITECTURE.md) · [Data and licenses](docs/DATA.md) · [Scientific sources](docs/SCIENCE.md) · [Changelog](CHANGELOG.md)
