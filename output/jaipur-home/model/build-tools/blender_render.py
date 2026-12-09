"""Path-traced room stills from the maintained GLB (Blender 5.2 LTS, Cycles).

The GLB exported by walkthrough.html stays the single source of geometry.
This script dresses materials, lighting and cameras for still images and saves
an editable, packed Blender render scene. It never writes back to the GLB.

Usage (headless):
  Blender -b --factory-startup --python-exit-code 1 \
    --python model/build-tools/blender_render.py -- \
    --view kitchen --mode day --samples 256 --width 1800 --height 1200 --out renders/blender-kitchen-day.png
"""
import argparse, math, os, sys, json, time, hashlib
import bpy
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FT = 0.3048

ap = argparse.ArgumentParser()
ap.add_argument('--glb', default=os.path.join(ROOT, 'model', 'jaipur-first-floor.glb'))
ap.add_argument('--mode', choices=['day', 'evening'], default='day')
ap.add_argument('--view', default='kitchen')
ap.add_argument('--samples', type=int, default=256)
ap.add_argument('--width', type=int, default=1800)
ap.add_argument('--height', type=int, default=1200)
ap.add_argument('--out', default=None)
ap.add_argument('--cpu', action='store_true')
ap.add_argument('--exposure', type=float, default=None)
ap.add_argument('--view-transform', dest='view_transform', default='AgX')
ap.add_argument('--wb', type=float, default=5500.0, help='scene white-balance temperature (K)')
ap.add_argument('--blend', default=os.path.join(ROOT, 'model', 'jaipur-home.blend'))
ap.add_argument('--batch', help='JSON list of {view, mode} shots; imports and saves one maintained scene')
ap.add_argument('--prepare-only', action='store_true')
ap.add_argument('--resume', action='store_true', help='Open the saved scene and skip existing matching shot records')
args = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])

# Viewpoints copied from model/interior.js (three.js feet, y up).
def px(p): return (p - 192.36) / 16
def pz(p): return (p - 74.88) / 16
VIEWS = {
    'kitchen': dict(pos=(px(429), 5.15, pz(698)), target=(px(247), 4.85, pz(827)), fov=62),
    'window-wall': dict(pos=(10.8, 5.3, 43.5), target=(7.4, 5.2, 49.2), fov=72),
    'window-wall-full': dict(pos=(8.0, 5.3, 37.6), target=(8.0, 4.5, 49.0), fov=62),
    'ro-wall': dict(pos=(8.4, 5.0, 42.6), target=(1.5, 5.0, 42.7), fov=72),
    'matka-fridge': dict(pos=(9.8, 4.8, 46.7), target=(1.2, 4.4, 39.8), fov=70),
    'living': dict(pos=(px(459), 5.2, pz(653)), target=(px(323), 3.8, pz(490)), fov=62, exposure=0.8),
    # tvPanelZ = livingWindowEnd 28.1325 + 0.20 + tvPanelWidth 7.55 / 2
    'living-reverse': dict(pos=(px(360), 5.1, pz(463)), target=(18.0, 4.3, 32.1075), fov=62, exposure=0.8),
    'tv-wall': dict(pos=(10.8, 4.8, 31.0), target=(18.2, 4.7, 32.1075), fov=60),
    'sofa-wall': dict(pos=(14.6, 4.1, 30.0), target=(7.0, 1.9, 30.0), fov=58),
    'living-table': dict(pos=(11.25, 4.55, 33.8), target=(13.90, 1.12, 29.75), fov=60),
    'master': dict(pos=(8.4,5.1,19.5), target=(3.3,4.1,11.6), fov=65, exposure=1.2),
    'master-reverse': dict(pos=(3.2,5.0,18.9), target=(10.6,4.9,11.0), fov=68, exposure=1.2),
    'bedroom-2': dict(pos=(px(415),5.15,pz(266)), target=(px(520),4.5,pz(120)), fov=68, exposure=1.2),
    'bedroom-3': dict(pos=(px(552),5.0,pz(939)), target=(px(473),4.3,pz(795)), fov=68, exposure=1.2),
    'bedroom-3-storage': dict(pos=(17.2,5.6,52.8), target=(25.25,5.3,47.2), fov=72, exposure=1.2),
    'bath-master': dict(pos=(5.35,5.2,21.55), target=(2.3,4.0,27.6), fov=76, render_exposure=1.5),
    'bath-common': dict(pos=(px(456),5.1,pz(296)), target=(px(494),3.7,pz(389)), fov=76, render_exposure=1.8, closed_doors=['D5'], material_revision='two-sided-shower-glass-v1'),
    'store': dict(pos=(5.2,5.4,39.0), target=(3.8,5.2,34.6), fov=72, exposure=1.1),
    'lobby': dict(pos=(px(573),4.3,pz(497)), target=(px(573),4.0,pz(424.5)), fov=80, exposure=1.1, closed_doors=['D6']),
    'terrace': dict(pos=(11.8,5.1,50.8), target=(3.8,3.0,53.8), fov=62, exposure=0.0),
    'living-counter': dict(pos=(13.3,5.5,40.2), target=(8.2,5.3,35.7), fov=70, exposure=1.4),
}

