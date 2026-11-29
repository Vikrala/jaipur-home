// Furnished interior layout plan from the maintained GLB: orthographic top view cut at 1,200 mm.
// Walls, openings and room labels come from model/plan-geometry.json (architect layout trace).
// Software geometry drawing; not a dimensioned construction drawing.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),T=require(path.join(root,'model/three.min.js'));
const {createCanvas}=require('/Users/kriti/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/@napi-rs/canvas');
const raw=fs.readFileSync(path.join(root,'model/jaipur-first-floor.glb')),jl=raw.readUInt32LE(12),g=JSON.parse(raw.toString('utf8',20,20+jl)),binAt=28+jl;
const plan=JSON.parse(fs.readFileSync(path.join(root,'model/plan-geometry.json'),'utf8'));
const types={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array},sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
function attr(i){const a=g.accessors[i],v=g.bufferViews[a.bufferView],C=types[a.componentType],n=sizes[a.type],off=binAt+(v.byteOffset||0)+(a.byteOffset||0);return new T.BufferAttribute(new C(raw.buffer.slice(raw.byteOffset+off,raw.byteOffset+off+a.count*n*C.BYTES_PER_ELEMENT)),n);}
const mats=g.materials.map(m=>({json:m,color:new T.Color().fromArray(m.pbrMetallicRoughness?.baseColorFactor||[1,1,1]).convertLinearToSRGB(),alpha:m.pbrMetallicRoughness?.baseColorFactor?.[3]??1}));
const nodes=g.nodes.map(n=>{const o=new T.Group();o.name=n.name||'';if(n.matrix)new T.Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);}if(n.mesh!==undefined)for(const p of g.meshes[n.mesh].primitives){const geo=new T.BufferGeometry();geo.setAttribute('position',attr(p.attributes.POSITION));if(p.indices!==undefined)geo.setIndex(attr(p.indices));const mesh=new T.Mesh(geo);mesh.name=o.name;mesh.userData.mat=mats[p.material];o.add(mesh);}return o;});
g.nodes.forEach((n,i)=>(n.children||[]).forEach(j=>nodes[i].add(nodes[j])));const scene=new T.Group();for(const i of g.scenes[g.scene||0].nodes)scene.add(nodes[i]);scene.updateMatrixWorld(true);

