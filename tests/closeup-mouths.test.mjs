import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {closeupMouth} from '../closeup-mouths.js';
import {validateStreetMouthRegistration} from '../street-character-mouth.js';
import {sampleCloseupSpeech} from '../closeup-speech.js';
import tracks from '../assets/voices/closeup-cues.js';
const ctx=vm.createContext({window:{location:{search:''}},URLSearchParams});
vm.runInContext(readFileSync('For-AI/AUDIO-TEXT-LIBRARY.js','utf8'),ctx);
const catalog=ctx.window.GermanySimulatorAudioText.recordings;

test('every shipped front and gesture cell owns a fitted, joined crease',()=>{
 const ids=readdirSync('assets/characters/street/detail').filter(x=>x.endsWith('.webp')).map(x=>x.slice(0,-5));
 assert.equal(ids.length,50);
 const profiles=new Set();
 for(const id of ids){
  const face=validateStreetMouthRegistration(closeupMouth(id),id);
  assert.ok(face,id);
  profiles.add(JSON.stringify(face.profile));
  assert.ok(face.rect[0]>.4&&face.rect[0]<.6,id);
 }
 assert.equal(profiles.size,ids.length);
 for(const id of ['patrol-male','patrol-female'])for(let k=0;k<4;k++){
  const {rect}=validateStreetMouthRegistration(closeupMouth(id,k),id);
  assert.equal(Math.floor(rect[0]*2)+2*Math.floor((1-rect[1])*2),k);
 }
 assert.equal(closeupMouth('unknown'),null);
});

test('each close-up track matches the published MP3 and changes shape on its own clock',()=>{
 const entries=Object.entries(catalog).filter(([,v])=>/^(stadt-|crowd-|jwd-|quiz-(?!sting)|tourist|polizei-|merz$|merkel$|bayern$|alice$)/.test(v.voiceId));
 assert.deepEqual(Object.keys(tracks).sort(),entries.map(([path])=>path).sort());
 for(const [path,clip] of entries){
  const [hash,packed]=tracks[path];
  assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),hash,path);
  if(clip.sha256)assert.equal(hash,clip.sha256,path);
  assert.match(packed,/^(?:[A-HX]\d+)+$/);
  let last=0,peak=0;
  for(const [,letter,end] of packed.matchAll(/([A-HX])(\d+)/g)){
   const t=Number(end)/100;
   assert.ok(t>last,path);
   const shape=sampleCloseupSpeech(path,clip,(last+t)/2,1);
   if(letter==='A'||letter==='X')assert.deepEqual(shape,[0,0,0,0]);
   peak=Math.max(peak,shape[0]);
   if(last>0){
    const a=sampleCloseupSpeech(path,clip,last-.00001,.75);
    const b=sampleCloseupSpeech(path,clip,last+.00001,.75);
    assert.ok(a.every((v,i)=>Math.abs(v-b[i])<.005),path+' '+last);
   }
   last=t;
  }
  assert.ok(peak>.25,path);
  if(clip.durationMs)assert.ok(Math.abs(last*1000-clip.durationMs)<40,path);
  assert.deepEqual(sampleCloseupSpeech(path,clip,last,1),[0,0,0,0]);
  assert.equal(sampleCloseupSpeech(path,{sha256:'stale'},.12,1),null);
 }
});

test('fitted lips follow buffer-local time, gaps, cancellation and synthetic word cues',()=>{
 const src=readFileSync('game.js','utf8');
 const actor={},token={},item={speechStarted:true,family:'dialogue',cueToken:token,subtitleMode:'recorded',
  recordingSequence:['one','two'],recordingSegments:[{start:0,end:1,path:'one'},{start:1.08,end:2.08,path:'two'}]};
 const clip={mouthHz:10,mouthEnergy:[0,255,255,0]},state={started:true,voiceOn:true,dialogue:true,dialogueVoiceToken:token,dialogueData:{actor}};
 let time=.1;
 item.subtitleElapsed=()=>time;
 const env=vm.createContext({state,npcs:[actor],police:[],activeStimulus:item,textOnlyBark:null,document:{hidden:false},window:{},audio:{state:'running'},
  speechCatalog:{recordings:{one:clip,two:clip}},recordedSpeechSource:[{buffer:{duration:1}},{buffer:{duration:1}}]});
 vm.runInContext(src.slice(src.indexOf('function getConversationActor('),src.indexOf('function getNeighborDialogue(')),env);
 env.getConversationShape.sample=(path,clip,t,energy)=>[energy,t,path];
 assert.ok(Math.abs(env.getConversationShape(actor)[0]-.5)<1e-6);
 time=1.04;assert.equal(env.getConversationOpening(actor),0);
 time=1.28;const s=env.getConversationShape(actor);
 assert.ok(Math.abs(s[1]-.2)<1e-6);assert.equal(s[2],'two');
 item.subtitleMode='synthetic';env.speechSynthesis={paused:false};
 item.quizTrack={sample:()=>({shape:[.3,0,.7,0]})};
 assert.equal(env.getConversationShape(actor)[2],.7);
 state.dialogueVoiceToken={};assert.equal(env.getConversationShape(actor),null);
});
