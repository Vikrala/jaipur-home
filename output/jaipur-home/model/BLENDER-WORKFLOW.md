# Saved Blender house and realistic stills

The maintained render scene is `jaipur-home.blend` in this folder. It is derived from `jaipur-first-floor.glb`, not a separate design proposal. The GLB and `interior.js` continue to control house geometry. Materials, lighting and cameras for path-traced stills live in the Blender file and are reproduced by `build-tools/blender_render.py`.

The scene was rebuilt from the current D-051/D-052 GLB on 9 December 2026. It contains 21 named cameras, 64 packed textures and Cycles settings. The [kitchen index](../renders/BLENDER-KITCHEN-IMAGES.md) has five angles in daylight and at night, including a complete straight-on window-wall view; the other room stills remain from the D-050 render set. Its coordinates are metres and the saved UI uses metric units. Existing joins, furniture and architecture are retained. The renderer insets coincident column faces by 2 mm per face in the render copy to avoid self-shadow patches; this is not a change to built column dimensions. Edge bevel shaders, fine fabric/paint bump, steel, glass and stone material response improve the appearance without editing the GLB.

Save behaviour: the scene is saved after setup, before every render, after every completed render, and at the end of the batch. Blender keeps a rolling local `jaipur-home.blend1` backup. The batch ledger is written atomically after each image. Textures are packed, so the native file can be moved without breaking texture paths.

Run from the repository root on this Mac:

```sh
/Users/kriti/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 --python output/jaipur-home/model/build-tools/blender_render.py -- --resume --cpu --batch output/jaipur-home/model/blender-shots.json --samples 32 --width 1440 --height 960
```

`--resume` opens the saved Blender file, checks its source GLB hash, and skips completed images with matching recorded settings and an equal or higher sample limit. Drop `--resume` to rebuild from the current GLB after a design revision. CPU rendering is used because this session's Metal render stalled. In the restricted execution process, this Blender installation also crashed during GPU detection before Python ran; the successful render runs used normal Mac graphics access.

For a single image, replace `--batch …` with e.g. `--view master --mode day`. The common bathroom and lobby use the walkthrough camera rules with D5/D6 closed for those views; other views restore the original door poses. The store camera faces its shelves from the kitchen opening. All imported furniture is in its GLB export state; the HTML's interactive door controls are not transferred as animations. The native scene stores editable objects and cameras.

Checks and delivery:

- `blender-render-checks.json`: source hash, image settings, render times and image hashes.
- `blender-scene-checks.json`: independent reopen, cameras, meshes and packed-texture check.
- `blender-image-checks.json`: image dimensions, hashes and nonblank-image check.
- `../renders/BLENDER-IMAGES.md`: current image index.
- `../renders/blender-contact-sheet.jpg`: whole-set visual review.

Daylight direction, fixture powers, texture scale and exposure are visualisation settings, not site photometry or final material samples. Embedded GLB textures limit close-up grain detail. RFI-014/015/017/018/019/022 and the wider project register retain the measured levels, joinery, electrical, supports, stair, wet-area and vendor checks. These images and the Blender file do not approve construction.

Use the image index for the current set. Unlisted older stills remain historical provenance.

To rebuild just the ten kitchen stills after a GLB change, omit `--resume` and use `--batch output/jaipur-home/model/blender-kitchen-shots.json`. The window-wall loft strips get matching render area lights; these are illustrative fixture output. The scene audit and ten image hashes are in `blender-scene-checks.json` and `blender-kitchen-image-checks.json`.

The common shower screen uses a symmetric thin-sheet Fresnel response in the render copy. A small diagnostic verified that the former back-face reflection caused the beige floor to appear black; the floor texture and screen geometry are retained.
