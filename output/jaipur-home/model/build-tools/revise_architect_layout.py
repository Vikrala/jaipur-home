# Run: python revise_architect_layout.py <architect-layout.pdf> <footprints.json> <plan-geometry.json> <out.pdf>
# Needs PyMuPDF 1.26 and shapely (used from a scratch virtualenv). footprints.json comes from extract_plan_footprints.cjs.
"""Update the architect's interior layout PDF to the maintained 3D model.
Keeps the architect's sheet, walls, columns, openings, door swings, lintel/sill tags, stair, lift,
room titles, outer dimensions and title block. Replaces furniture/joinery/fixtures with footprints
taken from the GLB (plan cut 1,200 mm; items wholly above the cut dashed)."""
import fitz, json, sys, re, math
from shapely.geometry import Polygon, box as sbox
from shapely.ops import unary_union

SRC, MESHES, PLAN, OUT = sys.argv[1:5]
K = 618.96 / 27; OX, OY = 267.12, 97.12
X = lambda x: OX + K * x; Y = lambda z: OY + K * z
fx = lambda px: (px - OX) / K; fz = lambda py: (py - OY) / K
CUT = 1.2 / 0.3048
GOLD = (0.72, 0.54, 0.0); DGOLD = (0.58, 0.29, 0.0); BLUE = (0.0, 0.25, 1.0); GREY = (0.5, 0.5, 0.5)
LABEL = (0.5, 0.5, 0.5); NEW = (0.85, 0.0, 0.43)

src = fitz.open(SRC); sp = src[0]
dr = sp.get_drawings()
plan = json.load(open(PLAN))
words = sp.get_text('dict')

# ---------- classify architect content ----------
def rc(c): return tuple(round(v, 2) for v in c) if c else None
bands = []
for w in plan['walls'] + plan['columns']:
    a, b, c, d = w['bounds']; bands.append((a - .12, b - .12, c + .12, d + .12))
def in_band(r):
    x0, z0, x1, z1 = fx(r.x0), fz(r.y0), fx(r.x1), fz(r.y1)
    return any(x0 >= a and z0 >= b and x1 <= c and z1 <= d for a, b, c, d in bands)
INNER = (0.70, 0.33, 26.30, 56.20)          # building incl. front open area, ft
def inside_bldg(r):
    x0, z0, x1, z1 = fx(r.x0), fz(r.y0), fx(r.x1), fz(r.y1)
    return x0 >= INNER[0] and z0 >= INNER[1] and x1 <= INNER[2] and z1 <= INNER[3]
KEEPZONES = [(19.63, 25.55, 26.30, 39.2, 'stair'), (21.2, 17.45, 26.30, 21.45, 'lift')]
def in_zone(r):
    cx, cz = fx((r.x0 + r.x1) / 2), fz((r.y0 + r.y1) / 2)
    return any(a <= cx <= c and b <= cz <= d for a, b, c, d, _ in KEEPZONES)
D1 = (6.6, 0.4, 11.65, 8.6)  # D1 changed to a sliding door in the model: drop its old swing
def in_d1(r):
    cx, cz = fx((r.x0 + r.x1) / 2), fz((r.y0 + r.y1) / 2)
    return D1[0] <= cx <= D1[2] and D1[1] <= cz <= D1[3]

spans = []
for b in words['blocks']:
    for l in b.get('lines', []):
        for s in l['spans']:
            if s['text'].strip(): spans.append(dict(s, dir=l['dir']))
tagboxes = [fitz.Rect(s['bbox']) for s in spans if re.match(r'(LNTL|SILL)', s['text'].strip())]

keep, drop = [], []
MAG = {(1.0, 0.0, 1.0)}
WALLCOL = {(0.0, 0.0, 0.0), (0.0, 0.25, 1.0), (0.0, 0.5, 1.0), (0.0, 0.43, 0.87), (0.0, 0.87, 0.43), (0.0, 0.65, 0.87), (0.0, 0.0, 1.0)}
def seg_in_band(it):
    pts = [q for q in it[1:] if isinstance(q, fitz.Point)] or ([it[1].tl, it[1].br] if it[0] == 're' else [])
    if it[0] == 'qu': pts = [it[1].ul, it[1].lr]
    if not pts: return False
    r = fitz.Rect(min(p.x for p in pts), min(p.y for p in pts), max(p.x for p in pts), max(p.y for p in pts))
    x0, z0, x1, z1 = fx(r.x0), fz(r.y0), fx(r.x1), fz(r.y1)
    return any(x0 >= a + .07 and z0 >= b + .07 and x1 <= c - .07 and z1 <= d - .07 for a, b, c, d in bands)
