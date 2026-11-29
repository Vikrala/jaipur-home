const fs=require('fs'),path=require('path'),vm=require('vm');
module.exports=function(T){
 const c=require('./evaluate_living_counter.cjs')(T).context,source=fs.readFileSync(path.resolve(__dirname,'../interior.js'),'utf8');
 c.mat=(name,color,roughness=1,metalness=0)=>{const m=new T.MeshStandardMaterial({color,roughness,metalness});m.name=name;m.userData={};return m;};
 c.K={westStart:(711-74.88)/16,depth:2.25,ceiling:9.62,wallBottom:5.10,counterTop:2.96};c.roW=((755.6-74.88)/16-3.30/2)-c.K.westStart;
 vm.runInContext(source.slice(source.indexOf('function lineTube('),source.indexOf('function polyPlane('))+source.slice(source.indexOf('const kitchenPartitionPotLayout='),source.indexOf('// D-036: approved walnut counter'))+';globalThis.addition=kitchenPartitionPot;',c);
 c.porcelain=c.mat('Terracotta pottery','#b27659',.88);c.soil=c.mat('Plant soil','#3d362a');c.leaf=c.mat('Muted foliage','#68744d',.99);c.white=c.mat('White ceramic','#f1f0e9',.14);
 vm.runInContext(source.split('\n').find(l=>l.startsWith('function plant('))+source.slice(source.indexOf('const kitchenDecor=new T.Group();'),source.indexOf('// Warm task lighting'))+';globalThis.decor=kitchenDecor;',c);
 return {...c.addition,decor:c.decor};
};
