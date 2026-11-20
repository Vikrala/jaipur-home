# Whole-house wireframe review image

The **current review set** is `3d-wireframe-front-east.png`, `3d-wireframe-rear-west.png`, `3d-wireframe-south-side.png`, and `3d-wireframe-roof-oblique.png`. `3d-wireframe-four-views.png` is the contact sheet. These are projected from one simple 3D wireframe in `build_3d_wireframes.py` and show the building volume from four directions. They are not an approved full-house 3D model, measured drawings, structural design, or construction documents.

The earlier `whole-house-wireframe.png` was an exploded floor diagram. It is **superseded** for this review because the client asked for actual 3D wireframe images. It remains here as provenance only.

## Sources and authority

- Ground-floor working layout: `/Users/kriti/Desktop/new ghar/layouts/Suresh Ji Mantri  27 X 60 EAST PLAN.pdf` (Plan-8, 29 June 2026).
- First-floor working layout: the same PDF (Plan-8, 29 July 2026); later first-floor interior control: `output/jaipur-home/architect-layout.pdf` (revised OP-1, 14 October 2026).
- Terrace layout: `/Users/kriti/Desktop/new ghar/layouts/Suresh Ji Terrace Floor Working layout.pdf` (Plan-8, 29 July 2026).
- Stair levels: `/Users/kriti/Desktop/new ghar/layouts/Suresh Ji Stairs Section.pdf` (nominal first finished floor +3.429 m, second/terrace finished floor +6.782 m relative to ground).
- The previously maintained first-floor model and handoff were read for context only. They were not altered.

The images show east/road as the front, south as the left plot edge in plan, and north as the right plot edge. The three source levels are ground at 0, first at about +3.429 m, and terrace at about +6.782 m. The terrace hall top is a **visual-only height** chosen to show a roof volume; no measured terrace room height was supplied. Dashed lines indicate unresolved rail/guard or stair-head details. The geometry is simplified: actual wall thickness, precise door/window placement, facade treatments, structural member sizing, terrace waterproofing/drainage, edge protection, and the vertical construction of the parking-area tank are omitted. These require the controlling drawings and site checks before detailed modelling or execution.

Run `build_3d_wireframes.py` with the bundled Python runtime and Pillow to regenerate the current images. This is an unapproved review artifact; it must not supersede the architect's drawings or the current first-floor model. `build_wireframe.py` reproduces the older exploded floor diagram only.
