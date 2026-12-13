# Jaipur Home — Complete Project Handoff

## Master bathroom Set 6 Option 1 — 13 December 2026

The client finalised Option 1 of Set 6. The maintained [walkthrough](../output/jaipur-home/walkthrough.html) and [GLB](../output/jaipur-home/model/jaipur-first-floor.glb) now show dark brown/amber focus tile on the complete long wall behind the open shower and vanity, including the concealed-cistern face. The other walls, washing niche and floor use the pale beige Set 6 tile. Nominal 610 × 1,220 mm tiles are shown vertically on walls; the silver fittings, existing mirror, WC, window, raised washer, drain and room geometry remain. Actual-model views: [from the entry](../output/jaipur-home/renders/bath-master-set6-entry.png), [toward the vanity](../output/jaipur-home/renders/bath-master-set6-vanity.png) and [washing niche](../output/jaipur-home/renders/bath-master-set6-washing-niche.png). [Browser audit](../output/jaipur-home/model/master-bath-set6-checks.json) confirms the material placement and retained Set 4 common bathroom; [GLB comparison](../output/jaipur-home/model/master-bath-set6-preservation-checks.json) confirms other geometry. The tile swatches approximate the approved concept because the temporary showroom photograph is unavailable on disk. Confirm supplied shade/print, wet grip, waterproofing, falls, drain and electrical/geyser details before execution (RFI-004/005/013).

## Bathroom 2 shower and opposite-wall correction — 13 December 2026

The client clarified that the common-bathroom shower fittings belong directly below the W4/exhaust opening on the long east wall, and the deep-blue Set 4 focus tile covers **both opposite short end walls**. The long side walls and concealed cistern block remain white/cyan veined; pale-blue flooring, silver fittings and the open shower remain. The corrected [walkthrough](../output/jaipur-home/walkthrough.html), [GLB](../output/jaipur-home/model/jaipur-first-floor.glb), [shower view](../output/jaipur-home/renders/bath-common-set4-corrected-shower.png) and [opposite-wall view](../output/jaipur-home/renders/bath-common-set4-corrected-opposite-wall.png) supersede the earlier Set 4 model views. [Browser check](../output/jaipur-home/model/common-bath-set4-layout-correction-checks.json) verifies the shower position against the exhaust and both dark walls; [GLB comparison](../output/jaipur-home/model/common-bath-set4-layout-correction-preservation-checks.json) verifies the rest of the model. RFI-004 still holds on-site waterproofing, falls, drain, threshold and floor wet grip. The saved Blender common-bathroom still predates the open shower and current finishes.

## Bathroom 2 / common bathroom Set 4 Option 1 — 13 December 2026

The client selected Set 4 Option 1 from the three-placement common-bathroom comparison. The maintained [walkthrough](../output/jaipur-home/walkthrough.html) and [GLB](../output/jaipur-home/model/jaipur-first-floor.glb) now show the deep mineral-blue focus tile on the complete short shower end wall, white/cyan-veined tile on the other walls and concealed cistern enclosure, and the pale blue floor tile. The shower stays open without glass and fittings stay silver. [Shower-wall model view](../output/jaipur-home/renders/bath-common-set4-shower-wall.png), [vanity/WC model view](../output/jaipur-home/renders/bath-common-set4-wc-vanity.png), and [browser/GLB check](../output/jaipur-home/model/common-bath-set4-checks.json) document the change. The tile swatches are visual approximations from the approved concept because the temporary showroom screenshots are no longer present on disk; verify the delivered sample, print repeat and site setting-out. RFI-004 still holds wet slip, waterproofing, falls, drain and threshold for the fully open shower. The saved Blender common-bathroom still predates both the glass removal and these finishes.

## Common bathroom open shower and Sets 1–8 options — 10 December 2026

The client removed the common bathroom's glass shower partition. The maintained model, walkthrough and GLB now show the shower fully open, with the existing mixer, square drain, exhaust, vanity, WC and room enclosure retained. [Direct model view](../output/jaipur-home/renders/bath-common-open-shower.png). The older saved Blender common-bathroom still is stale for this change. The [Sets 1–8 comparison index](../output/jaipur-home/concepts/common-bathroom-all-8-sets-2026-12-10.md) and [all-set overview](../output/jaipur-home/concepts/common-bathroom-all-8-sets-three-options-overview-2026-12-10.png) show three separate focus-tile placements per set: full short shower wall, one 610 mm shower strip, or long vanity/WC wall. At this 10 December stage, no tile placement had been selected for the maintained model. With no screen, check water migration across the entire common-bathroom floor, falls toward the existing drain, waterproofing and the selected floor tile's wet slip resistance under RFI-004 before execution.

## Current kitchen Blender views — 9 December 2026

The saved Blender scene has been rebuilt from the D-051/D-052 GLB. Open the [ten kitchen stills](../output/jaipur-home/renders/BLENDER-KITCHEN-IMAGES.md) or [day/night contact sheet](../output/jaipur-home/renders/blender-kitchen-contact-sheet.jpg): complete window wall, wide kitchen, W7 cooktop detail, RO/sink wall, and matka/fridge/room context. The new straight-on pair includes W8 and W7, the full loft run, base cabinets, floor and wall returns. Cycles renders are 1440 × 960 with current model stone, walnut, tile and appliance materials. Scene reopen checks match all 2,698 GLB mesh instances, with 21 cameras and 64 packed textures; all ten image hashes and dimensions pass. Other room stills remain from D-050. The kitchen elevation E-05, R1 layout and furnished plan remain outdated; do not issue them for this kitchen. Sun direction, fixture output and actual products are unverified visualisation settings. RFI-014 and RFI-022–024 remain open.

## Kitchen QA — QA-KITCHEN-2026-12-09

QA-KITCHEN-2026-12-09, 9 December 2026: three read-only QA agents (site execution, resident use, records), routed to claude-sonnet-5-5 at medium effort, standard tier. Model fixes from QA: the cooktop now stands on the worktop surface (it had been modelled 21 mm inside the granite; pan supports about 1,072 mm, about 5 mm above the W7 sill); a countertop plant accidentally deleted in D-051 is restored; the fridge moves 46 mm forward so it clears the new wall tile (rear gap about 30 mm, side gap to the tiled column face about 23 mm, top to loft about 584 mm); the granite matka shelf is modelled at a 20 mm slab (top unchanged at 1,094 mm); kitchenQA adds D-052 checks (21/21 pass). GLB re-exported; nothing outside the kitchen changed. Records: RFI-022 rewritten, RFI-023(a) corrected, RFI-024 opened (wall tile, appliance gaps, stray electrical points), D-051 item 6 marked superseded, protected kitchen decision updated for D-051/D-052. Client decisions raised: smoke and grease capture without a chimney, the flame in front of the sliding W7 pane, latch reach, upper storage lost (about 0.55 m3 usable vs 0.13 m3 gained, estimated), a smooth glazed tile instead of anti-slip bathroom tile, a cooktop task light, and the 96 mm LED run. Contractor drawings E-05, the R1 layout sheet, the furnished layout plan and Blender kitchen stills still show the old kitchen and must not be issued for it. Record: studio-control/qa/QA-KITCHEN-2026-12-09/QA-FINDINGS.md.

## Kitchen refinements — D-052

D-052, 9 December 2026: five kitchen refinements at the client's instruction, from two annotated walkthrough screenshots. (1) Corner: the separate 320 mm window-wall corner upper unit is removed and the RO-wall corner cupboard runs on to the window wall, so the corner is closed by one flat 686 mm shutter along the RO wall (standard handle, like the other RO-wall uppers). (2) The matka shelf is now the same black-and-copper granite as the platform (327 x 310 mm, 1,094 mm top unchanged; modelled as a 20 mm slab after QA, was 12 mm). (3) The granite partition between platform and fridge has every exposed edge bullnosed (about 9 mm round on each face of the 20 mm slab) and a 50 mm radius on the outer top-front corner, so there is no sharp arris or corner. (4) All visible kitchen wall is tiled with the existing backsplash tile: the window wall from worktop to loft underside wherever there is wall (and worktop to sill below W7 and W8); the RO wall from worktop to the upper cabinets from the partition to the corner; the fridge bay back wall and the column face beside the fridge from floor to loft (and the strip beside the fridge loft to the ceiling). The east wall shared with Bedroom 3 is left plain; window reveals, sills and wall ends are not tiled. (5) A continuous warm LED strip is recessed in the loft underside close to the window wall (about 30 mm off the tile face), only over wall: corner to W7 (about 1,255 mm), between W7 and W8 (about 668 mm) and W8 jamb to the east wall (about 96 mm); none over the windows.

Checks: kitchenQA 18/18 pass with no console errors; GLB re-exported whole and compared with the D-051 GLB: no primitive outside the kitchen changed (record: model/kitchen-d052-checks.json). Views refreshed: kitchen.png, kitchen-window-wall.png, kitchen-matka.png, kitchen-fridge-storage.png; new kitchen-corner-ro-wall-cupboard.png and kitchen-window-wall-loft-led.png. Still not regenerated for the kitchen: interior-elevations-client-R1.pdf sheet E-05, the R1 layout sheet, interior-layout-plan.png and the Blender kitchen stills. Holds: tile product, layout and the joint at the worktop (site); LED profile, driver, switching (RFI-014); partition fixing and granite shelf support (RFI-022); cooktop items (RFI-023). Not for construction.

## Kitchen revision — D-051

