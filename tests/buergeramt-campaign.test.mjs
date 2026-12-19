import test from 'node:test';
import assert from 'node:assert/strict';
import {harness} from './amt-harness.mjs';

const milestones=['identity','movein','provider','confirmation','address','registrationSignature','residence','review','final','complete'];
const choices=h=>h.node('amt-actions').children;
const ids=h=>choices(h).map(b=>b.dataset.replyId);
function until(h,condition,limit=60000){
 for(let elapsed=0;elapsed<limit&&!condition();elapsed+=25)h.tick(25);
 assert(condition(),'Expected a bounded continuation from '+h.level.stage+' at '+h.level.registration.node);
}
function ready(h){until(h,()=>choices(h).some(b=>!b.disabled))}
function click(h,id){
 const button=choices(h).find(b=>b.dataset.replyId===id);
 assert(button&&!button.disabled,'Enabled reply '+id);
 button.click();
}
const send=(h,type,details={})=>h.links.at(-1).message({type,id:'grass',round:h.level.registration.callRound,...details});
function begin(h=harness(),random=()=>.75){
 h.config.registrationRandom=random;h.counter();return h;
}
function start(h,index){send(h,'police-start',{index,mode:'recording',readyDelayMs:0,atMs:h.now()})}
function done(h,index){send(h,'police-done',{index,mode:'recording',durationMs:25,atMs:h.now()})}
function argument(h){
 start(h,-1);h.tick(25);done(h,-1);h.tick(20);
 assert.equal(h.node('amt-line').textContent,h.window.BuergeramtStory.outburst.lines[0]);
 assert.notEqual(h.level.timing.desk[0].startAt,null);
}

test('the 104 authored edges visit the ten requirements in order, even after a correction',()=>{
 const graph=harness().window.BuergeramtStory.registration;
 assert.deepEqual([...graph.milestones],milestones);
 const visited=new Set(),pending=new Set(),edges=new Set(),evidence=[];
 function visit(id,n){
  if(id==='complete'){assert.equal(n,10);return}
  const key=id+':'+n;
  assert(!pending.has(key),'finite route');
  if(visited.has(key))return;
  pending.add(key);
  graph.nodes[id].choices.forEach((c,i)=>{
   assert.equal(c.id,id+':'+i);
   edges.add(c.id);assert.ok(c.label&&c.reply&&c.next);
   const stamp=milestones.indexOf(c.next);
   if(stamp>=0){assert.equal(stamp,n);assert.equal(c.outcome,'accepted')}
   if(c.outcome==='evidence')evidence.push(c.id);
   else assert.equal(c.outcome,c.detour?'correction':'accepted');
   visit(c.next,n+Number(stamp>=0));
  });
  pending.delete(key);visited.add(key);
 }
 visit(graph.first,0);
 assert.equal(edges.size,104);assert.deepEqual(evidence.sort(),['confirmation:1','residence:1']);
});

test('both display orders bind the same reply, verdict and media to the chosen identity through all 52 questions',()=>{
 for(const seed of [.25,.75])for(const option of [0,1]){
  const h=harness();let awarded=0,admitted=0,result;
  h.config.onRegistration=data=>{awarded++;result=data};
  h.config.onAdmission=()=>admitted++;
  begin(h,()=>seed);send(h,'phone-hidden');ready(h);
  const graph=h.window.BuergeramtStory.registration;
  let n=0,count=0;
  while(h.level.stage!=='success'){
   const key=h.level.registration.node,node=graph.nodes[key],choice=node.choices[option];
   assert.equal(ids(h)[seed<.5?1-option:option],choice.id);
   const stale=choices(h).slice();
   click(h,choice.id);stale.forEach(b=>b.click());
   assert.equal(h.node('amt-line').textContent,choice.label);
   assert.equal(h.level.registration.milestones.length,n);
   until(h,()=>h.node('amt-line').textContent===choice.reply);
   assert.equal(h.level.registration.milestones.length,n);
   ready(h);
   if(milestones[n]===choice.next)n++;
   assert.deepEqual([...h.level.registration.milestones],milestones.slice(0,n));
   const strip=h.node('amt-walk-hud').children.find(el=>el.id==='amt-registration');
   assert.equal(strip.hidden,false);
   const flag=strip.children[0];
   assert.equal(flag.getAttribute('role'),'progressbar');
   assert.equal(flag.getAttribute('aria-valuenow'),String(n));
   assert.equal(flag.getAttribute('aria-valuemax'),'10');
   assert.equal(h.node('amt-status').hidden,true);
   if(choice.outcome==='correction')assert.equal(h.level.registration.verdict,'Beanstandet');
   if(choice.outcome==='evidence')assert.match(h.level.registration.verdict,/Nachweis offen/);
   if(key==='identityFix')assert.equal(h.level.registration.verdict,'Korrektur angenommen');
   assert(++count<=52);
  }
  assert.equal(awarded,1);assert.equal(admitted,1);assert.equal(n,10);
  assert.equal(result.housing,option?'withheld':'presented');
  assert.equal(result.points,option?3:10);assert.equal(count,option?52:10);
  assert.equal(h.counts.form,0);
  h.action();h.tick(30000);assert.equal(h.counts.form,1);
 }
});

