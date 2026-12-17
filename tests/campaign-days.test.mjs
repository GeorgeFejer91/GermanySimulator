import test from 'node:test';
import assert from 'node:assert/strict';
import '../campaign.js';
const C=globalThis.GermanyCampaign;
const start=()=>[{campaign:C.create(),day:1,minutes:360,mission:0}, {allocated:false,visited:false,met:new Set()}];

test('tasks gate the eight procedures and retain yesterday’s first unfinished step',()=>{
 const [s,h]=start(),due=()=>C.due(s,h);
 assert.equal(due(),'ticket');
 h.allocated=true;
 assert.equal(due(),'a38');
 s.day++;assert.equal(C.list(s,h).find(x=>x.key==='a38').status,'Übertragen');
 s.mission++;assert.equal(due(),'home');
 h.visited=true;assert.equal(due(),'neighbors');
 h.met=new Set(['parent','watcher','swabian']);assert.equal(due(),'wohnung');
 s.mission=4;assert.equal(due(),'close');
 s.day=3;
 for(const key of ['versicherung','stadtbild','aufenthalt','citizenship','desk']){
   assert.equal(due(),key);s.mission++;
 }
});
test('a completed first day ends at home, neighbors unlock tomorrow',()=>{
 const [s,h]=start();
 s.mission=1;h.allocated=h.visited=true;
 assert.equal(C.due(s,h),'close');
 assert.equal(C.list(s,h).find(x=>x.key==='neighbors').status,'Gesperrt');
 s.day++;assert.equal(C.due(s,h),'neighbors');
});
test('three identical length days, one warning, no fourth day, desk reservation',()=>{
 const [s]=start();
 for(let d=1;d<=3;d++){
   s.day=d;s.minutes=360;
   assert.equal(C.tick(s,600),'notice');assert.equal(C.tick(s,1),null);
   assert.equal(C.tick(s,39),d===3?'expired':'evening');assert.equal(s.minutes,1320);
 }
 s.mission=8;assert.equal(C.tick(s,6),null);
 assert.equal(C.time(360),'06:00');
});
test('the actual filing decision selects exactly one ending',()=>{
 const [s]=start(),f=s.campaign;
 assert.equal(C.ending(f,'deadline').title,'Der ewige Antragsteller');
 assert.equal(C.ending(f,'cancel').title,'Vorläufig erfolgreich');
 f.authorized=4;assert.equal(C.ending(f,'cancel').title,'Vorläufig erfolgreich');
 f.removals.push({name:'Max'});assert.equal(C.ending(f,'cancel').title,'Der perfekte Deutsche');
 f.choices.swabian='protect';f.choices.hartmut='played';
 assert.equal(C.ending(f,'admit').title,'Der gute Nachbar');
 f.promise='missed';assert.equal(C.ending(f,'admit').title,'Vorläufig erfolgreich');
 assert.equal(C.ending(f,'object'),null);f.housing='presented';
 assert.equal(C.ending(f,'object').title,'Der Staatsfeind');
 assert.equal(C.ending(f,'leave').title,'Der Mensch');
});
test('signed instruction only excuses the matching offense once',()=>{
 const [s]=start(),f=s.campaign;
 assert.equal(C.linkOffense(f,1,1),false);
 C.order(f,1,'Marta',5);f.elapsed=12.01;
 assert.equal(C.linkOffense(f,1,5),false);
 C.order(f,1,'Marta',5);assert.equal(C.linkOffense(f,2,5),false);
 assert.equal(C.linkOffense(f,1,8),false);
 assert.equal(C.linkOffense(f,1,5),true);
 assert.equal(C.settle(f,true),1);assert.equal(C.settle(f,true),0);
 assert.ok(f.objection);
});
test('a promise expires once at sundown and honoring a swap counts one neighbor',()=>{
 const [s]=start(),f=s.campaign;s.day=2;s.minutes=1049;
 C.choose(f,'watcher','swap',s.minutes);C.tick(s,1);
 assert.equal(f.promise,'missed');assert.equal(C.fulfil(f),false);
 const g=C.create();C.choose(g,'watcher','swap',600);
 assert.equal(C.fulfil(g),true);assert.equal(C.fulfil(g),false);
 assert.equal(C.helped(g),1);
});

test('a form cannot grant a future office or stand in for admission',()=>{
 const [s,h]=start();
 const active={mission:0,type:'a38'};
 assert.equal(C.commitForm(s,h,active),false);
 h.allocated=true;assert.equal(C.commitForm(s,h,active),true);
 s.mission=1;h.visited=true;
 const flat={type:'wohnung',annex:'dispute',mission:1};
 assert.equal(C.commitForm(s,h,flat),false);
 s.day=2;assert.equal(C.commitForm(s,h,flat),false);
 h.met=new Set([1,2,3]);assert.equal(C.commitForm(s,h,flat),true);
 assert.equal(s.campaign.papers.wohnung,'dispute');
});
test('carrier cannot reuse a yesterday order within twelve seconds of dawn',()=>{
 const [s]=start(),f=s.campaign;
 C.order(f,1,'Eva',2);
 assert.equal(C.linkOffense(f,2,2),false);
});
test('reports, measurements and physical changes cannot grant duplicate acts of help',()=>{
 const f=C.create();
 C.choose(f,'parent','measure',390);C.choose(f,'parent','unsigned',400);
 f.inspections.hedge='exception';assert.equal(C.helped(f),0);
 C.choose(f,'swabian','report',400);C.choose(f,'swabian','report',402);
 assert.equal(C.reports(f).length,1);assert.equal(C.helped(f),0);
 assert.equal(C.desk(f).applicant,'swabian');
});

test('city time stops at every UI, office and transition boundary',async()=>{
 const {readFileSync}=await import('node:fs'),{runInNewContext}=await import('node:vm');
 const source=readFileSync(new URL('../game.js',import.meta.url),'utf8');
 const start=source.indexOf('function updateCitySimulation(dt){'),end=source.indexOf(' let sx=(keys.ArrowRight',start);
 assert.ok(start>0&&end>start);
 const clock=source.slice(start,end)+'}\nupdateCitySimulation(2);';
 const state={started:true,campaign:C.create(),day:1,minutes:360,mission:0},jwd={};
 const window={GermanyHUD:{},Germany3D:{levelTransition:{}},BuergeramtLevel:{}};
 const h={state,window,jwd,document:{},npcs:[],updateJwdPerformance(){},updateTrainAnnouncement(){},cityClock:dt=>C.tick(state,dt)};
 for(const [object,key] of [[state,'modal'],[window.GermanyHUD,'paused'],[window.Germany3D.levelTransition,'active'],[window.BuergeramtLevel,'active'],[h.document,'hidden'],[state,'dialogue'],[state.campaign,'desk'],[jwd,'punishment']]){
  object[key]=true;runInNewContext(clock,h);object[key]=false;
  assert.equal(state.minutes,360,key);
 }
 runInNewContext(clock,h);assert.equal(state.minutes,363);
});
