import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {fixture} from './campaign-fixture.mjs';

const C=globalThis.GermanyCampaign;
const src=readFileSync(new URL('../game.js',import.meta.url),'utf8');
const range=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)));
const board=h=>C.board(h.state,h.jwd);
const ids=h=>board(h).rows.map(r=>r.key);

test('the list keeps all inherited duties visible and checks them off exactly once',()=>{
 const h=fixture();
 assert.deepEqual(ids(h),['ticket','registration','a38','home']);
 assert.equal(board(h).next,'ticket');
 h.scope.cityClock(640);h.choose('next');h.choose('continue');
 assert.equal(h.state.day,2);assert.equal(ids(h).length,8);
 h.admit();h.submit();
 assert.equal(board(h).done,3);assert.equal(board(h).next,'home');
 assert.equal(ids(h).length,8);
 assert.ok(board(h).rows[2].carried);
 h.scope.cityClock(640);h.choose('next');h.choose('continue');
 assert.equal(h.state.day,3);assert.equal(ids(h)[0],'home');assert.equal(ids(h).length,10);
 assert.equal(board(h).done,0);
 h.jwd.visited=true;
 assert.equal(board(h).done,1);assert.equal(board(h).next,'neighbors');
 assert.equal(h.due(),'neighbors');
});

test('today’s progress counts receipts, not revisits, partial tours or offers',()=>{
 const h=fixture();h.admit();h.jwd.visited=true;
 assert.equal(board(h).done,4);assert.equal(board(h).next,'close');
 h.passNight();h.jwd.met.add('jwd-parent');h.jwd.met.add('jwd-parent');
 h.meet('inga-volunteering','swap');
 assert.equal(board(h).done,0);
 assert.match(board(h).rows[0].detail,/Heiko/);
 assert.match(board(h).extra,/17:30/);
 h.scope.campaignHome();h.choose('fulfil');
 assert.match(board(h).extra,/erledigt/i);
 assert.equal(board(h).done,0);
 h.jwd.met.add('jwd-swabian');h.jwd.met.add('jwd-watcher');
 assert.equal(board(h).next,'wohnung');assert.equal(board(h).done,1);
});

test('three inspection receipts leave the Stadtbild office and its return trip outstanding',()=>{
 const h=fixture();h.admit();h.jwd.visited=true;h.passNight();
 h.jwd.met=new Set([1,2,3]);h.file('wohnung','correct');h.file('ergaenzung','M-38/A');h.file('steuer','F-64');
 h.passNight();h.file('versicherung','F-64');
 for(const type of ['bin','chairs','hedge']){h.scope.inspectStreet({type,label:type});h.choose('fix')}
 assert.equal(board(h).next,'stadtbild');assert.equal(board(h).done,1);
 assert.match(h.scope.currentMission().text,/Stempel B/);
 assert.match(board(h).rows[1].detail,/Stempel B/);
 h.scope.interactBuilding({id:'stadtbild'},h.scope.currentMission());
 assert.equal(board(h).next,'aufenthalt');
});

test('retiring a Bürgeramt admission restores the ticket requirement until the certificate exists',()=>{
 for(const exit of ['returnFromAmt','cancelAmtAppointment']){
  const h=fixture(),S=h.scope;
  Object.assign(S,{player:{},amtExitPosition:()=>null,document:{body:{classList:{contains:()=>false,remove(){}}},getElementById:h.get},
   notifyStreetDiscontinuity(){},pendingOfficeEntry:null,regionOf:()=>'',wanted(){}});
  vm.runInContext(range('function returnFromAmt()', 'let indoorVisit=')+
   range('function cancelAmtAppointment(', 'document.getElementById("bureaucracy-form").onsubmit='),S);
  h.f.ticket=true;S[exit]({reason:'kripo'});assert.equal(h.due(),'ticket');
  S.awardAnmeldung({name:'Anna'});S[exit]({reason:'ringing'});
  assert.equal(h.due(),'a38');assert.equal(h.state.germanness,3);
 }
});

test('an accepted order expires from the file and cannot link to later grass offenses',()=>{
 const h=fixture();
 C.order(h.f,1,'Ina',3);
 h.scope.cityClock(13);assert.equal(h.f.order,null);
 C.order(h.f,1,'Ute',3);
 h.state.minutes=1319;h.scope.cityClock(1);h.choose('next');h.choose('continue');
 assert.equal(h.f.order,null);assert.equal(C.linkOffense(h.f,2,3),false);
});

test('a finished survey returns its pointer to the actual case even inside Klein-Korinthen',()=>{
 const h=fixture(),S=h.scope;
 S.inParkingDistrict=()=>true;
 S.parkingWaypoint=()=>({id:'E31'});assert.equal(S.getMissionWaypoint().id,'E31');
 S.parkingWaypoint=()=>null;S.buildings.push({id:'buergeramt',doorX:3,doorY:1});
 assert.equal(S.getMissionWaypoint()?.id,'buergeramt');
});

test('deadline ticket bears the same reference as the returned case',()=>{
 const document=globalThis.document,el={dataset:{},replaceChildren(...nodes){this.rows=nodes.map(n=>n.textContent)}};
 try{
  globalThis.document={getElementById:()=>el,createElement:()=>({})};
  for(const housing of ['withheld','presented',null]){
   const f={...C.create(),housing},end=C.ending(f,'deadline');
   globalThis.CampaignPaper.conclusion(end,f);
   assert.ok(end.copy.includes(el.rows.at(-1)),end.copy);
  }
 }finally{globalThis.document=document}
});

