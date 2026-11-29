// D-050 targeted GLB rebuild: bedsides (master, Bedroom 2, Bedroom 3), master hidden locker, Bedroom 2 study unit
// and the living sofa service plank are re-evaluated from model/interior.js; bedside charging panels and the sofa
// south-end panel are re-positioned. Run AFTER rebuild_counter_kitchen.cjs (counter + store shelves).
// Other baked branches are preserved byte-for-byte apart from buffer compaction.
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),file=path.join(root,'model/jaipur-first-floor.glb');
const T=require(path.join(root,'model/three.min.js')),source=fs.readFileSync(path.join(root,'model/interior.js'),'utf8');
const raw=fs.readFileSync(file),jsonLength=raw.readUInt32LE(12),doc=JSON.parse(raw.toString('utf8',20,20+jsonLength));
const binAt=20+jsonLength,oldBinary=raw.subarray(binAt+8,binAt+8+raw.readUInt32LE(binAt));
const parts=[oldBinary];let byteLength=oldBinary.length;
function bytes(data,target){const pad=(4-byteLength%4)%4;if(pad){parts.push(Buffer.alloc(pad));byteLength+=pad;}const buffer=Buffer.from(data.buffer,data.byteOffset,data.byteLength),i=doc.bufferViews.length;doc.bufferViews.push({buffer:0,byteOffset:byteLength,byteLength:buffer.length,...(target?{target}:{})});parts.push(buffer);byteLength+=buffer.length;return i;}
function attribute(a,type){const array=a.array,componentType=type==='SCALAR'?(array.BYTES_PER_ELEMENT===4?5125:array.BYTES_PER_ELEMENT===2?5123:5121):5126;const r={bufferView:bytes(array,type==='SCALAR'?34963:34962),componentType,count:a.count,type};if(type==='VEC3'){r.min=[Infinity,Infinity,Infinity];r.max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<a.count;i++)for(let k=0;k<3;k++){const v=array[i*3+k];r.min[k]=Math.min(r.min[k],v);r.max[k]=Math.max(r.max[k],v);}}return doc.accessors.push(r)-1;}

