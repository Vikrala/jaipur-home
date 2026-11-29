"""Compare unaffected GLB scene branches by transforms, material definitions and raw mesh attributes.
Usage: python3 check_preserved_scene.py BEFORE.glb [AFTER.glb] [REPORT.json]
D-037 exclusion set covers only the approved living counter, living ceiling/fan/wash and old ledge contact plane.
"""
import hashlib,json,struct,sys
from pathlib import Path
root=Path(__file__).resolve().parents[2]
canopy_only='--canopy-only' in sys.argv
def load(path):
 raw=Path(path).read_bytes();length=struct.unpack_from('<I',raw,12)[0]
 return raw,json.loads(raw[20:20+length]),raw[28+length:]
def signature(loaded):
 raw,d,binary=loaded;count=0;excluded=[]
 def attr(i):
  a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];off=v.get('byteOffset',0)+a.get('byteOffset',0)
  sizes={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4};types={5126:4,5125:4,5123:2,5121:1}
  length=a['count']*sizes[a['type']]*types[a['componentType']]
  return [a['type'],a['componentType'],a['count'],hashlib.sha256(binary[off:off+length]).hexdigest()]
 def excluded_node(n):
  name=n.get('name','');m=n.get('matrix',[])
  if canopy_only:return name=='Counter walnut canopy — towards puja'
  if name.startswith('Living perimeter downlight '):return True
  if len(m)>14 and name in ['Ivory skirting and trim','Warm diffused light'] and any(abs(m[12]-(x-192.36)/16)<1e-6 and abs(m[14]-(z-74.88)/16)<1e-6 and abs(m[13]-(9.78-dy))<1e-6 for x,z in [(350,476),(468,476),(350,596),(468,646)] for dy in [.025,.056]):return True
  if name in ['Kitchen-living ledge — R-019','Living-kitchen walnut counter and canopy','Living false ceiling','Drawing room recessed veined amber onyx ring','Drawing room level white centre field','Drawing room outer shadow reveal','Drawing room inner shadow reveal','Drawing room centre ceiling fan','Drawing room concealed rope-light wash']:return True
  if len(m)>14 and not name and (abs(m[12]-13)<1e-6 and abs(m[13]-8.7)<1e-6 and abs(m[14]-29.65)<1e-6 or abs(m[12]-8.5)<1e-6 and abs(m[13]-.026)<1e-6 and abs(m[14]-35.8242519685)<1e-6):return True
  return False
 def node(i):
  nonlocal count
  n=d['nodes'][i]
  if excluded_node(n):excluded.append(n.get('name'));return None
  count+=1;r={k:n[k] for k in ['name','matrix','translation','rotation','scale','extensions'] if k in n}
  if 'mesh' in n:
   r['mesh']=[]
   for p in d['meshes'][n['mesh']]['primitives']:
    r['mesh'].append({'attributes':{k:attr(v) for k,v in p['attributes'].items()},'indices':attr(p['indices']) if 'indices' in p else None,'material':d['materials'][p['material']] if 'material' in p else None,'mode':p.get('mode',4)})
  r['children']=[a for j in n.get('children',[]) if (a:=node(j)) is not None];return r
 trees=[node(i) for i in d['scenes'][d.get('scene',0)]['nodes']]
 return trees,count,excluded
before=load(sys.argv[1]);after=load(sys.argv[2] if len(sys.argv)>2 else root/'model/jaipur-first-floor.glb')
a,ca,ea=signature(before);b,cb,eb=signature(after)
result={'date':'2026-11-29','passed':a==b,'beforeSha256':hashlib.sha256(before[0]).hexdigest(),'afterSha256':hashlib.sha256(after[0]).hexdigest(),'unchangedNodesBefore':ca,'unchangedNodesAfter':cb,'method':'Canonical unaffected scene tree: exact local transforms, raw position/normal/UV/index bytes and material definitions; ignores scene metadata and buffer offsets.','excludedBefore':ea,'excludedAfter':eb,'limit':('D-038 excludes only the canopy mesh. All other counter parts, living/kitchen ceilings, fittings, sofa, TV, puja, bedrooms and architectural branches are compared exactly.' if canopy_only else 'Excludes only D-037 counter, five living ceiling meshes, living fan transform, four rope washes and eight living fitting components (plus legacy ledge/contact nodes if present). All bedrooms, kitchen, TV, puja, sofa and architectural branches are compared exactly.')}
out=Path(sys.argv[3] if len(sys.argv)>3 else root/'model/bedroom-3-preservation-checks.json');out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2));sys.exit(0 if result['passed'] else 1)
