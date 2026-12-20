// Inspect the street body in the main city camera at desktop and mobile display scaling.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {installedPlaywright,chromiumExecutable,serveDirectory} from './browser-harness.mjs';
import {silenceBrowserAudio} from './browser-diagnostics.mjs';

const root=process.argv[2]||'output/site',live=process.argv.includes('--live'),before=process.argv.includes('--baseline');
const out='output/playwright/detail-'+(before?'before':live?'live':'after');
mkdirSync(out,{recursive:true});
const {chromium}=installedPlaywright();
const browser=await chromium.launch({executablePath:chromiumExecutable(chromium),headless:true,
 args:['--mute-audio','--enable-unsafe-swiftshader']});
const server=live?null:await serveDirectory(root),errors=[],report=[];
// A slow machine can step down between two conversations. Check both
// dimensions against the actual tier, including the return to normal play.
function checkBuffer({vw,vh,dpr,w,h,compact,pressure},closeup){
 assert.ok([0,1,2].includes(pressure));
 const caps=closeup?[compact?820000:2400000,820000,540000]:
   [compact?540000:1600000,compact?360000:540000,230400];
 const ratio=Math.min(dpr,closeup?3:1,Math.sqrt(caps[pressure]/(vw*vh)));
 assert.deepEqual([w,h],[Math.floor(vw*ratio),Math.floor(vh*ratio)]);
}
function readBuffer(){
 const {width:w,height:h}=lens.renderer.domElement;
 const {compact,pressure=0}=GermanyAssetQueue;
 return {vw:innerWidth,vh:innerHeight,dpr:devicePixelRatio,w,h,compact,pressure};
}
try{
 for(const mobile of [false,true]){
  const page=await browser.newPage(mobile?{isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:3}:
    {viewport:{width:1096,height:616},deviceScaleFactor:1.75});
  await page.addInitScript(silenceBrowserAudio);
  const requests=[];
  page.on('request',req=>{if(req.url().includes('/closeups/'))requests.push(req.url())});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(/Shader Error|VALIDATE_STATUS/.test(m.text()))errors.push(m.text())});
  if(!live)await page.route('https://**',route=>route.abort());
  for(const [file,mark,access] of [
   ['game.js','requestAnimationFrame(loop);\n})();','window.city={state,npcs,player,nextDialogue,openDialogue,stopSpeech,policeContact,getConversationActor,requestCharacterReaction};'],
   ['world3d.js','window.Germany3D={','window.lens={camera,renderer,policePaint,speakerMesh,registeredStreetPaint,scene,playerMesh,conversationVelocity};']
  ]){
   const code=readFileSync(join(root,file),'utf8').replace(/\r\n/g,'\n');
   assert.ok(code.includes(mark),file);
   await page.route('**/'+file+'*',async route=>{
    const response=await route.fetch(),body=(await response.text()).replace(/\r\n/g,'\n');
    if(body!==code)errors.push(file+' differs from build');
    // Hold silent fixture lines through the eight-frame pose check on slow GPUs.
    const held=file==='game.js'?body.replace('placement==="law"?8500:', 'options.family==="dialogue"?60000:placement==="law"?8500:'):body;
    await route.fulfill({response,body:held.replace(mark,access+mark)});
   });
  }
  const wait=fn=>page.waitForFunction(fn,null,{timeout:90000});
  const base=server?.url||'https://germanysimulator.de/';
  await page.goto(mobile?new URL('3d.html?detail=1#test',base).href:base,{waitUntil:'domcontentloaded'});
  await wait(()=>window.Germany3D?.startupReady&&window.city&&!document.body.classList.contains('preloading'));
  if(mobile)assert.equal(new URL(page.url()).search+new URL(page.url()).hash,'?detail=1#test');
  await page.keyboard.press('s');await wait(()=>city.state.dialogue);
  await page.evaluate(()=>{
   city.state.voiceOn=false;city.state.subtitlesOn=false;city.stopSpeech();
   for(let n=0;city.state.dialogue&&n<16;n++)city.nextDialogue(true);
  });
  const button=page.locator('#campaign-paper[open] [data-decision="continue"]');
  if(mobile)await button.tap();else await button.click();
  await page.evaluate(async()=>{if(document.fullscreenElement)await document.exitFullscreen()});
  await wait(()=>!city.state.modal&&!city.state.dialogue);
  assert.equal(requests.length,0);
  if(!before)checkBuffer(await page.evaluate(readBuffer),false);
  for(const role of ['ticket','warning','resident','missing']){
   if(role==='missing')await page.route('**/closeups/**',route=>route.abort());
   await page.evaluate(role=>{
    const {player,state}=city;
    if(role==='resident'){
     const n=city.npcs.find(a=>a.voiceId==='stadt-klaus-dieter-klein');
     Object.assign(player,{x:n.x+45,y:n.y+36});
     if(city.requestCharacterReaction(n,['working','waiting']))state.characterSpeaker=n;
     city.openDialogue(n.name,['Guten Tag!'],'!',null,n.voiceId,null,false,false,n);
    }else{
     state.wanted=role==='ticket'?2:1;state.policeContactCooldown=0;
     city.policeContact({x:player.x-24,y:player.y+7,facing:0,phase:0,policeVariant:role==='warning'?'female':'male'});
    }
   },role);
   await wait(()=>lens.camera.zoom>4&&lens.conversationVelocity.length()<.05&&lens.speakerMesh(city.getConversationActor())?.visible);
   if(!before&&role!=='missing'&&role!=='resident')await wait(()=>lens.speakerMesh(city.getConversationActor()).userData.closeup);
   if(role!=='resident'){
    if(!mobile)await wait(()=>lens.camera.zoom>3.18);
    // Sample a complete cycle in actual game updates, including the planted hold.
    await page.evaluate(()=>{window.keysSeen=new Map()});
    await wait(()=>{
     const pose=lens.policePaint.inspect().actors.find(a=>a.pose?.row>=5)?.pose;
     const mesh=lens.speakerMesh(city.getConversationActor()),uv=mesh.geometry.attributes.uv;
     if(pose)keysSeen.set(pose.frame,[uv.getX(0),uv.getY(0),mesh.position.y,pose.moving]);
     if(keysSeen.size<8||pose?.frame!==2)return false;
     // After observing the full real-time cycle, hold only its clock during
     // PNG capture so a slow software renderer also shows the outstretched hand.
     const update=lens.policePaint.update;
     lens.policePaint.update=(actor,options)=>update(actor,{...options,dt:0});
     window.resumeGesture=()=>{lens.policePaint.update=update};
     return true;
    });
   }else await wait(()=>{
    const image=lens.speakerMesh(city.getConversationActor())?.material.map.image;
    return image?.width===1024&&image.height===1280;
   });
   const data=await page.evaluate(()=>{
    const actor=city.getConversationActor(),mesh=lens.speakerMesh(actor);
    const uv=mesh.geometry.attributes.uv,t=mesh.material.map.image;
    if(mesh.parent.parent!==lens.scene||!mesh.parent.visible||!lens.playerMesh.visible||Germany3D.quizPortrait.active)
     throw Error('Expected only the live city bodies during speech');
    const p=lens.policePaint.inspect().actors.find(a=>a.pose?.row>=5);
    const axis=mesh.position.clone().set(actor.x-city.player.x,0,actor.y-city.player.y).normalize();
    const facing=body=>body.getWorldDirection(axis.clone()).setY(0).normalize().dot(axis);
    const result={playerFacing:facing(lens.playerMesh),speakerFacing:-facing(mesh),vw:innerWidth,vh:innerHeight,dpr:devicePixelRatio,w:lens.renderer.domElement.width,
     h:lens.renderer.domElement.height,zoom:lens.camera.zoom,detail:mesh.userData.closeup||null,
     compact:window.GermanyAssetQueue?.compact,pressure:window.GermanyAssetQueue?.pressure??0,
     map:[t.width,t.height],cell:Math.round(t.height*Math.abs(uv.getY(0)-uv.getY(2))),
     actor:lens.registeredStreetPaint(actor)||'patrol-'+actor.policeVariant,source:t.width,
     pose:p?.pose,keys:p?Object.fromEntries(keysSeen):undefined};
    return result;
   });
   const label=(mobile?'phone-':'desktop-')+role;
   console.log(label,JSON.stringify({...data,keys:undefined}));report.push({label,...data});
   await page.screenshot({path:join(out,label+'.png')});
   if(!before){
    assert.ok(data.playerFacing>.999&&data.speakerFacing>.999,label+' reciprocal bearing');
    checkBuffer(data,true);
    if(!mobile&&!data.compact&&!data.pressure)assert.deepEqual([data.w,data.h],[1918,1078]);
    if(role==='missing'){
     assert.equal(data.detail,null);assert.equal(data.cell,mobile||data.compact?144:192);
    }else if(role==='resident'){
     assert.equal(data.actor,'stadt-klaus-dieter-klein');
     assert.deepEqual(data.map,[1024,1280]);
    }
    else {
     assert.ok(data.cell===768&&data.detail===data.actor);
     const hold=role==='ticket'?3:2;
     for(const [frame,key] of [0,1,hold,hold,hold,1,0,0].entries()){
      assert.deepEqual(data.keys[frame],[key%2/2,1-(key>>1)/2,data.keys[0][2],false]);
     }
    }
   }
   if(mobile&&role==='ticket'){
    await page.setViewportSize({width:844,height:390});
    await wait(()=>lens.renderer.domElement.width>lens.renderer.domElement.height);
    await page.screenshot({path:join(out,'landscape-ticket.png')});
    await page.setViewportSize({width:390,height:844});
   }
   await page.evaluate(()=>{window.resumeGesture?.();city.nextDialogue(true)});
   await wait(()=>!city.state.dialogue&&!city.getConversationActor());
   await wait(()=>lens.camera.zoom<1.04);
   if(!before)checkBuffer(await page.evaluate(readBuffer),false);
   assert.ok(await page.evaluate(()=>lens.policePaint.inspect().resources.every(r=>!r.key.startsWith('close-'))));
  }
  await page.close();
 }
 assert.deepEqual(errors,[]);
}finally{
 writeFileSync(join(out,'report.json'),JSON.stringify({report,errors},null,2));
 await browser.close();await server?.close();
}
