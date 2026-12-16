import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './campaign-fixture.mjs';

function run({kind='neutral',lastMinute=false,removal=false}={}){
 const h=fixture(),{scope:S,state:s,f,choose}=h;
 const help=kind==='help'||kind==='broken',report=kind==='report';
 h.admit(help?'withheld':'presented');
 assert.equal(h.due(),'home');h.jwd.visited=true;
 h.passNight();assert.equal(s.day,2);
 h.meet('schwabingen-weeds',help?'protect':report?'report':'remove');
 h.jwd.met.add('jwd-swabian');
 h.meet('heiko-overhang',help?'unsigned':'measure');
 h.meet('theodore-play-path','left');h.jwd.met.add('jwd-parent');
 h.meet('inga-volunteering',help?'swap':'decline');h.jwd.met.add('jwd-watcher');
 if(kind==='help'){S.campaignHome();choose('fulfil')}
 h.file('wohnung',help?'dispute':'correct');
 h.file('ergaenzung',S.campaign.receipt(f));
 h.file('steuer',help?'dispute':'F-64');
 h.passNight();assert.equal(s.day,3);
 h.file('versicherung',help?'vorläufig':'F-64');
 if(removal){f.authorized++;f.removals.push({name:'Klaus',day:2})}
 for(const type of ['bin','chairs','hedge']){
  const object={type,label:type};S.inspectStreet(object);
  const protect=type==='hedge'&&help;
  choose(protect?'exception':'fix');assert.equal(object.fixed,!protect);assert.ok(object.resolved);
  S.inspectStreet(object);assert.equal(h.panels.length,0);
 }
 assert.equal(s.stadtbild,3);
 S.interactBuilding({id:'stadtbild'},S.currentMission());if(help)choose('ok');
 h.file('aufenthalt',report?'Eigenfehler':'Gegenanzeige');
 if(lastMinute)s.minutes=1319.9999;
 h.file('citizenship','dienst');assert.equal(s.mission,8);assert.equal(s.forms,7);
 assert.ok(f.desk);S.cityClock(30);assert.ok(!s.gameOver);
 choose('take');return h;
}
for(const [kind,action,expected] of [
 ['help','admit','Der gute Nachbar'],['neutral','admit','Vorläufig erfolgreich'],
 ['report','cancel','Der perfekte Deutsche'],['neutral','object','Der Staatsfeind'],
 ['report','leave','Der Mensch'],['broken','admit','Vorläufig erfolgreich'],
 ['report','admit','Vorläufig erfolgreich'],['help','cancel','Vorläufig erfolgreich']
])test('full procedure chain · '+kind+' / '+action+' → '+expected,()=>{
 const h=run({kind,lastMinute:true});const {scope:S,state:s,f}=h;
 const desk=h.choose(action);if(action==='object')h.choose('object');
 desk.resolve('leave');S.takeDesk();h.submit();h.flush();
 assert.equal(f.desk.decision,action);assert.equal(s.day,3);assert.equal(s.gameOver,true);
 assert.equal(h.get('end-title').textContent,expected);
 assert.equal(h.panels.length,0);assert.equal(f.authorized,0);
 if(kind==='help')assert.equal(f.promise,'kept');
 if(kind==='broken')assert.equal(f.promise,'missed');
});
test('removal or named report matters on dismissal, high Germanness alone never suffices',()=>{
 for(const removal of [true,false]){
  const h=run({removal});h.state.germanness=15;
  h.choose('cancel');h.flush();
  assert.equal(h.get('end-title').textContent,removal?'Der perfekte Deutsche':'Vorläufig erfolgreich');
  if(removal)assert.match(h.get('end-copy').textContent,/Klaus/);
 }
});
test('unsubmitted DE-1A expires once at 22:00 and cannot be revived',()=>{
 const h=fixture();h.state.day=3;h.state.minutes=1319.99;
 h.scope.cityClock(.02);h.scope.takeDesk();h.scope.endGame(true);h.flush();
 assert.equal(h.state.day,3);assert.equal(h.f.desk,null);
 assert.equal(h.get('end-title').textContent,'Der ewige Antragsteller');
});
