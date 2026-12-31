import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import * as T from '../assets/vendor/three/0.186.0/build/three.module.min.js';
import {createPoliceSprites,policeSpriteFrame,policeTier,POLICE_SPRITE_LAYOUT} from '../police-sprites.js';

test('wanted escalation selects four readable equipment tiers',()=>{
  assert.deepEqual([1,2,3,4,5].map(policeTier),['patrol','patrol','protective','riot','heavy']);
});
test('blocked police freeze distance clock and hold neutral complete feet',()=>{
  const state={};
  const p=policeSpriteFrame(state,{distance:POLICE_SPRITE_LAYOUT.cycleDistance/4,facing:Math.PI/2});
  assert.equal(p.row,1);assert.equal(p.frame,2);
  for(let i=0;i<10;i++)assert.equal(policeSpriteFrame(state,{distance:0,dt:.1,facing:Math.PI/2}).row,4);
  assert.equal(state.distance,POLICE_SPRITE_LAYOUT.cycleDistance/4);
  assert.equal(policeSpriteFrame(state,{distance:POLICE_SPRITE_LAYOUT.cycleDistance/4,facing:Math.PI/2}).frame,4);
});
test('actions use painted ticket and warning keys only while planted',()=>{
  assert.equal(policeSpriteFrame({},{gesture:'ticket'}).row,6);
  assert.equal(policeSpriteFrame({},{talking:true}).row,5);
  assert.equal(policeSpriteFrame({},{gesture:'ticket',distance:1}).row,0);
  assert.equal(policeSpriteFrame({age:100},{talking:true,reducedMotion:true}).frame,2);
});
test('a reprimand lifts once, then eases through small accents on the same clock at 30 and 60 Hz',()=>{
  for(const gesture of ['warning','ticket']){
    const sample=hz=>{
      const state={};
      const poses=Array.from({length:hz*6+1},(_,i)=>policeSpriteFrame(state,{gesture,dt:i?1/hz:0}));
      const lift=poses.map(p=>p.lift);
      assert.equal(lift[0],0);
      assert.ok(new Set(lift.slice(0,hz)).size>hz*.8,'a continuous first lift');
      assert.ok(lift.slice(hz).every(value=>value>=.8&&value<=1),'no full drops while talking');
      assert.ok(new Set(lift.slice(hz)).size>hz,'a living hold');
      assert.ok(lift.slice(1).every((v,i)=>Math.abs(v-lift[i])<2/hz),'no snaps at reversals');
      assert.equal(policeSpriteFrame(state,{gesture,dt:0}).lift,lift.at(-1));
      assert.equal(policeSpriteFrame(state,{gesture,reducedMotion:true}).lift,1);
      return lift;
    };
    const slow=sample(30),fast=sample(60);
    assert.ok(slow.every((v,i)=>Math.abs(v-fast[2*i])<1e-10));
  }
});
test('a cancelled planted gesture lowers its arm before returning to idle',()=>{
  const state={};policeSpriteFrame(state,{gesture:'warning'});
  for(let i=0;i<4;i++)policeSpriteFrame(state,{gesture:'warning',dt:.1});
  assert.equal(policeSpriteFrame(state,{dt:.1}).row,5);
  for(let i=0;i<4;i++)policeSpriteFrame(state,{dt:.1});
  assert.equal(policeSpriteFrame(state,{dt:0}).row,4);
});
test('stopping mid-accent lowers from the displayed angle and never pumps the arm again',()=>{
  const state={};
  for(let i=0;i<72;i++)policeSpriteFrame(state,{gesture:'warning',dt:1/30});
  const start=state.pose.lift;
  assert.ok(start<.95&&start>.8);
  let previous=start;
  for(let i=0;i<31;i++){
    const pose=policeSpriteFrame(state,{dt:1/30});
    const lift=pose.row===4?0:pose.lift;
    assert.ok(lift<=previous&&previous-lift<.055);
    previous=lift;
  }
  assert.equal(state.pose.row,4);
  assert.equal(policeSpriteFrame(state,{gesture:'warning'}).lift,0);
});
test('view-relative facing uses actual front, rear and both side rows',()=>{
  assert.deepEqual([0,Math.PI/2,Math.PI,-Math.PI/2].map(facing=>policeSpriteFrame({},{facing,distance:1}).row),[0,1,2,3]);
  assert.equal(policeSpriteFrame({},{facing:Math.PI,cameraYaw:Math.PI,distance:1}).row,0);
});

