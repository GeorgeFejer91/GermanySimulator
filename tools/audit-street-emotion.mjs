// Authoring only. Review the German and Denglisch sources, never subtitles.
// A direction describes the scene. The reference label describes the actor.
// Neither is a measured valence or arousal score for the generated recording.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {angryLawnVoices} from './street-speech.mjs';

const root=resolve(import.meta.dirname,'..');
const read=f=>readFileSync(resolve(root,f),'utf8').replace(/\r\n/g,'\n');
const cast=JSON.parse(read('For-AI/VOICE-CAST.json'));
const {pools:p}=JSON.parse(read('For-AI/VOICE-DIALOGUE-INVENTORY.json'));
const env={window:{}};
for(const name of ['AUDIO-TEXT-LIBRARY','QUIZ-CHARACTER-DICTIONARY'])vm.runInNewContext(read('For-AI/'+name+'.js'),env);
const {GermanySimulatorAudioText:catalog,GermanySimulatorQuizCharacters:quiz}=env.window;
const people=new Map([...cast.characters,...cast.roleProfiles,...cast.existingAssetProfiles].map(r=>[r.voiceId,r]));
const regions=['germany','berlin'];
const cities=Object.keys(p.cityDialogue),crowd=Object.keys(p.crowdReactiveBarks);
const tourists=['tourist-guenther-liegestuhl','touristin-walburga-handtuch'];
const walkers=[...crowd,...quiz.characters.map(r=>r.voiceId),...tourists];
const cityShouts=['stadt-guenther-tuev','stadt-herbert-rasenaufsicht','stadt-renate-termin','stadt-waltraud-ordnung'];
const forceful=['crowd-ruediger-rasenkante','crowd-klaus-dieter-knoedel','crowd-guenther-gartenzaun'];
const directions={
 shout:['negative','high','angry warning'], stern:['negative','high','forceful reprimand'],
 object:['negative','medium','objection'], dry:['negative','low','dry disapproval'],
 flat:['neutral','low','deadpan observation'], explain:['neutral','medium','matter-of-fact explanation'],
 ask:['neutral','medium','question'], warm:['positive','medium','friendly address'],
 excited:['positive','high','enthusiasm'], tease:['negative','medium','sarcastic correction'],
 caution:['negative','medium','warning'], pride:['positive','medium','approval']
};
function cityTone(id,i){
 if(cityShouts.includes(id))return 'shout';
 switch(id){
  case 'stadt-ute-ruhe':case 'stadt-joachim-fundsache':case 'stadt-norbert-faxrolle':return 'dry';
  case 'stadt-ursula-neumann':case 'stadt-hannelore-sparkasse':return 'object';
  case 'stadt-erwin-archiv':case 'stadt-irmgard-aktenstapel':case 'stadt-heinz-mietnachweis':return 'flat';
  case 'stadt-edeltraud-trennung':case 'stadt-manfred-din':return i===1?'object':'explain';
  default:return 'explain';
 }
}
function crowdTone(id,cause,i){
 // Gartenzaun also gives three quieter reminders per region.
 if(id==='crowd-guenther-gartenzaun'&&
    ((cause==='grass'&&i===3)||(cause==='jaywalker'&&[2,5].includes(i))))return 'object';
 if(forceful.includes(id))return cause==='sidewalk'?'stern':'shout';
 if(id==='crowd-manfred-mittagsruhe'||id==='crowd-brigitte-bueroklammer')return 'dry';
 return cause==='sidewalk'?'explain':cause==='road'?'caution':'object';
}
const category=q=>q.type==='grammar'?'grammar-'+q.level.toLowerCase():q.type==='fahrschule'?'traffic':q.type;
const hash=t=>createHash('sha256').update(t).digest('hex');

