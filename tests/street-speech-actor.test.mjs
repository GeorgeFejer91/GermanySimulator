import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {neighborProtectionSource} from './quiz-harness.mjs';

const source=readFileSync(new URL('../game.js',import.meta.url),'utf8');
const catalogSource=readFileSync(new URL('../For-AI/AUDIO-TEXT-LIBRARY.js',import.meta.url),'utf8');

function fn(text,name){
 const start=text.indexOf('function '+name+'(');assert(start>=0,name);let quote='',escape=false,signature=0,body=-1,depth=0;
 for(let i=text.indexOf('(',start);i<text.length;i++){
  const c=text[i];if(quote){if(escape)escape=false;else if(c==='\\')escape=true;else if(c===quote)quote='';continue}
  if(c==='"'||c==="'"||c==='`'){quote=c;continue}
  if(body<0){if(c==='(')signature++;if(c===')')signature--;if(c==='{'&&signature===0){body=i;depth=1}continue}
  if(c==='{')depth++;if(c==='}'&&!--depth)return text.slice(start,i+1);
 }throw Error('Function boundary '+name);
}
const functions=['recordedMouthOpening','speechActorCurrent','getStreetSpeech','stimulusEligible','chooseStimulusIndex','queueStimulus','finishStimulus','playCaptionStimulus','playSyntheticStimulus','syncLockedDialogueAudioFocus','playRecordedStimulus','pumpStimuli','ensureAudio','speak','speakRecorded','stopRecordedSpeech','hideWorldBark','stopSpeech','showWorldBark','openDialogue','setDialogueVoiceBusy','speakDialogueLine','renderDialogue','nextDialogue'].map(n=>fn(source,n)).join('\n');
function fixture(config={}){
 const scope={window:{},URLSearchParams,location:{search:''}};vm.createContext(scope);vm.runInContext(catalogSource,scope);const catalog=scope.window.GermanySimulatorAudioText;
  const deferred=[],sources=[],gains=[],timers=new Set(),timerRecords=[],elements=new Map(),nativeCalls=new Map(),failureHits=[];
  const native=stage=>{const count=(nativeCalls.get(stage)||0)+1;nativeCalls.set(stage,count);if(config.fail?.stage===stage&&count===(config.fail.at||1)){failureHits.push({stage,count});throw Error('Fixture native failure: '+stage)}};
 const node=id=>{if(!elements.has(id))elements.set(id,{hidden:true,disabled:false,textContent:'',dataset:{},classList:{add(){},remove(){},toggle(){},contains(){return false}}});return elements.get(id)};
 const actor={id:'fixture-klein-A',voiceId:'stadt-klaus-dieter-klein'},other={id:'fixture-klein-B',voiceId:actor.voiceId};
 const path='./assets/voices/city-dialogue/stadt-klaus-dieter-klein-01.mp3',clip=catalog.recordings[path];
 Object.assign(scope,{state:{voiceOn:true,started:true,mission:1,dialogue:false,modal:false,lang:'en',region:'germany'},player:{x:0,y:0},npcs:[actor,other],activeStimulus:null,textOnlyBark:null,recordedSpeechSource:null,recordedSpeechGain:null,stimulusGeneration:0,stimulusSequence:0,stimulusQueue:[],stimulusLastServed:new Map(),nextAmbientAt:0,stimulusTimer:null,
  speechCatalog:catalog,STIMULUS_PRIORITY:{AMBIENT:1,REACTIVE:2,CRITICAL:3},AUDIO_MIX:{AMBIENT_TTL_MS:4000,MAX_TRANSIENT_QUEUE:4,REQUIRED_GAP_MS:250,AMBIENT_GAP_MS:2500,ATTACK_SECONDS:.01,FOREGROUND:1},AUDIO_CLASS:{TEXT:'text'},
  document:{hidden:false,getElementById:node,querySelector:node},jwd:{tour:null,allocated:true,met:new Set(['jwd-swabian','jwd-parent','jwd-watcher'])},performance,
   setTimeout(callback,delay){if(config.manualTimers){const timer={callback,delay,cancelled:false,fired:false};timers.add(timer);timerRecords.push(timer);return timer}let timer;timer=setTimeout(()=>{timers.delete(timer);callback()},delay);timers.add(timer);return timer},
   clearTimeout(timer){if(config.manualTimers){if(timer)timer.cancelled=true;timers.delete(timer);return}clearTimeout(timer);timers.delete(timer)},
  prepareRecording(url){native('prepareRecording');let accept,reject;const promise=new Promise((a,b)=>{accept=a;reject=b});deferred.push({url,accept,reject});return promise},
  foregroundOutput:()=>({}),setAudioText(){},clearSubtitle(){scope.caption=null},startSubtitle(item){scope.caption=item.text},uiTone(){},cancelHumorScold(){},cancelJwdTour(){throw Error('Unexpected tour')},requestCharacterReaction(){},
  speakMerkelLine(){throw Error('Not this fixture owner')},speakMerzLine(){throw Error('Not this fixture owner')}});
 scope.audio={state:'running',currentTime:10,resume(){this.state='running';return Promise.resolve()},
  createGain(){native('createGain');const gain={gain:{setValueAtTime(){native('gain.setValueAtTime')},linearRampToValueAtTime(){native('gain.linearRampToValueAtTime')}},disconnects:0,connect(target){native('gain.connect');return target},disconnect(){this.disconnects++}};gains.push(gain);return gain},
  createBufferSource(){native('createBufferSource');const s={playbackRate:{value:1},buffer:null,onended:null,stops:0,disconnects:0,stoppedWithEnded:[],startAt:null,connect(target){native('source.connect');return target},start(time){native('start');this.startAt=time},stop(){this.stoppedWithEnded.push(this.onended);this.stops++},disconnect(){this.disconnects++}};sources.push(s);return s}};
 vm.runInContext(neighborProtectionSource+functions,scope,{filename:'canonical-street-speech-production-slices'});
 const request=(owner=actor,extra={})=>{scope.speak(clip.source,{candidateVoiceId:owner?.voiceId||actor.voiceId,voiceKey:'Fixture owned speaker',actor:owner,subtitle:clip.english,...extra});return scope.activeStimulus};
 const flush=()=>new Promise(done=>setImmediate(done));
 const start=async(index=0,duration=2)=>{deferred[index].accept({duration,length:duration*48000,numberOfChannels:1});await flush();await flush()};
  return{h:scope,actor,other,path,clip,catalog,node,deferred,sources,gains,nativeCalls,failureHits,timerRecords,request,start,flush,
   pendingTimers:()=>[...timers],
   fireTimer(timer){assert.equal(config.manualTimers,true);assert.ok(timers.has(timer),'only a pending production timer can fire');assert.equal(timer.cancelled,false);timers.delete(timer);timer.fired=true;timer.callback()},
   dispose(){for(const timer of [...timers])scope.clearTimeout(timer)}};
}
function actorTest(name,run){
 test(name,async t=>{const f=fixture();t.after(()=>f.dispose());await run(f)});
}
actorTest('single browser voice still gives each survey resident a fixed delivery',async f=>{
 const synth={getVoices:()=>[{name:'Deutsch',lang:'de-DE',localService:true}],speak(u){this.last=u}};
 f.h.window.speechSynthesis=f.h.speechSynthesis=synth;
 f.h.SpeechSynthesisUtterance=class {constructor(text){this.text=text}};
 f.h.voiceHash=()=>1;
 f.h.setInterval=()=>1;f.h.clearInterval=()=>{};
 const deliveries=new Set();
 for(const id of ['kk-dietmar','kk-gisela','kk-ronny','kk-ute']){
  f.h.speak('Guten Tag!',{candidateVoiceId:id,voiceKey:id});
  const {rate,pitch}=synth.last;
  assert.equal(rate,f.catalog.surveyVoices[id].rate);
  assert.equal(pitch,f.catalog.surveyVoices[id].pitch);
  deliveries.add([rate,pitch].join('/'));
  synth.last.onstart();synth.last.onend();
 }
 assert.equal(deliveries.size,4);
});
for(const success of [true,false]){
 actorTest('A lawn call uses its own complete recording or silent captions, decode success '+success,async f=>{
  const id=f.actor.voiceId='quiz-heike-hoffmann';
  f.h.window.speechSynthesis={speak(){assert.fail('never spell the caption')}};
  f.h.showWorldBark('Heike','RASENMORD!',true,'','',{actor:f.actor,candidateVoiceId:id,voiceKey:id,
   family:'rasenmord',ambient:false,subtitle:'LAWN MURDER!'});
  assert.equal(f.deferred[0].url,f.catalog.candidateClip(id,'RASENMORD!'));
  if(success){
   await f.start();
   assert.equal(f.sources[0].playbackRate.value,1);
   assert.equal(f.h.activeStimulus.subtitleMode,'recorded');
   assert.equal(f.h.activeStimulus.actorProfileId,f.catalog.productionExceptions['rasenmord-'+id].profileId);
   assert.equal(f.h.getStreetSpeech(f.actor).voiceId,id);
  }else{
   f.deferred[0].reject(Error('missing file'));await f.flush();await f.flush();
   assert.equal(f.sources.length,0);
   assert.equal(f.h.activeStimulus.subtitleMode,'silent');
  }
  assert.equal(f.h.caption,'RASENMORD!');
  assert.equal(f.h.activeStimulus.subtitle,'LAWN MURDER!');
  assert.equal(f.h.activeStimulus.actor,f.actor);
 });
}
actorTest('Two characters sharing a reference have different deliveries and keep their original cue clocks',async f=>{
 const other='stadt-monika-zebra',first='stadt-hannelore-sparkasse';
 assert.equal(f.catalog.productionVoices[other].referenceSha256,f.catalog.productionVoices[first].referenceSha256);
 const rates=[];
 for(const [index,id] of [first,other].entries()){
  f.actor.voiceId=id;
  const clip=Object.values(f.catalog.recordings).find(c=>c.voiceId===id&&f.catalog.candidateClip(id,c.source));
  f.h.speak(clip.source,{actor:f.actor,candidateVoiceId:id});
  const start=f.h.audio.currentTime;
  await f.start(index);
  const source=f.sources[index],rate=source.playbackRate.value;
  rates.push(rate);
  f.h.audio.currentTime+=.25;
  assert.equal(f.h.getStreetSpeech(f.actor).mediaTime,(f.h.audio.currentTime-start)*rate);
  source.onended();
 }
 assert.ok(Math.abs(rates[0]-rates[1])>=.08);
});
actorTest('Exact object, active prestart and stable native token; pending queue never projected',async f=>{
 const item=f.request(),queued=f.h.getStreetSpeech(f.actor);assert.equal(queued.speechStatus,'queued');assert.equal(queued.mouthOpen,0);assert.equal(f.h.getStreetSpeech(f.other),null);
 f.request(f.other);assert.equal(f.h.stimulusQueue.length,1);assert.equal(f.h.getStreetSpeech(f.other),null);assert.equal(f.h.getStreetSpeech(f.actor).cueToken,queued.cueToken);
 await f.start();f.h.audio.currentTime+=.3;const playing=f.h.getStreetSpeech(f.actor);assert.equal(playing.speechStatus,'playing');assert.equal(playing.cueToken,queued.cueToken);assert.equal(playing.mediaTime,f.h.audio.currentTime-10);const energyIndex=Math.min(f.clip.mouthEnergy.length-1,Math.floor(playing.mediaTime*f.clip.mouthHz));assert.equal(playing.mouthOpen,Number(f.clip.mouthEnergy[energyIndex])/255,'Current Klein measured envelope follows native time');
 const savedEnergy=f.clip.mouthEnergy;delete f.clip.mouthEnergy;assert.equal(f.h.getStreetSpeech(f.actor).mouthOpen,0,'Missing measured energy stays closed');f.clip.mouthEnergy=savedEnergy;assert.equal(f.h.activeStimulus,item);
 return{queued:queued.speechStatus,playing:playing.speechStatus,publicMeasuredEnergyVerified:true,missingEnergyClosed:true,pendingOtherInvisible:true};
});
actorTest('Measured public energy and native time; pause retains token and closes',async f=>{
 const path='./assets/voices/neighbors/ede-burglar-01.mp3',clip=f.catalog.recordings[path];f.actor.voiceId=clip.voiceId;
 f.h.speakRecorded(clip.source,path,{candidateVoiceId:clip.voiceId,actor:f.actor});const queued=f.h.getStreetSpeech(f.actor);await f.start(0,clip.durationMs/1000||10);
 const index=Array.from(clip.mouthEnergy).findIndex((v,i)=>i>2&&v>0);assert(index>0);const elapsed=(index+.1)/clip.mouthHz;f.h.audio.currentTime=10+elapsed;
 const playing=f.h.getStreetSpeech(f.actor);assert(Math.abs(playing.mouthOpen-clip.mouthEnergy[index]/255)<1e-9);assert.equal(playing.cueToken,queued.cueToken);
 f.h.window.GermanyHUD={paused:true};const paused=f.h.getStreetSpeech(f.actor);assert.equal(paused.speechStatus,'paused');assert.equal(paused.mouthOpen,0);assert.equal(paused.cueToken,queued.cueToken);
 f.h.window.GermanyHUD.paused=false;f.h.audio.currentTime+=.05;assert.equal(f.h.getStreetSpeech(f.actor).speechStatus,'playing');assert.equal(f.h.getStreetSpeech(f.actor).cueToken,queued.cueToken);
 return{publicEnergyPath:path,index,measuredValue:playing.mouthOpen,pauseClosed:true,boundary:'AudioContext clock/source/buffer are explicit doubles; public energy unchanged'};
});
actorTest('Owner/id/profile invalidation neutralizes projection without changing audio eligibility or completion',async f=>{
 let done=0;const item=f.request(f.actor,{done:()=>done++});const eligible=f.h.stimulusEligible(item);f.h.npcs.splice(0,1);assert.equal(f.h.getStreetSpeech(f.actor),null);assert.equal(f.h.stimulusEligible(item),eligible);
 await f.start();assert.equal(f.sources[0].startAt,10);f.sources[0].onended();assert.equal(done,1);assert.equal(f.h.activeStimulus,null);
 return{removedOwnerNeutral:true,originalAudioStartAndDoneRetained:true};
});
actorTest('Invalid initial actor association stays neutral; foreign query cannot stop current owner',async f=>{
 const invalid={id:'unknown',voiceId:f.actor.voiceId};f.request(invalid);assert(f.h.activeStimulus);assert.equal(f.h.activeStimulus.actor,null);assert.equal(f.h.getStreetSpeech(invalid),null);f.h.stopSpeech();
 const own=f.request(),generation=f.h.stimulusGeneration;assert.equal(f.h.getStreetSpeech(f.other),null);assert.equal(f.h.activeStimulus,own);assert.equal(f.h.stimulusGeneration,generation);assert.equal(f.sources.length,0);
 return{neutralInvalidMetadata:true,foreignQueryReadOnly:true};
});
actorTest('Reused id/voice/profile/reference invalidates only projection, not existing request',async f=>{
 const item=f.request(),token=f.h.getStreetSpeech(f.actor).cueToken,binding=f.catalog.productionVoices[f.actor.voiceId];
 for(const [object,key]of [[f.actor,'id'],[f.actor,'voiceId'],[binding,'profileId'],[binding,'referenceSha256'],[binding,'renderer'],[binding,'modelRevision']]){
  const original=object[key];object[key]='changed-owner-proof';assert.equal(f.h.getStreetSpeech(f.actor),null);assert.equal(f.h.activeStimulus,item);assert(f.h.stimulusEligible(item));object[key]=original;assert.equal(f.h.getStreetSpeech(f.actor).cueToken,token);
 }
 const clip=f.catalog.recordings[f.path],original=clip.profileId;clip.profileId='foreign-profile';assert.equal(f.h.getStreetSpeech(f.actor),null);clip.profileId=original;
 return{sixOwnerProofMutationsNeutral:true,foreignRecordedProfileClosed:true,originalEligibilityRetained:true};
});
actorTest('Natural native ended callback exposes finished then absence; cancelled decode cannot restart',async f=>{
 let terminal;const item=f.request(f.actor,{done:()=>terminal=f.h.getStreetSpeech(f.actor)});await f.start();f.sources[0].onended();assert.equal(terminal.speechStatus,'finished');assert.equal(terminal.mouthOpen,0);assert.equal(f.h.getStreetSpeech(f.actor),null);assert.equal(item.actorSpeechStatus,'finished');
 const pending=f.request(),token=f.h.getStreetSpeech(f.actor).cueToken;f.h.stopSpeech();assert.equal(pending.actorSpeechStatus,'cancelled');assert.equal(f.h.getStreetSpeech(f.actor),null);await f.start(1);assert.equal(f.sources.length,1,'Retired decode cannot create source');assert.notEqual(token,item.actorCueToken);
 return{nativeTerminalThenAbsent:true,oldDecodeRejected:true,boundary:'Explicit source onended event double; no playback claim'};
});
actorTest('Failed recording caption terminal cannot masquerade as native; voice-off and unbound remain absent',async f=>{
 let terminal='not-called';const item=f.request(f.actor,{done:()=>terminal=f.h.getStreetSpeech(f.actor)});f.deferred[0].reject(Error('Fixture decode failure'));await f.flush();await f.flush();assert.equal(item.subtitleMode,'silent');assert.equal(f.h.getStreetSpeech(f.actor),null);f.h.finishStimulus(item,f.h.stimulusGeneration);assert.equal(terminal,null);assert.equal(item.actorSpeechStatus,'cancelled');
 f.h.state.voiceOn=false;f.request();assert.equal(f.h.getStreetSpeech(f.actor),null);f.h.hideWorldBark();f.h.state.voiceOn=true;f.request(null);assert.equal(f.h.getStreetSpeech(f.actor),null);
 return{silentDoneHasNoNativeProjection:true,voiceOffUnboundClosed:true};
});

