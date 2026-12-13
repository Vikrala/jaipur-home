# Jaipur Home 3D Model - Change Log

## 13 December 2026 — Keep full history on GitHub, shallow history on the Mac

- Retain local text change/decision/QA/RFI records. Keep the full existing Git commit graph on GitHub; no force push or remote history rewrite.
- Add a repeatable local storage utility that pushes pending commits, verifies the remote, independently checks a depth-one clone and swaps only local Git metadata. Remove clean, remote-backed older worktrees and the obsolete transfer repository after validation; stop for any unique work or ignored local files.
- Five disposable-repository checks pass: ordinary checkout, unpublished cleanup in a transfer repository, dirty linked worktree, ignored linked files and unpublished branch. Preparation does not claim that the managed session has replaced its protected original `.git` directory.

## 13 December 2026 — Keep only the maintained model and its dependencies

- Removed old concepts, generated renders/realistic images, draft and duplicate packages, ZIPs/transfer bundles, superseded drawing exports, stale gallery scripts and cached Blender scenes. Previous tracked artifacts remain in Git history at `895abc1` and earlier.
- Retained current walkthrough/GLB, editable scene, all active texture inputs, runtime libraries, architect/PPT sources, selected material/furniture references, build/check tools and compact coordination records. The 22 protected model/source/material files retain identical SHA-256 hashes.
- Replaced the old gallery with links to the current model; consolidated active handoff/model notes; removed missing artifacts from the active manifest. Corrected the root walkthrough command to delegate to the maintained builder, including current floor/common/master tile data.
- Added storage exclusions for regenerated images, draft packages, transfer bundles and Blender caches. Geometry, materials, interaction, approved decisions and all site/professional holds are unchanged.

## 13 December 2026 — Master bathroom: Set 6 Option 1 selected

- Applied the client's selected Set 6 layout directly to the maintained model. A dark brown/amber 610 × 1,220 mm portrait focus tile covers the full long shower/vanity wall and concealed cistern face; pale beige tile covers the other walls, washing niche and floor. Removed the old green shower mosaic and octagon floor, while retaining the open shower, linear drain, WC, washer, mirror, window, geyser and room geometry. Silver shower, basin, WC and accessory hardware follows the client's washroom direction. Embedded two derived visual swatches in the standalone walkthrough and rebuilt the full GLB. Actual-model [entry](renders/bath-master-set6-entry.png), [vanity](renders/bath-master-set6-vanity.png) and [washing-niche](renders/bath-master-set6-washing-niche.png) views, [browser audit](model/master-bath-set6-checks.json) and [GLB preservation check](model/master-bath-set6-preservation-checks.json) document the change. Delivered sample, wet grip, waterproofing, floor falls, drain and wet-area services remain under RFI-004/005/013.

## 13 December 2026 — Common bathroom shower and end-wall correction

- Moved the shower fittings and its floor drain from the short south end wall to the long east wall, directly below the W4/exhaust opening, and added the Set 4 deep-blue focus finish to the opposite north end wall. Both short end walls now carry the blue tile; both long walls and the cistern enclosure stay white/cyan veined. Rebuilt the standalone walkthrough and full GLB, with new [shower](renders/bath-common-set4-corrected-shower.png) and [opposite-wall](renders/bath-common-set4-corrected-opposite-wall.png) actual-model views. [Browser audit](model/common-bath-set4-layout-correction-checks.json) verifies the exhaust/shower alignment, materials and no glass; [GLB preservation comparison](model/common-bath-set4-layout-correction-preservation-checks.json) confirms all other geometry and transforms preserved. RFI-004 still holds execution checks.

## 13 December 2026 — Bathroom 2 / common bathroom: Set 4 Option 1 selected

- Applied the client's final choice directly to the maintained model: the entire short shower end wall uses the deep mineral-blue Set 4 focus tile; all other walls, including around W4/D5 and the concealed cistern block, use white tile with cyan-blue veins; the floor uses the pale blue Set 4 tile. Model tile module is 610 × 1,220 mm, portrait on walls. Kept silver fittings, vanity, WC, exhaust, square drain, door and the open shower without a glass screen. Generated three clean visual tile swatches from the approved Set 4 concept references and embedded them in the standalone walkthrough; rebuilt the whole GLB. Added a shower-facing walkthrough camera and captured [shower](renders/bath-common-set4-shower-wall.png) and [reverse](renders/bath-common-set4-wc-vanity.png) actual-model views. [Browser check](model/common-bath-set4-checks.json) confirms material assignments, no glass, master-bath finish preservation and no page errors. [GLB preservation check](model/common-bath-set4-preservation-checks.json) confirms 2,896 other node geometry/transform signatures unchanged; four former decorative joint overlays were removed for the 2 × 4 ft Set 4 layout. Render colour/print is approximate; site sample, wet slip, waterproofing, floor falls, drain and threshold remain under RFI-004. The older Blender common-bath still is stale.

## 10 December 2026 — Common bathroom tile study, Sets 1–8

- Added three open-shower placement views for each of tile Sets 1–7 to match the approved Set 8 comparison: full short shower wall, one 610 mm strip behind the shower, or full long vanity/WC wall. Created seven 3,192 × 1,810 px set sheets and a combined eight-set overview. [Index and material map](concepts/common-bathroom-all-8-sets-2026-12-10.md). Corrected Set 1's printed focus motif to run vertically; kept Set 3's small rectangles horizontal and Set 5's relief squares at the corrected small scale. Silver fittings, set-specific floors and no glass are consistent across the views. Concept images only: maintained model tile finishes are unchanged until a set/placement is selected. RFI-004 remains open for wet floor performance and drainage.

## 10 December 2026 — Common bathroom open shower and Set 8 concept comparison

- Removed only the common shower's clear screen and metal support from `model/interior.js`; rebuilt `walkthrough.html` and the whole GLB. Browser scene check found the shower and square drain but no screen/support, with no page errors. GLB node/mesh comparison against the prior file found precisely the screen and support removed; other named nodes were preserved. [Model view](renders/bath-common-open-shower.png) confirms the open shower visually. The older saved Blender common-bathroom still is stale for this room until that scene is rebuilt.
- Corrected the Set 8 common-bathroom comparison to show three visibly distinct focus-tile placements with no glass: full shower end wall, one 610 mm wide strip behind the shower, or the long vanity/WC wall. The [comparison sheet](concepts/common-bathroom-set-8-three-distinct-open-shower-options-2026-12-10.png) is illustrative; the maintained model's tile finish is unchanged until one placement is selected. Site execution remains held under RFI-004 for the fully wet floor, drain/falls, waterproofing and wet grip of the beige tile.

## 9 December 2026 — Kitchen Blender day and night views

- Rebuilt `model/jaipur-home.blend` from the current D-051/D-052 GLB and rendered five kitchen angles in daylight and at night, 1440 × 960, 32 Cycles samples. The added straight-on view frames the complete window wall from W8 through W7, including lofts, base cabinets, floor and returns. The window-wall loft LEDs have matching render lights; no source geometry changed. [Kitchen index](renders/BLENDER-KITCHEN-IMAGES.md) and contact sheet list all ten stills. Reopen audit: source hash matches, 2,698/2,698 mesh instances, 21 cameras, 64 packed textures; ten image dimensions and hashes verified. Other room stills remain at D-050. Site/product/lighting holds remain RFI-014 and RFI-022–024; E-05, R1 layout and furnished plan are still stale for the kitchen.

## 9 December 2026 — Kitchen QA and fixes (QA-KITCHEN-2026-12-09)

- QA-KITCHEN-2026-12-09, 9 December 2026: three read-only QA agents (site execution, resident use, records), routed to claude-sonnet-5-5 at medium effort, standard tier. Model fixes from QA: the cooktop now stands on the worktop surface (it had been modelled 21 mm inside the granite; pan supports about 1,072 mm, about 5 mm above the W7 sill); a countertop plant accidentally deleted in D-051 is restored; the fridge moves 46 mm forward so it clears the new wall tile (rear gap about 30 mm, side gap to the tiled column face about 23 mm, top to loft about 584 mm); the granite matka shelf is modelled at a 20 mm slab (top unchanged at 1,094 mm); kitchenQA adds D-052 checks (21/21 pass). GLB re-exported; nothing outside the kitchen changed. Records: RFI-022 rewritten, RFI-023(a) corrected, RFI-024 opened (wall tile, appliance gaps, stray electrical points), D-051 item 6 marked superseded, protected kitchen decision updated for D-051/D-052. Client decisions raised: smoke and grease capture without a chimney, the flame in front of the sliding W7 pane, latch reach, upper storage lost (about 0.55 m3 usable vs 0.13 m3 gained, estimated), a smooth glazed tile instead of anti-slip bathroom tile, a cooktop task light, and the 96 mm LED run. Contractor drawings E-05, the R1 layout sheet, the furnished layout plan and Blender kitchen stills still show the old kitchen and must not be issued for it. Record: studio-control/qa/QA-KITCHEN-2026-12-09/QA-FINDINGS.md.

## 9 December 2026 — Kitchen corner cupboard, granite shelf, rounded partition, wall tiles and loft LED (D-052)

- D-052, 9 December 2026: five kitchen refinements at the client's instruction, from two annotated walkthrough screenshots. (1) Corner: the separate 320 mm window-wall corner upper unit is removed and the RO-wall corner cupboard runs on to the window wall, so the corner is closed by one flat 686 mm shutter along the RO wall (standard handle, like the other RO-wall uppers). (2) The matka shelf is now the same black-and-copper granite as the platform (327 x 310 mm, 1,094 mm top unchanged; modelled as a 20 mm slab after QA, was 12 mm). (3) The granite partition between platform and fridge has every exposed edge bullnosed (about 9 mm round on each face of the 20 mm slab) and a 50 mm radius on the outer top-front corner, so there is no sharp arris or corner. (4) All visible kitchen wall is tiled with the existing backsplash tile: the window wall from worktop to loft underside wherever there is wall (and worktop to sill below W7 and W8); the RO wall from worktop to the upper cabinets from the partition to the corner; the fridge bay back wall and the column face beside the fridge from floor to loft (and the strip beside the fridge loft to the ceiling). The east wall shared with Bedroom 3 is left plain; window reveals, sills and wall ends are not tiled. (5) A continuous warm LED strip is recessed in the loft underside close to the window wall (about 30 mm off the tile face), only over wall: corner to W7 (about 1,255 mm), between W7 and W8 (about 668 mm) and W8 jamb to the east wall (about 96 mm); none over the windows.
- Checks: kitchenQA 18/18 pass with no console errors; GLB re-exported whole and compared with the D-051 GLB: no primitive outside the kitchen changed (record: model/kitchen-d052-checks.json). Views refreshed: kitchen.png, kitchen-window-wall.png, kitchen-matka.png, kitchen-fridge-storage.png; new kitchen-corner-ro-wall-cupboard.png and kitchen-window-wall-loft-led.png. Still not regenerated for the kitchen: interior-elevations-client-R1.pdf sheet E-05, the R1 layout sheet, interior-layout-plan.png and the Blender kitchen stills. Holds: tile product, layout and the joint at the worktop (site); LED profile, driver, switching (RFI-014); partition fixing and granite shelf support (RFI-022); cooktop items (RFI-023). Not for construction.

## 9 December 2026 — Kitchen: cooktop below the window, no chimney, granite partition (D-051)

- D-051, 9 December 2026: six kitchen changes at the client's instruction. (1) The platform-end partition between the platform and the fridge is now the same black-and-copper granite as the platform and stops level with the matka-shelf top, 1,094 mm above floor (was full-height 20 mm pale marble to the 2,932 mm ceiling); 20 mm thick, 686 mm deep. (2) Above the fridge only the top ceiling loft remains; the thinner upper unit directly above the fridge is removed. The loft now runs on to the platform end (839 mm wide, was 819 mm) so no 20 mm slot opens over the cut-down partition; fridge top to loft underside is about 584 mm (QA-measured). (3) The four-burner cooktop is now a freestanding glass-top unit standing on the platform (no cut-out), centred below window W7 (762 x 472 mm concept; standing on the 923.5 mm worktop surface, pan supports about 1,072 mm above floor, about 5 mm ABOVE the 1,067 mm sill (corrected by QA-KITCHEN-2026-12-09); rear edge about 107 mm from the window wall). (4) The concealed chimney and its lift-up (dummy) cabinet are removed; the loft shutter above that bay stays, and the wall below it is open. The hood task lamps, the chimney isolator and the hob fill light go with it. (5) The two thin upper shutters between W7 and W8 are removed; the between-window loft stays. Its under-cabinet prep LED is removed. (6) The thin 320 mm corner upper unit on the window wall keeps its width but now has a flat, handle-less (push-to-open) shutter scribed into the corner; its east side is exposed now that the chimney cabinet has gone. [Superseded the same day by D-052 item 1.] A countertop plant moved off the new cooktop position. Window wall drawers, sink wall, RO, matka shelf/pot, other lofts, exhaust service shutter and ceiling are unchanged.
- Checks: kitchenQA 18/18 pass in the rebuilt walkthrough with no console errors; GLB re-exported whole from the walkthrough and compared with the previous file: every primitive outside the kitchen keeps identical world bounds and material (record: model/kitchen-d051-checks.json). Views refreshed: renders/kitchen.png, kitchen-window-wall.png, kitchen-matka.png, kitchen-fridge-storage.png (WebGL walkthrough captures; lighting illustrative). Not yet regenerated, so they still show the old kitchen: interior-elevations-client-R1.pdf sheet E-05, the kitchen part of architect-layout-client-R1.pdf, renders/interior-layout-plan.png, the Blender scene and blender-kitchen stills; do not issue these for the kitchen until refreshed. Holds: RFI-023 (cooktop gas supply, hose, cylinder, flame/window clearance, ventilation and task lighting) and RFI-022 (partition fixing and matka shelf support). Not for construction.

