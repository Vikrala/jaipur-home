"""Embed visual Set 6 tile swatches in the offline master-bath walkthrough."""

import base64
import json
from pathlib import Path

model = Path(__file__).resolve().parents[1]
sources = {
    "focus": model / "master-bath-set6-focus-tile.png",
    "overall": model / "master-bath-set6-overall-tile.png",
}
data = {
    name: "data:image/png;base64," + base64.b64encode(source.read_bytes()).decode("ascii")
    for name, source in sources.items()
}
output = model / "master-bath-set6-data.js"
output.write_text(
    "/* Client-selected master bathroom Set 6 Option 1 visual tile swatches. */\n"
    "window.JAIPUR_MASTER_SET6_TILE_DATA=" + json.dumps(data, separators=(",", ":")) + ";\n"
)
print(output)