// ---- evaluate the affected source lines without WebGL
const c=require('./evaluate_living_counter.cjs')(T).context;
const material=(name,mapped=false,bevel=false,grain=false)=>{const m=new T.MeshStandardMaterial();m.name=name;m.userData={bevel,grain};if(mapped)m.map=new T.Texture();return m;};
c.granite=material('Sealed dark granite',true);c.oak=material('Walnut laminate',true,true,true);
c.feature=()=>{};c.switchPanel=()=>{};c.furniture=[];c.colliders=[];
const lines=source.split('\n');
const line=start=>{const l=lines.find(x=>x.startsWith(start));if(!l)throw Error('Missing line '+start);return l+'\n';};
function block(start,endExclusive){const a=source.indexOf(start),b=source.indexOf(endExclusive,a);if(a<0||b<0)throw Error('Source boundary changed '+start);return source.slice(a,b);}
const code=[
 line('const px='),
 block('function cabinet(name,','function bed(name,'),
 line('const masterShift='),
 line('const masterBedsideW='),line('for(const z of masterBedsideZ)'),
 block("{const lk=new T.Group();lk.name='Master hidden locker","curtain('Master rear curtains'"),
 line('const b2ShiftPdf='),line('bedside(px(b2LeftTablePdfX)'),
 (()=>{const a=source.indexOf('{const sx=18.6865,'),e="switchPanel('Bedroom 2 study unit power/data',sx,3.3,12.61,Math.PI,3,true);}",b=source.indexOf(e,a);if(a<0||b<0)throw Error('Study source boundary changed');return source.slice(a,b+e.length);})(),
 line('const bedroom3BedsideW='),line('for(const z of bedroom3BedsideZ)bedside'),
 block('const sofaBoardX=','sofaControlPanel(').replace(/\n(box\(returnBoardLen|box\(returnBoardLen-)[^\n]*/g,''),
].join('\n');
c.livingCounterLayout=require('./evaluate_living_counter.cjs')(T).layout;c.returnBackZ=undefined;
// returnBackZ is defined with the sofa; read it from source.
const rb=lines.find(l=>/(^|[,\s])returnBackZ=/.test(l));if(!rb)throw Error('returnBackZ not found');
const rbExpr=rb.match(/returnBackZ=([^,;]+)/)[1];
c.building=new T.Group();
vm.runInContext('const sofaDepth=2.83,returnZ=22.655;const returnBackZ='+rbExpr+';\n'+code+'\n;globalThis.out={masterBedsideZ,masterBedsideX,bedroom3BedsideZ,bedroom3BedsideX,sofaBoardEnd};',c);
const built=c.building.children,out=c.out;
const wanted=['Bedside drawer','Master hidden locker (concealed inside NW bedside)','Bedroom 2 study unit','Walnut sofa service band','Walnut sofa top plank','Shielded sofa wall-wash LED'];
const counts={};for(const o of built)counts[o.name]=(counts[o.name]||0)+1;
if(counts['Bedside drawer']!==5||counts['Bedroom 2 study unit']!==1||counts['Master hidden locker (concealed inside NW bedside)']!==1||counts['Walnut sofa service band']!==1)throw Error('Unexpected evaluated set '+JSON.stringify(counts));
for(const o of built)if(!wanted.includes(o.name))throw Error('Unexpected evaluated object '+o.name);

// ---- remove the old branches (direct children of the scene root only)
const sceneRoot=doc.nodes[doc.scenes[doc.scene||0].nodes[0]],removed=new Set();
function removeTree(i){if(removed.has(i))return;removed.add(i);for(const ch of doc.nodes[i].children||[])removeTree(ch);}
let oldCount=0;for(const i of sceneRoot.children)if(wanted.includes(doc.nodes[i].name)){removeTree(i);oldCount++;}
if(oldCount!==built.length)throw Error(`Old/new count mismatch ${oldCount}/${built.length}`);
sceneRoot.children=sceneRoot.children.filter(i=>!removed.has(i));

// ---- move wall panels (unnamed groups) by matching their old translation
const ft=v=>v;function tr(n){return n.matrix?[n.matrix[12],n.matrix[13],n.matrix[14]]:(n.translation||[0,0,0]);}
function setTr(n,p){if(n.matrix){n.matrix[12]=p[0];n.matrix[13]=p[1];n.matrix[14]=p[2];}else n.translation=p;}
const px=p=>(p-192.36)/16,pz=p=>(p-74.88)/16,oldMasterShift=3.70;
const moves=[
 {label:'Master bedside charging N',from:[px(206.2),2.05,pz(174.4)+oldMasterShift],to:[.75+.019,2.05,out.masterBedsideZ[0]]},
 {label:'Master bedside charging S',from:[px(206.2),2.05,pz(294.6)+oldMasterShift],to:[.75+.019,2.05,out.masterBedsideZ[1]]},
 {label:'Bedroom 2 left bedside charging',from:[px(410.4+28.24),2,pz(82.5)],to:[px(410.4+28.24),2,.375+.019]},
 {label:'Bedroom 3 bedside charging N',from:[px(446),2.0,pz(773)],to:[15.75+.019,2.0,out.bedroom3BedsideZ[0]]},
 {label:'Bedroom 3 bedside charging S',from:[px(446),2.0,pz(883)],to:[15.75+.019,2.0,out.bedroom3BedsideZ[1]]},
 {label:'Sofa south-end charging',from:[6.89,2.19,34.84-.03-.46],to:[6.89,2.19,out.sofaBoardEnd-.46]},
];
const moveReport=[];
for(const m of moves){const hits=sceneRoot.children.filter(i=>{const p=tr(doc.nodes[i]);return Math.hypot(p[0]-m.from[0],p[1]-m.from[1],p[2]-m.from[2])<.004;});
 if(hits.length!==1)throw Error(`Panel match for ${m.label}: ${hits.length}`);setTr(doc.nodes[hits[0]],m.to);moveReport.push({...m,node:hits[0]});}

// ---- append evaluated objects
const materialIndex=new Map();doc.materials.forEach((m,i)=>{if(!materialIndex.has(m.name))materialIndex.set(m.name,i);});
const geometryCache=new Map();
function appendObject(object){
 object.updateMatrix();const node={name:object.name,matrix:object.matrix.toArray()},index=doc.nodes.push(node)-1;
 if(Object.keys(object.userData||{}).length)node.extras=object.userData;
 if(object.isMesh){const m=materialIndex.get(object.material.name);if(m===undefined)throw Error('Material not in GLB '+object.material.name);const key=object.geometry.uuid+':'+m;
  if(!geometryCache.has(key)){const g=object.geometry;if(!g.attributes.normal)g.computeVertexNormals();const primitive={attributes:{POSITION:attribute(g.attributes.position,'VEC3'),NORMAL:attribute(g.attributes.normal,'VEC3')},material:m};if(g.attributes.uv)primitive.attributes.TEXCOORD_0=attribute(g.attributes.uv,'VEC2');if(g.index)primitive.indices=attribute(g.index,'SCALAR');geometryCache.set(key,doc.meshes.push({name:object.name,primitives:[primitive]})-1);}node.mesh=geometryCache.get(key);}
 if(object.children.length)node.children=object.children.map(appendObject);return index;
}
sceneRoot.children.push(...built.slice().map(appendObject));

// ---- compact (same procedure as rebuild_counter_kitchen.cjs)
const live=new Set();function visit(i){if(live.has(i))return;live.add(i);for(const ch of doc.nodes[i].children||[])visit(ch);}for(const scene of doc.scenes)for(const i of scene.nodes)visit(i);
// keep any pre-existing unparented nodes untouched in count terms: only drop the removed branches
for(let i=0;i<doc.nodes.length;i++)if(!removed.has(i))live.add(i);
const nodeMap=new Map(),liveNodes=[];for(let i=0;i<doc.nodes.length;i++)if(live.has(i)){nodeMap.set(i,liveNodes.length);liveNodes.push(doc.nodes[i]);}
for(const n of liveNodes)if(n.children)n.children=n.children.map(i=>nodeMap.get(i));for(const scene of doc.scenes)scene.nodes=scene.nodes.map(i=>nodeMap.get(i));doc.nodes=liveNodes;
const combined=Buffer.concat(parts),meshUsed=new Set(doc.nodes.filter(n=>n.mesh!==undefined).map(n=>n.mesh));
const meshMap=new Map(),newMeshes=[];for(const i of [...meshUsed].sort((a,b)=>a-b)){meshMap.set(i,newMeshes.length);newMeshes.push(doc.meshes[i]);}for(const n of doc.nodes)if(n.mesh!==undefined)n.mesh=meshMap.get(n.mesh);doc.meshes=newMeshes;
const accessUsed=new Set();for(const mesh of doc.meshes)for(const p of mesh.primitives){Object.values(p.attributes).forEach(i=>accessUsed.add(i));if(p.indices!==undefined)accessUsed.add(p.indices);for(const t of p.targets||[])Object.values(t).forEach(i=>accessUsed.add(i));}
const accessMap=new Map(),newAccess=[];for(const i of [...accessUsed].sort((a,b)=>a-b)){accessMap.set(i,newAccess.length);newAccess.push(doc.accessors[i]);}for(const mesh of doc.meshes)for(const p of mesh.primitives){for(const k in p.attributes)p.attributes[k]=accessMap.get(p.attributes[k]);if(p.indices!==undefined)p.indices=accessMap.get(p.indices);for(const t of p.targets||[])for(const k in t)t[k]=accessMap.get(t[k]);}doc.accessors=newAccess;
const viewUsed=new Set();for(const a of doc.accessors){if(a.bufferView!==undefined)viewUsed.add(a.bufferView);}for(const image of doc.images||[])if(image.bufferView!==undefined)viewUsed.add(image.bufferView);
const viewMap=new Map(),newViews=[],binaryParts=[];let offset=0;
for(const i of [...viewUsed].sort((a,b)=>a-b)){const old=doc.bufferViews[i],pad=(4-offset%4)%4;if(pad){binaryParts.push(Buffer.alloc(pad));offset+=pad;}viewMap.set(i,newViews.length);newViews.push({...old,buffer:0,byteOffset:offset});binaryParts.push(combined.subarray(old.byteOffset||0,(old.byteOffset||0)+old.byteLength));offset+=old.byteLength;}
for(const a of doc.accessors)if(a.bufferView!==undefined)a.bufferView=viewMap.get(a.bufferView);for(const image of doc.images||[])if(image.bufferView!==undefined)image.bufferView=viewMap.get(image.bufferView);doc.bufferViews=newViews;doc.buffers=[{byteLength:offset}];
doc.extras={...doc.extras,layoutFixesRebuild:{date:'2026-11-29',decision:'D-050',sourceSha256:crypto.createHash('sha256').update(source).digest('hex'),method:'Bedsides, master locker, Bedroom 2 study unit and sofa service plank re-evaluated from source; six wall panels re-positioned; other branches preserved'}};
const json=Buffer.from(JSON.stringify(doc)),jsonPad=Buffer.alloc((4-json.length%4)%4,0x20),bin=Buffer.concat(binaryParts),binPad=Buffer.alloc((4-bin.length%4)%4),header=Buffer.alloc(20),binHeader=Buffer.alloc(8);
header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+jsonPad.length+bin.length+binPad.length,8);header.writeUInt32LE(json.length+jsonPad.length,12);header.write('JSON',16);binHeader.writeUInt32LE(bin.length+binPad.length);binHeader.write('BIN\0',4);
fs.writeFileSync(file,Buffer.concat([header,json,jsonPad,binHeader,bin,binPad]));
console.log(JSON.stringify({bytes:fs.statSync(file).size,nodes:doc.nodes.length,replacedBranches:oldCount,removedNodes:removed.size,panelsMoved:moveReport.map(m=>m.label)},null,1));
