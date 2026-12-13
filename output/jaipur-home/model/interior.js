(function(){
'use strict';
const root=document.getElementById('jaipur-home'), canvas=root.querySelector('canvas.scene');
const P=window.JAIPUR_PLAN,T=window.THREE,H=10,ft=.3048;
const scene=new T.Scene(); scene.background=new T.Color('#e4e5e1');
const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true,alpha:false});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
// R-017: the house is static, so shadow maps are redrawn only when lights, doors or fittings change (render()), not on camera-only frames (draw()).
renderer.shadowMap.autoUpdate=false;
renderer.outputColorSpace=T.SRGBColorSpace; renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=.98; renderer.localClippingEnabled=true;
const camera=new T.PerspectiveCamera(62,1,.08,300);
const building=new T.Group(); building.name='First floor — geometry units feet'; scene.add(building);
const ceilings=new T.Group(); ceilings.name='10 ft slab and proposed false ceilings'; building.add(ceilings);
const doorLeaves=new T.Group(); doorLeaves.name='Interior doors'; building.add(doorLeaves);
const fixtures=[], furniture=[], colliders=[], doorPivots=[], roomLights=[], emissives=[], kitchenStorage=[], kitchenFronts=[], kitchenDoorPivots=[],poojaDoorPivots=[];
let realismOn=true,storageOpen=false,poojaOpen=false,diyaTrayOpen=false,poojaTrayGroup=null;
const mats={},geoCache=new Map();
let mode='overview',selected='overview',night=false,labels=true,yaw=0,pitch=0,orbitTheta=.64,
    orbitPhi=.60,orbitRadius=70,orbitTarget=new T.Vector3(13.5,0,27),drag=null,
    lastTime=0,tourTimer=null,keys=new Set(),stairWalk=false,
    tYaw=0,tPitch=0,tTheta=.64,tPhi=.60,tRadius=70,vx=0,vz=0,dirty=false;
const px=(p)=>(p-192.36)/16,pz=(p)=>(p-74.88)/16;
function rng(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
// R-008: procedural PBR sets (albedo + normal + roughness) in world feet. Sizes are the real-world patch each texture covers.
const RZ=window.JAIPUR_REALISM,FX=window.JAIPUR_FX,RZB=RZ.build(renderer,'high'),TX=RZB.sets;
function pbr(set,ns=1){return {map:set.map,normalMap:set.normalMap,normalScale:new T.Vector2(ns,ns),roughnessMap:set.roughnessMap};}
function uvScale(g,su,sv){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*su,uv.getY(i)*sv);uv.needsUpdate=true;return g;}
// Client showroom tile: 2 ft x 4 ft polished ivory. The established laying direction has its long edge along x.
// Embed the image in the standalone HTML so file:// browsers can upload it as a WebGL texture.
const floorTileCanvas=document.createElement('canvas');floorTileCanvas.width=1774;floorTileCanvas.height=887;
const floorTileCtx=floorTileCanvas.getContext('2d');floorTileCtx.fillStyle='#eee9e1';floorTileCtx.fillRect(0,0,1774,887);
const floorTileMap=new T.CanvasTexture(floorTileCanvas);floorTileMap.wrapS=floorTileMap.wrapT=T.RepeatWrapping;
floorTileMap.colorSpace=T.SRGBColorSpace;floorTileMap.anisotropy=renderer.capabilities.getMaxAnisotropy();floorTileMap.repeat.set(1/4,1/2);
const floorTileReady=new Promise(resolve=>{
 const img=new Image();img.onload=()=>{
  floorTileCtx.save();floorTileCtx.translate(1774,0);floorTileCtx.rotate(Math.PI/2);floorTileCtx.drawImage(img,0,0,887,1774);floorTileCtx.restore();
  // One millimetre joint at 1.46 pixels/mm for the 610 x 1,220 mm tile.
  floorTileCtx.strokeStyle='rgba(134,123,114,.60)';floorTileCtx.lineWidth=1.46;
  floorTileCtx.strokeRect(.73,.73,1774-1.46,887-1.46);floorTileMap.needsUpdate=true;resolve();
 };img.onerror=()=>{window.JAIPUR_FLOOR_TILE_ERROR='Tile image failed to decode';resolve();};
 img.src=window.JAIPUR_FLOOR_TILE_DATA;
});
// Client-selected common bathroom Set 4, Option 1: 2 x 4 ft portrait wall panels and
// 2 x 4 ft floor panels with their long edge along the room depth. The swatches are
// visual approximations of the approved views, not measured vendor scans.
function commonSet4Texture(kind,grout){
 const c=document.createElement('canvas');c.width=887;c.height=1774;
 const ctx=c.getContext('2d');ctx.fillStyle=kind==='focus'?'#105472':kind==='wall'?'#f5f7f6':'#cadbec';ctx.fillRect(0,0,c.width,c.height);
 const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=renderer.capabilities.getMaxAnisotropy();
 map.repeat.set(.5,.25); // world-feet UVs: 2 ft across, 4 ft along the tile
 const ready=new Promise(resolve=>{const img=new Image();img.onload=()=>{
  ctx.drawImage(img,0,0,c.width,c.height);
  // Approximate 1 mm grout at the tile edges. Actual setting-out remains a site hold.
  ctx.strokeStyle=grout;ctx.lineWidth=1.46;ctx.strokeRect(.73,.73,c.width-1.46,c.height-1.46);
  map.needsUpdate=true;resolve();
 };img.onerror=()=>{window.JAIPUR_COMMON_SET4_TILE_ERROR=kind+' swatch failed to decode';resolve();};
 img.src=window.JAIPUR_COMMON_SET4_TILE_DATA[kind];});
 return {map,ready};
}
const commonSet4FocusTex=commonSet4Texture('focus','rgba(20,48,62,.75)'),
 commonSet4WallTex=commonSet4Texture('wall','rgba(144,157,159,.65)'),
 commonSet4FloorTex=commonSet4Texture('floor','rgba(124,149,169,.70)');
const commonSet4Ready=Promise.all([commonSet4FocusTex.ready,commonSet4WallTex.ready,commonSet4FloorTex.ready]);
// R-012: master-bath octagon floor keeps its own canvas texture (R-008 replaced the other canvas textures with PBR sets).
function masterBathFloorTexture(){
 const c=document.createElement('canvas');c.width=c.height=512;const a=c.getContext('2d');
 a.fillStyle='#d6d5cf';a.fillRect(0,0,512,512);
 for(let cy=0;cy<4;cy++)for(let cx=0;cx<4;cx++){
  const x=cx*128,y=cy*128,k=15;
  const e=.42,f=128-e; // R-015: 1 mm joints (512 px = 2 ft, so a 0.5 mm half-joint is 0.42 px)
  a.fillStyle='#f4f1e9';a.beginPath();a.moveTo(x+k,y+e);a.lineTo(x+128-k,y+e);a.lineTo(x+f,y+k);a.lineTo(x+f,y+128-k);a.lineTo(x+128-k,y+f);a.lineTo(x+k,y+f);a.lineTo(x+e,y+128-k);a.lineTo(x+e,y+k);a.closePath();a.fill();
  a.fillStyle='#343633';a.beginPath();a.moveTo(x,y-13);a.lineTo(x+13,y);a.lineTo(x,y+13);a.lineTo(x-13,y);a.closePath();a.fill();
 }
 const tx=new T.CanvasTexture(c);tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=renderer.capabilities.getMaxAnisotropy();return tx;
}
const texMasterBathFloor=masterBathFloorTexture();texMasterBathFloor.repeat.set(.5,.5); // R-008 floor UVs are in feet: keep about 150 mm octagons
function mat(name,color,roughness=.7,metalness=0,extra={}){const {physical,bevel,grain,...rest}=extra;const M=physical?T.MeshPhysicalMaterial:T.MeshStandardMaterial;const m=new M({color,roughness,metalness,...rest});m.name=name;m.userData.bevel=!!bevel;m.userData.grain=!!grain;mats[name]=m;return m;}
const ivory=mat('Washable warm chalk paint','#f1e9dc',1,0,pbr(TX.plaster,.8)),white=mat('White ceramic','#f1f0e9',.14,0,{physical:true,clearcoat:.6,clearcoatRoughness:.06}),
 oak=mat('Walnut laminate','#f7ead8',1,0,{...pbr(TX.walnut,1),physical:true,clearcoat:.22,clearcoatRoughness:.38,bevel:true,grain:true}),
 greige=mat('Matte sand laminate','#dfd1bc',1,0,{...pbr(TX.suede,.5),bevel:true}),sage=mat('Muted terracotta laminate','#b88872',1,0,{...pbr(TX.suede,.5),bevel:true}),
 taupe=mat('Dusty blue laminate','#8496a1',1,0,{...pbr(TX.suede,.5),bevel:true}),stone=mat('Glossy ivory showroom floor tile, 2 ft x 4 ft','#ffffff',.13,0,{map:floorTileMap,physical:true,clearcoat:.95,clearcoatRoughness:.07}),
 bathStone=mat('Anti slip bathroom tile','#ffffff',1,0,pbr(TX.bathTile,1.1)),
 commonSet4Focus=mat('Common bath Set 4 deep blue focus tile','#ffffff',.30,0,{map:commonSet4FocusTex.map,physical:true,clearcoat:.25,clearcoatRoughness:.25}),
 commonSet4Wall=mat('Common bath Set 4 white cyan-veined overall-wall tile','#ffffff',.34,0,{map:commonSet4WallTex.map,physical:true,clearcoat:.22,clearcoatRoughness:.28}),
 commonSet4Floor=mat('Common bath Set 4 pale blue floor tile, wet grip unverified','#ffffff',.78,0,{map:commonSet4FloorTex.map}),
 granite=mat('Sealed dark granite','#b5b4af',1,0,{...pbr(TX.granite,.6),physical:true,clearcoat:.3,clearcoatRoughness:.18}),
 // R-020 (28 Oct 2026): client-considered kitchen slab from the site photo: polished black with copper banding, flow along u.
 kitchenGranite=mat('Client-considered black and copper granite, polished','#ffffff',1,0,{...pbr(TX.kitchenGranite,.35),physical:true,clearcoat:.5,clearcoatRoughness:.08}),
 linen=mat('Wipeable sand upholstery','#e9dcc7',1,0,{...pbr(TX.linen,1.5),physical:true,sheen:.55,sheenRoughness:.6,sheenColor:new T.Color('#d9ccb6')}),
 bedding=mat('Cotton bedding','#fbf8ef',1,0,{...pbr(TX.cotton,1),physical:true,sheen:.8,sheenRoughness:.6,sheenColor:new T.Color('#ffffff')}),
 blanket=mat('Terracotta cotton throw','#b6795d',1,0,{...pbr(TX.linen,1.3),physical:true,sheen:1,sheenRoughness:.5,sheenColor:new T.Color('#d9a58c')}),
 metal=mat('Brushed stainless steel','#bac0bd',.32,1,{physical:true,anisotropy:.55}),
 brass=mat('Brushed brass','#b08a46',.30,.82),
 flutedGlass=mat('Fluted toughened glass','#d9e2df',.18,.05,{transparent:true,opacity:.48,depthWrite:false}),
 tvStone=mat('Warm ivory TV stone','#ffffff',1,0,{...pbr(TX.stone,.8),physical:true,clearcoat:.35,clearcoatRoughness:.25,bevel:true}),
 charcoal=mat('Charcoal powder coat','#383b38',.66,.25),
 black=mat('Black appliance glass','#151c1d',.22,.35),
 glass=mat('Clear shower glass','#e4ecea',.10,0,{transparent:true,opacity:.20,depthWrite:false}),
 mirror=mat('Mirror silver','#bfcacc',.05,1),
 windowGlass=mat('Window glazing','#dce5e1',.2,.15,{transparent:true,opacity:.18,depthWrite:false}),
 soil=mat('Plant soil','#3d362a',1),leaf=mat('Muted foliage','#68744d',.99),
 trim=mat('Ivory skirting and trim','#d8d1c4',1,0,pbr(TX.plaster,.6)),warmLight=mat('Warm diffused light','#ffedd3',.4,0,{emissive:'#ffe1af',emissiveIntensity:1.6}),
 screenMat=mat('TV dark screen','#1d2828',.19,.28),porcelain=mat('Terracotta pottery','#b27659',.88),
 rugMat=mat('Living low-pile warm greige rug','#cbbdaa',1,0,{...pbr(TX.pile,1.4),physical:true,sheen:.3,sheenRoughness:.8,sheenColor:new T.Color('#cdbfa8')}),
 oliveStool=mat('Living muted olive upholstered stool','#65704d',1,0,{...pbr(TX.linen,1.4),physical:true,sheen:.5,sheenRoughness:.7,sheenColor:new T.Color('#7b8464')}),
 stoolLiner=mat('Living storage stool dark washable liner','#343a31',.95),
 masterBathFloor=mat('Master bath matte octagon and black-dot anti-slip floor','#ffffff',.88,0,{map:texMasterBathFloor}),
 masterBathLimestone=mat('Master bath warm pale stone wall tile','#e2ddd1',.74),
 masterBathSage=mat('Master bath moisture-resistant sage cabinet','#737c66',.7),
 masterBathGreenA=mat('Master bath glazed forest-green vertical tile A','#425748',.31),
 masterBathGreenB=mat('Master bath glazed forest-green vertical tile B','#354d3e',.3),
 masterBathGreenC=mat('Master bath glazed forest-green vertical tile C','#536650',.34),
 masterBathMarble=mat('Master washer sealed light marble slab','#ece8df',.34),
 masterBathSupport=mat('Master washer tile-faced structural support concept','#e4e0d8',.85),
 masterBathBasket=mat('Master laundry basket woven seagrass-look polypropylene','#b49a72',.92);
const hemi=new T.HemisphereLight('#e5edf1','#c1ac8f',.85);scene.add(hemi);
const sun=new T.DirectionalLight('#fff0d8',2.6);sun.position.set(-16,36,-16);sun.target.position.set(13,0,27);scene.add(sun,sun.target);
sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);sun.shadow.camera.left=-42;sun.shadow.camera.right=42;sun.shadow.camera.top=42;sun.shadow.camera.bottom=-42;sun.shadow.camera.near=1;sun.shadow.camera.far=110;sun.shadow.bias=-.0003;sun.shadow.normalBias=.035;sun.shadow.radius=4;
// R-008: day and evening environments with bright window panels and a warm floor bounce. They feed reflections and ambient fill.
const envDay=RZ.environment(renderer,true),envNight=RZ.environment(renderer,false);scene.environment=envDay;
const envSeen=new Set();
function applyEnv(){scene.traverse(o=>{const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];ms.forEach(m=>{if(!m||!m.isMeshStandardMaterial)return;
 if(!envSeen.has(m)){envSeen.add(m);m.envMap=night?envNight:envDay;m.needsUpdate=true;}else m.envMap=night?envNight:envDay;
 m.envMapIntensity=m===windowGlass?(night?1.8:.9):night?.75:(m.userData.envDay??.42);});});}
function mesh(g,m,parent=building,name=''){const o=new T.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;o.name=name||m.name;parent.add(o);return o;}
// R-008: textured boxes get world-feet UVs offset by position (adjacent walls line up, repeated doors differ);
// joinery materials get a 2-3 mm arris so edges catch light. Bounding boxes are unchanged.
function planarUV(g,ox,oy,oz,grain,w,h,d){const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));let hz,vt,eh,ev;
 if(ax>=ay&&ax>=az){hz=p.getZ(i)+oz;vt=p.getY(i)+oy;eh=d;ev=h;}else if(ay>=az){hz=p.getX(i)+ox;vt=p.getZ(i)+oz;eh=w;ev=d;}else{hz=p.getX(i)+ox;vt=p.getY(i)+oy;eh=w;ev=h;}
 if(grain&&ev>eh)uv.setXY(i,vt,hz);else uv.setXY(i,hz,vt);}uv.needsUpdate=true;return g;}
function box(w,h,d,x,y,z,m,parent=building,name=''){
 const mapped=!!m.map,mn=Math.min(w,h,d),bevel=m.userData.bevel&&mn>.05&&realismOn;
 let g;
 if(!mapped&&!bevel){const key=`box:${w}:${h}:${d}`;if(!geoCache.has(key))geoCache.set(key,new T.BoxGeometry(w,h,d));g=geoCache.get(key);}
 else{g=bevel?new FX.RoundedBoxGeometry(w,h,d,2,Math.min(.0085,mn*.25)):new T.BoxGeometry(w,h,d);if(mapped)planarUV(g,x,y,z,m.userData.grain,w,h,d);}
 const o=mesh(g,m,parent,name);o.position.set(x,y,z);return o;
}
function roundGeo(w,h,d,r=.06){
 const key=`round:${w}:${h}:${d}:${r}`;if(geoCache.has(key))return geoCache.get(key);
 r=Math.min(r,w*.2,h*.2,d*.2);const s=new T.Shape(),x=-w/2+r,y=-h/2+r,W=w-2*r,L=h-2*r;
 s.moveTo(x,y+r);s.lineTo(x,y+L-r);s.quadraticCurveTo(x,y+L,x+r,y+L);s.lineTo(x+W-r,y+L);s.quadraticCurveTo(x+W,y+L,x+W,y+L-r);s.lineTo(x+W,y+r);s.quadraticCurveTo(x+W,y,x+W-r,y);s.lineTo(x+r,y);s.quadraticCurveTo(x,y,x,y+r);
 const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:r,bevelThickness:r,curveSegments:4});g.translate(0,0,-d/2+r);g.computeVertexNormals();geoCache.set(key,g);return g;
}
function rb(w,h,d,x,y,z,m,parent=building,r=.07,name=''){const o=mesh(roundGeo(w,h,d,r),m,parent,name);o.position.set(x,y,z);return o;}
// R-014: soft upholstery. A sphere is reshaped into a pillow: a squarish (superellipse) plan, a crowned middle that
// thins to a sewn seam at the edges, and a slight dent, instead of a rounded cuboid. axis = the thin (thickness) axis.
// plan: lower = squarer outline; crown: lower = flatter top with fuller sides (box cushions), higher = plumper pillow.
function softGeo(w,h,d,axis='y',plan=.32,crown=.62,dent=.07){
 const key=`soft:${w}:${h}:${d}:${axis}:${plan}:${crown}:${dent}`;if(geoCache.has(key))return geoCache.get(key);
 const g=new T.SphereGeometry(1,48,32),p=g.attributes.position,uv=g.attributes.uv;
 // Axis remaps must be rotations (cyclic), never mirrors: a mirror flips the triangle winding and the mesh renders inside out.
 const dims={x:w,y:h,z:d},[ua,ub]=axis==='y'?['x','z']:axis==='x'?['z','y']:['y','x'];
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const a=Math.sign(x)*Math.pow(Math.abs(x),plan),b=Math.sign(z)*Math.pow(Math.abs(z),plan);
  let t=Math.sign(y)*Math.pow(Math.abs(y),crown);
  t*=1-dent*Math.max(0,1-a*a*1.6)*Math.max(0,1-b*b*1.6)*(y>0?1:.4);   // slight hollow where it has been leaned on
  t*=1-.10*Math.pow(Math.abs(a*b),3);                                 // corners squash a little more ("dog ears")
  const v={[axis]:t*dims[axis]/2,[ua]:a*dims[ua]/2,[ub]:b*dims[ub]/2};p.setXYZ(i,v.x,v.y,v.z);uv.setXY(i,v[ua],v[ub]);}
 g.computeVertexNormals();geoCache.set(key,g);return g;
}
function soft(w,h,d,x,y,z,m,parent=building,name='',axis='y',plan=.32,crown=.62,dent=.07){const o=mesh(softGeo(w,h,d,axis,plan,crown,dent),m,parent,name);o.position.set(x,y,z);return o;}
function cylinder(rad,h,x,y,z,m,parent=building,r2=rad){const cg=new T.CylinderGeometry(rad,r2,h,20);if(m.map)uvScale(cg,Math.PI*2*rad,h);const o=mesh(cg,m,parent);o.position.set(x,y,z);return o;}
function sphere(w,h,d,x,y,z,m,parent=building){const sg=new T.SphereGeometry(.5,24,12);if(m.map)uvScale(sg,Math.PI*Math.max(w,d)*.5,Math.PI*h*.5);const o=mesh(sg,m,parent);o.scale.set(w,h,d);o.position.set(x,y,z);return o;}
function lineTube(points,r,m,parent=building){const pts=points.map(p=>new T.Vector3(...p));const curve=new T.CatmullRomCurve3(pts);const o=mesh(new T.TubeGeometry(curve,Math.max(8,pts.length*6),r,8,false),m,parent);return o;}
function polyPlane(poly,y,m,parent=building,name=''){
 const s=new T.Shape();poly.forEach((p,i)=>i?s.lineTo(p[0],-p[1]):s.moveTo(p[0],-p[1]));s.closePath();const g=new T.ShapeGeometry(s);g.rotateX(-Math.PI/2);
 const ps=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<ps.count;i++)uv.setXY(i,ps.getX(i),ps.getZ(i));const o=mesh(g,m,parent,name);o.position.y=y;return o;
}
function worktop(w,d,y,parent=building,holes=[],x=0,z=0,name='Granite worktop',m=granite,thickness=.07){
 const s=new T.Shape();s.moveTo(-w/2,-d/2);s.lineTo(w/2,-d/2);s.lineTo(w/2,d/2);s.lineTo(-w/2,d/2);s.closePath();
 for(const hole of holes){const [xx,zz,ww,dd]=hole,p=new T.Path();p.moveTo(xx-ww/2,-zz-dd/2);p.lineTo(xx-ww/2,-zz+dd/2);p.lineTo(xx+ww/2,-zz+dd/2);p.lineTo(xx+ww/2,-zz-dd/2);p.closePath();s.holes.push(p);}
 const g=new T.ExtrudeGeometry(s,{depth:thickness,bevelEnabled:false,steps:1});g.rotateX(-Math.PI/2);const o=mesh(g,m,parent,name);o.position.set(x,y,z);return o;
}
function sinkCutout(g,w,d){const top=g.children.find(o=>o.name==='Granite top');if(top)g.remove(top);worktop(w+.045,d+.045,2.86,g,[[0,0,w-.29,d-.60]],0,0,'Sink cutout granite');}
function feature(name,type,x,z,w,d,height=0,source='Proposed interior detail'){
 fixtures.push({name,type,x,z,w,d,height,source});
}
function collision(name,x0,z0,x1,z1,h=10,type='wall'){colliders.push({name,x0,z0,x1,z1,h,type});}
function contact(w,d,x,z,parent=building,opacity=.12){
 const c=document.createElement('canvas');c.width=c.height=64;const a=c.getContext('2d'),gr=a.createRadialGradient(32,32,4,32,32,32);gr.addColorStop(0,`rgba(40,31,18,${opacity})`);gr.addColorStop(1,'rgba(40,31,18,0)');a.fillStyle=gr;a.fillRect(0,0,64,64);const m=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false});const o=new T.Mesh(new T.PlaneGeometry(w,d),m);o.rotation.x=-Math.PI/2;o.position.set(x,.026,z);parent.add(o);return o;
}
// Ventilation shafts confirmed by client. Their lower termination is not supplied; the dark plane is a visual depth cue, not a structural slab specification.
// Visual envelope only: honour the architect-traced stairwell opening rather than seal the down-flight.
function buildFloorEnvelope(){
 const s=new T.Shape();s.moveTo(0,-.005);s.lineTo(27,-.005);s.lineTo(27,-55.755);s.lineTo(0,-55.755);s.closePath();
 const h=new T.Path(),x0=px(506.4),x1=px(612.36),z0=pz(498.24),z1=pz(700.92);
 h.moveTo(x0,-z0);h.lineTo(x0,-z1);h.lineTo(x1,-z1);h.lineTo(x1,-z0);h.closePath();s.holes.push(h);
 const geom=new T.ExtrudeGeometry(s,{depth:.32,bevelEnabled:false});geom.rotateX(-Math.PI/2);geom.translate(0,-.37,0);
 return mesh(geom,trim,building,'Floor slab envelope — traced stair opening');
}
buildFloorEnvelope();
// The 10 ft plane remains the assumed slab soffit. These are provisional finished levels below it,
// pending a measured section, beam/duct survey and actual fitting depths. The stair envelope opening is visual only; actual slab geometry is unverified.
const ceilingLevels={master:9.78,'bedroom-2':9.78,'bedroom-3':9.78,living:9.62,
 kitchen:9.62,store:9.82,lobby:9.82,'bath-master':9.82,'bath-common':9.82};
const falseCeilingPaint=mat('Matte white gypsum false ceiling','#ffffff',1),
 bathCeilingPaint=mat('Matte white moisture resistant bathroom ceiling finish','#ffffff',1),
 coveGlow=mat('Concealed warm ceiling cove','#ffe7c1',.5,0,{emissive:'#ffd9a4',emissiveIntensity:.72});
const livingCeilingPaint=falseCeilingPaint; // same white gypsum finish as the kitchen
// Upper cabinet fronts define the visible kitchen soffit; loft roofs remain closed above it.
const kitchenWallCabinetDepth=1.20;
const kitchenCeilingFootprint=[[.75,37.005],[15.375,37.005],[15.375,49.2525-kitchenWallCabinetDepth],
 [.75+kitchenWallCabinetDepth,49.2525-kitchenWallCabinetDepth],[.75+kitchenWallCabinetDepth,pz(711)],[.75,pz(711)]];
function ceilingRing(name,x0,z0,x1,z1,width,drop,accent,eastWidth=width){
 const y=ceilingLevels[name]-drop/2;
 box(x1-x0,drop,width,(x0+x1)/2,y,z0+width/2,falseCeilingPaint,ceilings,name+' north dropped band');
 box(x1-x0,drop,width,(x0+x1)/2,y,z1-width/2,falseCeilingPaint,ceilings,name+' south dropped band');
 box(width,drop,z1-z0-2*width,x0+width/2,y,(z0+z1)/2,falseCeilingPaint,ceilings,name+' west dropped band');
 box(eastWidth,drop,z1-z0-2*width,x1-eastWidth/2,y,(z0+z1)/2,falseCeilingPaint,ceilings,name+' east dropped band');
 const lipY=ceilingLevels[name]-drop+.027,t=.035;
 const insetSpan=x1-x0-width-eastWidth,insetX=(x0+width+x1-eastWidth)/2;
 for(const [w,d,x,z] of [[insetSpan,t,insetX,z0+width],[insetSpan,t,insetX,z1-width],
  [t,z1-z0-2*width,x0+width,(z0+z1)/2],[t,z1-z0-2*width,x1-eastWidth,(z0+z1)/2]])
  box(w,.025,d,x,lipY,z,accent,ceilings,name+' inset ceiling line');
}
// R-014: the passage between the Bedroom 2 door (D4), the common bath and the living room is not a room in the traced
// plan, so it had no floor or ceiling and showed the grey slab. It gets the same vitrified tile and ceiling as the living room.
{const pass=[[12.1275,17.13],[15.63,17.13],[15.63,21.0075],[12.1275,21.0075]];polyPlane(pass,.008,stone,building,'Passage flooring (Bedroom 2 / common bath)');
 const cp=ivory.clone();cp.side=T.DoubleSide;polyPlane(pass,10,cp,ceilings,'Passage slab soffit');
 const fp=falseCeilingPaint.clone();fp.side=T.DoubleSide;polyPlane(pass,9.82,fp,ceilings,'Passage flat false ceiling');}
for(const r of P.rooms){if(r.id==='stairs')continue;polyPlane(r.polygon,.008,r.id==='bath-master'?masterBathFloor:r.id==='bath-common'?commonSet4Floor:r.finish==='bath'?bathStone:r.finish==='outdoor'?bathStone:stone,building,r.name+' flooring');
 if(!['stairs','terrace','lift'].includes(r.id)){
  const soffit=ivory.clone();soffit.side=T.DoubleSide;polyPlane(r.polygon,10,soffit,ceilings,r.name+' slab soffit');
  if(r.id==='living')continue; // a ring-shaped opening is cut below after its contours are defined
  const finish=(r.finish==='bath'?bathCeilingPaint:r.id==='living'?livingCeilingPaint:falseCeilingPaint).clone();finish.side=T.DoubleSide;
  polyPlane(r.id==='kitchen'?kitchenCeilingFootprint:r.polygon,ceilingLevels[r.id],finish,ceilings,r.name+' false ceiling');
 }
}
// The five room ceilings translate pages 1–5 of the client's 25 November reference PDF.
// Their levels and concealed supports are illustrative until slab, beam and services surveys.
function amberOnyxTexture(){
 const size=512,data=new Uint8Array(size*size*4);
 const hash=(x,y)=>{let v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v);};
 const noise=(x,y)=>{const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy,s=u*u*(3-2*u),t=v*v*(3-2*v);
  return (hash(ix,iy)*(1-s)+hash(ix+1,iy)*s)*(1-t)+(hash(ix,iy+1)*(1-s)+hash(ix+1,iy+1)*s)*t;};
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const u=i/size,v=j/size,warp=noise(u*5+2,v*5-3)-.5,
   a=u*12+warp*1.7,b=v*10+(noise(u*4-4,v*4+8)-.5)*1.5,
   cloudy=.56*noise(a*.45,b*.45)+.3*noise(a*1.25,b*1.25)+.14*noise(a*3,b*3);
  let d1=100,d2=100;
  for(let yy=Math.floor(b)-1;yy<=Math.floor(b)+1;yy++)for(let xx=Math.floor(a)-1;xx<=Math.floor(a)+1;xx++){
   const dx=a-(xx+.18+.64*hash(xx,yy)),dy=b-(yy+.18+.64*hash(xx+19,yy-7)),dist=dx*dx+dy*dy;
   if(dist<d1){d2=d1;d1=dist;}else if(dist<d2)d2=dist;
  }
  const edge=Math.exp(-Math.max(0,d2-d1)*42)*.19,
   curve=Math.sin(a*1.83+b*.88+noise(a*.57,b*.57)*4.4),
   branch=Math.sin(a*.73-b*1.78+noise(a*.43+5,b*.48)*5.1),
   flowing=Math.exp(-Math.abs(curve)*25)*.82+Math.exp(-Math.abs(branch)*31)*.56;
  const glow=Math.min(1,(edge+flowing)*(.45+.8*cloudy));
  const k=(j*size+i)*4,m=cloudy-.5;
  data[k]=Math.min(255,177+84*m+70*glow);data[k+1]=Math.min(255,108+77*m+114*glow);
  data[k+2]=Math.min(255,55+55*m+118*glow);data[k+3]=255;
 }
 const texture=new T.DataTexture(data,size,size,T.RGBAFormat);texture.colorSpace=T.SRGBColorSpace;
 texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.needsUpdate=true;return texture;
}
const ceilingAmber=mat('Drawing room backlit veined amber onyx','#ffffff',.44,0,{map:amberOnyxTexture(),emissive:'#9d5528',emissiveIntensity:.35}),
 ceilingWarm=mat('Concealed warm ceiling edge','#ffe1ad',.5,0,{emissive:'#ffc981',emissiveIntensity:1.2});
function ceilingPath(points){const path=new T.Path();points.forEach(([x,z],i)=>i?path.lineTo(x,-z):path.moveTo(x,-z));path.closePath();return path;}
function roundedCeilingPoints(x0,z0,x1,z1,r){
 const points=[];
 for(const [cx,cz,a] of [[x1-r,z0+r,-Math.PI/2],[x1-r,z1-r,0],[x0+r,z1-r,Math.PI/2],[x0+r,z0+r,Math.PI]])
  for(let i=0;i<=12;i++){const t=a+i*Math.PI/24;points.push([cx+r*Math.cos(t),cz+r*Math.sin(t)]);}
 return points;
}
function ceilingSurface(name,outer,inner,y,material,thickness=0){
 const shape=new T.Shape();outer.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
 if(inner)shape.holes.push(ceilingPath(inner));
 const finish=material.clone();finish.side=T.DoubleSide;
 const geometry=thickness?new T.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false,curveSegments:16}):new T.ShapeGeometry(shape);
 if(material.map){const pos=geometry.attributes.position,uv=new Float32Array(pos.count*2);
  for(let i=0;i<pos.count;i++){uv[2*i]=(pos.getX(i)-7.75)/10.45;uv[2*i+1]=(-pos.getY(i)-23.1)/13.1;}
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));}
 const face=mesh(geometry,finish,ceilings,name);face.rotation.x=-Math.PI/2;face.position.y=y;
 return face;
}
function ceilingEdge(name,points,y,material,r=.055){
 const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,y,z)),true,'centripetal');
 return mesh(new T.TubeGeometry(curve,Math.max(80,points.length*2),r,6,true),material,ceilings,name);
}
function ceilingReveal(name,points,y0,y1,material){
 const vertices=[],indices=[];
 for(let i=0;i<points.length;i++){
  const [x,z]=points[i];vertices.push(x,y0,z,x,y1,z);
  const k=i*2,n=((i+1)%points.length)*2;indices.push(k,k+1,n,k+1,n+1,n);
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geometry.setIndex(indices);geometry.computeVertexNormals();const finish=material.clone();finish.side=T.DoubleSide;
 return mesh(geometry,finish,ceilings,name);
}
function roundedCeilingBand(room,outer,inner,y){
 const band=ceilingSurface(room+' rounded PoP band',outer,inner,y,falseCeilingPaint);
 const edge=ceilingEdge(room+' concealed warm band edge',inner,y+.025,ceilingWarm,.065);
 if(room.startsWith('Bedroom 3'))for(const object of [band,edge])cutCeilingForJoinery(object,bedroom3CeilingClearZones);
}
// Subtract the actual joinery footprint plus a conservative hinged-loft sweep and 49 mm concept margin.
// These are visual coordination envelopes, not vendor hardware/fabrication allowances (RFI-014/017).
// Bedroom 3 client-approved wall composition, derived from the unchanged bed-base side edges.
const bedroom3Layout=(()=>{
 const bedZ=pz(827.94),bedWidth=5.5,bedBaseWidth=bedWidth+.08,bedZ0=bedZ-bedBaseWidth/2,bedZ1=bedZ+bedBaseWidth/2;
 const wallX=26.25,depth=2-.0625,unitX=wallX-depth/2;
 return {bedZ,bedWidth,bedBaseWidth,bedZ0,bedZ1,wallX,depth,unitX,height:9.775,loftY:7.88,
  north:{z0:39.5,z1:bedZ0},south:{z0:bedZ1,z1:55},bridge:{z0:bedZ0,z1:bedZ1},
  table:{z:bedZ,length:1220/304.8,depth:1.75,top:2.75,hingeX:26.2,frameBottom:.5,frameTop:7.60,frameWidth:1220/304.8+.44,frameDepth:.65,shelfBottom:4.85},
  fan:{x:20.5,z:47.3},
  curtain:{x:20.925,z:54.95,width:5.4,height:7.9,base:.35,rodWidth:5.4,pleatDepth:.04},
  ceilingFittings:[
   {name:'Bedroom 3 north-west downlight',kind:'downlight',x:px(478),z:pz(745)},
   {name:'Bedroom 3 north-east downlight',kind:'downlight',x:22.10,z:pz(765)},
   {name:'Bedroom 3 south-west downlight',kind:'downlight',x:px(480),z:pz(914)},
   {name:'Bedroom 3 south-east downlight',kind:'downlight',x:22.10,z:pz(914)}]};
})();
const bedroom3CeilingClearZones=[bedroom3Layout.north,bedroom3Layout.bridge,bedroom3Layout.south].map(({z0,z1})=>{
 const w=z1-z0,d=bedroom3Layout.depth,x=bedroom3Layout.unitX,z=(z0+z1)/2,leaf=w/Math.max(1,Math.round(w/1.8))-.015,margin=.16;
 return [x-d/2-.0625-leaf-margin,z-w/2-margin,x+d/2+margin,z+w/2+margin];});
function cutCeilingForJoinery(object,zones){
 object.updateMatrix();const inv=object.matrix.clone().invert(),source=object.geometry;
 const pos=source.attributes.position,index=source.index,vertices=[];
 function clip(poly,axis,limit,greater){
  const out=[];if(!poly.length)return out;
  let a=poly[poly.length-1],da=(a[axis]-limit)*(greater?1:-1);
  for(const b of poly){const db=(b[axis]-limit)*(greater?1:-1),ia=da>=0,ib=db>=0;
   if(ia!==ib)out.push(a.clone().lerp(b,da/(da-db)));if(ib)out.push(b);
   a=b;da=db;
  }return out;
 }
 for(let i=0,count=index?index.count:pos.count;i<count;i+=3){
  let fragments=[Array.from({length:3},(_,j)=>new T.Vector3().fromBufferAttribute(pos,index?index.getX(i+j):i+j).applyMatrix4(object.matrix))];
  for(const [x0,z0,x1,z1] of zones){const kept=[];
   for(let inside of fragments){
    for(const [axis,limit,greater] of [['x',x0,true],['x',x1,false],['z',z0,true],['z',z1,false]]){
     const outside=clip(inside,axis,limit,!greater);if(outside.length>=3)kept.push(outside);
     inside=clip(inside,axis,limit,greater);if(inside.length<3)break;
    }
   }fragments=kept;
  }
  for(const polygon of fragments)for(let j=1;j<polygon.length-1;j++){
   const tri=[polygon[0],polygon[j],polygon[j+1]];
   if(new T.Vector3().subVectors(tri[1],tri[0]).cross(new T.Vector3().subVectors(tri[2],tri[0])).lengthSq()<1e-14)continue;
   for(const point of tri)vertices.push(...point.clone().applyMatrix4(inv).toArray());
  }
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();
 object.geometry=geometry;source.dispose();object.userData.joineryClearance='Footprint + full nominal loft sweep + 49 mm concept margin; verify chosen hardware on site';
}
// D-037: kitchen and living white perimeter/centre share the 9.62 ft level.
// Keep the onyx 0.14 ft recessed above the white fields; shift its washes and fittings with it.
// D-050 (29 Nov 2026): counter slid 60 mm towards the kitchen so its kitchen-side edge is flush with the wall end (z 37.005 ft).
const livingCounterLayout={x0:6.75,x1:6.75+1066.8/304.8,z0:37.005-600/304.8,z1:37.005,top:900/304.8,depthMm:600,baseDepthMm:500,baseFront:37.005-100/304.8,chairSetbackMm:100,freeCornerRadiusMm:60,edgeEaseMm:6,joineryEdgeRadiusMm:6,canopyEdgeRadiusMm:12,shelfDepthMm:250,ceilingY:9.62,amberY:9.76,ropeY:9.68,canopyTop:9.62,canopyBottom:9.14,ceilingSouth:34.2,fanX:13,fanZ:28.65,innerZRadius:4.30,downlightPixels:[[350,476],[468,476],[350,596],[468,646]],ropeWashes:[[13,23.9],[9.0,28.65],[17.2,28.65],[13,33.6]]};
const livingOuter=roundedCeilingPoints(7.75,23.1,18.20,livingCounterLayout.ceilingSouth,1.15);
const livingInner=[];
for(let i=0;i<100;i++){
 const a=i*Math.PI*2/100,w=1+.12*Math.sin(3*a+.5)+.075*Math.sin(5*a-1.2);
 livingInner.push([13+3.75*w*Math.cos(a),livingCounterLayout.fanZ+livingCounterLayout.innerZRadius*w*Math.sin(a)]);
}
ceilingSurface('Living false ceiling',P.rooms.find(r=>r.id==='living').polygon,livingOuter,livingCounterLayout.ceilingY,livingCeilingPaint);
ceilingSurface('Drawing room recessed veined amber onyx ring',livingOuter,livingInner,livingCounterLayout.amberY,ceilingAmber);
ceilingSurface('Drawing room level white centre field',livingInner,null,livingCounterLayout.ceilingY,livingCeilingPaint);
ceilingReveal('Drawing room outer shadow reveal',livingOuter,livingCounterLayout.ceilingY,livingCounterLayout.amberY,livingCeilingPaint);
ceilingReveal('Drawing room inner shadow reveal',livingInner,livingCounterLayout.ceilingY,livingCounterLayout.amberY,livingCeilingPaint);
for(const [x,z] of livingCounterLayout.ropeWashes){
 const ropeWash=new T.PointLight('#ffd7a2',1.6,4.5,2);ropeWash.position.set(x,livingCounterLayout.ropeY,z);ropeWash.name='Drawing room concealed rope-light wash';
 scene.add(ropeWash);roomLights.push({room:'living',light:ropeWash,power:1.6,noShadow:true});
}

// Master bedroom: one organic, softly curved central field with a continuous warm edge.
// 28 Nov 2026 QA correction: retain the bed-aligned organic field and pull its east side in to clear the
// complete full-height loft-door sweep, including the warm cove. Heights and the west contour are retained.
const masterCloud=[];
for(let i=0;i<96;i++){
 const a=i*Math.PI*2/96,w=1+.075*Math.sin(4*a+.4)+.045*Math.cos(7*a);
 const eastRadius=Math.cos(a)>0?2.10:3.40;
 masterCloud.push([5.40+eastRadius*w*Math.cos(a),13.70+5.30*w*Math.sin(a)]);
}
ceilingSurface('Master softly curved PoP centre',masterCloud,null,9.62,falseCeilingPaint);
ceilingEdge('Master curved warm cove',masterCloud,9.66,ceilingWarm,.075);

const bedroom2CeilingTrace={"decision":"D-043","source":{"library_file_id":"libfile_def68af1f7b481919495d2a1866fdf34","file_id":"file_00000000742c8208aeff49611c26157b","filename":"image(2).png","image_pixels":[1000,1500],"authority":"User photograph re-shared with instruction to retain design and change room dimensions only","secondary":"Corrected reference sketch approved before this update"},"method":"Manual photographic contour tracing; perspective rectification with one homography; affine room scaling only. No polar spirals, quadratic shape warping or separate centre disc. Hidden section/build-up remains provisional. The lower/right traced pocket meets the outer edge; it is subtracted as an open edge recess, preserving a single connected panel.","panel_reference_quad_pixels":[[424.0,148.0],[904.0,430.0],[501.0,616.0],[37.12556732,458.88124054]],"image_to_panel_homography":[[0.0007647510290842572,0.0009516901695467549,-0.4651045814246447],[-0.000700777946944394,0.001192813526713862,0.12059344755077148],[-3.3381119866883886e-05,-0.0007775961531807176,1.0]],"recipes_pixels":{"connected_panel":{"start":[424,148],"segments":[["L",[904,430]],["L",[501,616]],["L",[191,511]],["C",[109,475],[110,411],[144,373]],["C",[202,322],[335,231],[424,148]]]},"upper_left_recess":{"start":[455,265],"segments":[["L",[661,362]],["C",[517,359],[356,385],[359,438]],["C",[356,489],[418,514],[482,515]],["C",[354,532],[229,510],[217,462]],["C",[211,396],[350,308],[455,265]]]},"lower_right_recess":{"start":[510,405],"segments":[["C",[659,375],[752,423],[741,467]],["C",[729,515],[601,578],[502,607]],["C",[629,540],[655,455],[510,405]]]}},"paths_normalized":{"connected_panel":[[0.0,0.0],[1.0000000000000002,-2.1839062514716832e-17],[1.0,1.0],[0.28053703905151195,1.0000000000085483],[0.2641717947515385,0.9969306549664047],[0.2482856044459587,0.9928590752678009],[0.23288625527042303,0.9878445807073982],[0.21798015396071008,0.9819459660028819],[0.20357241154232938,0.9752213147537421],[0.1896669296009533,0.9677278347228434],[0.17626648730281436,0.9595217138129462],[0.16337282842369721,0.9506579959578082],[0.1509867477341424,0.9411904760257764],[0.13910817617551582,0.931171612740752],[0.1277362643455297,0.9206524585586107],[0.11686946389171214,0.9096826053940669],[0.10650560648652135,0.8983101450708876],[0.09664198012783164,0.8865816433647361],[0.08727540257305566,0.8745421265201235],[0.07840229177410761,0.862235079148593],[0.07001873323374544,0.8497024524520373],[0.06212054425165472,0.8369846817608583],[0.054703335071191975,0.824120712429625],[0.047762566975235045,0.8111480331912446],[0.041293607412443936,0.7981027161329424],[0.035291782263783995,0.7850194625222614],[0.029752425383802437,0.7719316537777288],[0.02467092557229439,0.7588714069458717],[0.020042771150070377,0.7458696341131873],[0.015863592327960085,0.7329561052478566],[0.012129201571388196,0.7201595140310432],[0.008835632174232918,0.7075075463012177],[0.005979175265644303,0.6950269507969149],[0.0035564154824324953,0.6827436119436087],[0.0015642655479333337,0.6706826244890045],[6.279378907089465e-12,0.6588683698481123],[-0.00047520166649940576,0.6416728787637239],[-0.0007983944788317928,0.6237221538359325],[-0.0009833575503532782,0.605081387697032],[-0.0010437625525189186,0.585814650245398],[-0.0009931368204011562,0.565984729001839],[-0.0008448304005737903,0.5456529892859775],[-0.0006119869731676528,0.5248792536335959],[-0.0003075185535673392,0.5037216997370988],[5.591614846148479e-05,0.4822367760774363],[0.00046592985731181,0.46047913432575893],[0.0009104215111757672,0.43850157752520824],[0.001377587870282104,0.41635502301581784],[0.0018559321413538317,0.39408847903663435],[0.002334269812434516,0.3717490339268999],[0.002801731895543162,0.3493818568504715],[0.0032477657750684128,0.32703020898263596],[0.0036621338577834685,0.304735464124211],[0.004034910216198861,0.28253713774249467],[0.004356475411019467,0.26047292348055334],[0.0046175096710411884,0.23857873622395845],[0.004808984600218037,0.21688876086598516],[0.004922153572104068,0.19543550596719403],[0.004948540961679792,0.17424986156211447],[0.004879930353912891,0.15336116042345632],[0.004708351857467101,0.1327972421520517],[0.004426068640921693,0.1125845195178736],[0.004025562797825994,0.09274804653339976],[0.0034995206360099243,0.07331158779482555],[0.00284081747587964,0.05429768867880649],[0.0020425020320335267,0.03572774603225384],[0.0010977804424719044,0.017622079040023098]],"upper_left_recess":[[0.17342571149055463,0.15131335681005936],[0.5526747118200185,0.12804699067640352],[0.5370673290389033,0.14121660547772621],[0.5217423843326973,0.15474880163379562],[0.5067271764859119,0.1686166715953104],[0.4920492160861492,0.18279381180660872],[0.4777362803731266,0.19725427576992305],[0.46381646935939497,0.21197252789485885],[0.4503182634545469,0.226923397966452],[0.43727058283605236,0.2420820360656951],[0.42470284882300424,0.25742386777587456],[0.4126450475241657,0.2729245495063947],[0.4011277960489566,0.2885599237629549],[0.390182411589583,0.3043059741889218],[0.3798409837046469,0.320138780197452],[0.3701364501595194,0.3360344710072725],[0.3611026767068244,0.3519691788869303],[0.35277454122190327,0.3679189914026597],[0.3451880226434972,0.38385990245363805],[0.33838029520954865,0.3997677618651683],[0.3323898285224901,0.41561822329502657],[0.32725649402823476,0.43138669019065023],[0.3230216785489938,0.4470482595147497],[0.319728405572765,0.46257766293402597],[0.31742146507275376,0.47794920513961586],[0.31614755270911243,0.49313669893829937],[0.315955419354366,0.5081133967199152],[0.31689603198407545,0.5228519178683478],[0.3190227470872148,0.5373241716402545],[0.32239149787818183,0.551501274986698],[0.3270609967363976,0.5653534647372555],[0.33309295446245635,0.5788500035030102],[0.3405523181245659,0.5919590785830502],[0.3495075294787909,0.6046476930773921],[0.3583376076040272,0.6168999802205596],[0.36742306436053673,0.6285007595167378],[0.3767502739612884,0.63944663064652],[0.38630506130707254,0.6497347683044054],[0.39607271044677805,0.6593629437059507],[0.40603797473034003,0.6683295452875372],[0.4161850886844941,0.6766335984912036],[0.42649778163440066,0.6842747845266498],[0.4369592930866354,0.6912534580028197],[0.44755238988101215,0.697570663322486],[0.4582593851102417,0.7032281497349813],[0.46906215879758856,0.7082283849447212],[0.4799421803135177,0.712574567176398],[0.49088053250288277,0.7162706356017764],[0.5018579374845519,0.7193212790378176],[0.5128547840755853,0.7217319428314729],[0.5238511567822192,0.7235088338528393],[0.5348268662900739,0.724658923525484],[0.545761481376254,0.7251899488305865],[0.5566343621564442,0.7251104112300498],[0.5674246945707965,0.7244295734629022],[0.5781115260034515,0.7231574541790422],[0.5886738019220207,0.721304820384649],[0.5990904034153568,0.7188831776843005],[0.6093401855005482,0.7159047583159405],[0.6194020160633595,0.7123825069862342],[0.6292548152903912,0.7083300645254602],[0.6388775954460916,0.7037617493928079],[0.6482495008435206,0.6986925370746975],[0.6573498478544529,0.6931380374304129],[0.6661581648020977,0.6871144700508268],[0.6746542315784111,0.6806386377072127],[0.662207055783746,0.698961920098576],[0.6492127662343921,0.7166085578584165],[0.6357145677374068,0.7335444518895038],[0.621756475804343,0.7497369498488579],[0.6073831692700342,0.7651549155705316],[0.5926398433687373,0.7797687893210377],[0.5775720642509318,0.7935506387297401],[0.5622256258791413,0.8064742003245967],[0.5466464101872398,0.8185149116890895],[0.5308802513260024,0.8296499343379734],[0.5149728047493733,0.8398581674865817],[0.498969421822353,0.8491202529600235],[0.4829150305538358,0.8574185715539888],[0.4668540229774651,0.8647372312174711],[0.45083014962185336,0.8710620474791083],[0.43488642142956624,0.876380516582789],[0.419065019403175,0.8806817818345098],[0.4034072121775193,0.8839565936912448],[0.38795328164097204,0.8861972641438987],[0.37274245665579675,0.887397615960537],[0.3578128548593054,0.8875529273633078],[0.34320143246404133,0.8866598727132624],[0.3289439419170496,0.8847164597720922],[0.31507489722579224,0.881721964099169],[0.30162754671160624,0.8776768611268039],[0.28863385291091065,0.8725827564368821],[0.276124479309609,0.8664423147386279],[0.26412878356724817,0.8592591880207832],[0.25267481686429966,0.851037943322548],[0.24178932898818356,0.8417839905368041],[0.23149777876108701,0.8315035106269419],[0.22182434940488555,0.8202033846055694],[0.21064502632772653,0.8024320989614424],[0.20041360728676913,0.7837461313067978],[0.19109331360641468,0.7642397838259282],[0.18264751597813578,0.7440039267153576],[0.1750398715864557,0.7231259583723822],[0.1682344454504893,0.7016897937269903],[0.16219581680165496,0.6797758777181577],[0.15688917137278352,0.6574612210553745],[0.15228038050809156,0.6348194555666956],[0.14833606802006097,0.6119209066096701],[0.14502366572084852,0.5888326802060289],[0.14231145854485078,0.5656187627506035],[0.140168620157758,0.5423401313359385],[0.1385652399178687,0.5190548729234358],[0.13747234201944514,0.49581831077723443],[0.13686189760706938,0.4726831367565432],[0.1367068306057338,0.449699548234427],[0.13698101796494352,0.4269153885751847],[0.13765928496748375,0.4043762902578512],[0.1387173962055185,0.38212581987976074],[0.14013204277908362,0.3602056244115327],[0.14188082622533357,0.3386555782034958],[0.14394223964156927,0.3175139303638759],[0.14629564642142442,0.29681745224158834],[0.14892125698187053,0.2766015848518865],[0.15180010381905887,0.25690058618221545],[0.15491401519357054,0.23774767840927372],[0.15824558771038763,0.21917519514745537],[0.16177815802584986,0.20121472893454273],[0.1654957738829529,0.18389727924383883],[0.16938316464748032,0.1672534013940173]],"lower_right_recess":[[0.4645660352459623,0.3686647297589314],[0.475578879144889,0.348757616955428],[0.4870249724362125,0.33024344180578674],[0.49887878516818596,0.31306406376097484],[0.5111152855595782,0.29716679899208176],[0.5237097492555495,0.2825039043072965],[0.536637580844528,0.2690321164290315],[0.5498741457352904,0.2567122389894757],[0.5633946108050689,0.24550877067132915],[0.577173792500601,0.23538956881514467],[0.591186011313088,0.22632554356631795],[0.6054049517618907,0.2182903782683303],[0.6198035272162471,0.21126027234480765],[0.6343537490640372,0.20521370336811365],[0.6490265999056581,0.20013120540047366],[0.6637919106126406,0.1959951610266011],[0.6786182412475154,0.19278960478422272],[0.6934727659958037,0.19050003594898485],[0.7083211624146736,0.1891132388500256],[0.7231275054571072,0.18861710908807355],[0.737854166886309,0.1890004842045702],[0.7524617208530657,0.1902529775126674],[0.7669088565689471,0.19236481395315216],[0.7811522991702102,0.19532666698410736],[0.7951467400301986,0.1991294956557548],[0.80884477794048,0.20376438116447493],[0.8221968727409543,0.20922236232513997],[0.8351513131340995,0.21549426955107318],[0.8476542005650832,0.22257055708823717],[0.8596494511837126,0.23044113341644343],[0.8710788180214017,0.2390951899068363],[0.8818819356110748,0.24852102801260767],[0.891996389344082,0.25870588546926276],[0.9023692310538968,0.2707702692066644],[0.9122198577768202,0.283903993971765],[0.9215512665324008,0.2980767008673789],[0.9303659601145873,0.3132571055052967],[0.9386659866871998,0.32941284948965044],[0.9464529800265917,0.34651035234181227],[0.953728200631859,0.36451466417354167],[0.9604925779108575,0.38338931951725214],[0.9667467536369335,0.4030961928297193],[0.9724911268562565,0.42359535629819506],[0.977725900408615,0.4448449406953731],[0.9824511292051953,0.4668010001514488],[0.9866667703847896,0.48941738183681627],[0.9903727354448016,0.5126456016766725],[0.9935689444150344,0.5364347273475757],[0.9962553821102069,0.5607312699341008],[0.9984321564613446,0.5854790857491006],[1.0000995588863342,0.6106192899412468],[1.0012581266160077,0.6360901836256985],[1.001908706844089,0.6618271963747138],[1.0020525225172643,0.687762845991209],[1.001691239525818,0.7138267175558107],[1.0008270349959683,0.7399454637825954],[0.9994626663228529,0.766042828736093],[0.9976015405186867,0.7920396969476408],[0.9952477833848128,0.8178541699182343],[0.9924063079503017,0.8434016719031151],[0.9890828815546442,0.8685950867362257],[0.9852841908893869,0.8933449272665362],[0.9810179042549585,0.9175595387399377],[0.9762927302361545,0.9411453371675542],[0.9711184719547967,0.964007083372762],[0.9681044566633706,0.9251117698850612],[0.9639038465226297,0.887328065362093],[0.9585622218157968,0.850697669240879],[0.9521244300773343,0.8152576684593171],[0.9446343990649269,0.7810408383833435],[0.9361349733696592,0.7480759466951751],[0.9266677732369775,0.7163880572577543],[0.9162730740777909,0.6859988314001981],[0.9049897050931245,0.6569268244750913],[0.8928549654118472,0.6291877759172059],[0.8799045561439925,0.6027948913822488],[0.8661725267773835,0.5777591158624069],[0.8516912343882207,0.5540893969624162],[0.836491314193073,0.5317929377761511],[0.8206016600367624,0.5108754390303755],[0.8040494134848951,0.49134133036084493],[0.7868599602685655,0.47319399075826535],[0.7690569329097638,0.45643595836974],[0.7506622184373776,0.44106912996751896],[0.7316959701837616,0.4270949505033044],[0.7121766227294375,0.4145145932553623],[0.6921209091375022,0.403329131149418],[0.6715438796890424,0.39353969989492943],[0.6504589213956126,0.38514765362784076],[0.6288777776242463,0.37815471379126897],[0.6068105672242109,0.3725631120185394],[0.58426580259258,0.3683757278102726],[0.5612504061575712,0.3655962218203754],[0.5377697247944125,0.36422916558629104],[0.5138275417182331,0.36428016855806417],[0.4894260854221112,0.3657560032999774]]},"fan_mount_pixel":[500,470],"fan_mount_normalized":[0.5900649949680726,0.5354577791337395],"topology":{"connected_lower_panel":1,"curved_recesses":2,"separate_centre_disc":false,"perimeter_downlights":0,"closed_recesses":1,"edge_recesses":1},"panel_outline_normalized":[[1.0,0.6091181941685228],[0.9984321564613446,0.5854790857491006],[0.9962553821102069,0.5607312699341008],[0.9935689444150344,0.5364347273475757],[0.9903727354448016,0.5126456016766725],[0.9866667703847896,0.48941738183681627],[0.9824511292051953,0.4668010001514488],[0.977725900408615,0.4448449406953731],[0.9724911268562565,0.42359535629819506],[0.9667467536369335,0.4030961928297193],[0.9604925779108575,0.38338931951725214],[0.953728200631859,0.36451466417354167],[0.9464529800265917,0.34651035234181227],[0.9386659866871998,0.32941284948965044],[0.9303659601145873,0.3132571055052967],[0.9215512665324008,0.2980767008673789],[0.9122198577768202,0.283903993971765],[0.9023692310538968,0.2707702692066644],[0.891996389344082,0.25870588546926276],[0.8818819356110748,0.24852102801260767],[0.8710788180214017,0.2390951899068363],[0.8596494511837126,0.23044113341644343],[0.8476542005650832,0.22257055708823717],[0.8351513131340995,0.21549426955107318],[0.8221968727409543,0.20922236232513997],[0.80884477794048,0.20376438116447493],[0.7951467400301986,0.1991294956557548],[0.7811522991702102,0.19532666698410736],[0.7669088565689471,0.19236481395315216],[0.7524617208530657,0.1902529775126674],[0.737854166886309,0.1890004842045702],[0.7231275054571072,0.18861710908807355],[0.7083211624146736,0.1891132388500256],[0.6934727659958037,0.19050003594898485],[0.6786182412475154,0.19278960478422272],[0.6637919106126406,0.1959951610266011],[0.6490265999056581,0.20013120540047366],[0.6343537490640372,0.20521370336811365],[0.6198035272162471,0.21126027234480765],[0.6054049517618907,0.2182903782683303],[0.591186011313088,0.22632554356631795],[0.577173792500601,0.23538956881514467],[0.5633946108050689,0.24550877067132915],[0.5498741457352904,0.2567122389894757],[0.536637580844528,0.2690321164290315],[0.5237097492555495,0.2825039043072965],[0.5111152855595782,0.29716679899208176],[0.49887878516818596,0.31306406376097484],[0.4870249724362125,0.33024344180578674],[0.475578879144889,0.348757616955428],[0.4645660352459623,0.3686647297589314],[0.4894260854221112,0.3657560032999774],[0.5138275417182331,0.36428016855806417],[0.5377697247944125,0.36422916558629104],[0.5612504061575712,0.3655962218203754],[0.58426580259258,0.3683757278102726],[0.6068105672242109,0.3725631120185394],[0.6288777776242463,0.37815471379126897],[0.6504589213956126,0.38514765362784076],[0.6715438796890424,0.39353969989492943],[0.6921209091375022,0.403329131149418],[0.7121766227294375,0.4145145932553623],[0.7316959701837616,0.4270949505033044],[0.7506622184373776,0.44106912996751896],[0.7690569329097638,0.45643595836974],[0.7868599602685655,0.47319399075826535],[0.8040494134848951,0.49134133036084493],[0.8206016600367624,0.5108754390303755],[0.836491314193073,0.5317929377761511],[0.8516912343882207,0.5540893969624162],[0.8661725267773835,0.5777591158624069],[0.8799045561439925,0.6027948913822488],[0.8928549654118472,0.6291877759172059],[0.9049897050931245,0.6569268244750913],[0.9162730740777909,0.6859988314001981],[0.9266677732369775,0.7163880572577543],[0.9361349733696592,0.7480759466951751],[0.9446343990649269,0.7810408383833435],[0.9521244300773343,0.8152576684593171],[0.9585622218157968,0.850697669240879],[0.9639038465226297,0.887328065362093],[0.9681044566633706,0.9251117698850612],[0.9711184719547967,0.964007083372762],[0.9762927302361545,0.9411453371675542],[0.9810179042549585,0.9175595387399377],[0.9852841908893869,0.8933449272665362],[0.9890828815546442,0.8685950867362257],[0.9924063079503017,0.8434016719031151],[0.9952477833848128,0.8178541699182343],[0.9976015405186867,0.7920396969476408],[0.9994626663228529,0.766042828736093],[1.0,0.7557648200492655],[1.0,1.0],[0.28053703905151195,1.0000000000085483],[0.2641717947515385,0.9969306549664047],[0.2482856044459587,0.9928590752678009],[0.23288625527042303,0.9878445807073982],[0.21798015396071008,0.9819459660028819],[0.20357241154232938,0.9752213147537421],[0.1896669296009533,0.9677278347228434],[0.17626648730281436,0.9595217138129462],[0.16337282842369721,0.9506579959578082],[0.1509867477341424,0.9411904760257764],[0.13910817617551582,0.931171612740752],[0.1277362643455297,0.9206524585586107],[0.11686946389171214,0.9096826053940669],[0.10650560648652135,0.8983101450708876],[0.09664198012783164,0.8865816433647361],[0.08727540257305566,0.8745421265201235],[0.07840229177410761,0.862235079148593],[0.07001873323374544,0.8497024524520373],[0.06212054425165472,0.8369846817608583],[0.054703335071191975,0.824120712429625],[0.047762566975235045,0.8111480331912446],[0.041293607412443936,0.7981027161329424],[0.035291782263783995,0.7850194625222614],[0.029752425383802437,0.7719316537777288],[0.02467092557229439,0.7588714069458717],[0.020042771150070377,0.7458696341131873],[0.015863592327960085,0.7329561052478566],[0.012129201571388196,0.7201595140310432],[0.008835632174232918,0.7075075463012177],[0.005979175265644303,0.6950269507969149],[0.0035564154824324953,0.6827436119436087],[0.0015642655479333337,0.6706826244890045],[6.279378907089465e-12,0.6588683698481123],[-0.00047520166649940576,0.6416728787637239],[-0.0007983944788317928,0.6237221538359325],[-0.0009833575503532782,0.605081387697032],[-0.0010437625525189186,0.585814650245398],[-0.0009931368204011562,0.565984729001839],[-0.0008448304005737903,0.5456529892859775],[-0.0006119869731676528,0.5248792536335959],[-0.0003075185535673392,0.5037216997370988],[5.591614846148479e-05,0.4822367760774363],[0.00046592985731181,0.46047913432575893],[0.0009104215111757672,0.43850157752520824],[0.001377587870282104,0.41635502301581784],[0.0018559321413538317,0.39408847903663435],[0.002334269812434516,0.3717490339268999],[0.002801731895543162,0.3493818568504715],[0.0032477657750684128,0.32703020898263596],[0.0036621338577834685,0.304735464124211],[0.004034910216198861,0.28253713774249467],[0.004356475411019467,0.26047292348055334],[0.0046175096710411884,0.23857873622395845],[0.004808984600218037,0.21688876086598516],[0.004922153572104068,0.19543550596719403],[0.004948540961679792,0.17424986156211447],[0.004879930353912891,0.15336116042345632],[0.004708351857467101,0.1327972421520517],[0.004426068640921693,0.1125845195178736],[0.004025562797825994,0.09274804653339976],[0.0034995206360099243,0.07331158779482555],[0.00284081747587964,0.05429768867880649],[0.0020425020320335267,0.03572774603225384],[0.0010977804424719044,0.017622079040023098],[0.0,0.0],[1.0000000000000002,-2.1839062514716832e-17]],"closed_recesses_normalized":[[[0.17342571149055463,0.15131335681005936],[0.5526747118200185,0.12804699067640352],[0.5370673290389033,0.14121660547772621],[0.5217423843326973,0.15474880163379562],[0.5067271764859119,0.1686166715953104],[0.4920492160861492,0.18279381180660872],[0.4777362803731266,0.19725427576992305],[0.46381646935939497,0.21197252789485885],[0.4503182634545469,0.226923397966452],[0.43727058283605236,0.2420820360656951],[0.42470284882300424,0.25742386777587456],[0.4126450475241657,0.2729245495063947],[0.4011277960489566,0.2885599237629549],[0.390182411589583,0.3043059741889218],[0.3798409837046469,0.320138780197452],[0.3701364501595194,0.3360344710072725],[0.3611026767068244,0.3519691788869303],[0.35277454122190327,0.3679189914026597],[0.3451880226434972,0.38385990245363805],[0.33838029520954865,0.3997677618651683],[0.3323898285224901,0.41561822329502657],[0.32725649402823476,0.43138669019065023],[0.3230216785489938,0.4470482595147497],[0.319728405572765,0.46257766293402597],[0.31742146507275376,0.47794920513961586],[0.31614755270911243,0.49313669893829937],[0.315955419354366,0.5081133967199152],[0.31689603198407545,0.5228519178683478],[0.3190227470872148,0.5373241716402545],[0.32239149787818183,0.551501274986698],[0.3270609967363976,0.5653534647372555],[0.33309295446245635,0.5788500035030102],[0.3405523181245659,0.5919590785830502],[0.3495075294787909,0.6046476930773921],[0.3583376076040272,0.6168999802205596],[0.36742306436053673,0.6285007595167378],[0.3767502739612884,0.63944663064652],[0.38630506130707254,0.6497347683044054],[0.39607271044677805,0.6593629437059507],[0.40603797473034003,0.6683295452875372],[0.4161850886844941,0.6766335984912036],[0.42649778163440066,0.6842747845266498],[0.4369592930866354,0.6912534580028197],[0.44755238988101215,0.697570663322486],[0.4582593851102417,0.7032281497349813],[0.46906215879758856,0.7082283849447212],[0.4799421803135177,0.712574567176398],[0.49088053250288277,0.7162706356017764],[0.5018579374845519,0.7193212790378176],[0.5128547840755853,0.7217319428314729],[0.5238511567822192,0.7235088338528393],[0.5348268662900739,0.724658923525484],[0.545761481376254,0.7251899488305865],[0.5566343621564442,0.7251104112300498],[0.5674246945707965,0.7244295734629022],[0.5781115260034515,0.7231574541790422],[0.5886738019220207,0.721304820384649],[0.5990904034153568,0.7188831776843005],[0.6093401855005482,0.7159047583159405],[0.6194020160633595,0.7123825069862342],[0.6292548152903912,0.7083300645254602],[0.6388775954460916,0.7037617493928079],[0.6482495008435206,0.6986925370746975],[0.6573498478544529,0.6931380374304129],[0.6661581648020977,0.6871144700508268],[0.6746542315784111,0.6806386377072127],[0.662207055783746,0.698961920098576],[0.6492127662343921,0.7166085578584165],[0.6357145677374068,0.7335444518895038],[0.621756475804343,0.7497369498488579],[0.6073831692700342,0.7651549155705316],[0.5926398433687373,0.7797687893210377],[0.5775720642509318,0.7935506387297401],[0.5622256258791413,0.8064742003245967],[0.5466464101872398,0.8185149116890895],[0.5308802513260024,0.8296499343379734],[0.5149728047493733,0.8398581674865817],[0.498969421822353,0.8491202529600235],[0.4829150305538358,0.8574185715539888],[0.4668540229774651,0.8647372312174711],[0.45083014962185336,0.8710620474791083],[0.43488642142956624,0.876380516582789],[0.419065019403175,0.8806817818345098],[0.4034072121775193,0.8839565936912448],[0.38795328164097204,0.8861972641438987],[0.37274245665579675,0.887397615960537],[0.3578128548593054,0.8875529273633078],[0.34320143246404133,0.8866598727132624],[0.3289439419170496,0.8847164597720922],[0.31507489722579224,0.881721964099169],[0.30162754671160624,0.8776768611268039],[0.28863385291091065,0.8725827564368821],[0.276124479309609,0.8664423147386279],[0.26412878356724817,0.8592591880207832],[0.25267481686429966,0.851037943322548],[0.24178932898818356,0.8417839905368041],[0.23149777876108701,0.8315035106269419],[0.22182434940488555,0.8202033846055694],[0.21064502632772653,0.8024320989614424],[0.20041360728676913,0.7837461313067978],[0.19109331360641468,0.7642397838259282],[0.18264751597813578,0.7440039267153576],[0.1750398715864557,0.7231259583723822],[0.1682344454504893,0.7016897937269903],[0.16219581680165496,0.6797758777181577],[0.15688917137278352,0.6574612210553745],[0.15228038050809156,0.6348194555666956],[0.14833606802006097,0.6119209066096701],[0.14502366572084852,0.5888326802060289],[0.14231145854485078,0.5656187627506035],[0.140168620157758,0.5423401313359385],[0.1385652399178687,0.5190548729234358],[0.13747234201944514,0.49581831077723443],[0.13686189760706938,0.4726831367565432],[0.1367068306057338,0.449699548234427],[0.13698101796494352,0.4269153885751847],[0.13765928496748375,0.4043762902578512],[0.1387173962055185,0.38212581987976074],[0.14013204277908362,0.3602056244115327],[0.14188082622533357,0.3386555782034958],[0.14394223964156927,0.3175139303638759],[0.14629564642142442,0.29681745224158834],[0.14892125698187053,0.2766015848518865],[0.15180010381905887,0.25690058618221545],[0.15491401519357054,0.23774767840927372],[0.15824558771038763,0.21917519514745537],[0.16177815802584986,0.20121472893454273],[0.1654957738829529,0.18389727924383883],[0.16938316464748032,0.1672534013940173]]],"edge_recess_intersections_normalized":[[1.0,0.6091181941685228],[1.0,0.7557648200492655]]};
// D-043: source photograph contours, perspective-rectified and scaled to this room.
// One connected lower panel; the two curved recesses are cut into it. No detached crescents/disc.
const bedroom2CeilingLayout={x0:12.1275,x1:26.25,z0:.375,z1:12.63,inner:[12.9475,1.195,23.3225,11.81],panel:[13.28,1.53,22.99,11.475],
 frameY:9.58,bandY:9.60,hubY:9.60,deckY:9.78,thickness:.12,
 fan:{x:13.28+bedroom2CeilingTrace.fan_mount_normalized[0]*(22.99-13.28),z:1.53+bedroom2CeilingTrace.fan_mount_normalized[1]*(11.475-1.53),y:8.70},downlights:[]};
function buildBedroom2Ceiling(){
 const L=bedroom2CeilingLayout,g=new T.Group();g.name='Bedroom 2 reference false ceiling';ceilings.add(g);
 function surface(name,outer,holes,y,finish,t=0){
  const shape=new T.Shape();outer.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
  for(const hole of holes||[])shape.holes.push(ceilingPath(hole));
  const material=finish.clone();material.side=T.DoubleSide;
  const geom=t?new T.ExtrudeGeometry(shape,{depth:t,bevelEnabled:false,curveSegments:32}):new T.ShapeGeometry(shape);
  const o=mesh(geom,material,g,name);o.rotation.x=-Math.PI/2;o.position.y=y;return o;
 }
 const rectangle=([x0,z0,x1,z1])=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],inner=rectangle(L.inner);
 surface('Bedroom 2 fitted rectangular cove border',rectangle([L.x0,L.z0,L.x1,L.z1]),[inner],L.frameY,falseCeilingPaint,.17);
 const warm=mat('Bedroom 2 concealed warm reference cove wash','#fff3df',.95,0,{emissive:'#ffdda8',emissiveIntensity:.45,side:T.DoubleSide});
 surface('Bedroom 2 recessed warm cove backing',inner,[],L.deckY-.006,warm);
 // Only this affine map changes the reference's dimensions; curve coordinates remain fixed.
 const map=([u,v])=>[L.panel[0]+u*(L.panel[2]-L.panel[0]),L.panel[1]+v*(L.panel[3]-L.panel[1])];
 const panelOutline=bedroom2CeilingTrace.panel_outline_normalized.map(map),closedHoles=bedroom2CeilingTrace.closed_recesses_normalized.map(p=>p.map(map));
 const paths=['upper_left_recess','lower_right_recess'].map(k=>bedroom2CeilingTrace.paths_normalized[k].map(map));
 const panel=surface('Bedroom 2 connected reference S-panel',panelOutline,closedHoles,L.bandY,falseCeilingPaint,L.thickness);
 panel.userData={connectedPanelCount:1,curvedRecessCount:2,closedRecessCount:1,edgeRecessCount:1,referenceGeometry:'Photograph outlines; affine dimensions only',separateCentreDisc:false};
 g.userData={decision:'D-043',sourcePhoto:bedroom2CeilingTrace.source,finish:'Matte white, concealed warm light',centre:'Fan follows reference mounting point; no separate disc/light',siteHolds:['RFI-014','RFI-015']};
 return {group:g,paths,panel,panelOutline,closedHoles,inner,layout:L,trace:bedroom2CeilingTrace};
}
const bedroom2Ceiling=buildBedroom2Ceiling();
for(const [x,z] of [[15.0,2.2],[21.7,2.2],[15.0,10.8],[21.7,10.8]]){const light=new T.PointLight('#ffe1b0',2.4,8,2);light.position.set(x,9.74,z);light.name='Bedroom 2 concealed cove wash';scene.add(light);roomLights.push({room:'bedroom-2',light,power:2.4,noShadow:true});}

// Bedroom 3: two stepped, rounded frames with separate warm concealed lines.
roundedCeilingBand('Bedroom 3 outer',roundedCeilingPoints(16.65,40.45,25.38,53.96,1.18),roundedCeilingPoints(17.20,41.15,24.83,53.26,1.12),9.59);
roundedCeilingBand('Bedroom 3 inner',roundedCeilingPoints(17.65,41.8,24.38,52.6,1.02),roundedCeilingPoints(18.30,42.50,23.73,51.90,.85),9.66);

// Keep the luminous channels at least 2.10 ft / 640 mm from the upper-cabinet fronts.
// This allows a provisional 1.37 ft loft shutter to lift with about 180 mm to the fixture edge.
const kitchenLightWestX=.75+kitchenWallCabinetDepth+2.10;
const kitchenLightSouthZ=49.2525-kitchenWallCabinetDepth-2.10;
const kitchenDownlightCentres=[[5.0,43.3],[10.4775,44.57],[12.85,44.95]];
for(const [x0,z0,x1,z1] of [[kitchenLightWestX,40.0,kitchenLightWestX,44.05],
 [kitchenLightWestX+.60,41.0,11.15,41.0],[kitchenLightWestX,39.35,12.65,39.35],
 [13.25,39.35,13.25,44.1],[4.15,44.65,4.15,45.35],
 [4.75,kitchenLightSouthZ,13.2,kitchenLightSouthZ],[11.85,41.60,11.85,43.0]])
 lineTube([[x0,9.565,z0],[x1,9.565,z1]],.055,ceilingWarm,ceilings).name='Kitchen right-angle luminous line';
for(const v of P.voids){const [a,b,c,d]=v.bounds;box(c-a,.05,d-b,(a+c)/2,.007,(b+d)/2,mat(v.id+' shaft depth cue','#6b736c',.98),building,v.name+' — termination provisional');}
function wallSegment(w,a,b,sill,lintel){
 if(b-a<.00001||lintel-sill<.00001)return;const [x0,z0,x1,z1]=w.bounds;
 const o=w.axis==='x'?box(b-a,lintel-sill,z1-z0,(a+b)/2,(sill+lintel)/2,(z0+z1)/2,ivory,building,w.name):box(x1-x0,lintel-sill,b-a,(x0+x1)/2,(sill+lintel)/2,(a+b)/2,ivory,building,w.name);
 const c=w.axis==='x'?[a,z0,b,z1]:[x0,a,x1,b];if(sill<2)collision(w.name,...c,lintel);
 if(sill===0){if(w.axis==='x')box(b-a,.25,z1-z0+.025,(a+b)/2,.13,(z0+z1)/2,trim);else box(x1-x0+.025,.25,b-a,(x0+x1)/2,.13,(a+b)/2,trim);}
 o.userData={architectural:true,pdf:w.pdf,provisional:w.provisional};
}
function polyIn(x,z,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,zi]=poly[i],[xj,zj]=poly[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c;}return c;}
function roomAt(x,z){for(const r of P.rooms)if(polyIn(x,z,r.polygon))return r.id;for(const v of P.voids){const [a,b,c,d]=v.bounds;if(x>a&&x<c&&z>b&&z<d)return 'void';}return null;}
const windowLights=[];
if(FX.RectAreaLightUniformsLib)FX.RectAreaLightUniformsLib.init();
function windowLight(w,op,width,h){
 const [x0,z0,x1,z1]=w.bounds,ax=w.axis==='x',cx=ax?(op.start+op.end)/2:(x0+x1)/2,cz=ax?(z0+z1)/2:(op.start+op.end)/2;
 const A=ax?[cx,cz-1.3]:[cx-1.3,cz],B=ax?[cx,cz+1.3]:[cx+1.3,cz],ra=roomAt(...A),rb=roomAt(...B);
 const outdoorish=r=>!r||['void','stairs','terrace'].includes(r),lit=r=>!outdoorish(r);
 let dir=0,room=null,reach=1;
 if(lit(ra)&&outdoorish(rb)){dir=-1;room=ra;reach=rb==='terrace'?1:rb==='stairs'?.45:rb==='void'?.4:1;}
 else if(lit(rb)&&outdoorish(ra)){dir=1;room=rb;reach=ra==='terrace'?1:ra==='stairs'?.45:ra==='void'?.4:1;}
 if(!dir)return;
 const L=new T.RectAreaLight('#fff1dc',1,Math.max(.2,width-.14),Math.max(.2,h-.15));
 const px0=ax?cx:cx+dir*.18,pz0=ax?cz+dir*.18:cz;L.position.set(px0,op.sill+h/2,pz0);L.lookAt(ax?cx:cx+dir*6,op.sill+h/2,ax?cz+dir*6:cz);
 scene.add(L);windowLights.push({light:L,room,reach,x:cx,z:cz,area:width*h});
}
function updateWindowLights(){
 const cam=camera.position,camRoom=mode==='walk'?roomAt(cam.x,cam.z):null;
 for(const wl of windowLights){
  let k=mode==='overview'?.55:(camRoom===wl.room?1:.14);
  const dayI=Math.min(8,wl.area*1.1)*wl.reach;
  wl.light.intensity=night?k*Math.min(2.2,wl.area*.25)*wl.reach:k*dayI;
  wl.light.color.set(night?'#8fa8d4':'#fff1dc');
 }
}
function openingFrame(w,op){
 const [x0,z0,x1,z1]=w.bounds,x=w.axis==='x'?(op.start+op.end)/2:(x0+x1)/2,z=w.axis==='z'?(op.start+op.end)/2:(z0+z1)/2,
  width=op.end-op.start,h=op.lintel-op.sill,group=new T.Group();group.position.set(x,op.sill,z);if(w.axis==='z')group.rotation.y=Math.PI/2;building.add(group);group.name=op.id+' '+op.kind;
 const depth=w.axis==='x'?z1-z0:x1-x0;
 if(op.kind==='window'){
  box(width,.08,depth+.07,0,.015,0,trim,group,'Window sill');
  for(const sx of [-1,1])box(.09,h,.10,sx*(width/2-.045),h/2,0,charcoal,group,'Window jamb');
  for(const yy of [0,h])box(width,.09,.10,0,yy,0,charcoal,group,'Window frame');
  box(.055,h,.085,0,h/2,0,charcoal,group,'Window mullion');
  box(width-.12,h-.13,.025,0,h/2,0,windowGlass,group,'Window glass');
  windowLight(w,op,width,h);
  if(op.id==='W9'||op.id==='W4'){
   for(let xx=-width/2+.1;xx<width/2;xx+=.19)box(.025,h-.15,.025,xx,h/2,.04,metal,group,'Ventilator louvre');
  }else{
   box(.025,.20,.07,.07,h*.5,.09,metal,group,'Window latch');
  }
 }else if(op.kind==='lift'){
  for(const sx of [-1,1])box(.16,h+.2,depth+.02,sx*(width/2+.07),h/2,0,metal,group,'Lift surround');
  box(width+.28,.15,depth+.02,0,h+.02,0,metal,group);
  for(const sx of [-1,1])box(width/2-.02,h-.05,.06,sx*(width/4+.01),h/2,0,metal,group,'Lift sliding panel');
  box(.035,h-.2,.075,0,h/2,.05,charcoal,group);
  box(.27,.7,.04,width/2+.35,3.5,.05,metal,group,'Lift call station');
  sphere(.08,.08,.03,width/2+.35,3.7,.078,warmLight,group);sphere(.08,.08,.03,width/2+.35,3.43,.078,charcoal,group);
 }else if(op.id==='D1'){
  // 28 Nov 2026: the client confirms the rear-shaft door is a sliding door, not a hinged leaf. Modelled as a two-track,
  // two-panel aluminium slider in the wall thickness (charcoal frames and glazing matching W1 beside it, assumed).
  // Nothing swings into the room or the shaft; the room-side panel parks over the shaft-side one.
  for(const sx of [-1,1])box(.10,h,depth-.03,sx*(width/2-.05),h/2,0,charcoal,group,'D1 sliding door frame jamb');
  box(width,.10,depth-.03,0,h-.05,0,charcoal,group,'D1 sliding door frame head');
  box(width,.045,depth-.03,0,.0225,0,metal,group,'D1 sliding door twin bottom track');
  const inner=(width-.20)/2,pw=inner+.06,cx=inner-pw/2+.0,ph=h-.16,pivot=new T.Group();pivot.position.set(x,0,z);pivot.name='D1 sliding panels';doorLeaves.add(pivot);
  const leaves={};
  for(const [side,k,zz] of [['west',-1,.07],['east',1,-.07]]){
   const leaf=new T.Group();leaf.name='D1 '+side+' sliding panel ('+(k<0?'room-side':'shaft-side')+' track)';leaf.position.set(k*(inner-pw/2),0,zz);pivot.add(leaf);
   for(const sx of [-1,1])box(.10,ph,.055,sx*(pw/2-.05),.07+ph/2,0,charcoal,leaf,'D1 panel stile');
   for(const yy of [.07,3.0,.07+ph])box(pw,.10,.055,0,yy,0,charcoal,leaf,'D1 panel rail');
   box(pw-.16,ph-.14,.02,0,.07+ph/2,0,windowGlass,leaf,'D1 panel glazing');
   box(.035,.55,.05,-k*(pw/2-.05),3.6,k<0?.045:-.045,metal,leaf,'D1 panel pull');
   leaves[side]=leaf;
  }
  const closedX=-(inner-pw/2),openX=inner-pw/2;leaves.west.position.x=openX;
  doorPivots.push({id:'D1',hinge:leaves.west,base:pivot,open:true,openAngle:0,slide:{closedX,openX},twoWay:false,bounds:[op.start,z0,op.end,z1]});
  feature('D1 two-panel sliding door','door',x,z,width,depth,op.lintel,'Client confirmation 28 Nov 2026: the rear-shaft door slides. Two-track two-panel aluminium slider assumed (glazed, charcoal, matching W1); confirm frame, glazing and lock on site. Clear opening with one panel parked is about 490 mm');
 }else{
  for(const sx of [-1,1])box(.10,h,.14,sx*(width/2-.05),h/2,0,oak,group,'Door jamb');
  box(width,.10,.14,0,h-.05,0,oak,group,'Door head');
  // Modelled doors can be closed for review; open leaves do not change opening sizes.
  const pivot=new T.Group();pivot.position.set(x,0,z);if(w.axis==='z')pivot.rotation.y=Math.PI/2;doorLeaves.add(pivot);
  const right=['D1','D3','D5','D6','D8'].includes(op.id),direction=right?-1:1;
  const openAngle=['D1','D9'].includes(op.id)?-Math.PI/2:Math.PI/2;
  const hinge=new T.Group();hinge.position.x=direction*(-width/2+.075);pivot.add(hinge);
  rb(width-.15,h-.12,.12,direction*(width-.15)/2,(h-.12)/2,.02,oak,hinge,.025,'Flush laminate door '+op.id);
  box(.05,.36,.16,direction*(width-.35),3.15,.13,metal,hinge,'Door handle');box(.3,.05,.05,direction*(width-.48),3.25,.21,metal,hinge,'Lever handle');
  for(const yy of [.7,h/2,h-.7])cylinder(.035,.14,0,yy,.04,metal,hinge);
  hinge.rotation.y=openAngle;doorPivots.push({id:op.id,hinge,base:pivot,open:true,openAngle,twoWay:['D6','D9'].includes(op.id),bounds:w.axis==='x'?[op.start,z0,op.end,z1]:[x0,op.start,x1,op.end]});
 }
 feature(op.id+' '+op.kind,op.kind,x,z,w.axis==='x'?width:depth,w.axis==='z'?width:depth,op.lintel,'Architect plan: opening position and annotated height');
}
for(const w of P.walls){const start=w.axis==='x'?w.bounds[0]:w.bounds[1],end=w.axis==='x'?w.bounds[2]:w.bounds[3];let cur=start;
 for(const op of [...w.openings].sort((a,b)=>a.start-b.start)){wallSegment(w,cur,op.start,0,w.height);wallSegment(w,op.start,op.end,0,op.sill);wallSegment(w,op.start,op.end,op.lintel,w.height);openingFrame(w,op);cur=op.end;}
 wallSegment(w,cur,end,0,w.height);
}
for(const c of P.columns){const [a,b,d,e]=c.bounds;const o=box(d-a,10,e-b,(a+d)/2,5,(b+e)/2,ivory,building,c.name);o.userData={architectural:true,pdf:c.pdf};collision(c.name,a,b,d,e);}

function cabinet(name,x,z,w,d,h,rotation=0,finish=oak,drawers=false,parent=building,loftY=0){
 const g=new T.Group();g.name=name;g.position.set(x,0,z);g.rotation.y=rotation;parent.add(g);
 for(const sx of [-1,1])box(.06,h-.2,d,sx*(w/2-.03),h/2+.1,0,finish,g,'Cabinet side');
 box(w-.12,h-.2,.05,0,h/2+.1,-d/2+.025,finish,g,'Cabinet back');
 box(w-.12,.055,d-.05,0,.25,0,finish,g,'Cabinet base');box(w-.1,.2,d-.08,0,.10,0,charcoal,g,'Recessed plinth');
 let n=Math.max(1,Math.round(w/1.8)),sw=w/n;
 if(drawers){for(let j=0;j<3;j++){let yy=.25+(h-.3)*(j+.5)/3;box(w-.065,(h-.3)/3-.055,.055,0,yy,d/2+.035,finish,g,'Drawer front');box(.45,.035,.055,0,yy+.14,d/2+.085,metal,g,'Drawer pull');}}
 else if(loftY){ // 28 Nov 2026: full-height wardrobe; lower shutters + loft shutters stopping ~6 mm under the false ceiling
  box(w-.12,.07,d-.08,0,loftY,0,finish,g,'Loft deck');box(w,.06,d,0,h-.03,0,finish,g,'Top beneath false ceiling');
  for(let j=0;j<n;j++){let xx=-w/2+sw*(j+.5);box(sw-.06,loftY-.29,.055,xx,.25+(loftY-.29)/2,d/2+.035,finish,g,'Laminate shutter');box(.025,.38,.06,xx+sw/2-.12,3.45,d/2+.085,metal,g,'Easy grip handle');
   box(sw-.06,h-loftY-.065,.055,xx,loftY+.05+(h-loftY-.065)/2,d/2+.035,finish,g,'Laminate loft shutter');box(.025,.26,.06,xx+sw/2-.12,loftY+.40,d/2+.085,metal,g,'Loft handle');}}
 else for(let j=0;j<n;j++){let xx=-w/2+sw*(j+.5);box(sw-.06,h-.3,.055,xx,(h+.15)/2,d/2+.035,finish,g,'Laminate shutter');box(.025,.38,.06,xx+sw/2-.12,h*.48,d/2+.085,metal,g,'Easy grip handle');}
 if(h<4)box(w+.045,.06,d+.045,0,h+.025,0,granite,g,'Granite top');
 if(parent===building){const sw90=Math.abs(Math.sin(rotation))>.5;let W=sw90?d:w,D=sw90?w:d;collision(name,x-W/2,z-D/2,x+W/2,z+D/2,h,'cabinet');furniture.push({name,type:'cabinet',x,z,w:W,d:D,h});}
 return g;
}
function bedside(x,z,rotation=0,finish=oak,w=1.6){return cabinet('Bedside drawer',x,z,w,1.3,1.6,rotation,finish,true);}
// D-050 (29 Nov 2026): bedsides sit 10 mm off the wall (granite top back edge) and clear of the bed base.
const bedsideWallGap=10/304.8,bedsideBackToCentre=1.3/2+.045/2,bedsideAtWall=face=>face+bedsideWallGap+bedsideBackToCentre;
function bed(name,x,z,w,l,rotation=0,accent=blanket){
 const g=new T.Group();g.name=name;g.position.set(x,0,z);g.rotation.y=rotation;building.add(g);
 rb(w+.08,.64,l+.06,0,.48,0,oak,g,.065,'Bed storage base');
 rb(w,.58,l,0,1.1,0,bedding,g,.13,'Mattress');
 rb(w+.04,3.20,.22,0,1.85,-l/2-.065,oak,g,.07,'Walnut framed headboard');
 rb(w-.22,2.87,.08,0,1.86,-l/2+.075,linen,g,.10,'Plain upholstered headboard insert');
 soft(w+.02,.16,l*.6,0,1.44,l*.17,bedding,g,'Cotton duvet','y',.10,.45,.02);
 rb(w+.04,.11,l*.3,0,1.53,l*.26,accent,g,.045,'Cotton foot throw');
 for(const sx of [-1,1]){const pillow=soft(w*.40,.42,1.30,sx*w*.24,1.98,-l/2+.62,bedding,g,'Cotton pillow','y',.30,.70,.10);pillow.rotation.x=-1.05;const cushion=soft(1.15,1.15,.38,sx*w*.22,1.94,-l/2+1.28,accent,g,'Accent pillow','z',.24,.62,.05);cushion.rotation.x=-.32;}
 for(const sx of [-1,1])for(const sz of [-1,1])box(.16,.23,.16,sx*(w/2-.3),.115,sz*(l/2-.3),charcoal,g);
 contact(w+1,l+1,x,z,building,.17);
 const sw90=Math.abs(Math.sin(rotation))>.5,W=sw90?l:w,D=sw90?w:l;collision(name,x-W/2,z-D/2,x+W/2,z+D/2,1.55,'bed');furniture.push({name,type:'bed',x,z,w:W,d:D,h:1.55});return g;
}
function curtain(name,x,z,w,h,rotation=0,y=0,options={}){
 const g=new T.Group();g.name=name;g.position.set(x,y,z);g.rotation.y=rotation;building.add(g);
 cylinder(.035,options.rodWidth??w+.3,0,h+.12,0,charcoal,g).rotation.z=Math.PI/2;
 const cloth=mat(name+' cotton','#e1dccf',1,0,{...pbr(TX.linen,.9),side:T.DoubleSide,physical:true,sheen:.9,sheenRoughness:.55,sheenColor:new T.Color('#f6eee0')});
 for(const sx of [-1,1]){let cw=w*.22,seg=18;const gg=new T.PlaneGeometry(cw,h,seg,1),p=gg.attributes.position;uvScale(gg,cw*1.6,h);for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)/cw*6*Math.PI)*(options.pleatDepth??.075));gg.computeVertexNormals();const o=mesh(gg,cloth,g,'Washable curtain panel');o.position.set(sx*(w/2-cw/2),h/2,0);}
}
function art(x,y,z,w,h,rotation=0,scheme=['#eee0c9','#bd7b5b','#758c9c']){
 const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rotation;building.add(g);
 box(w+.1,h+.1,.045,0,0,0,oak,g,'Simple art frame');
 const c=document.createElement('canvas');c.width=600;c.height=700;const a=c.getContext('2d');a.fillStyle=scheme[0];a.fillRect(0,0,600,700);a.fillStyle=scheme[1];a.beginPath();a.ellipse(260,270,190,270,-.25,0,Math.PI*2);a.fill();a.fillStyle=scheme[2];a.beginPath();a.ellipse(400,470,175,195,.6,0,Math.PI*2);a.fill();a.strokeStyle='#e8e2d4';a.lineWidth=5;a.beginPath();a.moveTo(140,600);a.bezierCurveTo(380,570,180,90,460,110);a.stroke();
 const m=new T.MeshStandardMaterial({map:new T.CanvasTexture(c),roughness:.9});m.map.colorSpace=T.SRGBColorSpace;const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.z=.032;g.add(o);
}
function botanicalArt(x,y,z,w,h,rotation=0,accent='#b56f4f'){
 const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rotation;building.add(g);
 box(w+.10,h+.10,.045,0,0,0,oak,g,'Slim walnut botanical art frame');
 const c=document.createElement('canvas');c.width=600;c.height=760;const a=c.getContext('2d');
 a.fillStyle='#eee6d9';a.fillRect(0,0,600,760);a.strokeStyle='#536049';a.lineWidth=11;a.lineCap='round';a.beginPath();a.moveTo(295,675);a.bezierCurveTo(280,520,330,340,292,105);a.stroke();
 const leaves=[[270,590,-.72],[335,530,.58],[245,460,-.75],[348,400,.60],[250,325,-.72],[332,260,.55],[282,180,-.38]];
 for(const [xx,yy,rr] of leaves){a.save();a.translate(xx,yy);a.rotate(rr);a.fillStyle='#65704f';a.beginPath();a.ellipse(0,0,54,112,0,0,Math.PI*2);a.fill();a.restore();}
 a.fillStyle=accent;a.beginPath();a.ellipse(400,292,104,150,.42,0,Math.PI*2);a.fill();
 const m=new T.MeshStandardMaterial({map:new T.CanvasTexture(c),roughness:.92});m.map.colorSpace=T.SRGBColorSpace;const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.z=.032;g.add(o);
}
function tv(name,x,z,w,rotation=0,centerY=4){
 const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rotation;building.add(g);g.name=name;
 rb(w+.07,w*.5625+.06,.095,0,centerY,0,charcoal,g,.04,'TV bezel');box(w,w*.5625,.025,0,centerY,.062,screenMat,g,'TV screen');
 box(.7,.38,.06,0,centerY-.4,-.05,charcoal,g,'TV bracket');feature(name,'electrical',x,z,w,.2,centerY,'Proposed television and concealed power/data');
 // A subtle screen reflection, no product branding.
 const c=document.createElement('canvas');c.width=600;c.height=340;const a=c.getContext('2d'),gr=a.createLinearGradient(0,0,600,340);gr.addColorStop(0,'#263736');gr.addColorStop(.55,'#172323');gr.addColorStop(1,'#35413a');a.fillStyle=gr;a.fillRect(0,0,600,340);a.fillStyle='rgba(198,207,185,.08)';a.beginPath();a.moveTo(20,0);a.lineTo(300,0);a.lineTo(560,340);a.lineTo(280,340);a.fill();const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const m=new T.MeshStandardMaterial({map:tx,roughness:.19,metalness:.2});const o=new T.Mesh(new T.PlaneGeometry(w-.025,w*.5625-.025),m);o.position.set(0,centerY,.079);g.add(o);return g;
}
function switchPanel(name,x,y,z,rotation=0,n=3,socket=false){
 const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rotation;building.add(g);
 rb(.16+n*.13,.28,.038,0,0,0,white,g,.015,'Electrical faceplate');
 for(let i=0;i<n;i++){let xx=(i-(n-1)/2)*.13;if(socket){for(const [dx,dy] of [[-.028,-.022],[.028,-.022],[0,.028]]){const o=new T.Mesh(new T.CircleGeometry(.01,8),charcoal);o.position.set(xx+dx,dy,.026);g.add(o);}}else box(.085,.18,.015,xx,0,.025,trim,g,'Rocker switch');}
 feature(name,socket?'socket':'switch',x,z,.16+n*.13,.04,y);return g;
}
function sofaControlPanel(name,x,y,z,rotation=0){
 const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rotation;building.add(g);
 const face=new T.Group();face.rotation.x=-Math.PI/2;g.add(face);
 rb(.82,.32,.045,0,0,0,charcoal,face,.025,'Upward-facing sofa plank switch and charging faceplate');
 for(const xx of [-.30,-.17])box(.085,.18,.015,xx,0,.028,trim,face,'Sofa rocker switch');
 for(const [dx,dy] of [[-.035,-.032],[.035,-.032],[0,.035]]){const o=new T.Mesh(new T.CircleGeometry(.012,8),trim);o.position.set(.06+dx,dy,.028);face.add(o);}
 box(.10,.035,.015,.24,.045,.028,trim,face,'USB A outlet');box(.10,.055,.015,.24,-.055,.028,trim,face,'USB C outlet');
 feature(name,'switch/socket',x,z,.82,.05,y,'Accessible switches, Indian 6A socket, USB-A and USB-C on walnut sofa plank');return g;
}
function ac(name,x,z,rotation=0){const g=new T.Group();g.position.set(x,8.45,z);g.rotation.y=rotation;building.add(g);g.name=name;
 // R-014: split-unit profile (flat back, curved front sweeping into the outlet), extruded across the 2.9 ft width.
 const s=new T.Shape();s.moveTo(-.335,.40);s.lineTo(.12,.40);s.quadraticCurveTo(.335,.39,.335,.14);s.lineTo(.30,-.18);s.quadraticCurveTo(.27,-.38,.06,-.40);s.lineTo(-.335,-.40);s.closePath();
 const geo=new T.ExtrudeGeometry(s,{depth:2.80,bevelEnabled:true,bevelSize:.04,bevelThickness:.05,bevelSegments:4,curveSegments:16});geo.translate(0,0,-1.40);geo.rotateY(-Math.PI/2);geo.computeVertexNormals();
 mesh(geo,white,g,'Split AC indoor unit');
 box(2.55,.11,.30,0,-.33,.16,charcoal,g,'AC outlet');const flap=box(2.55,.02,.26,0,-.38,.26,white,g,'AC swing flap');flap.rotation.x=-.45;
 for(let i=0;i<9;i++)box(.012,.09,.22,-1.1+i*.275,-.32,.16,trim,g,'AC vertical vane');
 box(2.7,.008,.02,0,.12,.335,trim,g,'AC front panel groove');box(.20,.06,.012,1.05,-.05,.316,black,g,'AC display');box(.03,.02,.006,1.0,-.05,.324,warmLight,g,'AC display LED');
 feature(name,'AC',x,z,2.9,.7,8.45);}
function ceilingLight(room,x,z,ambientPower=26){
 const h=ceilingLevels[room]||9.95;
 cylinder(.40,.08,x,h-.04,z,trim);cylinder(.32,.025,x,h-.09,z,warmLight);const light=new T.PointLight('#ffe5bc',ambientPower,16,2);light.position.set(x,h-.6,z);scene.add(light);roomLights.push({room,light,power:ambientPower});feature(room+' ceiling light','light',x,z,.8,.8,h-.04);
}
function downlight(room,x,z){const h=ceilingLevels[room]||9.95,a=cylinder(.17,.045,x,h-.025,z,trim),b=cylinder(.13,.018,x,h-.056,z,warmLight);if(room==='living'){const i=livingCounterLayout.downlightPixels.findIndex(([u,v])=>Math.abs(px(u)-x)<1e-6&&Math.abs(pz(v)-z)<1e-6)+1;a.name='Living perimeter downlight '+i+' trim';b.name='Living perimeter downlight '+i+' LED';}feature(room+' downlight','light',x,z,.34,.34,h-.04);}
// R-006: framed mirror panel fixed to a wall or cabinet face (plan labels MIRROR). Group local +z faces the room.
function wallMirror(name,x,y,z,w,h,rotation=0,note='Architect plan: MIRROR'){
 const g=new T.Group();g.name=name;g.position.set(x,y,z);g.rotation.y=rotation;building.add(g);
 box(w+.1,h+.1,.04,0,h/2,-.005,oak,g,'Mirror frame');box(w,h,.03,0,h/2,.02,mirror,g,'Mirror glass');
 feature(name,'mirror',x,z,Math.abs(Math.cos(rotation))>.5?w:.05,Math.abs(Math.sin(rotation))>.5?w:.05,y+h,note);return g;
}
function fan(name,x,z){const room=roomAt(x,z),h=ceilingLevels[room]||9.78;const g=new T.Group();g.position.set(x,h-1.08,z);building.add(g);cylinder(.045,.75,0,.63,0,charcoal,g);cylinder(.20,.15,0,.08,0,greige,g);for(let i=0;i<3;i++){const b=rb(1.7,.03,.27,.80,0,0,greige,g,.05,'Fan blade');const pivot=new T.Group();pivot.rotation.y=i*Math.PI*2/3;g.remove(b);pivot.add(b);g.add(pivot);}feature(name,'fan',x,z,3.5,3.5,h-1.08);}
function ceilingPendantCluster(name,x,z,count,ceilingY){
 for(let i=0;i<count;i++){
  const a=i*2.399,r=i===0?0:.38+.22*(i%3),xx=x+r*Math.cos(a),zz=z+r*Math.sin(a);
  const drop=1.15+.22*(i%4),y=ceilingY-drop;
  cylinder(.055,drop,xx,ceilingY-drop/2,zz,charcoal).name=name.replace(' light cluster',' cluster')+' cord';
  sphere(.38,.38,.38,xx,y,zz,warmLight).name=name.replace(' light cluster',' cluster')+' globe';
 }
 feature(name,'light',x,z,2.2,2.2,ceilingY-1.8,'Suspended cluster; secure to slab and coordinate headroom and wiring on site');
}
function sconce(x,z,rotation=0,y=4.6){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rotation;building.add(g);cylinder(.11,.15,0,0,.08,metal,g).rotation.x=Math.PI/2;lineTube([[0,0,.15],[0,.1,.4],[0,.32,.4]],.025,metal,g);const o=mesh(new T.CylinderGeometry(.17,.23,.32,20),warmLight,g,'Diffused bedside light');o.position.set(0,.32,.4);}
function plant(x,z,h=2,parent=building){cylinder(h*.15,h*.26,x,h*.13,z,porcelain,parent,h*.12);cylinder(h*.13,.03,x,h*.265,z,soil,parent);for(let i=0;i<8;i++){let a=i*2.399,hh=h*(.5+.5*(i%3)/2),dx=Math.cos(a)*h*.25,dz=Math.sin(a)*h*.25;lineTube([[x,h*.25,z],[x+dx*.5,hh*.8,z+dz*.5],[x+dx,hh,z+dz]],.012,leaf,parent);const l=sphere(h*.15,h*.4,h*.04,x+dx,hh-.1,z+dz,leaf,parent);l.rotation.set(.35,a,-.3);}}

// MASTER BEDROOM — client sketch revision 2 (28 Nov 2026). The TV wall becomes a three-bay wardrobe wall (built
// after Bedroom 2 below, as it shares that wardrobe's finishes); the west wardrobe beside the bathroom gate, the TV,
// its console, both TV-wall stores and the store mirror are removed. The bed, both bedsides, the hidden locker, the
// art, sconces and bedside charging move south together (see masterShift below). The freed corner by window W1 takes
// a hinged corner wardrobe (rev 4; it replaced the dresser). No TV.
// 28 Nov 2026 (client): the group moves a further 450 mm towards the bathroom so that, looking straight in through
// the room gate D2 (z 16.755-20.2575 ft), the bathroom-side bedside is in view while the bed itself stays behind the
// wardrobe-end line: bed base south edge at z 16.745 ft. Total shift from the architect position 3.70 ft (1,128 mm).
const masterShift=3.70;
bed('Master bed 6 ft × 6 ft 6 in',px(260.34),pz(234.96)+masterShift,6,6.5,Math.PI/2);
// D-050: 450 mm overall bedsides with their backs on the west wall. The north one sits centred between the corner
// wardrobe gable (z 9.044 ft) and the bed base, about 22 mm clear each side; the south one mirrors the bed gap.
const masterBedsideW=450/304.8-.045,masterBedsideX=bedsideAtWall(.75),masterBedsideZ=[(9.044+10.665)/2,16.745+22/304.8+450/304.8/2];
for(const z of masterBedsideZ)bedside(masterBedsideX,z,Math.PI/2,oak,masterBedsideW);
// R-006: LOCKER HIDDEN in the NW bedside (plan note). Concealed steel locker behind the drawer bank, no visible front.
{const lk=new T.Group();lk.name='Master hidden locker (concealed inside NW bedside)';lk.position.set(masterBedsideX,0,masterBedsideZ[0]);lk.rotation.y=Math.PI/2;building.add(lk);
 box(1.2,.62,.55,0,.60,-.30,metal,lk,'Concealed steel locker body');box(1.24,.04,.59,0,.93,-.30,granite,lk,'Locker granite lid');
 feature('Master hidden locker','storage',masterBedsideX,masterBedsideZ[0],1.2,.55,.95,'Architect plan: LOCKER HIDDEN, concealed in the north bedside (moved with the bed, 28 Nov 2026); internal size and lock type to be confirmed');}
curtain('Master rear curtains',px(310),pz(159),6.5,9.1,0,.35);
art(px(207),4.9,pz(235)+masterShift,2.6,3,Math.PI/2);
sconce(px(207),pz(175)+masterShift,Math.PI/2);sconce(px(207),pz(294)+masterShift,Math.PI/2);
for(const zz of masterBedsideZ)switchPanel('Master bedside charging',.75+.019,2.05,zz,Math.PI/2,2,true);
ac('Master AC',px(333),pz(397.4),Math.PI);
// Keep the surface fitting inside the reshaped panel and north of the fan sweep; perimeter downlights retained.
{const x=5.40,z=10.90,h=9.62;
 cylinder(.40,.06,x,h-.03,z,trim).name='Master curved panel surface light trim';
 cylinder(.32,.02,x,h-.065,z,warmLight).name='Master curved panel surface light LED';
 const light=new T.PointLight('#ffe5bc',29,16,2);light.position.set(x,h-.6,z);scene.add(light);roomLights.push({room:'master',light,power:29});
 feature('master ceiling light','light',x,z,.8,.8,h-.03,'Surface light on the curved panel underside, outside the fan sweep (moved 28 Nov 2026 from above the lowered panel)');}
for(const [x,z] of [[3.65,7.20],[2.62,19.10],[8.75,7.60],[8.85,16.40]])downlight('master',x,z);fan('Master fan',px(276),pz(239)+masterShift);

// REAR SHAFT (R-011): revised plan draws a KOTTA/GRENITE SELF along the shaft's west wall: 1 ft 9 in deep (x 0.75-2.50 ft) over the full
// 4 ft 3 in length of the shaft (z 0.375-4.6275 ft). Height (2 ft 6 in), slab thickness and corbel supports are assumptions, and the shaft
// termination is not supplied - see RFI-011. This does not alter the shaft walls or the shaft's confirmed status.
{const kota=mat('Kota stone shelf','#8c9189',.82,0),kx0=.75,kx1=2.5,kz0=.375,kz1=4.6275,ky=2.5,kt=.125,kc=new T.Group();kc.name='Rear shaft kota shelf';building.add(kc);
 box(kx1-kx0,kt,kz1-kz0,(kx0+kx1)/2,ky-kt/2,(kz0+kz1)/2,kota,kc,'Kota stone shelf slab');
 for(const zz of [kz0+.5,(kz0+kz1)/2,kz1-.5])box(kx1-kx0-.15,.45,.35,(kx0+kx1)/2-.075,ky-kt-.225,zz,kota,kc,'Kota shelf corbel');
 collision('Rear shaft kota shelf',kx0,kz0,kx1,kz1,ky,'cabinet');furniture.push({name:'Rear shaft kota shelf',type:'cabinet',x:(kx0+kx1)/2,z:(kz0+kz1)/2,w:kx1-kx0,d:kz1-kz0,h:ky});
 feature('Rear shaft kota shelf','joinery',(kx0+kx1)/2,(kz0+kz1)/2,kx1-kx0,kz1-kz0,ky,'Architect plan (revised 14 Oct 2026): KOTTA/GRENITE SELF 1 ft 9 in x 4 ft 3 in along the shaft west wall; height, thickness and supports are assumptions (RFI-011)');}

// BEDROOM 2: the complete sleeping group shifts 1 ft 9.2 in toward the east
// almirah. The left table, charging points, artwork and fan retain alignment with the bed.
const b2ShiftPdf=28.24,b2BedPdfX=474.36+b2ShiftPdf,b2LeftTablePdfX=410.4+b2ShiftPdf,b2RightTablePdfX=539+b2ShiftPdf;
bed('Bedroom 2 bed 6 ft × 6 ft 6 in — shifted toward almirah',px(b2BedPdfX),pz(136.92),6,6.5,0);
bedside(px(b2LeftTablePdfX),bedsideAtWall(.375),0); // D-050: back on the north wall
// East-wall chain (room 12 ft 3 in, z 0.375-12.63 ft). Client QA 1 Nov 2026: the open niche widens from the
// north wall to the floating bedside's front line (z 2.345 ft, about 600 mm), absorbing the dead 3 in slot; the
// wardrobe shortens to 10 ft 3.4 in (3,135 mm). Depth stays 2 ft with the back on the east wall (x 26.25 ft).
const b2NorthZ=.375,b2SplitZ=2.345,b2EndZ=12.63;
const b2Face=mat('Bedroom 2 warm matte greige wardrobe shutters','#c9c5bc',.85,0,{bevel:true}),
 b2Inside=mat('Bedroom 2 light warm grey wardrobe carcass','#dedbd3',.91),
 b2Dark=mat('Bedroom 2 walnut shelf niche liner','#69513e',.82),
 b2Mirror=mat('Bedroom 2 pale blue-grey mirror glass','#d3dde0',.06,.12,{physical:true,clearcoat:1,clearcoatRoughness:.04});
function buildBedroom2Wardrobe(){
 const W=b2EndZ-b2SplitZ,D=2,H=9.58,loftY=7.88,bay=W/2,ovl=.115,slideX=bay/2-ovl/4,main=new T.Group();
 main.name='Bedroom 2 two-bay sliding wardrobe';main.position.set(px(596.4),0,(b2SplitZ+b2EndZ)/2);main.rotation.y=-Math.PI/2;building.add(main);
 box(W,.20,D,0,.10,0,charcoal,main,'Bedroom 2 wardrobe recessed plinth');
 for(const xx of [-W/2+.035,0,W/2-.035])box(.07,H-.20,D-.06,xx,(H+.20)/2,0,b2Inside,main,xx===0?'Bedroom 2 fixed central bay divider':'Bedroom 2 wardrobe end gable');
 box(W-.12,H-.20,.04,0,(H+.20)/2,-D/2+.02,b2Inside,main,'Bedroom 2 wardrobe back');
 box(W-.12,.07,D-.06,0,.245,0,b2Inside,main,'Bedroom 2 wardrobe base');
 box(W-.12,.07,D-.06,0,loftY,0,b2Inside,main,'Bedroom 2 upper-storage deck');
 box(W,.06,D,0,H-.03,0,oak,main,'Bedroom 2 wardrobe top beneath false ceiling');
 // The right compartment is an open full-height slot with a full 229 mm (0.751 ft) clear width and no shelves;
 // the hanging zone absorbs the difference.
 const compClear=.751,compGableX=W/2-.07-compClear-.03,colW=1.706,trays={};
 box(.06,loftY-.28,D-.10,compGableX,(loftY+.28)/2,0,b2Inside,main,'Bedroom 2 right bay 229 mm full-height compartment gable');
 for(const side of ['left','right']){
  const a=side==='left'?-W/2+.07:.035,workEnd=side==='left'?-.035:compGableX-.03,split=workEnd-colW-.0275;
  box(.055,loftY-.28,D-.16,split,(loftY+.28)/2,0,b2Inside,main,'Bedroom 2 '+side+' hanging and shelf-column gable');
  for(const yy of [4.25,5.43,6.61])box(colW,.055,D-.20,workEnd-colW/2,yy,0,b2Inside,main,'Bedroom 2 '+side+' adjustable shelf');
  box(split-a-.0275,.055,D-.16,(a+split)/2,3.58,0,b2Inside,main,'Bedroom 2 '+side+' hanging-zone base shelf');
  const rod=cylinder(.03,split-a-.10,(a+split)/2,7.12,.12,metal,main);rod.rotation.z=Math.PI/2;rod.name='Bedroom 2 '+side+' hanging rail';
  const hangW=split-a,count=Math.max(3,Math.min(5,Math.floor((hangW-.3)/.42)));
  for(let i=0;i<count;i++){
   const x=a+.30+i*(hangW-.6)/(count-1),cloth=[linen,greige,taupe,sage,linen][i];
   box(.34,2.10,.11,x,5.80,.02,cloth,main,'Bedroom 2 '+side+' hanging garment');
  }
  // Lower storage is split at the shelf-column gable so no drawer, tray or basket exceeds about 1 m.
  const tray=new T.Group();tray.name='Bedroom 2 '+side+' pull-out tray';main.add(tray);trays[side]=tray;
  for(const [u0,u1] of [[a,split-.0275],[split+.0275,workEnd]]){
   const uw=u1-u0,cx=(u0+u1)/2;
   box(uw-.04,.36,1.50,cx,3.32,.05,b2Inside,main,'Bedroom 2 '+side+' shallow drawer box');
   box(uw-.02,.40,.055,cx,3.32,.83,b2Inside,main,'Bedroom 2 '+side+' shallow drawer front');
   box(Math.min(.34,uw*.4),.035,.04,cx,3.36,.875,metal,main,'Bedroom 2 '+side+' drawer pull');
   box(uw-.04,.06,1.45,cx,2.40,.08,b2Inside,tray,'Pull-out tray base');
   box(uw-.02,.19,.045,cx,2.49,.82,b2Face,tray,'Pull-out tray front');
   for(const edge of [u0+.04,u1-.04])box(.04,.18,1.40,edge,2.47,.08,b2Inside,tray,'Pull-out tray side');
   box(uw-.06,.04,1.45,cx,.40,.06,b2Inside,main,'Bedroom 2 '+side+' open basket base');
   for(const edge of [u0+.04,u1-.04])box(.035,.62,1.45,edge,.71,.06,b2Inside,main,'Bedroom 2 '+side+' open basket side');
   box(uw-.06,.62,.035,cx,.71,-.66,b2Inside,main,'Bedroom 2 '+side+' open basket back');
   box(uw-.02,.42,.045,cx,.62,.80,b2Inside,main,'Bedroom 2 '+side+' open basket front lip');
   box(Math.min(.46,uw*.45),.035,.04,cx,.78,.84,metal,main,'Bedroom 2 '+side+' basket pull');
  }
  box(bay-.12,.055,D-.16,(side==='left'?-1:1)*bay/2,8.72,0,b2Inside,main,'Bedroom 2 '+side+' upper storage shelf');
 }
 // Independent tracks; each leaf laps 17.5 mm past the centre divider (35 mm total) and parks flush with the far end.
 for(const zz of [D/2+.06,D/2+.18])for(const yy of [.26,loftY-.055])box(W-.08,.025,.035,0,yy,zz,metal,main,'Bedroom 2 sliding-door track');
 const slides={};
 for(const side of ['left','right']){
  const leaf=new T.Group();leaf.name='Bedroom 2 '+side+' broad sliding shutter';leaf.position.set(side==='left'?-slideX:slideX,0,D/2+(side==='left'?.075:.19));main.add(leaf);
  box(bay+ovl/2,loftY-.32,.07,0,(loftY+.20)/2,0,b2Face,leaf,'Bedroom 2 '+side+' broad sliding face');
  const handleX=(side==='left'?1:-1)*((bay+ovl/2)/2-.17);
  box(.04,.56,.055,handleX,3.45,.073,oak,leaf,'Bedroom 2 '+side+' recessed vertical pull');
  slides[side]=leaf;
 }
 const upperDoors=[];
 for(const side of ['left','right']){
  const a=side==='left'?-W/2:0,b=side==='left'?0:W/2,doorW=bay/2-.06;
  for(const half of ['outer-left','outer-right']){
   const isLeft=half==='outer-left',hinge=new T.Group();
   hinge.name='Bedroom 2 '+side+' upper '+half+' hinged shutter';hinge.position.set(isLeft?a+.045:b-.045,0,D/2+.08);main.add(hinge);
   const center=isLeft?doorW/2:-doorW/2;
   box(doorW,H-loftY-.065,.055,center,loftY+.05+(H-loftY-.065)/2,0,b2Face,hinge,'Bedroom 2 upper hinged shutter face'); // 28 Nov 2026: top ~5 mm under the ceiling drop (clearance for the shutter swinging under it)
   box(.018,H-loftY-.095,.012,isLeft?doorW-.02:-doorW+.02,loftY+.05+(H-loftY-.065)/2,.047,charcoal,hinge,'Bedroom 2 upper shutter meeting-edge reveal');
   box(.035,.32,.05,isLeft?doorW-.16:-doorW+.16,(H+loftY)/2,.052,oak,hinge,'Bedroom 2 upper shutter pull');
   upperDoors.push({side,hinge,openAngle:isLeft?-1.25:1.25});
  }
 }
 // The open niche runs from the north wall to the bedside front: four equal walnut tiers above the
 // mattress-height table, warm LED profiles in both inner rear corners, and one widened upper door.
 const NW=b2SplitZ-b2NorthZ,niche=new T.Group();niche.name='Bedroom 2 bedside open shelf and upper cabinet';
 niche.position.set(px(596.36),0,(b2NorthZ+b2SplitZ)/2);niche.rotation.y=-Math.PI/2;building.add(niche);
 for(const xx of [-NW/2+.035,NW/2-.035])box(.07,H-1.39,D-.06,xx,(H+1.39)/2,0,oak,niche,'Bedroom 2 niche side');
 box(NW-.12,H-1.39,.055,0,(H+1.39)/2,-D/2+.03,b2Dark,niche,'Bedroom 2 niche dark back');
 const nicheShelves=[1.40,3.02,4.64,6.26,loftY];
 for(const yy of [...nicheShelves,H-.03])box(NW-.08,.065,D-.08,0,yy,0,oak,niche,'Bedroom 2 niche shelf or cap');
 for(let i=0;i<nicheShelves.length-1;i++){
  const y0=nicheShelves[i]+.0325,y1=nicheShelves[i+1]-.0325;
  for(const k of [-1,1])box(.03,y1-y0-.02,.03,k*(NW/2-.09),(y0+y1)/2,-D/2+.075,warmLight,niche,'Bedroom 2 niche inner-corner warm LED profile');
 }
 const nicheUpperHinge=new T.Group();nicheUpperHinge.name='Bedroom 2 corner upper cabinet hinge';
 nicheUpperHinge.position.set(-NW/2+.04,0,D/2+.07);niche.add(nicheUpperHinge);
 box(NW-.09,H-loftY-.065,.06,(NW-.09)/2,loftY+.05+(H-loftY-.065)/2,0,b2Face,nicheUpperHinge,'Bedroom 2 corner upper cabinet hinged shutter');
 box(.028,.30,.05,NW-.24,(H+loftY)/2,.055,oak,nicheUpperHinge,'Bedroom 2 corner upper cabinet pull');
 // Floating bedside at mattress-top height (1.39 ft): back just in front of the mirror, front flush with the
 // niche face less a 9 mm gap, so the north sliding leaf runs clear.
 const tZ0=.56,tZ1=b2SplitZ-.03,tD=tZ1-tZ0,tZ=(tZ0+tZ1)/2;
 const table=new T.Group();table.name='Bedroom 2 floating bedside table';table.position.set(px(b2RightTablePdfX),0,tZ);building.add(table);
 box(1.63,.08,tD,.01,1.35,0,granite,table,'Bedroom 2 mattress-height bedside top');
 box(1.53,.37,tD-.13,0,1.12,-.02,oak,table,'Bedroom 2 floating drawer carcass');
 box(1.49,.30,.055,0,1.13,tD/2-.07,b2Face,table,'Bedroom 2 one-drawer bedside front');
 box(.38,.03,.06,0,1.16,tD/2-.02,metal,table,'Bedroom 2 floating drawer pull');
 box(1.40,.31,.09,0,.96,-tD/2+.06,oak,table,'Bedroom 2 bedside concealed wall cleat');
 collision('Bedroom 2 floating bedside table',px(b2RightTablePdfX)-.82,tZ0,px(b2RightTablePdfX)+.82,tZ1,1.39,'cabinet');
 furniture.push({name:'Bedroom 2 floating bedside table',type:'cabinet',x:px(b2RightTablePdfX),z:tZ,w:1.63,d:tD,h:1.39});
 collision('Bedroom 2 two-bay sliding wardrobe',24.25,b2SplitZ,26.25,b2EndZ,H,'cabinet');
 collision('Bedroom 2 bedside open shelf',24.25,b2NorthZ,26.25,b2SplitZ,H,'cabinet');
 feature('Bedroom 2 two-bay sliding wardrobe','joinery',25.25,(b2SplitZ+b2EndZ)/2,2,W,H,'Client-approved sketch, QA-corrected 1 Nov 2026: 3,135 mm long; two lower sliding leaves with 35 mm overlap, paired hinged upper doors per bay; right bay keeps a 229 mm clear full-height open compartment without shelves; lower storage split at the shelf-column gable');
 feature('Bedroom 2 floating bedside and open niche','joinery',24.2,(b2NorthZ+b2SplitZ)/2,1.63,NW,H,'Client QA 1 Nov 2026: niche widened to about 600 mm, aligned with the mattress-height floating table; four equal tiers with inner-corner warm LED');
 return {main,slides,upperDoors,nicheUpperHinge,trays,bay,slideX,W,D,H,loftY,NW,compClear};
}
const bedroom2Wardrobe=buildBedroom2Wardrobe();
// MASTER WARDROBE WALL — client sketch revision 2 (28 Nov 2026). East wall from the column face (z 5.3775 ft) to the
// D2 north jamb (z 16.755 ft): three equal bays of 3.7925 ft (1,156 mm), Bedroom 2 finishes. 28 Nov 2026 (client): carcass
// runs to the 9.78 ft false ceiling and the loft shutters stop about 6 mm under it (no recessed filler band). Rev 4 (28 Nov 2026): the shallow north bay (Wardrobe 1) is replaced by a full-length
// mirror and stool beside the shaft door D1; a hinged corner wardrobe is added on the west wall. Wardrobes 2 and 3 (in front of the bed) are 2 ft deep with hanging space,
// two broad sliding shutters on a two-track system (client, 28 Nov 2026; replaced the bi-folds) and paired hinged loft doors.
function buildMasterWardrobe(){
 const Z0=5.3775,Z1=16.755,bay=(Z1-Z0)/3,H=ceilingLevels.master-.005,loftY=7.88,wallX=11.7525;
 const doorBottom=.24,doorTop=loftY-.04,doorH=doorTop-doorBottom;
 function carcass(g,W,D,label,endFinish){
  box(W,.20,D-.06,0,.10,-.03,charcoal,g,label+' recessed plinth');
  for(const xx of [-W/2+.035,W/2-.035])box(.07,H-.20,D,xx,(H+.20)/2,0,endFinish,g,label+' finished end gable');
  box(W-.12,H-.20,.04,0,(H+.20)/2,-D/2+.02,b2Inside,g,label+' back');
  box(W-.12,.07,D-.08,0,.245,-.03,b2Inside,g,label+' base');
  box(W-.12,.07,D-.08,0,loftY,-.03,b2Inside,g,label+' loft deck');
  box(W,.06,D,0,H-.03,0,b2Face,g,label+' top beneath false ceiling');
 }
 // SHAFT-SIDE CORNER WARDROBE (client, 28 Nov 2026 rev 4): replaces the dresser between the column face (z 5.3775 ft)
 // and the shaft-side bed table. 3 ft 8 in (1,118 mm) wide, 2 ft (610 mm) overall depth from the west wall, full height
 // to the false ceiling; hinged doors that open outward into the room (no sliders): one pair below, one pair of lofts.
 // The client chose 3 ft 8 in because a full 4 ft does not fit without slimming the bed table or moving the bed.
 const CZ0=5.3775,CW=3.6667,CD=1.88,corner=new T.Group();corner.name='Master shaft-side corner wardrobe — hinged';
 corner.position.set(.75+CD/2,0,CZ0+CW/2);corner.rotation.y=Math.PI/2;building.add(corner);
 carcass(corner,CW,CD,'Master corner wardrobe',b2Face);
 {const a=-CW/2+.07,b=CW/2-.07,colW=1.20,split=b-colW-.03;
  box(.055,loftY-.28,CD-.16,split,(loftY+.28)/2,-.03,b2Inside,corner,'Master corner wardrobe hanging / shelf-column gable');
  for(const yy of [1.30,2.65,4.00,5.35,6.70])box(colW,.055,CD-.20,split+.03+colW/2,yy,-.04,b2Inside,corner,'Master corner wardrobe shelf');
  const rod=cylinder(.03,split-a-.10,(a+split)/2,5.90,-.10,metal,corner);rod.rotation.z=Math.PI/2;rod.name='Master corner wardrobe hanging rail';
  box(split-a,.055,CD-.16,(a+split)/2,6.65,-.03,b2Inside,corner,'Master corner wardrobe shelf above rail');
  for(let k=0;k<3;k++)box(.34,2.15,.11,a+.32+k*(split-a-.64)/2,4.75,-.10,[taupe,linen,sage][k],corner,'Master corner wardrobe hanging garment');
  for(const [y,h] of [[.30,.75],[1.10,.80]]){box(split-a-.04,h-.05,1.50,(a+split)/2,y+h/2,0,b2Inside,corner,'Master corner wardrobe drawer box');
   box(split-a-.02,h-.04,.05,(a+split)/2,y+h/2,.79,b2Face,corner,'Master corner wardrobe internal drawer front');
   box(.40,.035,.04,(a+split)/2,y+h-.14,.83,metal,corner,'Master corner wardrobe drawer pull');}
  box(split-a,.055,CD-.16,(a+split)/2,1.94,-.03,b2Inside,corner,'Master corner wardrobe hanging-zone base shelf');
  box(CW-.14,.055,CD-.16,0,8.72,-.03,b2Inside,corner,'Master corner wardrobe loft shelf');}
 const cornerDoors=[],cdW=(CW-.09)/2-.002;
 for(const isLeft of [true,false]){
  // local -x is the south (bed-table) end; local +x the north (column) end. Both hinge on their outer edge.
  const side=isLeft?'south':'north',hx=isLeft?-CW/2+.045:CW/2-.045,dir=isLeft?1:-1;
  const lower=new T.Group();lower.name='Master corner wardrobe '+side+' hinged door';lower.position.set(hx,0,CD/2+.045);corner.add(lower);
  box(cdW,doorH,.06,dir*cdW/2,doorBottom+doorH/2,0,b2Face,lower,'Master corner wardrobe '+side+' door face');
  box(.035,.56,.035,dir*(cdW-.14),3.45,.045,oak,lower,'Master corner wardrobe '+side+' door pull');
  cornerDoors.push({kind:'lower',hinge:lower,openAngle:isLeft?-1.45:1.45});
  const loft=new T.Group();loft.name='Master corner wardrobe '+side+' loft door';loft.position.set(hx,0,CD/2+.08);corner.add(loft);
  box(cdW,H-loftY-.065,.055,dir*cdW/2,loftY+.05+(H-loftY-.065)/2,0,b2Face,loft,'Master corner wardrobe '+side+' loft door face');
  box(.035,.30,.035,dir*(cdW-.16),(H+loftY)/2,.045,oak,loft,'Master corner wardrobe '+side+' loft pull');
  cornerDoors.push({kind:'loft',hinge:loft,openAngle:isLeft?-1.25:1.25});
 }
 collision('Master shaft-side corner wardrobe',.75,CZ0,2.75,CZ0+CW,H,'cabinet');
 furniture.push({name:'Master shaft-side corner wardrobe',type:'cabinet',x:1.75,z:CZ0+CW/2,w:2,d:CW,h:H});
 feature('Master shaft-side corner wardrobe','joinery',1.75,CZ0+CW/2,2,CW,H,'Client 28 Nov 2026: full-height wardrobe on the west wall by the shaft, 1,118 mm (3 ft 8 in, client choice) x 610 mm overall, two outward-opening hinged doors (about 550 mm each, stop at about 83 degrees to clear the W1 curtain) and a hinged loft pair; hanging at about 1,800 mm, shelf column, two internal drawers. Confirm wall, column and bed-table clearances on site (RFI-017)');
 // Wardrobes 2–3: 2 ft deep, hanging + shelf column, two sliding lower shutters, hinged lofts (client, 28 Nov 2026).
 // Carcass 1.84 ft (561 mm) + a 49 mm two-track sliding zone = 2 ft (610 mm) overall, so the bed-foot passage is unchanged.
 const W=2*bay,D=1.84,main=new T.Group();main.name='Master wardrobes 2–3 — sliding';
 main.position.set(wallX-D/2,0,Z0+bay+W/2);main.rotation.y=-Math.PI/2;building.add(main);
 carcass(main,W,D,'Master wardrobes 2–3',b2Face);
 box(.07,H-.20,D-.06,0,(H+.20)/2,-.03,b2Inside,main,'Master wardrobe 2/3 central divider');
 const colW=1.30,upperDoors=[];
 for(let i=0;i<2;i++){
  const n=i+2,a=-W/2+i*bay+(i?.035:.07),b=-W/2+(i+1)*bay-(i?.07:.035),split=b-colW-.03;
  box(.055,loftY-.28,D-.16,split,(loftY+.28)/2,-.03,b2Inside,main,'Master wardrobe '+n+' hanging / shelf-column gable');
  for(const yy of [1.30,2.65,4.00,5.35,6.70])box(colW,.055,D-.20,split+.03+colW/2,yy,-.04,b2Inside,main,'Master wardrobe '+n+' shelf');
  // QA 28 Nov: rail at 1.80 m (reachable without a step in an older adults' room), shelf above it. With sliding shutters
  // there is no folded stack, so the internal drawers run the full width of the hanging zone (packer removed).
  const rod=cylinder(.03,split-a-.10,(a+split)/2,5.90,-.10,metal,main);rod.rotation.z=Math.PI/2;rod.name='Master wardrobe '+n+' hanging rail';
  box(split-a,.055,D-.16,(a+split)/2,6.65,-.03,b2Inside,main,'Master wardrobe '+n+' shelf above rail');
  for(let k=0;k<4;k++)box(.34,2.15,.11,a+.32+k*(split-a-.64)/3,4.75,-.10,[linen,taupe,greige,sage][(k+i)%4],main,'Master wardrobe '+n+' hanging garment');
  const dA=a+.04;
  for(const [y,h] of [[.30,.75],[1.10,.80]]){box(split-dA-.04,h-.05,1.55,(dA+split)/2,y+h/2,0,b2Inside,main,'Master wardrobe '+n+' drawer box');
   box(split-dA-.02,h-.04,.05,(dA+split)/2,y+h/2,.82,b2Face,main,'Master wardrobe '+n+' internal drawer front');
   box(.40,.035,.04,(dA+split)/2,y+h-.14,.86,metal,main,'Master wardrobe '+n+' drawer pull');}
  box(split-a,.055,D-.16,(a+split)/2,1.94,-.03,b2Inside,main,'Master wardrobe '+n+' hanging-zone base shelf');
  box(bay-.14,.055,D-.16,-W/2+(i+.5)*bay,8.72,-.03,b2Inside,main,'Master wardrobe '+n+' loft shelf');
  // Loft: paired hinged doors per bay, as in Bedroom 2.
  const bayA=-W/2+i*bay,bayB=bayA+bay,doorW=bay/2-.06;
  for(const isLeft of [true,false]){
   const hinge=new T.Group();hinge.name='Master wardrobe '+n+' loft '+(isLeft?'north':'south')+' hinged door';
   hinge.position.set(isLeft?bayA+.045:bayB-.045,0,D/2+.10);main.add(hinge);
   const c=isLeft?doorW/2:-doorW/2;
   box(doorW,H-loftY-.065,.055,c,loftY+.05+(H-loftY-.065)/2,0,b2Face,hinge,'Master wardrobe '+n+' loft door face');
   box(.035,.30,.035,isLeft?doorW-.16:-doorW+.16,(H+loftY)/2,.045,oak,hinge,'Master wardrobe '+n+' loft door pull');
   upperDoors.push({bay:n,hinge,openAngle:isLeft?-1.25:1.25});
  }
 }
 // Two-track sliding shutters, one per bay (as in Bedroom 2): each leaf laps 17.5 mm past the centre (35 mm overlap).
 // North leaf on the inner track, south leaf on the outer track; opening one parks it over the other bay, so one bay
 // is fully open at a time. Flush finger-pull strips, so the inner leaf passes behind the outer one.
 const ovl=.115,slideX=bay/2-ovl/4,leafW=bay+ovl/2,slides={};
 for(const zz of [D/2+.05,D/2+.13])for(const yy of [.26,loftY-.055])box(W-.08,.025,.035,0,yy,zz,metal,main,'Master wardrobe sliding-door track');
 for(const n of [2,3]){
  const north=n===2,leaf=new T.Group();leaf.name='Master wardrobe '+n+' sliding shutter ('+(north?'north, inner track':'south, outer track')+')';
  leaf.position.set(north?-slideX:slideX,0,D/2+(north?.05:.13));main.add(leaf);
  box(leafW,loftY-.32,.06,0,(loftY+.20)/2,0,b2Face,leaf,'Master wardrobe '+n+' sliding shutter face');
  const hx=(north?1:-1)*(leafW/2-.17);
  box(.04,.62,.012,hx,3.45,.031,oak,leaf,'Master wardrobe '+n+' flush finger-pull strip');
  slides[n]=leaf;
 }
 collision('Master wardrobes 2–3',wallX-2,Z0+bay,wallX,Z1,H,'cabinet');
 furniture.push({name:'Master wardrobes 2–3',type:'cabinet',x:wallX-1,z:Z0+bay+W/2,w:2,d:W,h:H});
 feature('Master wardrobes 2–3 — sliding','joinery',wallX-1,Z0+bay+W/2,2,W,H,'Client 28 Nov 2026: two broad sliding lower shutters (about 1,174 x 2,304 mm, 35 mm overlap) on a two-track system replace the bi-folds; nothing swings towards the bed, so the full ~670 mm bed-foot passage stays clear with a bay open; one bay open at a time. Paired hinged loft doors; 2 ft (610 mm) overall with hanging rail and shelf column. Use a rated top-hung or bottom-rolling heavy-duty sliding system with anti-jump stops and soft-close for 2.3 m leaves (RFI-017)');
 return {corner,cornerDoors,main,slides,slideX,upperDoors,bay,W,D,H,loftY,Z0,Z1};
}
const masterWardrobe=buildMasterWardrobe();
// MASTER ENTRY CONTROLS (client, 28 Nov 2026): not on the wardrobe end panel. The wardrobe runs to the D2 latch jamb, so the
// 4-module plate goes on the south wall just beyond the open D2 leaf. D2 hinges at the south corner and its leaf (about
// 1,020 mm) folds back along the south wall to x ≈ 8.59 ft; plate centre x 8.0 ft (about 1,145 mm from the room's
// south-east corner, roughly 75 mm clear of the open leaf), 3.7 ft (1,128 mm) high, under the AC.
switchPanel('Master entry controls — south wall beyond the open D2 leaf',8.0,3.7,20.2575-.02,Math.PI,4);
feature('Master entry controls location','electrical',8.0,20.2575-.03,.68,.1,3.9,'Client 28 Nov 2026: 4-module plate on the south wall just past the open room door (about 1,145 mm from the corner to plate centre); hidden while the door is only part open. Fit a door stopper so the leaf cannot hit the plate; confirm leaf width and conduit route on site (RFI-017)');

// D-039: reference dressing unit. Dimensions below are coordination assumptions, not shop sizes.
const masterDressingLayout={wallX:11.7525,z0:5.3775,z1:9.170,H:ceilingLevels.master-.005,loftY:7.88,
 mirrorDepth:250/304.8,towerDepth:300/304.8,counterDepth:450/304.8,towerWidth:260/304.8,
 counterY:800/304.8,drawerH:180/304.8,mirrorBottom:250/304.8,mirrorTop:2310/304.8,mirrorRadiusX:790/304.8,openAngle:85*Math.PI/180};
function buildMasterDressing(){
 const L=masterDressingLayout,W=L.z1-L.z0,g=new T.Group();g.name='Master dressing — curved mirror storage';g.position.set(L.wallX,0,(L.z0+L.z1)/2);g.rotation.y=-Math.PI/2;building.add(g);
 const right=W/2-L.towerWidth-.075,left=-W/2,cy=(L.mirrorTop+L.mirrorBottom)/2,ry=(L.mirrorTop-L.mirrorBottom)/2;
 const arcX=y=>right-L.mirrorRadiusX*Math.sqrt(Math.max(0,1-((y-cy)/ry)**2));
 function outline(y0,y1,inset=0){const s=new T.Shape(),r=right-inset;s.moveTo(r,y0);s.lineTo(r,y1);for(let i=0;i<=80;i++){const y=y1-(y1-y0)*i/80;s.lineTo(arcX(y)+inset,y);}s.closePath();return s;}
 function panel(y0,y1,d,z,finish,parent,name,inset=0,pivotRelative=false){const geom=new T.ExtrudeGeometry(outline(y0,y1,inset),{depth:d,bevelEnabled:false,curveSegments:80});if(pivotRelative)geom.translate(-right,0,0);const o=mesh(geom,finish,parent,name);o.position.z=z;return o;}
 // Fluted backing is fixed, shallow and cleanable; no freestanding structural legs.
 box(W-.025,L.loftY-.16,.045,0,(L.loftY+.16)/2,.03,b2Face,g,'Master dressing pale backing');
 for(let x=left+.035;x<right;x+=.085)box(.035,L.loftY-.20,.035,x,(L.loftY+.16)/2,.075,b2Inside,g,'Master dressing vertical flute');
 const splitY=L.counterY+.025,lowerTop=L.counterY-L.drawerH-.025;
 panel(splitY,L.mirrorTop,.04,.10,b2Inside,g,'Master mirror cupboard shaped back');
 // Shelf widths follow the SAME analytic ellipse as both mirror pieces.
 const shelfYs=[950,1250,1550,1850,2110].map(y=>y/304.8),shelves=[];
 for(const y of shelfYs){const a=arcX(y)+.06,w=right-a-.06;if(w>.08){const s=box(w,.045,L.mirrorDepth-.20,(a+right-.06)/2,y,(L.mirrorDepth-.04)/2+.04,b2Inside,g,'Master concealed mirror shelf');shelves.push(s);}}
 const sidePoints=[];for(let i=0;i<=80;i++){const y=splitY+(L.mirrorTop-splitY)*i/80;sidePoints.push([arcX(y),y]);}
 for(let i=1;i<sidePoints.length;i++){const [ax,ay]=sidePoints[i-1],[bx,by]=sidePoints[i],dy=by-ay,dx=bx-ax;const side=box(.045,Math.hypot(dx,dy)+.006,L.mirrorDepth-.13,(ax+bx)/2,(ay+by)/2,(L.mirrorDepth+.13)/2,b2Face,g,'Master mirror curved cabinet side');side.rotation.z=-Math.atan2(dx,dy);}
 box(.045,L.mirrorTop-splitY,L.mirrorDepth-.13,right+.03,(L.mirrorTop+splitY)/2,(L.mirrorDepth+.13)/2,b2Face,g,'Master mirror straight hinge gable');
 const hinge=new T.Group();hinge.name='Master mirror straight-right-edge hinge';hinge.position.set(right,0,L.mirrorDepth+.025);hinge.userData={openAngle:L.openAngle,pullEdge:'curved left edge',hingeEdge:'straight right edge beside shelf tower'};g.add(hinge);
 panel(splitY,L.mirrorTop,.035,0,b2Face,hinge,'Master mirror upper shaped door backing',0,true);
 panel(splitY+.006,L.mirrorTop-.006,.008,.037,mirror,hinge,'Master mirror upper glass',.006,true);
 panel(L.mirrorBottom,lowerTop,.035,L.mirrorDepth+.025,b2Face,g,'Master mirror fixed lower backing');
 panel(L.mirrorBottom+.006,lowerTop-.006,.008,L.mirrorDepth+.062,mirror,g,'Master mirror fixed lower glass',.006);
 for(const y of [950,1550,2150].map(y=>y/304.8)){const hardware=cylinder(.027,.16,right,y,L.mirrorDepth+.025,metal,g);hardware.name='Master mirror rated hinge concept';}
 // Discreet edge grip, attached to the moving curved side, not a second pivot.
 const pullY=1160/304.8;box(.055,.24,.04,arcX(pullY)-right+.05,pullY,.065,brass,hinge,'Master mirror curved-edge finger pull');
 for(const [a,b,parent,offset] of [[splitY,L.mirrorTop,hinge,-right],[L.mirrorBottom,lowerTop,g,0]]){const points=[];for(let i=0;i<=80;i++){const y=a+(b-a)*i/80;points.push([arcX(y)+offset,y,L.mirrorDepth-.015]);}if(parent===hinge)points.forEach(p=>p[2]=-.035);lineTube(points,.010,warmLight,parent).name='Master mirror concealed curved backlight';}
 const tx=W/2-L.towerWidth/2;
 for(const x of [W/2-L.towerWidth+.025,W/2-.025])box(.05,L.loftY-.15,L.towerDepth,x,(L.loftY+.15)/2,L.towerDepth/2,b2Face,g,'Master dressing tower side');
 box(L.towerWidth-.08,L.loftY-.15,.04,tx,(L.loftY+.15)/2,.04,b2Inside,g,'Master dressing tower back');
 const towerYs=[.18,1.30,2.42,3.54,4.66,5.78,6.90,L.loftY-.04];
 for(const y of towerYs)box(L.towerWidth-.08,.045,L.towerDepth-.07,tx,y,L.towerDepth/2+.015,b2Face,g,'Master dressing open display shelf');
 for(const x of [W/2-L.towerWidth+.018,W/2-.018]){box(.036,L.loftY-.12,.035,x,(L.loftY+.12)/2,L.towerDepth+.02,charcoal,g,'Master dressing black tower frame');box(.014,L.loftY-.22,.014,x+(x<tx?.035:-.035),(L.loftY+.12)/2,L.towerDepth-.06,warmLight,g,'Master dressing tower concealed LED');}
 for(const y of [.15,L.loftY-.025])box(L.towerWidth,.035,.035,tx,y,L.towerDepth+.02,charcoal,g,'Master dressing black tower frame');
 for(let i=0;i<5;i++){const y=towerYs[i+1]+.045,o=cylinder(.07,.25,tx+(i%2?.10:-.10),y+.125,.55,[brass,porcelain,b2Face][i%3],g);o.name='Master dressing display accessory';}
 for(let i=0;i<3;i++){const y=shelfYs[i]+.045,o=cylinder(.065,.23,right-.25,y+.115,L.mirrorDepth-.26,[brass,porcelain,b2Face][i],g);o.name='Master dressing stored toiletry';}
 const dw=right-left-.06,cx=(right+left)/2;
 box(dw+.04,.055,L.counterDepth,cx,L.counterY-.0275,L.counterDepth/2,b2Face,g,'Master dressing fixed counter');
 box(dw,.045,L.counterDepth-.04,cx,L.counterY-L.drawerH,L.counterDepth/2,b2Face,g,'Master dressing drawer-case underside');
 for(const x of [left+.02,right-.04])box(.045,L.drawerH-.04,L.counterDepth-.04,x,L.counterY-L.drawerH/2,L.counterDepth/2,b2Face,g,'Master dressing drawer-case side');
 // Wall brackets are a fixing concept, not a structural design.
 for(const x of [left+.25,right-.25]){box(.055,.28,.055,x,L.counterY-L.drawerH-.14,.12,metal,g,'Master dressing concealed wall bracket');box(.055,.055,L.counterDepth-.20,x,L.counterY-L.drawerH-.03,(L.counterDepth-.20)/2+.10,metal,g,'Master dressing concealed wall bracket');}
 const drawers=[];for(let i=0;i<2;i++){const d=new T.Group();d.name='Master dressing drawer '+(i+1);d.position.set(left+(i+.5)*dw/2,0,0);d.userData.travel=280/304.8;g.add(d);box(dw/2-.035,L.drawerH-.085,.045,0,L.counterY-L.drawerH/2,L.counterDepth+.005,b2Face,d,'Master dressing drawer front');box(dw/2-.07,.035,L.counterDepth-.16,0,L.counterY-L.drawerH+.055,L.counterDepth/2,b2Inside,d,'Master dressing drawer bottom');box(.24,.020,.025,0,L.counterY-.09,L.counterDepth+.035,oak,d,'Master dressing drawer recessed pull');drawers.push(d);}
 const stool=new T.Group();stool.name='Master dressing stool';stool.position.set(cx,0,L.counterDepth+.30);g.add(stool);cylinder(.56,1.38,0,.73,0,linen,stool);cylinder(.55,.08,0,.06,0,brass,stool);
 // Loft carcass and shutters use EXACT adjacent wardrobe levels/depth/face datum.
 const D=masterWardrobe.D,loftZ=D+.10,loftH=L.H-L.loftY-.065;
 for(const x of [left+.035,W/2-.035])box(.07,L.H-L.loftY,D,x,(L.H+L.loftY)/2,D/2,b2Face,g,'Master dressing loft gable');
 for(const y of [L.loftY,L.H-.035])box(W-.07,.07,D-.04,0,y,D/2,b2Face,g,'Master dressing loft deck');
 box(W-.10,L.H-L.loftY,.04,0,(L.H+L.loftY)/2,.025,b2Inside,g,'Master dressing loft back');
 const loftDoors=[];for(const side of [-1,1]){const p=new T.Group();p.name='Master dressing loft hinge '+side;p.position.set(side*(W/2-.045),0,loftZ);p.userData.openAngle=side*1.25;g.add(p);const w=W/2-.06;box(w,loftH,.055,-side*w/2,L.loftY+.05+loftH/2,0,b2Face,p,'Master dressing loft door');box(.035,.30,.035,-side*(w-.16),(L.H+L.loftY)/2,.045,oak,p,'Master dressing loft pull');loftDoors.push(p);}
 const bodyCollider={name:'Master dressing fixed joinery',x0:L.wallX-L.counterDepth,z0:L.z0,x1:L.wallX,z1:L.z1,h:L.counterY,type:'cabinet'};colliders.push(bodyCollider);
 const mirrorCollider={name:'Master dressing mirror swing',x0:0,z0:0,x1:0,z1:0,h:0,type:'cabinet'};colliders.push(mirrorCollider);
 collision('Master dressing stool',L.wallX-L.counterDepth-.86,L.z0+W/2+cx-.56,L.wallX-L.counterDepth+.26,L.z0+W/2+cx+.56,1.42,'stool');
 feature('Master curved mirror dressing and loft','joinery',L.wallX-L.counterDepth/2,(L.z0+L.z1)/2,L.counterDepth,W,L.H,'D-039: primary reference styling, same continuous upper/lower mirror ellipse; pull curved left edge, straight right edge hinged next to tower. Upper mirrored store, fixed lower glass, floating two drawers, lit tower, aligned wardrobe loft. Concept dimensions; rated glass/hardware/fixings/D1/ceiling/services remain RFI-017/014.');
 return {group:g,hinge,drawers,loftDoors,stool,mirrorCollider,arcX,right,cy,ry,splitY,lowerTop,layout:L};
}
const masterDressing=buildMasterDressing();

// R-011 (revised architect plan 14 Oct 2026): the Bedroom 2 TV unit is replaced by a STUDY UNIT, 5 ft wide x 1 ft 6 in deep
// (outline measured from the PDF vectors: x 16.19-21.19 ft, z 10.88-12.37 ft). Its face is 3 ft 9 in from the bed foot (plan dimension
// 3'-9"; bed foot z 7.13 ft) and it stands about 3 in off the south wall, as drawn. The TV is removed. Desk height (2 ft 6 in), the
// three-drawer pedestal at the east end and the modesty panel are assumptions - the plan shows only the outline.
// D-050 (29 Nov 2026, client): desk back now 10 mm off the south wall (was about 77 mm, as drawn).
{const sx=18.6865,sz=12.63-10/304.8-.755,sw=5.0,sd=1.5,pw=1.5,h=2.4,pedX=-sw/2+pw/2;
 const su=new T.Group();su.name='Bedroom 2 study unit';su.position.set(sx,0,sz);su.rotation.y=Math.PI;building.add(su);
 box(sw+.04,.10,sd+.04,0,h+.05,.015,oak,su,'Study desk top');
 for(const k of [-1,1])box(.06,h-.2,sd-.05,pedX+k*(pw/2-.03),h/2+.1,0,oak,su,'Study pedestal side');
 box(pw-.12,h-.2,.05,pedX,h/2+.1,-sd/2+.05,oak,su,'Study pedestal back');
 box(pw-.12,.055,sd-.1,pedX,.25,0,oak,su,'Study pedestal base');box(pw-.1,.2,sd-.1,pedX,.10,0,charcoal,su,'Study pedestal plinth');
 for(let j=0;j<3;j++){const yy=.25+(h-.3)*(j+.5)/3;box(pw-.065,(h-.3)/3-.055,.055,pedX,yy,sd/2+.0,oak,su,'Study drawer front');box(.45,.035,.055,pedX,yy+.14,sd/2+.05,metal,su,'Study drawer pull');}
 box(.06,h,sd-.05,sw/2-.03,h/2,0,oak,su,'Study desk end panel');
 box(sw-pw-.06,1.0,.04,(pw-.06)/2,1.85,-sd/2+.06,oak,su,'Study desk modesty panel');
 collision('Bedroom 2 study unit',sx-sw/2,sz-sd/2,sx+sw/2,sz+sd/2,2.5,'cabinet');furniture.push({name:'Bedroom 2 study unit',type:'cabinet',x:sx,z:sz,w:sw,d:sd,h:2.5});
 feature('Bedroom 2 study unit','joinery',sx,sz,sw,sd,2.5,'Architect plan (revised 14 Oct 2026): STUDY UNIT 5 ft x 1 ft 6 in replaces the TV unit; desk height, pedestal side and drawers are assumptions');
 switchPanel('Bedroom 2 study unit power/data',sx,3.3,12.61,Math.PI,3,true);}
curtain('Bedroom 2 rear shaft curtains',px(390.5),pz(115.2),4.25,9.1,Math.PI/2,.35);
curtain('Bedroom 2 south window curtains',px(560.4),pz(274.7),2.6,9.0,Math.PI,.38);
art(px(474+b2ShiftPdf),5.5,pz(82.5),3.8,2.2,0);
// R-011: the revised plan removes the west-wall AC and draws it on the south wall, centred over the study unit (3 ft wide, x 17.19-20.18 ft).
ac('Bedroom 2 AC south wall over study unit (revised plan)',18.6865,12.53,Math.PI);
// Mirror from the mattress-height table to just below the corner upper door (glass top about 2,374 mm).
{const g=new T.Group();g.name='Bedroom 2 tall bedside mirror';g.position.set(23.47,1.39,.51);building.add(g);const mw=1.28,mh=6.40;
 box(mw+.1,mh+.1,.04,0,mh/2,-.005,oak,g,'Mirror frame');box(mw,mh,.03,0,mh/2,.02,b2Mirror,g,'Bedroom 2 mirror glass');
 feature('Bedroom 2 tall bedside mirror','mirror',23.47,.51,mw,.05,1.39+mh,'Client QA 1 Nov 2026: mirror stops below the corner upper door; pale blue-grey glass');}
// Slim vertical switchboard between the headboard and mirror, from tabletop to headboard top.
box(.19,3.45-1.39,.06,22.62,(1.39+3.45)/2,.545,white,building,'Bedroom 2 vertical bedside switchboard');
for(const yy of [1.78,2.14,2.50,2.86,3.22])box(.11,.17,.02,22.62,yy,.585,trim,building,'Bedroom 2 bedside switch rocker');
feature('Bedroom 2 vertical bedside switchboard','switch',22.62,.54,.19,.045,3.45,'Client-approved sketch: vertical control strip between headboard and tall mirror; electrical routing to be checked on site');
switchPanel('Bedroom 2 entry controls',px(445),3.7,pz(316),-Math.PI/2,4);
switchPanel('Bedroom 2 left bedside charging',px(b2LeftTablePdfX),2,.375+.019,0,2,true);
// D-043: reference centre fan only. No added central disc or perimeter downlights.
function buildBedroom2CeilingFixtures(){
 const L=bedroom2CeilingLayout,g=new T.Group();g.name='Bedroom 2 ceiling fixtures';building.add(g);
 const f=new T.Group();f.name='Bedroom 2 centre fan';f.position.set(L.fan.x,L.fan.y,L.fan.z);g.add(f);
 const rodBottom=.255,rodTop=L.hubY-.035-L.fan.y;
 cylinder(.045,rodTop-rodBottom,0,(rodTop+rodBottom)/2,0,charcoal,f).name='Bedroom 2 fan downrod';
 cylinder(.20,.15,0,.08,0,greige,f).name='Bedroom 2 fan motor';
 cylinder(.22,.055,0,L.hubY-.0275-L.fan.y,0,greige,f).name='Bedroom 2 fan ceiling canopy';
 for(let i=0;i<3;i++){const pivot=new T.Group();pivot.rotation.y=i*Math.PI*2/3;f.add(pivot);rb(1.7,.03,.27,.8,0,0,greige,pivot,.05,'Bedroom 2 fan blade');}
 for(const [i,[x,z]] of L.downlights.entries()){
  cylinder(.17,.045,x,L.frameY-.025,z,trim,g).name='Bedroom 2 border downlight '+(i+1)+' trim';
  cylinder(.13,.018,x,L.frameY-.056,z,warmLight,g).name='Bedroom 2 border downlight '+(i+1)+' LED';
  feature('Bedroom 2 border downlight '+(i+1),'light',x,z,.34,.34,L.frameY-.04,'D-042: coordinate fitting depth, wiring and selected loft sweeps on site');
 }
 feature('Bedroom 2 centre fan','fan',L.fan.x,L.fan.z,3.5,3.5,L.fan.y,'D-042: fan replaces centre light; independent slab anchor and downrod/sweep need site verification');
 return {group:g,fan:f,layout:L};
}
const bedroom2CeilingFixtures=buildBedroom2CeilingFixtures();


// BEDROOM 3: dusty blue; the smaller bed and two separate wardrobes stay as drawn.
const clay=mat('Dusty blue cotton throw','#71899b',1,0,{...pbr(TX.linen,1.3),physical:true,sheen:1,sheenRoughness:.5,sheenColor:new T.Color('#a9bfcc')});
bed('Bedroom 3 bed 5 ft 6 in × 6 ft 3 in',px(498.42),pz(827.94),5.5,6.25,Math.PI/2,clay);
// D-050: only 387 mm of solid wall lies between the bed base and each door jamb (D8 z 43.005, D9 z 51.127), so the
// bedsides are 350 mm overall, backs on the wall, centred in those gaps and clear of both doorways.
const bedroom3BedsideW=350/304.8-.045,bedroom3BedsideX=bedsideAtWall(15.75),bedroom3BedsideZ=[(43.005+44.276)/2,(49.856+51.127)/2];
for(const z of bedroom3BedsideZ)bedside(bedroom3BedsideX,z,Math.PI/2,oak,bedroom3BedsideW);
// D-034, client correction 29 Nov 2026: wall-end pairs, inner singles, complete shelf/table reference and central fan.
function buildBedroom3Joinery(){
 const L=bedroom3Layout,upperDoors=[],lowerDoors=[];let mirrorDoor,mirrorSlide,mirrorPivot;
 // A planar rounded outline gives table/mirror corners a real radius, independent of panel thickness.
 function panel(w,h,d,r,finish,parent,name){
  const shape=new T.Shape(),x=-w/2,y=-h/2;r=Math.min(r,w/2,h/2);
  shape.moveTo(x+r,y);shape.lineTo(x+w-r,y);shape.quadraticCurveTo(x+w,y,x+w,y+r);
  shape.lineTo(x+w,y+h-r);shape.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  shape.lineTo(x+r,y+h);shape.quadraticCurveTo(x,y+h,x,y+h-r);shape.lineTo(x,y+r);shape.quadraticCurveTo(x,y,x+r,y);
  if(name==='Bedroom 3 reference walnut surround'){const hole=new T.Path();const points=shape.getPoints(10);points.forEach((p,i)=>{const xx=p.x*(w-.28)/w,yy=p.y*(h-.28)/h;i?hole.lineTo(xx,yy):hole.moveTo(xx,yy);});hole.closePath();shape.holes.push(hole);}
  const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,curveSegments:10});geo.translate(0,0,-d/2);
  if(finish.map)planarUV(geo,0,0,0,false,w,h,d);return mesh(geo,finish,parent,name);
 }
 function shutter(g,label,i,a,b,hand,upper){
  const y0=upper?L.loftY+.05:.25,y1=upper?L.height-.015:L.loftY-.04;
  const left=hand<0,width=b-a-.015,hinge=new T.Group();hinge.name='Bedroom 3 '+label+' '+(upper?'loft':'lower')+' hinge '+(i+1);
  hinge.position.set(left?a+.0075:b-.0075,0,L.depth/2+.095);hinge.userData={openAngle:hand*(label.startsWith('north')&&i===0?65:label.startsWith('south')&&i===2?75:85)*Math.PI/180,hand:left?'north':'south',bay:label.startsWith('north')?(i===2?'single':'paired'):label.startsWith('south')?(i===0?'single':'paired'):'bridge'};g.add(hinge);
  const cx=(left?1:-1)*width/2,face=box(width,y1-y0,.055,cx,(y0+y1)/2,-.06,taupe,hinge,upper?'Laminate loft shutter':'Laminate shutter');
  box(.025,upper?.26:.38,.06,(left?1:-1)*(width-.10),upper?L.loftY+.40:3.45,-.01,metal,hinge,upper?'Loft handle':'Easy grip handle');
  const record={hinge,face,openAngle:hinge.userData.openAngle,label,index:i};(upper?upperDoors:lowerDoors).push(record);return record;
 }
 for(const [label,run,hands] of [['north corner wardrobe',L.north,[-1,1,-1]],['south corner wardrobe',L.south,[1,-1,1]]]){
  const w=run.z1-run.z0,z=(run.z0+run.z1)/2,sw=w/3,g=cabinet('Bedroom 3 '+label,L.unitX,z,w,L.depth,L.height,-Math.PI/2,taupe,false,building,L.loftY);
  for(const child of [...g.children])if(['Laminate shutter','Easy grip handle','Laminate loft shutter','Loft handle'].includes(child.name))g.remove(child);
  // Two accessible compartments per run: a broad paired-door hanging bay and one single-door shelf bay.
  const split=label.startsWith('north')?w/2-sw:-w/2+sw;
  box(.055,L.height-.33,L.depth-.14,split,(L.height+.25)/2,-.015,taupe,g,'Bedroom 3 single and paired compartment divider');
  const singleCentre=label.startsWith('north')?w/2-sw/2:-w/2+sw/2,pairCentre=label.startsWith('north')?-sw/2:sw/2;
  for(const yy of [1.5,2.85,4.20,5.55,6.9])box(sw-.10,.055,L.depth-.16,singleCentre,yy,-.025,taupe,g,'Bedroom 3 accessible single-bay shelf');
  box(sw*2-.10,.055,L.depth-.16,pairCentre,6.65,-.025,taupe,g,'Bedroom 3 hanging-bay shelf');
  const rail=box(sw*2-.18,.035,.035,pairCentre,5.9,-.03,metal,g,'Bedroom 3 hanging rail');
  for(let i=0;i<3;i++){
   const a=-w/2+i*sw,b=a+sw,lower=shutter(g,label,i,a,b,hands[i],false);shutter(g,label,i,a,b,hands[i],true);
   if(label.startsWith('north')&&i===2){mirrorDoor=lower.hinge;const cx=lower.face.position.x;
    const mount=new T.Group();mount.name='Bedroom 3 mirror door mount';mount.position.set(cx,0,-.025);mirrorDoor.add(mount);
    for(const yy of [2.5,6.2])box(.30,.13,.055,0,yy,0,metal,mount,'Mirror bracket base');
    mirrorSlide=new T.Group();mirrorSlide.name='Bedroom 3 mirror pull-out carriage';mirrorSlide.position.z=.04;mount.add(mirrorSlide);
    for(const yy of [2.5,6.2])box(.08,.09,.10,0,yy,-.05,metal,mirrorSlide,'Mirror swivel bracket');
    mirrorPivot=new T.Group();mirrorPivot.name='Bedroom 3 independent mirror swivel';mirrorPivot.position.y=4.25;mirrorSlide.add(mirrorPivot);
    const frame=panel(1.24,5.64,.065,.25,taupe,mirrorPivot,'Bedroom 3 dusty-blue rounded mirror frame');
    const glass=panel(1.16,5.56,.014,.21,mirror,mirrorPivot,'Bedroom 3 safety-backed mirror glass');glass.position.z=.041;
   }
  }
  colliders[colliders.length-1].x0=L.wallX-2;furniture[furniture.length-1].x=L.wallX-1;furniture[furniture.length-1].w=2;
  feature('Bedroom 3 '+label,'joinery',L.unitX,z,2,w,L.height,'D-034: dusty blue throughout; paired hanging bay against the outer wall, single shelf bay beside the table. Upper divisions and hinge hands match lower doors. No 152 mm blank corner strip. Selected hinges, stops, mirror loads and curtain envelope require site/vendor check.');
 }
 const W=L.bridge.z1-L.bridge.z0,D=L.depth,H=L.height,Y=L.loftY,bridge=new T.Group();bridge.name='Bedroom 3 bridge loft above iron table';bridge.position.set(L.unitX,0,(L.bridge.z0+L.bridge.z1)/2);bridge.rotation.y=-Math.PI/2;building.add(bridge);
 for(const side of [-1,1])box(.06,H-Y+.035,D,side*(W/2-.03),(H+Y-.035)/2,0,taupe,bridge,'Bridge loft side');
 box(W-.12,H-Y+.035,.05,0,(H+Y-.035)/2,-D/2+.025,taupe,bridge,'Bridge loft back');
 box(W-.12,.07,D-.08,0,Y,0,taupe,bridge,'Bridge loft underside aligned with wardrobe deck');box(W,.06,D,0,H-.03,0,taupe,bridge,'Bridge loft top beneath false ceiling');
 const sw=W/3;for(let i=1;i<3;i++)box(.055,H-Y-.07,D-.1,-W/2+i*sw,(H+Y)/2,-.02,taupe,bridge,'Bridge loft vertical divider');
 for(let i=0;i<3;i++)shutter(bridge,'bridge',i,-W/2+i*sw,-W/2+(i+1)*sw,[1,-1,1][i],true);
 feature('Bedroom 3 bridge loft above iron table','joinery',L.unitX,L.bedZ,2,W,H,'D-033: retained closed 610 mm-deep dusty blue bridge; fronts/top/underside flush with corner lofts. Wall-supported carcass; fixing/load/access design remains RFI-009/014.');
 const ironZ=L.table.z,ironHingeX=L.table.hingeX,ironLen=L.table.length,ironDepth=L.table.depth,ironTop=L.table.top;
 const ironGroup=new T.Group();ironGroup.name='Bedroom 3 folding iron table';ironGroup.position.set(0,0,ironZ);building.add(ironGroup);
 const frame=new T.Group();frame.name='Iron table stowage frame';
 const frameWidth=L.table.frameWidth,frameHeight=L.table.frameTop-L.table.frameBottom,frameDepth=L.table.frameDepth,frameY=(L.table.frameTop+L.table.frameBottom)/2;
 frame.position.set(L.wallX-frameDepth/2,frameY,0);frame.rotation.y=-Math.PI/2;ironGroup.add(frame);
 panel(frameWidth,frameHeight,frameDepth,.5,oak,frame,'Bedroom 3 reference walnut surround');
 const backing=panel(frameWidth-.28,frameHeight-.28,.02,.38,white,frame,'Bedroom 3 reference pale backing');backing.position.z=-frameDepth/2+.025;
 const inner=frameWidth/2-.14,finishDepth=frameDepth-.04;
 function shelf(a,b,y,name){return box(b-a,.12,finishDepth,(a+b)/2,y-frameY,0,oak,frame,name);}
 function upright(x,y0,y1,name){return box(.12,y1-y0,finishDepth,x,(y0+y1)/2-frameY,0,oak,frame,name);}
 // Alternating walnut returns reproduce the stepped/open display composition above the stowed table.
 shelf(-inner,inner,4.85,'Bedroom 3 lower display shelf');
 shelf(-inner,.38,5.75,'Bedroom 3 left stepped display shelf');upright(.38,4.85,5.75,'Bedroom 3 lower stepped return');
 shelf(-.35,inner,6.65,'Bedroom 3 right stepped display shelf');upright(-.35,5.75,6.65,'Bedroom 3 upper stepped return');
 for(const [i,x,y] of [[1,-.65,5.67],[2,.65,6.57],[3,0,7.42]]){const lamp=cylinder(.045,.025,x,y-frameY,.19,warmLight,frame);lamp.name='Bedroom 3 table display downlight '+i;}
 const ironLeaf=new T.Group();ironLeaf.name='Iron table leaf (hinged)';ironLeaf.position.set(ironHingeX,ironTop,0);ironGroup.add(ironLeaf);
 const marble=new T.MeshStandardMaterial({color:'#faf8f1',roughness:.35});marble.name='Bedroom 3 marble-look worktop';
 const grayVein=new T.MeshStandardMaterial({color:'#77776f',roughness:.65});grayVein.name='Bedroom 3 gray marble-look veining';
 const goldVein=new T.MeshStandardMaterial({color:'#a28c61',roughness:.65});goldVein.name='Bedroom 3 warm marble-look veining';
 const board=panel(ironDepth,ironLen,.07,.22,marble,ironLeaf,'Bedroom 3 rounded marble-look folding worktop');board.rotation.x=-Math.PI/2;board.position.set(-ironDepth/2,-.035,0);
 // Flat irregular ribbons suggest a lightweight marble-look surface; they do not add stone weight.
 for(let i=0;i<4;i++){
  const points=[];for(let j=0;j<=12;j++){const t=j/12,z=-ironLen*.43+ironLen*.86*t,x=-ironDepth*(.27+i*.13)+(i%2?1:-1)*.28*(t-.5)+Math.sin(t*8+i*1.7)*.085;points.push(new T.Vector3(x,.0015,z));}
  const curve=new T.CatmullRomCurve3(points),vertices=[],indices=[],steps=72;
  for(let j=0;j<=steps;j++){const t=j/steps,p=curve.getPoint(t),v=curve.getTangent(t),half=(i===0?.014:.006)*(1+.35*Math.sin(t*19+i)),len=Math.hypot(v.x,v.z),nx=-v.z/len*half,nz=v.x/len*half;vertices.push(p.x+nx,p.y,p.z+nz,p.x-nx,p.y,p.z-nz);if(j<steps){const k=j*2;indices.push(k,k+2,k+1,k+1,k+2,k+3);}}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();mesh(geo,i===1?goldVein:grayVein,ironLeaf,'Bedroom 3 marble-look vein '+(i+1));
 }
 box(.035,.055,ironLen-.3,-.015,-.04,0,metal,ironLeaf,'Iron table continuous hinge');
 const ironLegs=new T.Group();ironLegs.name='Bedroom 3 locking folding brackets';ironGroup.add(ironLegs);
 // Concept locking folding brackets replace floor legs; vendor must size the actual links and locking hardware.
 for(const side of [-1,1]){const zz=side*ironLen*.30;
  box(.045,1.02,.09,ironHingeX-.01,ironTop-.57,zz,metal,ironLegs,'Folding bracket wall rail');
  box(ironDepth-.12,.055,.07,ironHingeX-(ironDepth-.12)/2,ironTop-.12,zz,metal,ironLegs,'Locking folding support arm');
  const a=new T.Vector3(ironHingeX-.035,ironTop-1.04,zz),b=new T.Vector3(ironHingeX-ironDepth+.14,ironTop-.15,zz),delta=b.clone().sub(a);
  const brace=box(.045,delta.length(),.045,0,0,0,metal,ironLegs,'Folding bracket diagonal link');brace.position.copy(a.add(b).multiplyScalar(.5));brace.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
 }
 collision('Bedroom 3 walnut table surround',L.wallX-frameDepth,ironZ-frameWidth/2,L.wallX,ironZ+frameWidth/2,L.table.frameTop,'cabinet');
 collision('Bedroom 3 folding iron table (open)',ironHingeX-ironDepth,ironZ-ironLen/2,L.wallX,ironZ+ironLen/2,ironTop,'cabinet');const ironCollider=colliders[colliders.length-1];
 furniture.push({name:'Bedroom 3 folding iron table',type:'table',x:ironHingeX-ironDepth/2,z:ironZ,w:ironDepth,d:ironLen,h:ironTop});
 feature('Bedroom 3 folding iron table','joinery',ironHingeX-ironDepth/2,ironZ,ironDepth,ironLen,ironTop,'D-034 corrected reference composition: tall rounded walnut surround, pale backing, staggered lit display shelves and rounded white/gray/warm-vein marble-look folding top. Keep approved 1220 mm along wall x533 mm projection x838 mm top and 610 mm lofts. Folded top below shelves; board finish is an illustrative lightweight marble-look laminate, not a specified stone slab. Actual mechanisms, loads, shelf fixings, lighting and heat-safe ironing mat remain RFI-009/014.');
 const socket=switchPanel('Bedroom 3 iron table socket',26.2,2.0,ironZ,-Math.PI/2,2,true);socket.name='Bedroom 3 iron table socket';
 feature('Bedroom 3 door-mounted swivel mirror','mirror',24.15,(L.north.z1-(L.north.z1-L.north.z0)/6),.50,1.24,7.1,'D-033 approved adaptation of pin.it/4dd7GtvYL: independent pull-out and 45-degree swivel on north inner single wardrobe door; stow before door opens. Safety backing, rated door reinforcement, hinges, pull-out fitting and travel stops remain RFI-009.');
 for(const door of lowerDoors){collision(door.hinge.name,0,0,0,0,0,'cabinet');door.collider=colliders[colliders.length-1];}
 return {upperDoors,lowerDoors,mirrorDoor,mirrorSlide,mirrorPivot,bridge,ironGroup,ironLeaf,ironLegs,ironCollider,ironZ,ironLen,ironDepth,ironTop,ironHingeX};
}
const bedroom3Joinery=buildBedroom3Joinery();
const {ironGroup,ironLeaf,ironLegs,ironCollider,ironZ,ironLen,ironDepth,ironTop,ironHingeX}=bedroom3Joinery;
const b3Curtain=bedroom3Layout.curtain;
curtain('Bedroom 3 front curtains',b3Curtain.x,b3Curtain.z,b3Curtain.width,b3Curtain.height,Math.PI,b3Curtain.base,b3Curtain);
art(px(446),5.0,pz(830),2.6,3,Math.PI/2,['#e8e0d1','#8297a5','#a87658']);
ac('Bedroom 3 AC',px(536),pz(708.5),0);
switchPanel('Bedroom 3 entry controls',px(446),3.7,pz(776),Math.PI/2,4);
for(const zz of bedroom3BedsideZ)switchPanel('Bedroom 3 bedside charging',15.75+.019,2.0,zz,Math.PI/2,2,true);
// Re-coordinate the existing fittings so full-height loft shutters cannot strike their trims.
for(const fitting of bedroom3Layout.ceilingFittings){
 const before=building.children.length;
 if(fitting.kind==='surface')ceilingLight('bedroom-3',fitting.x,fitting.z,26);else downlight('bedroom-3',fitting.x,fitting.z);
 building.children.slice(before).forEach((object,i)=>object.name=fitting.name+(i?' LED':' trim'));
 const light=new T.PointLight('#ffe5bc',7,12,2);light.name=fitting.name+' illumination';light.position.set(fitting.x,9.48,fitting.z);scene.add(light);// These near-ceiling point sources supply fill only; suppress their cube-map self-shadows on the ceiling/trims.
 light.castShadow=false;roomLights.push({room:'bedroom-3',light,power:7,noShadow:true});
}
function buildBedroom3Fan(){
 const before=building.children.length;fan('Bedroom 3 ceiling fan',bedroom3Layout.fan.x,bedroom3Layout.fan.z);
 const g=building.children[before];g.name='Bedroom 3 ceiling fan';return g;
}
const bedroom3Fan=buildBedroom3Fan();

function sofaRun(name,x,z,w,d,rotation=0,armStart=false,armEnd=false){
 const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rotation;g.name=name;building.add(g);
 rb(w,.70,d,0,.83,0,linen,g,.10,'Continuous sofa base');
 soft(w-.10,.34,d-.44,0,1.35,.15,linen,g,'Single continuous seat cushion — no seat divisions','y',.07,.42,.03);
 soft(w,1.17,.30,0,1.79,-d/2+.1,linen,g,'Continuous supportive sofa back','z',.08,.50,.03);
 if(armStart)rb(.28,1.18,d-.10,-w/2+.14,1.42,0,linen,g,.08,'Sofa end arm');
 if(armEnd)rb(.28,1.18,d-.10,w/2-.14,1.42,0,linen,g,.08,'Sofa end arm');
 return g;
}
// LIVING FINAL: 11 ft continuous main run, 4 ft 6 in connected return and
// a true 36 in seat depth. The rear faces align with the finished wall faces.
const sofaDepth=2.83,sofaX=8.395,sofaZ0=pz(451),sofaZ1=pz(627),sofaLen=sofaZ1-sofaZ0,
 returnStart=6.75,returnEnd=12.1275,returnLen=returnEnd-returnStart,
 returnX=(returnStart+returnEnd)/2,returnZ=22.655;
sofaRun('Living continuous L sofa — 11 ft main run',sofaX,(sofaZ0+sofaZ1)/2,sofaLen,sofaDepth,Math.PI/2,true,false);
sofaRun('Living continuous L sofa — return to end of AC wall',returnX,returnZ,returnLen,sofaDepth,0,false,true);
const mainBackX=sofaX-sofaDepth/2+.10,returnBackZ=returnZ-sofaDepth/2+.10;
rb(.28,1.17,sofaZ0-returnBackZ+.28,mainBackX,1.79,(returnBackZ+sofaZ0)/2,linen,building,.09,'Living continuous corner back connector');
collision('L sofa west',sofaX-sofaDepth/2,sofaZ0,sofaX+sofaDepth/2,sofaZ1,1.8,'sofa');
collision('L sofa return',returnStart,returnZ-sofaDepth/2,returnEnd,returnZ+sofaDepth/2,1.8,'sofa');
// Loose cushions echo the selected warm ivory and terracotta composition
// without dividing the single continuous seat plane.
for(const [z,m,h] of [[25.20,linen,.80],[28.35,blanket,.76],[31.55,linen,.80]]){
 const c=soft(.42,h+.55,1.55,7.52,1.95+h*.2,z,m,building,'Living loose back cushion','x',.24,.62,.05);c.rotation.z=.22;
}
soft(1.55,1.35,.42,8.30,2.10,21.78,blanket,building,'Living return accent cushion','z',.24,.62,.05).rotation.x=-.22;
soft(1.55,1.35,.42,10.05,2.10,21.78,linen,building,'Living return loose cushion','z',.24,.62,.05).rotation.x=-.22;
// RFI-016 (1 Nov 2026): the plank once ran 1.18 ft past the sofa arm; it now stops 9 mm short of the R-019
// ledge (z 34.84 ft), and the south charging panel moves with its end to sit beside the sofa arm.
const sofaBoardX=6.84,sofaBoardStart=returnBackZ-.12,sofaBoardEnd=livingCounterLayout.z0-.03, // D-050: follows the moved counter face
 sofaBoardLen=sofaBoardEnd-sofaBoardStart,sofaBoardZ=(sofaBoardStart+sofaBoardEnd)/2,
 returnBoardStart=6.75,returnBoardEnd=12.1275,returnBoardLen=returnBoardEnd-returnBoardStart,returnBoardX=(returnBoardStart+returnBoardEnd)/2;
box(.18,.76,sofaBoardLen,sofaBoardX,1.70,sofaBoardZ,oak,building,'Walnut sofa service band');
box(returnBoardLen,.76,.18,returnBoardX,1.70,21.10,oak,building,'Walnut sofa service band return');
box(.25,.10,sofaBoardLen,6.875,2.12,sofaBoardZ,oak,building,'Walnut sofa top plank');
box(returnBoardLen,.10,.25,returnBoardX,2.12,21.1325,oak,building,'Walnut sofa top plank return');
box(.06,.045,sofaBoardLen-.22,7.015,2.17,sofaBoardZ,warmLight,building,'Shielded sofa wall-wash LED');
box(returnBoardLen-.22,.045,.06,returnBoardX,2.17,21.2725,warmLight,building,'Shielded sofa return wall-wash LED');
sofaControlPanel('Sofa south-end charging',6.89,2.19,sofaBoardEnd-.46,Math.PI/2);
sofaControlPanel('Sofa return-end charging',returnBoardEnd-.48,2.19,21.14,0);
feature('Low illuminated sofa service plank','furniture',sofaBoardX,sofaBoardZ,.25,sofaBoardLen,2.17,'Narrow walnut plank separated from upholstery; both switch and charging panels face upward');
// Client clarification (1 Nov 2026): four storage stools tuck into the four corners
// formed by a full-height walnut plus support beneath the rounded timber-framed top.
// The 36 x 26 in top keeps the long-side walking bands above 36 in in the model.
const tableX=13.90,tableZ=29.05;
const livingRug=rb(7.15,.10,10.10,13.65,.075,29.05,rugMat,building,.10,'Living low-pile washable rug');
feature('Living 7 ft 2 in × 10 ft 1 in rug','furniture',13.65,29.05,7.15,10.10,.10,'Final living selection: L1 warm neutral rug');
function roundedTrayShape(w,d,r){
 const s=new T.Shape();s.moveTo(-w/2+r,-d/2);s.lineTo(w/2-r,-d/2);
 s.quadraticCurveTo(w/2,-d/2,w/2,-d/2+r);s.lineTo(w/2,d/2-r);
 s.quadraticCurveTo(w/2,d/2,w/2-r,d/2);s.lineTo(-w/2+r,d/2);
 s.quadraticCurveTo(-w/2,d/2,-w/2,d/2-r);s.lineTo(-w/2,-d/2+r);
 s.quadraticCurveTo(-w/2,-d/2,-w/2+r,-d/2);return s;
}
function trayPiece(w,d,r,depth,y,name,ring=false){
 const s=roundedTrayShape(w,d,r);
 if(ring){const inner=roundedTrayShape(w-.18,d-.18,r-.09);
  const pts=inner.getPoints(8).reverse(),hole=new T.Path();pts.forEach((p,i)=>i?hole.lineTo(p.x,p.y):hole.moveTo(p.x,p.y));hole.closePath();s.holes.push(hole);}
 const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:12});
 g.rotateX(-Math.PI/2);const o=mesh(g,oak,building,name);o.position.set(tableX,y,tableZ);return o;
}
// Recessed top and continuous raised rim make the reference's tray profile legible.
trayPiece(2.167,3.0,.34,.13,1.30,'Living rounded walnut tray top');
trayPiece(2.167,3.0,.34,.06,1.43,'Living raised walnut tray rim',true);
// Two intersecting vertical fins make the plus support and four stool bays.
rb(1.98,1.28,.12,tableX,.66,tableZ,oak,building,.025,'Living coffee table plus support east-west');
rb(.12,1.28,2.72,tableX,.66,tableZ,oak,building,.025,'Living coffee table plus support north-south');
collision('Centre table',tableX-1.0835,tableZ-1.50,tableX+1.0835,tableZ+1.50,1.49,'table');
function livingStorageStool(x,z,corner){
 const g=new T.Group();g.name='Living olive storage stool — '+corner;g.position.set(x,0,z);building.add(g);
 rb(.96,.12,.96,0,.11,0,oliveStool,g,.035,'Olive storage-stool base');
 for(const side of [-1,1]){
  rb(.96,.84,.10,0,.56,side*.43,oliveStool,g,.025,'Olive storage-stool upholstered wall');
  rb(.10,.84,.76,side*.43,.56,0,oliveStool,g,.025,'Olive storage-stool upholstered wall');
  box(.80,.74,.02,0,.60,side*.37,stoolLiner,g,'Washable storage-stool inner wall');
  box(.02,.74,.72,side*.37,.60,0,stoolLiner,g,'Washable storage-stool inner wall');
 }
 rb(.74,.025,.74,0,.19,0,stoolLiner,g,.01,'Dark storage-stool cavity bottom');
 const lid=new T.Group();lid.name='Lift-up storage-stool lid';g.add(lid);
 soft(1.0,.15,1.0,0,1.10,0,oliveStool,lid,'Closed upholstered storage lid');
 g.userData={storage:true,looseFurniture:true,widthFt:1.0,depthFt:1.0,heightFt:1.175,corner};
 collision(g.name,x-.50,z-.50,x+.50,z+.50,1.175,'stool');
}
for(const [sx,side] of [[-1,'sofa'],[1,'TV']])for(const [sz,end] of [[-1,'north'],[1,'south']]){
 livingStorageStool(tableX+sx*.58,tableZ+sz*.84,side+' '+end);
}
feature('Living rounded tray coffee table and four storage stools','furniture',tableX,tableZ,2.167,3.0,1.49,'Walnut-framed rounded top; intersecting walnut support forms four corner bays, each with one muted-olive upholstered storage stool');
// TV WALL REVISION V7: the full-height backing clears the W5 window entirely.
// Only the low console continues left to the exact window centreline.
const livingWindowStart=25.6275,livingWindowEnd=28.1325,
 tvPanelWidth=7.55,tvPanelZ=livingWindowEnd+.20+tvPanelWidth/2,
 tvUnitBottom=1.38,tvUnitTop=9.95,tvUnitHeight=tvUnitTop-tvUnitBottom,
 tvConsoleLeft=(livingWindowStart+livingWindowEnd)/2,tvConsoleRight=36.10,
 tvConsoleWidth=tvConsoleRight-tvConsoleLeft,tvConsoleZ=(tvConsoleLeft+tvConsoleRight)/2;
box(.10,tvUnitHeight,tvPanelWidth,19.12,(tvUnitBottom+tvUnitTop)/2,tvPanelZ,tvStone,building,'Living TV ceiling-height warm stone backing panel');
for(const zz of [tvPanelZ-tvPanelWidth/2+.14,tvPanelZ+tvPanelWidth/2-.14]){
 for(let z=zz-.25;z<=zz+.25;z+=.10)box(.12,tvUnitHeight,.045,18.97,(tvUnitBottom+tvUnitTop)/2,z,oak,building,'Living TV ceiling-height fluted walnut side band');
}
cabinet('Living TV floating console with hidden ventilated service bays',px(490.38),tvConsoleZ,tvConsoleWidth,1.25,1.38,-Math.PI/2,oak,true);
box(.07,.30,1.18,17.96,.82,tvConsoleLeft+.55,charcoal,building,'TV console concealed ventilation grille');
box(.07,.30,1.18,17.96,.82,tvConsoleRight-.55,charcoal,building,'TV console concealed ventilation grille');
box(.045,.045,tvConsoleWidth-.40,17.92,.23,tvConsoleZ,warmLight,building,'TV console shielded underlight');
// Keep the screen near its backing; the previous 1.2 ft stand-off threw a
// large rectangular shadow across the stone in the evening view.
tv('Living 75 inch TV — raised 1 ft',px(479.4)+1.0,tvPanelZ,5.45,-Math.PI/2,5.0);
botanicalArt(6.79,5.30,27.00,2.30,3.25,Math.PI/2,'#bd7654');
botanicalArt(6.79,5.18,30.72,1.85,2.80,Math.PI/2,'#c38a67');
feature('Living TV concealed service route','electrical',18.35,tvConsoleZ,tvConsoleWidth,1.25,1.38,'Full-height backing clears W5; console reaches window centreline; removable ventilated bays; two 32 mm conduits; IR repeater; 75 inch screen');
// 27 Oct 2026 (R-013, user instruction): the 2.7 ft potted plant in front of the main door D6 was removed.
ac('Living AC — centred on left wall',9.44,21.10,0);
switchPanel('Living entry controls — below W5',19.06,2.15,(livingWindowStart+livingWindowEnd)/2,-Math.PI/2,5);
switchPanel('Living TV power/data',px(498.7),1.1,tvPanelZ,-Math.PI/2,4,true);
for(const [x,z] of livingCounterLayout.downlightPixels)downlight('living',px(x),pz(z));fan('Drawing room centre ceiling fan',livingCounterLayout.fanX,livingCounterLayout.fanZ);
building.children[building.children.length-1].name='Drawing room centre ceiling fan'; // Retain the existing GLB node name on re-export.

function tap(x,y,z,rotation=0,parent=building,finish=metal){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rotation;parent.add(g);cylinder(.065,.055,0,.028,0,finish,g);lineTube([[0,.04,0],[0,.43,0],[0,.59,.16],[0,.48,.35]],.04,finish,g);box(.18,.035,.08,.12,.12,.03,finish,g,'Lever tap handle');g.updateWorldMatrix(true,false);const v=g.getWorldPosition(new T.Vector3());feature('Single lever mixer tap','tap',v.x,v.z,.4,.4,v.y+.59);return g;}
function basin(name,x,z,w,d,y=3,rotation=0,kitchen=false,parent=building,tapFinish=metal){
 const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rotation;parent.add(g);g.name=name;
 const m=kitchen?metal:white;
 // The basin is a real recessed bowl with an open centre and drain, not a solid block.
 worktop(w,d,0,g,[[0,0,w-.16,d-.16]],0,0,'Open sink rim',m,.04);
 rb(w-.22,.06,d-.22,0,-.22,0,m,g,.10,'Sink bowl bottom');
 box(w-.13,.23,.055,0,-.10,-d/2+.09,m,g,'Bowl rear');box(w-.13,.23,.055,0,-.10,d/2-.09,m,g,'Bowl front');
 box(.055,.23,d-.19,-w/2+.09,-.10,0,m,g,'Bowl side');box(.055,.23,d-.19,w/2-.09,-.10,0,m,g,'Bowl side');
 cylinder(.065,.015,0,-.18,0,metal,g);tap(0,.025,-d/2+.12,0,g,tapFinish);feature(name,'sink',x,z,w,d,y,'Architect plan: sink position; fixture design proposed');return g;
}
function fridge(x,z){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=Math.PI/2;building.add(g);g.name='Kitchen refrigerator';
 // R-014: cabinet body with separate doors, a dark gasket line between them, bar handles on stand-offs, a toe-kick grille and top hinge caps.
 rb(2.25,6.24,1.93,0,3.16,-.06,metal,g,.05,'Standard refrigerator');
 rb(2.21,1.66,.10,0,5.47,.96,metal,g,.025,'Freezer door');rb(2.21,4.16,.10,0,2.55,.96,metal,g,.025,'Fridge door');
 box(2.17,.035,.06,0,4.635,.92,black,g,'Fridge door gasket gap');box(2.1,.05,.05,0,6.31,.92,charcoal,g,'Fridge top hinge cover');
 for(const [y0,len] of [[3.05,1.25],[4.95,.62]]){const h=cylinder(.026,len,.90,y0+len/2,1.10,metal,g);h.name='Fridge bar handle';for(const yy of [y0+.08,y0+len-.08])box(.05,.05,.10,.90,yy,1.04,metal,g,'Handle stand-off');}
 box(.36,.20,.012,-.62,4.05,1.017,black,g,'Fridge door display');for(let i=0;i<3;i++)box(.05,.02,.004,-.72+i*.10,4.05,1.025,warmLight,g,'Display segment');
 box(2.05,.40,.05,0,.24,.90,charcoal,g,'Fridge toe-kick grille');for(let i=0;i<9;i++)box(1.9,.014,.02,0,.08+i*.04,.93,black,g,'Grille slat');
 collision('Refrigerator',x-1.05,z-1.18,x+1.05,z+1.18,6.4,'appliance');feature('Refrigerator','appliance',x,z,2.1,2.35,6.4,'Architect plan: fridge position; standard appliance proposed');}

function exhaust(x,y,z,size=1,rotation=0){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rotation;building.add(g);box(size,size,.10,0,0,0,white,g,'Exhaust fan frame');const c=new T.Mesh(new T.CircleGeometry(size*.38,24),charcoal);c.position.z=.06;g.add(c);for(let i=0;i<5;i++){const o=new T.Mesh(new T.CircleGeometry(size*.16,12),trim);o.scale.set(1,.55,1);o.rotation.z=i*Math.PI*2/5;o.position.set(Math.cos(i*Math.PI*2/5)*size*.16,Math.sin(i*Math.PI*2/5)*size*.16,.07);g.add(o);}for(let i=-4;i<=4;i++)box(size*.85,.015,.015,0,i*size*.075,.09,metal,g,'Exhaust grille');feature('Exhaust fan','ventilation',x,z,size,.13,y);}


function chair(x,z,rotation=0,label='Dining chair'){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rotation;building.add(g);rb(1.4,.18,1.45,0,1.48,0,linen,g,.06,label+' cushion');rb(1.4,1.22,.17,0,2.13,-.66,linen,g,.11,label+' supportive back');for(const xx of [-.54,.54])for(const zz of [-.53,.53])box(.09,1.4,.09,xx,.72,zz,oak,g);collision(label,x-.7,z-.73,x+.7,z+.73,2.65,'chair');}
// Approved kitchen, 14 September 2026. Architecture comes from unchanged plan-data.
// Cabinet/appliance dimensions are concept dimensions in feet, not a shop drawing.
const kitchenSand=mat('Kitchen matte sand laminate','#d0b48d',1,0,{...pbr(TX.suede,.5),bevel:true});
const K={counterTop:2.96,cabinetTop:2.91,plinth:.20,depth:2.25,
 wallBottom:5.10,tier:8.25,ceiling:ceilingLevels.kitchen,slabHeight:10,wallDepth:kitchenWallCabinetDepth,
 windowStart:6.1275,windowEnd:10.3725,windowMullion:8.25,
 counterStart:.75,counterEnd:15.375,back:49.2525,front:47.0025,
 westStart:pz(711),westEnd:pz(826.92),sinkCentre:pz(755.6),sinkWidth:3.30};
K.sinkStart=K.sinkCentre-K.sinkWidth/2;K.sinkEnd=K.sinkCentre+K.sinkWidth/2;
K.cornerEnd=4.55;K.hoodStart=3;K.hoodEnd=K.windowStart;
K.hobCentre=(K.hoodStart+K.hoodEnd)/2;
const kitchenModules=[];
function kitchenCase(name,x,z,w,d,bottom,top,rotation,finish,shelves=0){
 const g=new T.Group();g.name=name;g.position.set(x,bottom,z);g.rotation.y=rotation;building.add(g);
 const h=top-bottom,t=.055;
 for(const side of [-1,1])box(t,h,d,side*(w/2-t/2),h/2,0,finish,g,'Cabinet carcass side');
 box(w-.11,h,.045,0,h/2,-d/2+.025,finish,g,'Cabinet back');
 for(const yy of [.0275,h-.0275])box(w-.11,.055,d,0,yy,0,finish,g,'Carcass horizontal');
 for(let i=1;i<=shelves;i++)box(w-.11,.055,d-.10,0,h*i/(shelves+1),0,ivory,g,'Fixed internal shelf');
 if(bottom===0){box(w-.12,.20,d-.16,0,.10,-.06,charcoal,g,'Recessed plinth');
  const az=Math.abs(Math.sin(rotation))>.5;collision(name,x-(az?d:w)/2,z-(az?w:d)/2,x+(az?d:w)/2,z+(az?w:d)/2,top,'cabinet');
  furniture.push({name,type:'cabinet',x,z,w:az?d:w,d:az?w:d,h:top});}
 g.userData={kitchen:true,width:w,depth:d,bottom,top,shelves,role:name};kitchenModules.push(g);
 kitchenStorage.push({name,type:'cupboard',width:w,bounds:new T.Box3().setFromObject(g).min.toArray().concat(new T.Box3().setFromObject(g).max.toArray()),shelves,ceilingHeight:Math.abs(top-K.ceiling)<.001});
 return g;
}
function plainFront(g,w,h,d,finish=kitchenSand,xx=0,yy=0){
 const f=new T.Group();f.name='Closed cabinet shutter';f.position.set(xx,yy,d/2+.025);g.add(f);
 box(w-.022,h-.022,.06,0,h/2,0,finish,f,'Uniform cabinet shutter');
 box(.40,.035,.075,0,.20,.065,metal,f,'Silver horizontal handle');return f;
}
function liftFront(g,w,h,d,finish=kitchenSand,label='Single lift-up shutter'){
 const hinge=new T.Group();hinge.name=label+' top hinge';hinge.position.set(0,h,d/2+.025);g.add(hinge);
 box(w-.022,h-.022,.06,0,-h/2,0,finish,hinge,label);
 box(.40,.035,.075,0,-h+.20,.065,metal,hinge,'Lift-up handle');
 for(const side of [-1,1]){box(.09,.10,.12,side*(w/2-.12),h-.10,d/2-.04,metal,g,'Lift hinge');
  lineTube([[side*(w/2-.10),h*.58,d/2-.14],[side*(w/2-.10),h-.12,d/2-.07]],.017,metal,g).name='Lift support arm';}
 kitchenDoorPivots.push({hinge,openAngle:-Math.PI*.34,axis:'x',name:label});g.userData.frontCount=1;g.userData.opening='lift-up';return hinge;
}
function sideFront(g,w,h,d,finish,xx=0,side=-1,label='Side-hinged shutter',inspect=false){
 const hinge=new T.Group();hinge.name=label+' hinge';hinge.position.set(xx+side*w/2,0,d/2+.025);g.add(hinge);
 box(w-.022,h-.022,.06,-side*w/2,h/2,0,finish,hinge,label);
 box(.40,.035,.075,-side*w/2,.21,.065,metal,hinge,'Silver horizontal handle');
 for(const yy of [.35,h-.35])box(.065,.09,.10,xx+side*(w/2-.06),yy,d/2-.025,metal,g,'Concealed hinge');
 if(inspect)kitchenDoorPivots.push({hinge,openAngle:side*Math.PI*.53,axis:'y',name:label});
 return hinge;
}
function drawerBay(name,x,z,w,rotation,finish){
 const g=kitchenCase(name,x,z,w,K.depth,0,K.cabinetTop,rotation,finish);
 const levels=[K.plinth,1.305,2.41,K.cabinetTop];
 for(let i=0;i<3;i++){const y0=levels[i],y1=levels[i+1];
  box(w-.022,y1-y0-.022,.06,0,(y0+y1)/2,K.depth/2+.025,finish,g,'Drawer tier '+(3-i));
  box(.43,.035,.075,0,(y0+y1)/2+.08,K.depth/2+.09,metal,g,'Drawer handle');
  box(w-.15,.08,K.depth-.14,0,y0+.06,0,ivory,g,'Internal drawer bottom');
 }
 g.userData.drawerLevels=levels;g.userData.frontCount=3;return g;
}
function overhead(name,x,z,w,rotation,bottom=K.wallBottom,top=K.tier,shelves=1,fronts=1,depth=K.wallDepth){
 const g=kitchenCase(name,x,z,w,depth,bottom,top,rotation,kitchenSand,shelves);
 for(let i=0;i<fronts;i++)plainFront(g,w/fronts,top-bottom,depth,kitchenSand,-w/2+w/fronts*(i+.5));
 g.userData.frontCount=fronts;return g;
}
const kc=px(222.36),windowZ=K.back-K.depth/2,wallZ=K.back-K.wallDepth/2,wallX=.75+K.wallDepth/2;
// Window wall: two light bays, one wide unsplit walnut bay (D-051: cooktop sits on it, below W7), narrow bay, corner door.
const lightW=(K.counterEnd-K.windowEnd)/2;
for(let i=0;i<2;i++)drawerBay('Window wall light drawer bay '+(i+1),K.windowEnd+lightW*(i+.5),windowZ,lightW,Math.PI,kitchenSand);
drawerBay('Window wall single wide walnut drawer bay',(K.windowStart+K.windowEnd)/2,windowZ,K.windowEnd-K.windowStart,Math.PI,oak);
drawerBay('Window wall narrow drawer bay (former hob bay)',(K.cornerEnd+K.windowStart)/2,windowZ,K.windowStart-K.cornerEnd,Math.PI,oak);
// One fixed shelf inside the blind L corner, accessed through the narrow corner door.
const corner=new T.Group();corner.name='Window wall blind corner storage';building.add(corner);
box(K.cornerEnd-.75,.055,K.depth,(K.cornerEnd+.75)/2,.24,windowZ,ivory,corner,'Corner cabinet base');
box(K.cornerEnd-.75,.055,K.depth-.10,(K.cornerEnd+.75)/2,1.50,windowZ,ivory,corner,'Single fixed corner shelf');
for(const x of [.75,K.cornerEnd])box(.055,2.71,K.depth,x,1.55,windowZ,oak,corner,'Corner cabinet side');
box(K.cornerEnd-.75,2.71,.05,(K.cornerEnd+.75)/2,1.55,K.back-.025,oak,corner,'Corner cabinet back');
box(K.cornerEnd-.75,.20,K.depth-.14,(K.cornerEnd+.75)/2,.10,windowZ+.06,charcoal,corner,'Corner recessed plinth');
// The hidden end panel meets the RO drawer carcass. No internal panel blocks
// reaching sideways into the blind corner from the narrow corner door.
box(2.25,2.71,.05,1.875,1.55,K.front+.025,oak,corner,'Fixed end behind RO drawers');
const cornerGate=new T.Group();cornerGate.name='Corner access front on window wall';cornerGate.position.set((3+K.cornerEnd)/2,0,windowZ);cornerGate.rotation.y=Math.PI;building.add(cornerGate);
sideFront(cornerGate,K.cornerEnd-3,2.71,K.depth,oak,0,-1,'Corner access door',true).position.y=.20;
corner.userData={kitchen:true,shelves:1,accessWall:'window',mechanism:'fixed shelf',bounds:[.75,K.front,K.cornerEnd,K.back]};kitchenModules.push(corner);
collision('Blind corner cabinet',.75,K.front,K.cornerEnd,K.back,2.91,'cabinet');
// RO wall: light drawers, double sink cupboard, walnut drawers. No drawer under a bowl.
drawerBay('RO wall light drawer bay',kc,(K.westStart+K.sinkStart)/2,K.sinkStart-K.westStart,Math.PI/2,kitchenSand);
drawerBay('RO wall walnut drawer bay',kc,(K.sinkEnd+K.westEnd)/2,K.westEnd-K.sinkEnd,Math.PI/2,oak);
const sinkBase=kitchenCase('Double sink two-door base cupboard',kc,K.sinkCentre,K.sinkWidth,K.depth,0,2.91,Math.PI/2,oak);
sinkBase.remove(sinkBase.children.find(o=>o.name==='Carcass horizontal'&&o.position.y>2.8));
sideFront(sinkBase,K.sinkWidth/2,2.71,K.depth,oak,-K.sinkWidth/4,-1,'Left sink cupboard door').position.y=.20;
sideFront(sinkBase,K.sinkWidth/2,2.71,K.depth,oak,K.sinkWidth/4,1,'Right sink geyser service door',true).position.y=.20;
sinkBase.userData.frontCount=2;sinkBase.userData.drawers=0;
// R-020: the RO-wall run is cut lengthwise from the slab too, so its texture turns 90° to keep the banding along the run.
const kitchenGraniteRun=kitchenGranite.clone();kitchenGraniteRun.name='Client-considered black and copper granite, polished (RO-wall run)';mats[kitchenGraniteRun.name]=kitchenGraniteRun;
for(const k of ['map','normalMap','roughnessMap']){const t=kitchenGranite[k].clone();t.center.set(.5,.5);t.rotation=Math.PI/2;kitchenGraniteRun[k]=t;}
worktop(K.counterEnd-.75,K.depth,2.96,building,[],(K.counterEnd+.75)/2,windowZ,'Continuous window-wall granite',kitchenGranite);
worktop(K.depth,K.westEnd-K.westStart,2.96,building,[[0,K.sinkCentre-(K.westEnd+K.westStart)/2,1.47,K.sinkWidth-.14]],kc,(K.westEnd+K.westStart)/2,'RO-wall granite with double-sink aperture',kitchenGraniteRun);
const doubleSink=new T.Group();doubleSink.name='Equal-width double bowl sink';doubleSink.position.set(kc,K.counterTop+.075,K.sinkCentre);doubleSink.rotation.y=Math.PI/2;building.add(doubleSink);
const bowlWidth=(K.sinkWidth-.22)/2,centre=(bowlWidth+.04)/2;
const bowlSteel=mat('Recessed brushed sink steel','#52616a',.44,.65);
worktop(K.sinkWidth,1.61,0,doubleSink,[[-centre,0,bowlWidth,1.43],[centre,0,bowlWidth,1.43]],0,0,'Double-bowl stainless rim',metal,.035);
for(const xx of [-centre,centre]){
 box(bowlWidth-.06,.035,1.37,xx,-.62,0,bowlSteel,doubleSink,'Recessed bowl bottom');
 for(const zz of [-.715,.715])box(bowlWidth,.62,.035,xx,-.30,zz,bowlSteel,doubleSink,'Sink bowl wall');
 for(const dx of [-bowlWidth/2,bowlWidth/2])box(.035,.62,1.43,xx+dx,-.30,0,bowlSteel,doubleSink,'Sink bowl side');
 cylinder(.065,.025,xx,-.595,0,metal,doubleSink).name='Sink drain strainer';
 lineTube([[xx,-.64,0],[xx,-1.0,0],[xx,-1.28,-.38],[0,-1.30,-.48],[0,-1.8,-.55]],.035,metal,doubleSink).name='Sink waste and trap';
}
box(.07,.06,1.55,0,-.01,0,metal,doubleSink,'Double-sink centre divider');
tap(0,.025,-.72,0,doubleSink).scale.y=1.65;doubleSink.userData={kitchen:true,bowls:2,width:K.sinkWidth};
feature('Double-bowl kitchen sink','sink',kc,K.sinkCentre,1.61,K.sinkWidth,2.96,'Approved kitchen image, sink centre retained');
// Compact mini geyser is behind the RIGHT sink door, separated from waste traps.
const geyser=new T.Group();geyser.name='Hidden mini geyser beneath right sink bowl';geyser.position.set(K.sinkWidth/4,1.20,-.06);sinkBase.add(geyser);
rb(.66,.91,.45,0,0,0,white,geyser,.07,'Mini geyser body');
cylinder(.09,.025,0,.08,.242,metal,geyser).rotation.x=Math.PI/2;
for(const [xx,m] of [[-.18,mat('Geyser hot marker','#b34839')],[.18,mat('Geyser cold marker','#397fa0')]]){
 box(.10,.06,.10,xx,-.47,.10,m,geyser,'Service connection marker');
 lineTube([[xx,-.44,.10],[xx,-.65,.10],[xx,-.72,-.25],[xx,-.72,-.60]],.026,metal,geyser).name='Geyser service hose';
 box(.10,.065,.06,xx,-.72,-.60,metal,geyser,'Isolation valve');}
feature('Hidden kitchen mini geyser','appliance',kc+.15,K.sinkCentre-K.sinkWidth/4,.45,.66,1.65,'Right sink base service cupboard');
fridge(px(220.6)+.15,pz(686.8)); // QA 9 Dec 2026: 46 mm forward so the body clears the D-052 wall tile (~30 mm rear gap); vendor ventilation RFI-024
// D-052: all visible kitchen wall is tiled with the backsplash tile.
// The east wall shared with Bedroom 3 (x 15.375 ft) is left plain. Window openings, reveals and wall ends stay untiled.
{const kt=new T.Group();kt.name='Kitchen wall tiles (D-052)';building.add(kt);
 const T0=.04,base=K.counterTop+.07,top=K.tier,op=id=>P.walls.flatMap(w=>w.openings).find(o=>o.id===id),w7=op('W7'),w8=op('W8');
 const tx=(x0,x1,y0,y1,label)=>box(x1-x0,y1-y0,T0,(x0+x1)/2,(y0+y1)/2,K.back-T0/2,bathStone,kt,'Kitchen window-wall tile — '+label);
 const tz=(z0,z1,y0,y1,label)=>box(T0,y1-y0,z1-z0,.75+T0/2,(y0+y1)/2,(z0+z1)/2,bathStone,kt,'Kitchen RO-wall tile — '+label);
 const tn=(x0,x1,y0,y1,label)=>box(x1-x0,y1-y0,T0,(x0+x1)/2,(y0+y1)/2,37.005+T0/2,bathStone,kt,'Kitchen fridge-bay side tile — '+label);
 // Window wall (z 49.2525 ft): counter to loft underside wherever there is wall.
 tx(.75+T0,1.95,base,K.wallBottom,'corner below RO corner cupboard');
 tx(1.95,w7.start,base,top,'corner to W7');
 tx(w7.start,w7.end,base,w7.sill,'below W7 sill');
 tx(w7.end,w8.start,base,top,'between W7 and W8');
 tx(w8.start,w8.end,base,w8.sill,'below W8 sill');
 tx(w8.end,K.counterEnd,base,top,'W8 jamb to east wall');
 // RO wall (x 0.75 ft): platform backsplash to the corner, and the whole fridge bay floor to loft.
 tz(K.westStart,K.back-T0,base,K.wallBottom,'platform backsplash to corner');
 tz(37.005+T0,K.westStart,0,top,'fridge bay floor to loft');
 // Column / brick-return face beside the fridge (z 37.005 ft).
 tn(.75,3.375,0,top,'floor to loft');tn(3.0,3.375,top,K.ceiling,'beside fridge loft to ceiling');
 kt.userData={decision:'D-052',tile:'same tile as the existing kitchen backsplash',eastWallShared:'untiled'};}
// Rack and full sink share exactly ONE model width and the same centreline.
const rack=kitchenCase('Sink-width concealed drying rack',wallX,K.sinkCentre,K.sinkWidth,K.wallDepth,K.wallBottom,K.tier,Math.PI/2,kitchenSand);
liftFront(rack,K.sinkWidth,K.tier-K.wallBottom,K.wallDepth,kitchenSand,'Single full-width drying rack shutter');
for(const y of [.30,1.35]){
 for(const zz of [-.43,.43])box(K.sinkWidth-.18,.025,.025,0,y,zz,metal,rack,'Drying rack horizontal rail');
 for(let x=-K.sinkWidth/2+.13;x<K.sinkWidth/2-.1;x+=.14)box(.018,.018,.86,x,y,0,metal,rack,'Drying rack stainless grid');
 for(const side of [-1,1])box(.022,.21,.84,side*(K.sinkWidth/2-.13),y+.10,0,metal,rack,'Drying rack side rail');
}
box(K.sinkWidth-.16,.04,1.05,0,.11,0,metal,rack,'Accessible drip tray');
for(let i=0;i<10;i++){const plate=cylinder(.33,.024,-1.25+i*.235,1.71,-.04,i<7?white:charcoal,rack);plate.rotation.z=Math.PI/2;plate.name='Plate in drying rack';}
for(let i=0;i<6;i++)cylinder(.12,.27,-.95+i*.34,.46,.04,i<3?white:glass,rack).name='Cup in drying rack';
rack.userData.sinkWidth=K.sinkWidth;rack.userData.alignedCentre=K.sinkCentre;
// Adjacent RO is behind a shutter with a genuine dispensing cutout.
const roW=K.sinkStart-K.westStart,roZ=(K.sinkStart+K.westStart)/2;
const ro=kitchenCase('Hidden RO with direct tap opening',wallX,roZ,roW,K.wallDepth,K.wallBottom,K.tier,Math.PI/2,kitchenSand);
const gate=new T.Group();gate.name='RO shutter with dispensing cutout';gate.position.z=K.wallDepth/2+.025;ro.add(gate);
const roShape=new T.Shape();roShape.moveTo(-roW/2+.011,.011);roShape.lineTo(roW/2-.011,.011);roShape.lineTo(roW/2-.011,K.tier-K.wallBottom-.011);roShape.lineTo(-roW/2+.011,K.tier-K.wallBottom-.011);roShape.closePath();
const opening=new T.Path();opening.moveTo(-.30,.16);opening.lineTo(-.30,1.20);opening.lineTo(.30,1.20);opening.lineTo(.30,.16);opening.closePath();roShape.holes.push(opening);
const gateGeo=new T.ExtrudeGeometry(roShape,{depth:.06,bevelEnabled:false});gateGeo.translate(0,0,-.03);mesh(gateGeo,kitchenSand,gate,'Cutout-access RO cupboard gate');
box(.32,.035,.075,0,1.47,.065,metal,gate,'RO service shutter handle');
rb(Math.max(.65,roW-.12),1.15,.46,0,2.05,-.10,white,ro,.05,'Concealed RO purifier body');
for(const xx of [-.20,0,.20])cylinder(.09,.65,xx,1.17,-.11,white,ro).name='RO filter cartridge';
box(.65,1.07,.03,0,.68,.05,charcoal,ro,'RO dispensing recess back');
box(.58,.035,.44,0,.175,.33,metal,ro,'RO removable drip tray');
lineTube([[0,1.16,.13],[0,1.04,.50],[0,.89,.50]],.025,metal,ro).name='Built-in RO dispensing spout';
box(.05,.13,.04,.06,1.10,.50,metal,ro,'RO tap lever');cylinder(.105,.32,0,.36,.44,glass,ro).name='Glass at RO tap';
ro.userData.cutout={width:.60,height:1.04};ro.userData.directTap=true;
feature('RO tap behind access cutout','tap',wallX+.55,roZ,.60,.44,K.wallBottom+1.16);
// Loft gates aligned with the base/upper modules, all the way to the ceiling.
overhead('RO wall walnut-bay upper cupboard',wallX,(K.sinkEnd+K.westEnd)/2,K.westEnd-K.sinkEnd,Math.PI/2);
// D-046: fill the wall-to-partition fridge bay; only the top loft grows to platform depth.
// D-051: the thinner upper unit directly above the fridge is removed; only the top loft remains. With the partition
// now stopping at matka-shelf height, the loft runs on to the platform end (K.westStart) so no 20 mm slot opens above it.
const fridgeBayWallZ=37.005,fridgeBayPartitionZ=K.westStart-20/304.8,fridgeLoftEndZ=K.westStart;
const fridgeBayWidth=fridgeBayPartitionZ-fridgeBayWallZ,fridgeBayZ=(fridgeBayWallZ+fridgeBayPartitionZ)/2;
const fridgeLoftCarcassDepth=K.depth-.055; // shutter projects .055 ft beyond carcass, finishing flush with platform front
overhead('Fridge ceiling loft',.75+fridgeLoftCarcassDepth/2,(fridgeBayWallZ+fridgeLoftEndZ)/2,fridgeLoftEndZ-fridgeBayWallZ,Math.PI/2,K.tier,K.ceiling,1,2,fridgeLoftCarcassDepth);
// D-052: the RO-wall corner cupboard now runs on to the window wall, so its shutter is one flat 686 mm front
// along the RO wall and the corner is closed. The separate 320 mm window-wall corner unit is removed.
overhead('RO corner upper cupboard',wallX,(K.westEnd+K.back)/2,K.back-K.westEnd,Math.PI/2);
// D-052: no separate window-wall corner upper unit; the RO-wall corner cupboard closes the corner.
// D-051: the concealed chimney and its lift-up (dummy) cabinet below the loft are removed. Only the loft
// shutter above that bay remains (built with the D-047 lofts below); the wall below it is open.
// W8 is retained: only lofts above its head, no cabinet may cover its glazing.
// D-051: the two thin upper shutters between W7 and W8 are removed; the between-window loft stays.
// D-047: every kitchen ceiling loft, and the loft-level exhaust cupboard, at platform depth like the D-046
// fridge loft: carcass K.depth-.055 ft from the wall, shutter face flush with the platform front.
// Lower upper cabinets keep the 1.20 ft depth. Concept dimensions; hardware, fixings and services stay under RFIs.
const loftCarcassDepth=K.depth-.055,loftWallX=.75+loftCarcassDepth/2,loftWallZ=K.back-loftCarcassDepth/2;
for(const [name,c,w,fronts] of [['RO loft',roZ,roW,1],['Rack loft',K.sinkCentre,K.sinkWidth,2]])overhead(name,loftWallX,c,w,Math.PI/2,K.tier,K.ceiling,1,fronts,loftCarcassDepth);
// Two full-depth runs leave no open face on the corner square, so the Cookware loft runs through to the window wall
// as a blind corner: its single shutter stays on the open cookware bay; the corner is reach-in storage behind it.
const cookwareOpenW=K.westEnd-K.sinkEnd,cookwareLoftW=K.back-K.sinkEnd,cookwareLoftZ=(K.sinkEnd+K.back)/2;
const cookwareLoft=kitchenCase('Cookware loft',loftWallX,cookwareLoftZ,cookwareLoftW,loftCarcassDepth,K.tier,K.ceiling,Math.PI/2,kitchenSand,1);
plainFront(cookwareLoft,cookwareOpenW,K.ceiling-K.tier,loftCarcassDepth,kitchenSand,cookwareLoftZ-(K.sinkEnd+K.westEnd)/2);
box(K.back-K.westEnd,K.ceiling-K.tier,.055,cookwareLoftZ-(K.westEnd+K.back)/2,(K.ceiling-K.tier)/2,(.75+K.depth-.0275)-loftWallX,kitchenSand,cookwareLoft,'Blind-corner loft scribe filler');
cookwareLoft.userData.frontCount=1;cookwareLoft.userData.blindCorner={fromZ:K.westEnd,toZ:K.back,reachMm:(K.back-K.westEnd)*304.8};
overhead('Window-wall loft over former chimney bay',K.hobCentre,loftWallZ,K.hoodEnd-K.hoodStart,Math.PI,K.tier,K.ceiling,0,1,loftCarcassDepth);
// Exhaust service shutter occupies ONLY the right window pane in the kitchen view.
const exhaustWidth=K.windowMullion-K.windowStart,exhaustX=(K.windowMullion+K.windowStart)/2;
const exhaustGate=kitchenCase('Right-window-pane exhaust service cupboard',exhaustX,loftWallZ,exhaustWidth,loftCarcassDepth,K.tier,K.ceiling,Math.PI,kitchenSand);
const ef=plainFront(exhaustGate,exhaustWidth,K.ceiling-K.tier,loftCarcassDepth);
ef.children.find(o=>o.name==='Silver horizontal handle').position.y=K.ceiling-K.tier-.32;
box(exhaustWidth-.25,.81,.08,0,.66,.08,charcoal,ef,'Exhaust grille within pane-width service shutter');
for(let i=0;i<10;i++)box(exhaustWidth-.38,.017,.035,0,.32+i*.073,.132,metal,ef,'Exhaust horizontal grille slat');
exhaustGate.userData.serviceSpan=[K.windowStart,K.windowMullion];exhaustGate.userData.frontCount=1;
overhead('Other window-pane loft',(K.windowMullion+K.windowEnd)/2,loftWallZ,K.windowEnd-K.windowMullion,Math.PI,K.tier,K.ceiling,1,1,loftCarcassDepth);
overhead('Between-window lofts',11.4975,loftWallZ,2.25,Math.PI,K.tier,K.ceiling,1,2,loftCarcassDepth);
// D-048: the W8 loft runs past the window jamb to the east kitchen wall (no gap at the wall).
const w8LoftStart=12.6225,w8LoftEnd=K.counterEnd;
overhead('W8 ceiling lofts',(w8LoftStart+w8LoftEnd)/2,loftWallZ,w8LoftEnd-w8LoftStart,Math.PI,K.tier,K.ceiling,0,2,loftCarcassDepth);
// End D-047 loft block.
// D-051: freestanding four-burner glass-top cooktop standing ON the platform (no cut-out), centred below W7.
// Concept size 762 x 472 mm, about 100 mm to the glass and 149 mm to the pan supports, standing on the 923.5 mm worktop
// surface: pan supports about 1,072 mm, about 5 mm ABOVE the 1,067 mm W7 sill (QA 9 Dec 2026; RFI-023).
const cooktopX=(K.windowStart+K.windowEnd)/2;
const gas=new T.Group();gas.name='Four burner glass-top cooktop on platform';gas.position.set(cooktopX,K.counterTop+.07,windowZ);gas.rotation.y=Math.PI;building.add(gas);
for(const xx of [-1.08,1.08])for(const zz of [-.60,.60])cylinder(.05,.04,xx,.02,zz,black,gas).name='Cooktop anti-skid foot';
rb(2.50,.25,1.55,0,.165,0,metal,gas,.035,'Cooktop stainless steel body');
rb(2.50,.03,1.55,0,.305,0,black,gas,.02,'Cooktop toughened black-glass top');
for(const [xx,zz] of [[-.68,-.30],[.68,-.30],[-.68,.22],[.68,.22]]){
 const burner=new T.Group();burner.name='Gas burner';burner.position.set(xx,.32,zz);gas.add(burner);
 cylinder(.22,.035,0,0,0,metal,burner);cylinder(.16,.06,0,.06,0,charcoal,burner);
 for(const a of [0,Math.PI/2])box(.045,.055,.58,0,.14,0,charcoal,burner).rotation.y=a;
}
for(const xx of [-.72,-.24,.24,.72]){const k=cylinder(.075,.07,xx,.165,.81,metal,gas);k.rotation.x=Math.PI/2;k.name='Cooktop front control knob';}
gas.userData={kitchen:true,burners:4,centre:cooktopX,mounting:'freestanding on platform',panSupportTopFt:K.counterTop+.07+.4875};
feature('Four burner glass-top cooktop','appliance',cooktopX,windowZ,2.5,1.55,K.counterTop+.07+.4875,'D-051: freestanding on the platform, centred below W7; no chimney. Gas point, hose route, cylinder location, window/flame clearance and ventilation need site and vendor checks (RFI-023)');
// A few countertop accessories reflect the accepted render, leaving the prep run clear.
const kitchenDecor=new T.Group();kitchenDecor.name='Kitchen countertop accessories';kitchenDecor.position.y=3.0;building.add(kitchenDecor);
plant(4.55,48.85,.85,kitchenDecor);plant(1.50,46.4,.75,kitchenDecor); // D-051: first plant moved off the cooktop position (QA 9 Dec: second plant restored)
for(const [x,z,h] of [[11.2,48.85,.6],[11.8,48.85,.45],[2.6,45.6,.45]]){
 cylinder(.15,h,x,h/2,z,white,kitchenDecor).name='Kitchen sealed canister';
 cylinder(.16,.04,x,h+.02,z,oak,kitchenDecor).name='Canister lid';}
rb(.68,1.08,.065,11.95,.54,49.06,oak,kitchenDecor,.08,'Chopping board');
cylinder(.18,.50,11.0,.25,48.9,white,kitchenDecor).name='Spoon utensil holder';
for(let i=0;i<4;i++){lineTube([[10.9+i*.055,.30,48.9],[10.9+i*.055,.84,48.9]],.018,oak,kitchenDecor).name='Wooden spoon handle';sphere(.10,.16,.025,10.9+i*.055,.89,48.9,oak,kitchenDecor).name='Wooden spoon head';}
cylinder(.20,.46,1.25,.23,45.60,porcelain,kitchenDecor).name='Kitchen lidded pot';
// Warm task lighting with sources under the cabinets; no sun at night.
box(.055,.025,K.westEnd-K.westStart,1.95,K.wallBottom-.04,(K.westEnd+K.westStart)/2,warmLight,building,'RO-wall continuous under-cabinet LED');
for(const [z,power] of [[roZ,6],[K.sinkCentre,9],[(K.sinkEnd+K.westEnd)/2,7]]){
 const l=new T.PointLight('#ffe2b9',power,4.5,2);l.position.set(2.03,5.0,z);building.add(l);roomLights.push({room:'kitchen',light:l,power});}
// D-051: the hood task lamps and their fill light went with the chimney; cooktop task lighting is an RFI-023 item.
// D-052: continuous warm LED profile recessed in the loft underside, close to the tiled window wall, washing down
// the tiles. Only over solid wall: none over W7/W8 and none where the RO corner cupboard meets the loft.
{const op=id=>P.walls.flatMap(w=>w.openings).find(o=>o.id===id),w7=op('W7'),w8=op('W8'),ledZ=K.back-.04-.10;
 for(const [x0,x1,label] of [[1.95,w7.start,'corner to W7'],[w7.end,w8.start,'between W7 and W8'],[w8.end,K.counterEnd,'W8 jamb to east wall']]){
  const a=x0+.03,b=x1-.03;box(b-a,.025,.055,(a+b)/2,K.tier-.0125,ledZ,warmLight,building,'Window-wall loft-underside LED strip — '+label);
  if(b-a>1){const l=new T.PointLight('#ffe2b9',Math.min(7,2.2*(b-a)),4.2,2);l.position.set((a+b)/2,K.tier-.25,ledZ-.15);building.add(l);roomLights.push({room:'kitchen',light:l,power:l.intensity});}}
 feature('Window-wall loft-underside LED strip','lighting',(1.95+K.counterEnd)/2,ledZ,K.counterEnd-1.95,.06,K.tier,'D-052: three runs, only over wall between/beside W7 and W8; profile, driver, switching and wet-area rating to be confirmed by the electrician (RFI-014)');}
for(const zz of [733,787])switchPanel('Kitchen switched worktop socket',px(205.4),4.3,pz(zz),Math.PI/2,2,true);
switchPanel('Fridge isolator',px(205.4),6.7,pz(712),Math.PI/2,2,true);
switchPanel('Kitchen entry controls',px(431),3.7,pz(861.1),Math.PI,4);
for(const [x,z] of kitchenDownlightCentres)downlight('kitchen',x,z);
fan('Kitchen ceiling fan concept',7.6,43.7);
// Dining table/chairs/pendants and the living-to-kitchen handwash removed as approved.
// D-044 partition and compact matka shelf; D-045 sets 460 mm RO gap and 12 mm stone.
// All dimensions below are concept assumptions, pending actual pot/appliance and support details.
const kitchenPartitionPotLayout={decision:'D-052',partitionMaterial:'granite, as platform',partitionEdgeRadiusMm:9,partitionCornerRadiusMm:50,shelfMaterial:'granite, as platform',partitionTopMm:K.wallBottom*304.8-460,wallX:.75,endZ:K.westStart,depth:K.depth,ceiling:K.ceiling,partitionMm:20,shelfWidthMm:327,shelfProjectionMm:310,shelfThicknessMm:20,shelfTopMm:K.wallBottom*304.8-460,potDiameterMm:280,potHeightMm:350,roBayWidthMm:roW*304.8,roBottomMm:K.wallBottom*304.8};
function buildKitchenPartitionPot(){
 const L=kitchenPartitionPotLayout,mm=v=>v/304.8,g=new T.Group();g.name='Kitchen granite partition and matka shelf';g.userData={decision:L.decision,layout:L,support:'Concealed frame/restraints and shelf anchors require fabricator/professional design; no gypsum fixing assumed'};building.add(g);
 function eased(w,h,d,x,y,z,m,name,r=3){const o=mesh(new FX.RoundedBoxGeometry(w,h,d,3,Math.min(mm(r),Math.min(w,h,d)*.2)),m,g,name);o.position.set(x,y,z);if(m.map)planarUV(o.geometry,x,y,z,false,w,h,d);return o;}
 const t=mm(L.partitionMm),x=L.wallX,z=L.endZ,sw=mm(L.shelfWidthMm),sd=mm(L.shelfProjectionMm),st=mm(L.shelfThicknessMm),sy=mm(L.shelfTopMm);
 // Platform-side broad face aligns exactly with the existing slab end. Fridge remains in place.
 // D-051: same granite as the platform, and it now stops level with the matka-shelf top (no longer full height).
 // D-052: every exposed edge is bullnosed (9 mm round each face of the 20 mm slab) and the outer top-front corner
 // is rounded to 50 mm radius, so there is no sharp arris or corner at hip height.
 const ph=mm(L.partitionTopMm),pb=mm(9),pr=mm(50)-pb,px0=x+pb,px1=x+L.depth-pb,py1=ph-pb,ps=new T.Shape();
 ps.moveTo(px0,0);ps.lineTo(px1,0);ps.lineTo(px1,py1-pr);ps.absarc(px1-pr,py1-pr,pr,0,Math.PI/2,false);ps.lineTo(px0,py1);ps.closePath();
 const pgeo=new T.ExtrudeGeometry(ps,{depth:t-2*pb,bevelEnabled:true,bevelSize:pb,bevelThickness:pb,bevelSegments:5,curveSegments:16});pgeo.translate(0,0,z-t+pb);
 planarUV(pgeo,0,0,0,false,L.depth,ph,t);
 const partition=mesh(pgeo,kitchenGranite,g,'Granite platform end partition — bullnosed edges, R50 top corner');partition.userData={edgeRadiusMm:9,cornerRadiusMm:50};
 const r=mm(55),outline=new T.Shape();outline.moveTo(x,-z);outline.lineTo(x+sd-r,-z);outline.quadraticCurveTo(x+sd,-z,x+sd,-z-r);outline.lineTo(x+sd,-z-sw+r);outline.quadraticCurveTo(x+sd,-z-sw,x+sd-r,-z-sw);outline.lineTo(x,-z-sw);outline.closePath();
 const sg=new T.ExtrudeGeometry(outline,{depth:st-mm(4),bevelEnabled:true,bevelSize:mm(2),bevelThickness:mm(2),bevelSegments:3,curveSegments:20});sg.translate(0,0,mm(2));sg.rotateX(-Math.PI/2);planarUV(sg,0,sy-st,0,false,sd,st,sw);const shelf=mesh(sg,kitchenGranite,g,'Matka rounded granite corner shelf');shelf.position.y=sy-st;
 // Schematic steel channels are recessed into the shelf thickness; fixings and safe load are site holds.
 for(const zz of [z+mm(55),z+sw-mm(55)])eased(sd-mm(35),mm(6),mm(18),x+(sd-mm(35))/2,sy-st/2,zz,metal,'Matka concealed shelf support (schematic)',1);
 const cx=x+mm(155),cz=z+sw/2,rr=mm(L.potDiameterMm/2),h=mm(L.potHeightMm);
 const terracotta=mat('Unglazed terracotta matka','#b75e3d',.92,0),pot=new T.Group();pot.name='Compact terracotta drinking-water pot';pot.position.set(cx,sy,cz);g.add(pot);
 // Outer body returns down the inner wall to form a genuinely open, thick-walled vessel under a loose lid.
 const profile=[[0,0],[.57,.0],[.75,.04],[.93,.20],[1,.46],[.94,.68],[.71,.86],[.62,.92],[.62,.97],[.55,.97],[.55,.92],[.64,.84],[.87,.66],[.93,.46],[.87,.23],[.70,.09],[0,.09]].map(([a,b])=>new T.Vector2(a*rr,b*h));
 mesh(new T.LatheGeometry(profile,64),terracotta,pot,'Matka hollow terracotta body');
 cylinder(rr*.66,mm(12),0,h-mm(6),0,terracotta,pot).name='Matka removable terracotta lid';sphere(mm(24),mm(18),mm(24),0,h+mm(3),0,terracotta,pot).name='Matka lid grip';
 for(const y of [.76,.81]){const ring=mesh(new T.TorusGeometry(rr*(y===.76?.85:.78),mm(2),6,64),terracotta,pot,'Matka incised shoulder band');ring.rotation.x=Math.PI/2;ring.position.y=h*y;}
 const ty=mm(55);lineTube([[rr*.79,ty,0],[rr+mm(60),ty,0],[rr+mm(60),ty-mm(20),0]],mm(7),metal,pot).name='Matka forward-facing dispensing tap';
 eased(mm(24),mm(5),mm(10),cx+rr+mm(43),sy+ty+mm(19),cz,metal,'Matka tap lever',1);
 // Tap points into the kitchen (+x), with an accessible removable tray on the existing worktop.
 eased(mm(100),mm(8),mm(140),cx+rr+mm(60),K.counterTop+.09,cz,metal,'Matka removable drip tray',3);
 collision('Kitchen granite platform end partition',x,z-t,x+L.depth,z,ph,'cabinet');
 feature(g.name,'furniture',x+sd/2,z+sw/2,sd,sw,sy+h,'D-044/D-051/D-052: compact pot on a granite shelf under unchanged RO; granite end partition to shelf-top height with rounded edges; filled load, anchors, partition fixing, lid/tap access and fridge clearances require site verification');
 return {group:g,layout:L};
}
const kitchenPartitionPot=buildKitchenPartitionPot();

// D-036: approved walnut counter, full-depth kitchen storage and west-wall display canopy.
function buildLivingCounter(){
 const L=livingCounterLayout,mm=v=>v/304.8,{x0,x1,z0,z1,top,baseFront}=L,cz=(z0+z1)/2;
 const group=new T.Group();group.name='Living-kitchen walnut counter and canopy';group.userData={decision:'D-044',layout:L};building.add(group);
 const drawers=[],stools=[],movingColliders=[];
 // Rounded exposed arrises throughout this unit, independent of the realism toggle.
 function counterBox(w,h,d,x,y,z,m,parent=group,name='',radius=mm(L.joineryEdgeRadiusMm)){
  const r=Math.min(radius,Math.min(w,h,d)*.45),g=new FX.RoundedBoxGeometry(w,h,d,4,r);
  if(m.map)planarUV(g,x,y,z,m.userData.grain,w,h,d);
  const o=mesh(g,m,parent,name);o.position.set(x,y,z);o.userData.edgeRadiusMm=r*304.8;return o;
 }
 // Offset the sampled outline inward before the rounded extrusion bevel; outer extents stay fixed.
 function easedExtrusion(shape,depth,r){
  let points=shape.getPoints(48);if(points[0].distanceTo(points[points.length-1])<1e-8)points.pop();
  points=points.filter((p,i)=>i===0||p.distanceTo(points[i-1])>1e-8);
  const area=points.reduce((sum,p,i)=>{const q=points[(i+1)%points.length];return sum+p.x*q.y-q.x*p.y;},0),sign=Math.sign(area);
  const inset=points.map((p,i)=>{const prev=points[(i+points.length-1)%points.length],next=points[(i+1)%points.length],u=p.clone().sub(prev).normalize(),v=next.clone().sub(p).normalize(),n1=new T.Vector2(-u.y*sign,u.x*sign),n2=new T.Vector2(-v.y*sign,v.x*sign);return p.clone().add(n1.add(n2).multiplyScalar(r/Math.max(.05,1+u.dot(v))));});
  const outline=new T.Shape(inset),g=new T.ExtrudeGeometry(outline,{depth:depth-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:6,curveSegments:48});g.translate(0,0,r);g.userData.edgeRadiusMm=r*304.8;return g;
 }

 const slab=mm(24),panel=mm(18),under=top-slab,plinth=mm(100),end=x1-mm(72),divider=(x0+end)/2;
 const rear=z0+mm(21),insideBack=rear+panel,frontInside=baseFront-panel-mm(6),boxDepth=frontInside-insideBack-mm(5),drawerTravel=boxDepth;
 // The kitchen face is 100 mm behind the top edge; all storage uses the available 500 mm base.
 counterBox(end-x0-mm(40),plinth,baseFront-z0-mm(75),(x0+end)/2,plinth/2,(z0+baseFront)/2, charcoal,group,'Counter recessed washable plinth');
 for(const x of [x0+panel/2,divider,end-panel/2])counterBox(panel,under-plinth,baseFront-rear-panel,x,(under+plinth)/2,(rear+baseFront-panel)/2,greige,group,'Counter full-depth carcass side');
 for(const y of [plinth+panel/2,under-panel/2])counterBox(end-x0,panel,baseFront-rear-panel,(x0+end)/2,y,(rear+baseFront-panel)/2,greige,group,'Counter full-depth carcass horizontal');
 counterBox(end-x0,under-plinth,panel,(x0+end)/2,(under+plinth)/2,rear+panel/2,greige,group,'Counter full-height rear panel');
 counterBox(end-x0,under-plinth,mm(12),(x0+end)/2,(under+plinth)/2,z0+mm(15),oak,group,'Counter living-face walnut backing');
 for(let x=x0+mm(25);x<end-mm(10);x+=mm(25))counterBox(mm(10),under-plinth-mm(14),mm(8),x,(under+plinth)/2,z0+mm(5),oak,group,'Counter wipeable walnut flute');
 counterBox(end-x0-mm(35),mm(6),mm(7),(x0+end)/2,plinth+mm(5),z0+mm(3),warmLight,group,'Counter shielded low warm strip');
 // Rounded plan corners at the exposed tip and a 6 mm eased arris; exact overall slab dimensions.
 const e=mm(6),R=mm(60),wallR=mm(12),s=new T.Shape(),xa=x0+e,xb=x1-e,za=z0+e,zb=z1-e,r=R-e;
 s.moveTo(xa+wallR-e,-za);s.lineTo(xb-r,-za);s.quadraticCurveTo(xb,-za,xb,-za-r);s.lineTo(xb,-zb+r);s.quadraticCurveTo(xb,-zb,xb-r,-zb);s.lineTo(xa+wallR-e,-zb);s.quadraticCurveTo(xa,-zb,xa,-zb+wallR-e);s.lineTo(xa,-za-wallR+e);s.quadraticCurveTo(xa,-za,xa+wallR-e,-za);s.closePath();
 const tg=new T.ExtrudeGeometry(s,{depth:slab-2*e,bevelEnabled:true,bevelSize:e,bevelThickness:e,bevelSegments:4,curveSegments:20});tg.translate(0,0,e);tg.rotateX(-Math.PI/2);const topMesh=mesh(tg,masterBathMarble,group,'Counter ivory top — rounded free end');topMesh.position.y=under;topMesh.userData.edgeRadiusMm=6;topMesh.userData.planCornerRadiiMm={free:60,wall:12};
 // C-shaped waterfall follows both 60 mm free-end corner radii, shielding the exposed vertical corners.
 const w=new T.Shape(),cx=x1-R,na=z0+R,sa=z1-R,ri=R-slab;
 const cap=slab/2;
 w.moveTo(cx,-z0);w.absarc(cx,-na,R,Math.PI/2,0,true);w.lineTo(x1,-sa);w.absarc(cx,-sa,R,0,-Math.PI/2,true);
 w.absarc(cx,-(z1-cap),cap,-Math.PI/2,-3*Math.PI/2,true);w.absarc(cx,-sa,ri,-Math.PI/2,0,false);w.lineTo(x1-slab,-na);w.absarc(cx,-na,ri,0,Math.PI/2,false);w.absarc(cx,-(z0+cap),cap,-Math.PI/2,-3*Math.PI/2,true);w.closePath();
 const wg=easedExtrusion(w,under,mm(6));wg.rotateX(-Math.PI/2);const waterfall=mesh(wg,masterBathMarble,group,'Counter rounded ivory waterfall');waterfall.userData={edgeRadiusMm:6,returnEndRadiusMm:12};
 const faceBottom=plinth+mm(6),faceTop=under-mm(6),faceH=faceTop-faceBottom,gap=mm(4),doorX=x0+panel+gap/2,doorW=divider-panel/2-gap/2-doorX;
 const door=new T.Group();door.name='Counter full-height cupboard hinge';door.position.set(doorX,0,baseFront);door.userData={openAngle:-85*Math.PI/180};group.add(door);
 counterBox(doorW,faceH,panel,doorW/2,(faceTop+faceBottom)/2,-panel/2,oak,door,'Counter full-depth cupboard front');
 counterBox(mm(14),mm(145),mm(28),doorW-mm(35),(faceTop+faceBottom)/2,mm(14),metal,door,'Counter cupboard pull');
 counterBox(doorW-mm(4),panel,frontInside-insideBack,doorX+doorW/2,mm(470),(frontInside+insideBack)/2,greige,group,'Counter full-depth cupboard shelf');
 const drawerX0=divider+panel/2+gap/2,drawerX1=end-panel-gap/2,drawerW=drawerX1-drawerX0,dh=(faceH-2*gap)/3;
 for(let i=0;i<3;i++){
  const g=new T.Group();g.name='Counter full-depth drawer '+(i+1);g.userData={travel:drawerTravel,boxDepthMm:boxDepth*304.8};group.add(g);drawers.push(g);
  const y0=faceBottom+i*(dh+gap),boxBottom=y0+mm(12),bh=dh-mm(35),th=mm(12),innerW=drawerW-mm(24),midX=(drawerX0+drawerX1)/2,backZ=frontInside-boxDepth;
  counterBox(drawerW,dh,panel,midX,y0+dh/2,baseFront-panel/2,oak,g,'Counter large drawer front '+(i+1));
  counterBox(mm(145),mm(14),mm(28),midX,y0+dh-mm(40),baseFront+mm(14),metal,g,'Counter drawer pull '+(i+1));
  counterBox(innerW,th,boxDepth,midX,boxBottom+th/2,(backZ+frontInside)/2,greige,g,'Counter full-depth drawer bottom '+(i+1));
  for(const x of [midX-innerW/2+th/2,midX+innerW/2-th/2])counterBox(th,bh,boxDepth,x,boxBottom+bh/2,(backZ+frontInside)/2,greige,g,'Counter full-depth drawer side '+(i+1));
  for(const z of [backZ+th/2,frontInside-th/2])counterBox(innerW-2*th,bh,th,midX,boxBottom+bh/2,z,greige,g,'Counter drawer box end '+(i+1));
 }
 // Display tower: against the sofa-side WEST wall, open towards the room. Not attached to the TV wall.
 const towerD=mm(L.shelfDepthMm),shelfTop=8.6,backT=mm(18);
 counterBox(backT,shelfTop-top,z1-z0,x0+backT/2,(shelfTop+top)/2,cz,oak,group,'Counter west-wall display backing');
 for(const z of [z0+backT/2,z1-backT/2])counterBox(towerD,shelfTop-top,backT,x0+towerD/2,(shelfTop+top)/2,z,oak,group,'Counter display tower side');
 for(const y of [top+mm(15),4.2,5.4,6.6,7.8,8.6]){
  counterBox(towerD-backT,mm(20),z1-z0-2*backT,x0+(towerD+backT)/2,y,cz,oak,group,'Counter walnut display shelf');
  if(y>top+.2)counterBox(mm(8),mm(6),z1-z0-mm(85),x0+towerD-mm(30),y-mm(20),cz,warmLight,group,'Counter recessed display shelf light');
 }
 // Square OUTER wall/ceiling junction; curved inner elbow and softened free tip project EAST towards puja.
 const c=new T.Shape(),tip=mm(60),yTop=L.canopyTop,yBottom=L.canopyBottom;
 // D-038: start at the actual upper shelf's outer top edge, tangent to the tower front.
 const curveStartX=x0+towerD,curveStartY=shelfTop+mm(10),curveRadius=yBottom-curveStartY,curveEndX=curveStartX+curveRadius,k=.5522847498307936;
 c.moveTo(x0,curveStartY);c.lineTo(x0,yTop);c.lineTo(x1-tip,yTop);c.quadraticCurveTo(x1,yTop,x1,(yTop+yBottom)/2);c.quadraticCurveTo(x1,yBottom,x1-tip,yBottom);c.lineTo(curveEndX,yBottom);c.bezierCurveTo(curveEndX-k*curveRadius,yBottom,curveStartX,curveStartY+k*curveRadius,curveStartX,curveStartY);c.closePath();
 const cg=easedExtrusion(c,z1-z0,mm(L.canopyEdgeRadiusMm));cg.translate(0,0,z0);planarUV(cg,0,0,0,true,x1-x0,yTop-shelfTop,z1-z0);const canopy=mesh(cg,oak,group,'Counter walnut canopy — towards puja');canopy.userData={edgeRadiusMm:L.canopyEdgeRadiusMm,wallCeilingJunction:'Square fitted profile; exposed front/back arrises rounded',curveStart:[curveStartX,curveStartY],curveRadiusMm:curveRadius*304.8,curveStartReference:'Outer top edge of upper display shelf'};
 for(const z of [z0+mm(9),z1-mm(9)])counterBox(x1-x0-1.15,mm(7),mm(8),(x0+1+x1-.15)/2,yTop+mm(5),z,warmLight,group,'Counter concealed canopy edge strip');
 const pendantXs=[(x0+x1)/2];
 for(const [i,x] of pendantXs.entries()){
  const bulbY=5.8;const cord=cylinder(mm(4),yBottom-bulbY,x,(yBottom+bulbY)/2,cz,charcoal,group);cord.name='Counter pendant '+(i+1)+' cord';
  cylinder(mm(30),mm(14),x,yBottom-mm(7),cz,charcoal,group).name='Counter pendant canopy cap';
  sphere(mm(140),mm(140),mm(140),x,bulbY,cz,glass,group).name='Counter pendant '+(i+1)+' glass';
  sphere(mm(45),mm(65),mm(45),x,bulbY,cz,warmLight,group).name='Counter pendant '+(i+1)+' warm bulb';
 }
 for(const [i,x] of [x0+(towerD+x1-x0)/2].entries()){
  const z=baseFront+mm(232),st=new T.Group();st.name='Counter kitchen stool '+(i+1);st.position.set(x,0,z);st.userData={tuckedZ:z,parkedZ:z+mm(950)};group.add(st);stools.push(st);
  cylinder(mm(165),mm(18),0,mm(9),0,charcoal,st).name='Counter stool stable base';cylinder(mm(18),mm(600),0,mm(315),0,charcoal,st).name='Counter stool post';
  cylinder(mm(220),mm(55),0,mm(622.5),0,linen,st).name='Counter ivory stool cushion';
  rb(mm(420),mm(180),mm(40),0,mm(770),mm(180),linen,st,mm(12),'Counter ivory stool back');
  const ring=mesh(new T.TorusGeometry(mm(115),mm(8),8,32),charcoal,st,'Counter stool foot ring');ring.rotation.x=Math.PI/2;ring.position.y=mm(245);
 }
 collision('Living-kitchen counter fixed footprint',x0,z0,x1,z1,top,'cabinet');collision('Living counter wall shelf tower',x0,z0,x0+towerD,z1,shelfTop,'cabinet');
 for(const [object,name] of [[door,'Counter open cupboard'],...drawers.map((d,i)=>[d,'Counter extended drawer '+(i+1)]),...stools.map((s,i)=>[s,'Counter stool '+(i+1)])]){
  const collider={name,x0:0,x1:0,z0:0,z1:0,h:0,type:'cabinet'};colliders.push(collider);movingColliders.push({object,collider});
 }
 furniture.push({name:group.name,type:'cabinet',x:(x0+x1)/2,z:cz,w:x1-x0,d:z1-z0,h:top});
 feature(group.name,'furniture',(x0+x1)/2,cz,x1-x0,z1-z0,top,'D-038 shelf-edge canopy curve; rounded counter and level ceiling; fabrication, supports, hardware and services remain site holds');
 return {group,drawers,door,stools,movingColliders,layout:L,boxDepth,drawerTravel};
}
const livingCounter=buildLivingCounter();
const r019Ledge=livingCounterLayout,r019Group=livingCounter.group;

function kitchenQA(){
 building.updateWorldMatrix(true,true);
 const cornerRay=new T.Raycaster(new T.Vector3(4,1.8,48),new T.Vector3(-1,0,0)).intersectObjects(corner.children,true);
 const w7=P.walls.flatMap(w=>w.openings).find(o=>o.id==='W7');
 const near=(a,b)=>Math.abs(a-b)<.000001;
 return {version:'approved kitchen 2026-09-14, D-051/D-052 9 Dec 2026',
  measured:{panSupportTopMm:Math.round(gas.userData.panSupportTopFt*304.8*10)/10,w7SillMm:Math.round(w7.sill*304.8*10)/10},dimensions:'feet, provisional cabinet dimensions',checks:{
  windowAndExhaustBoundary:near(K.windowStart,w7.start)&&near(K.windowEnd,w7.end)&&near(exhaustGate.userData.serviceSpan[0],w7.start)&&near(exhaustGate.userData.serviceSpan[1],(w7.start+w7.end)/2),
  noChimneyCabinet:!kitchenModules.some(g=>/chimney single-lift|between-window upper|fridge upper storage/i.test(g.name)),
  cooktopCentredBelowW7:near(gas.position.x,(w7.start+w7.end)/2),cooktopOnWorktopSurface:near(gas.position.y,K.counterTop+.07),
  cornerCupboardRunsToWindowWall:kitchenModules.some(g=>g.name==='RO corner upper cupboard'&&near(g.userData.width,K.back-K.westEnd))&&!kitchenModules.some(g=>g.name==='Window corner upper storage'),
  bedroom3WallUntiled:building.getObjectByName('Kitchen wall tiles (D-052)').children.every(o=>new T.Box3().setFromObject(o).max.x<=15.375+1e-6),
  noLedOverWindows:building.children.filter(o=>/loft-underside LED strip/.test(o.name)).every(o=>{const b=new T.Box3().setFromObject(o);return [w7,P.walls.flatMap(w=>w.openings).find(q=>q.id==='W8')].every(w=>b.max.x<=w.start+1e-6||b.min.x>=w.end-1e-6);}),
  fourBurners:gas.children.filter(o=>o.name==='Gas burner').length===4,
  twoSinkBowls:doubleSink.userData.bowls===2,rackExactlySinkWidth:near(rack.userData.width,doubleSink.userData.width),
  rackCentredOverSink:near(rack.position.z,doubleSink.position.z),noDrawersUnderSink:sinkBase.userData.drawers===0&&sinkBase.userData.frontCount===2,
  sinkBaysHaveNoOverlap:near(K.westStart+(K.sinkStart-K.westStart),K.sinkStart)&&near(K.sinkEnd+(K.westEnd-K.sinkEnd),K.westEnd),
  fixedCornerShelf:corner.userData.shelves===1&&corner.userData.accessWall==='window',blindCornerReachUnblocked:cornerRay.length>0&&cornerRay[0].point.x<1,
  RODirectTapCutout:ro.userData.directTap===true,
  geyserInSinkCupboard:geyser.parent===sinkBase,tenFootSlabAssumption:K.slabHeight===10,
  loftsMeetFalseCeiling:kitchenModules.filter(g=>/loft|exhaust service/i.test(g.name)).every(g=>near(g.userData.top,K.ceiling)),
  equalDrawerTierHeights:kitchenModules.filter(g=>g.userData.drawerLevels).every(g=>JSON.stringify(g.userData.drawerLevels)===JSON.stringify([.20,1.305,2.41,2.91])),
  noDiningOrHandwash:!furniture.some(f=>/dining|handwash/i.test(f.name))&&!fixtures.some(f=>/dining pendant|handwash basin/i.test(f.name))},
  sinkSurfaceHits:[-centre,centre].map(zz=>new T.Raycaster(new T.Vector3(kc,3.2,K.sinkCentre+zz),new T.Vector3(0,-1,0)).intersectObjects(building.children,true).slice(0,4).map(hit=>({name:hit.object.name,y:hit.point.y}))),
  modules:kitchenModules.map(g=>({name:g.name,...g.userData})),hinges:kitchenDoorPivots.map(p=>({name:p.name,axis:p.axis,angle:p.openAngle})),
  limitations:['Concept appliance sizes and door openings need manufacturer/site coordination','Visual lighting simulation, not a lux calculation','All traced source windows, walls, columns and shafts retained']};
}

const store=new T.Group();building.add(store);store.name='Store shelves at architect alcove';
// D-049: all five store shelves (with their containers) raised 2 ft; open floor zone below for bulk bins.
const storeShelfLift=2;store.userData={decision:'D-049',shelfLiftFt:storeShelfLift,shelfLevelsFt:[0,1,2,3,4].map(i=>1.25+storeShelfLift+i*1.32)};
// D-050: shelves run wall to wall across the store (x 0.75-6.375 ft, 1,714 mm); containers unchanged.
const storeX0=.75,storeX1=6.375;store.userData.shelfWidthMm=Math.round((storeX1-storeX0)*304.8);
for(let i=0;i<5;i++){box(storeX1-storeX0,.08,1.0,(storeX0+storeX1)/2,1.25+storeShelfLift+i*1.32,pz(630.9),greige,store,'Store shelf');for(let j=0;j<4;j++){const xx=px(217)+j*1.22;rb(.95,.69,.78,xx,1.64+storeShelfLift+i*1.32,pz(632),ivory,store,.04,'Sealed pantry container');box(.96,.06,.79,xx,2.00+storeShelfLift+i*1.32,pz(632),oak,store,'Container lid');box(.32,.15,.008,xx,1.67+storeShelfLift+i*1.32,pz(632)+.397,white,store,'Container label');}}
ceilingLight('store',px(266),pz(645),12);
// Practical P1/P3 hybrid. Four fluted-glass leaves close the shrine zone; paired
// leaves fold and park inside side pockets without projecting into circulation.
// The full-width diya tray and both storage drawers remain below the door line.
const poojaX=px(466.4),poojaZ=pz(691.9),poojaW=3.50,poojaD=1.125,poojaH=7.0;
const pooja=new T.Group();pooja.name='Final retractable-door pooja unit';pooja.position.set(poojaX,0,poojaZ);pooja.rotation.y=Math.PI;building.add(pooja);
box(poojaW,.16,poojaD,0,.08,0,charcoal,pooja,'Recessed ventilated plinth');
for(const sx of [-1,1])box(.08,poojaH-.18,poojaD,sx*(poojaW/2-.04),poojaH/2+.09,0,oak,pooja,'Pooja outer side');
box(poojaW-.16,poojaH-.22,.055,0,poojaH/2+.10,-poojaD/2+.03,tvStone,pooja,'Non-combustible pooja back liner');
// A deep lower drawer takes bulky puja supplies; the shallower upper drawer keeps
// daily cotton, matchbox and cleaning cloth accessible without bending as far.
for(const [yy,hh,label] of [[.63,.80,'Deep puja supply drawer'],[1.48,.66,'Daily-use puja drawer']]){box(poojaW-.18,hh,.07,0,yy,poojaD/2+.04,oak,pooja,label);box(.62,.045,.08,0,yy+.02,poojaD/2+.09,brass,pooja,'Pooja drawer pull');}
// Recessed walnut carcass rails close the raw wall-coloured voids while keeping
// a small working reveal between drawers and below the independently moving tray.
box(poojaW-.18,.095,.06,0,1.09,poojaD/2+.0375,oak,pooja,'Pooja walnut rail between drawers');
box(poojaW-.18,.34,.06,0,2.005,poojaD/2+.0375,oak,pooja,'Pooja walnut rail below diya tray');
// Full cabinet-width, independently accessible tray on heavy-duty full-extension
// runners. The raised perimeter contains oil; the brass liner lifts out to wash.
poojaTrayGroup=new T.Group();poojaTrayGroup.name='Full-width pull-out diya tray assembly';poojaTrayGroup.position.set(0,2.31,.08);pooja.add(poojaTrayGroup);
const diyaTrayW=poojaW-.26,diyaTrayFrontW=poojaW-.10,diyaTrayD=1.02;
box(diyaTrayFrontW,.22,.09,0,0,diyaTrayD/2+.08,oak,poojaTrayGroup,'Cabinet-width diya tray front');
box(diyaTrayW,.075,diyaTrayD,0,.17,0,bathStone,poojaTrayGroup,'Full-width non-combustible diya tray');
box(diyaTrayW-.16,.035,diyaTrayD-.15,0,.225,.01,brass,poojaTrayGroup,'Full-width removable brass drip liner');
for(const sx of [-1,1])box(.055,.12,diyaTrayD-.10,sx*(diyaTrayW/2-.05),.26,.01,brass,poojaTrayGroup,'Diya tray oil-retaining side lip');
box(diyaTrayW-.10,.12,.055,0,.26,-diyaTrayD/2+.05,brass,poojaTrayGroup,'Diya tray rear safety lip');
cylinder(.22,.05,0,.29,.17,brass,poojaTrayGroup);cylinder(.075,.14,0,.38,.17,porcelain,poojaTrayGroup);
cylinder(.09,.06,-.72,.30,.10,charcoal,poojaTrayGroup);cylinder(.09,.06,.72,.30,.10,charcoal,poojaTrayGroup);
box(.32,.10,.22,-1.15,.31,.12,brass,poojaTrayGroup,'Matchbox holder away from flame');
for(let x=-1.40;x<=1.40;x+=.24)box(.13,.055,.08,x,.23,poojaD/2+.07,charcoal,pooja,'Pooja low vent');
box(poojaW-.20,.33,.09,0,6.72,poojaD/2+.045,brass,pooja,'Pooja perforated high vent');
for(let x=-1.42;x<=1.42;x+=.16)cylinder(.025,.10,x,6.72,poojaD/2+.10,charcoal,pooja).rotation.x=Math.PI/2;
box(3.08,.09,.96,0,2.92,.02,bathStone,pooja,'Non-combustible pooja altar');
box(2.82,.18,.63,0,3.10,-.16,bathStone,pooja,'Lower removable idol riser');
box(2.02,.18,.50,0,3.37,-.27,bathStone,pooja,'Upper removable idol riser');
function poojaIdolLocal(x,y,z,s=.22){cylinder(s*.55,.07,x,y,z,brass,pooja);cylinder(s*.32,s*.55,x,y+s*.30,z,brass,pooja);sphere(s*.23,s*.23,s*.18,x,y+s*.66,z,brass,pooja);}
for(const [x,y,s] of [[-.92,3.20,.19],[-.31,3.20,.21],[.31,3.20,.20],[.92,3.20,.19],[-.62,3.48,.20],[0,3.48,.24],[.62,3.48,.20]])poojaIdolLocal(x,y,-.10,s);
for(const [row,y] of [[0,4.66],[1,5.55]])for(let i=0;i<4;i++){
 const x=-1.17+i*.78,tall=row===1&&i===1,h=tall?.75:.48,w=tall?.52:.42;
 box(w+.06,h+.06,.055,x,y,-poojaD/2+.11,brass,pooja,'Pooja photograph frame');
 box(w,h,.026,x,y,-poojaD/2+.075,warmLight,pooja,'Pooja framed deity photograph');
}
for(const y of [4.31,5.18]){box(3.00,.055,.16,0,y,-poojaD/2+.18,brass,pooja,'Pooja photo rail');box(3.00,.035,.055,0,y-.04,-poojaD/2+.10,warmLight,pooja,'Shielded photo-rail light outside hot zone');}
box(3.02,.045,.08,0,4.03,-poojaD/2+.15,warmLight,pooja,'Shielded altar task light outside flame plume');
// Closed positions fill the opening. Open positions rotate each leaf 90 degrees
// and stack the two pairs within the 13.5 in-deep side pockets.
const poojaLeafW=.76,poojaLeafH=3.20,closedLeafX=[-1.14,-.38,.38,1.14];
for(const sx of [-1,1]){
 box(.22,3.52,poojaD-.10,sx*1.53,4.77,0,oak,pooja,'Flush pooja door pocket');
 for(let j=0;j<2;j++){
  const index=sx<0?j:2+j,leaf=new T.Group();leaf.position.set(closedLeafX[index],4.77,poojaD/2+.06);pooja.add(leaf);leaf.name='Pooja operable pocket-fold leaf';
  box(poojaLeafW-.10,poojaLeafH-.12,.035,0,0,0,flutedGlass,leaf,'Retractable fluted-glass door leaf');
  for(const xx of [-poojaLeafW/2+.035,poojaLeafW/2-.035])box(.07,poojaLeafH,.07,xx,0,0,brass,leaf,'Pooja door brass stile');
  for(const yy of [-poojaLeafH/2+.035,poojaLeafH/2-.035])box(poojaLeafW,.07,.07,0,yy,0,brass,leaf,'Pooja door brass rail');
  const openPosition=new T.Vector3(sx*1.49,4.77,(j?-.17:.17));
  poojaDoorPivots.push({leaf,closedPosition:new T.Vector3(closedLeafX[index],4.77,poojaD/2+.06),openPosition,closedRotation:0,openRotation:sx*Math.PI/2,side:sx,pair:j+1});
 }
}
box(3.02,.08,.10,0,6.50,poojaD/2-.01,oak,pooja,'Pooja door upper track');
switchPanel('Pooja accessible side light and service socket',poojaX+poojaW/2+.03,3.75,poojaZ,-Math.PI/2,2,true);
collision('Pooja cabinet',poojaX-poojaW/2,poojaZ-poojaD/2,poojaX+poojaW/2,poojaZ+poojaD/2,poojaH,'cabinet');
furniture.push({name:'Final retractable-door pooja unit',type:'cabinet',x:poojaX,z:poojaZ,w:poojaW,d:poojaD,h:poojaH});
feature('Pooja unit','furniture',poojaX,poojaZ,poojaW,poojaD,poojaH,'Architect footprint retained; four operable P1-style pocket-fold leaves; full-width independent diya tray; two task-specific drawers; exactly seven idols and eight photographs');
feature('Pooja full-width diya tray','fire-safe pull-out',poojaX,poojaZ,diyaTrayFrontW,diyaTrayD,2.60,'Cabinet-width fascia; clear tray fits between cabinet sides. Non-combustible base with removable brass drip liner, raised oil lip, positive stops and 25 kg minimum full-extension runners');

// R-018 (28 Oct 2026, user instruction): bathroom wall tile runs floor to ceiling (0.04-9.98 ft) on every wall of both
// bathrooms, including the panels above doors D3/D5 (lintel 8.25 ft) and windows W9 (9.5 ft) / W4 (window band 7.5-9.0 ft).
const bathTileY0=.04,bathTileY1=9.98;
function tileSpan(along,c,a,b,y0,y1,m,name,t=.04){if(b-a<.01||y1-y0<.01)return;
 if(along==='x')box(b-a,y1-y0,t,(a+b)/2,(y0+y1)/2,c,m,building,name);else box(t,y1-y0,b-a,c,(y0+y1)/2,(a+b)/2,m,building,name);}
function bathroomWalls(x0,z0,x1,z1,master=false){
 const Y0=bathTileY0,Y1=bathTileY1,nm=master?'Bathroom full-height wall tile':'Common bath Set 4 overall-wall tile';
 if(master)tileSpan('z',x0+.03,z0,z1,Y0,Y1,bathStone,nm);
 else{tileSpan('z',x0+.03,z0,pz(342.96),Y0,Y1,commonSet4Wall,nm+' west before D5');tileSpan('z',x0+.03,pz(342.96),pz(387),8.25,Y1,commonSet4Wall,nm+' above D5');tileSpan('z',x0+.03,pz(387),z1,Y0,Y1,commonSet4Wall,nm+' west after D5');}
 if(master)tileSpan('z',x1-.03,z0,z1,Y0,Y1,bathStone,nm);
 else{const w0=13.01,w1=14.88;tileSpan('z',x1-.03,z0,w1,Y0,7.5,commonSet4Wall,nm+' below W4');tileSpan('z',x1-.03,z0,w1,9.0,Y1,commonSet4Wall,nm+' above W4');tileSpan('z',x1-.03,w1,z1,Y0,Y1,commonSet4Wall,nm+' east after W4');}
 // Solid shower-end wall full height; above the door aperture the tile continues from the lintel to the ceiling.
 const xe=master?px(250.32):x1;tileSpan('x',z0+.025,x0,xe,Y0,Y1,master?bathStone:commonSet4Focus,master?nm:'Common bath Set 4 focus tile — full shower end wall');
 if(master)tileSpan('x',z0+.025,xe,x1,8.25,Y1,bathStone,nm+' above D3');
 // Client correction: the wall opposite the blue shower-end wall is also blue.
 if(!master)tileSpan('x',z1-.025,x0,x1,Y0,Y1,commonSet4Focus,'Common bath Set 4 focus tile — opposite end wall');
 // Subtle horizontal tile joints improve scale and maintenance realism.
 if(master)for(let y=2;y<Y1;y+=2){box(.005,.015,z1-z0,x0+.057,y,(z0+z1)/2,trim);box(.005,.015,z1-z0,x1-.057,y,(z0+z1)/2,trim);}
}
function toilet(name,x,z,rotation=0){
 const g=new T.Group();g.name=name;g.position.set(x,0,z);g.rotation.y=rotation;building.add(g);
 const master=name==='Master WC',fitting=master?brass:metal;
 sphere(1.07,.75,1.80,0,1.10,.03,white,g);rb(.72,1.0,1.1,0,.62,-.12,white,g,.17,'WC pedestal');
 const outer=new T.Shape(),inner=new T.Path();outer.absellipse(0,0,.50,.70,0,Math.PI*2,false);inner.absellipse(0,.025,.32,.47,0,Math.PI*2,true);outer.holes.push(inner);const seat=mesh(new T.ExtrudeGeometry(outer,{depth:.045,bevelEnabled:true,bevelSize:.02,bevelThickness:.015,bevelSegments:2,steps:1}),white,g,'WC seat ring');seat.rotation.x=-Math.PI/2;seat.position.set(0,1.46,.05);
 const bowl=mesh(new T.SphereGeometry(.5,24,12),charcoal,g,'WC inner bowl');bowl.scale.set(.62,.13,.91);bowl.position.set(0,1.415,.065);
 box(1.4,3.8,.32,0,1.90,-.94,master?masterBathLimestone:commonSet4Wall,g,'Concealed cistern tile enclosure');
 rb(.48,.24,.04,0,3.14,-.755,fitting,g,.02,'Dual flush plate');for(const xx of [-.12,.12])box(.18,.16,.012,xx,3.14,-.728,fitting,g);
 lineTube([[.85,2.1,-.77],[.85,.65,-.70],[.92,1.75,-.65]],.018,fitting,g);box(.09,.25,.08,.92,1.81,-.65,fitting,g,'Health faucet');
 cylinder(.025,.5,-.83,2.16,-.56,fitting,g).rotation.z=Math.PI/2;cylinder(.16,.33,-.83,2.16,-.56,white,g).rotation.z=Math.PI/2;
 if(master){
  box(1.66,2.35,.55,0,7.85,-.83,masterBathSage,g,'Master WC shallow sage upper cupboard');
  box(.025,2.10,.57,0,7.85,-.53,brass,g,'Master WC cupboard door joint');
  for(const xx of [-.43,.43])box(.27,.025,.045,xx,7.76,-.53,brass,g,'Master WC cupboard pull');
  feature('Master WC shallow upper storage','storage',x,z,1.66,.55,9.03,'Concept only: moisture-resistant board, sealed edges and wall fixing to be checked');
 }
 feature(name,'WC',x,z,1.5,2.2,1.5,'Architect plan: WC and concealed cistern positions');const r90=Math.abs(Math.sin(rotation))>.5,hx=r90?1.1:.75,hz=r90?.75:1.1;collision(name,x-hx,z-hz,x+hx,z+hz,3.8,'WC');
}
function shower(name,x,z,rotation=0,width=4.0){
 const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rotation;building.add(g);g.name=name;
 lineTube([[0,3.35,0],[0,6.55,0],[0,7.03,.30],[0,7.03,.65]],.027,metal,g);
 cylinder(.26,.04,0,7.0,.68,metal,g);box(.48,.17,.08,0,3.55,.09,metal,g,'Shower mixer');
 lineTube([[.25,3.5,.07],[.45,2.3,.20],[.30,4.72,.06]],.017,metal,g);box(.12,.65,.08,.30,4.88,.08,metal,g,'Handheld shower');
 box(.67,.09,.25,-.72,3.55,.10,metal,g,'Shower soap shelf');cylinder(.10,.30,-.74,3.74,.14,porcelain,g);
 rb(.33,.02,.33,0,.032,1.55,metal,g,.025,'Floor drain');for(let i=-3;i<=3;i++)box(.025,.002,.23,i*.035,.048,1.55,charcoal,g);
 // 10 Dec 2026 client correction: the common shower is fully open, with no glass screen or floor step.
 feature(name,'shower',x,z,width,3,7.03,'Architect plan: wet-area position; mixer retained; no glass partition');
}
function vanity(name,x,z,rotation=0){const g0=cabinet(name,x,z,1.6,1.6,2.85,rotation,oak);sinkCutout(g0,1.6,1.6);basin(name+' ceramic sink',x,z,1.5,1.1,2.95,rotation);
 const g=new T.Group();g.position.set(x,4.8,z);g.rotation.y=rotation;building.add(g);box(1.55,2.3,.055,0,0,-.71,mirror,g,'Vanity mirror');box(1.62,.10,.11,0,1.25,-.65,warmLight,g,'Mirror light');feature(name+' mirror light','light',x,z,1.62,.11,6.05);
}
function masterReferenceVanity(x,z,rotation){
 const g=new T.Group();g.name='Master vanity';g.position.set(x,0,z);g.rotation.y=rotation;building.add(g);
 box(1.64,.77,1.60,0,2.42,0,white,g,'Master floating white vanity body');
 box(1.67,.07,1.65,0,2.84,0,masterBathMarble,g,'Master vanity stone top');
 box(1.50,.055,.03,0,2.36,.82,brass,g,'Master vanity discreet brass pull');
 basin('Master vanity ceramic sink',x,z,1.5,1.1,2.95,rotation,false,building,brass);
 const mg=new T.Group();mg.position.set(x,3.72,z);mg.rotation.y=rotation;building.add(mg);
 const arched=(w,h)=>{const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h-w/2);s.absarc(0,h-w/2,w/2,0,Math.PI,false);s.closePath();return new T.ShapeGeometry(s);};
 const back=mesh(arched(1.62,2.95),warmLight,mg,'Master vanity arched mirror backlight');back.position.z=-.725;
 const rim=mesh(arched(1.52,2.86),brass,mg,'Master vanity arched brass mirror rim');rim.position.set(0,.035,-.70);
 const pane=mesh(arched(1.44,2.78),mirror,mg,'Master vanity arched mirror');pane.position.set(0,.08,-.67);
 collision('Master vanity',x-.80,z-.82,x+.80,z+.82,2.9,'cabinet');
 furniture.push({name:'Master vanity',type:'cabinet',x,z,w:1.6,d:1.6,h:2.9});
 feature('Master vanity mirror light','light',x,z,1.62,.11,6.67,'Reference-inspired arched mirror with concealed light; IP rating and circuit to be confirmed');
}
// MASTER BATHROOM AND WASHING NICHE
// R-012 rev 2 fixed the mixer set to the tiled wall and kept the washer services reachable above the machine.
// R-015 (user decision 27 Oct 2026): the arched glass returns are removed; the shower is fully open.
const mb=P.rooms.find(r=>r.id==='bath-master').bounds; bathroomWalls(...mb,true);
tileSpan('z',mb[0]+.075,mb[1],mb[3],bathTileY0,bathTileY1,masterBathLimestone,'Master west pale stone wall',.045);
tileSpan('z',mb[2]-.075,mb[1],mb[3],bathTileY0,bathTileY1,masterBathLimestone,'Master east pale stone wall',.045);
// WC-side (W9) wall is a splash zone for the health faucet: tile it around the window.
{const wz0=mb[3]-.025;
 tileSpan('x',wz0,mb[0],1.5,bathTileY0,bathTileY1,masterBathLimestone,'Master WC-side pale stone wall',.045);
 tileSpan('x',wz0,3.375,3.75,bathTileY0,bathTileY1,masterBathLimestone,'Master WC-side pale stone wall',.045);
 tileSpan('x',wz0,1.5,3.375,bathTileY0,1.5,masterBathLimestone,'Master WC-side pale stone wall below W9',.045);
 tileSpan('x',wz0,1.5,3.375,9.5,bathTileY1,masterBathLimestone,'Master WC-side pale stone wall above W9',.045);}
// Washing niche walls get the same washable stone tile, floor to ceiling (R-018).
tileSpan('z',mb[2]-.075,30.0075,33.877,bathTileY0,bathTileY1,masterBathLimestone,'Washing niche east tiled wall',.045);
tileSpan('z',3.75+.025,30.3825,33.877,bathTileY0,bathTileY1,masterBathLimestone,'Washing niche west tiled wall',.045);
tileSpan('x',33.877-.025,3.75,6.375,bathTileY0,bathTileY1,masterBathLimestone,'Washing niche back tiled wall',.045);

// Shower zone: 4 ft (1,220 mm) along the wall × 2 ft 11 in (900 mm) deep, centred on the existing mixer point.
const SHX=mb[0]+.134,SHZ=pz(474.4),SHW=4.0,SHD=2.95,SZ0=SHZ-SHW/2,SZ1=SHZ+SHW/2;
const greenTileW=.31,greenTileH=1.18;
for(let z=SZ0;z<SZ1-.02;z+=greenTileW)for(let y=.06;y<bathTileY1-.02;y+=greenTileH){
 const zw=Math.min(greenTileW-.018,SZ1-z-.018),yh=Math.min(greenTileH-.025,bathTileY1-y);
 if(zw<=0||yh<=0)continue;
 const tileMat=[masterBathGreenA,masterBathGreenB,masterBathGreenC][(Math.round((z-SZ0)/greenTileW)+Math.round(y/greenTileH))%3];
 box(.04,yh,zw,mb[0]+.114,y+yh/2,z+zw/2,tileMat,building,'Master shower vertical green tile');
}
feature('Master shower green tile','wall finish',mb[0]+.114,SHZ,.04,SHW,bathTileY1,'Floor to ceiling (R-018). Reference palette inside the shower only; waterproof substrate and grout specification pending (RFI-004)');
function masterReferenceShower(x,z,width,depth){
 // Local frame: +z points out of the tiled wall (world +x); local x runs along the wall (world -z).
 const g=new T.Group();g.position.set(x,0,z);g.rotation.y=Math.PI/2;building.add(g);g.name='Master shower';
 // Mixer set is fixed to the tile face (rev 1 left it floating 220 mm off the wall).
 lineTube([[0,3.40,.09],[0,6.62,.09],[0,6.98,.30],[0,7.02,.80],[0,7.02,1.30]],.027,brass,g);
 cylinder(.40,.045,0,6.98,1.30,brass,g);
 rb(.52,.19,.10,0,3.55,.13,brass,g,.03,'Master shower thermostatic mixer');
 for(const xx of [-.17,.17])cylinder(.055,.06,xx,3.55,.20,brass,g).rotation.x=Math.PI/2;
 lineTube([[.30,3.50,.10],[.50,2.40,.24],[.36,4.75,.11]],.017,brass,g);box(.12,.65,.08,.36,4.90,.12,brass,g,'Master handheld shower on holder');
 rb(.80,.07,.30,-.95,4.10,.15,brass,g,.02,'Master shower brass shelf');cylinder(.10,.30,-1.12,4.29,.17,porcelain,g);cylinder(.08,.24,-.86,4.26,.17,white,g);
 // R-015 (user decision 27 Oct 2026): fully open shower, no glass returns, frames or floor channels.
 // R-012 rev 4 (user decision 27 Oct 2026): the linear drain runs along the back wall under the mixer, close to the
 // architect's floor drain (plan ≈ x 1.27 ft, z 26.37 ft), so the outlet barely moves and the floor falls AWAY from the
 // open front and the walkway. Grate top is flush with the finished floor; no border strip across the shower front (R-015).
 rb(width-.30,.02,.22,0,-.0015,.14,brass,g,.01,'Master shower linear drain along back wall');
 for(let xx=-width/2+.30;xx<width/2-.25;xx+=.09)box(.03,.001,.14,xx,.0085,.14,charcoal,g,'Linear drain slot');
 feature('Master shower','shower',x+depth/2,z,depth,width,7.02,'Existing mixer/drain zone retained; 900 × 1,220 mm open shower zone with no glass returns or screen (R-015): spray reaches the vanity and WC zone, so the whole bathroom floor is treated as wet. Linear drain along the back wall under the mixer, flush, falls away from the open front (about 1:80–1:100); outlet stays near the architect floor-drain point, under the south end of the channel (plumber to confirm, RFI-004)');
 feature('Master shower drain outlet','drain',x+.14,26.37,.25,.25,0,'Architect plan floor drain read at about x 1.27 ft, z 26.37 ft (raster, ±30 mm); channel outlet placed under it, about 75 mm toward the wall. Site to confirm against the actual sleeve');
}
masterReferenceShower(SHX,SHZ,SHW,SHD);
masterReferenceVanity(px(218),pz(427),Math.PI/2);
toilet('Master WC',px(225.0),pz(528),Math.PI/2);
exhaust(px(232),8.68,pz(553.3),.65,Math.PI);
ceilingLight('bath-master',px(271),pz(484),24);downlight('bath-master',px(228),pz(475));
feature('Master shower downlight wet-zone rating','light',px(228),pz(475),.34,.34,9.95,'This downlight is over the open shower zone: IP65 wet-zone fitting on an RCD-protected circuit (RFI-005)');
for(const [n,x,z,h,note] of [
 ['Grab-bar blocking: vertical, beside the shower mixer',mb[0]+.134,SHZ-.85,5.0,'Marine ply/solid blocking or anchor plate behind the green tile, 700–1,500 mm high, for a future vertical grab bar'],
 ['Fold-down seat blocking: shower back wall, south end',mb[0]+.134,SHZ+1.25,1.6,'Blocking for a wall-hung fold-down seat (seat about 450 mm high); seat folds over the drain, no legs'],
 ['Fold-up grab-bar blocking beside the WC (back wall)',mb[0]+.134,pz(528)+.95,2.6,'W9 sill is at about 440 mm, so the side wall cannot take a bar; blocking on the back wall beside the cistern enclosure for a fold-up bar']])
 feature(n,'blocking',x,z,.10,.6,h,note);
switchPanel('Master bathroom external light switch',px(310),3.7,pz(397.6),Math.PI,2);
// Towels and clothes: a bar and two robe hooks on the east wall SOUTH of the shower line (R-016: with the glass gone,
// the old position directly opposite the open front was in the spray), beside the walk to the WC; a hand-towel ring by the vanity.
{const ex=mb[2]-.10,g=new T.Group();g.position.set(ex,0,0);building.add(g);
 const bar=cylinder(.022,1.55,-.20,4.35,28.225,brass,g);bar.rotation.x=Math.PI/2;bar.name='Master towel bar';
 for(const zz of [27.45,29.00]){cylinder(.05,.03,-.01,4.35,zz,brass,g).rotation.z=Math.PI/2;cylinder(.018,.20,-.10,4.35,zz,brass,g).rotation.z=Math.PI/2;}
 for(const zz of [29.35,29.75]){cylinder(.045,.03,-.01,5.55,zz,brass,g).rotation.z=Math.PI/2;lineTube([[-.01,5.55,zz],[-.16,5.55,zz],[-.20,5.62,zz]],.02,brass,g);}
 feature('Master towel bar and robe hooks','accessory',ex-.1,28.6,.22,2.4,5.6,'R-016: moved south of the open shower line (bar starts about 145 mm past the shower edge, 745 mm across the floor), about two steps from the shower; side splash still possible, so use a brass or SS fixing and fix into masonry behind tile');}
{const ring=mesh(new T.TorusGeometry(.26,.022,10,32),brass,building,'Master hand-towel ring');ring.position.set(2.98,3.78,mb[1]+.13);
 box(.10,.10,.08,2.98,4.06,mb[1]+.09,brass,building,'Hand-towel ring bracket');
 feature('Master hand-towel ring','accessory',2.98,mb[1]+.12,.6,.1,4.1,'Beside the vanity, clear of the door swing');}
// Hot water (R-012 rev 3, user decision 25 Oct 2026): a 25 L VERTICAL storage geyser. About 570 mm between
// the D3 leaf and the ceiling is too little for a vertical tank, so it sits high in the corner of the door wall
// above the vanity counter: outside the spray, clear of the door swing and the walking route, close to the basin
// and mixer. Body ~400 mm dia × 650 mm is a placeholder until the actual model's cut sheet (RFI-013).
{const gx=1.70,gr=.656,gz=21.0075+.06+gr,gy0=7.40,gh=2.13,g=new T.Group();g.position.set(gx,gy0,gz);building.add(g);g.name='Master bathroom 25 L vertical geyser';
 const body=cylinder(gr,gh,0,gh/2,0,white,g);body.name='Vertical 25 L storage geyser';
 cylinder(gr*.92,.10,0,-.03,0,white,g).name='Geyser bottom cap';
 box(.34,.14,.02,0,gh*.62,gr+.005,charcoal,g,'Geyser indicator panel');
 for(const yy of [.45,gh-.45])box(.70,.10,.10,0,yy,-gr-.02,metal,g,'Geyser wall bracket');
 // Cold in and hot out drop from the base into the wall chase; the PRV outlet line runs down the wall corner to the floor trap.
 for(const [xx,m] of [[-.22,mat('Geyser hot marker','#b34839')],[.22,mat('Geyser cold marker','#397fa0')]]){
  box(.08,.06,.08,xx,-.14,-.15,m,g,'Geyser service connection');
  lineTube([[xx,-.10,-.15],[xx,-.45,-.40],[xx,-.60,-gr+.02]],.022,metal,g);}
 lineTube([[.42,-.08,.05],[.62,-.55,-.30],[.66,-.75,-gr+.03]],.016,metal,g);
 feature('Geyser PRV discharge route','drain',gx+.66,21.0075+.06,.1,.1,0,'PRV line enters the wall chase and drops to a tundish discharging into the vanity basin waste (no open discharge on the floor); plumber to detail');
 feature('Geyser hot-water route to shower mixer','pipe',1.0,23.5,.1,3.0,3.5,'Insulated concealed CPVC hot line, about 3 m along the north and west walls to the shower mixer; expect a short wait for hot water');
 feature('Master 25 L vertical geyser','appliance',gx,gz,2*gr,2*gr,gy0+gh,'User decision 25 Oct 2026: 25 L vertical geyser in the bathroom. Underside 7 ft 5 in, top about 9 ft 6 in; confirm the selected model, wall fixing, PRV drain route, dedicated circuit with outside isolator and IP rating (RFI-005, RFI-013)');}
switchPanel('Master geyser switched outlet (IP-rated, high level)',2.95,7.75,21.0075+.06,0,1,true);

// The slab finishes 2 ft (610 mm) above the floor. The stone is a finish over a
// support concept; its span, vibration restraint and waterproofing need site design.
const wx=px(273.0),wz=pz(592.2),platform=new T.Group();platform.position.set(wx,0,wz);platform.rotation.y=Math.PI;building.add(platform);platform.name='Master washing-machine raised support concept';
for(const xx of [-1.065,1.065])box(.15,1.89,2.28,xx,.945,0,masterBathSupport,platform,'Washer platform supported side cheek');
box(2.28,.16,.12,0,1.81,1.04,metal,platform,'Washer platform concealed front cross support');
box(2.31,.11,2.31,0,1.945,0,masterBathMarble,platform,'Washer platform sealed marble top at 2 ft');
box(2.31,.07,.06,0,2.035,1.125,masterBathMarble,platform,'Washer platform front anti-walk upstand');
box(2.08,.025,2.10,0,2.012,0,charcoal,platform,'Washer removable anti-vibration mat');
// The bay under the platform is used, not wasted: two lift-out laundry baskets on feet, clear of mopping water.
for(const xx of [-.48,.48]){rb(.86,1.20,1.55,xx,.72,.10,masterBathBasket,platform,.06,'Lift-out laundry basket');for(const zz of [-.6,.6])box(.06,.10,.06,xx,.06,.10+zz,charcoal,platform,'Basket foot');}
feature('Washing machine raised support','utility support',wx,wz,2.31,2.31,2.0,'Concept: marble top at 610 mm with front anti-walk upstand; independently designed support, anchorage, vibration, waterproofing and service access required');
const wg=new T.Group();wg.position.set(wx,2.0,wz);building.add(wg);wg.rotation.y=Math.PI;wg.name='Washing machine niche';
rb(2.03,2.86,2.05,0,1.46,0,white,wg,.06,'Front load washing machine');box(1.9,.30,.07,0,2.58,1.05,trim,wg,'Washer controls');
const drum=cylinder(.50,.10,0,1.37,1.00,black,wg);drum.rotation.x=Math.PI/2;drum.name='Washer drum recess';
// R-014: porthole door with a chrome ring, domed tinted glass, a pull handle, and a detergent drawer in the control strip.
{const ring=mesh(new T.TorusGeometry(.56,.075,16,48),metal,wg,'Washer door chrome ring');ring.position.set(0,1.37,1.08);
 const inner=mesh(new T.TorusGeometry(.47,.035,12,48),white,wg,'Washer door inner trim');inner.position.set(0,1.37,1.10);
 const dome=sphere(.94,.94,.30,0,1.37,1.06,glass,wg);dome.name='Washer door domed glass';
 box(.07,.30,.06,.66,1.37,1.10,charcoal,wg,'Washer door pull');
 box(.62,.24,.03,-.58,2.58,1.085,white,wg,'Detergent drawer');box(.30,.05,.02,-.58,2.53,1.10,charcoal,wg,'Detergent drawer grip');
 box(1.9,.012,.02,0,2.42,1.06,charcoal,wg,'Control strip shut line');}box(.38,.08,.025,.43,2.64,1.12,charcoal,wg);cylinder(.085,.04,-.65,2.63,1.11,metal,wg).rotation.x=Math.PI/2;
// Services: inlet valve (east wall) and RCD-protected switched socket (west wall) sit ABOVE the machine top,
// near the front, on opposite walls; the drain hose runs behind the machine to a standpipe, not across the door.
{const vx=mb[2]-.10,vy=5.20,vz=wz-.80,g=new T.Group();g.position.set(vx,vy,vz);g.rotation.y=-Math.PI/2;building.add(g);g.name='Washer inlet angle valve';
 cylinder(.07,.03,0,0,.015,metal,g).rotation.x=Math.PI/2;cylinder(.035,.20,0,0,.11,metal,g).rotation.x=Math.PI/2;
 box(.24,.05,.05,0,.07,.14,charcoal,g,'Quarter-turn valve handle');cylinder(.04,.10,0,-.08,.18,metal,g);
 feature('Washer inlet angle valve','tap',vx,vz,.3,.3,vy,'Above the machine top, just behind its front face: reachable to shut off after every wash');}
lineTube([[mb[2]-.28,5.08,wz-.80],[mb[2]-.22,4.98,wz-.20],[mb[2]-.20,4.95,wz+.70],[wx+.70,4.70,wz+1.08]],.03,charcoal);
switchPanel('Washing machine RCD-protected switched socket (IP-rated box)',3.75+.075,5.45,wz-.80,Math.PI/2,2,true);
lineTube([[wx-.75,4.55,wz+1.06],[3.95,4.90,wz+.60],[3.86,5.30,wz-.70]],.016,charcoal);
lineTube([[wx-.45,4.10,wz+1.04],[wx-.55,4.45,wz+1.20],[wx-.80,3.40,wz+1.36],[wx-.85,2.85,wz+1.37]],.037,metal);
cylinder(.07,2.75,wx-.85,1.375,wz+1.37,metal);
feature('Washer drain standpipe behind platform','drain',wx-.85,wz+1.37,.14,.14,2.75,'Hose hooked into a standpipe with air gap behind the platform; trap position to be confirmed by plumber');
feature('Washing machine','appliance',wx,wz,2.03,2.05,4.9,'Architect niche position retained; appliance base 2 ft above floor, actual model and hose/drain limits pending');
collision('Washing machine',wx-1.02,wz-1.03,wx+1.02,wz+1.03,4.9,'appliance');ceilingLight('bath-master',wx,pz(572),10);

// Closed utility cupboard within the existing washing niche, clear of the side shaft.
// Lifted to 6 ft 7 in so the services and the machine top stay reachable; it now holds spare stock (step stool).
const utilityGroup=new T.Group();utilityGroup.position.y=6.55;building.add(utilityGroup);
const uc=cabinet('Utility overhead storage',wx,33.37,2.25,.80,2.0,Math.PI,greige,false,utilityGroup);
for(const o of [...uc.children])if(['Recessed plinth','Granite top'].includes(o.name))uc.remove(o);
box(2.25,.06,.80,0,2.0,0,greige,uc,'Utility cupboard closed top');
feature('Utility overhead storage','storage',wx,33.37,2.25,.80,8.55,'Proposed wall-mounted moisture-resistant cabinet raised above the services; site fixing check required');

// COMMON BATHROOM: preserve the narrow 4 ft 6 in enclosure and all fixture positions.
const cb=P.rooms.find(r=>r.id==='bath-common').bounds;bathroomWalls(...cb);
vanity('Common vanity',px(507),pz(354.5),-Math.PI/2);
toilet('Common WC',px(495),pz(396),-Math.PI/2);
// The shower fittings sit on the east wall directly below the W4/exhaust opening.
shower('Common shower',cb[2]-.25,pz(305),-Math.PI/2,4.2);
exhaust(px(516.8),8.30,pz(305),.62,-Math.PI/2);
ceilingLight('bath-common',px(480),pz(348),22);downlight('bath-common',px(482),pz(304));
switchPanel('Common bathroom external switch',px(440.9),3.7,pz(397),-Math.PI/2,2);

// D-040: preserve the east up-flight; west flight arrives from BELOW this floor.
// Plan footprint retained. No measured section exists: rise, waist and lower landing remain provisional.
const sx0=px(506.4),sx1=px(558.36),sx2=px(560.4),sx3=px(612.36),sz0=pz(498.24),sz1=pz(645),sz2=pz(700.92),td=(sz1-sz0)/11,rise=10/23;
function buildLobbyStairs(){
 const g=new T.Group();g.name='Lift lobby stairs — up and arriving from below';building.add(g);
 for(let i=0;i<11;i++){
  const y=(i+1)*rise,z=sz0+(i+.5)*td;
  // Existing east/up flight kept at its original setting-out and levels.
  box(sx3-sx2,y,td,(sx2+sx3)/2,y/2,z,bathStone,g,'Stair tread '+(i+1));box(sx3-sx2,.025,.09,(sx2+sx3)/2,y+.01,z-td/2+.045,charcoal,g,'Stair nosing');
 }
 // The top west tread meets lobby FFL exactly; successive treads descend away from lobby.
 const profile=new T.Shape();profile.moveTo(sz0,0);for(let i=0;i<11;i++){profile.lineTo(sz0+(i+1)*td,-i*rise);profile.lineTo(sz0+(i+1)*td,-(i+1)*rise);}profile.lineTo(sz1,-11*rise-.40);profile.lineTo(sz0,-.40);profile.closePath();
 const waist=new T.ExtrudeGeometry(profile,{depth:sx1-sx0,bevelEnabled:false});
 // Extruded coordinates (plan z, height, flight width) mapped with a proper rotation, not a reflection.
 waist.rotateY(-Math.PI/2);waist.translate(sx1,0,0);mesh(waist,bathStone,g,'Stair arriving from below — stepped flight and sloping soffit');
 for(let i=0;i<11;i++){const y=-i*rise,z=sz0+i*td;box(sx1-sx0,.025,.09,(sx0+sx1)/2,y+.01,z+.045,charcoal,g,'Stair arriving tread nosing '+(i+1));}
 // Separate above-floor and below-floor half-landings. Neither is a solid storey-height block.
 box(sx3-sx2,.40,sz2-sz1,(sx2+sx3)/2,12*rise-.20,(sz1+sz2)/2,bathStone,g,'Stair upper half-landing — provisional');
 box(sx1-sx0,.40,sz2-sz1,(sx0+sx1)/2,-11*rise-.20,(sz1+sz2)/2,bathStone,g,'Stair lower half-landing — provisional');
 function rail(points,name){const c=new T.CurvePath();for(let i=1;i<points.length;i++)c.add(new T.LineCurve3(new T.Vector3(...points[i-1]),new T.Vector3(...points[i])));mesh(new T.TubeGeometry(c,160,.055,8,false),oak,g,name);}
 const firstZ=sz0+td/2,lastZ=sz1-td/2;
 const upLine=x=>[[x,3.25+rise,sz0],[x,3.25+rise,firstZ],[x,3.25+11*rise,lastZ],[x,3.25+12*rise,sz1]];
 const downLine=x=>[[x,3.25,sz0],[x,3.25,firstZ],[x,3.25-10*rise,lastZ],[x,3.25-11*rise,sz1]];
 rail([...upLine(sx3-.12),[sx3-.12,3.25+12*rise,sz2-.3]],'Stair up-flight walnut handrail');
 rail([...downLine(sx0+.12),[sx0+.12,3.25-11*rise,sz2-.3]],'Stair arriving-flight walnut handrail');
 rail(upLine(sx2+.12),'Stair up-flight inner guard');rail(downLine(sx1-.12),'Stair arriving-flight inner guard');
 for(let i=0;i<11;i++)for(const [x,y] of [[sx3-.12,(i+1)*rise],[sx2+.12,(i+1)*rise],[sx0+.12,-i*rise],[sx1-.12,-i*rise]]){const p=cylinder(.025,3.25,x,y+1.625,sz0+(i+.5)*td,metal,g);p.name='Stair guard post';}
 return {group:g,layout:{sx0,sx1,sx2,sx3,sz0,sz1,sz2,td,rise,profile:'west arrives from below at lobby FFL; east up flight retained',section:'provisional; measured section and architect/structural verification required'}};
}
const lobbyStairs=buildLobbyStairs();
collision('Stair footprint',sx0,sz0,sx3,sz2,10,'stairs');
ceilingLight('lobby',px(567),pz(457),25);downlight('lobby',px(536),pz(454));
switchPanel('Lobby controls',px(610.5),3.7,pz(466),-Math.PI/2,3);
// R-011 (revised plan 14 Oct 2026): SHOE RACK against the lobby east wall, 1 ft deep x 3 ft long (outline measured from the PDF vectors:
// x 25.25-26.25 ft, z 22.12-25.12 ft; set to abut the lift-entry wall face at z 22.133 ft), starting at the lift-entry wall. Height (3 ft 3 in, kept below the lobby controls), open slatted
// shelves and the sample shoes are assumptions - the plan gives only the outline and the label.
{const rx=25.75,rz=23.633,rw=3.0,rd=1.0,rh=3.25,rk=new T.Group();rk.name='Lobby shoe rack';rk.position.set(rx,0,rz);rk.rotation.y=-Math.PI/2;building.add(rk);
 for(const k of [-1,1])box(.05,rh-.2,rd,k*(rw/2-.025),rh/2+.1,0,oak,rk,'Shoe rack side');
 box(rw-.1,rh-.2,.04,0,rh/2+.1,-rd/2+.02,oak,rk,'Shoe rack back');box(rw-.1,.2,rd-.06,0,.10,0,charcoal,rk,'Shoe rack plinth');
 box(rw+.04,.06,rd+.03,0,rh+.03,.012,oak,rk,'Shoe rack top');
 const shoeMats=[charcoal,greige,linen,sage];
 for(let i=0;i<4;i++){const yy=.30+i*.78;box(rw-.1,.04,rd-.06,0,yy,0,oak,rk,'Shoe rack shelf');
  for(let j=0;j<5;j++){const sxx=-rw/2+.35+j*.57;rb(.34,.2,.80,sxx,yy+.12,.02,shoeMats[(i+j)%4],rk,.07,'Sample shoe pair');}}
 collision('Lobby shoe rack',rx-rd/2,rz-rw/2,rx+rd/2,rz+rw/2,rh,'cabinet');furniture.push({name:'Lobby shoe rack',type:'cabinet',x:rx,z:rz,w:rd,d:rw,h:rh});
 feature('Lobby shoe rack','joinery',rx,rz,rd,rw,rh,'Architect plan (revised 14 Oct 2026): SHOE RACK 1 ft x 3 ft against the lobby east wall; height and shelf layout are assumptions');}
// Lift cabin and its controls are included; no second floor or new shaft is introduced.
box(4.96,7.40,.035,px(572.4),3.72,pz(338),metal,building,'Lift cabin rear wall');
box(.035,7.40,4.92,px(534),3.72,pz(377),metal,building,'Lift cabin side wall');
box(.035,7.40,4.92,px(610.7),3.72,pz(377),metal,building,'Lift cabin side wall');
box(4.95,.08,4.95,px(572.4),7.49,pz(377),ivory,building,'Lift cabin ceiling');
lineTube([[px(535),3.1,pz(353)],[px(535),3.1,pz(400)]],.035,metal);
box(.06,1.4,.45,px(609.8),3.8,pz(387),charcoal,building,'Lift internal button panel');
ceilingLight('lift',px(572),pz(377),9);

// FRONT OPEN AREA: the stippled boundary is retained in the same position.
const tl={room:'terrace',power:4,light:new T.PointLight('#ffe4bc',4,10)};tl.light.position.set(px(206),6,pz(929));scene.add(tl.light);roomLights.push(tl);
sconce(px(205.4),pz(929),Math.PI/2,6);

// Modest loose furniture in the front open area; no roof, platform or partition added.
chair(2.1,53.65,Math.PI,'Outdoor chair');chair(5.0,53.65,Math.PI,'Outdoor chair');
cylinder(.53,.10,3.55,1.65,53.65,porcelain);cylinder(.06,1.6,3.55,.81,53.65,charcoal);
collision('Outdoor side table',3.02,53.12,4.08,54.18,1.7,'table');
plant(7.0,54.2,1.9);
const viewpoints={
 overview:{name:'Whole floor',detail:'3 bedrooms · 10 ft ceiling · optional partition omitted'},
 living:{name:'Living',pos:[px(459),5.2,pz(653)],target:[px(323),3.2,pz(490)],detail:'Walnut · warm stone · terracotta · supportive sand seating'},
 'living-table':{name:'Living coffee table and four storage stools',pos:[11.25,4.55,33.8],target:[13.90,1.12,29.75],room:'living',fov:60,detail:'Rounded walnut-framed top · plus-shaped support · four muted olive storage stools tucked into the corner bays'},
 'living-reverse':{name:'Living reverse view',pos:[px(360),5.1,pz(463)],target:[18.0,3.8,tvPanelZ],room:'living',detail:'Full-height TV backing clears the window; low console extends to the window centreline'},
 'tv-wall':{name:'Living TV wall',pos:[10.8,4.8,31.0],target:[18.2,4.7,tvPanelZ],room:'living',fov:60,detail:'Ceiling-height backing shifted right of W5 · console extends beneath half the window'},
 'sofa-wall':{name:'Living sofa service plank',pos:[14.6,4.1,30.0],target:[7.0,1.9,30.0],room:'living',fov:58,detail:'Walnut plank extends beyond both sofa arms · integrated switches, 6A socket, USB-A and USB-C'},
 kitchen:{name:'Approved kitchen',pos:[px(429),5.15,pz(698)],target:[px(247),4.85,pz(827)],detail:'Sand and walnut kitchen · double sink · four-burner cooktop below the window · hidden RO and geyser'},
 'r019-living-face':{name:'Living counter and display canopy',pos:[10.3,6.7,29.5],target:[11.4,5.2,36.4],room:'living',fov:90,detail:'Walnut and warm ivory · canopy towards puja · 1067 ×600 mm top at900 mm · amber ceiling retained'},
 'r019-storage':{name:'Counter — kitchen storage',pos:[13.3,5.5,40.2],target:[8.2,5.3,35.7],room:'kitchen',fov:78,detail:'Full-height cupboard and three equal deep drawers · 500 mm nominal base ·100 mm partial chair tuck · move stools before opening'},
 'living-counter-storage-detail':{name:'Counter — deep drawers and cupboard',pos:[12.6,4.7,40.2],target:[9.1,2.25,36.4],room:'kitchen',fov:70,detail:'Full available box depth in all three equal drawers · use counter storage controls'},
 'living-counter-ceiling':{name:'Counter canopy and amber ceiling',pos:[11.3,5.2,38.7],target:[12.8,9.49,29.9],room:'living',fov:86,detail:'Kitchen and living perimeter at one level · rounded canopy edges · retained amber ring and centre fan'},
 'living-counter-detail':{name:'Counter — rounded free end',pos:[13.1,4.3,35.7],target:[10.5,2.5,35.7],room:'living',fov:70,detail:'60 mm plan corners and6 mm eased top edge · rounded ivory waterfall'},
 'kitchen-detail':{name:'Kitchen worktop',pos:[px(397),4.95,pz(783)],target:[px(247),4.8,pz(814)],room:'kitchen',detail:'No chimney · sink-width rack · direct RO tap · accessible fixed corner shelf'},
 master:{name:'Master bedroom',pos:[8.4,5.1,19.5],target:[3.3,3.0,11.6],detail:'Bed out of the door line · hinged corner wardrobe by the shaft · two sliding-door wardrobes and curved mirror dressing storage · no TV'},
 'master-reverse':{name:'Master wardrobe wall',pos:[3.2,5.0,18.9],target:[10.6,4.4,11.0],room:'master',fov:78,detail:'Curved dressing and stool by the shaft door · two sliding-door wardrobes with hinged lofts · use the master wardrobe controls'},
 'bedroom-2':{name:'Bedroom 2',pos:[px(415),5.15,pz(266)],target:[px(520),3.2,pz(120)],detail:'Mattress-height floating bedside · tall mirror · two-bay sliding wardrobe with paired upper shutters'},
 'bedroom-2-wardrobe':{name:'Bedroom 2 wardrobe',pos:[16.0,4.6,9.0],target:[25.0,4.6,7.2],room:'bedroom-2',fov:84,detail:'Two full-width lower sliding shutters; each upper bay has two hinged doors. Use the Bedroom 2 controls to open either bay'},
 'bedroom-2-wardrobe-detail':{name:'Bedroom 2 wardrobe detail',pos:[18.1,4.55,10.35],target:[24.6,4.75,6.5],room:'bedroom-2',fov:73,detail:'Closer view of the sliding shutters, upper hinges, split pull-outs and the full 229 mm clear right compartment'},
 'bedroom-2-wardrobe-upper':{name:'Bedroom 2 upper storage and ceiling',pos:[19.3,5.45,8.7],target:[24.6,8.65,6.4],room:'bedroom-2',fov:72,detail:'Four hinged upper shutters align over the two sliding bays; the wider east false-ceiling drop meets their top'},
 'bedroom-2-entry':{name:'Bedroom 2 from hall',pos:[13.78,4.85,22.75],target:[16.4,3.0,7.0],room:'bedroom-2',fov:58,detail:'Hall sightline after shifting the bed and both bedside units toward the almirah'},
 'bedroom-2-study':{name:'Bedroom 2 study unit',pos:[px(430),5.0,pz(150)],target:[18.69,4.4,12.1],room:'bedroom-2',fov:72,detail:'Study unit 5 ft x 1 ft 6 in replaces the TV unit · AC now on the south wall above it · 3 ft 9 in from the bed foot'},
 'bedroom-3':{name:'Bedroom 3',pos:[px(552),5.0,pz(939)],target:[px(473),3.0,pz(795)],detail:'Wall-end paired wardrobes · inner singles · stepped walnut shelves and folding table · central fan'},
 'bedroom-3-iron':{name:'Bedroom 3 folding table',pos:[17.2,5.0,52.6],target:[25.6,3.7,47.07],room:'bedroom-3',fov:70,detail:'Rounded marble-look folding top · tall walnut surround and stepped lit display shelves · 610 mm lofts above'},
 'bath-master':{name:'Master bathroom',pos:[px(281),5.1,pz(435)],target:[px(242),3.05,pz(516)],fov:82,detail:'Open shower, no glass returns · 745 mm route to WC and washer · towel bar and hooks on the east wall beyond the shower'},
 'bath-master-entry':{name:'Master bathroom — from the door',pos:[5.35,5.2,21.55],target:[2.3,3.3,27.6],fov:80,room:'bath-master',detail:'Vanity, open 3 ft × 4 ft shower with the linear drain along the back wall under the mixer, WC beyond · floor falls away from the walkway'},
 'bath-master-reverse':{name:'Master bathroom vanity',pos:[px(281),5.1,pz(548)],target:[px(221),4.5,pz(443)],fov:76,room:'bath-master',detail:'Floating white vanity · arched mirror kept within the vanity · 25 L vertical geyser high in the corner above the counter · open shower, no glass'},
 'bath-common':{name:'Common bathroom',pos:[px(456),5.1,pz(296)],target:[px(494),2.7,pz(389)],fov:82,closedDoors:['D5'],detail:'4 ft 6 in width preserved · door closed for the fixture view'},
 'bath-common-shower':{name:'Common bathroom — Set 4 shower and end wall',pos:[16.7,5.15,20.5],target:[19.1,4.1,13.8],fov:76,room:'bath-common',closedDoors:['D5'],detail:'Shower beneath W4/exhaust · deep blue on both short end walls · white/cyan long walls · pale blue floor · no glass'},
 washing:{name:'Washing niche — raised washer draft',pos:[px(272),5.1,pz(527)],target:[px(273),3.9,pz(593)],room:'bath-master',fov:75,detail:'Washer base 2 ft / 610 mm · inlet valve and RCD socket on opposite walls above the machine · drain behind · laundry baskets below · cupboard lifted to 6 ft 7 in'},
 store:{name:'Store',pos:[px(366),5.0,pz(697)],target:[px(276),3.7,pz(637)],fov:69,detail:'Five store shelves raised 2 ft (991–2600 mm) · open floor zone below · beside the living-to-kitchen transition'},
 lobby:{name:'Lift lobby / stairs',pos:[px(573),4.3,pz(497)],target:[px(573),3.65,pz(424.5)],fov:90,closedDoors:['D6'],detail:'5 ft × 5 ft lift · lobby door closed for the lift view'},
 stairs:{name:'Staircase',pos:[px(588),5.2,pz(477)],target:[px(551),6,pz(642)],fov:72,detail:'East flight up; west flight arrives from below at lobby FFL · 3 ft 3 in flights · section provisional'},
 terrace:{name:'Front open area',pos:[11.8,5.1,50.8],target:[3.8,2.0,53.8],detail:'Two backed chairs · warm outdoor tile · boundary height provisional'}
};
viewpoints['lobby-shoe-rack']={name:'Lobby shoe rack',pos:[20.9,4.6,23.2],target:[26.0,2.0,23.6],room:'lobby',fov:70,detail:'Shoe rack 1 ft x 3 ft against the east wall, starting at the lift-entry wall'};
viewpoints['rear-shaft-shelf']={name:'Rear shaft kota shelf',pos:[9.2,5.0,4.3],target:[1.6,2.2,2.5],room:'master',fov:72,detail:'Kota/granite shelf 1 ft 9 in x 4 ft 3 in along the shaft west wall · height assumed · shaft termination not supplied'};
viewpoints.pooja={name:'Pooja',pos:[poojaX,4.35,poojaZ-7.2],target:[poojaX,3.55,poojaZ],room:'living',fov:55,detail:'Operable pocket-fold doors · full-width fire-safe diya tray · washable liner · daily and bulk storage'};
viewpoints['window-wall']={name:'Kitchen window wall',pos:[10.8,5.3,43.5],target:[7.4,5.2,49.2],room:'kitchen',fov:72,detail:'Cooktop on the platform below W7 · tiled wall to the lofts · LED strip under the lofts over the wall only · exhaust over right pane'};
viewpoints['kitchen-fridge-storage']={name:'Kitchen fridge loft',pos:[6.25,6.1,40.9],target:[1.75,7.6,38.35],room:'kitchen',fov:61,detail:'Only the top loft above the fridge · shutters flush with the platform front'};
viewpoints['kitchen-lofts']={name:'Kitchen platform-depth lofts',pos:[9.6,5.3,41.4],target:[2.6,8.7,47.4],room:'kitchen',fov:74,detail:'All ceiling lofts 686 mm deep, flush with the platform front · blind corner behind the cookware loft · window wall has lofts only (D-051/D-052)'};
viewpoints['kitchen-matka']={name:'Kitchen granite partition and pot shelf',pos:[6.5,5.8,42.2],target:[1.55,4.5,40.05],room:'kitchen',fov:65,detail:'Round-edged granite end panel and granite pot shelf · compact terracotta pot below existing RO'};
viewpoints['ro-wall']={name:'Kitchen RO and sink wall',pos:[8.4,5.0,42.6],target:[1.5,5.0,42.7],room:'kitchen',fov:72,detail:'Rack and sink share one width · two sink cupboard doors · geyser below sink'};
viewpoints['corner-storage']={name:'Kitchen corner shelf',pos:[4.4,3.2,44.6],target:[3.65,1.65,48.1],room:'kitchen',fov:58,detail:'Open kitchen access doors to inspect the single fixed shelf in the blind corner'};
viewpoints['living-ceiling']={name:'Drawing room flowing ceiling',pos:[13.0,5.25,31.8],target:[13.0,9.62,29.5],room:'living',fov:76,detail:'White outer and centre fields match the kitchen level and finish · veined amber ring recessed behind white reveals · diffuse concealed rope wash · centre fan'};
viewpoints['master-ceiling']={name:'Master bedroom curved ceiling',pos:[8.6,5.2,16.2],target:[5.4,9.55,12.4],room:'master',fov:76,detail:'Softly curved white central panel over the moved bed, kept clear of the wardrobe fronts; warm cove and fan'};
viewpoints['master-corner-wardrobe']={name:'Master shaft-side corner wardrobe',pos:[7.0,5.0,8.2],target:[1.4,4.6,7.2],room:'master',fov:72,detail:'3 ft 8 in x 2 ft full-height wardrobe with outward-opening hinged doors and lofts, between the column and the bed table'};
viewpoints['master-mirror']={name:'Master curved mirror and storage',pos:[4.6,5.0,6.1],target:[11.1,4.85,7.25],room:'master',fov:82,detail:'Pull curved edge; straight right edge stays hinged by the lit tower · two drawers · wardrobe-aligned loft'};
viewpoints['master-mirror-open']={name:'Master mirror opening detail',pos:[5.4,5.0,9.8],target:[10.5,4.8,7.35],room:'master',fov:88,detail:'Use Open dressing mirror storage: straight edge remains attached; curved edge swings towards room'};
viewpoints['stairs-arriving']={name:'Stairs arriving at lift lobby',pos:[22.4,4.9,24.1],target:[22.6,-1.5,30.4],room:'stairs',fov:80,detail:'West flight arrives from below; east up-flight retained · vertical section provisional'};
viewpoints['master-door']={name:'Master bedroom from the room gate',pos:[12.6,5.2,18.5],target:[0.8,3.6,18.5],room:'master',fov:46,detail:'Straight in through D2: the door line meets the bathroom-side bedside; the bed sits just outside it, behind the wardrobe-end line (its side is still seen at an angle)'};
viewpoints['master-d1']={name:'Master shaft door D1',pos:[8.3,5.3,14.2],target:[10.2,4.4,5.8],room:'master',fov:78,detail:'Two-panel sliding door to the rear shaft; the curved dressing and stool sit beside it'};
viewpoints['bedroom-2-ceiling']={name:'Bedroom 2 curved ceiling',pos:[18.7,3.2,7.1],target:[18.4,9.65,6.1],room:'bedroom-2',fov:94,detail:'Connected reference panel with two curved recesses, warm coves and fan'};
viewpoints['bedroom-2-niche']={name:'Bedroom 2 bedside niche',pos:[20.9,4.7,1.45],target:[26.0,4.3,1.38],room:'bedroom-2',fov:72,detail:'About 600 mm open niche aligned with the floating bedside · four equal lit tiers · mirror stops below the corner upper door'};
viewpoints['bedroom-3-storage']={name:'Bedroom 3 wardrobes and bridge loft',pos:[17.2,5.6,52.8],target:[25.25,4.8,47.2],room:'bedroom-3',fov:88,detail:'Paired bays at the walls · inner single bays beside table · dusty blue wardrobes · walnut shelf/table unit'};
viewpoints['bedroom-3-mirror']={name:'Bedroom 3 door-mounted swivel mirror',pos:[20.0,5.0,48.2],target:[24.0,4.4,43.5],room:'bedroom-3',fov:62,detail:'Rounded mirror on north inner single wardrobe door · pull out and swivel 45° · stow before opening wardrobe'};
viewpoints['bedroom-3-ceiling']={name:'Bedroom 3 nested ceiling',pos:[21.0,5.2,48.0],target:[21.0,9.55,47.0],room:'bedroom-3',fov:76,detail:'Two rounded stepped PoP bands · warm cove lines · central fan · perimeter downlights'};
viewpoints['kitchen-ceiling']={name:'Kitchen linear ceiling',pos:[8.0,5.1,43.2],target:[8.0,9.5,44.2],room:'kitchen',fov:76,detail:'Visible ceiling begins at the platform-depth loft fronts · separated right-angle lights and downlights · central fan'};
for(const v of P.voids){const [a,b,c,d]=v.bounds;viewpoints[v.id]={name:v.name,pos:[(a+c)/2,14,(b+d)/2+.4],target:[(a+c)/2,1,(b+d)/2],fov:60,detail:'Ventilation void retained · light washable walls · vertical termination provisional'};}
const guide=root.querySelector('.view-detail'),roomName=root.querySelector('.view-name'),select=root.querySelector('select.room-select'),modeBtn=root.querySelector('[data-action="mode"]'),lightBtn=root.querySelector('[data-action="light"]'),doorBtn=root.querySelector('[data-action="doors"]'),hint=root.querySelector('.hint');
// Simplified walkthrough navigation (D-041). Camera IDs remain stable for saved links.
const walkthroughNav=[
 {id:'overview',name:'Whole floor',detail:'Choose a room to explore.',views:[['overview','Overview']]},
 {id:'living',name:'Living room',detail:'Seating, TV wall and storage table.',views:[['living','Room'],['tv-wall','TV wall'],['living-reverse','TV wall — wide'],['sofa-wall','Sofa'],['living-table','Coffee table'],['living-ceiling','Ceiling']]},
 {id:'kitchen',name:'Kitchen',detail:'Walnut cabinets, granite worktops and concealed utilities.',views:[['kitchen','Room'],['kitchen-detail','Worktop'],['window-wall','Window wall'],['ro-wall','Sink & RO'],['kitchen-matka','Pot shelf'],['kitchen-fridge-storage','Fridge loft'],['kitchen-lofts','Lofts'],['corner-storage','Corner storage'],['kitchen-ceiling','Ceiling']]},
 {id:'counter',name:'Counter',detail:'Counter seating and kitchen-facing storage.',views:[['r019-living-face','From living room'],['r019-storage','From kitchen'],['living-counter-storage-detail','Storage'],['living-counter-detail','Rounded end'],['living-counter-ceiling','Canopy & ceiling']]},
 {id:'pooja',name:'Puja',detail:'Folding cabinet doors and pull-out diya tray.',views:[['pooja','Cabinet']]},
 {id:'master',name:'Master bedroom',detail:'Sliding wardrobes, curved dressing unit and corner storage.',views:[['master','Room'],['master-reverse','Wardrobes'],['master-mirror','Dressing'],['master-mirror-open','Mirror opening'],['master-corner-wardrobe','Corner wardrobe'],['master-ceiling','Ceiling'],['master-door','Entrance'],['master-d1','Shaft door'],['rear-shaft-shelf','Shaft shelf']]},
 {id:'bedroom-2',name:'Bedroom 2',detail:'Sliding wardrobe, bedside niche and study.',views:[['bedroom-2','Room'],['bedroom-2-wardrobe','Wardrobe'],['bedroom-2-wardrobe-detail','Wardrobe detail'],['bedroom-2-wardrobe-upper','Lofts'],['bedroom-2-niche','Bedside niche'],['bedroom-2-study','Study'],['bedroom-2-ceiling','Ceiling'],['bedroom-2-entry','Entrance']]},
 {id:'bedroom-3',name:'Bedroom 3',detail:'Wardrobes, folding table and pull-out mirror.',views:[['bedroom-3','Room'],['bedroom-3-storage','Wardrobes'],['bedroom-3-iron','Folding table'],['bedroom-3-mirror','Mirror'],['bedroom-3-ceiling','Ceiling']]},
 {id:'bath-master',name:'Master bathroom',detail:'Open shower, vanity and washing niche.',views:[['bath-master','Room'],['bath-master-entry','Entrance'],['bath-master-reverse','Vanity'],['washing','Washing niche']]},
 {id:'bath-common',name:'Common bathroom',detail:'Set 4 Option 1, open shower, washbasin and WC.',views:[['bath-common-shower','Shower / tiles'],['bath-common','WC / vanity']]},
 {id:'store',name:'Store',detail:'Shelves beside the kitchen.',views:[['store','Room']]},
 {id:'lobby',name:'Lift lobby',detail:'Lift entrance and shoe storage.',views:[['lobby','Lift'],['lobby-shoe-rack','Shoe rack']]},
 {id:'stairs',name:'Stairs',detail:'Flights above and below the lift lobby.',views:[['stairs','Going up'],['stairs-arriving','Coming from below']]},
 {id:'terrace',name:'Terrace',detail:'Outdoor seating and open space.',views:[['terrace','Seating']]},
 {id:'shafts',name:'Service shafts',detail:'Open ventilation and service spaces.',views:P.voids.map((v,i)=>[v.id,'Shaft '+(i+1)])}
];
const viewSelect=root.querySelector('select.view-select'),controlsPanel=root.querySelector('#viewer-controls'),controlsToggle=root.querySelector('[data-ui="controls-toggle"]');
function addNavOption(target,value,label){const o=document.createElement('option');o.value=value;o.textContent=label;target.appendChild(o);}
for(const group of walkthroughNav)addNavOption(select,group.id,group.name);
function walkthroughGroup(id){return walkthroughNav.find(g=>g.views.some(v=>v[0]===id))||walkthroughNav.find(g=>g.id===(viewpoints[id]?.room||id))||walkthroughNav[0];}
function syncWalkthroughNavigation(id){
 const group=walkthroughGroup(id),view=group.views.find(v=>v[0]===id)||group.views[0];select.value=group.id;
 viewSelect.replaceChildren();for(const [key,label] of group.views)addNavOption(viewSelect,key,label);viewSelect.value=view[0];viewSelect.parentElement.hidden=group.views.length<2;
 roomName.textContent=group.name+(group.views.length>1&&view[1]!=='Room'?' · '+view[1]:'');
 guide.textContent=id==='master-mirror-open'?'Pull the curved edge; hinges stay beside the shelves.':id==='bedroom-2-ceiling'?'Reference ceiling with curved recesses and a centre fan.':group.detail;
 root.querySelectorAll('[data-control-room]').forEach(section=>section.hidden=!section.dataset.controlRoom.split(' ').includes(group.id));
}
function setControlsPanel(open,returnFocus=false){controlsPanel.hidden=!open;controlsToggle.setAttribute('aria-expanded',String(open));if(open)root.querySelector('[data-ui="controls-close"]').focus();else if(returnFocus)controlsToggle.focus();}
controlsToggle.addEventListener('click',()=>setControlsPanel(controlsPanel.hidden));
root.querySelector('[data-ui="controls-close"]').addEventListener('click',()=>setControlsPanel(false,true));
root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!controlsPanel.hidden){setControlsPanel(false,true);e.preventDefault();}});
viewSelect.addEventListener('change',()=>go(viewSelect.value));
// End simplified walkthrough navigation.
const labelEls={};
for(const r of P.rooms){if(['stairs','terrace','store','lift'].includes(r.id))continue;const e=document.createElement('button');e.type='button';e.className='room-label';e.textContent=r.name;e.setAttribute('aria-label','Enter '+r.name);e.addEventListener('click',()=>go(r.id));root.querySelector('.labels').appendChild(e);labelEls[r.id]=e;}
for(const v of P.voids){const e=document.createElement('span');e.className='room-label';e.textContent=v.name;e.style.pointerEvents='none';root.querySelector('.labels').appendChild(e);labelEls[v.id]=e;}
function roomCenter(r){if(!r.polygon)return[(r.bounds[0]+r.bounds[2])/2,(r.bounds[1]+r.bounds[3])/2];let x=0,z=0;r.polygon.forEach(p=>{x+=p[0];z+=p[1];});return[x/r.polygon.length,z/r.polygon.length];}
function stopTour(){if(tourTimer){clearInterval(tourTimer);tourTimer=null;}root.querySelector('[data-action="tour"]').textContent='Guided tour';}
function go(id,keepTour=false){if(!keepTour)stopTour();selected=id;const v=viewpoints[id];if(!v)return;
 const doorsOpen=doorBtn.textContent==='Close doors';doorPivots.forEach(p=>{p.open=doorsOpen&&!v.closedDoors?.includes(p.id);p.hinge.rotation.y=p.open?p.openAngle:0;if(p.slide)p.hinge.position.x=p.open?p.slide.openX:p.slide.closedX;});
 updateDoorBounds();
 mode=id==='overview'?'overview':'walk';syncWalkthroughNavigation(id);
 if(mode==='overview'){renderer.clippingPlanes=[new T.Plane(new T.Vector3(0,-1,0),3.8)];ceilings.visible=false;camera.fov=50;orbitTheta=.63;orbitPhi=.60;orbitRadius=70;orbitTarget.set(13.5,0,27);updateOrbit();}
 else{renderer.clippingPlanes=[];ceilings.visible=true;camera.fov=v.fov||62;camera.position.set(...v.pos);const d=new T.Vector3(...v.target).sub(camera.position).normalize();yaw=Math.atan2(-d.x,-d.z);pitch=Math.asin(d.y);updateLook();}
 tYaw=yaw;tPitch=pitch;tTheta=orbitTheta;tPhi=orbitPhi;tRadius=orbitRadius;vx=vz=0;
 camera.updateProjectionMatrix();modeBtn.textContent=mode==='overview'?'Walk inside':'Whole floor';hint.textContent=mode==='overview'?'Drag to rotate · Scroll to zoom':'Drag to look · Arrow keys to move';
 root.classList.toggle('inside',mode==='walk');updateLights();updateWindowLights();render();
}
function updateLights(){const rid=viewpoints[selected]?.room||selected;roomLights.forEach(({room,light,power,noShadow})=>{let adjacent=(rid==='living'&&['kitchen','store','lobby'].includes(room))||(rid==='kitchen'&&['living','store'].includes(room));light.intensity=power*(night?2.1:1)*(mode==='overview'||room===rid?1:adjacent?.45:.08);light.castShadow=!noShadow&&mode==='walk'&&room===rid&&room!=='terrace';if(light.castShadow){light.shadow.mapSize.set(2048,2048);light.shadow.bias=-.001;light.shadow.normalBias=.025;}});}
function updateLook(){camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);}
function updateOrbit(){camera.position.set(orbitTarget.x+orbitRadius*Math.sin(orbitTheta)*Math.sin(orbitPhi),orbitTarget.y+orbitRadius*Math.cos(orbitPhi),orbitTarget.z+orbitRadius*Math.cos(orbitTheta)*Math.sin(orbitPhi));camera.lookAt(orbitTarget);}
function updateDoorBounds(){building.updateMatrixWorld(true);doorPivots.forEach(p=>{const b=new T.Box3().setFromObject(p.hinge);p.solidBounds=[b.min.x,b.min.z,b.max.x,b.max.z];});}
function blocked(x,z){const r=.30;if(x<.78+r||x>26.25-r||z<.38+r||z>55.5-r)return true;
 for(const p of doorPivots){const [a,b,c,d]=p.solidBounds||p.bounds;if(x+r>a&&x-r<c&&z+r>b&&z-r<d)return true;}
 for(const c of colliders){if(c.type==='stairs')continue;if(c.h<.3)continue;if(x+r>c.x0&&x-r<c.x1&&z+r>c.z0&&z-r<c.z1)return true;}
 for(const v of P.voids){const [a,b,c,d]=v.bounds;if(x>a&&x<c&&z>b&&z<d)return true;}
 if(x>sx0&&x<sx3&&z>sz0&&z<sz2)return true;return false;
}
function move(dx,dz){const x=camera.position.x,z=camera.position.z;if(!blocked(x+dx,z))camera.position.x+=dx;if(!blocked(camera.position.x,z+dz))camera.position.z+=dz;}
let composer=null,gtao=null,aoOn=true;
function buildFX(){
 const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4});
 composer=new FX.EffectComposer(renderer,rt);composer.addPass(new FX.RenderPass(scene,camera));
 gtao=new FX.GTAOPass(scene,camera,4,4);gtao.updateGtaoMaterial({radius:1.15,distanceExponent:1.6,thickness:1.4,scale:1.35,samples:16,distanceFallOff:1,screenSpaceRadius:false});
 gtao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:6,radiusExponent:1,rings:2,samples:16});
 gtao.blendIntensity=.95;composer.addPass(gtao);composer.addPass(new FX.OutputPass());
}
buildFX();
const rc=new ResizeObserver(()=>{const b=canvas.getBoundingClientRect();renderer.setSize(b.width,b.height,false);composer.setSize(b.width,b.height);camera.aspect=b.width/b.height;camera.updateProjectionMatrix();render();});rc.observe(canvas);
canvas.addEventListener('pointerdown',e=>{stopTour();canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY};});
canvas.addEventListener('pointermove',e=>{if(!drag)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag={x:e.clientX,y:e.clientY};if(mode==='overview'){tTheta-=dx*.007;tPhi=Math.max(.16,Math.min(1.30,tPhi+dy*.005));}else{tYaw-=dx*.005;tPitch=Math.max(-1.3,Math.min(1.3,tPitch-dy*.005));}});
canvas.addEventListener('pointerup',()=>drag=null);canvas.addEventListener('pointercancel',()=>drag=null);
canvas.addEventListener('wheel',e=>{e.preventDefault();if(mode==='overview')tRadius=Math.max(22,Math.min(100,tRadius+e.deltaY*.025));else{move(-Math.sin(yaw)*e.deltaY*-.008,-Math.cos(yaw)*e.deltaY*-.008);dirty=true;}},{passive:false});
canvas.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','W','A','S','D'].includes(e.key)){e.preventDefault();stopTour();keys.add(e.key.toLowerCase());}});canvas.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));canvas.addEventListener('blur',()=>keys.clear());
// Native buttons keep touch and keyboard movement available without pointer-lock permission.
root.querySelectorAll('[data-move]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();keys.add(b.dataset.move);b.setPointerCapture(e.pointerId);});b.addEventListener('pointerup',()=>keys.delete(b.dataset.move));b.addEventListener('pointercancel',()=>keys.delete(b.dataset.move));});
select.addEventListener('change',()=>{const group=walkthroughNav.find(g=>g.id===select.value);if(group)go(group.views[0][0]);});modeBtn.addEventListener('click',()=>go(mode==='overview'?'living':'overview'));
function setNight(value){night=value;lightBtn.textContent=night?'Daylight':'Evening';hemi.intensity=night?.34:.16;applyEnv();updateWindowLights();sun.intensity=night?0:2.6;renderer.toneMappingExposure=night?1.32:.98;scene.background.set(night?'#132337':'#e4e5e1');windowGlass.color.set(night?'#182d47':'#dce5e1');windowGlass.opacity=night?.85:.18;updateLights();render();}
lightBtn.addEventListener('click',()=>setNight(!night));
const aoBtn=root.querySelector('[data-action="ao"]');
function setAO(on){aoOn=on;aoBtn.textContent=on?'Shadows: On':'Shadows: Off';aoBtn.setAttribute('aria-pressed',String(on));render();}
aoBtn.addEventListener('click',()=>setAO(!aoOn));
const rugBtn=root.querySelector('[data-action="rug"]');
function setLivingRugVisible(visible){livingRug.visible=visible;rugBtn.textContent=visible?'Hide rug':'Show rug';rugBtn.setAttribute('aria-pressed',String(visible));render();}
rugBtn.addEventListener('click',()=>setLivingRugVisible(!livingRug.visible));
let bedroom2SlideState='closed';
const bedroom2SlideTargets={left:-bedroom2Wardrobe.slideX,right:bedroom2Wardrobe.slideX},
 bedroom2UpperOpen={left:false,right:false,corner:false};
function updateBedroom2WardrobeButtons(){
 for(const state of ['left','right','closed'])root.querySelector('[data-b2-slide="'+state+'"]').setAttribute('aria-pressed',String(bedroom2SlideState===state));
 for(const side of ['left','right','corner']){
  const btn=root.querySelector('[data-b2-upper="'+side+'"]');
  btn.textContent=(bedroom2UpperOpen[side]?'Close':'Open')+(side==='corner'?' corner loft':' '+side+' loft');
  btn.setAttribute('aria-pressed',String(bedroom2UpperOpen[side]));
 }
}
function setBedroom2Sliding(state,instant=false,repaint=true){
 if(!['left','right','closed'].includes(state))throw new Error('Unknown Bedroom 2 sliding-door state');
 bedroom2SlideState=state;
 bedroom2SlideTargets.left=state==='left'?bedroom2Wardrobe.slideX:-bedroom2Wardrobe.slideX;
 bedroom2SlideTargets.right=state==='right'?-bedroom2Wardrobe.slideX:bedroom2Wardrobe.slideX;
 if(instant){for(const side of ['left','right']){
  bedroom2Wardrobe.slides[side].position.x=bedroom2SlideTargets[side];
  bedroom2Wardrobe.trays[side].position.z=state===side ? .48 : 0;
 }}
 updateBedroom2WardrobeButtons();if(repaint)render();
}
function setBedroom2UpperDoors(side,open,instant=false,repaint=true){
 if(!['left','right','corner'].includes(side))throw new Error('Unknown Bedroom 2 upper-door bay');
 bedroom2UpperOpen[side]=!!open;
 if(instant){
  if(side==='corner')bedroom2Wardrobe.nicheUpperHinge.rotation.y=open?-1.25:0;
  else for(const p of bedroom2Wardrobe.upperDoors.filter(p=>p.side===side))p.hinge.rotation.y=open?p.openAngle:0;
 }
 updateBedroom2WardrobeButtons();if(repaint)render();
}
root.querySelectorAll('[data-b2-slide]').forEach(btn=>btn.addEventListener('click',()=>{
 if(!selected.startsWith('bedroom-2'))go('bedroom-2-wardrobe');
 setBedroom2Sliding(btn.dataset.b2Slide);
}));
root.querySelectorAll('[data-b2-upper]').forEach(btn=>btn.addEventListener('click',()=>{
 if(!selected.startsWith('bedroom-2'))go('bedroom-2-wardrobe-upper');
 const side=btn.dataset.b2Upper;setBedroom2UpperDoors(side,!bedroom2UpperOpen[side]);
}));
updateBedroom2WardrobeButtons();
// Master wardrobe controls (28 Nov 2026): corner wardrobe doors, Wardrobes 2–3 sliding shutters and lofts.
const masterCornerOpen={lower:false,loft:false},masterUpperOpen={2:false,3:false};let masterSlideState='closed';
const masterSlideTargets={2:-masterWardrobe.slideX,3:masterWardrobe.slideX};
function updateMasterWardrobeButtons(){
 const q=sel=>root.querySelector(sel);
 for(const kind of ['lower','loft']){const b=q('[data-mw-corner="'+kind+'"]');if(b){b.textContent=(masterCornerOpen[kind]?'Close':'Open')+(kind==='lower'?' corner doors':' corner loft');b.setAttribute('aria-pressed',String(masterCornerOpen[kind]));}}
 for(const n of [2,3]){
  const f=q('[data-mw-slide="'+n+'"]'),u=q('[data-mw-upper="'+n+'"]');
  if(f){f.textContent=(masterSlideState===n?'Close':'Open')+' wardrobe '+(n===2?'1':'2');f.setAttribute('aria-pressed',String(masterSlideState===n));}
  if(u){u.textContent=(masterUpperOpen[n]?'Close':'Open')+' loft '+(n===2?'1':'2');u.setAttribute('aria-pressed',String(masterUpperOpen[n]));}
 }
}
function setMasterCornerDoors(kind,open,instant=false,repaint=true){
 if(!['lower','loft'].includes(kind))throw new Error('Unknown master corner wardrobe door set');
 masterCornerOpen[kind]=!!open;
 if(instant)for(const p of masterWardrobe.cornerDoors.filter(p=>p.kind===kind))p.hinge.rotation.y=open?p.openAngle:0;
 updateMasterWardrobeButtons();if(repaint)render();
}
function setMasterSliding(state,instant=false,repaint=true){
 if(state!=='closed')state=+state;
 if(!['closed',2,3].includes(state))throw new Error('Unknown master sliding-door state');
 masterSlideState=state;const x=masterWardrobe.slideX;
 masterSlideTargets[2]=state===2?x:-x;masterSlideTargets[3]=state===3?-x:x;
 if(instant)for(const n of [2,3])masterWardrobe.slides[n].position.x=masterSlideTargets[n];
 updateMasterWardrobeButtons();if(repaint)render();
}
function setMasterUpperDoors(n,open,instant=false,repaint=true){
 if(![2,3].includes(+n))throw new Error('Unknown master loft bay');
 masterUpperOpen[+n]=!!open;
 if(instant)for(const p of masterWardrobe.upperDoors.filter(p=>p.bay===+n))p.hinge.rotation.y=open?p.openAngle:0;
 updateMasterWardrobeButtons();if(repaint)render();
}
root.querySelectorAll('[data-mw-corner]').forEach(btn=>btn.addEventListener('click',()=>{if(!selected.startsWith('master'))go('master-corner-wardrobe');const k=btn.dataset.mwCorner;setMasterCornerDoors(k,!masterCornerOpen[k]);}));
root.querySelectorAll('[data-mw-slide]').forEach(btn=>btn.addEventListener('click',()=>{if(!selected.startsWith('master'))go('master-reverse');const n=+btn.dataset.mwSlide;setMasterSliding(masterSlideState===n?'closed':n);}));
root.querySelectorAll('[data-mw-upper]').forEach(btn=>btn.addEventListener('click',()=>{if(!selected.startsWith('master'))go('master-reverse');const n=+btn.dataset.mwUpper;setMasterUpperDoors(n,!masterUpperOpen[n]);}));
updateMasterWardrobeButtons();
// D-039 dressing controls: actual right-hand pivot, separate drawers and aligned loft.
const masterDressingState={mirror:false,drawers:false,loft:false};
function setMasterDressing(kind,open,repaint=true){
 if(!Object.hasOwn(masterDressingState,kind))throw Error('Unknown dressing control');masterDressingState[kind]=!!open;
 if(kind==='mirror')masterDressing.hinge.rotation.y=open?masterDressingLayout.openAngle:0;
 if(kind==='drawers')masterDressing.drawers.forEach(d=>d.position.z=open?d.userData.travel:0);
 if(kind==='loft')masterDressing.loftDoors.forEach(d=>d.rotation.y=open?d.userData.openAngle:0);
 masterDressing.group.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(masterDressing.hinge),c=masterDressing.mirrorCollider;
 Object.assign(c,{x0:bounds.min.x,z0:bounds.min.z,x1:bounds.max.x,z1:bounds.max.z,h:masterDressingState.mirror?masterDressingLayout.mirrorTop:0});
 for(const k of ['mirror','drawers','loft']){const b=root.querySelector('[data-master-dressing="'+k+'"]');if(b){b.textContent=(masterDressingState[k]?'Close':'Open')+' '+(k==='mirror'?'mirror':k);b.setAttribute('aria-pressed',String(masterDressingState[k]));}}
 if(repaint)render();
}
root.querySelectorAll('[data-master-dressing]').forEach(b=>b.addEventListener('click',()=>{if(!selected.startsWith('master-mirror'))go('master-mirror');const k=b.dataset.masterDressing;setMasterDressing(k,!masterDressingState[k]);}));

const twoWayBtn=root.querySelector('[data-action="twoway"]');
twoWayBtn.addEventListener('click',()=>{doorPivots.forEach(p=>{if(!p.twoWay)return;p.openAngle=-p.openAngle;if(p.open)p.hinge.rotation.y=p.openAngle;});updateDoorBounds();render();});
doorBtn.addEventListener('click',()=>{const open=doorBtn.textContent==='Close doors';doorPivots.forEach(p=>{p.hinge.rotation.y=open?0:p.openAngle;p.open=!open;if(p.slide)p.hinge.position.x=p.open?p.slide.openX:p.slide.closedX;});doorBtn.textContent=open?'Open doors':'Close doors';updateDoorBounds();render();});
root.querySelector('[data-action="tour"]').addEventListener('click',()=>{if(tourTimer){stopTour();return;}const route=['living','living-reverse','kitchen','kitchen-detail','master','master-reverse','bedroom-2','bedroom-3','bath-master','washing','bath-common','store','pooja','lobby','stairs','terrace'];let i=0;go(route[0],true);root.querySelector('[data-action="tour"]').textContent='Pause tour';tourTimer=setInterval(()=>{i++;if(i>=route.length){stopTour();return;}go(route[i],true);},6500);});
root.querySelector('[data-action="image"]').addEventListener('click',()=>{render();const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download='jaipur-home-'+selected+(night?'-evening':'')+'.png';a.click();});
root.querySelector('[data-action="full"]').addEventListener('click',()=>{if(document.fullscreenElement)document.exitFullscreen();else root.requestFullscreen?.();});
function setStorageInspection(open){storageOpen=open;kitchenDoorPivots.forEach(p=>p.hinge.rotation[p.axis]=open?p.openAngle:0);const btn=root.querySelector('[data-action="storage"]');btn.textContent=open?'Close cabinets':'Open cabinets';btn.setAttribute('aria-pressed',String(open));render();}
root.querySelector('[data-action="storage"]').addEventListener('click',()=>{if(!['kitchen','kitchen-detail','window-wall','ro-wall','corner-storage'].includes(selected))go('kitchen');setStorageInspection(!storageOpen);});
function setDiyaTrayOpen(open,ensureShrine=true){
 if(open&&ensureShrine&&!poojaOpen)setPoojaOpen(true);
 diyaTrayOpen=open;poojaTrayGroup.position.z=open?1.08:.08;
 const btn=root.querySelector('[data-action="pooja-tray"]');btn.textContent=open?'Retract tray':'Pull tray out';btn.setAttribute('aria-pressed',String(open));render();
}
let counterStorageOpen=false,counterStoolsParked=false;
function syncLivingCounterColliders(){
 livingCounter.group.updateMatrixWorld(true);
 for(const {object,collider} of livingCounter.movingColliders){const b=new T.Box3().setFromObject(object);Object.assign(collider,{x0:b.min.x,x1:b.max.x,z0:b.min.z,z1:b.max.z,h:b.max.y});}
}
function syncLivingCounterControls(){
 const open=root.querySelector('[data-action="counter-storage"]'),chairs=root.querySelector('[data-action="counter-stools"]');
 if(open){open.textContent=counterStorageOpen?'Close storage':'Open storage';open.setAttribute('aria-pressed',String(counterStorageOpen));}
 if(chairs){chairs.textContent=counterStoolsParked?'Tuck chairs':'Move chairs out';chairs.setAttribute('aria-pressed',String(counterStoolsParked));}
 const status=root.querySelector('[data-counter-status]');if(status)status.textContent='Storage: '+(counterStorageOpen?'Open':'Closed')+' · Chairs: '+(counterStoolsParked?'Moved out':'Partly tucked');
}
function setLivingCounterStools(parked,redraw=true){
 if(!parked&&counterStorageOpen)setLivingCounterStorage(false,false);
 counterStoolsParked=parked;for(const stool of livingCounter.stools)stool.position.z=parked?stool.userData.parkedZ:stool.userData.tuckedZ;
 syncLivingCounterColliders();syncLivingCounterControls();if(redraw)render();
}
function setLivingCounterStorage(open,redraw=true){
 if(open&&!counterStoolsParked)setLivingCounterStools(true,false);
 counterStorageOpen=open;livingCounter.door.rotation.y=open?livingCounter.door.userData.openAngle:0;
 for(const drawer of livingCounter.drawers)drawer.position.z=open?livingCounter.drawerTravel:0;
 syncLivingCounterColliders();syncLivingCounterControls();if(redraw)render();
}
root.querySelector('[data-action="counter-storage"]').addEventListener('click',()=>{go('living-counter-storage-detail');setLivingCounterStorage(!counterStorageOpen);});
root.querySelector('[data-action="counter-stools"]').addEventListener('click',()=>{go('r019-storage');setLivingCounterStools(!counterStoolsParked);});
syncLivingCounterColliders();syncLivingCounterControls();
let ironOpen=true;
let bedroom3LoftsOpen=false,bedroom3WardrobesOpen=false,bedroom3MirrorOpen=false;
function setBedroom3Mirror(open,repaint=true){
 if(open&&bedroom3WardrobesOpen)setBedroom3Wardrobes(false,false);
 bedroom3MirrorOpen=!!open;bedroom3Joinery.mirrorSlide.position.z=open?.58:.04;bedroom3Joinery.mirrorPivot.rotation.y=open?Math.PI/4:0;
 const button=root.querySelector('[data-action="bedroom3-mirror"]');if(button){button.textContent=open?'Stow mirror':'Use mirror';button.setAttribute('aria-pressed',String(!!open));}if(repaint)render();
}
function setBedroom3Wardrobes(open,repaint=true){
 if(open)setBedroom3Mirror(false,false);bedroom3WardrobesOpen=!!open;
 for(const door of bedroom3Joinery.lowerDoors){door.hinge.rotation.y=open?door.openAngle:0;door.hinge.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(door.hinge);Object.assign(door.collider,{x0:b.min.x,x1:b.max.x,z0:b.min.z,z1:b.max.z,h:open?b.max.y:0});}
 updateBedroom3DoorButtons();if(repaint)render();
}
function updateBedroom3DoorButtons(){
 for(const [kind,open] of [['wardrobes',bedroom3WardrobesOpen],['lofts',bedroom3LoftsOpen]]){
  const openButton=root.querySelector('[data-action="bedroom3-'+kind+'"]'),closeButton=root.querySelector('[data-action="bedroom3-'+kind+'-close"]');
  if(openButton){openButton.disabled=false;openButton.textContent=(open?'Close ':'Open ')+kind;openButton.setAttribute('aria-pressed',String(open));}if(closeButton)closeButton.disabled=!open;
 }
 const status=root.querySelector('[data-b3-door-status]');if(status)status.textContent='Wardrobes: '+(bedroom3WardrobesOpen?'Open':'Closed')+' · Lofts: '+(bedroom3LoftsOpen?'Open':'Closed');
}
root.querySelector('[data-action="bedroom3-wardrobes"]').addEventListener('click',()=>{go('bedroom-3-storage');setBedroom3Wardrobes(!bedroom3WardrobesOpen);});
root.querySelector('[data-action="bedroom3-wardrobes-close"]').addEventListener('click',()=>{go('bedroom-3-storage');setBedroom3Wardrobes(false);});
root.querySelector('[data-action="bedroom3-mirror"]').addEventListener('click',()=>{go('bedroom-3-mirror');setBedroom3Mirror(!bedroom3MirrorOpen);});
function setBedroom3Lofts(open,repaint=true){
 bedroom3LoftsOpen=!!open;for(const door of bedroom3Joinery.upperDoors)door.hinge.rotation.y=open?door.openAngle:0;
 updateBedroom3DoorButtons();if(repaint)render();
}
root.querySelector('[data-action="bedroom3-lofts"]').addEventListener('click',()=>{go('bedroom-3-storage');setBedroom3Lofts(!bedroom3LoftsOpen);});
root.querySelector('[data-action="bedroom3-lofts-close"]').addEventListener('click',()=>{go('bedroom-3-storage');setBedroom3Lofts(false);});
updateBedroom3DoorButtons();
function setIronTable(open){
 ironOpen=open;ironLeaf.rotation.z=open?0:-Math.PI/2;ironLegs.visible=open;ironCollider.x0=open?ironHingeX-ironDepth:bedroom3Layout.wallX-bedroom3Layout.table.frameDepth;ironCollider.h=open?ironTop:bedroom3Layout.table.frameTop;
 const btn=root.querySelector('[data-action="iron-table"]');btn.textContent=open?'Fold table':'Lower table';btn.setAttribute('aria-pressed',String(open));render();
}
function setPoojaOpen(open){
 if(!open&&diyaTrayOpen)setDiyaTrayOpen(false,false);
 poojaOpen=open;poojaDoorPivots.forEach(p=>{p.leaf.position.copy(open?p.openPosition:p.closedPosition);p.leaf.rotation.y=open?p.openRotation:p.closedRotation;});
 const btn=root.querySelector('[data-action="pooja-doors"]');btn.textContent=open?'Close cabinet':'Open cabinet';btn.setAttribute('aria-pressed',String(open));render();
}
root.querySelector('[data-action="iron-table"]').addEventListener('click',()=>{if(selected!=='bedroom-3-iron')go('bedroom-3-iron');setIronTable(!ironOpen);});
root.querySelector('[data-action="pooja-doors"]').addEventListener('click',()=>{if(selected!=='pooja')go('pooja');setPoojaOpen(!poojaOpen);});
root.querySelector('[data-action="pooja-tray"]').addEventListener('click',()=>{if(selected!=='pooja')go('pooja');setDiyaTrayOpen(!diyaTrayOpen);});
function render(){renderer.shadowMap.needsUpdate=true;draw();}
function draw(){if(aoOn&&composer)composer.render();else renderer.render(scene,camera);const b=canvas.getBoundingClientRect();for(const r of [...P.rooms,...P.voids]){const e=labelEls[r.id];if(!e)continue;e.hidden=mode!=='overview';if(e.hidden)continue;const [x,z]=roomCenter(r),v=new T.Vector3(x,.16,z).project(camera);e.style.left=(v.x*.5+.5)*b.width+'px';e.style.top=(-v.y*.5+.5)*b.height+'px';e.hidden=v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1;}}
function animate(t){const dt=Math.min((t-lastTime)/1000,.05)||.016;lastTime=t;
 // R-017: look, orbit and walking speed ease toward their targets, so motion stays smooth between input events.
 const kL=1-Math.exp(-dt*16),kV=1-Math.exp(-dt*9),ease=(a,b)=>Math.abs(b-a)>1e-4;
 if(mode==='walk'){
  if(ease(yaw,tYaw)||ease(pitch,tPitch)){yaw+=(tYaw-yaw)*kL;pitch+=(tPitch-pitch)*kL;updateLook();dirty=true;}
  let f=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0),r=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),n=Math.hypot(f,r)||1,speed=3.5;
  vx+=((-Math.sin(yaw)*f+Math.cos(yaw)*r)/n*speed-vx)*kV;vz+=((-Math.cos(yaw)*f-Math.sin(yaw)*r)/n*speed-vz)*kV;
  if(Math.hypot(vx,vz)>.02){move(vx*dt,vz*dt);dirty=true;}else vx=vz=0;
 }else if(ease(orbitTheta,tTheta)||ease(orbitPhi,tPhi)||ease(orbitRadius,tRadius)){orbitTheta+=(tTheta-orbitTheta)*kL;orbitPhi+=(tPhi-orbitPhi)*kL;orbitRadius+=(tRadius-orbitRadius)*kL;updateOrbit();dirty=true;}
 const kDoor=1-Math.exp(-dt*8);
 for(const side of ['left','right']){
  const leaf=bedroom2Wardrobe.slides[side],target=bedroom2SlideTargets[side],tray=bedroom2Wardrobe.trays[side];
  if(Math.abs(leaf.position.x-target)>.002){leaf.position.x+=(target-leaf.position.x)*kDoor;dirty=true;renderer.shadowMap.needsUpdate=true;}
  const trayTarget=bedroom2SlideState===side&&Math.abs(leaf.position.x-target)<.08 ? .48 : 0;
  if(Math.abs(tray.position.z-trayTarget)>.002){tray.position.z+=(trayTarget-tray.position.z)*kDoor;dirty=true;renderer.shadowMap.needsUpdate=true;}
 }
 for(const p of bedroom2Wardrobe.upperDoors){const target=bedroom2UpperOpen[p.side]?p.openAngle:0;
  if(Math.abs(p.hinge.rotation.y-target)>.002){p.hinge.rotation.y+=(target-p.hinge.rotation.y)*kDoor;dirty=true;renderer.shadowMap.needsUpdate=true;}}
 for(const p of masterWardrobe.cornerDoors){const t=masterCornerOpen[p.kind]?p.openAngle:0;
  if(Math.abs(p.hinge.rotation.y-t)>.002){p.hinge.rotation.y+=(t-p.hinge.rotation.y)*kDoor;dirty=true;renderer.shadowMap.needsUpdate=true;}}
 for(const n of [2,3]){const leaf=masterWardrobe.slides[n],t=masterSlideTargets[n];
  if(Math.abs(leaf.position.x-t)>.002){leaf.position.x+=(t-leaf.position.x)*kDoor;dirty=true;renderer.shadowMap.needsUpdate=true;}}
 for(const p of masterWardrobe.upperDoors){const t=masterUpperOpen[p.bay]?p.openAngle:0;
  if(Math.abs(p.hinge.rotation.y-t)>.002){p.hinge.rotation.y+=(t-p.hinge.rotation.y)*kDoor;dirty=true;renderer.shadowMap.needsUpdate=true;}}
 const cornerTarget=bedroom2UpperOpen.corner?-1.25:0;
 if(Math.abs(bedroom2Wardrobe.nicheUpperHinge.rotation.y-cornerTarget)>.002){bedroom2Wardrobe.nicheUpperHinge.rotation.y+=(cornerTarget-bedroom2Wardrobe.nicheUpperHinge.rotation.y)*kDoor;dirty=true;renderer.shadowMap.needsUpdate=true;}
 if(dirty){dirty=false;draw();}
 requestAnimationFrame(animate);}
window.JAIPUR={scene,building,renderer,camera,go,viewpoints,fixtures,furniture,colliders,P,ceilings,doorPivots,kitchenStorage,kitchenFronts,kitchenDoorPivots,poojaDoorPivots,poojaTrayGroup,kitchenQA,r019Ledge,kitchenPartitionPot,kitchenPartitionPotLayout,livingCounter,livingCounterLayout,setLivingCounterStorage,setLivingCounterStools,bedroom3Joinery,bedroom3Layout,setBedroom3Lofts,setBedroom3Wardrobes,setBedroom3Mirror,bedroom2Wardrobe,setBedroom2Sliding,setBedroom2UpperDoors,bedroom2Ceiling,bedroom2CeilingFixtures,bedroom2CeilingLayout,masterWardrobe,masterDressing,masterDressingLayout,masterDressingState,setMasterDressing,lobbyStairs,setMasterCornerDoors,setMasterSliding,setMasterUpperDoors,setStorageInspection,setPoojaOpen,setDiyaTrayOpen,setNight,setIronTable,setAO,setLivingRugVisible,
 render,draw,width:27,ceiling:10,
 capture(id,w=1920,h=1280){go(id);renderer.setPixelRatio(1);renderer.setSize(w,h,false);composer.setPixelRatio(1);composer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();render();return canvas.toDataURL('image/png');},
 overhead(){go('overview');renderer.clippingPlanes=[new T.Plane(new T.Vector3(0,-1,0),3.8)];camera.position.set(13.5,85,27);camera.up.set(0,0,-1);camera.lookAt(13.5,0,27);camera.fov=39;camera.updateProjectionMatrix();render();return canvas.toDataURL('image/png');},
 resetUp(){camera.up.set(0,1,0);go('overview');},
 async glb(){
  const e=new window.JAIPUR_GLTFExporter(),saved=ceilings.visible,poojaWasOpen=poojaOpen,trayWasOpen=diyaTrayOpen;
  const b2SlideWas=bedroom2SlideState,b2UpperWas={...bedroom2UpperOpen},mCornerWas={...masterCornerOpen},mSlideWas=masterSlideState,mUpperWas={...masterUpperOpen},b3WasOpen=bedroom3LoftsOpen,b3LowerWas=bedroom3WardrobesOpen,b3MirrorWas=bedroom3MirrorOpen;
  const dressingWas={...masterDressingState};for(const k of ['mirror','drawers','loft'])setMasterDressing(k,false,false);
  ceilings.visible=true;
  const angles=kitchenDoorPivots.map(p=>p.hinge.rotation[p.axis]);
  kitchenDoorPivots.forEach(p=>p.hinge.rotation[p.axis]=0);
  const counterWas=counterStorageOpen,stoolsWere=counterStoolsParked;setLivingCounterStorage(false,false);setLivingCounterStools(false,false);
  const ironWas=ironOpen;setIronTable(true);setPoojaOpen(false);
  setBedroom2Sliding('closed',true,false);
  for(const side of ['left','right','corner'])setBedroom2UpperDoors(side,false,true,false);
  for(const k of ['lower','loft'])setMasterCornerDoors(k,false,true,false);setMasterSliding('closed',true,false);for(const n of [2,3])setMasterUpperDoors(n,false,true,false);
  setBedroom3Lofts(false,false);setBedroom3Wardrobes(false,false);setBedroom3Mirror(false,false);
  const exportRoot=building.clone(true);
  for(const k of ['mirror','drawers','loft'])setMasterDressing(k,dressingWas[k],false);
  setLivingCounterStools(stoolsWere,false);setLivingCounterStorage(counterWas,false);
  setBedroom3Lofts(b3WasOpen,false);setBedroom3Wardrobes(b3LowerWas,false);setBedroom3Mirror(b3MirrorWas,false);
  for(const k of ['lower','loft'])setMasterCornerDoors(k,mCornerWas[k],true,false);setMasterSliding(mSlideWas,true,false);for(const n of [2,3])setMasterUpperDoors(n,mUpperWas[n],true,false);
  setBedroom2Sliding(b2SlideWas,true,false);
  for(const side of ['left','right','corner'])setBedroom2UpperDoors(side,b2UpperWas[side],true,false);
  setIronTable(ironWas);kitchenDoorPivots.forEach((p,i)=>p.hinge.rotation[p.axis]=angles[i]);
  setPoojaOpen(poojaWasOpen);setDiyaTrayOpen(trayWasOpen);
  // The concealed drawing-room rope wash lives on the scene, not the building: carry it into the static GLB.
  scene.children.filter(o=>o.isPointLight&&o.name==='Drawing room concealed rope-light wash').forEach(l=>{const c=l.clone();c.intensity=1.6;exportRoot.add(c);});
  exportRoot.scale.setScalar(ft);exportRoot.name='Suresh Ji first floor — metres';
  exportRoot.userData={source:P.source,ceiling_m:10*ft,optional_partition:'omitted',ventilation_shafts:'three confirmed',kitchen:'Approved 14 September, revised D-051 (9 Dec 2026): freestanding four-burner cooktop on the platform below W7, no chimney, double bowl sink, equal-width drying rack, hidden RO cutout, sink geyser, fixed corner shelf, granite end partition (rounded edges) and granite matka shelf, fridge top loft only; D-052: RO-wall corner cupboard runs flat to the window wall, all visible kitchen wall tiled except the Bedroom 3 wall, loft-underside LED over window-wall wall sections',pooja:'Operable four-leaf pocket-fold cabinet with full-width fire-safe pull-out diya tray',r019:'D-044: shortened to1066.8mm with one stool and centred pendant; D-038: canopy curve starts at outer top shelf edge; matched kitchen/living ceiling level and rounded exposed counter/shelf/canopy edges;1066.8x600x900mm walnut/ivory counter;500mm nominal full-depth base with three equal large drawers and full-height cupboard;100mm kitchen setback; rounded free tip; west shelf/canopy towards puja; widened white ceiling band retains amber ring; site supports/hardware/services pending',living_counter_layout:livingCounterLayout,kitchen_partition_pot_layout:kitchenPartitionPotLayout,fridge_upper_layout:{wallZ:fridgeBayWallZ,partitionFaceZ:fridgeBayPartitionZ,loftEndZ:fridgeLoftEndZ,upperUnit:'removed (D-051)',loftDepthFt:K.depth,loftCarcassDepthFt:fridgeLoftCarcassDepth},bedroom_2:'Two broad lower sliding shutters; paired hinged upper shutters per bay; 229 mm outer right compartment; export closed',master:'D-039: curved mirror dressing storage by shaft, straight right hinge/pull curved edge, continuous fixed lower arc, floating two drawers, lit tower and wardrobe-aligned loft; existing wardrobes/bed retained; export closed',master_dressing_layout:masterDressingLayout,stairs:lobbyStairs.layout,bedroom_3:'29 Nov 2026 D-034: dusty blue wall-end paired wardrobes and inner single bays; matching loft hands; mirror on north inner single door; complete walnut shelf/table composition with marble-look1220x533mm top; retained610mm loft; central fan and perimeter downlights only; stair rail contained; export joinery closed and mirror stowed',provisional:P.provisional};
  exportRoot.userData.common_bathroom='Client-selected Set 4 Option 1 (13 Dec 2026): full deep-blue shower end wall, white/cyan-veined other walls and cistern, pale blue floor, silver fittings, open shower. Tile swatches are visual approximations; wet grip, falls and waterproofing remain RFI-004.';
  const out=await e.parseAsync(exportRoot,{binary:true,onlyVisible:false,maxTextureSize:512});
  ceilings.visible=saved;render();return Array.from(new Uint8Array(out));
 }
};
root.querySelector('[data-action="model"]').addEventListener('click',async()=>{const button=root.querySelector('[data-action="model"]');button.disabled=true;try{const bytes=await window.JAIPUR.glb();const url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'model/gltf-binary'}));const a=document.createElement('a');a.href=url;a.download='jaipur-home-main.glb';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}finally{button.disabled=false;}});
root.dataset.kitchenQa=JSON.stringify(kitchenQA());
function enterHash(){const id=decodeURIComponent(location.hash.slice(1));go(viewpoints[id]?id:'overview');}
window.addEventListener('hashchange',enterHash);setNight(true);enterHash();requestAnimationFrame(animate);Promise.all([RZB.ready,floorTileReady,commonSet4Ready]).then(()=>{render();window.JAIPUR_READY=true;});
})();