actorTest('Composite quiz mouths follow decoded segment clocks and close between owned recordings',async f=>{
 const paths=Object.entries(f.catalog.recordings).filter(([,clip])=>clip.voiceId===f.actor.voiceId&&clip.mouthEnergy?.length).slice(0,3).map(([path])=>path);
 assert.equal(paths.length,3);
 const clips=paths.map(path=>f.catalog.recordings[path]),durations=[1.137,2.273,1.719],text=clips.map(clip=>clip.source).join(' ');
 let completed=0,terminal;
 f.h.queueStimulus({family:'quiz',text,recordingSequence:paths,candidateVoiceId:f.actor.voiceId,actor:f.actor,done(){completed++;terminal=f.h.getStreetSpeech(f.actor)}});
 const item=f.h.activeStimulus,token=f.h.getStreetSpeech(f.actor).cueToken;
 assert.equal(f.h.getStreetSpeech(f.actor).mouthOpen,0);
 for(let index=0;index<paths.length;index++)await f.start(index,durations[index]);
 assert.deepEqual(f.sources.map(source=>source.startAt),[10,11.217,13.57]);
 for(const [index,start] of [[0,0],[1,1.217],[2,3.57]]){
  f.h.audio.currentTime=10+start+.3;
  const speech=f.h.getStreetSpeech(f.actor),localTime=f.h.audio.currentTime-f.sources[index].startAt;
  assert.equal(speech.speechStatus,'playing');assert.equal(speech.cueToken,token);
  assert.equal(speech.mouthOpen,clips[index].mouthEnergy[Math.floor(localTime*clips[index].mouthHz)]/255,'segment '+index+' uses its own measured energy and decoded start');
 }
 for(const elapsed of [1.16,3.51]){f.h.audio.currentTime=10+elapsed;assert.equal(f.h.getStreetSpeech(f.actor).mouthOpen,0,'the native inter-segment gap is silent')}
 f.h.audio.currentTime=11.517;
 for(const pause of [()=>f.h.window.GermanyHUD={paused:true},()=>{f.h.window.GermanyHUD.paused=false;f.h.document.hidden=true},()=>{f.h.document.hidden=false;f.h.audio.state='suspended'}]){
  pause();assert.equal(f.h.getStreetSpeech(f.actor).speechStatus,'paused');assert.equal(f.h.getStreetSpeech(f.actor).mouthOpen,0);
 }
 f.h.audio.state='running';assert.equal(f.h.getStreetSpeech(f.other),null);
 const profile=clips[1].profileId;clips[1].profileId='foreign-profile';assert.equal(f.h.getStreetSpeech(f.actor),null);clips[1].profileId=profile;
 f.sources.at(-1).onended();assert.equal(completed,1);assert.equal(terminal.mouthOpen,0);assert.equal(terminal.speechStatus,'finished');assert.equal(f.h.getStreetSpeech(f.actor),null);
 f.h.queueStimulus({family:'quiz',text,recordingSequence:paths,candidateVoiceId:f.actor.voiceId,actor:f.actor});
 const pending=f.h.activeStimulus;f.h.stopSpeech();assert.equal(pending.actorSpeechStatus,'cancelled');assert.equal(f.h.getStreetSpeech(f.actor),null);
 for(let index=3;index<6;index++)await f.start(index,durations[index-3]);
 assert.equal(f.sources.length,3,'late decoded composite cannot revive a cancelled actor');assert.equal(item.actorSpeechStatus,'finished');
});
actorTest('Dialogue actor default cannot inherit stale pointer; explicit noncity metadata retained',async f=>{
 f.h.state.characterSpeaker=f.other;f.h.openDialogue('CITY OWNER',[f.clip.source],'!',null,f.actor.voiceId,[f.clip.english]);assert.equal(f.h.state.dialogueData.actor,null);assert.equal(f.h.activeStimulus.actor,null);assert.equal(f.h.getStreetSpeech(f.other),null);
 f.h.openDialogue('EXPLICIT OWNER',[f.clip.source],'!',null,f.actor.voiceId,[f.clip.english],false,false,f.actor);assert.equal(f.h.state.dialogueData.actor,f.actor);assert.equal(f.h.activeStimulus.actor,f.actor);assert.equal(f.h.getStreetSpeech(f.actor).speechStatus,'queued');
 return{defaultDialogueActorUnbound:true,explicitActorIndependentOfStalePointer:true};
});
actorTest('Actual quiz answer captures physical owner before clear and keeps rewards/text',async f=>{
 const events=[];Object.assign(f.h,{uiTone(){},addGermanness:(n,label)=>events.push({n,label}),requestCharacterReaction(){},speechClip:id=>f.catalog.clips[id],showWorldBark:(...args)=>events.push({bark:args})});
 Object.assign(f.h,{quizCharacterLibrary:{corrections:{germany:{civic:[{text:"Falsch!",english:"Wrong!"}]}}},nextVariant:(_,pool)=>pool[0]});
 vm.runInContext(fn(source,'answerCitizenshipQuiz'),f.h);const q={answer:1,type:'civic',source:'OWNED',choices:['A','B','C','D']};Object.assign(f.h.state,{quizQuestion:q,quizCopy:q,quizCharacter:{id:'owned',name:'Owned Persona',title:'Own Title',voiceId:f.actor.voiceId},quizNpc:f.actor});f.h.answerCitizenshipQuiz(0);f.h.answerCitizenshipQuiz(0);
 const [sting,bark]=events.filter(e=>e.bark).map(e=>e.bark);
 assert.equal(sting[3],f.catalog.clips['quiz-wrong-answer'].recording);assert.equal(sting[5].actor,undefined);
 assert.equal(bark[5].actor,f.actor);assert.equal(bark[5].candidateVoiceId,f.actor.voiceId);assert.equal(f.h.state.quizNpc,null);assert.equal(events.filter(e=>e.n).length,1);assert.equal(events.find(e=>e.n).n,-1);
 return{capturedBeforeClear:true,wrongAnswerOnce:true,bodyOrRewardChanges:false};
});

