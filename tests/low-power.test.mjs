import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createHash,webcrypto} from 'node:crypto';

function profile(navigator={},search='',extra={}){
 const scope={navigator,location:{search},URLSearchParams,AbortController,DOMException,setTimeout,clearTimeout,...extra};
 vm.runInNewContext(readFileSync('asset-queue.js','utf8'),scope);
 return scope.GermanyAssetQueue;
}

test('small desktops and explicit overrides choose one profile without a GPU fingerprint',()=>{
 assert.equal(profile({hardwareConcurrency:4,deviceMemory:4}).compact,true);
 assert.equal(profile({hardwareConcurrency:4}).compact,true);
 assert.equal(profile({hardwareConcurrency:4,deviceMemory:8}).compact,true);
 assert.equal(profile({hardwareConcurrency:8,deviceMemory:4}).compact,true);
 assert.equal(profile({connection:{saveData:true}}).compact,true);
 assert.equal(profile({hardwareConcurrency:12,deviceMemory:8}).compact,false);
 assert.equal(profile({}).compact,false);
 assert.equal(profile({},'?quality=low').compact,true);
 assert.equal(profile({hardwareConcurrency:4},'?quality=high').compact,false);
});

test('background streaming leaves a slot for input-driven requests',async()=>{
 const queue=profile({},'?quality=low',{requestIdleCallback:fn=>setImmediate(fn)}).createAssetQueue();
 let finish;
 const first=queue.enqueue(()=>new Promise(resolve=>finish=resolve),{background:true});
 const second=queue.enqueue(()=>2,{background:true});
 await new Promise(setImmediate);
 assert.equal(queue.inspect().pending,1);
 assert.equal(await queue.enqueue(()=>3,{foreground:true}),3);
 finish(1);
 assert.deepEqual(await Promise.all([first,second]),[1,2]);
 assert.equal(queue.inspect().active,0);
});

test('door admission promotes only the waiting office group, preserving cancellation and concurrency',async()=>{
 const queue=profile({},'?quality=low',{requestIdleCallback:fn=>setImmediate(fn)}).createAssetQueue();
 const order=[],controller=new AbortController();
 let finish,finishOffice;
 const streaming=queue.enqueue(()=>new Promise(resolve=>finish=resolve),{background:true,group:'office'});
 const unrelated=queue.enqueue(()=>order.push('distant'),{background:true});
 const second=queue.enqueue(()=>new Promise(resolve=>{order.push('office');finishOffice=resolve}),{background:true,group:'office'});
 const cancelled=queue.enqueue(()=>order.push('cancelled'),{background:true,group:'office',signal:controller.signal});
 await new Promise(setImmediate);
 assert.equal(queue.inspect().active,1);
 queue.promote('office');queue.promote('office');
 await new Promise(setImmediate);
 assert.equal(queue.inspect().active,2);
 assert.deepEqual(order,['office']);
 controller.abort();await assert.rejects(cancelled,{name:'AbortError'});
 finishOffice();await second;
 assert.equal(queue.inspect().active,1);
 assert.deepEqual(order,['office']);
 finish();await Promise.all([streaming,unrelated]);
 assert.deepEqual(order,['office','distant']);
 assert.equal(queue.inspect().active,0);
});

test('slow play sheds work in two bounded stages, never on a single hitch or while paused',()=>{
 const api=profile(),high=profile({},'?quality=high');
 for(let i=0;i<120;i++){api.observeFrame(.25,false);api.observeFrame(.12,true);api.observeFrame(2,true)}
 for(let i=0;i<120;i++)api.observeFrame(i%10?.016:.06,true);
 assert.equal(api.pressure,0);
 for(let i=0;i<30;i++)api.observeFrame(.04,true);
 assert.equal(api.pressure,1);
 for(let i=0;i<180;i++){api.observeFrame(.016,true);high.observeFrame(.12,true)}
 assert.equal(api.pressure,1);
 assert.equal(high.pressure,0);
 for(let i=0;i<180;i++)api.observeFrame(.06,true);
 assert.equal(api.pressure,2);
 assert.equal(api.compact,false,'never replace an in-use atlas bank');
});

test('under pressure city and background work share one paced slot, with immediate speech and door priority',async()=>{
 const idle=[],order=[],api=profile({},'',{requestIdleCallback:(fn,o)=>{assert.ok(o.timeout>0&&o.timeout<=100);idle.push(fn)}});
 const queue=api.createAssetQueue();
 for(let i=0;i<30;i++)api.observeFrame(.05,true);
 let release;
 const first=queue.enqueue(()=>new Promise(resolve=>{order.push('city');release=resolve}),{streaming:true});
 const room=queue.enqueue(()=>order.push('room'),{background:true,group:'office'});
 const next=queue.enqueue(()=>order.push('next'),{streaming:true});
 await new Promise(setImmediate);
 assert.equal(idle.length,1);idle.shift()();await new Promise(setImmediate);
 assert.deepEqual(order,['city']);
 await queue.enqueue(()=>order.push('speech'),{foreground:true});
 queue.promote('office');await room;
 assert.deepEqual(order,['city','speech','room']);
 release();await first;
 assert.equal(idle.length,1);idle.shift()();await next;
 assert.deepEqual(order,['city','speech','room','next']);
 assert.equal(queue.inspect().active,0);
});

test('a stream that takes a full frame already yielded, even without idle callbacks',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const api=profile({},'?quality=low');
 const queue=api.createAssetQueue();
 const first=queue.enqueue(()=>{api.observeFrame(.016,true);return 1},{streaming:true});
 const second=queue.enqueue(()=>2,{background:true});
 t.mock.timers.tick(16);
 await new Promise(setImmediate);
 assert.equal(queue.inspect().pending,0);
 assert.deepEqual(await Promise.all([first,second]),[1,2]);
});

