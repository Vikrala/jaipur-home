// D-043: reference contour, connected panel, source/GLB and nominal loft movement checks.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=process.cwd(),T=require(path.join(root,'output/jaipur-home/model/three.min.js'));
const file=fs.readFileSync(path.join(root,'output/jaipur-home/model/jaipur-first-floor.glb'));
if(file.toString('ascii',0,4)!=='glTF'||file.readUInt32LE(8)!==file.length)throw Error('Invalid GLB header');
const len=file.readUInt32LE(12),g=JSON.parse(file.toString('utf8',20,20+len)),binStart=20+len+8;
const types={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array},sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
function attr(i){const a=g.accessors[i],v=g.bufferViews[a.bufferView],C=types[a.componentType],n=sizes[a.type],bytes=a.count*n*C.BYTES_PER_ELEMENT,off=binStart+(v.byteOffset||0)+(a.byteOffset||0);if(v.byteStride&&v.byteStride!==n*C.BYTES_PER_ELEMENT)throw Error('Unsupported strided accessor');return {array:new C(file.buffer.slice(file.byteOffset+off,file.byteOffset+off+bytes)),n};}
const objects=g.nodes.map(n=>{let o;if(n.mesh!==undefined){o=new T.Group();for(const p of g.meshes[n.mesh].primitives){const a=attr(p.attributes.POSITION),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(a.array,a.n));if(p.indices!==undefined){const ix=attr(p.indices);geo.setIndex(new T.BufferAttribute(ix.array,1));}o.add(new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide})));}}else o=new T.Group();o.name=n.name||'';o.userData=n.extras||{};if(n.matrix)new T.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);}return o;});
g.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>objects[i].add(objects[k])));
const scene=new T.Group();for(const i of g.scenes[g.scene||0].nodes)scene.add(objects[i]);scene.updateMatrixWorld(true);



const E=require('./evaluate_bedroom2_ceiling.cjs')(T),L=E.layout,failures=[],assert=(v,m)=>{if(!v)failures.push(m);},near=(a,b,t=1e-6)=>Math.abs(a-b)<t;
function rawAttribute(i){const a=g.accessors[i],v=g.bufferViews[a.bufferView],C=types[a.componentType],off=binStart+(v.byteOffset||0)+(a.byteOffset||0);return file.subarray(off,off+a.count*sizes[a.type]*C.BYTES_PER_ELEMENT);}
let meshChecks=0,matrixChecks=0;
function compare(expected,index){const actual=g.nodes[index];expected.updateMatrix();const matrix=actual.matrix||new T.Matrix4().compose(new T.Vector3(...(actual.translation||[0,0,0])),new T.Quaternion(...(actual.rotation||[0,0,0,1])),new T.Vector3(...(actual.scale||[1,1,1]))).toArray();assert(expected.matrix.toArray().every((v,i)=>Math.abs(v-matrix[i])<1e-7),'Source transform differs: '+expected.name);matrixChecks++;
 if(expected.isMesh){const p=g.meshes[actual.mesh]?.primitives[0];assert(!!p,'Missing GLB mesh '+expected.name);if(p){for(const [key,attr] of [['POSITION',expected.geometry.attributes.position],['NORMAL',expected.geometry.attributes.normal],['TEXCOORD_0',expected.geometry.attributes.uv]])if(attr){const bytes=Buffer.from(attr.array.buffer,attr.array.byteOffset,attr.array.byteLength);assert(p.attributes[key]!==undefined&&rawAttribute(p.attributes[key]).equals(bytes),'Source '+key+' differs: '+expected.name);}assert(g.materials[p.material].name===expected.material.name,'Material differs: '+expected.name);meshChecks++;}}
 assert(expected.children.length===(actual.children||[]).length,'Child count differs: '+expected.name);expected.children.forEach((child,i)=>{if(actual.children?.[i]!==undefined)compare(child,actual.children[i]);});
}

