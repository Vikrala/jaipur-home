"""Embed the selected common-bathroom Set 4 tile swatches for the offline walkthrough."""

import base64
from pathlib import Path

model = Path(__file__).resolve().parents[1]
sources = {
    "focus": model / "common-bath-set4-focus-tile.png",
    "wall": model / "common-bath-set4-wall-tile.png",
    "floor": model / "common-bath-set4-floor-tile.png",
}
data = {
    name: "data:image/png;base64," + base64.b64encode(source.read_bytes()).decode("ascii")
    for name, source in sources.items()
}
import json

output = model / "common-bath-set4-data.js"
output.write_text(
    "/* Approved Set 4, Option 1: common-bathroom visual texture swatches. */\n"
    "window.JAIPUR_COMMON_SET4_TILE_DATA=" + json.dumps(data, separators=(",", ":")) + ";\n"
)
print(output)
