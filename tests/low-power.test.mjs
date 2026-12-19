import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createHash,webcrypto} from 'node:crypto';

function profile(navigator={},search=''){
 const scope={navigator,location:{search},URLSearchParams,AbortController,setTimeout,clearTimeout};
 vm.runInNewContext(readFileSync('asset-queue.js','utf8'),scope);
 return scope.GermanyAssetQueue;
}

test('small desktops and explicit overrides choose one profile without a GPU fingerprint',()=>{
 assert.equal(profile({hardwareConcurrency:4,deviceMemory:4}).compact,true);
 assert.equal(profile({hardwareConcurrency:4}).compact,true);
 assert.equal(profile({hardwareConcurrency:12,deviceMemory:8}).compact,false);
 assert.equal(profile({}).compact,false);
 assert.equal(profile({},'?quality=low').compact,true);
 assert.equal(profile({hardwareConcurrency:4},'?quality=high').compact,false);
});

test('background streaming leaves a slot for input-driven requests',async()=>{
 const queue=profile({},'?quality=low').createAssetQueue();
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
 const queue=profile({},'?quality=low').createAssetQueue();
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

test('sustained slow frames step down once, ignoring isolated stalls, menus and resume',()=>{
 const source=readFileSync('world3d.js','utf8');
 const fn=source.match(/function observeFrame\([^)]*\)\{[\s\S]+?\n  \}/)[0];
 let changes=0;
 const scope={GermanyAssetQueue:profile(),resize:()=>changes++};
 const frame=vm.runInNewContext('let underPressure=false,slowFrames=0;('+fn+')',scope);
 for(let i=0;i<60;i++){frame(.05,true);frame(.016,true);frame(.25,false)}
 for(let i=0;i<29;i++)frame(.04,true);
 frame(2,true);
 assert.equal(changes,0);
 for(let i=0;i<60;i++)frame(.04,true);
 assert.equal(changes,1);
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
 assert.ok(triangles(coach(false))>40000);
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
