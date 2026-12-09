# QA-KITCHEN D-051/D-052: model-to-record consistency (techdoc-01)
Basis: interior.current.js, diff, records, plus one live-model query (views/scene-query.json; mm from world bounding boxes). 1 ft = 304.8 mm.

## Findings
| ID | Sev | Item | Claim | Verified | Evidence | Fix |
|---|---|---|---|---|---|---|
| F1 | CRITICAL | Cooktop vs W7 sill | Pan supports 1,050.8 mm, 16 mm below 1,066.8 sill | Slab is y 2.96-3.03 ft (top 923.5 mm). Cooktop is placed at y=2.96, so its mesh min is 902.2 mm (21.3 mm inside the slab). Standing on the slab: 923.5+(1050.8-902.2)=1,072.1 mm, which is **5.3 mm ABOVE the sill** (3.5175-3.5 ft). | current.js:1340-41 (worktop y 2.96, thickness .07), 1461, 1471; kitchenQA 1641 (`gas.position.y==counterTop` enshrines the error); RFI-023(a); D-051 records | Set cooktop y=K.counterTop+.07, fix kitchenQA, rewrite D-051/RFI-023/changelog as "about 5 mm above sill". Gas flame sits in front of glass; confirm with the user. |
| F2 | MAJOR | Fridge top to loft | about 564 mm | 563.9 = 2514.6-1950.7, where 1950.7 is the 6.4 ft collision envelope (line 1241). Mesh top is 1,930.9 mm (hinge cover; body 1,914.3), giving 583.7 mm (body 600.3 mm). | current.js:1235-37, 1241; query `fridge.max` | State the datum ("to 6.4 ft envelope") or use the mesh value. RFI-022 still cites a stale "166 mm model top clearance". |
| F3 | MAJOR | Plant | "A plant moved" | Line 1475 comment swallowed the next call: `...position`+`plant(1.50,46.4,...)` is on one line, so the second plant (HEAD:1460) is silently deleted. | current.js:1475 vs HEAD:1460 | Add the newline; or record the removal. |
| F4 | MAJOR | RFI-022 wording | Matches the model | The head text still says 20 mm marble, 2,932 mm high, 24 mm shelf at 1,035 mm, full-height restraint, 819 mm bay, 166 mm clearance. D-051/D-052 sentences appended later contradict it. Zone title still says "marble partition". RFI-001 ("hob, chimney") and RFI-014 ("chimney ducts") are stale too. | rfis-kitchen.json | Rewrite as current state, with history in a trailing note. |
| F5 | MAJOR | RFI coverage | Every hold covered | No RFI for: (a) wall tiling (product, 12.2 mm build-up assumed, waterproofing, terminations, worktop joint); (b) tile vs fridge: fridge min x 225.6 against tile face 240.8 is a 15.2 mm clash, and side clearance drops from 35.1 to 22.9 mm (fridge z 11314.2, tile face 11291.3, wall 11279.1). The 839 mm loft is measured to the bare wall, so tile leaves 826.8 mm. Tile also overlaps the matka shelf and partition at the wall; (c) 686 mm single-shutter RO corner cupboard (weight, hinge, blind reach); (d) open void above the fridge; (e) cooktop standing over the walnut drawer bay (heat, hose route, drawer clearance). | query tiles/fridge/partition; RFI list | Add RFI-024 (tiles and fridge), RFI-025 (corner cupboard); extend RFI-023 with (e). |
| F6 | MAJOR | Protected decision | Handled | The protected list ("Approved kitchen cabinet/elevation logic remains protected") is unchanged. The project-state diff only adds RFI-023 and the date. `latest_room_update` is still 11-29 and `unresolved_conflicts` is []. plan-data.js `confirmed_brief` still says "concealed chimney" and hob alignment. User authorisation is cited, but the release or supersession is not recorded. | state-extract.json; records.diff 106-132; plan-data.js | Record "protected kitchen logic revised on user instruction 9 Dec", update the room update, and note the brief conflict. |
| F7 | MAJOR | D-051 item 6 | Superseded | Only LATEST_COMPLETE json carries `superseded_by_D052`. README, CHANGELOG, HANDOFF and decision-log still describe the flat 320 mm corner shutter as live. D-051 checks json has `corner_flat_shutter_width:320` and a "clarification" for it. The final model has no such unit (modules list). | records.diff; d051 json | Mark "superseded by D-052" in each; decision-log status "partly superseded". |
| F8 | MINOR | kitchenQA | 18/18 passes | Confirmed true in the live model. But no check targets D-052 (tiles, LED, corner width, partition height or radius). `noChimneyCabinet` is a name regex. `cooktopBelowSill` is wrong (F1). The version string omits D-052. | current.js:1638-1651 | Add geometry checks; fix the label. |
| F9 | MINOR | LED | "Recessed", about 30 mm | Runs verified: 1,255.0 / 667.5 / 96.1 mm. 30.5 mm is centre-to-tile; the edge is 22.1 mm. Strips span y 2,507-2,514.6, so they hang 7.6 mm below the underside (surface, not recessed). The 96 mm run is impractically short. | query led | Reword; ask whether to drop the 96 mm run. |
| F10 | MINOR | Stale names and strings | None remain | `...(former hob bay)`, `...over former chimney bay` (GLB node names); K.hoodStart/hobCentre; viewpoint 'kitchen-lofts' says "upper cabinets unchanged" (false); `kitchenPartitionPotLayout.ceiling` is still 2,932 for a 1,094 mm partition; 'Approved kitchen' label. | current.js:1256, 1314, 1443, 2012+ | Rename or reword. |
| F11 | MINOR | Check records | Stale list complete | The D-052 stale list omits fridge-storage/kitchen-matka/kitchen-loft check files and scripts (D-051 lists them). Older records using hoodClearsWindow, singleLiftUpHood or hobUnderHood will fail (not supplied). | d051/d052 json | Carry the list forward. |

