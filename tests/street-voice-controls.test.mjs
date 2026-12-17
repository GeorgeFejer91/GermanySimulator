import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {wholeCall,angryLawnVoices,lawnRecordingsBlock,verifyStreetSpeech} from '../tools/street-speech.mjs';

const read=file=>readFileSync(new URL('../'+file,import.meta.url));
const cast=JSON.parse(read('For-AI/VOICE-CAST.json'));
const root=fileURLToPath(new URL('../',import.meta.url));
const review=JSON.parse(read('For-AI/STREET-SPEECH-REVIEW.json'));
const context={window:{}};
vm.runInNewContext(read('For-AI/AUDIO-TEXT-LIBRARY.js').toString(),context);
const catalog=context.window.GermanySimulatorAudioText;
const actors=[...cast.characters,...cast.roleProfiles].filter(c=>/^(stadt-|crowd-|quiz-|tourist(in)?-)/.test(c.voiceId));

test('street identities stay distinct even where the original speaker or recording is shared',()=>{
 assert.equal(actors.length,42);
 assert.deepEqual(Object.keys(catalog.streetPlaybackRates).sort(),actors.map(c=>c.voiceId).sort());
 const profiles=new Set(),deliveries=new Set();
 for(const {voiceId,reference} of actors){
  const binding=catalog.productionVoices[voiceId],rate=catalog.streetPlaybackRates[voiceId];
  assert.ok(rate>=.85&&rate<=1.17,voiceId);
  assert.equal(binding.fallback,'captions');
  assert.equal(binding.profileId,cast.productionVoices[voiceId].profileId);
  assert.ok(!profiles.has(binding.profileId),voiceId);
  profiles.add(binding.profileId);
  const delivery=Number(reference.speakerId)+'/'+rate;
  assert.ok(!deliveries.has(delivery),voiceId);
  deliveries.add(delivery);
 }
});

test('each eligible witness has an owned German word, with no cross-speaker or partial-text fallback',()=>{
 const game=read('game.js').toString();
 const ordinary=Object.keys(vm.runInNewContext(game.slice(game.indexOf('const crowdCharacterBarks='),game.indexOf('const crowdArchetypeById='))+';crowdCharacterBarks'));
 const witnesses=actors.map(c=>c.voiceId).filter(id=>ordinary.includes(id)||/^(quiz-|tourist)/.test(id));
 assert.equal(witnesses.length,20);
 const hashes=new Set(),bindings=angryLawnVoices(cast,witnesses);
 assert.equal(new Set([...bindings.values()].map(b=>b.referenceSha256)).size,witnesses.length);
 for(const voiceId of witnesses){
  const path=catalog.candidateClip(voiceId,'RASENMORD!');
  assert.ok(path,voiceId);
  const clip=catalog.recordings[path];
  assert.equal(clip.voiceId,voiceId);
  const binding=bindings.get(voiceId);
  assert.equal(clip.profileId,binding.profileId);
  assert.equal(clip.emotion,'anger');
  assert.equal(clip.referenceSha256,binding.referenceSha256);
  assert.equal(catalog.streetVoice(voiceId,clip).profileId,clip.profileId);
  assert.equal(catalog.streetVoice(voiceId,null).profileId,cast.productionVoices[voiceId].profileId);
  assert.equal(catalog.streetVoice(voiceId,{...clip,emotion:'neutral'}),null);
  assert.equal(catalog.streetVoice(voiceId,{...clip,voiceId:'different'}),null);
  assert.equal(clip.renderedRate,catalog.streetPlaybackRates[voiceId]);
  assert.equal(clip.english,'LAWN MURDER!');
  assert.equal(clip.sha256,createHash('sha256').update(read(path)).digest('hex'));
  assert.ok(!hashes.has(clip.sha256),voiceId);
  hashes.add(clip.sha256);
  assert.equal(catalog.candidateClip(voiceId,'R A S E N M O R D'),null);
 }
 assert.equal(catalog.candidateClip('RASENWACHE','RASENMORD!'),null);
});

test('a neutral default, another performer or a relabelled reference cannot be used for the angry call',()=>{
 const manifest=JSON.parse(read('assets/voices/rasenwache/manifest.json'));
 const v='crowd-baerbel-brezel',id='rasenmord-'+v;
 const ordinary=cast.productionVoices[v];
 const selected=c=>c.productionExceptions.find(r=>r.clipId===id);
 assert.notEqual(selected(cast).profileId,ordinary.profileId);
 for(const change of [
  c=>{c.productionExceptions=c.productionExceptions.filter(r=>r.clipId!==id)},
  c=>{selected(c).reference.emotionLabel='neutral'},
  c=>{selected(c).reference.speakerId='16'},
  c=>{selected(c).reference.sourceFiles[0].sha256='0'.repeat(64)},
  c=>{selected(c).referenceSha256=c.productionVoices['crowd-guenther-gartenzaun'].referenceSha256},
  c=>{c.productionExceptions.push(selected(c))}
 ]){
  const stale=structuredClone(cast);change(stale);
  assert.throws(()=>lawnRecordingsBlock(stale,manifest,root));
 }
 const path=catalog.candidateClip(v,'RASENMORD!'),clip=catalog.recordings[path];
 assert.equal(catalog.streetVoice(v,{...clip,...ordinary}),null);
 for(const line of Object.values(catalog.recordings).filter(r=>r.voiceId===v&&r.trigger!=='rasenmord')){
  assert.equal(catalog.streetVoice(v,line).profileId,ordinary.profileId);
 }
});

test('whole-word controls reject letters, split compounds, substitutions and extra or missing sounds',()=>{
 for(const s of ['Rasenmord','RASENMORD!','Rasenmord.'])assert.equal(wholeCall(s),true);
 for(const s of ['','R A S E N M O R D','R.A.S.E.N.M.O.R.D.','Rasen Mord','Rasen-Mord',
  'Rasen','Rasenmor','Rassenmord','Hasenmord','Rasenmord! Ah','Nein! Rasenmord!','Rasenmord Rasenmord'])
  assert.equal(wholeCall(s),false,s);
 const m=JSON.parse(read('assets/voices/rasenwache/manifest.json'));
 m.clips[0].sourceAudio.input='RASENMORD!';
 assert.throws(()=>lawnRecordingsBlock(cast,m,root),/word extraction/);
});

test('the release receipt covers every byte, delivery speed, control and raw reading',()=>{
 verifyStreetSpeech(catalog,review,root);
 const id='rasenmord-quiz-heike-hoffmann';
 for(const mutate of [
  r=>{r.prompt='Rasenmord'},
  r=>{r.controls.spelled.asr='Rasenmord!'},
  r=>{r.controls.whole.asr='R A S E N M O R D'},
  r=>{delete r.lines[id]},
  r=>{r.lines[id].listened=false},
  r=>{r.lines[id].angerProfileId='wrong'},
  r=>{r.lines[id].referenceSha256='0'.repeat(64)},
  r=>{r.lines[id].asr='Rasenmord! Ah'},
  r=>{r.lines[id].sha256='0'.repeat(64)},
  r=>{r.lines[id].rate=1.1},
  r=>{r.lines['stadt-ursula-neumann-01'].originalAsr='weg'},
  r=>{r.lines['quiz-wrong-answer'].asr='Nein, nein'},
  r=>{r.lines['quiz-wrong-answer'].review='Arbitrary text must never exempt an unreviewed delivery.'}
 ]){
  const stale=structuredClone(review);
  mutate(stale);
  assert.throws(()=>verifyStreetSpeech(catalog,stale,root));
 }
});