def to_blender(p):  # three.js (x, y-up, z) in feet -> Blender (x, -z, z-up) in metres
    return Vector((p[0] * FT, -p[2] * FT, p[1] * FT))

# Resume renders the packed native file, without reapplying material nodes.
if args.resume:
    bpy.ops.wm.open_mainfile(filepath=args.blend)
    scene = bpy.context.scene
    source_hash = hashlib.sha256(open(args.glb, 'rb').read()).hexdigest()
    if scene.get('source_glb_sha256') != source_hash:
        raise RuntimeError('Saved Blender source differs from the current GLB; rebuild without --resume')
    exec(compile(open(os.path.join(os.path.dirname(__file__), 'blender_shots.py')).read(), 'blender_shots.py', 'exec'))
    sys.exit(0)

# ---------------------------------------------------------------- scene
bpy.ops.wm.read_factory_settings(use_empty=True)
t0 = time.time()
bpy.ops.import_scene.gltf(filepath=args.glb)
scene = bpy.context.scene
for o in list(scene.objects):          # drop exported real-time lights/cameras
    if o.type in {'LIGHT', 'CAMERA'}:
        bpy.data.objects.remove(o, do_unlink=True)

# Columns are modelled flush with the wall faces. A rasteriser ignores that,
# but a path tracer self-shadows coincident faces (black patches). For this
# render copy only, shrink each column 2 mm per face so the wall finish wins.
for o in scene.objects:
    if o.type == 'MESH' and o.name.startswith('Column'):
        me = o.data
        if me.users > 1:
            o.data = me = me.copy()
        cs = [v.co for v in me.vertices]
        lo = Vector([min(c[i] for c in cs) for i in range(3)]); hi = Vector([max(c[i] for c in cs) for i in range(3)])
        mid = (lo + hi) / 2
        sw = o.matrix_world.to_scale()
        for v in me.vertices:
            for i in range(3):
                half = (hi[i] - lo[i]) / 2
                if half > 0:
                    inset = 0.002 / max(abs(sw[i]), 1e-6)
                    v.co[i] = mid[i] + (v.co[i] - mid[i]) * max(half - inset, 0) / half

# ---------------------------------------------------------------- materials
def principled(mat):
    if not mat.use_nodes:
        return None
    return next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)

def base_image(mat, bsdf):
    link = bsdf.inputs['Base Color'].links
    if link:
        n = link[0].from_node
        while n and n.type != 'TEX_IMAGE' and n.inputs and n.inputs[0].links:
            n = n.inputs[0].links[0].from_node
        return n if n and n.type == 'TEX_IMAGE' else None
    return None

def add_bevel_and_bump(mat, bsdf, radius=0.002, bump=0.0, bump_src=None):
    nt = mat.node_tree
    normal_in = bsdf.inputs['Normal']
    prev = normal_in.links[0].from_socket if normal_in.links else None
    bev = nt.nodes.new('ShaderNodeBevel'); bev.samples = 2
    bev.inputs['Radius'].default_value = radius
    if prev: nt.links.new(prev, bev.inputs['Normal'])
    out = bev.outputs['Normal']
    if bump > 0 and bump_src is not None:
        b = nt.nodes.new('ShaderNodeBump')
        b.inputs['Strength'].default_value = bump
        b.inputs['Distance'].default_value = 0.0005
        nt.links.new(bump_src, b.inputs['Height'])
        nt.links.new(out, b.inputs['Normal'])
        out = b.outputs['Normal']
    nt.links.new(out, normal_in)

def drop_normal_map(bsdf):
    for l in list(bsdf.inputs['Normal'].links):
        bsdf.id_data.links.remove(l)

def noise(mat, scale, detail=6.0):
    n = mat.node_tree.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale
    n.inputs['Detail'].default_value = detail
    return n.outputs['Fac']