## 30 November 2026 — Interior elevations with ceiling clearances (client R1)

- `interior-elevations-client-R1.pdf` adds 6 A3 sheets at 1:50 (E-01 to E-06) in the same drawing style as the layout sheet. They cover the master bedroom, Bedroom 2 and Bedroom 3 (four walls each), living (four), kitchen (three), and the store, both bathrooms and the lobby shoe rack (six). That is 25 elevations in total. Each sheet has a key plan taken from the R1 layout sheet with lettered elevation markers.
- Every elevation is a vector projection of the model's meshes. Each shows FFL, the false-ceiling line and the 10'-0" slab soffit, plus a vertical dimension chain for every item that rises above 7'-6". Each chain runs floor, wall-hung bottom, loft deck, top, then the gap to the false ceiling.
- Ceiling levels from the model: bedrooms 2,981 mm (Bedroom 2 perimeter cove border 2,920 mm); bathrooms, store and lobby 2,993 mm; living and kitchen 2,932 mm. Full-height wardrobes, the dressing and the bridge loft stop 2 mm under the ceiling. Kitchen lofts, the marble partition and the counter canopy meet it.
- The living TV stone/fluted panel rises to 3,033 mm, 101 mm above the living false ceiling. It needs a detail: either run it into the ceiling void or cut it at the ceiling.
- Record: `model/interior-elevations-checks.json`. Scripts: `model/build-tools/interior_elevations.py`, and `extract_plan_footprints.cjs`, which now also writes 3D bounds and elevation hulls (plan output unchanged). No model geometry changed. Not for construction.

## 30 November 2026 — Architect layout sheet updated to the 3D model (client revision R1)

- `architect-layout-client-R1.pdf` is the architect's 14-10-2026 "Revised Interior Layout OP-1" sheet (DWG 1) redrawn to the current model (D-050). The sheet border, title block, outer dimensions, walls, columns, windows, door swings, lintel/sill tags, stair, lift, shaft crosses, tile grid and room titles stay as the architect drew them; four room titles were moved clear of furniture. Old furniture, fixtures, curtains and their dimension strings were removed. Furniture, joinery, sanitary fixtures and appliances were redrawn from the GLB footprints in the architect's colours: solid below the 1,200 mm cut, dashed for lofts, upper cabinets, AC and geyser. D1 is shown as the model's twin sliding door. A boxed revision note lists the changes room by room and marks the sheet NOT FOR CONSTRUCTION.
- Checks: `model/architect-layout-client-R1-checks.json`. The plan-to-page transform was verified by overlaying the traced walls. Areas outside the plan are pixel-identical to the architect PDF. All 18 LNTL and 9 SILL tags are kept. Preview: `renders/architect-layout-client-R1.png`. Scripts: `model/build-tools/extract_plan_footprints.cjs` and `revise_architect_layout.py`. No model geometry changed. Dimension chains were then added in the architect's magenta style, taken from the model (wall face to item face; bed figures include the headboard). They give bed positions and passages in all three bedrooms, living-room sofa/table/TV/pooja spacing, kitchen RO-wall zones, platform depth and counter clearance, and master-toilet fixture zones. These are model values, not site measurements. This is not an architect-issued revision.

## 30 November 2026 — Blender realism and persistent native model

- Read the seven Jaipur Home persona/workflow prompts from Notion. They identify the local project files as authoritative; source links are in `model/blender-notion-sources.json`.
- Imported the current D-050 GLB into one packed editable `model/jaipur-home.blend`: 19 named cameras, 64 packed images and the full source mesh-instance count. Model coordinates are metres; the native UI displays millimetres. No source house geometry, GLB or walkthrough change.
- Produced 16 path-traced Cycles views at 1440 × 960 px: living/TV/puja, day/evening living and kitchen, counter, all three bedrooms, Bedroom 3 storage, both bathrooms, store, lift lobby and open terrace. AgX, material response, edge-normal bevels, fine surface bump and existing-fixture render lights improve realism. The render copy insets coincident column faces by 2 mm per face to prevent self-shadow patches; this is not a construction change.
- Saved the Blender scene after setup, before and after every render and at batch completion, retaining a local `.blend1` rolling safety copy. Resume checks source/image hashes, camera and image settings. D5/D6 close only for their original common-bathroom/lobby review views. The store camera was reframed from the kitchen opening; bathroom exposure was lifted after visual review. A verified two-sided thin-glass shader removes false back-face total reflection on the common shower screen; the screen and beige floor geometry/material selection are retained.
- Independent native reopen, full mesh-instance count, scheduled cameras, packed textures, all image dimensions and hashes checked. Current gallery: `renders/BLENDER-IMAGES.md`; evidence: `model/blender-*-checks.json`. CPU rendering was used after restricted-process GPU detection crashed and Metal rendering stalled.
- Daylight direction, luminaire output and material appearance are illustrative. Embedded textures limit close-up grain. Existing RFI-014/015/017/018/019/022 and wider project holds remain; no photometric, site or construction approval.

## 29 November 2026 — Bedside, study, store shelf and counter corrections (D-050)

- D-050, 29 November 2026: client layout corrections from the furnished plan review. Master bedroom: both bedsides reduced to 450 mm overall and pushed back to 10 mm off the west wall; the north one is centred between the corner-wardrobe gable and the bed base (about 22 mm each side), the south one sits about 22 mm from the bed; the hidden locker and both charging points move with them (charging plates now on the wall face). Bedroom 2: the left bedside moves back to 10 mm off the north wall (41 mm clear of the bed, size unchanged) with its charging plate on the wall; the study unit moves back about 67 mm to 10 mm off the south wall. Bedroom 3: only 387 mm of solid wall lies between the bed base and each door jamb (D8, D9), so both bedsides become 350 mm overall, 10 mm off the west wall, about 19 mm clear of the bed and of each jamb, so no doorway is obstructed; charging plates follow on the wall. Store: all five shelves run wall to wall, 1,714 mm (was 1,646 mm); containers unchanged. Living: the counter, display tower, canopy and stool slide 60 mm towards the kitchen so the kitchen-side edge is flush with the wall end (z 37.005 ft); the sofa service plank extends to stay 9 mm short of the counter face (RFI-016 rule) and its south charging panel moves with it. Architect drawing showed the study about 3 in off the wall; the client's instruction overrides this in the concept model. Actual wall plumb, skirting, door architraves, joinery fixing and measured store width remain site checks under RFI-014/015/017.
- Checks pass: model/layout-fixes-checks.json (all wall gaps 10 mm, clearances 19-41 mm, shelves equal store width, counter edge 0 mm from wall end); only the replaced branches differ from the previous GLB (557 root branches identical); bedroom 2 ceiling, bedroom 3, dressing/stairs, fridge, lofts, matka, living counter and store checks re-run. Three existing checks (coordination, walkthrough UI, bedroom 3 controls) fail identically on the previous commit and are not affected by this change. Views: renders/interior-layout-plan.png, master.png, bedroom-2.png, bedroom-3.png, living-counter-kitchen.png, store.png.

## 29 November 2026 — Furnished interior layout plan

- New 2D furnished layout of the whole first floor, generated from the current GLB (state to D-049) and the traced architect walls/openings in `model/plan-geometry.json`. Orthographic plan cut at 1,200 mm: furniture, counters and tall joinery bodies shown; lofts, upper shutters, false ceilings and lights omitted. Room sizes are the architect layout printed sizes. No model geometry changed. Concept/coordination drawing only, not for construction. Script: `model/build-tools/render_interior_layout.cjs`; record: `model/interior-layout-plan-checks.json`; view: renders/interior-layout-plan.png.

## 29 November 2026 — Store shelves raised 2 ft (D-049)

- D-049, 29 November 2026: at the client's instruction, all five open shelves in the store beside the kitchen, with their pantry containers, lids and labels, are raised 2 ft (609.6 mm). Shelf tops are now about 1003, 1405, 1807, 2210 and 2612 mm (previously about 393 to 2002 mm); spacing, 5.4 ft width and 1.0 ft depth are unchanged. The floor zone below about 978 mm is now open for bulk bins or a step stool. The tallest top-shelf containers end about 2838 mm, about 155 mm below the 2993 mm model store ceiling and about 119 mm clear of the ceiling light. The top shelf needs a step stool; keep heavy items low. Shelf brackets, wall fixing, loads and the measured store ceiling height remain site checks under RFI-014.
- Checks pass: store source/GLB parity (65 meshes, 66 transforms), all five shelves exactly 2 ft higher, ceiling and light clearance; 2,851 unaffected scene nodes compare exactly; loft, fridge, matka, counter and navigation checks re-run. View: renders/store-shelves-raised.png.

## 29 November 2026 — W8 loft to the east wall (D-048)

- D-048, 29 November 2026: client correction from a walkthrough screenshot. The W8 ceiling loft on the window wall now runs past the W8 jamb to the east kitchen wall (Bedroom 3 entry wall face, x 15.375 ft), closing the former 114 mm gap. It grows from 724.6 mm to 838.9 mm long and keeps two shutters (about 419 mm each), the 685.8 mm platform-line face, 2514.6 mm underside and 2932.2 mm top. Nothing else changes. Actual wall plumb and scribe at the wall remain site checks under RFI-022.
- Checks pass: loft source/GLB parity, W8 loft end 0 mm from the east wall, no overlaps, all faces 685.8 mm; 2,917 unaffected scene nodes compare exactly; fridge, matka, counter and navigation checks re-run. View: renders/kitchen-w8-loft-wall.png.

## 29 November 2026 — All kitchen lofts at platform depth (D-047)

- D-047, 29 November 2026: at the client's instruction, every kitchen ceiling loft now matches the D-046 fridge loft depth. RO, rack and cookware lofts on the RO wall and the corner, chimney, exhaust-service, other-window-pane, between-window and W8 lofts on the window wall have a 669.0 mm carcass with the shutter face 685.8 mm from the wall, flush with the platform front (handles project about 22 mm). Lofts keep the 2514.6 mm underside and run to the 2932.2 mm false ceiling (417.6 mm high), so they now project about 303 mm beyond the unchanged 1.20 ft lower upper cabinets. Two full-depth runs leave the corner square with no open face, so the former RO-corner and window-corner lofts are replaced by running the cookware loft through to the window wall as a blind corner: its single 855.7 mm shutter stays on the open bay and about 686 mm of reach-in corner storage sits behind it, closed by a scribe filler against the chimney loft. Upper cabinets, base units, fridge upper tier, appliances, ceiling lights and the ceiling outline are unchanged. Kitchen luminous ceiling lines are now about 303 mm from the loft faces (previously about 640 mm) and the fan blade sweep about 550 mm. Loft hardware, fixings, safe loads, blind-corner access, exhaust ducting through the deeper cupboard and the false-ceiling edge remain site holds under RFI-014 and RFI-022.
- Checks pass: source/GLB parity for all nine replaced loft units (79 meshes, 98 transforms), every loft face at 685.8 mm, no loft overlaps, corner gap closed, upper-cabinet depth unchanged; 2,917 unaffected scene nodes compare exactly; fridge, matka, counter and walkthrough-navigation checks re-run. New walkthrough view Kitchen → Lofts. Software inspection views have illustrative shading only.

## 29 November 2026 — Fridge upper storage fills partition bay (D-046)

- D-046, 29 November 2026: extend both fridge upper-storage tiers from the existing kitchen wall to the fridge-side face of the D-044 marble partition. The modelled clear bay is 818.96 mm wide; each tier retains two closed shutters. The lower upper unit keeps its established 1.20 ft carcass depth. The top ceiling loft increases its wall-to-shutter face depth to 685.8 mm, matching the kitchen platform; its carcass is 669.0 mm deep and the handle projects about 22 mm past the shutter/platform plane. Existing fridge and partition positions, RO storage, other kitchen cabinets and ceiling levels remain. The model shows about 166 mm fridge top-to-upper-cabinet clearance. Final wall/partition finish tolerances, fridge vendor ventilation and door envelope, shutter/hinge reach, overhead load/support and ceiling junction remain site/vendor holds.
- Source/GLB cabinet geometry checks pass, as does an exact comparison of 3,034 other scene nodes. The updated view is a software geometry inspection with illustrative lighting.


## 29 November 2026 — Matka shelf gap and stone thickness (D-045)

- D-045, 29 November 2026: client correction sets the rounded matka shelf top exactly 460 mm below the existing RO cabinet underside (model cabinet datum 1554.48 mm, shelf top 1094.48 mm) and reduces the visible stone thickness from 24 to 12 mm. The shelf remains 327 mm wide by 310 mm projection; bottom is 1082.48 mm, about 180 mm above the 902.21 mm model platform top. The 280 mm diameter x 350 mm pot remains; about 98 mm is left above its lid, and about 196 mm from tap outlet to the existing removable platform tray. Its schematic concealed steel channels are reduced to 6 mm and remain inside the 12 mm stone; actual support/fixings and filled-pot load need design and physical mock-up. All other D-044 geometry remains unchanged.
- Source/GLB dimensions, pot/glass clearances, 3,046 unaffected scene nodes and refreshed kitchen inspection views checked. RFI-022 retains support and refill holds.


## 29 November 2026 — Short counter, kitchen partition and matka shelf (D-044)

