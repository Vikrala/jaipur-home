# QA-DESIGN-2026-11-29 — Multi-perspective QA of commit 8d848d1 (D-034 to D-043)

Read-only review. Four specialists were routed via `studio-control/scripts/model_router.py` (rule `standard-design-delivery`, `claude-sonnet-5-5`, medium, standard tier, no consent required): layout, interiors/FF&E, services/documentation, site buildability/UI. Design Director spot-checked key claims against source; corrections are noted. The model is a concept tool; nothing here is construction approval.

## Priority 1 — Safety / professional holds
| ID | Room | Finding | Action | RFI |
|---|---|---|---|---|
| Q-01 | Lift-lobby stair (D-040) | Headroom under the sloping soffit, half-landing size, and guard/rail continuity cannot be validated; no measured section. | Do not cut, order or alter anything from the model. Get a measured section and an architect/structural check. | RFI-019 (open, correctly worded) |
| Q-02 | Master dressing (D-039), Bedroom 3 | Large mirrors on hinges: the curved opening mirror about 2060 mm tall, and the door-mounted swivel mirror in Bedroom 3. Hinge load, door sag and glass breakage. | Laminated or film-backed safety glass, 3–4 rated hinges, reinforced door; vendor rating before ordering. | RFI-009, RFI-017; add a mirror weight and hinge-rating item |
| Q-03 | Bedroom 3 table | Ironing appliance at a folding top; RFI-009 has no dedicated protected circuit or iron-load note. | Add "dedicated protected circuit and iron load (licensed electrician)" to RFI-009. | RFI-009 |

## Priority 2 — Durability, climate, maintenance
| ID | Room | Finding | Action | RFI |
|---|---|---|---|---|
| Q-04 | Living counter | Carcass back about 21 mm off the wall, beside the kitchen; board edges and plinth are termite/moisture weak points. | BWP/MR board, sealed edges, non-timber plinth, anti-termite note. | RFI-018 (make it a hard spec) |
| Q-05 | Living counter | Top/waterfall material undecided; a thin waterfall with 12 mm returns is chip-prone and stain-prone next to a kitchen. | Decide quartz/sintered or laminate on BWP; mock up the waterfall joint. | NEW: counter top material decision |
| Q-06 | Living canopy and shelves | Shelf tops about 2.6 m up collect dust and are out of reach; lit edges may glare. | Daily display below 1.8 m; glaze or close the upper shelves; opal pendants; reachable driver. | RFI-018, RFI-014 |
| Q-07 | Living counter face | 8 mm-deep flutes trap dust and take mop knocks near the floor. | CNC-milled panel with wide radii; plain lower 150 mm; capped ends. | NEW candidate (flute method/mock-up) |
| Q-08 | Bedroom 2 ceiling (D-043) | Pointed PoP tips crack; the lit cove collects dust; fan vibration. | Tip radius 25 mm or more, mesh/fibre, expansion joints, fan on its own slab box, accessible LED. | RFI-014, RFI-015 |

## Priority 3 — Usability / circulation
| ID | Room | Finding | Action | RFI |
|---|---|---|---|---|
| Q-09 | Bedroom 3 | Open table to bed foot is 660 mm (check file). In front of the 610 mm wardrobes, about 580 mm remains to the bed foot (inferred, medium confidence), and the doors swing into it. That is a squeeze-past width, not a dressing zone. | Confirm the real bed length; consider a shorter bed or footboard, or accept a sidestep-only passage. Add a plan clear-lane check. | NEW: bed-foot clearance (target 700 mm or more) |
| Q-10 | Living counter | The 100 mm overhang gives no knee room, so the stools work as perches and must be moved before the drawers open. The east approach is 1129 mm (check file), on the main kitchen route. | Decide: utility counter with parked stools, or a 200–250 mm overhang on the living side. | RFI-018 |
| Q-11 | Master dressing | Stool, mirror swing and D1 (about 490 mm clear) compete for one zone. | Fix the stool's parked spot outside D1; confirm D1 is a service-only door. | RFI-017 sub-item |
| Q-12 | Bedroom 2 / Bedroom 3 fans | The generic model fan puts the blades about 85 mm below the ceiling (verified: `interior.js:591`). That is a placeholder, not a selected product; air throw needs a real fan. | Select the fan model, then re-run the loft-sweep and fan checks. | RFI-014; add fan box and regulator location |
| Q-13 | Bedroom 3 | Table is 838 mm high and 533 mm deep: low and narrow for standing ironing. | Decide whether ironing is primary; keep the heat-safe pad. | RFI-009 |

