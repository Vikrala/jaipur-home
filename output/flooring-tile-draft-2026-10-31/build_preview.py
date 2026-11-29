"""Build a review-only walkthrough from the current maintained model."""

import base64
from pathlib import Path

here = Path(__file__).resolve().parent
baseline = here.parent / "jaipur-home" / "walkthrough.html"
html = baseline.read_text()
html = html.replace(
    "<title>Jaipur Home — First Floor Interior Walkthrough</title>",
    "<title>Jaipur Home — Glossy Tile Flooring Draft</title>",
)
html = html.replace("Coordinated main model", "Floor tile preview · draft")
html = html.replace("MAIN FILE", "DRAFT PREVIEW")
html = html.replace("Walnut, stone & quiet colour", "Glossy ivory tile preview")
html = html.replace("Updated 27 Oct 2026", "Tile study · 31 Oct 2026")
html = html.replace('href="index.html"', 'href="../jaipur-home/index.html"')
html = html.replace(
    "Warm chalk walls, walnut laminate, stone-look tile, terracotta and dusty blue accents, with brushed steel fittings.",
    "Warm chalk walls, walnut laminate, proposed glossy ivory tile, terracotta and dusty blue accents, with brushed steel fittings.",
)
inject = """
<script>
// Review-only flooring overlay. The approved model source and wet/outdoor floors are untouched.
(function(){
  function install(){
    const img = new Image();
    img.onload = function(){
      const c = document.createElement('canvas');
      c.width = 1774; c.height = 887;
      const ctx = c.getContext('2d');
      ctx.save();
      ctx.translate(1774, 0);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(img, 0, 0, 887, 1774);
      ctx.restore();
      // One millimetre joint at this scale. The proposed supplier shade is unverified.
      ctx.strokeStyle = 'rgba(134, 123, 114, .60)';
      ctx.lineWidth = 1.46;
      ctx.strokeRect(.73, .73, c.width - 1.46, c.height - 1.46);
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = window.JAIPUR.renderer.capabilities.getMaxAnisotropy();
      // Existing floor UVs are in feet: 4 ft along x, 2 ft along house depth z.
      tex.repeat.set(1/4, 1/2);
      let changed = 0;
      const visited = new Set();
      window.JAIPUR.building.traverse(o => {
        const m = o.material;
        if (!m || m.name !== 'Matte vitrified floor tile' || visited.has(m)) return;
        visited.add(m);
        m.name = 'DRAFT: glossy ivory 2 ft x 4 ft tile';
        m.map = tex;
        m.normalMap = null;
        m.roughnessMap = null;
        m.roughness = .13;
        m.clearcoat = .95;
        m.clearcoatRoughness = .07;
        m.envMapIntensity = .8;
        m.needsUpdate = true;
        changed++;
      });
      window.JAIPUR_TILE_DRAFT_READY = changed > 0;
      window.JAIPUR.render();
    };
    img.onerror = () => { window.JAIPUR_TILE_DRAFT_ERROR = 'Tile image failed to load'; };
    img.src = '__TILE_DATA_URI__';
  }
  if (window.JAIPUR_READY) install();
  else {
    const id = setInterval(() => {
      if (window.JAIPUR_READY) { clearInterval(id); install(); }
    }, 50);
  }
})();
</script>
"""
tile_data_uri = "data:image/png;base64," + base64.b64encode((here / "tile-clean.png").read_bytes()).decode("ascii")
inject = inject.replace("__TILE_DATA_URI__", tile_data_uri)
html = html.replace("</body></html>", inject + "\n</body></html>")
(here / "walkthrough.html").write_text(html)
(here / "walkthrough-fixed.html").write_text(html)
print(here / "walkthrough-fixed.html")