for(const expected of [E.ceiling.group,E.fixtures.group]){const i=g.nodes.findIndex(n=>n.name===expected.name);assert(i>=0,'Missing source branch '+expected.name);if(i>=0)compare(expected,i);}
const find=name=>objects.find(o=>o.name===name),meshes=o=>{const a=[];o.traverse(c=>{if(c.isMesh)a.push(c);});return a;},bounds=o=>new T.Box3().setFromObject(o);
assert(!g.nodes.some(n=>/^Bedroom 2 flowing PoP rib |^Bedroom 2 rectangular recessed warm cove|^bedroom-2 .*dropped band/.test(n.name||'')),'Old wave/drop geometry remains');
assert(E.ceiling.paths.length===2,'Expected two traced recesses');assert(g.nodes.filter(n=>n.name==='Bedroom 2 centre fan').length===1,'Fan missing/duplicated');assert(g.nodes.filter(n=>/^Bedroom 2 border downlight \d trim$/.test(n.name||'')).length===0,'Extra border downlights remain');
const fan=find('Bedroom 2 centre fan');assert(near(fan.position.x,L.fan.x)&&near(fan.position.y,L.fan.y)&&near(fan.position.z,L.fan.z),'Fan differs from rectified reference mount');
const blades=objects.filter(o=>o.name==='Bedroom 2 fan blade'),bladeBounds=blades.map(bounds);let fanRadius=0;for(const blade of blades)for(const mesh of meshes(blade)){const p=mesh.geometry.attributes.position;for(let i=0;i<p.count;i++){const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);fanRadius=Math.max(fanRadius,Math.hypot(v.x-L.fan.x*.3048,v.z-L.fan.z*.3048));}}
const lofts=objects.filter(o=>/^Bedroom 2 (left|right) upper outer-(left|right) hinged shutter$/.test(o.name)||o.name==='Bedroom 2 corner upper cabinet hinge');assert(lofts.length===5,'Expected five loft leaves');
const fixed=meshes(find('Bedroom 2 reference false ceiling')).concat(objects.filter(o=>/^Bedroom 2 border downlight /.test(o.name)).flatMap(meshes)),clashes=[];let poses=0,minVerticalGap=Infinity,minFanDiskGap=Infinity;
for(let i=0;i<=90;i++){
 for(const leaf of lofts)leaf.rotation.y=(leaf.name==='Bedroom 2 corner upper cabinet hinge'||leaf.name.includes('outer-left')?-1:1)*i*Math.PI/180;
 scene.updateMatrixWorld(true);
 for(const leaf of lofts){const bb=bounds(leaf);minFanDiskGap=Math.min(minFanDiskGap,bb.min.x-L.fan.x*.3048-fanRadius);for(const ceiling of fixed){const cb=bounds(ceiling);if(cb.min.x>bb.max.x||cb.max.x<bb.min.x||cb.min.z>bb.max.z||cb.max.z<bb.min.z)continue;minVerticalGap=Math.min(minVerticalGap,cb.min.y-bb.max.y);if(cb.min.y<bb.max.y-.00001&&cb.max.y>bb.min.y+.00001)clashes.push({angle:i,leaf:leaf.name,ceiling:ceiling.parent.name});}}
 poses++;
}
assert(!clashes.length,'Loft intersects ceiling/light '+JSON.stringify(clashes.slice(0,3)));assert(minFanDiskGap>0,'Fan disk meets loft sweep');assert(minVerticalGap>.003,'Nominal loft vertical gap below3mm');for(const leaf of lofts)leaf.rotation.y=0;scene.updateMatrixWorld(true);
assert(Math.max(...bladeBounds.map(b=>b.max.y))<L.bandY*.3048-.20,'Fan blade height too close to lowered fields');
// Source plan polygons must be simple and stay in the clear ceiling field.
function crosses(a,b,c,d){const turn=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return turn(a,b,c)*turn(a,b,d)<-1e-12&&turn(c,d,a)*turn(c,d,b)<-1e-12;}
let polygonEdgeChecks=0;for(const polygon of [E.ceiling.panelOutline,...E.ceiling.closedHoles,...E.ceiling.paths]){for(const [x,z] of polygon)assert(x>L.inner[0]&&x<L.inner[2]&&z>L.inner[1]&&z<L.inner[3],'Reference outline leaves inset field');for(let i=0;i<polygon.length;i++)for(let j=i+2;j<polygon.length;j++){if(i===0&&j===polygon.length-1)continue;assert(!crosses(polygon[i],polygon[(i+1)%polygon.length],polygon[j],polygon[(j+1)%polygon.length]),'Self-crossing PoP outline');polygonEdgeChecks++;}}
let bandCrossings=0;const [a,b]=E.ceiling.paths;for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++)if(crosses(a[i],a[(i+1)%a.length],b[j],b[(j+1)%b.length]))bandCrossings++;assert(!bandCrossings,'Traced recesses cross');
const oldLightX=(474-192.36)/16,oldLightZ=(220-74.88)/16;assert(!objects.some(o=>['Ivory skirting and trim','Warm diffused light'].includes(o.name)&&near(o.position.x,oldLightX)&&near(o.position.z,oldLightZ)&&o.position.y>9.6),'Old central surface light remains');
assert(E.lights.length===4&&E.lights.every(l=>l.noShadow),'Missing safe cove fill sources');
// Compare the embedded trace to its durable source record and its projected cap area.
const reference=JSON.parse(fs.readFileSync(path.join(root,'output/jaipur-home/model/bedroom-2-ceiling-reference-trace.json'))),trace=E.ceiling.trace;
assert(JSON.stringify(reference)===JSON.stringify(trace),'Embedded trace differs from reference record');
assert(reference.topology.connected_lower_panel===1&&reference.topology.closed_recesses===1&&reference.topology.edge_recesses===1,'Reference topology differs');
assert(!g.nodes.some(n=>/Bedroom 2 (opposing|sweeping|fan centre disc|circular centre|twin-curve)/i.test(n.name||'')),'Rejected independent bands/centre disc remain');
assert(g.nodes.filter(n=>n.name==='Bedroom 2 connected reference S-panel').length===1,'Expected one connected lowered panel');
const [x0,z0,x1,z1]=L.panel,map=p=>[x0+p[0]*(x1-x0),z0+p[1]*(z1-z0)];
assert(E.ceiling.panelOutline.every((p,i)=>p.every((v,j)=>near(v,map(reference.panel_outline_normalized[i])[j]))),'Panel is not affine-scaled trace');
assert(E.ceiling.closedHoles.length===1,'Closed recess topology differs');
const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1];},0)/2);
const expectedCapArea=area(E.ceiling.panelOutline)-E.ceiling.closedHoles.reduce((s,p)=>s+area(p),0),panelGeo=E.ceiling.panel.geometry,pp=panelGeo.attributes.position,nn=panelGeo.attributes.normal;
let capArea=0;const adjacency=new Map(),key=v=>v.map(n=>n.toFixed(5)).join(',');
for(let i=0;i<pp.count;i+=3){const v=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(pp,i+k));if(nn.getZ(i)>.999)capArea+=new T.Vector3().subVectors(v[1],v[0]).cross(new T.Vector3().subVectors(v[2],v[0])).length()/2;const ks=v.map(p=>key(p.toArray()));for(const k of ks){if(!adjacency.has(k))adjacency.set(k,new Set());for(const q of ks)adjacency.get(k).add(q);}}
assert(Math.abs(capArea-expectedCapArea)<.00005,'Triangulated cap area differs from traced outline minus recess');
let panelComponents=0;const visited=new Set();for(const k of adjacency.keys())if(!visited.has(k)){panelComponents++;const stack=[k];while(stack.length){const q=stack.pop();if(visited.has(q))continue;visited.add(q);for(const n of adjacency.get(q))if(!visited.has(n))stack.push(n);}}
assert(panelComponents===1,'Lowered panel is not a single connected solid');
const report={date:'2026-11-29',decision:'D-043',supersedes:'D-042 rejected interpretation',passed:failures.length===0,failures,sourceParity:{matrixChecks,meshChecks},design:{connectedPanel:1,curvedRecesses:2,closedRecesses:1,edgeRecesses:1,separateCentreDisc:false,outerRectangularCove:true,whiteFinish:true,centreFan:true,centralLightRemoved:true,perimeterDownlights:0},traceChecks:{durableRecordMatchesSource:true,affineScalingOnly:true,panelComponents,expectedCapAreaFt2:expectedCapArea,triangulatedCapAreaFt2:capArea,source:'Manual photo contour; perspective correction then room scaling. Hidden corner and section inferred; not an automated pixel-perfect or surveyed reconstruction.'},movement:{loftLeaves:lofts.length,posesPerLeaf:poses,rangeDegrees:[0,90],clashes,minimumVerticalGapMm:minVerticalGap*1000,fanRadiusMm:fanRadius*1000,minimumFanDiskToLoftMm:minFanDiskGap*1000},polygonEdgeChecks,recessCrossings:bandCrossings,sourceSha256:crypto.createHash('sha256').update(E.source).digest('hex'),glbSha256:crypto.createHash('sha256').update(file).digest('hex'),limits:['CPU source/GLB and conservative axis-aligned sampled clearance checks, not continuous hardware/site certification','Very small existing nominal loft-to-ceiling gap remains a fabrication hold; actual hinges/handles/ceiling levels, driver access and fan/slab anchor must be verified under RFI-014/015','Software views show geometry with illustrative light/shading; no photometric or live WebGL validation']};
fs.writeFileSync(path.join(root,'output/jaipur-home/model/bedroom-2-ceiling-checks.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));if(failures.length)process.exitCode=1;