## Priority 4 — Buildability / sequence
| ID | Item | Finding | Action | RFI |
|---|---|---|---|---|
| Q-14 | Tolerances | Concept gaps: table frame back gap 3.8 mm (current check; site QA's 2.3 mm was the older D-033 value), loft-to-ceiling 4.57 mm, 37 mm traced PoP panel. Typical site tolerance is about ±5–10 mm (practice-based inference). | Design 15–20 mm working gaps; set ceiling levels after the joinery dry fit; use 1:1 PoP templates. | RFI-014, RFI-015, RFI-009 |
| Q-15 | Hardware | Door stops of 65°, 75° and 85°, lift stays, the mirror carriage and the folding bracket are all hardware-specific. | Freeze a hardware schedule with load ratings, then re-check the swept envelopes. | NEW: hardware schedule |
| Q-16 | Sequence | If the PoP ceiling is closed first, the tight gaps are locked in. | Order of work: measure slab → electrical first-fix → joinery dry fit → PoP closing → final fix. | NEW: sequencing note in the handoff |

## Documentation integrity
| ID | Finding | Action |
|---|---|---|
| Q-17 | `docs/PROJECT_HANDOFF.md:74` still describes the superseded Bedroom 2 "eleven ribs" and the Bedroom 3 "pendant cluster" ceilings (verified). | Update to the D-043 and D-034 forms. |
| Q-18 | The CHANGELOG entries for D-037, D-040, D-041, D-042 and D-043 still say "Git commit blocked", but the work is now in 8d848d1. | Append "Committed in 8d848d1"; keep the original text as provenance. |
| Q-19 | ~~`artifact-manifest.json` lacks D-039 to D-042 IDs~~. Dropped: the manifest already uses IDs such as `stairs-arriving.png-D039-D040` and `walkthrough-ui-checks.json-D041`; D-042 is superseded. | None. |
| Q-20 | Ceiling levels stated to the millimetre (2920/2926/2981 mm) read like a specification. | Label them "concept levels, not measured". |

## Downgraded or corrected after the Director's spot-check
- Counter pendant head-strike (services T-09): the glass bottom is about 1698 mm (`bulbY=5.8 ft`, 140 mm glass), roughly 800 mm above the 900 mm top and over the counter, not a walk path. This is a typical island drop. Downgraded to minor: confirm the drop and dimming on site under RFI-018.
- Table back gap: the current check value is 3.8 mm, not 2.3 mm.

## Walkthrough UI (D-041)
The structure is sound in the template and UI checks, but there has been no live browser pass. Still unverified: touch, iOS select controls, panel overlap at 375 px, focus order, caption contrast, and dvh on mobile. NEW: live-browser QA.

Assumptions: model units are feet; ergonomic and tolerance figures are typical practice, not code. Gaps: no live browser or WebGL, no site survey, no supplier data, renders only partly viewed. Out of scope: structural, MEP, electrical load, fire, statutory, cost, Vastu.

## Resolution (same day, user-authorised "fix and commit")
- Q-17: supersession note added in `docs/PROJECT_HANDOFF.md` (dated paragraph kept as provenance).
- Q-18: commit note appended to the five CHANGELOG entries.
- Q-19: dropped as a false finding.
- Q-03, Q-02, Q-05 to Q-08, Q-10 to Q-14, Q-20: added to RFI-009/014/015/017/018.
- Q-09: new RFI-020. Q-15 and Q-16: new RFI-021.
- Q-01: covered by RFI-019, unchanged.
- Still open for the client: Q-10 (counter overhang or stool use), Q-09 (bed length), Q-13 (table primary use). Walkthrough live browser QA is still pending.