for d in dr:
    r = d['rect']; col, fill = rc(d.get('color')), rc(d.get('fill'))
    k = True
    if inside_bldg(r) and not in_zone(r):
        k = False
        if col in MAG or fill in MAG: k = False
        elif col == (0.73, 0.73, 0.73) or col == (0.5, 0.5, 0.5): k = True          # tile grid / wall hatch
        elif col == (0.46, 0.46, 0.46) or fill == (0.46, 0.46, 0.46): k = True     # sunken wet-area outline / traps
        elif col == (0.0, 0.87, 0.87): k = True                                     # shaft void cross
        elif col in ((0.72, 0.36, 0.36), (1.0, 0.0, 0.0)) or fill == (1.0, 0.0, 0.0): k = not in_d1(r)   # doors
        elif fill == (0.0, 0.25, 1.0) or fill == (0.0, 0.5, 1.0): k = in_band(r)  # columns
        elif in_band(r) and (col in WALLCOL or fill in (None, (0.0, 0.0, 0.0))): k = True
        elif col == (0.0, 0.0, 0.0) and any(t.intersects(r) and r.width < 60 and r.height < 60 for t in tagboxes): k = True
        elif col in WALLCOL and fill is None:
            items = [it for it in d['items'] if seg_in_band(it)]
            if items:
                d2 = dict(d); d2['items'] = items; d2['closePath'] = False; keep.append(d2); drop.append(d); continue
    (keep if k else drop).append(d)
keep_ids = {id(d) for d in keep}
arch_inside = [d for d in keep if inside_bldg(d['rect'])]

# text to delete: inside building, not room titles / lintel tags / stair / service notes
KEEP_TXT = re.compile(r"^(LNTL|SILL|UP$|S T A IR|LOBBY|LIFT|KITCHEN|BED ROOM|M\.BED|TOILET|STORE$|LIVING|\d+'-|\d+$|6\" CHIMNI|AT 8|12\"X12\"|AT BEAM)")
del_spans = []
TITLE_MOVE = {'M.BED ROOM': ("11'-0\" X 15'-3\"", (5.6, 18.35)), 'TOILET@17': ("4'-6\" X 8'-9\"", (17.1, 14.75)),
              'STORE': ('', (4.75, 35.85)),
              'TOILET@4': ("5'-7½\" X 9'-0\"", (4.45, 24.9))}
def title_key(s):
    t = s['text'].strip(); cx = fx((s['bbox'][0] + s['bbox'][2]) / 2)
    if t == 'TOILET': return 'TOILET@17' if cx > 10 else 'TOILET@4'
    return t
for s in spans:
    r = fitz.Rect(s['bbox'])
    x0_, z0_, x1_, z1_ = fx(r.x0), fz(r.y0), fx(r.x1), fz(r.y1)
    if not (x0_ >= .7 and z0_ >= -.6 and x1_ <= 26.3 and z1_ <= 56.2) or in_zone(r): continue
    t = s['text'].strip(); blue_title = s['color'] == 0x006edd and s['size'] > 10
    if re.match(r'(LNTL|SILL)', t) or re.match(r'(6" CHIMNI|AT 8|12"X12"|AT BEAM)', t): continue
    moving = title_key(s) in TITLE_MOVE or any(t == v and abs(fx((s['bbox'][0]+s['bbox'][2])/2) - ((7 if k=='M.BED ROOM' else 17.5 if k=='TOILET@17' else 3.6 if k=='STORE' else 4))) < 3 for k, (v, _) in TITLE_MOVE.items())
    if blue_title and not moving: continue
    del_spans.append(s)

