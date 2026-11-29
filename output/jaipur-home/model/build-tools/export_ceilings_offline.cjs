// Refresh ceiling geometry in the maintained GLB when macOS blocks browser rendering.
// Geometry is evaluated from interior.js, so the two deliverables share one definition.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const canvasModules = process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES || '/Users/kriti/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules';
const {createCanvas} = require(path.join(canvasModules, '@napi-rs/canvas'));
const root = path.resolve(__dirname, '../..');
const glbPath = path.join(root, 'model/jaipur-first-floor.glb');
const source = fs.readFileSync(path.join(root, 'model/interior.js'), 'utf8');
const threeContext = {console, globalThis: {}};
vm.createContext(threeContext);
vm.runInContext(fs.readFileSync(path.join(root, 'model/three.min.js'), 'utf8'), threeContext);
const T = threeContext.globalThis.THREE;
const plan = JSON.parse(fs.readFileSync(path.join(root, 'model/plan-geometry.json'), 'utf8'));
const meshes = [];
function material(name, color, emissive = 0, map = null) {
 const m = new T.MeshStandardMaterial({color, roughness: .6, emissive, emissiveIntensity: emissive ? .35 : 0, side: T.DoubleSide, map});
 m.name = name;
 return m;
}
const white = material('Matte white gypsum false ceiling', '#ffffff');
const warm = material('Concealed warm ceiling cove', '#ffe7c1', '#ffd9a4');
function mesh(geometry, finish, _parent, name) {
 const object = new T.Mesh(geometry, finish);
 object.name = name || finish.name;
 meshes.push(object);
 return object;
}
function lineTube(points, radius, finish) {
 const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
 return mesh(new T.TubeGeometry(curve, Math.max(8, points.length * 6), radius, 8, false), finish, null, 'Kitchen right-angle luminous line');
}
const start = source.indexOf('function amberOnyxTexture()');
const end = source.indexOf('for(const v of P.voids)', start);
if (start < 0 || end < 0) throw new Error('Ceiling geometry source boundaries changed');
const ropeLights=[];
const exportScope={
 T, mat: (name, color, _rough, _metal, extra = {}) => material(name, color, extra.emissive || 0, extra.map || null),
 falseCeilingPaint: white, livingCeilingPaint:white, ivory:white, coveGlow: warm, kitchenWallCabinetDepth:1.20,
 P:{rooms:plan.rooms},px:p=>(p-192.36)/16,pz:p=>(p-74.88)/16,scene:{add(){}},roomLights:ropeLights,ceilings: new T.Group(), mesh, lineTube,
 ceilingRing: () => {} // Existing Bedroom 2 wardrobe band is preserved in the base GLB.
};
vm.runInNewContext(source.slice(start, end)+';globalThis.ceilingContours={livingOuter,livingInner,kitchenDownlightCentres,bedroom3Layout,livingCounterLayout};', exportScope);
const {livingOuter,livingInner,kitchenDownlightCentres,bedroom3Layout,livingCounterLayout}=exportScope.ceilingContours;
function roomPlane(name, polygon, y, finish) {
 const shape=new T.Shape();polygon.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
 const object=mesh(new T.ShapeGeometry(shape),finish,null,name);object.rotation.x=-Math.PI/2;object.position.y=y;
}
const pz=p=>(p-74.88)/16;
const footprintStart=source.indexOf('const kitchenWallCabinetDepth=');
const footprintEnd=source.indexOf('function ceilingRing',footprintStart);
if(footprintStart<0||footprintEnd<0)throw new Error('Kitchen ceiling footprint source changed');
const kitchenFootprint=vm.runInNewContext(source.slice(footprintStart,footprintEnd)+';kitchenCeilingFootprint',{pz});
roomPlane('Kitchen / dining false ceiling',kitchenFootprint,9.62,white);
function cylinder(name, radius, height, x, y, z, finish) {
 const object = mesh(new T.CylinderGeometry(radius, radius, height, 16), finish, null, name);
 object.position.set(x, y, z);
}
function cluster(name, x, z, count, level) {
 const dark = material('Pendant cord charcoal', '#383b38');
 for (let i = 0; i < count; i++) {
  const a = i * 2.399, r = i ? .38 + .22 * (i % 3) : 0;
  const xx = x + r * Math.cos(a), zz = z + r * Math.sin(a), drop = 1.15 + .22 * (i % 4);
  cylinder(name + ' cord', .055, drop, xx, level - drop / 2, zz, dark);
  const globe = mesh(new T.SphereGeometry(.5, 16, 12), material('Warm pendant globe', '#ffedd3', '#ffe1af'), null, name + ' globe');
  globe.position.set(xx, level - drop, zz);
  globe.scale.set(.38, .38, .38);
 }
}