export function audit(){
 const rows=[],voices=new Map(),lawn=angryLawnVoices(cast,walkers);
 const extra=cast.productionExceptions.filter(r=>r.clipId.startsWith('street-shout-'));
 assert.equal(extra.length,15);
 const scene=new Map(extra.map(r=>[r.voiceId,r]));
 const unique=new Set();
 for(const id of [...cities,...walkers]){
  const who=people.get(id),change=scene.get(id),base=cast.productionVoices[id];
  const b=lawn.get(id)??change??base;
  const r=b.reference??who.reference;
  assert.ok(b.profileId&&!unique.has(b.profileId),id);
  unique.add(b.profileId);
  assert.equal(r.speakerId,who.reference.speakerId,id);
  assert.equal(r.workingReferenceSha256,b.originalSha256,id);
  assert.ok(['EmoDB original','Berlin Database of Emotional Speech (EmoDB), original 535-file release'].includes(r.dataset));
  assert.equal(r.license??r.releaseLicense,'CC0-1.0');
  assert.equal(r.emotionLabel,'anger',id);
  assert.equal((b.reference?b:who).targetValence,'negative',id);
  assert.equal((b.reference?b:who).targetArousal,'high',id);
  assert.ok(r.sourceFiles.length&&r.sourceFiles.every(f=>/^EmoDB_original\/data\/emodb\/wav\/\d\d[ab]\d\dW[a-z]\.wav$/.test(f.path)&&
   Number(f.path.split('/').pop().slice(0,2))===Number(r.speakerId)&&/^[a-f0-9]{64}$/.test(f.sha256)),id);
  assert.equal(b.renderer,base.renderer);assert.equal(b.modelRevision,base.modelRevision);
  if(change)assert.equal(change.clipId,'street-shout-'+id);
  voices.set(id,b);
 }
 const bindings=new Map([...Object.values(cast.productionVoices),...cast.productionExceptions].map(b=>[b.profileId,b]));
 function add(family,voiceId,region,slot,text,tone,clip=null){
  assert.ok(text&&typeof text==='string'&&!/^amt-|^buergeramt/.test(voiceId),family);
  const [valence,arousal,direction]=directions[tone];
  const actor=people.get(voiceId);
  const file=clip?.recording??catalog.candidateClip(voiceId,text);
  const take=file?catalog.recordings[file]:null;
  const binding=catalog.streetVoice(voiceId,take,text);
  const chosen=bindings.get(binding?.profileId),ref=chosen?.reference??actor?.reference;
  const pedestrian=voices.has(voiceId)||family==='street rule';
  const angry=pedestrian&&['shout','stern'].includes(tone);
  if(pedestrian){
   const expected=angry?voices.get(voiceId)??cast.productionVoices[voiceId]:cast.productionVoices[voiceId];
   assert.equal(binding?.profileId,expected.profileId,voiceId+' '+text);
   assert.equal(binding.referenceSha256,expected.referenceSha256);
   if(angry)assert.equal(ref.emotionLabel,'anger',voiceId+' '+text);
   if(take){
    assert.equal(take.source,text);assert.equal(take.voiceId,voiceId);
    assert.equal(take.profileId,binding.profileId,take.id);
    assert.equal(take.referenceSha256,binding.referenceSha256,take.id);
   }
  }
  const emotion=ref?.emotionLabel??(voiceId==='verkehr-dieter-hupfer'?'anger':'');
  rows.push({family,voiceId,region,slot,text,valence,arousal,direction,
   requiresAnger:angry,referenceEmotion:emotion,profileId:binding?.profileId??'',
   profileName:chosen?.profileName??'',speakerId:ref?.speakerId??'',referenceOriginalSha256:binding?.originalSha256??'',
   referenceSha256:binding?.referenceSha256??'',recording:file??'',clipId:take?.id??'',
   profileCheck:angry?'verified anger':!emotion?'no emotion label':
    emotion==='anger'&&arousal!=='high'?'review intensity':emotion==='fear'&&valence!=='negative'?'review tension':'ordinary role',
   coverage:file?'recorded':family.startsWith('quiz ')||voiceId.startsWith('kk-')||!binding?'no fixed take':'captions',
   sourceSha256:hash(text)});
 }
 for(const voiceId of walkers)add('lawn call',voiceId,'both',0,'RASENMORD!','shout');
 for(const region of regions){
  for(const [id,pair] of Object.entries(p.cityDialogue))pair[region].forEach((t,i)=>add('city conversation',id,region,i,t,cityTone(id,i)));
  for(const id of crowd){
   p.crowdCharacterBarks[id][region].forEach((t,i)=>add('personal sidewalk',id,region,i,t,crowdTone(id,'sidewalk',i)));
   for(const [cause,entries] of Object.entries(p.crowdReactiveBarks[id][region]))
    entries.forEach(({text,id:slot},i)=>add('personal '+cause,id,region,slot,text,crowdTone(id,cause,i)));
  }
  for(const id of [...cities,...walkers.filter(id=>!crowd.includes(id))]){
   const named=cities.includes(id);
   for(const [cause,lines] of Object.entries({...p.pedestrianBarks[region],jaywalker:p.jaywalkerBarks[region]})){
    if(!named&&cause==='sidewalk')continue;
    lines.forEach((line,i)=>add('shared '+cause,id,region,i,line.text??line,line.urgent===false?'dry':'shout'));
   }
  }
  for(const role of p.crowdArchetypes){
   const id=tourists[role.id==='towel-man'?0:1];
   // Quiz walkers use the towel archetype when they have no personal sidewalk lines.
   for(const owner of [id,...quiz.characters.map(c=>c.voiceId)])
    role.barks[region].forEach((t,i)=>add(role.id,owner,region,i,t,'object'));
  }
  p.policeBarks[region].forEach((t,i)=>add('police warning','polizei-heinrich-wachtmeister',region,i,t,'shout'));
  for(const [reason,lines] of Object.entries(p.innerMonologues[region]))
   lines.forEach((t,i)=>add('player thought','spieler-hans-peter-mustermann',region,reason+'-'+i,t,'dry'));
  for(const {voiceId,categories} of quiz.characters){
   const part=(kind,slot,t,tone)=>add('quiz '+kind,voiceId,region,slot,t,tone);
   p.quizApproaches[region].forEach((t,i)=>part('approach',i,t,[4,5,7,8,11].includes(i)?'warm':i<3?'ask':'tease'));
   for(const key of categories)part('context',key,p.quizContexts[key][region],'explain');
   for(const [key,q] of Object.entries(p.quizQuestions))if(categories.includes(category(q)))part('question',key,q[region],'ask');
   for(const [topic,lines] of Object.entries(quiz.corrections[region]))if(categories.some(k=>k.split('-')[0]===topic))
    lines.forEach(({text},i)=>part('feedback',topic+'-'+i,text,'tease'));
   const fallback=region==='germany'?p.npcLines:p.npcDenglisch;
   fallback.forEach((t,i)=>add('passing remark',voiceId,region,i,t,[3,6,9].includes(i)?'explain':'dry'));
  }
 }
 // Additional open-city speech, including authored asides. Keep political
 // samples, player lines, neighbors and announcements out of pedestrian casting.
 const cameo={
  merz:['object','stern','object','explain','explain','object','explain','object','object','object','object','stern','object','stern','object','object'],
  merkel:['pride','explain','explain','explain','caution','explain','explain','pride','flat'],
  bayern:['explain','excited','pride','excited','pride','excited','pride','pride'],
  alice:['pride','flat','explain','flat','object']
 };
 const offsets={};
 for(const clip of Object.values(catalog.clips)){
  const {voiceId:id,trigger,id:key,text}=clip;
  const direct=(family,tone)=>add(family,id,'both',key,text,tone,clip);
  if(trigger==='nearby-street-rule')direct('street rule',id==='crowd-dietmar-din-norm'?'flat':'stern');
  if(trigger==='traffic-owned-exact-dialogue')direct('traffic','shout');
  if(key.startsWith('police-contact-'))direct('police contact','caution');
  if(trigger==='quiz.answer.wrong')direct('quiz sting','stern');
  if(trigger.startsWith('politician:')||trigger.startsWith('character.')){
   const i=offsets[id]??0;offsets[id]=i+1;
   direct('cameo',cameo[id][i]);
  }
  if(trigger==='jwd-neighbor-exact-dialogue'&&id!=='jwd-ede-einbruch'){
   const punishment=key.startsWith('punishment-');
   let tone='dry';
   if(!punishment){
    if(id==='jwd-theodore-maaslos')tone=text.includes('!')?'excited':'warm';
    else if(/Grüß Gott|[Ww]illkommen|schön, dass Sie da sind|gut, no schwätzad/.test(text))tone='warm';
    else if(/Halt,|Ha noi|Bleibad Se|[Hh]eck|[Kk]ehrwoch|[Rr]uhe|[Gg]renze|[Ss]tör/.test(text))tone='object';
    else if(id==='jwd-inga-maaslos')tone=/toll|wunderbar|schön|[Ss]uper/.test(text)?'warm':'tease';
    else if(/ich zeig|Hier|hier vorne|hier zum|kommen Sie|Kommad|Omweg/i.test(text))tone='explain';
   }
   direct(punishment?'neighbor reprimand':'neighborhood',tone);
  }
  if(trigger.startsWith('train.'))direct('station',trigger.endsWith('obstruction')?'caution':'explain');
  if(trigger.startsWith('player.'))direct('player',trigger.endsWith('gain')?'pride':trigger.endsWith('loss')?'dry':'explain');
 }
 const game=read('game.js');
 const survey=game.slice(game.indexOf('function talkParkingResident('),game.indexOf('function useParkingStation('));
 const surveyRoles=['dietmar','dietmar','dietmar','gisela','ronny','ute','ute','dietmar'];
 const sentences=[...survey.matchAll(/\bsay\("([^"]+)",\s*"([^"]+)",/g)];
 assert.equal(sentences.length,surveyRoles.length);
 sentences.forEach(([,berlin,germany],i)=>{
  const roles=i===7?['dietmar','gisela']:[surveyRoles[i]];
  for(const role of roles)for(const region of regions)add('parking resident','kk-'+role,region,i,
   region==='berlin'?berlin:germany,['explain','explain','explain','pride','object','dry','dry','flat'][i]);
 });
 const dispatch=game.slice(game.indexOf('function announcePoliceResponse('),game.indexOf('function spawnPolice('));
 for(const [,label,berlin,germany] of dispatch.matchAll(/showWorldBark\("([^"]+)",state\.region==="berlin"\?"([^"]+)":"([^"]+)"/g)){
  for(const region of regions)add('dispatch',label,region,0,region==='berlin'?berlin:germany,'caution');
 }
 const rail=game.match(/const railLawQuotes=(\[[\s\S]*?\]);/);
 vm.runInNewContext(rail[1]).forEach((t,i)=>add('rail warning','station','both',i,t,'caution'));

 // New or retired content must be reviewed before inheriting these directions.
 const actorIds=new Set(rows.filter(r=>r.requiresAnger).map(r=>r.voiceId));
 const recorded=new Set(rows.map(r=>r.recording).filter(Boolean));
 for(const [file,take] of Object.entries(catalog.recordings)){
  if(!take.retiredReason&&/^(stadt-|crowd-|quiz-|tourist(in)?-)/.test(take.voiceId))
   assert.ok(recorded.has(file),'Unreviewed street take '+file);
 }
 const loud=rows.filter(r=>r.requiresAnger);
 assert.ok(loud.every(r=>r.profileId&&r.referenceEmotion==='anger'&&r.valence==='negative'&&r.arousal==='high'));
 const reviewSha256=hash(JSON.stringify(rows.map(r=>[r.family,r.voiceId,r.region,r.slot,r.sourceSha256,r.valence,r.arousal,r.direction,r.profileId,r.referenceSha256])));
 const summary={reviewSha256,assignments:rows.length,texts:new Set(rows.map(r=>r.text)).size,
  pedestrianShoutVoices:actorIds.size,shoutAssignments:loud.length,
  recordedShouts:new Set(loud.map(r=>r.recording).filter(Boolean)).size,
  captionOnlyShouts:loud.filter(r=>!r.recording).length,
  byFamily:Object.fromEntries(Object.entries(Object.groupBy(rows,r=>r.family)).map(([k,a])=>[k,a.length]))};
 return {summary,rows};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {summary,rows}=audit();
 if(process.argv.includes('--report')){
  const dir=resolve(root,'output/emotion');
  mkdirSync(dir,{recursive:true});
  const csv=row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',');
  const save=(file,data)=>writeFileSync(resolve(dir,file),'\uFEFF'+[csv(Object.keys(data[0])),...data.map(r=>csv(Object.values(r)))].join('\r\n')+'\r\n');
  save('street-sentiment.csv',rows);
  save('pedestrian-shouts.csv',rows.filter(r=>r.requiresAnger));
  writeFileSync(resolve(dir,'street-sentiment.json'),JSON.stringify({summary,rows},null,2)+'\n');
 }
 console.log(JSON.stringify(summary,null,2));
}
