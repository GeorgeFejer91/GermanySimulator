import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../tools/benchmark-browser.mjs',import.meta.url),'utf8');
const budgetSource=source.match(/function openingRenderWithinBudget\([^\n]+/)?.[0];
assert.ok(budgetSource);
const within=vm.runInNewContext(`(${budgetSource})`);
assert.ok(within({elapsedMs:3000,syncCalls:12}));
assert.ok(within({elapsedMs:3000,syncCalls:13}),'phase and deadline tolerance allow a boundary call');
assert.ok(within({elapsedMs:4250,syncCalls:17}),'a delayed host receipt does not turn 4 Hz into a false failure');
assert.equal(within({elapsedMs:3000,syncCalls:17}),false,'the original excess count still fails in an actual three-second window');
assert.equal(within({elapsedMs:4250,syncCalls:26}),false,'a longer receipt window cannot excuse 6 Hz');
for(const elapsedMs of [0,-1,NaN,Infinity])assert.equal(within({elapsedMs,syncCalls:12}),false);
for(const syncCalls of [0,-1,12.5,NaN,Infinity])assert.equal(within({elapsedMs:3000,syncCalls}),false);
assert.match(source,/!openingRenderWithinBudget\(intro\)/,'the release gate must use the tested guard');

// Execute the production sampler with delayed browser/host scheduling. The
// browser clock, rather than the requested wait, defines the captured window.
const a=source.indexOf('async function sample('),b=source.indexOf('\n  const intro=',a);
assert.ok(a>=0&&b>a);
let now=1000,expectedDuration=3000;
const scope={performance:{now:()=>now},__frames:[],__mutations:{},Germany3D:{inspectAssets:()=>({render:{},memory:{}})},document:{getElementById:()=>({width:390,height:844})}};
scope.window=scope;
scope.page={evaluate:callback=>vm.runInNewContext(`(${callback.toString()})()`,scope),waitForTimeout:async ms=>{assert.equal(ms,expectedDuration);scope.__frames=[now+250,now+500,now+750,now+1000];now+=expectedDuration+1250}};
const sample=vm.runInNewContext(`${source.slice(a,b)};sample`,scope);
const result=await sample();
assert.equal(result.elapsedMs,4250);assert.equal(result.syncCalls,4);
assert.equal(result.frameMs.p50,250);assert.ok(within(result));
expectedDuration=10000;
const steady=await sample(expectedDuration);assert.equal(steady.elapsedMs,11250);assert.equal(steady.syncCalls,4);assert.ok(within(steady));
console.log('Measured opening-screen duration, delayed receipts and real excess cadence checks OK');

// A fast idle tail must never hide a stall during real movement and loading.
const assess=source.match(/function airTimingWithinBudget\([\s\S]*?\n\}/)?.[0];
assert.ok(assess);
const airWithin=vm.runInNewContext(`(${assess})`);
const smooth={elapsedMs:1000,syncCalls:60,frameMs:{p95:18}};
const busy={...smooth,movingFrames:45,inputResponses:3};
assert.ok(airWithin({...smooth,loading:busy}));
for(const bad of [{movingFrames:0},{inputResponses:0},{syncCalls:29},{frameMs:{p95:45}},{frameMs:{p95:null}}]){
 assert.equal(airWithin({...smooth,loading:{...busy,...bad}}),false);
}
assert.equal(airWithin({...smooth,loading:null}),false);
assert.equal(airWithin({...smooth,syncCalls:24,loading:busy}),false);

// Simulate the real sync hook while browser time advances in keyboard holds.
// Five frames after 80 ms of initial blocking, then a long steady tail.
let key=null,position=0,triggered=false;
Object.assign(scope,{
 __inputPose:()=>({x:position,y:0}),__inputLatencies:[],
 Germany3D:{inspectAssets:()=>({render:{},memory:{}}),officeAssetsReady:false,
  prepareOfficeAssets:({background})=>{assert.equal(background,true);triggered=true;now+=80},
  sync:()=>{scope.__frames.push(now);if(key){position++;if(!scope.__inputLatencies.length)scope.__inputLatencies.push(16)}}
 }
});
const originalSync=scope.Germany3D.sync;
scope.page={
 evaluate:(callback,arg)=>vm.runInNewContext(`(${callback.toString()})(${JSON.stringify(arg)})`,scope),
 keyboard:{down:async k=>{assert.equal(key,null);key=k},up:async k=>{assert.equal(key,k);key=null}},
 waitForTimeout:async ms=>{
  assert.ok(triggered);
  for(let i=0;i<ms;i+=16){
   now+=16;
   if(scope.__frames.length>=4)scope.Germany3D.officeAssetsReady=true;
   scope.Germany3D.sync();
  }
 }
};
const streaming=await sample(3000,true);
assert.equal(key,null);assert.equal(scope.Germany3D.sync,originalSync);
assert.equal(streaming.loading.syncCalls,5);
assert.equal(streaming.loading.movingFrames,5);
assert.equal(streaming.loading.elapsedMs,160);
assert.equal(streaming.loading.frameMs.max,96);
assert.equal(streaming.loading.frameMs.over50,1);
assert.equal(streaming.frameMs.p95,16);
assert.equal(airWithin(streaming),false);
console.log('Real keyboard overlap and isolated loading-window budget OK');
