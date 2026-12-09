# QA-KITCHEN-2026-12-09 — site-01 (site execution and safety)

Agent QA-KITCHEN-2026-12-09-site-01 · role site-qa-coordinator · claude-sonnet-5-5 · medium effort · standard tier · read-only.
The agent's file write was refused by its environment, so it returned findings as text. The Design Director saved that text here unchanged in substance, lightly reformatted. Concept-model QA, not construction approval. "Inferred" marks the agent's own reasoning.

## Findings

| ID | Severity | Finding | Recommended action |
|---|---|---|---|
| S01 | Critical | The cooktop is modelled 21 mm too low. Its group sits at y 2.96 ft (slab underside); the worktop top is 3.03 ft. Standing on the slab, the pan supports reach about 1,072 mm, 5 mm above the 1,066.8 mm W7 sill, not 16 mm below. The `cooktopBelowSill` check passed falsely. | Fix the model height. Re-word RFI-023(a). |
| S02 | Critical | No gas point, cylinder or hose route is modelled. The only places for a cock and hose bend are a 143 mm tile strip below the sill and a 107 mm gap behind the hob. The drawer bay below is unsuitable. | A licensed fitter sets out and leak-tests before tiling and granite (RFI-023(b)). |
| S03 | Major | W7 is a sliding window with the hob centred on its mullion, so one openable pane sits directly behind the burners. The ceiling fan at (7.6, 43.7) ft, about 1.4 m away, adds draught. Frame, sill and glass take heat and grease. | Fix the pane nearest the hob, or add a guard (RFI-023(c)). |
| S04 | Major | Only a loft grille over the right pane, about 1.5 m above the pans, remains for extraction. No fan, duct, exit or power is modelled, and the duct must cross the wall above the 8.25 ft lintel with no structural check. Grease will reach lofts, ceiling and LED; capture at that height is poor (inferred). | RFI-023(d). |
| S05 | Major | The fridge isolator (x 0.815, z 39.82, y 6.7 ft) lies inside the RO upper-cabinet volume, so it is unreachable. There is no fan isolator, no hob-side supply, and no window-wall socket now the chimney isolator is gone. | New electrical RFI. |
| S06 | Major | The "Kitchen entry controls" 4-gang plate (x 14.915, y 3.7 ft) straddles the W8 jamb (x 15.0) and sits on the sill. This predates D-051/D-052, but the 114 mm W8-jamb tile run makes it unbuildable. | Relocate (new RFI). |
| S07 | Major | The matka shelf is modelled as 12 mm granite with 6 mm steel channels inside it. Inferred load is about 16–22 kg, with a lever moment of about 30–35 N·m. Lid clearance is about 98 mm. | RFI-022; model at the real slab thickness. |
| S08 | Major | No fixing detail for the free-standing 20 x 686 x 1,094 mm granite fin. | RFI-022. |
| S09 | Major | The fridge back is at x 0.74 ft, inside the new wall tile (0.75–0.79). Side gap to the tiled column face is 23 mm. | New RFI for tile build-up and appliance clearances. |
| S10 | Minor | Tile starts on the granite with no movement joint or upstand. | Silicone or movement joint (new RFI). |
| S11 | Minor | The LED sits 30 mm off the tile face, so raking light will show tile lippage. Driver, switching and access are not stated, and the hob has no task light. | RFI-014 / RFI-023(e). |
| S12 | Minor | 85 mm from the platform edge to the knobs, so pan handles will overhang. | Observation. |
| S13 | Minor | A worktop socket (z 41.133 ft, 1,311 mm high) sits over the sink run, a wet-area point. | Existing; check splash protection. |
| S14 | Minor | interior.js L1475: a `//` comment swallows `plant(1.50,46.4,...)`. | Fix. |

Verified OK: cooktop centred on W7 (x 8.25 ft); 762 x 472 mm; rear edge 107 mm. Chimney, between-window uppers and the 320 mm unit are removed, and the RO corner cupboard runs to the window wall. Tiles exclude the Bedroom 3 wall, reveals and wall ends, and follow the sills. LED runs avoid W7, W8 and the grille. Lofts meet the 9.62 ft ceiling. Partition top equals shelf top (1,094.48 mm), with a 9 mm round and an R50 corner.

Suggested sequence (inferred): gas, electrical and fabricator anchors first; then PoP; then tile; then granite and hob; then lofts and LED.

Assumptions / gaps: no cut sheets for cooktop, fridge, fan, tile or granite; window type read from the renders; gas rules, exhaust sizing and structure need licensed professionals and a site visit. The GLB "unchanged outside the kitchen" claim was not re-run by this agent.
