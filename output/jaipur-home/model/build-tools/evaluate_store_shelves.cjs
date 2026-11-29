// Evaluate the D-049 store shelves (shelves, containers, lids, labels) from maintained source without WebGL.
const fs=require('fs'),path=require('path'),vm=require('vm');
module.exports=function(T){
 const c=require('./evaluate_living_counter.cjs')(T).context,source=fs.readFileSync(path.resolve(__dirname,'../interior.js'),'utf8');
 const material=(name,mapped=false,bevel=false)=>{const m=new T.MeshStandardMaterial();m.name=name;m.userData={bevel,grain:false};if(mapped)m.map=new T.Texture();return m;};
 c.ivory=material('Washable warm chalk paint',true);c.white=material('White ceramic');
 const line=start=>{const l=source.split('\n').find(x=>x.startsWith(start));if(!l)throw Error('Missing line '+start);return l+'\n';};
 const a=source.indexOf("const store=new T.Group();"),b=source.indexOf("ceilingLight('store'",a);if(a<0||b<0)throw Error('Store source boundary changed');
 vm.runInContext(line('const px=')+source.slice(a,b)+';globalThis.storeGroup=store;',c);
 return {group:c.storeGroup,layout:c.storeGroup.userData};
};