test('the current question retains its order through a warning, subtitle switch, hang-up and hide until a new appointment',()=>{
 let draws=0,english=false;
 const h=harness();h.config.subtitlesOn=()=>english;
 begin(h,()=>++draws===1?.1:.9);
 const original=ids(h);assert.deepEqual(original,['presence:1','presence:0']);
 english=true;h.level.refreshSubtitle();assert.deepEqual(ids(h),original);
 send(h,'call-ringing',{atMs:h.now()});h.tick(700);assert.equal(h.level.registration.warnings,1);
 send(h,'answer');send(h,'hangup');send(h,'hangup');send(h,'phone-hidden');
 ready(h);assert.deepEqual(ids(h),original);assert.equal(draws,1);
 assert.equal(h.level.registration.interruptedCalls,1);assert.equal(h.level.registration.phoneSilent,true);
 h.level.replay(h.config);h.counter();assert.deepEqual(ids(h),['presence:0','presence:1']);assert.equal(draws,2);
 assert.equal(h.level.registration.interruptedCalls,0);
});

test('answer then put away promptly preserves the pending player reply; it is spoken exactly once',()=>{
 const h=begin(harness('host',{voice:true}));h.synth.end();
 const choice=h.window.BuergeramtStory.registration.nodes.presence.choices[0];
 click(h,choice.id);h.tick(25);assert.equal(h.synth.current.text,choice.label);
 send(h,'answer');start(h,-1);send(h,'phone-hidden');send(h,'hangup');
 assert.equal(h.level.registration.callDisposition,'answered-hidden');
 assert.equal(h.level.registration.phoneSilent,true);assert.equal(h.level.registration.interruptedCalls,1);
 h.tick(7000);assert.equal(h.synth.current.text,choice.reply);
 h.synth.end();h.tick(25);
 assert.equal(h.synth.spoken.filter(u=>u.text===choice.label).length,1);
 assert.equal(h.level.registration.node,'identity');assert.equal(h.level.registration.points,1);
});

test('Knick’s first rebuttal opens the interruption note, with one optional correction and a single outcome',()=>{
 for(const action of ['phone-hidden','hangup'])for(const option of [0,1]){
  const h=begin();send(h,'answer');argument(h);send(h,action);
  assert.equal(h.level.stage,'call-note');assert.equal(choices(h).length,2);
  assert.equal(h.level.registration.phoneSilent,action==='phone-hidden');
  const stale=choices(h)[1];h.action(option);stale.click();
  if(option===1){assert.equal(choices(h).length,1);h.action()}
  ready(h);assert.equal(h.level.registration.interruptedCalls,1);
  assert.equal(h.level.registration.detours,option);assert.equal(h.level.registration.node,'presence');
  assert.equal(h.level.registration.callDisposition,option?'corrected':'explained');
  h.tick(35000);assert.equal(h.level.registration.callRound,1);
  assert.equal(h.counts.cancel,0);
 }
});

function untilFinalOnset(h){
 send(h,'answer');argument(h);
 for(let index=0;index<=3;index++){
  until(h,()=>h.links[0].sent.some(m=>m.type==='police-line'&&m.index===index));
  if(index<3){start(h,index);h.tick(25);done(h,index)}
 }
}
test('only the final accepted police onset commits ejection; a hidden phone or hang-up cannot undo it',()=>{
 for(const action of ['hangup','phone-hidden','disconnect']){
  const h=begin();untilFinalOnset(h);
  assert.equal(h.level.stage,'answered');
  send(h,'police-start',{index:3,round:99,mode:'voice',readyDelayMs:10,atMs:h.now()});
  assert.equal(h.level.stage,'answered');
  start(h,3);assert.equal(h.level.stage,'cancelled');
  if(action==='disconnect')h.links[0].emit('disconnected',{peer:''});else send(h,action);
  h.tick(45000);assert.equal(h.counts.cancel,1);assert.equal(h.counts.form,0);
 }
 const h=begin();untilFinalOnset(h);send(h,'hangup');start(h,3);
 assert.equal(h.level.stage,'call-note');assert.equal(choices(h).length,2);assert.equal(h.counts.cancel,0);
});
test('a disconnect pauses the current exchange until the same ticket confirms a new round',()=>{
 const h=begin(),link=h.links[0];send(h,'answer');start(h,-1);link.emit('disconnected',{peer:''});
 assert.equal(h.level.stage,'call-paused');assert.equal(h.level.registration.phoneSilent,false);
 send(h,'phone-hidden');assert.equal(h.level.registration.phoneSilent,false);
 assert.equal(h.level.stage,'call-paused');send(h,'phone-visible');
 const resume=link.sent.findLast(m=>m.type==='call-resume');assert.equal(resume.round,2);
 link.message({type:'call-resumed',number:'X-777',round:2});link.message({type:'call-resumed',number:resume.number,round:1});
 assert.equal(h.level.stage,'call-paused');
 link.message({type:'call-resumed',number:resume.number,round:2});
 send(h,'hangup',{round:1});send(h,'police-start',{index:3,round:1,mode:'recording',readyDelayMs:0,atMs:h.now()});
 assert.equal(h.level.stage,'answered');assert.equal(h.level.registration.callRound,2);
 assert.equal(h.level.registration.interruptedCalls,0);
 assert.equal(link.sent.filter(m=>m.type==='call').length,1);
 h.tick(20);send(h,'hangup');assert.equal(h.level.stage,'call-note');assert.equal(choices(h).length,2);
});

