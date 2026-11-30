# Run: python interior_elevations.py <elevation-meshes.json> <architect-layout-client-R1.pdf> <out.pdf>
# Needs PyMuPDF 1.26 and shapely. elevation-meshes.json comes from extract_plan_footprints.cjs.
"""Interior elevations of the first floor, projected from the maintained GLB (vector, 1:50 on A3).
Shows floor, false ceiling and slab soffit levels; vertical chains for every item rising above 7'-6"
(floor -> loft deck -> top -> false ceiling) so clearances to the ceiling read directly."""
import fitz, json, sys, re
from shapely.geometry import Polygon
MESHES, R1PDF, OUT = sys.argv[1:4]
M = json.load(open(MESHES))
PT_FT = 304.8 / 50 / 25.4 * 72          # 1:50 -> 17.28 pt per ft
SLAB = 10.0
MAG = (1, 0, 1); DTXT = (0.46, 0.46, 0.46); GOLD = (0.72, 0.54, 0.0); BLUE = (0.0, 0.25, 1.0)
TBLUE = (0, 0x6e / 255, 0xdd / 255)

EXCL_BRANCH = re.compile(r'slab|false ceiling|flooring|perimeter|separation|^Master rear$|^Master south$|^Bedroom 2 entry$|^Bedroom 2 south$|^Common toilet|^Lift (rear|entry)$|^Living and lobby|^Stair south$|^Bedroom 3 (north|south|entry wall|west / terrace)$|^Kitchen front$|Washing niche|Store brick|Column|tile|pale stone wall|high window$|skirting|downlight|LED|light|ceiling fan|ceiling fixtures|fan$|ventilation shaft|Front edge|Floor slab|Lift lobby stairs|\bcove\b|rope', re.I)
EXCL_MESH = re.compile(r'foliage|soil|pottery|canister|container|lid$|label|sample shoe|LED|light$|backlight|wash$|faceplate|rocker|USB|socket', re.I)

