// Read the shipping script owners. An unchanged German string is a failure,
// even if a presentation helper silently falls back to the source.
import assert from 'node:assert/strict';
import test,{after} from 'node:test';
import {harness} from './amt-harness.mjs';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=file=>readFileSync(join(root,file),'utf8').replace(/\r\n/g,'\n');
const game=read('game.js'),amt=read('buergeramt.js');
const env=vm.createContext({performance:{now:()=>0}});
env.window=env;
for(const file of ['For-AI/AUDIO-TEXT-LIBRARY.js','buergeramt-story.js','campaign-captions.js',
 'campaign.js','neighbor-story.js','neighbor-punishment.js','goerlitzer-park.js']){
 vm.runInContext(read(file),env,{filename:file});
}
const catalogue=env.GermanySimulatorAudioText,office=env.BuergeramtStory;
const between=(script,from,to)=>{
 const start=script.indexOf(from),end=script.indexOf(to,start+from.length);
 assert.ok(start>=0&&end>start,'No source block '+from);
 return script.slice(start,end);
};
const run=src=>vm.runInContext(src,env);
function declaration(key){
 if(key==='forms')return run('('+between(game,'const forms=','function resize(').slice(12)+')');
 const matched=game.match(new RegExp('^const '+key+'=([\\s\\S]*?);$','m'));
 assert.ok(matched,'Missing '+key);
 return run('('+matched[1]+')');
}
Object.assign(env,{speechCatalog:catalogue,lawPowerLines:catalogue.lawPowerLines,speechClip:id=>catalogue.clips[id]});
for(const key of ['englishText','jwdCopy','policeBarks','jaywalkerBarks','crowdCharacterBarks',
 'crowdReactiveBarks','pedestrianBarks','crowdArchetypes','npcDenglisch','npcLines',
 'innerMonologues','quizApproaches','quizContexts','railLawQuotes','citizenshipQuestions',
 'berlinCitizenshipQuestions','SUBTITLE_APPROVAL_LINES','humorPages','humorPagesEnglish',
 'missions','forms','parkingStationCopy','DENKMAL_PROFILES'])env[key]=declaration(key);
