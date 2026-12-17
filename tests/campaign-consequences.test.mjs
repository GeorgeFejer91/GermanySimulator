import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './campaign-fixture.mjs';

test('A38 is separate from the certificate, neither can repeat or skip an office',()=>{
 const h=fixture(),{scope:S,state:s}=h;
 S.awardAnmeldung({housing:'withheld',callDisposition:'hung-up'});S.awardAnmeldung({housing:'presented'});
 assert.equal(s.germanness,3);assert.equal(h.f.housing,'withheld');assert.equal(h.due(),'a38');
 S.showForm('a38');h.submit(false);assert.equal(s.mission,0);
 h.submit();h.submit();assert.equal(s.forms,1);assert.equal(h.due(),'home');
 h.jwd.visited=true;
 assert.equal(S.currentMission().target,'jwd-home');assert.equal(S.getMissionWaypoint().id,'jwd-home');
 S.interactBuilding({id:'hausverwaltung'},S.currentMission());
 assert.match(h.choose('ok').text,/FEIERABEND/);
 S.showForm('wohnung','correct');h.submit();assert.equal(s.mission,1);
});
test('two housing histories, matching forms and corrected assessment',()=>{
 for(const housing of ['withheld','presented']){
  const h=fixture(),S=h.scope;
  h.admit(housing);h.jwd.visited=true;h.passNight();
  h.jwd.met=new Set([1,2,3]);const ref=housing==='withheld'?'M-38/N':'M-38/A';
  assert.equal(S.currentMission().target,'hausverwaltung');assert.equal(S.getMissionWaypoint().id,'hausverwaltung');
  assert.ok(S.currentMission().text.includes(ref));S.prepareAnnex('wohnung');
  assert.ok(h.choose('wrong').text.includes(ref));assert.ok(!('wrong' in h.panels.at(-1).options));
  h.choose('dispute');h.submit(false);assert.equal(h.f.papers.wohnung,undefined);
  h.submit();h.submit();assert.equal(h.due(),'ergaenzung');
  h.file('ergaenzung',ref);h.file('steuer','dispute');
  assert.equal(h.f.papers.steuer,'F-57/W');assert.equal(h.due(),'close');
  h.passNight();h.file('versicherung','F-57/W');assert.equal(h.due(),'stadtbild');
  assert.equal(h.state.forms,5);
 }
});
test('the record belongs to the active stop, an aborted tour cannot grant credit',()=>{
 const h=fixture(),S=h.scope;
 h.jwd.tour={stop:0,script:{stops:[{id:'schwabingen-weeds'}]}};
 S.campaignEncounter(h.jwd.tour);h.jwd.tour=null;h.choose('protect');
 assert.deepEqual(h.f.choices,{});
 h.meet('schwabingen-weeds','protect');
 assert.equal(S.campaignEncounter({stop:0,script:{stops:[{id:'schwabingen-weeds'}]}}),false);
 const round=h.meet('theodore-play-path','play');
 const reach=i=>{Object.assign(S.player,round.islands[i]);S.playIslands(round)};
 reach(0);assert.equal(round.island,1);S.player.x+=90;S.playIslands(round);assert.equal(round.island,0);
 reach(0);reach(1);reach(2);assert.equal(h.f.choices.hartmut,'played');
 S.finishIslands(round,false);assert.equal(h.f.choices.hartmut,'played');
 assert.equal(S.campaign.helped(h.f),2);assert.equal(h.jwd.met.size,0);
});
test('a single appeal cancels only the linked star and records no second payment',()=>{
 const h=fixture(),{scope:S,state:s,f}=h;s.wanted=2;s.finesPaidCents=3500;
 S.campaign.order(f,1,'Ina',3);assert.ok(S.campaign.linkOffense(f,1,3));
 S.contestGrass(null);h.choose('contest');h.choose('ok');
 assert.equal(s.wanted,1);assert.equal(s.finesPaidCents,3500);assert.match(f.objection,/Ina/);
 assert.equal(S.campaign.settle(f,true),0);
});
test('the closing clock preserves pursuit, tour and receipts, and refuses an early skip',()=>{
 const h=fixture(),{scope:S,state:s}=h;
 h.admit();h.jwd.visited=true;s.wanted=2;S.campaignHome();assert.deepEqual(Object.keys(h.panels[0].options),['stay']);h.choose('stay');
 s.minutes=1319;S.cityClock(1);h.choose('next');h.choose('continue');assert.equal(s.wanted,2);
 h.jwd.tour={stop:2};S.cityClock(640);h.choose('next');h.choose('continue');
 assert.equal(h.jwd.tour.stop,2);assert.equal(s.day,3);assert.equal(h.due(),'neighbors');assert.equal(s.forms,1);
});
