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
  state.dialogueData={speaker:'Notice'};
  assert.equal(h.getConversationActor(),null);
  state.dialogueData={actor:local};
  assert.equal(h.getConversationActor(),local);
  state.dialogue=false;
  h.activeStimulus={actor:heiko,ambient:true};
  assert.equal(h.getConversationActor(),null);
  h.textOnlyBark={cameraActor:local};
  assert.equal(h.getConversationActor(),local);
  h.npcs.pop();
  assert.equal(h.getConversationActor(),null);
});

function fixture(aspect=1.6){
  const camera=new T.PerspectiveCamera(48,aspect,.1,150);
  const h=vm.createContext({T,camera,S:.02,bridge:{stationElevation:()=>0},X:x=>x*.02,Z:y=>y*.02});
  vm.runInContext(world.slice(world.indexOf('  let conversationFrame='),world.indexOf('  function prepareLevelExterior(')),h);
  function frame(actor,dt=1/60,shallow=false){
    camera.position.set(0,11.5,14);
    camera.lookAt(0,1,-2.7);
    h.updateConversationCamera(actor,dt,0,0,0,shallow);
    camera.updateMatrixWorld();
    return camera.zoom;
  }
  return {camera,frame};
}

test('the close-up eases in, reverses on dismissal, and restores the current city view exactly',()=>{
  const {camera,frame}=fixture(),speaker={x:65,y:15};
  frame(null);
  const normal=camera.quaternion.clone(),projection=camera.projectionMatrix.clone();
  const first=frame(speaker);
  assert.ok(first>1&&first<1.05);
  for(let i=0;i<15;i++)frame(speaker);
  const halfway=camera.zoom;
  assert.equal(frame(speaker,0),halfway);
  assert.ok(frame(null)<halfway);
  for(let i=0;i<45;i++)frame(speaker);
  assert.ok(camera.zoom>2.5);
  const full=camera.zoom;
  assert.ok(frame({x:400,y:0})<full);
  for(let i=0;i<45;i++)frame(null);
  assert.equal(camera.zoom,1);
  assert.ok(camera.quaternion.equals(normal)&&camera.projectionMatrix.equals(projection));
  assert.equal(frame({x:400,y:0}),1);
});

test('both people fit across approach angles, portrait and shallow landscape',()=>{
  for(const aspect of [1.6,390/844,844/390]){
    for(const [x,y] of [[100,0],[-100,0],[0,105],[0,-105],[60,-60]]){
      const {camera,frame}=fixture(aspect);
      for(let f=0;f<30;f++)frame({x,y},1/30,aspect>2);
      assert.ok(camera.zoom>1.45);
      for(const [u,v] of [[0,0],[x,y]])for(const height of [0,2])for(const side of [-.45,.45]){
        const p=new T.Vector3(u*.02+side,height,v*.02).project(camera);
        assert.ok(Math.abs(p.x)<.95&&p.y<.85&&p.y>(aspect>2?-.32:-.6),JSON.stringify({aspect,x,y,p}));
      }
    }
  }
});