## Contractor-facing documents now contradicting the model
- **E-05**: Elev A shows a 9'-7⅞" marble partition and two fridge tiers. Elev B shows the hob at about 4.56 ft with chimney, between-window uppers and a window-corner unit. Elev C shows a two-tier fridge. Risk: a full-height partition cut, a chimney cabinet built, and the gas point set 1,124 mm (8.25-4.564 ft) from the new cooktop.
- **R1 layout sheet** and **interior-layout-plan.png**: old hob and chimney. Risk: wrong electrical and gas points, and the chimney isolator left in.
- **Blender stills and the earlier GLB/walkthrough**. RFI-001/014/022 text (F4).
- Do not issue anything until F1 is corrected; E-05 and the layout sheet need regeneration.

## Verified OK
- Partition top: 5.10x304.8-460 = 1,094.48; bbox top 1,094.5. Thickness 20; depth 685.8.
- Fridge loft: 12,118.1-11,279.1 = 839.0 mm. Corner cupboard 47.0025 to 49.2525 ft = 685.8 mm.
- Cooktop centre 8.25 ft = W7 centre; 762 mm wide. Rear edge 15,012.2-14,905.5 = 106.7 mm (94.5 to the tile face).
- Tiles: 923.5 to 2,514.6, 1,066.8 under W7/W8, 1,554.5 on the RO wall; none on x=15.375 ft; no gaps found.
- Bullnose 9 mm and R50 (41+9) per code. The shelf is granite. Chimney, upper units, lamps and isolator are removed; no stale object or fixture names other than F10.
- Console and kitchenQA 18/18 reproduced.

## Assumptions / Gaps / Out of scope
- GLB, PDFs and older check files not supplied. "Zero primitives changed" is unverified; the record admits node names lost (plants) and 2,748 to 2,677 to 2,680 primitives. Blender mapping by node name may break.
- Partition bevel extends 9 mm below floor (cosmetic artefact). Tile thickness 12.2 mm is modelled, not specified.
- Structural, gas and statutory compliance not assessed.
