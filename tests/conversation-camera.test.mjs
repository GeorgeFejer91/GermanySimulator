import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {citySpriteFacing} from '../billboard-ground.js';
import * as T from '../assets/vendor/three/0.186.0/build/three.core.js';

const game=readFileSync('game.js','utf8'),world=readFileSync('world3d.js','utf8');
test('the camera follows the current conversation, independent of voice playback',()=>{
  const heiko={name:'Heiko',jwdRole:'parent'},local={name:'Local'};
  const state={started:true,dialogue:true,characterSpeaker:heiko,dialogueData:{speaker:'Heiko'}};
  const h=vm.createContext({state,npcs:[heiko,local],police:[],activeStimulus:null,textOnlyBark:null});
  vm.runInContext(game.slice(game.indexOf('function getConversationActor('),game.indexOf('function getNeighborDialogue(')),h);
  assert.equal(h.getConversationActor(),heiko);
  state.dialogueData.roaming=true;
  assert.equal(h.getConversationActor(),null);
  assert.equal(h.getConversationActor(true),heiko,'walk-and-talk keeps a portrait without steering the camera');
  state.dialogueData={speaker:'Notice'};
  assert.equal(h.getConversationActor(),null);
  state.dialogueData={actor:local};
  assert.equal(h.getConversationActor(),local);
  state.dialogue=false;
  const sheet={hidden:true};
  h.document={getElementById:()=>sheet};
  Object.assign(state,{modal:true,quizQuestion:{},quizNpc:local});
  assert.equal(h.getConversationActor(),local);
  assert.equal(h.getConversationActor(true),local);
  sheet.hidden=false;
  assert.equal(h.getConversationActor(),null);
  Object.assign(state,{modal:false,quizQuestion:null,quizNpc:null});
  h.activeStimulus={actor:heiko,ambient:true};
  assert.equal(h.getConversationActor(),null);
  h.textOnlyBark={family:'quiz-result',actor:local};
  assert.equal(h.getConversationActor(),null);
  assert.equal(h.getConversationActor(true),local);
  h.textOnlyBark={cameraActor:local};
  assert.equal(h.getConversationActor(),local);
  h.npcs.pop();
  assert.equal(h.getConversationActor(),null);
});

test('featured mouth follows only the current speaker and decoded voice, including silence and pause',()=>{
  const actor={special:'borderPourer'},other={special:'merkel'};
  const samples=new Float32Array(1000);samples.fill(.2,250,275);
  let time=.25;
  const item={streetActor:actor,cameraActor:actor,subtitleMode:'recorded',subtitleElapsed:()=>time,speechStarted:true};
  const h=vm.createContext({state:{started:true,voiceOn:true},npcs:[actor,other],police:[],activeStimulus:item,textOnlyBark:null,
    recordedSpeechSource:{buffer:{duration:1,sampleRate:1000,getChannelData:()=>samples}},
    audio:{state:'running'},getStreetSpeech:()=>null,document:{hidden:false},window:{GermanyHUD:{paused:false}}});
  vm.runInContext(game.slice(game.indexOf('function getConversationActor('),game.indexOf('function getNeighborDialogue(')),h);
  assert.equal(h.getConversationOpening(actor),1);
  assert.equal(h.getConversationOpening(other),0);
  time=.5;assert.equal(h.getConversationOpening(actor),0);
  time=.25;h.window.GermanyHUD.paused=true;assert.equal(h.getConversationOpening(actor),0);
  h.window.GermanyHUD.paused=false;
  item.cameraActor=null;assert.equal(h.getConversationOpening(actor),0);
  Object.assign(h.state,{dialogue:true,dialogueVoiceToken:4,dialogueData:{cameraActor:actor}});
  Object.assign(item,{family:'dialogue',cueToken:3});
  assert.equal(h.getConversationOpening(actor),0,'an older line cannot move this mouth');
  item.cueToken=4;assert.equal(h.getConversationOpening(actor),1);
  h.state.voiceOn=false;assert.equal(h.getConversationOpening(actor),0);
});