test('admitted adult paint uses the selected reference height and proportional planted stride',async()=>{
  const original={fetch:globalThis.fetch,Image:globalThis.Image},jobs=[],camera=new T.PerspectiveCamera();
  const system=createPoliceSprites(T,{camera,queueAsset:(_position,_priority,run)=>jobs.push(run)});
  try{
    globalThis.fetch=async()=>({ok:true,blob:async()=>new Blob(['police source'])});
    globalThis.Image=class{set src(value){if(value)queueMicrotask(()=>this.onload?.())}};
    const fallback=new T.Group(),host=new T.Group(),actor={};
    host.add(fallback);host.position.set(-6,.4,3);host.rotation.y=.9;
    camera.position.set(1,4,8);camera.lookAt(1,0,0);
    system.attach(actor,host);assert.equal(await jobs[0](),true);
    assert.equal(system.update(actor),true);assert.equal(fallback.visible,false);
    assert.equal(POLICE_SPRITE_LAYOUT.figureWorldHeight,1.8);
    const paint=host.children[1],{width,height}=paint.geometry.parameters;
    assert.ok(Math.abs(height-1.8*614.4/400)<1e-12,'the adult source uses the selected reference height');
    assert.ok(Math.abs(width/height-160/192)<1e-12);
    const bearing=camera.position.clone().sub(host.position).setY(0).normalize();
    assert.ok(paint.getWorldDirection(new T.Vector3()).distanceTo(bearing)<1e-6);
    assert.ok(paint.geometry.attributes.spriteDepthFoot);
    assert.equal(POLICE_SPRITE_LAYOUT.cycleDistance,50.4);
    assert.equal(POLICE_SPRITE_LAYOUT.pivot,472/614.4);
  }finally{system.dispose();Object.assign(globalThis,original)}
});
test('only the speaking patrol borrows action keys without changing pose, footprint or depth',async()=>{
  const original={fetch:globalThis.fetch,Image:globalThis.Image},jobs=[],paths=[];
  const system=createPoliceSprites(T,{mobile:true,queueAsset:(_p,_n,run,owner)=>jobs.push({run,owner})});
  try{
    globalThis.fetch=async path=>{paths.push(path);return {ok:true,blob:async()=>new Blob(['texture'])}};
    globalThis.Image=class{width=1280;height=1536;set src(value){if(value)queueMicrotask(()=>this.onload?.())}};
    const actor={},host=new T.Group();
    system.attach(actor,host,{variant:'female'});await jobs[0].run();
    system.update(actor,{talking:true});
    const mesh=host.children[0],base=mesh.material.map,foot=mesh.geometry.attributes.spriteDepthFoot;
    assert.equal(jobs.length,1);
    const options={talking:true,closeup:true};
    system.update(actor,options);assert.equal(mesh.material.map,base);
    assert.equal(jobs[0].owner.foreground,false);
    assert.equal(jobs[1].owner.foreground,true);
    assert.equal(await jobs[1].run(),true);
    assert.match(paths[1],/closeups\/patrol-female\.webp/);
    let detail;
    for(const gesture of ['warning','ticket']){
      const key=gesture==='ticket'?3:2,positions=new Set();
      for(let tick=0;tick<16;tick++){
        system.update(actor,{...options,gesture,dt:tick?1/16:0});
        assert.equal(host.children[0],mesh);assert.equal(mesh.geometry.attributes.spriteDepthFoot,foot);
        assert.notEqual(mesh.material.map,base);detail=mesh.material.map;
        const {uv,position}=mesh.geometry.attributes;
        const {start,count}=mesh.geometry.drawRange,indices=mesh.geometry.index.array.subarray(start,start+count);
        const foreground=[...new Set(indices)].filter(i=>foot.getZ(i)>0);
        assert.ok(foreground.length>3,'the hand has depth ahead of the shirt');
        assert.ok([0,1,2,3].every(i=>foot.getZ(i)===0),'the body stays on its original plane');
        positions.add(foreground.map(i=>position.getX(i)).join(','));
        assert.equal(uv.getX(0),key%2/2);assert.equal(uv.getY(0),1-(key>>1)/2);
      }
      assert.ok(positions.size>=14,'the arm geometry moves between painted keys');
      system.update(actor,{...options,gesture,reducedMotion:true});
      assert.equal(mesh.geometry.drawRange.count,6,'reduced motion uses the intact raised painting');
    }
    let freed=0;detail.addEventListener('dispose',()=>freed++);
    system.update(actor,{distance:1});
    assert.deepEqual(mesh.geometry.drawRange,{start:0,count:6},'walk draws the original quad only');
    assert.equal(freed,1);assert.equal(mesh.material.map,base);
    assert.equal(system.inspect().resources.length,1);
    system.update(actor,options);system.detach(actor);
    assert.ok(jobs[2].owner.controller.signal.aborted);
    assert.equal(await jobs[2].run(),false);
    assert.equal(system.inspect().resources.length,0);
  }finally{system.dispose();Object.assign(globalThis,original)}
});
test('both four-key packs retain the native patrol artwork and planted baseline',()=>{
  const receipts=JSON.parse(readFileSync('assets/characters/closeups/patrol.json'));
  const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
  for(const name of ['patrol-male','patrol-female']){
    const spec=receipts[name],bytes=readFileSync('assets/characters/closeups/'+name+'.webp');
    assert.equal(digest(readFileSync(spec.source)),spec.sourceSha256);
    assert.equal(digest(bytes),spec.sha256);assert.ok(bytes.length<256*1024);
    assert.equal(bytes.toString('ascii',12,16),'VP8X');
    assert.equal(bytes.readUIntLE(24,3)+1,1280);assert.equal(bytes.readUIntLE(27,3)+1,1536);
    assert.equal(spec.bounds.length,4);
    for(const [l,t,r,b] of spec.bounds)assert.ok(l>4&&r<636&&Math.abs(t-90)<=2&&Math.abs(b-590)<=2);
  }
});
test('one admitted texture job is shared; final detach aborts it and preserves fallback',()=>{
  const jobs=[],owner={};
  const system=createPoliceSprites({}, {queueAsset:(position,priority,run,lifetime)=>jobs.push({position,priority,run,lifetime}),mobile:true});
  const one={},two={},mesh={visible:true};
  const host={position:{x:0,z:0},children:[mesh]};
  system.attach(one,host,{tier:'heavy',variant:'female'});system.attach(two,host,{tier:'heavy',variant:'female'});
  assert.equal(jobs.length,1);assert.equal(system.inspect().resources[0].refs,2);
  assert.equal(system.update(one,{distance:1}),false);assert.equal(mesh.visible,true);
  system.detach(one);assert.equal(jobs[0].lifetime.retired,false);
  system.detach(two);assert.equal(jobs[0].lifetime.controller.signal.aborted,true);assert.equal(system.inspect().resources.length,0);
  system.dispose();assert.equal(system.inspect().retired,true);
});
test('tier replacement cancellation releases both pending and current requests',()=>{
  const jobs=[],system=createPoliceSprites({}, {queueAsset:(p,n,run,lifetime)=>jobs.push(lifetime)}),actor={};
  system.attach(actor,{position:{x:0,z:0},children:[]});system.update(actor,{tier:'heavy'});
  assert.equal(system.inspect().resources.length,2);
  system.update(actor,{dt:.1});assert.equal(system.inspect().resources.length,2);
  system.detach(actor);assert.equal(system.inspect().resources.length,0);assert.ok(jobs.every(j=>j.controller.signal.aborted));
});

