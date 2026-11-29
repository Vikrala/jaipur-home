// Evaluate the maintained counter and its real control handlers without WebGL.
const fs=require('fs'),path=require('path'),vm=require('vm');
module.exports=function evaluateLivingCounter(T,{controls=false}={}){
 const root=path.resolve(__dirname,'../..'),source=fs.readFileSync(path.join(root,'model/interior.js'),'utf8');
 const window={THREE:T};vm.runInNewContext(fs.readFileSync(path.join(root,'model/three-postfx.js'),'utf8'),{window,console});
 const material=(name,mapped=false,bevel=false,grain=false)=>{const m=new T.MeshStandardMaterial();m.name=name;m.userData={bevel,grain};if(mapped)m.map=new T.Texture();return m;};
 const context={T,FX:window.JAIPUR_FX,building:new T.Group(),geoCache:new Map(),realismOn:true,console,colliders:[],furniture:[],feature(){},oak:material('Walnut laminate',true,true,true),greige:material('Matte sand laminate',true,true),linen:material('Wipeable sand upholstery',true),metal:material('Brushed stainless steel'),charcoal:material('Charcoal powder coat'),warmLight:material('Warm diffused light'),masterBathMarble:material('Master washer sealed light marble slab'),glass:material('Clear shower glass')};
 context.collision=(name,x0,z0,x1,z1,h=10,type='wall')=>context.colliders.push({name,x0,z0,x1,z1,h,type});vm.createContext(context);
 function portion(start,end){const a=source.indexOf(start),b=source.indexOf(end,a);if(a<0||b<0)throw Error('Source boundary changed '+start);return source.slice(a,b);}
 vm.runInContext(source.split('\n').find(l=>l.startsWith('function uvScale('))+portion('function cylinder(','function lineTube(')+portion('function mesh(','// R-014: soft upholstery')+portion('const livingCounterLayout=','const livingOuter=')+portion('function buildLivingCounter(){','const livingCounter=buildLivingCounter();')+';globalThis.counter=buildLivingCounter();globalThis.layout=livingCounterLayout;',context);
 if(controls){
  const template=fs.readFileSync(path.join(root,'walkthrough.template.html'),'utf8'),nodes=new Map();
  for(const match of template.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)){const action=match[1].match(/data-action="([^"]+)"/);if(!action)continue;nodes.set('[data-action="'+action[1]+'"]',{textContent:match[2],attributes:{},listeners:{},setAttribute(k,v){this.attributes[k]=v;},addEventListener(k,fn){this.listeners[k]=fn;}});}
  nodes.set('[data-counter-status]',{textContent:''});context.nodes=nodes;context.root={querySelector:s=>nodes.get(s)||null};context.render=()=>{};context.go=id=>{context.selected=id;};
  vm.runInContext('const livingCounter=counter;'+portion('let counterStorageOpen=false,','let ironOpen=true;'),context);
 }
 return {building:context.building,counter:context.counter,layout:context.layout,colliders:context.colliders,nodes:context.nodes,setStorage:context.setLivingCounterStorage,setStools:context.setLivingCounterStools,context,selected:()=>context.selected};
};