- Living counter is now **1,067 x 600 mm at 900 mm high**, with a matching shortened canopy, one stool and one centred pendant. A full-height pale marble partition ends the kitchen platform beside the fridge. A rounded pale stone shelf and compact terracotta pot sit below the existing RO, with a forward tap and removable tray. Conflicting decorative accessories were moved along the worktop.
- Checks pass: exact source/GLB geometry and material matching; 202 sampled counter storage/stool poses with no clashes; actual controls; pot/lid/glass fit; and 2,886 unaffected scene nodes preserved exactly. Nine actual-GLB software inspection views were refreshed; shading is illustrative, with no live WebGL or site certification. RFI-001/014/018/022 remain open.
- Approved interpretation confirmed by the user before modelling. Photo-visible shelf/terracotta form follows the attached reference; hidden supports and model dimensions are inferred. No specialists activated.

This folder is the single maintained model. New revisions update these files directly.


## 29 November 2026 — Multi-perspective design QA of D-034 to D-043 (QA-DESIGN-2026-11-29)

- This was a documentation and RFI update only. The model, walkthrough, GLB and renders are unchanged. Four read-only specialists reviewed commit `8d848d1`, each routed by `model_router.py` to `claude-sonnet-5-5` at medium effort (standard tier, no consent required): layout, interiors/FF&E, services/documentation and site buildability/UI. The Design Director spot-checked key figures against the source. Findings are in `studio-control/qa/QA-DESIGN-2026-11-29/QA-FINDINGS.md`.
- RFI-009, 014, 015, 017 and 018 were extended. The additions cover: the iron circuit, the Bedroom 3 table's primary use and the door-mounted mirror's load; fan box, regulator and real fan dimensions; concept-only ceiling levels; PoP tip radius; a working loft-to-ceiling gap; safety glass and hinges for the master curved mirror; stool position against D1; and the counter's top material, termite/moisture specification, stool overhang, flute method and shelf dust/glare. New RFI-020 covers the Bedroom 3 bed-foot passage (about 580 mm inferred in front of the wardrobes). New RFI-021 covers the hardware schedule and construction sequence.
- A supersession note was added to the 26 November ceiling paragraph in the handoff. Earlier "Git commit blocked" lines now note the later commit, with the original text kept. Open items: the counter overhang and the Bedroom 3 bed length are client decisions, and the walkthrough still needs a live browser pass. RFI-019 (stair) remains a life-safety hold.

## 29 November 2026 — Bedroom 2 photo-traced ceiling correction (D-043)

- D-043, 29 November 2026: correct Bedroom 2 to the re-shared photograph and approved corrected sketch. Use one connected white PoP panel within a fitted rectangular cove, with the two swept pointed recesses traced from the photograph: one enclosed recess and one recess joining the outer cove. Perspective-rectify the manually traced contours, then scale them affinely to the existing room field; do not introduce independent spiral bands or a separate circular centre disc. Replace the photographed chandelier with one fan at the transformed reference mount; remove the four added border downlights. Retain concealed warm cove illumination and matte white finish. Frame underside 9.58 ft (2920 mm), panel underside 9.60 ft (2926 mm), panel thickness 0.12 ft (37 mm), recessed deck 9.78 ft (2981 mm) are provisional model levels. Preserve the existing wardrobe-side junction and 250 mm projection, bed, joinery, architecture and other rooms. Photograph-derived outline is a manual visual reconstruction; hidden corner, back, supports, section and lighting build-up are inferred. RFI-014/015 retain measured ceiling/loft levels, tolerances, hinges/handles, PoP support, accessible LED drivers and independent fan-to-slab fixing as site holds. D-042 is superseded.
- Source/GLB parity passes for 15 transforms and 9 meshes. The triangulated lowered panel is one connected component; its cap area matches the traced outline minus recess to within 0.00005 ft². The durable contour record matches the model source, and only affine scaling is applied. Five loft leaves sampled at 91 poses each from 0–90° have no conservative ceiling intersections. Minimum model vertical gap 4.57 mm; fan disk radius 504.5 mm and minimum loft-sweep separation 303.8 mm. All 3058 unaffected scene nodes compare exactly by transforms, mesh bytes and materials. Actual-GLB room, ceiling and closed/open wardrobe views plus ceiling-only/reflected-plan previews rebuilt. Software shading is illustrative; no live WebGL, photometric or construction certification. Git commit remains blocked by read-only Git metadata; no unrelated changes staged. *(Note added after QA-DESIGN-2026-11-29: this work was later committed in Git as `8d848d1`.)*

## 29 November2026 — Bedroom2 first interpretation (D-042; superseded by D-043)

- Replaced11 wave ribs and old cove/drop assembly with white rectangular cove frame, two opposing curved PoP bands and circular centre. Retained bed-aligned fan centre; removed central surface light. Four existing downlights relocated to north/south frame, with concealed diffuse warm cove washes. Existing wardrobe-side underside/projection retained.
- Rebuilt source/standalone HTML/GLB and affected room, ceiling, wardrobe, ceiling-only and reflected-plan previews. Source parity28 transforms/22 meshes; five lofts sampled91 poses0–90degrees without conservative ceiling/light intersections. Model vertical gap4.57mm and fan-disk-to-loft gap194.7mm; site fabrication holds remain. Curves stay inside field and do not self/pair-cross. All3058 unaffected scene nodes compare exactly.
- Author geometry review only, no specialists or live browser/photometric validation. RFI-014/015 cover actual hardware/tolerances, fixing/driver/service access and fan/slab anchor. Git staging attempted, denied at index.lock by session permissions. *(Note added after QA-DESIGN-2026-11-29: this work was later committed in Git as `8d848d1`.)*

## 29 November2026 — Simplified walkthrough and full-window view (D-041)

- Short Room/View navigation:15 areas, all55 original cameras and saved hashes retained. Concise room descriptions and shorter action labels.
- Full-window responsive canvas, compact toolbar, hidden overlay controls showing only the selected room; removed the permanently occupied sidebar, palette and long revision notes. Phone toolbar wraps to two rows. Escape/Close returns focus to Controls.
- Bedroom3 wardrobe/loft controls toggle open/closed; all other mechanisms and interlocks retained. Advanced/display/file and touch movement controls collapse.
- Source scene construction and GLB byte-unchanged. All55 navigation routes, single-view menu hiding, contextual sections, panel/focus/Escape and real Bedroom3/dressing/counter handlers pass. No geometry/render rebuild needed. Browser visual verification unavailable: file protocol blocked; local TCP binding denied. Git commit blocked by read-only Git metadata; previous work preserved. *(Note added after QA-DESIGN-2026-11-29: this work was later committed in Git as `8d848d1`.)*

## 29 November 2026 — Master reference dressing and lift-lobby stair correction (D-039/D-040)

- Curved upper opening mirror and fixed lower glass share the same ellipse. Pull the curved edge; straight right edge stays hinged beside the lit shelf tower. Fixed floating two drawers, stool and new loft aligned to existing wardrobe faces/levels. Three dressing controls added. Geometry follows the existing bay; dimensions are model assumptions.
- Retained east up-flight tread geometry exactly. Replaced the west solid return with steps arriving from below at lobby FFL and a sloping soffit; split rails/guards and provisional half-landings. The display slab now respects the traced stairwell opening, with no instruction to alter a real slab.
- Source/GLB parity:275 transforms and267 meshes. Mirror86 sampled angles (0–85°): fixed hinge and no counter/tower clash; loft73 sampled angles (0–72°): no retained ceiling hit. Three real template-connected dressing handlers pass. Eleven descending tread surfaces ray-checked through the display opening. Canonical comparison preserves2822 other nodes exactly and separately preserves all11 up-flight treads, including geometry/UV/materials. Actual-GLB software views rebuilt; no live WebGL/lighting validation.
- RFI-014/017 remain; new RFI-019 requires measured stair section, headroom, actual slab/landing/guard and architect/structural verification. Git commit could not be written: object database returned Operation not permitted. Existing uncommitted changes were not staged. *(Note added after QA-DESIGN-2026-11-29: this work was later committed in Git as `8d848d1`.)*

## 29 November2026 — Canopy curve starts at shelf edge (D-038)

- Moved the inner curve from91mm inside the display shelf to its actual outer top edge,250mm from the west wall/2631mm above model zero. Smooth155mm nominal curve is tangent to the tower front, joining the retained horizontal underside. Rounded exposed edges, common ceiling level, supports concept and all storage/chair dimensions retained.
- Rebuilt standalone HTML, textured GLB and five actual-GLB software views. Source/GLB, rounded shelf-joint and outward-curve ray probes, edge/ceiling checks and202 movement poses pass. A canopy-only canonical comparison preserves all2896 other scene nodes exactly; no other counter part changes. No specialists/live WebGL/photometric test. RFI-014/018 remain site holds.
- Actual GLB wall projections: current counter1500mm, adjacent main sofa932.7mm, former R019 counter1066.8mm; far-end sofa return1639.1mm. Shared west-wall facex6.75ft. Measurements and baseline hashes recorded in `studio-control/qa/QA-COUNTER-CURVE-2026-11-29/wall-projections.json`.

## 29 November2026 — Common kitchen/living ceiling level and rounded exposed edges (D-037)

- User correction: living white perimeter/centre lowered48.8mm to existing kitchen9.62ft/2932mm. Amber ring lowered by the same amount to9.76ft, preserving42.7mm recess. Fan, eight downlight parts and four washes lowered; canopy top/underside now9.62/9.14ft. Kitchen and built architecture unchanged.
- Rounded canopy front/back arrises12mm in3D, not only its free profile tip. Rounded all105 counter joinery box parts, nominal6mm clipped for thinner members. Top wall-end corners12mm; retained60mm free corners/6mm top easing. Waterfall ends use12mm semicircular plan returns and6mm top/bottom easing. Fitted wall/ceiling profile retained. Storage/chair dimensions and controls unchanged.
- Rebuilt source, standalone HTML, textured GLB, five current counter views and ceiling previews/reflected plan. Source comparison138 transforms/131 meshes, actual rounded-edge ray probes, common-level/fitting checks and202 movement poses pass.2738 unaffected nodes preserved exactly. Bedroom3 controls regression passes; its former source-string fitting check now executes the actual shared builder so living-only naming does not cause a false geometry failure. No specialists/live WebGL/photometric verification. RFI-014/018 remain open; Git metadata is read-only. *(Note added after QA-DESIGN-2026-11-29: this work was later committed in Git as `8d848d1`.)*

## 29 November2026 — Living counter, deep storage and coordinated canopy (D-036)

- Replaced the R-019 ledge with the approved1500 ×600 ×900 mm walnut/ivory counter.500 mm nominal base with100 mm kitchen-side setback;432 mm outer-depth boxes in three equal252 mm-high drawer tiers and a full-height cupboard. Kitchen-facing pulls; fluted walnut living face.60 mm exposed plan corners,6 mm eased top edge and matching rounded waterfall. Two sand/ivory stools partly tuck under the edge.
- West-wall lit display shelves rise into a canopy projecting towards puja, with square outer ceiling junction, curved inner elbow and rounded free tip. Two small glass pendants. Widened south white ceiling band to855 mm, retained/rebalanced the amber ring and white centre, re-centred fan and repositioned four concealed washes within the amber area. Original kitchen dining set remains omitted.
- Added counter storage/chair controls, automatic chair/storage sequencing, updated moving walk obstacles and canonical closed/tucked GLB export with runtime-state restore. Added five viewpoints and five labelled actual-GLB software inspection images. Rebuilt standalone HTML/textured GLB and current ceiling/reflected-plan previews.
- Checks:138 source transforms/131 meshes (counter plus five living ceiling meshes),202 sampled storage/chair poses, actual handlers/interlocks, rounded top corner ray probes, ceiling contour/wash checks and2,746 unaffected scene nodes preserved exactly. Master/Bedroom3 regressions pass. Author checks only; no independent specialists/live WebGL/photometric test. RFI-014/018 site/vendor/support/services holds.

## 29 November 2026 — Bedroom 3 explicit Open/Close controls and shadow mitigation (D-035)

- Moved Bedroom3 controls into a named group immediately below the room selector. Four explicit buttons independently open/close the six lower wardrobe leaves and nine loft leaves. Buttons disable when their target state is already set; a live status line reports both states. Each door action selects the storage view so changes are visible from a ceiling or other-room view. Mirror stow sequencing remains.
- Circular trims/LED disks are the actual fitting geometry; no square plates are designed around them. Reported square patches are inferred to be a live point-shadow rendering artefact, not visually confirmed. Set only the four Bedroom3 near-ceiling fill sources to `noShadow:true`; `updateLights()` preserves that setting across modes. Actual round fittings, other lighting and geometry remain.
- Exact source handlers registered against template-derived buttons, independent open/close, camera-view selection, mirror sequence, button/status states and four lighting-mode combinations pass offline. Source/GLB geometry regression passes; GLB is byte-unchanged from D-034. Rebuilt standalone HTML; no geometry/render rebuild needed. Live browser AX read was rejected by automatic review to prevent exposure of unrelated private browser content; no alternate browser workaround attempted and no visual elimination claim made.

## 29 November 2026 — Bedroom 3 reference and layout correction (D-034)

