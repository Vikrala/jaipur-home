"""Draw a diagrammatic whole-house exploded wireframe for client review.

This is a 2D illustration of the supplied plans, not a second 3D model.
Room rectangles are schematic. The labelled source drawings govern geometry.
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont


OUT = Path(__file__).with_name("whole-house-wireframe.png")
S = 2
W, H = 2200, 3000
im = Image.new("RGB", (W * S, H * S), "#f7f7f4")
d = ImageDraw.Draw(im, "RGBA")

FONT = "/System/Library/Fonts/Avenir Next.ttc"


def font(size):
    return ImageFont.truetype(FONT, size * S)


def xy(x, y):
    return round(x * S), round(y * S)


def line(points, color, width=2, joint="curve"):
    d.line([xy(x, y) for x, y in points], fill=color, width=round(width * S), joint=joint)


def poly(points, fill, outline=None, width=2):
    pts = [xy(x, y) for x, y in points]
    d.polygon(pts, fill=fill)
    if outline:
        d.line(pts + [pts[0]], fill=outline, width=round(width * S), joint="curve")


def text(x, y, value, size=22, color="#233039", anchor=None, stroke=0):
    d.text(xy(x, y), value, font=font(size), fill=color, anchor=anchor,
           stroke_width=stroke * S, stroke_fill="#ffffff")


def dash(a, b, color="#b4c0c4", width=2, step=13):
    import math
    dx, dy = b[0]-a[0], b[1]-a[1]
    length = math.hypot(dx, dy)
    n = max(1, int(length / step))
    for i in range(0, n, 2):
        lo, hi = i / n, min(i + 1, n) / n
        line([(a[0]+dx*lo, a[1]+dy*lo), (a[0]+dx*hi, a[1]+dy*hi)], color, width)


# Plan coordinates: x is south to north across 27 ft; y is east/front to west/rear across 60 ft.
OX = 900


def p(x, y, base):
    return OX + x * 18 - y * 7, base + x * 7 - y * 8


def rect(x0, y0, x1, y1, base):
    return [p(x0, y0, base), p(x1, y0, base), p(x1, y1, base), p(x0, y1, base)]


def zone(name, box, base, fill, label_at=None, size=19):
    poly(rect(*box, base), fill, "#87949b", 1.6)
    cx = (box[0]+box[2])/2 if label_at is None else label_at[0]
    cy = (box[1]+box[3])/2 if label_at is None else label_at[1]
    tx, ty = p(cx, cy, base)
    for row, part in enumerate(name.split("\n")):
        text(tx, ty + row * 23 - (name.count("\n") * 12), part, size, "#253842", "mm", 1)


def plate(base, tag, subtitle, tint):
    # Thin slab edge and the plot boundary. The gap at the east end is the front open strip.
    corners = rect(0, 0, 27, 60, base)
    poly([(x, y+13) for x, y in corners], "#cfd6d7", "#7d8a90", 2)
    poly(corners, "#ffffff", "#72828a", 2.4)
    poly(rect(0, 0, 27, 10, base), "#f1f2ef", "#b8c1c2", 1.4)
    poly(rect(0, 10, 27, 60, base), tint, "#4b6570", 3)
    # Short cutaway risers mark a storey envelope without asserting facade openings.
    for x, y in [(0, 10), (27, 10), (27, 60), (0, 60)]:
        px, py = p(x, y, base)
        line([(px, py), (px, py-75)], "#9eacaf", 2)
    for a, b in [((0, 10), (27, 10)), ((27, 10), (27, 60)), ((27, 60), (0, 60)), ((0, 60), (0, 10))]:
        a0 = p(*a, base); b0 = p(*b, base)
        dash((a0[0], a0[1]-75), (b0[0], b0[1]-75), "#b4c0c4", 1.5)
    text(85, base-405, tag, 38, "#1c343e")
    text(87, base-350, subtitle, 22, "#596c74")


def panel(y, heading, lines_, accent):
    x0, x1 = 1490, 2110
    poly([(x0, y), (x1, y), (x1, y+410), (x0, y+410)], "#ffffff", "#d4dbdc", 1)
    poly([(x0, y), (x0+10, y), (x0+10, y+410), (x0, y+410)], accent)
    text(x0+34, y+25, heading, 30, "#21353f")
    yy = y+88
    for s in lines_:
        text(x0+35, yy, s, 22, "#43545c")
        yy += 43


text(90, 54, "JAIPUR HOME  /  WHOLE-HOUSE WIREFRAME", 43, "#1d3038")
text(92, 114, "Exploded spatial reading  •  east-facing 27 × 60 ft plot  •  room positions schematic", 25, "#596a72")
line([(90, 159), (2110, 159)], "#c4cdce", 2)

# Draw vertical continuity in the background, behind all three plates.
for x, y in [(23.5, 44), (23.5, 33)]:
    px, _ = p(x, y, 0)
    yy = [p(x, y, b)[1] for b in (780, 1610, 2440)]
    dash((px, min(yy)), (px, max(yy)), "#9db3b8", 2, 11)

# Terrace / roof level.
b = 780
plate(b, "03  TERRACE LEVEL", "Partial enclosed level + open roof", "#f9f4e6")
zone("OPEN\nTERRACE", (0, 10, 18, 43), b, "#fbf3de", (9, 27), 21)
zone("OPEN", (18, 10, 27, 25), b, "#fbf3de", size=18)
zone("STAIR", (18, 25, 27, 42), b, "#e0eaf0", size=20)
zone("LOBBY", (18, 42, 27, 47.5), b, "#e9eff1", size=17)
zone("HALL", (0, 43, 17, 55.5), b, "#dce9e6", size=22)
zone("HALL", (11, 55.5, 27, 60), b, "#dce9e6", size=18)
zone("OTS", (0, 55.5, 11, 60), b, "#edf1ef", size=16)
zone("WC", (17, 47.5, 22, 55.5), b, "#e7edf0", size=17)
zone("LIFT", (22, 47.5, 27, 55.5), b, "#d1e8e8", size=17)
text(*p(12, 4.5, b), "EAST / ROAD", 19, "#a76238", "mm")
panel(330, "Top + outside", ["Open terrace faces the road/east.", "Hall, WC and lift sit toward the rear.", "Stair continues through the north core.", "Parapet/rail and roof build-up remain", "site details, not modelled facts."], "#c69d5b")

# First floor.
b = 1610
plate(b, "02  FIRST FLOOR", "Latest revised OP-1 controls interiors", "#edf3f1")
zone("FRONT OPEN", (0, 0, 27, 10), b, "#f1f2ef", (13.5, 5), 17)
zone("KITCHEN", (0, 10, 15, 22.5), b, "#f3e4d6", size=21)
zone("BED 3", (15, 10, 27, 25.5), b, "#e6e9f2", size=21)
zone("STORE /\nWASH", (0, 22.5, 5.8, 32), b, "#e7edf0", size=15)
zone("BATH", (0, 32, 5.8, 41), b, "#e3edf0", size=17)
zone("LIVING", (5.8, 22.5, 18, 42), b, "#f0eee2", size=21)
zone("STAIR", (18, 25.5, 27, 42), b, "#e0eaf0", size=20)
zone("MASTER", (0, 41, 11, 55.5), b, "#e6e9f2", size=19)
zone("BED 2", (11, 47, 27, 60), b, "#e6e9f2", size=21)
zone("OTS", (0, 55.5, 11, 60), b, "#edf1ef", size=16)
zone("WC", (17, 42, 22, 47), b, "#e7edf0", size=16)
zone("LIFT", (22, 42, 27, 47), b, "#d1e8e8", size=16)
panel(1160, "First-floor arrangement", ["Bedroom 3 sits above front parking.", "Kitchen sits above ground kitchen.", "Rear bedrooms remain at the west end.", "Living, wet areas, stairs and lift", "align with the ground-floor plan."], "#78a59e")

# Ground floor.
b = 2440
plate(b, "01  GROUND FLOOR", "Plan-8 working layout + structure", "#eef1f4")
zone("FRONT", (0, 0, 27, 10), b, "#f1f2ef", (13.5, 5), 18)
zone("KITCHEN", (0, 10, 15, 22.5), b, "#f3e4d6", size=21)
zone("PARKING", (15, 10, 27, 30), b, "#e5eaf0", size=21)
zone("STORE /\nWASH", (0, 22.5, 5.8, 32), b, "#e7edf0", size=15)
zone("BATH", (0, 32, 5.8, 41), b, "#e3edf0", size=17)
zone("LIVING", (5.8, 22.5, 18, 42), b, "#f0eee2", size=21)
zone("STAIR", (18, 30, 27, 42), b, "#e0eaf0", size=20)
zone("MASTER", (0, 41, 11, 55.5), b, "#e6e9f2", size=19)
zone("BED", (11, 47, 27, 60), b, "#e6e9f2", size=21)
zone("OTS", (0, 55.5, 11, 60), b, "#edf1ef", size=16)
zone("WC", (17, 42, 22, 47), b, "#e7edf0", size=16)
zone("LIFT", (22, 42, 27, 47), b, "#d1e8e8", size=16)
panel(1990, "Ground-floor arrangement", ["Parking and entry face the east road.", "Living sits between front and rear rooms.", "Store, washing niche and baths group", "on the south side of the plan.", "Tank mark lies in parking footprint."], "#94a7b8")

# Orientation, datum and use note.
text(100, 2732, "SOUTH = left plot edge   •   NORTH = right plot edge", 21, "#687981")
text(100, 2785, "REAR / WEST", 23, "#596b73")
line([(250, 2799), (335, 2799)], "#596b73", 3)
line([(250, 2799), (262, 2791)], "#596b73", 3)
line([(250, 2799), (262, 2807)], "#596b73", 3)
text(540, 2785, "FRONT / EAST  -  ROAD", 23, "#9b5737")
text(1490, 2655, "Vertical spacing is exploded; not to scale.", 21, "#61717a")
text(1490, 2691, "Nominal levels: GF 0 / FF +3.43 m / terrace +6.78 m.", 21, "#61717a")
line([(90, 2850), (2110, 2850)], "#c4cdce", 2)
text(92, 2875, "REVIEW IMAGE ONLY   •   schematic room envelopes; no structural, waterproofing or facade approval", 21, "#596a72")

im.resize((W, H), Image.Resampling.LANCZOS).save(OUT, optimize=True)
print(OUT)
