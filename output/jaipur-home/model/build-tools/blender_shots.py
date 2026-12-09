"""Shared save/render loop, executed in blender_render.py's scene context."""
from mathutils import Matrix
shots = json.load(open(args.batch)) if args.batch else [dict(view=args.view, mode=args.mode, out=args.out)]
ledger_path = os.path.join(ROOT, 'model', 'blender-render-checks.json')
ledger = json.load(open(ledger_path)) if args.resume and os.path.exists(ledger_path) else {'shots': []}
ledger.update(source_glb_sha256=scene['source_glb_sha256'], blender=bpy.app.version_string,
              blend=os.path.relpath(args.blend, ROOT), limitations=scene['visualisation_holds'])
bpy.context.preferences.filepaths.save_version = 1
scene.render.use_persistent_data = True
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.04
scene.cycles.adaptive_min_samples = 16
# Edge normal probes are costly on CPU. Two probes retain the existing edge
# radius, while final image sampling and denoising handle the remaining noise.
for material in bpy.data.materials:
    if material.node_tree:
        for node in material.node_tree.nodes:
            if node.type == 'BEVEL': node.samples = 2
render_doors = {}
for key in ['D5', 'D6']:
    leaf = bpy.data.objects.get('Flush laminate door ' + key)
    if leaf is None or leaf.parent is None: raise RuntimeError('Missing door hinge: ' + key)
    hinge = leaf.parent
    if 'render_rest_matrix' not in hinge:
        hinge['render_rest_matrix'] = [x for row in hinge.matrix_basis for x in row]
    render_doors[key] = hinge

# Transparent thin-sheet transmission does not change the ray's medium. An
# ordinary dielectric Fresnel node on the back face can therefore introduce
# false total internal reflection. Use symmetric Schlick response on this
# existing 6 mm screen; preserve the floor texture and all geometry.
screen = bpy.data.objects.get('Open-entry shower screen')
if screen and not screen.active_material.get('two_sided_render_fresnel'):
    material = screen.active_material.copy()
    material.name = 'Clear shower glass | two-sided render'
    material['two_sided_render_fresnel'] = True
    screen.active_material = material
    nt = material.node_tree; nodes = nt.nodes; links = nt.links
    out = next(n for n in nodes if n.type == 'OUTPUT_MATERIAL')
    geo = nodes.new('ShaderNodeNewGeometry')
    dot = nodes.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
    links.new(geo.outputs['Normal'],dot.inputs[0]); links.new(geo.outputs['Incoming'],dot.inputs[1])
    absolute = nodes.new('ShaderNodeMath'); absolute.operation = 'ABSOLUTE'; links.new(dot.outputs['Value'],absolute.inputs[0])
    sub = nodes.new('ShaderNodeMath'); sub.operation = 'SUBTRACT'; sub.inputs[0].default_value = 1; links.new(absolute.outputs[0],sub.inputs[1])
    power = nodes.new('ShaderNodeMath'); power.operation = 'POWER'; power.inputs[1].default_value = 5; links.new(sub.outputs[0],power.inputs[0])
    fac = nodes.new('ShaderNodeMath'); fac.operation = 'MULTIPLY_ADD'; fac.inputs[1].default_value = .96; fac.inputs[2].default_value = .04; links.new(power.outputs[0],fac.inputs[0])
    tr = nodes.new('ShaderNodeBsdfTransparent'); gl = nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .02
    mix = nodes.new('ShaderNodeMixShader'); links.new(fac.outputs[0],mix.inputs[0]); links.new(tr.outputs[0],mix.inputs[1]); links.new(gl.outputs[0],mix.inputs[2]); links.new(mix.outputs[0],out.inputs['Surface'])
scene['render_shader_fixes'] = 'Common shower screen: symmetric thin-sheet Fresnel, no false back-face TIR; floor finish unchanged.'

