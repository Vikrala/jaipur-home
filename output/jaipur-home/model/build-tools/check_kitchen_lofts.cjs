// D-047 kitchen loft source/GLB parity, platform-depth faces, blind corner and clearance checks on CPU.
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

const fsSourceText=fs.readFileSync(path.join(root,'output/jaipur-home/model/interior.js'),'utf8'),sourceRoom=require('./evaluate_kitchen_lofts.cjs')(T),L=sourceRoom.layout,failures=[],assert=(v,m)=>{if(!v)failures.push(m)},near=(a,b,t=.00003)=>Math.abs(a-b)<t,ft=.3048;
function rawAttribute(i){const a=g.accessors[i],v=g.bufferViews[a.bufferView],C=types[a.componentType],off=binStart+(v.byteOffset||0)+(a.byteOffset||0);return file.subarray(off,off+a.count*sizes[a.type]*C.BYTES_PER_ELEMENT);}
let meshChecks=0,matrixChecks=0;
function compare(expected,index){const actual=g.nodes[index];expected.updateMatrix();const matrix=actual.matrix||new T.Matrix4().compose(new T.Vector3(...(actual.translation||[0,0,0])),new T.Quaternion(...(actual.rotation||[0,0,0,1])),new T.Vector3(...(actual.scale||[1,1,1]))).toArray();assert(expected.matrix.toArray().every((v,i)=>Math.abs(v-matrix[i])<1e-7),'Source transform differs: '+expected.name);matrixChecks++;
 if(expected.isMesh){const p=g.meshes[actual.mesh]?.primitives[0];assert(!!p,'Missing GLB mesh '+expected.name);if(p){for(const [key,attr] of [['POSITION',expected.geometry.attributes.position],['NORMAL',expected.geometry.attributes.normal],['TEXCOORD_0',expected.geometry.attributes.uv]])if(attr){const bytes=Buffer.from(attr.array.buffer,attr.array.byteOffset,attr.array.byteLength);assert(p.attributes[key]!==undefined&&rawAttribute(p.attributes[key]).equals(bytes),'Source '+key+' differs: '+expected.name);}assert(g.materials[p.material].name===expected.material.name,'Material differs: '+expected.name);meshChecks++;}}
 assert(expected.children.length===(actual.children||[]).length,'Child count differs: '+expected.name);expected.children.forEach((child,i)=>{if(actual.children?.[i]!==undefined)compare(child,actual.children[i]);});
}
for(const expected of sourceRoom.units){const m=g.nodes.map((n,i)=>[n,i]).filter(([n])=>n.name===expected.name);assert(m.length===1,'Missing/duplicate '+expected.name);if(m.length===1)compare(expected,m[0][1]);}
for(const gone of ['RO corner loft','Window corner loft'])assert(!g.nodes.some(n=>n.name===gone),'Superseded corner loft still present: '+gone);
const find=name=>objects.find(o=>o.name===name),box=o=>new T.Box3().setFromObject(o);
const platformFrontX=(L.westWallX+L.platformDepthFt)*ft,platformFrontZ=(L.windowWallZ-L.platformDepthFt)*ft,rows=[];
function shutters(root){const s=[];root.traverse(o=>{if(o.name==='Uniform cabinet shutter')s.push(box(o));});return s;}
const allLofts=[...sourceRoom.names,'Fridge ceiling loft'];
for(const name of allLofts){const o=find(name),b=box(o),s=shutters(o),west=name==='Fridge ceiling loft'||['RO loft','Rack loft','Cookware loft'].includes(name);
 const face=west?Math.max(...s.map(x=>x.max.x)):Math.min(...s.map(x=>x.min.z));
 assert(s.length>0,'No shutter on '+name);assert(near(face,west?platformFrontX:platformFrontZ),'Shutter not flush with platform front: '+name);
 assert(near(b.max.y,L.ceiling*ft),'Loft top misses false ceiling: '+name);assert(near(b.min.y,L.tier*ft),'Loft bottom moved: '+name);
 rows.push({name,wall:west?'RO/fridge west wall':'window wall',faceFromWallMm:Math.round((west?face-L.westWallX*ft:L.windowWallZ*ft-face)*10000)/10,shutters:s.length});}