- User correction: paired bays against both outer walls, singles towards the table. Moved partitions, hanging/shelf interiors, handles, corresponding loft hands and mirror together. Mirror remains on the north single door, now at the inner end. Wardrobes remain dusty blue; corner widths, bed, bridge loft and curtain coordination are retained.
- Restored the supplied image's complete table composition: rounded walnut outer surround (about 1,354 mm wide, from 152 to 2,316 mm high), pale back, staggered walnut display shelves/returns and three small display downlights. Rounded white top has illustrative gray/warm marble-look veining; a lightweight finish is intended, not a specified heavy stone slab. Retained approved 1,220 mm along-wall x533 mm projection x838 mm top. Closed table clears the first shelf by the recorded model gap; wall frame remains about75 mm below the loft. Supports, loads, real tolerances and lights/drivers are vendor/site holds.
- Removed the Bedroom3 hanging cluster and central surface ceiling light. Added one three-blade fan in that centre zone, shifted152 mm towards the bed to clear actual loft sweeps; four perimeter downlights retain their positions. Existing cove pattern retained. The former centre light's illustrative night contribution moves to the four existing perimeter fittings.
- Stops are65° at the north AC-side outer leaf and75° at the south curtain-side outer leaf; other leaves85°, with matching lower/upper hands. Source controls retain mirror stow/door sequence and walk obstacles; folded-table collider now includes the tall wall unit.
- Rebuilt standalone HTML, textured GLB, seven Bedroom3 inspection views, ceiling preview and reflected plan. Exact source/control, OBB pose, full fan-disc and unaffected scene checks are recorded in `model/bedroom-3-joinery-checks.json` and companion records. No live-browser, photometric or construction approval claimed. RFI-009/014/017 remain open.

## 29 November 2026 — Bedroom 3 paired bays, swivel mirror and folding table

- D-033: client approved the reference interpretation and dusty-blue finish throughout. Both corner runs now contain a paired-door hanging bay plus a single-door shelf bay; handles identify the pairs. Matching lower/upper divisions and hinge hands replace the earlier generic single-shutter arrangement. Door tops, 610 mm overall face depth, corner footprints and the bed stay as approved.
- Removed the 152 mm curtain-side blank strip. The south shelf compartment is accessible behind a full-width end shutter. The existing curtain is coordinated closer to the wall, with its rod ending at the window edge, to clear both lower and upper doors. Selected curtain fullness and hardware still require site checking.
- Replaced the padded iron-board appearance/floor legs with a rounded plain sand worktop, dusty-blue shallow wall frame and locking folding wall brackets, adapting https://pin.it/6YTryAHXb to the approved 1,220 mm along-wall x 533 mm outward footprint and 838 mm top. It folds upward below the retained bridge loft; no display shelves were added. An iron needs a suitable removable heat-safe mat/rest.
- Added a rounded door-mounted mirror, adapting https://pin.it/4dd7GtvYL: independent carriage travel about 165 mm and 45-degree swivel towards the room. Walkthrough controls stow it before opening the lower doors and close the lower doors before deploying it. These are software safeguards; rated fittings, reinforced door/hinges and physical stops remain RFI-009.
- Adjacent handles and the mirror require 85-degree door stops. Added operable lower doors and walk collision bounds, plus dedicated mirror/open-wardrobe views. The static GLB exports closed/stowed joinery with the table open.
- Replaced only the stair handrail's overshooting spline with a contained segmented path through the same points; its wooden sliver beside the AC disappears. Stair/wall/AC/bed geometry and other rooms are preserved.
- Author checks: 121 source transforms/94 meshes match GLB; 1,515 configured door/fixture/table poses, 1,275 adjacent-door poses, 201 mirror poses and 101 table-fold poses pass. Table/frame nominal back gap is only 2.3 mm in the concept; vendor clearances and linkage envelopes must be established on site. Unaffected scene comparison covers 2,675 nodes. Ceiling/fitting checks pass. Seven labelled software views and standalone HTML rebuilt; no live-browser or photometric validation claimed. RFI-009/014/017 remain open.

## 28 November 2026 — Bedroom 3 continuous storage and shorter folding iron table

- D-032 confirmed in chat: remove open shelf/mirrored store; widen corner wardrobes to bed-base side lines; shorten table along wall to 1,220 mm and retain 533 mm board depth; add 610 mm-deep flush closed bridge loft.
- Shared layout derives corners from unchanged bed base: north spanz 39.500–44.276 ft (approx 1,456 mm), south 49.856–55.000 ft (approx 1,568 mm), bridge 44.276–49.856 ft (approx 1,701 mm). Wall-to-shutter depth 610 mm excludes pulls. Blue north/bridge, walnut south. Nine upper doors, consistent hinge/pull hand, openable from a new walkthrough control.
- Folding table is centred in the central bay. Board, cover, stowage frame, hinge, legs, socket and collider are resized/repositioned together. Folded collider now represents the stowed frame. Model frame remains about 985 mm below bridge underside; actual fixings/load/hardware/heat resistance/circuit remain RFI-009.
- Recut both PoP bands/warm profiles for updated loft swings. Extended checks found two existing east downlights and the main surface fitting in upper sweeps: moved their centres westward to x 22.10 ft (east downlights) and 21.75 ft (surface fitting), retaining their z positions and counts. All nine upper faces now clear 18 checked ceiling-fitting meshes and corrected bands/coves in sampled nominal 90° sweeps.
- Rebuilt HTML and textured GLB from maintained geometry. Source evaluation preserves actual bevel/UV helpers and all five Bedroom 3 joinery/socket roots; superseded nodes/meshes/buffers removed. Current checks compare 87 source transforms/70 meshes, materials/UVs, all GLB indices and 101 table-fold positions. Other rooms and built architecture retained.
- Refreshed five Bedroom 3 software inspection views plus ceiling preview/reflected plan. No live-browser/photometric pass claimed in this restricted environment. Check/QA records document remaining site/vendor holds.

- Service coordination also handed the upper doors away from the north AC and added a 152 mm fixed curtain-side end stile on the south wardrobe; both lower and loft end shutters stop short of the existing curtain. Nine actual configured loft sweeps now clear the AC and curtain meshes. Actual selected hardware, curtain fullness and service access remain site checks.

## 28 November 2026 — QA ceiling corrections and master swap reversal

- User instruction: undo the latest master placement swap. Restored the two existing sliding wardrobes towards D2 (z 9.170–16.755 ft), full-length mirror to z 7.0 ft and stool to z 8.62 ft by D1. The 267 mm wardrobe obstruction in front of D1 is removed; the door's own nominal ~490 mm clear opening and hardware/site holds remain.
- Retained sliding lower shutters, full-height hinged lofts, west corner wardrobe, shifted bed and entry switch; updated collision envelopes, viewpoints and walkthrough/export descriptions.
- Corrected Q01: the organic master panel keeps its west contour and level but its east radius is reduced from 3.40 to 2.10 ft, clearing the six loft sweeps including the warm cove. The panel surface light moves from (7.55,13.75) to (5.40,10.90) ft to remain inside the revised panel and away from the fan.
- Corrected Q02: Bedroom 3's two PoP bands and warm-edge meshes are actually cut back, rather than relying on a source comment. Clear zones include the existing joinery, its conservative nominal hinged-loft projection and a 49 mm concept margin. Hardware and site sections remain RFI-014/RFI-017.
- Rebuilt offline HTML. The source-driven CPU GLB rebuild preserves existing baked materials/other rooms, replaces six ceiling meshes and source-derived master placements/light positions, and compacts stale mesh/accessor/buffer entries. Refreshed ceiling previews/reflected plan and 11 affected master/Bedroom 3 software inspection views. Browser/WebGL was unavailable and fresh Blender rendering crashed; no new photometric/path-traced result is claimed.
- Targeted regression checks use current GLB triangles, 101 master opening positions and nominal Bedroom 3 swings through 90° with both hinge choices. No sampled loft-face intersections remain against the corrected panels and warm edges. See `model/coordination-corrections-checks.json` and `studio-control/qa/QA-COORDINATION-FIX-2026-11-28/`.
- Existing site/material/use findings stay open: Bedroom 2 lane, real hardware/tolerances, occupied drawer/stool use, tile wet grip, waterproofing, washer restraint and services. No architect walls/openings or protected Bedroom 2 bed position changed.

## 28 November 2026 - Master wardrobes moved to the shaft end; mirror and stool beside the room door

- Client: the two sliding-door wardrobes on the east wall move north, to the column face by the rear shaft (now z 5.378–12.963 ft, 2,312 mm). The full-length mirror and stool move to the south end of that wall, beside the room door D2.
  - The mirror is 610 x 1,830 mm, 305 mm off the floor, centred about 1,410 mm from the door opening. Its frame stops about 108 mm short of the D2 opening.
  - The stool sits between the mirror and the wardrobe end, about 88 mm off the wardrobe.
- Consequence at D1 (rear-shaft sliding door): the wardrobe's north end now stands about 114 mm in front of the east half of D1, overlapping it by about 267 mm. D1 opens on its west half as modelled, so the ~490 mm clear opening is unchanged. The east glazed panel becomes the parked/fixed panel behind the wardrobe end and some shaft light on that side is lost. Added to RFI-017.
- The bed foot now faces the wardrobes for only about 690 mm of its length, and the mirror and stool for the rest. The downlight at the south end now lights the mirror; the other still washes the wardrobe fronts.
- Walkthrough text, the mirror and D1 viewpoints, the static GLB and the master renders were rebuilt. Collider check: no overlaps between master furniture, no master viewpoint inside an object, no browser errors.

## 28 November 2026 - Master wardrobes in front of the bed: sliding doors instead of bi-folds

- Client: the two wardrobes on the east wall facing the bed foot (Wardrobes 2–3) now have sliding doors in place of the bi-folds. They use two broad sliding shutters, one per 1,156 mm bay, about 1,174 x 2,304 mm each with a 35 mm overlap, on a two-track system (north leaf inner track, south leaf outer). This is the same principle as Bedroom 2. Opening one leaf parks it over the other bay, so one bay is fully open at a time. The pulls are flush finger-pull strips so the inner leaf passes behind the outer.
- Overall depth stays 2 ft (about 612 mm): the carcass is 561 mm (was 573 mm) plus a 49 mm sliding zone. The bed-foot passage stays about 670 mm, and nothing now swings into it. The bi-folds left only 419 mm when folded open.
- Without a folded stack, the 100 mm drawer packer is removed and the internal drawers run the full hanging-zone width. The hinged loft pairs are unchanged; their hinge line moves 6 mm forward to sit closer to the sliding faces.
- Walkthrough: "Open north / south sliding door" replaces the bi-fold controls (one open at a time); the loft buttons now say "wardrobe loft". Static GLB rebuilt with both leaves closed. Renders rebuilt: master, wardrobe wall, wardrobe open (north open, lofts open), new `master-wardrobe-south-open.png`, door, D1, mirror and entry-switch views.
- Hold (RFI-017): a rated heavy-duty sliding system for 2.3 m leaves (top-hung or bottom-rolling, anti-jump and soft-close), and the actual leaf-to-leaf gap from the hardware supplier. The model allows only about 4 mm between leaves.

## 28 November 2026 - Wardrobes to the ceiling; master entry switch off the joinery

- Client: none of the wardrobes visibly reached the ceiling. All are now full height, with loft or upper shutters stopping a small shadow gap under the ceiling. No recessed filler bands remain.
  - **Master** (corner wardrobe and bi-fold Wardrobes 2–3): the carcass runs to the 2,981 mm false ceiling. The loft doors rise from 2,874 mm to about 2,975 mm, about 6 mm under the ceiling. The recessed 61 mm filler strip is removed.
  - **Bedroom 2:** the upper hinged shutters and the corner upper door rise by about 14 mm, to about 5 mm under the east ceiling drop they swing under. The approved east drop and layout are unchanged.
  - **Bedroom 3:** both wardrobes and the 2 ft mirror store rise from 2,621 mm (8 ft 7 in) to full height. They get a loft split at 2,402 mm and loft shutters about 6 mm under the 2,981 mm ceiling. Where the outer rounded PoP band (soffit about 2,923 mm) passes over the wardrobe fronts, the band meets the shutters. On site the band is cut at the wardrobe face (RFI-014).
- Client: a switchboard cannot sit on the wardrobe. The master entry controls move off the wardrobe end panel (boxed housing removed) to the south wall, just beyond the open D2 leaf.
  - Plate centre is about 1,145 mm from the room's south-east corner, at 1,128 mm high, under the AC. It is about 75 mm clear of the open leaf, which folds back along the south wall to about 1,020 mm.
  - Accepted trade-off: the plate is hidden while the door is only part open. Fit a door stopper so the leaf cannot strike the plate.
  - New render: `renders/master-entry-switch.png`.
- Rebuilt the walkthrough, the static GLB (all wardrobe doors closed) and the affected master, Bedroom 2 and Bedroom 3 renders. A ray check from every loft/upper shutter top found gaps of 6.1 mm (master, Bedroom 3) and 4.6 mm (Bedroom 2 drop). No browser errors.

## 28 November 2026 - Master corner wardrobe and full-length mirror (rev 4)

- Beside the bed only the side tables remain, with the wall lamps, headboard art and bedside charging sockets kept (client choice). Removed the dresser, its mirror, stool and dresser socket.
- Added a full-height hinged wardrobe on the west wall by the shaft, between the corner column and the shaft-side bed table: 1,118 mm (3 ft 8 in) x 610 mm overall, up to the 2,981 mm false ceiling. The client chose 3 ft 8 in because a 4 ft unit needs about 80-90 mm more than the 1,140 mm available. Two outward-opening hinged doors (about 545 mm each, stops at about 83 degrees so the north door clears the W1 curtain by about 20 mm) and a hinged loft pair; hanging at about 1,800 mm, shelf column and two internal drawers; Bedroom 2 greige finish. Its downlight moved in front of the doors.
- Replaced the shallow Wardrobe 1 on the east wall with a 610 x 1,830 mm full-length mirror (bottom at 305 mm) and a stool beside it, next to the sliding shaft door.
- Walkthrough: new corner wardrobe door/loft controls and viewpoints ("Master shaft-side corner wardrobe", "Master full-length mirror"); bi-fold controls relabelled north/south; Wardrobe 1 controls and the dresser viewpoint removed. Renders and static GLB rebuilt; `renders/master-dresser.png` deleted.

