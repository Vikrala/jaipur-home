// Evaluate the maintained Bedroom 3 geometry with the same primitive/UV/bevel helpers, without WebGL.
const fs=require('fs'),path=require('path'),vm=require('vm');
module.exports=function evaluateBedroom3(T,{controls=false}={}){
 const root=path.resolve(__dirname,'../..'),source=fs.readFileSync(path.join(root,'model/interior.js'),'utf8');
 const window={THREE:T};vm.runInNewContext(fs.readFileSync(path.join(root,'model/three-postfx.js'),'utf8'),{window,console});
 const material=(name,mapped=false,bevel=false,grain=false)=>{const m=new T.MeshStandardMaterial();m.name=name;m.userData={bevel,grain};if(mapped)m.map=new T.Texture();return m;};
 const context={T,FX:window.JAIPUR_FX,building:new T.Group(),geoCache:new Map(),realismOn:true,console,
  px:p=>(p-192.36)/16,pz:p=>(p-74.88)/16,colliders:[],furniture:[],feature(){},
  taupe:material('Dusty blue laminate',true,true),oak:material('Walnut laminate',true,true,true),
  greige:material('Matte sand laminate',true,true),mirror:material('Mirror silver'),linen:material('Wipeable sand upholstery',true),metal:material('Brushed stainless steel'),charcoal:material('Charcoal powder coat'),
  warmLight:material('Warm diffused light'),white:material('White ceramic'),trim:material('Ivory skirting and trim'),granite:material('Sealed dark granite',true)};
 context.roomAt=()=>'bedroom-3';context.ceilingLevels={'bedroom-3':9.78};
 context.mat=(name)=>material(name,true);context.pbr=()=>({});context.TX={linen:{}};
 context.collision=(name,x0,z0,x1,z1,h=10,type='wall')=>context.colliders.push({name,x0,z0,x1,z1,h,type});
 vm.createContext(context);
 function portion(start,end){const a=source.indexOf(start),b=source.indexOf(end,a);if(a<0||b<0)throw Error('Source boundary changed '+start);return source.slice(a,b);}
 vm.runInContext(source.split('\n').find(l=>l.startsWith('function uvScale('))+portion('function cylinder(','function sphere(')+portion('function curtain(','function art(')+portion('function mesh(','// R-014: soft upholstery')+
  portion('function fan(','function ceilingPendantCluster(')+portion('function cabinet(','function bedside(')+portion('function switchPanel(','function sofaControlPanel(')+
  portion('const bedroom3Layout=','const bedroom3CeilingClearZones=')+
  portion('function buildBedroom3Joinery(){','const bedroom3Joinery=buildBedroom3Joinery();')+
  ';globalThis.joinery=buildBedroom3Joinery();globalThis.layout=bedroom3Layout;'+
  portion('const b3Curtain=','art(px(446),5.0,pz(830)')+portion('function buildBedroom3Fan(){','function sofaRun('),context);
 if(controls){
  const template=fs.readFileSync(path.join(root,'walkthrough.template.html'),'utf8'),nodes=new Map();
  for(const match of template.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)){const action=match[1].match(/data-action="([^"]+)"/);if(!action)continue;nodes.set('[data-action="'+action[1]+'"]',{textContent:match[2],disabled:/\bdisabled\b/.test(match[1]),attributes:{},listeners:{},setAttribute(k,v){this.attributes[k]=v;},addEventListener(k,fn){this.listeners[k]=fn;}});}
  nodes.set('[data-b3-door-status]',{textContent:''});
  context.controlNodes=nodes;context.selected='bedroom-3-ceiling';context.go=id=>{context.selected=id;};context.root={querySelector:selector=>nodes.get(selector)||null};context.render=()=>{};
  vm.runInContext('const bedroom3Joinery=joinery;const {ironGroup,ironLeaf,ironLegs,ironCollider,ironZ,ironLen,ironDepth,ironTop,ironHingeX}=joinery;'+portion('let ironOpen=true;','function setPoojaOpen('),context);
 }
 return {building:context.building,joinery:context.joinery,layout:context.layout,colliders:context.colliders,furniture:context.furniture,setIronTable:context.setIronTable,setBedroom3Lofts:context.setBedroom3Lofts,setBedroom3Wardrobes:context.setBedroom3Wardrobes,setBedroom3Mirror:context.setBedroom3Mirror,controlNodes:context.controlNodes,selectedView:()=>context.selected};
};
