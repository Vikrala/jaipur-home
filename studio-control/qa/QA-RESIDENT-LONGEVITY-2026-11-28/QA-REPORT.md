# Jaipur Home — Resident-use and longevity QA

Date: 28 November 2026. Reviewed model commit: `027d178a1a54a7752c56087ac512633d87a27ef6`.

**Result: model coordination failed on two ceiling/joinery interfaces; daily-use and execution suitability remain conditional.** The master loft sweep and Bedroom 3 ceiling intersections must be resolved before those details are treated as coordinated. This report does not change the approved design or authorise construction.

## Brief and scope

The recorded resident groups are adults aged 60+ and younger adults approximately 28–35. The intended home is warm, modern, practical and easy to maintain. Exact routines, individual reach/mobility, housekeeping arrangements, storage quantities, site orientation, measured finished dimensions and selected hardware/materials are unrecorded. Scenarios below test ordinary use without assuming disability or claiming accessibility compliance.

Review covers the current whole-floor concept and changes recorded since the 1 November model (`b4894dc`), including the November ceilings, master rearrangement, full-height joinery, master sliding conversion and latest northward wardrobe move. Inherited bathroom, flooring, living, puja and utility decisions are re-examined where they affect daily life or maintenance. No site inspection, construction inspection or engineering certification was performed.

**Current master arrangement:** two sliding wardrobe leaves at the north/shaft end of the east wall, mirror and stool at the south end beside D2, hinged corner wardrobe on the west wall, no TV, bed group shifted 1,128 mm, sliding D1. Bi-fold doors, shallow Wardrobe 1 and the dresser are historical. The former 419 mm bi-fold-open lane is not a current condition.

## Instructions actually used

The Notion Prompt Repository was accessed through its connector on 28 November 2026. Read: Prompt Master; Universal guardrails; Eval standard; all seven Jaipur Home rows (persona, delivery, workflow, studio operating model, routing, read order and record schemas). Query returned all seven Jaipur Home rows, with no further page. The Jaipur rows are `Needs review`, non-canonical reference snapshots and explicitly identify local project files as authoritative. They were consulted at the user's express request; no prompt was promoted or edited. The user's supplied project instructions and current local source hierarchy control this review. General prompt-selection rules do not turn a reference snapshot into an approved model decision.

Relevant Notion sources:

- [Architect and interior design persona](https://app.notion.com/42640d32b7a7818d900de4eec03c156f)
- [Design delivery workflow](https://app.notion.com/42640d32b7a7818c898cc9c0feac3489)
- [Change workflow rules](https://app.notion.com/42640d32b7a781519bc0f9ae3237d616)
- [Studio operating model](https://app.notion.com/42640d32b7a781f1b493fd3f059d41e3)
- [Specialist model routing](https://app.notion.com/42640d32b7a78145aacdcebb0f399cba)
- [Studio control read order](https://app.notion.com/42640d32b7a7812dac9fd6e323256943)
- [Controlled record schemas](https://app.notion.com/42640d32b7a781899401de41f2eac0d3)
- [Prompt Master](https://app.notion.com/42140d32b7a781b7967dedfe81fff3fc), [Universal guardrails](https://app.notion.com/42140d32b7a781b0a4e4cf79c0ad0540), [Eval standard](https://app.notion.com/42140d32b7a78191a44cc3d6fe7fb46f)

## Proven model coordination defects

### Q01 — Master Wardrobe 3 south loft hits the curved ceiling

**Must fix; latest changes; high confidence.** Source analysis by the ceiling/services reviewer and an independent CPU check of the current exported GLB agree. The loft face top is about 2,975 mm while the curved panel is at 2,932 mm. The south loft leaf of Wardrobe 3 enters the panel in the last part of its opening. In the GLB sample, the first detected intersection was at about 58.7° (82% of the specified 71.6° open angle); it remains intersecting at full opening, with approximately **42.7 mm of shutter above the intersecting plane**. This is a geometry overlap, not a required clearance or a construction tolerance.

Consequence: opening high storage could strike/chip the PoP or shutter. The earlier vertical ray cast above a closed shutter does not test the opening sweep. Preferred direction: preserve the approved full-height wardrobe and resolve the local cloud/cove boundary outside the complete shutter envelope; changing an approved ceiling contour requires the user's decision. A reduced opening stop is only an alternative if usable access is demonstrated. Recheck the cove tube and complete sweep after revision.

Evidence: `output/jaipur-home/model/interior.js:283–292,727–759`; GLB hinge `Master wardrobe 3 loft south hinged door`; `geometry-evidence.json`. RFI-014/RFI-017. The other three east-wall loft leaves had no sampled cloud intersection; the specialist's source sampling also found none for the west corner lofts. Absence in sampling is not a continuous swept-solid proof.

### Q02 — Bedroom 3 ceiling bands intersect the raised joinery

**Must fix; latest height change; high confidence.** The source comment calls for cutting the PoP band at the wardrobe face, but the actual model retains its full rounded rings. The exported GLB confirms closed loft-face intersections on the north wardrobe, mirror store and south wardrobe. Approximately **51.8 mm of shutter lies above the outer band's intersecting plane**; one south-wardrobe leaf also intersects the inner band, with approximately **30.5 mm above that plane**. Carcass-level overlap is about 56 mm/35 mm respectively; these are different surfaces, not conflicting measurements.

Consequence: a visually unresolved junction and obstructed shutter movement. Preferred direction: implement the already documented ceiling-band termination at the joinery face and detail a maintainable junction, then check all loft and handle movements. Site setting-out still needs actual levels; do not merely conceal the conflict with a filler.

Evidence: `interior.js:310–312,835–842`; actual GLB band triangles and five loft faces in `geometry-evidence.json`. RFI-014/RFI-017.

## Daily-life decisions and site holds

| ID / priority | Evidence and use consequence | Recommended decision or check | Mapping |
| --- | --- | --- | --- |
| Q03 / design decision | Bedroom 2 has a recorded 486–521 mm lane between the bed and closed sliding leaves. Dressing, making the bed and using pull-outs share that narrow strip. Actual pull-out extension is unverified. | Full-size tape/mock-up with bed, person and selected pull-out fully extended. Resolve whether to retain the approved bed shift or recover space. Do not silently reverse the protected bed decision or reintroduce its rejected screen. | Handoff Bedroom 2; current wardrobe source; RFI-015 |
| Q04 / site hold | Latest master move places the wardrobe end about 114 mm in front of D1's east side, overlapping about 267 mm. The west-side opening remains about 490 mm in the concept. This does not demonstrate comfortable shaft use, track/glass cleaning, panel removal or servicing behind the wardrobe. | Mock up the actual slider, lock, threshold, panel removal and cleaning route. Determine what the shaft is used for and whether its access is adequate. The design's recorded overlap is intentional; performance is unresolved. | D-025/D-029; `interior.js:380–399,727–732`; RFI-011/RFI-017 |
| Q05 / site hold | Master sliding leaves avoid the old folded-door intrusion and retain about 670 mm from bed foot to closed faces where the bed faces storage. Internal drawers are static; a person's stance and actual extension are not demonstrated. Stool parking is only about 88 mm from the wardrobe end, and occupied mirror use is untested. | Demonstrate full drawer travel, dressing stance and seated mirror use; agree a stool parking position outside the night route. No hypothetical drawer extension is adopted as a verified dimension. | D-028/D-029; `interior.js:735–796`; RFI-017 |
| Q06 / site hold | Corner wardrobe nominal gaps are only about 16 mm to bedside granite and 21 mm from the open north door to curtain; 83° door stops are assumed. The entry switch is deliberately concealed at partial D2 opening and nominally 76 mm clear at full opening. | Measure finished column/table/curtain/handle geometry. Fit physical door stops; test entering at night and switch reach. Preserve the user's accepted switch location unless they choose a change. | D-026/D-027; current master checks; RFI-017 |
| Q07 / site hold | Loft decks are around 2,402 mm and shutters reach near 2,975 mm. Daily-use reach is not established by age alone. Shutter-top model gaps of 4.6–6.1 mm and master inter-leaf gap about 4 mm are not fabrication allowances. | Keep daily essentials within residents' demonstrated reach; use lofts for occasional storage. Agree a stable access method and storage for it. Select rated hardware, replaceable rollers, cleanable tracks, anti-jump devices, sealed edges and measured scribing before fabrication. | D-027/D-028; RFI-014/RFI-015/RFI-017 |
| Q08 / material hold | Glossy ivory 610 × 1,220 mm tile is used in kitchen and dry circulation/bedrooms. Render roughness/clearcoat cannot establish wet grip, abrasion or stain performance. Spills and wet cleaning are relevant to all residents. | Obtain actual tile wet-use data and test a full-size wet/soapy sample with intended footwear/cleaning. Retain the approved palette; propose a different kitchen finish only if needed after testing and user decision. | D-019; `interior.js:66–70`; handoff flooring; RFI-004 |
| Q09 / execution hold | Open master shower, raised washer platform at 610 mm, high geyser and adjoining joinery remain concepts. Wet routes, vibration, water escape, concealed damp and servicing could compromise daily use and life. | Close measured drainage/falls/waterproofing/support/appliance/circuit/valve/trap-access checks with appropriate professionals and vendors. Obtain fixing/blocking details for agreed supports and grab bars. No existing written IP or waterproofing intent is a performance certificate. | RFI-004/RFI-005/RFI-006/RFI-013 |
| Q10 / ceiling/service hold | Amber face at 9.92 ft is only `(10−9.92)×304.8 = 24.4 mm` below the assumed slab. It is an emissive appearance concept. Most kitchen loft fronts are static objects, so separated light lines do not validate all actual shutter hardware or exhaust access. | Measured ceiling/services sections and full-size illuminated amber assembly mock-up; independently designed fan anchorage, removable driver access and selected fitting depths. Obtain real cabinet opening envelopes and chimney/exhaust access before ceiling closure. | `interior.js:164–173,267–278,1039–1058,1070–1073,1164–1197`; RFI-014 |
| Q11 / use and service hold | Bedroom 3 open iron table has a recorded approximately 686 mm bed-side gap before user/cord occupancy. Bedroom 2 study sits below AC; lobby shoe storage, service routes and exact hardware are incompletely specified. | Walk the ironing/terrace route with board open and cord safely routed; select heat-safe stow and folding hardware. Test study knee space, chair position, AC servicing/drips and shoe-rack cleaning/ventilation. | RFI-009/RFI-012/RFI-005 |
| Q12 / use and service hold | Living circulation figures about 916/920 mm assume stools tucked. Pulled-out stools, ledge drawers and diya tray change use envelopes. Puja flame/ventilation, pocket hardware and tray construction need real details. | Occupied-use mock-up of stools, drawers and puja. Provide serviceable pocket hardware, washable appropriate liners, ventilation and an independently reviewed diya/flame detail. Preserve the approved envelope and furniture unless a change is chosen. | D-004/D-005; living table checks; RFI-001/RFI-002/RFI-003/RFI-005; RFI-016 remains closed |

## Durability and style judgement

**Keep:** the warm ivory/greige/walnut base, restrained metal accents, closed storage, no master TV, slider principle in the narrow master lane, cabinet-level task lighting, and distinct bathroom/terrace floor concepts. Across the inspected master, living and kitchen renders the core palette is broadly coherent. This is a professional design judgement, not an objective prediction of taste or product longevity.

**Detail carefully:** wide sliding leaves, full-height wall junctions, dark polished granite, pale upholstery, coffee-table stool cavities, fluted fronts and open LED niches. Their maintenance depends on real substrates, edge sealing, termite strategy, replaceable hardware, wipe access and cleaning products. A material's name in the scene (for example moisture-resistant, anti-slip, sealed or wipeable) is an intention, not verified performance.

**Greatest ageing/maintenance exposure:** the combined ceiling vocabulary—amber illuminated ring, master organic panel, Bedroom 2 eleven wave ribs, Bedroom 3 stepped frames/pendants and kitchen seven light segments. It increases dust edges and future lighting/driver replacement points. Keep the approved concepts while resolving cleanable sections and discreet removable access; if lower maintenance is the priority, consider simplifying individual profiles or visual density through an explicit user decision. No calendar-based claim that a style will become outdated is made.

For stone, use an actual slab/edge/joint sample and the supplier's care guidance. For upholstery use demonstrably cleanable, replaceable covers or specified fabric; for board joinery obtain substrate, edge-sealing and termite/moisture details suited to the measured wall conditions. No product, treatment life or exact cost is specified here.

## Coverage and evidence quality

| Zone / artifact | Fresh review performed | What remains unverified |
| --- | --- | --- |
| Master | Latest source/decisions, relevant renders, actual GLB loft triangles and opening rotations | Occupied use, physical slider operation, hardware loads, D1 maintenance, final site levels |
| Bedroom 2 | Source, prior measured lane/niche record, upper-shutter levels and current handoff | Actual drawer travel, occupied dressing/bed-making, track/ceiling tolerance and selected hardware |
| Bedroom 3 | Source, ceiling previews, actual GLB closed loft/band intersections, iron-table circulation record | Operable loft hardware, full shutter sweeps, ironing stance/cord, terrace route on site |
| Kitchen/store | Current source and approved reference/current render, ceiling geometry and existing light-check scope | Missing elevation PPTX, selected appliances, real loft envelopes, task-light levels and service sections |
| Living/dining/entrance/puja | Current living render/source and table/ledge/puja records; omitted dining/handwash retained | Occupied stool/drawer/tray clearance, hardware, flame design and actual cleaning access |
| Bathrooms/utility | Current source and RFIs checked against inherited wet-room/washer intent | Measured falls, water testing, waterproofing, structural restraint, protection/circuit design |
| Shafts/stair/lift/terrace | Protected geometry/control records and relevant access/drainage/vendor holds | Shaft termination/ventilation, lift/vendor details, railing/drainage/waterproofing and site inspections; no fresh full visual inspection |
| Model packaging | Current source verbatim in HTML; geometry/PDF unchanged since `b4894dc`; GLB header/buffer views checked; current source/HTML/GLB manifest hashes match | Fresh live browser controls/lighting/rendering unavailable; full MEP or mesh-wide continuous collision analysis not performed |

The fresh headless Chrome launch failed with SIGABRT before page execution. No new browser pass, screenshot or rendered lighting result is claimed. The Director instead independently loaded current GLB mesh triangles and transforms in Three.js on CPU: 101 hinge positions, sampled vertical rays through loft-face width/thickness against two-sided ceiling triangles. This reproduces Q01/Q02 without WebGL. `static-geometry-check.cjs` and `geometry-evidence.json` contain the method and results. Sampling confirms the reported contacts; it cannot prove every possible collision absent.

## Record issues

- The architect layout PDF and parsed geometry are unchanged in Git since `b4894dc`. This proves unchanged files, not an independent complete retrace of the drawing.
- The kitchen elevation PPTX referenced as authoritative is missing in the pre-existing working tree. The approved image and present model were available; full elevation reconciliation cannot be claimed.
- Manifest mismatches for persona, handoff, changelog and texture-QA prose were traced to existing documentation edits, including agent-neutral wording. These were preserved. Model source, walkthrough and GLB match their manifest hashes.
- `false-ceiling-checks.json` is dated 27 November and predates raised joinery. The master QA record describes superseded bi-fold/dresser details. Current wardrobe checks include later additions but retain stale scope and a removed dresser viewpoint; their GLB byte count is 21,143,896 versus 21,143,908 in the reviewed file. These records must not imply complete current QA.
- No RFI was closed or silently expanded, and no model, render, authority file or Notion prompt was changed in this review. Findings are mapped to the existing RFIs for the next authorised correction.

## Operational audit

- Work mode: independent multi-agent review and new QA records only.
- Source of truth: current project files and decisions, reviewed Git commit, actual GLB geometry; Notion prompts consulted through connector.
- Specialists: `resident_use_qa` (resident scenarios/circulation), `durability_style_qa` (materials/maintenance/style judgement), `ceiling_services_qa` (ceiling/joinery/service interfaces). Each routed as `gpt-6-sol`, medium reasoning, standard tier, consent not required; all completed read-only and did not author the model. No premium specialist launched. Director independently reproduced geometry defects and consolidated evidence.
- Files changed: only this new QA folder and three new run records under `studio-control/agent-runs/`. Unrelated dirty files preserved.
- Reviewed Git commit: `027d178a1a54a7752c56087ac512633d87a27ef6`. No new commit: staging only the new review records failed because `.git/index.lock` could not be created (`Operation not permitted`). The new review files are present; no unrelated files were staged and no model commit was made.
- Open checks: Q01/Q02 model resolution, RFI-014/015/017 and the mapped material, wet-area, access and service checks above.

Assumptions: recorded resident age groups and Jaipur climate context; exact routines and abilities unknown.
Gaps: site dimensions, hardware/product data, missing kitchen PPTX, current live-browser execution and professional verification.
Out of scope: model edits, prompt changes/promotion, procurement, external communication and construction approval.
