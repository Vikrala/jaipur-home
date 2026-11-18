"""Path-traced room stills from the maintained GLB (Blender 5.2 LTS, Cycles).

The GLB exported by walkthrough.html stays the single source of geometry.
This script only re-dresses materials, lighting and camera for a still image;
it never writes back to the model.

Usage (headless):
  Blender -b --factory-startup --python-exit-code 1 \
    --python model/build-tools/blender_render.py -- \
    --view kitchen --mode day --samples 256 --width 1800 --height 1200 --out renders/blender-kitchen-day.png
"""
import argparse, math, os, sys, json, time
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
ap.add_argument('--view-transform', dest='view_transform', default='Khronos PBR Neutral')
ap.add_argument('--wb', type=float, default=7200.0, help='scene white-balance temperature (K); higher warms a cool skylit room')
args = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])

# Viewpoints copied from model/interior.js (three.js feet, y up).
def px(p): return (p - 192.36) / 16
def pz(p): return (p - 74.88) / 16
VIEWS = {
    'kitchen': dict(pos=(px(429), 5.15, pz(698)), target=(px(247), 4.85, pz(827)), fov=62),
    'window-wall': dict(pos=(10.8, 5.3, 43.5), target=(7.4, 5.2, 49.2), fov=72),
    'ro-wall': dict(pos=(8.4, 5.0, 42.6), target=(1.5, 5.0, 42.7), fov=72),
    'living': dict(pos=(px(459), 5.2, pz(653)), target=(px(323), 3.2, pz(490)), fov=62, exposure=2.4),
    # tvPanelZ = livingWindowEnd 28.1325 + 0.20 + tvPanelWidth 7.55 / 2
    'living-reverse': dict(pos=(px(360), 5.1, pz(463)), target=(18.0, 3.8, 32.1075), fov=62, exposure=2.0),
    'tv-wall': dict(pos=(10.8, 4.8, 31.0), target=(18.2, 4.7, 32.1075), fov=60),
    'sofa-wall': dict(pos=(14.6, 4.1, 30.0), target=(7.0, 1.9, 30.0), fov=58),
    'living-table': dict(pos=(11.25, 4.55, 33.8), target=(13.90, 1.12, 29.75), fov=60),
}

def to_blender(p):  # three.js (x, y-up, z) in feet -> Blender (x, -z, z-up) in metres
    return Vector((p[0] * FT, -p[2] * FT, p[1] * FT))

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
    bev = nt.nodes.new('ShaderNodeBevel'); bev.samples = 6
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
        mat.blend_method = 'BLEND' if hasattr(mat, 'blend_method') else None
        tag(mat.name, 'thin glass')
    elif 'warm diffused light' in n:
        bsdf.inputs['Emission Color'].default_value = (1.0, 0.82, 0.62, 1)
        bsdf.inputs['Emission Strength'].default_value = 10.0 if args.mode == 'evening' else 3.0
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
    elif 'ceiling cove' in n:
        bsdf.inputs['Emission Color'].default_value = (1.0, 0.80, 0.56, 1)
        bsdf.inputs['Emission Strength'].default_value = 8.0 if args.mode == 'evening' else 0.0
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

# ---------------------------------------------------------------- camera
v = VIEWS[args.view]
cam_d = bpy.data.cameras.new('Cam'); cam = bpy.data.objects.new('Cam', cam_d)
scene.collection.objects.link(cam); scene.camera = cam
cam.location = to_blender(v['pos'])
cam.rotation_euler = (to_blender(v['target']) - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam_d.sensor_fit = 'VERTICAL'; cam_d.angle_y = math.radians(v['fov'])
cam_d.clip_start = 0.05

# ---------------------------------------------------------------- render
scene.render.engine = 'CYCLES'
cy = scene.cycles
if not args.cpu:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'; prefs.get_devices()
    for d in prefs.devices: d.use = True
    cy.device = 'GPU'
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
# Khronos PBR Neutral keeps laminate/stone hues close to their specified
# colours (AgX desaturated the #d0b48d sand towards khaki).
views = [i.identifier for i in vs.bl_rna.properties['view_transform'].enum_items]
vs.view_transform = args.view_transform if args.view_transform in views else 'AgX'
vs.exposure = args.exposure if args.exposure is not None else v.get('exposure', 1.7)
if hasattr(vs, 'use_white_balance') and args.mode == 'day':
    vs.use_white_balance = True; vs.white_balance_temperature = args.wb
out = args.out or os.path.join(ROOT, 'renders', f'blender-{args.view}-{args.mode}.png')
if not os.path.isabs(out): out = os.path.join(ROOT, out)
scene.render.filepath = out
scene.render.image_settings.file_format = 'PNG'
t1 = time.time()
bpy.ops.render.render(write_still=True)
print('BLENDER_RENDER', json.dumps({'out': os.path.relpath(out, ROOT), 'view': args.view, 'mode': args.mode,
    'samples': args.samples, 'size': [args.width, args.height], 'sky': sky.sky_type,
    'import_s': round(t1 - t0, 1), 'render_s': round(time.time() - t1, 1),
    'blender': bpy.app.version_string, 'materials': {k: len(v) for k, v in report.items()}}))
