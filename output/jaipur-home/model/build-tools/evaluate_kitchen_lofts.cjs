// Evaluate the D-047 platform-depth kitchen lofts from maintained source without WebGL.
const fs=require('fs'),path=require('path'),vm=require('vm');
const LOFT_NAMES=['RO loft','Rack loft','Cookware loft','Single chimney loft gate','Right-window-pane exhaust service cupboard','Other window-pane loft','Between-window lofts','W8 ceiling lofts'];
module.exports=function(T){
 const c=require('./evaluate_living_counter.cjs')(T).context,source=fs.readFileSync(path.resolve(__dirname,'../interior.js'),'utf8');
 const material=(name,mapped=false,bevel=false)=>{const m=new T.MeshStandardMaterial();m.name=name;m.userData={bevel,grain:false};if(mapped)m.map=new T.Texture();return m;};
 c.kitchenSand=material('Kitchen matte sand laminate',true,true);c.ivory=material('Washable warm chalk paint',true);c.metal=material('Brushed stainless steel');c.charcoal=material('Charcoal powder coat');
 c.kitchenStorage=[];c.kitchenFronts=[];c.kitchenDoorPivots=[];
 const slice=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);if(i<0||j<0)throw Error('Missing loft source section '+a);return source.slice(i,j)};
 const line=start=>{const l=source.split('\n').find(x=>x.startsWith(start));if(!l)throw Error('Missing line '+start);return l+'\n';};
 const before=new Set(c.building.children);
 vm.runInContext(line('const px=')+slice('const ceilingLevels=','};')+'};\n'+line('const kitchenWallCabinetDepth=')+slice('const K={counterTop','function kitchenCase(')+slice('function kitchenCase(','function liftFront(')+slice('function overhead(','const kc=')+line('const roW=')+slice('// D-047: every kitchen ceiling loft','// End D-047 loft block.')+';globalThis.loftLayout={carcassDepthFt:loftCarcassDepth,platformDepthFt:K.depth,westWallX:.75,windowWallZ:K.back,shutterProjectionFt:.055,tier:K.tier,ceiling:K.ceiling,upperCabinetDepthFt:K.wallDepth};',c);
 const units=c.building.children.filter(o=>!before.has(o)&&LOFT_NAMES.includes(o.name));
 if(units.length!==LOFT_NAMES.length)throw Error('Expected '+LOFT_NAMES.length+' lofts, got '+units.length);
 return {units,layout:c.loftLayout,names:LOFT_NAMES};
};
