// Rendered integration smoke. No runtime test API. Travel is positioned and
// the interview receipt + completed introductions are supplied. The paired
// office and JWD tests exercise those producers separately.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {silenceBrowserAudio} from './browser-diagnostics.mjs';
import {installedPlaywright,chromiumExecutable,serveDirectory} from './browser-harness.mjs';
const {chromium}=installedPlaywright(),output='output/three-days/city';
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({executablePath:chromiumExecutable(chromium),headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']});
const server=await serveDirectory('.'),errors=[],results=[];
try{
 const page=await browser.newPage({viewport:{width:960,height:640}});
 await page.addInitScript(silenceBrowserAudio);
 page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
 await page.route('https://**',route=>route.abort());
 const code=readFileSync('game.js','utf8').replace(/\r\n/g,'\n');
 const seam='requestAnimationFrame(loop);\n})();';assert.ok(code.includes(seam));
 await page.route('**/game.js*',r=>r.fulfill({contentType:'text/javascript; charset=utf-8',body:code.replace(seam,
  'window.city={state,jwd,player,interact,currentMission,getMissionWaypoint,updateHud,nextDialogue,awardAnmeldung,showForm,buildings,updateJwd,normObjects,cityClock,updateCitySimulation,stopSpeech,clearInput,inspectStreet,interactBuilding,cityInteractionTarget};'+seam)}));
 const check=fn=>page.waitForFunction(fn,null,{timeout:90000});
 const shot=async label=>{await page.waitForTimeout(500);await page.screenshot({path:join(output,label+'.png')})};
 const press=async key=>{
  const button=page.locator('#campaign-paper[open] [data-decision="'+key+'"]');
  await button.click({timeout:30000});
 };
 const clear=async()=>page.evaluate(()=>{
  for(let n=0;city.state.dialogue&&n<16;n++)city.nextDialogue(true);
 });
 const waitCity=()=>check(()=>!city.state.modal&&!city.state.dialogue&&!Germany3D.levelTransition?.active);
 const board=async(label,count,next)=>{
  await waitCity();
  await page.locator('#file-toggle').click();
  await check(()=>GermanyHUD.paused&&document.getElementById('case-file').open);
  assert.equal(await page.locator('#task-count').textContent(),count);
  assert.equal(await page.locator('#task-rows [data-state="done"]').count(),parseInt(count));
  assert.deepEqual(await page.locator('#task-rows [aria-current="step"]').evaluateAll(els=>els.map(el=>el.dataset.task)),next?[next]:[]);
  await shot(label);
  assert.ok(await page.locator('#task-rows li span').evaluateAll(nodes=>nodes.every(el=>el.dataset.measurement==='pretext-0.0.9'&&el.scrollWidth<=el.clientWidth+1)));
  await page.keyboard.press('Escape');
  await check(()=>!GermanyHUD.paused);
 };
 const submit=async()=>{
  await check(()=>!document.getElementById('form-modal').hidden);
  await page.evaluate(()=>{
   const form=document.querySelector('#bureaucracy-form');
   for(const input of form.querySelectorAll('input,select')){
    if(input.type==='checkbox')input.checked=true;
    else if(input.options)input.selectedIndex=1;
    else input.value='Muster';
   }
   if(!form.checkValidity())throw Error('Incomplete form');
   form.requestSubmit();
  });
 };
 const office=async(id,option)=>{
  await waitCity();
  const next=await page.evaluate(id=>{
   const c=city,b=c.buildings.find(o=>o.id===id);
   Object.assign(c.player,{x:b.doorX,y:b.doorY+45});
   c.updateJwd(.02);c.updateHud();
   const target=c.currentMission().target,way=c.getMissionWaypoint()?.id;
   if(c.cityInteractionTarget()?.object!==b)throw Error('Door blocked: '+id);
   c.interact();return {target,way};
  },id);
  console.log(id,next);assert.equal(next.target,id);assert.equal(next.way,id);
  await check(()=>city.state.dialogue||document.querySelector('#campaign-paper[open]'));
  await clear();
  if(option){await press(option);await submit()}
  else if(await page.locator('#campaign-paper[open]').count())await press('ok');
 };
 const home=async()=>{
  await waitCity();
  await page.evaluate(()=>{
   const c=city,b=c.buildings.find(o=>o.id==='jwd-home');
   Object.assign(c.player,{x:b.doorX,y:b.doorY+45});
   c.interact();
  });
 };
 try{
  await page.goto(server.url,{waitUntil:'domcontentloaded'});
  await check(()=>window.Germany3D?.startupReady&&window.city&&!document.body.classList.contains('preloading'));
  await page.keyboard.press('s');await check(()=>city.state.dialogue);
  await page.evaluate(()=>{city.state.voiceOn=false;city.stopSpeech()});
  await clear();await shot('day-1');await press('continue');await waitCity();
  if(await page.evaluate(()=>!!document.fullscreenElement))await page.evaluate(()=>document.exitFullscreen());
  await page.keyboard.press('m');await check(()=>GermanyHUD.paused);
  assert.ok(await page.evaluate(()=>{const t=city.state.minutes;city.updateCitySimulation(2);return city.state.minutes===t}));
  await page.locator('[data-file-page="tage"]').click();await shot('file');await page.keyboard.press('m');
  await check(()=>!GermanyHUD.paused);await board('board-start','0/4','ticket');
  await page.evaluate(()=>{city.awardAnmeldung({name:'Erika Muster',housing:'withheld',detours:3,callDisposition:'corrected'});city.showForm('a38')});
  await page.locator('#form-defer').click();
  await board('board-a38','2/4','a38');
  await page.evaluate(()=>{
   const c=city,b=c.buildings.find(o=>o.id==='buergeramt');
   Object.assign(c.player,{x:b.doorX,y:b.doorY+45});c.interact();
  });
  await submit();await clear();await home();await clear();
  assert.equal(await page.evaluate(()=>city.jwd.visited),true);
  await board('board-close','4/4',null);
  await home();await press('board');await check(()=>GermanyHUD.paused);
  assert.equal(await page.locator('#task-stamp').textContent(),'Erledigt');
  await page.locator('#file-close').click();await check(()=>!GermanyHUD.paused);
  assert.equal(await page.evaluate(()=>city.state.day),1);
  await home();await press('finish');await shot('early-close');await press('next');await press('continue');await waitCity();
  await page.evaluate(()=>{
   const c=city;
   for(const [role,key] of [['swabian','protect'],['parent','unsigned'],['hartmut','played'],['watcher','swap']]){
    GermanyCampaign.choose(c.state.campaign,role,key,c.state.minutes);
    if(role!=='hartmut')c.jwd.met.add('jwd-'+role);
   }
   c.updateHud();
  });
  await board('board-swap','1/4','wohnung');
  await home();await press('fulfil');
  await office('hausverwaltung','dispute');await office('buergeramt','WGB-88/W');await office('finanzamt','F-64');
  await waitCity();await page.evaluate(()=>{city.state.minutes=1319.999});
  await press('next');await shot('day-3');await press('continue');
  await office('krankenkasse','F-64');await waitCity();
  for(const type of ['bin','chairs','hedge']){
   const target=await page.evaluate(type=>{
    const c=city,o=c.normObjects.find(n=>n.type===type);
    Object.assign(c.player,{x:o.x,y:o.y+64});
    const next=c.getMissionWaypoint()?.id;
    if(c.cityInteractionTarget()?.object!==o)throw Error('Inspection blocked: '+type);
    c.interact();return next;
   },type);
   assert.equal(target,'stadtbild-'+type);
   await press(type==='hedge'?'exception':'fix');
  }
  await board('board-checks','1/5','stadtbild');
  await office('stadtbild');await office('auslaender','Gegenanzeige');await office('auslaender','dienst');
  await press('take');await page.waitForTimeout(1100);
  for(const [width,height,zoom] of [[960,640,1],[320,568,1],[844,390,1],[390,844,1],[960,640,2]]){
   await page.setViewportSize({width,height});
   await page.evaluate(z=>{document.documentElement.style.zoom=String(z);GermanyHUD.refresh()},zoom);
   await page.waitForTimeout(900);
   const layout=await page.evaluate(()=>{
    const sheet=document.querySelector('#campaign-paper'),r=sheet.getBoundingClientRect();
    const fits=[...sheet.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+1&&b.dataset.measurement==='pretext-0.0.9');
    return {fits,left:r.left,right:r.right,top:r.top,bottom:r.bottom,scroll:sheet.scrollHeight-sheet.clientHeight};
   });
   results.push({width,height,zoom,layout});console.log('desk',results.at(-1));await shot('desk-'+width+'-'+zoom);
   assert.ok(layout.fits&&layout.left>=-1&&layout.right<=width+1&&layout.bottom<=height+1&&layout.scroll<=1);
  }
  await page.evaluate(()=>document.documentElement.style.zoom='1');
  await press('admit');await check(()=>city.state.gameOver);await shot('admit');
  assert.equal(await page.locator('#end-title').textContent(),'Der gute Nachbar');
  await page.locator('#restart').click();
  await check(()=>window.Germany3D?.startupReady&&window.city&&!document.body.classList.contains('preloading')&&!city.state.gameOver);
  assert.deepEqual(await page.evaluate(()=>[city.state.day,city.state.mission,city.state.forms,city.jwd.met.size,city.state.campaign.desk,city.state.campaign.housing]),[1,0,0,0,null,null]);
  assert.deepEqual(errors,[]);console.log('PASS · supplied interview and tours, seven actual form receipts, three inspections, final desk, checklist, form deferral and replay');
 }catch(e){
  await shot('failure');
  console.error(await page.evaluate(()=>[window.city?.state.mission,window.city?.state.day,window.city?.currentMission(),document.body.innerText.slice(0,480)]));
  throw e;
 }
}finally{
 writeFileSync(join(output,'layout.json'),JSON.stringify({results,errors},null,2));
 await browser.close();await server.close();
}