function fan(label,x,z,ceiling) {
 const dark=material(label+' dark finish','#54504b'),y=ceiling-1.08;
 cylinder(label+' downrod',.045,.75,x,y+.63,z,dark);
 cylinder(label+' hub',.20,.15,x,y+.08,z,dark);
 for(let i=0;i<3;i++){
  const blade=mesh(new T.BoxGeometry(1.7,.03,.27),dark,null,label+' blade');
  blade.position.set(x+.8*Math.cos(i*2*Math.PI/3),y,z+.8*Math.sin(i*2*Math.PI/3));blade.rotation.y=-i*2*Math.PI/3;
 }
}
fan('Bedroom 3 ceiling fan',bedroom3Layout.fan.x,bedroom3Layout.fan.z,9.78);
fan('Drawing room centre ceiling fan',livingCounterLayout.fanX,livingCounterLayout.fanZ,livingCounterLayout.ceilingY);
fan('Kitchen fan',7.6,43.7,9.62);
const kitchenTrim=material('Ivory skirting and trim','#ded6c9');
const kitchenLED=material('Warm diffused light','#ffe8c7','#ffe2b9');
for(const [x,z] of kitchenDownlightCentres){
 cylinder('Kitchen recessed downlight trim',.17,.045,x,9.595,z,kitchenTrim);
 cylinder('Kitchen recessed downlight LED',.13,.018,x,9.564,z,kitchenLED);
}
for(const fitting of bedroom3Layout.ceilingFittings){
 const h=bedroom3Layout.height+.005,surface=fitting.kind==='surface';
 cylinder(fitting.name+' trim',surface?.40:.17,surface?.08:.045,fitting.x,h-(surface?.04:.025),fitting.z,kitchenTrim);
 cylinder(fitting.name+' LED',surface?.32:.13,surface?.025:.018,fitting.x,h-(surface?.09:.056),fitting.z,kitchenLED);
}
// D-042: fan and border fittings in ceiling-only previews use the maintained source too.
const b2Preview=require('./evaluate_bedroom2_ceiling.cjs')(T);b2Preview.fixtures.group.updateMatrixWorld(true);
b2Preview.fixtures.group.traverse(o=>{if(!o.isMesh)return;const m=o.material.clone();m.map=null;if(m.emissive.getHex()===0)m.emissiveIntensity=0;const copy=new T.Mesh(o.geometry.clone().applyMatrix4(o.matrixWorld),m);copy.name=o.name;copy.updateMatrix();meshes.push(copy);});
// Share evaluated source geometry with offline rebuilds; importing never writes files.
if(require.main!==module){module.exports={T,meshes,plan,source,livingCounterLayout,livingOuter,livingInner};return;}
// Subsequent exports trim this tool's previous append before replacing it.
const raw = fs.readFileSync(glbPath);
if (raw.toString('ascii', 0, 4) !== 'glTF') throw new Error('Invalid GLB input');
const jsonLength = raw.readUInt32LE(12);
const doc = JSON.parse(raw.toString('utf8', 20, 20 + jsonLength));
// Since 28 Nov 2026 the maintained GLB is exported whole from the walkthrough (JAIPUR.glb()), ceilings and the
// drawing-room rope wash included. Patching such a file would duplicate or orphan nodes, so only previews are written.
const fullWalkthroughExport = !doc.extras?.jaipurCeilingExport && doc.nodes.some(n => n.name === 'Drawing room concealed rope-light wash');
const binHeader = 20 + jsonLength;
let oldBinary = raw.subarray(binHeader + 8, binHeader + 8 + raw.readUInt32LE(binHeader));
if (doc.extras?.jaipurCeilingExport) {
 const original = doc.extras.jaipurCeilingExport;
 for (const key of ['nodes', 'meshes', 'accessors', 'bufferViews', 'materials']) doc[key].length = original[key];
 for (const key of ['images','textures','samplers']) if(original[key]!==undefined)doc[key].length=original[key];
 if(original.lights!==undefined)doc.extensions.KHR_lights_punctual.lights.length=original.lights;
 oldBinary = oldBinary.subarray(0, original.bytes);
}
const base = {nodes:doc.nodes.length, meshes:doc.meshes.length, accessors:doc.accessors.length,
 bufferViews:doc.bufferViews.length, materials:doc.materials.length, images:doc.images.length,
 textures:doc.textures.length, samplers:doc.samplers.length,
 lights:doc.extensions?.KHR_lights_punctual?.lights?.length||0,bytes:oldBinary.length};