def set_rough(bsdf, v):
    for l in list(bsdf.inputs['Roughness'].links):
        bsdf.id_data.links.remove(l)
    bsdf.inputs['Roughness'].default_value = v

def coat(bsdf, w, r):
    bsdf.inputs['Coat Weight'].default_value = w
    bsdf.inputs['Coat Roughness'].default_value = r

report = {}
def tag(name, what): report.setdefault(what, []).append(name)

for mat in bpy.data.materials:
    bsdf = principled(mat)
    if bsdf is None:
        continue
    n = mat.name.lower()
    img = base_image(mat, bsdf)
    if img is not None:
        img.interpolation = 'Cubic'
    lum = img.outputs['Color'] if img is not None else None
    if 'granite' in n:
        set_rough(bsdf, 0.07); coat(bsdf, 0.6, 0.03)
        add_bevel_and_bump(mat, bsdf, 0.003, 0.05, lum); tag(mat.name, 'polished stone')
    elif 'walnut' in n:
        set_rough(bsdf, 0.38); coat(bsdf, 0.25, 0.25)
        add_bevel_and_bump(mat, bsdf, 0.0015, 0.12, lum); tag(mat.name, 'wood-grain laminate')
    elif 'laminate' in n:
        set_rough(bsdf, 0.55)
        add_bevel_and_bump(mat, bsdf, 0.0015, 0.03, noise(mat, 900)); tag(mat.name, 'matte laminate')
    elif 'floor tile' in n:
        set_rough(bsdf, 0.05); coat(bsdf, 0.5, 0.02)
        add_bevel_and_bump(mat, bsdf, 0.0008); tag(mat.name, 'glazed tile')
    elif 'stainless' in n or 'sink steel' in n:
        bsdf.inputs['Metallic'].default_value = 1.0
        set_rough(bsdf, 0.28)
        bsdf.inputs['Anisotropic'].default_value = 0.6
        add_bevel_and_bump(mat, bsdf, 0.0008); tag(mat.name, 'brushed steel')
    elif 'brass' in n:
        bsdf.inputs['Metallic'].default_value = 1.0; set_rough(bsdf, 0.3); tag(mat.name, 'brass')
    elif 'powder coat' in n:
        set_rough(bsdf, 0.5); add_bevel_and_bump(mat, bsdf, 0.0008); tag(mat.name, 'powder coat')
    elif 'paint' in n or 'gypsum' in n:
        drop_normal_map(bsdf)  # baked web normal map gave inverted shading on small wall pieces
        set_rough(bsdf, 0.9); add_bevel_and_bump(mat, bsdf, 0.002, 0.02, noise(mat, 400)); tag(mat.name, 'matte paint')
    elif 'ceramic' in n or 'skirting' in n:
        set_rough(bsdf, 0.12); add_bevel_and_bump(mat, bsdf, 0.0015); tag(mat.name, 'glazed ceramic/trim')
    elif 'appliance glass' in n:
        set_rough(bsdf, 0.03); coat(bsdf, 1.0, 0.0); tag(mat.name, 'black glass')
    elif 'glazing' in n or 'shower glass' in n:
        # Thin architectural glass: transparent for light, faint reflection.
        nt = mat.node_tree
        outp = next(x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL')
        tr = nt.nodes.new('ShaderNodeBsdfTransparent')
        gl = nt.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = 0.0
        fr = nt.nodes.new('ShaderNodeFresnel'); fr.inputs['IOR'].default_value = 1.5
        mix = nt.nodes.new('ShaderNodeMixShader')
        nt.links.new(fr.outputs[0], mix.inputs[0])
        nt.links.new(tr.outputs[0], mix.inputs[1]); nt.links.new(gl.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], outp.inputs['Surface'])
        if hasattr(mat, 'blend_method'): mat.blend_method = 'BLEND'
        tag(mat.name, 'thin glass')
    elif 'warm diffused light' in n:
        bsdf.inputs['Emission Color'].default_value = (1.0, 0.82, 0.62, 1)
        bsdf.inputs['Emission Strength'].default_value = 18.0
        tag(mat.name, 'LED emitter')
    elif 'upholster' in n or 'rug' in n or 'cotton' in n or 'bedding' in n:
        set_rough(bsdf, 0.92 if 'rug' in n else 0.85)
        bsdf.inputs['Sheen Weight'].default_value = 0.5 if 'rug' in n else 0.35
        bsdf.inputs['Sheen Roughness'].default_value = 0.5
        add_bevel_and_bump(mat, bsdf, 0.004, 0.25 if 'rug' in n else 0.08, noise(mat, 1800 if 'rug' in n else 2500, 4.0))
        tag(mat.name, 'fabric')
    elif 'liner' in n:
        set_rough(bsdf, 0.8); tag(mat.name, 'fabric')
    elif 'tv stone' in n or 'marble' in n or ('stone' in n and 'tile' not in n):
        set_rough(bsdf, 0.3); coat(bsdf, 0.2, 0.2)
        add_bevel_and_bump(mat, bsdf, 0.0015, 0.03, lum); tag(mat.name, 'honed stone')
    elif 'fluting' in n:
        set_rough(bsdf, 0.7); add_bevel_and_bump(mat, bsdf, 0.003); tag(mat.name, 'fluted panel')
    elif 'mirror' in n:
        bsdf.inputs['Metallic'].default_value = 1.0; set_rough(bsdf, 0.0)
        bsdf.inputs['Base Color'].default_value = (0.92, 0.93, 0.93, 1); tag(mat.name, 'mirror')
    elif 'tv dark screen' in n:
        set_rough(bsdf, 0.08); coat(bsdf, 1.0, 0.02); tag(mat.name, 'screen')
    elif 'fluted toughened glass' in n:
        set_rough(bsdf, 0.25); bsdf.inputs['Transmission Weight'].default_value = 1.0
        bsdf.inputs['IOR'].default_value = 1.5; tag(mat.name, 'frosted glass')
    elif 'ceiling cove' in n or 'ceiling edge' in n or 'reference cove wash' in n:
        bsdf.inputs['Emission Color'].default_value = (1.0, 0.80, 0.56, 1)
        bsdf.inputs['Emission Strength'].default_value = 5.0
        tag(mat.name, 'cove LED')
    elif 'foliage' in n:
        bsdf.inputs['Subsurface Weight'].default_value = 0.2; set_rough(bsdf, 0.45); tag(mat.name, 'leaf')

