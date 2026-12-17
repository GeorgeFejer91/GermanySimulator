// Release checks use the reviewed final bytes. Running Whisper is a separate offline step.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

const need=(ok,message)=>{if(!ok)throw Error(message)};
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const isHash=value=>/^[a-f0-9]{64}$/.test(value);
export const wholeCall=text=>typeof text==='string'&&/^rasenmord[.!?]*$/iu.test(text.trim());

// Scene exceptions let the same performer shout without changing their other dialogue.
// The signed-off inputs were checked against Emo-DB's db.emotion and db.files,
// the original WAVs and the locally saved Voice Cloner originals and references.
export function angryLawnVoices(cast,ids){
 const result=new Map(),profiles=new Set(),references=new Set(),sources=[];
 const changes=cast.productionExceptions.filter(p=>p.clipId.startsWith('rasenmord-'));
 for(const voiceId of ids){
  const owner=cast.roleProfiles.find(p=>p.voiceId===voiceId),ordinary=cast.productionVoices[voiceId];
  const variant=changes.find(p=>p.clipId==='rasenmord-'+voiceId);
  const binding=variant||ordinary,ref=(variant||owner)?.reference;
  need(owner&&ordinary?.fallback==='captions'&&(!variant||variant.voiceId===voiceId)&&
   binding.renderer===ordinary.renderer&&binding.modelRevision===ordinary.modelRevision&&
   ref?.dataset==='EmoDB original'&&ref.license==='CC0-1.0'&&ref.emotionLabel==='anger'&&
   ref.speakerId===owner.reference.speakerId&&ref.workingReferenceSha256===binding.originalSha256&&
   !profiles.has(binding.profileId)&&!references.has(binding.referenceSha256)&&ref.sourceFiles.length>0,
   'Expected a distinct actor-owned anger profile for '+voiceId);
  profiles.add(binding.profileId);
  references.add(binding.referenceSha256);
  sources.push([voiceId,binding.profileId,binding.originalSha256,binding.referenceSha256,ref.speakerId,
   ref.sourceFiles.map(f=>[f.path,f.sha256])]);
  result.set(voiceId,binding);
 }
 need(new Set(changes.map(p=>p.voiceId)).size===changes.length&&
  changes.every(p=>result.get(p.voiceId)===p&&p.clipId==='rasenmord-'+p.voiceId),'Duplicate or unbound lawn exception');
 need(digest(JSON.stringify(sources.sort()))==='2c505c8a2bcb1b52c1e47c83bb4df9d5d5aed2bf7b082e6489b623af6c94921f',
  'Verify the angry speaker and reference audio against the database before rebinding');
 return result;
}

export function lawnRecordingsBlock(cast,manifest,root){
 const entries={},voices=new Set(),hashes=new Set();
 const bindings=angryLawnVoices(cast,manifest.clips.map(c=>c.voiceId));
 for(const clip of manifest.clips){
  const {voiceId,clipId,sha256,file,renderedRate,word,sourceAudio}=clip;
  const binding=bindings.get(voiceId);
  need(clip.emotion==='anger'&&/^(crowd-|quiz-|tourist(in)?-)/.test(voiceId)&&
   clipId==='rasenmord-'+voiceId&&file==='assets/voices/rasenwache/'+clipId+'.mp3','Invalid witness identity');
  need(!voices.has(voiceId)&&!hashes.has(sha256),'Shared witness recording');
  voices.add(voiceId);hashes.add(sha256);
  need(clip.profileId===binding.profileId&&clip.referenceSha256===binding.referenceSha256&&
   clip.referenceOriginalSha256===binding.originalSha256&&manifest.renderer===binding.renderer&&
   manifest.modelRevision===binding.modelRevision&&!binding.processing,'Witness binding drift '+voiceId);
  const [quietStart,quietEnd]=sourceAudio.silentInterval;
  const isolated=sourceAudio.startSample===0;
  need((isolated?/^Rasenmord[!.]$/:/^(Halt|Nein)! Rasenmord!$/).test(sourceAudio.input)&&
   quietStart+.06<=sourceAudio.endSample/24000&&sourceAudio.endSample/24000<=quietEnd&&
   sourceAudio.eosReached===true&&isHash(sourceAudio.nativeSha256)&&
   Number.isInteger(sourceAudio.startSample)&&Number.isInteger(sourceAudio.endSample)&&
   sourceAudio.startSample>=0&&sourceAudio.endSample>sourceAudio.startSample&&
   sourceAudio.endSample<=Math.round(sourceAudio.nativeSeconds*24000)&&
   Math.abs((sourceAudio.endSample-sourceAudio.startSample)/24000/renderedRate-clip.durationSeconds)<.001,
   'Invalid word extraction '+voiceId);
  need(word==='Rasenmord!'&&wholeCall(clip.transcript)&&clip.durationSeconds>=.45&&clip.durationSeconds<=1.65&&
   Math.abs(clip.integratedLufs+18)<=.3&&clip.truePeakDbtp<=-1.5&&
   digest(readFileSync(resolve(root,file)))===sha256,'Unverified German word '+voiceId);
  need(clip.mouthEnergy.length===Math.ceil(clip.durationSeconds*40-1e-7)&&clip.mouthEnergy.some(n=>n>0)&&
   clip.mouthEnergy.every(n=>Number.isInteger(n)&&n>=0&&n<=255),'Invalid speech envelope '+voiceId);
  entries['./'+file]={id:clipId,clipId,voiceId,profileId:binding.profileId,referenceSha256:binding.referenceSha256,
   referenceOriginalSha256:binding.originalSha256,renderer:binding.renderer,modelRevision:binding.modelRevision,
   processing:null,fixedProduction:true,source:word.toUpperCase(),english:'LAWN MURDER!',trigger:'rasenmord',emotion:'anger',
   renderedRate,sha256,durationMs:Math.round(1000*clip.durationSeconds),mouthHz:40,mouthEnergy:clip.mouthEnergy,
   approval:{status:'user-approved',scope:'whole-game-fixed-voice-cloning',clipId,encodedSha256:sha256,listening:'NOT RUN'}};
 }
 need(voices.size===20,'Incomplete witness recordings');
 return 'const lawnRecordings=Object.freeze('+JSON.stringify(entries)+');\n';
}