run(between(game,'const audioTextLibrary=','let activeAudioText='));
run(between(game,'function dynamicEnglishSubtitle(','function clearSubtitle('));
run(between(amt,'function officeCaption(','function startOfficeSubtitle('));
run(amt.match(/^function speechReadableMs\(.+$/m)[0]);

const report=[],writeReport=process.env.GS_CAPTION_INVENTORY==='1';
// These are authored *in* English. Exemption does not apply to a new line.
const englishOriginals=new Set(['1.','2.','Please optimize your body position immediately.',
 'NEW: FAX 3000 PRO, now officially more future-ready.','No bottle detected. Insert asset first.']);
function record(trigger,speaker,source,english,duration={}){
 assert.ok(trigger&&speaker&&source?.trim(),'Missing source or actor at '+trigger);
 assert.ok(english?.trim()&&(source!==english||englishOriginals.has(source)),'Missing translation: '+trigger+' · '+source);
 report.push({trigger,speaker,source,english,...duration});
}
function city(trigger,speaker,text,subtitle){
 record(trigger,speaker,text,env.englishSubtitle({text,subtitle}),{fallbackMs:Math.max(3200,Math.min(16000,text.length*42))});
}
function desk(trigger,speaker,text,subtitle,delivery){
 record(trigger,speaker,text,env.officeCaption(text,subtitle,0).english,{fallbackMs:Math.round(env.speechReadableMs(text,delivery))});
}
test('every admitted clip has a voice, family, source and translation; all timed rails have ascending cues',()=>{
 const seen=new Set();
 for(const clip of Object.values(catalogue.clips)){
  const rec=catalogue.recordings[clip.recording],track={id:clip.id};
  if(!clip.recording)track.duration='live synthesis or caption clock';
  if(clip.recording){
   assert.ok(rec,clip.recording);
   assert.equal(rec.source,clip.source);
   seen.add(clip.recording);
   track.recording=clip.recording;
   if(rec.durationMs)track.durationMs=rec.durationMs;
   // Legacy media have no duration field. Probe them only on an explicit
   // report build. Runtime playback uses decoded/native time, never this file.
   else if(writeReport){
    const sec=execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',join(root,clip.recording)],{encoding:'utf8',windowsHide:true});
    track.durationMs=Math.round(Number(sec)*1000);
    assert.ok(track.durationMs>0,clip.id+' duration');
    track.durationSource='ffprobe';
   }
  }
  for(const cues of [clip.sourceCues,clip.cues]){
   let previous=0;
   for(const [a,b,line] of cues||[]){
    assert.ok(a>=previous-.001&&b>a&&line.trim(),clip.id+' invalid cue');
    previous=b;
   }
  }
  record(clip.trigger,clip.voiceId,clip.source,clip.english||clip.cues?.map(c=>c[2]).join(' '),track);
 }
 assert.equal(seen.size,Object.keys(catalogue.recordings).length);
});
test('all office questions, selected spoken replies, corrections, fever encounters, queue and telephone voices',()=>{
 const knick=office.clerkIdentity.voiceId,player=office.playerIdentity.voiceId;
 assert.equal(Object.keys(office.registration.nodes).length,52);
 for(const [id,node] of Object.entries(office.registration.nodes)){
  desk('registration.'+id,knick,node.line);
  for(const c of node.choices){
   desk('registration.answer.'+c.id,player,c.label);
   desk('registration.result.'+c.id,knick,c.reply);
  }
 }
 for(const p of [...Object.values(office.characters),...Object.values(office.patrons)]){
  for(const line of p.lines)desk('encounter',p.voiceId,line.line);
 }
 for(const row of office.ambient)desk(row.id,row.actor,row.text);
 for(const t of [office.queueCall.line,office.clerkRefusal,...office.phoneWarnings,office.phoneDismissal.line,...office.outburst.lines]){
  desk('office.queue-or-phone',knick,t);
 }
 desk('omen',office.omen.speaker,office.omen.line);
 desk('mirror',player,office.potatoMirror.line,office.potatoMirror.english);
 const portrait=office.presidentPortrait.lines;
 desk('portrait',player,portrait.map(r=>r.line).join(' '),portrait.map(r=>r.english).join(' '));
 for(const text of [office.call.line,office.call.body,...office.police])desk('kripo',office.call.voiceId,text);
 const literals=[...amt.matchAll(/content\(story\.(?:registration|clerkIdentity)\.speaker,"([^"]+)"/g)];
 assert.ok(literals.length>=2);
 for(const [,line] of literals)desk('office.result',knick,line);
 for(const [,line] of amt.matchAll(/readPlayerReply\("([^"]+)"/g))desk('office.result',player,line);
 assert.match(amt,/readPlayerReply\(choice\.label,showRegistrationReply\)/);
 assert.match(amt,/button\.textContent=.*?\.label/);
});
test('personalized names, all four counters, stale and unknown template input',()=>{
 const knick=read('knick-speech.js');
 run(between(knick,'const counters=','function stopWorker('));
 for(const name of ['Ana Öztürk','de la Cruz, A.','A'.repeat(80)]){
  for(let counter=1;counter<=4;counter++){
   env.police=false;
   const source=env.textFor(name,counter);
   assert.equal(env.CampaignCaptions.english(source),env.englishFor(name,counter));
   desk('queue.personal.'+counter,office.clerkIdentity.voiceId,source);
  }
  env.police=true;
  const source=env.textFor(name,1);
  assert.equal(env.CampaignCaptions.english(source),env.englishFor(name,1));
  assert.equal(env.CampaignCaptions.english(office.call.opening(name)),office.call.openingEnglish(name));
  for(const text of [source,office.call.opening(name),office.policeAddress(name)])desk('kripo.personal',office.call.voiceId,text);
 }
 for(const text of [null,'','123','Heiko','Pia, bitte zu Schalter neun!','Spricht hier Jule? Hier ist die Kriminalpolizei am Apparat! Unbekannt.']){
  assert.equal(env.CampaignCaptions.english(text),undefined);
 }
});


test('city prop, paperwork, welcome, JWD arrival, memorial and parking producers pass exact captions',()=>{
 Object.assign(env,{
  state:{pfand:0},uiTone(){},setTimeout(){},updateHud(){},indoorVisit:null,
  enterIndoorBuilding:(_,next)=>next(),
  openDialogue:(name,lines,avatar,done,voice,subtitles)=>{
   for(const [index,line] of lines.entries())city('dialogue.'+name,voice||name,line,subtitles?.[index]);
  },
  buildingDialogue:(building,lines)=>env.openDialogue(building.name,lines)
 });
 run(between(game,'function bureaucrat(','function enterJobcenter('));
 run(between(game,'function interactBuilding(','function cityInteractionTarget('));
 run(between(game,'function openDenkmalPlaque(','function interact('));
 run(between(game,'function openHumorWelcome(','function finishHumorCertification('));
 run(between(game,'function anmeldungNeighborhoodMonologue(','function showAmtDirectResult('));
 for(const region of ['germany','berlin']){
  env.state.region=region;env.openHumorWelcome();
  for(const [mission,m] of env.missions.entries()){
   if(mission===0)continue; // counter belongs to the office controller
   env.state.mission=mission;
   for(const count of m.form?[0]:[0,3]){
    env.state.stadtbild=count;
    env.interactBuilding({name:m.title,id:m.target},m);
   }
  }
  for(const id of ['imbiss','krugers-kugellager','other'])env.interactBuilding({name:id,id},env.missions[1]);
  for(const id of ['db','baustelle','fahrrad','faxbillboard','faxgeraet','faxkiosk','pfandautomat'])env.microInteract({id});
 }
 env.openDenkmalPlaque();env.anmeldungNeighborhoodMonologue();
 for(const line of env.GoerlitzerPark.lines)city('park','Görlitzer Park',line);
 for(const [station,copy] of Object.entries(env.parkingStationCopy))city('parking',station,copy.de,copy.en);
 const parking=vm.createContext({
  parkingSurvey:{phase:progress=>progress.step},parkingProgress:{reports:[]},
  state:{},jwd:{met:new Set()},openDialogue:env.openDialogue
 });
 vm.runInContext(between(game,'function chairmanReported()', 'function useParkingStation('),parking);
 for(const region of ['berlin','germany']){
  parking.state.region=region;
  const talk=(surveyRole,step)=>{
   parking.parkingProgress.step=step;
   parking.talkParkingResident({surveyRole,name:surveyRole});
  };
  const start=report.length;
  for(const met of [[],['jwd-parent'],['jwd-swabian']]){
   parking.jwd.met=new Set(met);
   talk('dietmar','arrival');
  }
  talk('gisela','return');
  talk('ronny','arrival');
  parking.parkingProgress.reports=[];
  talk('ute','arrival');
  parking.parkingProgress.reports=['kk-10'];
  talk('ute','return');
  talk('dietmar','member');
  assert.equal(report.length-start,8);
 }
 for(const day of env.GermanyCampaign.days.slice(1))city('morning.quote',day[2],day[1]);
});
test('all HUM-01 chunks are captioned in order even without speech, both pages and early fine-print complaint',()=>{
 Object.assign(env,{state:{voiceOn:true},humorAudio:{},humorScold:{},document:{getElementById:()=>({})},
  cancelHumorScold(){},stopSpeech(){},setMusicDucked(){},updateHumorContinue(){},
  humorFormLanguage:'de',humorReadComplete:false,humorScoldAfter:null});
 run(between(game,'function readHumorPage(','function renderHumorPage('));
 run(between(game,'function scoldHumorFinePrint(','function humorFieldsValid('));
 for(const [index,page] of env.humorPages.entries()){
  env.humorPageIndex=index;
  const expected=(page.title+'. '+page.text).match(/[^.!?]+[.!?]+|[^.!?]+$/g).map(s=>s.trim());
  for(const voiceOn of [true,false]){
   const queue=[];
   env.state.voiceOn=voiceOn;
   env.speak=(text,opts)=>queue.push({text,opts});
   env.readHumorPage();
   if(!voiceOn)assert.equal(queue.length,1,'silent bar has a single owner');
   for(const text of expected){
    const {text:actual,opts}=queue.shift();
    assert.equal(actual,text);
    if(!voiceOn)city('humor.page.'+(index+1),opts.candidateVoiceId,text,opts.subtitle);
    opts.done();
   }
   assert.equal(env.humorReadComplete,true);
   assert.equal(queue.length,0);
  }
 }
 env.speak=(text,opts)=>city('humor.fine-print',opts.candidateVoiceId,text,opts.subtitle);
 env.scoldHumorFinePrint();
});
test('all regional hearing pools, named city residents, patrols, quiz segments and laws',()=>{
 function visit(trigger,speaker,rows){
  for(const item of rows)city(trigger,speaker,typeof item==='string'?item:item.text,item.english);
 }
 for(const region of ['germany','berlin']){
  visit('pedestrian','citizen',region==='berlin'?env.npcDenglisch:env.npcLines);
  visit('police','police',env.policeBarks[region]);
  visit('jaywalking','citizen',env.jaywalkerBarks[region]);
  visit('quiz.approach','quiz',env.quizApproaches[region]);
  for(const [surface,rows] of Object.entries(env.pedestrianBarks[region]))visit('pedestrian.'+surface,'citizen',rows);
  for(const actor of env.crowdArchetypes)visit('pedestrian',actor.id,actor.barks[region]);
  for(const [voice,pool] of Object.entries(env.crowdCharacterBarks))visit('pedestrian',voice,pool[region]);
  for(const [voice,pool] of Object.entries(env.crowdReactiveBarks)){
   for(const [surface,rows] of Object.entries(pool[region]))visit('pedestrian.'+surface,voice,rows);
  }
  for(const [key,rows] of Object.entries(env.innerMonologues[region]))visit('monologue.'+key,'ICH',rows);
  for(const actor of Object.values(catalogue.cityDialogue))visit('citizen.talk',actor.voiceId,actor[region]);
  for(const [category,pair] of Object.entries(env.quizContexts)){
   record('quiz.context.'+category,'quiz',pair[region],catalogue.quizContexts[category],{duration:'part of composite prompt'});
  }
  for(const q of env.citizenshipQuestions){
   const variant=region==='berlin'?env.berlinCitizenshipQuestions[q.source]:q;
   record('quiz.question.'+q.source,'quiz',variant.question,catalogue.questions[q.source],{duration:'prompt or isolated question'});
  }
 }
 visit('law.rail','BAHN',env.railLawQuotes);
 visit('law.player','ICH',catalogue.lawPowerLines);
 visit('subtitles.approval','narrator',env.SUBTITLE_APPROVAL_LINES);
 for(const [i,[id,text]] of catalogue.rules.entries())city('rule.'+id,'street adviser',text,catalogue.ruleEnglish[i]);
});
test('ordinary neighbor tours, travel lines, deferred and punishment visits carry their own pairs',()=>{
 for(const [key,dialogue] of Object.entries(env.jwdCopy)){
  assert.equal(dialogue.de.length,dialogue.en.length,key);
  dialogue.de.forEach((text,i)=>city('jwd.'+key,key,text,dialogue.en[i]));
 }
 for(const [role,tours] of Object.entries(env.JwdStory.tours)){
  for(const tour of tours)for(const stop of tour.stops){
   for(const row of [...(stop.walkLines||[]),...stop.lines])city(row.id,row.speaker==='child'?'Hartmut':role,row.de,row.en);
  }
 }
 for(const story of env.JwdPunishment.stories){
  for(const row of story.lines)city(story.id,story.voiceId,row.de,row.en);
 }
});


test('paired speech receipts keep both owners until cutoff, and clear the old exchange on hang-up',()=>{
 const h=harness('host',{voice:false,phoneCaptions:true});
 h.window.GermanySimulatorAudioText=catalogue;
 const link=h.links[0],box=h.node('english-subtitle'),buttons=()=>h.node('amt-actions').children.map(b=>b.textContent);
 const setLanguage=on=>{h.config.subtitlesOn=()=>on;h.level.refreshSubtitle()};
 h.counter();
 const call=link.sent.findLast(m=>m.type==='call');
 const send=(type,p={})=>link.message({type,id:'grass',round:call.round,...p});
 const start=index=>send('police-start',{index,mode:'recording',readyDelayMs:0,atMs:h.now()});
 const choices=buttons(),node=h.level.registration.node;
 assert.deepEqual(choices.slice().sort(),Array.from(office.registration.nodes[node].choices,c=>c.label).sort());
 send('call-ringing',{atMs:h.now()});
 assert.match(box.textContent,/\[Phone ringing\]/);
 setLanguage(false);
 assert.match(box.textContent,/\[Telefon klingelt\]/);
 assert.deepEqual(buttons(),choices);
 assert.equal(h.level.registration.node,node);
 h.tick(1500);
 send('answer');start(-1);
 assert.ok(box.textContent.includes(office.call.line));
 h.tick(1000);
 send('police-done',{index:-1,mode:'recording',durationMs:1000,atMs:h.now()});
 for(let i=0;i<200&&!link.sent.some(m=>m.type==='police-line'&&m.index===0);i++)h.tick(100);
 start(0);
 assert.ok(box.classList.contains('amt-overlap'));
 assert.equal(box.textContent,'KNICK · '+office.outburst.lines[0]+'\nKRIPO · '+office.police[0]);
 setLanguage(true);
 assert.equal(box.textContent,'KNICK · '+env.officeCaption(office.outburst.lines[0]).english+
  '\nKRIPO · '+env.officeCaption(office.police[0]).english);
 h.tick(1150);
 assert.doesNotMatch(box.textContent,/KNICK/);
 assert.match(box.textContent,/KRIPO/);
 send('hangup',{atMs:h.now()});
 assert.equal(h.level.stage,'call-note');
 assert.doesNotMatch(box.textContent,/KRIPO/);
 assert.equal(box.classList.contains('amt-overlap'),false);
 const note=box.textContent;
 start(0);
 assert.equal(box.textContent,note,'late onset cannot reclaim the subtitle');
});
test('all five station and track broadcasts keep both transcripts on failed media',()=>{
 const recordings=declaration('TRAIN_ANNOUNCEMENT_AUDIO'),station={};
 Object.assign(env,{STIMULUS_PRIORITY:{AMBIENT:1},trainAudioContextAllowed:()=>true,stationAudioAtPlayer:()=>station,
  trainAudioStation:station,trainStationSeconds:10,TRAIN_ENTRY_SECONDS:1,trainAnnouncementNextAt:0,
  playerOnRailTrack:()=>true,hasStimulusFamily:()=>false,queueStimulus:item=>item,player:{x:1,y:2},
  TRAIN_PLAYER_OBSTRUCTION_AUDIO:recordings[0],TRAIN_PLATFORM_AUDIO:recordings.slice(1)});
 run(between(game,'function requestTrainAnnouncement(','function updateTrainAnnouncement('));
 assert.equal(recordings.length,5);
 for(const [index,url] of recordings.entries()){
  const item=env.requestTrainAnnouncement(0,url,1,index===0?'track':'platform');
  const rec=catalogue.recordings[url];
  assert.equal(item.recording,url);
  assert.equal(item.text,rec.source);
  assert.equal(env.englishSubtitle(item),rec.cues.map(c=>c[2]).join(' '));
 }
});
test('new phone notices, meaningful sounds and last desk defense have bilingual source pairs',()=>{
 const notices=[...amt.matchAll(/counterNote\("([^"]+)","([^"]+)"/g)];
 assert.ok(notices.length>=5);
 for(const [,de,en] of notices)desk('call-note','Knick',de,en);
 const signals=[...amt.matchAll(/captionSignal\("([^"]+)","([^"]+)"\)/g)];
 assert.ok(signals.length>=2);
 for(const [,de,en] of signals)record('office.signal','cue',de,en,{durationMs:1200});
 const [_,en,de]=game.match(/const defense=state\.subtitlesOn\?'([^']+)':'([^']+)'/);
 record('desk.answer','applicant',de,en,{duration:'user-paced'});
});


test('a selected answer is captioned in English, with German choices and a stable active cue',()=>{
 const h=harness('host',{voice:false,phoneCaptions:true});
 h.window.GermanySimulatorAudioText=catalogue;
 h.counter();h.links[0].message({type:'phone-hidden'});
 for(let i=0;i<50;i++){
  if(h.level.stage==='counter'&&!h.node('amt-actions').children[0]?.disabled)break;
  h.tick(1000);
 }
 const answer=office.registration.nodes.presence.choices[1];
 const choice=h.action(1),box=h.node('english-subtitle');
 assert.equal(choice.textContent,answer.label);
 assert.equal(box.textContent,env.officeCaption(answer.label).english);
 const before=JSON.stringify(h.level.registration);
 h.config.subtitlesOn=()=>false;
 h.level.refreshSubtitle();
 assert.equal(box.textContent,answer.label);
 assert.equal(JSON.stringify(h.level.registration),before);
 assert.equal(h.level.stage,'reply');
});
test('regional notices, active police responses, return visits and special-case captions',()=>{
 const events=[['BRANDMAUER',/const line=region==="germany"\?"([^"]+)":"([^"]+)"/],
  ['§-AMT',/const instruction=state.region==="berlin"\?"([^"]+)":"([^"]+)"/]];
 for(const [speaker,pair] of events){
  const [,a,b]=game.match(pair);
  city('city.notice',speaker,a);city('city.notice',speaker,b);
 }
 const dispatch=[...game.matchAll(/showWorldBark\("([^"]+)",state.region==="berlin"\?"([^"]+)":"([^"]+)"/g)];
 assert.ok(dispatch.length>=3);
 for(const [,speaker,a,b] of dispatch){
  city('police.response',speaker,a);city('police.response',speaker,b);
 }
 for(const fine of [false,true]){
  env.fine=fine;
  const [de,en]=run('(()=>{'+between(game,'const de=fine?', 'let paid=false,encounter;')+'return [de,english]})()');
  city('police.contact','polizei-heinrich-wachtmeister',de,en);
 }
 for(const jwdRole of ['swabian','watcher','parent']){
  env.n={jwdRole};env.introducing=false;
  const [first,follow,en,followEn]=run('(()=>{'+between(game,"const swabian=n.jwdRole===",'let conversation;clearInput();')+'return [first,follow,en,followEn]})()');
  city('jwd.invite',jwdRole,first,en);city('jwd.follow',jwdRole,follow,followEn);
 }
 const [,de,en]=game.match(/openDialogue\(n.name,\['([^']+)'\],'!',null,jwdVoice\(n\),\['([^']+)'\]\)/);
 city('jwd.child','Hartmut',de,en);
});
after(()=>{
 if(!writeReport)return;
 const dir=join(root,'output','three-days');
 mkdirSync(dir,{recursive:true});
 writeFileSync(join(dir,'caption-inventory.json'),JSON.stringify({
  note:'Source placements overlap exact recordings. Fallback times are nominal milliseconds at normal speed. Personal speech uses example names.',
  rows:report
 },null,2)+'\n');
 console.log('Caption inventory:',report.length,'rows');
});