actorTest('Neighbor protection rejects city speech and silent captions while retaining owned dialogue',async f=>{
 f.h.jwd.tour={actor:{id:'jwd-parent'}};
 for(const family of ['pedestrian','quiz','quiz-result','police','train']){
  assert.equal(f.h.stimulusEligible({family}),false);
  assert.equal(f.request(f.actor,{family}),null);assert.equal(f.h.stimulusQueue.length,0);assert.equal(f.deferred.length,0);
  let captionStarted=false;f.h.state.voiceOn=false;
  assert.equal(f.h.showWorldBark('CITY',f.clip.source,true,'','',{family,start:()=>captionStarted=true}),false);
  assert.equal(captionStarted,false);assert.equal(f.h.textOnlyBark,null);assert.equal(f.node('police-bark').hidden,true);f.h.state.voiceOn=true;
 }
 assert.equal(f.h.stimulusEligible({family:'dialogue'}),true);
 const dialogue=f.request();assert.equal(dialogue.actor,f.actor);await f.start();assert.equal(f.h.getStreetSpeech(f.actor).speechStatus,'playing');
});

actorTest('Protection entered during native decode retires city request; leaving permits same actor',async f=>{
 let done=0;const item=f.request(f.actor,{family:'pedestrian',done:()=>done++});assert(item);assert.equal(f.deferred.length,1);
 f.h.jwd.met.clear();Object.assign(f.h.player,{x:f.h.jwdLane.x,y:f.h.jwdLane.y});
 assert.equal(f.h.stimulusEligible(item),false);await f.start();assert.equal(f.sources.length,0);assert.equal(done,1);assert.equal(f.h.activeStimulus,null);assert.equal(f.h.getStreetSpeech(f.actor),null);
 f.h.player.x=f.h.jwdLane.x-121;assert.equal(f.h.stimulusEligible({family:'pedestrian'}),true);
 const retry=f.request(f.actor,{family:'pedestrian'});assert.equal(retry.actor,f.actor);await f.start(1);assert.equal(f.sources.length,1);assert.equal(f.h.getStreetSpeech(f.actor).speechStatus,'playing');
});

