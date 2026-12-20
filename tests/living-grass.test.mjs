import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
const start=game.indexOf('function createTurf(');
assert.ok(start>=0);
const createTurf=new Function(game.slice(start,game.indexOf('\nfunction ',start+1))+';return createTurf')();
const lawn={x:0,y:0,w:500,h:300};
const path={x:200,y:0,w:50,h:300};
function field(){
 return createTurf([lawn,{...lawn,x:600,privateGarden:true}],[path],(x,y)=>x>300&&Math.abs(x-y-200)<20);
}

test('fresh contact claims real tufts once and decay follows simulation time',()=>{
 const turf=field(),[plot]=turf.plots;
 assert.equal(turf.walk(60,70,60,70),false,'held against a solid');
 assert.equal(turf.killed,0);
 assert.equal(turf.walk(60,70,63,70),true);
 const killed=turf.killed,first=plot.deaths.slice();
 assert.ok(killed>0);
 assert.equal(first.filter(t=>t>0).length*4,killed);
 assert.equal(turf.walk(63,70,60,70),false);
 turf.time+=40;
 assert.equal(turf.walk(63,70,60,70),false);
 assert.equal(turf.killed,killed);
 assert.deepEqual(plot.deaths,first);
 assert.equal(turf.walk(100,70,104,70),true);
 assert.ok(turf.killed>killed);
 assert.equal(turf.walk(620,70,624,70),true);
 assert.equal(turf.plots[1].rect.privateGarden,true);
 assert.equal(plot.revision,2);
});

test('pavement and diagonal police path stay clear, including beside a dying patch',()=>{
 const turf=field(),[plot]=turf.plots;
 for(const [x,y] of [[-1,70],[201,70],[250,70],[380,180],[510,70]])assert.equal(turf.walk(x-1,y,x,y),false);
 assert.equal(turf.killed,0);
 assert.equal(turf.walk(196,70,198,70),true);
 assert.equal(turf.walk(380,203,380,201),true);
 for(let i=0;i<plot.deaths.length;i++){
  const x=(i%plot.cols+.5)*lawn.w/plot.cols,y=(Math.floor(i/plot.cols)+.5)*lawn.h/plot.rows;
  if((x>=200&&x<=250)||(x>300&&Math.abs(x-y-200)<20))assert.equal(plot.deaths[i],0);
 }
});

test('position jumps never paint a connecting trail',()=>{
 const turf=field();
 turf.walk(47,30,50,30);
 turf.walk(447,260,450,260);
 const plot=turf.plots[0];
 for(let i=0;i<plot.deaths.length;i++)if(plot.deaths[i])assert.ok(i%plot.cols<15||i%plot.cols>plot.cols-15);
});

test('blight spreads with city time, through shared edges but never across a path or gap',()=>{
 const turf=createTurf([{x:0,y:0,w:140,h:140},{x:140,y:0,w:70,h:140},{x:211,y:0,w:70,h:140}],
  [{x:63,y:0,w:14,h:140}],()=>false);
 const [first,second,third]=turf.plots;
 assert.ok(turf.walk(98,36,99,36));
 const initial=turf.killed;
 turf.advance(0);
 assert.equal(turf.killed,initial);
 for(let i=0;i<200;i++)turf.advance(.025);
 assert.equal(first.deaths.filter(Boolean).length,9*20);
 assert.ok(second.deaths.every(t=>t<0));
 assert.ok(third.deaths.every(t=>!t));
 assert.equal(turf.killed,(9+10)*20*4);
 const final=second.revision;
 turf.advance(.1);
 assert.equal(second.revision,final);
 assert.equal(turf.walk(160,20,161,20),false);
 assert.ok(turf.walk(29,36,30,36));
});