function fixture(aspect=1.6,mesh=null,pixels=0,detailHeight=0){
  const camera=new T.PerspectiveCamera(48,aspect,.1,150);
  const h=vm.createContext({T,camera,canvas:{height:pixels},speakerMesh:()=>mesh,S:.02,ADULT_STREET_HEIGHT:1.8,CHILD_STREET_HEIGHT:1.088,bridge:{stationElevation:()=>0},X:x=>x*.02,Z:y=>y*.02});
  vm.runInContext(world.slice(world.indexOf('  const conversationView='),world.indexOf('  function prepareLevelExterior(')),h);
  function frame(actor,dt=1/60,shallow=false,bottom=1,reduced=false){
    camera.position.set(0,11.5,14);
    camera.lookAt(0,1,-2.7);
    h.updateConversationCamera(actor,dt,0,0,detailHeight,bottom,reduced);
    camera.updateMatrixWorld();
    return camera.zoom;
  }
  return {camera,frame,turn:h.faceConversationPartner};
}

test('the northern skyline stays behind the eye throughout station conversations',()=>{
  const parcels=[],regionalFamilies=new Map([['goethe-haus',[]]]);
  const h=vm.createContext({T,regionalFamilies,Z:y=>y*.02,queueCityModel:(_p,_r,_fn,{quay})=>parcels.push(...quay)});
  vm.runInContext(world.slice(world.indexOf('function streamRegionalBuildings('),world.indexOf('function buildCityBlocks(')),h);
  h.streamRegionalBuildings();
  assert.ok(parcels.length);
  const front=Math.max(...parcels.map(b=>b.max.z));
  const {frame,camera}=fixture();
  for(let heading=0;heading<360;heading+=5){
    const a=heading*Math.PI/180,actor={x:-45*Math.cos(a),y:-45*Math.sin(a)};
    frame(null,0,false,1,true);
    for(let i=0;i<36;i++){
      frame(actor,1/20);
      const eye=(366.5-actor.y)*.02+camera.position.z;
      assert.ok(eye>front,'station camera entered the skyline at '+heading+' degrees');
    }
  }
});

test('zoom uses the painted cell, including padding, and eases closer only after sharp paint arrives',()=>{
  const mesh=new T.Mesh(new T.PlaneGeometry(1.7,2.1),new T.MeshBasicMaterial());
  const uv=mesh.geometry.attributes.uv,actor={x:65,y:15};
  const {frame,camera}=fixture(16/9,mesh,1080);
  const settle=()=>{for(let i=0;i<180;i++)frame(actor,1/30);return camera.zoom};
  mesh.material.map=new T.Texture({width:1024,height:1280});
  const full=settle();
  // Same sheet dimensions but eight times less detail per pose.
  for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)/8);
  const fallback=settle();
  assert.ok(fallback>4&&fallback<full*.9,'keep a readable, wider shot for the low-resolution action');
  for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*8);
  assert.equal(frame(actor,0),fallback);
  assert.ok(frame(actor)>fallback&&camera.zoom<fallback*1.01);
  assert.equal(settle(),full);
  const eye=new T.Vector3(1.3,1.8,.3).project(camera);
  const feet=new T.Vector3(1.3,0,.3).project(camera);
  assert.ok((eye.y-feet.y)*540<=1100,'the body fits its share of the 1280 texel cell');
  const phone=fixture(390/844,mesh,2279,1280);
  const phoneZoom=phone.frame(actor,0,false,.84,true);
  assert.ok(phoneZoom>4&&phoneZoom<6.4,'retain a close shot on high-density phones');
  assert.equal(phone.frame(null,0,false,1,true),1);
});

test('a gesture appended to the officer plane cannot change the measured pose height',()=>{
  const mesh=new T.Mesh(new T.PlaneGeometry(1.7,2.1),new T.MeshBasicMaterial());
  mesh.userData.policePaint=true;
  mesh.material.map=new T.Texture({width:1280,height:1536});
  const {frame,camera}=fixture(16/9,mesh,640);
  const actor={x:65,y:15,encounter:true};
  const settle=()=>{for(let i=0;i<180;i++)frame(actor,1/30);return camera.zoom};
  const corners=[0,1,.5,1,0,.5,.5,.5];
  mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(corners,2));
  const zoom=settle();
  mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute([...corners,.3,.95],2));
  assert.equal(settle(),zoom);
});