test('putting aside A38 preserves the housing receipt and rejects stale presentations',()=>{
 const h=fixture(),S=h.scope;
 S.awardAnmeldung({name:'Anna',housing:'withheld',callDisposition:'hung-up'});
 S.showForm('a38');const dismiss=h.get('form-defer').onclick;
 dismiss();h.submit();
 assert.equal(h.state.mission,0);assert.equal(h.state.forms,0);assert.equal(h.state.modal,false);
 assert.equal(h.f.housing,'withheld');assert.equal(board(h).next,'a38');
 S.showForm('a38');dismiss();h.submit();
 assert.equal(h.state.forms,1);assert.equal(h.state.germanness,3);assert.equal(board(h).next,'home');
});

test('parking runs on a separate checklist and cannot grant daily progress',async()=>{
 const parking=(await import('../parking-survey.js')).default;
 let progress=parking.progressFromSave();
 const h=fixture(),local=()=>C.survey(parking,progress),act=(type,id)=>{progress=parking.applyAction(progress,{type,id})};
 assert.equal(local().next,'arrival');
 act('join');act('stamp','A0');act('stamp','E31');
 assert.equal(local().next,'patrol');
 for(const car of parking.cars.filter(c=>c.gapCm>parking.limit).slice(0,5)){
  act('measure',car.id);act('report',car.id);act('report',car.id);
 }
 assert.equal(local().next,'C5');assert.equal(local().done,4);
 act('stamp','C5');act('graduate');assert.equal(local().done,6);assert.equal(local().next,'member');
 assert.equal(board(h).done,0);assert.equal(board(h).next,'ticket');
});

test('an unfinished pledge remains optional and does not masquerade as done after closing',()=>{
 const h=fixture();h.admit();h.jwd.visited=true;h.passNight();
 h.meet('inga-volunteering','accept');
 h.state.minutes=1049.99;h.scope.cityClock(1);
 assert.match(board(h).extra,/verpasst/);
 assert.equal(C.fulfil(h.f),false);assert.equal(board(h).next,'neighbors');
});

// Independent itinerary. Midnight may fall after any completed outdoor step.
// An actual phone interview, form and decision each freeze the city clock.
test('every reachable pair of overnight breaks can still reach the last counter',()=>{
 const steps=[
  ['ticket',h=>h.scope.awardAnmeldung({name:'Anna',housing:'withheld'})],
  ['a38',h=>{h.scope.showForm('a38');h.submit()}],
  ['home',h=>h.jwd.visited=true],
  ['neighbors',h=>{h.meet('schwabingen-weeds','protect');h.jwd.met.add('jwd-swabian')}],
  ['neighbors',h=>{h.meet('heiko-overhang','unsigned');h.meet('theodore-play-path','left');h.jwd.met.add('jwd-parent')}],
  ['neighbors',h=>{h.meet('inga-volunteering','decline');h.jwd.met.add('jwd-watcher')}],
  ['wohnung',h=>h.file('wohnung','dispute')],
  ['ergaenzung',h=>h.file('ergaenzung','WGB-88/W')],
  ['steuer',h=>h.file('steuer','F-64')],
  ['versicherung',h=>h.file('versicherung','F-64')],
  ...['hedge','bin','chairs'].map(type=>['stadtbild',h=>{h.scope.inspectStreet({type,label:type});h.choose('fix')}]),
  ['stadtbild',h=>h.scope.interactBuilding({id:'stadtbild'},h.scope.currentMission())],
  ['aufenthalt',h=>h.file('aufenthalt','Gegenanzeige')],
  ['citizenship',h=>h.file('citizenship','dienst')]
 ];
 let runs=0;
 for(let first=0;first<=3;first++)for(let second=first;second<=9;second++){
  const h=fixture();let i=0;
  for(const stop of [first,second,steps.length]){
   while(i<stop){
    const [key,act]=steps[i++],sheet=board(h);
    assert.equal(sheet.next,key,'breaks '+first+'/'+second+', step '+i);
    assert.equal(sheet.rows.find(row=>!row.done).key,key);
    act(h);
   }
   if(h.state.day<3){
    h.state.minutes=1319.999;h.scope.cityClock(.02);
    h.choose('next');h.choose('continue');
   }
  }
  assert.equal(h.state.forms,7);assert.equal(h.f.housing,'withheld');
  assert.equal(board(h).next,'desk');
  h.choose('take');h.choose('admit');h.flush();
  assert.equal(h.get('end-title').textContent,'Der gute Nachbar');
  assert.equal(board(h).done,board(h).rows.length);runs++;
 }
 assert.equal(runs,34);
});

test('reading the JWD noticeboard opens the same list without ending the day or signing up',()=>{
 const h=fixture();h.admit();h.jwd.visited=true;
 const {state:s,scope:S}=h;
 const before=JSON.stringify(s.campaign),minutes=s.minutes;
 let opened=0;
 S.window.GermanyHUD={openList(){assert.equal(s.modal,false);opened++}};
 S.campaignHome();h.choose('board');
 assert.equal(opened,1);
 assert.equal(JSON.stringify({...s.campaign,revision:undefined}),before);
 assert.equal(s.minutes,minutes);assert.equal(s.day,1);
 assert.equal(h.due(),'close');
});
