// Listen for native playback receipts in the ordinary game, with output muted.
// No game state injection. Only browser speech availability is controlled.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {installedPlaywright,chromiumExecutable,serveDirectory} from './browser-harness.mjs';
import {silenceBrowserAudio} from './browser-diagnostics.mjs';

const {chromium}=installedPlaywright(),output='output/audio/recovery';
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({executablePath:chromiumExecutable(chromium),headless:true,
 args:['--mute-audio','--enable-unsafe-swiftshader']});
const live=process.argv.includes('--live'),server=live?null:await serveDirectory(process.argv[2]||'.');
try{
 for(const mode of ['unavailable','rejected','partial','native','native-form','english']){
  if(process.env.SPEECH_CASE&&process.env.SPEECH_CASE!==mode)continue;
  const mobile=mode==='rejected',form=['unavailable','partial','native-form','english'].includes(mode);
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
  const errors=[],loads=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('request',req=>{if(req.url().includes('/mespeak/'))loads.push(req.url())});
  await page.addInitScript(silenceBrowserAudio);
  await page.addInitScript(mode=>{
   window.clips=[];window.utterances=[];
   const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
   AudioBufferSourceNode.prototype.start=function(...args){
    const value=start.apply(this,args);
    if(this.audioClass==='audio-text'){
     const samples=this.buffer.getChannelData(0);
     const clip=this.receipt={duration:this.buffer.duration,nonzero:samples.some(v=>Math.abs(v)>.005),
      state:this.context.state,ended:false,stopped:false};
     clips.push(clip);
     this.addEventListener('ended',()=>clip.ended=true);
    }
    return value;
   };
   AudioBufferSourceNode.prototype.stop=function(...args){if(this.receipt)this.receipt.stopped=true;return stop.apply(this,args)};
   if(mode==='unavailable'||mode==='english'){
    Object.defineProperty(window,'speechSynthesis',{value:undefined});
    return;
   }
   if(mode.startsWith('native')){
    if(!window.speechSynthesis)return;
    const speak=speechSynthesis.speak.bind(speechSynthesis);
    speechSynthesis.speak=u=>{
     u.addEventListener('start',()=>utterances.push(u.text));
     speak(u);
    };
    return;
   }
   window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
   const engine=new EventTarget(),voices=[{lang:'en-US',name:'Zira',localService:true}];
   const german={lang:'de-DE',name:'Hedda',localService:true};
   if(mode==='rejected')voices.push(german);
   engine.getVoices=()=>voices.slice();
   engine.cancel=()=>{};
   engine.speak=u=>{
    if(mode==='rejected')queueMicrotask(()=>u.onerror({error:'synthesis-failed'}));
    else{utterances.push(u.text);u.onstart();window.completeLine=u.onend}
   };
   window.discover=()=>{
    engine.dispatchEvent(new Event('voiceschanged'));
    voices.push(german);engine.dispatchEvent(new Event('voiceschanged'));
   };
   Object.defineProperty(window,'speechSynthesis',{value:engine});
  },mode);
  try{
   await page.goto(live?'https://germanysimulator.de/':server.url+'/',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.Germany3D?.startupReady&&!document.body.classList.contains('preloading'),null,{timeout:120000});
   assert.equal(loads.length,0);
   if(mode==='english')await page.locator('#language-options [data-lang=en]').click();
   if(form)await page.locator('#start').click();
   else if(mobile)await page.locator('#simulator-s').tap();
   else await page.keyboard.press('s');
   if(mode==='partial')await page.evaluate(()=>discover());
   for(let i=0;i<(form?3:2);i++){
    await page.waitForFunction(n=>clips.length+utterances.length>=n,i+1,{timeout:14000});
    const result=await page.evaluate(form=>({
     text:document.getElementById(form?'humor-audio-status':'dialogue-text').textContent,
     clip:clips.at(-1),spoken:utterances.at(-1),starts:clips.length+utterances.length
    }),form);
    console.log(mode,i+1,JSON.stringify(result));
    assert.equal(result.starts,i+1);
    if(result.clip){
     assert.equal(result.clip.state,'running');
     assert(result.clip.nonzero&&result.clip.duration>.15);
    }else assert.equal(result.spoken,result.text);
    await page.screenshot({path:output+'/'+mode+'-'+i+'.png'});
    if(mode==='partial')await page.evaluate(()=>completeLine());
    if(!form){
     if(mobile)await page.locator('#dialogue-next').tap();else await page.locator('#dialogue-next').click();
    }
   }
   if(form){
    if(mode==='partial')assert.equal(loads.length,0);
    if(mode==='unavailable'||mode==='english')
     assert(await page.evaluate(()=>clips[0].ended&&clips[1].ended&&!clips[0].stopped&&!clips[1].stopped));
   }else{
    await page.locator('#campaign-paper[open]').waitFor();
    assert(await page.evaluate(()=>clips.every(clip=>clip.stopped)));
   }
   if(mode==='english'){
    assert.match(await page.locator('#humor-title').textContent(),/Conceptual/);
    for(let sheet=1;sheet<=2;sheet++){
     await page.locator('[data-signature-action="sign"]').click();
     for(const field of await page.locator('#humor-requirements input[required]').all()){
      const type=await field.getAttribute('type');
      if(type==='checkbox')await field.check();
      else await field.fill(type==='date'?'2026-12-01':'Berlin');
     }
     for(const button of await page.locator('.humor-actions button').all())await button.click();
     const before=await page.evaluate(()=>clips.length);
     await page.locator('#humor-next').click();
     // Early submission cancels this page, reads the complaint, then starts the next reading.
     await page.waitForFunction(count=>clips.length>=count+2,before);
     const handoff=await page.evaluate(count=>clips.slice(count-1,count+2),before);
     assert(handoff[0].stopped||handoff[0].ended);
     assert(handoff[1].ended&&!handoff[1].stopped);
     assert(handoff.every(c=>c.nonzero&&c.state==='running'));
     console.log('signed sheet',sheet,JSON.stringify(handoff));
     if(sheet===1)assert.match(await page.locator('#humor-title').textContent(),/Satire/);
    }
    await page.locator('#dialogue-next').waitFor();
    assert(loads.some(url=>url.endsWith('voices/en/en-us.json')));
    assert(loads.some(url=>url.endsWith('voices/de.json')));
    const before=await page.evaluate(()=>clips.length);
    await page.locator('#dialogue-next').click();
    await page.waitForFunction(count=>clips.length===count+1&&clips.at(-1).nonzero,before);
    await page.locator('#dialogue-next').click();
    await page.locator('#campaign-paper[open] [data-decision="continue"]').click();
   }
   assert.deepEqual(errors,[]);
  }catch(error){
   console.error(mode,{errors,loads},await page.evaluate(()=>({clips,utterances,status:document.querySelector('#humor-audio-status')?.textContent})));
   throw error;
  }finally{await page.close()}
 }
 if(server&&process.argv.includes('--catalog')){
  // Keep the bulk media check off the public site and out of the running game.
  const page=await browser.newPage();
  await page.goto(server.url+'/level-links.json');
  await page.addScriptTag({url:'/For-AI/AUDIO-TEXT-LIBRARY.js'});
  const result=await page.evaluate(async()=>{
   const context=new OfflineAudioContext(1,1,24000);
   let decoded=0,verified=0;
   for(const [path,clip] of Object.entries(window.GermanySimulatorAudioText.recordings)){
    const response=await fetch(path);
    if(!response.ok)throw Error(path+' returned '+response.status);
    const data=await response.arrayBuffer();
    if(clip.sha256){
     const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',data));
     if(Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')!==clip.sha256)throw Error('Hash mismatch '+path);
     verified++;
    }
    const buffer=await context.decodeAudioData(data);
    if(!buffer.getChannelData(0).some(v=>Math.abs(v)>.001))throw Error('No speech signal '+path);
    decoded++;
   }
   return {decoded,verified};
  });
  assert(result.decoded>0&&result.verified>0);
  console.log('catalog',result);
  await page.close();
 }
}finally{await browser.close();await server?.close()}