## 28 November 2026 - Master bed out of the door line; sliding rear-shaft door (rev 3)

- Moved the master bed, both bedsides, hidden locker, art, sconces and bedside charging a further 450 mm towards the bathroom (1,128 mm from the architect position). Looking straight in through the room gate D2 (z 16.755-20.258 ft) you now face the bathroom-side bedside; the bed base stops at z 16.745 ft, just behind the wardrobe-end line. From inside the doorway the bed is still seen side-on at an angle. Plan: `concepts/master-bedroom-plan-rev3-2026-11-28.png`; view: `renders/master-door.png` and the new "Master bedroom from the room gate" viewpoint.
- Clearances: bed foot to closed wardrobe doors about 670 mm (419 mm with the bi-folds folded open); 1,070 mm clear in front of the bathroom gate; about 610 mm between the south bedside and the south wall.
- The dresser fills the corner up to the north bedside (about 1,100 x 457 x 762 mm) with a wider mirror; its downlight follows it.
- D1 to the rear ventilation shaft is a sliding door (client confirmation): two-panel, two-track aluminium slider in the wall thickness, glazing and charcoal frame assumed to match W1; about 490 mm clear with one panel parked. "Close doors" in the walkthrough slides it shut. RFI-017 item 1 now asks for frame, glazing and lock.
- Curved ceiling panel, its surface light and the fan re-centred over the bed; one wardrobe-side downlight nudged clear of the panel. Master ceiling preview, reflected plan, master renders and the static GLB rebuilt.

## 28 November 2026 - Master bedroom three-bay wardrobe wall, moved bed group and dresser

- Built client sketch revision 2 (`concepts/master-bedroom-three-wardrobe-sketch-2026-11-28-v2.png`) with the client's choices of bi-fold doors and no TV. The former TV wall, from the column face to the room-gate jamb (3,468 mm), is now three 1,156 mm wardrobes in the Bedroom 2 greige finish, full height with a filler to the 2,981 mm false ceiling.
- Wardrobe 1 beside the shaft door D1 is 305 mm deep overall including its panels and sits 38 mm behind the column line, so D1's opening is fully clear; D1 is modelled opening outward into the shaft. It holds shelves (about 225 mm clear) behind lower and loft sliding panel pairs, so nothing swings towards D1.
- Wardrobes 2 and 3 are about 610 mm deep: hanging rail at about 1,800 mm with a shelf above, shelf column, two internal drawers behind a 100 mm packer, bi-fold lower doors (four 276 x 2,316 mm leaves per bay on a 280 mm module, about 270 mm projection folded) and paired hinged lofts with tops at 2,874 mm. Walkthrough controls added for all of them.
- Removed the TV, console, both TV-wall stores, the east-wall store mirror, the TV power/data point and the west wardrobe beside the bathroom gate.
- Moved the bed, both bedsides, hidden locker, art, sconces and bedside charging 677 mm south; the gate-side bedside ends on the wardrobe end line. Bed foot to closed doors about 682 mm (419 mm with the bi-folds folded open); 1,521 mm in front of the bathroom gate.
- Added a dresser (about 650 x 457 x 762 mm, three drawers) with west-wall mirror, stool and a 6/16 A socket in the north-west corner by W1.
- Services and ceiling: entry switch on a boxed wardrobe end panel at the D2 latch jamb; downlights over the dresser, by the bathroom gate and washing the wardrobe fronts; fan moved with the bed; curved panel re-centred and kept about 203 mm off the wardrobe fronts with its main light now on the panel underside. Master ceiling preview and reflected plan refreshed.
- The static GLB is now exported whole from the walkthrough (doors closed) and carries the four drawing-room rope-light points itself; kitchen light lines and Bedroom 3 pendants are named in source. `export_ceilings_offline.cjs` now leaves such a GLB unchanged and writes previews only.
- Independent QA (`studio-control/qa/QA-MASTER-2026-11-28/qa-record.json`) passed with a site hold; its drawer, viewpoint, rail-height, loft-door, panel-overlap, dresser, ceiling-light and exporter findings were fixed and re-checked. Holds: RFI-017 (D1 hinge side, measured run, bi-fold hardware, Wardrobe 1 track, switch box) and RFI-014.

## 27 November 2026 - Separated kitchen lights and recessed drawing room onyx

- Separated all seven kitchen ceiling channels by at least about 183 mm centreline end gap; three downlight trims and the kitchen fan clear the lines and each other in plan. Removed the old ceiling light beside the fan in both the walkthrough and GLB. Shifted the third downlight inward to x 12.85 ft, z 44.95 ft; its trim is now about 718 mm from even the conservative east room edge, and all three downlights remain more than 600 mm from the modeled cabinet front/room bounds. Cabinet setback remains provisional and subject to RFI-014.
- Changed the drawing room outer and organic central fields to the same matte white as the kitchen, both at 9.78 ft. Moved the veined amber onyx-effect field up to 9.92 ft behind 43 mm white vertical reveals. Removed the visible yellow tube outlines and used concealed point-light wash in the interactive walkthrough; the static GLB stores the emissive panel and four concealed point lights. Refreshed all ceiling previews and the reflected plan.
- Rebuilt the offline walkthrough and GLB; recorded geometry and export checks in `model/false-ceiling-checks.json` and the requested independent QA record. Material transmission and rope diffuser remain conceptual until an illuminated full-size mock-up.

## 27 November 2026 - Kitchen light clearance from upper cabinet shutters

- Shifted and shortened the seven interrupted linear ceiling channels away from the RO-wall and window-wall upper cabinet fronts. The closest tube edge is about 623 mm from a cabinet face, leaving more than the modelled 417 mm loft shutter depth plus an indicative margin. All seven line segments and the central fan remain.
- Moved the west and south recessed downlights inward and checked all three trims against the same cabinet fronts; the nearest modelled trim edge is more than 600 mm away. Rebuilt the standalone walkthrough, static GLB, kitchen ceiling preview and reflected ceiling plan.
- These are provisional cabinet-front positions and shutter envelopes, not a hardware clearance certification. Confirm measured faces and the chosen door swing and light channel sections with the joiner and electrician under RFI-014.

## 27 November 2026 - Corrected kitchen and drawing room ceiling interpretation

- Moved the visible kitchen ceiling start to the upper-cabinet fronts: west run at x ≈ 1.95 ft and window-wall run at z ≈ 48.05 ft in the provisional plan. Loft tops and the assumed slab remain; cabinet/front and soffit junction must be site-measured.
- Corrected the drawing room to a brown perimeter and an organic brown central field at the same model height (9.78 ft / about 2,981 mm). The thick veined amber onyx-effect ring between them hangs to 9.55 ft (approximately 70 mm lower). Replaced the suspended centre globes and two centre ceiling fixtures with one fan; retained perimeter downlights. Its textured luminous material is a procedural approximation of the user PDF photograph, not a selected onyx product or a buildable lighting detail.
- Rebuilt the offline walkthrough, the textured GLB and the drawing-room/kitchen previews and reflected ceiling plan. Both model formats use one ceiling definition. RFI-014 continues to hold exact panel, diffusion, wiring, heat, access, structure and dimensions.

## 26 November 2026 - Client PDF ceiling designs in the maintained model

- Applied the five first-floor ceiling references to the drawing room, master bedroom, Bedroom 2, Bedroom 3 and kitchen. Drawing: amber flowing field, white organic centre, edge light and globe cluster. Master: curved white PoP centre and warm edge. Bedroom 2: flowing white ceiling ribs and rectangular warm cove, retaining the wardrobe-side band. Bedroom 3: two stepped rounded PoP frames and pendant cluster. Kitchen: interrupted right-angle warm light lines and ceiling fan.
- Excluded the Bedroom 2 wave wall panel and stairwell skylight, as the client directed. Retained the other rooms' existing ceiling treatment and the architect-traced layout.
- Rebuilt the standalone offline walkthrough, updated the static GLB and generated five ceiling-only concept previews and replaced the obsolete reflected ceiling plan. The offline exporter evaluates the same ceiling geometry as `model/interior.js`; GLB structure, active ceiling nodes and repeated export were checked. Local browser/WebGL and Blender visual QA could not run in the sandbox, so room-level appearance should be reviewed in the walkthrough.
- Heights, supports, fan anchorage, electrical routing, driver/access locations, beam/duct clearances and kitchen loft junction await site coordination under RFI-014.

## 18 November 2026 - Blender stills extended to the living room (visualisation only)

- Renamed the script to `model/build-tools/blender_render.py`, which now handles any room. It adds the walkthrough's living, living-reverse, TV-wall, sofa-wall and living-table viewpoints and sets exposure per view.
- New render-copy materials: sofa, stool, throw and rug fabrics with sheen and fine weave bump; honed TV stone; dark fluting; mirror; glossy TV screen; frosted puja glass; and the concealed ceiling cove as a warm LED in the evening.
- New stills: `renders/blender-living-day.png`, `renders/blender-living-evening.png`, `renders/blender-living-reverse-day.png` and `renders/blender-living-reverse-evening.png` (1800 × 1200, 256 samples). Compare them with `renders/final-living.png` and `renders/final-living-reverse.png`.
- No design, dimension or material selection changed. The sun direction is still illustrative.

## 18 November 2026 - Blender path-traced kitchen pilot (visualisation only)

- Added `model/build-tools/blender_render_kitchen.py`, which renders stills headlessly in Blender 5.2.4 LTS (Cycles, Metal GPU, OpenImageDenoise) from the unchanged `model/jaipur-first-floor.glb`. The GLB stays the only geometry source and nothing is written back to it.
- The render copy upgrades materials by name: polished granite with clear coat, wood-grain bump on the walnut laminate, matte sand laminate, glossy floor tile, brushed steel, thin window glass, and fine bevelled edges in the shading. Day light comes from a physical sky plus a sun lamp at the walkthrough's existing sun direction; the evening view uses only the modelled LED strips and ceiling lights. The view transform is Khronos PBR Neutral, so the specified #d0b48d sand and walnut hues hold.
- Render-only corrections: the columns are inset 2 mm (they sit flush with the wall faces, and the path tracer drew them as black patches beside the window), and the fridge uses a dark-steel copy of the shared steel material to match the approved kitchen image.
- New stills: `renders/blender-kitchen-day.png` and `renders/blender-kitchen-evening.png` (1800 × 1200, 256 samples, about 10–11 minutes each on the Apple M1). Compare them with `renders/current-kitchen-granite.png`.
- No design, dimension, material or approval change. The sun direction is illustrative because the site orientation has not been recorded. The view outside the window is left blank rather than inventing surroundings.

## 1 November 2026 - Sofa plank stops at the kitchen–living ledge (RFI-016)

- The walnut sofa service plank, its wall-wash LED and the south switch/USB charging panel no longer pass inside the R-019 ledge. The plank now ends 9 mm short of the ledge face, about 92 mm past the sofa arm instead of 360 mm; the charging panel moves with the plank end and stays reachable beside the arm. The ledge is unchanged.
- Rebuilt the walkthrough and GLB; refreshed the living, living-reverse, sofa-wall and ledge renders. A clash check now finds only the expected wall-skirting contact at the wall-flush ledge (to be scribed on site).

## 1 November 2026 - Merged the GitHub history: kitchen–living ledge restored

- GitHub's `main` held three 28–29 October commits that this checkout lacked. They were merged at the user's instruction, keeping all local work from 31 October onwards.
- The R-019 kitchen–living ledge is now in the current model unchanged: floor-supported, about 1,067 mm long, 600 mm deep and 762 mm high, set back near the sofa and flush to the west wall, with kitchen-facing drawer stacks, a light stone-look top and dark fluting on the living face. Its two walkthrough views (**Kitchen-living ledge — living face** and **— kitchen drawers**) are restored; `renders/current-kitchen-living-ledge.png` and `renders/current-kitchen-granite.png` are refreshed from the merged model.
- The kitchen granite study, developed in both histories, now carries one label, R-020, as GitHub had resolved; its texture and placement are the local version.
- Known clash carried over from GitHub: the ledge overlaps the south end of the walnut sofa service plank and its south charging panel. Recorded as RFI-016 for a decision; no geometry was changed in the merge.
- Rebuilt the walkthrough, GLB (now includes the ledge with full materials) and Bedroom 2/overview renders.

## 1 November 2026 - Bedroom 2 open 9 in compartment and ceiling from the wardrobe

- Removed the seven fixed shelves from the right bay's 229 mm compartment. It is now an open full-height slot, still 229 mm clear inside its boards; the rest of the bay is unchanged.
- The east perimeter drop of the Bedroom 2 ceiling tray now treats the wardrobe as the boundary. The drop still covers the 2 ft wardrobe, then projects the same 250 mm band as the other three sides into the room from the upper-door face; its underside stays at about 2,920 mm with a 15 mm clearance above the upper doors. The muted blue inset line and step to the central field moved with it, so the tray reads from the wardrobe rather than from the wall behind it. Ceiling levels, fan and lights are unchanged.
- Rebuilt the walkthrough, GLB and Bedroom 2 renders; `model/bedroom-2-wardrobe-checks.json` records zero compartment shelves and the 250 mm band projection. Ceiling setting-out remains under RFI-014.

