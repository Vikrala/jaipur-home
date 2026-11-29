// Regression check for master placement and ceiling/joinery corrections; no renderer/browser required.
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
const named=name=>objects.filter(o=>o.name===name),cloud=named('Master softly curved PoP centre')[0],bands=objects.filter(o=>/^Bedroom 3 (outer|inner) rounded PoP band$/.test(o.name));
// Cache ceiling triangles in a 100 mm XZ grid; vertical intersection avoids repeated mesh-wide ray traversal.
const ceilingCache=new Map();
function ceilingGrid(targets){
 const key=targets.map(o=>o.uuid).join('|');if(ceilingCache.has(key))return ceilingCache.get(key);
 const cells=new Map(),size=.1;
 for(const target of targets)target.traverse(mesh=>{if(!mesh.isMesh)return;const pos=mesh.geometry.attributes.position,ix=mesh.geometry.index;
  for(let i=0,n=ix?ix.count:pos.count;i<n;i+=3){const v=Array.from({length:3},(_,j)=>new T.Vector3().fromBufferAttribute(pos,ix?ix.getX(i+j):i+j).applyMatrix4(mesh.matrixWorld));
   const [a,b,c]=v,area=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);if(Math.abs(area)<1e-12)continue;
   const tri={v,area,name:mesh.parent.name,minY:Math.min(...v.map(p=>p.y)),maxY:Math.max(...v.map(p=>p.y))};
   for(let x=Math.floor(Math.min(...v.map(p=>p.x))/size),endX=Math.floor(Math.max(...v.map(p=>p.x))/size);x<=endX;x++)for(let z=Math.floor(Math.min(...v.map(p=>p.z))/size),endZ=Math.floor(Math.max(...v.map(p=>p.z))/size);z<=endZ;z++){const k=x+','+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(tri);}
  }
 });const grid={cells,size};ceilingCache.set(key,grid);return grid;
}
function sample(o,targets){
 const mesh=o.children.find(c=>c.isMesh);if(!mesh)return [];mesh.geometry.computeBoundingBox();const b=mesh.geometry.boundingBox,hits=[],grid=ceilingGrid(targets);
 for(let i=0;i<=60;i++)for(let k=0;k<=2;k++){
  const a=new T.Vector3(b.min.x+(b.max.x-b.min.x)*i/60,b.min.y,b.min.z+(b.max.z-b.min.z)*k/2).applyMatrix4(mesh.matrixWorld),top=new T.Vector3(b.min.x+(b.max.x-b.min.x)*i/60,b.max.y,b.min.z+(b.max.z-b.min.z)*k/2).applyMatrix4(mesh.matrixWorld);
  for(const tri of grid.cells.get(Math.floor(a.x/grid.size)+','+Math.floor(a.z/grid.size))||[]){if(tri.maxY<=a.y+.0001||tri.minY>=top.y-.0001)continue;const [p,q,r]=tri.v,u=((q.z-r.z)*(a.x-r.x)+(r.x-q.x)*(a.z-r.z))/tri.area,v=((r.z-p.z)*(a.x-r.x)+(p.x-r.x)*(a.z-r.z))/tri.area,w=1-u-v;
   if(u<0||v<0||w<0)continue;const y=u*p.y+v*q.y+w*r.y;if(y<=a.y+.0001||y>=top.y-.0001)continue;hits.push({surface:tri.name,pointMm:[a.x,y,a.z].map(x=>Math.round(x*10000)/10),overlapAboveMm:Math.round((top.y-y)*10000)/10});break;
  }
 }return hits;
}
const cove=named('Master curved warm cove')[0];
const lofts=objects.filter(o=>/^Master wardrobe [23] loft door face$/.test(o.name)||/^Master corner wardrobe (north|south) loft door face$/.test(o.name)),master=[];
for(const door of lofts){const hinge=door.parent,original=hinge.rotation.y,dir=hinge.name.startsWith('Master corner')?(/south/.test(hinge.name)?-1:1):(/north/.test(hinge.name)?-1:1);let first=null,last=null,max=0;for(let i=0;i<=100;i++){hinge.rotation.y=dir*1.25*i/100;scene.updateMatrixWorld(true);const hits=sample(door,[cloud,cove]);if(hits.length){const item={openFraction:i/100,angleDegrees:1.25*i/100*180/Math.PI,count:hits.length,example:hits[0]};if(!first)first=item;last=item;max=Math.max(max,...hits.map(h=>h.overlapAboveMm));}}hinge.rotation.y=original;scene.updateMatrixWorld(true);master.push({hinge:hinge.name,firstIntersection:first,fullOpenIntersection:last?.openFraction===1?last:null,maxOverlapAboveMm:max});}
const b3=[];for(const o of objects.filter(o=>o.name==='Laminate loft shutter')){let p=o.parent;while(p&&!p.name.startsWith('Bedroom 3 '))p=p.parent;if(!p)continue;const hits=sample(o,bands);if(hits.length)b3.push({unit:p.name,shutter:o.name,count:hits.length,example:hits[0],maxOverlapAboveMm:Math.max(...hits.map(h=>h.overlapAboveMm))});}
const bedroom3Fittings=objects.filter(o=>/^(Ivory skirting and trim|Warm diffused light|Bedroom 3 hanging cluster (cord|globe)|Bedroom 3 .* (trim|LED))$/.test(o.name)).filter(o=>{const b=new T.Box3().setFromObject(o);return b.min.x>=15.7*.3048&&b.max.x<=26.3*.3048&&b.min.z>=39.4*.3048&&b.max.z<=55.1*.3048&&b.max.y>7.9*.3048;});
const bedroom3ServiceObstacles=objects.filter(o=>['Bedroom 3 AC','Bedroom 3 front curtains'].includes(o.name));
const bedroom3Sweeps=[];
for(const o of objects.filter(o=>o.name==='Laminate loft shutter')){
 let unit=o.parent;while(unit&&!unit.name.startsWith('Bedroom 3 '))unit=unit.parent;if(!unit)continue;
 const parent=o.parent,original=o.position.clone(),mesh=o.children.find(c=>c.isMesh);mesh.geometry.computeBoundingBox();const half=mesh.geometry.boundingBox.getSize(new T.Vector3()).x/2;
 for(const side of [-1,1]){const pivot=new T.Group();parent.add(pivot);pivot.position.set(original.x+side*half,0,original.z);parent.remove(o);pivot.add(o);o.position.set(-side*half,original.y,0);let first=null;
  for(let step=0;step<=100;step++){pivot.rotation.y=side*Math.PI/2*step/100;scene.updateMatrixWorld(true);const hits=sample(o,[...bands,...objects.filter(n=>/^Bedroom 3 (outer|inner) concealed warm band edge$/.test(n.name)),...bedroom3Fittings]);if(hits.length){first={angleDegrees:90*step/100,example:hits[0]};break;}}
  bedroom3Sweeps.push({unit:unit.name,hingeSide:side<0?'left':'right',firstIntersection:first});pivot.remove(o);parent.add(o);o.position.copy(original);parent.remove(pivot);scene.updateMatrixWorld(true);
 }
}
const bedroom3ServiceSweeps=[];
for(const door of objects.filter(o=>o.name==='Laminate loft shutter'&&o.parent?.name.startsWith('Bedroom 3 '))){
 const hinge=door.parent,angle=hinge.userData.openAngle??-Math.PI/2;let first=null;
 for(let step=0;step<=100;step++){hinge.rotation.y=angle*step/100;scene.updateMatrixWorld(true);const hits=sample(door,bedroom3ServiceObstacles);if(hits.length){first={angleDegrees:Math.abs(angle)*step/100*180/Math.PI,example:hits[0]};break;}}
 bedroom3ServiceSweeps.push({hinge:hinge.name,firstIntersection:first});hinge.rotation.y=0;scene.updateMatrixWorld(true);
}
const wardrobe=named('Master wardrobes 2–3 — sliding')[0],mirror=named('Master full-length mirror')[0],stool=named('Master mirror stool')[0];
const placement={wardrobeCentreFeet:wardrobe.position.toArray(),mirrorCentreFeet:mirror.position.toArray(),stoolCentreFeet:stool.position.toArray(),wardrobeZFeet:[wardrobe.position.z-7.585/2,wardrobe.position.z+7.585/2],d1PlanBandZFeet:[4.6275,5.0025]};
const buffersValid=g.bufferViews.every(v=>(v.buffer||0)===0&&(v.byteOffset||0)+(v.byteLength||0)<=g.buffers[0].byteLength);
const indexAccessorsValid=g.meshes.every(mesh=>mesh.primitives.every(p=>p.indices===undefined||[5121,5123,5125].includes(g.accessors[p.indices].componentType)));
const accessorRangesValid=g.accessors.every(a=>{const v=g.bufferViews[a.bufferView],C=types[a.componentType],n=sizes[a.type];return C&&n&&(a.byteOffset||0)+a.count*n*C.BYTES_PER_ELEMENT<=v.byteLength;});
const panelLight=named('Master curved panel surface light trim')[0],lampPoint=panelLight.getWorldPosition(new T.Vector3()),grid=ceilingGrid([cloud]);
let lampRimInside=true;
for(let i=0;i<64;i++){const x=lampPoint.x+.40*.3048*Math.cos(i*Math.PI/32),z=lampPoint.z+.40*.3048*Math.sin(i*Math.PI/32);let inside=false;for(const tri of grid.cells.get(Math.floor(x/grid.size)+','+Math.floor(z/grid.size))||[]){const [p,q,r]=tri.v,u=((q.z-r.z)*(x-r.x)+(r.x-q.x)*(z-r.z))/tri.area,v=((r.z-p.z)*(x-r.x)+(p.x-r.x)*(z-r.z))/tri.area;if(u>=-1e-8&&v>=-1e-8&&u+v<=1+1e-8){inside=true;break;}}if(!inside)lampRimInside=false;}
const lampToFanEdgeMm=(Math.hypot(5.40-5.2275,10.90-13.9575)-1.75-.40)*304.8;
const result={method:'Current GLB triangles and node transforms loaded with Three.js r160 on CPU. Sampled vertical intersections inside shutter thickness/width against actual two-sided ceiling triangles indexed in a 100 mm grid; rotated master loft hinge in 101 positions over 0..1.25 rad. This checks sampled intersections, not swept-solid completeness or physical hardware.',glbSha256:crypto.createHash('sha256').update(file).digest('hex'),glbBytes:file.length,nodes:g.nodes.length,bufferViewsInBounds:buffersValid,indexAccessorsValid,accessorRangesValid,panelLight:{rimInsidePanel:lampRimInside,nominalFanEdgeClearanceMm:Math.round(lampToFanEdgeMm)},masterLoftSweep:master,bedroom3ClosedLoftIntersections:b3,bedroom3Nominal90DegreeSweeps:bedroom3Sweeps,bedroom3CeilingFittingsChecked:bedroom3Fittings.length,bedroom3ACAndCurtainSweeps:bedroom3ServiceSweeps,placement,browserProbe:'No new live browser test for D-034; CPU geometry/source-control checks and labelled software inspection views only.'};
result.passed=master.every(x=>!x.firstIntersection)&&!b3.length&&bedroom3Sweeps.every(x=>!x.firstIntersection)&&Math.abs(wardrobe.position.z-12.9625)<.001&&Math.abs(mirror.position.z-7)<.001&&Math.abs(stool.position.z-8.62)<.001&&bedroom3ServiceSweeps.every(x=>!x.firstIntersection)&&buffersValid&&indexAccessorsValid&&accessorRangesValid&&lampRimInside&&lampToFanEdgeMm>0;
const out=process.argv[2]||path.join(root,'output/jaipur-home/model/coordination-corrections-checks.json');fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));

if(!result.passed)process.exitCode=1;