test('the last signature survives an interrupted call and loses silence if the phone is reopened during approval',()=>{
 for(const option of [0,1]){
  const h=begin(harness('host',{voice:true}));let awards=0;
  h.config.onRegistration=()=>awards++;
  const end=()=>{h.tick(20);h.synth.end();h.tick(20)};
  while(h.level.registration.node!=='final'){
   end();click(h,h.level.registration.node+':0');end();end();
   assert(h.level.registration.milestones.length<=9);
  }
  end();click(h,'final:'+option);end();
  assert.equal(h.level.stage,'phone-warning');assert.equal(h.level.registration.milestones.length,9);
  send(h,'answer');send(h,'hangup');h.tick(7000);
  assert.equal(h.level.stage,'phone-warning');assert.equal(awards,0);
  send(h,'phone-hidden');end();assert.equal(h.level.stage,'reply');
  send(h,'phone-visible');end();assert.equal(h.level.stage,'phone-warning');
  assert.equal(awards,0);assert.equal(h.level.registration.points,9);assert.equal(h.level.registration.milestones.length,9);
  send(h,'phone-hidden');end();end();assert.equal(awards,1);assert.equal(h.level.registration.milestones.length,10);
  const label=h.window.BuergeramtStory.registration.nodes.final.choices[option].label;
  assert.equal(h.synth.spoken.filter(u=>u.text===label).length,1);
 }
});

test('the handset acknowledges only the current answered ticket on reconnection, with no second greeting',()=>{
 const h=harness('phone',{candidatePhone:true}),link=h.incoming();
 h.node('phone-answer').click();h.tick(30);
 assert.equal(link.sent.filter(m=>m.type==='police-start'&&m.index===-1).length,1);
 link.emit('status','Verbindung unterbrochen');link.emit('connected',{});
 for(const message of [{number:'B-999',round:2},{number:'B-223',round:9}]){
  link.message({type:'call-resume',...message});
  assert.equal(link.sent.some(m=>m.type==='call-resumed'),false);
 }
 link.message({type:'call-resume',number:'B-223',round:2});
 assert.deepEqual(link.sent.at(-1),{type:'call-resumed',round:2,number:'B-223'});
 link.message({type:'police-line',index:0,round:1,line:h.window.BuergeramtStory.police[0]});
 h.tick(25);assert.equal(link.sent.filter(m=>m.type==='police-start').length,1);
 link.message({type:'police-line',index:0,round:2,line:h.window.BuergeramtStory.police[0]});
 h.tick(25);assert.deepEqual(link.sent.filter(m=>m.type==='police-start').map(m=>[m.round,m.index]),[[1,-1],[2,0]]);
});
test('a late termination receipt belongs only to its own irrevocable call, with the six-second fallback preserved',()=>{
 for(const receipt of [true,false]){
  const h=begin();untilFinalOnset(h);start(h,3);send(h,'hangup');
  const dismissal=h.window.BuergeramtStory.phoneDismissal.line;
  send(h,'call-ended',{round:99,mode:'sound'});
  h.tick(1800);assert.notEqual(h.node('amt-line').textContent,dismissal);
  if(receipt)send(h,'call-ended',{mode:'sound'});
  else {h.tick(4199);assert.notEqual(h.node('amt-line').textContent,dismissal);h.tick(1)}
  assert.equal(h.node('amt-line').textContent,dismissal);
  send(h,'call-ended',{mode:'sound'});h.tick(45000);
  assert.equal(h.counts.cancel,1);assert.equal(h.counts.form,0);
 }
});

test('older ticket visibility and another peer cannot interrupt the current call',()=>{
 const h=begin();send(h,'answer');
 send(h,'phone-hidden',{number:h.level.registrationTicket==='X-992'?'X-991':'X-992'});
 send(h,'phone-hidden',{peer:'other',number:h.level.registrationTicket});
 send(h,'hangup',{peer:'other'});
 assert.equal(h.level.stage,'answered');assert.equal(h.level.registration.interruptedCalls,0);
 assert.equal(h.level.registration.phoneSilent,false);
 send(h,'phone-hidden');assert.equal(h.level.stage,'call-note');assert.equal(h.level.registration.phoneSilent,true);
});
