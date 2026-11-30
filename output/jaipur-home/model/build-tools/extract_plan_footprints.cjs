// Per-mesh plan footprints (convex hull, feet) of every root branch of the GLB, for revise_architect_layout.py.
// Run from anywhere: node extract_plan_footprints.cjs <output/jaipur-home> <footprints.json>
const fs=require('fs'),path=require('path');
const root=process.argv[2],T=require(path.join(root,'model/three.min.js'));
const raw=fs.readFileSync(path.join(root,'model/jaipur-first-floor.glb')),jl=raw.readUInt32LE(12),g=JSON.parse(raw.toString('utf8',20,20+jl)),binAt=28+jl;
const types={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array},sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
function attr(i){const a=g.accessors[i],v=g.bufferViews[a.bufferView],C=types[a.componentType],n=sizes[a.type],off=binAt+(v.byteOffset||0)+(a.byteOffset||0);return new T.BufferAttribute(new C(raw.buffer.slice(raw.byteOffset+off,raw.byteOffset+off+a.count*n*C.BYTES_PER_ELEMENT)),n);}
const mats=g.materials.map(m=>({name:m.name,color:new T.Color().fromArray(m.pbrMetallicRoughness?.baseColorFactor||[1,1,1]).convertLinearToSRGB(),alpha:m.pbrMetallicRoughness?.baseColorFactor?.[3]??1}));
const nodes=g.nodes.map(n=>{const o=new T.Group();o.name=n.name||'';if(n.matrix)new T.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);}if(n.mesh!==undefined)for(const p of g.meshes[n.mesh].primitives){const geo=new T.BufferGeometry();geo.setAttribute('position',attr(p.attributes.POSITION));if(p.indices!==undefined)geo.setIndex(attr(p.indices));const mesh=new T.Mesh(geo);mesh.name=o.name;mesh.userData.mat=mats[p.material];o.add(mesh);}return o;});
g.nodes.forEach((n,i)=>(n.children||[]).forEach(j=>nodes[i].add(nodes[j])));const scene=new T.Group();for(const i of g.scenes[g.scene||0].nodes)scene.add(nodes[i]);scene.updateMatrixWorld(true);
function hull(pts){pts.sort((p,q)=>p[0]-q[0]||p[1]-q[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const lo=[],up=[];for(const p of pts){while(lo.length>1&&cr(lo.at(-2),lo.at(-1),p)<=0)lo.pop();lo.push(p);}for(const p of pts.slice().reverse()){while(up.length>1&&cr(up.at(-2),up.at(-1),p)<=0)up.pop();up.push(p);}return lo.slice(0,-1).concat(up.slice(0,-1));}
const FT=.3048,top=scene.children[0],out=[];
let bi=0;
for(const br of top.children){const bname=br.name||('unnamed#'+bi);bi++;
 br.traverse(o=>{if(!o.isMesh)return;const pos=o.geometry.attributes.position,v=new T.Vector3(),pts=[];let y0=1e9,y1=-1e9;
  for(let j=0;j<pos.count;j++){v.fromBufferAttribute(pos,j).applyMatrix4(o.matrixWorld);pts.push([+(v.x/FT).toFixed(4),+(v.z/FT).toFixed(4)]);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);}
  const m=o.userData.mat||{};out.push({branch:bname,bi:bi-1,mesh:o.name,mat:m.name,col:m.color?[m.color.r,m.color.g,m.color.b].map(x=>+x.toFixed(3)):null,alpha:m.alpha,y0:+(y0/FT).toFixed(3),y1:+(y1/FT).toFixed(3),hull:hull(pts)});});}
fs.writeFileSync(process.argv[3],JSON.stringify(out));console.log(out.length);
