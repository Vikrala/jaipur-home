"""Verify that applying master-bath Set 6 preserved other model geometry.

Usage: python3 check_common_bath_set4_preserved.py BEFORE.glb [AFTER.glb]
"""

import collections
import hashlib
import json
import struct
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[2]


def load(path):
    raw = Path(path).read_bytes()
    length = struct.unpack_from("<I", raw, 12)[0]
    return raw, json.loads(raw[20 : 20 + length]), raw[28 + length :]


def attribute(doc, binary, index):
    accessor = doc["accessors"][index]
    view = doc["bufferViews"][accessor["bufferView"]]
    n = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[accessor["type"]]
    byte_width = {5126: 4, 5125: 4, 5123: 2, 5121: 1}[accessor["componentType"]]
    offset = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
    size = accessor["count"] * n * byte_width
    return (accessor["type"], accessor["count"], hashlib.sha256(binary[offset : offset + size]).hexdigest())


def preserved(doc, binary):
    result = collections.Counter()
    for node in doc["nodes"]:
        name = node.get("name", "")
        if name in changed_names:
            continue
        payload = {k: node[k] for k in ("matrix", "translation", "rotation", "scale", "extensions") if k in node}
        if "mesh" in node:
            payload["primitives"] = []
            for primitive in doc["meshes"][node["mesh"]]["primitives"]:
                payload["primitives"].append(
                    {
                        "attributes": {k: attribute(doc, binary, v) for k, v in primitive["attributes"].items()},
                        "indices": attribute(doc, binary, primitive["indices"]) if "indices" in primitive else None,
                    }
                )
        result[(name, json.dumps(payload, sort_keys=True))] += 1
    return result


expected_removed = collections.Counter({
    "Master shower vertical green tile": 117,
    "Brushed brass": 19,
    "Ivory skirting and trim": 8,
    "Master WC-side pale stone wall": 2,
    "Master west pale stone wall": 1,
    "Master east pale stone wall": 1,
    "Master WC-side pale stone wall below W9": 1,
    "Master WC-side pale stone wall above W9": 1,
    "Master shower brass shelf": 1,
    "Master vanity discreet brass pull": 1,
    "Master vanity arched brass mirror rim": 1,
})
expected_added = collections.Counter({
    "Brushed stainless steel": 19,
    "Master Set 6 WC-side overall wall": 2,
    "Master Set 6 full focus wall behind shower and vanity": 1,
    "Master Set 6 east overall wall": 1,
    "Master Set 6 WC-side overall wall below W9": 1,
    "Master Set 6 WC-side overall wall above W9": 1,
    "Master shower silver shelf": 1,
    "Master vanity discreet silver pull": 1,
    "Master vanity arched silver mirror rim": 1,
})
changed_names=set(expected_removed)|set(expected_added)|{
    "Concealed cistern tile enclosure",
    "Washing niche east tiled wall",
    "Washing niche west tiled wall",
    "Washing niche back tiled wall",
}

before = load(sys.argv[1])
after = load(sys.argv[2] if len(sys.argv) > 2 else root / "model/jaipur-first-floor.glb")
old_names = collections.Counter(n.get("name", "") for n in before[1]["nodes"])
new_names = collections.Counter(n.get("name", "") for n in after[1]["nodes"])
removed = old_names - new_names
added = new_names - old_names
old_other = preserved(before[1], before[2])
new_other = preserved(after[1], after[2])
passed = removed == expected_removed and added == expected_added and old_other == new_other
result = {
    "date": "2026-12-13",
    "passed": passed,
    "old_nodes": len(before[1]["nodes"]),
    "new_nodes": len(after[1]["nodes"]),
    "old_meshes": len(before[1]["meshes"]),
    "new_meshes": len(after[1]["meshes"]),
    "removed_names": dict(removed),
    "added_names": dict(added),
    "expected_master_finish_changes": removed == expected_removed and added == expected_added,
    "preserved_other_node_geometry_and_transforms": old_other == new_other,
    "preserved_other_node_signatures": sum(old_other.values()),
    "mismatched_other_names": sorted({name for name, _ in (old_other - new_other)} | {name for name, _ in (new_other - old_other)})[:30],
    "mismatch_before_sample": [(name, payload[:260], count) for (name, payload), count in (old_other - new_other).most_common(2)],
    "mismatch_after_sample": [(name, payload[:260], count) for (name, payload), count in (new_other - old_other).most_common(2)],
    "method": "Compare named-node multisets and exact transform/raw mesh-attribute hashes outside the listed master-bath finish, fitting and old grout-overlay nodes. Materials are checked separately by browser audit.",
    "limit": "Tile colour and wet performance still require physical sample and site tests under RFI-004.",
}
out = root / "model/master-bath-set6-preservation-checks.json"
out.write_text(json.dumps(result, indent=2) + "\n")
print(json.dumps(result, indent=2))
sys.exit(0 if passed else 1)