test('shared pending texture admission follows the nearest surviving officer',()=>{
  const jobs=[],system=createPoliceSprites({}, {queueAsset:(position,priority,run,lifetime)=>jobs.push({position,lifetime})});
  const far={},near={},farHost={position:{x:1000,z:1000},children:[]},nearHost={position:{x:0,z:0},children:[]};
  system.attach(far,farHost);system.attach(near,nearHost);
  assert.equal(jobs.length,1);
  assert.deepEqual(jobs[0].position(0,0),{x:0,z:0},'admission must consider every live consumer');
  assert.deepEqual(jobs[0].position(1000,1000),{x:1000,z:1000});
  system.detach(far);nearHost.position.x=12;nearHost.position.z=34;
  assert.deepEqual(jobs[0].position(1000,1000),{x:12,z:34},'a retired first host cannot strand the survivor');
  assert.equal(system.inspect().resources[0].refs,1);assert.equal(jobs[0].lifetime.retired,false);
  system.detach(near);assert.equal(jobs[0].lifetime.retired,true);
});
test('every encoded gender/equipment/client atlas is bound to a digest and bounded decode',()=>{
  const path=new URL('../assets/characters/police/manifest.json',import.meta.url);
  const manifest=JSON.parse(readFileSync(path));assert.equal(Object.keys(manifest.variants).length,8);
  assert.equal(manifest.figureHeightWorld,2.33);assert.equal(manifest.sourceFigureHeight,400);
  assert.equal(manifest.sourceFrameHeight,614.4);assert.equal(manifest.cycleDistance,65.24);
  assert.ok(Math.abs(POLICE_SPRITE_LAYOUT.cycleDistance-manifest.cycleDistance*POLICE_SPRITE_LAYOUT.figureWorldHeight/manifest.figureHeightWorld)<1e-10);
  for(const variants of Object.values(manifest.variants))for(const [client,asset] of Object.entries(variants)){
    const bytes=readFileSync(new URL(asset.file,path));assert.equal(bytes.length,asset.bytes);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256);
    assert.ok(asset.width<=2048&&asset.height<=2048);assert.equal(asset.decodedRGBA,asset.width*asset.height*4);
    assert.ok(asset.bytes<2*1024*1024);assert.ok(asset.decodedRGBA<16*1024*1024);
    assert.equal(asset.width,client==='mobile'?960:1280);
  }
});

test('the actual procedural police fallback shares the selected height and keeps its feet on ground',()=>{
  const source=readFileSync(new URL('../world3d.js',import.meta.url),'utf8');
  const start=source.indexOf('  function character('),end=source.indexOf('\n  function fitStreetFallback',start);
  assert(start>=0&&end>start);
  const box=source.match(/^  const box=.+$/m)?.[0];assert(box);
  const material=new T.MeshBasicMaterial(),context={T,POLICE_SPRITE_LAYOUT,M:{police:material,skin:material,dark:material}};
  const root=vm.runInNewContext(box+'\n'+source.slice(start,end)+'\ncharacter("police")',context);
  try{
    const bounds=new T.Box3().setFromObject(root);
    assert.equal(root.name,'police animated 3D fallback');
    assert(Math.abs(bounds.min.y)<1e-6,'grounded procedural feet');
    assert(Math.abs(bounds.max.y-1.8)<1e-6,'actual cap crown shares reference height');
  }finally{root.traverse(node=>node.geometry?.dispose());material.dispose()}
});