function recoveryFixture(t,fail){
 const f=fixture({manualTimers:true,fail});t.after(()=>f.dispose());
 assert.equal(f.catalog.productionVoices[f.actor.voiceId].fallback,'captions','use the real selected fixed-voice fallback policy');
 return f;
}
function readingTimer(f){
 const reading=f.pendingTimers().filter(timer=>timer.delay>=3200&&timer.delay<=16000);
 assert.equal(reading.length,1,'the real caption policy must own one bounded reading');
 return reading[0];
}
for(const failure of [
 {stage:'createBufferSource'},{stage:'createGain'},{stage:'gain.setValueAtTime'},
 {stage:'gain.linearRampToValueAtTime'},{stage:'source.connect'},{stage:'gain.connect'},
 {stage:'start'},{stage:'start',at:2,segments:2}
]){
 test('Native setup recovery: '+failure.stage+' #'+(failure.at||1),async t=>{
  const f=recoveryFixture(t,failure);let revealed=0,completed=0,nextCompleted=0;
  let item;
  if(failure.segments){
   f.h.queueStimulus({family:'dialogue',text:f.clip.source,recordingSequence:[f.path,f.path],candidateVoiceId:f.actor.voiceId,actor:f.actor,start:()=>revealed++,done:()=>completed++});
   item=f.h.activeStimulus;
  }else item=f.request(f.actor,{start:()=>revealed++,done:()=>completed++});
  const decodeCount=failure.segments||1,loadTimer=item.loadingTimer;
  f.request(f.other,{done:()=>nextCompleted++});const queued=f.h.stimulusQueue.at(-1);
  assert.equal(queued.actor,f.other);
  for(let index=0;index<decodeCount;index++)await f.start(index);
  assert.equal(f.failureHits.length,1,'the native fault must actually be reached');
  assert.equal(f.failureHits[0].stage,failure.stage);assert.equal(f.failureHits[0].count,failure.at||1);
  assert.equal(loadTimer.cancelled,true);assert.equal(item.subtitleMode,'silent');assert.equal(item.speechStarted,false);
  assert.equal(f.h.caption,f.clip.source);assert.equal(f.h.activeStimulus,item);assert.equal(f.h.getStreetSpeech(f.actor),null);
  assert.equal(revealed,1);assert.equal(completed,0);assert.equal(f.deferred.length,decodeCount,'next owner waits for real caption completion and gap');
  assert.equal(f.h.recordedSpeechSource,null);assert.equal(f.h.recordedSpeechGain,null);
  for(const source of f.sources){assert.equal(source.onended,null);assert.equal(source.stops,1);assert.equal(source.disconnects,1);assert.ok(source.stoppedWithEnded.every(callback=>callback===null),'onended must detach before native stop')}
  for(const gain of f.gains)assert.equal(gain.disconnects,1);
  if(failure.at===2)assert.equal(f.sources[0].startAt,10,'the partial sequence really scheduled its first source before failure');
  f.fireTimer(readingTimer(f));
  assert.equal(completed,1);assert.equal(f.h.activeStimulus,null);assert.equal(f.h.caption,null);assert.equal(nextCompleted,0);
  const gap=f.pendingTimers().filter(timer=>timer.delay===f.h.AUDIO_MIX.REQUIRED_GAP_MS);assert.equal(gap.length,1);
  f.fireTimer(gap[0]);assert.equal(f.h.activeStimulus,queued);assert.equal(f.deferred.length,decodeCount+1);
  await f.start(decodeCount);const current=f.sources.at(-1);
  assert.equal(current.startAt,10);assert.equal(f.h.getStreetSpeech(f.other).speechStatus,'playing');
  current.onended();assert.equal(nextCompleted,1);assert.equal(completed,1);assert.equal(f.h.activeStimulus,null);
 });
}
test('Synchronous recording preparation failure keeps the owned caption and releases the queued successor',async t=>{
 const f=recoveryFixture(t,{stage:'prepareRecording'});let completed=0,nextCompleted=0;
 const item=f.request(f.actor,{done:()=>completed++});
 f.request(f.other,{done:()=>nextCompleted++});const queued=f.h.stimulusQueue.at(-1);
 await f.flush();await f.flush();
 assert.equal(f.failureHits.length,1);assert.equal(f.failureHits[0].stage,'prepareRecording');
 assert.equal(f.deferred.length,0);assert.equal(f.sources.length,0);assert.equal(f.h.caption,f.clip.source);
 assert.equal(item.subtitleMode,'silent');assert.equal(f.h.getStreetSpeech(f.actor),null);assert.equal(completed,0);
 f.fireTimer(readingTimer(f));assert.equal(completed,1);assert.equal(f.h.activeStimulus,null);
 const gap=f.pendingTimers();assert.equal(gap.length,1);assert.equal(gap[0].delay,f.h.AUDIO_MIX.REQUIRED_GAP_MS);
 f.fireTimer(gap[0]);assert.equal(f.h.activeStimulus,queued);assert.equal(f.deferred.length,1);
 await f.start();assert.equal(f.h.getStreetSpeech(f.other).speechStatus,'playing');
 f.sources.at(-1).onended();assert.equal(nextCompleted,1);assert.equal(completed,1);assert.equal(f.h.activeStimulus,null);
});

