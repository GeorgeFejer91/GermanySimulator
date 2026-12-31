import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {anchorBlend,createPaintedAnchor,gaussianFlowPhase,lipFrame} from '../buergeramt-painted-anchor.js';
import {nativeMouthRect,nativeMouthAngle,nativeMouthGap,nativeMouthProfile,mouthProfileValues,validateMouthProfile} from '../buergeramt-mouth-paint.js';
const manifest=JSON.parse(readFileSync(new URL('../assets/buergeramt/animation/clerk.json',import.meta.url)));

test('paired lip coordinates follow the painted centre and slope, including the stamp reversal',()=>{
 const [w,h]=manifest.canvas_xy;
 const frames=new Map(manifest.states.map(state=>[state.id,lipFrame(state,manifest.canvas_xy)]));
 for(const [key,cx,cy,dx,dy] of [['ready',578,167,16,-1.5],['knick-stamp-handoff2',558,187,15,1],['stamp-2',554,204,15.5,3.5],['contact',538,228,15,3]]){
  const [x,y,a,b]=frames.get(key);
  assert(Math.hypot(w/2+x*h-cx,h-y*h-cy)<1,key+' centre');
  assert(Math.hypot(a*h-dx,-b*h-dy)<1,key+' corner span');
 }
});

test('mouth registrations belong to each encoded painting, independently of names and arc timing',()=>{
 for(const name of ['clerk','aktenkurier','archivbotin','formularsammler','nummernfluesterer','nachtschichtmelderin','pfandarchitektin','kopiependler','warteschlangenpoetin','renter','parent','pensioner']){
  const original=JSON.parse(readFileSync(new URL(`../assets/buergeramt/animation/${name}.json`,import.meta.url))),copy=structuredClone(original),renames=new Map();
  for(const s of copy.states)if(!['ready','raised','contact','refusal','work','gesture'].includes(s.id)){const previous=s.id;s.id='renamed-'+renames.size;renames.set(previous,s.id)}
  for(const p of copy.segments){p.from=renames.get(p.from)??p.from;p.to=renames.get(p.to)??p.to}
  for(const arc of copy.arcs)arc.duration*=2;
  for(const state of original.states){const a=nativeMouthRect(original,state.id),b=nativeMouthRect(copy,renames.get(state.id)??state.id);assert.deepEqual(a,b);assert(a.every(Number.isFinite));assert(a[0]>0&&a[0]<1&&a[1]>0&&a[1]<1);assert.deepEqual(a,[state.mouth_xywh[0]/original.canvas_xy[0],1-state.mouth_xywh[1]/original.canvas_xy[1],state.mouth_xywh[2]/original.canvas_xy[0],state.mouth_xywh[3]/original.canvas_xy[1]])}
  delete copy.states[1].mouth_xywh;assert.throws(()=>nativeMouthRect(copy,copy.states[1].id),/Unregistered native mouth pose/);
  for(const state of original.states){assert.equal(nativeMouthAngle(original,state.id),state.mouth_angle);assert.deepEqual(nativeMouthGap(original,state.id),state.mouth_gap);assert.deepEqual(nativeMouthProfile(original,state.id),nativeMouthProfile(copy,renames.get(state.id)??state.id))}
  delete copy.states[0].mouth_angle;assert.throws(()=>nativeMouthAngle(copy,copy.states[0].id),/Unregistered native lip angle/);
  copy.states[0].mouth_angle=NaN;assert.throws(()=>nativeMouthAngle(copy,copy.states[0].id),/Unregistered native lip angle/);
 }
});