test('witnesses converge on the player, keep their routes and release the shout on departure',()=>{
 const player={x:355,y:90},turf={time:1,nextRally:0},state={},calls=[];
 const passer=(x,extra={})=>({x,y:200,vx:15,vy:0,crowd:true,routeBounds:{x:0,y:170,w:680,h:64},...extra});
 const npcs=[passer(70,{voiceId:'crowd-baerbel-brezel'}),passer(610,{voiceId:'quiz-dietmar-schulz'}),passer(200,{arrested:true}),passer(310,{lawPending:true}),passer(380),passer(980)];
 state.quizApproach=npcs[4];
 const moveGroundResponder=(actor,dx,dy)=>{
  actor.x+=dx;actor.y+=dy;
  assert.ok(actor.y>=183&&actor.y<=221);
  assert.ok(Math.hypot(actor.x-player.x,actor.y-player.y)>=64);
 };
 const env={player,npcs,turf,state,window:{},streetMotionObserver:null,
  moveGroundResponder,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),dist:(x,y,u,v)=>Math.hypot(x-u,y-v),
  neighborActivityActive:()=>false,movePedestrian:Object.assign(moveGroundResponder,{invalidate(){}}),responderBlocked:()=>false,hasStimulusFamily:()=>false,
  STIMULUS_PRIORITY:{NEARBY:3},updateCharacterReaction:()=>false,requestCharacterReaction(){},
  showWorldBark(speaker,text,urgent,recording,placement,options){
   assert.ok(options.isEligible());options.start();calls.push({speaker,text,options});
  }};
 const code=game.slice(game.indexOf('const lawnWitnesses='),game.indexOf('function trampleGrass('));
 const {group,gather,release,approach}=new Function(...Object.keys(env),code+
  ';return {group:lawnWitnesses,gather:gatherLawnWitnesses,release:releaseLawnWitnesses,approach:approachLawnWitness}')( ...Object.values(env));
 gather();
 assert.deepEqual([...group.keys()],[npcs[1],npcs[0]]);
 for(let i=0;i<240;i++){
  turf.time+=1/60;
  if(i===90)player.x=295;
  release();
  for(const n of group.keys())approach(n,1/60);
 }
 assert.ok(npcs[0].x>240&&npcs[1].x<350,'both follow the moving target');
 assert.deepEqual(calls.map(c=>c.text),['RASENMORD!','RASENMORD!']);
 assert.deepEqual(calls.map(c=>c.options.candidateVoiceId),['quiz-dietmar-schulz','crowd-baerbel-brezel']);
 assert.deepEqual(calls.map(c=>c.options.actor),[npcs[1],npcs[0]]);
 assert.ok(calls.every(c=>c.options.subtitle==='LAWN MURDER!'));
 assert.equal(turf.shouting.actor,npcs[0]);
 assert.deepEqual(npcs.slice(2).map(n=>n.x),[200,310,380,980]);
 assert.equal(npcs[0].vx,15);
 player.x=1400;release();
 assert.equal(group.size,0);
 assert.equal(turf.shouting,null);
 assert.ok(calls.every(c=>!c.options.isEligible()),'no late shouts after escape');
 player.x=295;gather();assert.equal(group.size,0,'rally cooldown');
 turf.time+=6;gather();assert.equal(group.size,2);
 turf.time+=7;release();assert.equal(group.size,0);
});

test('the death notice escalates in both interface languages',()=>{
 const message=new Function(game.slice(game.indexOf('function grassObituary('),game.indexOf('const lawnWitnesses='))+';return grassObituary')();
 for(const english of [false,true]){
  const notices=[100,1000,3500,10000].map(n=>message(n,english).replace(String(n),'#'));
  assert.equal(new Set(notices).size,4);
  assert.match(notices[0],english?/LAWN MURDER/:/RASENMORD/);
  assert.match(notices[3],/Berlin/);
 }
});

test('zoom refines the same rooted lawn, including compact graphics and the return to play', async t=>{
 const T=await import('../assets/vendor/three/0.186.0/build/three.module.min.js');
 const {createLivingGrass}=await import('../living-grass.js');
 const {createCityDaylight}=await import('../city-daylight.js');
 const ctx={beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},fillText(){}};
 const original=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>ctx})};
 t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document});
 for(const compact of [false,true]){
  const scene=new T.Scene(),daylight=createCityDaylight(T,scene),world=new T.Group();
  scene.add(world);
  const turf=field(),camera=new T.PerspectiveCamera();
  const grass=createLivingGrass(T,world,{turf},.02,x=>x*.02,z=>z*.02,[],compact,daylight);
  const tiles=world.children.filter(o=>o.geometry?.attributes.tuft);
  const {geometry,material:{uniforms}}=tiles[0];
  const roots=geometry.attributes.tuft,wide=compact?12:36;
  const shot=(zoom,reduced=false,cityTime=0)=>{
   camera.zoom=zoom;
   camera.updateProjectionMatrix();
   grass.update(1,1,400,reduced,camera,compact,cityTime);
   assert.equal(uniforms.pixels.value,400*zoom);
   assert.equal(geometry.attributes.tuft,roots);
   assert.equal(geometry.instanceCount,roots.count);
  };
  shot(1);
  assert.equal(geometry.drawRange.count,wide);
  const daylightColor=uniforms.lightTint.value.clone();
  const held=uniforms.clock.value;
  shot(3,false,1.5);
  assert.equal(uniforms.windTime.value,1.5);
  assert.equal(uniforms.clock.value,held);
  assert.ok(uniforms.detail.value>0&&uniforms.detail.value<1);
  shot(8,true);
  assert.equal(uniforms.detail.value,1);
  assert.equal(uniforms.motion.value,0);
  for(const {geometry:g} of tiles){
   const {start,count}=g.drawRange;
   assert.ok(count>wide&&start+count<=g.index.count);
   const indices=g.index.array.slice(start,start+count);
   assert.ok(indices.every(i=>i<g.attributes.position.count));
   assert.equal([...new Set(indices)].filter(i=>g.attributes.position.getY(i)===1).length,4);
  }
  daylight.sync(1140);
  shot(1);
  assert.ok(uniforms.lightTint.value.g<daylightColor.g);
  assert.equal(geometry.drawRange.count,wide);
  assert.equal(uniforms.detail.value,0);
  grass.dispose();
 }
});