test('Native setup failure without text releases the real broker once',async t=>{
 const f=recoveryFixture(t,{stage:'createBufferSource'});let completed=0,nextCompleted=0;
 f.h.speakRecorded('',f.path,{done:()=>completed++});const item=f.h.activeStimulus;
 f.request(f.other,{done:()=>nextCompleted++});const queued=f.h.stimulusQueue.at(-1);
 await f.start();assert.equal(f.failureHits.length,1);assert.equal(completed,1);assert.equal(f.h.activeStimulus,null);
 assert.equal(f.h.caption,null);assert.equal(item.loadingTimer.cancelled,true);assert.equal(f.pendingTimers().length,1);
 assert.equal(f.pendingTimers()[0].delay,f.h.AUDIO_MIX.REQUIRED_GAP_MS);
 assert.equal(nextCompleted,0);assert.equal(f.deferred.length,1);
 f.fireTimer(f.pendingTimers()[0]);assert.equal(f.h.activeStimulus,queued);assert.equal(f.deferred.length,2);
 await f.start(1);assert.equal(f.h.getStreetSpeech(f.other).speechStatus,'playing');
 f.sources.at(-1).onended();assert.equal(nextCompleted,1);assert.equal(completed,1);assert.equal(f.h.activeStimulus,null);
});
test('Cancelled late native rejection cannot clear or complete the replacement owner',async t=>{
 const f=recoveryFixture(t);let oldCompleted=0,currentCompleted=0;
 const old=f.request(f.actor,{done:()=>oldCompleted++});f.h.stopSpeech();
 const replacement=f.request(f.other,{done:()=>currentCompleted++});await f.start(1);
 const source=f.h.recordedSpeechSource,gain=f.h.recordedSpeechGain,caption=f.h.caption,pending=f.pendingTimers().length;
 f.deferred[0].reject(Error('Cancelled late decode failure'));await f.flush();await f.flush();
 assert.equal(old.loadingTimer.cancelled,true);assert.equal(old.actorSpeechStatus,'cancelled');
 assert.equal(f.h.activeStimulus,replacement);assert.equal(f.h.recordedSpeechSource,source);assert.equal(f.h.recordedSpeechGain,gain);
 assert.equal(source.stops,0);assert.equal(f.h.caption,caption);assert.equal(f.pendingTimers().length,pending);
 assert.equal(oldCompleted,0);assert.equal(currentCompleted,0);source.onended();assert.equal(currentCompleted,1);assert.equal(oldCompleted,0);
});
for(const outcome of ['resolve','reject']){
 test('Loading timeout owns caption after late native '+outcome,async t=>{
  const f=recoveryFixture(t);let revealed=0,completed=0;
  const item=f.request(f.actor,{start:()=>revealed++,done:()=>completed++});
  assert.equal(item.loadingTimer.delay,8000);f.fireTimer(item.loadingTimer);const reading=readingTimer(f);
  assert.equal(item.subtitleMode,'silent');assert.equal(f.h.caption,f.clip.source);assert.equal(revealed,1);
  if(outcome==='resolve')await f.start();else{f.deferred[0].reject(Error('Late timeout decode failure'));await f.flush();await f.flush()}
  assert.equal(f.sources.length,0);assert.equal(revealed,1);assert.equal(completed,0);assert.equal(f.h.activeStimulus,item);
  assert.equal(readingTimer(f),reading);f.fireTimer(reading);assert.equal(completed,1);assert.equal(f.h.activeStimulus,null);
 });
}
test('Successful native start commits before a consumer start callback throws',async t=>{
 const f=recoveryFixture(t);let starts=0,completed=0;
 const item=f.request(f.actor,{start(){starts++;throw Error('Fixture consumer start failure')},done:()=>completed++});
 await f.start();assert.equal(starts,1);assert.equal(item.subtitleMode,'recorded');assert.equal(item.speechStarted,true);
 assert.equal(f.h.activeStimulus,item);assert.equal(f.h.recordedSpeechSource,f.sources[0]);assert.equal(f.sources[0].stops,0);
 assert.equal(f.pendingTimers().length,0,'consumer failure must not restart fallback or arm a caption reading');
 f.sources[0].onended();assert.equal(completed,1);assert.equal(f.h.activeStimulus,null);
});