# ---------- model footprints ----------
M = json.load(open(MESHES))
SKIPMESH = re.compile(r'tile|faceplate|Electrical|LED|light|pottery|foliage|soil|canister|container|lid$|label|pull|handle|hinge|knob|grille|switch|rocker|USB|socket|Brushed brass|mixer|faucet|flush plate|towel|shelf$|sample shoe|vane|groove|flap|outlet', re.I)
SKIPMESH = re.compile(SKIPMESH.pattern.replace('|shelf$', '|soap shelf|brass shelf'), re.I)
# (branch regex, layer, label, mode)   layer: J joinery, B bed, S sofa, F fixture/appliance, L loose, R rug, W wall-panel
SPEC = [
 (r'^Master bed 6 ft', 'B', 'BED 6\'0"X6\'6"', 'parts'),
 (r'^Bedroom 2 bed 6 ft', 'B', 'BED 6\'0"X6\'6"', 'parts'),
 (r'^Bedroom 3 bed 5 ft 6 in', 'B', 'BED 5\'6"X6\'3"', 'parts'),
 (r'^Bedside drawer$', 'J', 'BS', 'union'),
 (r'^Master hidden locker', 'J', None, 'dash'),
 (r'^Master shaft-side corner wardrobe', 'J', 'WARDROBE (HINGED)', 'union'),
 (r'^Master wardrobes 2–3', 'J', 'SLIDING WARDROBE', 'union'),
 (r'^Master dressing', 'J', 'DRESSING', 'union'),
 (r'^Rear shaft kota shelf', 'J', 'KOTA SHELF', 'union'),
 (r'^Master vanity$', 'F', 'VANITY', 'union'),
 (r'^Master vanity ceramic sink', 'F', None, 'union'),
 (r'^Master shower$', 'F', 'OPEN SHOWER', 'union'),
 (r'^Master WC$', 'F', 'WC', 'union'),
 (r'^Master bathroom 25 L vertical geyser', 'F', None, 'over'),
 (r'^Master washing-machine raised support', 'J', None, 'union'),
 (r'^Washing machine niche$', 'F', 'W.M.', 'union'),
 (r'^unnamed#475$', 'J', None, 'over'),
 (r'^Bedroom 2 two-bay sliding wardrobe', 'J', 'SLIDING WARDROBE', 'union'),
 (r'^Bedroom 2 bedside open shelf', 'J', 'OPEN SHELF', 'union'),
 (r'^Bedroom 2 floating bedside table', 'J', 'BS', 'union'),
 (r'^Bedroom 2 tall bedside mirror', 'J', None, 'union'),
 (r'^Bedroom 2 study unit', 'J', 'STUDY UNIT', 'union'),
 (r'^Bedroom 3 north corner wardrobe', 'J', 'WARDROBE', 'union'),
 (r'^Bedroom 3 south corner wardrobe', 'J', 'WARDROBE', 'union'),
 (r'^Bedroom 3 bridge loft', 'J', None, 'over'),
 (r'^Bedroom 3 folding iron table', 'J', 'FOLDING IRON TABLE', 'union'),
 (r'^Common vanity$', 'F', 'VANITY', 'union'),
 (r'^Common vanity ceramic sink', 'F', None, 'union'),
 (r'^Common WC$', 'F', 'WC', 'union'),
 (r'^Common shower$', 'F', 'SHOWER', 'screen'),
 (r'^Lobby shoe rack', 'J', 'SHOE RACK', 'union'),
 (r'^Living continuous L sofa', 'S', None, 'parts'),
 (r'^Living continuous corner back connector', 'S', None, 'parts'),
 (r'^Walnut sofa (service band|top plank)', 'J', None, 'union'),
 (r'^Living low-pile washable rug', 'R', None, 'union'),
 (r'^Living rounded walnut tray top', 'L', 'CENTRE TABLE', 'union'),
 (r'^Living olive storage stool', 'L', None, 'union'),
 (r'^Living TV floating console', 'J', 'TV CONSOLE', 'union'),
 (r'^Living TV ceiling-height', 'W', None, 'union'),
 (r'^Living 75 inch TV', 'J', None, 'over'),
 (r'^Final retractable-door pooja unit', 'J', 'POOJA UNIT', 'union'),
 (r'^Living-kitchen walnut counter and canopy', 'J', 'COUNTER', 'union'),
 (r'^(Window wall|RO wall|Double sink two-door|Corner access front|Continuous window-wall granite|RO-wall granite)', 'K', None, 'union'),
 (r'^Equal-width double bowl sink', 'F', 'SINK', 'parts'),
 (r'^Four burner modular hob', 'F', 'HOB', 'union'),
 (r'^Kitchen refrigerator', 'F', 'FRIDGE', 'union'),
 (r'^Kitchen marble partition and matka shelf', 'J', 'MATKA', 'union'),
 (r'^(Sink-width concealed|Hidden RO|RO wall walnut-bay upper|RO corner upper|Window corner upper|Concealed chimney|Between-window upper|Fridge upper storage|Fridge ceiling loft|RO loft|Rack loft|Cookware loft|Single chimney loft|Right-window-pane|Other window-pane|Between-window lofts|W8 ceiling lofts)', 'J', None, 'over'),
 (r'^Store shelves at architect alcove', 'J', 'SHELVES ABOVE', 'union'),
 (r'^unnamed#51[45]$', 'L', None, 'union'),
 (r'^Charcoal powder coat$', 'L', None, 'frontonly'),
 (r'^(Master AC|Bedroom 3 AC|Living AC|Bedroom 2 AC)', 'A', 'AC', 'over'),
]
groups = {}
for m in M:
    for i, (rx, layer, label, mode) in enumerate(SPEC):
        if re.search(rx, m['branch']):
            if mode == 'frontonly' and min(p[1] for p in m['hull']) < 50: break
            if SKIPMESH.search(m['mesh'] or '') and mode not in ('screen',): break
            if len(m['hull']) < 3: break
            key = (i, m['bi'] if layer not in ('K',) else 0)
            groups.setdefault(key, []).append(m); break

