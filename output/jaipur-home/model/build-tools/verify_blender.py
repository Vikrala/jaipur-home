"""Run inside Blender after opening jaipur-home.blend; does not mutate it."""
import bpy, os, json, hashlib, sys, struct
scene = bpy.context.scene
if '--set-camera-view' in sys.argv:
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.length_unit = 'MILLIMETERS'
    scene.unit_settings.scale_length = 1.0
root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
glb = os.path.join(root, 'model', 'jaipur-first-floor.glb')
source_bytes = open(glb,'rb').read()
source = json.loads(source_bytes[20:20+struct.unpack_from('<I',source_bytes,12)[0]])
images = [i for i in bpy.data.images if i.source == 'FILE']
result = {
    'blender': bpy.app.version_string,
    'unit_display': scene.unit_settings.length_unit,
    'metres_per_scene_unit': scene.unit_settings.scale_length,
    'source_glb_sha256': scene.get('source_glb_sha256'),
    'source_matches_current_glb': scene.get('source_glb_sha256') == hashlib.sha256(open(glb,'rb').read()).hexdigest(),
    'mesh_count': sum(o.type == 'MESH' for o in scene.objects),
    'source_mesh_instance_count': sum('mesh' in n for n in source['nodes']),
    'camera_count': sum(o.type == 'CAMERA' for o in scene.objects),
    'camera_names': sorted(o.name for o in scene.objects if o.type == 'CAMERA'),
    'light_count': sum(o.type == 'LIGHT' for o in scene.objects),
    'packed_image_count': sum(bool(i.packed_file) for i in images),
    'unpacked_images': [i.name for i in images if not i.packed_file],
    'save_stage': scene.get('save_stage'),
    'completed_shots': json.loads(scene.get('completed_shots','[]')),
    'material_pass': json.loads(scene.get('material_pass','{}')),
    'render_shader_fixes': scene.get('render_shader_fixes'),
    'shower_glass_two_sided': bool(bpy.data.objects['Open-entry shower screen'].active_material.get('two_sided_render_fresnel')),
}
print('SCENE_AUDIT',json.dumps(result),flush=True)
assert result['source_matches_current_glb']
assert result['mesh_count'] == result['source_mesh_instance_count']
shots = json.load(open(os.path.join(root, 'model', 'blender-shots.json')))
assert all(bpy.data.objects.get('Camera | ' + shot['view']) is not None for shot in shots)
kitchen_shots = json.load(open(os.path.join(root, 'model', 'blender-kitchen-shots.json')))
assert all(bpy.data.objects.get('Camera | ' + shot['view']) is not None for shot in kitchen_shots)
assert all('renders/blender-' + shot['view'] + '-' + shot['mode'] + '.png' in result['completed_shots'] for shot in kitchen_shots)
assert not result['unpacked_images']
assert result['shower_glass_two_sided']
if '--set-camera-view' in sys.argv:
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                area.spaces.active.region_3d.view_perspective = 'CAMERA'
                area.spaces.active.region_3d.view_camera_zoom = 0
    bpy.ops.wm.save_as_mainfile(filepath=bpy.data.filepath, compress=True)
path = os.path.join(root,'model','blender-scene-checks.json')
with open(path,'w') as f: json.dump(result,f,indent=2); f.write('\n')