# The approved kitchen image shows a dark steel refrigerator; the shared GLB
# steel material is light, so give only the fridge bodies a dark-steel copy.
src = bpy.data.materials.get('Brushed stainless steel')
if src is not None:
    dark = src.copy(); dark.name = 'Dark stainless (fridge, render only)'
    db = principled(dark)
    for l in list(db.inputs['Base Color'].links): dark.node_tree.links.remove(l)
    db.inputs['Base Color'].default_value = (0.11, 0.115, 0.12, 1)
    db.inputs['Metallic'].default_value = 1.0
    for o in scene.objects:
        if o.type == 'MESH' and any(k in o.name.lower() for k in ('refrigerator', 'fridge door', 'freezer door')):
            for s in o.material_slots:
                if s.material == src: s.material = dark
            tag(o.name, 'dark fridge steel')

# ---------------------------------------------------------------- lighting
world = bpy.data.worlds.new('Sky'); scene.world = world
world.use_nodes = True
wn = world.node_tree.nodes; wl = world.node_tree.links
bg = wn['Background']
sky = wn.new('ShaderNodeTexSky')
sky_types = [i.identifier for i in sky.bl_rna.properties['sky_type'].enum_items]
for pref in ('MULTIPLE_SCATTERING', 'SINGLE_SCATTERING', 'NISHITA', 'HOSEK_WILKIE'):
    if pref in sky_types:
        sky.sky_type = pref; break
# Sun direction matches the walkthrough's DirectionalLight (-16,36,-16 toward 13,0,27).
# Site orientation is NOT recorded (handoff §Open), so this is illustrative only.
sun_dir = (to_blender((-16, 36, -16)) - to_blender((13, 0, 27))).normalized()
elev = math.asin(sun_dir.z); azim = math.atan2(sun_dir.x, sun_dir.y)
if args.mode == 'day':
    for attr, val in (('sun_elevation', elev), ('sun_rotation', azim), ('altitude', 400.0)):
        if hasattr(sky, attr): setattr(sky, attr, val)
    if hasattr(sky, 'sun_disc'): sky.sun_disc = False  # sun lamp supplies the disc
    wl.new(sky.outputs[0], bg.inputs['Color']); bg.inputs['Strength'].default_value = 1.0
    sun = bpy.data.lights.new('Sun', 'SUN'); sun.energy = 3.5; sun.angle = math.radians(0.55)
    sun.color = (1.0, 0.95, 0.88)
    so = bpy.data.objects.new('Sun', sun); scene.collection.objects.link(so)
    so.rotation_euler = (-sun_dir).to_track_quat('-Z', 'Y').to_euler()