doc.extras = {...doc.extras, jaipurCeilingExport:base};
const parts = [oldBinary];
let byteLength = oldBinary.length;
function addBytes(typed, target) {
 const pad = (4 - byteLength % 4) % 4;
 if (pad) {parts.push(Buffer.alloc(pad)); byteLength += pad;}
 const data = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength);
 const view = doc.bufferViews.push({buffer: 0, byteOffset: byteLength, byteLength: data.length, target}) - 1;
 parts.push(data); byteLength += data.length;
 return view;
}
function accessor(attribute, type, componentType, target) {
 const array = attribute.array;
 const view = addBytes(array, target);
 const entry = {bufferView: view, componentType, count: attribute.count, type};
 if (type === 'VEC3') {
  entry.min = [Infinity, Infinity, Infinity]; entry.max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < attribute.count; i++) for (let j = 0; j < 3; j++) {
   const v = array[i * 3 + j]; entry.min[j] = Math.min(entry.min[j], v); entry.max[j] = Math.max(entry.max[j], v);
  }
 }
 return doc.accessors.push(entry) - 1;
}
const rootNode = doc.scenes[0].nodes[0];
const stale = /^(Living false ceiling|Kitchen \/ dining false ceiling)$|^(master|bedroom-3|living) (north|south|east|west) dropped band$|^(master|bedroom-3|living) inset ceiling line$|^(Drawing room|Master softly|Master curved|Bedroom 2 rectangular|Bedroom 2 flowing|Bedroom 3 (outer|inner)|Kitchen right-angle|Bedroom 3 hanging cluster|Kitchen fan)/;
function replacedFan(index) {
 const node = doc.nodes[index], m = node.matrix || [];
 return node.children?.length === 5 && [[19.165,46.8825],[13.3525,29.82]].some(([x,z]) => Math.abs(m[12]-x)<.01 && Math.abs(m[14]-z)<.01);
}
function replacedLivingLights(index){
 const node=doc.nodes[index],m=node.matrix||[];
 return (node.name==='Ivory skirting and trim'||node.name==='Warm diffused light') &&
  [[13.29,28.1325],[13.3525,34.6325]].some(([x,z])=>Math.abs(m[12]-x)<.01&&Math.abs(m[14]-z)<.01&&m[13]>9.6&&m[13]<9.8);
}
function replacedKitchenDownlights(index){
 const node=doc.nodes[index],m=node.matrix||[];
 return (node.name==='Ivory skirting and trim'||node.name==='Warm diffused light')&&
  [[3.4775,42.0075],[10.4775,44.57],[12.3525,47.195]].some(([x,z])=>
   Math.abs(m[12]-x)<.01&&Math.abs(m[14]-z)<.01&&m[13]>9.55&&m[13]<9.61);
}
function replacedKitchenMainLight(index){
 const node=doc.nodes[index],m=node.matrix||[];
 return (node.name==='Ivory skirting and trim'||node.name==='Warm diffused light')&&
  Math.abs(m[12]-7.79)<.01&&Math.abs(m[14]-44.57)<.01&&m[13]>9.5&&m[13]<9.61;
}
for (const parent of doc.nodes.slice(0, base.nodes)) {
 if (parent.children) parent.children = parent.children.filter(index => index < base.nodes && !stale.test(doc.nodes[index].name || '') && !replacedFan(index) && !replacedLivingLights(index) && !replacedKitchenDownlights(index) && !replacedKitchenMainLight(index));
}
const materialIndexes = new Map();
let onyxCanvas;
function textureIndex(map) {
 const {width,height,data}=map.image;
 const canvas=createCanvas(width,height),ctx=canvas.getContext('2d'),image=ctx.createImageData(width,height);
 image.data.set(data);ctx.putImageData(image,0,0);onyxCanvas=canvas;
 const bufferView=addBytes(canvas.toBuffer('image/png'));
 const imageIndex=doc.images.push({name:'Drawing room veined amber onyx',bufferView,mimeType:'image/png'})-1;
 const sampler=doc.samplers.push({magFilter:9729,minFilter:9729,wrapS:33071,wrapT:33071})-1;
 return doc.textures.push({name:'Drawing room veined amber onyx',sampler,source:imageIndex})-1;
}
for (const object of meshes) {
 object.updateMatrix();
 const geometry = object.geometry;
 if (!geometry.attributes.normal) geometry.computeVertexNormals();
 const finish = object.material;
 const key = finish.name;
 if (!materialIndexes.has(key)) materialIndexes.set(key, doc.materials.push({
  name: key, doubleSided: true,
  pbrMetallicRoughness: {baseColorFactor: [...finish.color.toArray(), 1], metallicFactor: 0, roughnessFactor: .6,
   ...(finish.map?{baseColorTexture:{index:textureIndex(finish.map)}}:{})},
  ...(finish.emissiveIntensity ? {emissiveFactor: finish.emissive.toArray()} : {})
 }) - 1);
 const attributes = {POSITION: accessor(geometry.attributes.position, 'VEC3', 5126, 34962), NORMAL: accessor(geometry.attributes.normal, 'VEC3', 5126, 34962)};
 if(finish.map)attributes.TEXCOORD_0=accessor(geometry.attributes.uv,'VEC2',5126,34962);
 const count = geometry.index ? geometry.index.count : geometry.attributes.position.count;
 const indices = geometry.index ? geometry.index.array : Uint32Array.from({length: count}, (_, i) => i);
 const indexArray = indices instanceof Uint32Array ? indices : Uint32Array.from(indices);
 const primitive = {attributes, indices: accessor({array: indexArray, count: indexArray.length}, 'SCALAR', 5125, 34963), material: materialIndexes.get(key)};
 const meshIndex = doc.meshes.push({primitives: [primitive], name: object.name}) - 1;
 const nodeIndex = doc.nodes.push({name: object.name, matrix: object.matrix.toArray(), mesh: meshIndex}) - 1;
 doc.nodes[rootNode].children.push(nodeIndex);
}
// KHR_lights_punctual preserves the concealed rope wash in the standalone GLB.
for(const {light} of ropeLights){
 const index=doc.extensions.KHR_lights_punctual.lights.push({
  color:light.color.toArray(),intensity:light.intensity,range:light.distance,type:'point'
 })-1;
 const nodeIndex=doc.nodes.push({name:'Drawing room concealed rope-light wash',
  translation:light.position.toArray(),extensions:{KHR_lights_punctual:{light:index}}})-1;
 doc.nodes[rootNode].children.push(nodeIndex);
}
doc.buffers[0].byteLength = byteLength;
const json = Buffer.from(JSON.stringify(doc));
const jsonPad = (4 - json.length % 4) % 4;
const jsonChunk = Buffer.concat([json, Buffer.alloc(jsonPad, 0x20)]);
const binary = Buffer.concat(parts);
const binPad = (4 - binary.length % 4) % 4;
const binChunk = Buffer.concat([binary, Buffer.alloc(binPad)]);
const header = Buffer.alloc(20);
header.write('glTF', 0); header.writeUInt32LE(2, 4);
header.writeUInt32LE(12 + 8 + jsonChunk.length + 8 + binChunk.length, 8);
header.writeUInt32LE(jsonChunk.length, 12); header.write('JSON', 16);
const chunkHeader = Buffer.alloc(8);
chunkHeader.writeUInt32LE(binChunk.length, 0); chunkHeader.write('BIN\0', 4);
if (fullWalkthroughExport) console.log('GLB left unchanged: it is a full walkthrough export; writing ceiling previews only.');
else {
 fs.writeFileSync(glbPath, Buffer.concat([header, jsonChunk, chunkHeader, binChunk]));
 console.log(JSON.stringify({newCeilingAndFittingMeshes: meshes.length, glbBytes: fs.statSync(glbPath).size}));
}

