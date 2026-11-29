# Jaipur Home — Authorised coordination corrections

28 November 2026. Parent Git commit: `027d178a1a54a7752c56087ac512633d87a27ef6`; this review concerns the corrected working model, identified by the hashes in the current check records.

**Result: targeted concept-geometry checks passed with site/vendor holds.** The two confirmed ceiling defects are corrected, and the latest master placement swap is reversed. Other resident-use/material/execution findings are not declared resolved.

## Implemented

- D-030: sliding wardrobes towards room door D2, spanning z 9.170–16.755 ft; full-length mirror centred at z 7.0 ft and stool at z 8.62 ft beside rear shaft D1. Lower sliding operation, full-height lofts, shifted bed and west hinged wardrobe retained. The former 267 mm wardrobe obstruction at D1 is removed; the slider itself still provides about 490 mm nominal clear opening.
- Q01/D-031: retained the master cloud's west contour and height, reduced only its east radius from 3.40 to 2.10 ft and rebuilt its warm cove. Relocated the surface fitting to (5.40,10.90) ft inside the reshaped panel, north of the fan.
- Q02/D-031: actually subtracted joinery/swing-clear zones from both Bedroom 3 PoP bands and both warm-edge meshes. The zones include existing joinery, conservative full nominal leaf projection and a 49 mm concept margin. These are not vendor fabrication allowances.
- Rebuilt standalone HTML, six source-evaluated ceiling meshes in the textured GLB, source-derived master placement/light transforms, ceiling previews/reflected plan and 11 master/Bedroom 3 software inspection views. No architect geometry or other protected room planning changed.

## Fresh checks and independent review

1. `check_coordination.cjs` checks the actual current GLB triangles. Six master loft leaves are sampled at 101 positions through the modelled 1.25 rad opening; five Bedroom 3 loft faces are checked closed and at 101 positions through nominal 90° swings using both hinge-edge assumptions. Each uses 183 width/thickness sample points against the affected bands/cloud and warm cove triangles. No sampled intersections remain. This is not continuous swept-solid or physical-hardware proof.
2. Master lamp rim: 64 samples lie inside the actual panel triangles. Using a conservative 1.75 ft nominal fan radius and 0.40 ft fitting radius gives about 278 mm plan edge clearance. Actual fan/fitting dimensions and anchorage remain site/vendor checks.
3. Source/GLB consistency: the six changed meshes' POSITION and NORMAL bytes were compared directly to geometry evaluated from `interior.js`; they agree. The standalone HTML embeds that source verbatim. Placement transforms agree with D-030.
4. Independent specialist `corrections_regression_qa` reran the geometry check using the explicit Node runtime and reviewed source, HTML, GLB and four inspection views. Independent Python validation checked all 6,312 accessor byte extents/alignment and all 1,273 indexed primitives (380,937 indices): valid index component types, vertex-index ranges and GLB declared length. No must-fix regression found.
5. During implementation, a cross-context typed-array classification issue in the offline builder was corrected before final validation: index type now derives from element size. The independent accessor/index checks above concern the corrected GLB.
6. Eleven affected room views were rebuilt using a CPU z-buffer with baked base textures and illustrative shading; each is visibly labelled as a software inspection image. Master wardrobe-open, mirror, Bedroom 3 and ceiling views were visually inspected. Chrome could not launch in this environment and a fresh Blender render crashed, so no live-browser, photometric or new path-traced render pass is claimed.

See `output/jaipur-home/model/coordination-corrections-checks.json`, `coordination-render-checks.json` and this folder's `independent-geometry-check.json`. The reproducible scripts are in `output/jaipur-home/model/build-tools/`. The original resident QA report and failed-contact evidence remain unchanged as history.

## Remaining findings

| Previous finding | Current status |
| --- | --- |
| Q01 master loft/cloud collision | Corrected in concept model; sampled loft/cloud/cove check passes. |
| Q02 Bedroom 3 band/joinery collision | Corrected in concept model; closed and nominal hinge-sweep checks pass. |
| Q03 Bedroom 2 narrow lane | Remains a resident-use/mock-up decision under RFI-015. Protected bed position retained. |
| Q04 master wardrobe screening D1 | Wardrobe obstruction removed by D-030. Actual D1 clear opening, shaft function/cleaning and hardware remain RFI-011/017. |
| Q05/Q06 drawers, stool, corner wardrobe and entry switch | Site occupied-use, curtain, handle, stop and tolerance checks remain RFI-017. |
| Q07 loft access, wide shutters, fabrication tolerances | Actual residents' reach, stable access and selected hardware remain unverified. |
| Q08 glossy kitchen tile | Wet-use/sample/product check remains RFI-004; no unsupported material substitution made. |
| Q09/Q10 wet areas, raised washer, ceiling services | Professional/vendor/site dependencies remain RFI-004/005/006/013/014. |
| Q11/Q12 ironing, study, living stools, ledge and puja | Actual occupied-use and hardware/service checks remain as mapped in the original report. |

## Operational audit

- Work mode: user-authorised direct maintained-model update and independent regression QA.
- Sources: explicit current user instruction; existing model/source/GLB; parent Git history; original resident QA; current handoff, decisions and RFIs. Project persona/process and the previously retrieved Notion prompt snapshots informed the workflow; no Notion changes.
- Specialist: `corrections_regression_qa`, role site QA, `gpt-6-sol`, medium reasoning, standard tier, consent not required. Router request/output and completed run record saved. The specialist did not author the model or write files. No premium specialist activated.
- Files changed: maintained scene/HTML/GLB, affected renders/build tools/check records, README/changelog/index, handoff/structured state and relevant studio controls; this new QA record and one new run record. Unrelated pre-existing edits and prior QA records preserved.
- Git: parent `027d178`; no new commit. Staging the isolated correction files failed: `.git/index.lock` could not be created (`Operation not permitted`). All updated files are saved; unrelated pre-existing work was not staged. A repeat source-driven GLB rebuild produced the identical final SHA-256, matching both author and independent regression evidence. A Git record is not construction approval.

Assumptions: unchanged 3,048 mm slab-height model and recorded resident groups; nominal hardware motion only.
Gaps: measured finishes/soffits, selected hardware/materials/appliances, occupied-use mock-ups, live-browser/photometric verification and professional sign-offs.
Out of scope: unsupported changes to Bedroom 2 bed placement, flooring or wet-area design; procurement, Notion edits and construction certification.
