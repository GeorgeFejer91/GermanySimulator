import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";

const game=readFileSync(new URL("../game.js",import.meta.url),"utf8");
const catalog=readFileSync(new URL("../For-AI/AUDIO-TEXT-LIBRARY.js",import.meta.url),"utf8");
const manifest=JSON.parse(readFileSync(new URL("../assets/voices/quiz-segments/manifest.json",import.meta.url),"utf8"));
function sourceOf(source,name){
 const start=source.indexOf(`function ${name}(`);
 assert.notEqual(start,-1);
 const body=source.indexOf("){",start)+1;
 assert.ok(body>start,`${name} body follows its parameters`);
 let depth=0,opened=false;
 for(let i=body;i<source.length;i++){
  if(source[i]==="{"){depth++;opened=true}
  else if(source[i]==="}"&&opened&&--depth===0)return source.slice(start,i+1);
 }
 throw new Error(`${name} is incomplete`);
}

const lookup=vm.createContext({});
vm.runInContext(`const candidatePreviewEnabled=true,quizSegmentDialogue={"quiz-brigitte-neumann\\u0000approach":"a.mp3","quiz-brigitte-neumann\\u0000context":"b.mp3","quiz-brigitte-neumann\\u0000question":"c.mp3"},candidateDialogue={},approvedDialogue={},officialDialogue={};${sourceOf(catalog,"candidateSequence")};globalThis.find=candidateSequence`,lookup);
assert.deepEqual(Array.from(lookup.find("quiz-brigitte-neumann",["approach","context","question"])),["a.mp3","b.mp3","c.mp3"]);
assert.equal(lookup.find("quiz-brigitte-neumann",["approach","context","missing"]),null,"a partial prompt cannot borrow incomplete recordings");
assert.equal(lookup.find("another-voice",["approach","context","question"]),null,"segments must all belong to the selected character");
const lookupOff=vm.createContext({});
vm.runInContext(`const candidatePreviewEnabled=false,quizSegmentDialogue={"quiz-brigitte-neumann\\u0000approach":"a.mp3"},candidateDialogue={},approvedDialogue={},officialDialogue={};${sourceOf(catalog,"candidateSequence")};globalThis.find=candidateSequence`,lookupOff);
assert.equal(lookupOff.find("quiz-brigitte-neumann",["approach"]),null,"preview segments require opt-in; the caller owns fallback policy");
assert.equal(manifest.segmentCount,3);
const segmentMap=vm.createContext({Object});
const segmentStart=catalog.indexOf("const quizSegmentDialogue=");
const segmentEnd=catalog.indexOf("function candidateSequence",segmentStart);
assert.ok(segmentStart>=0&&segmentEnd>segmentStart);
vm.runInContext(`${catalog.slice(segmentStart,segmentEnd)};globalThis.segments=quizSegmentDialogue`,segmentMap);
for(const clip of manifest.clips){
 const bytes=readFileSync(new URL(`../${clip.path}`,import.meta.url));
 assert.equal(createHash("sha256").update(bytes).digest("hex"),clip.sha256,`${clip.clipId} hash drift`);
 assert.equal(segmentMap.segments[clip.voiceId+"\u0000"+clip.text],clip.path,`${clip.clipId} must be bound to its exact owner and words`);
 assert.ok(game.includes(clip.text),`${clip.clipId} no longer matches authored dialogue`);
 assert.equal(clip.asrWordExact,true);
}

const started=[],events=[];
const audio={state:"running",currentTime:10,createBufferSource:()=>({connect:target=>target,start:when=>started.push(when),stop(){events.push("stop")}}),createGain:()=>({gain:{setValueAtTime(){},linearRampToValueAtTime(){}},connect:target=>target})};
const item={text:"approach context question",recordingSequence:["a.mp3","b.mp3","c.mp3"],start:()=>events.push("reveal")};
const playback=vm.createContext({
 setTimeout:()=>1,clearTimeout:()=>{},item,Promise,Array,stimulusEligible:()=>true,ensureAudio:()=>audio,foregroundOutput:()=>({}),
 prepareRecording:path=>Promise.resolve({duration:{"a.mp3":1,"b.mp3":2,"c.mp3":3}[path]}),
 startSubtitle:()=>events.push("subtitle"),finishStimulus:()=>events.push("done"),
 playSyntheticStimulus:()=>events.push("synthetic")
});
vm.runInContext(`const AUDIO_CLASS={TEXT:"audio-text"},AUDIO_MIX={ATTACK_SECONDS:.12,FOREGROUND:1};let stimulusGeneration=1,activeStimulus=item,recordedSpeechSource=null,recordedSpeechGain=null;${sourceOf(game,"syncLockedDialogueAudioFocus")};${sourceOf(game,"playRecordedStimulus")};${sourceOf(game,"stopRecordedSpeech")};globalThis.api={playRecordedStimulus,stopRecordedSpeech,sources:()=>recordedSpeechSource};playRecordedStimulus(item,1)`,playback);
await new Promise(resolve=>setImmediate(resolve));
assert.deepEqual(started,[10,11.08,13.16],"quiz clips must start in prompt order with a short gap");
assert.equal(item.subtitleDuration,6.16,"subtitle timing must span the whole composite prompt");
assert.deepEqual(events,["reveal","subtitle"],"the quiz must reveal once when audio is scheduled");
assert.equal(playback.api.sources().length,3);
playback.api.sources().at(-1).onended();
assert.deepEqual(events,["reveal","subtitle","done"],"the broker must complete after the last segment");
playback.api.stopRecordedSpeech();
assert.equal(events.filter(event=>event==="stop").length,3,"cancellation must stop every queued segment");