test('a late local render cannot play after dismissal or complete the next page',async t=>{
 const f=recoveryFixture(t,{}),{h,sources}=f;
 const renders=[],starts=[],ends=[];
 h.Worker=class {};
 h.renderComputerSpeech=(_item,text,lang)=>new Promise(resolve=>renders.push({text,lang,resolve}));
 const say=text=>h.speak(text,{candidateVoiceId:'narrator',start:()=>starts.push(text),done:()=>ends.push(text)});
 say('Erste Seite.');h.stopSpeech();say('Zweite Seite.');
 assert.deepEqual(renders.map(r=>[r.text,r.lang]),[['Erste Seite.','de-DE'],['Zweite Seite.','de-DE']]);
 renders[0].resolve({duration:3});await f.flush();
 assert.equal(sources.length,0);assert.deepEqual(starts,[]);
 renders[1].resolve({duration:2});await f.flush();
 assert.equal(sources.length,1);assert.deepEqual(starts,['Zweite Seite.']);
 const end=sources[0].onended;
 h.stopSpeech();end();
 assert.equal(sources[0].stops,1);assert.deepEqual(ends,[]);
});

test('local rendering failure releases a readable caption once and never substitutes fixed actors',async t=>{
 const f=recoveryFixture(t,{}),{h}=f;
 let renders=0,done=0;
 h.Worker=class {};
 h.renderComputerSpeech=()=>{renders++;return Promise.reject(Error('worker unavailable'))};
 h.speak('Formular.',{candidateVoiceId:'narrator',done:()=>done++});await f.flush();
 assert.equal(renders,1);assert.equal(h.caption,'Formular.');assert.equal(h.activeStimulus.subtitleMode,'silent');
 f.fireTimer(readingTimer(f));assert.equal(done,1);
 f.request();f.deferred[0].reject(Error('missing'));await f.flush();
 assert.equal(renders,1);assert.equal(h.caption,f.clip.source);assert.equal(h.activeStimulus.subtitleMode,'silent');
});