## 1 November 2026 - Bedroom 2 client QA corrections

Applied directly after an independent site-QA review and the client's six observations; the corrected 3D interpretation was approved in chat before modelling.

- **Niche and bedside aligned.** The open walnut niche widens from 381 mm to about 600 mm, running from the north wall (closing the dead 3 in slot) to the floating bedside's front line. The bedside now sits just in front of the mirror, about 535 mm deep, with its front 9 mm clear of the north sliding leaf. Previously the tabletop projected 143 mm past the niche and fouled the leaf's path. The niche has four equal open tiers (about 474 mm clear) and warm LED profiles in both inner rear corners of every tier; the single top strip is removed. Its separate upper door widens to about 573 mm.
- **Mirror.** It now stops at about 2,374 mm, below the corner upper door (2,417 mm), and uses a pale blue-grey glass finish instead of the fully metallic material that rendered as a black strip. The vertical switchboard is slightly deeper.
- **Wardrobe re-proportioned.** The main wardrobe shortens from 3,278 mm to 3,135 mm (two bays of about 1,567 mm). The right compartment now keeps a full 229 mm clear width inside its boards (previously 197 mm). Both bays share a 520 mm shelf column; hanging widths are about 999 mm left and 752 mm right. Drawers, pull-out trays and the lower storage are split at the shelf-column gable so no unit exceeds about 1 m; the solid lower box is now an open basket. The compartment has fixed shelves about 300 mm apart.
- **Doors.** The broad sliding leaves overlap 35 mm (was 13 mm) and park flush with the far end; handles are lowered to about 1,050 mm centre. Each bay keeps two equal hinged upper doors (about 766 mm), re-split to the new bays rather than to the compartment.
- Rebuilt the walkthrough, GLB and Bedroom 2 renders, added `renders/bedroom-2-niche.png` and the **Bedroom 2 bedside niche** viewpoint, and recorded measured dimensions in `model/bedroom-2-wardrobe-checks.json`. The QA record is `studio-control/qa/QA-B2-2026-11-01/`.
- Not changed: the bed position. The bed-to-wardrobe clear lane is about 486–521 mm, below a comfortable 600 mm; this is added to RFI-015 for a site decision. The niche LED driver and switching need an electrician's check.

## 1 November 2026 - Bedroom 2 approved wardrobe sketch built in the maintained model

- Replaced the old fixed terracotta east wardrobe shutters, within the architect's 10 ft 9 in by 2 ft footprint, with two broad greige lower sliding leaves on separate tracks. Either leaf slides over the other bay. The two upper bays each have a pair of hinged shutters, with independent left/right controls. The static GLB exports all four upper shutters and both lower leaves closed.
- Converted the 1 ft 3 in north end store into the sketch's open walnut shelf niche with a separately operable upper cabinet door. Replaced the right bedside with a floating one-drawer unit whose top is at the modelled mattress level; extended the mirror to the top of the upper cabinets and added a vertical switchboard between it and the headboard. The right main bay has a 229 mm full-height outer compartment; hanging, shelves, drawer and pull-outs fit in the remaining width.
- Widened only Bedroom 2's east false-ceiling drop to the wardrobe face. Its underside and the wardrobe top meet at approximately 2,920 mm; the assumed 3,048 mm slab soffit and other rooms' ceilings are unchanged.
- Added walkthrough controls and close/open inspection views, rebuilt affected Bedroom 2 renders and the GLB, and recorded the browser, dimension and export checks in `model/bedroom-2-wardrobe-checks.json`. Hardware rating, pull-out clearance, wall fixings, electrical routing and measured ceiling levels remain RFI-014/RFI-015 execution checks.

## 1 November 2026 - Bedroom 2 hinged-upper and 229 mm compartment sketches

- Corrected both unapproved review images: upper storage now has two hinged shutters over each lower sliding bay, rather than sliding shutters. Upper bay divisions align with the two lower bays. The bedside mirror reaches the top of the upper cabinets.
- The right-open sketch adds a fixed full-height gable that forms an approximately 229 mm (9 in) compartment at the outer right of the exposed lower bay. The hanging section, shelf column, drawer and pull-outs are shown within the remaining width. The narrow compartment's use remains unspecified.
- Saved the corrected closed/open pair under `concepts/` and retained earlier sketches as provenance. No Bedroom 2 model, walkthrough or GLB change was made.

## 1 November 2026 - Bedroom 2 two-shutter closed/open sketch pair

- Superseded the four-narrow-shutter review sketch after the client's correction. The main wardrobe beyond the corner shelves now has two bay-width sliding shutters total; the loft above it has its own aligned two-shutter sliding pair. Internal partitions remain behind the door fronts.
- Added matched closed and right-open review sketches under `concepts/`. The open view shows one bay's hanging space, shelf column, drawer and lower pull-outs, plus the open right loft. The source image guides the storage arrangement only. No Bedroom 2 model, walkthrough or GLB change was made.

## 1 November 2026 - Bedroom 2 two-bay sliding wardrobe sketch

- Corrected the unapproved wardrobe sketch after the client's practicality review. The main wardrobe beyond the corner shelves is now drawn as two independent bays with two sliding leaves in each bay, a fixed central divider and upper storage split to match.
- Saved `concepts/bedroom-2-sliding-wardrobe-two-bays-sketch-2026-11-01.png` and preserved the earlier sketch. Bedroom 2 model, walkthrough and GLB remain unchanged while the client reviews the interpretation.

## 1 November 2026 - Bedroom 2 sliding wardrobe and top-storage sketch

- Added a new unapproved review sketch, `concepts/bedroom-2-sliding-wardrobe-loft-sketch-2026-11-01.png`, based on the client's separate sliding-wardrobe video. It shows a matching upper loft band with shelves behind its shutters and warm-greige main sliding leaves; one of each is open in the sketch to explain storage and movement.
- Retained the corrected bedside, mirror and vertical switchboard from the prior concept. Bedroom 2 model, walkthrough and GLB remain unchanged pending the client's interpretation decision and site joinery checks.

## 1 November 2026 - Bedroom 2 concept sketch correction

- Revised the unapproved sketch only: lowered the floating bedside top to mattress-top level, moved and extended the mirror from the top to the highest open shelf bay, and added a vertical switchboard between mirror and headboard from the tabletop to headboard top.
- Preserved the earlier sketch as provenance and saved the corrected version as `concepts/bedroom-2-wardrobe-corner-sketch-2026-11-01-v2.png`. No Bedroom 2 geometry, walkthrough or GLB change was made.

## 1 November 2026 - Living rug visibility and Bedroom 2 review sketch

- Added a walkthrough control to show or hide only the living rug. It starts visible; hiding it exposes the existing glossy ivory tile, and switching it back on restores the rug. The static GLB keeps the rug because its geometry has not changed.
- Captured `renders/living-without-rug.png` and checked the button's on/off state and floor visibility in the browser.
- Saved a separate Bedroom 2 concept sketch under `concepts/` for client review: floating one-drawer bedside corner, dark open niche and closed upper bay at the wardrobe end, with the main wardrobe shown as sliding doors. This is not an approved bedroom design or a 3D model change.

## 1 November 2026 - Corrected living table to four-corner stool layout

- Replaced the mistaken central pedestal with intersecting walnut support panels forming a plus beneath the rounded framed top. The four resulting corner bays each hold one muted olive hollow storage stool with a closed lift-up lid. The earlier three-stool interpretation below is superseded.
- Kept the 914 × 660 mm top, walnut/olive room palette and table position. All four stools tuck within the modelled tabletop footprint; modelled sofa/console side bands remain 916/920 mm. Confirm finished sizes, extraction and lid hardware with the fabricator.
- Rebuilt the walkthrough, GLB and affected renders; updated the dedicated table view and geometry check to require four stools in the four corner bays. Added an inspection still with the top temporarily hidden to reveal the plus support and all four stools; the top remains in the maintained model and GLB.

## 1 November 2026 - Living coffee table from client reference

- Replaced the 42 × 20 in four-leg table with a 36 × 26 in (914 × 660 mm) rounded walnut tray top on a central pedestal. Modelled tabletop height is about 454 mm.
- Added three movable muted olive upholstered storage stools; two are tucked beneath the table ends and one is shown pulled out with its storage lid open. The walnut matches the TV and sofa joinery, while olive picks up the room's botanical artwork.
- Retained the existing sofa, rug, TV/puja relationship and room layout. Shifted the table 76 mm toward the TV wall to keep the modelled long-side bands about 916 mm by the sofa and 920 mm by the console with stools tucked; verify the final furniture and clearances on site. Stool lid safety, support, upholstery and washable storage lining need a fabricator detail.
- Rebuilt the standalone walkthrough and GLB, refreshed the overview and living renders, and added a dedicated table detail view. `model/living-table-checks.json` records the browser/export checks.

## 1 November 2026 - Matte white false ceiling finish

- Changed every proposed false ceiling plane and dropped band to a clear matte white, including kitchen, bathrooms, store, lobby and passage. The warm wall paint and the bedroom/living decorative inset lines remain distinct.
- Rebuilt the standalone walkthrough, updated the GLB ceiling materials and refreshed the reflected ceiling concept plan. Ceiling levels and layout are unchanged.


## 1 November 2026 - False ceilings throughout the enclosed floor

- Added shallow dropped perimeter trays to the three bedrooms and living room, with a warm brass line in the master, muted blue lines in Bedrooms 2 and 3, and a warm cove line in the living room. Kept central fan/lighting fields high and simple.
- Added one plain flat ceiling to the kitchen; its existing loft fronts and exhaust service cupboard now terminate at the proposed finished ceiling without changing the approved module arrangement. Added plain flat ceilings to both bathrooms, the washing niche, store, lobby and short passage. The lift cabin ceiling, open stair and terrace remain as drawn.
- Retained the 3,048 mm slab-soffit assumption. Provisional finished levels: about 2,981 mm in bedroom/living central fields, 2,932 mm in the kitchen, and 2,993 mm in baths/store/lobby/passage. Perimeter drops are about 61–70 mm below the central fields. Repositioned ceiling fittings and fan stems to those visual levels.
- Rebuilt the standalone walkthrough and updated GLB geometry; added five ceiling viewpoints and a reflected ceiling concept plan. RFI-014 records the measured-section, fan fixing, lighting, moisture and service-access checks needed before an execution drawing.


## 1 November 2026 - TV stone and puja texture QA

- Repaired the procedural stone recipe for a grout-free slab and rebaked only its albedo, normal and roughness maps. A zero tile count had produced black maps, making the intended warm ivory TV backing and puja back liner appear dark blue or grey.
- Added recessed walnut carcass rails between the two puja drawers and below the independent diya tray. The wide blue recesses were exposed wall, not missing walnut texture. The drawer and tray clearances remain visible as narrow working reveals.
- Brought the 75 in TV closer to its backing by 305 mm (1 ft). Its prior stand-off cast a large rectangular evening shadow across the corrected stone. TV size, centre height, panel location and W5 clearance remain as established.
- Rebuilt the standalone walkthrough, GLB and nine current floor-view renders. Browser day/evening checks and independent specialist QA checked the corrected stone, walnut reveals, all 11 baked texture families and the exported GLB.
- On site, confirm the TV bracket fixes into masonry/structure, with enough depth for ventilation, plugs and cable bend radius. Confirm the puja rail and tray running clearances with the joinery fabricator.

## 31 October 2026 - Glossy ivory 2 ft x 4 ft floor tile and Git workflow

- The client's showroom tile is now the visualised finish on all dry interior floors: living, kitchen, store, lobby, lift landing, bedrooms and the short passage. Bathroom and terrace anti-slip floor concepts remain separate.
- Tile module: 610 × 1,220 mm (2 × 4 ft), straight laid with the long side along the existing plan x direction and 1 mm joints. The image was cleaned from `IMG_9981.HEIC` to remove showroom reflections; the model repeats one sample, so actual boxes will vary.
- The standalone walkthrough embeds the tile image so local `file://` browsers can render it. The GLB and nine current floor views were regenerated. The material assignment, texture repeat and GLB structure were checked.
- The project workflow now uses direct edits to this single model, followed by checks and one coherent Git commit. Routine draft/promotion gates are retired; historical records remain provenance.
- Before execution, confirm supplier wet slip data and test a wet sample underfoot, especially in the kitchen and older-adult routes; check shade variation, thickness, flatness and finished-floor clearances on site.

## 28 October 2026 - R-020 kitchen slab in the client's granite

Applied directly to this model on the user's instruction. This granite is under consideration, not a final selection.

- **Both kitchen worktop runs now show the granite from the client's site photo.** The photo is saved as `kitchen-granite-reference.jpg`. The texture shows:
  - a polished black base;
  - dense, crinkled banding;
  - flowing copper and rust patches.
- **The banding runs along each run, both the window wall and the RO wall,** the way a fabricator would normally cut it. The joint at the L-corner and the exact figure are to be agreed when the slab is selected.
- The texture is an approximation of the photo, and real slabs vary by block and batch.
- Other granite in the house, such as the bedside tops, the locker lid and the vanity, is unchanged.
- The GLB is re-exported. The stills are not regenerated.
- This study was developed separately in this checkout and on GitHub. When the two histories were merged on 1 November 2026 it took the label R-020, freeing R-019 for the kitchen–living ledge below.

## 28 October 2026 - R-019 kitchen–living ledge and Git workflow