export function streetLines(catalog){
 return Object.entries(catalog.recordings).filter(([,c])=>!c.retiredReason&&/^(stadt-|crowd-|quiz-|tourist(in)?-)/.test(c.voiceId))
 .map(([file,c])=>({file,id:c.id,voiceId:c.voiceId,text:c.source,rate:c.renderedRate?1:catalog.streetPlaybackRates[c.voiceId]??1}));
}

export function verifyStreetSpeech(catalog,review,root){
 const {controls,model,language,prompt,lines}=review;
 need(model==='large-v3'&&language==='de'&&prompt===null,'Use independent, unprompted German Whisper');
 need(wholeCall(controls.whole.asr)&&controls.whole.seconds>0&&controls.whole.seconds<=2&&
  controls.spelled.seconds>controls.whole.seconds&&!/rasenmord/i.test(controls.spelled.asr)&&
  (controls.spelled.asr.match(/\b[a-z]\b/gi)||[]).length>=5&&
  isHash(controls.whole.sha256)&&isHash(controls.spelled.sha256)&&controls.whole.sha256!==controls.spelled.sha256,
  'Missing or inconclusive positive/negative speech controls');
 const expected=streetLines(catalog);
 need(expected.length>0&&expected.length===Object.keys(lines).length,'Review all street lines');
 // Only these listening decisions qualify. A new transcript, file, speed or
 // explanation needs an explicit review of the affected disagreement.
 const disagreements=Object.entries(lines).filter(([,row])=>row.review);
 need(digest(JSON.stringify(disagreements))==='c991b9b07d235fa6cb5e0a09efd5ab84aa2940bbafdc4fee5a13cebe85cf9186',
  'Recheck raw Whisper disagreements against the final audio');
 for(const {file,id,voiceId,text,rate} of expected){
  const row=lines[id],clip=catalog.recordings[file];
  need(row&&row.voiceId===voiceId&&row.text===text&&row.rate===rate&&(!clip.sha256||row.sha256===clip.sha256)&&
   row.sha256===digest(readFileSync(resolve(root,file)))&&row.listened===true,'Stale street speech review '+id);
  if(clip.trigger==='rasenmord'){
   need(clip.emotion==='anger'&&row.angerProfileId===clip.profileId&&row.referenceSha256===clip.referenceSha256&&
    clip.renderedRate===catalog.streetPlaybackRates[voiceId]&&catalog.candidateClip(voiceId,text)===file&&
    wholeCall(row.asr)&&!row.review,'Unverified witness delivery '+id);
  }
  const tokens=s=>s.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.join(' ');
  for(const reading of rate===1?[row.asr]:[row.asr,row.originalAsr]){
   need(typeof reading==='string'&&reading.trim()&&(tokens(reading)===tokens(text)||
    (row.review&&row.review.length>20&&!/\b(?:[a-z][. -]+){4}/i.test(reading))),'Review transcript '+id);
  }
 }
}
