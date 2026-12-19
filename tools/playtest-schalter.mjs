// Silent two-context production protocol and UI; simulated signaling/visibility,
// seeded counter approach, accelerated captions, one native desktop exchange.
import {installedPlaywright,chromiumExecutable} from './browser-harness.mjs';
import {createServer} from 'node:http';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,sep,extname} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=installedPlaywright();
const root=resolve('.'),out=resolve('output/playwright/schalter');mkdirSync(out,{recursive:true});
const adapter=`const NativeLink=BuergeramtLink;window.BuergeramtLink=class extends NativeLink{async start(){const channel=Object.assign(new EventTarget(),{readyState:'open',bufferedAmount:0,send:data=>window.__outbound(JSON.parse(data)),close(){this.readyState='closed'}});window.__channel=channel;this.attach('fixture-peer',channel)}};`;
const seam=`window.__schalter={approach(){for(let i=0;i<400&&stage==='waiting';i++)update(.05);if(stage!=='walk-counter')throw Error(stage);Object.assign(view,{x:counter.x,z:-8.15,yaw:0,pitch:0});},replay(){replayConfig=options;close(false);open(replayConfig)}};let replayConfig;`;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.mp3':'audio/mpeg','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary','.svg':'image/svg+xml'};
const server=createServer((req,res)=>{try{const path=new URL(req.url,'http://local').pathname,f=resolve(root,'.'+decodeURIComponent(path==='/'?'/index.html':path));if(!f.startsWith(root+sep))throw Error('path');let data=readFileSync(f);if(f===resolve('world3d.js'))data=data.toString().replace('window.Germany3D={','window.__deskLens=amtCamera;window.Germany3D={');if(f===resolve('buergeramt-link.js'))data=data.toString()+'\n'+adapter;if(f===resolve('game.js'))data=data.toString().replace('const directConfig={','const directConfig={cinematics:false,').replace('window.Germany3DBridge={','window.__schalterState=state;window.Germany3DBridge={');if(f===resolve('buergeramt.js'))data=data.toString().replace('window.BuergeramtLevel={',seam+'window.BuergeramtLevel={').replace(/function speechReadableMs\(text,delivery\)\{[^\n]+\}/,'function speechReadableMs(){return 40}');res.writeHead(200,{'content-type':mime[extname(f)]||'application/octet-stream'});res.end(data)}catch{res.writeHead(404).end()}});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const browser=await chromium.launch({headless:true,executablePath:chromiumExecutable(chromium),args:['--mute-audio','--enable-unsafe-swiftshader']});
const report={cases:[],limits:['Simulated signaling and phone visibility; no real QR/WebRTC or physical-phone evidence','Counter approach seeded after real ticket receipt and board call; not natural traversal','Caption reading accelerated; native phone audio remains enabled but all outputs muted; no listening review']};
try{
 for(const [name,width,height,zoom]of [['desktop',1280,800,1],['android-portrait',390,844,1],['android-landscape',844,390,1],['reflow-320',320,720,1],['zoom-200',640,900,2]]){
  if(process.env.SCHALTER_CASE&&!process.env.SCHALTER_CASE.split(',').includes(name))continue;
  console.log(name,'boot');const mobile=name.startsWith('android'),opts={viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile};
  const hostContext=await browser.newContext(opts),phoneContext=await browser.newContext(opts);
  for(const c of [hostContext,phoneContext])await c.addInitScript(()=>{
   const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...args){this.muted=true;return play.apply(this,args)};
   const connect=AudioNode.prototype.connect;AudioNode.prototype.connect=function(target,...args){if(target===this.context.destination){const gain=this.context.createGain();gain.gain.value=0;connect.call(gain,target);return connect.call(this,gain,...args)}return connect.call(this,target,...args)};
   speechSynthesis.speak=u=>u.onerror?.();window.__media=[];const NativeAudio=Audio;window.Audio=function(src){const media=new NativeAudio(src);media.muted=true;__media.push(media);return media};
  });
  const office=await hostContext.newPage(),phone=await phoneContext.newPage(),errors=[],messages=[],pending=[];let ready=false;
  for(const p of [office,phone])p.on('pageerror',e=>errors.push(e.message));
  await office.exposeBinding('__outbound',async(_,m)=>{messages.push({sender:'host',...m});if(!ready){pending.push(m);return}if(!phone.isClosed())await phone.evaluate(m=>__channel.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(m)})),m)});
  await phone.exposeBinding('__outbound',async(_,m)=>{messages.push({sender:'phone',...m});if(!office.isClosed())await office.evaluate(m=>__channel.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(m)})),m)});
  await office.goto(`http://127.0.0.1:${server.address().port}/?geheim=buergeramt`,{waitUntil:'domcontentloaded',timeout:120000});
  await office.waitForFunction(()=>BuergeramtLevel.active&&Germany3D?.officeAssetsReady,null,{timeout:120000});
  await office.evaluate(()=>{__schalterState.voiceOn=false;window.__normalUpdate=BuergeramtLevel.update;BuergeramtLevel.update=()=>{}});
  const url=await office.evaluate(()=>BuergeramtLevel.phoneUrl);await phone.goto(url,{waitUntil:'domcontentloaded'});await phone.waitForFunction(()=>window.__channel);ready=true;for(const m of pending)await phone.evaluate(m=>__channel.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(m)})),m);
  await phone.locator('#phone-submit:not([disabled])').waitFor();await phone.locator('#phone-name').fill('Erika Anmeldung');await phone.locator('#phone-submit').click();await office.waitForFunction(()=>BuergeramtLevel.activated);
  await office.evaluate(()=>__schalter.approach());await office.keyboard.press('e');
  await office.evaluate(()=>{BuergeramtLevel.update=__normalUpdate});
  await phone.locator('#phone-call:not([hidden])').waitFor();
  await office.waitForFunction(()=>BuergeramtLevel.registration.warnings===1);assert.equal(await office.getByRole('button',{name:'Telefon auf lautlos schalten.',exact:true}).count(),0);
  await phone.screenshot({path:resolve(out,name+'-incoming.png')});
  // The unanswered call keeps ringing. Decline and hide the companion.
  await phone.locator('#phone-decline').click();
  await phone.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))});
  await office.waitForFunction(()=>BuergeramtLevel.registration.phoneSilent);await office.locator('#amt-actions button:not([disabled])').first().waitFor();
  if(zoom!==1)await office.evaluate(zoom=>{document.documentElement.style.zoom=String(zoom);BuergeramtFit()},zoom);
  const inspect=async()=>{
   await office.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
   const state=await office.evaluate(()=>{
    const flag=document.getElementById('amt-progress'),box=flag.parentNode.getBoundingClientRect();
    const rail=document.getElementById('english-subtitle').getBoundingClientRect();
    const overlaps=box.bottom>rail.top||[...document.querySelectorAll('#amt-actions button')].some(el=>{
     const r=el.getBoundingClientRect();
     return r.width&&r.height&&(r.bottom>rail.top||
      (r.left<box.right&&r.right>box.left&&r.top<box.bottom&&r.bottom>box.top));
    });
    const cam=window.__deskLens;
    return {box:box.toJSON(),overlaps,lens:[...cam.position.toArray(),...cam.quaternion.toArray(),cam.fov],
     count:Number(flag.getAttribute('aria-valuenow')),fill:flag.style.getPropertyValue('--filled'),
     text:flag.parentNode.innerText,fit:document.getElementById('amt-verdict').dataset.pretextFit,
     registration:BuergeramtLevel.registration,overflow:document.documentElement.scrollWidth>innerWidth+1};
   });
   assert(!state.overflow&&!state.overlaps,JSON.stringify(state));
   assert(state.box.width>0&&state.box.x>=0&&state.box.x<width*.1&&state.box.bottom>height/2&&state.box.bottom<=height);
   assert.doesNotMatch(state.text,/AKTENPUNKTE|RÜCKFRAGEN/);
   assert.equal(state.count,state.registration.milestones.length);
   assert.equal(state.fill,state.count*10+'%');
   return state;
  };
  const initial=await inspect();assert.equal(initial.count,0);
  await office.screenshot({path:resolve(out,name+'-question.png')});
  let questions=0;
  while(await office.evaluate(()=>BuergeramtLevel.stage!=='success')){
   assert(++questions<=52);
   const answer=office.locator('#amt-actions button:not([disabled])[data-reply-id$=":'+(name==='reflow-320'?1:0)+'"]');
   const native=name==='desktop'&&questions===1;
   if(native)await office.evaluate(()=>{
    __media.length=0;__schalterState.voiceOn=true;
    window.__shots=[];window.__poses=new Set();
    requestAnimationFrame(function sample(){
     __poses.add(BuergeramtLevel.clerkPerformance.row);
     __shots.push([...__deskLens.position.toArray(),...__deskLens.quaternion.toArray(),__deskLens.fov]);
     if(__schalterState.voiceOn)requestAnimationFrame(sample);
    });
   });
   if(mobile)await answer.tap();else await answer.click();
   await office.locator('#amt-actions button:not([disabled])').first().waitFor({timeout:60000});
   if(native){
    const playback=await office.evaluate(lens=>{
     __schalterState.voiceOn=false;
     return {frames:__shots.length,poses:[...__poses],steady:__shots.every(v=>v.every((x,i)=>x===lens[i])),
      clips:__media.filter(m=>m.src.startsWith('blob:')).map(m=>({duration:m.duration,time:m.currentTime,ended:m.ended,muted:m.muted}))};
    },initial.lens);
    report.playback=playback;
    assert(playback.frames>3&&playback.steady&&playback.poses.length>1,JSON.stringify(playback));
    assert.equal(playback.clips.length,3);
    assert(playback.clips.every(c=>c.muted&&c.ended&&c.duration>0&&Math.abs(c.time-c.duration)<.002));
   }
   const step=await inspect();assert.deepEqual(step.lens,initial.lens);
   if(questions===5){await office.waitForTimeout(360);await office.screenshot({path:resolve(out,name+'-middle.png')})}
  }
  assert.equal(questions,name==='reflow-320'?52:10);
  await office.waitForTimeout(360);
  const result=await inspect();
  assert.equal(result.count,10);assert(['wrapped','one-line'].includes(result.fit));
  if(name!=='reflow-320')assert.equal(result.registration.points,10);
  await office.screenshot({path:resolve(out,name+'-success.png')});assert.deepEqual(errors,[]);report.cases.push({name,questions,result,ringReceipts:messages.filter(m=>m.type==='call-ringing'),errors});console.log(name,'PASS',questions,'questions');
  ready=false;await hostContext.close();await phoneContext.close();
 }
}catch(error){report.failure=error.stack;throw error}finally{writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2));server.closeAllConnections();await browser.close();await new Promise(done=>server.close(done))}
