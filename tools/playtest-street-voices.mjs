// Test-only access inside the fetched game closure. Use the actual broker, decoder and HUD.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {installedPlaywright,chromiumExecutable,serveDirectory} from './browser-harness.mjs';
import {silenceBrowserAudio} from './browser-diagnostics.mjs';

const root='output/site',live=process.argv.includes('--live'),out='output/playwright/street-'+(live?'live':'package');
mkdirSync(out,{recursive:true});
const {chromium}=installedPlaywright();
const browser=await chromium.launch({executablePath:chromiumExecutable(chromium),headless:true,
 args:['--mute-audio','--enable-unsafe-swiftshader']});
const server=live?null:await serveDirectory(root);
const url=server?.url||'https://germanysimulator.de/';
const errors=[];
try{
 const page=await browser.newPage({viewport:{width:1080,height:720},hasTouch:true});
 await page.addInitScript(silenceBrowserAudio);
 page.on('pageerror',err=>errors.push(err.message));
 const seam='requestAnimationFrame(loop);\n})();';
 const expected=readFileSync(join(root,'game.js'),'utf8').replace(/\r\n/g,'\n');
 assert.ok(expected.includes(seam));
 await page.route('**/game.js*',async route=>{
  const response=await route.fetch(),body=(await response.text()).replace(/\r\n/g,'\n');
  if(body!==expected)errors.push('Game script differs from build');
  await route.fulfill({response,body:body.replace(seam,
   'window.probe={state,player,npcs,turf,lawnWitnesses,eligibleWitness,approachLawnWitness,stopSpeech,nextDialogue,speak,getStreetSpeech,get item(){return activeStimulus},get source(){return recordedSpeechSource}};'+seam)});
 });
 const wait=fn=>page.waitForFunction(fn,null,{timeout:90000});
 await page.goto(live?url:new URL('3d.html?voiceTest=1#street',url).href,{waitUntil:'domcontentloaded'});
 await wait(()=>window.Germany3D?.startupReady&&window.probe&&!document.body.classList.contains('preloading'));
 assert.equal(new URL(page.url()).search,live?'':'?voiceTest=1');
 assert.equal(new URL(page.url()).hash,live?'':'#street');
 assert.equal(new URL(page.url()).pathname,live?'/':'/index.html');
 await page.keyboard.press('s');
 await wait(()=>probe.state.dialogue);
 await page.evaluate(()=>{
  probe.state.voiceOn=false;probe.stopSpeech();
  for(let n=0;probe.state.dialogue&&n<16;n++)probe.nextDialogue(true);
 });
 await page.locator('#campaign-paper[open] [data-decision="continue"]').tap();
 await wait(()=>!probe.state.modal&&!probe.state.dialogue);
 await page.evaluate(async()=>{
  if(document.fullscreenElement)await document.exitFullscreen();
  const p=probe;
  p.people=p.npcs.filter(n=>p.eligibleWitness(n)&&n.voiceId)
   .filter((n,i,all)=>all.findIndex(a=>a.voiceId===n.voiceId)===i);
  if(p.people.length<3)throw Error('Missing eligible witnesses');
  p.call=(index,enabled)=>{
   p.stopSpeech();p.lawnWitnesses.clear();
   p.state.voiceOn=enabled;p.state.subtitlesOn=index!==0;
   const n=p.people[index];
   Object.assign(p.player,{x:n.x+68,y:n.y});
   p.lawnWitnesses.set(n,{until:p.turf.time+6.5,callAt:p.turf.time,offset:34});
   p.approachLawnWitness(n,0);
   return n.voiceId;
  };
 });
 await page.keyboard.down('w');await page.waitForTimeout(140);await page.keyboard.up('w');
 const heard=[];
 page.on('response',response=>{if(response.url().includes('/voices/rasenwache/'))heard.push(response.url())});
 // Capture at native start so short words are observable even on slow renderers.
 await page.evaluate(()=>{
  const p=probe,orig=AudioBufferSourceNode.prototype.start;
  p.starts=[];
  AudioBufferSourceNode.prototype.start=function(...args){
   const result=orig.apply(this,args),item=p.item;
   if(item?.clip?.voiceId===item?.actor?.voiceId&&item?.actor){
    const delivery={id:item.actor.voiceId,profile:item.actorProfileId,reference:item.actorReferenceSha256,
     emotion:item.clip.emotion,rate:this.playbackRate.value,duration:this.buffer.duration,
     expected:item.clip.durationMs,hash:item.clip.sha256,word:item.text};
    queueMicrotask(()=>{
     const rail=document.getElementById('english-subtitle');
     p.starts.push({...delivery,language:rail.lang,caption:rail.textContent});
    });
   }
   return result;
  };
 });
 const id=await page.evaluate(()=>{probe.state.lang='de';return probe.call(0,true)});
 await wait(()=>probe.starts.length);
 await page.screenshot({path:join(out,'witness.png')});
 const delivery=await page.evaluate(()=>probe.starts[0]);
 assert.equal(delivery.id,id);assert.equal(delivery.word,'RASENMORD!');
 const manifest=JSON.parse(readFileSync(join(root,'assets/voices/rasenwache/manifest.json'),'utf8'));
 const selected=manifest.clips.find(c=>c.voiceId===id);
 assert.equal(delivery.emotion,'anger');
 assert.equal(delivery.profile,selected.profileId);
 assert.equal(delivery.reference,selected.referenceSha256);
 assert.equal(delivery.language,'de');assert.match(delivery.caption,/RASENMORD!/);
 assert.equal(delivery.rate,1);
 assert.ok(Math.abs(delivery.duration*1000-delivery.expected)<50);
 assert.ok(heard.some(path=>path.includes('rasenmord-'+id+'.mp3?voice='+delivery.hash)));
 await page.setViewportSize({width:390,height:844});
 await page.route('**/voices/rasenwache/**',r=>r.abort());
 const failed=await page.evaluate(()=>{probe.state.lang='en';return probe.call(1,true)});
 await wait(()=>probe.item?.family==='rasenmord'&&probe.item.subtitleMode==='silent');
 assert.deepEqual(await page.evaluate(()=>[probe.item.actor.voiceId,probe.item.text,probe.item.subtitle,!!probe.source]),
  [failed,'RASENMORD!','LAWN MURDER!',false]);
 assert.equal(await page.locator('#english-subtitle').getAttribute('lang'),'en');
 assert.match(await page.locator('#english-subtitle').textContent(),/LAWN\s+MURDER!/);
 await page.screenshot({path:join(out,'missing.png')});
 await page.setViewportSize({width:844,height:390});
 await page.evaluate(()=>probe.call(2,false));
 assert.deepEqual(await page.evaluate(()=>[document.getElementById('police-bark-text').textContent,!!probe.source]),['RASENMORD!',false]);
 await page.screenshot({path:join(out,'muted.png')});
 // Exercise the actual broker with an unrecorded street warning. The
 // subsequent E interaction must resume the same actor's ordinary profile.
 const warning=await page.evaluate(()=>{
  const p=probe,c=window.GermanySimulatorAudioText;
  p.stopSpeech();p.lawnWitnesses.clear();p.state.voiceOn=true;
  const actor=p.npcs.find(n=>n.voiceId==='stadt-monika-zebra');
  const text='HALT! Runter von der Fahrbahn!';
  p.speak(text,{actor,candidateVoiceId:actor.voiceId,family:'pedestrian:germany:road'});
  const item=p.item;
  return {actor:item.actorVoiceId,profile:item.actorProfileId,mode:item.subtitleMode,
   expected:c.productionExceptions['street-shout-'+actor.voiceId].profileId,source:!!p.source};
 });
 assert.equal(warning.actor,'stadt-monika-zebra');
 assert.equal(warning.profile,warning.expected);
 assert.equal(warning.mode,'silent');assert.equal(warning.source,false);
 const target=await page.evaluate(()=>{
  const p=probe,c=window.GermanySimulatorAudioText;
  p.stopSpeech();p.lawnWitnesses.clear();p.state.voiceOn=true;
  const actor=p.npcs.find(n=>n.voiceId==='stadt-monika-zebra');
  const clip=Object.values(c.recordings).find(a=>a.voiceId===actor.voiceId&&c.candidateClip(actor.voiceId,a.source));
  p.speak(clip.source,{actor,candidateVoiceId:actor.voiceId,subtitle:clip.english});
  return {id:actor.voiceId,rate:c.streetPlaybackRates[actor.voiceId]};
 });
 await wait(()=>probe.item?.subtitleMode==='recorded'&&probe.source);
 const actual=await page.evaluate(()=>{
  const p=probe,result={id:p.getStreetSpeech(p.item.actor).voiceId,profile:p.item.actorProfileId,rate:p.source.playbackRate.value};
  p.stopSpeech();return result;
 });
 assert.notEqual(actual.profile,warning.profile);
 assert.equal(actual.id,target.id);assert.ok(Math.abs(actual.rate-target.rate)<.00001);
 await page.unroute('**/voices/rasenwache/**');
 // Exercise every actor even if the current randomized crowd omits them.
 const calls=await page.evaluate(async rows=>{
  const c=window.GermanySimulatorAudioText,decoder=new OfflineAudioContext(1,1,48000);
  const results=[];
  for(const row of rows){
   const path=c.candidateClip(row.voiceId,'RASENMORD!'),clip=c.recordings[path];
   const binding=c.streetVoice(row.voiceId,clip);
   const response=await fetch(path+'?voice='+clip.sha256);
   if(!response.ok)throw Error('Missing angry call for '+row.voiceId);
   const bytes=await response.arrayBuffer();
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
   const buffer=await decoder.decodeAudioData(bytes);
   results.push([row.voiceId,binding.profileId,binding.referenceSha256,hash,clip.emotion,Math.round(buffer.duration*1000)]);
  }
  return results;
 },manifest.clips);
 assert.equal(calls.length,20);
 for(const [index,row] of manifest.clips.entries()){
  const call=calls[index];
  assert.deepEqual(call.slice(0,5),[row.voiceId,row.profileId,row.referenceSha256,row.sha256,'anger']);
  assert.ok(Math.abs(call[5]-row.durationSeconds*1000)<50,row.voiceId);
 }
 assert.deepEqual(errors,[]);
 console.log({url,id,delivery,failed,warning,interrupted:actual,decodedAngryCalls:calls.length});
}finally{
 await browser.close();await server?.close();
}
