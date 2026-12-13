# Jaipur Home — maintained first-floor model

[Open the interactive walkthrough](walkthrough.html) · [Download the static GLB](model/jaipur-first-floor.glb) · [Architect layout](architect-layout.pdf)

## Current design

The walkthrough and GLB contain the current architecture, kitchen, living/puja, three bedrooms, bathrooms, utility, store, stairs and terrace. The kitchen includes the D-051/D-052 revision and QA corrections. The common bathroom has the Set 4 Option 1 finishes, shower below W4/exhaust and both short end walls blue; the master bathroom has Set 6 Option 1 finishes. Both showers remain open. Current geometry and material appearance are unchanged by the 13 December storage cleanup.

The [handoff](../../docs/PROJECT_HANDOFF.md), [design state](../../docs/LATEST_COMPLETE_HOUSE_DESIGN.json), [decision log](../../studio-control/decision-log.json) and [RFI register](../../studio-control/rfis.json) describe approved decisions and unresolved site checks. Historical entries in the changelog and decision/QA records refer to their original Git revisions; old screenshots and packages are no longer active files.

## Essential files

- `model/interior.js`: editable scene, mechanisms, viewpoints and controls.
- `model/plan-geometry.json` and `model/plan-data.js`: traced layout and viewer data.
- `model/realism.js`, `model/textures-baked.js`, the three `*-data.js` tile files and their source swatches: active materials.
- `model/three.min.js`, `model/three-postfx.js`, `model/gltf-exporter.js` and the licence: offline runtime.
- `walkthrough.template.html` and `rebuild_walkthrough.py`: standalone viewer build.
- `model/build-tools/`: material generation, geometry checks, export and optional rendering tools.
- Architect PDF, approved kitchen PPT at the repository root, selected material/furniture reference images and ceiling trace: model source evidence.

Run `python3 build_walkthrough.py` from the repository root to rebuild the HTML. The root command delegates to this folder's current builder. Export a new GLB only when geometry/materials change. Renders are generated on demand in the ignored `renders/` folder; the browser's **Save image** control also creates a current view. See [Blender workflow](model/BLENDER-WORKFLOW.md) for optional path-traced output.

No render gallery or cached Blender scene is maintained. The GLB is a static scene; interactive door, wardrobe, puja and dressing controls belong to the walkthrough. Dimensions, hardware, supports, services, ventilation, wet-area details and approvals remain conceptual until the recorded site/vendor/professional checks are resolved.