test('a late detail texture never reframes a reduced-motion conversation',()=>{
  const actor={x:-45,y:-36};
  for(const [w,h] of [[960,640],[1280,720],[390,844]]){
    const mesh=new T.Mesh(new T.PlaneGeometry(1.7,2.1),new T.MeshBasicMaterial());
    const {frame,camera}=fixture(w/h,mesh,h,1280);
    mesh.material.map=new T.Texture({width:128,height:160});
    const zoom=frame(actor,0,false,.84,true),pose=camera.quaternion.clone();
    assert.ok(zoom>4);
    mesh.material.map=new T.Texture({width:1024,height:1280});
    assert.equal(frame(actor,1/60,false,.84,true),zoom);
    assert.ok(camera.quaternion.equals(pose));
  }
});

test('street conversations use the original city render without hiding or redrawing either character',()=>{
  const sync=world.slice(world.indexOf('  },sync(){'),world.indexOf('  },layoutMissionPointer'));
  assert.match(sync,/updateConversationCamera\(speaker,/);
  assert.doesNotMatch(sync,/speakerPortrait|playerMesh\.visible\s*=|speakerDetail\(/);
  assert.doesNotMatch(world,/\bspeakerPortrait\b/);
  assert.equal(sync.match(/renderer\.render\(scene,camera\)/g)?.length,1);
});

test('a quiz frames the actual street body above the captions from either side of the player',()=>{
  for(const [aspect,bottom] of [[16/9,1],[390/844,.84],[844/390,.66],[844/390,337/390]]){
    for(const [x,y] of [[70,0],[-70,0],[0,78],[0,-78]]){
      const {frame,camera}=fixture(aspect),actor={x,y,quizCharacterId:'ruediger-schmidt'};
      for(let f=0;f<120;f++)frame(actor,1/30,false,bottom);
      const project=h=>new T.Vector3(x*.02,h,y*.02).project(camera);
      const face=project(1.58),crown=project(1.8);
      const listener=new T.Vector3(0,1.31,0).project(camera);
      assert.ok(Math.abs(face.x)<.30&&crown.y<.92&&face.y>1-bottom*.76);
      assert.ok(face.x*listener.x<0&&Math.abs(listener.x)<.75,'the listener is across from the speaker');
      assert.ok(crown.y-project(0).y>bottom*1.25);
      assert.ok(project(1).y>1-bottom*1.45,'upper body above the caption rail');
      frame(null,1/60,false,bottom,true);
      assert.equal(camera.zoom,1);
      frame(actor,1/60,false,bottom,true);
      assert.ok(Math.abs(project(1.58).x-face.x)<.002,'reduced motion cuts directly to the speaker');
    }
  }
});

test('the close-up eases in, reverses on dismissal, and restores the current city view exactly',()=>{
  const {camera,frame}=fixture(),speaker={x:65,y:15};
  frame(null);
  const normal=camera.quaternion.clone(),projection=camera.projectionMatrix.clone();
  const first=frame(speaker);
  assert.ok(first>1&&first<1.05);
  for(let i=0;i<15;i++)frame(speaker);
  const halfway=camera.zoom;
  assert.equal(frame(speaker,0),halfway);
  // A reversal should brake before changing direction, even on a quick dismissal.
  const next=frame(null);
  assert.ok(next>=halfway&&next/halfway<Math.exp(2.8/60));
  for(let i=0;i<60;i++)frame(null);
  assert.ok(camera.zoom<halfway);
  for(let i=0;i<240;i++)frame(speaker);
  assert.ok(camera.zoom>2.5);
  const full=camera.zoom;
  assert.ok(frame({x:400,y:0})<full);
  for(let i=0;i<270;i++)frame(null);
  assert.equal(camera.zoom,1);
  assert.ok(camera.quaternion.equals(normal)&&camera.projectionMatrix.equals(projection));
  assert.equal(frame({x:400,y:0}),1);
});

test('zoom takes time in both directions and keeps the same pace from 20 to 120 fps',()=>{
  const results=[];
  for(const fps of [20,24,30,60,120]){
    const {frame,camera}=fixture(),samples=[];
    for(const speaker of [{x:60,y:0},null]){
      const sign=speaker?1:-1;
      for(let f=1;f<=4*fps;f++){
        const before=camera.zoom,zoom=frame(speaker,1/fps);
        const speed=Math.log(zoom/before)*fps*sign;
        assert.ok(speed>=-1e-8&&speed<2.8,'out-of-range zoom speed: '+speed);
        if(f===fps)assert.ok(zoom>1.3&&zoom<8);
        if(f%(fps/2)===0)samples.push(zoom);
      }
    }
    results.push(samples);
  }
  for(const samples of results.slice(1))samples.forEach((value,i)=>assert.ok(Math.abs(value-results[0][i])<.001));
});

test('a planted speaker eases out of the conversation bearing before the sharp front retires',()=>{
  for(const [x,y] of [[35,0],[-45,0],[0,62],[0,-110]]){
    const {camera,frame}=fixture(),speaker={x,y};
    const foot=new T.Vector3(x*.02,0,y*.02);
    for(let i=0;i<240;i++)frame(speaker);
    let facing=citySpriteFacing(camera,foot,false,true).clone();
    frame(null);
    assert.ok(facing.angleTo(citySpriteFacing(camera,foot,false,true))<.003,'no turn on the dismissal frame');
    while(camera.zoom>2){
      frame(null);
      const next=citySpriteFacing(camera,foot,false,true);
      assert.ok(facing.angleTo(next)<.13,'turn stays gradual through the pullback');
      facing.copy(next);
    }
    assert.ok(facing.angleTo(citySpriteFacing(camera,foot,false,false))<.01,'ready for idle facing');
  }
});

test('a change of speaker, rotated phone or delayed frame cannot snap the lens or aim',()=>{
  const {camera,frame}=fixture(),a={x:70,y:0},b={x:-100,y:0};
  for(let i=0;i<240;i++)frame(a);
  const oldZoom=camera.zoom,oldAim=camera.quaternion.clone();
  camera.aspect=390/844;
  assert.equal(frame(b,0),oldZoom);
  assert.ok(oldAim.angleTo(camera.quaternion)<1e-7);
  frame(b,.5);
  assert.ok(Math.abs(Math.log(camera.zoom/oldZoom))<.01);
  assert.ok(oldAim.angleTo(camera.quaternion)<.002);
  for(let i=0;i<120;i++)frame(b);
  assert.ok(camera.zoom>6&&camera.zoom<8);
});

test('waiting room turns and lens changes brake through interruptions without steering the player',()=>{
  const camera=new T.PerspectiveCamera(69,1.6,.1,100),motion={matches:false};
  const actor=id=>({id,mesh:new T.Mesh(new T.PlaneGeometry(1.2,1.8))});
  const actors=[actor('a'),actor('b')];
  actors[0].mesh.position.set(-1.5,.9,-1.7);
  actors[1].mesh.position.set(1,.9,-2.5);
  const view=Object.freeze({x:0,z:0,pitch:.1,yaw:.03});
  const level={view,omen:{phase:null},characterMood:{id:'a'}};
  const h=vm.createContext({T,amtCamera:camera,canvas:{height:720},amtReducedMotion:motion,amtCharacters:actors,amtMoving:[],window:{}});
  vm.runInContext(world.slice(world.indexOf('  const conversationView='),world.indexOf('  function prepareLevelExterior('))+
    world.slice(world.indexOf('  // The lens belongs to presentation.'),world.indexOf('  function renderAmt(')),h);
  const frame=(dt=1/60)=>h.frameOfficeSpeaker(level,dt);
  for(let i=0;i<80;i++)frame();
  const from=camera.quaternion.clone(),lens=camera.fov;
  assert.ok(lens<50);
  level.characterMood.id='b';frame(0);
  assert.ok(from.angleTo(camera.quaternion)<1e-7);
  assert.equal(camera.fov,lens);
  frame();
  assert.ok(from.angleTo(camera.quaternion)<.04);
  for(let i=0;i<80;i++)frame();
  assert.ok(from.angleTo(camera.quaternion)>1);
  level.characterMood=null;
  const close=camera.fov;
  frame();assert.ok(camera.fov>close&&camera.fov-close<1);
  for(let i=0;i<80;i++)frame();
  assert.equal(camera.fov,69);
  assert.equal(camera.rotation.y,-view.yaw);
  motion.matches=true;
  level.characterMood={id:'a'};frame(0);
  assert.ok(from.angleTo(camera.quaternion)<.0001);
  level.characterMood=null;frame(0);
  assert.equal(camera.fov,69);
});

test('the lens follows the speaking person, even across a crowd or a change of height',()=>{
  for(const aspect of [1.6,390/844,844/390]){
    for(const [x,y] of [[100,0],[-100,0],[0,105],[0,-105],[60,-60]])for(const child of [false,true]){
      const {camera,frame}=fixture(aspect);
      const bottom=aspect>2?.69:.88,actor={x,y,jwdRole:child?'child':null},height=child?1.088:1.8;
      for(let f=0;f<120;f++)frame(actor,1/30,false,bottom);
      assert.ok(camera.zoom>4);
      const towardPlayer=new T.Vector3(-x,0,-y).normalize();
      const towardEye=camera.position.clone().sub(new T.Vector3(x*.02,0,y*.02)).setY(0).normalize();
      assert.ok(towardEye.dot(towardPlayer)>.91,'camera sees the speaker across the player');
      const listener=new T.Vector3(0,1.31,0).project(camera);
      assert.ok(Math.abs(listener.x)<.85&&Math.abs(listener.y)<1,'listener retained in frame');
      for(const h of [.48,.89,1])for(const side of [-.22,0,.22]){
        const p=new T.Vector3(x*.02+towardPlayer.z*side*height,h*height,y*.02-towardPlayer.x*side*height).project(camera);
        assert.ok(Math.abs(p.x)<(side?.99:.32)&&p.y<.96&&p.y>1-1.93*bottom,JSON.stringify({aspect,x,y,child,h,side,p}));
        if(!side)assert.ok(p.x*listener.x<0);
      }
    }
  }
});

test('a speaking front eases into a shallow turn and stays finite directly overhead',()=>{
  const {frame,camera}=fixture();
  const actor={x:-20,y:-52},foot=new T.Vector3(-.4,0,-1.04);
  frame(actor);
  const pose=active=>citySpriteFacing(camera,foot,true,active).clone();
  assert.ok(pose(false).angleTo(pose(true))<.01);
  for(let i=0;i<60;i++)frame(actor);
  assert.ok(pose(false).angleTo(pose(true))>.2);
  camera.position.copy(foot);camera.position.y=20;
  for(const tilt of [true,false]){
    const facing=citySpriteFacing(camera,foot,tilt,true);
    assert.ok(Math.abs(facing.length()-1)<1e-8);
  }
});

test('listeners turn on the short arc and the speaker meets their gaze from every approach',()=>{
  const player=Object.freeze({x:0,y:0,facing:Math.PI-.02});
  for(const fps of [30,60,120])for(const distance of [25,58,140]){
    const {turn,frame,camera}=fixture(390/844);
    let previous=player.facing;
    for(const angle of [-Math.PI+.02,0,Math.PI/2,-Math.PI/2,2.4,-2.4]){
      const actor=Object.freeze({x:Math.sin(angle)*distance,y:Math.cos(angle)*distance});
      const foot=new T.Vector3(actor.x*.02,0,actor.y*.02);
      const target=foot.clone().normalize();
      for(let f=0;f<4*fps;f++){
        frame(actor,1/fps);
        const heading=turn(player,actor,1/fps,false);
        const step=Math.acos(Math.min(1,Math.cos(heading-previous)));
        assert.ok(step*fps<9.5,'no instant half turn');
        if(angle===-Math.PI+.02)assert.ok(Math.cos(heading-angle)>.999,'short way across the seam');
        previous=heading;
        if(f%5)continue;
        const eye=camera.position.clone().sub(foot).normalize();
        const normal=new T.Vector3(0,0,1).applyQuaternion(citySpriteFacing(camera,foot,false,true));
        assert.ok(normal.dot(eye)>=Math.SQRT1_2-1e-8,'legible through the turn');
      }
      assert.ok(Math.cos(previous-angle)>.99999);
      for(const tilt of [false,true]){
        const direction=active=>new T.Vector3(0,0,1).applyQuaternion(citySpriteFacing(camera,foot,tilt,active)).setY(0).normalize();
        assert.ok(direction(true).dot(target)<-.99999,'front paint faces the listener');
        assert.ok(direction(false).dot(camera.position.clone().sub(foot).setY(0).normalize())>.99999,'bystanders keep their bearing');
      }
    }
    for(let i=0;i<5*fps;i++){frame(null,1/fps);previous=turn(player,null,1/fps,false)}
    assert.equal(previous,player.facing);
    assert.deepEqual(camera.position.toArray(),[0,11.5,14]);
    assert.equal(camera.userData.listenerYaw,null);
    assert.equal(turn(player,{x:10,y:0},1/fps,true),Math.PI/2);
    assert.equal(turn(player,player,1/fps,true),player.facing);
  }
});

test('speaker rays extend the live silhouette without contaminating exterior transitions',()=>{
  const player=[new T.Vector3(1,2,3)];
  const h=vm.createContext({T,camera:new T.PerspectiveCamera(),streetPlayerSightlineTargets:()=>player,
    ADULT_STREET_HEIGHT:2,CHILD_STREET_HEIGHT:1,bridge:{stationElevation:()=>4},X:x=>x,Z:y=>y});
  vm.runInContext(world.slice(world.indexOf('  const speakerHead='),world.indexOf('  function streetPlayerSightlineTargets(')),h);
  assert.equal(h.conversationSightlines(null),player);
  h.bridge.player={x:1,y:2};
  h.streetPlayerSightlineTargets=()=>null;
  assert.equal(h.conversationSightlines(null),null);
  const articulated=h.conversationSightlines({x:3,y:7});
  assert.equal(articulated.length,10);
  assert.deepEqual(articulated[0].toArray(),[1,4.2,2]);
  assert.deepEqual(articulated[6].toArray(),[3,5.8,7]);
  h.streetPlayerSightlineTargets=()=>player;
  const wide=h.conversationSightlines({x:3,y:7,special:'bayern'});
  assert.ok(wide[3].x<wide[1].x&&wide[4].x>wide[1].x);
  assert.match(world,/buildingSlots.concat\(signSlots,gardenSlots,trafficLightSlots,lampSlots\)/);
  for(const [jwdRole,height] of [['parent',2],['child',1]]){
    const points=h.conversationSightlines({x:3,y:7,jwdRole});
    assert.equal(points.length,5);assert.equal(points[0],player[0]);assert.equal(player.length,1);
    assert.deepEqual(points[1].toArray(),[3,4+height*.9,7]);
    assert.ok(points[2].y<points[1].y&&points[2].y>4);
  }
  h.camera.userData.listenerYaw=Math.PI/2;
  const turned=h.conversationSightlines({x:3,y:7});
  assert.ok(turned[3].z>turned[1].z&&turned[4].z<turned[1].z);
  const exterior=world.slice(world.indexOf('  function prepareLevelExterior('),world.indexOf('  window.Germany3D={'));
  assert.doesNotMatch(exterior,/conversationSightlines/);
  assert.match(world.slice(world.indexOf('  window.Germany3D={')),/updateBuildingOcclusion\(undefined,conversationSightlines\(speaker\)/);
});
