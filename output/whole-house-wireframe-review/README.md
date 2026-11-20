# Whole-house 3D layout review

The **current review set** is `3d-cutaway-ground.png`, `3d-cutaway-first.png`, and `3d-cutaway-terrace.png`. `3d-architectural-cutaways.png` collects them in one image. The walls are cut at 1,372 mm to reveal the room partitions, doors, windows, columns, stair, lift and service spaces. East/road is at the near edge, south is left and north is right. These are 3D review images, not an approved full-house model or construction drawings.

The earlier outer-volume views (`3d-wireframe-*.png`) and exploded floor diagram (`whole-house-wireframe.png`) are **superseded** for layout confirmation; they remain as provenance. The outer-volume views did not expose the internal layout.

## Sources and authority

- Ground-floor working layout: `/Users/kriti/Desktop/new ghar/layouts/Suresh Ji Mantri  27 X 60 EAST PLAN.pdf` (Plan-8, 29 June 2026).
- First-floor working layout: the same PDF (Plan-8, 29 July 2026); later first-floor interior control: `output/jaipur-home/architect-layout.pdf` (revised OP-1, 14 October 2026).
- Terrace layout: `/Users/kriti/Desktop/new ghar/layouts/Suresh Ji Terrace Floor Working layout.pdf` (Plan-8, 29 July 2026).
- Stair levels: `/Users/kriti/Desktop/new ghar/layouts/Suresh Ji Stairs Section.pdf` (nominal first finished floor +3.429 m, second/terrace finished floor +6.782 m relative to ground).
- The previously maintained first-floor model and handoff were read for context only. They were not altered.

The ground-floor and terrace cutaways are visual traces from the Plan-8 working sheets. The first-floor cutaway reads the maintained revised OP-1 geometry (`output/jaipur-home/model/plan-geometry.json`), including its wall and opening schedule. The three source levels are ground at 0, first at about +3.429 m, and terrace at about +6.782 m; the cutaway images isolate each level and do not depict the full storey heights. The terrace hall height, roof, guard, waterproofing and drainage remain unresolved. The ground-floor parking tank is shown as a dashed floor footprint because its vertical construction is unresolved. Ground-floor and terrace openings should be checked against the architect's working drawings before detailed modelling.

Run `build_detailed_cutaways.py` with the bundled Python runtime and Pillow to regenerate the current images. This is an unapproved review artifact; it must not supersede the architect's drawings or the current first-floor model. `build_3d_wireframes.py` and `build_wireframe.py` reproduce the older review images only.