D-051, 9 December 2026: six kitchen changes at the client's instruction. (1) The platform-end partition between the platform and the fridge is now the same black-and-copper granite as the platform and stops level with the matka-shelf top, 1,094 mm above floor (was full-height 20 mm pale marble to the 2,932 mm ceiling); 20 mm thick, 686 mm deep. (2) Above the fridge only the top ceiling loft remains; the thinner upper unit directly above the fridge is removed. The loft now runs on to the platform end (839 mm wide, was 819 mm) so no 20 mm slot opens over the cut-down partition; fridge top to loft underside is about 584 mm (QA-measured). (3) The four-burner cooktop is now a freestanding glass-top unit standing on the platform (no cut-out), centred below window W7 (762 x 472 mm concept; standing on the 923.5 mm worktop surface, pan supports about 1,072 mm above floor, about 5 mm ABOVE the 1,067 mm sill (corrected by QA-KITCHEN-2026-12-09); rear edge about 107 mm from the window wall). (4) The concealed chimney and its lift-up (dummy) cabinet are removed; the loft shutter above that bay stays, and the wall below it is open. The hood task lamps, the chimney isolator and the hob fill light go with it. (5) The two thin upper shutters between W7 and W8 are removed; the between-window loft stays. Its under-cabinet prep LED is removed. (6) The thin 320 mm corner upper unit on the window wall keeps its width but now has a flat, handle-less (push-to-open) shutter scribed into the corner; its east side is exposed now that the chimney cabinet has gone. [Superseded the same day by D-052 item 1.] A countertop plant moved off the new cooktop position. Window wall drawers, sink wall, RO, matka shelf/pot, other lofts, exhaust service shutter and ceiling are unchanged.

Checks: kitchenQA 18/18 pass in the rebuilt walkthrough with no console errors; GLB re-exported whole from the walkthrough and compared with the previous file: every primitive outside the kitchen keeps identical world bounds and material (record: model/kitchen-d051-checks.json). Views refreshed: renders/kitchen.png, kitchen-window-wall.png, kitchen-matka.png, kitchen-fridge-storage.png (WebGL walkthrough captures; lighting illustrative). Not yet regenerated, so they still show the old kitchen: interior-elevations-client-R1.pdf sheet E-05, the kitchen part of architect-layout-client-R1.pdf, renders/interior-layout-plan.png, the Blender scene and blender-kitchen stills; do not issue these for the kitchen until refreshed. Holds: RFI-023 (cooktop gas supply, hose, cylinder, flame/window clearance, ventilation and task lighting) and RFI-022 (partition fixing and matka shelf support). Not for construction.

## Current Blender visualisation — 30 November 2026

The current D-050 maintained GLB has been rendered in Blender without changing the house design. Open the [packed native Blender scene](../output/jaipur-home/model/jaipur-home.blend), [16-image index](../output/jaipur-home/renders/BLENDER-IMAGES.md) or [contact sheet](../output/jaipur-home/renders/blender-contact-sheet.jpg). The native scene contains 19 cameras and 64 packed textures, with metric coordinates and millimetre display. Saves occur before and after each render; `.blend1` is a local rolling backup. Use the [Blender workflow](../output/jaipur-home/model/BLENDER-WORKFLOW.md) to resume or rebuild after a later GLB change. The source/image hashes, native reopen, complete mesh-instance count, image dimensions and packed-texture checks are recorded in `model/blender-*-checks.json`. The seven Notion instruction pages were read as reference snapshots; local project files govern.

The camera at the store is now on the kitchen side of its opening so the new counter does not mask the shelves. Bathroom exposures are adjusted for readable finishes; D5/D6 use the source walkthrough's closed-door review states for common bathroom and lobby. These are rendering states, not layout changes. Daylight direction, fixture output and material appearance remain illustrative; existing RFI-014/015/017/018/019/022 and the wider project register remain open. Construction, site dimensions, product samples and professional sign-offs are not approved by these images.

## Layout corrections — D-050

D-050, 29 November 2026: client layout corrections from the furnished plan review. Master bedroom: both bedsides reduced to 450 mm overall and pushed back to 10 mm off the west wall; the north one is centred between the corner-wardrobe gable and the bed base (about 22 mm each side), the south one sits about 22 mm from the bed; the hidden locker and both charging points move with them (charging plates now on the wall face). Bedroom 2: the left bedside moves back to 10 mm off the north wall (41 mm clear of the bed, size unchanged) with its charging plate on the wall; the study unit moves back about 67 mm to 10 mm off the south wall. Bedroom 3: only 387 mm of solid wall lies between the bed base and each door jamb (D8, D9), so both bedsides become 350 mm overall, 10 mm off the west wall, about 19 mm clear of the bed and of each jamb, so no doorway is obstructed; charging plates follow on the wall. Store: all five shelves run wall to wall, 1,714 mm (was 1,646 mm); containers unchanged. Living: the counter, display tower, canopy and stool slide 60 mm towards the kitchen so the kitchen-side edge is flush with the wall end (z 37.005 ft); the sofa service plank extends to stay 9 mm short of the counter face (RFI-016 rule) and its south charging panel moves with it. Architect drawing showed the study about 3 in off the wall; the client's instruction overrides this in the concept model. Actual wall plumb, skirting, door architraves, joinery fixing and measured store width remain site checks under RFI-014/015/017.

## Store shelf revision — D-049

D-049, 29 November 2026: at the client's instruction, all five open shelves in the store beside the kitchen, with their pantry containers, lids and labels, are raised 2 ft (609.6 mm). Shelf tops are now about 1003, 1405, 1807, 2210 and 2612 mm (previously about 393 to 2002 mm); spacing, 5.4 ft width and 1.0 ft depth are unchanged. The floor zone below about 978 mm is now open for bulk bins or a step stool. The tallest top-shelf containers end about 2838 mm, about 155 mm below the 2993 mm model store ceiling and about 119 mm clear of the ceiling light. The top shelf needs a step stool; keep heavy items low. Shelf brackets, wall fixing, loads and the measured store ceiling height remain site checks under RFI-014.

## W8 loft extension — D-048

D-048, 29 November 2026: client correction from a walkthrough screenshot. The W8 ceiling loft on the window wall now runs past the W8 jamb to the east kitchen wall (Bedroom 3 entry wall face, x 15.375 ft), closing the former 114 mm gap. It grows from 724.6 mm to 838.9 mm long and keeps two shutters (about 419 mm each), the 685.8 mm platform-line face, 2514.6 mm underside and 2932.2 mm top. Nothing else changes. Actual wall plumb and scribe at the wall remain site checks under RFI-022.

## Kitchen loft depth revision — D-047

D-047, 29 November 2026: at the client's instruction, every kitchen ceiling loft now matches the D-046 fridge loft depth. RO, rack and cookware lofts on the RO wall and the corner, chimney, exhaust-service, other-window-pane, between-window and W8 lofts on the window wall have a 669.0 mm carcass with the shutter face 685.8 mm from the wall, flush with the platform front (handles project about 22 mm). Lofts keep the 2514.6 mm underside and run to the 2932.2 mm false ceiling (417.6 mm high), so they now project about 303 mm beyond the unchanged 1.20 ft lower upper cabinets. Two full-depth runs leave the corner square with no open face, so the former RO-corner and window-corner lofts are replaced by running the cookware loft through to the window wall as a blind corner: its single 855.7 mm shutter stays on the open bay and about 686 mm of reach-in corner storage sits behind it, closed by a scribe filler against the chimney loft. Upper cabinets, base units, fridge upper tier, appliances, ceiling lights and the ceiling outline are unchanged. Kitchen luminous ceiling lines are now about 303 mm from the loft faces (previously about 640 mm) and the fan blade sweep about 550 mm. Loft hardware, fixings, safe loads, blind-corner access, exhaust ducting through the deeper cupboard and the false-ceiling edge remain site holds under RFI-014 and RFI-022.

## Fridge upper storage revision — D-046

D-046, 29 November 2026: extend both fridge upper-storage tiers from the existing kitchen wall to the fridge-side face of the D-044 marble partition. The modelled clear bay is 818.96 mm wide; each tier retains two closed shutters. The lower upper unit keeps its established 1.20 ft carcass depth. The top ceiling loft increases its wall-to-shutter face depth to 685.8 mm, matching the kitchen platform; its carcass is 669.0 mm deep and the handle projects about 22 mm past the shutter/platform plane. Existing fridge and partition positions, RO storage, other kitchen cabinets and ceiling levels remain. The model shows about 166 mm fridge top-to-upper-cabinet clearance. Final wall/partition finish tolerances, fridge vendor ventilation and door envelope, shutter/hinge reach, overhead load/support and ceiling junction remain site/vendor holds. [Current inspection view](../output/jaipur-home/renders/kitchen-fridge-storage.png). The dimensions in earlier fridge-cabinet descriptions are superseded for this bay.


## Matka shelf dimensional correction — D-045

D-045, 29 November 2026: client correction sets the rounded matka shelf top exactly 460 mm below the existing RO cabinet underside (model cabinet datum 1554.48 mm, shelf top 1094.48 mm) and reduces the visible stone thickness from 24 to 12 mm. The shelf remains 327 mm wide by 310 mm projection; bottom is 1082.48 mm, about 180 mm above the 902.21 mm model platform top. The 280 mm diameter x 350 mm pot remains; about 98 mm is left above its lid, and about 196 mm from tap outlet to the existing removable platform tray. Its schematic concealed steel channels are reduced to 6 mm and remain inside the 12 mm stone; actual support/fixings and filled-pot load need design and physical mock-up. All other D-044 geometry remains unchanged. The D-044 shelf dimensions below are historical.


## Current counter and kitchen addition — D-044