def poly(h):
    p = Polygon(h)
    return p if p.is_valid else p.buffer(0)

shapes = []   # (layer, kind, geometry, style)
labels = []
for (i, bi), ms in groups.items():
    rx, layer, label, mode = SPEC[i]
    low = [m for m in ms if m['y0'] < CUT - .01]
    high = [m for m in ms if m['y0'] >= CUT - .01]
    if mode == 'over': low, high = [], ms
    if mode == 'screen':
        low = [m for m in ms if re.search('screen|drain|Floor', m['mesh'] or '', re.I)]; high = []
    solid = unary_union([poly(m['hull']) for m in low]).buffer(0) if low else None
    if solid is not None and solid.area < 1e-4: solid = None
    if mode == 'parts':
        for m in low:
            shapes.append((layer, 'part', poly(m['hull']), m['mesh']))
    elif solid is not None:
        shapes.append((layer, 'dash' if mode == 'dash' else 'solid', solid.simplify(.01), None))
    if high:
        over = unary_union([poly(m['hull']) for m in high]).buffer(0)
        if solid is not None: over = over.difference(solid.buffer(.02))
        if over.area > .02: shapes.append((layer, 'over', over.simplify(.01), None))
    foot = solid if solid is not None else (unary_union([poly(m['hull']) for m in ms]) if ms else None)
    if mode == 'parts' and low: foot = unary_union([poly(m['hull']) for m in low])
    if label and foot is not None and not foot.is_empty:
        labels.append((label, foot, layer))

# ---------- build output ----------
doc = fitz.open(SRC); pg = doc[0]
env = fitz.Rect(X(INNER[0]) - 1, Y(INNER[1]) - 1, X(INNER[2]) + 1, Y(INNER[3]) + 1)
pg.add_redact_annot(env, fill=False)
pg.apply_redactions(images=fitz.PDF_REDACT_IMAGE_NONE, graphics=fitz.PDF_REDACT_LINE_ART_REMOVE_IF_COVERED, text=fitz.PDF_REDACT_TEXT_NONE)
for s in del_spans:
    r = fitz.Rect(s['bbox']); cy = (r.y0 + r.y1) / 2; cx = (r.x0 + r.x1) / 2
    if abs(s['dir'][0]) > .5: r = fitz.Rect(r.x0 + .3, cy - s['size'] * .25, r.x1 - .3, cy + s['size'] * .25)
    else: r = fitz.Rect(cx - s['size'] * .25, r.y0 + .3, cx + s['size'] * .25, r.y1 - .3)
    pg.add_redact_annot(r, fill=False)