test('offline quiz audio finishes all three parts once on their own buffer clocks',async t=>{
 const f=recoveryFixture(t,{}),{h,actor,sources}=f;
 vm.runInContext(readFileSync(new URL('../buergeramt-lips.js',import.meta.url),'utf8'),h);
 h.Worker=class {};
 actor.voiceId='quiz-gisela-becker';
 const parts=['Hallo!','Eine Frage.','Ab wann?'],heard=[];
 let done=0;
 h.renderComputerSpeech=async(_item,text)=>{heard.push(text);return {duration:2}};
 h.speak(parts.join(' '),{family:'quiz',actor,candidateVoiceId:actor.voiceId,candidateSegments:parts,
  subtitleSegments:['Hello!','A question.','When?'],done:()=>done++});
 for(let i=0;i<parts.length;i++){
  await f.flush();assert.equal(h.activeStimulus.quizPart.text,parts[i]);assert.equal(sources.length,i+1);
  h.audio.currentTime+=.25;assert.equal(h.activeStimulus.subtitleElapsed(),.25);
  assert.equal(h.getStreetSpeech(actor).speechStatus,'playing');
  const end=sources[i].onended;end();end();
 }
 assert.deepEqual(heard,parts);assert.equal(done,1);assert.equal(h.activeStimulus,null);
});

