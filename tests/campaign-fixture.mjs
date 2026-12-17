// Exercise production handlers with a deterministic DOM, time and indoor
// transition boundary. Browser evidence is tracked separately.
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../campaign.js';
import '../campaign-paper.js';
const source=readFileSync(new URL('../game.js',import.meta.url),'utf8');
const range=(start,end)=>{
 const a=source.indexOf(start),b=source.indexOf(end,a);
 assert.ok(a>=0&&b>a,start);return source.slice(a,b);
};
export function fixture(){
 const campaign=globalThis.GermanyCampaign, timers=[], toasts=[], panels=[],nodes=new Map();
 const create=()=>({dataset:{},children:[],replaceChildren(...items){this.children=items},append(...items){this.children.push(...items)},reportValidity(){return true}});
 const get=id=>{if(!nodes.has(id))nodes.set(id,create());return nodes.get(id)};
 const state={day:1,minutes:360,mission:0,forms:0,stadtbild:0,wanted:0,started:true,lang:'de',campaign:campaign.create()};
 const jwd={met:new Set(),allocated:false,visited:false,tour:null};
 const noop=()=>{};
 const scope=vm.createContext({
  state,jwd,campaign,window:{},directBuergeramt:false,player:{x:0,y:0},
  buildings:[{id:'jwd-home',doorX:0,doorY:0},{id:'hausverwaltung',doorX:400,doorY:0}],
  document:{getElementById:get,createElement:create},localStorage:{setItem:noop},policeVehicles:[],
  paper:{...globalThis.CampaignPaper,show(ref,title,text,options,resolve,desk){panels.push({ref,title,text,options,resolve,desk})}},
  setTimeout:fn=>timers.push(fn),toast:text=>toasts.push(text),uiTone:noop,updateHud:noop,
  clearInput:noop,stopSpeech:noop,stopPoliceChaseLoop:noop,announceCurrentRule:noop,
  getNeighborStandingSpot:()=>null,nextJwdNeighbor:()=>null,inParkingDistrict:()=>false,innerMonologue:noop,
  dist:(x,y,a,b)=>Math.hypot(x-a,y-b),clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),
  anmeldungAwarded:false,renderAnmeldungBadge:noop,anmeldungNeighborhoodMonologue:noop,
  allocateJwdHome(){jwd.allocated=true},addGermanness(n){state.germanness=(state.germanness||0)+n},
  syncPoliceResponse:noop,clearPoliceEncounter:noop,OFFENSE_TIMING:{},normObjects:[],openDialogue:noop,
  leaveIndoorBuilding(done){done?.()},finishJwdTourStop(t){t.phase='resolved'},
  buildingDialogue(b,lines,avatar,done){done?.()}
 });
 vm.runInContext([
  range('const missions=','const rules='),range('const forms=','function resize('),
  range('const formEnglish=','function localize('),range('function showForm(','let anmeldungAwarded='),
  range('function currentMission(','function allocateJwdHome('),range('function getMissionWaypoint(','function recordedMouthOpening('),
  range('function awardAnmeldung(','\nrenderAnmeldungBadge();'),
  range('function inspectStreet(','function loop('),
  range('function fileChanged(','function inspectStreet('),
  range('function contestGrass(','function clearPoliceEncounter('),
  range('function endGame(','function update(dt)'),
  range('function interactBuilding(','function cityInteractionTarget('),
  range('document.getElementById("bureaucracy-form").onsubmit=','function bureaucrat(')
 ].join('\n'),scope);
 const form=get('bureaucracy-form');
 // Classic UI module resolves the shared document lazily.
 scope.paper.conclusion=(result,f)=>{get('end-imprint').textContent=result.action};
 const api={
  scope,state,jwd,f:state.campaign,panels,get,timers,toasts,
  due:()=>campaign.due(state,jwd),
  choose(key){
   const panel=panels.pop();assert.ok(panel,'expected panel for '+key);
   assert.ok(Object.hasOwn(panel.options,key),panel.title+' / '+key);
   panel.resolve(key);return panel;
  },
  submit(valid=true){form.reportValidity=()=>valid;form.onsubmit({currentTarget:form,preventDefault:noop})},
  flush(){while(timers.length)timers.shift()()},
  admit(housing='presented'){
   scope.awardAnmeldung({housing,callDisposition:'corrected',detours:2});
   scope.showForm('a38');api.submit();
  },
  passNight(){scope.campaignHome();api.choose('finish');api.choose('next');api.choose('continue')},
  meet(id,answer){
   const t=jwd.tour={script:{stops:[{id}]},stop:0};
   assert.equal(scope.campaignEncounter(t),true);
   api.choose(answer);if(t.phase==='play')return t;
   assert.equal(t.phase,'resolved');jwd.tour=null;
  },
  file(type,choice){
   assert.equal(api.due(),type);scope.prepareAnnex(type);
   api.choose(choice);if(choice==='dispute'&&type==='steuer')api.choose('sign');
   api.submit();
  }
 };
 return api;
}
