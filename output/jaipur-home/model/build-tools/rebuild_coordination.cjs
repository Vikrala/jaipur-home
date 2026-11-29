// Rebuild affected source-defined geometry/transforms while preserving the full GLB's baked materials.
// This path is used when a browser/WebGL export is unavailable. It never changes architectural nodes.
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),file=path.join(root,'model/jaipur-first-floor.glb');
const {meshes,source}=require('./export_ceilings_offline.cjs');
const raw=fs.readFileSync(file),jsonLength=raw.readUInt32LE(12),doc=JSON.parse(raw.toString('utf8',20,20+jsonLength));
if(raw.toString('ascii',0,4)!=='glTF'||raw.readUInt32LE(8)!==raw.length||doc.animations?.length||doc.skins?.length||doc.buffers.length!==1)throw Error('Unsupported base GLB');
const binAt=20+jsonLength,oldBinary=raw.subarray(binAt+8,binAt+8+raw.readUInt32LE(binAt));
const parts=[oldBinary];let byteLength=oldBinary.length;
function bytes(data,target){const pad=(4-byteLength%4)%4;if(pad){parts.push(Buffer.alloc(pad));byteLength+=pad;}const buffer=Buffer.from(data.buffer,data.byteOffset,data.byteLength),i=doc.bufferViews.length;doc.bufferViews.push({buffer:0,byteOffset:byteLength,byteLength:buffer.length,...(target?{target}:{})});parts.push(buffer);byteLength+=buffer.length;return i;}
function attribute(a,type){const array=a.array,componentType=type==='SCALAR'?(array.BYTES_PER_ELEMENT===4?5125:array.BYTES_PER_ELEMENT===2?5123:5121):5126;const r={bufferView:bytes(array,type==='SCALAR'?34963:34962),componentType,count:a.count,type};if(type==='VEC3'){r.min=[Infinity,Infinity,Infinity];r.max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<a.count;i++)for(let k=0;k<3;k++){const v=array[i*3+k];r.min[k]=Math.min(r.min[k],v);r.max[k]=Math.max(r.max[k],v);}}return doc.accessors.push(r)-1;}
const changed=[];
for(const object of meshes.filter(m=>/^(Living false ceiling|Drawing room recessed veined amber onyx ring|Drawing room level white centre field|Drawing room (outer|inner) shadow reveal|Master softly curved PoP centre|Master curved warm cove|Bedroom 3 (outer|inner) (rounded PoP band|concealed warm band edge))$/.test(m.name))){
 const nodes=doc.nodes.filter(n=>n.name===object.name);if(nodes.length!==1)throw Error('Expected one geometry node: '+object.name);
 const node=nodes[0],old=doc.meshes[node.mesh].primitives[0],geometry=object.geometry;
 if(!geometry.attributes.normal)geometry.computeVertexNormals();
 const primitive={attributes:{POSITION:attribute(geometry.attributes.position,'VEC3'),NORMAL:attribute(geometry.attributes.normal,'VEC3')},material:old.material};
 if(geometry.index)primitive.indices=attribute(geometry.index,'SCALAR');
 if(geometry.attributes.uv)primitive.attributes.TEXCOORD_0=attribute(geometry.attributes.uv,'VEC2');
 node.mesh=doc.meshes.push({name:object.name,primitives:[primitive]})-1;object.updateMatrix();node.matrix=object.matrix.toArray();
 node.extras={...node.extras,...object.userData};changed.push(object.name);
}
if(changed.length!==11)throw Error('Expected eleven affected ceiling meshes');
const master=source.slice(source.indexOf('function buildMasterWardrobe(){'),source.indexOf('const masterWardrobe=buildMasterWardrobe();'));
const declarations=master.slice(master.indexOf('const Z0='),master.indexOf('const doorBottom='));
const position=master.match(/main\.position\.set\(([^)]+)\)/)[1];
const wardrobe=vm.runInNewContext(declarations+'const W=2*bay,D=1.84;['+position+']',{ceilingLevels:{master:9.78}});
const positions=[['Master wardrobes 2–3 — sliding',wardrobe]];
for(const [name,pos] of positions){const nodes=doc.nodes.filter(n=>n.name===name);if(nodes.length!==1)throw Error('Expected one transform: '+name);const n=nodes[0];if(n.matrix){n.matrix[12]=pos[0];n.matrix[13]=pos[1];n.matrix[14]=pos[2];}else n.translation=pos;}
const lamp=source.match(/\{const x=([\d.]+),z=([\d.]+),h=9\.62;\s*cylinder\(\.40/);
if(!lamp)throw Error('Master panel surface-light source changed');
for(const [name,oldName,y] of [['Master curved panel surface light trim','Ivory skirting and trim',9.59],['Master curved panel surface light LED','Warm diffused light',9.555]]){
 const candidates=doc.nodes.filter(n=>n.name===name||(n.name===oldName&&n.matrix&&Math.abs(n.matrix[12]-7.55)<1e-6&&Math.abs(n.matrix[14]-13.75)<1e-6&&Math.abs(n.matrix[13]-y)<1e-6));
 if(candidates.length!==1)throw Error('Expected one master panel light: '+name);const n=candidates[0];n.name=name;n.matrix[12]=+lamp[1];n.matrix[13]=y;n.matrix[14]=+lamp[2];
}
const sceneRoot=doc.nodes[doc.scenes[doc.scene||0].nodes[0]];
sceneRoot.extras={...sceneRoot.extras,master:source.match(/,master:'([^']*)'/)[1]};
// Re-evaluate the complete authorised Bedroom 3 wall run, removing superseded store/shelf/table groups.
const b3=require('./evaluate_bedroom3.cjs')(require('./export_ceilings_offline.cjs').T),removed=new Set();
function removeTree(i){if(removed.has(i))return;removed.add(i);for(const child of doc.nodes[i].children||[])removeTree(child);}
doc.nodes.forEach((n,i)=>{const m=n.matrix||[];
 if(/^Bedroom 3 (north wardrobe|south wardrobe|north corner wardrobe|south corner wardrobe|store 2 ft|store mirror|open shelf|bridge loft above iron table|folding iron table|iron table socket)/.test(n.name||'')||
  n.name==='Bedroom 3 front curtains'||n.name==='Stair walnut handrail'||n.name==='Bedroom 3 ceiling fan'||/^Bedroom 3 (hanging cluster|hanging light cluster|table ceiling light)/.test(n.name||'')||
  (n.name==='Walnut laminate'&&n.mesh!==undefined&&doc.meshes[n.mesh].primitives.some(p=>{const a=doc.accessors[p.attributes.POSITION];return a.min&&a.max&&Math.abs(a.min[2]-26.43644)<.001&&Math.abs(a.max[2]-39.53933)<.001;}))||
  (!n.name&&Math.abs(m[12]-26.2)<1e-6&&Math.abs(m[13]-2)<1e-6&&Math.abs(m[14]-46.75)<1e-6))removeTree(i);
});
for(const n of doc.nodes)if(n.children)n.children=n.children.filter(i=>!removed.has(i));
const materialIndex=new Map();doc.materials.forEach((m,i)=>{if(!materialIndex.has(m.name))materialIndex.set(m.name,i);});
const geometryCache=new Map();
function appendObject(object){
 object.updateMatrix();const node={name:object.name,matrix:object.matrix.toArray()},index=doc.nodes.push(node)-1;
 if(Object.keys(object.userData||{}).length)node.extras=object.userData;
 if(object.isMesh){let m=materialIndex.get(object.material.name);if(m===undefined){const material=object.material;if(material.map)throw Error('New mapped material requires a texture bake '+material.name);m=doc.materials.push({name:material.name,pbrMetallicRoughness:{baseColorFactor:[...material.color.toArray(),material.opacity],metallicFactor:material.metalness,roughnessFactor:material.roughness},doubleSided:material.side===2})-1;materialIndex.set(material.name,m);}const key=object.geometry.uuid+':'+m;
  if(!geometryCache.has(key)){const g=object.geometry;if(!g.attributes.normal)g.computeVertexNormals();const primitive={attributes:{POSITION:attribute(g.attributes.position,'VEC3'),NORMAL:attribute(g.attributes.normal,'VEC3')},material:m};if(g.attributes.uv)primitive.attributes.TEXCOORD_0=attribute(g.attributes.uv,'VEC2');if(g.index)primitive.indices=attribute(g.index,'SCALAR');geometryCache.set(key,doc.meshes.push({name:object.name,primitives:[primitive]})-1);}node.mesh=geometryCache.get(key);
 }
 if(object.children.length)node.children=object.children.map(appendObject);return index;
}
const b3Roots=b3.building.children.map(appendObject);sceneRoot.children.push(...b3Roots);
const legacyFittingPixels=[[552,830],[478,745],[563,765],[480,914],[555,914]];
for(const [i,fitting] of b3.layout.ceilingFittings.entries()){
 const [px,pz]=legacyFittingPixels[i+1],oldX=(px-192.36)/16,oldZ=(pz-74.88)/16;
 for(const [suffix,oldName,dy] of [['trim','Ivory skirting and trim',fitting.kind==='surface'?.04:.025],['LED','Warm diffused light',fitting.kind==='surface'?.09:.056]]){
  const name=fitting.name+' '+suffix,y=9.78-dy,candidates=doc.nodes.filter(n=>n.name===name||(n.name===oldName&&n.matrix&&Math.abs(n.matrix[12]-oldX)<1e-6&&Math.abs(n.matrix[13]-y)<1e-6&&Math.abs(n.matrix[14]-oldZ)<1e-6));
  if(candidates.length!==1)throw Error('Expected one Bedroom3 fitting '+name);const n=candidates[0];n.name=name;n.matrix[12]=fitting.x;n.matrix[13]=y;n.matrix[14]=fitting.z;
 }
}
sceneRoot.extras.bedroom_3=source.match(/,bedroom_3:'([^']*)'/)[1];sceneRoot.extras.bedroom_3_layout=b3.layout;
// D-036 counter: replace only its old/current branch and the old anonymous contact plane.
const counter=require('./evaluate_living_counter.cjs')(require('./export_ceilings_offline.cjs').T),counterRemoved=new Set();
function removeCounterTree(i){counterRemoved.add(i);for(const c of doc.nodes[i].children||[])removeCounterTree(c);}
doc.nodes.forEach((n,i)=>{const m=n.matrix||[];if(n.name==='Kitchen-living ledge — R-019'||n.name==='Living-kitchen walnut counter and canopy'||(!n.name&&Math.abs(m[12]-8.5)<1e-6&&Math.abs(m[13]-.026)<1e-6&&Math.abs(m[14]-35.824251968503944)<1e-6))removeCounterTree(i);});
for(const n of doc.nodes)if(n.children)n.children=n.children.filter(i=>!counterRemoved.has(i));
sceneRoot.children.push(appendObject(counter.counter.group));
const fanNodes=doc.nodes.filter(n=>n.name==='Drawing room centre ceiling fan'||(!n.name&&n.matrix&&Math.abs(n.matrix[12]-13)<1e-6&&Math.abs(n.matrix[13]-8.7)<1e-6&&Math.abs(n.matrix[14]-29.65)<1e-6));
if(fanNodes.length!==1)throw Error('Expected one living fan');fanNodes[0].name='Drawing room centre ceiling fan';fanNodes[0].matrix[14]=counter.layout.fanZ;fanNodes[0].matrix[13]=counter.layout.ceilingY-1.08;
const washNodes=doc.nodes.filter(n=>n.name==='Drawing room concealed rope-light wash');if(washNodes.length!==4)throw Error('Expected four rope-light sources');
washNodes.forEach((n,i)=>{n.matrix[12]=counter.layout.ropeWashes[i][0];n.matrix[14]=counter.layout.ropeWashes[i][1];n.matrix[13]=counter.layout.ropeY;});
// D-037: keep all four living fittings attached to the lowered common ceiling level.
for(const [i,[x,z]] of counter.layout.downlightPixels.map(([x,z])=>[(x-192.36)/16,(z-74.88)/16]).entries()){
 for(const [suffix,oldName,dy] of [['trim','Ivory skirting and trim',.025],['LED','Warm diffused light',.056]]){
  const name='Living perimeter downlight '+(i+1)+' '+suffix,nodes=doc.nodes.filter(n=>n.name===name||(n.name===oldName&&n.matrix&&Math.abs(n.matrix[12]-x)<1e-6&&Math.abs(n.matrix[14]-z)<1e-6&&Math.abs(n.matrix[13]-(9.78-dy))<1e-6));
  if(nodes.length!==1)throw Error('Expected one living fitting '+name);nodes[0].name=name;nodes[0].matrix[13]=counter.layout.ceilingY-dy;
 }
}
sceneRoot.extras.living_counter_layout=counter.layout;sceneRoot.extras.r019='D-038 canopy curve at outer top shelf edge; common kitchen/living ceiling level and rounded exposed counter/canopy edges; walnut and ivory living counter; full-depth kitchen-facing cupboard and three equal drawers; west-wall canopy towards puja; amber ceiling retained; site supports/hardware/services pending';
const live=new Set();function visit(i){if(live.has(i))return;live.add(i);for(const child of doc.nodes[i].children||[])visit(child);}for(const scene of doc.scenes)for(const i of scene.nodes)visit(i);
const nodeMap=new Map(),liveNodes=[];for(let i=0;i<doc.nodes.length;i++)if(live.has(i)){nodeMap.set(i,liveNodes.length);liveNodes.push(doc.nodes[i]);}
for(const n of liveNodes)if(n.children)n.children=n.children.map(i=>nodeMap.get(i));for(const scene of doc.scenes)scene.nodes=scene.nodes.map(i=>nodeMap.get(i));doc.nodes=liveNodes;
// Compact replaced meshes/accessors/buffer views, so repeat builds cannot accumulate stale geometry.
const combined=Buffer.concat(parts),meshUsed=new Set(doc.nodes.filter(n=>n.mesh!==undefined).map(n=>n.mesh));
const meshMap=new Map(),newMeshes=[];for(const i of [...meshUsed].sort((a,b)=>a-b)){meshMap.set(i,newMeshes.length);newMeshes.push(doc.meshes[i]);}for(const n of doc.nodes)if(n.mesh!==undefined)n.mesh=meshMap.get(n.mesh);doc.meshes=newMeshes;
const accessUsed=new Set();for(const mesh of doc.meshes)for(const p of mesh.primitives){Object.values(p.attributes).forEach(i=>accessUsed.add(i));if(p.indices!==undefined)accessUsed.add(p.indices);for(const target of p.targets||[])Object.values(target).forEach(i=>accessUsed.add(i));}
const accessMap=new Map(),newAccess=[];for(const i of [...accessUsed].sort((a,b)=>a-b)){accessMap.set(i,newAccess.length);newAccess.push(doc.accessors[i]);}for(const mesh of doc.meshes)for(const p of mesh.primitives){for(const k in p.attributes)p.attributes[k]=accessMap.get(p.attributes[k]);if(p.indices!==undefined)p.indices=accessMap.get(p.indices);for(const target of p.targets||[])for(const k in target)target[k]=accessMap.get(target[k]);}doc.accessors=newAccess;
const viewUsed=new Set();for(const a of doc.accessors){if(a.sparse)throw Error('Sparse accessor unsupported');if(a.bufferView!==undefined)viewUsed.add(a.bufferView);}for(const image of doc.images||[])if(image.bufferView!==undefined)viewUsed.add(image.bufferView);
const viewMap=new Map(),newViews=[],binaryParts=[];let offset=0;
for(const i of [...viewUsed].sort((a,b)=>a-b)){const old=doc.bufferViews[i],pad=(4-offset%4)%4;if(pad){binaryParts.push(Buffer.alloc(pad));offset+=pad;}viewMap.set(i,newViews.length);newViews.push({...old,buffer:0,byteOffset:offset});binaryParts.push(combined.subarray(old.byteOffset||0,(old.byteOffset||0)+old.byteLength));offset+=old.byteLength;}
for(const a of doc.accessors)if(a.bufferView!==undefined)a.bufferView=viewMap.get(a.bufferView);for(const image of doc.images||[])if(image.bufferView!==undefined)image.bufferView=viewMap.get(image.bufferView);doc.bufferViews=newViews;doc.buffers=[{byteLength:offset}];
const hash=crypto.createHash('sha256').update(source).digest('hex');doc.extras={...doc.extras,sourceCoordinationRebuild:{sourceSha256:hash,geometryNodes:changed,transforms:positions,method:'Source-evaluated ceiling geometry and placements; remaining baked scene preserved; stale mesh buffers compacted'}};
const json=Buffer.from(JSON.stringify(doc)),jsonPad=Buffer.alloc((4-json.length%4)%4,0x20),bin=Buffer.concat(binaryParts),binPad=Buffer.alloc((4-bin.length%4)%4),header=Buffer.alloc(20),binHeader=Buffer.alloc(8);
header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+jsonPad.length+bin.length+binPad.length,8);header.writeUInt32LE(json.length+jsonPad.length,12);header.write('JSON',16);binHeader.writeUInt32LE(bin.length+binPad.length);binHeader.write('BIN\0',4);
fs.writeFileSync(file,Buffer.concat([header,json,jsonPad,binHeader,bin,binPad]));
console.log(JSON.stringify({glbBytes:fs.statSync(file).size,changedGeometry:changed,sourcePlacements:positions,sourceSha256:hash,nodes:doc.nodes.length,meshes:doc.meshes.length},null,2));

// Keep later reference dressing/stair geometry current too.
require('./rebuild_dressing_stairs.cjs');
