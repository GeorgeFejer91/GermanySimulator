// Controlled placements in a silent, real WebGL city. No diagnostic game fork.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {installedPlaywright,chromiumExecutable,serveDirectory,enterFirstDay} from './browser-harness.mjs';
import {silenceBrowserAudio,seedBrowserRandom} from './browser-diagnostics.mjs';
const live=process.argv.includes('--live'),out='output/regional/'+(live?'live':'city');
mkdirSync(out,{recursive:true});
const {chromium}=installedPlaywright();
const browser=await chromium.launch({executablePath:chromiumExecutable(chromium),headless:true,
  args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']});
const server=live?null:await serveDirectory(process.argv[2]||'output/site');
const errors=[],checks=[];
try{
 for(const compact of [false,true]){
  const page=await browser.newPage(compact?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}:
    {viewport:{width:1280,height:800}});
  const requests=[];
  await page.addInitScript(silenceBrowserAudio);
  await page.addInitScript(seedBrowserRandom,321);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  page.on('console',m=>{if(/Shader Error|VALIDATE_STATUS/.test(m.text()))errors.push(m.text())});
  page.on('request',req=>{if(/models\/(regional|open-l-gauge-nwagen)\//.test(req.url()))requests.push(req.url())});
  if(!live)await page.route('https://**',route=>route.abort());
  if(compact)await page.route('**/regional/marzahn.glb*',route=>route.abort());
  const base=server?.url||'https://germanysimulator.de/';
  await page.goto(compact?new URL('3d.html?quality=low#regional',base).href:base,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.Germany3D?.startupReady&&!document.body.classList.contains('preloading'),null,{timeout:90000});
  if(compact)assert.equal(new URL(page.url()).search+new URL(page.url()).hash,'?quality=low#regional');
  assert.ok(requests.every(url=>url.includes('coach-compact.glb')),requests.join(' '));
  const lots=await page.evaluate(()=>{
    const a=Germany3DBridge,lots=a.buildings.filter(b=>b.model);
    function clears(b,r,pad=0){return b.x>=r.x+r.w+pad||b.y>=r.y+r.h+pad||b.x+b.w<=r.x-pad||b.y+b.h<=r.y-pad}
    for(const b of lots){
      for(const r of [...a.roads,...a.walkways,...a.grassAreas,...a.buildings,a.goerlitzerPark,a.schreber,a.policeGarden]){
        if(b!==r&&!clears(b,r,a.roads.includes(r)?a.SIDEWALK_WIDTH:0))throw Error(b.id+' conflicts with '+JSON.stringify(r));
      }
      for(const p of [...a.trees,...a.pickups,...a.props,...a.getNPCs(),...a.normObjects]){
        if(p.collisionRect?!clears(b,p.collisionRect):!clears(b,{x:p.x,y:p.y,w:0,h:0},p.collisionRadius||20))
          throw Error(b.id+' conflicts with '+(p.id||p.x+','+p.y));
      }
    }
    return lots;
  });
  assert.equal(new Set(lots.map(b=>b.model)).size,20);
  await page.keyboard.press('s');
  await page.waitForFunction(()=>!document.getElementById('dialogue').hidden);
  await enterFirstDay(page);
  const frames=[];
  for(const [x,y] of [[2920,6820],[4680,6540],[6380,6020],[8800,6525],[7540,5410],[10130,3500],[9510,1300],[4915,735],[6810,740],[2280,4810]]){
   await page.evaluate(({x,y})=>{Object.assign(Germany3DBridge.player,{x,y});Germany3D.sync();Germany3D.prepareNearbyAssets()},{x,y});
   await page.waitForFunction(()=>{Germany3D.prepareNearbyAssets();return Germany3D.nearbyAssetsReady},null,{polling:200,timeout:60000});
   await page.waitForTimeout(500);
   const name=(compact?'phone':'desktop')+'-'+x;
   const player=await page.evaluate(()=>[Germany3DBridge.player.x,Germany3DBridge.player.y]);
   assert.ok(Math.hypot(x-player[0],y-player[1])<35,name+' player displaced to '+player);
   await page.screenshot({path:out+'/'+name+'.png',timeout:45000});
   const frame=await page.evaluate(()=>{
    const assets=Germany3D.inspectAssets();
    return {models:assets.buildings.filter(s=>s.id.startsWith('regional-')).map(({id,loaded,fallback,bounds})=>({id,loaded,fallback,bounds})),render:assets.render};
   });
   frames.push({name,loaded:frame.models.filter(b=>b.loaded).length,render:frame.render});
   console.log(name,frames.at(-1).loaded,frame.render.calls,frame.render.triangles);
   if(x===2280){
    for(const b of lots){
     const result=frame.models.find(m=>m.id===b.id);
     const blocked=compact&&b.model==='marzahn';
     assert.equal(result.fallback,blocked,b.model);
     assert.equal(result.loaded,!blocked,b.model);
     if(!blocked){
       const {width,height,depth,ground}=result.bounds;
       assert.ok(Math.max(Math.abs(width-b.w*.02),Math.abs(depth-b.h*.02),
         Math.abs(height-b.height*.02),Math.abs(ground))<.002,b.model+' exceeds solid footprint');
     }
    }
    checks.push({compact,requests,frames,lots,models:frame.models});
   }
  }
  assert.equal(new Set(requests).size,requests.length);
  if(compact)assert.equal(requests.some(url=>url.includes('n-wagen-coach.glb')),false);
  await page.close();
 }
 assert.deepEqual(errors,[]);
}finally{
 writeFileSync(out+'/report.json',JSON.stringify({errors,checks},null,2));
 await browser.close();await server?.close();
}
