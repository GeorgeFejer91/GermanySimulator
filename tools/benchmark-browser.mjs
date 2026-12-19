import {enterFirstDay} from './browser-harness.mjs';
// Silent, isolated lab runs. Uses the project's existing Playwright installation.
// PLAYWRIGHT_MODULE and CHROMIUM_PATH select already-installed tools.
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,sep,extname} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=resolve('.'),output=resolve(process.env.BENCH_OUTPUT||'output/browser-performance');
const air=process.env.BENCH_AIR==='1';
if(air&&(process.env.BENCH_OFFICE||process.env.BENCH_REF))throw Error('Use a complete city checkout for BENCH_AIR, including its asset manifests');
const requestedDpr=Number(process.env.BENCH_DPR||(air?1:2));
if(!Number.isFinite(requestedDpr)||requestedDpr<=0)throw Error('BENCH_DPR must be finite and positive');
const requestedSeed=process.env.BENCH_SEED===undefined?null:Number(process.env.BENCH_SEED);
if(requestedSeed!==null&&(!Number.isInteger(requestedSeed)||requestedSeed<0||requestedSeed>0xffffffff))throw Error('BENCH_SEED must be an unsigned 32-bit integer');
const requestedRuns=Number(process.env.BENCH_RUNS||3);
if(!Number.isSafeInteger(requestedRuns)||requestedRuns<1)throw Error('BENCH_RUNS must be a positive integer');
const cpuRate=Number(process.env.BENCH_CPU_RATE||(process.env.BENCH_THROTTLE?4:1));
if(!Number.isFinite(cpuRate)||cpuRate<1||cpuRate>20)throw Error('BENCH_CPU_RATE must be between 1 and 20');
const warmupMs=Number(process.env.BENCH_WARMUP_MS||0),sampleMs=Number(process.env.BENCH_SAMPLE_MS||3000);
if(!Number.isSafeInteger(warmupMs)||warmupMs<0||warmupMs>60000)throw Error('BENCH_WARMUP_MS must be an integer from 0 to 60000');
if(!Number.isSafeInteger(sampleMs)||sampleMs<3000||sampleMs>60000)throw Error('BENCH_SAMPLE_MS must be an integer from 3000 to 60000');
// One phase-boundary allowance, including the production deadline's 0.5 ms tolerance.
function openingRenderWithinBudget({elapsedMs,syncCalls}){return Number.isFinite(elapsedMs)&&elapsedMs>0&&Number.isSafeInteger(syncCalls)&&syncCalls>0&&syncCalls<=Math.ceil((elapsedMs+.5)/250)}
function airTimingWithinBudget({loading,...gameplay}){
 const smooth=({elapsedMs,syncCalls,frameMs})=>elapsedMs>0&&syncCalls>=2&&syncCalls*1000/elapsedMs>=30&&
  frameMs.p95>0&&frameMs.p95<=33.3;
 return !!loading&&loading.movingFrames>0&&loading.inputResponses>0&&smooth(loading)&&smooth(gameplay);
}
mkdirSync(output,{recursive:true});
// Only these source files are overridden; asset comparisons require an isolated checkout.
const baseline=process.env.BENCH_REF?new Map(['knick-speech.js','knick-speech-worker.js','buergeramt-link.js','game.js','world3d.js','tourist-animation.js','street-character-sprites.js','For-AI/AUDIO-TEXT-LIBRARY.js','buergeramt-story.js','index.html','3d.html','jobcenter.js','assets/audio/jobcenter/overlord.json','assets/buergeramt/characters/mouth-profiles.json','buergeramt.js','buergeramt-fit.js','buergeramt-lips.js','buergeramt-lipsync.js','buergeramt-mouth-paint.js','buergeramt-painted-anchor.js','buergeramt-gaussian-scene.js','buergeramt-gaussian-animation.js','buergeramt-splat.js','assets/buergeramt/omen/mouth-cues.js','assets/buergeramt/speech/mouth-cues.js','assets/buergeramt/omen/aktenkurier.splat','assets/buergeramt/omen/manifest.json'].filter(file=>{try{execFileSync('git',['cat-file','-e',process.env.BENCH_REF+':'+file],{stdio:'ignore'});return true}catch{return false}}).map(file=>[resolve(root,file),execFileSync('git',['show',process.env.BENCH_REF+':'+file],{maxBuffer:8_000_000})])):null;
const source=file=>baseline?.get(resolve(file))||readFileSync(file);
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.ttf':'font/ttf'};
const server=createServer((req,res)=>{try{const path=new URL(req.url,'http://localhost').pathname,file=resolve(root,'.'+decodeURIComponent(path==='/'?'/index.html':path));if(!file.startsWith(root+sep))throw Error('path');res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(source(file))}catch{res.writeHead(404);res.end()}});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const report={air,complete:false,revision:Object.fromEntries(['game.js','world3d.js','tourist-animation.js','street-character-sprites.js','neighbor-sprites.js','asset-queue.js','asset-loaders.js','living-grass.js','city-daylight.js','atlas-character-mouth.js'].map(file=>[file,createHash('sha256').update(source(file)).digest('hex')])),conditions:{sourceRef:process.env.BENCH_REF||'working tree',browser:'',network:process.env.BENCH_THROTTLE?'local uncompressed HTTP; cold context; 150 ms RTT / 1.6 Mb/s':'local uncompressed HTTP; cold browser context',cpu:cpuRate>1?`${cpuRate}x emulated slowdown`:'no CPU throttling',gpu:process.env.BENCH_GPU==='hardware'?'ANGLE hardware renderer (queried per run)':'ANGLE SwiftShader software rendering',dpr:requestedDpr,seedBase:requestedSeed,warmupMs,sampleMs},runs:[],limits:['Lab evidence only; no field data or physical Android; hardware renderer queried, GPU timing unavailable','Start uses the existing S keyboard shortcut to skip the humor questionnaire','Opening-screen and gameplay samples are separate; screenshots are representative frames','Seeded initialization does not fix frame scheduling, movement endpoints or async asset completion']};
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:process.env.BENCH_GPU==='hardware'?['--mute-audio','--enable-gpu','--disable-gpu-shader-disk-cache','--disk-cache-size=1048576']:['--mute-audio','--use-gl=angle','--use-angle=swiftshader']});report.conditions.browser=browser.version();
 for(const [name,viewport] of (air?[['air',{width:1366,height:768}]]:process.env.BENCH_OFFICE?[['office-desktop',{width:1280,height:800}],['office-android-emulated',{width:390,height:844}]]:[['desktop',{width:1280,height:800}],['android-emulated',{width:390,height:844}]]))for(let run=0;run<requestedRuns;run++){
  const context=await browser.newContext({viewport,deviceScaleFactor:requestedDpr,isMobile:name.includes('android'),hasTouch:name.includes('android')});
  if(air)await context.addInitScript(()=>{
   // Capacity hints only. Real CPU/GPU, OS and browser are still the host's.
   Object.defineProperties(navigator,{hardwareConcurrency:{value:4},deviceMemory:{value:4}});
  });
  if(requestedSeed!==null)await context.addInitScript(seed=>{let state=seed;Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32)},requestedSeed+run);
  await context.addInitScript(()=>{
   const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...args){this.muted=true;this.volume=0;return play.apply(this,args)};
   const connect=AudioNode.prototype.connect;AudioNode.prototype.connect=function(target,...args){if(target===this.context.destination){const gain=this.context.createGain();gain.gain.value=0;connect.call(gain,target);return connect.call(this,gain,...args)}return connect.call(this,target,...args)};
   const speak=speechSynthesis.speak.bind(speechSynthesis);speechSynthesis.speak=u=>{u.volume=0;speak(u)};
   window.__inputLatencies=[];window.__inputPending=null;addEventListener('keydown',event=>{if(window.__inputPose&&/^Arrow(Up|Down|Right|Left)$/.test(event.code))__inputPending={at:performance.now(),before:__inputPose()}},true);
   window.__longTasks=[];new PerformanceObserver(list=>__longTasks.push(...list.getEntries().map(e=>({start:e.startTime,duration:e.duration})))).observe({type:'longtask',buffered:true});
  });
  const page=await context.newPage(),errors=[],resources=[];page.on('pageerror',e=>errors.push(e.message));
  const cdp=await context.newCDPSession(page);await cdp.send('Network.enable');
  const urls=new Map();cdp.on('Network.requestWillBeSent',e=>urls.set(e.requestId,e.request.url));cdp.on('Network.loadingFinished',e=>resources.push({url:urls.get(e.requestId),bytes:e.encodedDataLength}));
  if(process.env.BENCH_PROFILE)await cdp.send('Profiler.enable');
  if(cpuRate>1)await cdp.send('Emulation.setCPUThrottlingRate',{rate:cpuRate});
  if(process.env.BENCH_THROTTLE)await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750});
  console.log(JSON.stringify({stage:'start',name,run}));
  await page.goto(`http://127.0.0.1:${server.address().port}/${process.env.BENCH_OFFICE?'?geheim=buergeramt':''}`,{waitUntil:'commit',timeout:120000});
  await page.waitForFunction(()=>window.Germany3D?.ready,null,{timeout:120000});
  const readyMs=await page.evaluate(()=>performance.now());
  const gpu=await page.evaluate(()=>{const gl=document.createElement('canvas').getContext('webgl2');const d=gl?.getExtension('WEBGL_debug_renderer_info');return d?gl.getParameter(d.UNMASKED_RENDERER_WEBGL):'unavailable'});
  if(air&&process.env.BENCH_GPU==='hardware'&&/swiftshader|llvmpipe|software|unavailable|basic render driver/i.test(gpu)){
   throw Error('BENCH_GPU=hardware requires a verified hardware WebGL 2 renderer. Found '+gpu);
  }
  // Wait for accepted city assets, not audio playback or optional candidates.
  await page.waitForFunction(office=>office?(Germany3D.officeAssetsReady??(Germany3D.amtCharacters.length===15&&Germany3D.amtCharacters.every(a=>a.loaded))):(Germany3D.startupReady===undefined?Germany3D.inspectAssets().buildings.every(b=>b.loaded)&&Object.keys(Germany3DBridge.npcSpriteGrids).every(k=>Germany3DBridge.getNpcSpriteCanvas(k)):Germany3D.startupReady&&Germany3DBridge.startupAssetsReady),!!process.env.BENCH_OFFICE,{timeout:120000});
  const loadedMs=await page.evaluate(()=>performance.now());
  if(process.env.BENCH_OFFICE)await page.waitForFunction(()=>Germany3D.amtCharacters.length===15&&Germany3D.amtCharacters.every(a=>a.loaded),null,{timeout:120000});
  await page.evaluate(()=>{window.__mutations={};new MutationObserver(records=>{for(const r of records){const key=(r.target.id||r.target.parentElement?.id||r.target.nodeName)+':'+(r.attributeName||r.type);__mutations[key]=(__mutations[key]||0)+1}}).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true});const original=Germany3D.sync;window.__frames=[];Germany3D.sync=function(...args){const now=performance.now();__frames.push(now);return original.apply(this,args)}});
  async function sample(duration=3000,stream=false){
   await page.evaluate(stream=>{
    __frames.length=0;__mutations={};window.__loading=null;
    if(stream){
     if(Germany3D.officeAssetStatus?.total)throw Error('Office preparation already started before measurement');
     const sync=Germany3D.sync;
     let last=__inputPose(),movingFrames=0;
     __inputLatencies.length=0;__inputPending=null;
     Germany3D.sync=function(...args){
      const result=sync.apply(this,args),pose=__inputPose();
      if(Math.hypot(pose.x-last.x,pose.y-last.y)>1e-6)movingFrames++;
      last=pose;
      if(Germany3D.officeAssetsReady){
       window.__loading={syncCalls:__frames.length,movingFrames,inputResponses:__inputLatencies.length};
       Germany3D.sync=sync;
      }
      return result;
     };
    }
    window.__sampleStart=performance.now();
    // Start the clock before any synchronous preparation or network dispatch.
    if(stream)Germany3D.prepareOfficeAssets({background:true});
   },stream);
   if(stream){
    // Exercise normal movement throughout loading, even on a slow connection.
    // Reverse often to keep the player in the starting area.
    for(let step=0;;step++){
     const key=['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'][step%4];
     await page.keyboard.down(key);
     try{await page.waitForTimeout(250)}finally{await page.keyboard.up(key)}
     const state=await page.evaluate(()=>({elapsed:performance.now()-__sampleStart,ready:!!__loading}));
     if(state.ready&&state.elapsed>=duration)break;
     if(state.elapsed>=120000)throw Error('No rendered frame after office preparation');
    }
   }else await page.waitForTimeout(duration);
   return page.evaluate(()=>{
    const elapsedMs=performance.now()-__sampleStart,frames=__frames.slice();
    const assets=Germany3D.inspectAssets(),canvas=document.getElementById('world3d');
    function intervals(stamps){
     const times=stamps.slice(1).map((t,i)=>t-stamps[i]).sort((a,b)=>a-b);
     return {p50:times[Math.floor(times.length*.5)]??null,p95:times[Math.floor(times.length*.95)]??null,
      max:times[times.length-1]??null,over50:times.filter(ms=>ms>50).length};
    }
    const result={elapsedMs,syncCalls:frames.length,frameMs:intervals(frames),
     drawingBuffer:[canvas.width,canvas.height],render:assets.render,memory:assets.memory,mutations:__mutations};
    if(__loading){
     const stamps=[__sampleStart,...frames.slice(0,__loading.syncCalls)];
     result.loading={...__loading,elapsedMs:stamps[stamps.length-1]-__sampleStart,frameMs:intervals(stamps)};
    }
    return result;
   });
  }
  const intro=await sample(),startupResources=resources.slice(),startupAssets=await page.evaluate(()=>({models:Germany3D.startupStatus,characters:Germany3DBridge.characterAssetStatus,queue:Germany3DBridge.assetLoadStatus,office:Germany3D.officeAssetStatus}));
  if(!process.env.BENCH_OFFICE)await page.keyboard.press('s');await page.waitForTimeout(1000);
  // Invoke the existing Next control to dismiss welcome lines, including a
  // pending speech start. This is a debug shortcut, not natural mission proof.
  if(!process.env.BENCH_OFFICE)await enterFirstDay(page);
  if(warmupMs)await page.waitForTimeout(warmupMs);
  await page.evaluate(office=>{
   const pose=()=>office?{x:BuergeramtLevel.view.x,y:BuergeramtLevel.view.yaw}:{x:Germany3DBridge.player.x,y:Germany3DBridge.player.y};
   window.__inputLatencies=[];window.__inputPending=null;
   window.__inputPose=pose;
   const sync=Germany3D.sync;Germany3D.sync=function(...args){const result=sync.apply(this,args);if(__inputPending){const p=pose();if(Math.hypot(p.x-__inputPending.before.x,p.y-__inputPending.before.y)>1e-6){__inputLatencies.push(performance.now()-__inputPending.at);__inputPending=null}}return result};
  },!!process.env.BENCH_OFFICE);
  const pose=()=>page.evaluate(()=>__inputPose());
  let moved=0;const inputAttempts=[];
  // A single heading can be blocked by real traffic/furniture. Probe both
  // directions and hold each input until an actual rendered response, with a
  // bounded timeout. A 45 ms pulse can otherwise expire between slow frames.
  for(let i=0;i<20&&await page.evaluate(()=>__inputLatencies.length)<9;i++){
   const key=['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'][i%4],before=await pose();
   await page.keyboard.down(key);
   const responded=await page.waitForFunction(()=>!__inputPending,null,{timeout:650}).then(()=>true,()=>false);
   await page.keyboard.up(key);const after=await pose();moved+=Math.hypot(after.x-before.x,after.y-before.y);
   inputAttempts.push({key,responded});await page.waitForTimeout(100);
  }
  const inputLatency=await page.evaluate(()=>{const times=__inputLatencies.slice().sort((a,b)=>a-b);return{accepted:times.length,p50:times[Math.floor(times.length*.5)]||null,p95:times[Math.floor(times.length*.95)]||null}});
  if(process.env.BENCH_PROFILE)await cdp.send('Profiler.start');
  // Exercise actual background office preparation while the city is running.
  // This invokes the same loader as a door approach, without moving the player to the door.
  const beforeStream=resources.length;
  const gameplay=await sample(sampleMs,air);
  if(air){
   const office=resources.slice(beforeStream).filter(r=>r.url?.includes('/assets/buergeramt/characters/')&&r.url.includes('.webp'));
   gameplay.stream={...await page.evaluate(()=>Germany3D.officeAssetStatus),bytes:office.reduce((n,r)=>n+r.bytes,0),sheets:office.map(r=>r.url.split('/').pop().split('?')[0])};
   if(new Set(gameplay.stream.sheets).size!==12||gameplay.stream.failed)throw Error('Missing or failed office preparation');
  }
  if(process.env.BENCH_PROFILE){const {profile}=await cdp.send('Profiler.stop');writeFileSync(resolve(output,`${name}-${run}.cpuprofile`),JSON.stringify(profile));const totals=new Map(),nodes=new Map(profile.nodes.map(n=>[n.id,n.callFrame]));profile.samples?.forEach((id,i)=>{const f=nodes.get(id),key=f.functionName+' @ '+f.url+':'+(f.lineNumber+1);totals.set(key,(totals.get(key)||0)+(profile.timeDeltas?.[i]||0))});console.log(JSON.stringify({name,run,cpuSelfMs:[...totals].sort((a,b)=>b[1]-a[1]).slice(0,16).map(([fn,us])=>[fn,Math.round(us/1000)])}))}if(run===0)await page.screenshot({path:resolve(output,air?'air.jpg':`${name}.png`),timeout:60000});
  const item={name,run,gpu,readyMs,loadedMs,startupBytes:startupResources.reduce((n,r)=>n+r.bytes,0),startupRequests:startupResources.length,startupAssets,inputLatency,inputAttempts,largest:startupResources.toSorted((a,b)=>b.bytes-a.bytes).slice(0,12),intro,gameplay,moved,longTasks:await page.evaluate(()=>__longTasks),errors};
  report.runs.push(item);console.log(JSON.stringify({...item,largest:undefined,longTasks:item.longTasks.length}));
  if(air&&process.env.BENCH_CHECK){
   const {drawingBuffer,stream}=gameplay;
   const urls=startupResources.map(r=>r.url||'');
   if(startupAssets.models.failed||startupAssets.characters.failed.length||
      !urls.some(url=>url.includes('n-wagen-coach-compact.glb'))||urls.some(url=>url.includes('n-wagen-coach.glb'))||
      !urls.some(url=>url.includes('-compact.webp'))||urls.some(url=>/\/(movement|character)-atlas\.webp/.test(url)))
     throw Error('Compact startup selection or installation failed');
   if(drawingBuffer[0]*drawingBuffer[1]>540000||!stream.sheets.every(name=>name.endsWith('-mobile.webp')))throw Error('Low-power buffer or asset selection failed');
   gameplay.timingPassed=airTimingWithinBudget(gameplay);
  }
  if(process.env.BENCH_CHECK){if(errors.length||!(item.moved>0)||inputLatency.accepted<8)throw Error(`${name}: browser errors or movement failed`);if(!process.env.BENCH_OFFICE&&item.startupBytes>18000000)throw Error(`${name}: startup exceeds 18 MB local transfer budget`);if(!process.env.BENCH_OFFICE&&!openingRenderWithinBudget(intro))throw Error(`${name}: opening-screen render exceeds 4 Hz budget (${intro.syncCalls} calls / ${intro.elapsedMs} ms)`);if(gameplay.drawingBuffer[0]*gameplay.drawingBuffer[1]>1600000)throw Error(`${name}: drawing buffer exceeds 1.6 MP`);if(!process.env.BENCH_OFFICE&&startupResources.some(r=>/intro-song\.mp3|level-transition-effects\.js|\/sprite-sources\/|\.blend/.test(r.url)))throw Error(`${name}: deferred/authoring resource fetched at boot`)}
  await context.close();
 }
 // Keep all requested repeats in the report, including slow attempts.
 const misses=report.runs.filter(r=>r.gameplay.timingPassed===false);
 if(misses.length)throw Error('Movement missing or 30 Hz / 33.3 ms p95 budget missed during loading or gameplay in runs '+misses.map(r=>r.run+1).join(', '));
 report.complete=true;
 console.log(JSON.stringify({output,runs:report.runs.length,verdict:process.env.BENCH_CHECK?'PASS':'MEASURED'}));
}catch(error){report.failure=error.message;throw error}
finally{try{writeFileSync(resolve(output,'report.json'),JSON.stringify(report,null,2))}finally{try{await browser?.close()}finally{await new Promise(done=>server.close(done))}}}