// Software previews use the same Three geometry. They are ceiling-only underside views.
const views = [
 ['drawing-room-ceiling', 'Drawing room', [6.75,22.13,19.25,37], /Drawing room/],
 ['master-ceiling', 'Master bedroom', [.75,5,11.75,20.26], /Master/],
 ['bedroom-2-wave-ceiling', 'Bedroom 2', [12.13,.375,23.32,12.63], /Bedroom 2/],
 ['bedroom-3-ceiling', 'Bedroom 3', [15.75,39.5,26.25,55], /Bedroom 3/],
 ['kitchen-ceiling', 'Kitchen', [.75,37,15.375,49.25], /Kitchen/]
];
function onyxOverlay(ctx,project){
 if(!onyxCanvas)return;
 const contour=(points)=>{points.forEach(([x,z],i)=>{const [px,py]=project(x,z);i?ctx.lineTo(px,py):ctx.moveTo(px,py);});ctx.closePath();};
 ctx.save();ctx.beginPath();contour(livingOuter);contour(livingInner);ctx.clip('evenodd');
 const corners=[[7.75,23.1],[18.2,23.1],[7.75,36.2],[18.2,36.2]].map(([x,z])=>project(x,z));
 const xs=corners.map(v=>v[0]),ys=corners.map(v=>v[1]),x=Math.min(...xs),y=Math.min(...ys);
 ctx.drawImage(onyxCanvas,x,y,Math.max(...xs)-x,Math.max(...ys)-y);ctx.restore();
}
function recessedRevealShadow(ctx,project){
 const contour=(points)=>{ctx.beginPath();points.forEach(([x,z],i)=>{const [px,py]=project(x,z);i?ctx.lineTo(px,py):ctx.moveTo(px,py);});ctx.closePath();ctx.stroke();};
 ctx.save();ctx.beginPath();for(const points of [livingOuter,livingInner])points.forEach(([x,z],i)=>{const [px,py]=project(x,z);i?ctx.lineTo(px,py):ctx.moveTo(px,py);});
 ctx.clip('evenodd');ctx.strokeStyle='rgba(42,35,28,.24)';ctx.lineWidth=14;ctx.shadowColor='rgba(42,35,28,.26)';ctx.shadowBlur=17;
 for(const points of [livingOuter,livingInner])contour(points);
 ctx.restore();
}
for (const [filename, title, [x0,z0,x1,z1], match] of views) {
 const canvas = createCanvas(1500, 1000), context = canvas.getContext('2d');
 const background = context.createLinearGradient(0, 0, 0, 1000);
 background.addColorStop(0, '#766e63'); background.addColorStop(1, '#332f2b');
 context.fillStyle = background; context.fillRect(0, 0, 1500, 1000);
 const cx=(x0+x1)/2,cz=(z0+z1)/2;
 const camera = new T.PerspectiveCamera(63, 1.5, .1, 100);
 camera.position.set(cx-.7, -9.0, cz+1.0);camera.lookAt(cx, 9.65, cz);camera.updateMatrixWorld();camera.updateProjectionMatrix();
 const points = [[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(([x,z]) => new T.Vector3(x,filename==='drawing-room-ceiling'?livingCounterLayout.ceilingY:9.78,z).project(camera));
 context.beginPath();points.forEach((p,i)=>i?context.lineTo((p.x+1)*750,(1-p.y)*500):context.moveTo((p.x+1)*750,(1-p.y)*500));context.closePath();
 context.fillStyle=filename==='kitchen-ceiling'?'#ad9e89':'#ddd5c9';
 context.fill();context.strokeStyle='#b9ab98';context.lineWidth=8;context.stroke();
 const triangles=[];
 for (const object of meshes.filter(o=>match.test(o.name))) {
  const positions=object.geometry.attributes.position,indices=object.geometry.index?.array;
  const count=indices?.length||positions.count;
  const fill=object.material.map?'#b9874f':object.material.emissiveIntensity ? '#ffd89c' : object.material.color.getStyle();
  for(let i=0;i<count;i+=3){
   const pts=[];let depth=0,skip=false;
   for(let j=0;j<3;j++){
    const p=new T.Vector3().fromBufferAttribute(positions,indices?indices[i+j]:i+j).applyMatrix4(object.matrix).project(camera);
    if(!Number.isFinite(p.x)||p.z>1){skip=true;break;}
    pts.push([(p.x+1)*750,(1-p.y)*500]);depth+=p.z;
   }
   if(!skip)triangles.push({pts,depth:depth/3,fill,glow:!!object.material.emissiveIntensity});
  }
 }
 triangles.sort((a,b)=>b.depth-a.depth);
 for(const {pts,fill,glow} of triangles){
  context.beginPath();context.moveTo(...pts[0]);context.lineTo(...pts[1]);context.lineTo(...pts[2]);context.closePath();
  context.fillStyle=fill;context.fill();
  // A hairline in the same colour closes anti-aliased seams between triangles.
  context.strokeStyle=fill;context.lineWidth=1.2;context.stroke();
 }
 if(filename==='drawing-room-ceiling'){
  const project=(x,z)=>{const p=new T.Vector3(x,livingCounterLayout.amberY,z).project(camera);return [(p.x+1)*750,(1-p.y)*500];};
  onyxOverlay(context,project);recessedRevealShadow(context,project);
 }
 context.fillStyle='rgba(35,31,27,.83)';context.fillRect(0,0,1500,88);
 context.fillStyle='#fff8ed';context.font='36px sans-serif';context.fillText(title+' — ceiling concept',48,55);
 const output=path.join(root,'renders',filename+'.png');
 fs.writeFileSync(output,canvas.toBuffer('image/png'));
 console.log('Rendered',output,triangles.length,'triangles');
}

// Current reflected plan: traced room polygons below the actual exported ceiling meshes.
const sheet = createCanvas(1460, 1810), pen = sheet.getContext('2d');
pen.fillStyle = '#f7f4ef'; pen.fillRect(0, 0, 1460, 1810);
pen.fillStyle = '#34312d'; pen.font = 'bold 39px sans-serif'; pen.fillText('FIRST FLOOR  |  REFLECTED CEILING CONCEPT', 65, 72);
pen.font = '22px sans-serif'; pen.fillStyle = '#756e66'; pen.fillText('Client PDF ceiling patterns · joinery clearance update · 28 November 2026', 67, 110);
const sx = x => 82 + x * 25, sz = z => 165 + z * 25;
for (const room of plan.rooms) {
 pen.beginPath();room.polygon.forEach(([x,z],i)=>i?pen.lineTo(sx(x),sz(z)):pen.moveTo(sx(x),sz(z)));pen.closePath();
 pen.fillStyle = ['stairs','terrace','lift'].includes(room.id) ? '#e7e2d9' : '#ece8e1';
 pen.fill();pen.strokeStyle='#8c857b';pen.lineWidth=2;pen.stroke();
}
pen.fillStyle='#a99987';
for(const [x,z,w,d] of [[.75,pz(711),1.2,48.0525-pz(711)],[1.95,48.0525,15.375-1.95,1.2]])
 pen.fillRect(sx(x),sz(z),w*25,d*25);
const planTriangles=[];
for(const object of meshes){
 object.updateMatrix();const positions=object.geometry.attributes.position,indices=object.geometry.index?.array;
 const count=indices?.length||positions.count;
 for(let i=0;i<count;i+=3){
  const pts=[];let y=0;
  for(let j=0;j<3;j++){
   const v=new T.Vector3().fromBufferAttribute(positions,indices?indices[i+j]:i+j).applyMatrix4(object.matrix);
   pts.push([sx(v.x),sz(v.z)]);y+=v.y;
  }
  planTriangles.push({pts,y:y/3,fill:object.material.map?'#b9874f':object.material.emissiveIntensity?'#e4ac66':object.material.name.includes('fan')||object.material.name.includes('cord')?'#5b544c':object.material.name.includes('brown')?'#76594a':'#fffdf9'});
 }
}
planTriangles.sort((a,b)=>b.y-a.y);
for(const {pts,fill} of planTriangles){
 pen.beginPath();pen.moveTo(...pts[0]);pen.lineTo(...pts[1]);pen.lineTo(...pts[2]);pen.closePath();
 pen.fillStyle=fill;pen.fill();pen.strokeStyle=fill;pen.lineWidth=.8;pen.stroke();
}
onyxOverlay(pen,(x,z)=>[sx(x),sz(z)]);
// D-036 actual canopy footprint in the widened white band, with its two counter pendants.
{const L=livingCounterLayout;pen.fillStyle='#76513b';pen.fillRect(sx(L.x0),sz(L.z0),sx(L.x1)-sx(L.x0),sz(L.z1)-sz(L.z0));pen.strokeStyle='#d6b78a';pen.lineWidth=2;pen.strokeRect(sx(L.x0),sz(L.z0),sx(L.x1)-sx(L.x0),sz(L.z1)-sz(L.z0));for(const x of [L.x0+650/304.8,L.x0+1210/304.8]){pen.beginPath();pen.arc(sx(x),sz((L.z0+L.z1)/2),4,0,Math.PI*2);pen.fillStyle='#ffe3b1';pen.fill();}}

const captions=[['master','MASTER · curved PoP'],['bedroom-2','BEDROOM 2 · reference panel + fan'],['living','DRAWING · veined ring + fan'],['kitchen','KITCHEN · starts at cabinets'],['bedroom-3','BEDROOM 3 · rounded steps']];
pen.font='16px sans-serif';
for(const [id,label] of captions){
 const room=plan.rooms.find(r=>r.id===id),xs=room.polygon.map(p=>p[0]),zs=room.polygon.map(p=>p[1]);
 const x=sx(Math.min(...xs)) + 7,z=sz(Math.max(...zs))-11;
 const width=pen.measureText(label).width;
 pen.fillStyle='rgba(247,244,239,.94)';pen.fillRect(x-4,z-17,width+8,22);
 pen.fillStyle='#3e3934';pen.fillText(label,x,z);
}
pen.fillStyle='#33302d';pen.font='bold 27px sans-serif';pen.fillText('CEILING KEY',825,230);
pen.font='20px sans-serif';
const legend=[['#fffdf9','Drawing · level white fields'],['#b9874f','Drawing · recessed amber onyx'],['#fffdf9','Other white gypsum / PoP'],['#e4ac66','Concealed warm light lines'],['#5b544c','Fan and pendant fittings'],['#76513b','Counter canopy · white band']];
legend.forEach(([color,label],i)=>{const y=285+i*62;pen.fillStyle=color;pen.fillRect(828,y-21,54,22);pen.strokeStyle='#b5a99c';pen.strokeRect(828,y-21,54,22);pen.fillStyle='#45403a';pen.fillText(label,901,y-3);});
pen.fillStyle='#33302d';pen.font='bold 25px sans-serif';pen.fillText('SITE HOLD',825,625);
pen.font='19px sans-serif';pen.fillStyle='#68625a';
for(const [i,line] of ['All levels are provisional.','Measure slab and beam soffits.','Coordinate ducts, wiring, drivers,','fan anchorage and access panels.','No stair skylight or Bedroom 2','wave wall panel is included.'].entries())pen.fillText(line,825,670+i*29);
pen.fillStyle='#756e66';pen.font='18px sans-serif';pen.fillText('Architect room geometry retained · not a working drawing',825,925);
fs.writeFileSync(path.join(root,'renders/false-ceiling-reflected-plan.png'),sheet.toBuffer('image/png'));