else:
    bg.inputs['Color'].default_value = (0.012, 0.018, 0.04, 1); bg.inputs['Strength'].default_value = 1.0

# ---------------------------------------------------------------- practical fixture lighting
# Place render lights at existing light meshes. These wattages are an artistic
# visualisation setting, not measured illuminance or a fixture specification.
bpy.context.view_layer.update()
for o in list(scene.objects):
    if o.type != 'MESH': continue
    name = o.name.lower()
    if not any(s.material and s.material.name.startswith('Warm diffused light') for s in o.material_slots): continue
    if not any(k in name for k in ('downlight', 'surface light led', 'under-cabinet led', 'prep led', 'pendant diffuser', 'loft-underside led strip')): continue
    coords = [o.matrix_world @ Vector(c) for c in o.bound_box]
    lo = Vector([min(c[i] for c in coords) for i in range(3)])
    hi = Vector([max(c[i] for c in coords) for i in range(3)])
    ld = bpy.data.lights.new('Practical | ' + o.name, 'AREA')
    is_loft_strip = 'loft-underside led strip' in name
    ld.energy = 24.0 if 'downlight' in name else (18.0 * max(0.25, hi.x-lo.x) if is_loft_strip else 18.0)
    ld.color = (1.0, 0.83, 0.64)
    if is_loft_strip:
        ld.shape = 'RECTANGLE'; ld.size = max(0.05, hi.x-lo.x); ld.size_y = max(0.02, hi.y-lo.y)
    else:
        ld.shape = 'DISK'; ld.size = max(0.06, min(0.30, max(hi.x-lo.x, hi.y-lo.y)))
    lamp = bpy.data.objects.new(ld.name, ld); scene.collection.objects.link(lamp)
    lamp.location = (lo + hi) / 2; lamp.location.z = lo.z - 0.008
    tag(o.name, 'practical render light')

# All camera positions are retained in the editable scene.
for key, v in VIEWS.items():
    cam_d = bpy.data.cameras.new('Camera | ' + key)
    cam = bpy.data.objects.new(cam_d.name, cam_d); scene.collection.objects.link(cam)
    cam.location = to_blender(v['pos'])
    cam.rotation_euler = (to_blender(v['target']) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam_d.sensor_fit = 'VERTICAL'; cam_d.angle = math.radians(v['fov'])
    cam_d.clip_start = 0.025; cam_d.clip_end = 250

# ---------------------------------------------------------------- render
scene.render.engine = 'CYCLES'
scene.render.use_persistent_data = True
cy = scene.cycles
if not args.cpu:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type = 'METAL'; prefs.get_devices()
        for d in prefs.devices: d.use = d.type == 'METAL'
        cy.device = 'GPU' if any(d.use for d in prefs.devices) else 'CPU'
    except TypeError:
        cy.device = 'CPU'
cy.samples = args.samples
cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.015
cy.use_denoising = True
if hasattr(cy, 'denoiser'): cy.denoiser = 'OPENIMAGEDENOISE'
cy.max_bounces = 10; cy.diffuse_bounces = 5; cy.glossy_bounces = 5
cy.transmission_bounces = 8; cy.transparent_max_bounces = 12
cy.caustics_reflective = False; cy.caustics_refractive = False
cy.blur_glossy = 1.0
cy.use_light_tree = True
scene.render.resolution_x = args.width; scene.render.resolution_y = args.height
scene.render.resolution_percentage = 100
vs = scene.view_settings
# AgX preserves highlight detail for photographic stills; render settings
# and colour transform are recorded with each image.
views = [i.identifier for i in vs.bl_rna.properties['view_transform'].enum_items]
vs.view_transform = args.view_transform if args.view_transform in views else 'AgX'
vs.exposure = args.exposure if args.exposure is not None else 1.2
if hasattr(vs, 'use_white_balance') and args.mode == 'day':
    vs.use_white_balance = True; vs.white_balance_temperature = args.wb
scene['source_glb_sha256'] = hashlib.sha256(open(args.glb, 'rb').read()).hexdigest()
scene['source_glb'] = os.path.relpath(args.glb, ROOT)
scene['visualisation_holds'] = 'Illustrative daylight direction/fixture power; material samples, site dimensions and engineering remain unverified.'
scene['material_pass'] = json.dumps({k: len(v) for k, v in report.items()})
bpy.ops.file.pack_all()
exec(compile(open(os.path.join(os.path.dirname(__file__), 'blender_shots.py')).read(), 'blender_shots.py', 'exec'))
