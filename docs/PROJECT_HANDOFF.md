# Jaipur Home — current model handoff

## Maintained model

The [offline walkthrough](../output/jaipur-home/walkthrough.html) and [static GLB](../output/jaipur-home/model/jaipur-first-floor.glb) are the current first-floor design. Edit [interior.js](../output/jaipur-home/model/interior.js); use the [architect PDF](../output/jaipur-home/architect-layout.pdf), [traced geometry](../output/jaipur-home/model/plan-geometry.json), [design state](LATEST_COMPLETE_HOUSE_DESIGN.json), [decision log](../studio-control/decision-log.json) and [RFI register](../studio-control/rfis.json) for continuity. The model assumes a 10 ft slab soffit; site dimensions and orientation/exposure remain unverified.

## Current decisions

- Kitchen: D-051/D-052 and the 9 December QA corrections govern. Cooktop is on the platform below W7; the chimney and between-window uppers are removed. The fridge has its ceiling loft, the RO-wall corner cupboard reaches the window wall, the granite matka shelf/rounded partition are retained, and wall tiling/loft-under LED follow the recorded kitchen revision. Site ventilation, flame/window safety, appliance gaps and shelf/partition support remain RFI-014/022/023/024.
- Common bathroom: Set 4 Option 1, silver fittings and an open shower. The shower is below W4/exhaust on the long east wall; both short end walls are deep blue. Other walls/cistern faces are white/cyan-veined; floor is pale blue. Current records: `model/common-bath-set4-layout-correction-checks.json` and its preservation check.
- Master bathroom: D-055, Set 6 Option 1. Brown/amber focus tile covers the long shower/vanity wall and concealed-cistern face; other walls, washing niche and floor use the pale beige tile. Silver fittings, mirror, WC, window, raised washer and drain remain. Current records: `model/master-bath-set6-checks.json` and its preservation check. Swatches approximate the selected concept; verify supplied tile samples.
- Living/puja, all bedrooms, the D-043 Bedroom 2 ceiling, the shortened living counter/canopy, dressing and stair representation remain as modelled. Full decisions, dimensions and protected geometry are retained in the design state and decision log. Existing site checks are unchanged.

## Storage cleanup — 13 December 2026

At the user's instruction, the working project now contains only the current model, rebuild/check/render tools, necessary source references and lightweight design/coordination records. Old concepts, saved renders, realistic studies, duplicate model packages, ZIPs, obsolete gallery scripts and cached Blender scenes were removed. Generated render folders and Blender caches are ignored. Historical imagery and removed tracked files are recoverable from Git commit `895abc15cd6c3e25acbe7935c2b3d9e640b0b013` and earlier commits.

The walkthrough, GLB, scene/template, runtime libraries, plan and material inputs are preserved byte for byte. Rebuild the walkthrough with `python3 build_walkthrough.py` from the root; this now uses the current builder with all active tile textures. Generate views on demand with the viewer's **Save image** control or the retained render tools. No gallery, old contractor PDFs or stale Blender stills are active deliverables.

## Execution holds

All open RFIs remain in `studio-control/rfis.json`. Confirm finished measurements, layout/site tolerances, tile products and wet grip, waterproofing/falls/drains, gas and ventilation, electrical/service routing, joinery and stone support, stair section/headroom/guards and vendor details with the appropriate site team. The cleanup changes storage only and gives no construction or statutory approval.

## Local Git history policy — 13 December 2026

The user wants current design/change/RFI logs on the Mac, with the full Git commit history retained on GitHub. `studio-control/scripts/slim_local_git.py` prepares a depth-one local checkout after a normal push and remote verification, preserving every model working file. It removes only clean older worktrees already included in the published history and temporary transfer repositories after independent replacement checks. No remote history is rewritten. The managed session cannot replace the original `.git` directory, so this operation runs once from the user's ordinary Terminal. Read live Git metadata to determine whether it has been applied; the recorded target is a storage policy, not evidence of execution.