D-044, 29 November 2026: shorten the living counter and matching canopy to 1066.8 mm (3 ft 6 in), retaining 600 mm depth, 900 mm height, walnut/ivory finishes, rounded edges, D-038 shelf-edge curve and the full-depth cupboard/three drawers. Use one stool and one centred pendant. Add a fixed pale-marble platform-end partition beside the fridge, floor to existing 2932 mm finished ceiling, 686 mm platform depth and provisional 20 mm skin. Add a rounded 327 x 310 x 24 mm pale stone shelf at 1035 mm beneath the existing RO, with a compact 280 mm diameter x 350 mm terracotta pot, loose lid, forward tap and removable drip tray. Concealed supports are schematic. Move the conflicting decorative plant and jar along the existing worktop; retain kitchen cabinetry/appliances/RO, architecture and all other rooms. Source/GLB and counter movement checks pass; 2886 unaffected scene nodes compare exactly. Software inspection views are illustrative; site dimensions, actual pot weight/capacity, supports/fixings, refill/service/glass access and fridge ventilation/door clearance remain holds.

[Counter view](../output/jaipur-home/renders/living-counter-kitchen.png) · [Pot/partition view](../output/jaipur-home/renders/kitchen-matka.png) · [Checks](../output/jaipur-home/model/kitchen-matka-checks.json). Earlier entries describing the 1500 mm counter and two stools/pendants are superseded for those features.

**Prepared:** 7 October 2026  
**Purpose:** a precise continuation brief for any architect, designer, visualisation artist, or agent supporting contractor coordination.

**Current working model:** [`output/jaipur-home`](../output/jaipur-home/). This is the *single maintained* model. From 28 October 2026, update this folder directly and record each coherent change in Git, its [`CHANGELOG.md`](../output/jaipur-home/CHANGELOG.md) and relevant checks. Do not create a separate 3D draft folder for routine changes.

## 1. Read this first — scope, authority, and non-negotiables

This project is a first-floor interior/3D coordination exercise for a residential house in Jaipur. The house layout has already been constructed. The architectural drawing is therefore the controlling geometry, not a loose inspiration reference.

### Authority order

1. The constructed-layout drawing: `Suresh Ji F_F OP-1 Interior Layout.pdf` as revised by the architect on 14 October 2026 ("Revised Interior Layout OP-1", R-011), retained in the model as [`architect-layout.pdf`](../output/jaipur-home/architect-layout.pdf) (the 10 September original is archived as `architect-layout-2026-09-10-superseded.pdf`), and its parsed geometry in [`model/plan-geometry.json`](../output/jaipur-home/model/plan-geometry.json).
2. The current maintained model and its current README: [`output/jaipur-home/README.md`](../output/jaipur-home/README.md).
3. The dated decisions in [`output/jaipur-home/CHANGELOG.md`](../output/jaipur-home/CHANGELOG.md); later entries supersede earlier visual concepts.
4. The approved kitchen image / editable elevation source: [`Kitchen-editable-layout-vivek.pptx`](../Kitchen-editable-layout-vivek.pptx), supported by [`renders/approved-kitchen-reference.png`](../output/jaipur-home/renders/approved-kitchen-reference.png).
5. The selected hall and puja package: [`output/hall-concepts/final-selection/final-specification.md`](../output/hall-concepts/final-selection/final-specification.md), except where a later entry in the maintained model changelog makes a specific revision.

Git history records current model changes. A Git commit tracks the design state; it does not certify site conditions or execution details.

### Do not change without explicit user approval

- Constructed walls, columns, rooms, doors, window IDs/openings, stair, lift well, or ventilation shafts.
- The 10 ft ceiling assumption used by the model.
- The approved kitchen cabinet/elevation logic.
- The decision to omit a dining table/pendants from the kitchen and to omit a separate living-to-kitchen handwash.
- The hall's 75 in TV, compact puja footprint, continuous L-sofa principle, or bedroom-2 bed shift.

### Design intent and user profile

- Interiors must work for older adults (60+) and younger adults (roughly 28–35): low-maintenance, clear circulation, accessible daily-use storage, warm and contemporary rather than fashion-led.
- Use practical Indian-house details: termite/moisture-resistant board choices, hard-water-aware fittings, washable finishes, dust-tolerant detailing, ventilated appliances, service access, realistic electrical points, and waterproofing discipline.
- The former 3D brief explicitly asked for a cohesive modern home, a modular functional kitchen, and visible coordination of sinks, taps, electrical components, lighting, and furniture.
- The model is a design-concept and visual-coordination tool. It is **not** an execution drawing, electrical load calculation, structural design, or statutory approval set.

## 2. Geometry and layout baseline

### Drawing/model facts

| Item | Current recorded value |
| --- | --- |
| Source drawing | `Suresh Ji F_F OP-1 Interior Layout.pdf`, original dated 10 September 2026; revised sheet dated 14 October 2026 adopted by R-011 (walls, columns, rooms, openings, stair, lift and shafts looked unchanged on comparison; `plan-geometry.json` not re-traced) |
| Modelled plot envelope | 27 ft × 60 ft (8,230 × 18,288 mm), for model co-ordinates only |
| Assumed structural slab soffit | 10 ft (3,048 mm); proposed false ceilings sit below it |
| Main model units | GLB exported in metres; plan source/model script use feet internally |
| Traced architecture status | Walls, columns, rooms and three ventilation shafts were retained through the revisions |

### Room schedule from the architect-traced model

| Zone | Printed drawing size / description | Status in current design |
| --- | --- | --- |
| Master bedroom | 11 ft × 15 ft 3 in | 28 Nov 2026: three-bay wardrobe wall (305 mm sliding Wardrobe 1 by D1, Wardrobes 2–3, sliding doors from 28 Nov), bed group moved 677 mm towards the gate, dresser by W1, no TV |
| Bedroom 2 | 14 ft 1½ in × 12 ft 3 in | Bed group shifted toward almirah in latest revision; see §6 |
| Bedroom 3 | 10 ft 6 in × 15 ft 6 in | Current D-032: widened corner wardrobes, shorter folding table and continuous loft row; mirrored store/shelf removed. R-011 furniture chain is historical. |
| Master bathroom | 5 ft 7½ in × 9 ft plus washing niche | Interior concept retained; wet-area details are not fabrication-issued |
| Common bathroom | 4 ft 6 in × 8 ft 9 in | Interior concept retained |
| Living hall | 12 ft 6 in × 18 ft 1½ in | Final living/TV/puja design incorporated |
| Kitchen / dining envelope | 14 ft 7½ in × 12 ft 3 in | Approved kitchen retained; no dining set in design |
| Store | As drawn | Shelving/interior retained, subject to site measure |
| Lift lobby | 6 ft 9 in × 4 ft 4 in | Retained; 1 ft x 3 ft shoe rack added against the east wall (R-011) |
| Lift | 5 ft × 5 ft | Retained; coordinate with lift vendor before any finish/service change |
| Stair | Two flights, 3 ft 3 in wide | Retained; stair vertical profile in the model is provisional |
| Front open area/terrace | As drawn | Visual concept only; boundary/terrace construction details are provisional |

### False ceiling concept — 1 November 2026

The current model adds matte white false ceilings to every enclosed room and the short passage, visibly lighter than the warm chalk walls, beneath the unchanged assumed 3,048 mm slab soffit. Bedroom central fields and the living central field are provisionally at about 2,981 mm; shallow perimeter trays drop another 61–70 mm. The master has a restrained warm brass inset line, Bedrooms 2 and 3 muted blue lines, and the living room a warm cove line. Bedroom 2's east dropped band covers its 2 ft deep wardrobe at about 2,920 mm and projects the standard 250 mm band into the room from the upper-door face, so the tray reads from the wardrobe. Fans and ceiling fittings are visually coordinated with these fields. The kitchen remains one simple flat plane at about 2,932 mm. Its approved loft and exhaust-service module arrangement is retained, with tops adjusted to meet the proposed finished ceiling. Both bathrooms, the washing niche, store, lobby and passage are plain flat at about 2,993 mm. The lift cabin remains a lift-vendor item; the stair void and open terrace do not gain ceilings. See the ceiling viewpoints in the walkthrough and `renders/bedroom-2-ceiling-and-upper-storage.png` for the revised Bedroom 2 junction.

These heights are visual assumptions, not a measured section or reflected ceiling construction drawing. Before work, close RFI-014: measure slab and beams; coordinate AC/chimney/exhaust ducts, light fitting and driver depths, access panels, fan anchorage to structure, kitchen loft tops, and moisture-resistant bathroom details. Maintain ventilation and service access. Bathroom wall tile still runs to the assumed slab level behind the new ceiling.

### Client PDF ceiling update — 26 November 2026

The current walkthrough and GLB incorporate the five ceiling patterns: drawing room amber flowing frame, white centre and globe cluster; master curved white PoP centre and warm edge; Bedroom 2 eleven flowing ceiling ribs and warm rectangular recess; Bedroom 3 two stepped rounded white frames and pendant cluster; kitchen interrupted right-angle light lines and a fan. The previously modelled Bedroom 2 east band remains at the wardrobe face. The Bedroom 2 wave **wall** panel and stairwell skylight are expressly excluded. Other ceiling zones stay as recorded above. Five labelled ceiling-only previews and a refreshed reflected ceiling plan live in `output/jaipur-home/renders/`. The earlier 1 November description above records provenance where a pattern has since been superseded. These are visual approximations of the client PDF; RFI-014 still governs measured setting-out and service coordination.

> **Superseded in part (QA-DESIGN-2026-11-29):** this 26 November paragraph is kept as provenance. Bedroom 2's eleven ribs were replaced by D-042 and then by the D-043 photo-traced PoP panel, which has two swept recesses and one fan. D-034 removed Bedroom 3's pendant cluster and centre light, putting one fan in its place. The current ceilings are described in the D-034 and D-043 sections below.

