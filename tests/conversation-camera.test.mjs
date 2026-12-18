import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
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

function fixture(aspect=1.6){
  const camera=new T.PerspectiveCamera(48,aspect,.1,150);
  const h=vm.createContext({T,camera,S:.02,ADULT_STREET_HEIGHT:1.8,CHILD_STREET_HEIGHT:1.088,bridge:{stationElevation:()=>0},X:x=>x*.02,Z:y=>y*.02});
  vm.runInContext(world.slice(world.indexOf('  const conversationView='),world.indexOf('  function prepareLevelExterior(')),h);
  function frame(actor,dt=1/60,shallow=false,bottom=1,reduced=false){
    camera.position.set(0,11.5,14);
    camera.lookAt(0,1,-2.7);
    h.updateConversationCamera(actor,dt,0,0,bottom,reduced);
    camera.updateMatrixWorld();
    return camera.zoom;
  }
  return {camera,frame};
}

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
      assert.ok(Math.abs(face.x)<.01&&crown.y<.92&&face.y>1-bottom*.76);
      assert.ok(crown.y-project(0).y>bottom*1.25);
      assert.ok(project(1).y>1-bottom*1.45,'upper body above the caption rail');
      frame(null,1/60,false,bottom,true);
      assert.equal(camera.zoom,1);
      frame(actor,1/60,false,bottom,true);
      assert.ok(Math.abs(project(1.58).x)<.01,'reduced motion cuts directly to the speaker');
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

test('zoom takes time in both directions and keeps the same pace at 30, 60 and 120 fps',()=>{
  const results=[];
  for(const fps of [30,60,120]){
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

test('the lens follows the speaking person, even across a crowd or a change of height',()=>{
  for(const aspect of [1.6,390/844,844/390]){
    for(const [x,y] of [[100,0],[-100,0],[0,105],[0,-105],[60,-60]])for(const child of [false,true]){
      const {camera,frame}=fixture(aspect);
      const bottom=aspect>2?.69:.88,actor={x,y,jwdRole:child?'child':null},height=child?1.088:1.8;
      for(let f=0;f<120;f++)frame(actor,1/30,false,bottom);
      assert.ok(camera.zoom>4);
      assert.deepEqual(camera.position.toArray(),[0,11.5,14]);
      for(const h of [.48,.89,1])for(const side of [-.22,0,.22]){
        const p=new T.Vector3(x*.02+side*height,h*height,y*.02).project(camera);
        assert.ok(Math.abs(p.x)<(side?.95:.01)&&p.y<.96&&p.y>1-1.93*bottom,JSON.stringify({aspect,x,y,p}));
      }
    }
  }
});

test('speaker rays extend the live silhouette without contaminating exterior transitions',()=>{
  const player=[new T.Vector3(1,2,3)];
  const h=vm.createContext({T,streetPlayerSightlineTargets:()=>player,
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
  const exterior=world.slice(world.indexOf('  function prepareLevelExterior('),world.indexOf('  window.Germany3D={'));
  assert.doesNotMatch(exterior,/conversationSightlines/);
  assert.match(world.slice(world.indexOf('  window.Germany3D={')),/updateBuildingOcclusion\(undefined,conversationSightlines\(speaker\)/);
});