test('native mouth coordinates survive the existing source-to-manifest build contract',()=>{
 const load=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url))),base='assets/sprite-sources/buergeramt/gaussian-arcs/';
 for(const name of ['aktenkurier','archivbotin','formularsammler','nummernfluesterer','nachtschichtmelderin','pfandarchitektin','kopiependler','warteschlangenpoetin','renter','parent','pensioner']){
  const spec=load(base+name+(['renter','parent','pensioner'].includes(name)?'':'-work-gesture')+'.json'),compiled=load('assets/buergeramt/animation/'+name+'.json');
  for(const state of spec.states){const key=compiled.states.find(s=>s.id===state.id);assert.deepEqual(key.mouth_xywh,state.mouth_xywh);assert.equal(key.mouth_angle,state.mouth_angle);assert.deepEqual(key.mouth_gap,state.mouth_gap);assert.deepEqual(key.mouth_profile,state.mouth_profile)}
 }
 for(const state of [...load('assets/previews/knick-splats/manifest.json').anchors,...load(base+'knick-stamp-handoff.json').frames]){const key=manifest.states.find(s=>s.id===state.id);assert.deepEqual(key.mouth_xywh,state.mouth_xywh);assert.equal(key.mouth_angle,state.mouth_angle);assert.deepEqual(key.mouth_profile,state.mouth_profile)}
});

