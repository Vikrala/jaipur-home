// Source-evaluated D-043 ceiling and fan/lighting fixtures, no WebGL required.
const fs=require('fs'),path=require('path'),vm=require('vm');
module.exports=function evaluateBedroom2Ceiling(T){
 const root=path.resolve(__dirname,'../..'),source=fs.readFileSync(path.join(root,'model/interior.js'),'utf8'),window={THREE:T};vm.runInNewContext(fs.readFileSync(path.join(root,'model/three-postfx.js'),'utf8'),{window,console});
 const material=(name,color,roughness=.7,metalness=0,extra={})=>{const m=new T.MeshStandardMaterial({color,roughness,metalness,...extra});m.name=name;m.userData={};return m;};
 const building=new T.Group(),ceilings=new T.Group();building.add(ceilings);
 const context={T,FX:window.JAIPUR_FX,building,ceilings,scene:new T.Group(),roomLights:[],geoCache:new Map(),realismOn:true,feature(){},px:p=>(p-192.36)/16,pz:p=>(p-74.88)/16,mat:material,
 falseCeilingPaint:material('Matte white gypsum false ceiling','#ffffff',1),charcoal:material('Charcoal powder coat','#383b38',.66,.25),greige:material('Matte sand laminate','#dfd1bc',1),trim:material('Ivory skirting and trim','#d8d1c4',1),warmLight:material('Warm diffused light','#ffedd3',.4,0,{emissive:'#ffe1af',emissiveIntensity:1.6})};
 context.greige.map=new T.Texture();context.greige.userData.bevel=true;context.trim.map=new T.Texture();vm.createContext(context);
 function portion(a,b){const i=source.indexOf(a),j=source.indexOf(b,i);if(i<0||j<0)throw Error('Source boundary changed '+a);return source.slice(i,j);}
 vm.runInContext(source.split('\n').find(l=>l.startsWith('function uvScale('))+portion('function mesh(','// R-014: soft upholstery')+portion('function cylinder(','function sphere(')+portion('function ceilingPath(','function roundedCeilingBand(')+portion('const bedroom2CeilingTrace=','// Bedroom 3: two stepped')+portion('function buildBedroom2CeilingFixtures(){','// BEDROOM 3: dusty blue;')+';globalThis.b2Ceiling=bedroom2Ceiling;globalThis.fixtures=bedroom2CeilingFixtures;globalThis.layout=bedroom2CeilingLayout;',context);
 return {ceiling:context.b2Ceiling,fixtures:context.fixtures,layout:context.layout,source,lights:context.roomLights};
};
