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
box(27,.32,55.75,13.5,-.21,27.88,trim,building,'Floor slab envelope');
// The 10 ft plane remains the assumed slab soffit. These are provisional finished levels below it,
// pending a measured section, beam/duct survey and actual fitting depths. No slab geometry is altered.
const ceilingLevels={master:9.78,'bedroom-2':9.78,'bedroom-3':9.78,living:9.78,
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
for(const r of P.rooms){if(r.id==='stairs')continue;polyPlane(r.polygon,.008,r.id==='bath-master'?masterBathFloor:r.finish==='bath'?bathStone:r.finish==='outdoor'?bathStone:stone,building,r.name+' flooring');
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
 ceilingSurface(room+' rounded PoP band',outer,inner,y,falseCeilingPaint);
 ceilingEdge(room+' concealed warm band edge',inner,y+.025,ceilingWarm,.065);
}
// Drawing room: white perimeter and centre share the kitchen finish at 9.78 ft.
// The onyx sits 0.14 ft higher, behind a real reveal; hidden rope light washes the stone.
const livingOuter=roundedCeilingPoints(7.75,23.1,18.20,36.2,1.15);
const livingInner=[];
for(let i=0;i<100;i++){
 const a=i*Math.PI*2/100,w=1+.12*Math.sin(3*a+.5)+.075*Math.sin(5*a-1.2);
 livingInner.push([13+3.75*w*Math.cos(a),29.65+5.15*w*Math.sin(a)]);
}
ceilingSurface('Living false ceiling',P.rooms.find(r=>r.id==='living').polygon,livingOuter,9.78,livingCeilingPaint);
ceilingSurface('Drawing room recessed veined amber onyx ring',livingOuter,livingInner,9.92,ceilingAmber);
ceilingSurface('Drawing room level white centre field',livingInner,null,9.78,livingCeilingPaint);
ceilingReveal('Drawing room outer shadow reveal',livingOuter,9.78,9.92,livingCeilingPaint);
ceilingReveal('Drawing room inner shadow reveal',livingInner,9.78,9.92,livingCeilingPaint);
for(const [x,z] of [[13,24.65],[9.6,29.65],[16.5,29.65],[13,34.65]]){
 const ropeWash=new T.PointLight('#ffd7a2',1.6,4.5,2);ropeWash.position.set(x,9.84,z);ropeWash.name='Drawing room concealed rope-light wash';
 scene.add(ropeWash);roomLights.push({room:'living',light:ropeWash,power:1.6,noShadow:true});
}

// Master bedroom: one organic, softly curved central field with a continuous warm edge.
// 28 Nov 2026: centred over the moved bed (re-centred again after the second bed move) and narrowed so its east edge (x ≈ 9.09 ft) stays about
// 200 mm short of the new wardrobe fronts (x 9.7525 ft) instead of running over them.
const masterCloud=[];
for(let i=0;i<96;i++){
 const a=i*Math.PI*2/96,w=1+.075*Math.sin(4*a+.4)+.045*Math.cos(7*a);
 masterCloud.push([5.40+3.40*w*Math.cos(a),13.70+5.30*w*Math.sin(a)]);
}
ceilingSurface('Master softly curved PoP centre',masterCloud,null,9.62,falseCeilingPaint);
ceilingEdge('Master curved warm cove',masterCloud,9.66,ceilingWarm,.075);

// Bedroom 2: retain the approved east band over the wardrobe and its 250 mm projection.
ceilingRing('bedroom-2',12.1275,.375,26.25,12.63,.82,.20,coveGlow,26.25-(24.1425-.82));
const waveField=roundedCeilingPoints(13.15,1.25,23.18,11.65,.24);
ceilingEdge('Bedroom 2 rectangular recessed warm cove',waveField,9.69,ceilingWarm,.065);
for(let rib=0;rib<11;rib++){
 const vertices=[],indices=[];
 for(let j=0;j<=32;j++){
  const z=1.55+j*9.65/32,x=13.7+rib*.87+.25*Math.sin((z-1.55)*.78+rib*.35);
  vertices.push(x,9.735,z,x+.105,9.58+.055*Math.sin((z-1.55)*.82+rib*.42),z);
  if(j<32){const k=j*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();
 const finish=falseCeilingPaint.clone();finish.side=T.DoubleSide;
 mesh(geometry,finish,ceilings,'Bedroom 2 flowing PoP rib '+(rib+1));
}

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
function bedside(x,z,rotation=0,finish=oak){return cabinet('Bedside drawer',x,z,1.6,1.3,1.6,rotation,finish,true);}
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
function curtain(name,x,z,w,h,rotation=0,y=0){
 const g=new T.Group();g.name=name;g.position.set(x,y,z);g.rotation.y=rotation;building.add(g);
 cylinder(.035,w+.3,0,h+.12,0,charcoal,g).rotation.z=Math.PI/2;
 const cloth=mat(name+' cotton','#e1dccf',1,0,{...pbr(TX.linen,.9),side:T.DoubleSide,physical:true,sheen:.9,sheenRoughness:.55,sheenColor:new T.Color('#f6eee0')});
 for(const sx of [-1,1]){let cw=w*.22,seg=18;const gg=new T.PlaneGeometry(cw,h,seg,1),p=gg.attributes.position;uvScale(gg,cw*1.6,h);for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)/cw*6*Math.PI)*.075);gg.computeVertexNormals();const o=mesh(gg,cloth,g,'Washable curtain panel');o.position.set(sx*(w/2-cw/2),h/2,0);}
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
function downlight(room,x,z){const h=ceilingLevels[room]||9.95;cylinder(.17,.045,x,h-.025,z,trim);cylinder(.13,.018,x,h-.056,z,warmLight);feature(room+' downlight','light',x,z,.34,.34,h-.04);}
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
bedside(px(221.0),pz(174.4)+masterShift,Math.PI/2);bedside(px(221),pz(294.6)+masterShift,Math.PI/2);
// R-006: LOCKER HIDDEN in the NW bedside (plan note). Concealed steel locker behind the drawer bank, no visible front.
{const lk=new T.Group();lk.name='Master hidden locker (concealed inside NW bedside)';lk.position.set(px(221.0),0,pz(174.4)+masterShift);lk.rotation.y=Math.PI/2;building.add(lk);
 box(1.2,.62,.55,0,.60,-.30,metal,lk,'Concealed steel locker body');box(1.24,.04,.59,0,.93,-.30,granite,lk,'Locker granite lid');
 feature('Master hidden locker','storage',px(221.0),pz(174.4)+masterShift,1.2,.55,.95,'Architect plan: LOCKER HIDDEN, concealed in the north bedside (moved with the bed, 28 Nov 2026); internal size and lock type to be confirmed');}
curtain('Master rear curtains',px(310),pz(159),6.5,9.1,0,.35);
art(px(207),4.9,pz(235)+masterShift,2.6,3,Math.PI/2);
sconce(px(207),pz(175)+masterShift,Math.PI/2);sconce(px(207),pz(294)+masterShift,Math.PI/2);
for(const zz of [174.4,294.6])switchPanel('Master bedside charging',px(206.2),2.05,pz(zz)+masterShift,Math.PI/2,2,true);
ac('Master AC',px(333),pz(397.4),Math.PI);
// Downlights: one over the dresser, one by the bathroom gate, two washing the wardrobe fronts (about 300 mm off them).
{const x=7.55,z=13.75,h=9.62;cylinder(.40,.06,x,h-.03,z,trim);cylinder(.32,.02,x,h-.065,z,warmLight);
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
bedside(px(b2LeftTablePdfX),pz(102),0);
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
 // Client 28 Nov 2026 (later): the two wardrobes slide north to the column face by the rear shaft (z 5.3775-12.9625 ft);
 // the mirror and stool move to the south end beside the room door D2. The wardrobe's north 267 mm sits in front of the
 // east half of the shaft door D1 (114 mm off the wall face); D1 opens on its west half (as modelled), so its ~490 mm
 // clear opening is unaffected, but the east glazed panel becomes a fixed/parked panel behind the wardrobe end (RFI-017).
 main.position.set(wallX-D/2,0,Z0+W/2);main.rotation.y=-Math.PI/2;building.add(main);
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
 collision('Master wardrobes 2–3',wallX-2,Z0,wallX,Z0+W,H,'cabinet');
 furniture.push({name:'Master wardrobes 2–3',type:'cabinet',x:wallX-1,z:Z0+W/2,w:2,d:W,h:H});
 feature('Master wardrobes 2–3 — sliding','joinery',wallX-1,Z0+W/2,2,W,H,'Client 28 Nov 2026: two broad sliding lower shutters (about 1,174 x 2,304 mm, 35 mm overlap) on a two-track system replace the bi-folds; nothing swings towards the bed, so the full ~670 mm bed-foot passage stays clear with a bay open; one bay open at a time. Paired hinged loft doors; 2 ft (610 mm) overall with hanging rail and shelf column. Use a rated top-hung or bottom-rolling heavy-duty sliding system with anti-jump stops and soft-close for 2.3 m leaves (RFI-017)');
 return {corner,cornerDoors,main,slides,slideX,upperDoors,bay,W,D,H,loftY,Z0,Z1};
}
const masterWardrobe=buildMasterWardrobe();
// MASTER ENTRY CONTROLS (client, 28 Nov 2026): not on the wardrobe end panel. The wardrobe runs to the D2 latch jamb, so the
// 4-module plate goes on the south wall just beyond the open D2 leaf. D2 hinges at the south corner and its leaf (about
// 1,020 mm) folds back along the south wall to x ≈ 8.59 ft; plate centre x 8.0 ft (about 1,145 mm from the room's
// south-east corner, roughly 75 mm clear of the open leaf), 3.7 ft (1,128 mm) high, under the AC.
switchPanel('Master entry controls — south wall beyond the open D2 leaf',8.0,3.7,20.2575-.02,Math.PI,4);
feature('Master entry controls location','electrical',8.0,20.2575-.03,.68,.1,3.9,'Client 28 Nov 2026: 4-module plate on the south wall just past the open room door (about 1,145 mm from the corner to plate centre); hidden while the door is only part open. Fit a door stopper so the leaf cannot hit the plate; confirm leaf width and conduit route on site (RFI-017)');

// MASTER FULL-LENGTH MIRROR AND STOOL (rev 4, 28 Nov 2026; moved later the same day at the client's request): on the east
// wall at the south end, between the sliding-door wardrobes (end at z 12.9625 ft) and the room door D2 (jamb z 16.755 ft).
// Mirror 2 ft x 6 ft (610 x 1,830 mm) from 1 ft (305 mm) above the floor, centred z 15.35 ft (frame about 108 mm off the
// D2 opening); the stool sits north of it, between the mirror and the wardrobe end, clear of the mirror's lower half.
wallMirror('Master full-length mirror',11.7525-.03,1.0,15.35,2.0,6.0,-Math.PI/2,'Client 28 Nov 2026: full-length mirror on the east wall beside the room door D2; 610 x 1,830 mm indicative, safety-backed glass fixed to the wall');
{const st=new T.Group();st.name='Master mirror stool';st.position.set(10.95,0,13.75);building.add(st);
 cylinder(.50,.12,0,1.40,0,linen,st,.50);cylinder(.48,1.28,0,.70,0,oak,st,.42);
 collision('Master mirror stool',10.45,13.25,11.45,14.25,1.46,'stool');
 feature('Master mirror stool','furniture',10.95,13.75,1.0,1.0,1.46,'Client 28 Nov 2026: stool beside the full-length mirror, near the room door');}

// R-011 (revised architect plan 14 Oct 2026): the Bedroom 2 TV unit is replaced by a STUDY UNIT, 5 ft wide x 1 ft 6 in deep
// (outline measured from the PDF vectors: x 16.19-21.19 ft, z 10.88-12.37 ft). Its face is 3 ft 9 in from the bed foot (plan dimension
// 3'-9"; bed foot z 7.13 ft) and it stands about 3 in off the south wall, as drawn. The TV is removed. Desk height (2 ft 6 in), the
// three-drawer pedestal at the east end and the modesty panel are assumptions - the plan shows only the outline.
{const sx=18.6865,sz=11.624,sw=5.0,sd=1.5,pw=1.5,h=2.4,pedX=-sw/2+pw/2;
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
switchPanel('Bedroom 2 left bedside charging',px(b2LeftTablePdfX),2,pz(82.5),0,2,true);
ceilingLight('bedroom-2',px(474),pz(220),29);for(const [x,z] of [[407,171],[548,171],[407,240],[552,240]])downlight('bedroom-2',px(x),pz(z));fan('Bedroom 2 fan',px(474+b2ShiftPdf),pz(155));

// BEDROOM 3: dusty blue; the smaller bed and two separate wardrobes stay as drawn.
const clay=mat('Dusty blue cotton throw','#71899b',1,0,{...pbr(TX.linen,1.3),physical:true,sheen:1,sheenRoughness:.5,sheenColor:new T.Color('#a9bfcc')});
bed('Bedroom 3 bed 5 ft 6 in × 6 ft 3 in',px(498.42),pz(827.94),5.5,6.25,Math.PI/2,clay);
bedside(px(458),pz(773),Math.PI/2);bedside(px(458),pz(883),Math.PI/2);
// R-011: revised east-wall chain (north to south) 2 ft 9 in wardrobe + 2 ft store + 5 ft iron table + 1 ft 6 in shelf + 4 ft 3 in wardrobe = 15 ft 6 in.
// 28 Nov 2026 (client): wardrobes run to the false ceiling (9.775 ft; was 8.6 ft) with a loft split at 7.88 ft. Where the
// rounded PoP band (soffit 9.59 ft) passes over the wardrobe front, the band meets the shutters; on site the band is cut at the wardrobe face.
cabinet('Bedroom 3 north wardrobe 2 ft 9 in',px(596.4),40.875,2.75,2,9.775,-Math.PI/2,taupe,false,building,7.88);
// R-011: store and shelf x set to 25.75 so their back faces sit exactly on the east wall face (26.25); px(604.0) had left them 0.0225 ft (7 mm) into the wall.
cabinet('Bedroom 3 store 2 ft (mirror on face)',25.75,43.25,2,1,9.775,-Math.PI/2,taupe,false,building,7.88);
wallMirror('Bedroom 3 store mirror',25.1675,1.3,43.25,1.8,5.4,-Math.PI/2,'Architect plan: MIRROR on the 2 ft store beside the folding iron table');
cabinet('Bedroom 3 south wardrobe 4 ft 3 in',px(596.4),pz(920.88),4.25,2,9.775,-Math.PI/2,oak,false,building,7.88);
// R-006/R-011: open shelf (plan label SELF) between the iron table and the south wardrobe; 11 in on the 10 Sep plan, 1 ft 6 in on the 14 Oct revision (z 49.25-50.75 ft).
{const cz=50.0,sw=1.5,sd=1.0,sh=new T.Group();sh.name='Bedroom 3 open shelf 1 ft 6 in';sh.position.set(25.75,0,cz);sh.rotation.y=-Math.PI/2;building.add(sh);
 for(const sx of [-1,1])box(.04,6.5,sd,sx*(sw/2-.02),3.25,0,oak,sh,'Shelf side');for(let i=0;i<6;i++)box(sw-.04,.04,sd-.02,0,.3+i*1.2,0,oak,sh,'Shelf board');box(sw-.04,6.4,.03,0,3.25,-sd/2+.015,oak,sh,'Shelf back');
 collision('Bedroom 3 open shelf',25.25,cz-sw/2,26.25,cz+sw/2,6.5,'cabinet');furniture.push({name:'Bedroom 3 open shelf',type:'cabinet',x:25.75,z:cz,w:1.0,d:sw,h:6.5});
 feature('Bedroom 3 open shelf','storage',25.75,cz,1.0,sw,6.5,'Architect plan (revised 14 Oct 2026): SELF 1 ft 6 in');}
// R-007/R-011: revised plan replaces the Bedroom 3 TV unit with a FOLDING IRON TABLE; the 14 Oct PDF dimensions it 5 ft long x 1 ft 9 in deep (R-007 had 5 ft 6 in from an image).
// Modelled as a wall-hinged padded leaf (hinge on the long wall edge, surface 2 ft 9 in high, assumed) that folds up into a shallow frame.
const ironZ=46.75,ironHingeX=26.2,ironLen=5.0,ironDepth=1.75,ironTop=2.75;
const ironGroup=new T.Group();ironGroup.name='Bedroom 3 folding iron table';ironGroup.position.set(0,0,ironZ);building.add(ironGroup);
{const fr=new T.Group();fr.name='Iron table stowage frame';ironGroup.add(fr);
 box(.30,.07,ironLen+.12,26.1,ironTop-.07,0,oak,fr,'Frame bottom rail');box(.30,.07,ironLen+.12,26.1,ironTop+ironDepth+.08,0,oak,fr,'Frame top rail');
 for(const sz of [-1,1])box(.30,ironDepth+.22,.07,26.1,ironTop+ironDepth/2+.005,sz*(ironLen/2+.025),oak,fr,'Frame end');
 box(.03,ironDepth+.16,ironLen,26.235,ironTop+ironDepth/2+.005,0,taupe,fr,'Frame back panel');}
const ironLeaf=new T.Group();ironLeaf.name='Iron table leaf (hinged)';ironLeaf.position.set(ironHingeX,ironTop,0);ironGroup.add(ironLeaf);
rb(ironDepth,.07,ironLen,-ironDepth/2,-.035,0,oak,ironLeaf,.02,'Iron table board');
rb(ironDepth-.1,.035,ironLen-.1,-ironDepth/2,.012,0,linen,ironLeaf,.012,'Padded heat-resistant cover');
box(.03,.15,ironLen-.2,-.02,-.02,0,metal,ironLeaf,'Iron table hinge');
const ironLegs=new T.Group();ironLegs.name='Iron table folding legs';ironGroup.add(ironLegs);
for(const sz of [-1,1])box(.07,ironTop-.07,.07,ironHingeX-ironDepth+.05,(ironTop-.07)/2,sz*(ironLen/2-.25),metal,ironLegs,'Iron table leg');
box(.05,.05,ironLen-.5,ironHingeX-ironDepth+.05,.9,0,metal,ironLegs,'Iron table leg stretcher');
const ironCollider=(()=>{collision('Bedroom 3 folding iron table (open)',26.25-1.75,ironZ-ironLen/2,26.25,ironZ+ironLen/2,ironTop,'cabinet');return colliders[colliders.length-1];})();
furniture.push({name:'Bedroom 3 folding iron table',type:'table',x:26.25-1.75/2,z:ironZ,w:1.75,d:ironLen,h:ironTop});
feature('Bedroom 3 folding iron table','joinery',26.25-1.75/2,ironZ,1.75,ironLen,ironTop,'Architect plan (revised 14 Oct 2026): FOLDING IRON TABLE 5 ft x 1 ft 9 in; surface height, hinge and stowage frame are assumptions');
switchPanel('Bedroom 3 iron table socket',26.2,2.0,ironZ,-Math.PI/2,2,true);
curtain('Bedroom 3 front curtains',px(528.36),pz(951),5.6,7.9,Math.PI,.35);
art(px(446),5.0,pz(830),2.6,3,Math.PI/2,['#e8e0d1','#8297a5','#a87658']);
ac('Bedroom 3 AC',px(536),pz(708.5),0);
switchPanel('Bedroom 3 entry controls',px(446),3.7,pz(776),Math.PI/2,4);
for(const zz of [773,883])switchPanel('Bedroom 3 bedside charging',px(446),2.0,pz(zz),Math.PI/2,2,true);
ceilingLight('bedroom-3',px(552),pz(830),26);for(const [x,z] of [[478,745],[563,765],[480,914],[555,914]])downlight('bedroom-3',px(x),pz(z));ceilingPendantCluster('Bedroom 3 hanging light cluster',21,47.3,4,9.66);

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
const sofaBoardX=6.84,sofaBoardStart=returnBackZ-.12,sofaBoardEnd=34.84-.03,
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
for(const [x,z] of [[350,476],[468,476],[350,596],[468,646]])downlight('living',px(x),pz(z));fan('Drawing room centre ceiling fan',13,29.65);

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
function overhead(name,x,z,w,rotation,bottom=K.wallBottom,top=K.tier,shelves=1,fronts=1){
 const g=kitchenCase(name,x,z,w,K.wallDepth,bottom,top,rotation,kitchenSand,shelves);
 for(let i=0;i<fronts;i++)plainFront(g,w/fronts,top-bottom,K.wallDepth,kitchenSand,-w/2+w/fronts*(i+.5));
 g.userData.frontCount=fronts;return g;
}
const kc=px(222.36),windowZ=K.back-K.depth/2,wallZ=K.back-K.wallDepth/2,wallX=.75+K.wallDepth/2;
// Window wall: two light bays, one wide unsplit walnut bay, hob bay, corner door.
const lightW=(K.counterEnd-K.windowEnd)/2;
for(let i=0;i<2;i++)drawerBay('Window wall light drawer bay '+(i+1),K.windowEnd+lightW*(i+.5),windowZ,lightW,Math.PI,kitchenSand);
drawerBay('Window wall single wide walnut drawer bay',(K.windowStart+K.windowEnd)/2,windowZ,K.windowEnd-K.windowStart,Math.PI,oak);
drawerBay('Window wall narrow hob drawer bay',(K.cornerEnd+K.windowStart)/2,windowZ,K.windowStart-K.cornerEnd,Math.PI,oak);
// One fixed shelf inside the blind L corner, accessed only under the hob.
const corner=new T.Group();corner.name='Window wall blind corner storage';building.add(corner);
box(K.cornerEnd-.75,.055,K.depth,(K.cornerEnd+.75)/2,.24,windowZ,ivory,corner,'Corner cabinet base');
box(K.cornerEnd-.75,.055,K.depth-.10,(K.cornerEnd+.75)/2,1.50,windowZ,ivory,corner,'Single fixed corner shelf');
for(const x of [.75,K.cornerEnd])box(.055,2.71,K.depth,x,1.55,windowZ,oak,corner,'Corner cabinet side');
box(K.cornerEnd-.75,2.71,.05,(K.cornerEnd+.75)/2,1.55,K.back-.025,oak,corner,'Corner cabinet back');
box(K.cornerEnd-.75,.20,K.depth-.14,(K.cornerEnd+.75)/2,.10,windowZ+.06,charcoal,corner,'Corner recessed plinth');
// The hidden end panel meets the RO drawer carcass. No internal panel blocks
// reaching sideways into the blind corner from the door beneath the hob.
box(2.25,2.71,.05,1.875,1.55,K.front+.025,oak,corner,'Fixed end behind RO drawers');
const cornerGate=new T.Group();cornerGate.name='Corner access front on window wall';cornerGate.position.set((3+K.cornerEnd)/2,0,windowZ);cornerGate.rotation.y=Math.PI;building.add(cornerGate);
sideFront(cornerGate,K.cornerEnd-3,2.71,K.depth,oak,0,-1,'Corner access door beneath hob',true).position.y=.20;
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
fridge(px(220.6),pz(686.8));
// Continuous backsplash on RO wall; source window openings stay open.
box(.04,K.wallBottom-3.03,K.westEnd-K.westStart,.77,(K.wallBottom+3.03)/2,(K.westEnd+K.westStart)/2,bathStone);
box(K.counterEnd-.75,.40,.04,(K.counterEnd+.75)/2,3.25,K.back-.025,bathStone);
box(K.hoodEnd-K.hoodStart,K.wallBottom-3.5,.04,K.hobCentre,(K.wallBottom+3.5)/2,K.back-.025,bathStone);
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
for(const [name,c,w,fronts] of [['RO loft',roZ,roW,1],['Rack loft',K.sinkCentre,K.sinkWidth,2],['Cookware loft',(K.sinkEnd+K.westEnd)/2,K.westEnd-K.sinkEnd,1]])overhead(name,wallX,c,w,Math.PI/2,K.tier,K.ceiling,1,fronts);
const fridgeZ=pz(686.8);overhead('Fridge upper storage',wallX,fridgeZ,2.30,Math.PI/2,6.88,K.tier,1,2);
overhead('Fridge ceiling loft',wallX,fridgeZ,2.30,Math.PI/2,K.tier,K.ceiling,1,2);
overhead('RO corner upper cupboard',wallX,(K.westEnd+48.0525)/2,48.0525-K.westEnd,Math.PI/2);
overhead('RO corner loft',wallX,(K.westEnd+48.0525)/2,48.0525-K.westEnd,Math.PI/2,K.tier,K.ceiling);
overhead('Window corner upper storage',2.475,wallZ,1.05,Math.PI);
overhead('Window corner loft',2.475,wallZ,1.05,Math.PI,K.tier,K.ceiling);
// Chimney front: one lower lift-up gate and one upper loft gate.
const hoodW=K.hoodEnd-K.hoodStart;
const hood=kitchenCase('Concealed chimney single-lift cabinet',K.hobCentre,wallZ,hoodW,K.wallDepth,K.wallBottom,K.tier,Math.PI,kitchenSand);
hood.remove(hood.children.find(o=>o.name==='Carcass horizontal'&&o.position.y<.1));
worktop(hoodW-.11,K.wallDepth,.02,hood,[[0,0,hoodW-.25,1.0]],0,0,'Open extractor intake surround',metal,.03);
liftFront(hood,hoodW,K.tier-K.wallBottom,K.wallDepth,kitchenSand,'Single chimney lift-up shutter');
overhead('Single chimney loft gate',K.hobCentre,wallZ,hoodW,Math.PI,K.tier,K.ceiling,0,1);
box(hoodW-.18,.20,1.05,0,.12,0,metal,hood,'Concealed extractor body');
box(hoodW-.25,.03,1.0,0,-.035,0,charcoal,hood,'Chimney grease grille');
for(let i=0;i<16;i++)box(.025,.02,.86,-hoodW/2+.20+i*(hoodW-.40)/15,-.055,0,metal,hood,'Chimney filter baffle');
for(const xx of [-hoodW/2+.22,hoodW/2-.22])cylinder(.065,.02,xx,-.06,.32,warmLight,hood).name='Hood task lamp';
lineTube([[0,.22,-.30],[0,2.2,-.36],[0,3.9,-.36]],.18,metal,hood).name='Concealed chimney duct';
// Exhaust service shutter occupies ONLY the right window pane in the kitchen view.
const exhaustWidth=K.windowMullion-K.windowStart,exhaustX=(K.windowMullion+K.windowStart)/2;
const exhaustGate=kitchenCase('Right-window-pane exhaust service cupboard',exhaustX,wallZ,exhaustWidth,K.wallDepth,K.tier,K.ceiling,Math.PI,kitchenSand);
const ef=plainFront(exhaustGate,exhaustWidth,K.ceiling-K.tier,K.wallDepth);
ef.children.find(o=>o.name==='Silver horizontal handle').position.y=K.ceiling-K.tier-.32;
box(exhaustWidth-.25,.81,.08,0,.66,.08,charcoal,ef,'Exhaust grille within pane-width service shutter');
for(let i=0;i<10;i++)box(exhaustWidth-.38,.017,.035,0,.32+i*.073,.132,metal,ef,'Exhaust horizontal grille slat');
exhaustGate.userData.serviceSpan=[K.windowStart,K.windowMullion];exhaustGate.userData.frontCount=1;
overhead('Other window-pane loft',(K.windowMullion+K.windowEnd)/2,wallZ,K.windowEnd-K.windowMullion,Math.PI,K.tier,K.ceiling);
// W8 is retained: only lofts above its head, no cabinet may cover its glazing.
overhead('Between-window upper cabinets',11.4975,wallZ,2.25,Math.PI,K.wallBottom,K.tier,1,2);
overhead('Between-window lofts',11.4975,wallZ,2.25,Math.PI,K.tier,K.ceiling,1,2);
overhead('W8 ceiling lofts',13.81125,wallZ,2.3775,Math.PI,K.tier,K.ceiling,0,2);
// Standard four-burner 2x2 hob, aligned exactly beneath the chimney.
const gas=new T.Group();gas.name='Four burner modular hob';gas.position.set(K.hobCentre,3.055,windowZ);gas.rotation.y=Math.PI;building.add(gas);
rb(2.50,.09,1.55,0,0,0,black,gas,.045,'Four burner black-glass hob');
for(const [xx,zz] of [[-.68,-.39],[.68,-.39],[-.68,.32],[.68,.32]]){
 const burner=new T.Group();burner.name='Gas burner';burner.position.set(xx,.06,zz);gas.add(burner);
 cylinder(.22,.035,0,0,0,metal,burner);cylinder(.16,.06,0,.06,0,charcoal,burner);
 for(const a of [0,Math.PI/2])box(.045,.055,.58,0,.14,0,charcoal,burner).rotation.y=a;
}
for(const xx of [-.48,-.16,.16,.48])cylinder(.055,.04,xx,.07,.64,metal,gas).name='Hob control knob';
gas.userData={kitchen:true,burners:4,centre:K.hobCentre};feature('Four burner gas hob','appliance',K.hobCentre,windowZ,2.5,1.55,3.2);
// A few countertop accessories reflect the accepted render, leaving the prep run clear.
const kitchenDecor=new T.Group();kitchenDecor.name='Kitchen countertop accessories';kitchenDecor.position.y=3.0;building.add(kitchenDecor);
plant(8.8,48.85,.85,kitchenDecor);plant(1.50,40.2,.75,kitchenDecor);
for(const [x,z,h] of [[11.2,48.85,.6],[11.8,48.85,.45],[2.6,45.6,.45]]){
 cylinder(.15,h,x,h/2,z,white,kitchenDecor).name='Kitchen sealed canister';
 cylinder(.16,.04,x,h+.02,z,oak,kitchenDecor).name='Canister lid';}
rb(.68,1.08,.065,11.95,.54,49.06,oak,kitchenDecor,.08,'Chopping board');
cylinder(.18,.50,11.0,.25,48.9,white,kitchenDecor).name='Spoon utensil holder';
for(let i=0;i<4;i++){lineTube([[10.9+i*.055,.30,48.9],[10.9+i*.055,.84,48.9]],.018,oak,kitchenDecor).name='Wooden spoon handle';sphere(.10,.16,.025,10.9+i*.055,.89,48.9,oak,kitchenDecor).name='Wooden spoon head';}
cylinder(.20,.46,1.25,.23,40.30,porcelain,kitchenDecor).name='Kitchen lidded pot';
// Warm task lighting with sources under the cabinets; no sun at night.
box(.055,.025,K.westEnd-K.westStart,1.95,K.wallBottom-.04,(K.westEnd+K.westStart)/2,warmLight,building,'RO-wall continuous under-cabinet LED');
box(2.25,.025,.055,11.4975,K.wallBottom-.04,48.045,warmLight,building,'Window-wall prep LED');
for(const [z,power] of [[roZ,6],[K.sinkCentre,9],[(K.sinkEnd+K.westEnd)/2,7]]){
 const l=new T.PointLight('#ffe2b9',power,4.5,2);l.position.set(2.03,5.0,z);building.add(l);roomLights.push({room:'kitchen',light:l,power});}
const hl=new T.PointLight('#ffe2b9',7,4.4,2);hl.position.set(K.hobCentre,5.0,47.95);building.add(hl);roomLights.push({room:'kitchen',light:hl,power:7});
for(const zz of [733,787])switchPanel('Kitchen switched worktop socket',px(205.4),4.3,pz(zz),Math.PI/2,2,true);
switchPanel('Fridge isolator',px(205.4),6.7,pz(712),Math.PI/2,2,true);
switchPanel('Chimney service isolator',K.hobCentre,7.1,49.10,Math.PI,1,true);
switchPanel('Kitchen entry controls',px(431),3.7,pz(861.1),Math.PI,4);
for(const [x,z] of kitchenDownlightCentres)downlight('kitchen',x,z);
fan('Kitchen ceiling fan concept',7.6,43.7);
// Dining table/chairs/pendants and the living-to-kitchen handwash removed as approved.
// R-019 current working model: the ledge sits back towards the sofa and meets
// the west wall along its side. The 3.5 ft length, 600 mm depth, 762 mm height
// and kitchen-facing storage follow the user brief. The base carries the top.
const r019Ledge={x0:6.75,x1:10.25,z0:34.84,z1:34.84+600/304.8,top:2.5,depthMm:600};
const r019Rib=mat('R-019 draft shallow dark fluting','#69615a',.78);
const r019Drawer=mat('R-019 draft matte sand drawer fronts','#c9b59d',.84);
const r019Group=new T.Group();r019Group.name='Kitchen-living ledge — R-019';building.add(r019Group);
const r019CX=(r019Ledge.x0+r019Ledge.x1)/2,r019CZ=(r019Ledge.z0+r019Ledge.z1)/2;
const r019W=r019Ledge.x1-r019Ledge.x0,r019D=r019Ledge.z1-r019Ledge.z0;
// Cabinet and plinth carry the top to the floor. No wall-only stone cantilever is implied.
box(r019W-.14,.32,r019D-.20,r019CX,.16,r019CZ+.05,charcoal,r019Group,'Recessed washable plinth');
for(const xx of [r019Ledge.x0+.045,r019Ledge.x1-.045])
 box(.09,2.10,r019D-.08,xx,1.38,r019CZ,greige,r019Group,'Floor-supported carcass side');
box(.09,2.10,r019D-.08,r019CX,1.38,r019CZ,greige,r019Group,'Central drawer-stack divider');
box(r019W-.12,2.10,.055,r019CX,1.38,r019Ledge.z0+.04,charcoal,r019Group,'Living-face backing');
box(r019W-.12,.075,r019D-.08,r019CX,2.3965,r019CZ,charcoal,r019Group,'Continuous top support concept');
rb(r019W,.066,r019D,r019CX,2.467,r019CZ,masterBathMarble,r019Group,.025,'Eased light stone-look ledge top');
for(let xx=r019Ledge.x0+.12;xx<r019Ledge.x1-.08;xx+=.115)
 box(.038,2.035,.028,xx,1.38,r019Ledge.z0-.004,r019Rib,r019Group,'Shallow wipeable living-face rib');
// The warm glow is illustrative; driver, circuit and wiring route are not resolved.
box(r019W-.18,.035,.04,r019CX,2.425,r019Ledge.z0-.016,warmLight,r019Group,'Illustrative shielded warm under-lip light');
for(const xx of [r019Ledge.x0+.875,r019Ledge.x1-.875]){
 box(1.64,1.40,.055,xx,1.14,r019Ledge.z1-.005,r019Drawer,r019Group,'Kitchen-facing deep storage drawer');
 box(1.64,.54,.055,xx,2.14,r019Ledge.z1-.005,r019Drawer,r019Group,'Kitchen-facing shallow storage drawer');
 for(const yy of [1.65,2.16])
  box(.43,.034,.075,xx,yy,r019Ledge.z1+.065,metal,r019Group,'Accessible drawer pull');
}
contact(r019W,r019D,r019CX,r019CZ,building,.08);
collision('Kitchen-living floor-supported ledge',r019Ledge.x0,r019Ledge.z0,r019Ledge.x1,r019Ledge.z1,r019Ledge.top,'cabinet');
furniture.push({name:'Kitchen-living ledge — R-019',type:'cabinet',x:r019CX,z:r019CZ,w:r019W,d:r019D,h:r019Ledge.top});
feature('Kitchen-living ledge — R-019','furniture',r019CX,r019CZ,r019W,r019D,r019Ledge.top,
 'Floor-supported unit set back towards sofa and flush to west wall by user request; 1067 mm length, 600 mm approximate depth, 762 mm finished top; kitchen-side storage; not approved for fabrication');
function kitchenQA(){
 building.updateWorldMatrix(true,true);
 const cornerRay=new T.Raycaster(new T.Vector3(4,1.8,48),new T.Vector3(-1,0,0)).intersectObjects(corner.children,true);
 const w7=P.walls.flatMap(w=>w.openings).find(o=>o.id==='W7');
 const near=(a,b)=>Math.abs(a-b)<.000001;
 return {version:'approved kitchen 2026-09-14',dimensions:'feet, provisional cabinet dimensions',checks:{
  windowAndExhaustBoundary:near(K.windowStart,w7.start)&&near(K.windowEnd,w7.end)&&near(exhaustGate.userData.serviceSpan[0],w7.start)&&near(exhaustGate.userData.serviceSpan[1],(w7.start+w7.end)/2),
  hoodClearsWindow:near(K.hoodEnd,w7.start),singleLiftUpHood:hood.userData.frontCount===1&&hood.userData.opening==='lift-up',
  hobUnderHood:near(gas.position.x,hood.position.x),fourBurners:gas.children.filter(o=>o.name==='Gas burner').length===4,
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
for(let i=0;i<5;i++){box(5.4,.08,1.0,px(249),1.25+i*1.32,pz(630.9),greige,store,'Store shelf');for(let j=0;j<4;j++){const xx=px(217)+j*1.22;rb(.95,.69,.78,xx,1.64+i*1.32,pz(632),ivory,store,.04,'Sealed pantry container');box(.96,.06,.79,xx,2.00+i*1.32,pz(632),oak,store,'Container lid');box(.32,.15,.008,xx,1.67+i*1.32,pz(632)+.397,white,store,'Container label');}}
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
 const Y0=bathTileY0,Y1=bathTileY1,nm='Bathroom full-height wall tile';
 if(master)tileSpan('z',x0+.03,z0,z1,Y0,Y1,bathStone,nm);
 else{tileSpan('z',x0+.03,z0,pz(342.96),Y0,Y1,bathStone,nm);tileSpan('z',x0+.03,pz(342.96),pz(387),8.25,Y1,bathStone,nm+' above D5');tileSpan('z',x0+.03,pz(387),z1,Y0,Y1,bathStone,nm);}
 if(master)tileSpan('z',x1-.03,z0,z1,Y0,Y1,bathStone,nm);
 else{const w0=13.01,w1=14.88;tileSpan('z',x1-.03,z0,w1,Y0,7.5,bathStone,nm+' below W4');tileSpan('z',x1-.03,z0,w1,9.0,Y1,bathStone,nm+' above W4');tileSpan('z',x1-.03,w1,z1,Y0,Y1,bathStone,nm);}
 // Solid shower-end wall full height; above the door aperture the tile continues from the lintel to the ceiling.
 const xe=master?px(250.32):x1;tileSpan('x',z0+.025,x0,xe,Y0,Y1,bathStone,nm);
 if(master)tileSpan('x',z0+.025,xe,x1,8.25,Y1,bathStone,nm+' above D3');
 // Common bath lobby-side (north) wall beside the WC is tiled too, so no bathroom wall is left in paint.
 if(!master)tileSpan('x',z1-.025,x0,x1,Y0,Y1,bathStone,nm+' north wall');
 // Subtle horizontal tile joints improve scale and maintenance realism.
 for(let y=2;y<Y1;y+=2){if(master)box(.005,.015,z1-z0,x0+.057,y,(z0+z1)/2,trim);
  if(master||y<7.5)box(.005,.015,z1-z0,x1-.057,y,(z0+z1)/2,trim);else box(.005,.015,z1-14.88,x1-.057,y,(14.88+z1)/2,trim);}
}
function toilet(name,x,z,rotation=0){
 const g=new T.Group();g.name=name;g.position.set(x,0,z);g.rotation.y=rotation;building.add(g);
 const master=name==='Master WC',fitting=master?brass:metal;
 sphere(1.07,.75,1.80,0,1.10,.03,white,g);rb(.72,1.0,1.1,0,.62,-.12,white,g,.17,'WC pedestal');
 const outer=new T.Shape(),inner=new T.Path();outer.absellipse(0,0,.50,.70,0,Math.PI*2,false);inner.absellipse(0,.025,.32,.47,0,Math.PI*2,true);outer.holes.push(inner);const seat=mesh(new T.ExtrudeGeometry(outer,{depth:.045,bevelEnabled:true,bevelSize:.02,bevelThickness:.015,bevelSegments:2,steps:1}),white,g,'WC seat ring');seat.rotation.x=-Math.PI/2;seat.position.set(0,1.46,.05);
 const bowl=mesh(new T.SphereGeometry(.5,24,12),charcoal,g,'WC inner bowl');bowl.scale.set(.62,.13,.91);bowl.position.set(0,1.415,.065);
 box(1.4,3.8,.32,0,1.90,-.94,master?masterBathLimestone:bathStone,g,'Concealed cistern tile enclosure');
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
 // Open-entry screen and a clear wet area, with no new masonry or floor step.
 const screen=box(width*.38,6.25,.02,-width*.31,3.15,2.85,glass,g,'Open-entry shower screen');
 g.updateWorldMatrix(true,true);const screenBounds=new T.Box3().setFromObject(screen);collision(name+' glass screen',screenBounds.min.x,screenBounds.min.z,screenBounds.max.x,screenBounds.max.z,6.25,'glass');
 box(.04,6.2,.04,-width*.5+.04,3.13,2.85,metal,g,'Shower screen support');
 feature(name,'shower',x,z,width,3,7.03,'Architect plan: wet-area position; mixer and open screen proposed');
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
shower('Common shower',px(483),pz(284.2),0,4.2);
exhaust(px(516.8),8.30,pz(305),.62,-Math.PI/2);
ceilingLight('bath-common',px(480),pz(348),22);downlight('bath-common',px(482),pz(304));
switchPanel('Common bathroom external switch',px(440.9),3.7,pz(397),-Math.PI/2,2);

// STAIRCASE: exact two 3 ft 3 in flights and the 23 numbered steps, section provisional.
const sx0=px(506.4),sx1=px(558.36),sx2=px(560.4),sx3=px(612.36),sz0=pz(498.24),sz1=pz(645),sz2=pz(700.92),td=(sz1-sz0)/11,rise=10/23;
for(let i=0;i<11;i++){
 let y=(i+1)*rise,z=sz0+(i+.5)*td;box(sx3-sx2,y,td,(sx2+sx3)/2,y/2,z,bathStone,building,'Stair tread '+(i+1));box(sx3-sx2,.025,.09,(sx2+sx3)/2,y+.01,z-td/2+.045,charcoal,building,'Stair nosing');
 let yy=(23-i)*rise;box(sx1-sx0,yy,td,(sx0+sx1)/2,yy/2,z,bathStone,building,'Stair tread '+(23-i));box(sx1-sx0,.025,.09,(sx0+sx1)/2,yy+.01,z+td/2-.045,charcoal,building,'Stair nosing');
}
box(sx3-sx0,12*rise,sz2-sz1,(sx0+sx3)/2,6*rise,(sz1+sz2)/2,bathStone,building,'Stair landing 12');
lineTube([[sx3-.12,3.25+rise,sz0],[sx3-.12,3.25+11*rise,sz1],[sx3-.12,3.25+12*rise,sz2-.3],[sx0+.12,3.25+12*rise,sz2-.3],[sx0+.12,3.25+13*rise,sz1],[sx0+.12,3.25+23*rise,sz0]],.055,oak);
for(let i=0;i<11;i++){cylinder(.025,3.1,sx3-.12,(i+1)*rise+1.55,sz0+(i+.5)*td,metal);cylinder(.025,3.1,sx0+.12,(23-i)*rise+1.55,sz0+(i+.5)*td,metal);}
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
 kitchen:{name:'Approved kitchen',pos:[px(429),5.15,pz(698)],target:[px(247),4.85,pz(827)],detail:'Approved sand and walnut kitchen · double sink · four burners · hidden RO and geyser'},
 'r019-living-face':{name:'Kitchen-living ledge — living face',pos:[13.0,4.45,31.8],target:[8.5,1.7,35.3],room:'living',fov:60,detail:'Working model · set back towards sofa and flush to west wall · 1,067 × about 600 mm, top 762 mm · site fit pending'},
 'r019-storage':{name:'Kitchen-living ledge — kitchen drawers',pos:[12.2,4.45,40.6],target:[8.5,1.8,36.5],room:'kitchen',fov:60,detail:'Working model · kitchen-facing two-stack drawer storage · floor-supported, no dining or appliance change'},
 'kitchen-detail':{name:'Kitchen worktop',pos:[px(397),4.95,pz(783)],target:[px(247),4.8,pz(814)],room:'kitchen',detail:'One lift-up hood gate · sink-width rack · direct RO tap · accessible fixed corner shelf'},
 master:{name:'Master bedroom',pos:[8.4,5.1,19.5],target:[3.3,3.0,11.6],detail:'Bed out of the door line · hinged corner wardrobe by the shaft · two sliding-door wardrobes and a full-length mirror · no TV'},
 'master-reverse':{name:'Master wardrobe wall',pos:[3.2,5.0,18.9],target:[10.6,4.4,11.0],room:'master',fov:78,detail:'Two sliding-door wardrobes by the shaft door · full-length mirror and stool beside the room door · use the master wardrobe controls'},
 'bedroom-2':{name:'Bedroom 2',pos:[px(415),5.15,pz(266)],target:[px(520),3.2,pz(120)],detail:'Mattress-height floating bedside · tall mirror · two-bay sliding wardrobe with paired upper shutters'},
 'bedroom-2-wardrobe':{name:'Bedroom 2 wardrobe',pos:[16.0,4.6,9.0],target:[25.0,4.6,7.2],room:'bedroom-2',fov:84,detail:'Two full-width lower sliding shutters; each upper bay has two hinged doors. Use the Bedroom 2 controls to open either bay'},
 'bedroom-2-wardrobe-detail':{name:'Bedroom 2 wardrobe detail',pos:[18.1,4.55,10.35],target:[24.6,4.75,6.5],room:'bedroom-2',fov:73,detail:'Closer view of the sliding shutters, upper hinges, split pull-outs and the full 229 mm clear right compartment'},
 'bedroom-2-wardrobe-upper':{name:'Bedroom 2 upper storage and ceiling',pos:[19.3,5.45,8.7],target:[24.6,8.65,6.4],room:'bedroom-2',fov:72,detail:'Four hinged upper shutters align over the two sliding bays; the wider east false-ceiling drop meets their top'},
 'bedroom-2-entry':{name:'Bedroom 2 from hall',pos:[13.78,4.85,22.75],target:[16.4,3.0,7.0],room:'bedroom-2',fov:58,detail:'Hall sightline after shifting the bed and both bedside units toward the almirah'},
 'bedroom-2-study':{name:'Bedroom 2 study unit',pos:[px(430),5.0,pz(150)],target:[18.69,4.4,12.1],room:'bedroom-2',fov:72,detail:'Study unit 5 ft x 1 ft 6 in replaces the TV unit · AC now on the south wall above it · 3 ft 9 in from the bed foot'},
 'bedroom-3':{name:'Bedroom 3',pos:[px(552),5.0,pz(939)],target:[px(473),3.0,pz(795)],detail:'Dusty blue accents · walnut · two planned storage runs'},
 'bedroom-3-iron':{name:'Bedroom 3 folding iron table',pos:[17.2,5.0,52.6],target:[25.6,3.0,46.4],room:'bedroom-3',fov:70,detail:'Folding iron table 5 ft x 1 ft 9 in on the east wall, between the 2 ft mirror store and the 1 ft 6 in shelf'},
 'bath-master':{name:'Master bathroom',pos:[px(281),5.1,pz(435)],target:[px(242),3.05,pz(516)],fov:82,detail:'Open shower, no glass returns · 745 mm route to WC and washer · towel bar and hooks on the east wall beyond the shower'},
 'bath-master-entry':{name:'Master bathroom — from the door',pos:[5.35,5.2,21.55],target:[2.3,3.3,27.6],fov:80,room:'bath-master',detail:'Vanity, open 3 ft × 4 ft shower with the linear drain along the back wall under the mixer, WC beyond · floor falls away from the walkway'},
 'bath-master-reverse':{name:'Master bathroom vanity',pos:[px(281),5.1,pz(548)],target:[px(221),4.5,pz(443)],fov:76,room:'bath-master',detail:'Floating white vanity · arched mirror kept within the vanity · 25 L vertical geyser high in the corner above the counter · open shower, no glass'},
 'bath-common':{name:'Common bathroom',pos:[px(456),5.1,pz(296)],target:[px(494),2.7,pz(389)],fov:82,closedDoors:['D5'],detail:'4 ft 6 in width preserved · door closed for the fixture view'},
 washing:{name:'Washing niche — raised washer draft',pos:[px(272),5.1,pz(527)],target:[px(273),3.9,pz(593)],room:'bath-master',fov:75,detail:'Washer base 2 ft / 610 mm · inlet valve and RCD socket on opposite walls above the machine · drain behind · laundry baskets below · cupboard lifted to 6 ft 7 in'},
 store:{name:'Store',pos:[px(366),5.0,pz(697)],target:[px(276),3.7,pz(637)],fov:69,detail:'Store shelves beside the clear living-to-kitchen transition'},
 lobby:{name:'Lift lobby / stairs',pos:[px(573),4.3,pz(497)],target:[px(573),3.65,pz(424.5)],fov:90,closedDoors:['D6'],detail:'5 ft × 5 ft lift · lobby door closed for the lift view'},
 stairs:{name:'Staircase',pos:[px(588),5.2,pz(477)],target:[px(551),6,pz(642)],fov:72,detail:'23 numbered steps · 3 ft 3 in flights · vertical profile provisional'},
 terrace:{name:'Front open area',pos:[11.8,5.1,50.8],target:[3.8,2.0,53.8],detail:'Two backed chairs · warm outdoor tile · boundary height provisional'}
};
viewpoints['lobby-shoe-rack']={name:'Lobby shoe rack',pos:[20.9,4.6,23.2],target:[26.0,2.0,23.6],room:'lobby',fov:70,detail:'Shoe rack 1 ft x 3 ft against the east wall, starting at the lift-entry wall'};
viewpoints['rear-shaft-shelf']={name:'Rear shaft kota shelf',pos:[9.2,5.0,4.3],target:[1.6,2.2,2.5],room:'master',fov:72,detail:'Kota/granite shelf 1 ft 9 in x 4 ft 3 in along the shaft west wall · height assumed · shaft termination not supplied'};
viewpoints.pooja={name:'Pooja',pos:[poojaX,4.35,poojaZ-7.2],target:[poojaX,3.55,poojaZ],room:'living',fov:55,detail:'Operable pocket-fold doors · full-width fire-safe diya tray · washable liner · daily and bulk storage'};
viewpoints['window-wall']={name:'Kitchen window wall',pos:[10.8,5.3,43.5],target:[7.4,5.2,49.2],room:'kitchen',fov:72,detail:'Single wide drawer bay · one lift-up chimney shutter · exhaust aligned to right pane'};
viewpoints['ro-wall']={name:'Kitchen RO and sink wall',pos:[8.4,5.0,42.6],target:[1.5,5.0,42.7],room:'kitchen',fov:72,detail:'Rack and sink share one width · two sink cupboard doors · geyser below sink'};
viewpoints['corner-storage']={name:'Kitchen corner shelf',pos:[4.4,3.2,44.6],target:[3.65,1.65,48.1],room:'kitchen',fov:58,detail:'Open kitchen access doors to inspect the single fixed shelf beneath the hob'};
viewpoints['living-ceiling']={name:'Drawing room flowing ceiling',pos:[13.0,5.25,31.8],target:[13.0,9.78,29.5],room:'living',fov:76,detail:'White outer and centre fields match the kitchen · veined amber ring recessed behind white reveals · diffuse concealed rope wash · centre fan'};
viewpoints['master-ceiling']={name:'Master bedroom curved ceiling',pos:[8.6,5.2,16.2],target:[5.4,9.55,12.4],room:'master',fov:76,detail:'Softly curved white central panel over the moved bed, kept clear of the wardrobe fronts; warm cove and fan'};
viewpoints['master-corner-wardrobe']={name:'Master shaft-side corner wardrobe',pos:[7.0,5.0,8.2],target:[1.4,4.6,7.2],room:'master',fov:72,detail:'3 ft 8 in x 2 ft full-height wardrobe with outward-opening hinged doors and lofts, between the column and the bed table'};
viewpoints['master-mirror']={name:'Master full-length mirror',pos:[5.6,5.0,14.6],target:[11.7,3.4,14.9],room:'master',fov:60,detail:'Full-length mirror and stool on the east wall beside the room door, south of the sliding-door wardrobes'};
viewpoints['master-door']={name:'Master bedroom from the room gate',pos:[12.6,5.2,18.5],target:[0.8,3.6,18.5],room:'master',fov:46,detail:'Straight in through D2: the door line meets the bathroom-side bedside; the bed sits just outside it, behind the wardrobe-end line (its side is still seen at an angle)'};
viewpoints['master-d1']={name:'Master shaft door D1',pos:[8.3,5.3,14.2],target:[10.2,4.4,5.8],room:'master',fov:78,detail:'Two-panel sliding door to the rear shaft; the north sliding-door wardrobe ends beside it, in front of its east (parked) panel'};
viewpoints['bedroom-2-ceiling']={name:'Bedroom 2 wave ceiling',pos:[19.1,5.2,7.0],target:[19.1,9.55,6.3],room:'bedroom-2',fov:76,detail:'Parallel flowing PoP ribs in a warm rectangular recess; wardrobe junction retained'};
viewpoints['bedroom-2-niche']={name:'Bedroom 2 bedside niche',pos:[20.9,4.7,1.45],target:[26.0,4.3,1.38],room:'bedroom-2',fov:72,detail:'About 600 mm open niche aligned with the floating bedside · four equal lit tiers · mirror stops below the corner upper door'};
viewpoints['bedroom-3-ceiling']={name:'Bedroom 3 nested ceiling',pos:[21.0,5.2,48.0],target:[21.0,9.55,47.0],room:'bedroom-3',fov:76,detail:'Two rounded stepped PoP bands · warm cove lines · suspended light cluster'};
viewpoints['kitchen-ceiling']={name:'Kitchen linear ceiling',pos:[8.0,5.1,43.2],target:[8.0,9.5,44.2],room:'kitchen',fov:76,detail:'Visible ceiling begins at upper cabinet fronts · separated right-angle lights and downlights · central fan'};
for(const v of P.voids){const [a,b,c,d]=v.bounds;viewpoints[v.id]={name:v.name,pos:[(a+c)/2,14,(b+d)/2+.4],target:[(a+c)/2,1,(b+d)/2],fov:60,detail:'Ventilation void retained · light washable walls · vertical termination provisional'};}
const guide=root.querySelector('.view-detail'),roomName=root.querySelector('.view-name'),select=root.querySelector('select.room-select'),modeBtn=root.querySelector('[data-action="mode"]'),lightBtn=root.querySelector('[data-action="light"]'),doorBtn=root.querySelector('[data-action="doors"]'),hint=root.querySelector('.hint');
for(const [id,v] of Object.entries(viewpoints)){const o=document.createElement('option');o.value=id;o.textContent=v.name;select.appendChild(o);}
const labelEls={};
for(const r of P.rooms){if(['stairs','terrace','store','lift'].includes(r.id))continue;const e=document.createElement('button');e.type='button';e.className='room-label';e.textContent=r.name;e.setAttribute('aria-label','Enter '+r.name);e.addEventListener('click',()=>go(r.id));root.querySelector('.labels').appendChild(e);labelEls[r.id]=e;}
for(const v of P.voids){const e=document.createElement('span');e.className='room-label';e.textContent=v.name;e.style.pointerEvents='none';root.querySelector('.labels').appendChild(e);labelEls[v.id]=e;}
function roomCenter(r){if(!r.polygon)return[(r.bounds[0]+r.bounds[2])/2,(r.bounds[1]+r.bounds[3])/2];let x=0,z=0;r.polygon.forEach(p=>{x+=p[0];z+=p[1];});return[x/r.polygon.length,z/r.polygon.length];}
function stopTour(){if(tourTimer){clearInterval(tourTimer);tourTimer=null;}root.querySelector('[data-action="tour"]').textContent='Guided tour';}
function go(id,keepTour=false){if(!keepTour)stopTour();selected=id;const v=viewpoints[id];if(!v)return;
 const doorsOpen=doorBtn.textContent==='Close doors';doorPivots.forEach(p=>{p.open=doorsOpen&&!v.closedDoors?.includes(p.id);p.hinge.rotation.y=p.open?p.openAngle:0;if(p.slide)p.hinge.position.x=p.open?p.slide.openX:p.slide.closedX;});
 updateDoorBounds();
 mode=id==='overview'?'overview':'walk';roomName.textContent=v.name;guide.textContent=v.detail;select.value=[...select.options].some(o=>o.value===id)?id:(v.room||id);
 if(mode==='overview'){renderer.clippingPlanes=[new T.Plane(new T.Vector3(0,-1,0),3.8)];ceilings.visible=false;camera.fov=50;orbitTheta=.63;orbitPhi=.60;orbitRadius=70;orbitTarget.set(13.5,0,27);updateOrbit();}
 else{renderer.clippingPlanes=[];ceilings.visible=true;camera.fov=v.fov||62;camera.position.set(...v.pos);const d=new T.Vector3(...v.target).sub(camera.position).normalize();yaw=Math.atan2(-d.x,-d.z);pitch=Math.asin(d.y);updateLook();}
 tYaw=yaw;tPitch=pitch;tTheta=orbitTheta;tPhi=orbitPhi;tRadius=orbitRadius;vx=vz=0;
 camera.updateProjectionMatrix();modeBtn.textContent=mode==='overview'?'Walk inside':'Whole floor';hint.textContent=mode==='overview'?'Drag to orbit · scroll to zoom · choose a room to enter':'Drag to look · W A S D / arrow keys to move · choose a room to jump';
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
select.addEventListener('change',()=>go(select.value));modeBtn.addEventListener('click',()=>go(mode==='overview'?'living':'overview'));
function setNight(value){night=value;lightBtn.textContent=night?'Daylight':'Evening';hemi.intensity=night?.34:.16;applyEnv();updateWindowLights();sun.intensity=night?0:2.6;renderer.toneMappingExposure=night?1.32:.98;scene.background.set(night?'#132337':'#e4e5e1');windowGlass.color.set(night?'#182d47':'#dce5e1');windowGlass.opacity=night?.85:.18;updateLights();render();}
lightBtn.addEventListener('click',()=>setNight(!night));
const aoBtn=root.querySelector('[data-action="ao"]');
function setAO(on){aoOn=on;aoBtn.textContent=on?'Soft shadows: On':'Soft shadows: Off';aoBtn.setAttribute('aria-pressed',String(on));render();}
aoBtn.addEventListener('click',()=>setAO(!aoOn));
const rugBtn=root.querySelector('[data-action="rug"]');
function setLivingRugVisible(visible){livingRug.visible=visible;rugBtn.textContent=visible?'Living rug: On':'Living rug: Off';rugBtn.setAttribute('aria-pressed',String(visible));render();}
rugBtn.addEventListener('click',()=>setLivingRugVisible(!livingRug.visible));
let bedroom2SlideState='closed';
const bedroom2SlideTargets={left:-bedroom2Wardrobe.slideX,right:bedroom2Wardrobe.slideX},
 bedroom2UpperOpen={left:false,right:false,corner:false};
function updateBedroom2WardrobeButtons(){
 for(const state of ['left','right','closed'])root.querySelector('[data-b2-slide="'+state+'"]').setAttribute('aria-pressed',String(bedroom2SlideState===state));
 for(const side of ['left','right','corner']){
  const btn=root.querySelector('[data-b2-upper="'+side+'"]');
  btn.textContent=(bedroom2UpperOpen[side]?'Close':'Open')+(side==='corner'?' corner upper door':' upper '+side+' doors');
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
 for(const kind of ['lower','loft']){const b=q('[data-mw-corner="'+kind+'"]');if(b){b.textContent=(masterCornerOpen[kind]?'Close':'Open')+(kind==='lower'?' corner wardrobe doors':' corner wardrobe loft');b.setAttribute('aria-pressed',String(masterCornerOpen[kind]));}}
 for(const n of [2,3]){
  const f=q('[data-mw-slide="'+n+'"]'),u=q('[data-mw-upper="'+n+'"]');
  if(f){f.textContent=(masterSlideState===n?'Close':'Open')+(n===2?' north':' south')+' sliding door';f.setAttribute('aria-pressed',String(masterSlideState===n));}
  if(u){u.textContent=(masterUpperOpen[n]?'Close':'Open')+(n===2?' north':' south')+' wardrobe loft';u.setAttribute('aria-pressed',String(masterUpperOpen[n]));}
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
const twoWayBtn=root.querySelector('[data-action="twoway"]');
twoWayBtn.addEventListener('click',()=>{doorPivots.forEach(p=>{if(!p.twoWay)return;p.openAngle=-p.openAngle;if(p.open)p.hinge.rotation.y=p.openAngle;});updateDoorBounds();render();});
doorBtn.addEventListener('click',()=>{const open=doorBtn.textContent==='Close doors';doorPivots.forEach(p=>{p.hinge.rotation.y=open?0:p.openAngle;p.open=!open;if(p.slide)p.hinge.position.x=p.open?p.slide.openX:p.slide.closedX;});doorBtn.textContent=open?'Open doors':'Close doors';updateDoorBounds();render();});
root.querySelector('[data-action="tour"]').addEventListener('click',()=>{if(tourTimer){stopTour();return;}const route=['living','living-reverse','kitchen','kitchen-detail','master','master-reverse','bedroom-2','bedroom-3','bath-master','washing','bath-common','store','pooja','lobby','stairs','terrace'];let i=0;go(route[0],true);root.querySelector('[data-action="tour"]').textContent='Pause tour';tourTimer=setInterval(()=>{i++;if(i>=route.length){stopTour();return;}go(route[i],true);},6500);});
root.querySelector('[data-action="image"]').addEventListener('click',()=>{render();const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download='jaipur-home-'+selected+(night?'-evening':'')+'.png';a.click();});
root.querySelector('[data-action="full"]').addEventListener('click',()=>{if(document.fullscreenElement)document.exitFullscreen();else root.requestFullscreen?.();});
function setStorageInspection(open){storageOpen=open;kitchenDoorPivots.forEach(p=>p.hinge.rotation[p.axis]=open?p.openAngle:0);const btn=root.querySelector('[data-action="storage"]');btn.textContent=open?'Close kitchen access doors':'Open kitchen access doors';btn.setAttribute('aria-pressed',String(open));render();}
root.querySelector('[data-action="storage"]').addEventListener('click',()=>{if(!['kitchen','kitchen-detail','window-wall','ro-wall','corner-storage'].includes(selected))go('kitchen');setStorageInspection(!storageOpen);});
function setDiyaTrayOpen(open,ensureShrine=true){
 if(open&&ensureShrine&&!poojaOpen)setPoojaOpen(true);
 diyaTrayOpen=open;poojaTrayGroup.position.z=open?1.08:.08;
 const btn=root.querySelector('[data-action="pooja-tray"]');btn.textContent=open?'Retract diya tray':'Pull out diya tray';btn.setAttribute('aria-pressed',String(open));render();
}
let ironOpen=true;
function setIronTable(open){
 ironOpen=open;ironLeaf.rotation.z=open?0:-Math.PI/2;ironLegs.visible=open;ironCollider.h=open?2.75:.2;
 const btn=root.querySelector('[data-action="iron-table"]');btn.textContent=open?'Fold iron table up':'Fold iron table down';btn.setAttribute('aria-pressed',String(open));render();
}
function setPoojaOpen(open){
 if(!open&&diyaTrayOpen)setDiyaTrayOpen(false,false);
 poojaOpen=open;poojaDoorPivots.forEach(p=>{p.leaf.position.copy(open?p.openPosition:p.closedPosition);p.leaf.rotation.y=open?p.openRotation:p.closedRotation;});
 const btn=root.querySelector('[data-action="pooja-doors"]');btn.textContent=open?'Close puja cabinet':'Open puja cabinet';btn.setAttribute('aria-pressed',String(open));render();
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
window.JAIPUR={scene,building,renderer,camera,go,viewpoints,fixtures,furniture,colliders,P,ceilings,doorPivots,kitchenStorage,kitchenFronts,kitchenDoorPivots,poojaDoorPivots,poojaTrayGroup,kitchenQA,r019Ledge,bedroom2Wardrobe,setBedroom2Sliding,setBedroom2UpperDoors,masterWardrobe,setMasterCornerDoors,setMasterSliding,setMasterUpperDoors,setStorageInspection,setPoojaOpen,setDiyaTrayOpen,setNight,setIronTable,setAO,setLivingRugVisible,
 render,draw,width:27,ceiling:10,
 capture(id,w=1920,h=1280){go(id);renderer.setPixelRatio(1);renderer.setSize(w,h,false);composer.setPixelRatio(1);composer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();render();return canvas.toDataURL('image/png');},
 overhead(){go('overview');renderer.clippingPlanes=[new T.Plane(new T.Vector3(0,-1,0),3.8)];camera.position.set(13.5,85,27);camera.up.set(0,0,-1);camera.lookAt(13.5,0,27);camera.fov=39;camera.updateProjectionMatrix();render();return canvas.toDataURL('image/png');},
 resetUp(){camera.up.set(0,1,0);go('overview');},
 async glb(){
  const e=new window.JAIPUR_GLTFExporter(),saved=ceilings.visible,poojaWasOpen=poojaOpen,trayWasOpen=diyaTrayOpen;
  const b2SlideWas=bedroom2SlideState,b2UpperWas={...bedroom2UpperOpen},mCornerWas={...masterCornerOpen},mSlideWas=masterSlideState,mUpperWas={...masterUpperOpen};
  ceilings.visible=true;
  const angles=kitchenDoorPivots.map(p=>p.hinge.rotation[p.axis]);
  kitchenDoorPivots.forEach(p=>p.hinge.rotation[p.axis]=0);
  const ironWas=ironOpen;setIronTable(true);setPoojaOpen(false);
  setBedroom2Sliding('closed',true,false);
  for(const side of ['left','right','corner'])setBedroom2UpperDoors(side,false,true,false);
  for(const k of ['lower','loft'])setMasterCornerDoors(k,false,true,false);setMasterSliding('closed',true,false);for(const n of [2,3])setMasterUpperDoors(n,false,true,false);
  const exportRoot=building.clone(true);
  for(const k of ['lower','loft'])setMasterCornerDoors(k,mCornerWas[k],true,false);setMasterSliding(mSlideWas,true,false);for(const n of [2,3])setMasterUpperDoors(n,mUpperWas[n],true,false);
  setBedroom2Sliding(b2SlideWas,true,false);
  for(const side of ['left','right','corner'])setBedroom2UpperDoors(side,b2UpperWas[side],true,false);
  setIronTable(ironWas);kitchenDoorPivots.forEach((p,i)=>p.hinge.rotation[p.axis]=angles[i]);
  setPoojaOpen(poojaWasOpen);setDiyaTrayOpen(trayWasOpen);
  // The concealed drawing-room rope wash lives on the scene, not the building: carry it into the static GLB.
  scene.children.filter(o=>o.isPointLight&&o.name==='Drawing room concealed rope-light wash').forEach(l=>{const c=l.clone();c.intensity=1.6;exportRoot.add(c);});
  exportRoot.scale.setScalar(ft);exportRoot.name='Suresh Ji first floor — metres';
  exportRoot.userData={source:P.source,ceiling_m:10*ft,optional_partition:'omitted',ventilation_shafts:'three confirmed',kitchen:'Approved 14 September: four burners, double bowl sink, equal-width drying rack, hidden RO cutout, sink geyser, single lift-up chimney, fixed corner shelf',pooja:'Operable four-leaf pocket-fold cabinet with full-width fire-safe pull-out diya tray',r019:'Kitchen-living ledge in current working model; site measurements and joinery details pending',bedroom_2:'Two broad lower sliding shutters; paired hinged upper shutters per bay; 229 mm outer right compartment; export closed',master:'28 Nov 2026 rev 4 (sliding doors 28 Nov): two sliding-door wardrobes with hinged lofts and a full-length mirror with stool beside the room door on the east wall; hinged 3 ft 8 in corner wardrobe by the shaft on the west wall; bed group out of the D2 door line; no TV; D1 two-panel sliding door; export closed',provisional:P.provisional};
  const out=await e.parseAsync(exportRoot,{binary:true,onlyVisible:false,maxTextureSize:512});
  ceilings.visible=saved;render();return Array.from(new Uint8Array(out));
 }
};
root.querySelector('[data-action="model"]').addEventListener('click',async()=>{const button=root.querySelector('[data-action="model"]');button.disabled=true;try{const bytes=await window.JAIPUR.glb();const url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'model/gltf-binary'}));const a=document.createElement('a');a.href=url;a.download='jaipur-home-main.glb';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}finally{button.disabled=false;}});
root.dataset.kitchenQa=JSON.stringify(kitchenQA());
function enterHash(){const id=decodeURIComponent(location.hash.slice(1));go(viewpoints[id]?id:'overview');}
window.addEventListener('hashchange',enterHash);setNight(true);enterHash();requestAnimationFrame(animate);Promise.all([RZB.ready,floorTileReady]).then(()=>{render();window.JAIPUR_READY=true;});
})();