### 27 November 2026 ceiling correction

The kitchen false ceiling is clipped to the fronts of its upper cabinets on the west and window walls. The drawing room perimeter and centre are both warm brown and level at about 2,981 mm; the intervening translucent-looking, veined amber band drops about 70 mm and has warm edge light. The centre globe cluster and two former central ceiling fixtures were replaced by one fan, with perimeter downlights retained. The 26 November interpretation above is historical where it conflicts with this correction. The pattern approximates the reference image; confirm physical material, diffusion, fan support, service access and actual heights under RFI-014.

### 27 November 2026 white field, recessed amber and separated kitchen lights

The current drawing room outer boundary and organic central field match the kitchen matte-white false ceiling and share the 9.78 ft model level. The textured amber field is behind 43 mm vertical white reveals at 9.92 ft: a hidden rope-light wash replaces the visible yellow outline. In the kitchen all seven linear fittings have physical gaps from each other, and the three downlights and central fan do not overlap those lines in plan. The earlier central kitchen light beside the fan was removed. The third downlight was moved inward; all three trim edges are over 600 mm from the modelled cabinet fronts and conservative east boundary. All lighting and dimensions remain conceptual under RFI-014, including real illuminated panel, drivers, cabinet shutters and fan anchorage. The following earlier dated paragraphs remain historical.

### 27 November 2026 kitchen light clearance

The kitchen's seven interrupted ceiling channels were shifted or shortened so their closest modelled fixture edges are about 623 mm inboard of the upper cabinet fronts on the RO and window walls. Two recessed downlights moved farther into the open ceiling; all three trims now clear the same fronts by more than 600 mm. The ceiling still begins at the upper cabinet fronts. This nominal buffer allows the current 417 mm loft shutter height plus a margin, but the actual door opening angle, hardware, channel profile and finished faces must be measured and checked before setting out (RFI-014). The under-cabinet task LEDs remain where they are, below the shutters.

### Ventilation shafts — retained, not fillable rooms

- Rear shaft: confirmed by client on 14 September 2026. The 14 Oct revised plan draws a 1 ft 9 in x 4 ft 3 in kota/granite shelf on its west wall (R-011, RFI-011); the shaft itself is unchanged.
- Washing-area shaft: confirmed by client on 14 September 2026.
- Lift-side shaft: confirmed by client on 14 September 2026.
- Their lower termination and structural build-up were not supplied. The dark/void treatment in the visual model is a depth cue, not a slab or structural instruction.

## 3. Completed journey and decisions, in chronological order

| Stage | What was done | Decision that survives into current work |
| --- | --- | --- |
| Initial 3D-house brief | Reviewed the supplied first-floor layout and built a whole-floor walkthrough/GLB concept around it. | Keep the architect's layout; interior improvements must sit inside it. |
| Layout tracing and early review | Walls, columns, rooms, windows, doors, stair, lift and shafts were traced from OP-1. Model viewpoints and QA capture were added. | `plan-geometry.json` is the machine-readable layout control. |
| Whole-home visual design | Modern, warm, practical furniture, lighting and service details were developed for bedrooms, bathrooms, store, washing niche, lobby/stair and terrace. | These zones remain concept interiors; no later whole-room replacement is approved. |
| Kitchen revision cycle | Multiple kitchen variants were tested, then the 14 September image and the Vivek PPT elevations were treated as approved. The hob/hood was later realigned. | Current kitchen is described in §4 and must not be casually redesigned. |
| Hall and puja re-check against constructed plan | A new OP-1 check corrected a major earlier assumption: puja is a compact perpendicular unit at the stair/Bedroom-3 corner, not a freestanding niche beside the stair. TV wall is along the stair enclosure. | Hall geometry, TV/puja relationship, no dining table, no hall sink. |
| Hall/puja reference research and options | Selected Pinterest references were mapped into L1/L2/L3 living and P1/P2/P3 puja options. | Final selection: L1 room base + L2 TV/service joinery + L3 botanical art; P1 visual language + P3 pocketed opening/diya operation. |
| Hall/puja operations refinement | Pooja doors, tray, photo/idol inventory, ventilation, heat risk and service controls were made explicit. | Four pocket-fold leaves, independent full-width diya tray, 8 photos, 7 idols, two drawers, real-flame rules. |
| Final living-room correction | Sofa, rug, table, TV wall and W5 relationship were adjusted. | Continuous 11 ft sofa/return composition, 75 in TV, full-height backing clear of W5. |
| Bedroom 2 privacy test and rollback | A privacy screen was proposed, then removed because it made the entry visually intrusive. Bed was instead shifted toward almirah. | **Do not reintroduce the privacy screen** unless user asks. Bedside tabletop meets wardrobe. |
| Current maintenance convention | The numbered v2–v7 folders were retained as history; `output/jaipur-home` was declared the maintained model. | Make approved updates only in `output/jaipur-home` and append to its changelog. |
| Single-model consolidation (27 Oct 2026) | R-012 master bathroom and R-008 realism merged; all drafts and v2–v7 retired (to Trash). | One 3D model only: `output/jaipur-home`. RFIs kept; RFI-013 added. |

## 4. Approved kitchen — highest-confidence finished design

### Current canopy curve and projections (D-038,29 November2026)

**Current canopy curve (D-038,29 November2026):** The inner curve now starts at the upper shelf’s outer top edge,250 mm from the west wall and2631 mm high in the model. A smooth outward curve joins the retained canopy underside; its nominal radius is155 mm. Rounded exposed edges and the fitted ceiling corner remain. Only the canopy mesh changes; the other2896 scene nodes match the previous GLB exactly, including counter storage, sofa, kitchen/bedroom geometry, ceilings and fittings. Actual curve/edge, source/GLB and202 storage/chair pose checks pass. [Updated view](../output/jaipur-home/renders/living-counter-kitchen.png).

Measured from the same west-wall face, the counter projects1500 mm, the adjacent main sofa933 mm and the former R-019 counter1067 mm. The counter therefore extends567 mm beyond the main sofa and433 mm beyond the old counter. The far-end L-sofa return reaches1639 mm from this wall. These are model projections, distinct from the counter’s600 mm front/back depth; site dimensions remain unverified under RFI-014/018.

### Current common ceiling and rounded edges (D-037,29 November2026)

**Current ceiling/edge correction (D-037,29 November2026):** Kitchen and living-room white perimeter/centre ceilings now share the existing kitchen level, **2932 mm** in the model. The living white fields are48.8 mm lower; the amber ring, fan, perimeter lights, concealed washes and counter canopy move with them. The amber recess remains42.7 mm; plan contours and white-band width are unchanged. The canopy meets the common ceiling level and keeps its fitted wall/ceiling profile.

All exposed counter/joinery edges are rounded, including the canopy front/back edges visible overhead. Nominal radii are12 mm at canopy edges and waterfall return ends,6 mm for general joinery/stone arrises (limited on thin members),60 mm at the countertop free-end plan corners and12 mm at its wall-end plan corners. Storage layout/depth, chair operation, colours and canopy direction towards puja are retained. Source/GLB equality, actual rounded-edge ray probes,202 sampled storage/chair poses and a2738-node unaffected-scene comparison pass. Current views: [counter](../output/jaipur-home/renders/living-counter.png), [ceiling/canopy](../output/jaipur-home/renders/living-counter-ceiling.png), [rounded end](../output/jaipur-home/renders/living-counter-rounded-end.png). CPU lighting is illustrative; no live WebGL or site/fabrication certification. RFI-014/018 remain open.

### Approved living-kitchen counter layout (D-036,29 November2026; supersedes R-019 ledge)

**Living counter update (D-036,29 November2026):** The approved counter now matches the kitchen/living walnut, warm ivory, sand upholstery and charcoal fittings. Its1500 ×600 mm top is900 mm high; the500 mm nominal base is100 mm behind the kitchen edge. Three equal large drawer boxes use432 mm outer depth after panels/clearances; a full-height cupboard occupies the wall end. There are no shallow drawer tiers. All storage faces the kitchen; the living face is fluted walnut. Two ivory stools tuck partly under the edge and move out before storage opens. The exposed top corners have60 mm plan radii and a6 mm eased edge; the waterfall follows the rounded free end.

