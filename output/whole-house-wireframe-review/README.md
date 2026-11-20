# Whole-house wireframe review image

`whole-house-wireframe.png` is an exploded, diagrammatic illustration for the client's confirmation of the house layout. It is not an approved 3D model, measured drawing, structural design, or construction document. Room envelopes and the vertical separation between plates are schematic; labels identify the intended spatial relationships.

## Sources and authority

- Ground-floor working layout: `/Users/kriti/Desktop/new ghar/layouts/Suresh Ji Mantri  27 X 60 EAST PLAN.pdf` (Plan-8, 29 June 2026).
- First-floor working layout: the same PDF (Plan-8, 29 July 2026); later first-floor interior control: `output/jaipur-home/architect-layout.pdf` (revised OP-1, 14 October 2026).
- Terrace layout: `/Users/kriti/Desktop/new ghar/layouts/Suresh Ji Terrace Floor Working layout.pdf` (Plan-8, 29 July 2026).
- Stair levels: `/Users/kriti/Desktop/new ghar/layouts/Suresh Ji Stairs Section.pdf` (nominal first finished floor +3.429 m, second/terrace finished floor +6.782 m relative to ground).
- The previously maintained first-floor model and handoff were read for context only. They were not altered.

The diagram shows the east road/front at the near edge, south at the left plot edge, and north at the right plot edge. It omits actual wall thickness, precise door/window placement, facade treatments, structural member sizing, terrace waterproofing/drainage, edge protection, and the vertical construction of the parking-area tank. These require the controlling drawings and site checks before detailed modelling or execution.

Run `build_wireframe.py` with the bundled Python runtime and Pillow to regenerate the PNG. This is an unapproved review artifact; it must not supersede the architect's drawings or the current first-floor model.
