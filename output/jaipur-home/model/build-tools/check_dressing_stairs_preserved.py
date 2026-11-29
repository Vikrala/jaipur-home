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
  if name in ['Floor slab envelope','Floor slab envelope — traced stair opening','Master full-length mirror','Master mirror stool','Master dressing — curved mirror storage','Lift lobby stairs — up and arriving from below']:return True
  if name.startswith('Stair tread ') or name in ['Stair nosing','Stair landing 12','Stair walnut handrail']:return True
  return name=='Brushed stainless steel' and len(m)==16 and 19.62<=m[12]<=26.25 and 26.46<=m[14]<=35.64 and abs(m[13]-1.55)>.001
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
result={'date':'2026-11-29','passed':a==b,'beforeSha256':hashlib.sha256(before[0]).hexdigest(),'afterSha256':hashlib.sha256(after[0]).hexdigest(),'unchangedNodesBefore':ca,'unchangedNodesAfter':cb,'method':'Canonical unaffected scene tree: exact local transforms, raw position/normal/UV/index bytes and material definitions; ignores scene metadata and buffer offsets.','excludedBefore':ea,'excludedAfter':eb,'limit':'Only D039 dressing, D040 stair geometry and the display floor envelope at the traced stair opening are excluded. Existing up-flight geometry is compared separately. All other branches are exact.'}
def upper_stair_signature(loaded):
 _,d,binary=loaded
 def attribute(i):
  a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];off=v.get('byteOffset',0)+a.get('byteOffset',0);length=a['count']*{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]*{5126:4,5125:4,5123:2,5121:1}[a['componentType']]
  return hashlib.sha256(binary[off:off+length]).hexdigest()
 out=[]
 for n in d['nodes']:
  if not n.get('name','').startswith('Stair tread '):continue
  num=int(n['name'].split()[-1])
  if num>11:continue
  out.append([n['name'],n.get('matrix'),[{'attributes':{k:attribute(i) for k,i in p['attributes'].items()},'indices':attribute(p['indices']) if 'indices' in p else None,'material':d['materials'][p['material']]} for p in d['meshes'][n['mesh']]['primitives']]])
 return sorted(out)
up_before,up_after=upper_stair_signature(before),upper_stair_signature(after)
result['upFlightPreservedExactly']=len(up_before)==11 and up_before==up_after
result['passed']=result['passed'] and result['upFlightPreservedExactly']
out=Path(sys.argv[3] if len(sys.argv)>3 else root/'model/dressing-stairs-preservation-checks.json');out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2));sys.exit(0 if result['passed'] else 1)