The lit west-wall display shelves rise into a walnut canopy pointing towards puja, with a square outer ceiling junction, curved inner elbow and softened free tip. The south white ceiling band is widened to855 mm; the amber ring/white centre are retained and rebalanced north, with the centre fan. Two small glass counter pendants are the client-authorised addition. Kitchen cabinets, sofa, TV, puja, bedrooms and built architecture are unchanged. Open **Living counter** controls in the [walkthrough](../output/jaipur-home/walkthrough.html#r019-living-face); opening storage first moves the chairs out, and tucking chairs closes storage. See [room view](../output/jaipur-home/renders/living-counter.png), [kitchen side](../output/jaipur-home/renders/living-counter-kitchen.png), [open storage](../output/jaipur-home/renders/living-counter-storage-open.png), [rounded end](../output/jaipur-home/renders/living-counter-rounded-end.png) and [ceiling](../output/jaipur-home/renders/living-counter-ceiling.png).

Source/GLB checks,202 sampled storage/chair positions, actual control handlers and a2,746-node unaffected-scene comparison pass. Five labelled CPU views use the actual textured GLB; lighting is illustrative, with no live WebGL/photometric verification. Existing room renders predating D-036 are historical for this counter/ceiling. Supports, materials, fixing, hardware, services and site dimensions remain **RFI-014/RFI-018**. No specialists activated; author checks only.

### R-020 kitchen worktop granite study (28 October 2026)

The client's [site-photo granite](../output/jaipur-home/kitchen-granite-reference.jpg) is rendered on both kitchen worktop runs for review. The model approximates a polished black base with crinkled copper/rust banding; the banding follows each run. It is **under consideration**, not a final stone selection. Confirm the actual slab batch, thickness, edge profile and L-corner cut/joint before fabrication. Other granite surfaces remain unchanged.

### Blender path-traced stills (from 18 November 2026)

A visualisation-only pipeline renders the kitchen and living room from the maintained GLB in Blender 5.2.4 LTS (Cycles), using `output/jaipur-home/model/build-tools/blender_render.py`. Outputs: `renders/blender-kitchen-{day,evening}.png`, `renders/blender-living-{day,evening}.png` and `renders/blender-living-reverse-{day,evening}.png`. The script changes materials, lights and camera only in its render copy. Its two corrections (columns inset 2 mm to avoid coincident-face shadowing, and a dark-steel fridge to match the approved image) do not alter the model. The images are not approval evidence: the sun direction is illustrative, and material samples, light fittings and site dimensions remain unverified. Extend to other rooms by adding viewpoints to the script; do not hand-model a separate Blender copy.

### Controlling sources

- Current visual/model: [`output/jaipur-home`](../output/jaipur-home/).
- Original approved reference: [`renders/approved-kitchen-reference.png`](../output/jaipur-home/renders/approved-kitchen-reference.png).
- Editable elevation source: [`Kitchen-editable-layout-vivek.pptx`](../Kitchen-editable-layout-vivek.pptx); do not overwrite it.
- Kitchen-specific render iterations and notes: [`output/kitchen-preview`](../output/kitchen-preview/).

### Fixed layout and cabinet logic

- Modular kitchen uses two light drawer stacks, one **unsplit wide walnut drawer stack** below the main window, a narrow hob-side drawer stack, and a full-height corner door.
- Drawer tiers align at the same heights.
- Corner: one **fixed shelf** only. No swing-out trays and no RO-wall access through the corner.
- RO/sink wall: drawers to the left of the sink; two full-height sink gates; light drawers before the fridge. No drawers under either bowl.
- Sink: double bowl. The drying rack and sink are identical model width and share a centreline: **3.30 ft / 1,006 mm**.
- RO: hidden behind a cut-out gate, but dispensing spout remains directly accessible.
- Mini geyser: concealed below the right sink bowl.
- Hob: four burners. Hob and concealed chimney share one centreline.
- Chimney: one lift-up access front; hood body/intake remains accessible. Chimney service tower is not storage.
- Exhaust service shutter: confined to the right window pane; terminates at the jamb; has a separate grille and handle.
- Kitchen dining set, pendants, and separate living-to-kitchen handwash are removed.
- **Kitchen slab (R-020, under consideration):** the client's site-photo granite ([`kitchen-granite-reference.jpg`](../output/jaipur-home/kitchen-granite-reference.jpg)) is rendered as a polished black-and-copper banded granite on both worktop runs, with the banding along each run. The model texture is an approximation of the photo. The trade name, batch, thickness and finish still need confirming with the supplier. Other granite in the house is unchanged.

### Verified geometry/QA

- Hob shifted right by **14.43 in / 366 mm** in the v3 correction.
- Modelled hood clearance to window jamb: **77 mm**; clearance to exhaust frame: **21.7 mm**. These are model checks, not installation approval.
- QA passes in current model confirm: hood clears window, no overlapping drawer/sink bays, four burners, two recessed bowls, rack centred and equal to sink width, direct RO tap cutout, fixed reachable corner shelf, geyser below sink, and no dining/handwash.

### Kitchen action before fabrication

Confirm actual hob, chimney, fridge, RO, rack, geyser, sink and hardware model numbers; then prepare a measured shop drawing for shutter swing/lift clearance, plumbing traps, RO waste, electrical circuits, chimney duct route, ventilation, and countertop joints. The current cabinet/appliance sizes are still provisional.

## 5. Final living hall and TV wall

### Correct spatial relationship

- Hall is **12 ft 6 in × 18 ft 1½ in** (3,810 × 5,525 mm).
- TV wall is along the stair enclosure; puja turns perpendicular at the stair/Bedroom-3 edge, facing toward the kitchen/Bedroom-3 approach.
- Do not put the puja facing the sofa or turn it into a freestanding unit beside the stair.
- Do not add a dining table, hall sink/handwash, extra accent chair, exposed electronics, or a partition.

### Current approved composition

- L-shaped sofa: **11 ft (3,353 mm) main run**, approximately **4 ft 6 in** return in selected specification, 34–36 in deep (current model check records 2.83 ft / 863 mm depth). The seating is modular below but visually one continuous bench plane; no visible seat split.
- Current model has a 5.38 ft return extending to the AC-wall end; use the final model rather than older concept imagery if dimensions conflict.
- Sofa back: about 30 in / 760 mm high.
- Rug: modelled **7 ft 2 in × 10 ft 1 in** (2,179 × 3,073 mm).
- Centre table (1 Nov 2026 client clarification): **36 × 26 in** (914 × 660 mm) rounded walnut-framed tray top at about **454 mm** high. Two intersecting walnut support panels form a plus beneath the top, creating four corner bays. **Four** muted olive upholstered storage stools, one per bay, are modelled with hollow washable-lined cavities and closed lift-up lids. The timber and upholstery colours pick up the existing walnut joinery and botanical art. The reference photograph defines the form, not a confirmed product or manufacturer specification.
- Clearance logic: 36 in target walking band. With all four stools tucked beneath the table, the current model geometry leaves approximately **916 mm** beside the sofa and **920 mm** beside the TV console. The earlier 39.5 in side-band figure in this handoff was inconsistent with the present sofa/console geometry and is superseded. Verify actual furniture dimensions, stool extraction space, the rug position and door routes on site before procurement.
- Sofa service plank: narrow walnut plank, separated from upholstery and below sofa-back height. Top roughly 650 mm above finished floor, warm 2700K dimmable wall wash, one reachable module at each exposed end (Indian 6A + USB-A + USB-C). Driver must be in an accessible ventilated box.
- Artwork: two botanical frames; use anti-glare acrylic rather than glass.
- AC: current main revision centres it on the solid left wall.

### TV / console

- TV: **75 in**, 16:9; approximately 65.4 × 36.8 in (1,661 × 935 mm). Current maintained model raises TV centre by 1 ft from the earlier position; model records TV centre at 5 ft above floor. Treat current model/changelog as latest.
- Backing: floor/console to 10 ft ceiling, shifted right **8.73 in / 220 mm** to clear W5; modelled clearance to W5 is **61 mm**.
- Low console: hidden ventilated equipment bays, power/data raceway, spare conduit/service loop, IR repeater; no exposed cables. Current model records 9.22 ft width, while older selection document says 8 ft 6 in. **Resolve final console length from current site measurement and retain the current rule: left end aligns to W5 centreline without obstructing window.**
- Main entry controls: below W5, above console, not integrated into the TV feature.
- Bracket must fix to masonry/structural backing—not decorative board or stone finish alone.

## 6. Final puja unit

### Envelope, position and inventory

- Exact architect footprint: **42 in wide × maximum 13.5 in deep** (1,067 × 343 mm); approximately **84 in / 2,134 mm** high.
- Unit turns perpendicular to the TV/stair wall within the living edge. Keep adjacent bedroom door operation clear.
- Exactly **7 idols**, each up to 4 in tall, on a removable two-level non-combustible stone riser.
- Exactly **8 framed photos**, on two shallow rails, 4 per rail. Tallest frame: 9 in; smallest pieces about 3 in.
- Two lower drawers: daily-use shallow drawer above bulk-supplies drawer; use removable washable liners.

### Closure and diya operation

- Four narrow, approximately 9 in P1-style fluted/toughened-glass leaves with brass/walnut frame language.
- Each side's two leaves fold, pivot 90 degrees and retract into a flush side pocket; no leaf can remain in the hall or adjacent 32 in door path.
- Doors close only across the shrine opening; the two drawers and diya tray remain below the door line and separately accessible.
- Diya tray: cabinet-width fascia; **3.24 ft clear internal width** in current QA, full extension about 1 ft, non-combustible stone base, removable brass drip liner, raised oil-retaining lip, positive stops, and **minimum 25 kg-rated full-extension runners**.
- Model controls intentionally sequence operation: extending tray opens shrine; closing shrine retracts tray first.

### Non-negotiable fire/maintenance rules

- Use quartz/sintered stone or equivalent non-combustible surface at altar, back, tray and overhead hot zone.
- Keep at least **18 in / 457 mm** clear above the diya flame; photo frames, timber and LEDs must be outside smoke/flame plume.
- Permanent high and low ventilation must remain open in all door states.
- For diya/incense/dhoop: park doors fully open, fully extend tray, and keep only flame-free closure. Close only after all flame/embers are extinguished and the hot liner cools.
- Use manufacturer-rated synchronised pocket-fold hardware; do not fabricate the mechanism with ordinary wardrobe channels. Require a full-size mock-up, supplier installation approval and removable access panel.

## 7. Bedrooms, bathrooms, utility, stair and outdoor zones

These were included in the original coordinated whole-home model. They are not newly reapproved shop drawings; preserve their layout until a user specifically asks to revise a zone.

### Master bedroom

- **Current29 November2026 (D-039):** D-039: replace the master shaft-end wall mirror/stool with the primary-reference curved dressing composition: one continuous half-ellipse across upper opening mirror and fixed lower glass, fixed floating two-drawer counter, lit narrow black-framed shelf tower and shallow concealed mirror storage. Pull the curved left edge; the straight right edge remains attached at the shelf-side hinge, nominal85degree stop. Add a closed full-depth loft with the same top/bottom/front datums as the adjoining wardrobe loft. Retain all existing wardrobes, bed group and room openings. Model assumptions: existing1156mm bay,260mm tower,250mm mirror cabinet,300mm tower,450mm counter,800mm counter top,180mm drawer zone. Mirror-to-tower clearance adjusted to pass sampled opening. Actual hardware/fixings/glass/D1/lighting remain RFI-017/014. See `model/dressing-stairs-checks.json`, `renders/master-mirror.png`, `renders/master-mirror-open.png`; the new Master dressing controls operate mirror, drawers and loft independently.

- **28 Nov 2026 (client sketch rev 2, D-024):** the former TV wall is a 3,468 mm run of three 1,156 mm wardrobes in the Bedroom 2 greige finish. Wardrobe 1, beside the shaft door D1, is 305 mm deep overall (sliding panels, about 225 mm shelves) so D1's opening stays clear. Wardrobes 2–3 are about 610 mm deep with bi-fold lower doors (four 276 mm leaves per bay), hanging at about 1,800 mm, internal drawers behind a 100 mm packer and hinged lofts. No TV. The west wardrobe by the bathroom gate is removed.
- **Rev 3 (28 Nov 2026, D-025):** bed (6 ft × 6 ft 6 in), both bedsides, hidden locker, art, sconces and bedside charging moved 1,128 mm south in total. Looking straight in through the room gate D2 you face the bathroom-side bedside; the bed edge stops on the wardrobe-end line (the bed is still seen side-on at an angle). Bed foot to closed doors about 670 mm (419 mm with the bi-folds folded open); 1,070 mm clear in front of the bathroom gate. D1 to the rear shaft is a two-panel sliding door in the wall thickness.
- **Rev 4 (28 Nov 2026, D-026):** the dresser group is removed (beside the bed: only side tables, lamps, art and sockets). A full-height hinged corner wardrobe, 1,118 mm (3 ft 8 in, client choice) × 610 mm, stands on the west wall by the shaft between the column and the bed table; doors open outward. The shallow Wardrobe 1 on the east wall is replaced by a 610 × 1,830 mm full-length mirror and a stool. Curved ceiling panel re-centred and kept about 203 mm off the wardrobe fronts.
- **28 Nov 2026 (D-027):** all wardrobes run to the ceiling: master and Bedroom 3 loft shutters stop about 6 mm under the 2,981 mm false ceiling, Bedroom 2 uppers about 5 mm under the east drop; Bedroom 3 wardrobes and store rise from 8 ft 7 in to full height with a loft split. The master entry switchboard is not on joinery: it is on the south wall just beyond the open D2 leaf (plate centre about 1,145 mm from the corner, 1,128 mm high); door stopper required; hidden while the door is part open (client accepted).
- **28 Nov 2026 (D-028):** Wardrobes 2–3 in front of the bed have two broad sliding shutters (one per bay, two-track, 35 mm overlap) instead of bi-folds; 610 mm overall kept (561 mm carcass + 49 mm sliding zone); bed-foot passage about 670 mm with nothing swinging into it; drawer packer removed; hinged lofts unchanged.
- **28 Nov 2026 (D-029):** the two sliding-door wardrobes move north to the column face by the rear shaft; the full-length mirror and stool move to the south end of the east wall beside the room door D2. The wardrobe end stands about 114 mm in front of the east half of D1 (about 267 mm overlap); D1 opens on its west half (~490 mm clear), and its east panel becomes the parked/fixed panel.
- Holds: RFI-017 (D1 slider details, measured run, heavy-duty wardrobe sliding hardware, corner wardrobe fit, switch conduit and door stopper) and RFI-014.
- **Current correction (28 Nov 2026, D-030/D-031):** D-029's swap is reversed at the user's instruction. The mirror and stool return to the shaft end (mirror z 7.0 ft; stool z 8.62 ft), with the two sliding wardrobes towards D2 (z 9.170–16.755 ft). D1 is no longer screened by the wardrobe end; its own nominal 490 mm opening remains a vendor/site hold. Full-height storage, sliding lower shutters, shifted bed and west corner wardrobe remain. The master panel/cove's east contour is pulled clear of loft sweeps, with its surface light at (5.40,10.90) ft inside the panel and clear of the fan. Bedroom 3's bands/coves are cut back around actual joinery plus nominal loft movement. Static triangle checks and software inspection renders are current; live browser/path-traced validation is unavailable. Refer to `model/coordination-corrections-checks.json` and the new correction QA record.
- The earlier dated paragraphs above preserve history; D-030/D-031 govern the current placement/ceiling junctions. Site/fabrication holds remain RFI-014/015/017; Bedroom 2's lane and wet-floor/material checks are not closed.
- Original design intent retained: older-adult-friendly clear floor, bedside controls and closed storage.

### Bedroom 2 — latest change

- Bed and both bedside tables shifted approximately **538 mm / 1 ft 9.2 in toward the east almirah**.
- Almirah-side bedside tabletop now touches wardrobe exactly: **0 mm gap**; no overlap.
- Headboard artwork and ceiling fan retain their shifted alignment; the left charging outlet remains, while the right-side controls are now a vertical switchboard beside the tall mirror.
- Prior 545 mm gap was removed.
- A privacy screen was tested then rejected/removed: it compromised arrival and was visually intrusive. Existing doorway and masonry are untouched.
- On 1 November 2026 the user authorised the corrected sketch in the maintained 3D model. The right bedside is a mattress-height floating one-drawer unit meeting the open north-end walnut shelf niche; the mirror runs from tabletop to upper-cabinet top, with a vertical switchboard between mirror and headboard. The main wardrobe retains the architect's 10 ft 9 in by 2 ft footprint and has two broad sliding lower shutters. Each of its two aligned upper bays has two hinged doors. The right lower bay contains a fixed 229 mm outer compartment; hanging, shelves, a shallow drawer and lower pull-outs occupy the remaining width. The walkthrough independently opens left/right lower bays, each upper pair and the separate corner upper cabinet door; the GLB is static with doors closed. The earlier concept images remain provenance, and joinery/electrical/ceiling execution remains under RFI-014/RFI-015.
- Later on 1 November 2026, after independent QA and the client's observations, the corner was corrected: the open niche widens to about 600 mm (north wall to the bedside front, closing the 3 in strip) and the main wardrobe shortens to 3,135 mm. The floating bedside sits in front of the mirror, about 535 mm deep, 9 mm clear of the north sliding leaf (it previously fouled it). The niche has four equal tiers with inner-corner warm LED profiles; the pale mirror stops at about 2,374 mm, below the corner upper door. The right compartment keeps 229 mm clear as an open slot without shelves; both bays use a 520 mm shelf column, with drawers, trays and open baskets split at it; leaves overlap 35 mm; upper doors remain two per bay. The bed was not moved: the bed-to-wardrobe lane (about 486–521 mm) is an RFI-015 decision.

### Bedroom 3

- **Walkthrough update D-035 (29 Nov 2026):** dedicated Bedroom3 section immediately below room selector; separate Open/Close wardrobe and Open/Close loft buttons. Always selects storage view for a door action, fixing the case where controls acted off-screen while ceiling view remained selected. Lower/upper states independent, mirror stow retained. Source event handlers/button states validated offline. Four near-ceiling Bedroom3 fill sources suppress point-shadow maps as mitigation for reported square light patches; circular fitting geometry unchanged. Exact visual cause/effect remains unconfirmed because automatic review blocked private browser inspection. Current evidence: `model/bedroom-3-controls-checks.json`. D-034 geometry/GLB/renders retained without changes; prior physical/site holds remain.

- **Current client revision D-034 (29 Nov 2026):** D-034 client correction (29 Nov 2026): in each Bedroom 3 run place the paired hanging bay against the outer wall and the single shelf bay beside the table; move the swivel mirror with the north inner single door. Keep dusty-blue wardrobes, matching lower/upper hinge hands, existing bed and 610 mm flush bridge loft. Restore the full supplied-image table composition: tall rounded walnut surround, pale backing, stepped open display shelves with three small niche lights and a rounded white marble-look folding top. Retain the approved 1220 mm along-wall x533 mm projection x838 mm top rather than enlarge the outward footprint into the bed passage. Replace the central hanging cluster with a fan and remove the central surface ceiling light; retain four perimeter downlights and existing cove lines.
- North run: paired bay at north wall, single towards table. South run: single towards table, paired bay at south wall. Mirror frame approx378×1719 mm, independent165 mm carriage/45° swivel, now on north inner single leaf. Corresponding lower/upper hands match; AC-wall outer leaf65°, curtain-wall outer leaf75°, others85°. Software stows mirror before lower doors open; actual reinforced door, rated fittings, stops and physical sequence remain vendor checks.
- Full walnut display/table surround is approx1354 mm wide, from152 to2316 mm high; bridge underside2391 mm, leaving75 mm above. Shelves are above the upward-folded board. Approved table footprint1220×533 mm and838 mm top retained; nominal open bed-foot gap660 mm. Marble-look surface is an illustrative lightweight finish, not a selected stone slab. Real hardware/frame clearances and removable heat-safe ironing mat/rest remain RFI-009.
- Fan at(20.5,47.3)ft,152 mm towards bed from former pendant centre, retains central ceiling zone and clears the full rotating-blade disc from configured loft sweeps. Both hanging cluster and central surface light removed; four existing perimeter downlights and coves remain. Fan anchor, supply/control, selected sweep/downrod and shelf lighting/drivers remain RFI-014.
- Source/GLB/control and sampled OBB/fan-disc checks: `model/bedroom-3-joinery-checks.json`; ceiling/fitting regression: `model/coordination-corrections-checks.json`; unchanged scene comparison: `model/bedroom-3-preservation-checks.json`. Seven software views and ceiling preview/RCP updated. No new independent reviewer, live browser, photometric or continuous swept-solid validation. RFI-009/014/017 remain open.
- D-032/D-033 remain provenance for bed-base-side alignment, widened corner runs(north1456/south1568 mm),1701 mm bridge span and610 mm face depth excluding pulls, shelf/store removal and mirror mechanism. D-034 supersedes the wall-end singles, shelf-free plain table, uniform85° stops and central ceiling lights. The old separate store/open shelf remain removed; the new display shelves belong to the requested folding-table composition.

- Modelled with 5 ft 6 in × 6 ft 3 in bed, bedside tables, two north/south wardrobe runs and a folding iron table (R-007; the TV was removed). Preserve door/terrace-window relationship.
- R-011 (15 Oct 2026, revised plan of 14 Oct): east wall is 2 ft 9 in wardrobe, 2 ft store with mirror, 5 ft x 1 ft 9 in folding iron table (hinged leaf, surface 2 ft 9 in assumed, folds up; proposed socket below), 1 ft 6 in open shelf, 4 ft 3 in wardrobe = 15 ft 6 in. Bed-to-table gap 2 ft 3 in. No TV in Bedroom 3. (R-006/R-007 had 2 ft 10 in / 5 ft 6 in / 11 in.)

### R-006 model corrections (13 Oct 2026)

- Bedroom 2 AC was on the west wall in R-006; R-011 moved it to the south wall over the study unit. W2 sill 2 ft 6 in; W9 sill 1 ft 6 in (RFI-006). Mirrors added at Master east-wall store, Bedroom 2 north wall and Bedroom 3 store.
- Master hidden locker modelled inside the NW bedside; store BRICK return added (height provisional); D6 and D9 modelled as two-way doors (RFI-007, RFI-008).
- Bedroom 2 bed-group shift was not touched in R-006. Its north mirror was later moved and extended beside the wardrobe in the 1 November 2026 joinery revision above.

### R-010 Bedroom 2 east-wall correction (15 Oct 2026)

- The Bedroom 2 east-wall run now matches the architect plan: 3 in offset from the north wall, a **1 ft 3 in** oak end store, then the **10 ft 9 in** wardrobe = 12 ft 3 in (the room length). The store was previously modelled 2 ft long and overlapped the wardrobe by about 6 in.
- End-bay depth remains 2 ft; its back face sits on the east wall face. Its former store door is superseded by the open niche and separate upper cabinet in the 1 November 2026 joinery revision.
- Bed-group shift and the bedside-to-wardrobe contact are unchanged. The 3 in strip north of the store was modelled open as drawn until 1 November 2026, when the widened open niche absorbed it.

### R-011 revised architect layout (15 Oct 2026)

Source: architect's "Revised Interior Layout OP-1", dated 14 October 2026, now `architect-layout.pdf`. Sizes come from written dimensions, or from outlines measured off the PDF vectors where nothing is written.

- **Bedroom 2:** STUDY UNIT 5 ft x 1 ft 6 in on the south wall replaces the TV unit (TV removed); face 3 ft 9 in from the bed foot, about 3 in off the wall. AC moved from the west wall to the south wall, centred over the unit. Desk height 2 ft 6 in, three-drawer east pedestal and modesty panel are assumptions (RFI-012). The bed-group shift, east wardrobe and R-010 end store are unchanged.
- **Lobby:** SHOE RACK 1 ft x 3 ft against the east wall from the lift-entry wall face. Height 3 ft 3 in and open shelves are assumptions (RFI-012).
- **Rear shaft:** KOTTA/GRENITE SELF 1 ft 9 in x 4 ft 3 in on the shaft west wall. Height 2 ft 6 in, 1.5 in slab and corbels are assumptions; shaft status unchanged (RFI-011).
- **Bedroom 3:** current D-032 wider corner wardrobes and continuous bridge loft; iron table 1,220 mm along the wall, with 533 mm board depth. The earlier 5 ft table is superseded.
- **Kitchen sink:** revised plan shows a double bowl, matching the approved kitchen; no change.
- **Not modelled by instruction:** AC symbol on the kitchen/dining east wall; plan label "LOCKER" (no longer "HIDEEN").

### Bathrooms, washing and store

- **Main flooring (31 Oct 2026):** the client's glossy ivory showroom tile is rendered on the dry interior floors in the living room, kitchen, store, lobby, lift landing, all bedrooms and short passage. Model module 610 × 1,220 mm (2 × 4 ft), long side along plan x, 1 mm joints. `output/jaipur-home/floor-tile-showroom-source.HEIC` is the supplied photo; `model/floor-tile-reference.png` is its cleaned visual approximation. Real boxes and lighting will differ. Bathrooms and terrace retain their separate anti-slip floor concepts. Obtain wet slip data and test a wet sample before specifying it for the kitchen or older-adult circulation; site-check thickness and thresholds.

- Master bath (R-012, promoted 27 Oct 2026):
  - **Shower:** 900 × 1,220 mm, fully open, with no glass returns, screen or kerb. The glass was removed in R-015, 27 Oct 2026, so the whole bathroom floor is treated as wet.
  - **Drain:** a flush linear drain along the back wall under the mixer, over the architect's floor-drain point. The floor falls away from the walkway.
  - **Route:** with the glass gone, the route to the WC and washer is no longer separated from the shower.
  - **Towels:** a bar and two robe hooks on the east wall, south of the shower line (R-016), with a hand-towel ring by the vanity.
- **Bathroom wall tile (R-018):** floor to ceiling, 10 ft, on every wall of both bathrooms. This includes the master washing niche, the panels above doors D3 and D5 and above windows W9 and W4, and the common bathroom's north (lobby-side) wall, which was previously painted.
  - **Geyser:** 25 L vertical, high in the north-west corner above the vanity. Its underside is at 2,256 mm.
  - **Vanity and WC:** a floating vanity with an arched mirror, a sage cupboard above the WC, and brass fittings.
  - **Future grab bars and seat:** blocking recorded behind the tile.
  - **Washer:** raised so its marble top is at 610 mm, with baskets underneath.
  - **Floor joints:** 1 mm on every floor tile in the house (R-015).
  - **Open RFIs:** RFI-013, RFI-004, RFI-005 and RFI-006.
- Common bath: retain 4 ft 6 in width, vanity/mirror light, WC, shower, high ventilation/exhaust; external switch is modelled. At the client's 10 December 2026 correction, its shower glass and support are removed; the shower is open and the entire floor needs wet-area coordination under RFI-004.
- Washing niche: modelled washer, inlet tap, hose, switched outlet and ventilation shaft. Electrical point must be a suitable protected circuit and final plumbing/shaft details must be checked on site.
- Store: interior shelving concept retained; older model wording references a separate handwash because it was originally shown in the drawing, but the approved kitchen/living decision removes a separate living-to-kitchen handwash. Do not re-add one by assumption.

### Lift, stairs and terrace

- Lift: maintain 5 ft × 5 ft well; lift supplier governs clearances, pit/headroom/ventilation and finish interface.
- Stair: 23-step concept/3 ft 3 in flights in model; riser/tread/handrail/landing details must be taken from measured built work, not this visual model.
- Terrace/open front: warm outdoor tile and chairs are visual-only. Confirm waterproofing screed slopes, drainage outlet, parapet/railing height, expansion joints and weatherproof electrical points before making it an execution scope.

## 8. Visual/model assets and how to continue safely

### Current handoff files

- [`docs/LATEST_COMPLETE_HOUSE_DESIGN.json`](LATEST_COMPLETE_HOUSE_DESIGN.json): structured version of this handoff; intended for another agent or a script.
- [`output/jaipur-home/walkthrough.html`](../output/jaipur-home/walkthrough.html): interactive current walkthrough. It starts at night and supports day/night, kitchen access doors, puja cabinet/tray states, room selection and GLB download.
- [`output/jaipur-home/model/jaipur-first-floor.glb`](../output/jaipur-home/model/jaipur-first-floor.glb): current complete first-floor GLB; access doors exported closed.
- [`output/jaipur-home/model/interior.js`](../output/jaipur-home/model/interior.js): current editable scene logic.
- [`output/jaipur-home/model/quality-checks.json`](../output/jaipur-home/model/quality-checks.json): machine-recorded QA and limitations.
- [`studio-control/qa/QA-DESIGN-2026-11-29/`](../studio-control/qa/QA-DESIGN-2026-11-29/QA-FINDINGS.md): 29 November multi-perspective QA of D-034 to D-043 (layout, interiors/FF&E, services/documentation, site/UI). No geometry was changed. It extended RFI-009/014/015/017/018 and opened RFI-020 (Bedroom 3 bed-foot passage) and RFI-021 (hardware schedule and construction sequence). Client decisions still open: the counter overhang and stool use, and the Bedroom 3 bed length. The walkthrough has not had a live browser pass.
- [`studio-control/qa/QA-TEXTURES-2026-11-01/`](../studio-control/qa/QA-TEXTURES-2026-11-01/): 1 November texture QA; the warm ivory TV/puja stone bake and puja drawer rails are corrected in the current model. TV depth was adjusted to eliminate the broad evening cast shadow. Confirm bracket and tray clearances on site.
- [`output/hall-concepts/final-render-v2`](../output/hall-concepts/final-render-v2/): final review image set / prompts.
- [`output/hall-concepts/final-selection`](../output/hall-concepts/final-selection/): selected hall/puja specification and selected visuals.
- Numbered copies v2–v7 and all draft folders were retired on 27 Oct 2026; `output/jaipur-home` is the only 3D model. Their history is summarised at the end of `output/jaipur-home/CHANGELOG.md`; QA records are in `studio-control/qa/`.

### Safe workflow for the next agent

1. Read this handoff, the structured JSON, the current `README.md`, `CHANGELOG.md`, and `quality-checks.json`.
2. Use `plan-geometry.json`/architect PDF to test every proposed placement; never use a generated render as geometry authority.
3. Check whether the request changes a construction-fixed element. If yes, seek user decision plus architect/structural sign-off where applicable.
4. If changing the model, update `output/jaipur-home` only, retain the architect geometry, rebuild affected outputs, run focused checks and append a dated changelog entry. Commit each coherent change to Git instead of creating a routine 3D draft folder.
5. For an execution question, produce a measured drawing/specification list and flag outstanding site/vendor confirmations. Do not claim that a Git commit or the 3D model is approved for construction.

## 9. Outstanding decisions and site-verification register

| Priority | Item | Needed before action |
| --- | --- | --- |
| Critical | Final joinery dimensions | Site measure after final floor, skirting, plaster/stone thickness and window/door reveals are known. |
| Critical | Pooja door/tray | Hardware supplier's rated pocket-fold system, full-size mock-up, 25 kg tray runners, ventilation free area and fire-safe lining confirmation. |
| Critical | Kitchen appliance/service fit | Actual appliance cut sheets, chimney duct/installation height, RO/gas/water/drain routes, geyser circuit and shutter clearances. |
| High | Living counter D-036 (replaces R-019) | RFI-018: measure wall/sofa and1,129 mm model east approach; test actual chairs/full-depth storage; resolve rounded edge/joints, supports, anti-tip fixing, hardware and RFI-014 services. |
| Critical | TV wall | Masonry fixing location, W5 reveal clearance, conduit paths, console support and equipment ventilation. |
| High | Wet areas/terrace | Waterproofing, floor slope, drain test, grout/sealant and plumbing penetration strategy—not available from model. |
| High | Electrical | Licensed electrician to confirm loads, circuiting, earthing, RCD protection, appliance isolators, wire sizes and wet/outdoor fitting ratings. |
| High | Bedroom 2 | Reconfirm built wardrobe face, bedside cabinet thickness and bed position before fabrication; screen remains rejected. |
| Open | Site/orientation/budget/family routine | Not adequately recorded in earlier chats. Ask only if relevant to a new scope; do not invent them. |

## 10. Known limitations and conflicts to handle explicitly

- Visual lighting is illustrative; there is no measured lux study.
- Material textures and live model lighting can differ from photorealistic reference renders.
- The GLB was browser-exported again on 29 Oct 2026 from the combined R-019 ledge and R-020 kitchen granite scene. It is valid glTF 2.0, but it is not a BIM or fabrication model.
- After R-008, the walkthrough is heavier (about 4 MB HTML). Load time and frame rate on a real GPU have not been measured.
- Sink/chimney, TV console and puja dimensions are concept-level until vendor and site coordination.
- W8 is deliberately retained in architecture even if it falls outside older accepted camera framing.
- Older artifacts mention a kitchen dining set or handwash; those are superseded by the approved omission. Avoid reviving rejected items due to stale render content.
- The user did not provide a verified construction budget, site orientation, contractor details, product list, or measured post-finish dimensions in the retrievable project chats. These are genuine unknowns, not blanks an agent should fill with assumptions.

### Merge of the GitHub history (1 November 2026)

The 28–29 October work on GitHub (R-019 kitchen–living ledge, R-020 granite labelling, Git-workflow wording) was merged into the current model at the user's instruction. The ledge geometry is unchanged from GitHub. It overlaps the south end of the walnut sofa service plank and its upward-facing south charging panel, which run along the west wall past the sofa arm; this clash already existed in the GitHub version. The user then chose to stop the plank at the ledge face (RFI-016 closed): the plank ends about 92 mm past the sofa arm and the south charging panel moves with it.

D-036 delivery: source `output/jaipur-home/model/interior.js`, standalone HTML, textured GLB, counter software renders, build/check tools and control records updated directly. Existing Blender/living/overview stills dated before this change do not show the new counter. Current evidence: `studio-control/qa/QA-COUNTER-2026-11-29/`. All findings are model checks, not fabrication approval.


### Lift lobby stair representation — current29 November2026

D-040: retain the east stair up-flight tread geometry, footprint and levels; replace the solid above-floor west return with a stepped flight arriving at lobby FFL from below. The first west tread is at FFL and further treads descend away from the lobby, with a sloping soffit and separate provisional lower half-landing. Replace the display floor envelope with the same envelope having the architect-traced stairwell opening; this is a model representation, not instruction to cut an actual slab. Separate up/down rails and inner guards, no rail crossing different-level landings. Existing10/23ft assumed rise retained pending measured section, headroom, actual landing/continuation, slab opening and guard/structural sign-off under RFI-019.

Validation: source/GLB parity,86 mirror poses,73 loft poses,11 descending tread ray checks and2822 unaffected scene nodes. All11 original east up-flight tread transforms/mesh attributes/materials match. See `output/jaipur-home/model/dressing-stairs-checks.json`, `dressing-stairs-preservation-checks.json` and current renders. Source stair section remains provisional. Git object writes are denied by the environment; this change and unrelated earlier working-tree changes are uncommitted and unstaged.


### Walkthrough interface —29 November2026 (D-041)

D-041 (29 November2026): simplify the walkthrough interface only. Replace the55-item camera menu with15 room/area options and a dependent View menu (all55 cameras/deep links preserved, at most9 views in one room). Use concise captions, selected-room controls in a hidden overlay panel, single Bedroom3 wardrobe/loft toggles, shorter action labels and collapsed display/files/movement options. Remove the palette/history wall from the viewer. Full-window responsive canvas replaces fixed650px height and1540px page cap; controls no longer reserve a sidebar column. Scene construction and GLB unchanged. Navigation/real handler checks pass; browser preview blocked (file protocol policy; local server bind denied).

Use Room then View in the toolbar, and Controls for the selected room. Close the controls panel or press Escape to return to an unobstructed view. Download model, save image, lighting-quality toggle and tour sit under Display & files. Existing physical-design/site holds remain unchanged; this revision changes no geometry. Git commit remains blocked by read-only metadata.


### Bedroom 2 ceiling — historical D-042, superseded by D-043

D-042,29 November2026: implement the user-approved ceiling reference in Bedroom2. Replace the11 flowing ribs and former rectangular cove/drop assembly with a white rectangular cove frame with rounded inner corners, two opposing sweeping PoP bands and a circular fan centre. Retain the bed-aligned fan centre; remove the central surface light and provide fan only at centre. Place four existing downlight pairs on the north/south white border clear of curves and loft sweeps. White paint with concealed warm light washes, no cream paint. Keep wardrobe-side frame underside9.58ft and250mm roomward projection, band underside9.60ft, centre9.595ft and retained recessed deck9.78ft; these are concept levels. Bed, wardrobes, mirror, study, architecture and other rooms are unchanged. Hardware/finished levels/tolerances, frame supports, serviceable LED drivers and independent slab fan anchor remain RFI-014/015.

Source/GLB parity28 transforms/22 meshes; five loft leaves sampled0–90degrees (91 poses each), no ceiling/fitting clashes. Minimum model vertical gap4.57mm; fan conservative disk radius504.5mm and minimum loft-sweep gap194.7mm. Two simple curve outlines stay inside the inset field with no self/pair crossing. Canonical comparison preserves3058 other scene nodes exactly. Room/ceiling and ceiling-only/reflected-plan previews refreshed. No live WebGL or photometric claim. Git staging remains blocked: index.lock Operation not permitted.


### Bedroom 2 ceiling — current 29 November 2026 (D-043)

D-043, 29 November 2026: correct Bedroom 2 to the re-shared photograph and approved corrected sketch. Use one connected white PoP panel within a fitted rectangular cove, with the two swept pointed recesses traced from the photograph: one enclosed recess and one recess joining the outer cove. Perspective-rectify the manually traced contours, then scale them affinely to the existing room field; do not introduce independent spiral bands or a separate circular centre disc. Replace the photographed chandelier with one fan at the transformed reference mount; remove the four added border downlights. Retain concealed warm cove illumination and matte white finish. Frame underside 9.58 ft (2920 mm), panel underside 9.60 ft (2926 mm), panel thickness 0.12 ft (37 mm), recessed deck 9.78 ft (2981 mm) are provisional model levels. Preserve the existing wardrobe-side junction and 250 mm projection, bed, joinery, architecture and other rooms. Photograph-derived outline is a manual visual reconstruction; hidden corner, back, supports, section and lighting build-up are inferred. RFI-014/015 retain measured ceiling/loft levels, tolerances, hinges/handles, PoP support, accessible LED drivers and independent fan-to-slab fixing as site holds. D-042 is superseded.

Source/GLB parity passes for 15 transforms and 9 meshes. The triangulated lowered panel is one connected component; its cap area matches the traced outline minus recess to within 0.00005 ft². The durable contour record matches the model source, and only affine scaling is applied. Five loft leaves sampled at 91 poses each from 0–90° have no conservative ceiling intersections. Minimum model vertical gap 4.57 mm; fan disk radius 504.5 mm and minimum loft-sweep separation 303.8 mm. All 3058 unaffected scene nodes compare exactly by transforms, mesh bytes and materials. Actual-GLB room, ceiling and closed/open wardrobe views plus ceiling-only/reflected-plan previews rebuilt. Software shading is illustrative; no live WebGL, photometric or construction certification. Git commit remains blocked by read-only Git metadata; no unrelated changes staged.