// Non-overlap between neighbouring loft carcasses (shrunk 1 mm to ignore shared faces/handles).
const carcass=n=>{const b=new T.Box3();const r=find(n);for(const o of r.children)if(o.name&&!/handle|shutter|filler/i.test(o.name))b.union(box(o));if(b.isEmpty())throw Error('Empty carcass '+n);return b.expandByScalar(-.001);};
let overlaps=[];for(let i=0;i<allLofts.length;i++)for(let j=i+1;j<allLofts.length;j++)if(carcass(allLofts[i]).intersectsBox(carcass(allLofts[j])))overlaps.push(allLofts[i]+' / '+allLofts[j]);
assert(!overlaps.length,'Loft carcasses overlap: '+overlaps.join(', '));
const w8=carcass('W8 ceiling lofts');assert(Math.abs((w8.max.x+.001)-15.375*ft)<.0006,'W8 loft does not reach the east kitchen wall');
const cook=find('Cookware loft'),cb=box(cook);assert(near(cb.max.z,L.windowWallZ*ft,.0006),'Blind-corner cookware loft does not reach window wall');
const chim=carcass('Single chimney loft gate'),filler=box(cook.children.find(o=>o.name==='Blind-corner loft scribe filler'));assert(Math.abs(filler.max.x-(chim.min.x-.001))<.0006,'Corner scribe gap not closed');
// Unchanged lower-tier depth: upper cabinet shutters still at 1.20 ft + .055 ft from the wall.
const rack=box(find('Sink-width concealed drying rack'));assert(Math.abs(rack.max.x-(L.westWallX+L.upperCabinetDepthFt+.055)*ft)<.03,'Upper cabinet depth changed');
// Ceiling services: nearest luminous line / downlight / fan to the new loft faces, in plan.
const lights=[];objects.forEach(o=>{if(/Kitchen right-angle luminous line/.test(o.name))lights.push({name:o.name,b:box(o)});});
const fanSrc=fsSourceText.match(/fan\('Kitchen ceiling fan concept',([\d.]+),([\d.]+)\)/),fanC=new T.Vector3(+fanSrc[1]*ft,0,+fanSrc[2]*ft),fanU=new T.Box3();objects.filter(o=>o.name==='Fan blade').map(box).filter(b=>{const c=b.getCenter(new T.Vector3());return Math.hypot(c.x-fanC.x,c.z-fanC.z)<1.2;}).forEach(b=>fanU.union(b));const fanB=fanU.isEmpty()?[]:[fanU];
const gapWest=Math.min(...lights.map(l=>l.b.min.x))-platformFrontX,gapWindow=platformFrontZ-Math.max(...lights.map(l=>l.b.max.z));
const fanGap=fanB.length?Math.min(fanB[0].min.x-platformFrontX,platformFrontZ-fanB[0].max.z):null;
assert(gapWest>.25&&gapWindow>.25,'Ceiling light line within 250 mm of a loft face');
const report={date:'2026-11-29',decision:'D-048',passed:failures.length===0,failures,sourceGlbMeshChecks:meshChecks,sourceGlbTransformChecks:matrixChecks,lofts:rows,blindCornerReachMm:Math.round(sourceRoom.units.find(u=>u.name==='Cookware loft').userData.blindCorner.reachMm*10)/10,loftOverlaps:overlaps.length,w8LoftEndToEastWallMm:Math.round((15.375*ft-(carcass('W8 ceiling lofts').max.x+.001))*1000),nearestCeilingLightLineToLoftFaceMm:{westRun:Math.round(gapWest*1000),windowRun:Math.round(gapWindow*1000)},nearestFanBoundToLoftFaceMm:fanGap===null?null:Math.round(fanGap*1000),layout:L,limits:['Model dimensions only; CPU geometry checks, not live WebGL','Actual wall plumb/finish, false-ceiling edge, shutter hinges, loft fixings and safe shelf loads need site/vendor coordination','Exhaust cupboard depth increased: duct route to the window pane needs services coordination']};
fs.writeFileSync(path.join(root,'output/jaipur-home/model/kitchen-loft-checks.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));if(failures.length)process.exitCode=1;