test('deferred work rechecks visibility, cancellation and urgency on wakeup',async()=>{
 const idle=[],api=profile({},'?quality=low',{requestIdleCallback:fn=>idle.push(fn)});
 let hidden=false,started=0;
 const queue=api.createAssetQueue({isHidden:()=>hidden});
 const controller=new AbortController();
 const first=queue.enqueue(()=>++started,{streaming:true,signal:controller.signal});
 const second=queue.enqueue(()=>++started,{streaming:true});
 controller.abort();await assert.rejects(first,{name:'AbortError'});
 hidden=true;idle.shift()();await new Promise(setImmediate);
 assert.equal(started,0);
 hidden=false;queue.pump();idle.shift()();
 assert.equal(await second,1);
});

test('compact train uses the bundled coach and preserves the full-length fit',()=>{
 const source=readFileSync('world3d.js','utf8');
 const urls=source.match(/const trainModelUrls=(\[[\s\S]*?\]);/)[1];
 const coach=lowPower=>vm.runInNewContext(urls,{lowPower})[1].split('?')[0];
 const triangles=path=>{
  const data=readFileSync(path),gltf=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)));
  return gltf.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+gltf.accessors[p.indices??p.attributes.POSITION].count/3,0);
 };
 const compact=coach(true),data=readFileSync(compact);
 assert.match(compact,/n-wagen-coach-compact\.glb$/);
 assert.ok(triangles(compact)<=500&&data.length<=30000);
 const headerSize=data.readUInt32LE(12),doc=JSON.parse(data.subarray(20,20+headerSize));
 assert.equal(doc.meshes.length,1);
 assert.equal(doc.meshes[0].primitives.length,1);
 assert.equal(doc.materials.length,1);
 assert.equal(doc.extensionsRequired,undefined);
 assert.equal(doc.images,undefined);
 const license=readFileSync('assets/models/open-l-gauge-nwagen/LICENSES.md','utf8');
 assert.ok(license.includes(createHash('sha256').update(data).digest('hex')));
 // Bounds alone missed an earlier stubby cabin with a tall roof collector.
 // Verify that the roof runs almost the full length and the side band has windows.
 const positions=doc.accessors[doc.meshes[0].primitives[0].attributes.POSITION];
 const view=doc.bufferViews[positions.bufferView];
 const points=Array.from({length:positions.count},(_,i)=>{
  const o=28+headerSize+(view.byteOffset||0)+(positions.byteOffset||0)+i*view.byteStride;
  return [data.readFloatLE(o),data.readFloatLE(o+4),data.readFloatLE(o+8)];
 });
 for(const s of [-1,1]){
  assert.ok(points.some(([x,y])=>s*x>2.29&&y>=1.27));
  const windows=points.filter(([,y,z])=>s*z>.49&&Math.abs(y-.73)<.001);
  assert.ok(new Set(windows.map(([x])=>x)).size>=18);
 }
 for(const [axis,extent] of [4.82,1.28,1.12].entries()){
  const values=points.map(p=>p[axis]);
  assert.ok(Math.abs(Math.max(...values)-Math.min(...values)-extent)<1e-5);
 }
 assert.equal(coach(false),compact,"distant trains always start with the lightweight coach");
 const detail=source.match(/loadLocalModel\("([^"]+\/n-wagen-coach\.glb)\?/)[1];
 assert.ok(triangles(detail)>40000);
 assert.match(source,/if\(!lowPower\)queueCityModel[\s\S]*?deferred:true,nearRail:true/);
 assert.match(source,/sourceIndex===1\?\{x:1\.12,y:1\.28,z:4\.82\}/);
});

for(const mode of ['compact','corrupt','missing'])test('small WebP delivery and verified fallback: '+mode,async()=>{
 const requests=[],scope={Uint8Array,DataView,Blob,URL,crypto:webcrypto,location:{href:'http://localhost/'},
  GermanyAssetQueue:{compact:true},console:{warn(){}},fetch:async url=>{
   const path=new URL(url,'http://localhost/').pathname.slice(1);requests.push(path);
   const compact=path.includes('-compact.webp');
   if(compact&&mode==='missing')return {ok:false,status:404};
   const data=readFileSync(path);
   if(compact&&mode==='corrupt')data[data.length-1]^=1;
   return {ok:true,json:async()=>JSON.parse(data),arrayBuffer:async()=>data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)};
  }};
 vm.runInNewContext(readFileSync('tourist-animation.js','utf8'),scope);
 for(const dir of ['characters/borderPourer','characters/bayern','characters/alice','characters/merkel','tourists/towelMan','tourists/towelWoman']){
  const url='assets/'+dir+'/manifest.json',original=JSON.parse(readFileSync(url));
  for(const movementOnly of dir.startsWith('tourists')?[true,false]:[false]){
   requests.length=0;
   const {manifest,objectURL}=await scope.TouristAnimations.load(url,{movementOnly});
   const bytes=Buffer.from(await (await fetch(objectURL)).arrayBuffer());URL.revokeObjectURL(objectURL);
   assert.deepEqual(manifest.frame_size,original.frame_size);
   assert.deepEqual(manifest.pivot,original.pivot);
   assert.equal(!!manifest.movementOnly,movementOnly);
   assert.match(requests[1],/-compact\.webp$/);
   const scale=mode==='compact'?2:1;
   assert.equal(requests.length,mode==='compact'?2:3);
   const bits=bytes.readUInt32LE(21);
   assert.deepEqual([(bits&16383)+1,((bits>>>14)&16383)+1],original.image_size.map(n=>n/scale));
   if(scale===2)assert.ok(bytes.length<(movementOnly?original.movement_delivery:original.delivery).bytes);
  }
 }
});