pg.apply_redactions(images=fitz.PDF_REDACT_IMAGE_NONE, graphics=fitz.PDF_REDACT_LINE_ART_NONE, text=fitz.PDF_REDACT_TEXT_REMOVE)

def draw_paths(sh, paths):
    for p in paths:
        for it in p['items']:
            if it[0] == 'l': sh.draw_line(it[1], it[2])
            elif it[0] == 're': sh.draw_rect(it[1])
            elif it[0] == 'qu': sh.draw_quad(it[1])
            elif it[0] == 'c': sh.draw_bezier(it[1], it[2], it[3], it[4])
        sh.finish(color=p.get('color'), fill=p.get('fill'), width=p.get('width') or 0, dashes=p.get('dashes') or None,
                  closePath=p.get('closePath', False), even_odd=p.get('even_odd', False),
                  fill_opacity=p.get('fill_opacity') or 1, stroke_opacity=p.get('stroke_opacity') or 1,
                  lineCap=max(p.get('lineCap') or (0,)) if isinstance(p.get('lineCap'), tuple) else (p.get('lineCap') or 0),
                  lineJoin=p.get('lineJoin') or 0)

def rings(g):
    gs = getattr(g, 'geoms', [g])
    for q in gs:
        if q.is_empty or not hasattr(q, 'exterior'): continue
        yield list(q.exterior.coords)
        for h in q.interiors: yield list(h.coords)

def draw_geom(sh, g, color, width, fill=None, dashes=None, fop=1):
    for ring in rings(g):
        pts = [fitz.Point(X(x), Y(z)) for x, z in ring]
        if len(pts) < 3: continue
        sh.draw_polyline(pts)
        sh.finish(color=color, fill=fill, width=width, dashes=dashes, closePath=True, fill_opacity=fop)

# layer 3 (top of the prepended stack): kept architect paths inside the building
sh = pg.new_shape(); draw_paths(sh, arch_inside); sh.commit(overlay=False)
# layer 2: new furniture
sh = pg.new_shape()
STY = {'J': (GOLD, .55, None), 'K': (GOLD, .6, (0.96, 0.93, 0.85)), 'F': (BLUE, .5, None), 'L': (GOLD, .5, None),
       'W': (DGOLD, .5, (0.93, 0.87, 0.78)), 'A': (GREY, .45, None), 'R': (GREY, .35, None)}
order = {'R': 0, 'K': 1, 'W': 1, 'J': 2, 'S': 2, 'B': 2, 'L': 3, 'F': 4, 'A': 5}
for layer, kind, g, nm in sorted(shapes, key=lambda s: order.get(s[0], 2)):
    if kind == 'over':
        draw_geom(sh, g, GREY if layer == 'A' else GOLD, .4, dashes='[3 2] 0'); continue
    if layer == 'B':
        n = (nm or '').lower()
        if 'pillow' in n: draw_geom(sh, g, BLUE, .45, fill=(0.80, 0.90, 0.97))
        elif 'duvet' in n: draw_geom(sh, g, (0.87, 0.43, 0.87), .35, fill=(0.98, 0.86, 0.93))
        elif 'throw' in n: draw_geom(sh, g, (0.72, 0.36, 0.36), .35, fill=(0.95, 0.80, 0.75))
        elif 'charcoal' in n: continue
        else: draw_geom(sh, g, GOLD, .55)
        continue
    if layer == 'S':
        n = (nm or '').lower()
        draw_geom(sh, g, (0.72, 0.36, 0.36), .5, fill=(0.88, 0.66, 0.63) if 'base' in n or 'connector' in n else (0.84, 0.58, 0.55))
        continue
    if layer == 'R': draw_geom(sh, g, GREY, .35, dashes='[1 2] 0'); continue
    c, w, f = STY.get(layer, (GOLD, .5, None))
    draw_geom(sh, g, c, w, fill=f, dashes='[2 1.5] 0' if kind == 'dash' else None)
