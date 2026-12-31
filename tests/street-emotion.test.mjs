import {audit} from '../tools/audit-street-emotion.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const cast=JSON.parse(read('For-AI/VOICE-CAST.json'));
const pools=JSON.parse(read('For-AI/VOICE-DIALOGUE-INVENTORY.json')).pools;
function load(search=''){
 const scope={window:{},location:{search},URLSearchParams};
 vm.runInNewContext(read('For-AI/AUDIO-TEXT-LIBRARY.js'),scope);
 return scope.window.GermanySimulatorAudioText;
}
const catalog=load();

test('the same city walker can shout and then speak normally without changing performer',()=>{
 const actors=cast.characters.filter(p=>p.voiceId.startsWith('stadt-'));
 assert.equal(actors.length,19);
 for(const {voiceId,reference} of actors){
  const base=cast.productionVoices[voiceId];
  const angry=cast.productionExceptions.find(e=>e.clipId==='street-shout-'+voiceId);
  assert.equal(!!angry,reference.emotionLabel!=='anger',voiceId);
  const input=angry?.reference??reference;
  assert.equal(input.speakerId,reference.speakerId);
  assert.equal(input.emotionLabel,'anger');
  for(const {sidewalk,road,grass} of Object.values(pools.pedestrianBarks)){
   for(const text of [...sidewalk.slice(0,6),...road,...grass]){
    assert.equal(catalog.streetVoice(voiceId,null,text).profileId,(angry??base).profileId,text);
   }
  }
  assert.equal(catalog.streetVoice(voiceId,null,pools.cityDialogue[voiceId].germany[0]).profileId,base.profileId);
  assert.equal(catalog.streetVoice(voiceId,null,'Mist, wieder nichts geschafft.').profileId,base.profileId);
 }
});

test('same-speaker anger is scoped to the exact warning, including in preview mode',()=>{
 for(const cat of [catalog,load('?voicePreview=1')]){
  const id='quiz-gisela-becker',base=cat.productionVoices[id],angry=cat.productionExceptions['rasenmord-'+id];
  const text='Schande! Sie haben die amtlich markierten Streifen missachtet!';
  assert.equal(cat.streetVoice(id,null,text).profileId,angry.profileId);
  assert.equal(cat.streetVoice(id,null,pools.quizApproaches.germany[1]).profileId,base.profileId);
  assert.equal(cat.streetVoice(id,null,'Einbürgerungstest!').profileId,base.profileId);
  assert.equal(cat.streetVoice(id,null,text+'?').profileId,base.profileId);
  const wrong={...base,id:'warning',source:text,voiceId:id,fixedProduction:true,referenceOriginalSha256:base.originalSha256};
  assert.equal(cat.streetVoice(id,wrong,text),null);
  assert.equal(cat.streetVoice(id,cat.recordings[cat.candidateClip(id,'RASENMORD!')],text),null);
  assert.equal(cat.candidateClip(id,text),null);
  for(const id of ['amt-brunhilde-knick','jwd-heiko-maaslos','spieler-hans-peter-mustermann']){
   assert.equal(cat.streetVoice(id,null,text),cat.productionVoices[id]);
  }
 }
});

test('street sentiment covers each playable street voice and exact warning assignment',()=>{
 const {summary,rows}=audit();
 assert.equal(summary.pedestrianShoutVoices,41);
 assert.equal(summary.recordedShouts,40);
 assert.equal(summary.shoutAssignments,1259);
 assert.equal(summary.byFamily['quiz question'],724);
 assert.equal(summary.byFamily['personal jaywalker'],108);
 assert.equal(summary.byFamily['lawn call'],20);
 assert.ok(rows.every(r=>!r.voiceId.startsWith('amt-')&&!r.family.includes('buergeramt')));
 const angry=rows.filter(r=>r.requiresAnger);
 assert.ok(angry.every(r=>r.valence==='negative'&&r.arousal==='high'&&r.referenceEmotion==='anger'));
 assert.ok(rows.some(r=>r.family==='personal grass'&&r.voiceId==='crowd-baerbel-brezel'&&!r.requiresAnger));
 assert.ok(rows.some(r=>r.family==='neighborhood'&&r.text.includes('!')&&r.valence==='positive'&&!r.requiresAnger));
 assert.ok(rows.some(r=>r.family==='quiz feedback'&&r.valence==='negative'&&!r.requiresAnger));
 // Pin the reviewed speaker, language, scene and words. Reassess edited
 // lines before accepting new positions in the directed source pools.
 assert.equal(summary.reviewSha256,'9d129533c9df143298152f7f87ca60c6d855d965f7c3c584a42a05dcbcf55ace');
});
