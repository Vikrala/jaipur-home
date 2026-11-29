# D-037 common ceiling and rounded counter/canopy edges

Source: user correction and supplied walkthrough image, maintained D036 geometry/materials and existing kitchen ceiling. Direct authorised model correction;0 specialists activated. This is author checking, not independent/site sign-off.

The existing kitchen ceiling remains unchanged at9.62ft/2932.2mm. Living white perimeter/centre and canopy top match it exactly; the living assembly lowers48.8mm. The amber recess remains42.7mm. Existing fan, four washes and eight perimeter fitting parts follow the new level; kitchen cabinets/appliances and lighting are unchanged.

Actual source/GLB comparison covers138 transforms and131 meshes. Ray intersections at1mm below the canopy top return a7.5mm front/back edge inset, while the middle face stays at its original plane, proving actual3D rounding. Waterfall top/bottom edge and semicircular return-end probes pass.105 joinery boxes have rounded edges; top/storage footprint and432mm drawer depth remain.202 conservative storage/chair poses pass, and actual control handlers/interlocks still work. Canonical before/after comparison preserves2738 unaffected nodes exactly, including raw mesh/normal/UV/index bytes, materials and transforms; exclusions are only the revised counter/living ceiling/fan/washes/eight fitting components. All bedrooms, kitchen, sofa, TV, puja and architecture remain in the exact comparison.

Five1200x800 actual-GLB CPU views and the current reflected/ceiling previews are refreshed. Lighting is illustrative; no live WebGL/photometric test. Bedroom3 control/mode regression passes. Its former exact source-string assertion falsely rejected the living-only naming change; the check now executes the actual shared downlight builder and validates cylindrical geometry dimensions/placement.

RFI-014/018 remain: finished site/slab/beam levels, fan/pendant anchorage/services, canopy/substrate support, access to drivers, physical edge/laminate/stone fabrication and hardware/load ratings. The model is not a shop drawing or professional certification. Normal Git staging failed because .git/index.lock cannot be created; no commit made.