sh.commit(overlay=False)

# sliding door symbol for D1 (model: twin sliding panels on the rear wall)
d1 = next(w for w in plan['walls'] if w['name'] == 'Master rear')
op = next(o for o in d1['openings'] if o['id'] == 'D1')
z0, z1 = d1['bounds'][1], d1['bounds'][3]; xa, xb = op['start'], op['end']; zm = (z0 + z1) / 2
sh = pg.new_shape()
L = (xb - xa) / 2 + .15
sh.draw_rect(fitz.Rect(X(xa), Y(zm - .09), X(xa + L), Y(zm - .02))); sh.finish(color=(0.72, 0.36, 0.36), fill=(1, 1, 1), width=.5)
sh.draw_rect(fitz.Rect(X(xb - L), Y(zm + .02), X(xb), Y(zm + .09))); sh.finish(color=(0.72, 0.36, 0.36), fill=(1, 1, 1), width=.5)
sh.commit()

# ---------- labels ----------
FONT = 'tiit'
def put(text, cx, cy, size, rot=0, color=LABEL):
    w = fitz.get_text_length(text, fontname=FONT, fontsize=size)
    if rot == 0: pg.insert_text((cx - w / 2, cy + size * .35), text, fontname=FONT, fontsize=size, color=color)
    else: pg.insert_text((cx + size * .35, cy + w / 2), text, fontname=FONT, fontsize=size, color=color, rotate=90)