- Integrated the user's slab/storage change into the single maintained model. The 1,067 mm long, approximately 600 mm deep, 762 mm high unit is set back near the sofa and meets the west wall along its side. Drawers face the kitchen; the living face has shallow dark fluting, a light stone-look top and an illustrative warm under-lip light.
- The traced model leaves approximately 101 mm at the sofa end and 1,562 mm on the east approach before finish tolerances. Wall scribing, anti-tip restraint, concealed wiring and operating clearances need site/fabricator checks; this is not a fabrication drawing.
- Updated the interactive walkthrough and the GLB. The GLB uses simple box geometry for the new joinery; the walkthrough has the richer live material/edge depiction.
- Per the user's workflow instruction, Git commits now track each coherent change to this one maintained model. Routine revisions no longer create separate 3D draft folders or wait for a draft-promotion step. The architect layout and protected room decisions still govern physical changes.

## 28 October 2026 - R-018 bathroom wall tile to the ceiling

Applied directly to this model on the user's instruction.

- **All bathroom wall tile now runs floor to ceiling (10 ft).** Before, it stopped at 7 ft 2 in. This applies to the master bathroom, its washing niche and the common bathroom.
- **The master shower's green vertical tile continues to the ceiling.** The top course is a cut tile of about 145 mm.
- **Tile fills the panels above the openings:**
  - above doors D3 and D5, from the 8 ft 3 in lintel;
  - above window W9, from 9 ft 6 in;
  - above window W4, from 9 ft. The W4 window band itself stays open.
- **The common bathroom's north (lobby-side) wall is now tiled full height.** It was painted before. The user confirmed this on 28 Oct 2026.
- The GLB is re-exported. The stills are not regenerated.

## 28 October 2026 - R-017 smoother movement, same detail

Applied directly to this model on the user's instruction. Nothing in the design or the render quality changes.

- **Shadows are cached.** The sun shadow and the two room-light shadows were redrawn on every frame, and that was most of the frame cost. They are now redrawn only when a light, door or fitting changes. The house is static, so the picture is pixel-identical.
- **One draw per screen frame.** Dragging and scrolling used to render inside each mouse event, sometimes several times per frame. The animation loop now draws once per frame.
- **Eased motion.** Look, orbit and walking speed glide toward the input instead of stepping. Top walking speed is unchanged.
- **Unchanged:** textures, resolution, anti-aliasing, soft shadows (AO), shadow sharpness, lights and geometry. The GLB and stills are not affected.

## 27 October 2026 - R-016 QA fixes (items 1–5 of the post-R-015 review)

Applied directly to this model on the user's instruction, from `studio-control/qa/BASELINE-2026-10-27/QA-REPORT.md`.

- **Master towel bar and robe hooks moved** off the wall directly opposite the open shower front.
  - They are now on the east wall south of the shower line: the bar is at z 27.45–29.00 ft and the hooks at 29.35 and 29.75 ft, at the same heights as before.
  - They sit beside the walk to the WC and washer. The hand-towel ring by the vanity is unchanged.
- **WC collision boxes now follow the WC rotation.** This affects both the master and common WCs, which were rotated 90° but had unrotated collision boxes.
- **Captions updated.**
  - "Reference draft" is dropped from the master bathroom viewpoint names, and the route caption now reads 745 mm.
  - The page header now says "Updated 27 Oct 2026".
  - The plan note gains a short master bathroom line.
- **Stale records corrected.**
  - `docs/LATEST_COMPLETE_HOUSE_DESIGN.json`: the dry route, the through-glass towel rail and the consolidation outcome are marked as superseded.
  - RFI-013: the border and glass-fixing wording is updated.
  - The R-014 and R-015 entries above wrongly said the kitchen backsplash uses the 4 ft x 2 ft floor tile. It uses the anti-slip bathroom tile, and both entries are corrected.
- The stills are left as they are, at the user's request.

## 27 October 2026 - R-015 open master shower, 1 mm floor joints

Applied directly to this model on the user's instruction.

- **Master bath glass removed.** Both arched fluted-glass returns are gone, together with:
  - their brass frames, wall profiles and floor channels;
  - their collision walls;
  - the glass-mounted towel rail and its stand-offs, which had nothing left to fix to.
  The shower is now a fully open wet zone.
- **"Hide master bath glass" button removed**, along with its viewer code.
- **Black border strip removed** from the floor across the shower front, between where the two partitions stood. The linear drain along the back wall under the mixer stays, flush with the floor.
- **All floor tile joints are now 1 mm.** They were about 8–12 mm wide on the textures.
  - Re-baked: the 4 ft x 2 ft vitrified tile (all dry rooms and the passage) and the anti-slip bathroom and balcony tile (bath floors and walls, outdoor areas and the kitchen backsplash).
  - The master bath octagon floor is redrawn with 1 mm joints. Its small black dot inserts are part of the tile pattern, not joints, so they stay.
- **Viewpoint captions updated** to describe the open shower.
- **Site note:** without glass, spray will reach the vanity, the WC and the route to the washer. Waterproof the whole bathroom floor, with an upturn of at least 300 mm on all walls; keep the floor anti-slip; fix towel hooks outside the direct spray. This is added to RFI-013.
- Stills in `renders/` were not regenerated, so the master bath images still show the glass, including `bath-master-glass-hidden.png`.

## 27 October 2026 - R-014 evening light, 4 ft x 2 ft tiles, pillows and cushions, appliances, passage floor

Applied directly to this model on the user's instruction.

- **Evening mode is brighter.**
  - Room lights at night go from 1.3x to 2.1x.
  - Ambient fill goes from 0.14 to 0.34, exposure from 1.08 to 1.32, and evening reflections from 0.50 to 0.75.
  - Measured average screen brightness in evening mode (0–255, soft shadows off) rose in every room, with no blown-out areas:

    | Room | Before | After |
    |---|---|---|
    | Living | 112 | 158 |
    | Master bedroom | 70 | 109 |
    | Kitchen | 90 | 125 |
    | Bedroom 2 | 86 | 128 |
    | Master bath | 94 | 136 |

- **Floor tiles are 4 ft x 2 ft** (about 1,220 x 610 mm), laid straight, with the long side along the plan x axis.
  - The tile texture was re-baked; it was 2 x 2 ft before.
  - It applies wherever the vitrified floor tile is used: all dry rooms and the new passage. (Corrected by R-016: the kitchen backsplash uses the anti-slip bathroom tile, not this one.)
  - Bathroom floors keep their smaller anti-slip tiles, which suit drainage slopes better than large tiles do.
- **Grey patch outside the common bathroom is fixed.** The 3 ft 6 in x 3 ft 10 in passage between the Bedroom 2 door (D4), the common bath and the living room is not a room in the traced plan. It had no floor or ceiling, so the grey slab showed through. It now has the same tile floor and a ceiling. Walls and doors are unchanged.
- **Pillows and cushions are shaped like real pillows**, no longer rounded boxes. They have a crowned middle that thins to a sewn seam, slightly pinched corners and a small dent.
  - Beds: the sleeping pillows lean against the headboard, a square accent cushion sits in front of each, and the duvets are softened.
  - Sofa: the single seat cushion (still one piece, no divisions) and the back are plumper.
  - Sofa loose cushions: these were buried inside the sofa back. They now sit on the seat and lean against it.
- **Appliances have more realistic shapes.**
  - **Refrigerator:**
    - separate freezer and fridge doors with a dark gap between them;
    - bar handles on stand-offs, a door display, a toe-kick grille and a hinge cover.
  - **Split ACs (all four):** a curved split-unit body, a swing flap, vertical vanes, a front panel groove and a display.
  - **Washing machine:**
    - a chrome porthole ring, domed glass and a recessed drum;
    - a door pull and a detergent drawer.
- **Follow-up fix (same day, after user screenshots).** The upright cushions were rendering inside out because my axis remap mirrored the mesh, which flipped its faces. These were the bed accent cushions, the sofa back and the two sofa-return cushions. They looked hollow and see-through, with no texture. The remap is now a pure rotation, and every face of all 23 pillows, cushions and duvets has been checked to point outward.
- **Loading fix.** Textures now load on the image `onload` event, not `img.decode()`, which never finished in one test browser and left the textures blank.
- **Unchanged:** sizes and positions used for planning. Collision areas, fixture records and viewpoints are identical to before, as checked in the browser. The mesh-by-mesh comparison changed only the objects listed above.
- **Files:** `walkthrough.html` was rebuilt and the GLB re-exported (19.2 MB). The stills in `renders/` and `realistic/` were not regenerated, so they still show the old tiles, pillows and appliances.

## 27 October 2026 - R-013 living-room plant removed

- Removed the 2.7 ft potted plant that stood in the living room in line with the main door D6, at x 14.85 ft, z 22.57 ft (about 4.4 ft inside the door). It was the only plant in the living room. The plant had no collision or feature record, so only its meshes are gone.
- Nothing else changed. The kitchen planters and the terrace plant stay.
- `walkthrough.html` was rebuilt and the GLB re-exported. The existing living-room stills in `renders/` and `realistic/` were not regenerated and still show the plant.
- Applied directly to this model on the user's instruction. No draft was made and no independent QA was run.

## 27 October 2026 - Consolidation: R-012 master bathroom and R-008 realism merged; one model only

On the user's instruction ("merge the complete draft to the main baseline version … bring the project to a single 3D model"), and after the user chose to merge R-008 too, two drafts were merged into this model, and every other model copy was retired.

**R-012 master bathroom and raised washer (rev 4.1)**
- **Shower.** It is 900 × 1,220 mm between two fixed arched fluted-glass returns, one on the vanity side and one on the WC side. The front is open, 1,220 mm wide, with no kerb. Green vertical tile lines the back wall, and the brass thermostatic mixer, rain head and hand shower are fixed to the tile face.
- **Drain.** A brass linear drain runs along the back wall under the mixer. It is flush with the floor (the highest part is 0.3 mm proud in the model). It passes over the architect's floor-drain point (plan ≈ x 1.27 ft, z 26.37–26.42 ft), so the outlet moves about 75 mm. The floor falls away from the open front. A black border tile marks the wet zone.
- **Dry route.** The route to the WC and washer is 745 mm from wall to glass, narrowing to 676 mm at the towel bar. The user accepted this, and accepted that the mixer is on the back wall.
- **Hot water.** A 25 L vertical geyser sits high in the north-west corner above the vanity. Its underside is at 2,256 mm and its top at about 2,905 mm. It has a high-level IP-rated outlet. The PRV discharges through the wall chase to a tundish into the basin waste. An insulated hot line runs about 3 m to the mixer. The horizontal geyser over the door is removed.
- **Towels.** A through-glass brass towel rail sits on the dry face of the vanity-side return, 1,100 mm high and 42 mm off the glass. A towel bar and two robe hooks are on the east wall, and a hand-towel ring is beside the vanity.
- **Future grab bars and seat.** Blocking is recorded behind the tile for a vertical grab bar by the mixer, a fold-down shower seat, and a fold-up bar beside the WC.
- **Vanity and WC.** User-confirmed on 27 Oct:
  - a floating white vanity with a stone top and an arched brass-rim mirror, within the vanity width (it holds less storage than the old floor-standing cabinet);
  - a shallow sage cupboard above the WC;
  - brass WC fittings and a tiled cistern box.
- **Wall finishes.** The walls are pale stone tile to 7 ft 2 in, including the W9/WC wall and the washing niche. The floor is a matte octagon tile with black dots.
- **Washing niche.**
  - The front-load washer sits on a platform with a marble top at 610 mm. The support is a concept only (RFI-013).
  - Two lift-out laundry baskets sit below.
  - The angle valve and the RCD socket are on opposite walls, above the machine.
  - The hose runs to a standpipe behind the platform.
  - The cupboard is lifted to 6 ft 7 in.
- **Shower light.** The downlight inside the shower is flagged IP65 on an RCD circuit.
- **QA.**
  - Author checks: 33/33.
  - Independent QA R-012-site-qa-03 (medium reasoning; selected model in the QA run record) passed with holds.
  - Rev 3 independent QA (site-qa-02) had failed on the drain shift (150 mm stated, about 0.7 m in reality). That was re-decided by the user.
  - QA records are kept in `studio-control/qa/R-012/`.

**R-008 realism pass (visual only)**
- **Materials.** Procedural PBR materials (albedo, normal and roughness) are baked into `model/textures-baked.js` and generated by `model/realism.js`. Tile, bath tile, TV stone, walnut, plaster, laminate, linen, cotton, rug and granite are in real-world feet. Clear-coat, sheen and anisotropic metals are applied.
- **Light and shadows.** Day and evening environments now feed reflections. A "Soft shadows" button switches ambient occlusion (post-processing in `model/three-postfx.js`).
- **Edges.** Joinery boxes get 2–3 mm rounded edges. Bounding boxes are unchanged.
- **Merge conflict.** R-008 replaced the canvas textures, so the master-bath octagon floor keeps its own small canvas texture, scaled to about 150 mm octagons.
- **Effect on geometry.** None outside the bathroom: all 1,788 meshes outside the master bathroom and niche are identical to the 15 Oct baseline. That baseline already includes R-010 and R-011, so the merge undid neither.
- **Not measured.** Load time and frame rate on a real GPU were not measured. In the software browser, R-008 loaded in about 36 s against 13 s before.
- **Rebuild tools.** The texture and post-processing tools are in `model/build-tools/`. They need Node, Playwright and esbuild, none of which are on this Mac.

**New viewer control**
- **Hide master bath glass.** This button hides and shows both arched glass returns, their brass frames and the glass-mounted towel rail, so you can see into the shower. It is for viewing only: the glass is still part of the design, and walk-mode collisions still apply. The GLB always contains the glass.