const FT=.3048,CUT=1.2,S=38,M=70,PW=27,PH=56.2,W=Math.round(PW*S)+2*M,H=Math.round(PH*S)+2*M+40,SIDE=560,CW=W+SIDE;
const X=f=>M+f*S,Y=f=>M+f*S; // plan feet -> pixels (x across, z down: rear at top, front at bottom)
const depth=new Float32Array(W*H).fill(-Infinity),ids=new Int32Array(W*H).fill(-1),rgb=new Float32Array(W*H*3).fill(1);
const skip=/flooring|Floor slab|false ceiling|envelope|ceiling|cove|downlight|fan|pendant|LED strip|skylight/i;
const isFloor=/flooring|Floor slab|envelope/i;
let objId=0,meshCount=0,hulls=0;
function raster(poly,y0,col,id,flat){ // poly: [[xft,zft,y]...]
 for(let k=1;k<poly.length-1;k++){const t=[poly[0],poly[k],poly[k+1]].map(p=>[X(p[0]),Y(p[1]),p[2]]);const [a,b,c]=t,area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(area)<1e-6)continue;
  const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(W-1,Math.ceil(Math.max(a[0],b[0],c[0]))),yy0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),yy1=Math.min(H-1,Math.ceil(Math.max(a[1],b[1],c[1])));
  for(let y=yy0;y<=yy1;y++)for(let x=x0;x<=x1;x++){const px=x+.5,py=y+.5,l0=((b[0]-px)*(c[1]-py)-(b[1]-py)*(c[0]-px))/area,l1=((c[0]-px)*(a[1]-py)-(c[1]-py)*(a[0]-px))/area,l2=1-l0-l1;if(l0<-1e-4||l1<-1e-4||l2<-1e-4)continue;const z=flat??(l0*a[2]+l1*b[2]+l2*c[2]),i=y*W+x;if(z<depth[i]-1e-5)continue;depth[i]=z;ids[i]=id;rgb[i*3]=col[0];rgb[i*3+1]=col[1];rgb[i*3+2]=col[2];}}
}
function clipY(poly){const out=[];let a=poly.at(-1);for(const b of poly){const ia=a[2]<=CUT,ib=b[2]<=CUT;if(ia!==ib){const t=(CUT-a[2])/(b[2]-a[2]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,CUT]);}if(ib)out.push(b);a=b;}return out;}
function hull(pts){pts.sort((p,q)=>p[0]-q[0]||p[1]-q[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const lo=[],up=[];for(const p of pts){while(lo.length>1&&cr(lo.at(-2),lo.at(-1),p)<=0)lo.pop();lo.push(p);}for(const p of pts.slice().reverse()){while(up.length>1&&cr(up.at(-2),up.at(-1),p)<=0)up.pop();up.push(p);}return lo.slice(0,-1).concat(up.slice(0,-1));}
const tint=(c,f)=>[c.r*f+(1-f)*1,c.g*f+(1-f)*1,c.b*f+(1-f)*1];
scene.traverse(o=>{if(!o.isMesh)return;const mat=o.userData.mat;if(!mat||skip.test(o.name)&&!isFloor.test(o.name))return;if(mat.alpha<.35)return;
 const pos=o.geometry.attributes.position,ix=o.geometry.index,v=new T.Vector3(),world=[];for(let j=0;j<pos.count;j++){v.fromBufferAttribute(pos,j).applyMatrix4(o.matrixWorld);world.push([v.x/FT,v.z/FT,v.y]);}
 let minY=Infinity,maxY=-Infinity;for(const w of world){minY=Math.min(minY,w[2]);maxY=Math.max(maxY,w[2]);}if(minY>CUT)return;meshCount++;const id=++objId;
 if(isFloor.test(o.name)){return;} // floors drawn as flat paper tone
 const base=tint(mat.color,.55);
 if(maxY>CUT+.02&&minY<CUT-.02&&!/wall|column|partition|parapet|railing/i.test(o.name)){ // tall item cut by plane: fill its footprint
  hulls++;const h=hull(world.map(w=>[w[0],w[1]]));if(h.length>=3)raster(h.map(p=>[p[0],p[1],CUT]),0,tint(mat.color,.75),id,CUT);}
 for(let i=0,n=ix?ix.count:pos.count;i<n;i+=3){const tri=[0,1,2].map(k=>world[ix?ix.getX(i+k):i+k]);const poly=clipY(tri);if(poly.length<3)continue;
  const nx=(tri[1][1]-tri[0][1])*(tri[2][2]-tri[0][2])-(tri[1][2]-tri[0][2])*(tri[2][1]-tri[0][1]),ny=(tri[1][2]-tri[0][2])*(tri[2][0]-tri[0][0])-(tri[1][0]-tri[0][0])*(tri[2][2]-tri[0][2]),nz=(tri[1][0]-tri[0][0])*(tri[2][1]-tri[0][1])-(tri[1][1]-tri[0][1])*(tri[2][0]-tri[0][0]);const len=Math.hypot(nx,ny,nz)||1,up=Math.abs(nz/len);
  const f=.88+.12*up;raster(poly,0,base.map(c=>c*f),id);}
});
// compose
const cv=createCanvas(CW,H),ctx=cv.getContext('2d');ctx.fillStyle='#fbfaf6';ctx.fillRect(0,0,CW,H);
// room floor tones
const tone={tile:'#f3efe6',bath:'#e6eef0',lift:'#d9d9d9',stairs:'#ece8e0',outdoor:'#e8eadf'};
for(const r of plan.rooms){ctx.fillStyle=tone[r.finish]||'#f3efe6';ctx.beginPath();r.polygon.forEach((p,i)=>i?ctx.lineTo(X(p[0]),Y(p[1])):ctx.moveTo(X(p[0]),Y(p[1])));ctx.closePath();ctx.fill();}
for(const v of plan.voids){const [a,b,c,d]=v.bounds;ctx.fillStyle='#ffffff';ctx.fillRect(X(a),Y(b),(c-a)*S,(d-b)*S);ctx.strokeStyle='#9a9a9a';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(X(a),Y(b));ctx.lineTo(X(c),Y(d));ctx.moveTo(X(c),Y(b));ctx.lineTo(X(a),Y(d));ctx.stroke();}
// furniture layer with outlines
const img=ctx.getImageData(0,0,W,H),d=img.data;
for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(ids[i]<0)continue;const j=i*4;let edge=false;for(const o of [1,-1,W,-W]){const k=i+o;if(ids[k]!==ids[i]&&(ids[k]<0||Math.abs(depth[k]-depth[i])>.03)){edge=true;break;}}
 if(edge){d[j]=55;d[j+1]=52;d[j+2]=48;}else{d[j]=Math.round(rgb[i*3]*255);d[j+1]=Math.round(rgb[i*3+1]*255);d[j+2]=Math.round(rgb[i*3+2]*255);}}
ctx.putImageData(img,0,0);
// walls (poché) and openings from traced architect layout
const opens=[];
for(const w of [...plan.walls,...plan.columns]){const [a,b,c,e]=w.bounds;ctx.fillStyle=w.provisional?'#6d6a64':'#2c2a27';ctx.fillRect(X(a),Y(b),(c-a)*S,(e-b)*S);for(const o of w.openings||[])opens.push({w,o});}
for(const {w,o} of opens){const [a,b,c,e]=w.bounds;let r=w.axis==='x'?[o.start,b,o.end,e]:[a,o.start,c,o.end];const [rx,ry,rx2,ry2]=[X(r[0]),Y(r[1]),X(r[2]),Y(r[3])];
 ctx.fillStyle='#fbfaf6';ctx.fillRect(rx,ry,rx2-rx,ry2-ry);ctx.strokeStyle='#2c2a27';ctx.lineWidth=1.2;
 if(o.kind==='window'){ctx.strokeRect(rx,ry,rx2-rx,ry2-ry);ctx.beginPath();if(w.axis==='x'){const m=(ry+ry2)/2;ctx.moveTo(rx,m);ctx.lineTo(rx2,m);}else{const m=(rx+rx2)/2;ctx.moveTo(m,ry);ctx.lineTo(m,ry2);}ctx.stroke();}
 else{ctx.beginPath();if(w.axis==='x'){ctx.moveTo(rx,ry);ctx.lineTo(rx,ry2);ctx.moveTo(rx2,ry);ctx.lineTo(rx2,ry2);}else{ctx.moveTo(rx,ry);ctx.lineTo(rx2,ry);ctx.moveTo(rx,ry2);ctx.lineTo(rx2,ry2);}ctx.stroke();}
 if(o.id){ctx.font='bold 12px sans-serif';const tx=(rx+rx2)/2,ty=(ry+ry2)/2;const tw=ctx.measureText(o.id).width+8;ctx.fillStyle=o.kind==='window'?'#2f6f8f':'#9b4a22';ctx.fillRect(tx-tw/2,ty-8,tw,16);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(o.id,tx,ty+1);ctx.textAlign='left';ctx.textBaseline='alphabetic';}}
// room labels
const labelAt={master:[5.6,18.9],'bedroom-2':[19.2,9.6],'bedroom-3':[20.8,53.3],'bath-master':[3.6,25.6],'bath-common':[18.25,17.6],living:[13.6,36.2],kitchen:[8.1,43.2],store:[3.56,35.6],lobby:[22.9,24.3],lift:[23.75,18.9],stairs:[22.9,32.8],terrace:[7.9,52.5]};
for(const r of plan.rooms){const p=labelAt[r.id];if(!p)continue;const x=X(p[0]),y=Y(p[1]);ctx.textAlign='center';ctx.font='bold 17px sans-serif';const t1=r.name.toUpperCase(),t2=r.printed==='As drawn'?'':r.printed;const w=Math.max(ctx.measureText(t1).width,(ctx.font='13px sans-serif',ctx.measureText(t2).width))+14;ctx.fillStyle='rgba(255,255,255,.86)';ctx.fillRect(x-w/2,y-19,w,t2?40:26);ctx.fillStyle='#22201d';ctx.font='bold 17px sans-serif';ctx.fillText(t1,x,y);if(t2){ctx.font='13px sans-serif';ctx.fillStyle='#4b4740';ctx.fillText(t2,x,y+16);}ctx.textAlign='left';}
for(const v of plan.voids){const [a,b,c,e]=v.bounds;ctx.font='italic 12px sans-serif';ctx.fillStyle='#55524c';ctx.textAlign='center';const x=X((a+c)/2),y=Y((b+e)/2);ctx.fillStyle='rgba(255,255,255,.9)';const t='Shaft';ctx.fillRect(x-22,y-10,44,16);ctx.fillStyle='#55524c';ctx.fillText(t,x,y+2);ctx.textAlign='left';}
// orientation and scale
ctx.fillStyle='#22201d';ctx.font='bold 14px sans-serif';ctx.textAlign='center';ctx.fillText('REAR',X(13.5),M-34);ctx.fillText('FRONT',X(13.5),Y(PH)+40);ctx.textAlign='left';
const sbY=Y(PH)+56,sbX=X(0);for(let k=0;k<5;k++){ctx.fillStyle=k%2?'#fff':'#22201d';ctx.fillRect(sbX+k*S*2,sbY,S*2,8);}ctx.strokeStyle='#22201d';ctx.strokeRect(sbX,sbY,S*10,8);ctx.font='12px sans-serif';ctx.fillStyle='#22201d';ctx.fillText('0',sbX-3,sbY+22);ctx.fillText('10 ft (3,048 mm)',sbX+S*10-60,sbY+22);
// side panel
let sx=W+10,sy=M;const line=(t,f='14px sans-serif',c='#2c2a27',gap=21)=>{ctx.font=f;ctx.fillStyle=c;ctx.fillText(t,sx,sy);sy+=gap;};
line('JAIPUR HOME — FIRST FLOOR','bold 22px sans-serif','#22201d',30);line('Updated furnished interior layout','16px sans-serif','#4b4740',24);line('29 Nov 2026 · model state to D-050','13px sans-serif','#6d6a64',34);
line('HOW TO READ','bold 14px sans-serif','#22201d',22);
const key=[['#2c2a27','Wall / column (architect layout trace)'],['#6d6a64','Provisional wall (site check)'],['#9b4a22','Door opening (ID)'],['#2f6f8f','Window opening (ID)']];for(const [c,t] of key){ctx.fillStyle=c;ctx.fillRect(sx,sy-12,22,14);sx+=32;line(t);sx-=32;}
sy+=4;for(const t of ['Plan cut at 1,200 mm: furniture, counters and','the body of tall joinery are shown; lofts, upper','shutters, false ceilings and lights are omitted.','Colours follow the model finishes (lightened).','Doors shown closed; hinged swings not drawn.'])line(t,'13px sans-serif','#4b4740',18);
sy+=14;line('ROOM CONTENTS (CURRENT MODEL)','bold 14px sans-serif','#22201d',22);
const notes=[['Master bedroom','Bed group shifted towards gate; north wall: sliding wardrobes towards D2, mirror + stool by D1; hinged corner wardrobe by shaft; 450 mm bedsides on the wall (D-050); curved mirrored dressing unit with drawers and lit shelf tower (D-024–D-040).'],['Bedroom 2','3,135 mm wardrobe: two sliding lower leaves, hinged uppers, ~600 mm lit niche, 229 mm open slot; floating bedside; left bedside and study unit now on the wall (D-050).'],['Bedroom 3','Corner wardrobes aligned to bed base, 1,220 mm folding table, 610 mm continuous bridge loft (D-032); 350 mm bedsides clear of D8/D9 (D-050).'],['Living','Continuous L-sofa, rounded walnut table on plus-shaped base with four olive stools, washable rug, TV/puja wall, kitchen-facing counter with drawers, cupboard and stool (D-044), counter flush with the kitchen wall end (D-050).'],['Kitchen / dining','Modular platform with black-and-copper granite, concealed chimney, RO + matka shelf, fridge with upper storage to partition, lofts to platform depth incl. W8 loft to east wall (D-045–D-048).'],['Store','Five shelves raised by 2 ft (D-049), now wall to wall, 1,714 mm (D-050).'],['Baths','Master: open shower, wall tile to ceiling; common bath as drawn.'],['Lobby / stairs','Shoe rack; east up-flight kept, steps arriving from below (D-040).']];
const wrap=(t,max)=>{ctx.font='13px sans-serif';const ws=t.split(' '),out=[];let cur='';for(const w of ws){if(ctx.measureText(cur+' '+w).width>max&&cur){out.push(cur);cur=w;}else cur=cur?cur+' '+w:w;}out.push(cur);return out;};
for(const [h,t] of notes){line(h,'bold 13px sans-serif','#22201d',18);for(const l of wrap(t,SIDE-40))line(l,'13px sans-serif','#4b4740',17);sy+=6;}
sy+=10;line('HOLDS','bold 14px sans-serif','#9b4a22',22);for(const l of wrap('Concept / coordination drawing only. Not for construction. Room sizes are the architect layout printed sizes (10 Sep 2026). Site measurements, furniture clearances, structure, services and approvals remain open (incl. RFI-001, 009, 014, 015, 017, 018, 019, 022).',SIDE-40))line(l,'13px sans-serif','#4b4740',17);
const out=path.join(root,'renders/interior-layout-plan.png');fs.writeFileSync(out,cv.toBuffer('image/png'));
fs.writeFileSync(path.join(root,'model/interior-layout-plan-checks.json'),JSON.stringify({date:'2026-11-29',file:'renders/interior-layout-plan.png',glbSha256:crypto.createHash('sha256').update(raw).digest('hex'),planSha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'model/plan-geometry.json'))).digest('hex'),cutHeightMm:1200,meshesDrawn:meshCount,tallItemFootprints:hulls,size:[CW,H],method:'Orthographic CPU raster of the GLB clipped at 1,200 mm, walls/openings/labels from plan-geometry.json; not a dimensioned construction drawing'},null,2)+'\n');
console.log('Wrote',out,meshCount,'meshes',hulls,'footprints');
