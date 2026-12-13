// Verify the corrected common-bath shower location and two blue end walls,
// capture actual-model views, and export the full maintained GLB.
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
   const floor=b.getObjectByName('Common bathroom flooring');
   const focus=b.getObjectByName('Common bath Set 4 focus tile — full shower end wall');
   const opposite=b.getObjectByName('Common bath Set 4 focus tile — opposite end wall');
   const walls=all.filter(o=>o.name.startsWith('Common bath Set 4 overall-wall tile'));
   const wc=b.getObjectByName('Common WC');
   const cistern=wc?.getObjectByName('Concealed cistern tile enclosure');
   const masterFloor=b.getObjectByName('Master bathroom flooring');
   const shower=b.getObjectByName('Common shower'),exhaust=all.filter(o=>o.name==='Exhaust fan frame').map(o=>o.parent).find(o=>o.position.x>16);
   return {textureError:window.JAIPUR_COMMON_SET4_TILE_ERROR||null,
    commonFloor:floor?.material.name,focus:focus?.material.name,opposite:opposite?.material.name,focusRepeat:focus?.material.map?[focus.material.map.repeat.x,focus.material.map.repeat.y]:null,
    overallWalls:walls.length,overallWallMaterials:[...new Set(walls.map(o=>o.material.name))],
    cistern:cistern?.material.name,masterFloor:masterFloor?.material.name,
    shower:!!shower,showerPosition:shower?[shower.position.x,shower.position.z]:null,showerRotation:shower?.rotation.y,
    exhaustPosition:exhaust?[exhaust.position.x,exhaust.position.z]:null,drain:!!b.getObjectByName('Floor drain'),
    glassNodes:all.filter(o=>/shower screen|glass partition|glass return/i.test(o.name)).map(o=>o.name),
    otherBathFocus:!!b.getObjectByName('Master shower vertical green tile')};
  });
  if(errors.length||audit.textureError||audit.focus!=='Common bath Set 4 deep blue focus tile'||audit.opposite!==audit.focus||audit.commonFloor!=='Common bath Set 4 pale blue floor tile, wet grip unverified'||audit.overallWalls!==6||audit.overallWallMaterials.length!==1||audit.cistern!=='Common bath Set 4 white cyan-veined overall-wall tile'||!audit.shower||!audit.exhaustPosition||Math.abs(audit.showerPosition[0]-20.255)>.01||Math.abs(audit.showerPosition[1]-audit.exhaustPosition[1])>.01||Math.abs(audit.showerRotation+Math.PI/2)>.01||audit.glassNodes.length||!audit.otherBathFocus)throw Error('Corrected Set 4 browser audit failed: '+JSON.stringify({errors,audit}));
  await page.evaluate(()=>JAIPUR.setNight(false));
  const views=[['bath-common-shower','bath-common-set4-corrected-shower.png'],['bath-common','bath-common-set4-corrected-opposite-wall.png']];
  const images=[];
  for(const [id,file] of views){const uri=await page.evaluate(id=>JAIPUR.capture(id,1800,1200),id);const bytes=Buffer.from(uri.split(',')[1],'base64');fs.writeFileSync(path.join(root,'renders',file),bytes);images.push({id,file,size:bytes.length,sha256:hash(bytes)});}
  // The prior static GLB leaves D5 open. Both inspection cameras close it for
  // unobstructed views, so restore that export state to preserve unrelated doors.
  await page.evaluate(()=>{const d=JAIPUR.doorPivots.find(p=>p.id==='D5');d.open=true;d.hinge.rotation.y=d.openAngle;});
  const glbBase64=await page.evaluate(async()=>{const data=new Uint8Array(await JAIPUR.glb()),chunks=[],size=24576;for(let i=0;i<data.length;i+=size)chunks.push(btoa(String.fromCharCode(...data.subarray(i,i+size))));return chunks.join('');});
  const glb=Buffer.from(glbBase64,'base64');if(glb.toString('ascii',0,4)!=='glTF')throw Error('Invalid GLB header');
  fs.writeFileSync(path.join(root,'model/jaipur-first-floor.glb'),glb);
  const result={date:'2026-12-13',zone:'common bathroom',decision:'Set 4 Option 1 — corrected shower position and both blue end walls',source:'model/interior.js',sourceSha256:hash(fs.readFileSync(path.join(root,'model/interior.js'))),walkthroughSha256:hash(fs.readFileSync(path.join(root,'walkthrough.html'))),glbSha256:hash(glb),glbBytes:glb.length,errors,audit,images,executionHold:'RFI-004: field measurements, waterproofing, falls, drain/threshold and wet grip of the selected floor tile'};
  fs.writeFileSync(path.join(root,'model/common-bath-set4-layout-correction-checks.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result,null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
