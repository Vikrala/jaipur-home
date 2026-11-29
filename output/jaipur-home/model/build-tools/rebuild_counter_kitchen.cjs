// Targeted D-047 rebuild of maintained kitchen additions, fridge upper units and platform-depth kitchen lofts.
// Rebuild affected source-defined geometry/transforms while preserving the full GLB's baked materials.
// This path is used when a browser/WebGL export is unavailable. It never changes architectural nodes.
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),file=path.join(root,'model/jaipur-first-floor.glb');
const T=require(path.join(root,'model/three.min.js')),source=fs.readFileSync(path.join(root,'model/interior.js'),'utf8');
const raw=fs.readFileSync(file),jsonLength=raw.readUInt32LE(12),doc=JSON.parse(raw.toString('utf8',20,20+jsonLength));
if(raw.toString('ascii',0,4)!=='glTF'||raw.readUInt32LE(8)!==raw.length||doc.animations?.length||doc.skins?.length||doc.buffers.length!==1)throw Error('Unsupported base GLB');
const binAt=20+jsonLength,oldBinary=raw.subarray(binAt+8,binAt+8+raw.readUInt32LE(binAt));
const parts=[oldBinary];let byteLength=oldBinary.length;
function bytes(data,target){const pad=(4-byteLength%4)%4;if(pad){parts.push(Buffer.alloc(pad));byteLength+=pad;}const buffer=Buffer.from(data.buffer,data.byteOffset,data.byteLength),i=doc.bufferViews.length;doc.bufferViews.push({buffer:0,byteOffset:byteLength,byteLength:buffer.length,...(target?{target}:{})});parts.push(buffer);byteLength+=buffer.length;return i;}
function attribute(a,type){const array=a.array,componentType=type==='SCALAR'?(array.BYTES_PER_ELEMENT===4?5125:array.BYTES_PER_ELEMENT===2?5123:5121):5126;const r={bufferView:bytes(array,type==='SCALAR'?34963:34962),componentType,count:a.count,type};if(type==='VEC3'){r.min=[Infinity,Infinity,Infinity];r.max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<a.count;i++)for(let k=0;k<3;k++){const v=array[i*3+k];r.min[k]=Math.min(r.min[k],v);r.max[k]=Math.max(r.max[k],v);}}return doc.accessors.push(r)-1;}

const evaluated=require('./evaluate_living_counter.cjs')(T),addition=require('./evaluate_kitchen_matka.cjs')(T),fridge=require('./evaluate_fridge_storage.cjs')(T),lofts=require('./evaluate_kitchen_lofts.cjs')(T),store=require('./evaluate_store_shelves.cjs')(T),sceneRoot=doc.nodes[doc.scenes[doc.scene||0].nodes[0]],removed=new Set();
function oldNode(n){return ['Living-kitchen walnut counter and canopy','Kitchen marble partition and matka shelf','Kitchen countertop accessories','Fridge upper storage','Fridge ceiling loft',...lofts.names,'RO corner loft','Window corner loft','Store shelves at architect alcove'].includes(n.name);}
function removeTree(i){if(removed.has(i))return;removed.add(i);for(const c of doc.nodes[i].children||[])removeTree(c);}
doc.nodes.forEach((n,i)=>{if(oldNode(n))removeTree(i);});for(const n of doc.nodes)if(n.children)n.children=n.children.filter(i=>!removed.has(i));
const materialIndex=new Map();doc.materials.forEach((m,i)=>{if(!materialIndex.has(m.name))materialIndex.set(m.name,i);});
const geometryCache=new Map();
function appendObject(object){
 object.updateMatrix();const node={name:object.name,matrix:object.matrix.toArray()},index=doc.nodes.push(node)-1;
 if(Object.keys(object.userData||{}).length)node.extras=object.userData;
 if(object.isMesh){let m=materialIndex.get(object.material.name);if(m===undefined){const material=object.material;if(material.map)throw Error('New mapped material requires a texture bake '+material.name);m=doc.materials.push({name:material.name,pbrMetallicRoughness:{baseColorFactor:[...material.color.toArray(),material.opacity],metallicFactor:material.metalness,roughnessFactor:material.roughness},doubleSided:material.side===2,emissiveFactor:material.emissive.toArray().map(v=>v*material.emissiveIntensity)})-1;materialIndex.set(material.name,m);}const key=object.geometry.uuid+':'+m;
  if(!geometryCache.has(key)){const g=object.geometry;if(!g.attributes.normal)g.computeVertexNormals();const primitive={attributes:{POSITION:attribute(g.attributes.position,'VEC3'),NORMAL:attribute(g.attributes.normal,'VEC3')},material:m};if(g.attributes.uv)primitive.attributes.TEXCOORD_0=attribute(g.attributes.uv,'VEC2');if(g.index)primitive.indices=attribute(g.index,'SCALAR');geometryCache.set(key,doc.meshes.push({name:object.name,primitives:[primitive]})-1);}node.mesh=geometryCache.get(key);
 }
 if(object.children.length)node.children=object.children.map(appendObject);return index;
}

sceneRoot.children.push(appendObject(evaluated.counter.group),appendObject(addition.group),appendObject(addition.decor),...fridge.units.map(appendObject),...lofts.units.map(appendObject),appendObject(store.group));
sceneRoot.extras={...sceneRoot.extras,living_counter_layout:evaluated.layout,kitchen_partition_pot_layout:addition.layout,r019:'D-044:1066.8x600x900mm walnut/ivory counter, one stool and centred pendant; D-038 canopy joint retained',fridge_upper_layout:fridge.layout,kitchen_loft_layout:lofts.layout,store_shelf_layout:store.layout};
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

doc.extras={...doc.extras,counterKitchenRebuild:{date:'2026-11-29',decision:'D-050',sourceSha256:crypto.createHash('sha256').update(source).digest('hex'),method:'Source-evaluated counter, kitchen addition, fridge upper units and D-047 platform-depth lofts replaced; other baked branches preserved'}};
const json=Buffer.from(JSON.stringify(doc)),jsonPad=Buffer.alloc((4-json.length%4)%4,0x20),bin=Buffer.concat(binaryParts),binPad=Buffer.alloc((4-bin.length%4)%4),header=Buffer.alloc(20),binHeader=Buffer.alloc(8);
header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+jsonPad.length+bin.length+binPad.length,8);header.writeUInt32LE(json.length+jsonPad.length,12);header.write('JSON',16);binHeader.writeUInt32LE(bin.length+binPad.length);binHeader.write('BIN\0',4);
fs.writeFileSync(file,Buffer.concat([header,json,jsonPad,binHeader,bin,binPad]));
console.log(JSON.stringify({bytes:fs.statSync(file).size,nodes:doc.nodes.length,removedNodes:removed.size,roots:[evaluated.counter.group.name,addition.group.name,...fridge.units.map(o=>o.name),...lofts.units.map(o=>o.name),store.group.name]},null,2));
