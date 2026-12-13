# Optional Blender renders

`interior.js`, the offline walkthrough and `jaipur-first-floor.glb` remain the maintained design. Blender scenes and stills are reproducible output, generated only when needed and excluded from Git. The old saved scene and images were removed on 13 December 2026 because the saved Blender design predates the current bathroom changes.

From the repository root on this Mac, rebuild a scene from the current GLB and render one view:

```sh
/Users/kriti/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 --python output/jaipur-home/model/build-tools/blender_render.py -- --cpu --view kitchen --mode day --samples 32 --width 1440 --height 960
```

Use `--batch output/jaipur-home/model/blender-shots.json` for the whole-house camera list, or `--batch output/jaipur-home/model/blender-kitchen-shots.json` for the kitchen. The renderer creates output directories, packs textures and saves `model/jaipur-home.blend` before and after shots. Generated images go to `renders/`; the render ledger is generated alongside the Blender scene. No Blender installation is needed to use or rebuild the HTML walkthrough.

Omit `--resume` for the first render and after any GLB change. Resume is valid only when its recorded source GLB hash matches the current GLB. The renderer checks this and never writes back to the source GLB. Preview lighting, product appearance and photometry remain illustrative; existing RFIs and professional checks still apply.