**Files**
- **Updated:**
  - `model/interior.js`, plus the new `model/realism.js`, `model/textures-baked.js` and `model/three-postfx.js`;
  - `walkthrough.template.html` (Soft shadows and Hide master bath glass buttons), `rebuild_walkthrough.py` and `walkthrough.html`;
  - `model/jaipur-first-floor.glb`, re-exported at 18.4 MB (was 7.6 MB; the PBR textures account for the increase).
- **Renders:**
  - Re-rendered: `renders/bath-master.png`, `bath-master-reverse.png` and `washing.png`.
  - Added: `bath-master-entry.png` and `bath-master-glass-hidden.png` (daylight, no ambient occlusion).
  - Not regenerated: the other stills and `realistic/`, so they still show the pre-R-008 materials.
- **Retired** (moved to the macOS Trash folder `jaipur-home-trash-2026-10-27`, so they can be recovered until the Trash is emptied):
  - draft folders R-001 to R-012;
  - old model folders `output/jaipur-home-v2` to `v7`;
  - the pre-merge copies of this model's changed files.
- **Not merged:** R-009, the Blender path-traced render kit, was retired. R-001 to R-005, the TV-unit renders, had already been withdrawn.
- **Still open:** RFI-013 (master bathroom and washing niche) is now in `studio-control/rfis.json`. The site holds stay open: geyser wall and fixing, washer support, standpipe, drain falls and waterproofing, through-glass rail fixing, blocking, the shared east wall and W9.

## 15 October 2026 - R-011 revised architect layout (Bedroom 2, Bedroom 3, lobby, rear shaft)

The architect's revised layout ("Revised Interior Layout OP-1", sheet dated 14 October 2026) replaces `architect-layout.pdf`; the 10 September original is kept as `architect-layout-2026-09-10-superseded.pdf`. Dimensions below were read from the revised sheet (written dimension chains, plus outline sizes measured from the PDF vectors where nothing is written). Applied directly to the baseline on the user's instruction.

- **Bedroom 2 study unit.** The TV unit is replaced by a STUDY UNIT, 5 ft wide x 1 ft 6 in deep (plan outline x 16.19-21.19 ft, z 10.88-12.37 ft), about 3 in off the south wall, its face 3 ft 9 in from the bed foot as dimensioned. The TV and its console are removed. Desk height 2 ft 6 in, a three-drawer pedestal at the east end and a modesty panel are assumptions (the plan shows only the outline); proposed power/data panel on the wall above.
- **Bedroom 2 AC.** Removed from the west wall and placed on the south wall, centred over the study unit (plan symbol 3 ft wide).
- **Lobby shoe rack.** New SHOE RACK against the lobby east wall, 1 ft deep x 3 ft long, starting at the lift-entry wall face (plan outline x 25.25-26.25 ft). Height 3 ft 3 in (kept below the lobby controls) and open shelves are assumptions.
- **Rear-shaft kota/granite shelf.** New KOTTA/GRENITE SELF along the west wall of the rear ventilation shaft, 1 ft 9 in deep over the shaft's full 4 ft 3 in length (plan lines x 0.75-2.50 ft). Height 2 ft 6 in, 1.5 in slab and three kota corbels are assumptions; the shaft walls and status are unchanged (RFI-011).
- **Bedroom 3 east wall.** Run re-laid to the revised chain 2 ft 9 in wardrobe + 2 ft store + 5 ft folding iron table + 1 ft 6 in shelf + 4 ft 3 in wardrobe = 15 ft 6 in (was 2 ft 10 in / 2 ft / 5 ft 6 in / 11 in / 4 ft 3 in). The iron table is 5 ft x 1 ft 9 in (R-007 had 5 ft 6 in from an image); bed-to-table gap is 2 ft 3 in as dimensioned. Store and shelf back faces now sit exactly on the east wall face (they were 7 mm inside it).
- **Kitchen sink.** No model change: the approved double-bowl sink already matches the revised plan's double bowl.
- **Not modelled, by instruction:** an AC symbol on the kitchen/dining east wall; the plan label change "LOCKER HIDEEN" to "LOCKER" (Master locker stays concealed pending RFI-008).
- Added viewpoints Bedroom 2 study unit, Lobby shoe rack, Rear shaft kota shelf. Regenerated bedroom-2, final-bedroom-2, final-bedroom-2-entry, bedroom-3, both iron-table stills, lobby, overview and both overhead stills; added bedroom-2-study, lobby-shoe-rack and rear-shaft-shelf. Re-exported the GLB. Other stills were not regenerated and were rendered on a different machine, so these new ones differ slightly in tone from the rest.
- Nothing else changed: every mesh outside the edited zones is identical to the previous baseline. 31 of 31 author checks pass; independent QA was not run (author checks are in studio-control/drafts/R-011/verification/).

## 15 October 2026 - R-010 Bedroom 2 east-wall almirah overlap

- Fixed the Bedroom 2 east wall, where the oak end store and the sage wardrobe overlapped by about 6 in, so their doors collided in the walkthrough.
- The architect plan dimensions this wall as 3 in + 1 ft 3 in store + 10 ft 9 in wardrobe = 12 ft 3 in, which is the room length. The model had the store 2 ft long along the wall (the drawn 2 ft is its depth), giving 12 ft 9 in.
- The store is now 1 ft 3 in long (z 0.625 to 1.875 ft) and abuts the unchanged 10 ft 9 in wardrobe; depth stays 2 ft and its back face sits on the east wall face. A 0.72 in shutter reveal remains between the two doors.
- Everything stays inside the architect's Bedroom 2 envelope; the 3 in strip between the north wall and the store is left open as drawn.
- No other geometry changed: 1,913 of 1,920 meshes are identical; only the store's own parts differ.
- Regenerated bedroom-2, final-bedroom-2, overview, measured-overhead and final-measured-overhead and re-exported the GLB. The Bedroom 2 hall-entry view is unaffected.
- Independent QA was not run; the author's checks are in studio-control/drafts/R-010/verification/. Promoted directly on the user's instruction.

## 13 October 2026 - R-007 Bedroom 3 folding iron table

- Revised architect plan for Bedroom 3 received: the TV unit is replaced by a FOLDING IRON TABLE, 5 ft 6 in long x 1 ft 9 in deep, on the east wall in the same position.
- Removed the Bedroom 3 TV and TV unit.
- Modelled the table as a wall-hinged padded leaf (surface 2 ft 9 in, assumed) that folds up into a shallow frame; open by default. New walkthrough control "Fold iron table up / down"; the GLB exports it open.
- Added a proposed socket below the table.
- The rest of the Bedroom 3 layout already matched the revised drawing and is unchanged.
- Regenerated bedroom-3, overview and both overhead renders; added open and folded iron-table views.

## 13 October 2026 - R-006 model corrections to the architect plan

- Moved the Bedroom 2 AC from the south wall to the west wall, as drawn.
- Corrected window sills: W2 now 2 ft 6 in; W9 now 1 ft 6 in (raised as RFI-006).
- Added the drawn mirrors: Master east-wall store, Bedroom 2 north wall, Bedroom 3 store.
- Reset the Bedroom 3 east-wall run to the drawn 2 ft 10 in wardrobe, 2 ft store with mirror, 5 ft 6 in TV unit, 11 in shelf and 4 ft 3 in wardrobe.
- Added the Master hidden locker inside the north-west bedside, and the BRICK return beside the store column (provisional height).
- D6 and D9 are now two-way doors; the walkthrough has a "Flip two-way doors" control.
- Fixed the collision box of rotated cabinets and beds (Bedroom 2 TV console).
- Regenerated 22 model renders from the corrected model; kitchen and store image prompts are marked superseded.
- Bedroom 2 bed-group shift was deliberately not changed.

## 23 September 2026 - Bedroom 2 sleeping-group shift

- Shifted the Bedroom 2 bed and both bedside tables approximately 538 mm (1 ft 9.2 in) toward the east almirah.
- Positioned the almirah-side bedside table so its granite top meets the almirah side exactly, with no overlap.
- Shifted both bedside charging points, the headboard artwork and the ceiling fan with the bed to retain alignment.
- Removed the previous 545 mm gap between the almirah-side table and almirah.
- Kept the bed size, almirah, doorway, windows and masonry unchanged.

## 23 September 2026 - Bedroom 2 privacy-screen rollback

- Removed the proposed inner-entry privacy screen after review; it was visually intrusive and compromised the sense of arrival.
- Restored Bedroom 2 to its prior furniture-only layout while retaining the measured 545 mm bedside-to-wardrobe gap for the next layout correction.
- No masonry, doorway or other room geometry was changed.

## 23 September 2026 - Bedroom 2 entrance privacy

- Confirmed the modeled bedside-to-wardrobe cabinet clearance as approximately 545 mm (1 ft 9 1/2 in).
- Added an opaque lightweight screen across the inner entry so the bed is not directly visible from the hall; entry now turns right around its free end.
- Retained the architect's constructed Bedroom 2 doorway and existing masonry.
- Preserved the full constructed entrance and approximately 950 mm (3 ft 1 1/2 in) turning clearance between the privacy screen and the bed foot.
- Added a full-length dressing mirror on the bedroom-facing side so the new screen performs a second practical function.
- Limited the screen to 5 ft 9 in high, leaving the upper zone open for the nearby high-level AC airflow.

## 23 September 2026 - Practical puja-corner operation

- Converted the four fluted-glass leaves from a fixed-open depiction into operable closed and pocketed-open states in the walkthrough.
- Added separate **Open/close puja cabinet** and **Pull out/retract diya tray** controls. Pulling out the tray opens the shrine; closing the shrine retracts the tray first.
- Widened the diya tray fascia to the cabinet width and the working tray to the full clear internal width, with a removable brass drip liner, raised oil-retaining edges and a non-combustible stone base.
- Reorganized storage as a shallow daily-use drawer above a deeper bulk-supplies drawer.
- Shifted the altar and removable two-tier idol riser to improve reach, while retaining exactly seven idols and eight photo frames.
- Kept photo lights shielded and outside the flame plume; retained permanent high and low ventilation.
- Moved the light/service control from an over-high internal position to the accessible outer cabinet side, away from the flame zone.
- Marked the tray for positive open/closed stops and minimum 25 kg-rated full-extension runners for fabrication coordination.

## 23 September 2026 - Living services and furniture coordination

- Raised the centreline of the 75 in living-room TV by 1 ft while retaining its 16:9 size.
- Moved the living AC from the passage opening to the centre of the solid left wall.
- Moved the main-door control panel below window W5, above the low TV console.
- Reworked the sofa-wall joinery as a walnut service plank with wall-wash lighting. The plank extends beyond both sofa arms so the two switch/socket/USB panels remain visible and reachable.
- Closed the backrest gap at the L corner with a continuous upholstered connector.
- Extended the sofa return to the end of the solid AC wall.
- Reduced and separated the plank projection so the sofa back no longer rests on it.
- Rotated both plank control panels upward to face the ceiling.
- Retained the architect-traced structure, masonry openings, staircase, lift, kitchen and puja unit.

## 23 September 2026 - TV wall correction

- Shifted the ceiling-height TV backing approximately 220 mm right so it clears W5.
- Extended the low TV console left to the W5 centreline.
- Raised the stone backing and fluted walnut side members to the 10 ft ceiling.

## 23 September 2026 - Final living-room layout

- Coordinated the 11 ft continuous sofa run, 4 ft 6 in return, 42 x 20 in centre table, rug, botanical artwork, 75 in TV and concealed-service console.
- Preserved the approved kitchen and puja designs.

## Earlier history (retired model folders, summarised 27 October 2026)

These folders were deleted in the 27 October consolidation. Their decisions survive in this model and in `docs/PROJECT_HANDOFF.md` §3.

- **Original package (12 Sep 2026)** — `Suresh-Ji-first-floor-interiors.zip`. This was the first whole-floor walkthrough and GLB, traced from the architect's OP-1 layout of 10 Sep. It included realistic concept images per room.
- **v2 (14 Sep)** — revised from the OP-1 drawing, with bathroom, kitchen and remaining-room revision prompts. Also packaged as `jaipur-home-revised-2026-09-14.zip`.
- **v3 (Sep)** — kitchen alignment preview. The hob moved 366 mm so the hob and the concealed chimney share a centreline. Chimney casing clears the window by 77 mm and the exhaust frame by 21.7 mm. A whole-house theme was not created.
- **v4 (Sep)** — approved kitchen. It follows the 14 Sep image and the Vivek PPT elevations, with a single lift-up chimney, an equal-width drying rack and sink, a hidden RO and a sink geyser. Also packaged as `jaipur-home-approved-kitchen-v4.zip`.
- **v5 (Sep)** — final hall and puja coordination:
  - L1 room base, L2 TV and service joinery, L3 botanical art;
  - 75 in TV and an 8 ft 6 in console;
  - puja inside the 3 ft 6 in × 1 ft 1.5 in footprint, with 7 idols, 8 photos, a pull-out diya tray and pocket-fold leaves.
- **v6 (Sep)** — final living room. It has an 11 ft sofa run with a 4 ft 6 in return and 36 in seat depth, a 42 × 20 in centre table, and a large rug.
- **v7 (23 Sep)** — TV wall. The backing moved 8.7 in right to clear W5 and now runs full height; the console extends to the window centreline. From 23 Sep, `output/jaipur-home` became the single maintained model (entries above).
- **Withdrawn drafts:** R-001 to R-005 (TV-unit and living render variants, Oct 2026), withdrawn by the user.
