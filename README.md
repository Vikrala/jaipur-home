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

Keep the current source, runtime libraries, texture inputs, standalone walkthrough, GLB, controlling design references and compact coordination/check records. Generated renders, native Blender caches, concepts, old packages, ZIPs and Git transfer bundles are excluded. Generate previews on demand from the current model; previous deliverables remain in GitHub history. The [storage policy](studio-control/storage-policy.json) documents the retained scope.

The model is for visual coordination. Site measurements, vendor details, structure, services, waterproofing and statutory approvals remain subject to their recorded professional/site checks.

## Local Git storage

Keep the full commit history on GitHub and a shallow, latest-snapshot checkout on this Mac. Keep the text changelog, decisions, RFIs and QA records locally. Use `python3 studio-control/scripts/slim_local_git.py` from an ordinary Terminal to publish pending commits, verify them on the remote, prepare a depth-one clone, and replace only local Git metadata. The utility also removes clean older linked worktrees whose commits are already in the published history. It stops if it finds unique work, ignored local files or a failed network/verification step. Model working files stay in place; no force push is used.

`--check` prints the plan without applying it. Rerun the utility when accumulated local history needs compacting. Fetch only `main` and avoid fetching tags or unshallowing for routine work.
