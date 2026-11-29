// Evaluate the two authorised fridge-bay units from maintained source without WebGL.
const fs=require('fs'),path=require('path'),vm=require('vm');
module.exports=function(T){
 const c=require('./evaluate_living_counter.cjs')(T).context,source=fs.readFileSync(path.resolve(__dirname,'../interior.js'),'utf8');
 const material=(name,mapped=false,bevel=false)=>{const m=new T.MeshStandardMaterial();m.name=name;m.userData={bevel,grain:false};if(mapped)m.map=new T.Texture();return m;};
 c.kitchenSand=material('Kitchen matte sand laminate',true,true);c.ivory=material('Washable warm chalk paint',true);c.metal=material('Brushed stainless steel');c.charcoal=material('Charcoal powder coat');
 c.K={wallDepth:1.20,depth:2.25,westStart:(711-74.88)/16,wallBottom:5.10,tier:8.25,ceiling:9.62};c.wallX=.75+c.K.wallDepth/2;c.kitchenModules=[];c.kitchenStorage=[];c.kitchenFronts=[];
 const slice=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);if(i<0||j<0)throw Error('Missing fridge source section');return source.slice(i,j)};
 vm.runInContext(slice('function kitchenCase(','function liftFront(')+slice('function overhead(','const kc=')+slice('// D-046: fill the wall-to-marble-partition fridge bay;',"overhead('RO corner upper cupboard'")+';globalThis.fridgeUnits=building.children.filter(o=>o.name===\'Fridge upper storage\'||o.name===\'Fridge ceiling loft\');globalThis.fridgeLayout={wallZ:fridgeBayWallZ,partitionFaceZ:fridgeBayPartitionZ,widthFt:fridgeBayWidth,upperDepthFt:K.wallDepth,loftDepthFt:K.depth,loftCarcassDepthFt:fridgeLoftCarcassDepth};',c);
 return {units:c.fridgeUnits,layout:c.fridgeLayout};
};
