# Jaipur Home — current 3D model

Open the [offline walkthrough](output/jaipur-home/walkthrough.html) to explore the current first-floor home, change views and lighting, and operate the storage controls. Download the file to run it locally; GitHub displays its source. The [GLB](output/jaipur-home/model/jaipur-first-floor.glb) is the static 3D scene in metres.

The editable model lives only in `output/jaipur-home/`. [Model notes](output/jaipur-home/README.md), [current handoff](docs/PROJECT_HANDOFF.md), [design state](docs/LATEST_COMPLETE_HOUSE_DESIGN.json) and [open RFIs](studio-control/rfis.json) carry the design context. The [architect layout](output/jaipur-home/architect-layout.pdf) and traced geometry govern constructed dimensions; later approved decisions are recorded in the decision log.

## Rebuild

Edit `output/jaipur-home/model/interior.js` and run:

```sh
python3 build_walkthrough.py
```

The builder includes the current floor and both bathroom tile textures. Geometry or material changes also require a fresh GLB export from the walkthrough's **Download model** control and focused checks. `build_geometry.py` records the architect trace; do not use it to override later approved opening or layout corrections without reviewing the current geometry.

## Storage

Keep the current source, runtime libraries, texture inputs, standalone walkthrough, GLB, controlling design references and compact coordination/check records. Generated renders, native Blender caches, concepts, old packages, ZIPs and Git transfer bundles are excluded. Generate previews on demand from the current model; previous deliverables remain in Git history. The [storage policy](studio-control/storage-policy.json) documents the retained scope.

The model is for visual coordination. Site measurements, vendor details, structure, services, waterproofing and statutory approvals remain subject to their recorded professional/site checks.