def ftin(v, q=2):
    inch = round(v * 12 * q) / q; f = int(inch // 12); i = inch - f * 12
    whole = int(i); frac = i - whole
    fr = {0: '', .5: '½', .25: '¼', .75: '¾', .125: '⅛', .375: '⅜', .625: '⅝', .875: '⅞'}.get(round(frac, 3), '')
    s = (str(whole) if whole or not fr else '') + fr
    return ("%s\"" % (s or '0')) if f == 0 else "%d'-%s\"" % (f, s or '0')
def mm(v): return '%d' % round(v * 304.8)

# ---------- elevation definitions ----------
# key, letter, title, axis of wall plane ('x' = plane x=c, 'z' = plane z=c), c, facing (+1/-1 toward wall),
# (lo, hi) along wall, depth band (ft), false-ceiling level (ft)
ROOMS = [
 ('MASTER BEDROOM', 'master', (0.0, 3.6, 12.6, 21.4), [
   ('A', 'REAR WALL - CORNER WARDROBE, DRESSING, D1', 'z', 5.0025, -1, (0.75, 11.7525), 4.0, 9.78),
   ('B', 'SLIDING WARDROBE WALL', 'x', 11.7525, 1, (5.0025, 20.2575), 2.6, 9.78),
   ('C', 'BED WALL', 'x', 0.75, -1, (5.0025, 20.2575), 2.6, 9.78),
   ('D', 'DOOR WALL - D3, AC', 'z', 20.2575, 1, (0.75, 11.7525), 2.2, 9.78)]),
 ('BEDROOM 2', 'bed2', (11.4, 0.0, 26.6, 17.4), [
   ('A', 'BED WALL', 'z', 0.375, -1, (12.1275, 26.25), 2.6, 9.58),
   ('B', 'SLIDING WARDROBE WALL', 'x', 26.25, 1, (0.375, 12.63), 2.6, 9.58),
   ('C', 'STUDY WALL - W3, AC', 'z', 12.63, 1, (12.1275, 26.25), 2.2, 9.58),
   ('D', 'WALL TO MASTER - W2', 'x', 12.1275, -1, (0.375, 12.63), 2.0, 9.58)]),
 ('BEDROOM 3', 'bed3', (14.6, 38.8, 26.6, 56.0), [
   ('A', 'WARDROBE / IRON TABLE WALL', 'x', 26.25, 1, (39.5025, 55.005), 2.6, 9.78),
   ('B', 'BED WALL - D8, D9', 'x', 15.75, -1, (39.5025, 55.005), 2.6, 9.78),
   ('C', 'WALL TO STAIR - AC', 'z', 39.5025, -1, (15.75, 26.25), 2.2, 9.78),
   ('D', 'WINDOW WALL - W6', 'z', 55.005, 1, (15.75, 26.25), 2.2, 9.78)]),
 ('LIVING', 'living', (6.2, 20.4, 19.9, 39.7), [
   ('A', 'TV WALL - D6, W5', 'x', 19.2525, 1, (21.0075, 38.0025), 2.6, 9.62),
   ('B', 'SOFA WALL', 'x', 6.75, -1, (21.0075, 38.16), 3.3, 9.62),
   ('C', 'SOFA RETURN WALL - AC', 'z', 21.0075, -1, (6.75, 15.63), 3.4, 9.62),
   ('D', 'POOJA UNIT AND COUNTER (LOOKING TOWARDS KITCHEN)', 'z', 39.1275, 1, (6.75, 19.2525), 4.2, 9.62)]),
 ('KITCHEN / DINING', 'kitchen', (0.2, 34.0, 15.9, 50.4), [
   ('A', 'RO WALL - FRIDGE, MATKA, SINK', 'x', 0.75, -1, (37.005, 49.2525), 3.3, 9.62),
   ('B', 'WINDOW WALL - HOB, W7, W8', 'z', 49.2525, 1, (0.75, 15.375), 3.3, 9.62),
   ('C', 'COUNTER AND STORE SIDE', 'z', 37.005, -1, (0.75, 15.375), 1.3, 9.62)]),
 ('STORE, BATHROOMS AND LOBBY', 'wet', (0.2, 12.4, 26.6, 37.4), [
   ('A', 'STORE - SHELVES', 'z', 34.2525, -1, (0.75, 6.375), 2.5, 9.82),
   ('B', 'MASTER BATH - VANITY, SHOWER, WC', 'x', 0.75, -1, (21.0075, 30.0075), 2.4, 9.82),
   ('C', 'MASTER BATH - WASHING MACHINE NICHE', 'z', 33.8775, 1, (3.75, 6.375), 2.6, 9.82),
   ('D', 'COMMON BATH - VANITY, WC', 'x', 20.505, 1, (13.005, 21.7575), 2.4, 9.82),
   ('E', 'COMMON BATH - SHOWER', 'z', 13.005, -1, (16.005, 20.505), 3.0, 9.82),
   ('F', 'LIFT LOBBY - SHOE RACK', 'x', 26.25, 1, (22.1325, 26.46), 1.4, 9.82)]),
]

def view(ax, c, facing):
    """returns functions: u(x,z) along wall (viewer's left->right), d(x,z) distance from wall into room"""
    if ax == 'z':
        u = (lambda x, z: x) if facing < 0 else (lambda x, z: -x)
        d = (lambda x, z: z - c) if facing < 0 else (lambda x, z: c - z)
    else:
        u = (lambda x, z: -z) if facing < 0 else (lambda x, z: z)
        d = (lambda x, z: x - c) if facing < 0 else (lambda x, z: c - x)
    return u, d

def collect(ax, c, facing, lo, hi, band):
    u, d = view(ax, c, facing)
    ulo, uhi = sorted((u(lo, lo) if False else 0, 0))  # placeholder
    if ax == 'z': ua, ub = sorted((u(lo, 0), u(hi, 0)))
    else: ua, ub = sorted((u(0, lo), u(0, hi)))
    out = []
    for m in M:
        if EXCL_BRANCH.search(m['branch']) or EXCL_MESH.search(m['mesh'] or ''): continue
        x0, x1, y0, y1, z0, z1 = m['b3']
        if y1 - y0 < .02 and max(x1 - x0, z1 - z0) < .05: continue
        ds = [d(x, z) for x in (x0, x1) for z in (z0, z1)]
        dmin, dmax = min(ds), max(ds)
        if dmax < -.05 or dmin > band: continue
        if dmin < -.3: continue                       # beyond the wall plane
        us = [u(x, z) for x in (x0, x1) for z in (z0, z1)]
        if max(us) < ua + .02 or min(us) > ub - .02: continue
        if ax == 'z': poly = [(u(p[0], 0), p[1]) for p in m['hxy']]
        else: poly = [(u(0, p[0]), p[1]) for p in m['hzy']]
        if len(poly) < 3: continue
        out.append(dict(m=m, poly=poly, dmin=dmin, dmax=dmax))
    out.sort(key=lambda o: -((o['dmin'] + o['dmax']) / 2))   # far (near wall) first? -> see note
    return out, ua, ub

# painter: nearest-to-wall drawn first, nearest-to-viewer last
def order(items):
    return sorted(items, key=lambda o: ((o['dmin'] + o['dmax']) / 2, o['dmax']))

def tint(c, k=.30):
    return tuple(1 - (1 - v) * k for v in c)

LOFT = re.compile(r'loft deck|upper-storage deck|underside aligned', re.I)
TALL_EXCL = re.compile(r'door|window|curtain|^W\d|^D\d|Interior doors|wall$|panel$|band$|lift|geyser|exhaust', re.I)

def tall_items(items, ua, ub):
    by = {}
    for o in items:
        b = (o['m']['branch'], o['m']['bi']); by.setdefault(b, []).append(o)
    res = []
    for (name, bi), os in by.items():
        top = max(max(p[1] for p in o['poly']) for o in os)
        bot = min(min(p[1] for p in o['poly']) for o in os)
        if top < 7.5 or TALL_EXCL.search(name) and not re.search(r'AC|TV', name): continue
        if re.search(r'Living TV ceiling-height', name): name = 'TV stone/fluted panel'
        if name.startswith('unnamed'):
            big = max(os, key=lambda o: Polygon(o['poly']).area)
            nm = big['m']['mesh'] or ''
            name = 'EXHAUST FAN' if re.search('exhaust', nm, re.I) else 'CUPBOARD' if re.search('cabinet|shutter', nm, re.I) else 'unnamed'
            if name == 'unnamed': continue
        u0 = max(ua, min(min(p[0] for p in o['poly']) for o in os)); u1 = min(ub, max(max(p[0] for p in o['poly']) for o in os))
        if u1 - u0 < .3: continue
        loft = [o['m']['b3'][2] for o in os if LOFT.search(o['m']['mesh'] or '')]
        res.append(dict(name=name, top=top, bot=bot, u0=u0, u1=u1, loft=min(loft) if loft else None))
    # merge fluted bands etc with same name & touching
    merged = []
    for r in sorted(res, key=lambda r: r['u0']):
        if merged and merged[-1]['name'] == r['name'] and r['u0'] - merged[-1]['u1'] < .4:
            q = merged[-1]; q['u1'] = max(q['u1'], r['u1']); q['top'] = max(q['top'], r['top']); q['bot'] = min(q['bot'], r['bot'])
        else: merged.append(r)
    grp = {}
    for r in merged:
        k = (short(r['name']), round(r['bot'], 2), round(r['loft'] or 0, 2), round(r['top'], 2))
        if k in grp: grp[k]['n'] += 1; grp[k]['u1'] = max(grp[k]['u1'], r['u1'])
        else: r['n'] = 1; grp[k] = r
    return list(grp.values())

SHORT = [(r'Master shaft-side corner wardrobe', 'CORNER WARDROBE'), (r'Master wardrobes 2', 'SLIDING WARDROBE'),
         (r'Master dressing', 'DRESSING'), (r'two-bay sliding wardrobe', 'SLIDING WARDROBE'), (r'bedside open shelf', 'OPEN SHELF + UPPER CAB.'),
         (r'north corner wardrobe', 'WARDROBE'), (r'south corner wardrobe', 'WARDROBE'), (r'bridge loft', 'BRIDGE LOFT'),
         (r'folding iron table', 'IRON TABLE UNIT'), (r'AC', 'AC'), (r'TV stone', 'TV PANEL'), (r'counter and canopy', 'COUNTER + CANOPY'),
         (r'pooja', 'POOJA UNIT'), (r'Kitchen refrigerator', 'FRIDGE'), (r'Fridge upper|Fridge ceiling', 'FRIDGE LOFT'),
         (r'marble partition', 'MARBLE PARTITION'), (r'Store shelves', 'STORE SHELVES'), (r'RO loft|Rack loft|Cookware loft|chimney loft|window-pane|Between-window lofts|W8 ceiling', 'LOFT'),
         (r'Hidden RO|drying rack|upper cupboard|upper storage|Concealed chimney|Between-window upper', 'UPPER CABINET'), (r'Master WC', 'WC + CUPBOARD'), (r'tall bedside mirror', 'MIRROR'),
         (r'Master shower', 'SHOWER'), (r'Common shower', 'SHOWER SCREEN'), (r'EXHAUST FAN', 'EXHAUST FAN'), (r'^CUPBOARD$', 'CUPBOARD')]
def short(n):
    if re.search(r'\bAC\b', n): return 'AC'
    for rx, s in SHORT:
        if s == 'AC': continue
        if re.search(rx, n, re.I): return s
    return n.upper()[:18]

# ---------- drawing ----------
doc = fitz.open(); r1 = fitz.open(R1PDF)
PW, PH = 1191, 842
K1 = 618.96 / 27; OX1, OY1 = 267.12, 97.12
sheet_no = [0]; sheets_total = len(ROOMS)

def frame(pg, room, n):
    sh = pg.new_shape()
    sh.draw_rect(fitz.Rect(20, 20, PW - 20, PH - 20)); sh.finish(color=(1, 0, 1), width=.8)
    sh.draw_rect(fitz.Rect(26, 26, PW - 26, PH - 26)); sh.finish(color=(0, 0, 0), width=.5)
    tb = fitz.Rect(PW - 330, PH - 112, PW - 26, PH - 26)
    sh.draw_rect(tb); sh.finish(color=(0, 0, 0), width=.6)
    for y in (tb.y0 + 30, tb.y0 + 52): sh.draw_line((tb.x0, y), (tb.x1, y))
    sh.draw_line((tb.x0 + 200, tb.y0 + 52), (tb.x0 + 200, tb.y1)); sh.finish(color=(0, 0, 0), width=.5)
    sh.commit()
    pg.insert_text((tb.x0 + 8, tb.y0 + 13), 'PROPOSED FIRST FLOOR - INTERIOR ELEVATIONS', fontname='hebo', fontsize=8.5)
    pg.insert_text((tb.x0 + 8, tb.y0 + 25), room, fontname='hebo', fontsize=10, color=TBLUE)
    pg.insert_text((tb.x0 + 8, tb.y0 + 44), "PROJECT: SURESH JI   |   SCALE 1:50 ON A3   |   ALL LEVELS FROM FINISHED FLOOR", fontname='helv', fontsize=6.3)
    pg.insert_textbox(fitz.Rect(tb.x0 + 8, tb.y0 + 56, tb.x0 + 196, tb.y1 - 2),
        "Projected from client 3D concept model (state D-050) on architect layout DWG 1 dated 14-10-2026. "
        "Concept coordination only - NOT FOR CONSTRUCTION. Verify all levels on site.", fontname='helv', fontsize=5.6, color=(.2, .2, .2))
    pg.insert_text((tb.x0 + 208, tb.y0 + 66), 'SHEET', fontname='helv', fontsize=6)
    pg.insert_text((tb.x0 + 208, tb.y0 + 80), 'E-%02d / %02d' % (n, sheets_total), fontname='hebo', fontsize=10)
    pg.insert_text((tb.x1 - 52, tb.y0 + 66), 'DATE', fontname='helv', fontsize=6)
    pg.insert_text((tb.x1 - 52, tb.y0 + 80), '30-11-2026', fontname='helv', fontsize=7)

def keyplan(pg, rect, clipft, elevs):
    x0, z0, x1, z1 = clipft
    clip = fitz.Rect(OX1 + K1 * x0, OY1 + K1 * z0, OX1 + K1 * x1, OY1 + K1 * z1)
    s = min(rect.width / clip.width, rect.height / clip.height)
    tgt = fitz.Rect(rect.x0, rect.y0, rect.x0 + clip.width * s, rect.y0 + clip.height * s)
    pg.show_pdf_page(tgt, r1, 0, clip=clip)
    sh = pg.new_shape(); sh.draw_rect(tgt); sh.finish(color=(.5, .5, .5), width=.4); sh.commit()
    P = lambda x, z: fitz.Point(tgt.x0 + (OX1 + K1 * x - clip.x0) * s, tgt.y0 + (OY1 + K1 * z - clip.y0) * s)
    for letter, _, ax, c, facing, (lo, hi), band, fc in elevs:
        mid = (lo + hi) / 2; off = min(1.6, band * .55)
        if ax == 'z': base = (mid, c - facing * off); dirv = (0, facing)
        else: base = (c - facing * off, mid); dirv = (facing, 0)
        cp = P(*base); r = 7
        tip = fitz.Point(cp.x + dirv[0] * r * 1.9, cp.y + dirv[1] * r * 1.9)
        side = fitz.Point(-dirv[1] * r * .95, dirv[0] * r * .95)
        sh = pg.new_shape()
        sh.draw_polyline([cp + side, tip, cp - side]); sh.finish(color=(.85, 0, .43), fill=(.85, 0, .43), closePath=True, width=.5)
        sh.draw_circle(cp, r); sh.finish(color=(.85, 0, .43), fill=(1, 1, 1), width=.8); sh.commit()
        w = fitz.get_text_length(letter, fontname='hebo', fontsize=8)
        pg.insert_text((cp.x - w / 2, cp.y + 3), letter, fontname='hebo', fontsize=8, color=(.85, 0, .43))
    pg.insert_text((tgt.x0, tgt.y1 + 11), 'KEY PLAN (from client revision R1 layout)', fontname='tiit', fontsize=8, color=(.4, .4, .4))
    return tgt

def put_v(pg, text, x, ymid, size=6.8, color=DTXT, bg=True):
    w = fitz.get_text_length(text, fontname='tiro', fontsize=size)
    if bg:
        sh = pg.new_shape(); sh.draw_rect(fitz.Rect(x - size * .8, ymid - w / 2 - 1, x + 1, ymid + w / 2 + 1)); sh.finish(color=None, fill=(1, 1, 1), fill_opacity=.9); sh.commit()
    pg.insert_text((x, ymid + w / 2), text, fontname='tiro', fontsize=size, color=color, rotate=90)

def draw_elev(pg, ox, oy, e, log):
    letter, title, ax, c, facing, (lo, hi), band, fc = e
    items, ua, ub = collect(ax, c, facing, lo, hi, band)
    S = PT_FT
    X = lambda u: ox + (u - ua) * S
    Y = lambda y: oy + (SLAB - y) * S
    W = (ub - ua) * S
    # side walls (hatched) and slab
    sh = pg.new_shape()
    for xa in (X(ua) - .375 * S, X(ub)):
        r = fitz.Rect(xa, Y(SLAB + .45), xa + .375 * S, Y(-.15))
        sh.draw_rect(r); sh.finish(color=(0, 0, 0), fill=(.93, .93, .93), width=.6)
    sh.commit()
    # items
    for o in order(items):
        m = o['m']; poly = Polygon(o['poly'])
        if not poly.is_valid: poly = poly.buffer(0)
        poly = poly.intersection(Polygon([(ua, -.1), (ub, -.1), (ub, SLAB), (ua, SLAB)]))
        if poly.is_empty: continue
        col = m.get('col') or [.8, .8, .8]; glass = (m.get('alpha') or 1) < .5 or re.search('glass|glazing|mirror', (m.get('mat') or '') + (m['mesh'] or ''), re.I)
        joinery = re.search('laminate|walnut|granite|kota|marble|upholst|stone', (m.get('mat') or ''), re.I)
        fixture = re.search('ceramic|stainless|chrome|brass|appliance', (m.get('mat') or ''), re.I)
        stroke = (0.0, 0.65, 0.87) if glass else GOLD if joinery else BLUE if fixture else (.35, .35, .35)
        fill = None if glass else tint(col, .32)
        sh = pg.new_shape()
        for g in getattr(poly, 'geoms', [poly]):
            if not hasattr(g, 'exterior'): continue
            pts = [fitz.Point(X(u), Y(y)) for u, y in g.exterior.coords]
            if len(pts) < 3: continue
            sh.draw_polyline(pts); sh.finish(color=stroke, fill=fill, width=.35, closePath=True, fill_opacity=.35 if glass else 1)
        sh.commit()
    # floor, false ceiling, slab soffit
    sh = pg.new_shape()
    sh.draw_line((X(ua) - .375 * S, Y(0)), (X(ub) + .375 * S, Y(0))); sh.finish(color=(0, 0, 0), width=1.4)
    sh.draw_line((X(ua), Y(SLAB)), (X(ub), Y(SLAB))); sh.finish(color=(0, 0, 0), width=.8)
    sh.draw_line((X(ua), Y(fc)), (X(ub), Y(fc))); sh.finish(color=(.85, 0, .43), width=.5, dashes='[4 2] 0')
    sh.commit()
    # level marks on the left
    fcname = 'F.C. BORDER' if abs(fc - 9.58) < .001 else 'F.C.'
    for lvl, lab in ((0, 'FFL +0\'-0"'), (fc, fcname + ' +%s (%s)' % (ftin(fc, 8), mm(fc))), (SLAB, 'SLAB +10\'-0" (3048)')):
        yy = Y(lvl) + (-2 if lvl else 9)
        if lvl == fc: yy = Y(fc) + 8
        w = fitz.get_text_length(lab, fontname='tiro', fontsize=5.4)
        pg.insert_text((X(ua) - .375 * S - w - 3, yy if lvl != SLAB else Y(SLAB) - 2), lab, fontname='tiro', fontsize=5.4, color=(.85, 0, .43) if lvl == fc else (.2, .2, .2))
    # vertical chains: overall + each tall item
    talls = tall_items(items, ua, ub)
    chains = [(None, [0.0, fc, SLAB])]
    for t in talls:
        pts = [0.0] + ([t['bot']] if t['bot'] > .9 else []) + ([t['loft']] if t['loft'] and t['bot'] + .3 < t['loft'] < t['top'] - .3 else []) + [t['top'], fc]
        if abs(t['top'] - fc) < .012: t['top'] = fc; pts = sorted(set([p if abs(p - fc) > .012 else fc for p in pts]))
        t['over'] = t['top'] > fc + .01
        chains.append((t, sorted(set(round(p, 4) for p in pts))))
    cx = X(ub) + .375 * S + 10
    for ci, (t, pts) in enumerate(chains):
        sh = pg.new_shape()
        sh.draw_line((cx, Y(pts[0])), (cx, Y(pts[-1])))
        for p in pts:
            sh.draw_line((cx - 2.2, Y(p) + 2.2), (cx + 2.2, Y(p) - 2.2))
        if t:  # extension from item top to chain
            sh.draw_line((X(t['u1']) + 1, Y(t['top'])), (cx + 3, Y(t['top'])))
        sh.finish(color=MAG, width=.4)
        if t:
            sh.draw_line((X(t['u1']) + 1, Y(t['top'])), (cx + 3, Y(t['top']))); sh.finish(color=MAG, width=.25, dashes='[1 1.5] 0')
        sh.commit()
        for a, b in zip(pts, pts[1:]):
            seg = b - a
            if seg * S >= 22:
                put_v(pg, ftin(seg), cx - 1.5, (Y(a) + Y(b)) / 2)
            else:
                over = t is not None and t.get('over') and abs(a - fc) < .001
                lab = ('%d mm' % round(seg * 304.8)) if seg < .5 else ftin(seg)
                if over: lab = '+' + lab + ' ABOVE F.C.'
                if t is not None and abs(b - fc) < .001 and not over: lab = lab + ' TO F.C.'
                w = fitz.get_text_length(lab, fontname='tiro', fontsize=5.4)
                yy = (Y(a) + Y(b)) / 2 + 2 - ((6 + 7 * (ci % 3)) if (b == fc or over) else 0)
                shb = pg.new_shape(); shb.draw_rect(fitz.Rect(cx + 3.5, yy - 5, cx + 4.5 + w, yy + 1.2)); shb.finish(color=None, fill=(1, 1, 1), fill_opacity=.9); shb.commit()
                pg.insert_text((cx + 4, yy), lab, fontname='tiro', fontsize=5.4, color=(.85, 0, .43) if (b == fc or b == SLAB or over) else DTXT)
        if t:
            lab = short(t['name']) + (' (%d)' % t['n'] if t.get('n', 1) > 1 else '')
            put_v(pg, lab + '  top +' + ftin(t['top']) + ' (' + mm(t['top']) + ')', cx + 9.5, Y(t['top'] / 2), size=5.4, color=(.45, .45, .45), bg=False)
            log.append(dict(elevation=letter, item=t['name'], top_mm=round(t['top'] * 304.8), loft_mm=round(t['loft'] * 304.8) if t['loft'] else None,
                            bottom_mm=round(t['bot'] * 304.8), gap_to_fc_mm=round((fc - t['top']) * 304.8)))
        cx += 24
    # title
    tl = 'ELEVATION %s' % letter
    pg.insert_text((X(ua) - .375 * S, Y(-.15) + 17), tl, fontname='tiit', fontsize=11, color=TBLUE)
    w = fitz.get_text_length(tl, fontname='tiit', fontsize=11)
    sh = pg.new_shape(); sh.draw_line((X(ua) - .375 * S, Y(-.15) + 19.5), (X(ua) - .375 * S + w, Y(-.15) + 19.5)); sh.finish(color=TBLUE, width=.6); sh.commit()
    pg.insert_text((X(ua) - .375 * S + w + 8, Y(-.15) + 17), title + '   |   1:50', fontname='tiit', fontsize=7.5, color=(.35, .35, .35))
    # wall length
    sh = pg.new_shape(); yb = Y(-.15) + 27
    sh.draw_line((X(ua), yb), (X(ub), yb))
    for u in (ua, ub): sh.draw_line((X(u) - 2.2, yb + 2.2), (X(u) + 2.2, yb - 2.2))
    sh.finish(color=MAG, width=.4); sh.commit()
    t = ftin(ub - ua); w = fitz.get_text_length(t, fontname='tiro', fontsize=6.8)
    pg.insert_text(((X(ua) + X(ub)) / 2 - w / 2, yb - 1.5), t, fontname='tiro', fontsize=6.8, color=DTXT)
    return len(items), len(talls)

def ewidth(e):
    lo, hi = e[5]; n = 1 + len(tall_items(*collect(e[2], e[3], e[4], lo, hi, e[6])))
    return (hi - lo + .75) * PT_FT + 80 + 24 * n + 22, (SLAB + .6) * PT_FT + 60

log = []; summary = []
for room, key, clipft, elevs in ROOMS:
    sheet_no[0] += 1
    pg = doc.new_page(width=PW, height=PH); frame(pg, room, sheet_no[0])
    kp = keyplan(pg, fitz.Rect(40, 40, 185, 250), clipft, elevs)
    # row packing
    RH = (SLAB + .6) * PT_FT + 62
    x, y = kp.x1 + 22, 40
    for e in elevs:
        w, h = ewidth(e)
        if x + w > PW - 34:
            x, y = 40, y + RH
        if y + RH > PH - 34 or (y + RH > PH - 115 and x + w > PW - 335):
            pg = doc.new_page(width=PW, height=PH); frame(pg, room + ' (CONT.)', sheet_no[0]); x, y = 40, 40
        n, nt = draw_elev(pg, x + 80, y + 18, e, log)
        summary.append(dict(room=room, elevation=e[0], title=e[1], meshes=n, tall_items=nt))
        x += w

json.dump(dict(items=log, elevations=summary), open(OUT + '.log.json', 'w'), indent=1)
doc.save(OUT, garbage=3, deflate=True)
print(len(doc), 'pages', len(summary), 'elevations', len(log), 'tall items')
