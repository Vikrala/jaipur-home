# QA-KITCHEN-2026-12-09 — Multi-perspective QA of kitchen changes D-051 and D-052

Date: 9 December 2026. Requested by the client in chat ("run a QA agents from different perspectives on the changes made in the kitchen").
Scope: the uncommitted D-051 and D-052 kitchen changes in the maintained model, its records and renders. This was read-only QA of a concept/coordination model; it is not construction approval.

## Agents (all routed by `studio-control/scripts/model_router.py`, rule `standard-design-delivery`)

| Agent | Role | Model | Effort | Tier | Consent | Report |
|---|---|---|---|---|---|---|
| QA-KITCHEN-2026-12-09-site-01 | site-qa-coordinator (execution and safety) | claude-sonnet-5-5 | medium | standard | not required | site-01-FINDINGS.md |
| QA-KITCHEN-2026-12-09-resident-01 | interior-ffe-designer (resident use, durability, visuals) | claude-sonnet-5-5 | medium | standard | not required | resident-01-FINDINGS.md |
| QA-KITCHEN-2026-12-09-techdoc-01 | technical-documentation-specialist (model-to-record consistency) | claude-sonnet-5-5 | medium | standard | not required | techdoc-01-FINDINGS.md |

The kitchen-bath-utility specialist rule routes to a premium model that is not available in this environment. It was not launched; site-01 covered that ground.

## Disposition of findings

### A. Model errors found by QA, fixed in the model the same day
1. **Cooktop sat 21 mm inside the granite** (site S01, techdoc 1). It had been placed at the slab underside (2.96 ft). It now stands on the worktop surface (923.5 mm). Pan supports are at **1,072.1 mm, about 5 mm above the 1,066.8 mm W7 sill**. The earlier claim of 16 mm below the sill was wrong and is corrected in every record. The `cooktopBelowSill` check is replaced by `cooktopOnWorktopSurface` plus a measured value.
2. **Plant deleted by a comment** (site S14, resident R14, techdoc 3). The second countertop plant is restored.
3. **Fridge body inside the new wall tile** (site S09, techdoc 5). The fridge moves 46 mm forward. Measured rear gap to the tile face is 30.5 mm; side gap to the tiled column face is 22.9 mm (vendor check, RFI-024). Measured fridge top to loft underside is **583.7 mm** (the 564 mm previously recorded used the collision envelope).
4. **Granite matka shelf modelled at 12 mm** (site S07). It is now 20 mm, a realistic slab thickness. The top stays at 1,094.48 mm; the underside is 1,074.5 mm. Support remains RFI-022.
5. **No checks for D-052 and a stale view description** (techdoc 8, 9). kitchenQA gains cornerCupboardRunsToWindowWall, bedroom3WallUntiled and noLedOverWindows: 21/21 pass, no console errors. The 'kitchen-lofts' view description is corrected.

GLB re-exported whole and compared: no primitive outside the kitchen changed against either the D-052 file or the pre-D-051 file. The living fan node name was restored after export.

### B. Records corrected
- RFI-022 is rewritten as one current question; the old marble/full-height text is kept under `history`. RFI-023(a) is corrected to 1,072 mm. RFI-001 and RFI-014 are annotated where they still mention hob or chimney.
- The new **RFI-024** covers the tiles, appliance gaps and stray electrical points from site S05, S06, S09, S10 and S13, resident R9 and R10, and techdoc 5.
- D-051 item 6 (flat 320 mm corner unit) is marked superseded by D-052 item 1 in the CHANGELOG, README, handoff, decision log and check record (techdoc 7).
- The protected decision "Approved kitchen cabinet/elevation logic remains protected" now reads "as revised by client decisions D-051 and D-052 on 9 Dec 2026" (techdoc 6).

### C. Client decisions needed (not changed in the model)
1. **Smoke and grease without a chimney** (resident R1 critical, site S04). The only extraction is the loft grille about 1.5–2 m above the burners, and the kitchen is open to the living room. Either accept it, with a correctly sized exhaust fan, duct and make-up air from the electrician, or reinstate a hood or chimney.
2. **Flame directly in front of a sliding window** (resident R2 critical, site S03). Pans stand in front of the glass, and loo or aandhi draughts can blow the flame out. Options: keep the pane nearest the burners fixed or shut, fit a flame guard, choose a flame-failure (FFD) cooktop, and use a granite sill. No curtains on W7.
3. **Reaching the W7 latch over hot burners** (resident R3). Possible fixes: a top-hung or opener-operated pane, or an insect mesh so the window can stay open.
4. **Storage lost** (resident R5, estimated). About 0.55 m³ of usable upper storage is removed against about 0.13 m³ gained. Upper storage on the window wall is now lofts only (underside 2,515 mm, needs a step stool).
5. **Wall tile type** (resident R10). The existing anti-slip bathroom tile has a textured face that holds grease. A smooth glazed tile with epoxy grout behind the cooktop and sink is recommended.
6. **Cooktop task light** (resident R11, site S11). The new loft LED washes the wall, not the counter. Decide on a task light under the loft above W7, or rely on the ceiling lights.
7. **96 mm LED run beside W8**: keep it or drop it.

### D. Still open / not done
- Contractor documents that now contradict the model: interior-elevations-client-R1.pdf sheet E-05, the kitchen part of architect-layout-client-R1.pdf, renders/interior-layout-plan.png and the Blender kitchen stills. Issued as they are, the fabricator would cut a full-height partition, the carpenter would build a chimney cabinet and uppers, and the gas point would be set about 1,124 mm from the new cooktop. **Do not issue them for the kitchen until they are regenerated** (techdoc 10).
- Older check records and scripts (fridge-storage, kitchen-matka, kitchen-loft checks) describe superseded D-044 to D-047 states.
- Pre-existing items, recorded in RFI-024: the W8 entry switch plate straddles the jamb and sill; the fridge isolator sits inside the RO cabinet; a worktop socket is near the sink. A small notch under the RO cabinet near the fridge loft shows in both the old and the new render (observation only).
- Gas point, hose and cylinder (RFI-023(b)), partition fixing (RFI-022), exhaust sizing and duct through the wall (RFI-023(d)): licensed professionals and a site visit.