test('mouth profiles reject crossed surfaces, detached corners and non-finite controls',()=>{
 const profile=nativeMouthProfile(manifest,'ready');
 for(const change of [p=>p.source_upper[2]=p.crease[2]+.1,p=>p.open_lower[4]+=.1,p=>p.crease[1]=NaN,p=>p.corners.reverse(),p=>p.width[1]=1]){
  const bad=structuredClone(profile);change(bad);assert.throws(()=>validateMouthProfile(bad,'test'),/native lip/);
 }
 const values=mouthProfileValues(profile);assert.equal(values.curves.length,16);assert.deepEqual(values.tail,[profile.source_lower[4],...profile.corners]);
});
test('liquid phase lag stays monotonic, recovers keys and does not stop at inbetweens',()=>{
 // The closed-form derivative is bounded by 1 ± .085π; numerical sampling
 // checks arbitrary parts and both playback directions without trusting GLSL.
 for(let k=0;k<60;k++){
  const point=[Math.sin(k)*.6,k/60],epsilon=1e-6;
  assert.equal(gaussianFlowPhase(0,point),0);assert.equal(gaussianFlowPhase(1,point),1);
  let previous=-1;
  for(let n=0;n<=1000;n++){
   const phase=n/1000,u=gaussianFlowPhase(phase,point);
   assert(u>=0&&u<=1);assert(u>previous);previous=u;
   if(n>0&&n<1000){const slope=(gaussianFlowPhase(phase+epsilon,point)-gaussianFlowPhase(phase-epsilon,point))/(2*epsilon);assert(slope>.73&&slope<1.27)}
  }
  for(const edge of [0,1])assert(Math.abs((gaussianFlowPhase(edge+epsilon,point)-gaussianFlowPhase(edge-epsilon,point))/(2*epsilon)-1)<1e-7);
  assert.equal(gaussianFlowPhase(.4,point,0),.4);
 }
});
test('main and bridge keys recover original paint without adding a clock or held interval',()=>{
 for(let n=0;n<manifest.segments.length;n++){
  const pair=manifest.segments[n],start=anchorBlend(manifest,{segment:n,u:0,arc:'raise'}),end=anchorBlend(manifest,{segment:n,u:1,arc:'raise'});
  assert.equal(start.state,pair.from);assert.equal(end.state,pair.to);assert.equal(start.mix,0);assert.equal(end.mix,1);assert.equal(start.effect,0);assert(end.effect<1e-12);
  assert.equal(anchorBlend(manifest,{segment:n,u:.5,arc:'raise'}).opacity,1);
  assert.equal(anchorBlend(manifest,{segment:n,u:1,arc:null}).opacity,1);
 }
 let previous=-1;for(let n=0;n<=100;n++){const blend=anchorBlend(manifest,{segment:0,u:n/100,arc:'raise'});assert.equal(blend.opacity,1);assert(blend.mix>=previous);assert(blend.effect>=0&&blend.effect<=1);previous=blend.mix}
 assert.equal(anchorBlend(manifest,{segment:0,u:.5,arc:null}).effect,0);
});
function rig(){
 const disposed=[],closed=[],members=new Set();
 class Vector2{set(x,y){this.x=x;this.y=y}}
 class Vector4{fromArray(a){[this.x,this.y,this.z,this.w]=a;return this}}
 class Vector3{constructor(){this.x=this.y=this.z=0}copy(other){Object.assign(this,other);return this}fromArray(a){[this.x,this.y,this.z]=a;return this}}
 class Matrix4{fromArray(a){this.elements=a.slice();return this}}
 class Color{copy(other){Object.assign(this,other);return this}}
 class Texture{constructor(bitmap){this.image=bitmap}dispose(){disposed.push(this)}}
 class Attribute{constructor(array,itemSize){this.array=array;this.itemSize=itemSize}}
 class PlaneGeometry{constructor(width,height,widthSegments,heightSegments){this.parameters={width,height,widthSegments,heightSegments};this.attributes={position:new Attribute(new Float32Array(12),3)};this.index={}}setAttribute(key,value){this.attributes[key]=value}dispose(){}}
 class InstancedBufferGeometry extends PlaneGeometry{constructor(){super();this.isInstancedBufferGeometry=true}}
 class MeshBasicMaterial{constructor(options){Object.assign(this,options);this.userData={};this.color=new Color()}dispose(){}}
 class Mesh{constructor(geometry,material){this.geometry=geometry;this.material=material;this.position=new Vector3();this.quaternion={copy(other){Object.assign(this,other)}};this.scale={set:(x,y,z)=>{this.size=y;this.stretch=[x,y,z]}};this.userData={}}}
 const THREE={Vector2,Vector3,Vector4,Matrix4,Color,Texture,PlaneGeometry,InstancedBufferGeometry,Float32BufferAttribute:Attribute,InstancedBufferAttribute:Attribute,MeshBasicMaterial,Mesh,ShaderChunk:{map_fragment:'texture2D(map,vMapUv)'},SRGBColorSpace:'srgb',LinearFilter:'linear',DoubleSide:'both'};
 const owner={attachPaint:mesh=>members.add(mesh),retirePaint:mesh=>members.delete(mesh)};
 const source={geometry:{parameters:{height:1.9}},scale:{y:1.2},position:{x:3,y:1.14,z:-7},quaternion:{},material:{color:{r:.8,g:.7,b:.6},userData:{breath:{value:.2}}}};
 return{THREE,owner,source,disposed,closed,members};
}
test('native paint stays hidden and preparation holds admission until its real material is compiled',async()=>{
 const oldFetch=globalThis.fetch,oldBitmap=globalThis.createImageBitmap,r=rig();let release,compiled=0,finished=false;
 const gate=new Promise(resolve=>{release=resolve});
 globalThis.fetch=async url=>({ok:true,arrayBuffer:async()=>{const bytes=readFileSync(new URL(url));return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}});
 globalThis.createImageBitmap=async()=>({width:1024,height:832,close(){r.closed.push(this)}});
 r.owner.preparePaint=async mesh=>{compiled++;assert.equal(mesh.visible,false);assert.ok(mesh.material.map?.image);assert.equal(mesh.material.forceSinglePass,true);assert.equal(mesh.geometry.instanceCount,256);await gate};
 let paint;
 try{
  const preparing=createPaintedAnchor({...r,manifest,paired:{count:256,rows:1,stride:5,textures:[{},{},{}]},manifestUrl:new URL('../assets/buergeramt/animation/clerk.json',import.meta.url)}).then(value=>{finished=true;return value});
  await new Promise(resolve=>setTimeout(resolve,10));assert.equal(compiled,1,'compile the actual mapped native patch before handover');assert.equal(finished,false,'existing sprite owns the whole pending interval');
  release();paint=await preparing;paint.update({segment:0,u:0,arc:'raise'},r.source,true);assert.equal(paint.inspect().visible,true);
  await paint.settle();assert.equal(compiled,1,'ordinary pose changes do not recompile');
 }finally{release();paint?.dispose();globalThis.fetch=oldFetch;globalThis.createImageBitmap=oldBitmap}
});
test('retiring a pending shader preparation cannot admit or leak its paintings',async()=>{
 for(const rejected of [false,true]){
 const oldFetch=globalThis.fetch,oldBitmap=globalThis.createImageBitmap,r=rig(),signal=new AbortController();let release,started=false;
 const gate=new Promise((resolve,reject)=>{release=()=>rejected?reject(new DOMException('Retired paint','AbortError')):resolve()});
 globalThis.fetch=async url=>({ok:true,arrayBuffer:async()=>{const bytes=readFileSync(new URL(url));return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}});
 globalThis.createImageBitmap=async()=>({width:1024,height:832,close(){r.closed.push(this)}});
 let materialFrees=0;r.owner.preparePaint=async mesh=>{started=true;mesh.material.dispose=()=>{materialFrees++};await gate};
 try{
  const preparing=createPaintedAnchor({...r,manifest,manifestUrl:new URL('../assets/buergeramt/animation/clerk.json',import.meta.url),signal:signal.signal});
  const retirement=assert.rejects(preparing,{name:'AbortError'});
  await new Promise(resolve=>setTimeout(resolve,10));assert.equal(started,true);signal.abort();assert.equal(r.members.size,0);assert.equal(r.closed.length,2);
  assert.equal(materialFrees,0,'native compile must retain its program until its readiness poll settles');
  release();await retirement;assert.equal(r.members.size,0);assert.equal(r.closed.length,2);assert.equal(materialFrees,1);
 }finally{release();globalThis.fetch=oldFetch;globalThis.createImageBitmap=oldBitmap}
 }
});
test('paint keeps registered canvas aspect/floor, bounds residency and cancels late decode',async()=>{
 const oldFetch=globalThis.fetch,oldBitmap=globalThis.createImageBitmap,r=rig();let bitmapGate=null,decodes=0,jobs=0;
 globalThis.fetch=async url=>({ok:true,arrayBuffer:async()=>{const bytes=readFileSync(new URL(url));return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}});
 globalThis.createImageBitmap=async()=>{decodes++;if(bitmapGate)await bitmapGate;return{width:1024,height:832,close(){r.closed.push(this)}}};
 try{
  const paired={count:256,rows:1,stride:5,textures:[{},{},{}]},signal=new AbortController(),paint=await createPaintedAnchor({...r,manifest,paired,manifestUrl:new URL('../assets/buergeramt/animation/clerk.json',import.meta.url),signal:signal.signal,queueLoad:job=>{jobs++;return Promise.resolve().then(job)}});
  const mesh=[...r.members][0];assert.equal(mesh.geometry.parameters.width,1024/832);
  paint.update({segment:0,u:0,arc:'raise'},r.source,true);assert.equal(paint.inspect().opacity,1);assert.equal(mesh.position.y,r.source.position.y);assert.equal(mesh.size,1.9*1.2);assert.equal(mesh.material.depthWrite,false);
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>'};mesh.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.anchorLipAngleA.value,manifest.states.find(s=>s.id===manifest.segments[0].from).mouth_angle);
  assert.equal(shader.uniforms.anchorLipAngleB.value,manifest.states.find(s=>s.id===manifest.segments[0].to).mouth_angle);
  assert.deepEqual(shader.uniforms.anchorLipCurvesA.value.elements,mouthProfileValues(nativeMouthProfile(manifest,manifest.segments[0].from)).curves);
  assert.deepEqual(shader.uniforms.anchorLipCurvesB.value.elements,mouthProfileValues(nativeMouthProfile(manifest,manifest.segments[0].to)).curves);
  paint.update({segment:0,u:0,arc:'raise'},r.source,true,{speaking:false,lipShape:[1,1,1,1]});
  assert.deepEqual(['x','y','z','w'].map(key=>shader.uniforms.anchorLipShape.value[key]),[0,0,0,0],'inactive speech cannot retain a rounded or biting deformation');
  assert.equal(shader.uniforms.anchorSpeaking.value,0,'inactive speech preserves pre-open source paint');
  paint.update({segment:0,u:0,arc:'raise'},r.source,true,{speaking:true,lipShape:[0,0,0,0]});
  assert.equal(shader.uniforms.anchorSpeaking.value,1,'an owned closed cue must still close a pre-open source');
  assert.match(shader.vertexShader,/vec2 p=mix\(endpoints.xy,endpoints.zw,u\)/,'the complete native painting still moves along paired paths');
  assert.doesNotMatch(shader.vertexShader,/gaussianFlowWave|p\+=anchorEffect|radius=.*anchorEffect/,'no added spatial wave or pulsing patch support');
  assert.match(shader.fragmentShader,/float mass=6\.20;/,'constant optical kernel mass preserves edge coverage');
  assert.equal(mesh.geometry.instanceCount,256);assert.equal(mesh.geometry.attributes.anchorSlot.array.length,256);
  assert.equal(shader.uniforms.anchorXY.value,paired.textures[0]);assert.equal(paint.inspect().technique,'native-texture-gaussians');
  paint.update({segment:0,u:.25,arc:'raise'},r.source,true,{speaking:true,lipShape:[.9,.2,.1,0]});
  assert.equal(paint.inspect().opacity,1);assert.equal(shader.uniforms.anchorMouth.value,.9);
  assert.equal(shader.uniforms.anchorSpeaking.value,1);
  for(const [index,name] of ['lipFrameA','lipFrameB'].entries()){
   const {x,y,z,w}=shader.uniforms[name].value;
   assert.deepEqual([x,y,z,w],lipFrame(manifest.states[index],manifest.canvas_xy));
  }
  assert.equal(shader.uniforms.anchorPhase.value,.25);assert.equal(shader.uniforms.anchorMix.value,.15625);assert.equal(paint.inspect().resident,2);
  assert.equal(shader.uniforms.anchorMode.value,1);assert.equal(mesh.material.opacity,1);
  r.source.scale.x=1.8;r.source.scale.z=.6;r.source.position.x=-4;r.source.quaternion.z=.2;
  paint.update({segment:0,u:.25,arc:'raise'},r.source,true,{speaking:true,lipShape:[.9,.2,.1,0]});
  assert.deepEqual(mesh.stretch,[1.9*1.2*1.8/1.2,1.9*1.2,1.9*1.2*.6/1.2]);assert.equal(mesh.position.x,-4);assert.equal(mesh.quaternion.z,.2);
  assert.equal(shader.uniforms.anchorPhase.value,.25,'transform updates do not restart the body arc');assert.equal(shader.uniforms.anchorMouth.value,.9);
  r.source.renderOrder=200;r.source.material.depthTest=false;paint.update({segment:0,u:.25,arc:'raise'},r.source,true);
  assert.equal(mesh.renderOrder,200);assert.equal(mesh.material.depthTest,false);assert.equal(mesh.material.opacity,1);
  r.source.renderOrder=100;r.source.material.depthTest=true;paint.update({segment:0,u:.25,arc:'raise'},r.source,true);
  assert.equal(mesh.renderOrder,100);assert.equal(mesh.material.depthTest,true);
  paint.update({segment:0,u:.25,arc:'raise'},r.source,true,{speaking:true,lipShape:[.9,.2,.1,0],reducedMotion:true});assert.equal(shader.uniforms.anchorMouth.value,.9);
  paint.update({segment:0,u:.25,arc:'raise'},r.source,true,{speaking:true,mouthFrame:2});assert.equal(shader.uniforms.anchorMouth.value,0,'retired frame cycles cannot invent speech');
  for(let segment=0;segment<6;segment++){
   paint.update({segment,u:1,arc:'raise'},r.source,true);await paint.settle();paint.update({segment,u:1,arc:'raise'},r.source,true);
   assert.equal(paint.inspect().opacity,1);assert(paint.inspect().resident<=3);assert.equal(Object.keys(paint.inspect().failures).length,0);
  }
  let release;bitmapGate=new Promise(resolve=>{release=resolve});paint.update({segment:12,u:1,arc:'return'},r.source,true);await new Promise(resolve=>setTimeout(resolve,10));signal.abort();release();await paint.settle();
  assert.equal(paint.inspect().visible,false);assert.equal(paint.inspect().resident,0);assert.equal(r.members.size,0);assert(jobs>2);assert.equal(r.closed.length,decodes);assert(r.disposed.length>0);
 }finally{globalThis.fetch=oldFetch;globalThis.createImageBitmap=oldBitmap}
});