def configure_shot(shot):
    view, mode = shot['view'], shot.get('mode', 'day')
    v = VIEWS[view]
    for key, hinge in render_doors.items():
        values = list(hinge['render_rest_matrix'])
        hinge.matrix_basis = Matrix([values[i:i+4] for i in range(0,16,4)])
        if key in v.get('closed_doors', []):
            hinge.rotation_euler = (0,0,0)
            hinge.rotation_quaternion = (1,0,0,0)
    scene.camera = bpy.data.objects['Camera | ' + view]
    scene.render.resolution_x = args.width; scene.render.resolution_y = args.height
    scene.cycles.samples = args.samples
    scene.cycles.device = 'CPU' if args.cpu else scene.cycles.device
    scene.view_settings.view_transform = args.view_transform
    scene.view_settings.exposure = args.exposure if args.exposure is not None else v.get('render_exposure', min(v.get('exposure', 0.8), 0.8)) - (1.25 if mode == 'evening' else 0.0)
    # Reapply camera framing too when resuming a saved scene after a view edit.
    scene.camera.location = to_blender(v['pos'])
    scene.camera.rotation_euler = (to_blender(v['target']) - scene.camera.location).to_track_quat('-Z', 'Y').to_euler()
    scene.camera.data.sensor_fit = 'VERTICAL'
    scene.camera.data.angle = math.radians(v['fov'])
    if hasattr(scene.view_settings, 'use_white_balance'):
        scene.view_settings.use_white_balance = True
        scene.view_settings.white_balance_temperature = args.wb
    world = scene.world
    bg = world.node_tree.nodes.get('Background')
    for link in list(bg.inputs['Color'].links): world.node_tree.links.remove(link)
    sky = next(n for n in world.node_tree.nodes if n.type == 'TEX_SKY')
    sun = bpy.data.objects.get('Sun')
    if mode == 'day':
        world.node_tree.links.new(sky.outputs[0], bg.inputs['Color'])
        bg.inputs['Strength'].default_value = 0.45
        if sun: sun.hide_render = False
    else:
        bg.inputs['Color'].default_value = (0.025, 0.04, 0.08, 1)
        bg.inputs['Strength'].default_value = 0.3
        if sun: sun.hide_render = True
    scene['active_shot'] = view + '-' + mode
    out = shot.get('out') or os.path.join(ROOT, 'renders', 'blender-' + view + '-' + mode + '.png')
    if not os.path.isabs(out): out = os.path.join(ROOT, out)
    scene.render.filepath = out
    scene.render.image_settings.file_format = 'PNG'
    return out

def save_stage(stage):
    scene['save_stage'] = stage
    scene['saved_at_utc'] = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())
    bpy.ops.wm.save_as_mainfile(filepath=args.blend, compress=True)
    print('BLENDER_SAVED', stage, args.blend, flush=True)

configure_shot(shots[0])
save_stage('materials_lighting_cameras_ready')
if not args.prepare_only:
    for shot in shots:
        out = configure_shot(shot)
        signature = dict(view=shot['view'], mode=shot.get('mode', 'day'), samples=args.samples,
                         size=[args.width, args.height], exposure=scene.view_settings.exposure,
                         view_transform=args.view_transform, white_balance=args.wb,
                         camera=dict(pos=list(VIEWS[shot['view']]['pos']), target=list(VIEWS[shot['view']]['target']), fov=VIEWS[shot['view']]['fov']),
                         source_glb_sha256=scene['source_glb_sha256'])
        if VIEWS[shot['view']].get('closed_doors'):
            signature['closed_doors'] = VIEWS[shot['view']]['closed_doors']
        if VIEWS[shot['view']].get('material_revision'):
            signature['material_revision'] = VIEWS[shot['view']]['material_revision']
        if args.resume and os.path.exists(out) and any(
            all(r.get(k) == val for k,val in signature.items() if k != 'samples')
            and r.get('samples', 0) >= args.samples
            and r.get('out') == os.path.relpath(out, ROOT)
            and r.get('image_sha256') == hashlib.sha256(open(out,'rb').read()).hexdigest()
            for r in ledger['shots']):
            print('BLENDER_SKIP', out, flush=True); continue
        save_stage('before_' + scene['active_shot'])
        started = time.time()
        bpy.ops.render.render(write_still=True)
        record = dict(signature, out=os.path.relpath(out, ROOT), render_s=round(time.time()-started,1),
                      adaptive_threshold=scene.cycles.adaptive_threshold, bevel_probe_samples=2,
                      image_sha256=hashlib.sha256(open(out,'rb').read()).hexdigest())
        ledger['shots'] = [r for r in ledger['shots'] if r['out'] != record['out']] + [record]
        with open(ledger_path + '.tmp', 'w') as f: json.dump(ledger, f, indent=2); f.write('\n')
        os.replace(ledger_path + '.tmp', ledger_path)
        scene['completed_shots'] = json.dumps([r['out'] for r in ledger['shots']])
        save_stage('finished_' + scene['active_shot'])
        print('BLENDER_RENDER', json.dumps(record), flush=True)
    configure_shot(shots[0])
    requested = set()
    for s in shots:
        path = s.get('out') or os.path.join(ROOT, 'renders', 'blender-' + s['view'] + '-' + s.get('mode', 'day') + '.png')
        if not os.path.isabs(path): path = os.path.join(ROOT, path)
        requested.add(os.path.relpath(path, ROOT))
    scene['completed_shots'] = json.dumps([r['out'] for r in ledger['shots'] if r['out'] in requested])
    save_stage('batch_complete')
