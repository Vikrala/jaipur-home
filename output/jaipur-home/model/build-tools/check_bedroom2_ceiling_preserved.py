"""Compare unaffected GLB scene branches by transforms, material definitions and raw mesh attributes.
Usage: python3 check_preserved_scene.py BEFORE.glb [AFTER.glb] [REPORT.json]
D-043 exclusion set covers only the replaced Bedroom2 ceiling and ceiling fixtures.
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
  if name in ['Bedroom 2 reference false ceiling','Bedroom 2 twin-curve false ceiling','Bedroom 2 ceiling fixtures']:return True
  if name.startswith('Bedroom 2 flowing PoP rib ') or name=='Bedroom 2 rectangular recessed warm cove' or name.startswith('bedroom-2 ') and ('dropped band' in name or 'inset ceiling line' in name):return True
  if len(m)!=16:return False
  points=[((x-192.36)/16,(z-74.88)/16) for x,z in [(474,220),(407,171),(548,171),(407,240),(552,240)]]
  if name in ['Ivory skirting and trim','Warm diffused light'] and any(abs(m[12]-x)<1e-6 and abs(m[14]-z)<1e-6 and 9.6<m[13]<9.8 for x,z in points):return True
  return not name and abs(m[12]-(474+28.24-192.36)/16)<1e-6 and abs(m[14]-(155-74.88)/16)<1e-6 and abs(m[13]-8.7)<1e-6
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
result={'date':'2026-11-29','passed':a==b,'beforeSha256':hashlib.sha256(before[0]).hexdigest(),'afterSha256':hashlib.sha256(after[0]).hexdigest(),'unchangedNodesBefore':ca,'unchangedNodesAfter':cb,'method':'Canonical unaffected scene tree: exact local transforms, raw position/normal/UV/index bytes and material definitions; ignores scene metadata and buffer offsets.','excludedBefore':ea,'excludedAfter':eb,'limit':'Excludes only replaced Bedroom2 ceiling, centre light, fan and four downlight pairs. Bedroom2 bed/wardrobes/mirrors and all other rooms, stairs, counter and architecture are compared exactly.'}
out=Path(sys.argv[3] if len(sys.argv)>3 else root/'model/bedroom-2-ceiling-preservation-checks.json');out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2));sys.exit(0 if result['passed'] else 1)
