# Data attribution

Kristen Browne and Heidi Schlehlein (2026). HuBMAP Human Reference Atlas, [3D Reference Object Library](https://humanatlas.io/3d-reference-library), based on the National Library of Medicine Visible Human data.

* [3D Reference Organ Set for United, Female, v1.10](https://doi.org/10.48539/HBM637.DWBM.744)
* [3D Reference Organ Set for United, Male, v1.10](https://doi.org/10.48539/HBM833.WZWN.425)

The HRA data in public/ are distributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes include baking transforms, omitting placental and umbilical groups, welding coincident positions on selected meshes, extracting node metadata, simplifying overview meshes, splitting and compressing geometry, recomputing normals and assigning new colors. No endorsement is implied. Keep attribution with copies. These are composite reference assemblies with partial coverage, including only selected bones, nerves and muscles. Node counts measure selectable surfaces, not independent organs. The application adds a separate illustrative thyroid.

To regenerate from pinned source GLBs, install NumPy and fast-simplification 0.2.0 in Python and run `python tools/prepare.py` followed by `python tools/metrics.py`. Expect over 600 MB of downloads. The converter checks both source hashes.