def ftin(v):
    inch = round(v * 12 * 2) / 2; f = int(inch // 12); i = inch - f * 12
    s = ('%d' % i) if i == int(i) else ('%d½' % int(i)) if int(i) else '½'
    return ("%s\"" % s) if f == 0 else "%d'-%s\"" % (f, s)
LABEL_AT = {'SHOWER': (17.0, 13.75), 'DRESSING': (10.55, 7.6), 'VANITY': (1.75, 22.3)}
for text, foot, layer in labels:
    x0, z0, x1, z1 = foot.bounds; w, d = x1 - x0, z1 - z0
    pt = foot.representative_point() if foot.geom_type != 'Polygon' or not foot.contains(foot.centroid) else foot.centroid
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    if not foot.buffer(.01).contains(Polygon([(cx - .01, cz - .01), (cx + .01, cz - .01), (cx + .01, cz + .01)])): cx, cz = pt.x, pt.y
    if text in LABEL_AT: cx, cz = LABEL_AT[text]
    rot = 90 if d > w * 1.25 and text not in ('CENTRE TABLE',) else 0
    size = 6.5 if text in ('BS', 'AC', 'WC', 'HOB', 'SINK', 'MATKA', 'W.M.', 'GEYSER') else 7.5
    if text == 'BS': text = 'B.S.'
    if layer == 'B':
        nm, dims = text.split(' ', 1)
        put('BED', X(cx), Y(cz) - 5, 8.5); put(dims, X(cx), Y(cz) + 5, 7.5); continue
    if text in ('SLIDING WARDROBE', 'WARDROBE', 'WARDROBE (HINGED)', 'COUNTER', 'TV CONSOLE', 'SHOE RACK', 'STUDY UNIT', 'POOJA UNIT', 'FOLDING IRON TABLE', 'OPEN SHELF', 'SHELVES ABOVE', 'DRESSING'):
        dim = ftin(max(w, d)) + ' X ' + ftin(min(w, d))
        if text == 'FOLDING IRON TABLE': dim = ftin(max(w, d))
        L = max(fitz.get_text_length(text, fontname=FONT, fontsize=size), fitz.get_text_length(dim, fontname=FONT, fontsize=6))
        if rot: put(text, X(cx) - 4, Y(cz), size, 90); put(dim, X(cx) + 4.5, Y(cz), 6, 90)
        else: put(text, X(cx), Y(cz) - 4, size); put(dim, X(cx), Y(cz) + 4.5, 6)
        continue
    put(text, X(cx), Y(cz), size, rot)


# ---------- key furniture dimension chains (model values, ft) ----------
# (axis, fixed, points): 'x' = horizontal chain at plan z=fixed; 'z' = vertical chain at plan x=fixed
CHAINS = [
 ('z', 8.35, [5.0025, 10.665, 16.745, 20.2575]),            # master: bed position
 ('x', 12.0, [0.75, 7.529, 9.745]),                         # master: bed, passage to sliding wardrobe
 ('x', 7.3, [2.737, 9.416]),                                # master: corner wardrobe to dressing
 ('x', 7.45, [12.1275, 16.35, 22.43, 23.962]),              # bedroom 2: bed position, passage to wardrobe
 ('z', 20.8, [0.375, 7.157, 11.015]),                       # bedroom 2: bed, clear to study
 ('x', 53.6, [15.75, 22.284, 24.198]),                      # bedroom 3: bed, passage to wardrobe
 ('z', 22.9, [39.5025, 44.276, 49.856, 55.005]),           # bedroom 3: bed position
 ('x', 32.2, [6.75, 9.81, 12.816, 14.983, 17.889]),         # living: sofa, table, TV console
 ('z', 16.4, [21.0075, 24.07, 27.55, 30.55, 37.849]),       # living: sofa return, table, pooja
 ('z', 3.5, [37.005, 39.37, 40.895, 44.195, 49.2525]),      # kitchen RO wall: fridge, matka, sink, corner
 ('x', 44.7, [0.75, 3.127, 15.375]),                        # kitchen: platform depth, clear width
 ('z', 8.0, [38.16, 46.875, 49.2525]),                      # kitchen: counter to platform, platform depth
 ('z', 3.15, [21.0075, 22.843, 26.82, 29.4, 30.0075]),      # master toilet: vanity, shower, WC
]
MAGENTA = (1, 0, 1); DTXT = (0x76 / 255,) * 3
sh = pg.new_shape(); dtexts = []
for axis, f, pts in CHAINS:
    if axis == 'x':
        sh.draw_line((X(pts[0]), Y(f)), (X(pts[-1]), Y(f)))
        for p in pts: sh.draw_line((X(p) - 2.2, Y(f) + 2.2), (X(p) + 2.2, Y(f) - 2.2))
    else:
        sh.draw_line((X(f), Y(pts[0])), (X(f), Y(pts[-1])))
        for p in pts: sh.draw_line((X(f) - 2.2, Y(p) + 2.2), (X(f) + 2.2, Y(p) - 2.2))
    for a, b in zip(pts, pts[1:]):
        if b - a < .3: continue
        dtexts.append((axis, f, (a + b) / 2, ftin(b - a)))
sh.finish(color=MAGENTA, width=.45); sh.commit()
for axis, f, m, t in dtexts:
    sz = 6.8; w = fitz.get_text_length(t, fontname='tiro', fontsize=sz)
    if axis == 'x':
        x0, y0 = X(m) - w / 2, Y(f) - 1.6
        bg = fitz.Rect(x0 - .8, y0 - sz * .78, x0 + w + .8, y0 + .9)
        sh = pg.new_shape(); sh.draw_rect(bg); sh.finish(color=None, fill=(1, 1, 1), fill_opacity=.85); sh.commit()
        pg.insert_text((x0, y0), t, fontname='tiro', fontsize=sz, color=DTXT)
    else:
        x0, y0 = X(f) - 1.6, Y(m) + w / 2
        bg = fitz.Rect(x0 - sz * .78, y0 - w - .8, x0 + .9, y0 + .8)
        sh = pg.new_shape(); sh.draw_rect(bg); sh.finish(color=None, fill=(1, 1, 1), fill_opacity=.85); sh.commit()
        pg.insert_text((x0, y0), t, fontname='tiro', fontsize=sz, color=DTXT, rotate=90)

# ---------- revision note + legend (free strip right of the 60' dimension) ----------
BX = fitz.Rect(942, 100, 1112, 0)
lines = [
 ('h', 'CLIENT REVISION R1  |  30-11-2026'),
 ('p', 'Furniture, joinery, sanitary fixtures and appliances redrawn from the client 3D concept model (state D-050).'),
 ('p', "Walls, columns, openings, lintel/sill levels, door swings, stair, lift, room sizes and title block are the architect's DWG 1 dated 14-10-2026, unchanged except D1."),
 ('h', 'CHANGES FROM OP-1'),
 ('p', 'M.BED: bed on W wall with 450 mm bedsides (locker inside NW bedside); hinged corner wardrobe by shaft; sliding wardrobes on E wall; curved mirror dressing near D1; D1 now twin sliding door; S-W wardrobe and TV unit omitted.'),
 ('p', 'BED-2: bed shifted 1\'-9" towards wardrobe; 2-bay sliding wardrobe on E wall; open shelf + upper cabinet in N-E corner; floating bedside; study unit on S wall.'),
 ('p', 'BED-3: N and S corner wardrobes; folding iron table with bridge loft over; 350 mm bedsides clear of D8/D9.'),
 ('p', 'LIVING: continuous L-sofa with walnut service plank; rounded centre table with 4 storage stools; rug; floating TV console on stone/fluted wall; retractable-door pooja unit; counter + stool flush with kitchen wall end. Ply partition omitted.'),
 ('p', 'KITCHEN: L platform on RO wall and window wall - double sink, 4-burner hob, fridge by store, marble partition + matka shelf; uppers and lofts dashed. Dining table, chairs and hand-wash basin omitted.'),
 ('p', 'STORE: shelves full width 1,714 mm.'),
 ('p', 'TOILETS: master - floating vanity, open shower, WC with concealed cistern, washing machine on raised platform with cupboard over; common - vanity, WC, shower with screen.'),
 ('h', 'LEGEND'),
 ('p', 'Magenta chains: key furniture dimensions from the model, wall face to item face; architect furniture dimensions removed.'),
 ('p', 'Solid line: item below 1,200 mm plan cut.   Dashed: overhead (lofts, upper cabinets, AC, geyser).   B.S. = bedside.'),
 ('h', 'NOTE'),
 ('p', 'Concept coordination drawing - NOT FOR CONSTRUCTION. Furniture sizes and dimensions are model values; verify all dimensions on site. Joinery, plumbing and electrical points to be confirmed and re-issued by the architect / interior designer.'),
]
y = BX.y0
for kind, text in lines:
    if kind == 'h':
        y += 6
        pg.insert_text((BX.x0, y + 7), text, fontname='hebo', fontsize=7, color=(0.85, 0, 0.43) if y < 110 else (0, 0, 0)); y += 11
    else:
        r = fitz.Rect(BX.x0, y, BX.x1, y + 400)
        rest = pg.insert_textbox(r, text, fontname='helv', fontsize=6.2, color=(0.15, 0.15, 0.15), lineheight=1.25)
        y += 400 - rest + 3
frame = fitz.Rect(BX.x0 - 5, BX.y0 - 4, BX.x1 + 4, y + 4)
sh = pg.new_shape(); sh.draw_rect(frame); sh.finish(color=(0.85, 0, 0.43), width=.6); sh.commit()

for k, (sub, (x, z)) in TITLE_MOVE.items():
    name = k.split('@')[0]
    for text, dz, sz in ((name, 0, 11.3), (sub, .56, 11.3)):
        if not text: continue
        w = fitz.get_text_length(text, fontname=FONT, fontsize=sz)
        xx = x + (.25 if (k == 'TOILET@17' and dz) else 0)
        pg.insert_text((X(xx) - w / 2, Y(z + dz) + sz * .35), text, fontname=FONT, fontsize=sz, color=(0, 0x6e / 255, 0xdd / 255))
json.dump(dict(kept=len(keep), dropped=len(drop), text_deleted=[s['text'] for s in del_spans],
               shapes=len(shapes), labels=[l[0] for l in labels]), open(OUT + '.log.json', 'w'), indent=1)
doc.save(OUT, garbage=3, deflate=True)
print('kept', len(keep), 'dropped', len(drop), 'texts deleted', len(del_spans), 'shapes', len(shapes), 'labels', len(labels))
