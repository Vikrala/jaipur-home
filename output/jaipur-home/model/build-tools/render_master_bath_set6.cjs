// Verify the selected Set 6 Option 1 in the maintained model, capture direct
// views and export the complete GLB. The prior GLB's D5 open state is retained.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const {chromium}=require('/Users/kriti/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=path.resolve(__dirname,'../..');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist']});
 try{
  const page=await browser.newPage({viewport:{width:1500,height:1000},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('file://'+path.join(root,'walkthrough.html'));
  await page.waitForFunction(()=>window.JAIPUR_READY,null,{timeout:90000});
  const audit=await page.evaluate(()=>{
   const b=JAIPUR.building,all=[];b.traverse(o=>{if(o.isMesh)all.push(o);});
   const floor=b.getObjectByName('Master bathroom flooring');
   const focus=b.getObjectByName('Master Set 6 full focus wall behind shower and vanity');
   const overall=all.filter(o=>/^(Master Set 6 (east|WC-side)|Washing niche .* tiled wall)/.test(o.name));
   const wc=b.getObjectByName('Master WC'),cistern=wc?.getObjectByName('Concealed cistern tile enclosure');
   const shower=b.getObjectByName('Master shower'),vanity=b.getObjectByName('Master vanity');
   const fixtureMats=[];for(const group of [wc,shower,vanity])group?.traverse(o=>{if(o.isMesh)fixtureMats.push(o.material.name);});
   const commonFloor=b.getObjectByName('Common bathroom flooring');
   return {
    textureError:window.JAIPUR_MASTER_SET6_TILE_ERROR||null,
    floor:floor?.material.name,focus:focus?.material.name,
    focusRepeat:focus?.material.map?[focus.material.map.repeat.x,focus.material.map.repeat.y]:null,
    overallCount:overall.length,overallMaterials:[...new Set(overall.map(o=>o.material.name))],
    cistern:cistern?.material.name,shower:!!shower,vanity:!!vanity,
    fixtureMaterials:[...new Set(fixtureMats)],greenTiles:all.filter(o=>o.name==='Master shower vertical green tile').length,
    showerGlass:all.filter(o=>/master shower.*(screen|glass return|glass partition)/i.test(o.name)).map(o=>o.name),
    commonFloor:commonFloor?.material.name,
    commonFocusWalls:['Common bath Set 4 focus tile — full shower end wall','Common bath Set 4 focus tile — opposite end wall'].map(n=>b.getObjectByName(n)?.material.name),
   };
  });
  if(errors.length||audit.textureError||audit.floor!=='Master bath Set 6 pale beige floor tile, wet grip unverified'||audit.focus!=='Master bath Set 6 dark amber focus tile'||audit.focusRepeat?.[0]!==.5||audit.focusRepeat?.[1]!==.25||audit.overallCount!==8||audit.overallMaterials.length!==1||audit.overallMaterials[0]!=='Master bath Set 6 pale beige overall-wall tile'||audit.cistern!==audit.focus||!audit.shower||!audit.vanity||audit.greenTiles||audit.showerGlass.length||audit.fixtureMaterials.includes('Brushed brass')||audit.commonFloor!=='Common bath Set 4 pale blue floor tile, wet grip unverified'||audit.commonFocusWalls.some(n=>n!=='Common bath Set 4 deep blue focus tile'))throw Error('Master Set 6 audit failed: '+JSON.stringify({errors,audit}));
  await page.evaluate(()=>JAIPUR.setNight(false));
  const views=[['bath-master-entry','bath-master-set6-entry.png'],['bath-master-reverse','bath-master-set6-vanity.png'],['washing','bath-master-set6-washing-niche.png']];
  const images=[];
  for(const [id,file] of views){const uri=await page.evaluate(id=>JAIPUR.capture(id,1800,1200),id);const bytes=Buffer.from(uri.split(',')[1],'base64');fs.writeFileSync(path.join(root,'renders',file),bytes);images.push({id,file,size:bytes.length,sha256:hash(bytes)});}
  await page.evaluate(()=>{const d=JAIPUR.doorPivots.find(p=>p.id==='D5');d.open=true;d.hinge.rotation.y=d.openAngle;});
  const glbBase64=await page.evaluate(async()=>{const data=new Uint8Array(await JAIPUR.glb()),chunks=[],size=24576;for(let i=0;i<data.length;i+=size)chunks.push(btoa(String.fromCharCode(...data.subarray(i,i+size))));return chunks.join('');});
  const glb=Buffer.from(glbBase64,'base64');if(glb.toString('ascii',0,4)!=='glTF')throw Error('Invalid GLB header');
  fs.writeFileSync(path.join(root,'model/jaipur-first-floor.glb'),glb);
  const result={date:'2026-12-13',zone:'master bathroom',decision:'Set 6 Option 1',source:'model/interior.js',sourceSha256:hash(fs.readFileSync(path.join(root,'model/interior.js'))),walkthroughSha256:hash(fs.readFileSync(path.join(root,'walkthrough.html'))),glbSha256:hash(glb),glbBytes:glb.length,errors,audit,images,executionHold:'RFI-004/005/013: supplied tile sample, wet grip, waterproofing, falls, drain, wet-area electrical and geyser clearance'};
  fs.writeFileSync(path.join(root,'model/master-bath-set6-checks.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result,null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