actorTest('synthesized quiz speech follows the examiner, words and three completion receipts',f=>{
 const {h,actor,other}=f,spoken=[],tokens=new Set();
 let now=0,done=0;
 vm.runInContext(readFileSync(new URL('../buergeramt-lips.js',import.meta.url),'utf8'),h);
 const voice={name:'Katja',lang:'de-DE',localService:true};
 h.performance={now:()=>now};
 h.window.speechSynthesis=h.speechSynthesis={getVoices:()=>[voice],speak:u=>spoken.push(u),cancel(){}};
 h.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
 h.voiceHash=()=>1;h.setInterval=()=>1;h.clearInterval=()=>{};
 actor.voiceId=other.voiceId='quiz-gisela-becker';
 const parts=['Hallo!','Eine Frage.','Ab wann?'],english=['Hello!','A question.','When?'];
 const ask=()=>h.speak(parts.join(' '),{family:'quiz',actor,candidateVoiceId:actor.voiceId,voiceKey:'Gisela Becker',
  candidateSegments:parts,subtitleSegments:english,subtitle:english.join(' '),done:()=>done++});
 ask();
 for(const [i,text] of parts.entries()){
  const u=spoken[i];
  assert.equal(u.text,text);assert.equal(u.voice,voice);
  assert.equal(h.getStreetSpeech(actor),null);
  u.onstart();assert.equal(h.activeStimulus.quizPart.subtitle,english[i]);
  now+=120;u.onboundary({charIndex:0,name:'word'});now+=40;
  assert.ok(h.getStreetSpeech(actor).mouthOpen>0);assert.equal(h.getStreetSpeech(other),null);
  tokens.add(h.getStreetSpeech(actor).cueToken);assert.equal(tokens.size,i+1,'the renderer retires each cue between utterances');
  h.speechSynthesis.paused=true;assert.equal(h.getStreetSpeech(actor).mouthOpen,0);h.speechSynthesis.paused=false;
  if(i===2){now+=550;u.onboundary({charIndex:1,name:'word'});now+=38;assert.ok(h.getStreetSpeech(actor).mouthOpen<.05,'b closes lips at word receipt')}
  assert.equal(done,0);u.onend();u.onend();
 }
 assert.equal(done,1);assert.equal(h.getStreetSpeech(actor),null);
 ask();spoken.at(-1).onstart();h.stopSpeech();spoken.at(-1).onend();
 assert.equal(done,1);assert.equal(spoken.length,4);assert.equal(h.getStreetSpeech(actor),null);
});