test('Gaussian optical-depth weights preserve native partial alpha on a uniform lattice',()=>{
 // Independent lattice integration: ordinary alpha multiplication overstates a
 // half-transparent pixel; a partition of log transmittance preserves it.
 for(const x of [0,.2,.5,.8])for(const y of [0,.35,.75])for(const alpha of [.1,.5,.9,1]){
  let transmission=1;
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
   const dx=i-x,dy=j-y;if(Math.abs(dx)>2.7||Math.abs(dy)>2.7)continue;
   const weight=Math.exp(-.5*(dx*dx+dy*dy));
   transmission*=Math.max(1-alpha,1e-5)**(weight/6.20);
  }
  assert(Math.abs(1-transmission-alpha)<.009,`alpha ${alpha} at (${x},${y}) drifted`);
 }
});

test('shared renderer keeps actor-specific aspect and record layout in separate shader programs',async()=>{
 const oldFetch=globalThis.fetch,oldBitmap=globalThis.createImageBitmap,paints=[];
 const regular=JSON.parse(readFileSync(new URL('../assets/buergeramt/animation/archivbotin.json',import.meta.url)));let dimensions;
 globalThis.fetch=async url=>({ok:true,arrayBuffer:async()=>{const bytes=readFileSync(new URL(url));return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}});
 globalThis.createImageBitmap=async()=>({width:dimensions[0],height:dimensions[1],close(){}});
 try{
  const materials=[];
  for(const [data,rows] of [[manifest,30],[regular,26],[regular,27]]){
   dimensions=data.canvas_xy;const r=rig(),paired={count:rows*256,rows,stride:5,textures:[{},{},{}]};
   paints.push(await createPaintedAnchor({...r,manifest:data,paired,manifestUrl:new URL(`../assets/buergeramt/animation/${data.id}.json`,import.meta.url)}));materials.push([...r.members][0].material);
  }
  // The closures have identical text, which used to collide under Three's
  // default key even though their generated vertex shaders differ.
  assert.equal(materials[0].onBeforeCompile.toString(),materials[1].onBeforeCompile.toString());
  assert.notEqual(materials[0].customProgramCacheKey(),materials[1].customProgramCacheKey());
  assert.notEqual(materials[1].customProgramCacheKey(),materials[2].customProgramCacheKey());
 }finally{for(const paint of paints)paint.dispose();globalThis.fetch=oldFetch;globalThis.createImageBitmap=oldBitmap}
});

test('an invalid warp gain fails before allocating or loading paintings',async()=>{
 for(const gain of [-.1,1.01,Infinity,NaN]){const r=rig(),bad=structuredClone(manifest);bad.segments[0].paint_warp_gain=gain;
  await assert.rejects(createPaintedAnchor({...r,manifest:bad,manifestUrl:new URL('../assets/buergeramt/animation/clerk.json',import.meta.url)}),/warp gain/);assert.equal(r.members.size,0)}
});