const broken={text:"whole quiz prompt",recordingSequence:["a.mp3","missing.mp3"]};
const fallback=vm.createContext({
 setTimeout:()=>1,clearTimeout:()=>{},item:broken,Promise,Array,stimulusEligible:()=>true,ensureAudio:()=>audio,foregroundOutput:()=>({}),
 prepareRecording:path=>path==="missing.mp3"?Promise.reject(new Error("404")):Promise.resolve({duration:1}),
 startSubtitle:()=>{},finishStimulus:()=>{},playSyntheticStimulus:received=>events.push(received.text)
});
vm.runInContext(`const AUDIO_CLASS={TEXT:"audio-text"},AUDIO_MIX={ATTACK_SECONDS:.12,FOREGROUND:1};let stimulusGeneration=1,activeStimulus=item,recordedSpeechSource=null,recordedSpeechGain=null;${sourceOf(game,"syncLockedDialogueAudioFocus")};${sourceOf(game,"playRecordedStimulus")};playRecordedStimulus(item,1)`,fallback);
await new Promise(resolve=>setImmediate(resolve));
assert.equal(events.at(-1),"whole quiz prompt","a missing segment must retain the complete text for the fixed-voice fallback policy");

for(const candidate of ["character.mp3",null]){
 const barks=[],lookups=[];
 const answer=vm.createContext({citySpeechAllowed:()=>true,
  state:{voiceOn:true,region:"germany",quizQuestion:{answer:1},quizCopy:{choices:["A","B"]},quizCharacter:{id:"brigitte-neumann",name:"Brigitte Neumann",title:"STADTBILDWACHT",voiceId:"quiz-brigitte-neumann"},quizNpc:{},quizVoiceToken:0,modal:true},
  quizCharacterLibrary:{corrections:{germany:{civic:[{text:"Falsch!",english:"Wrong!"}]}}},nextVariant:(_,pool)=>pool[0],
  document:{getElementById:()=>({hidden:false})},
  speechCatalog:{candidateClip:(voiceId,text)=>{lookups.push([voiceId,text]);return candidate}},
  speechClip:()=>({text:"Nein! Nein! Nein!",english:"No! No! No!",voiceId:"quiz-sting",recording:"legacy.mp3"}),
  requestCharacterReaction(){},uiTone(){},addGermanness(){},speakRecorded:(text,path,options)=>barks.push({text,path,options}),speak:(text,options)=>barks.push({text,path:null,options}),
  STIMULUS_PRIORITY:{CRITICAL:1}
 });
 vm.runInContext(`${sourceOf(game,"showWorldBark")};${sourceOf(game,"answerCitizenshipQuiz")};answerCitizenshipQuiz(0)`,answer);
 assert.deepEqual(lookups,[["quiz-brigitte-neumann","Falsch!"]],"only the correction uses the examiner's recording lookup");
 assert.equal(barks.length,2);
 assert.equal(barks[0].path,"legacy.mp3");
 assert.equal(barks[0].text,"Nein! Nein! Nein!");
 assert.equal(barks[0].options.subtitle,"No! No! No!");
 assert.equal(barks[1].path,candidate);
 assert.equal(barks[1].options.candidateVoiceId,"quiz-brigitte-neumann","missing and successful takes retain the selected speaker");
 assert.equal(barks[1].options.subtitle,"Wrong!","caption ownership survives missing recordings");
}

console.log("Composite quiz recording and fallback contracts OK");
