(function(){
"use strict";
const parkingSurvey=window.ParkingSurvey;
const parkingStationCopy={
 A0:{de:"Ihre freiwillige Mitarbeit ist ab sofort Pflicht. Weiter zum Eichaltar E31.",en:"Your voluntary service is now compulsory. Proceed to calibration altar E31."},
 E31:{de:"Null ist ganz links. Messen Sie vom Gehweg aus. Melden Sie fünf verschiedene Autos mit mehr als 30 Zentimetern Abstand zum Bordstein.",en:"Zero is on the far left. Measure from the sidewalk. Report five different cars parked more than 30 centimetres from the curb."},
 C5:{de:"Vollständig. Aus Datenschutzgründen steht Ihr Name erst auf Seite zwei. Den Ausweis gibt’s bei Gisela.",en:"Complete. For privacy reasons your name only appears on page two. Collect your card from Gisela."},
 recusal:{de:"Der Vorsitzende erklärt sich für befangen. Sein Stellvertreter übernimmt. Der fährt den Wagen dienstags. Ausweis bei Gisela.",en:"The chairman has recused himself. His deputy takes over. He drives the car on Tuesdays. Collect your card from Gisela."}
};
let parkingProgress=parkingSurvey.progressFromSave(),parkingMeasurement=null;
try{
 parkingProgress=parkingSurvey.progressFromSave(JSON.parse(localStorage.getItem(parkingSurvey.saveKey)??localStorage.getItem(parkingSurvey.legacySaveKey)));
}catch{}
function recordParkingAction(type,id){
 const next=parkingSurvey.applyAction(parkingProgress,{type,id});
 if(next===parkingProgress)return false;
 parkingProgress=next;
 try{localStorage.setItem(parkingSurvey.saveKey,JSON.stringify(next))}catch{}
 updateHud();
 return true;
}
function inParkingDistrict(){return inRect(player.x,player.y,parkingSurvey.bounds)}
function parkingCopy(de,en){return state.lang==="en"?en:de}
function parkingInteractionTarget(){
 if(!inParkingDistrict()||jwd.tour||jwd.punishment)return null;
 const people=parkingSurvey.residents.filter(n=>dist(player.x,player.y,n.x,n.y)<58);
 const desks=parkingSurvey.stations.filter(n=>dist(player.x,player.y,n.x,n.y)<76);
 const near=[...people,...desks].sort((a,b)=>dist(player.x,player.y,a.x,a.y)-dist(player.x,player.y,b.x,b.y))[0];
 const car=parkingSurvey.targetAt(player);
 return near?{kind:near.surveyRole?"parking-resident":"parking-station",object:near}:car?{kind:"parking-car",object:car}:null;
}
function parkingProgressText(){
 const measured=parkingProgress.measured.length,reports=parkingProgress.reports.length;
 return parkingCopy(
  `Gezählt ${measured}/${parkingSurvey.cars.length} · Meldungen ${Math.min(reports,parkingSurvey.requiredReports)}/${parkingSurvey.requiredReports}`,
  `Counted ${measured}/${parkingSurvey.cars.length} · Reports ${Math.min(reports,parkingSurvey.requiredReports)}/${parkingSurvey.requiredReports}`
 );
}
function parkingMission(){
 const step=parkingSurvey.phase(parkingProgress),dest={
  arrival:parkingCopy("Sprich mit Dietmar am Vereinsheim.","Speak to Dietmar at the clubhouse."),
  A0:parkingCopy("Beantrage die Antragsberechtigung an A0.","Apply for permission to apply at A0."),
  E31:parkingCopy("Eiche den Zollstock an E31.","Calibrate the ruler at E31."),
  patrol:parkingCopy("Miss die Autos vom Gehweg aus. Melde Abstände über 30 cm.","Measure the cars from the sidewalk. Report gaps over 30 cm."),
  C5:parkingCopy("Lass die Meldungen an C5 prüfen.","Have the reports reviewed at C5."),
  return:parkingCopy("Hol den Mitgliedsausweis bei Gisela ab.","Collect your membership card from Gisela."),
  member:parkingCopy("Mitglied auf Lebenszeit. Austritt nur persönlich.","Member for life. Resign in person only.")
 };
 return {title:parkingCopy("KLEIN-KORINTHEN · PARKERHEBUNG","KLEIN-KORINTHEN · PARKING SURVEY"),objective:dest[step],text:dest[step]+" "+parkingProgressText(),target:"parking-survey"};
}
function parkingWaypoint(){
 const step=parkingSurvey.phase(parkingProgress);
 if(step==="member")return null;
 if(step==="arrival")return parkingSurvey.residents[0];
 if(step==="return")return parkingSurvey.residents[1];
 if(step==="patrol"){
  const car=parkingSurvey.nextCar(parkingProgress,player);
  return car?{id:car.id,...car.measure}:null;
 }
 return parkingSurvey.stations.find(desk=>desk.id===step);
}
function chairmanReported(){return parkingProgress.reports.includes("kk-10")}
function talkParkingResident(resident){
 const step=parkingSurvey.phase(parkingProgress);
 const say=(berlin,de,en,done)=>openDialogue(resident.name,[state.region==="berlin"?berlin:de],"§",done,resident.id,[en],false,false,resident);
 if(resident.surveyRole==="dietmar"&&step==="arrival"){
  const join=()=>recordParkingAction("join");
  if(jwd.met.has("jwd-parent")){
   say("Sie kennen Heiko? Dann kennen Sie seinen kleinen Zettel. Wir sind die Rückseite. Fünf Meldungen, bitte. First stop, A0.",
    "Sie kennen Heiko? Dann kennen Sie seinen kleinen Zettel. Wir sind die Rückseite. Fünf Meldungen, bitte. Zuerst zu A0.",
    "You know Heiko? Then you’ve seen his little note. We’re on the back. Five reports, please. First stop, A0.",join);
  }else if(jwd.met.has("jwd-swabian")){
   say("Frau Schwabingen hat Sie recommended. Sie hätten beim Kehren schon mal aus dem Fenster geguckt. Fünf Meldungen. Erst zu A0.",
    "Frau Schwabingen hat Sie empfohlen. Sie hätten beim Kehren schon mal aus dem Fenster geschaut. Fünf Meldungen. Erst zu A0.",
    "Mrs Schwabingen recommended you. She says you once watched someone sweep from your window. Five reports. Start at A0.",join);
  }else{
   say("Meet the neighbors? Zum Kennenlernen reicht ein Guten Tag. Für die Aufnahme brauchen Sie fünf Meldungen. Erst mal zu A0.",
    "Nachbarn kennenlernen? Dazu reicht ein Guten Tag. Für die Aufnahme brauchen Sie fünf Meldungen. Erst mal zu A0.",
    "Meeting the neighbors? A hello will do. To join, you need five reports. Start at A0.",join);
  }
  return;
 }
 if(resident.surveyRole==="gisela"&&step==="return"){
  say("Ihr Ausweis. Ab jetzt sind wir per du. Beschwerden bitte weiterhin in der Sie-Form. Club policy.",
   "Ihr Ausweis. Ab jetzt sind wir per du. Beschwerden bitte weiterhin in der Sie-Form. Vereinssatzung.",
   "Your card. We’re on first-name terms now. Complaints must still use formal address. Club policy.",()=>{
    if(recordParkingAction("graduate"))addGermanness(1,parkingCopy("MITGLIEDSAUSWEIS","MEMBERSHIP CARD"));
   });
  return;
 }
 if(resident.surveyRole==="ronny"){
  say("Ick steh hier seit dreiundneunzig. Der Bordstein kam achtundneunzig. Who hat hier wen zujeparkt?",
   "Ich stehe hier seit dreiundneunzig. Der Bordstein kam achtundneunzig. Wer hat hier wen zugeparkt?",
   "I’ve been here since ’93. The curb arrived in ’98. Who blocked whom in?");
 }else if(resident.surveyRole==="ute"){
  if(chairmanReported()){
   say("Seit Ihrer Meldung will er die Lücke als bike lane ausweisen lassen. Beide Richtungen.",
    "Seit Ihrer Meldung will er die Lücke als Radweg ausweisen lassen. Beide Richtungen.",
    "Since your report he’s applied to have the gap designated a bike lane. Two-way.");
  }else{
   say("Der schwarze Wagen, BAR VK 1, gehört dem Vorsitzenden. Der hat eine special permission. Vom Vorsitzenden.",
    "Der schwarze Wagen, BAR VK 1, gehört dem Vorsitzenden. Der hat eine Sondergenehmigung. Vom Vorsitzenden.",
    "The black SUV, BAR VK 1, belongs to the chairman. He has special permission. From the chairman.");
  }
 }else if(step==="member"){
  say("Die nächste Mitgliederversammlung ist cancelled. Die Anwesenheitsliste liegt trotzdem aus.",
   "Die nächste Mitgliederversammlung fällt aus. Die Anwesenheitsliste liegt trotzdem aus.",
   "The next club meeting is canceled. The attendance sheet is still out.");
 }else{
  toast(parkingMission().text);
 }
}
function useParkingStation(station){
 const step=parkingSurvey.phase(parkingProgress),copy=parkingStationCopy[station.id==="C5"&&chairmanReported()?"recusal":station.id];
 if(step===station.id){
  openDialogue(station.label,[copy.de],"§",()=>recordParkingAction("stamp",station.id),"narrator",[copy.en]);
 }else{
  toast(parkingProgress.permits.includes(station.id)?parkingCopy("STEMPEL BEREITS ERTEILT","STAMP ALREADY ISSUED"):parkingMission().text);
 }
}
function parkingCarLabel(car){
 if(parkingMeasurement?.car===car)return parkingCopy("MESSEN · STILLHALTEN","MEASURING · HOLD STILL");
 if(!parkingProgress.permits.includes("E31"))return parkingMission().objective;
 if(!parkingProgress.measured.includes(car.id))return parkingCopy("MESSEN","MEASURE")+" · "+car.plate;
 const reading=car.plate+" · "+car.gapCm+" cm";
 if(parkingProgress.reports.includes(car.id))return reading+parkingCopy(" · GEMELDET"," · REPORTED");
 if(car.gapCm===parkingSurvey.limit)return reading+parkingCopy(" · LEIDER KORREKT"," · REGRETTABLY LEGAL");
 return reading+(car.gapCm>parkingSurvey.limit?parkingCopy(" · MELDEN"," · REPORT"):parkingCopy(" · VEREINSKONFORM"," · WITHIN CLUB LIMIT"));
}
function useParkingCar(car){
 if(parkingMeasurement)return;
 if(!parkingProgress.permits.includes("E31")){
  toast(parkingMission().text);
 }else if(!parkingProgress.measured.includes(car.id)){
  parkingMeasurement={car,seconds:0};
 }else{
  recordParkingAction("report",car.id);
  toast(parkingCarLabel(car)+" · "+parkingProgressText());
 }
}
function updateParkingMeasurement(dt,moving){
 if(!parkingMeasurement)return;
 const attempt=parkingMeasurement;
 if(moving||state.dialogue||parkingSurvey.targetAt(player)!==attempt.car){
  parkingMeasurement=null;
  return;
 }
 attempt.seconds+=dt;
 if(attempt.seconds<parkingSurvey.measureSeconds)return;
 parkingMeasurement=null;
 recordParkingAction("measure",attempt.car.id);
 toast(parkingCarLabel(attempt.car)+" · "+parkingProgressText());
}
addEventListener("blur",()=>{parkingMeasurement=null});
document.addEventListener("visibilitychange",()=>{if(document.hidden)parkingMeasurement=null});

const canvas=document.getElementById("game"),ctx=canvas.getContext("2d"),keys=Object.create(null),CITY={w:9840,h:4240+parkingSurvey.southExtension},RAIL_GUTTER=560,WORLD={w:CITY.w+RAIL_GUTTER*2,h:CITY.h+RAIL_GUTTER*2};
const offsetWorldPoint=item=>({...item,x:item.x+RAIL_GUTTER,y:item.y+RAIL_GUTTER});
const player={id:"player-default",fullName:"Hans-Peter Mustermann",voiceId:"spieler-hans-peter-mustermann",x:1800+RAIL_GUTTER,y:1760+RAIL_GUTTER,r:16,energy:100,facing:0,vx:0,vy:0};
let streetMotionObserver=null;
function streetMotionFailure(actor,error){try{streetMotionObserver?.failed(actor,String(error?.message||error))}catch(failure){console.warn('Street simulation observer failed',failure)}}
function notifyStreetAccepted(actor,x,y){if(!streetMotionObserver)return;try{if(streetMotionObserver.accepts(actor))streetMotionObserver.accepted(actor,x,y,actor.x,actor.y)}catch(error){streetMotionFailure(actor,error)}}
function holdStreetMovement(actor,dx,dy){if(!streetMotionObserver?.requestMove)return false;try{return streetMotionObserver.accepts(actor)&&streetMotionObserver.requestMove(actor,dx,dy)===true}catch(error){streetMotionFailure(actor,error);return false}}
function notifyStreetDiscontinuity(actor,reason){if(typeof npcs!=='undefined'&&npcs.includes(actor)){actor.blockedTimer=0;actor.progressWindow=null}if(!streetMotionObserver)return;try{if(streetMotionObserver.accepts(actor))streetMotionObserver.discontinuity(actor,reason)}catch(error){streetMotionFailure(actor,error)}}
function finishStreetSimulationTick(dt){
 if(!streetMotionObserver)return;
 const speechPaused=document.hidden||!state.started||state.gameOver||!!window.GermanyHUD?.paused||!!window.Germany3D?.levelTransition?.active;
 const tick=actor=>{const performing=state.modal&&(actor===state.quizNpc||actor===state.characterSpeaker),paused=speechPaused||state.modal&&!performing;try{if(streetMotionObserver.accepts(actor))streetMotionObserver.tick(actor,dt,paused,speechPaused)}catch(error){streetMotionFailure(actor,error)}};
 tick(player);for(const actor of npcs)tick(actor);for(const actor of police)tick(actor);
}
const speechCatalog=window.GermanySimulatorAudioText;
function speechClip(id){const clip=speechCatalog.clips[id];if(!clip)throw new Error(`Unknown speech clip: ${id}`);return clip}
const GERMANNESS_MAX=15,LAW_POWER_THRESHOLD=9;
const WURST_TYPES=Object.freeze({
 nuernberger:{label:"NÜRNBERGER ROSTBRATWURST",short:"NÜRNBERGER",color:"#b9845f",pieces:3,image:"./assets/wurst/nuernberger.webp",photo:"SCHLURCHER · CC BY 4.0",history:"Nuremberg's city council recorded quality rules for its bratwurst around 1313. Since 2003, the genuine Nürnberger Rostbratwurst has held EU protected geographical status and must be produced within the city."},
 frankfurter:{label:"FRANKFURTER WÜRSTCHEN",short:"FRANKFURTER",color:"#9d5a49",pieces:2,image:"./assets/wurst/frankfurter.webp",photo:"JESSICA SPENGLER · CC BY 2.0",history:"Frankfurt's smoked pork sausages were firmly tied to the city by the 19th century. In Germany, the name has been protected as a geographical designation since about 1860 and restricted since 1929 to sausages from the Frankfurt area."},
 thueringer:{label:"THÜRINGER ROSTBRATWURST",short:"THÜRINGER",color:"#a97550",pieces:1,image:"./assets/wurst/thueringer.webp",photo:"DR. BERND GROSS · CC BY-SA 4.0",history:"An Arnstadt convent account from 1404 contains the oldest known written reference to the Thuringian bratwurst. More than six centuries later, Thüringer Rostbratwurst remains an EU-protected regional speciality."},
 weisswurst:{label:"MÜNCHNER WEISSWURST",short:"WEISSWURST",color:"#d8c7aa",pieces:2,image:"./assets/wurst/weisswurst.webp",photo:"BURKHARD MÜCKE · CC BY-SA 4.0",history:"Munich tradition says Sepp Moser created Weißwurst on 22 February 1857 at Zum Ewigen Licht after running short of the usual casings. City historians note that it was probably a local variation on older sausages served with Maibock, so the famous accident story remains a legend."},
 bockwurst:{label:"BOCKWURST",short:"BOCKWURST",color:"#a34e3f",pieces:1,image:"./assets/wurst/bockwurst.webp",photo:"RAIMOND SPEKKING · CC BY-SA 4.0",history:"The word Bockwurst appeared in the 19th century for sausage served during the Bockbier season. Berlin tradition credits an 1889 pairing of Benjamin Löwenthal's fine sausage with Tempelhofer Bock beer, after which it became a classic city snack."},
 knackwurst:{label:"KNACKWURST",short:"KNACKWURST",color:"#8b493b",pieces:2,image:"./assets/wurst/knackwurst.webp",photo:"GEOTRINITY · CC BY-SA 3.0",history:"The name Knackwurst appeared in German in the 16th century and refers to the casing's audible crack when bitten. It is not one fixed recipe: German Knackwurst includes both smoked scalded sausages and firm raw-sausage varieties."},
 mettwurst:{label:"METTWURST",short:"METTWURST",color:"#93463c",pieces:1,image:"./assets/wurst/mettwurst.webp",photo:"NEMRACC · CC BY-SA 4.0",history:"Mettwurst belongs to the northern German raw-sausage tradition; its name comes from Low German Mett or Metworst for minced meat. Curing, smoking and regional recipes produced everything from firm Holsteiner sausages to soft, spreadable Braunschweiger forms."},
 teewurst:{label:"TEEWURST",short:"TEEWURST",color:"#b2614b",pieces:1,image:"./assets/wurst/teewurst.webp",photo:"ALICE WIEGAND · CC BY-SA 3.0",history:"The roots of Teewurst are generally traced to Rügenwalde in Pomerania, where sources date its production to 1874. It contains no tea; the name is linked to the custom of serving the soft smoked spread at afternoon tea."},
 currywurstBadge:{label:"BERLINER CURRYWURST",short:"CURRYWURST",color:"#bd563f",pieces:4,image:"./assets/wurst/currywurst.webp",photo:"RICHARD & BRITTA MISCHAU · CC BY-SA 4.0",history:"On 4 September 1949, Berlin snack-bar owner Herta Heuwer began serving sausage with a tomato-curry sauce she later called Chillup. Other regions tell competing origin stories, but Berlin commemorates her former Charlottenburg stand as the birthplace of the dish."}
});
const WURST_IDS=Object.keys(WURST_TYPES);
const state={neighborLevel:false,started:false,modal:false,dialogue:false,wanted:0,offence:"AKTENLAGE: UNAUFFÄLLIG",wantedCooldown:0,policeContactCooldown:0,policeAccountCents:10000,finesPaidCents:0,runTimer:0,runWarned:false,roadTimer:0,roadWarned:false,jayCooldown:0,grassTimer:0,grassWarned:false,gardenCooldown:0,evasionTimer:0,pettyAuditTimer:16,mission:0,forms:0,pfand:0,germanness:0,wurstBadges:new Set(),lawUnlocked:false,lawCooldown:0,ampelClock:0,ampelWait:0,ampelWaitLight:null,crossingRun:null,wasOnRoad:false,crossRewardAt:-9,quizTimer:6,quizApproach:null,quizApproachQuestion:null,quizBag:[],quizCharacter:null,day:1,minutes:480,stadtbild:0,citizen:false,gameOver:false,lowEnergyRemarked:false,rule:0,ruleTimer:0,lang:"de",voiceOn:true,subtitlesOn:false,region:"berlin",regionCooldown:0};
const campaign=window.GermanyCampaign, paper=window.CampaignPaper;
const chapter=document.documentElement.dataset.directLevel||new URLSearchParams(location.search).get("geheim");
// The root game ignores unrelated query values. Named office previews
// still own their own starting form and do not inherit campaign history.
const fullGame=document.documentElement.dataset.directLevel?
 ['city','neighbors'].includes(chapter):!['buergeramt','jobcenter'].includes(chapter);
if(campaign&&fullGame){
 state.campaign=campaign.create();state.minutes=360;
}
const HUD_REFRESH_SECONDS=.1;
let police=[],policeVehicles=[],policeHelicopters=[],particles=[],width=innerWidth,height=innerHeight,dpr=1,last=performance.now(),nextFrameAt=last,frameInterval=250,hudRefreshTimer=0;
const horizontalRoads=[{x:RAIL_GUTTER,y:820+RAIL_GUTTER,w:CITY.w,h:260},{x:RAIL_GUTTER,y:2000+RAIL_GUTTER,w:CITY.w,h:240},{x:RAIL_GUTTER,y:3000+RAIL_GUTTER,w:CITY.w,h:220}];
const verticalRoads=[{x:1050+RAIL_GUTTER,y:RAIL_GUTTER,w:260,h:CITY.h},{x:2400+RAIL_GUTTER,y:RAIL_GUTTER,w:220,h:CITY.h},{x:4400+RAIL_GUTTER,y:RAIL_GUTTER,w:180,h:CITY.h},{x:5850+RAIL_GUTTER,y:RAIL_GUTTER,w:220,h:CITY.h},{x:7350+RAIL_GUTTER,y:RAIL_GUTTER,w:220,h:CITY.h},{x:9000+RAIL_GUTTER,y:RAIL_GUTTER,w:180,h:CITY.h}];
const roads=[...horizontalRoads,...verticalRoads];
const VEHICLE_ENTRY_BUFFER=2400,vehicleApproaches=Object.freeze(horizontalRoads.flatMap((road,roadIndex)=>[{x:-VEHICLE_ENTRY_BUFFER,y:road.y,w:road.x+VEHICLE_ENTRY_BUFFER,h:road.h,roadIndex,side:"west"},{x:road.x+road.w,y:road.y,w:WORLD.w+VEHICLE_ENTRY_BUFFER-road.x-road.w,h:road.h,roadIndex,side:"east"}]));
const SIDEWALK_WIDTH=72,WALKWAY_WIDTH=84,NPC_BLOCK_DISTANCE=38,NPC_COMPLAINT_DISTANCE=82,SPRITE_AUDIO_RADIUS=176,SPRITE_AUDIO_RELEASE_RADIUS=224,QUIZ_FOLLOW_MAX_SECONDS=8,QUIZ_FOLLOW_BREAK_DISTANCE=650;
const OFFENSE_TIMING=Object.freeze({warn:.3,sprint:5,road:2.6,grass:2.6,stationGrass:2,roadCooldown:5.4,grassCooldown:6.5,stationGrassCooldown:5.5,evasion:3.8,auditMin:18,auditRange:12,policeContactCooldown:5.8});
const POLICE_RESPONSE_CARS=[0,0,1,2,3,4],POLICE_RESPONSE_HELICOPTERS=[0,0,0,0,1,2];
const crossings=[];
for(const h of horizontalRoads)for(const v of verticalRoads){
 crossings.push({x:v.x,y:h.y-80,w:v.w,h:80});
 crossings.push({x:v.x-90,y:h.y,w:90,h:h.h});
}
crossings.push(...[{x:3590,y:2985,w:120,h:270},{x:6550,y:2985,w:120,h:270},{x:8200,y:2985,w:120,h:270}].map(offsetWorldPoint));
const trafficLights=[];
function addTrafficLight(crossingId,x,y,waitX,waitY,turn,phaseOffset,sign=false){trafficLights.push({id:trafficLights.length,crossingId,x,y,waitX,waitY,turn,phaseOffset,sign,green:false,rewardCycle:-1,waitedCycle:-9,waitTime:0})}
for(let crossingId=0;crossingId<crossings.length;crossingId++){
 const c=crossings[crossingId],phaseOffset=(crossingId%6)*1.15;
 if(c.w>c.h){const y=c.y+c.h/2;addTrafficLight(crossingId,c.x+c.w+24,y,c.x-24,y,3,phaseOffset,true);addTrafficLight(crossingId,c.x-24,y,c.x+c.w+24,y,1,phaseOffset)}
 else{const x=c.x+c.w/2;addTrafficLight(crossingId,x,c.y+c.h+24,x,c.y-24,2,phaseOffset,true);addTrafficLight(crossingId,x,c.y-24,x,c.y+c.h+24,0,phaseOffset)}
}
const crossingSigns=[];
const schreber=offsetWorldPoint({x:90,y:1210,w:560,h:570});
const policeGarden=offsetWorldPoint({x:2850,y:3250,w:1500,h:650});
const BORDER_Y=1120+RAIL_GUTTER;
const BORDER_BAND=72;
const VEHICLE_RENDER_SCALE=1.4;
const TRAFFIC_MIN_X=-VEHICLE_ENTRY_BUFFER+200,TRAFFIC_MAX_X=WORLD.w+VEHICLE_ENTRY_BUFFER-200,TRAFFIC_LANE_LENGTH=TRAFFIC_MAX_X-TRAFFIC_MIN_X,TRAFFIC_CAR_RADIUS=42,TRAFFIC_STOP_GAP=36,TRAFFIC_BRAKE_DISTANCE=190;
const wirtschaftswunderSite=Object.freeze({...offsetWorldPoint({x:820,y:1500}),radius:155,collisionRadius:142,siteW:350,siteH:430,roadIndex:1,entryX:1180+RAIL_GUTTER});
let wirtschaftswunderImpact=0;
const trafficCars=[],trafficPalettes={beetle:["#e2a820","#b42b23","#205a50","#f0deb2","#25334a"],trabant:["#f3db9d","#83c5ab","#e29967","#dad5bd","#79aed0"]};
for(let roadIndex=0;roadIndex<horizontalRoads.length;roadIndex++)for(const dir of [-1,1]){
 const road=horizontalRoads[roadIndex],laneY=road.y+road.h*(dir>0?.75:.25),kind=laneY>BORDER_Y?"beetle":"trabant",count=4;
 for(let i=0;i<count;i++){const color=trafficPalettes[kind][(i+roadIndex*2+(dir>0?1:0))%trafficPalettes[kind].length],offset=(i+(dir>0?.18:.62)+Math.random()*.34)/count;trafficCars.push({id:`verkehr-${roadIndex}-${dir}-${i}`,lane:`${roadIndex}:${dir}`,roadIndex,kind,color,x:RAIL_GUTTER+150+offset*(CITY.w-300),y:laneY,laneY,dir,angle:dir>0?0:Math.PI,cruiseSpeed:105+Math.random()*55,speed:80+Math.random()*32,acceleration:54+Math.random()*28,blockedByPlayer:false,queued:false,hold:0,honkCooldown:0,honkFlash:0,vortexPhase:"road",vortexT:0,vortexSink:0,vortexCrush:0,vortexImpact:0})}
}
const borderGates=verticalRoads.map(r=>({x:r.x-55,w:r.w+110}));
const borderSegments=[];
for(let cursor=0,i=0;i<=borderGates.length;i++){
 const gate=borderGates[i],end=gate?gate.x:WORLD.w;
 if(end-cursor>24)borderSegments.push({x:cursor,w:end-cursor});
 if(gate)cursor=gate.x+gate.w;
}
function wrapRailProgress(value,length){return((value%length)+length)%length}
function pointOnRailLoop(loop,progress){
 const s=wrapRailProgress(progress,loop.length),arc=loop.radius*Math.PI/2,w=loop.straightW,h=loop.straightH,r=loop.radius,x0=loop.minX,y0=loop.minY,x1=loop.maxX,y1=loop.maxY,cx0=x0+r,cx1=x1-r,cy0=y0+r,cy1=y1-r;
 let d=s,a;
 if(d<w)return{x:cx0+d,y:y0,angle:0,progress:s};d-=w;
 if(d<arc){a=-Math.PI/2+d/r;return{x:cx1+Math.cos(a)*r,y:cy0+Math.sin(a)*r,angle:a+Math.PI/2,progress:s}}d-=arc;
 if(d<h)return{x:x1,y:cy0+d,angle:Math.PI/2,progress:s};d-=h;
 if(d<arc){a=d/r;return{x:cx1+Math.cos(a)*r,y:cy1+Math.sin(a)*r,angle:a+Math.PI/2,progress:s}}d-=arc;
 if(d<w)return{x:cx1-d,y:y1,angle:Math.PI,progress:s};d-=w;
 if(d<arc){a=Math.PI/2+d/r;return{x:cx0+Math.cos(a)*r,y:cy1+Math.sin(a)*r,angle:a+Math.PI/2,progress:s}}d-=arc;
 if(d<h)return{x:x0,y:cy1-d,angle:-Math.PI/2,progress:s};d-=h;
 a=Math.PI+d/r;return{x:cx0+Math.cos(a)*r,y:cy0+Math.sin(a)*r,angle:a+Math.PI/2,progress:s}
}
function makeRailLoop(id,inset,radius,dir){
 const loop={id,minX:inset,minY:inset,maxX:WORLD.w-inset,maxY:WORLD.h-inset,radius,dir};
 loop.straightW=loop.maxX-loop.minX-radius*2;loop.straightH=loop.maxY-loop.minY-radius*2;loop.length=2*(loop.straightW+loop.straightH)+2*Math.PI*radius;
 const count=Math.ceil(loop.length/55);loop.samples=Array.from({length:count},(_,i)=>pointOnRailLoop(loop,loop.length*i/count));return loop
}
const railLoops=[makeRailLoop("aussenring",72,720,1),makeRailLoop("innenring",232,560,-1)],railTracks=railLoops;
const STATION_RISE=.3;
const stations=Object.freeze([
 ...verticalRoads.flatMap((road,i)=>["nord","sued"].map(side=>{
  const center=road.x+road.w/2,w=i===0||i===verticalRoads.length-1?1200:700,north=side==="nord",name=i===0?"WEST":i===verticalRoads.length-1?"OST":String(i+1).padStart(2,"0");
  return{id:side+name.toLowerCase(),name:!north&&i===0?"JWD":(north?"NORD":"SÜD")+(w===1200?"":" ")+name,side:north?"north":"south",x:center-w/2,y:north?310:RAIL_GUTTER+CITY.h+105,w,h:145,accessX:center-w/2,accessY:north?455:RAIL_GUTTER+CITY.h,accessW:w,accessH:105};
 })),
 ...horizontalRoads.flatMap((road,i)=>["west","east"].map(side=>{
  const center=road.y+road.h/2,west=side==="west";
  return{id:side+"-"+(i+1),name:(west?"WEST":"OST")+" "+String(i+1).padStart(2,"0"),side,x:west?310:10505,y:center-350,w:145,h:700,accessX:west?455:10400,accessY:center-350,accessW:105,accessH:700};
 }))
]);
for(const station of stations){
 if(station.side!=="west"&&station.side!=="east")continue;const road=horizontalRoads.find(road=>Math.abs(road.y+road.h/2-station.y-station.h/2)<1);
 crossings.push({x:station.x,y:road.y,w:station.w,h:road.h,stationId:station.id,uncontrolled:true});
}
function stationElevation(x,y){
 for(const s of stations){
  if(x>=s.x&&x<=s.x+s.w&&y>=s.y&&y<=s.y+s.h)return STATION_RISE;
  if((s.side==="west"||s.side==="east")&&y>=s.accessY&&y<=s.accessY+s.accessH&&x>=s.x-105&&x<=s.x+s.w+105)return STATION_RISE*Math.max(0,Math.min(1,(x-s.x+105)/105,(s.x+s.w+105-x)/105));
  if(x<s.accessX||x>s.accessX+s.accessW||y<s.accessY||y>s.accessY+s.accessH)continue;
  const approach=s.side==="north"?s.accessY+s.accessH-y:s.side==="south"?y-s.accessY:s.side==="west"?s.accessX+s.accessW-x:x-s.accessX;
  return STATION_RISE*Math.max(0,Math.min(3,Math.ceil((approach-45)/20)))/3;
 }
 return 0;
}
function vehicleElevation(x,y){
 for(const station of stations){if(station.side!=="west"&&station.side!=="east"||y<station.y||y>station.y+station.h)continue;const left=station.x-105,right=station.x+station.w+105;if(x>=left&&x<=right)return STATION_RISE*Math.max(0,Math.min(1,(x-left)/105,(right-x)/105))}return stationElevation(x,y)
}
function vehicleFullyOffMap(x,y,angle=0){const c=Math.cos(angle),s=Math.sin(angle),ex=Math.abs(c)*94+Math.abs(s)*51,ey=Math.abs(s)*94+Math.abs(c)*51;return x+ex<0||x-ex>WORLD.w||y+ey<0||y-ey>WORLD.h}
function vehicleCameraVisible(x,y,angle=0){
 if(window.Germany3D?.ready){const visible=window.Germany3D.isVehicleVisible||window.Germany3DBridge?.isVehicleVisible;if(visible)return visible(x,y,angle)}
 const elevation=vehicleElevation(x,y)/.02;let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 for(const dx of [-107,107])for(const dy of [-107,107])for(const height of [elevation-25,elevation+112.5]){const p=project(x+dx,y+dy,height);minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y)}return maxX>=0&&minX<=width&&maxY>=0&&minY<=height
}
const TRAIN_CAR_OFFSETS=[780,520,260,0,-260,-520,-780],TRAIN_CAR_HALF_LENGTH=122,TRAIN_CAR_HALF_WIDTH=46,TRAIN_MIN_GAP=1820,TRAIN_PLAYER_STOP_GAP=970,TRAIN_PLAYER_LOOKAHEAD=2100,TRAIN_BOUNCE_PAUSE=.82;
const trainSeeds=[
 [0,.03,1,188,94],[0,.19,-1,252,132],[0,.35,1,170,76],[0,.51,-1,226,118],[0,.67,1,278,148],[0,.83,-1,202,88],
 [1,.07,-1,238,105],[1,.23,1,176,84],[1,.39,-1,264,145],[1,.55,1,198,98],[1,.71,-1,286,156],[1,.87,1,214,112]
];
function syncTrainTransform(train){
 const loop=railLoops[train.loopIndex],orientation=train.orientation,center=pointOnRailLoop(loop,train.progress);train.x=center.x;train.y=center.y;train.angle=center.angle+(orientation<0?Math.PI:0);
 for(let i=0;i<TRAIN_CAR_OFFSETS.length;i++){const p=pointOnRailLoop(loop,train.progress+orientation*TRAIN_CAR_OFFSETS[i]),car=train.cars[i];car.x=p.x;car.y=p.y;car.angle=p.angle+(orientation<0?Math.PI:0)}
}
const trains=trainSeeds.map((seed,i)=>{
 const loop=railLoops[seed[0]],train={id:"amt-bahn-"+(i+1),loopId:loop.id,loopIndex:seed[0],progress:loop.length*seed[1],dir:seed[2],orientation:seed[2],baseSpeed:seed[3],cruiseSpeed:seed[3],speed:seed[3],acceleration:seed[4],pause:0,bouncePause:0,reversePending:false,collisionCooldown:0,motion:0,chaos:2.2+i*.71,queued:false,blockedByPlayer:false,bump:0,incidentReason:"",incidentUntil:0,x:0,y:0,angle:0,cars:TRAIN_CAR_OFFSETS.map(()=>({x:0,y:0,angle:0}))};syncTrainTransform(train);return train
});
const fireSources=[];
for(let x=36,i=0;x<WORLD.w;x+=72,i++)fireSources.push({x,y:BORDER_Y,active:true,intensity:.82+(i%5)*.035,seed:(i*47%101)/101});
const policePath={x1:4250+RAIL_GUTTER,y1:3850+RAIL_GUTTER,x2:3650+RAIL_GUTTER,y2:3250+RAIL_GUTTER,width:130};
const goerlitzerPark=window.GoerlitzerPark;
const kiesingerMemorial=Object.freeze(offsetWorldPoint({x:9490,y:4000}));
const DENKMAL_PROFILES=Object.freeze([
 {id:"kiesinger",name:"Kurt Georg Kiesinger",party:"CDU",office:"Bundeskanzler",years:"1966–1969",lines:[
   "Kurt Georg Kiesinger (1904–1988) war von 1933 bis 1945 Mitglied der NSDAP. Im Krieg wirkte er an der NS-Auslandspropaganda mit. Nach seinem Aufstieg in der CDU wählte ihn der Bundestag 1966 zum Bundeskanzler.",
   "Im Auswärtigen Amt stieg er zum stellvertretenden Leiter der Rundfunkpolitischen Abteilung auf. Seine Arbeit trug zur Verbreitung der Propaganda des NS-Regimes im Ausland bei.",
   "1948 trat er der CDU bei. Von 1949 bis 1958 war er Bundestagsabgeordneter, von 1958 bis 1966 Ministerpräsident von Baden-Württemberg.",
   "Am 1. Dezember 1966 wählte ihn der Bundestag zum Kanzler der Großen Koalition aus CDU/CSU und SPD. Er amtierte bis 1969. Das Denkmal fragt nach dem Umgang mit personellen Kontinuitäten aus der NS-Zeit."
 ],subtitles:[
   "Kurt Georg Kiesinger (1904–1988) was a Nazi Party member from 1933 to 1945. During the war he helped disseminate Nazi propaganda abroad. After his rise in the CDU, the Bundestag elected him Federal Chancellor in 1966."
 ]},
 {id:"goppel",name:"Alfons Goppel",party:"CSU",office:"Ministerpräsident von Bayern",years:"1962–1978",lines:[
   "Alfons Goppel (CSU) – Ministerpräsident von Bayern (1962–1978). Trat 1933 der SA und 1937 der NSDAP bei."
 ],subtitles:[
   "Alfons Goppel (CSU) – Minister-President of Bavaria (1962–1978). He joined the SA in 1933 and the Nazi Party in 1937."
 ]},
 {id:"roeder",name:"Franz-Josef Röder",party:"CDU",office:"Ministerpräsident des Saarlandes",years:"1959–1979",lines:[
   "Franz-Josef Röder (CDU) – Ministerpräsident des Saarlandes (1959–1979). War von August 1933 bis 1945 Mitglied der NSDAP und gehörte später unter anderem dem NS-Lehrerbund an."
 ],subtitles:[
   "Franz-Josef Röder (CDU) – Minister-President of Saarland (1959–1979). He was a Nazi Party member from August 1933 to 1945 and later belonged to the National Socialist Teachers League."
 ]},
 {id:"lemke",name:"Helmut Lemke",party:"CDU",office:"Ministerpräsident von Schleswig-Holstein",years:"1963–1971",lines:[
   "Helmut Lemke (CDU) – Ministerpräsident von Schleswig-Holstein (1963–1971). War von 1932 bis 1945 Mitglied der NSDAP. Ab 1933 leitete er das NSDAP-Kreisgericht und war Bürgermeister von Eckernförde, ab 1937 von Schleswig."
 ],subtitles:[
   "Helmut Lemke (CDU) – Minister-President of Schleswig-Holstein (1963–1971). He was a Nazi Party member from 1932 to 1945. From 1933 he headed its district court and served as mayor of Eckernförde, then of Schleswig from 1937."
 ]},
 {id:"bartram",name:"Walter Bartram",party:"CDU",office:"Ministerpräsident von Schleswig-Holstein",years:"1950–1951",lines:[
   "Walter Bartram (CDU) – Ministerpräsident von Schleswig-Holstein (1950–1951). Seine NSDAP-Mitgliedskarte nennt den 1. April 1936 als Eintrittsdatum. Die Konrad-Adenauer-Stiftung nennt 1937. Er blieb bis 1945 Mitglied."
 ],subtitles:[
   "Walter Bartram (CDU) – Minister-President of Schleswig-Holstein (1950–1951). His Nazi Party record gives 1 April 1936 as his entry date. The Konrad Adenauer Foundation gives 1937. He remained a member until 1945."
 ]},
 {id:"reinert",name:"Hans Egon Reinert",party:"CDU",office:"Ministerpräsident des Saarlandes",years:"1957–1959",portraitFile:"reinert.png",lines:[
   "Hans Egon Reinert (CDU) – Ministerpräsident des Saarlandes (1957–1959). Seine NSDAP-Mitgliedskarte datiert die Aufnahme auf den 1. Juni 1933. Er blieb bis 1945 Mitglied."
 ],subtitles:[
   "Hans Egon Reinert (CDU) – Minister-President of Saarland (1957–1959). His Nazi Party membership card gives 1 June 1933 as his admission date. He remained a member until 1945."
 ]},
 {id:"filbinger",name:"Hans Filbinger",party:"CDU",office:"Ministerpräsident von Baden-Württemberg",years:"1966–1978",portraitFile:"filbinger.png",lines:[
   "Hans Filbinger (CDU) – Ministerpräsident von Baden-Württemberg (1966–1978). Er beantragte 1933 die Aufnahme in die NSDAP und war von 1937 bis 1945 Mitglied."
 ],subtitles:[
   "Hans Filbinger (CDU) – Minister-President of Baden-Württemberg (1966–1978). He applied to join the Nazi Party in 1933 and was a member from 1937 to 1945."
 ]},
 {id:"carstens",name:"Karl Carstens",party:"CDU",office:"Bundespräsident",years:"1979–1984",portraitFile:"carstens.png",lines:[
   "Karl Carstens (CDU) – Bundespräsident (1979–1984). Die NSDAP nahm ihn 1940 rückwirkend zum 1. Mai 1937 auf. Er blieb bis 1945 Mitglied."
 ],subtitles:[
   "Karl Carstens (CDU) – Federal President (1979–1984). The Nazi Party admitted him in 1940, backdating his membership to 1 May 1937. He remained a member until 1945."
 ]}
]);
const districtLots=[
 {x:2660,y:80,w:1650,h:620,fill:"#85827b"},
 {x:2660,y:1180,w:1650,h:650,fill:"#88857e"},
 {x:2660,y:2280,w:1650,h:520,fill:"#817f78"},
 {x:4660,y:80,w:1090,h:620,fill:"#817f79"},{x:6150,y:80,w:1100,h:620,fill:"#89857d"},{x:7650,y:80,w:1250,h:620,fill:"#827f78"},
 {x:4660,y:1180,w:1090,h:650,fill:"#88847c"},{x:6150,y:1180,w:1100,h:650,fill:"#817f79"},{x:7650,y:1180,w:1250,h:650,fill:"#89867f"},
 {x:4660,y:2280,w:1090,h:520,fill:"#85827b"},{x:6150,y:2280,w:1100,h:520,fill:"#89857d"},{x:7650,y:2280,w:1250,h:520,fill:"#817f78"},
 {x:4660,y:3260,w:1090,h:660,fill:"#79766f"},{x:6150,y:3260,w:1100,h:660,fill:"#74726c"}
].map(offsetWorldPoint);
const districtLabels=[
 {x:3000,y:120,text:"FAXVIERTEL"},
 {x:3000,y:1220,text:"SPARKASSEN- UND POSTBEZIRK"},
 {x:3000,y:2320,text:"RATHAUS- UND DIN-ZONE"},
 {x:3150,y:3280,text:"POLIZEILICHER SCHREBERKOMPLEX"},
 {x:4820,y:120,text:"ORDNUNGSAMT-KORRIDOR"},{x:6320,y:120,text:"BUNDESFORMULARARCHIV"},{x:7820,y:120,text:"TERMINVERGABEBEZIRK"},
 {x:4820,y:1220,text:"MIETPRÜFVIERTEL"},{x:6320,y:1220,text:"STRASSENQUERUNGSAMT"},{x:7820,y:1220,text:"FUNDBÜRO-ZONE"},
 {x:4820,y:2320,text:"LÄRMSCHUTZBEZIRK"},{x:6320,y:2320,text:"BEZIRKSFAXLAGER"},{x:7820,y:2320,text:"STADTREINIGUNGSKORRIDOR"},
 {x:4820,y:3290,text:"ENERGIEWENDE-SONDERBEZIRK"},{x:6320,y:3290,text:"KOHLE-BEREITSCHAFTSZONE"}
].map(offsetWorldPoint);

const desktopBillboards=matchMedia("(min-width: 700px)"),faxBillboardPool=[
 {asset:"faxkraft",src:"./assets/billboards/fax/die-neue-faxkraft.webp"},
 {asset:"faxfortschritt",src:"./assets/billboards/fax/fortschritt-per-fax.webp"}
];
const props=[
 {x:130,y:1180,asset:"gartenzwerg",w:42,h:64},
 {x:360,y:1260,asset:"gartenzwerg",w:42,h:64},
 {x:590,y:1380,asset:"gartenzwerg",w:42,h:64},
 {x:126,y:1450,asset:"rasen",w:72,h:60},
 {x:1150,y:1900,asset:"rasen",w:72,h:60},
 {x:530,y:660,asset:"wartemarke",w:58,h:38},
 {x:1360,y:1180,asset:"muell",w:82,h:54},
 {x:560,y:505,asset:"ordner",w:36,h:48},
 {x:985,y:1160,asset:"db",w:100,h:66,id:"db",label:"DB-ANZEIGE"},
 {x:1010,y:720,asset:"baustelle",w:105,h:62,id:"baustelle",label:"BAUSTELLE"},
 {x:1320,y:1185,asset:"fahrrad",w:88,h:56,id:"fahrrad",label:"FAHRRAD"},
 {x:455,y:545,asset:"kaffee",w:48,h:66,id:"kaffee",label:"KAFFEEAUTOMAT",used:false},
 {x:575,y:1170,asset:"pfandautomat",w:54,h:70,id:"pfandautomat",label:"PFANDAUTOMAT"},
 {x:2860,y:760,asset:"faxbillboard",billboard:faxBillboardPool[0],w:210,h:118,id:"faxbillboard-nord",label:"FAX 3000 PRO"},
 {x:3500,y:1880,asset:"faxbillboard",billboard:faxBillboardPool[1],w:210,h:118,id:"faxbillboard-mitte",label:"FAX 3000 PRO"},
 {x:3980,y:2890,asset:"faxbillboard",billboard:faxBillboardPool[0],w:210,h:118,id:"faxbillboard-sued",label:"FAX 3000 PRO"},
 {x:3050,y:700,asset:"faxgeraet",w:66,h:54,id:"faxgeraet",label:"FAX 3000"},
 {x:2650,y:1160,asset:"faxkiosk",w:54,h:86,id:"faxkiosk",label:"ÖFFENTLICHES FAX"},
 {x:3540,y:3850,asset:"polizeigarten",w:94,h:74,id:"polizei-garten-a",label:"RASENKOMPETENZ"},
 {x:4250,y:3340,asset:"polizeigarten",w:94,h:74,id:"polizei-garten-b",label:"RASENKOMPETENZ"},
 {x:3020,y:3850,asset:"gartenzwerg",w:44,h:66},
 {x:3410,y:3850,asset:"gartenzwerg",w:44,h:66},
 {x:4000,y:3700,asset:"gartenzwerg",w:44,h:66},
 {x:5200,y:700,asset:"faxgeraet",w:66,h:54,id:"faxgeraet-ost",label:"FAX-AUSSENSTELLE"},
 {x:6750,y:1880,asset:"faxbillboard",billboard:faxBillboardPool[1],w:210,h:118,id:"faxbillboard-ost",label:"FAX 3000 PRO"},
 {x:8350,y:2890,asset:"faxkiosk",w:54,h:86,id:"faxkiosk-ost",label:"ÖFFENTLICHES FAX"},
 {x:5600,y:1885,asset:"fahrrad",w:88,h:56,id:"fahrrad-ost",label:"FAHRRAD"},
 {x:7180,y:2890,asset:"baustelle",w:105,h:62,id:"baustelle-ost",label:"DAUERBAUSTELLE"},
 {x:8750,y:1880,asset:"pfandautomat",w:54,h:70,id:"pfandautomat-ost",label:"PFANDAUTOMAT"},
 {x:7600,y:3500,asset:"gartenzwerg",w:44,h:66},{x:9300,y:3420,asset:"gartenzwerg",w:44,h:66},{x:9400,y:3650,asset:"gartenzwerg",w:44,h:66},
 // Furniture stays in the wide paved gaps beside civic buildings, clear of entrance walks and sidewalks.
 {x:3500,y:540,asset:"bench",w:90,h:55},{x:3490,y:1500,asset:"bench",w:90,h:55},
 {x:3575,y:2550,asset:"bench",w:90,h:55},{x:9300,y:3630,asset:"bench",w:90,h:55},
 {x:3600,y:540,asset:"litterbin",w:30,h:48},{x:3600,y:1500,asset:"litterbin",w:30,h:48},
 {x:3575,y:2440,asset:"litterbin",w:30,h:48},{x:9390,y:3530,asset:"litterbin",w:30,h:48},
 {x:3395,y:540,asset:"bollard",w:18,h:44},{x:3395,y:1500,asset:"bollard",w:18,h:44},
 {x:3575,y:2680,asset:"bollard",w:18,h:44},{x:9295,y:3770,asset:"bollard",w:18,h:44},
 {x:3500,y:360,asset:"bicyclerack",w:85,h:45},{x:3500,y:1330,asset:"bicyclerack",w:85,h:45}
 ,{x:205,y:1530,asset:"liege-blau",w:115,h:72,turn:.5},{x:475,y:1545,asset:"liege-rot",w:115,h:72,turn:-.5}
 ,{x:3680,y:3750,asset:"liege-blau",w:115,h:72,turn:.5},{x:4000,y:3380,asset:"liege-rot",w:115,h:72,turn:-.5}
 ,{x:420,y:2735,asset:"liege-blau",w:115,h:72,turn:.5},{x:780,y:2735,asset:"liege-rot",w:115,h:72,turn:-.5}
 ,{x:180,y:1360,asset:"zwerg-giesskanne",w:47,h:65},{x:560,y:1680,asset:"zwerg-schild",w:47,h:65}
 ,{x:3640,y:3410,asset:"zwerg-schild",w:47,h:65},{x:4010,y:3510,asset:"zwerg-giesskanne",w:47,h:65}
 ,{x:9380,y:3740,asset:"zwerg-giesskanne",w:47,h:65},{x:9700,y:3530,asset:"zwerg-schild",w:47,h:65}
 ,{x:425,y:725,asset:"bierkasten",w:42,h:35},{x:95,y:2760,asset:"bierkasten",w:42,h:35}
 ,{x:520,y:1480,asset:"schubkarre",w:85,h:42},{x:265,y:1700,asset:"picknicktisch",w:115,h:55}
 ,{x:8560,y:2800,asset:"wertstoffcontainer",w:112,h:64},{x:910,y:2820,asset:"wertstoffcontainer",w:112,h:64}
].map(offsetWorldPoint);
const aliceDumpster=Object.freeze({...offsetWorldPoint({x:8860,y:680}),orbitRadius:120});
props.push({x:aliceDumpster.x,y:aliceDumpster.y,asset:"dumpster-fire",w:160,h:100});
// Optional static scenery shares the simulation's coordinates and collision contract.
// These positions are city coordinates; apply the rail-gutter offset once here.
if(typeof location==='object'&&/(?:^|[?&])satireKit=1(?:&|$)/.test(location.search)){
 const kitScenery=[
  ['notice-board',2750,720,65,60],['queue-barrier',2820,720,74,45],['forms-pedestal',3240,720,55,55],
  ['utility-box',3770,720,50,55],['kehrwoche-set',3800,1740,65,55],['planter',4270,1740,50,48],['traffic-cone',3650,1740,30,35],
  ['garden-fence',120,1780,95,32],['snack-litter',435,730,35,16],['bottle-cluster',510,725,32,23],['currywurst-kiosk',880,730,130,105],
  ['socks-sandals',8580,1740,90,95]
 ];
 const smallDecoration=new Set(['rubber-stamp','form-stack','snack-litter','bottle-cluster','suitcase']);
 for(const [satireId,x,y,w,h] of kitScenery)props.push({...offsetWorldPoint({x,y}),satireId,w,h,decorative:smallDecoration.has(satireId)});
 for(const [satireId,x] of [['rubber-stamp',3225],['form-stack',3250]])props.push({...offsetWorldPoint({x,y:720}),satireId,w:20,h:16,heightOffset:1.1,decorative:true});
 for(const station of stations){
  if(!["nordwest","nordost","suedwest","suedost"].includes(station.id))continue;
  const y=station.y+station.h/2;
  for(const [satireId,dx,w,h] of [['ticket-validator',125,42,55],['station-bench',245,100,55],['station-bin',340,40,50],['luggage-lockers',station.w-300,100,95],['info-column',station.w-170,45,85],['platform-lamp',station.w-75,35,120],['suitcase',station.w-385,42,35]])
   props.push({x:station.x+dx,y,satireId,w,h,decorative:smallDecoration.has(satireId)});
  const factor=Math.min(1,station.w*.02/24,station.h*.02/4),back=(station.id.startsWith('sued')?-1:1)*Math.min(.65,station.h*.02*.15);
  for(const [satireId,dx,scale,w,h] of [['platform-shelter',-3.2,1.15,160,100],['platform-shelter',3.2,1.15,160,100],['departure-board',-8,1,115,80],['platform-sign',8,1,85,75],['station-clock',-5.35,.95,50,70],['ticket-machine',5.35,.88,50,55]])
   {const x=station.x+station.w/2+dx*factor/.02,cy=y+back/.02,ground={"platform-shelter":[3.65,2.3],"departure-board":[2.95,.608],"platform-sign":[2.1,.57],"station-clock":[1.1,.485],"ticket-machine":[1.02,.8295]}[satireId],width=ground[0]*scale*factor/.02,depth=ground[1]*scale*factor/.02;
   props.push({x,y:cy,satireId,stationFixture:true,stationId:station.id,scale:scale*factor,w,h,collisionRect:{x:x-width/2,y:cy-depth/2,w:width,h:depth},active:false})}
 }
 const northwest=stations[0];
 for(const [satireId,dx,dy,w,h,decorative] of [['regional-station',1440,310,240,150,false],['pretzel-kiosk',1080,300,120,100,false],['platform-barrier',110,205,90,40,false],['platform-edge',700,northwest.h-7,170,12,true]])
  props.push({x:northwest.x+dx,y:northwest.y+dy,satireId,w,h,decorative});
}
for(const station of stations){
 if(station.side!=="west"&&station.side!=="east")continue;const road=horizontalRoads.find(road=>Math.abs(road.y+road.h/2-station.y-station.h/2)<1),back=Math.min(station.w,station.h)/2-26,across=road.h/2+65;
 for(const side of [-1,1])props.push({type:"bench",asset:"bench",satireId:"station-bench",id:`${station.id}-bench-${side}`,stationFixture:true,fallbackOnly:true,stationId:station.id,active:true,collisionRadius:35,w:56.5,h:22.5,x:station.x+station.w/2+(station.side==="west"?back:-back),y:station.y+station.h/2+(station.side==="west"?-side:side)*across});
}
const stableSpriteRoot="./assets/sprite-archive/pre-rig-20260921/assets/";
const legacySpriteSources={merkel:{file:"merkel-sprite.png",cols:24,rows:5},bayern:{file:"bayern-walker-sprite.png",cols:32,rows:4},alice:{file:"alice-weidel-sprite.png",cols:32,rows:2},borderPourer:{file:"border-pourer-sprite.png",cols:32,rows:6},towelMan:{file:"crowd-towel-man.png",cols:32,rows:3},towelWoman:{file:"crowd-towel-woman.png",cols:32,rows:3}};
const assetSources={merkelSprite:"./assets/characters/merkel/manifest.json?v=20261219-compact",bayernSprite:"./assets/characters/bayern/manifest.json?v=20261219-compact",aliceSprite:"./assets/characters/alice/manifest.json?v=20261219-compact",borderPourerSprite:"./assets/characters/borderPourer/manifest.json?v=20261219-compact",towelManSprite:"./assets/tourists/towelMan/manifest.json?v=20261219-compact",towelWomanSprite:"./assets/tourists/towelWoman/manifest.json?v=20261219-compact"};
// One admission queue owns downloads, decoding and model installation across the game.
const assetLoader=globalThis.GermanyAssetQueue.createAssetQueue({isHidden:()=>document.hidden});
const pumpAssetLoads=()=>assetLoader.pump();
const queueAssetLoad=(task,options)=>assetLoader.enqueue(task,options);
const assets=Object.fromEntries(Object.keys(assetSources).map(key=>[key,new Image()])),npcAssetLoads=new Map(),startupNpcKinds=new Set();
let startupNpcsCaptured=false,lastNpcAdmission=-Infinity;
function loadSpriteImage(img,url,signal){return new Promise((resolve,reject)=>{const finish=(failed,error)=>{img.onload=img.onerror=null;signal?.removeEventListener('abort',abort);if(failed){img.src='';reject(error)}else resolve()},abort=()=>finish(true,signal.reason);if(signal?.aborted){reject(signal.reason);return}signal?.addEventListener('abort',abort,{once:true});img.decoding="async";img.onload=async()=>{
  try{await img.decode?.();finish(false)}catch(error){finish(true,error)}
 };img.onerror=()=>finish(true,new Error("Character image unavailable"));img.src=url})}
function requestNpcSprite(kind){
 if(npcAssetLoads.has(kind))return npcAssetLoads.get(kind).promise;
 const img=assets[kind+"Sprite"],atlas=npcSpriteAtlases[kind],entry={settled:false,failed:false,promise:null};
 npcAssetLoads.set(kind,entry);entry.promise=queueAssetLoad(async({signal}={})=>{
  try{
   if(!globalThis.TouristAnimations)throw new Error("Character loader unavailable");
   const {manifest,objectURL}=await TouristAnimations.load(assetSources[kind+"Sprite"],{movementOnly:true},{signal});
   Object.assign(atlas,{tourist:manifest,cols:manifest.cols??8,rows:manifest.rows??10,frameWidth:manifest.frame_size[0],frameHeight:manifest.frame_size[1],pivot:manifest.pivot});
   try{await loadSpriteImage(img,objectURL,signal)}finally{URL.revokeObjectURL(objectURL)}
  }catch(error){
   if(signal?.aborted)throw error;
   console.warn("Character atlas fallback",kind,error);const legacy=legacySpriteSources[kind];
   Object.assign(atlas,{cols:legacy.cols,rows:legacy.rows,tourist:null,frameWidth:undefined,frameHeight:undefined,pivot:undefined});
   try{await loadSpriteImage(img,stableSpriteRoot+legacy.file+"?v=20260922-stable1",signal)}catch{entry.failed=true}
  }
  prepareTransparentSprite(kind);
  if(atlas.tourist)for(const n of npcs)if(n.sandale&&n.spriteKind===kind)orientCrowdSprite(n);
 }).catch(error=>{entry.failed=true;console.warn("Character preparation failed",kind,error)}).finally(()=>{entry.settled=true});return entry.promise
}
function prepareNearbyNpcAssets(){
 if(document.hidden||window.BuergeramtLevel?.active||document.body.classList.contains("amt-direct-mode")||!window.Germany3D?.npcSpriteRequired)return;
 const now=performance.now();if(startupNpcsCaptured&&now-lastNpcAdmission<250)return;lastNpcAdmission=now;
 let pendingPaint=false;
 for(const n of npcs){const kind=n.spriteKind||n.special;if(pendingNeighborEntry&&startupNpcsCaptured&&!startupNpcKinds.has(kind))continue;if(!npcSpriteAtlases[kind]||Math.hypot(n.x-player.x,n.y-player.y)>1500&&!window.Germany3D.isWorldPointVisible(n.x,n.y,160,"npc"))continue;const required=window.Germany3D.npcSpriteRequired(n);if(required===null){pendingPaint=true;continue}if(!required)continue;if(!startupNpcsCaptured||window.Germany3DBridge?.preparingStart)startupNpcKinds.add(kind);requestNpcSprite(kind)}
 if(!startupNpcsCaptured)startupNpcsCaptured=!pendingPaint
}
function startupNpcAssetsReady(){return startupNpcsCaptured&&[...startupNpcKinds].every(kind=>npcAssetLoads.get(kind)?.settled)}

const npcSpriteAtlases={
 merkel:{canvas:null,cols:8,rows:10,pad:0,drawSize:126,tourist:null,frameWidth:192,frameHeight:208,pivot:[96,203]},
 bayern:{canvas:null,cols:8,rows:9,pad:0,drawSize:150,tourist:null,frameWidth:192,frameHeight:208,pivot:[96,203]},
 borderPourer:{canvas:null,cols:16,rows:17,pad:0,drawSize:136,tourist:null,frameWidth:224,frameHeight:224,pivot:[112,203]},
 alice:{canvas:null,cols:8,rows:9,pad:0,drawSize:126,tourist:null,frameWidth:192,frameHeight:208,pivot:[96,203]},
 towelMan:{canvas:null,cols:8,rows:10,pad:0,drawSize:160,tourist:null,frameWidth:192,frameHeight:208,pivot:[96,203]},
 towelWoman:{canvas:null,cols:8,rows:10,pad:0,drawSize:160,tourist:null,frameWidth:192,frameHeight:208,pivot:[96,203]}
},borderPourerSprite=npcSpriteAtlases.borderPourer;
function insetSpriteSheet(source,atlas){
 const cell=Math.round(source.width/atlas.cols),c=document.createElement("canvas"),g=c.getContext("2d"),sw=source.width/atlas.cols,sh=source.height/atlas.rows,pad=atlas.pad||0;c.width=atlas.cols*cell;c.height=atlas.rows*cell;g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
 for(let row=0;row<atlas.rows;row++)for(let col=0;col<atlas.cols;col++){const sy=atlas.yBounds?.[row]??row*sh,sourceHeight=atlas.yBounds?atlas.yBounds[row+1]-sy:sh;g.drawImage(source,col*sw,sy,sw,sourceHeight,col*cell+pad,row*cell+pad,cell-pad*2,cell-pad*2)}
 atlas.canvas=c
}
function prepareTransparentSprite(key){const atlas=npcSpriteAtlases[key],img=assets[key+"Sprite"];if(!img||!img.naturalWidth||atlas.canvas)return;if(atlas.tourist){atlas.canvas=img}else insetSpriteSheet(img,atlas);const grid=window.Germany3DBridge?.npcSpriteGrids[key];if(grid)Object.assign(grid,{cols:atlas.cols,rows:atlas.rows,frameWidth:atlas.frameWidth,frameHeight:atlas.frameHeight,pivot:atlas.pivot,groundProjection:atlas.tourist?.groundProjection===true,textureScale:atlas.tourist?.textureScale??1,sourceSha256:atlas.tourist?.sha256??null,mouthPaint:atlas.tourist?.mouthPaint??null})}

const policeBarks={
 berlin:["HALT! Stop mal immediately!","Nicht auf ze grass, bitte!","Ausweis, ID, irgendwas Officiales!","Please leave den Grünbereich sofort!","Das ist so wirklich not vorgesehen!","Bleiben Sie hinter ze line!"],
 germany:["HALT! STEHENBLEIBEN!","NICHT ÜBER DEN RASEN!","AUSWEIS BITTE!","SIE VERLASSEN SOFORT DEN GRÜNBEREICH!","DAS IST SO NICHT VORGESEHEN!","BLEIBEN SIE HINTER DER LINIE!"]
};
const TRAIN_ANNOUNCEMENT_AUDIO=[
 speechClip("train-ice-0815-buxtehude-bahnhofshalle-subtle").recording,
 speechClip("train-ice-0815-marktversagen-bahnhofshalle-subtle").recording,
 speechClip("train-ice-0815-stalingrad-bahnhofshalle-subtle").recording,
 speechClip("train-ice-ardorf-hilter-bahnhofshalle-subtle").recording,
 speechClip("train-ice-96-oberkaka-bahnhofshalle-subtle").recording
];
const railLawQuotes=[
 "EBO § 62 Absatz 2: „Der Aufenthalt innerhalb der Gleise ist nicht gestattet.“ Spielhinweis: Bitte räumen Sie den Fahrweg.",
 "EBO § 63 Absatz 2: „Von den Gleisen ist ein genügender Abstand zu halten.“ Spielhinweis: Ihr persönlicher Abstand beträgt derzeit Zugstau.",
 "EBO § 64 untersagt, „Fahrthindernisse zu bereiten oder andere betriebsstörende oder betriebsgefährdende Handlungen vorzunehmen.“ Dies ist ein Spielhinweis, keine Rechtsberatung."
];
const npcDenglisch=["Also this ist jetzt aber auch nicht so gedacht.","Kann man machen. Muss man aber really nicht.","Ich möchte mich nicht complainen, aber ich complain jetzt.","Dafür gibt es bestimmt ein Formular, probably online but not really.","Früher war hier weniger process.","Sie stehen minimal im way.","Das ist bestimmt wegen der Baustelle. Die ist since 2009 da.","Dafür bin ich not responsible.","Ordnung muss schon sein, you know.","Haben Sie dafür einen appointment?"];
const jaywalkerBarks={
 berlin:["Think of the rules! Der Zebrastreifen ist literally right there!","Think of the Kinder! So überquert man keine Straße!","Schande! You ignored die amtlich weißen stripes!","Hast du Tomaten auf den Augen?! Use the official crossing!","Unfassbar! Erst schauen, then formgerecht queren!","Verkehrsrowdy! This crossing was not approved by anybody!"],
 germany:["Denken Sie an die Regeln! Der Zebrastreifen ist gleich dort!","Denken Sie an die Kinder! So überquert man keine Straße!","Schande! Sie haben die amtlich markierten Streifen missachtet!","Haben Sie Tomaten auf den Augen?! Benutzen Sie den offiziellen Überweg!","Unfassbar! Erst schauen, dann formgerecht queren!","Verkehrsrowdy! Diese Querung war von niemandem genehmigt!"]
};
const pedestrianBarks={
 berlin:{
  sidewalk:["HALT! You are standing im normierten Gehwegprofil!","Stop! Sie blockieren den Durchgang according to my interpretation!","Sie sind im way. I was hier first, administratively speaking!","Hast du schon Kehrwoche gemacht? Then respect die Gehordnung!","Das Leben ist kein Ponyhof. Move aus meiner Lauflinie!","Hast du tomatoes on den Augen? This is clearly mein Gehweg!"],
  grass:["HALT! Off the grass! Runter vom Rasen, immediately!","STOP! Der Rasen is for looking, not for walking!","Haben Sie eine Halmbetretungserlaubnis? Of course not!","Jetzt haben wir den Salat, and Sie stehen mitten im Grünbereich!"],
  road:["HALT! Off the street! Runter von der Fahrbahn!","STOP! The Zebrastreifen is literally right there!","Verkehrsrowdy! Your Querungswinkel is completely unapproved!","Hast du tomatoes on den Augen? Weg von der Straße!"]
 },
 germany:{
  sidewalk:["HALT! Sie stehen im normierten Gehwegprofil!","STOPP! Sie blockieren den Durchgang nach meiner Auslegung!","Sie sind im Weg. Ich war verwaltungsrechtlich zuerst hier!","Hast du schon Kehrwoche gemacht? Dann kennen Sie doch die Gehwegordnung!","Das Leben ist kein Ponyhof. Verlassen Sie meine Lauflinie!","Haben Sie Tomaten auf den Augen? Das ist eindeutig mein Gehweg!",speechClip("thorsten-angry-nicht-weg"),speechClip("thorsten-angry-duemmer"),speechClip("thorsten-angry-klappt-nicht"),{...speechClip("thorsten-sleepy-nichts-geschafft"),urgent:false}],
  grass:["HALT! Runter vom Rasen!","STOPP! Der Rasen ist anzusehen, nicht zu betreten!","Haben Sie eine Halmbetretungserlaubnis? Natürlich nicht!","Jetzt haben wir den Salat, und Sie stehen mitten in der Grünfläche!"],
  road:["HALT! Runter von der Fahrbahn!","STOPP! Der Zebrastreifen ist gleich dort!","Verkehrsrowdy! Ihr Querungswinkel ist vollständig ungenehmigt!","Haben Sie Tomaten auf den Augen? Weg von der Straße!"]
 }
};
const crowdArchetypes=Object.freeze([
 {id:"towel-man",fullName:"Günther Liegestuhl",voiceId:"tourist-guenther-liegestuhl",sprite:"towelMan",label:"LIEGENRESERVIERER",barks:{berlin:["Dieser Platz ist seit 07:04 durch textile Willenserklärung reserved.","Please Abstand halten: Das Handtuch befindet sich im Vorverfahren."],germany:["Dieser Platz ist seit 07:04 Uhr durch textile Willenserklärung reserviert.","Bitte Abstand halten: Das Handtuch befindet sich im Vorverfahren."]}},
 {id:"towel-woman",fullName:"Walburga Handtuch",voiceId:"touristin-walburga-handtuch",sprite:"towelWoman",label:"HANDTUCHHOHEIT",barks:{berlin:["Die Liege ist not frei; die Reservierung trocknet nur kurz.","Your Schatten fällt in meinen amtlich vorgemerkten Sonnenkorridor."],germany:["Die Liege ist nicht frei; die Reservierung trocknet nur kurz.","Ihr Schatten fällt in meinen amtlich vorgemerkten Sonnenkorridor."]}}
]);
const crowdCharacterBarks=Object.freeze({
 "crowd-baerbel-brezel":Object.freeze({berlin:Object.freeze(["Die Brezel ist rund; your Anspruch braucht trotzdem ein Formular mit Ecken.","Salz ist nur nach Antrag zuständig; please reichen Sie die Krümel geordnet ein."]),germany:Object.freeze(["Die Brezel ist rund; Ihr Anspruch braucht trotzdem ein Formular mit Ecken.","Salz ist nur nach Antrag zuständig; bitte reichen Sie die Krümel geordnet ein."])}),
 "crowd-brigitte-bueroklammer":Object.freeze({berlin:Object.freeze(["Die Büroklammer hält den Vorgang, not Ihre Schlange; bitte ziehen Sie eine Nummer.","Ich habe Ihre Unterlagen geheftet; the loose page needs einen eigenen Antrag."]),germany:Object.freeze(["Die Büroklammer hält den Vorgang, nicht Ihre Schlange; bitte ziehen Sie eine Nummer.","Ich habe Ihre Unterlagen geheftet; das lose Blatt braucht einen eigenen Antrag."])}),
 "crowd-elfriede-eingabe":Object.freeze({berlin:Object.freeze(["Ihre Eingabe ist gespeichert, but the button says noch nicht wirksam.","Bitte bestätigen Sie den Klick schriftlich; the Screenshot braucht einen Eingangsstempel."]),germany:Object.freeze(["Ihre Eingabe ist gespeichert, aber die Schaltfläche erklärt sie noch nicht für wirksam.","Bitte bestätigen Sie den Klick schriftlich; der Screenshot braucht einen Eingangsstempel."])}),
 "crowd-guenther-gartenzaun":Object.freeze({berlin:Object.freeze(["Der Zaun endet hier; your Schuhwerk needs eine schriftliche Grenzübertrittserlaubnis.","Ich habe den Grenzverlauf notiert. Your Schatten wartet bitte auf Genehmigung."]),germany:Object.freeze(["Der Zaun endet hier; für Ihren Schuh gibt es keine schriftliche Grenzübertrittserlaubnis.","Ich habe den Grenzverlauf notiert. Ihr Schatten wartet bitte auf Genehmigung."])}),
 "crowd-hildegard-brotzeit":Object.freeze({berlin:Object.freeze(["Die Brotzeit beginnt erst nach der Pausenmarke; the Brezel is zur Aktenlage.","Der Senf ist beantragt, not bewilligt; bitte warten Sie neben der Serviette."]),germany:Object.freeze(["Die Brotzeit beginnt erst nach der Pausenmarke; die Brezel liegt hier nur zur Aktenlage.","Der Senf ist beantragt, nicht bewilligt; bitte warten Sie neben der Serviette."])}),
 "crowd-irmgard-aktenordner":Object.freeze({berlin:Object.freeze(["Der Aktenordner ist alphabetisch; your Anliegen kommt erst nach Register Z.","Bitte legen Sie den Nachweis in dreifacher Ausfertigung vor; the Rücken ist not a mailbox."]),germany:Object.freeze(["Der Aktenordner ist alphabetisch; Ihr Anliegen kommt erst nach Register Z.","Bitte legen Sie den Nachweis in dreifacher Ausfertigung vor; der Rücken ist kein Briefkasten."])}),
 "crowd-klaus-dieter-knoedel":Object.freeze({berlin:Object.freeze(["Der Knödel steht auf Formblatt K 7; even die Soße braucht einen Stempel.","Bitte reichen Sie den Teller as Nachweis ein; ohne Antrag bleibt der Knödel im Vorverfahren."]),germany:Object.freeze(["Der Knödel darf erst nach Formular K 7 auf den Teller; die Soße braucht einen Eingangsstempel.","Bitte reichen Sie den Teller als Nachweis ein; ohne Antrag bleibt der Knödel im Vorverfahren."])}),
 "crowd-manfred-mittagsruhe":Object.freeze({berlin:Object.freeze(["Die Mittagsruhe läuft bis drei; even Ihr Flüstern needs einen Termin.","Bitte stellen Sie die Bohrmaschine auf lautlos; the Formular war lauter als Sie."]),germany:Object.freeze(["Die Mittagsruhe dauert bis drei; auch Ihr Flüstern braucht einen Termin.","Bitte stellen Sie die Bohrmaschine auf lautlos; das Formular war lauter als Sie."])}),
 "crowd-ruediger-rasenkante":Object.freeze({berlin:Object.freeze(["Die Rasenkante ist not an invitation; your Schuh steht im Zuständigkeitsbereich.","Ein Halm liegt quer. Bitte melden Sie den Vorfall with Lageplan und Maßstab."]),germany:Object.freeze(["Die Rasenkante ist keine Einladung; Ihr Schuh steht im Zuständigkeitsbereich.","Ein Halm liegt quer. Bitte melden Sie den Vorfall mit Lageplan und Maßstab."])})
});
const crowdArchetypeById=Object.fromEntries(crowdArchetypes.map(archetype=>[archetype.id,archetype]));
const crowdArchetypeOrder=Object.freeze(["towel-man","towel-woman"].map(id=>crowdArchetypeById[id]));
const crowdReactiveBarks=Object.freeze({
 "crowd-baerbel-brezel":Object.freeze({
  "berlin":Object.freeze({
   "grass":Object.freeze([
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-berlin-grass-01",
     "text":"Bitte runter vom Rasen; my crumb count erfasst keine ganzen Schuhabdrücke.",
     "english":"Off the lawn, please; my crumb count does not include whole footprints."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-berlin-grass-02",
     "text":"Die Grünfläche ist kein pretzel hole. Bitte außen herum auf den Gehweg.",
     "english":"The lawn is not a pretzel hole. Please go around it onto the sidewalk."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-berlin-grass-03",
     "text":"Zurück auf den Gehweg, bitte. Gras zwischen meinen Krümeln gilt bei mir als extra side dish.",
     "english":"Back to the sidewalk, please. Grass among my crumbs counts as an extra side dish to me."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-berlin-grass-04",
     "text":"Bitte verlassen Sie den Rasen. Die Kruste stays crispy; den Rasen bitte nicht kneten.",
     "english":"Please leave the lawn. The crust stays crisp; please don't knead the lawn."
    })
   ]),
   "road":Object.freeze([
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-berlin-road-01",
     "text":"Runter von der Fahrbahn, bitte. I sort Salzkörner, keine Stoßstangen.",
     "english":"Off the road, please. I sort grains of salt, not bumpers."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-berlin-road-02",
     "text":"Bitte auf den Gehweg. Die Straße ist kein baking tray, auf dem man sich ausbreitet.",
     "english":"Onto the sidewalk, please. The road is not a baking tray you can spread out on."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-berlin-road-03",
     "text":"Auf den Gehweg, bitte; the hole gehört in die Brezel, nicht in den moving traffic.",
     "english":"Onto the sidewalk, please; the hole belongs in the pretzel, not in moving traffic."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-berlin-road-04",
     "text":"Zurück auf den Gehweg. Ich möchte die crumbs im Blick behalten, nicht Ihre evasive moves zwischen Autos.",
     "english":"Back to the sidewalk. I want to keep track of the crumbs, not your evasive moves between cars."
    })
   ]),
   "jaywalker":Object.freeze([
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-berlin-jaywalker-01",
     "text":"Bitte zum Übergang. Die holes in meiner Brezel sind keine gaps im Verkehr.",
     "english":"To the crossing, please. The holes in my pretzel are not gaps in traffic."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-berlin-jaywalker-02",
     "text":"Am Übergang erst schauen, dann gehen. My pretzel can wait, auch wenn ich das ungern zugebe.",
     "english":"Check at the crossing before you go. My pretzel can wait, though I don't like admitting it."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-berlin-jaywalker-03",
     "text":"Bitte über den Übergang. Twisted routes sind bei mir nur fürs Gebäck vorgesehen.",
     "english":"Please use the crossing. Twisted routes are reserved for pastries as far as I'm concerned."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-berlin-jaywalker-04",
     "text":"Bitte am Übergang check both sides; ich zähle inzwischen die Salzkörner noch einmal.",
     "english":"Please look both ways at the crossing; I'll count the grains of salt again meanwhile."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-berlin-jaywalker-05",
     "text":"Zum Übergang, bitte. Ein shortcut macht die Brezel nicht fresher, nur meine Wegbeschreibung länger.",
     "english":"To the crossing, please. A shortcut doesn't make the pretzel fresher, just my directions longer."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-berlin-jaywalker-06",
     "text":"Bitte nehmen Sie den Übergang; the crumb route dorthin habe ich bereits gedanklich ausgelegt.",
     "english":"Please use the crossing; I've already mentally laid a trail of crumbs leading there."
    })
   ])
  }),
  "germany":Object.freeze({
   "grass":Object.freeze([
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-germany-grass-01",
     "text":"Bitte runter vom Rasen; meine Krümelzählung erfasst keine ganzen Schuhabdrücke.",
     "english":"Off the lawn, please; my crumb count does not include whole footprints."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-germany-grass-02",
     "text":"Die Grünfläche ist kein Brezelloch. Bitte außen herum auf den Gehweg.",
     "english":"The lawn is not a pretzel hole. Please go around it onto the sidewalk."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-germany-grass-03",
     "text":"Zurück auf den Gehweg, bitte. Gras zwischen meinen Krümeln gilt bei mir als zusätzliche Beilage.",
     "english":"Back to the sidewalk, please. Grass among my crumbs counts as an extra side dish to me."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-germany-grass-04",
     "text":"Bitte verlassen Sie den Rasen. Die Kruste bleibt knusprig; den Rasen bitte nicht kneten.",
     "english":"Please leave the lawn. The crust stays crisp; please don't knead the lawn."
    })
   ]),
   "road":Object.freeze([
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-germany-road-01",
     "text":"Runter von der Fahrbahn, bitte. Ich sortiere Salzkörner, keine Stoßstangen.",
     "english":"Off the road, please. I sort grains of salt, not bumpers."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-germany-road-02",
     "text":"Bitte auf den Gehweg. Die Straße ist kein Backblech, auf dem man sich ausbreitet.",
     "english":"Onto the sidewalk, please. The road is not a baking tray you can spread out on."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-germany-road-03",
     "text":"Auf den Gehweg, bitte; das Loch gehört in die Brezel, nicht in den fließenden Verkehr.",
     "english":"Onto the sidewalk, please; the hole belongs in the pretzel, not in moving traffic."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-germany-road-04",
     "text":"Zurück auf den Gehweg. Ich möchte die Krümel im Blick behalten, nicht Ihre Ausweichmanöver zwischen Autos.",
     "english":"Back to the sidewalk. I want to keep track of the crumbs, not your evasive moves between cars."
    })
   ]),
   "jaywalker":Object.freeze([
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-germany-jaywalker-01",
     "text":"Bitte zum Übergang. Die Löcher in meiner Brezel sind keine Lücken im Verkehr.",
     "english":"To the crossing, please. The holes in my pretzel are not gaps in traffic."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-germany-jaywalker-02",
     "text":"Am Übergang erst schauen, dann gehen. Meine Brezel kann warten, auch wenn ich das ungern zugebe.",
     "english":"Check at the crossing before you go. My pretzel can wait, though I don't like admitting it."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-germany-jaywalker-03",
     "text":"Bitte über den Übergang. Verschlungene Wege sind bei mir nur fürs Gebäck vorgesehen.",
     "english":"Please use the crossing. Twisted routes are reserved for pastries as far as I'm concerned."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-germany-jaywalker-04",
     "text":"Bitte am Übergang nach beiden Seiten schauen; ich zähle inzwischen die Salzkörner noch einmal.",
     "english":"Please look both ways at the crossing; I'll count the grains of salt again meanwhile."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-germany-jaywalker-05",
     "text":"Zum Übergang, bitte. Eine Abkürzung macht die Brezel nicht frischer, nur meine Wegbeschreibung länger.",
     "english":"To the crossing, please. A shortcut doesn't make the pretzel fresher, just my directions longer."
    }),
    Object.freeze({
     "id":"crowd-baerbel-brezel-reactive-germany-jaywalker-06",
     "text":"Bitte nehmen Sie den Übergang; ich habe die Krümelroute dorthin bereits gedanklich ausgelegt.",
     "english":"Please use the crossing; I've already mentally laid a trail of crumbs leading there."
    })
   ])
  })
 }),
 "crowd-brigitte-bueroklammer":Object.freeze({
  "berlin":Object.freeze({
   "grass":Object.freeze([
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-berlin-grass-01",
     "text":"Zurück auf den Gehweg. Ihre footprints im Rasen kann ich nicht einfach zusammenklammern.",
     "english":"Back to the sidewalk. I can't just clip your footprints in the lawn together."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-berlin-grass-02",
     "text":"Bitte vom Rasen. Die Grünfläche ist keine paper edge, die ich unter Ihren Schuhen festklemme.",
     "english":"Off the lawn, please. The lawn isn't a paper edge for me to clamp beneath your shoes."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-berlin-grass-03",
     "text":"Zurück auf den Weg. Ich brauche eine straight lawn edge, keinen fold-out attachment.",
     "english":"Back to the path. I need a straight lawn edge, not a fold-out attachment."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-berlin-grass-04",
     "text":"Bitte vom Gras auf den Weg. Meine paperclip hält zwei Blätter zusammen, aber keinen flattened Halm aufrecht.",
     "english":"Off the grass and onto the path, please. My paperclip holds two sheets together, but won't hold flattened grass upright."
    })
   ]),
   "road":Object.freeze([
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-berlin-road-01",
     "text":"Runter von der Fahrbahn, bitte. Eine paperclip verbindet Blätter; Sie müssen keine cars zusammenhalten.",
     "english":"Off the road, please. A paperclip joins sheets; you don't need to hold cars together."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-berlin-road-02",
     "text":"Bitte zurück auf den Gehweg. Eine loose page gehört festgeklemmt, ein Fußgänger nicht zwischen bumpers.",
     "english":"Back to the sidewalk, please. A loose page should be clamped in place, not a pedestrian between bumpers."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-berlin-road-03",
     "text":"Bitte verlassen Sie die Fahrbahn. Ihr Standort ist ein loose attachment; befestigen Sie ihn gedanklich am Gehweg.",
     "english":"Please leave the road. Your location is a loose attachment; mentally fasten it to the sidewalk."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-berlin-road-04",
     "text":"Hier ist kein fastening margin. Bitte runter von der Fahrbahn; loose ends werden auf dem Gehweg besprochen.",
     "english":"No fastening margin here. Off the road, please; loose ends are discussed on the sidewalk."
    })
   ]),
   "jaywalker":Object.freeze([
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-berlin-jaywalker-01",
     "text":"Nehmen Sie den Übergang. Er connects die Seiten; ausnahmsweise muss ich nichts zusammenklammern.",
     "english":"Use the crossing. It connects the sides; for once I don't have to clip anything together."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-berlin-jaywalker-02",
     "text":"Bitte am Übergang erst schauen. Ich kann einen missing glance nicht hinten anheften.",
     "english":"Please look first at the crossing. I can't attach a missing glance afterwards."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-berlin-jaywalker-03",
     "text":"Zum Übergang, bitte. Ein gap zwischen Autos ist noch keine neatly fastened Verbindung.",
     "english":"To the crossing, please. A gap between cars is not a neatly fastened connection."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-berlin-jaywalker-04",
     "text":"Erst am Übergang den Verkehr prüfen. Eine paperclip hält Ihre impatience nicht am Bordstein fest.",
     "english":"Check the traffic at the crossing first. A paperclip won't pin your impatience to the curb."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-berlin-jaywalker-05",
     "text":"Bitte den Übergang benutzen. Zwei road sides lose übereinanderzulegen ergibt noch keinen orderly path.",
     "english":"Please use the crossing. Loosely stacking two sides of a road doesn't make an orderly path."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-berlin-jaywalker-06",
     "text":"Am Übergang bitte in beide Richtungen schauen. The second side gehört auch unter die Klammer.",
     "english":"Please look both ways at the crossing. The second side belongs under the clip too."
    })
   ])
  }),
  "germany":Object.freeze({
   "grass":Object.freeze([
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-germany-grass-01",
     "text":"Zurück auf den Gehweg. Ich kann Ihre Schuhabdrücke im Rasen nicht einfach zusammenklammern.",
     "english":"Back to the sidewalk. I can't just clip your footprints in the lawn together."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-germany-grass-02",
     "text":"Bitte vom Rasen. Die Grünfläche ist keine Papierkante, die ich unter Ihren Schuhen festklemme.",
     "english":"Off the lawn, please. The lawn isn't a paper edge for me to clamp beneath your shoes."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-germany-grass-03",
     "text":"Zurück auf den Weg. Ich brauche eine gerade Rasenkante, keinen aufklappbaren Anhang.",
     "english":"Back to the path. I need a straight lawn edge, not a fold-out attachment."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-germany-grass-04",
     "text":"Bitte vom Gras auf den Weg. Meine Büroklammer hält zwei Blätter zusammen, aber keinen plattgetretenen Halm aufrecht.",
     "english":"Off the grass and onto the path, please. My paperclip holds two sheets together, but won't hold flattened grass upright."
    })
   ]),
   "road":Object.freeze([
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-germany-road-01",
     "text":"Runter von der Fahrbahn, bitte. Eine Büroklammer verbindet Blätter; Sie müssen keine Autos zusammenhalten.",
     "english":"Off the road, please. A paperclip joins sheets; you don't need to hold cars together."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-germany-road-02",
     "text":"Bitte zurück auf den Gehweg. Eine lose Seite gehört festgeklemmt, ein Fußgänger nicht zwischen Stoßstangen.",
     "english":"Back to the sidewalk, please. A loose page should be clamped in place, not a pedestrian between bumpers."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-germany-road-03",
     "text":"Bitte verlassen Sie die Fahrbahn. Ihr Standort ist ein loser Anhang; befestigen Sie ihn gedanklich am Gehweg.",
     "english":"Please leave the road. Your location is a loose attachment; mentally fasten it to the sidewalk."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-germany-road-04",
     "text":"Hier ist kein Heftrand. Bitte runter von der Fahrbahn; lose Enden werden auf dem Gehweg besprochen.",
     "english":"No fastening margin here. Off the road, please; loose ends are discussed on the sidewalk."
    })
   ]),
   "jaywalker":Object.freeze([
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-germany-jaywalker-01",
     "text":"Nehmen Sie den Übergang. Er verbindet die Seiten; ausnahmsweise muss ich nichts zusammenklammern.",
     "english":"Use the crossing. It connects the sides; for once I don't have to clip anything together."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-germany-jaywalker-02",
     "text":"Bitte am Übergang erst schauen. Ich kann einen fehlenden Blick nicht hinten anheften.",
     "english":"Please look first at the crossing. I can't attach a missing glance afterwards."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-germany-jaywalker-03",
     "text":"Zum Übergang, bitte. Eine Lücke zwischen Autos ist noch keine sauber geheftete Verbindung.",
     "english":"To the crossing, please. A gap between cars is not a neatly fastened connection."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-germany-jaywalker-04",
     "text":"Erst am Übergang den Verkehr prüfen. Eine Büroklammer hält Ihre Ungeduld nicht am Bordstein fest.",
     "english":"Check the traffic at the crossing first. A paperclip won't pin your impatience to the curb."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-germany-jaywalker-05",
     "text":"Bitte den Übergang benutzen. Zwei Straßenseiten lose übereinanderzulegen ergibt noch keinen geordneten Weg.",
     "english":"Please use the crossing. Loosely stacking two sides of a road doesn't make an orderly path."
    }),
    Object.freeze({
     "id":"crowd-brigitte-bueroklammer-reactive-germany-jaywalker-06",
     "text":"Am Übergang bitte in beide Richtungen schauen. Die zweite Seite gehört auch unter die Klammer.",
     "english":"Please look both ways at the crossing. The second side belongs under the clip too."
    })
   ])
  })
 }),
 "crowd-elfriede-eingabe":Object.freeze({
  "berlin":Object.freeze({
   "grass":Object.freeze([
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-berlin-grass-01",
     "text":"Bitte vom Rasen herunter. Ihr Schritt ist saved, aber von mir noch lange nicht accepted.",
     "english":"Off the lawn, please. Your step is saved, but it is far from accepted by me."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-berlin-grass-02",
     "text":"Zurück auf den Gehweg, bitte. Die Grünfläche ist kein button, auch nicht mit two feet.",
     "english":"Back to the sidewalk, please. The lawn isn't a button, not even with two feet."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-berlin-grass-03",
     "text":"Bitte verlassen Sie den Rasen. Für diesen detour fehlt mir immer noch die printed confirmation.",
     "english":"Please leave the lawn. I'm still missing the printed confirmation for this detour."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-berlin-grass-04",
     "text":"Auf den Weg zurück, bitte. Repeated steps aufs Gras sind noch kein valid double click.",
     "english":"Back to the path, please. Repeated steps onto grass don't amount to a valid double click."
    })
   ]),
   "road":Object.freeze([
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-berlin-road-01",
     "text":"Bitte runter von der Fahrbahn. Ihre Ankunft ist not submitted yet; bleiben Sie deshalb nicht zwischen Autos stehen.",
     "english":"Off the road, please. Your arrival hasn't been submitted yet; don't stand between cars because of that."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-berlin-road-02",
     "text":"Zurück auf den Gehweg. Die Autos warten nicht darauf, dass ich Ihre position in writing bestätige.",
     "english":"Back to the sidewalk. The cars won't wait for me to confirm your position in writing."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-berlin-road-03",
     "text":"Bitte verlassen Sie die Fahrbahn. Ich finde hier keinen button, mit dem sich der traffic anhalten lässt.",
     "english":"Please leave the road. I can't find a button here that stops the traffic."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-berlin-road-04",
     "text":"Auf den Gehweg, bitte. Ihre Bewegung wurde recorded; die Fahrbahn braucht deshalb keinen permanent entry.",
     "english":"Onto the sidewalk, please. Your movement was recorded; that doesn't mean the road needs a permanent entry."
    })
   ]),
   "jaywalker":Object.freeze([
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-berlin-jaywalker-01",
     "text":"Bitte zum Übergang. Der shortest route ist nur preselected, noch nicht von mir bestätigt.",
     "english":"To the crossing, please. The shortest route is merely preselected, not yet confirmed by me."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-berlin-jaywalker-02",
     "text":"Am Übergang erst schauen, dann gehen. Den missing glance kann ich nicht nachträglich uploaden.",
     "english":"Look first at the crossing, then go. I can't upload the missing glance afterwards."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-berlin-jaywalker-03",
     "text":"Bitte benutzen Sie den Übergang. Für Ihren first step fehlt mir die confirmation auf Papier.",
     "english":"Please use the crossing. I'm missing the paper confirmation for your first step."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-berlin-jaywalker-04",
     "text":"Zum Übergang, bitte. Ein imagined mouse click auf die andere Straßenseite reicht mir als input nicht.",
     "english":"To the crossing, please. An imagined mouse click on the other side of the road isn't enough input for me."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-berlin-jaywalker-05",
     "text":"Bitte am Übergang den Verkehr prüfen. Saved ist Ihr Ziel; submitted werden sollen nicht Ihre Schuhe.",
     "english":"Please check the traffic at the crossing. Your destination is saved; your shoes aren't supposed to be submitted."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-berlin-jaywalker-06",
     "text":"Bleiben Sie zum Prüfen am Übergang. Auch ein double click ersetzt nicht den Blick nach both sides.",
     "english":"Pause at the crossing to check. Even a double click doesn't replace looking both ways."
    })
   ])
  }),
  "germany":Object.freeze({
   "grass":Object.freeze([
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-germany-grass-01",
     "text":"Bitte vom Rasen herunter. Ihr Schritt ist gespeichert, aber von mir noch lange nicht angenommen.",
     "english":"Off the lawn, please. Your step is saved, but it is far from accepted by me."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-germany-grass-02",
     "text":"Zurück auf den Gehweg, bitte. Die Grünfläche ist keine Schaltfläche, auch nicht mit zwei Füßen.",
     "english":"Back to the sidewalk, please. The lawn isn't a button, not even with two feet."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-germany-grass-03",
     "text":"Bitte verlassen Sie den Rasen. Für diesen Umweg fehlt mir immer noch die ausgedruckte Bestätigung.",
     "english":"Please leave the lawn. I'm still missing the printed confirmation for this detour."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-germany-grass-04",
     "text":"Auf den Weg zurück, bitte. Wiederholte Schritte aufs Gras sind noch kein gültiger Doppelklick.",
     "english":"Back to the path, please. Repeated steps onto grass don't amount to a valid double click."
    })
   ]),
   "road":Object.freeze([
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-germany-road-01",
     "text":"Bitte runter von der Fahrbahn. Ihre Ankunft ist noch nicht abgeschickt; bleiben Sie deshalb nicht zwischen Autos stehen.",
     "english":"Off the road, please. Your arrival hasn't been submitted yet; don't stand between cars because of that."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-germany-road-02",
     "text":"Zurück auf den Gehweg. Die Autos warten nicht darauf, dass ich Ihre Position schriftlich bestätige.",
     "english":"Back to the sidewalk. The cars won't wait for me to confirm your position in writing."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-germany-road-03",
     "text":"Bitte verlassen Sie die Fahrbahn. Ich finde hier keine Schaltfläche, mit der sich der Verkehr anhalten lässt.",
     "english":"Please leave the road. I can't find a button here that stops the traffic."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-germany-road-04",
     "text":"Auf den Gehweg, bitte. Ihre Bewegung wurde erfasst; die Fahrbahn braucht deshalb keinen dauerhaften Eintrag.",
     "english":"Onto the sidewalk, please. Your movement was recorded; that doesn't mean the road needs a permanent entry."
    })
   ]),
   "jaywalker":Object.freeze([
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-germany-jaywalker-01",
     "text":"Bitte zum Übergang. Der kürzeste Weg ist nur vorausgewählt, noch nicht von mir bestätigt.",
     "english":"To the crossing, please. The shortest route is merely preselected, not yet confirmed by me."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-germany-jaywalker-02",
     "text":"Am Übergang erst schauen, dann gehen. Den fehlenden Blick kann ich nicht nachträglich hochladen.",
     "english":"Look first at the crossing, then go. I can't upload the missing glance afterwards."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-germany-jaywalker-03",
     "text":"Bitte benutzen Sie den Übergang. Für Ihren ersten Schritt fehlt mir die Bestätigung auf Papier.",
     "english":"Please use the crossing. I'm missing the paper confirmation for your first step."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-germany-jaywalker-04",
     "text":"Zum Übergang, bitte. Ein gedachter Mausklick auf die andere Straßenseite reicht mir als Eingabe nicht.",
     "english":"To the crossing, please. An imagined mouse click on the other side of the road isn't enough input for me."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-germany-jaywalker-05",
     "text":"Bitte am Übergang den Verkehr prüfen. Gespeichert ist Ihr Ziel; abgeschickt werden sollen nicht Ihre Schuhe.",
     "english":"Please check the traffic at the crossing. Your destination is saved; your shoes aren't supposed to be submitted."
    }),
    Object.freeze({
     "id":"crowd-elfriede-eingabe-reactive-germany-jaywalker-06",
     "text":"Bleiben Sie zum Prüfen am Übergang. Auch ein Doppelklick ersetzt nicht den Blick nach beiden Seiten.",
     "english":"Pause at the crossing to check. Even a double click doesn't replace looking both ways."
    })
   ])
  })
 }),
 "crowd-guenther-gartenzaun":Object.freeze({
  "berlin":Object.freeze({
   "grass":Object.freeze([
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-berlin-grass-01",
     "text":"Back auf den Weg! Nur weil hier no fence steht, ist das noch lange keine Einladung.",
     "english":"Back onto the path! Just because there is no fence here does not make it an invitation."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-berlin-grass-02",
     "text":"Raus aus dem Grün! Your shadow ist schon drüben, jetzt müssen nicht auch noch die Schuhe follow.",
     "english":"Out of the greenery! Your shadow is already over there; now your shoes do not need to follow as well."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-berlin-grass-03",
     "text":"Back auf den Gehweg! Meine imaginary fence line braucht kein gate; der Rasen ist trotzdem no shortcut.",
     "english":"Back onto the pavement! My imaginary fence line needs no gate; the lawn is still no shortcut."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-berlin-grass-04",
     "text":"Die Wiese is not a second entrance. Nehmen Sie den Weg, bevor Ihr Besuch hier Wurzeln schlägt.",
     "english":"The lawn is not a second entrance. Take the path before your visit puts down roots here."
    })
   ]),
   "road":Object.freeze([
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-berlin-road-01",
     "text":"Off the Fahrbahn! Die Bordsteinkante is a boundary, keine unverbindliche Empfehlung.",
     "english":"Off the carriageway! The kerb is a boundary, not a nonbinding recommendation."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-berlin-road-02",
     "text":"Back auf den Gehweg! Autos don't stop, bloß weil Sie da gerade Ihr Revier abstecken.",
     "english":"Back onto the pavement! Cars do not stop just because you are marking out your territory there."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-berlin-road-03",
     "text":"Off the Fahrbahn! In meinem imaginary Revier bleibt through traffic auf Rädern und Sie auf dem Gehweg.",
     "english":"Off the carriageway! In my imaginary territory, through traffic stays on wheels and you stay on the pavement."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-berlin-road-04",
     "text":"Out of the Straße! Selbst mein Gartentor stays on seiner Seite, und das hat Scharniere.",
     "english":"Out of the road! Even my garden gate stays on its own side, and that has hinges."
    })
   ]),
   "jaywalker":Object.freeze([
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-berlin-jaywalker-01",
     "text":"Look before dem Überqueren! Ein Bordstein is not a garden gate, durch das man einfach ungefragt marschiert.",
     "english":"Look before crossing! A kerb is not a garden gate that you simply march through without asking."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-berlin-jaywalker-02",
     "text":"To the Übergang! Die andere Straßenseite isn't moving away, während Sie den ordentlichen Zugang suchen.",
     "english":"To the crossing! The other side of the road is not moving away while you look for the proper entrance."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-berlin-jaywalker-03",
     "text":"First links und rechts schauen, then hinüber. Mein Zaunpfosten hat mehr Überblick, und der steht fest.",
     "english":"First look left and right, then cross. My fencepost has a better overview, and it is fixed in place."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-berlin-jaywalker-04",
     "text":"Use den Übergang! Die Straße is not a hedge, durch die man mal eben eine Lücke sucht.",
     "english":"Use the crossing! The road is not a hedge where you just look for a gap to squeeze through."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-berlin-jaywalker-05",
     "text":"Wait und check den Verkehr! Ihre Abkürzung endet not automatically vor meiner Zuständigkeit.",
     "english":"Wait and check the traffic! Your shortcut does not automatically end before my jurisdiction begins."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-berlin-jaywalker-06",
     "text":"Drüben stays drüben auch später. Erst am Übergang schauen, then dürfen Ihre Schuhe das Gebiet wechseln.",
     "english":"The other side will still be there later. Look at the crossing first; then your shoes may change territory."
    })
   ])
  }),
  "germany":Object.freeze({
   "grass":Object.freeze([
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-germany-grass-01",
     "text":"Zurück auf den Weg! Nur weil hier kein Zaun steht, ist das noch lange keine Einladung.",
     "english":"Back onto the path! Just because there is no fence here does not make it an invitation."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-germany-grass-02",
     "text":"Raus aus dem Grün! Ihr Schatten ist schon drüben, jetzt müssen nicht auch noch die Schuhe nach.",
     "english":"Out of the greenery! Your shadow is already over there; now your shoes do not need to follow as well."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-germany-grass-03",
     "text":"Auf den Gehweg! Meine gedachte Zaunlinie braucht kein Tor; der Rasen ist trotzdem keine Abkürzung.",
     "english":"Back onto the pavement! My imaginary fence line needs no gate; the lawn is still no shortcut."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-germany-grass-04",
     "text":"Die Wiese ist kein zweiter Eingang. Nehmen Sie den Weg, bevor Ihr Besuch hier Wurzeln schlägt.",
     "english":"The lawn is not a second entrance. Take the path before your visit puts down roots here."
    })
   ]),
   "road":Object.freeze([
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-germany-road-01",
     "text":"Runter von der Fahrbahn! Die Bordsteinkante ist eine Grenze, keine unverbindliche Empfehlung.",
     "english":"Off the carriageway! The kerb is a boundary, not a nonbinding recommendation."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-germany-road-02",
     "text":"Zurück auf den Gehweg! Autos halten nicht an, bloß weil Sie da gerade Ihr Revier abstecken.",
     "english":"Back onto the pavement! Cars do not stop just because you are marking out your territory there."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-germany-road-03",
     "text":"Runter von der Fahrbahn! In meinem gedachten Revier bleibt der Durchgangsverkehr auf Rädern und Sie auf dem Gehweg.",
     "english":"Off the carriageway! In my imaginary territory, through traffic stays on wheels and you stay on the pavement."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-germany-road-04",
     "text":"Aus der Straße raus! Selbst mein Gartentor bleibt auf seiner Seite, und das hat Scharniere.",
     "english":"Out of the road! Even my garden gate stays on its own side, and that has hinges."
    })
   ]),
   "jaywalker":Object.freeze([
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-germany-jaywalker-01",
     "text":"Vor dem Überqueren schauen! Ein Bordstein ist kein Gartentor, durch das man einfach ungefragt marschiert.",
     "english":"Look before crossing! A kerb is not a garden gate that you simply march through without asking."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-germany-jaywalker-02",
     "text":"Zum Übergang! Die andere Straßenseite zieht nicht weg, während Sie den ordentlichen Zugang suchen.",
     "english":"To the crossing! The other side of the road is not moving away while you look for the proper entrance."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-germany-jaywalker-03",
     "text":"Erst links und rechts schauen, dann hinüber. Mein Zaunpfosten hat mehr Überblick, und der steht fest.",
     "english":"First look left and right, then cross. My fencepost has a better overview, and it is fixed in place."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-germany-jaywalker-04",
     "text":"Benutzen Sie den Übergang! Die Straße ist keine Hecke, durch die man mal eben eine Lücke sucht.",
     "english":"Use the crossing! The road is not a hedge where you just look for a gap to squeeze through."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-germany-jaywalker-05",
     "text":"Warten Sie und prüfen Sie den Verkehr! Ihre Abkürzung endet nicht automatisch vor meiner Zuständigkeit.",
     "english":"Wait and check the traffic! Your shortcut does not automatically end before my jurisdiction begins."
    }),
    Object.freeze({
     "id":"crowd-guenther-gartenzaun-reactive-germany-jaywalker-06",
     "text":"Drüben ist auch noch später drüben. Erst am Übergang schauen, dann dürfen Ihre Schuhe das Gebiet wechseln.",
     "english":"The other side will still be there later. Look at the crossing first; then your shoes may change territory."
    })
   ])
  })
 }),
 "crowd-hildegard-brotzeit":Object.freeze({
  "berlin":Object.freeze({
   "grass":Object.freeze([
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-berlin-grass-01",
     "text":"Please zurück auf den Weg. Eine snack break macht aus der Wiese noch keine ausgelegte Serviette.",
     "english":"Please return to the path. A snack break does not turn the lawn into a napkin laid out for you."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-berlin-grass-02",
     "text":"Off the Rasen, bitte. In meiner Pausenordnung steht Brotzeit, not Schuhputzen vor dem ersten Bissen.",
     "english":"Off the lawn, please. My break schedule says snack time, not cleaning shoes before the first bite."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-berlin-grass-03",
     "text":"Der Senf waits for die nächste Pause. Sie warten bitte on the path, nicht zwischen den Grashalmen.",
     "english":"The mustard is waiting for the next break. Please wait on the path, not among the blades of grass."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-berlin-grass-04",
     "text":"Die Serviette stays clean, die Wiese unbetreten. Kommen Sie on the path, dann besprechen wir die Pause.",
     "english":"The napkin stays clean and the lawn untrodden. Come onto the path, then we can discuss the break."
    })
   ]),
   "road":Object.freeze([
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-berlin-road-01",
     "text":"Please von der Fahrbahn auf den Gehweg. Die Pause starts beim Brot, not zwischen vorbeifahrenden Autos.",
     "english":"Please move from the carriageway onto the pavement. The break begins with bread, not between passing cars."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-berlin-road-02",
     "text":"Auf dem Gehweg lässt sich warten. Die Fahrbahn is no place für eine extended Kaffeepause.",
     "english":"You can wait on the pavement. The carriageway is no place for an extended coffee break."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-berlin-road-03",
     "text":"First die Straße verlassen, then auspacken. Ihre Brotzeit braucht keine Begleitung aus Hupen.",
     "english":"First leave the road, then unpack. Your snack break does not need an accompaniment of car horns."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-berlin-road-04",
     "text":"Back auf den Gehweg, bitte. Der Senf can wait, der Verkehr fährt trotzdem weiter.",
     "english":"Back onto the pavement, please. The mustard can wait; the traffic keeps moving regardless."
    })
   ]),
   "jaywalker":Object.freeze([
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-berlin-jaywalker-01",
     "text":"First am Übergang schauen, then gehen. Ich unterbreche meine Brotzeit ungern für Ihren shortcut.",
     "english":"Look at the crossing first, then walk. I would rather not interrupt my snack break for your shortcut."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-berlin-jaywalker-02",
     "text":"Please check den Verkehr. Auch vor dem second bite schaut man, was noch im Weg ist.",
     "english":"Please check the traffic. Even before the second bite, you look to see what is still in the way."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-berlin-jaywalker-03",
     "text":"Take den Übergang. A little waiting passt noch zwischen Brot und Senf.",
     "english":"Take the crossing. A little waiting still fits between the bread and the mustard."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-berlin-jaywalker-04",
     "text":"Look links, look rechts, Brotzeit later. Diese Reihenfolge schmeckt mir deutlich besser.",
     "english":"Look left, look right, snack time later. That order tastes much better to me."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-berlin-jaywalker-05",
     "text":"Wait am Übergang auf eine safe opportunity. Meine Pausenglocke hält keine Autos an.",
     "english":"Wait at the crossing for a safe opportunity. My break bell does not stop cars."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-berlin-jaywalker-06",
     "text":"First den Verkehr checken, then hinüber und weiteressen. Die Serviette is not ein Fähnchen zum Anhalten.",
     "english":"First check the traffic, then cross and carry on eating. The napkin is not a little flag for stopping traffic."
    })
   ])
  }),
  "germany":Object.freeze({
   "grass":Object.freeze([
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-germany-grass-01",
     "text":"Bitte zurück auf den Weg. Eine Brotzeitpause macht aus der Wiese noch keine ausgelegte Serviette.",
     "english":"Please return to the path. A snack break does not turn the lawn into a napkin laid out for you."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-germany-grass-02",
     "text":"Runter vom Rasen, bitte. In meiner Pausenordnung steht Brotzeit, nicht Schuhputzen vor dem ersten Bissen.",
     "english":"Off the lawn, please. My break schedule says snack time, not cleaning shoes before the first bite."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-germany-grass-03",
     "text":"Der Senf wartet auf die nächste Pause. Sie warten bitte auf dem Weg, nicht zwischen den Grashalmen.",
     "english":"The mustard is waiting for the next break. Please wait on the path, not among the blades of grass."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-germany-grass-04",
     "text":"Die Serviette bleibt sauber, die Wiese unbetreten. Kommen Sie auf den Weg, dann besprechen wir die Pause.",
     "english":"The napkin stays clean and the lawn untrodden. Come onto the path, then we can discuss the break."
    })
   ]),
   "road":Object.freeze([
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-germany-road-01",
     "text":"Bitte von der Fahrbahn auf den Gehweg. Die Pause beginnt beim Brot, nicht zwischen vorbeifahrenden Autos.",
     "english":"Please move from the carriageway onto the pavement. The break begins with bread, not between passing cars."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-germany-road-02",
     "text":"Auf dem Gehweg lässt sich warten. Die Fahrbahn ist kein Platz für eine verlängerte Kaffeepause.",
     "english":"You can wait on the pavement. The carriageway is no place for an extended coffee break."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-germany-road-03",
     "text":"Erst die Straße verlassen, dann auspacken. Ihre Brotzeit braucht keine Begleitung aus Hupen.",
     "english":"First leave the road, then unpack. Your snack break does not need an accompaniment of car horns."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-germany-road-04",
     "text":"Zurück auf den Gehweg, bitte. Der Senf kann warten, der Verkehr fährt trotzdem weiter.",
     "english":"Back onto the pavement, please. The mustard can wait; the traffic keeps moving regardless."
    })
   ]),
   "jaywalker":Object.freeze([
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-germany-jaywalker-01",
     "text":"Erst am Übergang schauen, dann gehen. Ich unterbreche meine Brotzeit ungern für Ihre Abkürzung.",
     "english":"Look at the crossing first, then walk. I would rather not interrupt my snack break for your shortcut."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-germany-jaywalker-02",
     "text":"Bitte prüfen Sie den Verkehr. Auch vor dem zweiten Bissen schaut man, was noch im Weg ist.",
     "english":"Please check the traffic. Even before the second bite, you look to see what is still in the way."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-germany-jaywalker-03",
     "text":"Nehmen Sie den Übergang. Ein bisschen Warten passt noch zwischen Brot und Senf.",
     "english":"Take the crossing. A little waiting still fits between the bread and the mustard."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-germany-jaywalker-04",
     "text":"Links schauen, rechts schauen, Brotzeit später. Diese Reihenfolge schmeckt mir deutlich besser.",
     "english":"Look left, look right, snack time later. That order tastes much better to me."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-germany-jaywalker-05",
     "text":"Warten Sie am Übergang auf eine sichere Gelegenheit. Meine Pausenglocke hält keine Autos an.",
     "english":"Wait at the crossing for a safe opportunity. My break bell does not stop cars."
    }),
    Object.freeze({
     "id":"crowd-hildegard-brotzeit-reactive-germany-jaywalker-06",
     "text":"Erst Verkehr prüfen, dann hinüber und weiteressen. Die Serviette ist kein Fähnchen zum Anhalten.",
     "english":"First check the traffic, then cross and carry on eating. The napkin is not a little flag for stopping traffic."
    })
   ])
  })
 }),
 "crowd-irmgard-aktenordner":Object.freeze({
  "berlin":Object.freeze({
   "grass":Object.freeze([
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-berlin-grass-01",
     "text":"Please vom Rasen auf den Weg. Ich file Ihre Schritte unter Gehweg, not unter Grünanlage.",
     "english":"Please leave the lawn for the path. I file your footsteps under pavement, not green space."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-berlin-grass-02",
     "text":"Die Wiese is not a filing surface. Nehmen Sie Ihre Schuhe bitte wieder mit auf den Gehweg.",
     "english":"The lawn is not a filing surface. Please take your shoes back onto the pavement."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-berlin-grass-03",
     "text":"Back auf die Pflastersteine. Gras im Vorgang müsste ich sonst unter Garten und Gangart twice eintragen.",
     "english":"Back onto the paving stones. Otherwise I would have to enter grass in the case twice, under garden and gait."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-berlin-grass-04",
     "text":"Please leave den Rasen. Meine three copies sehen übereinstimmend einen Aufenthalt auf dem Gehweg vor.",
     "english":"Please leave the lawn. All three of my copies agree that you should be on the pavement."
    })
   ]),
   "road":Object.freeze([
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-berlin-road-01",
     "text":"Please switch auf den Gehweg. Fahrbahn und Fußweg stehen in meinem Ordner unter different tabs.",
     "english":"Please move onto the pavement. The carriageway and footpath appear under different tabs in my binder."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-berlin-road-02",
     "text":"Out of the Fahrbahn, bitte. Einen Menschen zwischen Autos kann ich unter no suitable keyword ablegen.",
     "english":"Off the carriageway, please. I cannot file a person between cars under any suitable keyword."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-berlin-road-03",
     "text":"Der Gehweg is your filing position. Auf der Fahrbahn fehlen mir für Sie die passenden Trennblätter.",
     "english":"The pavement is your filing position. On the carriageway, I do not have the right dividers for you."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-berlin-road-04",
     "text":"Please leave die Straße. Der Ordner ist still open, aber der Verkehr wartet deshalb nicht.",
     "english":"Please leave the road. The binder is still open, but the traffic does not wait because of that."
    })
   ]),
   "jaywalker":Object.freeze([
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-berlin-jaywalker-01",
     "text":"First schauen, then überqueren. Im Register kommt checking vor completion, unabhängig vom Alphabet.",
     "english":"First look, then cross. In the register, inspection comes before completion, regardless of the alphabet."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-berlin-jaywalker-02",
     "text":"Please zum Übergang. Your shortcut passt weder ins Straßenregister noch in die vorhandenen three copies.",
     "english":"Please go to the crossing. Your shortcut fits neither the street register nor the three existing copies."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-berlin-jaywalker-03",
     "text":"Check beide Richtungen. Eine unread Straßenseite ist wie eine ausgelassene Seite im Ordner.",
     "english":"Check both directions. An unread side of the road is like a page skipped in the binder."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-berlin-jaywalker-04",
     "text":"Take den Übergang und look vorher. Ich möchte Ihre Ankunft unter Erledigt ablegen.",
     "english":"Use the crossing and look first. I would like to file your arrival under Completed."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-berlin-jaywalker-05",
     "text":"Check den Verkehr, bevor Sie hinübergehen. Ich sortiere nach Alphabet, die Autos leider nicht.",
     "english":"Check the traffic before you cross. I sort alphabetically; unfortunately, the cars do not."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-berlin-jaywalker-06",
     "text":"Use den Übergang. Das ist die right place im Vorgang, auch ohne farbiges Registerblatt.",
     "english":"Use the crossing. That is the right place in the case, even without a colored index tab."
    })
   ])
  }),
  "germany":Object.freeze({
   "grass":Object.freeze([
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-germany-grass-01",
     "text":"Bitte vom Rasen auf den Weg. Ich führe Ihre Schritte unter Gehweg, nicht unter Grünanlage.",
     "english":"Please leave the lawn for the path. I file your footsteps under pavement, not green space."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-germany-grass-02",
     "text":"Die Wiese ist keine Ablagefläche. Nehmen Sie Ihre Schuhe bitte wieder mit auf den Gehweg.",
     "english":"The lawn is not a filing surface. Please take your shoes back onto the pavement."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-germany-grass-03",
     "text":"Zurück auf die Pflastersteine. Gras im Vorgang müsste ich sonst unter Garten und Gangart doppelt eintragen.",
     "english":"Back onto the paving stones. Otherwise I would have to enter grass in the case twice, under garden and gait."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-germany-grass-04",
     "text":"Verlassen Sie bitte den Rasen. Meine drei Ausfertigungen sehen übereinstimmend einen Aufenthalt auf dem Gehweg vor.",
     "english":"Please leave the lawn. All three of my copies agree that you should be on the pavement."
    })
   ]),
   "road":Object.freeze([
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-germany-road-01",
     "text":"Bitte auf den Gehweg wechseln. Fahrbahn und Fußweg stehen in meinem Ordner unter verschiedenen Registern.",
     "english":"Please move onto the pavement. The carriageway and footpath appear under different tabs in my binder."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-germany-road-02",
     "text":"Raus aus der Fahrbahn, bitte. Einen Menschen zwischen Autos kann ich unter keinem passenden Stichwort ablegen.",
     "english":"Off the carriageway, please. I cannot file a person between cars under any suitable keyword."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-germany-road-03",
     "text":"Der Gehweg ist Ihre Ablageposition. Auf der Fahrbahn fehlen mir für Sie die passenden Trennblätter.",
     "english":"The pavement is your filing position. On the carriageway, I do not have the right dividers for you."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-germany-road-04",
     "text":"Bitte verlassen Sie die Straße. Der Ordner liegt noch offen, aber der Verkehr wartet deshalb nicht.",
     "english":"Please leave the road. The binder is still open, but the traffic does not wait because of that."
    })
   ]),
   "jaywalker":Object.freeze([
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-germany-jaywalker-01",
     "text":"Erst schauen, dann überqueren. Im Register kommt die Prüfung vor der Erledigung, unabhängig vom Alphabet.",
     "english":"First look, then cross. In the register, inspection comes before completion, regardless of the alphabet."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-germany-jaywalker-02",
     "text":"Bitte zum Übergang. Ihre Abkürzung passt weder ins Straßenregister noch in die vorhandenen drei Ausfertigungen.",
     "english":"Please go to the crossing. Your shortcut fits neither the street register nor the three existing copies."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-germany-jaywalker-03",
     "text":"Prüfen Sie beide Richtungen. Eine ungelesene Straßenseite ist wie eine ausgelassene Seite im Ordner.",
     "english":"Check both directions. An unread side of the road is like a page skipped in the binder."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-germany-jaywalker-04",
     "text":"Nehmen Sie den Übergang und schauen Sie vorher. Ich möchte Ihre Ankunft unter Erledigt ablegen.",
     "english":"Use the crossing and look first. I would like to file your arrival under Completed."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-germany-jaywalker-05",
     "text":"Prüfen Sie den Verkehr, bevor Sie hinübergehen. Ich sortiere nach Alphabet, die Autos leider nicht.",
     "english":"Check the traffic before you cross. I sort alphabetically; unfortunately, the cars do not."
    }),
    Object.freeze({
     "id":"crowd-irmgard-aktenordner-reactive-germany-jaywalker-06",
     "text":"Benutzen Sie den Übergang. Das ist die richtige Stelle im Vorgang, auch ohne farbiges Registerblatt.",
     "english":"Use the crossing. That is the right place in the case, even without a colored index tab."
    })
   ])
  })
 }),
 "crowd-klaus-dieter-knoedel":Object.freeze({
  "berlin":Object.freeze({
   "grass":Object.freeze([
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-berlin-grass-01",
     "text":"Der Rasen ist not a herb garnish! Zurück auf den Gehweg, bevor your shoes das Rezept ändern.",
     "english":"The lawn is not a herb garnish! Back onto the pavement before your shoes change the recipe."
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-berlin-grass-02",
     "text":"Für your green garnish visit fehlt Formblatt K sieben. Den Gehweg benutzen, please!",
     "english":"Your visit to the green garnish is missing form K seven. Use the pavement, please!"
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-berlin-grass-03",
     "text":"Your Sohlen knead hier den falschen Teig! Vom Rasen runter; the Gehweg ist bereits portioniert.",
     "english":"Your soles are kneading the wrong dough here! Off the lawn; the pavement is already portioned."
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-berlin-grass-04",
     "text":"Die Halme sind no sauce bed für Ihre Füße. Auf den Gehweg, the plating inspection läuft noch!",
     "english":"The blades are no sauce bed for your feet. Onto the pavement; the plating inspection is still running!"
    })
   ]),
   "road":Object.freeze([
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-berlin-road-01",
     "text":"Die Fahrbahn ist not a serving plate! Vom Asphalt runter, bevor someone Ihre Reihenfolge überholt.",
     "english":"The carriageway is not a serving plate! Off the tarmac before someone overtakes your serving order."
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-berlin-road-02",
     "text":"Sie stehen in the gravy flow! Auf den Gehweg; die Autos warten not auf Formblatt K sieben.",
     "english":"You are standing in the gravy flow! Onto the pavement; cars do not wait for form K seven."
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-berlin-road-03",
     "text":"My round Teller hat auch einen Rand! Auf den Gehweg; die Fahrbahn ist not für your feet angerichtet.",
     "english":"My round plate has an edge too! Onto the pavement; the carriageway is not laid out for your feet."
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-berlin-road-04",
     "text":"Auf der Fahrbahn fehlt your standing position die Tellerfreigabe! Zurück auf den Gehweg, the dumpling file ist noch offen.",
     "english":"Your position on the carriageway lacks plate approval! Back onto the pavement; the dumpling file is still open."
    })
   ]),
   "jaywalker":Object.freeze([
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-berlin-jaywalker-01",
     "text":"Vor dem crossing erst schauen! Der Zebrastreifen ist the designated plating area, nicht diese beliebige Stelle.",
     "english":"Look before crossing! The pedestrian crossing is the designated plating area, not this arbitrary spot."
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-berlin-jaywalker-02",
     "text":"Erst check the traffic, dann am Zebrastreifen rüber! Einen Knödel wirft man auch not ungeprüft über den Teller.",
     "english":"Check traffic, then use the pedestrian crossing! You would not throw an unchecked dumpling across the plate either."
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-berlin-jaywalker-03",
     "text":"Das crossing braucht eine saubere Reihenfolge! Check traffic, Zebrastreifen nehmen; die Soße kommt auch not vor dem Teller.",
     "english":"Crossing needs a proper sequence! Check traffic, use the pedestrian crossing; the gravy does not come before the plate either."
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-berlin-jaywalker-04",
     "text":"Don't plate quer durch die Fahrbahn! Nehmen Sie after looking den Zebrastreifen; ich dulde no flying side dishes.",
     "english":"Do not plate across the carriageway! Look, then use the pedestrian crossing; I will not tolerate flying side dishes."
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-berlin-jaywalker-05",
     "text":"Your shortcut application kleckert! Erst den Verkehr ansehen, dann am Zebrastreifen ordentlich hinüber, without gravy trail.",
     "english":"Your shortcut application is dripping! Check the traffic, then cross neatly at the pedestrian crossing without a gravy trail."
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-berlin-jaywalker-06",
     "text":"Der Zebrastreifen sets the portions! Dort vorsichtig queren; den Verkehr schiebt no gravy spoon zurück.",
     "english":"The pedestrian crossing sets the portions! Cross carefully there; no gravy spoon can push traffic back."
    })
   ])
  }),
  "germany":Object.freeze({
   "grass":Object.freeze([
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-germany-grass-01",
     "text":"Der Rasen ist keine Kräuterbeilage! Zurück auf den Gehweg, bevor Ihre Schuhe das Rezept ändern.",
     "english":"The lawn is not a herb garnish! Back onto the pavement before your shoes change the recipe."
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-germany-grass-02",
     "text":"Für Ihren Besuch in der grünen Beilage fehlt Formblatt K sieben. Den Gehweg benutzen, bitte!",
     "english":"Your visit to the green garnish is missing form K seven. Use the pavement, please!"
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-germany-grass-03",
     "text":"Ihre Sohlen kneten hier den falschen Teig! Vom Rasen runter; der Gehweg ist bereits portioniert.",
     "english":"Your soles are kneading the wrong dough here! Off the lawn; the pavement is already portioned."
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-germany-grass-04",
     "text":"Die Halme sind kein Soßenbett für Ihre Füße. Auf den Gehweg, die Anrichteprüfung läuft noch!",
     "english":"The blades are no sauce bed for your feet. Onto the pavement; the plating inspection is still running!"
    })
   ]),
   "road":Object.freeze([
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-germany-road-01",
     "text":"Die Fahrbahn ist kein Servierteller! Vom Asphalt runter, bevor hier jemand Ihre Reihenfolge überholt.",
     "english":"The carriageway is not a serving plate! Off the tarmac before someone overtakes your serving order."
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-germany-road-02",
     "text":"Sie stehen im Soßenlauf! Auf den Gehweg; die Autos warten nicht auf Formblatt K sieben.",
     "english":"You are standing in the gravy flow! Onto the pavement; cars do not wait for form K seven."
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-germany-road-03",
     "text":"Mein runder Teller hat auch einen Rand! Auf den Gehweg; die Fahrbahn ist nicht für Ihre Füße angerichtet.",
     "english":"My round plate has an edge too! Onto the pavement; the carriageway is not laid out for your feet."
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-germany-road-04",
     "text":"Auf der Fahrbahn fehlt Ihrer Standposition die Tellerfreigabe! Zurück auf den Gehweg, die Knödelakte ist noch offen.",
     "english":"Your position on the carriageway lacks plate approval! Back onto the pavement; the dumpling file is still open."
    })
   ]),
   "jaywalker":Object.freeze([
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-germany-jaywalker-01",
     "text":"Vor dem Rüberlaufen erst schauen! Der Zebrastreifen ist die vorgesehene Anrichtefläche, nicht diese beliebige Stelle.",
     "english":"Look before crossing! The pedestrian crossing is the designated plating area, not this arbitrary spot."
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-germany-jaywalker-02",
     "text":"Erst den Verkehr prüfen, dann am Zebrastreifen rüber! Einen Knödel wirft man auch nicht ungeprüft über den Teller.",
     "english":"Check traffic, then use the pedestrian crossing! You would not throw an unchecked dumpling across the plate either."
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-germany-jaywalker-03",
     "text":"Das Queren braucht eine saubere Reihenfolge! Verkehr prüfen, Zebrastreifen nehmen; die Soße kommt auch nicht vor dem Teller.",
     "english":"Crossing needs a proper sequence! Check traffic, use the pedestrian crossing; the gravy does not come before the plate either."
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-germany-jaywalker-04",
     "text":"Nicht quer durch die Fahrbahn anrichten! Nehmen Sie nach dem Schauen den Zebrastreifen; ich dulde keine fliegenden Beilagen.",
     "english":"Do not plate across the carriageway! Look, then use the pedestrian crossing; I will not tolerate flying side dishes."
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-germany-jaywalker-05",
     "text":"Ihr Abkürzungsantrag kleckert! Erst den Verkehr ansehen, dann am Zebrastreifen ordentlich hinüber, ohne Soßenspur.",
     "english":"Your shortcut application is dripping! Check the traffic, then cross neatly at the pedestrian crossing without a gravy trail."
    }),
    Object.freeze({
     "id":"crowd-klaus-dieter-knoedel-reactive-germany-jaywalker-06",
     "text":"Der Zebrastreifen gibt die Portionen vor! Dort vorsichtig queren; den Verkehr schiebt kein Soßenlöffel zurück.",
     "english":"The pedestrian crossing sets the portions! Cross carefully there; no gravy spoon can push traffic back."
    })
   ])
  })
 }),
 "crowd-manfred-mittagsruhe":Object.freeze({
  "berlin":Object.freeze({
   "grass":Object.freeze([
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-berlin-grass-01",
     "text":"Die Halme rascheln already enough. Gehen Sie bitte wieder auf den Gehweg, preferably ohne Zugabe.",
     "english":"The grass is rustling enough already. Please return to the pavement, preferably without an encore."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-berlin-grass-02",
     "text":"Your Rasenschritt verlängert meine gefühlte Dienstzeit. Bitte auf den Gehweg; ich möchte diesen sigh not wiederholen.",
     "english":"Your step on the grass extends my perceived shift. Onto the pavement, please; I would rather not repeat this sigh."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-berlin-grass-03",
     "text":"Für rustling Halme ist gerade no speaking slot. Nehmen Sie den Gehweg, dort kann ich your steps wenigstens zählen.",
     "english":"There is no speaking slot for rustling grass now. Use the pavement; at least I can count your steps there."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-berlin-grass-04",
     "text":"Auf dem Rasen machen even quiet shoes Umstände. Zurück auf den Gehweg; my rest slip ist schon ausgefüllt.",
     "english":"Even quiet shoes cause trouble on the lawn. Back onto the pavement; my rest slip is already filled in."
    })
   ]),
   "road":Object.freeze([
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-berlin-road-01",
     "text":"Auf der Fahrbahn folgt now another horn concert. Bitte auf den Gehweg, ich habe das schon einmal gehört.",
     "english":"The carriageway is about to host another horn concert. Onto the pavement, please; I have heard it before."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-berlin-road-02",
     "text":"Your standing break gehört not zwischen die Autos. Nehmen Sie den Gehweg; ich möchte without braking noises müde sein.",
     "english":"Your standing break does not belong between cars. Use the pavement; I would like to be tired without braking noises."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-berlin-road-03",
     "text":"Die Fahrbahn hat no whisper setting. Gehen Sie bitte auf den Gehweg, bevor ich den Verkehr personally um Ruhe bitte.",
     "english":"The carriageway has no whisper setting. Please use the pavement before I personally ask the traffic to keep quiet."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-berlin-road-04",
     "text":"Von der Fahrbahn please herunter. Your presence dort produziert gleich mehr noise, als meine Beschwerde noch tragen kann.",
     "english":"Off the carriageway, please. Your presence there is about to produce more noise than my complaint can carry."
    })
   ]),
   "jaywalker":Object.freeze([
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-berlin-jaywalker-01",
     "text":"Beim crossing hätte ich gern less tyre squealing. Schauen Sie bitte erst und nehmen Sie den Zebrastreifen.",
     "english":"I would prefer less tyre squealing during crossings. Please look first and use the pedestrian crossing."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-berlin-jaywalker-02",
     "text":"Der shortcut macht wieder Arbeit für meine Ohren. Bitte vorsichtig am Zebrastreifen queren; ich bin already exhausted vom Zuhören.",
     "english":"The shortcut gives my ears more work. Please cross carefully at the pedestrian crossing; listening alone has exhausted me."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-berlin-jaywalker-03",
     "text":"Für sudden Loslaufen fehlt mir die Geduld. Erst schauen, dann zum Zebrastreifen; I can sigh später.",
     "english":"I lack the patience for sudden dashes. Look first, then use the pedestrian crossing; I can sigh later."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-berlin-jaywalker-04",
     "text":"Die Straße bitte not mit einem surprise entrance queren. Am Zebrastreifen vorsichtig schauen; das Hupen weckt sonst meinen second sigh.",
     "english":"Do not cross with a surprise entrance. Look carefully at the pedestrian crossing; otherwise honking wakes my second sigh."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-berlin-jaywalker-05",
     "text":"Your footsteps sind schon loud enough. Zum Zebrastreifen, bitte, und before crossing den Verkehr ansehen.",
     "english":"Your footsteps are loud enough already. To the pedestrian crossing, please, and check the traffic before crossing."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-berlin-jaywalker-06",
     "text":"My rest planning verträgt keine Vollbremsung. Nutzen Sie den Zebrastreifen with open eyes; ich möchte meine wenigstens kurz schließen.",
     "english":"My rest plan cannot take an emergency stop. Use the pedestrian crossing with open eyes; I want mine briefly closed."
    })
   ])
  }),
  "germany":Object.freeze({
   "grass":Object.freeze([
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-germany-grass-01",
     "text":"Die Halme rascheln schon genug. Gehen Sie bitte wieder auf den Gehweg, möglichst ohne Zugabe.",
     "english":"The grass is rustling enough already. Please return to the pavement, preferably without an encore."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-germany-grass-02",
     "text":"Ihr Rasenschritt verlängert meine gefühlte Dienstzeit. Bitte auf den Gehweg; ich möchte diesen Seufzer nicht wiederholen.",
     "english":"Your step on the grass extends my perceived shift. Onto the pavement, please; I would rather not repeat this sigh."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-germany-grass-03",
     "text":"Für knisternde Halme ist gerade keine Sprechzeit. Nehmen Sie den Gehweg, dort kann ich Ihre Schritte wenigstens zählen.",
     "english":"There is no speaking slot for rustling grass now. Use the pavement; at least I can count your steps there."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-germany-grass-04",
     "text":"Auf dem Rasen machen selbst leise Schuhe Umstände. Zurück auf den Gehweg; mein Ruhezettel ist schon ausgefüllt.",
     "english":"Even quiet shoes cause trouble on the lawn. Back onto the pavement; my rest slip is already filled in."
    })
   ]),
   "road":Object.freeze([
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-germany-road-01",
     "text":"Auf der Fahrbahn folgt jetzt wieder ein Hupkonzert. Bitte auf den Gehweg, ich habe das schon einmal gehört.",
     "english":"The carriageway is about to host another horn concert. Onto the pavement, please; I have heard it before."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-germany-road-02",
     "text":"Ihre Standpause gehört nicht zwischen die Autos. Nehmen Sie den Gehweg; ich möchte ohne Bremsgeräusche müde sein.",
     "english":"Your standing break does not belong between cars. Use the pavement; I would like to be tired without braking noises."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-germany-road-03",
     "text":"Die Fahrbahn hat keine Flüstereinstellung. Gehen Sie bitte auf den Gehweg, bevor ich den Verkehr persönlich um Ruhe bitte.",
     "english":"The carriageway has no whisper setting. Please use the pavement before I personally ask the traffic to keep quiet."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-germany-road-04",
     "text":"Von der Fahrbahn bitte herunter. Ihre Anwesenheit dort produziert gleich mehr Lärm, als meine Beschwerde noch tragen kann.",
     "english":"Off the carriageway, please. Your presence there is about to produce more noise than my complaint can carry."
    })
   ]),
   "jaywalker":Object.freeze([
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-germany-jaywalker-01",
     "text":"Beim Queren hätte ich gern weniger Reifenquietschen. Schauen Sie bitte erst und nehmen Sie den Zebrastreifen.",
     "english":"I would prefer less tyre squealing during crossings. Please look first and use the pedestrian crossing."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-germany-jaywalker-02",
     "text":"Die Abkürzung macht wieder Arbeit für meine Ohren. Bitte vorsichtig am Zebrastreifen queren; ich bin schon vom Zuhören erschöpft.",
     "english":"The shortcut gives my ears more work. Please cross carefully at the pedestrian crossing; listening alone has exhausted me."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-germany-jaywalker-03",
     "text":"Für das plötzliche Loslaufen fehlt mir die Geduld. Erst schauen, dann zum Zebrastreifen; seufzen kann ich später.",
     "english":"I lack the patience for sudden dashes. Look first, then use the pedestrian crossing; I can sigh later."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-germany-jaywalker-04",
     "text":"Die Straße bitte nicht mit einem Überraschungsauftritt queren. Am Zebrastreifen vorsichtig schauen; das Hupen weckt sonst meinen zweiten Seufzer.",
     "english":"Do not cross with a surprise entrance. Look carefully at the pedestrian crossing; otherwise honking wakes my second sigh."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-germany-jaywalker-05",
     "text":"Ihre Schritte sind schon laut genug. Zum Zebrastreifen, bitte, und vor dem Queren den Verkehr ansehen.",
     "english":"Your footsteps are loud enough already. To the pedestrian crossing, please, and check the traffic before crossing."
    }),
    Object.freeze({
     "id":"crowd-manfred-mittagsruhe-reactive-germany-jaywalker-06",
     "text":"Meine Ruheplanung verträgt keine Vollbremsung. Nutzen Sie den Zebrastreifen mit offenen Augen; ich möchte meine wenigstens kurz schließen.",
     "english":"My rest plan cannot take an emergency stop. Use the pedestrian crossing with open eyes; I want mine briefly closed."
    })
   ])
  })
 }),
 "crowd-ruediger-rasenkante":Object.freeze({
  "berlin":Object.freeze({
   "grass":Object.freeze([
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-berlin-grass-01",
     "text":"Ein Halm liegt now crooked! Vom Rasen auf den Gehweg; ich muss your sole width noch im Lageplan nachtragen.",
     "english":"One blade is crooked now! Off the lawn and onto the pavement; your sole width still needs adding to my survey plan."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-berlin-grass-02",
     "text":"Your Schuhspitze verschiebt meine Messreihe! Zurück auf den Gehweg, the single blade ist noch nicht abschließend vermessen.",
     "english":"Your shoe tip is shifting my measurements! Back onto the pavement; that individual blade has not been fully surveyed yet."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-berlin-grass-03",
     "text":"Der Rasen hat hier a target height, keine entrance! Bitte auf den Gehweg; your heel verfälscht den Querschnitt.",
     "english":"The grass has a target height here, not an entrance! Onto the pavement, please; your heel distorts the cross-section."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-berlin-grass-04",
     "text":"Diesen Halm hatte ich gerade aligned! Den Rasen verlassen; auf dem Gehweg kann your foot wenigstens keine Blattanalyse knicken.",
     "english":"I had just aligned that blade! Leave the lawn; on the pavement your foot at least cannot crumple a leaf analysis."
    })
   ]),
   "road":Object.freeze([
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-berlin-road-01",
     "text":"Your Standort liegt outside meiner Gehwegskizze! Runter von der Fahrbahn; moving cars lassen sich not mit dem Lineal anhalten.",
     "english":"Your position is outside my pavement sketch! Off the carriageway; moving cars cannot be stopped with a ruler."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-berlin-road-02",
     "text":"Die Fahrbahn ist no measuring plate für Ihre Sohlen! Auf den Gehweg; den Abstand zum next car messe ich ungern nachträglich.",
     "english":"The carriageway is no measuring plate for your soles! Onto the pavement; I dislike measuring the next car's clearance afterward."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-berlin-road-03",
     "text":"Der Lageplan sieht dort wheels vor, keine waiting shoes! Zurück auf den Gehweg; your position macht die Zeichnung unleserlich.",
     "english":"The plan calls for wheels there, not waiting shoes! Back onto the pavement; your position makes the drawing illegible."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-berlin-road-04",
     "text":"Der Bordstein ist my reference line! Bitte auf den Gehweg, sonst muss ich your street position mit einem Warnpfeil versehen.",
     "english":"The kerb is my reference line! Onto the pavement, please, or I must add a warning arrow to your road position."
    })
   ]),
   "jaywalker":Object.freeze([
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-berlin-jaywalker-01",
     "text":"Sie cross outside der eingezeichneten Linie! Erst schauen, dann den Zebrastreifen nehmen; ich zeichne no spontaneous Schuhdiagonalen.",
     "english":"You are crossing outside the marked line! Look first, then use the pedestrian crossing; I do not draw spontaneous shoe diagonals."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-berlin-jaywalker-02",
     "text":"Der Zebrastreifen ist already surveyed! Dort vorsichtig queren; your shortcut bekommt keinen eigenen Maßstab.",
     "english":"The pedestrian crossing is already surveyed! Cross carefully there; your shortcut does not get its own scale."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-berlin-jaywalker-03",
     "text":"Erst check the traffic, dann am Zebrastreifen rüber! Im Lageplan fehlt mir das symbol for einen hastigen Sprung.",
     "english":"Check traffic, then use the pedestrian crossing! My survey plan lacks a symbol for a hurried leap."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-berlin-jaywalker-04",
     "text":"Your Diagonale spart no surveying! Nehmen Sie after looking den Zebrastreifen; ich dulde keine Schritte without Richtungspfeil.",
     "english":"Your diagonal saves no surveying! Look, then use the pedestrian crossing; I will not tolerate steps without a direction arrow."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-berlin-jaywalker-05",
     "text":"Das crossing beginnt mit Sichtprüfung, not momentum! Zum Zebrastreifen bitte; selbst ein Halm bekommt vor dem Umsetzen einen Lageplan.",
     "english":"Crossing begins with visual inspection, not momentum! Use the pedestrian crossing; even a blade gets a survey plan before being moved."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-berlin-jaywalker-06",
     "text":"Die Straßenbreite ist not a guessing question! Vorsichtig am Zebrastreifen queren; den Verkehr berechnet man not nach Augenmaß und Hoffnung.",
     "english":"The road width is not a guessing game! Cross carefully at the pedestrian crossing; traffic is not calculated by eyeballing and hope."
    })
   ])
  }),
  "germany":Object.freeze({
   "grass":Object.freeze([
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-germany-grass-01",
     "text":"Ein Halm liegt jetzt schief! Vom Rasen auf den Gehweg; ich muss Ihre Sohlenbreite noch im Lageplan nachtragen.",
     "english":"One blade is crooked now! Off the lawn and onto the pavement; your sole width still needs adding to my survey plan."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-germany-grass-02",
     "text":"Ihre Schuhspitze verschiebt meine Messreihe! Zurück auf den Gehweg, der einzelne Halm ist noch nicht abschließend vermessen.",
     "english":"Your shoe tip is shifting my measurements! Back onto the pavement; that individual blade has not been fully surveyed yet."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-germany-grass-03",
     "text":"Der Rasen hat hier eine Sollhöhe, keine Eintrittsstelle! Bitte auf den Gehweg; Ihre Ferse verfälscht den Querschnitt.",
     "english":"The grass has a target height here, not an entrance! Onto the pavement, please; your heel distorts the cross-section."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-germany-grass-04",
     "text":"Diesen Halm hatte ich gerade ausgerichtet! Den Rasen verlassen; auf dem Gehweg kann Ihr Fuß wenigstens keine Blattanalyse knicken.",
     "english":"I had just aligned that blade! Leave the lawn; on the pavement your foot at least cannot crumple a leaf analysis."
    })
   ]),
   "road":Object.freeze([
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-germany-road-01",
     "text":"Ihr Standort liegt außerhalb meiner Gehwegskizze! Runter von der Fahrbahn; bewegte Autos lassen sich nicht mit dem Lineal anhalten.",
     "english":"Your position is outside my pavement sketch! Off the carriageway; moving cars cannot be stopped with a ruler."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-germany-road-02",
     "text":"Die Fahrbahn ist keine Messplatte für Ihre Sohlen! Auf den Gehweg; den Abstand zum nächsten Auto messe ich ungern nachträglich.",
     "english":"The carriageway is no measuring plate for your soles! Onto the pavement; I dislike measuring the next car's clearance afterward."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-germany-road-03",
     "text":"Der Lageplan sieht dort Räder vor, keine wartenden Schuhe! Zurück auf den Gehweg; Ihre Position macht die Zeichnung unleserlich.",
     "english":"The plan calls for wheels there, not waiting shoes! Back onto the pavement; your position makes the drawing illegible."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-germany-road-04",
     "text":"Der Bordstein ist meine Bezugslinie! Bitte auf den Gehweg, sonst muss ich Ihre Straßenposition mit einem Warnpfeil versehen.",
     "english":"The kerb is my reference line! Onto the pavement, please, or I must add a warning arrow to your road position."
    })
   ]),
   "jaywalker":Object.freeze([
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-germany-jaywalker-01",
     "text":"Sie queren außerhalb der eingezeichneten Linie! Erst schauen, dann den Zebrastreifen nehmen; ich zeichne keine spontanen Schuhdiagonalen.",
     "english":"You are crossing outside the marked line! Look first, then use the pedestrian crossing; I do not draw spontaneous shoe diagonals."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-germany-jaywalker-02",
     "text":"Der Zebrastreifen ist schon vermessen! Dort vorsichtig queren; Ihre Abkürzung bekommt keinen eigenen Maßstab.",
     "english":"The pedestrian crossing is already surveyed! Cross carefully there; your shortcut does not get its own scale."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-germany-jaywalker-03",
     "text":"Erst den Verkehr prüfen, dann am Zebrastreifen rüber! Im Lageplan fehlt mir das Zeichen für einen hastigen Sprung.",
     "english":"Check traffic, then use the pedestrian crossing! My survey plan lacks a symbol for a hurried leap."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-germany-jaywalker-04",
     "text":"Ihre Diagonale spart keine Vermessung! Nehmen Sie nach dem Schauen den Zebrastreifen; ich dulde keine Schritte ohne Richtungspfeil.",
     "english":"Your diagonal saves no surveying! Look, then use the pedestrian crossing; I will not tolerate steps without a direction arrow."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-germany-jaywalker-05",
     "text":"Die Querung beginnt mit Sichtprüfung, nicht mit Schwung! Zum Zebrastreifen bitte; selbst ein Halm bekommt vor dem Umsetzen einen Lageplan.",
     "english":"Crossing begins with visual inspection, not momentum! Use the pedestrian crossing; even a blade gets a survey plan before being moved."
    }),
    Object.freeze({
     "id":"crowd-ruediger-rasenkante-reactive-germany-jaywalker-06",
     "text":"Die Straßenbreite ist keine Schätzfrage! Vorsichtig am Zebrastreifen queren; den Verkehr berechnet man nicht nach Augenmaß und Hoffnung.",
     "english":"The road width is not a guessing game! Cross carefully at the pedestrian crossing; traffic is not calculated by eyeballing and hope."
    })
   ])
  })
 })
});

const germannessVoice={
 gain:speechClip("thorsten-amused-nachschub"),
 loss:speechClip("thorsten-disgusted-nichts-geschafft")
};
const innerMonologues=Object.freeze({
 berlin:Object.freeze({
  train:["Natürlich verpasse ich den Zug. Even mein Scheitern hat Verspätung.","I can't even catch einen Zug, der selber zu spät ist.","Der Zug findet Deutschland. I don't even find den Bahnsteig."],
  wrongOffice:["Great. Falsches Amt. Ich kriege nicht einmal meine eigene Zuständigkeit hin.","Another Tür, another Beweis, dass ich administrativ nichts auf die Reihe bekomme.","Maybe bin ich nicht lost. Vielleicht bin ich einfach falsch abgeheftet."],
  bicycle:["Natürlich stehe ich im Radweg. I can't even fail in der richtigen Spur.","Sogar ein Fahrrad has more Richtung im Leben als ich."],
  fax:["Ich werde nie anything amounten, außer vielleicht zu einem sauber abgehefteten Irrtum.","Der Faxapparat has a clearer purpose als ich.","Papier rein, Würde raus. At least der Prozess funktioniert."],
  coffee:["Nicht einmal der Kaffeeautomat wants responsibility für mich.","Great. Selbst die Maschine hat mehr Pause verdient als ich."],
  pfand:["Nicht einmal Leergut. I bring literally nichts Verwertbares mit.","Der Automat erkennt keinen Wert. Fair assessment, honestly."],
  wrongTask:["Natürlich ist das noch nicht mein Vorgang. Nichts ist je mein Vorgang, außer das Scheitern.","I can't even be falsch zuständig at the correct time."],
  lost:["Hier ist niemand zuständig. Wahrscheinlich bin ich selbst für nichts zuständig.","At this rate werde ich nie anything amounten—außer einem offenen Vorgang.","Nicht einmal mein Verirren follows einen genehmigten Prozess."],
  exhaustion:["Natürlich bin ich erschöpft. Andere schaffen Dinge; ich verwalte nur mein Scheitern.","My Energie ist alle. Die Enttäuschung remains fully operational."],
  deadline:["Schon wieder ein Tag weg. I am late sogar für mein eigenes Scheitern.","Ein Behördentag weniger, zero erkennbare Entwicklung."]
 }),
 germany:Object.freeze({
  train:["Natürlich verpasse ich den Zug. Sogar mein Scheitern hat Verspätung.","Ich schaffe es nicht einmal in einen Zug, der selbst zu spät kommt.","Der Zug findet seinen Weg. Ich finde nicht einmal den Bahnsteig."],
  wrongOffice:["Großartig. Falsches Amt. Ich bekomme nicht einmal meine eigene Zuständigkeit hin.","Noch eine Tür, noch ein Beweis, dass ich verwaltungstechnisch nichts auf die Reihe bekomme.","Vielleicht bin ich nicht verirrt. Vielleicht bin ich nur falsch abgeheftet."],
  bicycle:["Natürlich stehe ich im Radweg. Ich kann nicht einmal in der richtigen Spur scheitern.","Sogar ein Fahrrad hat mehr Richtung im Leben als ich."],
  fax:["Ich werde nie etwas zustande bringen, außer vielleicht einen sauber abgehefteten Irrtum.","Der Faxapparat hat einen klareren Zweck als ich.","Papier hinein, Würde heraus. Wenigstens funktioniert der Vorgang."],
  coffee:["Nicht einmal der Kaffeeautomat will für mich zuständig sein.","Großartig. Selbst die Maschine hat mehr Pause verdient als ich."],
  pfand:["Nicht einmal Leergut. Ich bringe wirklich nichts Verwertbares mit.","Der Automat erkennt keinen Wert. Eine nachvollziehbare Einschätzung."],
  wrongTask:["Natürlich ist das noch nicht mein Vorgang. Nichts ist je mein Vorgang, außer das Scheitern.","Ich kann nicht einmal zum richtigen Zeitpunkt falsch zuständig sein."],
  lost:["Hier ist niemand zuständig. Wahrscheinlich bin ich selbst für nichts zuständig.","In diesem Tempo werde ich nie etwas zustande bringen – außer einen offenen Vorgang.","Nicht einmal mein Verirren folgt einem genehmigten Verfahren."],
  exhaustion:["Natürlich bin ich erschöpft. Andere schaffen Dinge; ich verwalte nur mein Scheitern.","Meine Energie ist verbraucht. Die Enttäuschung arbeitet störungsfrei weiter."],
  deadline:["Schon wieder ein Tag verloren. Ich komme sogar für mein eigenes Scheitern zu spät.","Ein Behördentag weniger, weiterhin keine erkennbare Entwicklung."]
 })
});
// Current federal text checked against gesetze-im-internet.de on 2026-09-20.
const lawPowerLines=speechCatalog.lawPowerLines;
let lawPowerBag=[],lastLawPowerLine=-1;
function nextLawPowerLine(){
 if(!lawPowerBag.length){lawPowerBag=lawPowerLines.map((_,i)=>i);for(let i=lawPowerBag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[lawPowerBag[i],lawPowerBag[j]]=[lawPowerBag[j],lawPowerBag[i]]}if(lawPowerBag.at(-1)===lastLawPowerLine&&lawPowerBag.length>1)[lawPowerBag[0],lawPowerBag[lawPowerBag.length-1]]=[lawPowerBag[lawPowerBag.length-1],lawPowerBag[0]]}
 lastLawPowerLine=lawPowerBag.pop();return lawPowerLines[lastLawPowerLine]
}
// Civic entries are lightly condensed from BAMF's 07.05.2025 Gesamtfragenkatalog; FS, grammar, and KL entries are original game questions. Answers are zero-based choice indices.
const citizenshipQuestions=[
 {source:24,question:"Wie viele Bundesländer hat die Bundesrepublik Deutschland?",choices:["14","15","16","17"],answer:2},
 {source:25,question:"Was ist kein Bundesland der Bundesrepublik Deutschland?",choices:["Elsass-Lothringen","Nordrhein-Westfalen","Mecklenburg-Vorpommern","Sachsen-Anhalt"],answer:0},
 {source:29,question:"Welches Tier ist das Wappentier der Bundesrepublik Deutschland?",choices:["Löwe","Adler","Bär","Pferd"],answer:1},
 {source:40,question:"Mit welchen Worten beginnt die deutsche Nationalhymne?",choices:["Völker, hört die Signale …","Einigkeit und Recht und Freiheit …","Freude schöner Götterfunken …","Deutschland einig Vaterland …"],answer:1},
 {source:57,question:"Wer wird meistens zur Präsidentin/zum Präsidenten des Deutschen Bundestages gewählt?",choices:["die/der älteste Abgeordnete im Parlament","die Ministerpräsidentin/der Ministerpräsident des größten Bundeslandes","eine ehemalige Bundeskanzlerin/ein ehemaliger Bundeskanzler","eine Abgeordnete/ein Abgeordneter der stärksten Fraktion"],answer:3},
 {source:58,question:"Wer ernennt in Deutschland die Ministerinnen/die Minister der Bundesregierung?",choices:["die Präsidentin/der Präsident des Bundesverfassungsgerichtes","die Bundespräsidentin/der Bundespräsident","die Bundesratspräsidentin/der Bundesratspräsident","die Bundestagspräsidentin/der Bundestagspräsident"],answer:1},
 {source:69,question:"Die Bundesrepublik Deutschland hat einen dreistufigen Verwaltungsaufbau. Wie heißt die unterste politische Stufe?",choices:["Stadträte","Landräte","Gemeinden","Bezirksämter"],answer:2},
 {source:74,question:"Wie heißt das Parlament für ganz Deutschland?",choices:["Bundesversammlung","Volkskammer","Bundestag","Bundesgerichtshof"],answer:2},
 {source:80,question:"Welches Gericht in Deutschland ist zuständig für die Auslegung des Grundgesetzes?",choices:["Oberlandesgericht","Amtsgericht","Bundesverfassungsgericht","Verwaltungsgericht"],answer:2},
 {source:86,question:"Wer wählt in Deutschland die Bundespräsidentin/den Bundespräsidenten?",choices:["die Bundesversammlung","der Bundesrat","das Bundesparlament","das Bundesverfassungsgericht"],answer:0},
 {source:90,question:"Die deutschen Bundesländer wirken an der Gesetzgebung des Bundes mit durch …",choices:["den Bundesrat","die Bundesversammlung","den Bundestag","die Bundesregierung"],answer:0},
 {source:102,question:"Womit kann man in der Bundesrepublik Deutschland geehrt werden, wenn man auf politischem, wirtschaftlichem, kulturellem, geistigem oder sozialem Gebiet eine besondere Leistung erbracht hat?",choices:["Bundesverdienstkreuz","Bundesadler","Vaterländischer Verdienstorden","Ehrentitel ‚Held der DDR‘"],answer:0},
 {source:103,question:"Was wird in Deutschland als ‚Ampelkoalition‘ bezeichnet?",choices:["CDU und CSU","SPD, FDP und Bündnis 90/Die Grünen","CSU, Die Linke und Bündnis 90/Die Grünen","CDU und SPD"],answer:1},
 {source:105,question:"Was ist eine Aufgabe von Wahlhelferinnen/Wahlhelfern in Deutschland?",choices:["Sie helfen alten Menschen bei der Stimmabgabe in der Wahlkabine","Sie schreiben die Wahlbenachrichtigungen vor der Wahl","Sie geben Zwischenergebnisse an die Medien weiter","Sie zählen die Stimmen nach dem Ende der Wahl"],answer:3},
 {source:126,question:"Was bekommen wahlberechtigte Bürgerinnen und Bürger in Deutschland vor einer Wahl?",choices:["eine Wahlbenachrichtigung von der Gemeinde","eine Wahlerlaubnis von der Bundespräsidentin/vom Bundespräsidenten","eine Benachrichtigung von der Bundesversammlung","eine Benachrichtigung vom Pfarramt"],answer:0},
 {source:132,question:"Viele Menschen in Deutschland arbeiten in ihrer Freizeit ehrenamtlich. Was bedeutet das?",choices:["Sie arbeiten als Soldatinnen/Soldaten","Sie arbeiten freiwillig und unbezahlt in Vereinen und Verbänden","Sie arbeiten in der Bundesregierung","Sie arbeiten in einem Krankenhaus und verdienen dabei Geld"],answer:1},
 {source:140,question:"Was macht eine Schöffin/ein Schöffe in Deutschland?",choices:["entscheidet mit Richterinnen/Richtern über Schuld und Strafe","gibt Bürgerinnen/Bürgern rechtlichen Rat","stellt Urkunden aus","verteidigt die Angeklagte/den Angeklagten"],answer:0},
 {source:150,question:"Eine Gerichtsschöffin/ein Gerichtsschöffe in Deutschland ist …",choices:["die Stellvertretung des Stadtoberhaupts","eine ehrenamtliche Richterin/ein ehrenamtlicher Richter","ein Mitglied eines Gemeinderats","eine Person, die Jura studiert hat"],answer:1},
 {source:183,question:"Wann war in der Bundesrepublik Deutschland das ‚Wirtschaftswunder‘?",choices:["40er Jahre","50er Jahre","70er Jahre","80er Jahre"],answer:1},
 {source:186,question:"Im Jahr 1953 gab es in der DDR einen Aufstand, an den lange Zeit ein Feiertag erinnerte. Wann war das?",choices:["1. Mai","17. Juni","20. Juli","9. November"],answer:1},
 {source:211,question:"Welcher Politiker steht für die ‚Ostverträge‘?",choices:["Helmut Kohl","Willy Brandt","Michail Gorbatschow","Ludwig Erhard"],answer:1},
 {source:230,question:"Das Europäische Parlament wird regelmäßig gewählt, nämlich alle …",choices:["5 Jahre","6 Jahre","7 Jahre","8 Jahre"],answer:0},
 {source:234,question:"Wo ist ein Sitz des Europäischen Parlaments?",choices:["London","Paris","Berlin","Straßburg"],answer:3},
 {source:237,question:"2007 wurde das 50-jährige Jubiläum der ‚Römischen Verträge‘ gefeiert. Was war ihr Inhalt?",choices:["Beitritt Deutschlands zur NATO","Gründung der Europäischen Wirtschaftsgemeinschaft (EWG)","Verpflichtung Deutschlands zu Reparationsleistungen","Festlegung der Oder-Neiße-Linie"],answer:1},
 {source:238,question:"An welchen Orten arbeitet das Europäische Parlament?",choices:["Paris, London und Den Haag","Straßburg, Luxemburg und Brüssel","Rom, Bern und Wien","Bonn, Zürich und Mailand"],answer:1},
 {source:264,question:"Zu welchem Fest tragen Menschen in Deutschland bunte Kostüme und Masken?",choices:["am Rosenmontag","am Maifeiertag","beim Oktoberfest","an Pfingsten"],answer:0},
 {source:266,question:"Wann beginnt die gesetzliche Nachtruhe in Deutschland?",choices:["wenn die Sonne untergeht","wenn die Nachbarn schlafen gehen","um 0 Uhr, Mitternacht","um 22 Uhr"],answer:3},
 {source:271,question:"Was ist in Deutschland ein Brauch zu Weihnachten?",choices:["bunte Eier verstecken","einen Tannenbaum schmücken","sich mit Masken und Kostümen verkleiden","Kürbisse vor die Tür stellen"],answer:1},
 {source:282,question:"Welches Ehrenamt müssen deutsche Staatsbürgerinnen und Staatsbürger übernehmen, wenn sie dazu aufgefordert werden?",choices:["Vereinstrainerin/Vereinstrainer","Wahlhelferin/Wahlhelfer","Bibliotheksaufsicht","Lehrerin/Lehrer"],answer:1},
 {source:285,question:"Frau Frost arbeitet fest angestellt in einem Büro. Was muss sie nicht von ihrem Gehalt bezahlen?",choices:["Lohnsteuer","Beiträge zur Arbeitslosenversicherung","Beiträge zur Renten- und Krankenversicherung","Umsatzsteuer"],answer:3},
 {source:291,question:"Warum muss man bei der Steuererklärung angeben, ob man zu einer Kirche gehört?",choices:["weil es eine an Einkommen- und Lohnsteuer geknüpfte Kirchensteuer gibt","weil das nur für die Statistik wichtig ist","weil Nichtmitglieder mehr Steuern zahlen","weil die Kirche die Steuererklärung bearbeitet"],answer:0},
 {source:293,question:"Was ist in Deutschland ein Brauch zu Ostern?",choices:["Kürbisse vor die Tür stellen","einen Tannenbaum schmücken","Eier bemalen","Raketen in die Luft schießen"],answer:2},
 {source:294,question:"Pfingsten ist ein …",choices:["christlicher Feiertag","deutscher Gedenktag","internationaler Trauertag","bayerischer Brauch"],answer:0},
 {source:296,question:"In Deutschland nennt man die letzten vier Wochen vor Weihnachten …",choices:["den Buß- und Bettag","das Erntedankfest","die Adventszeit","Allerheiligen"],answer:2},
 {source:300,question:"Aus welchem Land kamen die ersten Gastarbeiterinnen und Gastarbeiter in die Bundesrepublik Deutschland?",choices:["Italien","Spanien","Portugal","Türkei"],answer:0},
 {source:"KL-01",type:"technik",question:"Was erfand Friedrich Fischer 1883 in Schweinfurt für die Kugellagerfertigung?",choices:["die Kugelschleifmaschine für präzise Stahlkugeln","das Pendelkugellager für schiefe Wellen","das Kugellager als erstes überhaupt","den Rollenprüfstand für Eisenbahnen"],answer:0},
 {source:"KL-02",type:"technik",question:"Warum wurde Fischers Erfindung aus Schweinfurt für Kugellager so wichtig?",choices:["Sie ersetzte alle Lager durch Zahnräder.","Sie machte gleichmäßig runde, gehärtete Stahlkugeln in großen Mengen herstellbar.","Sie richtete schiefe Wellen ohne Werkzeug aus.","Sie erfand die erste schwedische Lagerfabrik."],answer:1},
 {source:"KL-03",type:"technik",question:"Was erfand Sven Wingquist 1907 in Schweden, nachdem Schweinfurt längst Stahlkugeln für Kugellager fertigte?",choices:["die Kugelschleifmaschine","das Kugellager schlechthin","das Pendelkugellager, das Schiefstellungen ausgleicht","den ersten Stahl für Lagerkugeln"],answer:2},
 {source:"KL-04",type:"technik",question:"Welche Aussage trennt die Kugellager-Geschichte von Schweinfurt und Schweden richtig?",choices:["Fischer erfand 1883 das Kugellager selbst; Wingquist kopierte es.","Wingquist erfand 1907 alle Kugellager; Fischer baute nur Fahrräder.","Beide erfanden unabhängig voneinander dasselbe Lager.","Fischer machte präzise Lagerkugeln in Serie möglich; Wingquist erfand später das Pendelkugellager."],answer:3},
 {source:"FS-01",type:"fahrschule",question:"Vor Ihnen fährt ein Fahrschulwagen seit zwölf Minuten exakt 29 km/h in einer Tempo-30-Zone. Was tun Sie?",choices:["drängeln, damit der fehlende Kilometer pro Stunde nachgeholt wird","in Morsezeichen ‚DREISSIG‘ hupen","Abstand halten und die amtliche Geduldprüfung bestehen","rechts über den Gehweg überholen"],answer:2},
 {source:"FS-02",type:"fahrschule",question:"Sie kommen um 14:37 Uhr an einem Parkplatz mit Parkscheibenpflicht an. Auf welche Zeit stellen Sie die Parkscheibe?",choices:["14:37 Uhr","14:30 Uhr","15:00 Uhr","auf ‚BIN GLEICH ZURÜCK‘"],answer:2},
 {source:"FS-03",type:"fahrschule",question:"An einer Kreuzung steht eine Person mit Warnweste und einem laminierten Schild ‚ICH REGLE DAS‘. Was verleiht ihr das Schild?",choices:["automatisch polizeiliche Weisungsbefugnis","Vorfahrt für alle Fahrzeuge gleichzeitig","keine amtliche Befugnis allein durch Laminierung","das Recht, den Kreisverkehr eckig zu erklären"],answer:2},
 {source:"FS-04",type:"fahrschule",question:"Ein Traktor überholt einen zweiten Traktor mit ungefähr einem Kilometer pro Stunde Geschwindigkeitsüberschuss. Wie reagieren Sie?",choices:["Abstand halten und die Landschaft vollständig kennenlernen","auf dem Standstreifen eine Gegenspur eröffnen","dauerhaft hupen, damit beide Traktoren schneller reifen","zwischen beiden Fahrzeugen einparken"],answer:0},
 {source:"FS-05",type:"fahrschule",question:"Im Haltverbot steht ein Auto mit einem handgeschriebenen Zettel ‚NUR GANZ KURZ‘. Welche rechtliche Wirkung hat der Zettel?",choices:["Er ersetzt die Warnblinkanlage","Er verlängert die zulässige Parkdauer auf eine gefühlte Stunde","Er hebt jedes Verkehrszeichen im Umkreis von 20 Metern auf","keine"],answer:3},
 {source:"FS-06",type:"fahrschule",question:"Die Ampel ist seit 0,8 Sekunden rot. Hinter Ihnen hupt jemand bereits sehr deutsch. Was müssen Sie tun?",choices:["bei Rot warten","vorsichtig rückwärts an der Hupe vorbeifahren","aussteigen und die Ampel schriftlich abmahnen","fahren, sobald das Hupen amtlich klingt"],answer:0},
 {source:"FS-07",type:"fahrschule",question:"Auf einer Landstraße schaut eine Kuh von rechts auf die Fahrbahn. Gilt für die Kuh ‚rechts vor links‘?",choices:["ja, aber nur mit Ohrmarke","nein; trotzdem Geschwindigkeit verringern und bremsbereit sein","nur sonntags zwischen zwei Melkzeiten","erst nach schriftlicher Bestätigung des Bauern"],answer:1},
 {source:"FS-08",type:"fahrschule",question:"Beim Einparken sagt Ihre Begleitperson: ‚Das passt noch.‘ Wer bleibt für den Abstand verantwortlich?",choices:["die Begleitperson wegen mündlicher Raumfreigabe","das geparkte Fahrzeug","die fahrende Person","die nächstgelegene Hausverwaltung"],answer:2},
 {source:"FS-09",type:"fahrschule",question:"Vor einem Bahnübergang bleibt die Schranke ungewöhnlich lange geschlossen. Ein Hintermann empfiehlt einen Rückwärts-Slalom. Was tun Sie?",choices:["warten und den Bahnübergang nicht umfahren","dem Slalom folgen, wenn er sauber protokolliert wird","die Schranke kurz anheben und danach wieder abheften","auf den Schienen wenden"],answer:0},
 {source:"FS-10",type:"fahrschule",question:"Ein Igel in Warnweste überquert langsam die Straße. Welche Reaktion ist angemessen?",choices:["Geschwindigkeit verringern und nötigenfalls anhalten","hupen, weil Warnwesten zur Mitarbeit verpflichten","den Igel wegen fehlender Fahrzeugklasse anzeigen","rechts über den Grünstreifen ausweichen"],answer:0},
 {source:"G-B1-01",type:"grammar",level:"B1",question:"Welche Version ist grammatisch richtig?",choices:["Ich warte, weil der Bescheid noch nicht angekommen ist.","Ich warte, weil der Bescheid ist noch nicht angekommen.","Ich warte, weil noch nicht ist der Bescheid angekommen.","Ich warte, denn der Bescheid noch nicht angekommen ist."],answer:0},
 {source:"G-B1-02",type:"grammar",level:"B1",question:"Ergänzen Sie: Ich wohne ___ drei Jahren in Berlin.",choices:["seit","vor","ab","während"],answer:0},
 {source:"G-B1-03",type:"grammar",level:"B1",question:"Welche Bitte ist höflich und korrekt?",choices:["Erklären Sie mir den Antrag, sofort.","Könnten Sie mir bitte den Antrag erklären?","Sie könnten mir den Antrag erklärt.","Ob Sie mir den Antrag erklären würden!"],answer:1},
 {source:"G-B1-04",type:"grammar",level:"B1",question:"Welcher Satz verwendet den Akkusativ korrekt?",choices:["Ich lege der Bescheid auf den Tisch.","Ich lege dem Bescheid auf den Tisch.","Ich lege den Bescheid auf den Tisch.","Ich lege des Bescheids auf den Tisch."],answer:2},
 {source:"G-B1-05",type:"grammar",level:"B1",question:"Welcher Relativsatz ist korrekt?",choices:["Das ist die Sachbearbeiterin, die meinen Antrag prüft.","Das ist die Sachbearbeiterin, der meinen Antrag prüft.","Das ist die Sachbearbeiterin, welche prüft meinen Antrag.","Das ist die Sachbearbeiterin, die mein Antrag prüfen."],answer:0},
 {source:"G-B1-06",type:"grammar",level:"B1",question:"Wie lautet der Satz im Perfekt?",choices:["Ich habe das Amt angeruft.","Ich bin das Amt angerufen.","Ich habe das Amt angerufen.","Ich hatte das Amt anrufen."],answer:2},
 {source:"G-B1-07",type:"grammar",level:"B1",question:"Welche indirekte Frage ist korrekt?",choices:["Können Sie mir sagen, wann beginnt der Termin?","Können Sie mir sagen, wann der Termin beginnt?","Können Sie mir sagen, der Termin wann beginnt?","Können Sie mir sagen, wann beginnt?"],answer:1},
 {source:"G-B1-08",type:"grammar",level:"B1",question:"Ergänzen Sie die Adjektivendung: Ich brauche den ausgefüllt___ Antrag.",choices:["e","en","er","es"],answer:1},
 {source:"G-B1-09",type:"grammar",level:"B1",question:"Welcher Satz mit „obwohl“ ist korrekt?",choices:["Obwohl ich hatte einen Termin, musste ich warten.","Obwohl einen Termin ich hatte, musste ich warten.","Obwohl ich einen Termin hatte, musste ich warten.","Obwohl ich einen Termin hatte, ich musste warten."],answer:2},
 {source:"G-B1-10",type:"grammar",level:"B1",question:"Ergänzen Sie: Bitte kommen Sie mit ___ gültigen Pass.",choices:["ein","einen","einem","eines"],answer:2},
 {source:"G-B2-01",type:"grammar",level:"B2",question:"Welche Zeitfolge ist korrekt?",choices:["Nachdem ich den Antrag abgegeben hatte, erhielt ich eine Nummer.","Nachdem ich den Antrag abgegeben habe, erhielt ich gestern eine Nummer gehabt.","Nachdem ich hatte den Antrag abgegeben, erhielt ich eine Nummer.","Nachdem den Antrag ich abgegeben hatte, erhielt ich eine Nummer."],answer:0},
 {source:"G-B2-02",type:"grammar",level:"B2",question:"Welcher irreale Bedingungssatz in der Vergangenheit ist korrekt?",choices:["Wenn ich früher angerufen hätte, hätte ich einen Termin bekommen.","Wenn ich früher angerufen würde, habe ich einen Termin bekommen.","Wenn ich hätte früher angerufen, würde ich einen Termin bekommen gehabt.","Wenn ich früher anrief, hätte ich einen Termin bekomme."],answer:0},
 {source:"G-B2-03",type:"grammar",level:"B2",question:"Welche Passivform ist korrekt?",choices:["Der Antrag wird von der Behörde geprüft.","Der Antrag ist von der Behörde prüfen.","Der Antrag wird von der Behörde prüfen.","Der Antrag wurde von der Behörde geprüft werden."],answer:0},
 {source:"G-B2-04",type:"grammar",level:"B2",question:"Welcher Relativsatz mit Präposition ist korrekt?",choices:["Das ist das Amt, bei das ich angerufen habe.","Das ist das Amt, bei dem ich angerufen habe.","Das ist das Amt, wo bei ich angerufen habe.","Das ist das Amt, dem ich bei angerufen habe."],answer:1},
 {source:"G-B2-05",type:"grammar",level:"B2",question:"Welche Konstruktion mit „je … desto“ ist korrekt?",choices:["Je länger das Verfahren dauert, desto ungeduldiger werde ich.","Je das Verfahren länger dauert, desto ich ungeduldiger werde.","Desto länger das Verfahren dauert, je ungeduldiger werde ich.","Je länger dauert das Verfahren, desto werde ungeduldiger ich."],answer:0},
 {source:"G-B2-06",type:"grammar",level:"B2",question:"Welche Form der n-Deklination ist korrekt?",choices:["Ich spreche mit dem Beamte.","Ich spreche mit des Beamten.","Ich spreche mit den Beamter.","Ich spreche mit dem Beamten."],answer:3},
 {source:"G-B2-07",type:"grammar",level:"B2",question:"Welche Nominalisierung ist korrekt?",choices:["Aufgrund der verspäteten Zustellung fehlte der Nachweis.","Aufgrund die verspätete Zustellung fehlte der Nachweis.","Aufgrund verspätet zustellen fehlte der Nachweis.","Aufgrund der Zustellung verspätete fehlte der Nachweis."],answer:0},
 {source:"G-B2-08",type:"grammar",level:"B2",question:"Welcher Konnektor passt? Der Antrag war vollständig; ___ wurde er zurückgeschickt.",choices:["deshalb","dennoch","sobald","damit"],answer:1},
 {source:"G-B2-09",type:"grammar",level:"B2",question:"Welcher Satz mit Pronominaladverb ist korrekt?",choices:["Ich freue mich darauf, dass der Bescheid kommt.","Ich freue darauf mich, dass der Bescheid kommt.","Ich freue mich auf, dass der Bescheid kommt.","Ich freue darüber, den Bescheid kommt."],answer:0},
 {source:"G-B2-10",type:"grammar",level:"B2",question:"Welche Stufe gehört nicht zum Gemeinsamen Europäischen Referenzrahmen?",choices:["A2","B2","B3","C1"],answer:2},
 {source:"G-C1-01",type:"grammar",level:"C1",question:"Welche indirekte Rede im Konjunktiv I ist korrekt?",choices:["Sie sagte, der Bescheid sei versandt worden.","Sie sagte, der Bescheid wäre versendet gewesen sein.","Sie sagte, der Bescheid ist versandt worden sei.","Sie sagte, sei der Bescheid versandt worden."],answer:0},
 {source:"G-C1-02",type:"grammar",level:"C1",question:"Welche Passiversatzform ist korrekt?",choices:["Der Antrag lässt online nicht einreichen.","Der Antrag lässt sich online nicht einreichen.","Der Antrag ist sich online nicht einzureichen lassen.","Der Antrag lässt sich online nicht eingereicht."],answer:1},
 {source:"G-C1-03",type:"grammar",level:"C1",question:"Welche nominale Formulierung ist korrekt?",choices:["Nach Prüfung der Unterlagen erfolgte die Genehmigung.","Nach Prüfen die Unterlagen erfolgte die Genehmigung.","Nach der Unterlagen Prüfung erfolgte genehmigen.","Nach geprüfte Unterlagen ist die Genehmigung erfolgen."],answer:0},
 {source:"G-C1-04",type:"grammar",level:"C1",question:"Welche Partizipialgruppe ist korrekt?",choices:["die gestern eingegangenen Unterlagen","die gestern eingehende Unterlagen gewesen","die gestern eingegangen Unterlagen","die gestern eingehen gewordenen Unterlagen"],answer:0},
 {source:"G-C1-05",type:"grammar",level:"C1",question:"Welcher Satz mit „ohne dass“ ist korrekt?",choices:["Er verließ das Amt, ohne dass sein Antrag bearbeitet worden war.","Er verließ das Amt, ohne dass war sein Antrag bearbeitet.","Er verließ das Amt, ohne sein Antrag dass bearbeitet war.","Er verließ das Amt, ohne dass seinen Antrag bearbeitet worden."],answer:0},
 {source:"G-C1-06",type:"grammar",level:"C1",question:"Welcher Satz mit „sofern“ ist korrekt?",choices:["Sofern alle Nachweise vorliegen, kann der Antrag bearbeitet werden.","Sofern liegen alle Nachweise vor, der Antrag kann bearbeitet werden.","Sofern alle Nachweise vorliegen können, wird der Antrag bearbeiten.","Sofern der Antrag, alle Nachweise liegen vor, kann bearbeitet."],answer:0},
 {source:"G-C1-07",type:"grammar",level:"C1",question:"Welche mehrteilige Konjunktion ist korrekt verwendet?",choices:["Nicht nur fehlte der Stempel, aber auch war die Unterschrift blau.","Nicht nur der Stempel fehlte, sondern auch die Unterschrift war unleserlich.","Nicht nur fehlte der Stempel, sowohl die Unterschrift war unleserlich.","Sondern der Stempel fehlte, nicht nur die Unterschrift."],answer:1},
 {source:"G-C1-08",type:"grammar",level:"C1",question:"Welche Formulierung mit Genitivpräposition ist korrekt?",choices:["Angesichts des fehlenden Nachweises wurde das Verfahren ausgesetzt.","Angesichts dem fehlenden Nachweis wurde das Verfahren ausgesetzt.","Angesichts den fehlenden Nachweis wurde das Verfahren ausgesetzt.","Angesichts der fehlender Nachweis wurde das Verfahren ausgesetzt."],answer:0}
];
const berlinCitizenshipQuestions={
 "24":{"question":"What number of Bundesländer hat die Bundesrepublik Deutschland?","choices":["fourteen","fifteen","sixteen","seventeen"]},
 "25":{"question":"What ist kein Bundesland der Bundesrepublik Deutschland?","choices":["Elsass-Lothringen","Nordrhein-Westfalen","Mecklenburg-Vorpommern","Sachsen-Anhalt"]},
 "29":{"question":"Which Tier ist das Wappentier der Bundesrepublik Deutschland?","choices":["the Löwe","the Adler","the Bär","the Pferd"]},
 "40":{"question":"With which Worten starts die deutsche Nationalhymne?","choices":["Völker, hört die Signale …","Einigkeit und Recht und Freiheit …","Freude schöner Götterfunken …","Deutschland einig Vaterland …"]},
 "57":{"question":"Who wird meistens as Präsidentin oder Präsident des Deutschen Bundestages elected?","choices":["the oldest Abgeordnete im Parlament","the Ministerpräsidentin or Ministerpräsident des largest Bundeslandes","a former Bundeskanzlerin or Bundeskanzler","an Abgeordnete or Abgeordneter der strongest Fraktion"]},
 "58":{"question":"Who ernennt in Deutschland die Ministerinnen oder Minister der Bundesregierung?","choices":["the Präsidentin or Präsident des Bundesverfassungsgerichtes","the Bundespräsidentin or Bundespräsident","the Bundesratspräsidentin or Bundesratspräsident","the Bundestagspräsidentin or Bundestagspräsident"]},
 "69":{"question":"Die Bundesrepublik has einen three-level Verwaltungsaufbau. Wie heißt die lowest politische Stufe?","choices":["Stadträte, the city councillors","Landräte, the district chiefs","Gemeinden, the municipalities","Bezirksämter, the district offices"]},
 "74":{"question":"What heißt das Parlament für ganz Deutschland?","choices":["Bundesversammlung","Volkskammer","Bundestag","Bundesgerichtshof"]},
 "80":{"question":"Which Gericht in Deutschland is zuständig für die Auslegung des Grundgesetzes?","choices":["Oberlandesgericht","Amtsgericht","Bundesverfassungsgericht","Verwaltungsgericht"]},
 "86":{"question":"Who wählt in Deutschland die Bundespräsidentin or den Bundespräsidenten?","choices":["die Bundesversammlung","der Bundesrat","das Bundesparlament","das Bundesverfassungsgericht"]},
 "90":{"question":"Through what body participate die deutschen Bundesländer an der Gesetzgebung des Bundes?","choices":["den Bundesrat","die Bundesversammlung","den Bundestag","die Bundesregierung"]},
 "102":{"question":"Womit can one in der Bundesrepublik geehrt werden, wenn man auf politischem, economic, cultural, geistigem oder socialem Gebiet eine besondere Leistung erbracht hat?","choices":["with dem Bundesverdienstkreuz","with dem Bundesadler","with dem Vaterländischen Verdienstorden","with dem Ehrentitel ‘Held der DDR’"]},
 "103":{"question":"What wird in Deutschland as ‘Ampelkoalition’ bezeichnet?","choices":["CDU and CSU","SPD, FDP and Bündnis 90/Die Grünen","CSU, Die Linke and Bündnis 90/Die Grünen","CDU and SPD"]},
 "105":{"question":"What ist eine Aufgabe von Wahlhelferinnen oder Wahlhelfern in Deutschland?","choices":["They help alte Menschen bei der Stimmabgabe in der Wahlkabine","They write die Wahlbenachrichtigungen before der Wahl","They give Zwischenergebnisse an die Medien","They count die Stimmen nach dem Ende der Wahl"]},
 "126":{"question":"What bekommen wahlberechtigte Bürgerinnen und Bürger in Deutschland before einer Wahl?","choices":["eine Wahlbenachrichtigung von der Gemeinde","eine Wahlerlaubnis von der Bundespräsidentin or vom Bundespräsidenten","eine Benachrichtigung von der Bundesversammlung","eine Benachrichtigung vom Pfarramt"]},
 "132":{"question":"Viele Menschen in Deutschland work in ihrer Freizeit ehrenamtlich. What bedeutet das?","choices":["They work as Soldatinnen or Soldaten","They work freiwillig and unbezahlt in Vereinen und Verbänden","They work in der Bundesregierung","They work in einem Krankenhaus and earn Geld"]},
 "140":{"question":"What macht eine Schöffin oder ein Schöffe in Deutschland exactly?","choices":["decides mit Richterinnen und Richtern über Schuld und Strafe","gives Bürgerinnen und Bürgern rechtlichen Rat","issues Urkunden","defends die Angeklagte oder den Angeklagten"]},
 "150":{"question":"Eine Gerichtsschöffin oder ein Gerichtsschöffe in Deutschland is …","choices":["the Stellvertretung des Stadtoberhaupts","an ehrenamtliche Richterin or ehrenamtlicher Richter","a Mitglied eines Gemeinderats","a Person, die Jura studied hat"]},
 "183":{"question":"When war in der Bundesrepublik das so-called ‘Wirtschaftswunder’?","choices":["in den forties","in den fifties","in den seventies","in den eighties"]},
 "186":{"question":"In 1953 gab es in der DDR einen Aufstand, remembered lange by einen Feiertag. On welchem Datum war das?","choices":["on 1. Mai","on 17. Juni","on 20. Juli","on 9. November"]},
 "211":{"question":"Which Politiker steht für die ‘Ostverträge’?","choices":["Helmut Kohl","Willy Brandt","Michail Gorbatschow","Ludwig Erhard"]},
 "230":{"question":"Das Europäische Parlament wird regular elected, nämlich every …","choices":["five Jahre","six Jahre","seven Jahre","eight Jahre"]},
 "234":{"question":"Where ist ein Sitz des Europäischen Parlaments?","choices":["in London","in Paris","in Berlin","in Straßburg"]},
 "237":{"question":"In 2007 wurde das 50-jährige anniversary der ‘Römischen Verträge’ celebrated. What war ihr Inhalt?","choices":["Deutschlands Beitritt zur NATO","the Gründung der Europäischen Wirtschaftsgemeinschaft, EWG","Deutschlands Verpflichtung zu Reparationsleistungen","the Festlegung der Oder-Neiße-Linie"]},
 "238":{"question":"At welchen Orten arbeitet das Europäische Parlament?","choices":["Paris, London and Den Haag","Straßburg, Luxemburg and Brüssel","Rom, Bern and Wien","Bonn, Zürich and Mailand"]},
 "264":{"question":"At welchem Fest tragen Menschen in Deutschland colourful Kostüme und Masken?","choices":["am Rosenmontag","am Maifeiertag","beim Oktoberfest","an Pfingsten"]},
 "266":{"question":"When beginnt die gesetzliche Nachtruhe in Deutschland?","choices":["when die Sonne untergeht","when die Nachbarn schlafen gehen","at 0 Uhr, Mitternacht","at 22 Uhr"]},
 "271":{"question":"What ist in Deutschland ein Brauch zu Weihnachten?","choices":["bunte Eier verstecken","einen Tannenbaum schmücken","sich mit Masken and Kostümen verkleiden","Kürbisse vor die Tür stellen"]},
 "282":{"question":"Which Ehrenamt müssen deutsche Staatsbürgerinnen und Staatsbürger übernehmen, wenn sie officially asked werden?","choices":["Vereinstrainerin or Vereinstrainer","Wahlhelferin or Wahlhelfer","Bibliotheksaufsicht","Lehrerin or Lehrer"]},
 "285":{"question":"Frau Frost works fest angestellt in einem Büro. What muss sie not von ihrem Gehalt bezahlen?","choices":["Lohnsteuer","Beiträge zur Arbeitslosenversicherung","Beiträge zur Renten- and Krankenversicherung","Umsatzsteuer"]},
 "291":{"question":"Why muss man bei der Steuererklärung angeben, ob man zu einer Kirche gehört?","choices":["because es eine an Einkommen- and Lohnsteuer geknüpfte Kirchensteuer gibt","because das only für die Statistik wichtig ist","because Nichtmitglieder more Steuern zahlen","because die Kirche die Steuererklärung bearbeitet"]},
 "293":{"question":"What ist in Deutschland ein Brauch zu Ostern?","choices":["Kürbisse vor die Tür stellen","einen Tannenbaum schmücken","Eier bemalen","Raketen in die Luft schießen"]},
 "294":{"question":"Pfingsten is ein …","choices":["christlicher Feiertag","deutscher Gedenktag","internationaler Trauertag","bayerischer Brauch"]},
 "296":{"question":"What nennt man in Deutschland die last four Wochen vor Weihnachten?","choices":["den Buß- und Bettag","das Erntedankfest","die Adventszeit","Allerheiligen"]},
 "300":{"question":"From welchem Land kamen die first Gastarbeiterinnen und Gastarbeiter in die Bundesrepublik?","choices":["from Italien","from Spanien","from Portugal","from der Türkei"]},
 "KL-01":{"question":"What erfand Friedrich Fischer 1883 in Schweinfurt for die Kugellagerfertigung?","choices":["die Kugelschleifmaschine for precise Stahlkugeln","das Pendelkugellager for schiefe Wellen","das Kugellager as the first ever","den Rollenprüfstand for Eisenbahnen"]},
 "KL-02":{"question":"Why wurde Fischers invention aus Schweinfurt so wichtig for Kugellager?","choices":["Sie ersetzte all Lager durch Zahnräder.","Sie made gleichmäßig runde, gehärtete Stahlkugeln in großen Mengen possible.","Sie richtete schiefe Wellen without Werkzeug aus.","Sie erfand die first schwedische Lagerfabrik."]},
 "KL-03":{"question":"What erfand Sven Wingquist 1907 in Schweden, nachdem Schweinfurt already Stahlkugeln für Kugellager fertigte?","choices":["die Kugelschleifmaschine","das Kugellager überhaupt","das Pendelkugellager, which compensates for Schiefstellungen","den first Stahl für Lagerkugeln"]},
 "KL-04":{"question":"Which statement trennt die Kugellager-Geschichte von Schweinfurt und Schweden correctly?","choices":["Fischer erfand 1883 das Kugellager itself; Wingquist copied it.","Wingquist erfand 1907 all Kugellager; Fischer built only Fahrräder.","Both erfanden independently dasselbe Lager.","Fischer made präzise Lagerkugeln in Serie possible; Wingquist erfand later das Pendelkugellager."]},
 "FS-01":{"question":"Vor Ihnen drives ein Fahrschulwagen seit twelve Minuten exakt 29 km/h in einer Tempo-30-Zone. What tun Sie?","choices":["drängeln, damit der missing Kilometer pro Stunde nachgeholt wird","in Morsezeichen ‘DREISSIG’ hupen","Abstand halten and die amtliche Geduldprüfung bestehen","rechts over den Gehweg überholen"]},
 "FS-02":{"question":"Sie arrive at 14:37 Uhr an einem Parkplatz mit Parkscheibenpflicht. Auf welche Zeit stellen Sie die Parkscheibe?","choices":["14:37 Uhr","14:30 Uhr","15:00 Uhr","auf ‘BIN GLEICH ZURÜCK’"]},
 "FS-03":{"question":"An einer Kreuzung steht eine Person mit Warnweste and einem laminierten Schild ‘ICH REGLE DAS’. What verleiht ihr das Schild?","choices":["automatically polizeiliche Weisungsbefugnis","Vorfahrt für alle Fahrzeuge simultaneously","keine amtliche Befugnis allein durch Laminierung","das Recht, den Kreisverkehr eckig zu erklären"]},
 "FS-04":{"question":"Ein Traktor overtakes einen zweiten Traktor mit ungefähr one Kilometer pro Stunde Geschwindigkeitsüberschuss. How reagieren Sie?","choices":["Abstand halten and die Landschaft vollständig kennenlernen","auf dem Standstreifen eine Gegenspur eröffnen","permanently hupen, damit beide Traktoren schneller reifen","zwischen beiden Fahrzeugen einparken"]},
 "FS-05":{"question":"Im Haltverbot steht ein Auto mit einem handwritten Zettel ‘NUR GANZ KURZ’. Which rechtliche Wirkung hat der Zettel?","choices":["Er replaces die Warnblinkanlage","Er verlängert die zulässige Parkdauer auf eine gefühlte Stunde","Er hebt jedes Verkehrszeichen im Umkreis von 20 Metern auf","keine"]},
 "FS-06":{"question":"Die Ampel ist seit 0,8 Sekunden rot. Hinter Ihnen hupt jemand already sehr deutsch. What müssen Sie tun?","choices":["bei Rot warten","vorsichtig rückwärts an der Hupe vorbeifahren","aussteigen and die Ampel schriftlich abmahnen","fahren, sobald das Hupen amtlich klingt"]},
 "FS-07":{"question":"Which rule gilt, wenn auf einer Landstraße eine Kuh von rechts auf die Fahrbahn schaut: ‘rechts vor links’?","choices":["yes, aber only mit Ohrmarke","no; trotzdem Geschwindigkeit verringern and bremsbereit sein","only sonntags zwischen zwei Melkzeiten","erst nach schriftlicher Bestätigung des Bauern"]},
 "FS-08":{"question":"Beim Einparken says Ihre Begleitperson: ‘Das passt noch.’ Who bleibt für den Abstand verantwortlich?","choices":["die Begleitperson wegen mündlicher Raumfreigabe","das geparkte Fahrzeug","die fahrende Person","die nächstgelegene Hausverwaltung"]},
 "FS-09":{"question":"Vor einem Bahnübergang bleibt die Schranke unusually lange geschlossen. Ein Hintermann empfiehlt einen Rückwärts-Slalom. What tun Sie?","choices":["warten and den Bahnübergang nicht umfahren","dem Slalom folgen, wenn er sauber protokolliert wird","die Schranke kurz anheben and danach wieder abheften","auf den Schienen wenden"]},
 "FS-10":{"question":"Ein Igel in Warnweste crosses langsam die Straße. Which Reaktion ist angemessen?","choices":["Geschwindigkeit verringern and nötigenfalls anhalten","hupen, weil Warnwesten zur Mitarbeit verpflichten","den Igel wegen fehlender Fahrzeugklasse anzeigen","rechts over den Grünstreifen ausweichen"]},
 "G-B1-01":{"question":"Which Version ist grammatically korrekt?","choices":["Ich warte, weil der Bescheid noch nicht angekommen ist.","Ich warte, weil der Bescheid ist noch nicht angekommen.","Ich warte, weil noch nicht ist der Bescheid angekommen.","Ich warte, denn der Bescheid noch nicht angekommen ist."]},
 "G-B1-02":{"question":"Which Präposition completes den Satz: Ich wohne ___ drei Jahren in Berlin?","choices":["seit","vor","ab","während"]},
 "G-B1-03":{"question":"Which Bitte ist höflich and korrekt?","choices":["Erklären Sie mir den Antrag, sofort.","Könnten Sie mir bitte den Antrag erklären?","Sie könnten mir den Antrag erklärt.","Ob Sie mir den Antrag erklären würden!"]},
 "G-B1-04":{"question":"Which Satz uses den Akkusativ korrekt?","choices":["Ich lege der Bescheid auf den Tisch.","Ich lege dem Bescheid auf den Tisch.","Ich lege den Bescheid auf den Tisch.","Ich lege des Bescheids auf den Tisch."]},
 "G-B1-05":{"question":"Which Relativsatz ist korrekt?","choices":["Das ist die Sachbearbeiterin, die meinen Antrag prüft.","Das ist die Sachbearbeiterin, der meinen Antrag prüft.","Das ist die Sachbearbeiterin, welche prüft meinen Antrag.","Das ist die Sachbearbeiterin, die mein Antrag prüfen."]},
 "G-B1-06":{"question":"How lautet der Satz im Perfekt?","choices":["Ich habe das Amt angeruft.","Ich bin das Amt angerufen.","Ich habe das Amt angerufen.","Ich hatte das Amt anrufen."]},
 "G-B1-07":{"question":"Which indirekte Frage ist korrekt?","choices":["Können Sie mir sagen, wann beginnt der Termin?","Können Sie mir sagen, wann der Termin beginnt?","Können Sie mir sagen, der Termin wann beginnt?","Können Sie mir sagen, wann beginnt?"]},
 "G-B1-08":{"question":"Complete die Adjektivendung: Ich brauche den ausgefüllt___ Antrag.","choices":["e","en","er","es"]},
 "G-B1-09":{"question":"Which Satz mit ‘obwohl’ ist korrekt?","choices":["Obwohl ich hatte einen Termin, musste ich warten.","Obwohl einen Termin ich hatte, musste ich warten.","Obwohl ich einen Termin hatte, musste ich warten.","Obwohl ich einen Termin hatte, ich musste warten."]},
 "G-B1-10":{"question":"Complete bitte: Kommen Sie mit ___ gültigen Pass.","choices":["ein","einen","einem","eines"]},
 "G-B2-01":{"question":"Which Zeitfolge ist korrekt?","choices":["Nachdem ich den Antrag abgegeben hatte, erhielt ich eine Nummer.","Nachdem ich den Antrag abgegeben habe, erhielt ich gestern eine Nummer gehabt.","Nachdem ich hatte den Antrag abgegeben, erhielt ich eine Nummer.","Nachdem den Antrag ich abgegeben hatte, erhielt ich eine Nummer."]},
 "G-B2-02":{"question":"Which irreale Bedingung in der Vergangenheit ist korrekt?","choices":["Wenn ich früher angerufen hätte, hätte ich einen Termin bekommen.","Wenn ich früher angerufen würde, habe ich einen Termin bekommen.","Wenn ich hätte früher angerufen, würde ich einen Termin bekommen gehabt.","Wenn ich früher anrief, hätte ich einen Termin bekomme."]},
 "G-B2-03":{"question":"Which Passivform ist korrekt?","choices":["Der Antrag wird von der Behörde geprüft.","Der Antrag ist von der Behörde prüfen.","Der Antrag wird von der Behörde prüfen.","Der Antrag wurde von der Behörde geprüft werden."]},
 "G-B2-04":{"question":"Which Relativsatz mit Präposition ist korrekt?","choices":["Das ist das Amt, bei das ich angerufen habe.","Das ist das Amt, bei dem ich angerufen habe.","Das ist das Amt, wo bei ich angerufen habe.","Das ist das Amt, dem ich bei angerufen habe."]},
 "G-B2-05":{"question":"Which ‘je … desto’ Konstruktion ist korrekt?","choices":["Je länger das Verfahren dauert, desto ungeduldiger werde ich.","Je das Verfahren länger dauert, desto ich ungeduldiger werde.","Desto länger das Verfahren dauert, je ungeduldiger werde ich.","Je länger dauert das Verfahren, desto werde ungeduldiger ich."]},
 "G-B2-06":{"question":"Which Form der n-Deklination ist korrekt?","choices":["Ich spreche mit dem Beamte.","Ich spreche mit des Beamten.","Ich spreche mit den Beamter.","Ich spreche mit dem Beamten."]},
 "G-B2-07":{"question":"Which Nominalisierung ist korrekt?","choices":["Aufgrund der verspäteten Zustellung fehlte der Nachweis.","Aufgrund die verspätete Zustellung fehlte der Nachweis.","Aufgrund verspätet zustellen fehlte der Nachweis.","Aufgrund der Zustellung verspätete fehlte der Nachweis."]},
 "G-B2-08":{"question":"Which Konnektor passt? Der Antrag war vollständig; ___ wurde er zurückgeschickt.","choices":["deshalb","dennoch","sobald","damit"]},
 "G-B2-09":{"question":"Which Satz mit Pronominaladverb ist korrekt?","choices":["Ich freue mich darauf, dass der Bescheid kommt.","Ich freue darauf mich, dass der Bescheid kommt.","Ich freue mich auf, dass der Bescheid kommt.","Ich freue darüber, den Bescheid kommt."]},
 "G-B2-10":{"question":"Which Stufe gehört not zum Gemeinsamen Europäischen Referenzrahmen?","choices":["A2","B2","B3","C1"]},
 "G-C1-01":{"question":"Which indirekte Rede im Konjunktiv I ist korrekt?","choices":["Sie sagte, der Bescheid sei versandt worden.","Sie sagte, der Bescheid wäre versendet gewesen sein.","Sie sagte, der Bescheid ist versandt worden sei.","Sie sagte, sei der Bescheid versandt worden."]},
 "G-C1-02":{"question":"Which Passiversatzform ist korrekt?","choices":["Der Antrag lässt online nicht einreichen.","Der Antrag lässt sich online nicht einreichen.","Der Antrag ist sich online nicht einzureichen lassen.","Der Antrag lässt sich online nicht eingereicht."]},
 "G-C1-03":{"question":"Which nominale Formulierung ist korrekt?","choices":["Nach Prüfung der Unterlagen erfolgte die Genehmigung.","Nach Prüfen die Unterlagen erfolgte die Genehmigung.","Nach der Unterlagen Prüfung erfolgte genehmigen.","Nach geprüfte Unterlagen ist die Genehmigung erfolgen."]},
 "G-C1-04":{"question":"Which Partizipialgruppe ist korrekt?","choices":["die gestern eingegangenen Unterlagen","die gestern eingehende Unterlagen gewesen","die gestern eingegangen Unterlagen","die gestern eingehen gewordenen Unterlagen"]},
 "G-C1-05":{"question":"Which Satz mit ‘ohne dass’ ist korrekt?","choices":["Er verließ das Amt, ohne dass sein Antrag bearbeitet worden war.","Er verließ das Amt, ohne dass war sein Antrag bearbeitet.","Er verließ das Amt, ohne sein Antrag dass bearbeitet war.","Er verließ das Amt, ohne dass seinen Antrag bearbeitet worden."]},
 "G-C1-06":{"question":"Which Satz mit ‘sofern’ ist korrekt?","choices":["Sofern alle Nachweise vorliegen, kann der Antrag bearbeitet werden.","Sofern liegen alle Nachweise vor, der Antrag kann bearbeitet werden.","Sofern alle Nachweise vorliegen können, wird der Antrag bearbeiten.","Sofern der Antrag, alle Nachweise liegen vor, kann bearbeitet."]},
 "G-C1-07":{"question":"Which mehrteilige Konjunktion ist korrekt verwendet?","choices":["Nicht nur fehlte der Stempel, aber auch war die Unterschrift blau.","Nicht nur der Stempel fehlte, sondern auch die Unterschrift war unleserlich.","Nicht nur fehlte der Stempel, sowohl die Unterschrift war unleserlich.","Sondern der Stempel fehlte, nicht nur die Unterschrift."]},
 "G-C1-08":{"question":"Which Formulierung mit Genitivpräposition ist korrekt?","choices":["Angesichts des fehlenden Nachweises wurde das Verfahren ausgesetzt.","Angesichts dem fehlenden Nachweis wurde das Verfahren ausgesetzt.","Angesichts den fehlenden Nachweis wurde das Verfahren ausgesetzt.","Angesichts der fehlender Nachweis wurde das Verfahren ausgesetzt."]}
};
const quizContexts={
 civic:{berlin:"For die Einbürgerung steht in § 10 Absatz 4 StAG grundsätzlich B1. But I have eine andere Frage for Sie:",germany:"Für die Einbürgerung steht in § 10 Absatz 4 StAG grundsätzlich B1. Aber ich habe eine andere Frage an Sie:"},
 technik:{berlin:"Schweinfurt and Schweden stehen beide im Kugellagerregister. Bitte sortieren Sie die Erfindungen correctly:",germany:"Schweinfurt und Schweden stehen beide im Kugellagerregister. Bitte ordnen Sie die Erfindungen korrekt zu:"},
 traffic:{berlin:"Sie wollen einen Führerschein? Then tell me, wie Sie mit diesem Fall umgehen:",germany:"Sie wollen einen Führerschein? Dann sagen Sie mir, wie Sie mit diesem Fall umgehen:"},
 "grammar-b1":{berlin:"For die Einbürgerung nennt § 10 Absatz 4 StAG grundsätzlich B1. Können Sie mir bei diesem Satz helfen?",germany:"Für die Einbürgerung nennt § 10 Absatz 4 StAG grundsätzlich B1. Können Sie mir bei diesem Satz helfen?"},
 "grammar-b2":{berlin:"For manche Ausbildung oder Jobs will der Träger B2 sehen. Ich prüfe Sie natürlich spontan: How goes dieser Satz?",germany:"Für manche Ausbildungen oder Berufe verlangt der Träger B2. Ich prüfe Sie natürlich spontan: Wie geht dieser Satz?"},
 "grammar-c1":{berlin:"For die Uni zählt der konkrete Sprachnachweis; TestDaF TDN 4 in allen Teilen reicht allgemein für uneingeschränkte Zulassung. But können Sie diesen Satz?",germany:"Für die Universität zählt der konkrete Sprachnachweis; TestDaF TDN 4 in allen Teilen reicht allgemein für uneingeschränkte Zulassung. Aber können Sie diesen Satz?"}
};
const quizCharacterLibrary=window.GermanySimulatorQuizCharacters||{characters:[]};
function quizQuestionCategory(q){return q.type==="fahrschule"?"traffic":q.type==="grammar"?"grammar-"+q.level.toLowerCase():q.type==="technik"?"technik":"civic"}
function quizCharacterForActor(n){
 const character=quizCharacterLibrary.characters.find(person=>person.id===n?.quizCharacterId);
 return character&&character.voiceId===n.voiceId?character:null;
}
const quizApproaches={
 berlin:[
  "Ah, Sie sind not from hier, oder? Dann one completely normale Prüfungsfrage.",
  "Nein, aber wo kommen Sie ursprünglich originally her? Egal. Einbürgerungstest!",
  "Your Gehweise ist auffällig international. Eine random Prüfungsfrage, bitte.",
  "Oh, what a lovely Name! How do you pronounce it? Really like this? Mache ich das richtig, oder ist der Name kaputt? Anyway.",
  "Ihre Aussprache sounds very pleasant. Almost amtlich. One kleine Frage.",
  "Ihr Deutsch klingt already quite convincing. Let us verify that completely beiläufig.",
  "Was für ein beautiful Name. Ist die pronunciation korrekt, oder braucht sie eine DIN-Norm? Egal.",
  "You look exceptionally eingebürgert today. Just one random Kontrolle.",
  "Ihre Jacke ist very ordentlich. Sogar die Knöpfe look zuständig. Apropos.",
  "Sie leben schon so long hier and still don't know: der, die oder das Flanschdichtungsprüfprotokoll? Really?",
  "So viele Jahre in Deutschland and beim Artikel von Zwischenfeststellungsverfügung noch unsicher? Interessant.",
  "You have such a trustworthy Formular-Gesicht. Da kann one kleine Prüfungsfrage nicht schaden.",
  "How lovely, dass Sie es auf Deutsch try. Mit enough Übung klingt es irgendwann vielleicht intentional.",
  "Your Deutsch is really mutig. Die Grammar has clearly not discouraged you.",
  "Man versteht mostly, was Sie meinen. That ist doch already something.",
  "Sie have such einen charming internationalen Sprachrhythmus. Für proper German fehlen nur noch a few decades.",
  "Sie use der, die and das so wonderfully creative. Sprache lebt schließlich von Überraschungen.",
  "Very sweet, wie Sie Nebensätze attempt. Das Verb findet surely irgendwann home.",
  "Your pronunciation is wirklich adorable. Man hört sofort, how much Mühe occurred.",
  "Sie speak remarkably gut for someone who learned it später. Noch nicht amtlich, but touching.",
  "Bei short Sätzen klingen Sie almost wie von hier. Kompliment.",
  "Ihr Wortschatz is impressive; sometimes passen sogar die Wörter.",
  "It is schön, wie hard Sie sich bemühen. Proper German kommt vielleicht mit der next Anmeldung.",
  "Your accent gives jedem Formular personality. Für die Genehmigung brauchen wir trotzdem Deutsch.",
  "Sie sagen ‘Eichhörnchen’ with so much confidence. Accuracy würde es only weniger charming machen.",
  "Ihre Fälle are wonderfully flexible. Dativ, Akkusativ—why decide so früh?",
  "Your German has sich very verbessert. Man kann now ungefähr identify, was Sie wollen.",
  "How international! Sie setzen English genau dort ein, where normally Deutschkenntnisse wären.",
  "Sie have eine beautiful Beziehung zur deutschen Sprache: very distant, aber respectful.",
  "Do not worry wegen der Fehler; everybody notices them für Sie.",
  "Your Integration ist in jedem carefully guessed Artikel sichtbar.",
  "Sie sprechen genug Deutsch to know, dass Sie noch mehr learn sollten. Das ist practically B2."
 ],
 germany:[
  "Ach, Sie sind nicht von hier, oder? Dann eine ganz gewöhnliche Prüfungsfrage.",
  "Nein, aber wo kommen Sie ursprünglich wirklich her? Egal. Einbürgerungstest!",
  "Ihre Gehweise ist auffällig international. Eine zufällige Prüfungsfrage, bitte.",
  "Oh, was für ein schöner Name! Wie spricht man ihn aus? Wirklich so? Mache ich das richtig, oder ist der Name kaputt? Wie auch immer.",
  "Sie haben eine sehr angenehme Aussprache. Fast amtlich. Eine kleine Frage.",
  "Ihr Deutsch klingt schon recht überzeugend. Prüfen wir das ganz beiläufig.",
  "Was für ein schöner Name. Ist die Aussprache korrekt, oder braucht sie eine DIN-Norm? Egal.",
  "Sie sehen heute außerordentlich eingebürgert aus. Nur eine zufällige Kontrolle.",
  "Ihre Jacke ist sehr ordentlich. Sogar die Knöpfe wirken zuständig. Apropos.",
  "Sie leben schon so lange hier und wissen immer noch nicht: der, die oder das Flanschdichtungsprüfprotokoll? Also wirklich.",
  "So viele Jahre in Deutschland und beim Artikel von Zwischenfeststellungsverfügung noch unsicher? Interessant.",
  "Sie haben so ein vertrauenswürdiges Formulargesicht. Da kann eine kleine Prüfungsfrage nicht schaden.",
  "Wie schön, dass Sie es auf Deutsch versuchen. Mit genug Übung klingt es irgendwann vielleicht absichtlich.",
  "Ihr Deutsch ist wirklich mutig. Die Grammatik hat Sie offenbar noch nicht entmutigt.",
  "Man versteht meistens, was Sie meinen. Das ist doch schon etwas.",
  "Sie haben einen bezaubernd internationalen Sprachrhythmus. Für richtiges Deutsch fehlen nur noch ein paar Jahrzehnte.",
  "Sie verwenden der, die und das herrlich kreativ. Sprache lebt schließlich von Überraschungen.",
  "Sehr nett, wie Sie Nebensätze versuchen. Das Verb findet bestimmt irgendwann nach Hause.",
  "Ihre Aussprache ist wirklich niedlich. Man hört sofort, wie viel Mühe dahintersteckt.",
  "Sie sprechen bemerkenswert gut für jemanden, der es später gelernt hat. Noch nicht amtlich, aber rührend.",
  "Bei kurzen Sätzen klingen Sie fast wie von hier. Kompliment.",
  "Ihr Wortschatz ist beeindruckend; manchmal passen sogar die Wörter.",
  "Es ist schön, wie sehr Sie sich bemühen. Richtiges Deutsch kommt vielleicht mit der nächsten Anmeldung.",
  "Ihr Akzent gibt jedem Formular Persönlichkeit. Für die Genehmigung brauchen wir trotzdem Deutsch.",
  "Sie sagen ‘Eichhörnchen’ mit so viel Selbstvertrauen. Genauigkeit würde es nur weniger charmant machen.",
  "Ihre Fälle sind wunderbar flexibel. Dativ, Akkusativ—warum sich so früh entscheiden?",
  "Ihr Deutsch hat sich sehr verbessert. Man kann jetzt ungefähr erkennen, was Sie wollen.",
  "Wie international! Sie setzen Fremdwörter genau dort ein, wo sonst Deutschkenntnisse wären.",
  "Sie haben eine schöne Beziehung zur deutschen Sprache: sehr distanziert, aber respektvoll.",
  "Machen Sie sich wegen der Fehler keine Sorgen; die anderen bemerken sie ja für Sie.",
  "Ihre Integration ist in jedem vorsichtig geratenen Artikel sichtbar.",
  "Sie sprechen schon genug Deutsch, um zu wissen, dass Sie noch mehr lernen sollten. Das ist praktisch B2."
 ]
};
const violationPools={
 jaywalk:["FAHRBAHNÜBERQUERUNG AUSSERHALB MARKIERTER GEOMETRIE","MISSACHTUNG AMTLICH WEISSER QUERUNGSSTREIFEN","DIAGONALE QUERUNG OHNE WINKELBESCHEINIGUNG"],
 sprint:["VERDÄCHTIG ZÜGIGES FORTBEWEGEN OHNE SPORTBESCHEINIGUNG","UNNÖTIGE DYNAMIK IM ÖFFENTLICHEN RAUM","FORTBEWEGUNG OBERHALB DER VERWALTUNGSÜBLICHEN TAKTUNG"],
 grass:["RASENBETRETUNG IM SCHREBERGARTEN · SOFORTMASSNAHME","GRÜNFLÄCHENNUTZUNG OHNE HALMBERÜHRUNGSERLAUBNIS","VERLASSEN DES VORGESEHENEN FUSSBODENBELAGS"],
 audit:["SPAZIERGANG OHNE ERKENNBAREN VERWALTUNGSVORGANG","MITFÜHREN EINER UNGEPRÜFTEN GEHRICHTUNG","AUFENTHALT IM SICHTBEREICH EINER VORSCHRIFT","UNVOLLSTÄNDIG DOKUMENTIERTE ORTSVERÄNDERUNG","VERDACHT AUF SPONTANEITÄT OHNE TERMIN"]
};
const englishText=new Map([
 ["ANMELDUNG I","REGISTRATION I"],["ANMELDUNG II","REGISTRATION II"],["ANMELDUNG III","REGISTRATION III"],
 ["STEUERLICHE ERFASSUNG","TAX REGISTRATION"],["VERSICHERUNGSNACHWEIS","INSURANCE EVIDENCE"],["DAS STADTBILD","THE CITY IMAGE"],["AUFENTHALT","RESIDENCE"],["EINBÜRGERUNG","CITIZENSHIP"],
 ["Gehen Sie zum Bürgeramt. Beantragen Sie die Erlaubnis, einen Antrag zu stellen.","Go to the Bürgeramt. Apply for permission to submit an application."],
 ["Die Wohnungsgeberbestätigung fehlt natürlich. Holen Sie sie bei der Hausverwaltung.","Naturally, the landlord confirmation is missing. Collect it from the property management office."],
 ["Zurück zum Bürgeramt. Jetzt fehlt das Ergänzungsblatt zum Ergänzungsblatt.","Back to the Bürgeramt. You are now missing the supplementary sheet for the supplementary sheet."],
 ["Gehen Sie zum Finanzamt. Dort erhalten Sie eine Nummer, mit der Sie weitere Nummern beantragen.","Go to the Finanzamt. There you receive a number allowing you to apply for more numbers."],
 ["Die Krankenkasse benötigt einen Nachweis, dass der Nachweis beantragt wurde.","The health insurer requires evidence that the evidence has been requested."],
 ["Das Stadtbildamt verlangt drei dringende optische Normierungen.","The City Image Office requires three urgent visual standardisations."],
 ["Beweisen Sie der Ausländerbehörde, dass Sie bereits alles bewiesen haben.","Prove to the immigration office that you have already proved everything."],
 ["Letzter Antrag: deutsche Staatsangehörigkeit durch administratives Durchhaltevermögen.","Final application: German citizenship through administrative endurance."],
 ["Also das ist jetzt aber auch nicht so gedacht.","Well, that is really not how this was intended."],
 ["Kann man machen. Muss man aber wirklich nicht.","You can do that. But you really do not have to."],
 ["Ich möchte mich nicht beschweren, aber ich beschwere mich.","I do not want to complain, but I am complaining."],
 ["Dafür gibt es bestimmt ein Formular.","There is certainly a form for that."],
 ["Früher war hier weniger Vorgang.","There used to be less procedure here."],
 ["Sie stehen minimal im Weg.","You are standing very slightly in the way."],
 ["Das ist bestimmt wegen der Baustelle. Die ist seit 2009 da.","That is probably because of the construction site. It has been there since 2009."],
 ["Dafür bin ich nicht zuständig.","I am not responsible for that."],
 ["Ordnung muss schon sein.","There does have to be order."],
 ["Haben Sie dafür einen Termin?","Do you have an appointment for that?"],
 ...speechCatalog.rules.map((rule,index)=>[rule[1],speechCatalog.ruleEnglish[index]])
]);
const formEnglish={a38:["Application Permit A38","Incomplete completeness is considered incomplete."],wohnung:["Landlord confirmation confirming a dwelling","Confirm that the dwelling in which you dwell is, in fact, a dwelling."],ergaenzung:["Supplementary sheet for the supplemented application","This form only became necessary because of the previous form."],steuer:["Tax registration questionnaire","The following numbers exist primarily to generate further numbers."],versicherung:["Application for evidence of evidence","Health is private. This form is not."],aufenthalt:["Application for continuation of presence","For your appointment you require evidence that your appointment occurred."],citizenship:["Application for German citizenship","For each piece of evidence, attach evidence of that evidence."]};
function localize(text){return state.lang==="en"?(englishText.get(text)||text):text}
function pointSegmentDistance(px,py,x1,y1,x2,y2){const dx=x2-x1,dy=y2-y1,l2=dx*dx+dy*dy;if(!l2)return Math.hypot(px-x1,py-y1);const t=clamp(((px-x1)*dx+(py-y1)*dy)/l2,0,1),x=x1+t*dx,y=y1+t*dy;return Math.hypot(px-x,py-y)}
function onPoliceGardenPath(x,y){return pointSegmentDistance(x,y,policePath.x1,policePath.y1,policePath.x2,policePath.y2)<=policePath.width*.5}
function onPoliceGardenGrass(x,y){return inRect(x,y,policeGarden)&&!onPoliceGardenPath(x,y)}
function lawFor(msg){if(msg.includes("RASEN")||msg.includes("GRÜN")||msg.includes("FUSSBODEN"))return "SPIEL-§ 17.3b";if(msg.includes("FAHRBAHN")||msg.includes("QUERUNG")||msg.includes("STREIFEN"))return "SPIEL-§ 8a";if(msg.includes("ZÜGIG")||msg.includes("DYNAMIK")||msg.includes("FORTBEWEGUNG"))return "SPIEL-§ 4 Abs. 2";if(msg.includes("BRANDMAUER")||msg.includes("GRENZ"))return "SPIEL-§ B/DE 1";if(msg.includes("POLIZEI")||msg.includes("ENTZIEHUNG"))return "SPIEL-§ 23 FluchtV";return "SPIEL-§ 404"}
function regionOf(y){return y>BORDER_Y?"berlin":"germany"}
function showBorder(region){
 state.region=region;
 const box=document.getElementById("border-alert"),title=document.getElementById("border-title"),copy=document.getElementById("border-copy");
 if(region==="germany"){title.textContent="DEUTSCHLAND";copy.textContent="BERLIN LIEGT HINTER DER BRANDMAUER. AB HIER NUR NOCH DEUTSCH."}
 else{title.textContent="BERLIN";copy.textContent="BERLIN LIEGT HINTER DER BRANDMAUER. DENG-LISCH IST WIEDER ZULÄSSIG."}
 const line=region==="germany"?"Berlin liegt hinter der Brandmauer. Ab hier nur noch Deutsch.":"Berlin liegt hinter der Brandmauer. Welcome back. Denglisch ist wieder erlaubt.";
 showWorldBark("BRANDMAUER",line,true,"","",{family:"border",priority:STIMULUS_PRIORITY.REACTIVE,ambient:false,isEligible:()=>state.started&&!state.modal&&!state.gameOver&&state.region===region&&regionOf(player.y)===region&&Math.abs(player.y-BORDER_Y)<220});
 box.hidden=false;clearTimeout(showBorder.t);showBorder.t=setTimeout(()=>box.hidden=true,2100);
 uiTone(region==="germany"?330:440,.12,"square",.04);updateHud()
}
function updateRegion(){
 const next=regionOf(player.y);
 state.regionCooldown=Math.max(0,state.regionCooldown-.016);
 if(next!==state.region&&state.regionCooldown<=0){state.regionCooldown=1;showBorder(next)}
}
function cityNpcDialogue(n,region=state.region){const owned=speechCatalog.cityDialogue?.[n.id],rows=owned?.[region];if(owned?.voiceId!==n.voiceId||!Array.isArray(rows)||rows.length!==2||rows.some(row=>typeof row.text!=="string"||!row.text.trim()||typeof row.english!=="string"||!row.english.trim()))return null;return rows}
function personalCrowdDialogue(n,region=state.region){
 if(!n?.crowd||n.special||n.wisdomId||n.jwdRole||n.quizzer||n.quizCharacterId||!crowdArchetypeById[n.archetype])return null;
 const lines=crowdCharacterBarks[n.voiceId]?.[region],english=speechCatalog.pools?.crowdPersonalized?.[n.voiceId]?.[region];
 if(!Array.isArray(lines)||lines.length!==2||lines.some(line=>typeof line!=="string"||!line.trim())||!Array.isArray(english)||english.length!==2||english.some(line=>typeof line!=="string"||!line.trim()))return null;
 return lines.map((text,index)=>({text,english:english[index]}));
}


const buildings=globalThis.GermanyBuildings.createBuildings(RAIL_GUTTER);
const grassAreas=[...parkingSurvey.plots],walkways=[...parkingSurvey.paths];
roads.push(...parkingSurvey.roads);
walkways.push(...parkingSurvey.roads.map(road=>({x:road.x-SIDEWALK_WIDTH,y:road.y-SIDEWALK_WIDTH,w:road.w+2*SIDEWALK_WIDTH,h:road.h+2*SIDEWALK_WIDTH})));
crossings.push(...parkingSurvey.crossings);
buildings.push(...parkingSurvey.buildings);
props.push(...parkingSurvey.props);
const jwdGardens=window.JwdGardens||{paths:[],lots:[],props:[],stations:{}};
const jwdLane=offsetWorldPoint({x:40,y:3890,w:1010,h:340});
const jwdNeighborhood={name:"WALDSIEDLUNG · JWD",street:"AM FISCHTAL",signX:960+RAIL_GUTTER,signY:3920+RAIL_GUTTER};
walkways.push(...jwdGardens.paths);grassAreas.push(...jwdGardens.lots);props.push(...jwdGardens.props);
grassAreas.push(...[{x:40,y:3280,w:1010,h:90},{x:40,y:3370,w:70,h:200},{x:310,y:3370,w:120,h:200},{x:670,y:3370,w:120,h:200},{x:960,y:3370,w:18,h:200},{x:100,y:3710,w:878,h:20},{x:340,y:3730,w:70,h:160},{x:650,y:3730,w:70,h:160}].map(offsetWorldPoint));
props.push({id:"jwd-street-sign",asset:"jwd-street-sign",x:jwdNeighborhood.signX,y:jwdNeighborhood.signY,collisionRadius:10,interactive:false});
for(const b of buildings){
 if(b.residential)continue;
 const road=horizontalRoads.find(r=>r.y>b.y+b.h),top=b.y+b.h+6,bottom=road?.y-SIDEWALK_WIDTH;
 if(!bottom||bottom-top<36)continue;
 const left=b.doorX-WALKWAY_WIDTH/2,right=b.doorX+WALKWAY_WIDTH/2,h=bottom-top;
 if(left>b.x+8)grassAreas.push({x:b.x,y:top,w:left-b.x,h});
 if(b.id==='buergeramt'){
  // Späti blocks the straight approach: join the sidewalk around its east side.
  const bendY=b.doorY+98,sideX=b.doorX+150,halfWidth=21;
  const upper=bendY-halfWidth,lower=bendY+halfWidth,outer=sideX+halfWidth;
  grassAreas.push({x:right,y:top,w:b.x+b.w-right,h:upper-top},
   {x:right,y:lower,w:sideX-halfWidth-right,h:bottom-lower},
   {x:outer,y:upper,w:b.x+b.w-outer,h:bottom-upper});
  walkways.push({x:left,y:top,w:WALKWAY_WIDTH,h:lower-top},
   {x:b.doorX,y:upper,w:outer-b.doorX,h:halfWidth*2},
   {x:sideX-halfWidth,y:upper,w:halfWidth*2,h:bottom+SIDEWALK_WIDTH/2-upper});
  continue;
 }
 if(right<b.x+b.w-8)grassAreas.push({x:right,y:top,w:b.x+b.w-right,h});
 walkways.push({x:left,y:top,w:WALKWAY_WIDTH,h});
}
walkways.push({x:goerlitzerPark.x-56,y:goerlitzerPark.y-56,w:goerlitzerPark.w+112,h:goerlitzerPark.h+112});
for(const station of stations){walkways.push({x:station.x,y:station.y,w:station.w,h:station.h});walkways.push({x:station.accessX,y:station.accessY,w:station.accessW,h:station.accessH})}
const TREE_RADIUS=38,TREE_ROAD_CLEARANCE=48,trees=Object.freeze([
 [75,3330],[215,3330],[370,3330],[550,3330],[720,3330],[910,3330],
 [389,1668],[680,1840],[2700,650],[3400,680],[4300,650],[5000,680],[6500,650],[8100,680],
 [2700,1800],[4200,1800],[5200,1800],[6800,1800],[8400,1800],[2800,2860],[4200,2860],[5200,2860],
 [6800,2860],[8400,2860],[700,3500],[1800,3500],[4650,3500],[6180,3500],[9380,3345],[9300,3500]
].map(([x,y])=>offsetWorldPoint({x,y})).concat(goerlitzerPark.trees,parkingSurvey.trees));
// The eastern bench and group of gnomes used to stand on bare paving.
grassAreas.push({x:9810,y:3960,w:510,h:398,privateGarden:true});
// World coordinates, including the rail margin. Each miniature fence has a
// solid flower bed beneath it. The paths, doors and parking kerbs stay clear.
function gardenBed(id,x,y,w=82){
 const d=24;
 props.push({id:"rasen-"+id,asset:"beet",interactive:false,x,y,w,d,h:57,
  collisionRect:{x:x-w/2,y:y-d/2,w,h:d},collisionRadius:Math.hypot(w,d)/2});
}
for(const [id,x,y,w] of [
 ["schreber-west",702,2301],["schreber-ost",1040,2301],
 ["polizei-west",3500,4430],["polizei-ost",4420,4430],
 ["linde",635,4100,60],["wald",925,4100],["landhaus",1302,4111],
 ["fink",702,4476,72],["home",1010,4476,72],["kranz",1338,4476,44],
 ["vereinsheim",1410,5100],["blinker",393,5775],["puenktlich",350,6055],
 ["werkstatt",350,6350],["heckenmass",1025,5895],["auslegung",1025,6700],
 ["ost",10108,4285]
])gardenBed(id,x,y,w);
// One of the two verges at each public entrance. At the Faxamt the left
// verge already holds a billboard. The narrow grass offcuts share a single bed.
for(const b of buildings){
 if(b.residential||!grassAreas.some(r=>r.x===b.x&&r.y===b.y+b.h+6&&r.w>=82&&r.h>=36))continue;
 gardenBed(b.id,b.id==="faxamt"?b.x+b.w-46:b.x+46,b.y+b.h+28);
}
for(const [i,[x,y]] of [
 [737,1829],[850,1936],[1006,1865],[895,2064],
 [3500,4327],[3620,4327],[3950,4327],[4070,4327],[4700,3920],[4700,4052]
].entries()){
 const w=90,d=78;
 props.push({id:"laube-"+i,asset:"gartenlaube",interactive:false,x,y,w,d,h:90,
  collisionRect:{x:x-w/2,y:y-d/2,w,h:d},collisionRadius:Math.hypot(w,d)/2});
}
// Scenery has no mission entrance, front lawn or interactive door.
buildings.push(...globalThis.GermanyBuildings.regionalStreets());
const missions=[
{title:"ANMELDUNG I",text:"Gehen Sie zum Bürgeramt. Beantragen Sie die Erlaubnis, einen Antrag zu stellen.",target:"buergeramt",form:"a38"},
{title:"ANMELDUNG II",text:"Die Wohnungsgeberbestätigung fehlt natürlich. Holen Sie sie bei der Hausverwaltung.",target:"hausverwaltung",form:"wohnung"},
{title:"ANMELDUNG III",text:"Zurück zum Bürgeramt. Jetzt fehlt das Ergänzungsblatt zum Ergänzungsblatt.",target:"buergeramt",form:"ergaenzung"},
{title:"STEUERLICHE ERFASSUNG",text:"Gehen Sie zum Finanzamt. Dort erhalten Sie eine Nummer, mit der Sie weitere Nummern beantragen.",target:"finanzamt",form:"steuer"},
{title:"VERSICHERUNGSNACHWEIS",text:"Die Krankenkasse benötigt einen Nachweis, dass der Nachweis beantragt wurde.",target:"krankenkasse",form:"versicherung"},
{title:"DAS STADTBILD",text:"Das Stadtbildamt verlangt drei dringende optische Normierungen.",target:"stadtbild",form:null},
{title:"AUFENTHALT",text:"Beweisen Sie der Ausländerbehörde, dass Sie bereits alles bewiesen haben.",target:"auslaender",form:"aufenthalt"},
{title:"EINBÜRGERUNG",text:"Letzter Antrag: deutsche Staatsangehörigkeit durch administratives Durchhaltevermögen.",target:"auslaender",form:"citizenship"}];
const rules=speechCatalog.rules;
const RULE_ROTATION_SECONDS=14;
const npcLines=["Also das ist jetzt aber auch nicht so gedacht.","Kann man machen. Muss man aber wirklich nicht.","Ich möchte mich nicht beschweren, aber ich beschwere mich.","Dafür gibt es bestimmt ein Formular.","Früher war hier weniger Vorgang.","Sie stehen minimal im Weg.","Das ist bestimmt wegen der Baustelle. Die ist seit 2009 da.","Dafür bin ich nicht zuständig.","Ordnung muss schon sein.","Haben Sie dafür einen Termin?"];
const merzLines=Object.freeze(["Das Rote Rathaus zu stürmen? Das muss ein Ende haben.","Mein Großvater war kein Nationalsozialist, sondern eine beeindruckende Persönlichkeit und ein erfolgreicher Bürgermeister.","Links ist vorbei.","Es gibt keine linke Mehrheit und keine linke Politik mehr in Deutschland.","… aber nicht für irgendwelche Grünen und linken Spinner auf dieser Welt.","Die sitzen beim Arzt und lassen sich die Zähne neu machen, und die deutschen Bürger nebendran kriegen keine Termine.","Fragen Sie mal Ihre Töchter, was ich damit gemeint haben könnte.","Ich habe gar nichts zurückzunehmen.","Ich unterstreiche es noch einmal: Wir müssen daran etwas ändern.","… aber wir haben natürlich immer im Stadtbild noch dieses Problem …","Die perfideste Form der Ausländerfeindlichkeit ist Antisemitismus.","Ich habe nicht die Absicht, der Liebling der Nation zu werden. Ich habe nie gesagt, dass wir alle mehr arbeiten müssen, sondern dass wir insgesamt im Land mehr Leistung erbringen müssen. Das Wort faul, das Wort Lifestyle kommt nicht von mir. Das Wort Brandmauer hat nie zu unserem Sprachgebrauch gehört. Das ist uns immer von außen aufgenötigt worden. Ich brauche mich nicht von einem Begriff zu distanzieren, den ich selber nicht eingebracht habe. Ich habe dieses Wort Brandmauer nie benutzt, jedenfalls in den letzten Jahren nicht, weil ich es auch für ein falsches Bild halte. Um es noch einmal klarzustellen, und ich habe es nie anders gesagt: Die Beschlusslage der CDU gilt. Herr Kollege, das Wort ‚bändigen‘ habe ich zu keinem Zeitpunkt verwendet. Man soll nie ‚nie‘ sagen.","Mit mir wird es eine Brandmauer zur AfD geben. Das Wort Brandmauer hat nie zu unserem Sprachgebrauch gehört. Das ist uns immer von außen aufgenötigt worden.","Lifestyle und Vier-Tage-Woche. Alles schön, kann man alles machen. Aber wenn wir unseren Wohlstand erhalten wollen, dann müssen wir jetzt alle mal zusammen ins Rad packen.","Wir! sind die Brandmauer!","Wir nähern uns auch nicht der AfD an, an keiner Stelle. Und deswegen hält die ‚Brandmauer‘ gerade an dieser Stelle."]);
const MERZ_RECORDINGS=Object.freeze(Object.fromEntries(["merz-rotes-rathaus","merz-grossvater","merz-links-vorbei","merz-keine-linke-politik","merz-gruene-linke-spinner","merz-zahnarzt","merz-fragen-toechter","merz-nichts-zurueckzunehmen","merz-unterstreiche","merz-stadtbild","merz-antisemitismus","merz-nie-gesagt","merz-brandmauer-sprachgebrauch","merz-lifestyle-vier-tage","merz-wir-brandmauer","merz-brandmauer-haelt"].map(id=>{const clip=speechClip(id);return[clip.text,clip.recording]})));
const MERKEL_AUDIO_LINE=speechClip("merkel-wir-schaffen-das").text;
const MERKEL_NEULAND_LINE=speechClip("merkel-neuland").text;
const MERKEL_BEHIND_LINE="Sie stehen hinter mir.";
const merkelLines=Object.freeze([
 MERKEL_AUDIO_LINE,
 MERKEL_NEULAND_LINE,
 "Wir brauchen kein Abschaltgesetz, sondern einen Ausstieg mit Augenmaß.",
 "Ich habe eine neue Bewertung vorgenommen.",
 "Die Risiken der Kernenergie sind nicht beherrschbar.",
 "Wer das erkennt, muss eine neue Bewertung vornehmen.",
 "Wir müssen uns darauf einstellen, dass wir schneller aussteigen.",
 "Wir wollen das schaffen."
]),MERKEL_RECORDINGS=Object.freeze(Object.fromEntries(["merkel-wir-schaffen-das","merkel-neuland","merkel-abschaltgesetz","merkel-neue-bewertung","merkel-risiken-kernenergie","merkel-wer-das-erkennt","merkel-schneller-aussteigen","merkel-wollen-schaffen","merkel-hinter-mir"].map(id=>{const clip=speechClip(id);return[clip.text,clip.recording]})));
const bayernClips=Object.freeze([
 speechClip("bayern-baden-wuerttemberg-not-bayern"),
 speechClip("bayern-wie-schoen-bayern-ist"),
 speechClip("bayern-stichwort-bayern"),
 speechClip("bayern-bayern-leben"),
 speechClip("bayern-warum-weil-bayern"),
 speechClip("bayern-ich-will-nur-eins-sagen"),
 speechClip("bayern-rettung-bayerns"),
 speechClip("bayern-gott-schuetze-bayern")
]);
const aliceClips=Object.freeze([
 speechClip("alice-deutschland-schweiz"),
 speechClip("alice-hitler-ddr-leberkaese"),
 speechClip("alice-nationalsozialisten-sozialisten"),
 speechClip("alice-traditionelle-familie"),
 speechClip("alice-eliten-sind-das-problem")
]);
const STANDARD_SPRITE_WALK_SPEED=52,ALICE_WALK_SPEED=STANDARD_SPRITE_WALK_SPEED*1.5;
const bayernWaypoints=Object.freeze([
 {x:1014,y:784,links:[1,6]},{x:2364,y:784,links:[0,2,7]},{x:4364,y:784,links:[1,3,8]},
 {x:5814,y:784,links:[2,4,9]},{x:7314,y:784,links:[3,5,10]},{x:8964,y:784,links:[4,11]},
 {x:1014,y:360,links:[0]},{x:2364,y:420,links:[1]},{x:4364,y:340,links:[2]},
 {x:5814,y:460,links:[3]},{x:7314,y:380,links:[4]},{x:8964,y:440,links:[5]}
].map(offsetWorldPoint));
const politicianLines=Object.freeze({merz:merzLines,merkel:merkelLines});
const npcs=[
 {x:390,y:4040,id:"jwd-swabian",name:"FRAU SCHWABINGEN · SCHWÄBISCHE NACHBARIN",jwdRole:"swabian",line:0,vx:0,vy:0},
 {x:740,y:4080,id:"jwd-parent",name:"HEIKO MAASLOS",jwdRole:"parent",line:0,vx:0,vy:0},
 {x:900,y:4030,id:"jwd-watcher",name:"INGA MAASLOS · PEOPLE & CULTURE",jwdRole:"watcher",line:0,vx:0,vy:0},
 {x:520,y:720,id:"city-klaus-dieter-klein",name:"HERR KLEIN",fullName:"Klaus-Dieter Klein",voiceId:"stadt-klaus-dieter-klein",line:0,vx:16,vy:0,min:470,max:900},
 {x:1470,y:670,id:"city-brigitte-mueller",name:"FRAU MÜLLER",fullName:"Brigitte Müller",voiceId:"stadt-brigitte-mueller",line:3,vx:-13,vy:0,min:1360,max:1760},
 {x:720,y:1140,id:"city-wolfgang-schulz",name:"HERR SCHULZ",fullName:"Wolfgang Schulz",voiceId:"stadt-wolfgang-schulz",line:6,vx:0,vy:12,min:1100,max:1280},
 {x:2150,y:1120,id:"city-ursula-neumann",name:"FRAU NEUMANN",fullName:"Ursula Neumann",voiceId:"stadt-ursula-neumann",line:2,vx:0,vy:-10,min:1010,max:1240},
 {x:1500,y:1660,id:"city-manfred-din",name:"HERR DIN",fullName:"Manfred DIN",voiceId:"stadt-manfred-din",line:8,vx:14,vy:0,min:1360,max:1800},
 {x:2900,y:720,id:"city-irmgard-aktenstapel",name:"FRAU AKTENSTAPEL",fullName:"Irmgard Aktenstapel",voiceId:"stadt-irmgard-aktenstapel",line:3,vx:14,vy:0,min:2700,max:3350},
 {x:4050,y:720,id:"city-guenther-tuev",name:"HERR TÜV",fullName:"Günther TÜV",voiceId:"stadt-guenther-tuev",line:8,vx:-12,vy:0,min:3820,max:4300},
 {x:2920,y:1880,id:"city-hannelore-sparkasse",name:"FRAU SPARKASSE",fullName:"Hannelore Sparkasse",voiceId:"stadt-hannelore-sparkasse",line:5,vx:13,vy:0,min:2700,max:3350},
 {x:4050,y:1880,id:"city-karl-heinz-post",name:"HERR POST",fullName:"Karl-Heinz Post",voiceId:"stadt-karl-heinz-post",line:7,vx:-12,vy:0,min:3820,max:4300},
 {x:borderGates[1].x+borderGates[1].w/2,y:BORDER_Y+34,name:"FRIEDRICH MERZ · FIKTIONALE SATIRE",special:"borderPourer",politician:"merz",dir:1,lane:1,state:"sideWalk",stateTimer:1.35,blockedTimer:0,animTime:0,spriteRow:1,spriteFrame:0,spriteFlip:false,barkAt:0,lineIndex:0,minX:80,maxX:WORLD.w-80},
 {x:4620,y:3270,name:"ANGELA MERKEL · SATIRE",special:"merkel",politician:"merkel",route:[[4620,3270],[5750,3270],[6150,3270],[7200,3270],[7200,3880],[6120,3880],[5750,3880],[4620,3880]],target:1,routeDirection:1,blockedTimer:0,facingX:1,facingY:0,animTime:0,spriteRow:2,spriteFrame:1,barkAt:0,lineIndex:0},
 {x:1014,y:784,name:"BAYERN-BEAUFTRAGTER · SATIRE",special:"bayern",spot:0,targetSpot:1,hangTimer:0,animTime:0,spriteRow:1,spriteFrame:0,barkAt:0,lastClip:-1},
 {x:aliceDumpster.x+aliceDumpster.orbitRadius,y:aliceDumpster.y,name:"ALICE WEIDEL · FIKTIONALE SATIRE",special:"alice",orbitAngle:0,animTime:0,spriteRow:0,spriteFrame:0,barkAt:0},
 {x:4200,y:3450,id:"city-herbert-rasenaufsicht",name:"HERR RASENAUFSICHT",fullName:"Herbert Rasenaufsicht",voiceId:"stadt-herbert-rasenaufsicht",line:8,vx:0,vy:10,min:3330,max:3820},
 {x:5100,y:720,id:"city-waltraud-ordnung",name:"FRAU ORDNUNG",fullName:"Waltraud Ordnung",voiceId:"stadt-waltraud-ordnung",line:8,vx:13,vy:0,min:4750,max:5600},
 {x:6650,y:720,id:"city-erwin-archiv",name:"HERR ARCHIV",fullName:"Erwin Archiv",voiceId:"stadt-erwin-archiv",line:3,vx:-11,vy:0,min:6250,max:7100},
 {x:8200,y:720,id:"city-renate-termin",name:"FRAU TERMIN",fullName:"Renate Termin",voiceId:"stadt-renate-termin",line:9,vx:14,vy:0,min:7800,max:8700},
 {x:5200,y:1880,id:"city-heinz-mietnachweis",name:"HERR MIETNACHWEIS",fullName:"Heinz Mietnachweis",voiceId:"stadt-heinz-mietnachweis",line:1,vx:-12,vy:0,min:4750,max:5600},
 {x:6750,y:1880,id:"city-monika-zebra",name:"FRAU ZEBRA",fullName:"Monika Zebra",voiceId:"stadt-monika-zebra",line:8,vx:13,vy:0,min:6250,max:7100},
 {x:8300,y:1880,id:"city-joachim-fundsache",name:"HERR FUNDSACHE",fullName:"Joachim Fundsache",voiceId:"stadt-joachim-fundsache",line:7,vx:-12,vy:0,min:7800,max:8700},
 {x:5200,y:2860,id:"city-ute-ruhe",name:"FRAU RUHE",fullName:"Ute Ruhe",voiceId:"stadt-ute-ruhe",line:5,vx:12,vy:0,min:4750,max:5600},
 {x:6750,y:2860,id:"city-norbert-faxrolle",name:"HERR FAXROLLE",fullName:"Norbert Faxrolle",voiceId:"stadt-norbert-faxrolle",line:4,vx:-13,vy:0,min:6250,max:7100},
 {x:8300,y:2860,id:"city-edeltraud-trennung",name:"FRAU TRENNUNG",fullName:"Edeltraud Trennung",voiceId:"stadt-edeltraud-trennung",line:6,vx:12,vy:0,min:7800,max:8700},
 ...(globalThis.StreetWisdom?.definitions||[]).map((person,index)=>({...([{x:1800,y:1930},{x:760,y:770},{x:4025,y:2940}][index]),id:person.id,wisdomId:person.id,name:person.displayName,fullName:person.fullName,voiceId:person.voiceId,line:0,vx:12,vy:0,wisdomRuleCursor:0}))
 ].map(n=>n.special==="borderPourer"||n.special==="alice"?n:{...offsetWorldPoint(n),min:n.min==null?n.min:n.min+RAIL_GUTTER,max:n.max==null?n.max:n.max+RAIL_GUTTER,minY:n.minY==null?n.minY:n.minY+RAIL_GUTTER,maxY:n.maxY==null?n.maxY:n.maxY+RAIL_GUTTER,routeX:n.routeX==null?n.routeX:n.routeX+RAIL_GUTTER,route:n.route?.map(([x,y])=>[x+RAIL_GUTTER,y+RAIL_GUTTER])});
npcs.push(...parkingSurvey.residents);
const crowdNames=["WALTRAUD WARTEMARKE","KLAUS-DIETER KNÖDEL","HILDEGARD BROTZEIT","GÜNTHER GARTENZAUN","BRIGITTE BÜROKLAMMER","HORST HAUSORDNUNG","IRMGARD AKTENORDNER","MANFRED MITTAGSRUHE","ELFRIEDE EINGABE","RÜDIGER RASENKANTE","BÄRBEL BREZEL","DIETMAR DIN-NORM"];
const crowdVoiceIds=["crowd-waltraud-wartemarke","crowd-klaus-dieter-knoedel","crowd-hildegard-brotzeit","crowd-guenther-gartenzaun","crowd-brigitte-bueroklammer","crowd-horst-hausordnung","crowd-irmgard-aktenordner","crowd-manfred-mittagsruhe","crowd-elfriede-eingabe","crowd-ruediger-rasenkante","crowd-baerbel-brezel","crowd-dietmar-din-norm"];
const sidewalkSegments=[];
for(let start=RAIL_GUTTER+13,i=0;i<=verticalRoads.length;i++){
 const road=verticalRoads[i],end=road?road.x-SIDEWALK_WIDTH:RAIL_GUTTER+CITY.w-13;
 if(end-start>180)sidewalkSegments.push({min:start,max:end});
 if(road)start=road.x+road.w+SIDEWALK_WIDTH;
}
let crowdIndex=0;
function addCrowdPedestrian(x,y,vx,vy,min,max,canQuiz=true){
 const j=crowdIndex++,archetype=crowdArchetypeOrder[j%crowdArchetypeOrder.length],vertical=!!vy,dedicated=new Set((globalThis.StreetWisdom?.definitions||[]).map(person=>person.voiceId)),identities=crowdVoiceIds.map((voiceId,index)=>index).filter(index=>!dedicated.has(crowdVoiceIds[index])&&index%2===(archetype.sprite==="towelMan"?1:0)),identityIndex=identities[Math.floor(j/2)%identities.length],fullName=crowdNames[identityIndex],voiceId=crowdVoiceIds[identityIndex];
 const character=canQuiz&&j%3===0&&quizCharacterLibrary.characters.length?quizCharacterLibrary.characters[Math.floor(j/3)%quizCharacterLibrary.characters.length]:null;
 const sandale=!character&&j%6>=4;
 npcs.push({id:`${voiceId}-${j}`,x,y,name:`${fullName} · ${archetype.label}`,fullName,voiceId,line:(j*7+2)%npcLines.length,vx,vy,min,max,crowd:true,quizzer:!!character,pause:0,barkAt:0,archetype:archetype.id,spriteKind:character?.fallbackSpriteKind??archetype.sprite,spriteFrame:(j*4)%32,spriteRow:vertical?(vy>0?1:2):0,spriteFlip:vertical?false:vx<0,animTime:(j%16)/16,audioRadius:96,...(character?{quizCharacterId:character.id,name:character.name,fullName:character.name,voiceId:character.voiceId}:sandale?{sandale:true,name:`${archetype.sprite==="towelMan"?"HERR":"FRAU"} SANDALE · ${archetype.label}`,fullName:archetype.fullName.toUpperCase(),voiceId:archetype.voiceId}:{})})
}
function requestNpcInteractions(kind){
 const entry=npcAssetLoads.get(kind),atlas=npcSpriteAtlases[kind];if(!entry||!atlas?.tourist?.movementOnly||entry.interactionsPromise)return;
 entry.interactionsPromise=queueAssetLoad(async({signal}={})=>{
  const {manifest,objectURL}=await TouristAnimations.load(assetSources[kind+"Sprite"],{},{signal}),img=new Image();
  try{await loadSpriteImage(img,objectURL,signal)}finally{URL.revokeObjectURL(objectURL)}
  assets[kind+"Sprite"]=img;atlas.tourist=manifest;atlas.canvas=null;prepareTransparentSprite(kind);
 }).catch(error=>{console.warn("Character reactions unavailable; keeping accepted walking frames",kind,error)});
}
function requestCharacterReaction(n,names,options={}){const sequence=Array.isArray(names)?names:[names],painted=sequence.map(name=>({waving:'greet',working:'work',waiting:'wait',jumping:'success',failed:'failure',idle:'wait'}[name]||name)),incidental=sequence.every(name=>['look','waving','waiting','idle'].includes(name));if(globalThis.window?.Germany3D?.requestStreetReaction?.(n,painted,{incidental,...options})){n.characterInteraction=null;n.interactionRequest=null;return true}if(globalThis.window?.Germany3D?.hasStreetReaction?.(n))return false;const accepted=globalThis.CharacterInteractions?.request(n,names,npcSpriteAtlases[n?.spriteKind]?.tourist,options)||false;if(accepted)requestNpcInteractions(n.spriteKind);return accepted}
function updateCharacterReaction(n,dt){if(globalThis.window?.Germany3D?.hasStreetReaction?.(n))return true;const manifest=npcSpriteAtlases[n?.spriteKind]?.tourist;return !manifest?.movementOnly&&(globalThis.CharacterInteractions?.advance(n,dt,manifest)||false)}
function orientCrowdSprite(n,dx=n.vx||0,dy=n.vy||0){
 const atlas=npcSpriteAtlases[n.spriteKind];if(atlas?.tourist){TouristAnimations.request(n,dx,dy,atlas.tourist);return}
 const horizontal=Math.abs(dx)>=Math.abs(dy);n.spriteRow=horizontal?0:(dy>0?1:2);n.spriteFlip=horizontal&&dx<0
}
for(const road of horizontalRoads){
 const y=road.y-SIDEWALK_WIDTH/2;
 for(const segment of sidewalkSegments)for(let i=0;i<2;i++){
  const f=(i+1)/3,x=segment.min+(segment.max-segment.min)*f,j=crowdIndex;
  addCrowdPedestrian(x,y+(i-.5)*15,(j%2?1:-1)*(13+j%5),0,segment.min,segment.max);
 }
}
const verticalSidewalkSegments=[];
for(let start=RAIL_GUTTER+13,i=0;i<=horizontalRoads.length;i++){
 const road=horizontalRoads[i],end=road?road.y-SIDEWALK_WIDTH:RAIL_GUTTER+CITY.h-13;
 if(end-start>180)verticalSidewalkSegments.push({min:start,max:end});
 if(road)start=road.y+road.h+SIDEWALK_WIDTH;
}
for(const road of verticalRoads){
 const x=road.x-SIDEWALK_WIDTH/2;
 for(const segment of verticalSidewalkSegments){const j=crowdIndex,dir=j%2?1:-1,y=segment.min+(segment.max-segment.min)*.5;addCrowdPedestrian(x,y,0,dir*(13+j%5),segment.min,segment.max)}
}
for(const station of stations)for(let i=0,count=Math.max(station.w,station.h)>=1200?4:2;i<count;i++){
 const horizontal=station.w>station.h,along=(i+1)/(count+1),x=horizontal?station.x+station.w*along:station.x+station.w/2+(i%2?16:-16),y=horizontal?station.y+station.h/2+(i%2?16:-16):station.y+station.h*along,j=crowdIndex;
 addCrowdPedestrian(x,y,horizontal?(i%2?1:-1)*(11+j%5):0,horizontal?0:(i%2?1:-1)*(11+j%5),horizontal?station.x+85:station.y+85,horizontal?station.x+station.w-85:station.y+station.h-85,false);
}
const wurstSpots=[[1810,1830],[2380,1155],[3010,745],[4025,750],[5175,750],[6675,750],[8260,750],[5175,1880],[8260,2860]].map(([x,y])=>[x+RAIL_GUTTER,y+RAIL_GUTTER]);
const wurstPickups=WURST_IDS.map((wurstType,i)=>({x:wurstSpots[i][0],y:wurstSpots[i][1],type:"wurst",wurstType,label:WURST_TYPES[wurstType].short,taken:false,value:14,variant:i,...WURST_TYPES[wurstType]}));
const pickups=[
 {x:1980,y:870,type:"bratwurst",label:"BRATWURST",taken:false,value:35},
 {x:2110,y:880,type:"currywurst",label:"CURRYWURST",taken:false,value:50},
 {x:1870,y:880,type:"brezel",label:"BREZEL",taken:false,value:22},
 {x:420,y:930,type:"pfand",label:"PFAND",taken:false},
 {x:930,y:1120,type:"pfand",label:"PFAND",taken:false},
 {x:1360,y:940,type:"pfand",label:"PFAND",taken:false},
 {x:2260,y:1210,type:"pfand",label:"PFAND",taken:false},
 {x:2860,y:900,type:"pfand",label:"PFAND",taken:false},
 {x:4100,y:900,type:"brezel",label:"BREZEL",taken:false,value:22},
 {x:3000,y:1910,type:"pfand",label:"PFAND",taken:false},
 {x:3950,y:1910,type:"currywurst",label:"CURRYWURST",taken:false,value:50},
 {x:2850,y:2890,type:"bratwurst",label:"BRATWURST",taken:false,value:35},
 {x:4100,y:2890,type:"pfand",label:"PFAND",taken:false},
 {x:4550,y:2500,type:"pfand",label:"PFAND",taken:false},
 {x:5100,y:930,type:"pfand",label:"PFAND",taken:false},{x:6650,y:930,type:"brezel",label:"BREZEL",taken:false,value:22},{x:8200,y:930,type:"pfand",label:"PFAND",taken:false},
 {x:5350,y:1910,type:"currywurst",label:"CURRYWURST",taken:false,value:50},{x:6900,y:1910,type:"pfand",label:"PFAND",taken:false},{x:8450,y:1910,type:"bratwurst",label:"BRATWURST",taken:false,value:35},
 {x:5050,y:2890,type:"pfand",label:"PFAND",taken:false},{x:6800,y:2890,type:"brezel",label:"BREZEL",taken:false,value:22},{x:8500,y:2890,type:"pfand",label:"PFAND",taken:false},
 {x:5850,y:3500,type:"pfand",label:"PFAND",taken:false},{x:7350,y:3500,type:"currywurst",label:"CURRYWURST",taken:false,value:50},{x:9100,y:3500,type:"pfand",label:"PFAND",taken:false},
 ...wurstPickups
].map(item=>item.type==="wurst"?item:offsetWorldPoint(item));
const normObjects=[{x:2210,y:1190,type:"bin",fixed:false,label:"MÜLLTONNE 4,6° SCHIEF"},{x:1650,y:650,type:"chairs",fixed:false,label:"STÜHLE NICHT FLUCHTGERECHT"},{x:570,y:1140,type:"hedge",fixed:false,label:"HECKE 3 CM ZU INDIVIDUELL"}].map(offsetWorldPoint);
const jwd={punishment:null,punishmentSequence:0,punishmentSelector:null,allocated:false,visited:false,met:new Set(),visit:0,atHome:false,exitPending:false,complaint:0,visitor:null,gardenCooldown:0,tour:null,tourSequence:0,completedTours:new Set(),tourProgress:new Map(),dialogueTickets:new Map(),dialogueTicketSequence:0,child:null};
const jwdCopy={
 watcherPremature:{"de":["Wie schön, dass Sie schon Kontakt suchen! Schließen Sie bitte erst Ihren Einzug ab. Danach bekommen Sie von mir ein persönliches Onboarding mit unseren kleinen Erwartungen ans Miteinander. So starten Sie gleich mit dem richtigen Mindset. Ich halte Ihren Platz frei!"],"en":["How lovely that you are already reaching out! Please finish moving in first. Afterwards, I will give you a personal onboarding with our little expectations for getting along. That way you start with the right mindset. I will keep your place open!"]},
 parentPremature:{"de":["Ach, Sie möchten schon … die Sache mit Ihrem Einzug klären Sie dann erst, ja? Ich sage Ihnen das nur, damit wir nachher nicht alles zweimal … Wir haben ja noch Zeit, uns kennenzulernen. Sie wissen ja, wie das ist."],"en":["Oh, you would like to already … you will sort out your move-in first, yes? I am only telling you so we do not have to go through everything twice afterwards … We still have time to get to know each other. You know how it is."]},
 carNote:{de:["LAMINIERTER HINWEIS: Kinder sind uns jederzeit willkommen. Hände, Reißverschlüsse, Fahrräder und spontane Zuneigungsbekundungen bitte vom Lack fernhalten.","Vielen Dank für Ihr Verständnis. Wir gehen davon aus, dass Sie diesen Hinweis mit Ihrer Kenntnisnahme akzeptiert haben."],en:["LAMINATED NOTICE: Children are always welcome. Please keep hands, zippers, bicycles and spontaneous displays of affection away from the paintwork.","Thank you for your understanding. We assume that by reading this notice you have accepted it."]},
 villa:{de:["Aus dem Vorgarten: Sie suchen Ihre neuen Nachbarn? Familie Schwabingen und Familie Maaslos wohnen am nächsten Weg. Das kleine Haus dazwischen ist Ihres.","Und bleiben Sie bitte auf den Platten. Dieser Rasen hat eine längere Familiengeschichte als wir."],en:["From the front garden: looking for your new neighbors? The Schwabingens and the Maaslos family live on the next lane. The little house between them is yours.","And please stay on the paving stones. This lawn has a longer family history than we do."]},
 locked:{de:["Ohne Meldebestätigung kein Schlüssel. First Anmeldung, then home."],en:["No registration certificate, no keys. First registration, then a home."]},
 premature:{de:["Sie ziehen hier ein? Erst die Meldebestätigung, dann die Schlüssel. Dann reden wir. Ausführlich."],en:["Moving in? First the registration certificate, then the keys. Then we'll talk. At length."]},
 home:{de:["Meldebestätigung, Schlüssel, Endstation: JWD. Janz weit draußen. Your new home, mit überdachter Schlafveranda.","Eine Matratze, zwei Kisten, null Kaution zurück. Meet die Nachbarschaft: Frau Schwabingen und Familie Maaslos. Die haben bereits Fragen."],en:["Registration certificate, keys, end of the line: JWD. Way out in the sticks. Your new home comes with a covered sleeping porch.","One mattress, two crates, no deposit refund. Meet Mrs Schwabingen and the Maaslos family. They already have questions."]},
 swabianPremature:{"de":["Ha, wer send denn Se? Erscht mol s’Häusle bezieha, noch wird g’schwätzt! Ond stellad Se sich net auf mein frisch g’kehrte Weg. I seh des, gell!"],"en":["Well, who are you? Move into your home first, then we’ll chat! And don’t stand on my freshly swept path. I can see that!"]},
 swabianTour:{"de":["Ha, Se scho wieder! Des isch g’schickt. Mir henn no lang net älles a’guckt, ond i hab no a ganze List voll Sache!","Kommad Se mit! I zeig Ihne des glei vor Ort. Bleibad Se schee bei mir, sonscht muss i älles nommol erklära!"],"en":["Ah, you again! How convenient. We haven’t looked at everything yet, and I still have a whole list of things!","Come along! I’ll show you right here. Stay nice and close, or I’ll have to explain everything again!"]},
 swabian:{de:["Grüß Gott, i ben d’Frau Schwabingen! Ha, do send Se jo endlich. Bei ons em Viertel isch d’Kehrwoch koi Wunschkonzert. Erst wird g’kehrt, noch wird g’schwätzt. Ond dr Besa steht scho parat!","Hend Se Ihr Kehrwoch scho g’macht? I hab dr Besa scho ausg’richtet. Jetzt lernad Se erscht mol d’andre Nochbern kenna. Dr Dreck lauft Ihne derweil net davo, des Lumpazeig!"],en:["Hello, I’m Mrs Schwabingen! Ah, there you finally are. In our neighborhood the sweeping rota is not a request show. First we sweep, then we chat. And the broom is ready!","Have you done your sweeping duty yet? I have already aligned the broom. Go and meet the other neighbors first. The dirt won’t run away in the meantime, the wretched stuff!"]},
 parent:{de:["Ach, schön, dass Sie da sind. Heiko Maaslos, Professor, also Systemtechnik. Ich wollte Ihnen nur kurz die Straße zeigen. Dann haben Sie’s gleich ein bisschen leichter hier. Kommen Sie ruhig mit, ich muss da sowieso … also, passt gerade.","Meine Frau macht People & Culture. Und unser Hartmut, acht ist er, sechs Sprachen schon. Nur Latein, da müssen wir noch ein bisschen … Sie wissen ja, wie das ist. Wenn man’s jetzt laufen lässt, hat er später den Ärger. Wir erinnern ihn nur, ihm zuliebe.","Ihr Garten, ich wollte nur … wenn Sie die Stellen am Wochenende gleich mitmachen, dann ist das für Sie auch aus dem Kopf. Ich habe Ihnen das ja extra gezeigt. Das versteht sich ja eigentlich von selbst, dass man da … also, bei uns machen wir’s auch."],en:["Oh, lovely that you are here. Heiko Maaslos, professor, well, systems engineering. I just wanted to show you the street briefly. Then things will be a little easier for you here. Come along; I need to go there anyway … well, it is a good time.","My wife works in People and Culture. And our Hartmut, he is eight, already speaks six languages. Only Latin, we still need to do a little … You know how it is. If we let it slide now, he will have the trouble later. We only remind him, for his own good.","Your garden, I only wanted … if you take care of those spots at the weekend as well, then they will be off your mind too. I showed you especially. It really goes without saying that one would … well, we do it at our place too."]},
 watcher:{"de":["Inga Maaslos, People & Culture. Wie schön, dass Sie da sind! Wir machen hier gleich ein kleines neighborhood onboarding. Sie möchten doch bestimmt dazugehören?","Beim Sommerfest können Sie direkt Ownership zeigen: Kuchen, Aufbau und hinterher einmal durchwischen. Ich habe Sie als Allround-Talent vorgemerkt. Schön, wenn jemand gleich so viel mitbringt! Welche Kuchensorte darf ich denn verbindlich eintragen?","Ein kleiner Tipp für Ihren Start: morgens freundlich grüßen, Rollos hoch und bei Rückfragen zeitnah reagieren. Das sind hier unsere Basics für einen guten Cultural Fit. Alles ganz zwanglos. Wir merken einfach, wer sich einbringt."],"en":["Inga Maaslos, People & Culture. So lovely to have you here! Let us do a little neighborhood onboarding. You do want to feel included, don't you?","The summer party is your chance to show ownership: cake, setup, and a quick mop afterwards. I have pencilled you in as an all-rounder. Lovely when someone brings so much to the table straight away! Which cake shall I put down as confirmed?","A little tip to get you started: a friendly greeting in the morning, blinds up, and prompt replies to questions. Those are our basics for a good cultural fit. All very informal. We simply notice who comes on board."]},
 latin:{de:["Hartmut hat gesagt, das sei ihm zu viel? Ach, beim Frühstück konnte er ganz lange über Dinosaurier … Da ist er ja auch nicht müde. Ich möchte ihm nur helfen, das richtig einzuteilen. Sie wissen ja, wenn man Kinder einfach lässt, haben sie hinterher selber nichts davon.","Acht Jahre, sechs Sprachen, ja. Aber Latein deswegen liegen lassen, das wäre für ihn später … Ich erinnere ihn nur, damit er hinterher nicht alles auf einmal machen muss. Erst die Übungen, dann spielen. Das versteht sich doch, wir meinen’s ja gut."],en:["Hartmut said it was too much for him? Oh, at breakfast he could talk about dinosaurs for ages … He does not get tired then, of course. I only want to help him divide his time properly. You know, if you simply leave children to it, they do not benefit from it afterwards either.","Eight years, six languages, yes. But neglecting Latin because of that, later that would be … I only remind him so he does not have to do everything at once afterwards. Exercises first, then play. Goes without saying, surely; we mean well."]},
 schedule:{"de":["Für gute Nachbarschaft empfehle ich feste Kontaktfenster. Morgens ein kurzer Check-in am Zaun, sonntags fünf Minuten Wochenplanung. Sie sparen sich damit meine spontanen Rückfragen. Das ist doch ein schöner Mehrwert für Ihre Freizeit!","Bei uns koordiniere ich Beruf, Familie und sämtliche Termine. Da lernt man Prioritäten! Tragen Sie Ihren Nachbarschaftsdienst einfach vor Ihren privaten Plänen ein. Dann müssen Sie später nichts absagen, worauf wir uns schon freuen."],"en":["For good neighborliness, I recommend fixed contact windows. A quick check-in at the fence in the morning, five minutes of weekly planning on Sundays. That saves you my spontaneous follow-up questions. Such lovely added value for your free time!","I coordinate work, family, and every appointment in our household. You learn to prioritize! Just enter your neighborhood duties before your private plans. Then you will not have to cancel anything we are already looking forward to."]},
 smalltalk:{de:["Unsere Gespräche sind Ihnen zu viel? Ach. Ich dachte eigentlich, wir könnten hier ganz normal … Gestern haben Sie ja auch genickt. Ich erkläre Ihnen das doch nur, damit Sie’s leichter haben. Wenn das jetzt schon zu viel ist, weiß ich natürlich auch nicht, wie ich Ihnen noch helfen soll.","Natürlich können Sie gehen. Nur den einen Punkt noch, damit Sie nicht mit einem falschen Eindruck … Sie wissen ja, wie schnell so was zwischen Nachbarn stehen bleibt. Mir wäre das unangenehm. Aber wenn wir’s kurz besprechen, dann ist ja alles gut."],en:["Our conversations are too much for you? Oh. I really thought we could just talk normally here … You nodded yesterday too, after all. I only explain these things so they are easier for you. If that is already too much, then naturally I do not know how else I am supposed to help you.","Of course you can go. Just this one point, so you do not leave with the wrong impression … You know how easily something like that can linger between neighbors. I would find that awkward. But if we talk it through briefly, then everything is fine, really."]},
 sweeping:{de:["Ha noi, des gibt’s doch net! D’Kehrwoch macht sich au net von alloi! Ond wenn dr Nochber sei Dreck net wegkehrt, no gibt’s a Donnerwetter, aber a gscheids!","I will jetzt net lang schwätza. Bloß: Mändig kehra, Dienschtig nochkehra. So, jetzt derfad Se ganga. Aber net wieder dr Dreck mit de Schuah rei’traga, gell!"],en:["Oh no, this cannot be happening! The sweeping duty won’t do itself! And if the neighbor doesn’t sweep away his dirt, there’ll be a telling-off, and a proper one!","I won’t chat for long. Just sweep on Monday, sweep again on Tuesday. There, you may go now. But don’t bring the dirt back in on your shoes!"]},
 parking:{de:["Überwachung? Ach, nein, ich habe nur kurz notiert, wann Ihr Wagen da stand. Und wie nah am Bordstein, damit Sie … Sie wissen ja, wie das ist, hinterher erinnert sich jeder anders. So haben Sie’s wenigstens genau. Das ist doch eher eine Hilfe.","Der Zettel war doch keine Beschwerde. Ich dachte, dann müssen wir Sie nicht extra … Die Kopie habe ich nur behalten, falls später noch eine Frage ist. Ist ja ganz normal. Sie kümmern sich dann um den Abstand, ja? Dann ist das auch gleich erledigt."],en:["Surveillance? Oh, no, I only made a quick note of when your car was there. And how close it was to the curb, so you … You know how it is; afterwards everyone remembers things differently. This way at least you have it exactly. That is more of a help, surely.","The note was not a complaint, surely. I thought, then we would not have to bother you especially … I only kept the copy in case there is another question later. Quite normal, really. You will take care of the distance then, yes? Then that will be settled straight away too."]},
 hedge:{de:["Halt, a Wengle! Ihr Heck wächst jo über onsre g’meinsame Erwartonga naus. Wann schneidad Se des G’strüpp endlich? I krieg vom bloßa Hieschaua scho an onordentlicha Puls!", "Ha gut, no schwätzad mir später über d’Schnittzeita. Ond d’Höh. Ond des Grüa. Gangad Se ruhig, i hab jo Zeit. I schreib’s solang scho mol auf."],en:["Wait a little! Your hedge is growing beyond our shared expectations. When will you finally trim that shrubbery? Just looking at it gives me a disorderly pulse!","All right, then we’ll talk about trimming times later. And the height. And the green. Off you go, I have time. I’ll start writing it down."]},
 blinds:{"de":["Noch ein kleiner Impuls: Rollos tagsüber hochlassen. Das wirkt gleich viel nahbarer. Ich möchte Sie doch kennenlernen können, wenn ich vorbeigehe. Sichtbarkeit ist gerade für neue Nachbarn ein echter Vertrauens-Booster.","Sie brauchen Ruhe? Total wichtig, Self-Care! Geben Sie mir vorher kurz Bescheid, dann kann ich Ihr Nichtreagieren richtig einordnen. Sonst klingle ich zur Sicherheit noch einmal. Wir lassen hier niemanden aus der Kommunikation fallen."],"en":["One more little suggestion: keep the blinds up during the day. It makes you seem so much more approachable. I do want to be able to get to know you when I walk past. Visibility really boosts trust, especially for new neighbors.","You need some peace? Self-care is so important! Just let me know beforehand so I can put your lack of response in context. Otherwise I will ring again to be safe. We never let anyone drop out of communication here."]},
 lawn:{de:["Für Ihre Verhältniss sieht des Gärtle jo scho ganz manierlich aus. Also, wenn mer s’Onkraut als Gartag’schtaltong mitzählt. Ha noi, i sag jo bloß!","D’Bienle? Bei mir sommad se au. Aber innerhalb von dr Grondschtücksgrenz, gell! I hab Ihne d’beanstandete Hälmle scho markiert. Jetzt wisset Se wenigstens, wo Se a’fanga müssad."],en:["The garden looks quite respectable, by your standards. If we count the weeds as landscaping. Oh no, I’m only saying!","The little bees? Mine buzz too. But within the property boundary, you know! I’ve marked the offending blades for you. Now at least you know where to start."]},
 letter:{de:["I steh do net als Privatmensch vor Ihrem Rasa. I vertret d’Hausordnong! Des isch a Onterschied, ond zwar a gscheider. Des könnet Se sich ruhig hinter d’Ohra schreiba.","Mei Brief isch en Ihrem Briefkäschtle g’lega. Koi Antwort! Drum jetzt no a Brief, dass Se auf dr erschta Brief antworte sollet. Ganz zwanglos, gell. I will jo bloß wissa, ob Se’s kapierad."],en:["I’m not standing in front of your lawn in a private capacity. I represent the house rules! That is a difference, a proper one. You can make a note of that.","My letter was in your letterbox. No answer! So now another letter asking you to answer the first one. No pressure, of course. I only want to know whether you understand."]},
 paint:{de:["Hartmut, komm mal ein Stück vom Wagen weg, ja? Der Reißverschluss, wenn du dich da so … Ich sag’s dir doch nur, damit nachher keiner traurig ist. Hände kurz hinter den Rücken. Das hatten wir doch schon, du weißt ja.","Natürlich soll er spielen. Dafür sage ich ihm ja, wo er … Hinter der Garage ist doch Platz. Dann muss er auch nicht dauernd aufpassen. Ist für ihn viel entspannter, wenn wir das gleich so machen. Sie wissen ja, Kinder denken da noch nicht mit."],en:["Hartmut, move a little away from the car, yes? Your zipper, if you lean like that … I am only telling you so nobody is upset afterwards. Hands behind your back for a moment. We have been through this already, you know.","Of course he should play. That is why I tell him where he … There is room behind the garage, surely. Then he does not have to watch himself all the time either. It is much more relaxing for him if we do it that way straight away. You know, children do not think ahead about these things yet."]},
 polish:{de:["Ach, das Polieren stört Sie? Ich hatte Ihnen doch gesagt, wann ich … Sie hatten auch nichts dagegen, jedenfalls kam da nichts. Jetzt würde ich das gern so lassen. Dann wissen Sie wenigstens, woran Sie sind. Das ist doch für Sie auch einfacher.","Ich habe doch gesagt, für Ihre Verhältnisse sieht es ordentlich aus. Das war freundlich gemeint. Also, Sie wissen schon, wie ich’s … Ich möchte Sie ja ermutigen. Wenn wir jetzt bei jedem Wort anfangen, dann kann man irgendwann gar nichts Nettes mehr sagen."],en:["Oh, the polishing bothers you? I did tell you when I … You had no objection either; at least, I did not hear one. I would like to leave things that way now. Then at least you know what to expect. That makes it easier for you too, surely.","I did say it looks tidy by your standards. That was meant kindly. Well, you know what I … I do want to encourage you. If we start picking over every word now, at some point one will not be able to say anything nice at all."]},
 concern:{de:["Ich war vorhin kurz an Ihrem Garten, nur um Ihnen … Sie waren ja nicht da. Die Pflanzen hier, die machen wir dann weg, ja? Ich wollte Ihnen nur zeigen, wo Sie anfangen können. Dann stehen Sie nachher nicht davor und wissen nicht, wie.","Die Stellen habe ich schon markiert, dann müssen Sie nicht selber suchen. Nett gemeint, wirklich. Sagen Sie mir nur kurz, wann Sie das machen. Man kennt das ja, sonst schiebt man so was immer weiter. Und das möchte ich Ihnen ersparen."],en:["I was at your garden briefly earlier, only to … You were not there, of course. These plants here, we will get rid of them then, yes? I only wanted to show you where you can start. Then you will not be standing there later wondering how.","I have marked the spots already, so you do not have to find them yourself. Meant kindly, really. Just tell me briefly when you will do it. We all know how these things are: otherwise they keep getting put off. And I would like to spare you that."]},
 electric:{"de":["Unser Elektroauto ist ein sichtbares Commitment. Sie müssen natürlich nicht dasselbe Modell fahren. Für den Anfang wäre es schon schön, wenn Ihre Mülltonnen hinterm Haus stehen. So zahlt jeder auf unser gemeinsames Erscheinungsbild ein.","Bei Ihrem Vorgarten sehe ich noch Entwicklungspotenzial. Nehmen Sie doch unseren als Best Practice. Einmal die Woche nacharbeiten, dann bleibt das Gesamtbild stimmig. Ich gebe Ihnen gern Feedback, bevor sich bei Ihnen etwas in die falsche Richtung etabliert."],"en":["Our electric car is a visible commitment. Of course you do not have to drive the same model. For a start, it would be lovely if your bins stayed behind the house. That way everyone contributes to our shared image.","I still see development potential in your front garden. Why not use ours as best practice? A weekly tidy-up keeps the overall picture consistent. I am happy to offer feedback before anything takes root in the wrong direction."]},
 gardenRules:{"de":["Mein Tipp für den gemeinsamen Weg: kurz grüßen, freundlich lächeln und Platz machen, bevor jemand fragen muss. Diese kleinen Service-Momente machen gute Nachbarschaft aus. Gerade am Anfang dürfen Sie da ruhig ein bisschen überperformen.","Ihre Hecke hat eine sehr eigene Handschrift. Schön, dass Sie sich einbringen! Für ein harmonisches Straßenbild orientieren Sie sich künftig einfach an unserer Höhe. Dann haben Sie kreative Freiheit innerhalb eines bewährten Rahmens."],"en":["My tip for the shared path: say hello, smile, and make room before anyone has to ask. Those little service moments make a good neighborhood. Especially at the beginning, feel free to overperform a little.","Your hedge has a very individual style. Lovely that you are contributing! For a harmonious street, simply use our height as your reference from now on. Then you have creative freedom within an established framework."]},
};

function currentMission(){
 if(state.campaign&&(!jwd.tour||jwd.tour.phase==="play")){
  const key=campaign.due(state,jwd);
  if(jwd.tour?.phase==='play')return {title:'DIE FUGEN SIND LAVA',text:'Insel '+(jwd.tour.island+1)+'/3 · '+(jwd.tour.island===2?'Jetzt rechts! ':'Auf den Platten bleiben. ')+'E zum Aufhören.',target:'jwd-tour'};
  if(key==='close')return {title:'FEIERABEND BEANTRAGEN',text:'Zu Hause in JWD mit E den Tag abschließen oder bis 22 Uhr bleiben.',target:'jwd-home'};
  if(key==='home')return {title:'WOHNUNG ZUGEWIESEN',text:'JWD · Am südwestlichen Stadtrand in den Leuchtkreis vor der Haustür treten.',target:'jwd-home'};
  if(key==='wohnung')return {...missions[1],text:campaign.reference(state.campaign)+' · Die Hausverwaltung bestreitet den Eingang. Klären Sie den Einzug.'};
  if(key==='stadtbild'&&state.stadtbild>=3)return {...missions[5],text:'Alle drei Abweichungen sind geprüft. Im Amt für Stadtbild Stempel B abholen.'};
  if(key==='registration')return {...missions[0],text:'Mit der aufgerufenen Nummer die Anmeldung am Schalter abschließen.'};
  if(key==='a38')return {...missions[0],text:'Meldebestätigung erteilt. A38 beim Bürgeramt abgeben.'};
 }

 if(jwd.tour){const t=jwd.tour,stop=t.script.stops[t.stop],leader=stop?.leader==='child'?jwd.child:t.actor,english=state.lang==='en';return{title:t.script.title[english?'en':'de'],text:(english?`Follow ${leader?.name||t.actor.name}. `:`Folge ${leader?.name||t.actor.name}. `)+(t.phase==='ready'?(english?'Stand in the halo to listen. ':'Stell dich zum Zuhören in den Leuchtkreis. '):(english?'Stay close; your guide waits for you. ':'Bleib in der Nähe; dein Nachbar wartet auf dich. '))+(english?`Stop ${Math.max(1,t.stop+1)}/${t.script.stops.length} · ${jwd.met.size}/3 introductions.`:`Station ${Math.max(1,t.stop+1)}/${t.script.stops.length} · ${jwd.met.size}/3 Nachbarn.`),target:'jwd-tour'}};
 if(jwd.allocated&&state.mission>0&&(!jwd.visited||jwd.met.size<3))return{title:state.lang==="en"?"MEET YOUR 3 NEXT-DOOR NEIGHBORS":"LERNE DEINE 3 NACHBARN KENNEN",text:!jwd.visited?(state.lang==="en"?"Meet your 3 next-door neighbors. First follow the sausage home on Berlin's southwest edge, then stand in the ground halo.":"Lerne deine 3 Nachbarn kennen. Folge der Wurst zuerst zu deinem Haus am südwestlichen Berliner Kartenrand. Stell dich in den Leuchtkreis."):(state.lang==="en"?`Meet Mrs Schwabingen, Heiko and Inga Maaslos: ${jwd.met.size}/3 neighbors. Follow the ground halo.`:`Lerne Frau Schwabingen, Heiko und Inga Maaslos kennen: ${jwd.met.size}/3 Nachbarn. Folge dem Leuchtkreis am Boden.`),target:jwd.visited?"jwd-neighbors":"jwd-home"};
 return missions[Math.min(state.mission,missions.length-1)];
}
function allocateJwdHome(){if(jwd.allocated)return;jwd.allocated=true;updateHud()}
function beginJwdVisit(){if(!state.campaign||state.day>1)setNeighborLevelActive(true);if(jwd.atHome)return;jwd.atHome=true;jwd.visit++;jwd.exitPending=true;jwd.gardenCooldown=0}
function visitJwdHome(){
 if(state.campaign&&jwd.allocated&&state.mission===0){toast('ERST PASSIERSCHEIN A38 ABGEBEN');return}
 if(state.campaign&&jwd.visited){campaignHome();return}
 if(!jwd.allocated){openDialogue("WOHNUNGSZUWEISUNG",jwdCopy.locked.de,"38");return}
 beginJwdVisit();jwd.visited=true;openDialogue("DEIN ZUHAUSE · JWD",jwdCopy.home.de,"38",updateHud,"",jwdCopy.home.en,false,true);updateHud();
}
function talkJwdNeighbor(n,departure=false){
 if(state.campaign&&state.day===1&&jwd.visited){toast('NACHBARSCHAFTSDIENST · AB TAG 2');return}
 if(!n||!jwdVoice(n))return;
 if(jwd.tour){const t=jwd.tour;if(n===t.actor||n===jwd.child){if(t.phase==='ready')speakJwdTourLine(t);else toast(state.lang==='en'?'FOLLOW YOUR GUIDE · STAY CLOSE':'FOLGE DEINEM NACHBARN · BLEIB IN DER NÄHE')}else toast(state.lang==='en'?'FINISH THIS TOUR FIRST':'ERST DIESEN RUNDGANG BEENDEN');return}
 if(n.jwdRole==='child'){state.characterSpeaker=n;openDialogue(n.name,['Ich habe jetzt Freizeit. Papa nennt das noch Pilotphase.'],'!',null,jwdVoice(n),['I have free time now. Dad still calls it a pilot phase.']);return}
 if(!jwd.allocated||!jwd.visited){const key={swabian:"swabianPremature",parent:"parentPremature",watcher:"watcherPremature"}[n.jwdRole];if(key){state.characterSpeaker=n;openDialogue(n.name,jwdCopy[key].de,"!",null,jwdVoice(n),jwdCopy[key].en)}else openDialogue(n.name,jwdCopy.premature.de,"!");return}
 if(window.JwdStory?.tours[n.jwdRole]?.length){startJwdTour(n,departure);return}
 const introducing=!jwd.met.has(n.id),topics={swabian:["lawn","sweeping","hedge","letter"],parent:["paint","concern","polish","parking","latin","smalltalk"],watcher:["electric","gardenRules","blinds","schedule"]},pool=topics[n.jwdRole],topic=introducing?n.jwdRole:pool[(n.complaint||0)%pool.length];
 if(!introducing){n.complaint=(n.complaint||0)+1;jwd.complaint++}n.jwdWorking=false;n.jwdMoving=0;
 const voiceId={swabian:"jwd-frau-schwabingen",parent:"jwd-heiko-maaslos",watcher:"jwd-inga-maaslos"}[n.jwdRole];let conversation,completed=false;clearInput();state.characterSpeaker=n;openDialogue(n.name,jwdCopy[topic].de,"!",()=>{if(completed||state.dialogueData!==conversation||!jwd.allocated||!jwd.visited||!npcs.includes(n))return;completed=true;jwd.met.add(n.id);if(departure||jwd.visitor===n){jwd.exitPending=false;jwd.visitor=null;jwd.gardenCooldown=38}returnJwdNeighbor(n);updateHud()},voiceId,jwdCopy[topic].en);conversation=state.dialogueData;
}
function jwdVoice(n){return{swabian:'jwd-frau-schwabingen',parent:'jwd-heiko-maaslos',watcher:'jwd-inga-maaslos',child:'jwd-theodore-maaslos'}[n.jwdRole]||''}
function neighborDialogueTicket(dialogue,line){
 const actor=state.characterSpeaker;
 if(!actor||!npcs.includes(actor)||!jwdVoice(actor)||dialogue.speaker!==actor.name||dialogue.voiceId!==jwdVoice(actor))return null;
 const key=JSON.stringify([actor.id,dialogue.voiceId,line,...(dialogue.punishmentId?[dialogue.punishmentId]:[])]);
 let ticket=jwd.dialogueTickets.get(key);
 if(!ticket||(!dialogue.automatic&&ticket.owner!==dialogue)){ticket={id:++jwd.dialogueTicketSequence,actorId:actor.id,voiceId:dialogue.voiceId,owner:dialogue,lineIndex:dialogue.i,status:'issued'};jwd.dialogueTickets.set(key,ticket)}
 return ticket;
}
function nextJwdNeighbor(candidates=npcs){
 return candidates.filter(n=>jwdGardens.stations[n.id]&&!jwd.met.has(n.id)).sort((a,b)=>dist(player.x,player.y,a.x,a.y)-dist(player.x,player.y,b.x,b.y))[0]||null;
}
function getNeighborStandingSpot(){
 if(inParkingDistrict()&&!jwd.tour)return null;
 if(!state.started||state.gameOver||state.modal||window.GermanyHUD?.paused||!jwd.allocated||state.mission<1)return null;
 const t=jwd.tour,stop=t?.script.stops[t.stop];
 if(state.campaign&&state.day===1&&jwd.visited)return null;
 if(t?.phase==='play')return {...t.islands[t.island],radius:24,actorId:'hartmut-island'};
 const listening=t&&['ready','dialogue','child-arrive','settle'].includes(t.phase);
 const actor=t?(listening?(stop?.lines[t.line]?.speaker==='child'?jwd.child:t.actor):t.leader||t.actor):jwd.visited?nextJwdNeighbor():null;
 const home=buildings.find(b=>b.id==='jwd-home');
 if(!actor&&jwd.visited)return null;
 const anchor=actor||{x:home.doorX,y:home.doorY+32},radius=player.r;
 const valid=p=>pedestrianRouteContains({gardenPaths:jwdGardens.paths},p.x,p.y,radius)&&!responderBlocked(p.x,p.y,radius,player)&&dist(p.x,p.y,anchor.x,anchor.y)<=84;
 const owner=t||jwd;
 if(actor){
  if(owner.haloActorId!==actor.id){owner.haloActorId=actor.id;owner.haloAngle=t&&jwd.haloActorId===actor.id?jwd.haloAngle:Math.PI/2}
  const point=angle=>({x:actor.x+65*Math.cos(angle),y:actor.y+65*Math.sin(angle),radius:24,actorId:actor.id});
  if(!valid(point(owner.haloAngle))){
   const alternatives=[];
   for(const sign of [1,-1])for(let i=1;i<=36;i++){
    const turn=sign*i*Math.PI/36;
    if(!valid(point(owner.haloAngle+turn)))continue;
    let low=(i-1)*Math.PI/36,high=i*Math.PI/36;
    for(let step=0;step<10;step++){const mid=(low+high)/2;if(valid(point(owner.haloAngle+sign*mid)))high=mid;else low=mid}
    alternatives.push(sign*high);break;
   }
   if(!alternatives.length)return null;
   owner.haloAngle+=alternatives.sort((a,b)=>Math.abs(a)-Math.abs(b))[0];
  }
  return point(owner.haloAngle);
 }
 if(owner.standingSpot?.actorId===(actor?.id||'jwd-home')&&valid(owner.standingSpot))return owner.standingSpot;
 const candidates=[];
 for(let dx=-90;dx<=90;dx+=10)for(let dy=-90;dy<=90;dy+=10){const p={x:anchor.x+dx,y:anchor.y+dy};if(valid(p))candidates.push(p)}
 const aim=t?.phase==='walk'?actor?.jwdRoute?.[0]:null,dx=aim?aim.x-anchor.x:0,dy=aim?aim.y-anchor.y:0,length=Math.hypot(dx,dy);
 const preferred=length>2?{x:anchor.x-dx/length*65,y:anchor.y-dy/length*65}:{x:anchor.x,y:anchor.y+55};
 const point=candidates.sort((a,b)=>dist(a.x,a.y,preferred.x,preferred.y)-dist(b.x,b.y,preferred.x,preferred.y))[0];
 if(!point)return null;
 const spot={...point,radius:24,actorId:actor?.id||'jwd-home'};
 owner.standingSpot=spot;
 return spot;
}
function atNeighborStandingSpot(){const p=getNeighborStandingSpot();return !!p&&dist(player.x,player.y,p.x,p.y)<=p.radius}
function jwdPath(n,target){
 // The garden has four paved spines and one cross-lane. Keep both bodies on paving.
 const cross=jwdGardens.crossY,spine=p=>p.x<930?780:p.x<1240?1090:p.x<1480?1400:1567;
 // A single body-inset paving rectangle is convex: nearby stops on one
 // driveway can take the short diagonal without a trip back to the cross-lane.
 const fits=(p,r)=>p.x>=r.x+13&&p.x<=r.x+r.w-13&&p.y>=r.y+13&&p.y<=r.y+r.h-13;
 if(jwdGardens.paths.some(r=>fits(n,r)&&fits(target,r)))return[{...target}];
 if(Math.abs(n.x-target.x)<2)return[{x:target.x,y:target.y}];
 if(Math.abs(n.y-cross)<29&&Math.abs(target.y-cross)<29)return[{x:n.x,y:cross},{x:target.x,y:cross},{...target}];
 const route=[];let x=n.x;
 if(n.y>cross+35&&Math.abs(n.x-spine(n))>24){x=spine(n);route.push({x,y:n.y})}
 route.push({x,y:cross},{x:target.x,y:cross},{...target});return route;
}
function jwdGesture(n,gesture='listen',lookAt){n.jwdGesture=gesture;n.jwdGestureAge=0;n.jwdGestureDuration=1.6;n.jwdNotebookSpeaker=null;n.jwdWorking=false;n.jwdMoving=0;if(lookAt)n.facing=Math.atan2(lookAt.x-n.x,lookAt.y-n.y)}
function startJwdTour(n,departure){
 const scripts=window.JwdStory.tours[n.jwdRole],introducing=!jwd.met.has(n.id);
 const script=introducing?scripts[0]:scripts.slice(1).find(script=>!jwd.completedTours.has(script.id));
 if(!script||jwd.completedTours.has(script.id)){
  if(jwd.visitor===n){jwd.visitor=null;jwd.exitPending=false}jwd.gardenCooldown=38;returnJwdNeighbor(n);
  toast(state.lang==='en'?'ALL TOURS WITH THIS NEIGHBOR ARE COMPLETE':'ALLE RUNDGÄNGE MIT DIESEM NACHBARN SIND ERLEDIGT');return;
 }
 let resume=jwd.tourProgress.get(script.id)||0;
 // Recreate the doorway handoff before a child-led leg if Hartmut went home.
 if(script.stops[resume]?.leader==='child'&&!jwd.child)while(resume>0&&!script.stops[resume].summonChild)resume--;
 const opening=introducing&&resume===0&&n.jwdRole==='parent'?script.stops[0].lines[0]:null;
 const t=jwd.tour={openingLineId:opening?.id,id:++jwd.tourSequence,actor:n,script,introducing,stop:resume-1,line:0,phase:'invite',age:0,departure};
 n.jwdTouring=true;n.jwdRoute=[];jwdGesture(n,opening?'listen':'wave',player);
 state.quizApproach=null;state.quizApproachQuestion=null;state.quizTimer=Math.max(12,state.quizTimer||0);
 if(jwd.visitor&&jwd.visitor!==n)returnJwdNeighbor(jwd.visitor);
 jwd.visitor=null;jwd.exitPending=false;jwd.gardenCooldown=38;
 const swabian=n.jwdRole==='swabian',first=introducing?jwdCopy[n.jwdRole].de[0]:swabian?jwdCopy.swabianTour.de[0]:(n.jwdRole==='parent'?"Ach, Sie wieder. Schön. Ich wollte sowieso noch kurz … Wir haben das ja letztes Mal nicht ganz. Kommen Sie ruhig mit, dann haben Sie auch das gleich aus dem Kopf.":'Ach, Sie wieder! Sehr gut. Wir haben noch nicht alles besichtigt.'),en=introducing?jwdCopy[n.jwdRole].en[0]:swabian?jwdCopy.swabianTour.en[0]:(n.jwdRole==='parent'?"Oh, you again. Lovely. I was going to mention one more thing anyway … We did not quite finish it last time. Come along; then you will have that off your mind too.":'Ah, you again! Excellent. We have not inspected everything yet.');
 const follow=swabian?jwdCopy.swabianTour.de[1]:(n.jwdRole==='parent'?"Kommen Sie kurz mit, ich zeige Ihnen das lieber direkt. Dann müssen Sie nicht hinterher noch mal fragen. Ist ja netter, wenn wir das eben zusammen … also, hier lang.":'Kommen Sie mit. Ich zeige Ihnen das vor Ort. Bleiben Sie ruhig in meiner Nähe.'),followEn=swabian?jwdCopy.swabianTour.en[1]:(n.jwdRole==='parent'?"Come along briefly; better I show you directly. Then you will not have to ask again afterwards. It is friendlier if we just do this together … well, this way.":'Come along. I will show you on site. Stay close to me.');
 let conversation;clearInput();state.characterSpeaker=n;openDialogue(n.name,opening?[opening.de]:introducing?[follow]:[first,follow],'!',()=>{if(jwd.tour!==t||state.dialogueData!==conversation||t.phase!=='invite')return;advanceJwdTour(t)},jwdVoice(n),opening?[opening.en]:introducing?[followEn]:[en,followEn],false,true);conversation=state.dialogueData;conversation.jwdTourId=t.id;updateHud();
}
function advanceJwdTour(t){
 if(jwd.tour!==t)return;
 t.stop++;jwd.tourProgress.set(t.script.id,t.stop);t.line=0;t.age=0;t.travelAge=0;t.travelStarted=false;t.summoned=false;t.waitingForGuide=false;t.pathBlocked=false;t.standingSpot=null;t.arrivalAge=0;
 if(t.stop>=t.script.stops.length){
  jwd.completedTours.add(t.script.id);jwd.tourProgress.delete(t.script.id);
  if(t.introducing)jwd.met.add(t.actor.id);else{t.actor.complaint=(t.actor.complaint||0)+1;jwd.complaint++}
  t.actor.jwdTouring=false;t.actor.jwdGesture=null;returnJwdNeighbor(t.actor);jwd.tour=null;jwd.gardenCooldown=38;jwd.exitPending=false;
  if(jwd.child){jwd.child.jwdTouring=false;jwd.child.jwdGesture='wave';jwd.child.jwdGestureAge=0;jwd.child.jwdHomeDelay=4;jwd.child.jwdRoute=[]}
  toast(state.lang==='en'?`NEIGHBORHOOD TOUR COMPLETE · ${jwd.met.size}/3`:`NACHBARSCHAFTSRUNDGANG ERLEDIGT · ${jwd.met.size}/3`);updateHud();return;
 }
 const stop=t.script.stops[t.stop],leader=stop.leader==='child'?jwd.child:t.actor;
 if(stop.lines[0]?.id===t.openingLineId)t.line=1;
 if(!leader){cancelJwdTour();return}
 if(leader===jwd.child){leader.jwdTouring=true;leader.jwdReturning=false;leader.jwdHomeDelay=null}
 t.phase='walk';t.leader=leader;leader.jwdGesture=null;leader.jwdRoute=jwdPath(leader,stop.point);leader.jwdProgress=null;
 if(leader!==t.actor){t.actor.jwdGesture=null;t.actor.jwdRoute=jwdPath(t.actor,{x:stop.point.x,y:stop.point.y-60});t.actor.jwdProgress=null}
 updateHud();
}
function summonJwdChild(t){
 const home=buildings.find(b=>b.id==='jwd-kranz'),n=jwd.child||{id:'jwd-theodore',name:'HARTMUT MAASLOS',jwdRole:'child',x:home.doorX+21,y:home.doorY-5,vx:0,vy:0,routeBounds:jwdLane,gardenPaths:jwdGardens.paths,jwdWorking:false};
 if(!jwd.child){if(responderBlocked(n.x,n.y,13,n))return false;npcs.push(n);jwd.child=n}
 n.jwdTouring=true;n.jwdReturning=false;n.jwdHomeDelay=null;n.jwdGesture=null;
 // Dad yields the doorway before his son walks through it.
 t.actor.jwdRoute=[{x:home.doorX-23,y:t.actor.y}];t.actor.jwdProgress=null;
 n.jwdRoute=jwdPath(n,{x:home.doorX+21,y:home.doorY+68});n.jwdProgress=null;t.summoned=true;return true;
}
function beginSchwabingenBird(t,cue,target){
 if(t.actor.jwdRole!=='swabian'||!['schwabingen-hedge-season','schwabingen-hedge-release','schwabingen-bird-listen'].includes(cue))return;
 const n=t.actor;
 if(n.jwdBirdScene?.attempt!==t.id)n.jwdBirdScene={attempt:t.id,age:0,target:{...target},patch:{x:870,y:4718,height:.014},approach:{x:850,y:4708},releaseAt:null,stain:0,cleanTime:0,phase:'visit'};
 const scene=n.jwdBirdScene;
 if(cue!=='schwabingen-hedge-season'&&scene.releaseAt===null)scene.releaseAt=Math.max(2.1,scene.age);
}
function finishJwdTourStop(t){
 if(state.campaign&&t.introducing&&campaignEncounter(t))return;
 const scene=t.actor.jwdBirdScene;
 if(scene?.attempt===t.id&&scene.releaseAt!==null&&scene.phase!=='done'){
  t.phase='cleanup';t.actor.jwdGesture=null;t.actor.jwdMoving=0;t.actor.jwdRoute=jwdPath(t.actor,scene.approach);t.actor.jwdProgress=null;
 }else advanceJwdTour(t);
}
function updateSchwabingenBird(t,dt){
 const n=t.actor,scene=n.jwdBirdScene;
 if(jwd.tour!==t||!scene||scene.attempt!==t.id||scene.phase==='done')return;
 scene.age+=dt;
 const leave=scene.releaseAt===null?-1:scene.age-scene.releaseAt;
 if(leave>=1.9&&scene.phase==='visit')scene.stain=1;
 if(t.phase!=='cleanup'||leave<4.4)return;
 if(scene.phase==='visit'){
  if(!walkJwdRoute(n,dt))return;
  if(dist(n.x,n.y,scene.approach.x,scene.approach.y)>2)return;
  jwdGesture(n,'present',scene.patch);n.jwdCleaning=true;scene.phase='clean';scene.cleanTime=0;
  return;
 }
 scene.cleanTime+=dt;scene.stain=Math.max(0,1-scene.cleanTime/3.5);
 if(scene.cleanTime>=3.5){scene.phase='done';n.jwdCleaning=false;n.jwdGesture=null;advanceJwdTour(t)}
}
function speakJwdTourLine(t){
 if(jwd.tour!==t||t.phase!=='ready'||state.dialogue)return;
 const stop=t.script.stops[t.stop],line=stop.lines[t.line],n=line?.speaker==='child'?jwd.child:t.actor;
 if(!line){advanceJwdTour(t);return}
 if(!n||dist(player.x,player.y,n.x,n.y)>108||!atNeighborStandingSpot())return;
 t.phase='dialogue';jwdGesture(n,line.gesture||(line.speaker==='child'?'present':stop.gesture),stop.lookAt||player);if(line.gesture==='notebook')n.jwdGestureDuration=Math.min(16,Math.max(3,line.de.length*.065));if(line.gesture==='notebook-write')n.jwdNotebookSpeaker=n.id;if(n!==t.actor){jwdGesture(t.actor,line.listenerGesture||'listen',n);if(line.listenerGesture==='notebook-write')t.actor.jwdNotebookSpeaker=n.id}
 let conversation;const lineIndex=t.line;clearInput();state.characterSpeaker=n;
 openDialogue(n.name,[line.de],'!',()=>{
  if(jwd.tour!==t||state.dialogueData!==conversation||t.phase!=='dialogue'||t.line!==lineIndex)return;
  t.line++;t.age=0;
  if(stop.summonChild&&!t.summoned){t.phase='child-arrive';summonJwdChild(t)}
  else if(t.line<stop.lines.length){t.phase='ready';speakJwdTourLine(t)}else finishJwdTourStop(t);
 },jwdVoice(n),[line.en],false,true);conversation=state.dialogueData;conversation.jwdTourId=t.id;conversation.jwdCueId=line.id;
 const hedge=stop.lookAt&&props.find(p=>p.asset==='jwd-hedge'&&Math.abs(p.x-stop.lookAt.x)<=p.w/2&&Math.abs(p.y-stop.lookAt.y)<=p.d/2);
 conversation.jwdCueTarget=stop.lookAt?{...stop.lookAt,height:hedge?hedge.h*.02:0}:null;
 beginSchwabingenBird(t,line.id,conversation.jwdCueTarget);updateHud();
}
function cancelJwdTour(){
 const t=jwd.tour;if(!t)return;
 jwd.tour=null;jwd.tourSequence++;t.actor.jwdBirdScene=null;t.actor.jwdCleaning=false;t.actor.jwdTouring=false;t.actor.jwdGesture=null;t.actor.jwdMoving=0;returnJwdNeighbor(t.actor);jwd.exitPending=false;jwd.gardenCooldown=38;
 if(jwd.child){jwd.child.jwdTouring=false;jwd.child.jwdHomeDelay=0;jwd.child.jwdRoute=[]}
 if(state.dialogue&&state.dialogueData?.jwdTourId===t.id){state.dialogueVoiceToken=(state.dialogueVoiceToken||0)+1;stopSpeech();state.dialogue=false;state.modal=false;state.characterSpeaker=null;document.getElementById('dialogue').hidden=true}
 updateHud();
}
function updateJwdTour(dt){
 const t=jwd.tour;if(!t)return;
 if(dist(player.x,player.y,t.actor.x,t.actor.y)>850){cancelJwdTour();return}
 if(t.phase==='play'){playIslands(t);return}
 updateSchwabingenBird(t,dt);if(jwd.tour!==t||t.phase==='cleanup')return;
 const stop=t.script.stops[t.stop];if(!stop)return;
 t.age+=dt;
 if(t.phase==='child-arrive'){
  if(!t.summoned&&!summonJwdChild(t))return;
  walkJwdRoute(t.actor,dt);walkJwdRoute(jwd.child,dt);
  if(!t.actor.jwdRoute.length&&!jwd.child.jwdRoute.length){t.phase='ready';jwdGesture(jwd.child,'wave',player);updateHud()}
  return;
 }
 if(t.phase==='walk'){
  const leader=t.leader,gap=dist(player.x,player.y,leader.x,leader.y);
  if(gap>185){leader.jwdMoving=0;t.actor.jwdMoving=0;t.waiting=true;t.pathBlocked=false;return}t.waiting=false;
  const arrived=walkJwdRoute(leader,dt);let guideArrived=leader===t.actor;
  if(leader!==t.actor){if(arrived||dist(t.actor.x,t.actor.y,leader.x,leader.y)>63)guideArrived=walkJwdRoute(t.actor,dt);else t.actor.jwdMoving=0}
  t.waitingForGuide=arrived&&!guideArrived;t.pathBlocked=!arrived&&!!leader.jwdProgress?.waiting;
  const travel=stop.walkLines?.[0];
  if(travel&&!t.travelStarted&&!state.dialogue&&gap<145&&!arrived){
   t.travelStarted=true;t.travelAge=0;const speaker=travel.speaker==='child'?jwd.child:t.actor;state.characterSpeaker=speaker;
   openDialogue(speaker.name,[travel.de],'!',null,jwdVoice(speaker),[travel.en],true,true);state.dialogueData.jwdTourId=t.id;
  }
  if(arrived&&guideArrived){t.phase='settle';t.age=0;jwdGesture(leader,stop.gesture,stop.lookAt||player)}
 }else if(t.phase==='settle'&&t.age>=.35&&!state.dialogue){t.phase='ready';updateHud()}
 if(t.phase==='ready'&&!state.dialogue){t.arrivalAge=atNeighborStandingSpot()?(t.arrivalAge||0)+dt:0;if(t.arrivalAge>=.25)speakJwdTourLine(t)}
}
function dialogueReadingSeconds(d){
 if(state.voiceOn&&!d.captionFallback)return 1;
 return d.locked?Math.max(8,d.lines[d.i].trim().split(/\s+/).length*.5):Math.min(16,Math.max(3,d.lines[d.i].length*.065));
}
function updateJwdPerformance(dt){
 for(const n of npcs)if(n.jwdRole&&n.jwdGesture)n.jwdGestureAge=(n.jwdGestureAge||0)+dt;
 const d=state.dialogueData;
 if(state.dialogue&&d?.autoAdvance&&d.lineComplete){nextDialogue(true);return}
 if(state.dialogue&&d?.automatic){d.lineAge=(d.lineAge||0)+dt;const caption=!state.voiceOn||d.captionFallback,reading=dialogueReadingSeconds(d);if((d.lineComplete||caption)&&d.lineAge>=reading)nextDialogue(true)}
}
function updateJwdChild(dt){
 const n=jwd.child;if(!n||n.jwdTouring)return;
 if(n.jwdHomeDelay>0){n.jwdHomeDelay=Math.max(0,n.jwdHomeDelay-dt);n.jwdMoving=0;return}
 const home=buildings.find(b=>b.id==='jwd-kranz');if(!n.jwdRoute?.length&&!n.jwdReturning){n.jwdReturning=true;n.jwdGesture=null;n.jwdRoute=jwdPath(n,{x:home.doorX+21,y:home.doorY-5})}
 if(walkJwdRoute(n,dt)){npcs.splice(npcs.indexOf(n),1);jwd.child=null}
}
function jwdCrossRoute(n){const s=jwdGardens.stations[n.id];return s&&n.x>s.x+30&&n.y>jwdGardens.crossY+100&&s.alternate?[{x:s.x,y:n.y},{x:s.x,y:jwdGardens.crossY}]:[{x:n.x,y:jwdGardens.crossY}]}
function returnJwdNeighbor(n){const s=jwdGardens.stations[n.id];if(!s)return;n.jwdWorking=false;n.jwdRoute=dist(n.x,n.y,s.x,s.y)<2?[]:[...jwdCrossRoute(n),{x:s.x,y:jwdGardens.crossY},{x:s.x,y:s.y}];n.jwdActivity='wash'}
function walkJwdRoute(n,dt){
 const beforeX=n.x,beforeY=n.y;while(n.jwdRoute?.length&&dist(n.x,n.y,n.jwdRoute[0].x,n.jwdRoute[0].y)<2)n.jwdRoute.shift();
 const aim=n.jwdRoute?.[0];if(aim){
  const d=dist(n.x,n.y,aim.x,aim.y);if(n.jwdProgress?.aim!==aim)n.jwdProgress={aim,d,time:0,waiting:false,retry:0};const progress=n.jwdProgress;
  if(progress.waiting){
   progress.retry-=dt;if(progress.retry<=0){progress.retry=.5;let clear=true,px=n.x,py=n.y;const steps=Math.max(1,Math.ceil(Math.min(d,80)/4));
    for(let i=1;i<=steps;i++){const length=Math.min(d,80)*i/steps,x=n.x+(aim.x-n.x)/d*length,y=n.y+(aim.y-n.y)/d*length;if(responderBlocked(x,y,13,n,px,py)){clear=false;break}px=x;py=y}
    if(clear){progress.waiting=false;progress.time=0;progress.d=d}
    else{
     // Sliding can reach the body's legal lane edge, beyond a centre-distance band.
     const crossing=jwdGardens.paths.find(p=>p.w>p.h&&jwdGardens.crossY>=p.y&&jwdGardens.crossY<=p.y+p.h);
     const inCrossing=crossing&&n.x>=crossing.x+13&&n.x<=crossing.x+crossing.w-13&&n.y>=crossing.y+13&&n.y<=crossing.y+crossing.h-13;
     const passing=inCrossing&&jwdLaneDetour(n,aim.x,aim.y,jwd.punishment?.actor===n?player:null);if(passing){n.jwdRoute=[...passing,...n.jwdRoute];n.jwdProgress=null;n.jwdMoving=0;return false}
    }
   }
  }
  if(!progress.waiting){
   if(d&&!(d<55&&responderBlocked(aim.x,aim.y,13,n,aim.x,aim.y)))moveGroundResponder(n,(aim.x-n.x)/d*Math.min(d,62*dt),(aim.y-n.y)/d*Math.min(d,62*dt),13);
   progress.time+=dt;if(progress.time>=.75){progress.waiting=progress.d-d<6;progress.d=d;progress.time=0;progress.retry=.5}
  }
 }else n.jwdProgress=null;
 n.jwdMoving=dist(beforeX,beforeY,n.x,n.y);if(n.jwdMoving>.001)n.facing=Math.atan2(n.x-beforeX,n.y-beforeY);
 return !n.jwdRoute?.length;
}
function updateJwdNeighbors(dt,distance){
 if(jwd.punishment)return false;
 if(distance>650){jwd.atHome=false;jwd.exitPending=false;if(jwd.visitor){returnJwdNeighbor(jwd.visitor);jwd.visitor=null}}
 if(distance>1000)return false;const residents=npcs.filter(n=>jwdGardens.stations[n.id]);
 jwd.gardenCooldown=Math.max(0,jwd.gardenCooldown-dt);
 if((!state.campaign||state.day>1)&&!jwd.tour&&jwd.visited&&jwd.atHome&&!jwd.visitor&&distance<420&&(jwd.exitPending||jwd.gardenCooldown===0)){
  const available=residents.filter(n=>!window.JwdStory||window.JwdStory.tours[n.jwdRole].some(script=>!jwd.completedTours.has(script.id)));
  const n=nextJwdNeighbor(available)||available[jwd.complaint%available.length];
  if(n){jwd.visitor=n;n.jwdWorking=false;n.jwdRoute=[...jwdCrossRoute(n),{x:jwdGardens.gate.x,y:jwdGardens.crossY},jwdGardens.gate]}
 }
 for(const n of residents){
  if(n.jwdTouring)continue;
  if(n===jwd.visitor){
   n.jwdWorking=false;walkJwdRoute(n,dt);
   if(dist(player.x,player.y,n.x,n.y)<90&&distance>75){talkJwdNeighbor(n,true);return true}
   continue;
  }
  if(n.jwdRoute?.length){n.jwdWorking=false;if(!walkJwdRoute(n,dt))continue;n.activityPhase=0}
  n.jwdWorking=true;n.jwdMoving=0;n.activityPhase=(n.activityPhase||0)+dt;
  const s=jwdGardens.stations[n.id],target=jwdGardens.props.find(p=>p.id===(n.jwdActivity==='trim'?s.alternate:s.target));if(target)n.facing=Math.atan2(target.x-n.x,target.y-n.y);
  if(s.alternate&&n.activityPhase>24){n.activityPhase=0;n.jwdWorking=false;if(n.jwdActivity==='trim'){n.jwdActivity='wash';n.jwdRoute=[{x:s.x,y:s.trimY},{x:s.x,y:s.y}]}else{n.jwdActivity='trim';n.jwdRoute=[{x:s.x,y:s.trimY},{x:s.trimX,y:s.trimY}]}}
 }
 return false;
}
function jwdPunishmentRoute(actor,origin=player){
 const targets=[jwdGardens.gate,...Array.from({length:16},(_,i)=>({x:origin.x+75*Math.sin(i*Math.PI/8),y:origin.y+75*Math.cos(i*Math.PI/8)}))];
 for(const target of targets){
  if(dist(target.x,target.y,origin.x,origin.y)>100||dist(target.x,target.y,origin.x,origin.y)<player.r+16||!pedestrianRouteContains(actor,target.x,target.y,13))continue;
  const route=jwdPath(actor,target);let from=actor,clear=true;
  for(const point of route){
   const steps=Math.max(1,Math.ceil(dist(from.x,from.y,point.x,point.y)/4));
   for(let i=1;i<=steps;i++){const x=from.x+(point.x-from.x)*i/steps,y=from.y+(point.y-from.y)*i/steps;if(!pedestrianRouteContains(actor,x,y,13)||responderBlocked(x,y,13,actor)){clear=false;break}}
   if(!clear)break;from=point;
  }
  if(clear)return route;
 }
 return null;
}
function punishmentExitInput(code){
 if(!state.started||state.modal||state.dialogue||state.gameOver||window.GermanyHUD?.paused||jwd.punishment?.phase!=='waiting'||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD'].includes(code))return false;
 updateJwdPunishment(0,true);return true;
}
function updateJwdPunishment(dt,exitAttempt=false){
 const p=jwd.punishment;if(!p)return false;
 if(p.phase==='waiting'){
  if(!exitAttempt)return true;
  const library=window.JwdPunishment;if(!library)return true;
  jwd.punishmentSelector??=library.createSelector();
  for(let i=0;i<library.stories.length;i++){
   const story=jwd.punishmentSelector.next(),actor=npcs.find(n=>n.id===story.actorId);
   if(!actor||p.allowedActors&&!p.allowedActors.includes(actor.id))continue;
   const route=jwdPunishmentRoute(actor);if(!route)continue;
   p.story=story;p.actor=actor;p.route=route;break;
  }
  if(!p.actor)return true;
  p.phase='approach';p.actor.jwdWorking=false;p.actor.jwdGesture=null;
  p.actor.jwdRoute=p.route;
  clearInput();toast(state.lang==='en'?'ONE MOMENT! YOUR NEIGHBOR IS COMING.':'EINEN MOMENT! IHR NACHBAR KOMMT SCHON.');
 }
 if(p.phase!=='approach')return true;
 walkJwdRoute(p.actor,dt);
 if(dist(player.x,player.y,p.actor.x,p.actor.y)>105)return true;
 p.phase='lecture';p.actor.jwdRoute=[];p.actor.jwdMoving=0;p.actor.facing=Math.atan2(player.x-p.actor.x,player.y-p.actor.y);
 p.actor.jwdGesture=p.actor.jwdRole==='parent'?'notebook':p.actor.jwdRole==='swabian'?'inspect':'point';
 p.actor.jwdGestureAge=0;p.actor.jwdGestureDuration=60;
 state.characterSpeaker=p.actor;clearInput();
 const line=p.story.lines[0];let dialogue;
 openDialogue(p.actor.name,[line.de],'!',()=>{
  if(jwd.punishment!==p||p.phase!=='lecture'||state.dialogueData!==dialogue)return;
  p.phase='done';p.actor.jwdGesture=null;returnJwdNeighbor(p.actor);
  jwd.punishment=null;jwd.atHome=true;jwd.exitPending=false;jwd.gardenCooldown=38;
  clearInput();updateHud();
 },line.voiceId,[line.en],false,true,p.actor,{locked:true,punishmentId:p.id});
 dialogue=state.dialogueData;updateHud();return true;
}
function pavementOrder(n){
 const f=state.campaign;
 if(!f||state.neighborLevel||f.incident||f.order?.until>f.elapsed&&f.order.day===state.day)return;
 // Only a signed note at the edge of a public plot authorizes that plot.
 const patch=grassAreas.findIndex(r=>!r.privateGarden&&signedRectDistance(player.x,player.y,r)<=86&&signedRectDistance(n.x,n.y,r)<=98);
 if(patch<0)return;
 const note=campaign.order(f,state.day,n.name,patch);
 toast(note.speaker+' · '+note.ref+' · GEHWEG FREI! AUF DEN RASEN NEBENAN!');
 fileChanged();
}
function contestGrass(officer){
 const f=state.campaign,receipt=f.incident;
 documentChoice('Rasenverstoß · '+receipt.ref,receipt.speaker+' hat Sie vom Gehweg auf diesen Rasen geschickt. Die Grünflächenaufsicht bestreitet die Zuständigkeit.',
  {accept:'Verantwortung übernehmen',contest:'Weisung vorlegen'},answer=>{
   const credit=campaign.settle(f,answer==='contest');
   if(!credit){policeContact(officer);return}
   state.wanted=Math.max(0,state.wanted-credit);
   if(!state.wanted){clearPoliceEncounter();state.offence='WEISUNG OHNE BEFUGNIS BEFOLGT'}
   else {state.policeContactCooldown=2;state.offence='WEITERER VERSTOSS OFFEN';syncPoliceResponse()}
   documentChoice('Widerspruch stattgegeben',f.objection+(state.wanted?' Der andere Verstoß bleibt bestehen.':''),{ok:'Zur Kenntnis nehmen'},()=>{});
  },'Polizei · Anhörung');
}
function clearPoliceEncounter(){
 if(state.campaign)state.campaign.incident=null;
 state.policeContactCooldown=OFFENSE_TIMING.policeContactCooldown;
 state.wanted=state.wantedCooldown=0;
 state.runTimer=state.roadTimer=state.grassTimer=state.evasionTimer=0;
 state.runWarned=state.roadWarned=state.grassWarned=false;state.pettyAuditTimer=24;
 player.vx=player.vy=0;clearInput();clearPoliceActors();syncPoliceResponse();
}
function policeContact(officer=null){
 if(state.neighborLevel||state.modal||state.dialogue||state.wanted<1||state.policeContactCooldown>0)return;
 if(state.wanted>=3){arrestPlayer();return}
 if(state.campaign?.incident){contestGrass(officer);return}
 const fine=state.wanted===2,en=state.lang==='en';clearPoliceEncounter();
 if(officer){officer.encounter=true;officer.gesture=fine?'ticket':'warning';police.push(officer)}
 state.offence=fine?'VERWARNUNGSGELD · 35 €':'MÜNDLICHE VERWARNUNG';
 const de=fine?'So, beim zweiten Stern bleibt es bei 35 Euro Verwarnungsgeld. Kein Ausflug zur Wache. Sie bezahlen per Überweisung, ich gebe Ihnen die Quittung. Beim nächsten Mal bitte erst gucken, dann über den Rasen.':'Heute ist Ihr Glückstag. Es bleibt bei einer mündlichen Verwarnung. Sie können weitergehen. Und zwar auf dem Weg. Der Rasen hat sich bereits schriftlich beschwert.';
 const english=fine?'At two stars this is a €35 warning payment. No trip to the station. Pay by transfer and I will give you the receipt. Next time, look before crossing the lawn.':'Today is your lucky day. Just a verbal warning. You may carry on. On the path, please. The lawn has already complained in writing.';
 let paid=false,encounter;
 openDialogue('POLIZEI · EINSATZLEITUNG',[de],'§',()=>{
  if(paid||state.dialogueData!==encounter)return;paid=true;if(officer)removePoliceActor(officer);if(!fine)return;
  state.policeAccountCents=(state.policeAccountCents??10000)-3500;
  state.finesPaidCents=(state.finesPaidCents||0)+3500;
  const balance=(state.policeAccountCents/100).toFixed(2);
  toast(en?`€35 PAID · ACCOUNT €${balance}${state.policeAccountCents<0?' · OVERDRAFT':''}`:`35 € BEZAHLT · KONTO ${balance} €${state.policeAccountCents<0?' · DISPO':''}`);updateHud();
 },'polizei-heinrich-wachtmeister',[english],false,false,null,{cameraActor:officer,paymentCents:fine?3500:0,actionLabel:fine?(en?'PAY €35':'35 € BEZAHLEN'):null});
 encounter=state.dialogueData;updateHud();
}
function arrestPlayer(){
 if(state.neighborLevel||state.wanted<3)return;
 const home=buildings.find(b=>b.id==='jwd-home'),residents=npcs.filter(n=>['parent','watcher','swabian'].includes(n.jwdRole));let spawn=null,allowedActors=null;
 const admit=p=>{if(responderBlocked(p.x,p.y,player.r,player))return false;const reachable=residents.filter(n=>jwdPunishmentRoute(n,p));if(residents.length&&!reachable.length)return false;allowedActors=reachable.map(n=>n.id);spawn=p;return true};
 // Search real clearance; an arrest never grants registration or introduction credit.
 for(const dy of [30,65,100])for(const dx of [0,-40,40,-80,80])if(!spawn)admit({x:home.doorX+dx,y:home.doorY+dy});
 if(!spawn)for(let y=jwdLane.y+player.r;y<=jwdLane.y+jwdLane.h-player.r&&!spawn;y+=35)for(let x=jwdLane.x+player.r;x<=jwdLane.x+jwdLane.w-player.r&&!spawn;x+=35)admit({x,y});
 if(!spawn){state.policeContactCooldown=OFFENSE_TIMING.policeContactCooldown;return}
 cancelJwdTour();clearPoliceEncounter();
 player.x=spawn.x;player.y=spawn.y;notifyStreetDiscontinuity(player,'arrest-respawn');
 state.region='berlin';state.offence='ZU HAUSE ENTLASSEN · NACHBARSCHAFTSGESPRÄCH';
 jwd.punishment={id:++jwd.punishmentSequence,phase:'waiting',origin:{...spawn},story:null,actor:null,allowedActors:residents.length?allowedActors:null};
 jwd.atHome=false;jwd.exitPending=false;jwd.visitor=null;
 toast(state.lang==='en'?'YOU WAKE UP AT HOME · TRY TO LEAVE QUIETLY':'ZU HAUSE AUFGEWACHT · VERSUCHEN SIE, LEISE ZU GEHEN');
 uiTone(180,.18,'sawtooth',.05);updateHud();
}
function jwdLaneDetour(thief,tx,ty,listener=null){
 // One short lane has two passing edges. Check every segment before committing;
 // if both are occupied, wait and retry instead of circling a blocked doorway.
 const direction=Math.sign(tx-thief.x)||1,goal={x:tx,y:jwdGardens.crossY};
 for(const y of [jwdGardens.crossY-30,jwdGardens.crossY+24])for(const back of [0,30,65,100]){
  const x=thief.x-direction*back,points=[{x,y:thief.y},{x,y},{x:goal.x,y},goal];let from=thief,clear=true;const prefix=[];
  for(const to of points){const length=Math.hypot(to.x-from.x,to.y-from.y),steps=Math.max(1,Math.ceil(length));let px=from.x,py=from.y;
   for(let i=1;i<=steps;i++){const nx=from.x+(to.x-from.x)*i/steps,ny=from.y+(to.y-from.y)*i/steps;if(responderBlocked(nx,ny,13,thief,px,py)){clear=false;break}if(listener&&dist(nx,ny,listener.x,listener.y)<=100)return [...prefix,{x:nx,y:ny}];px=nx;py=ny}
   if(!clear)break;prefix.push(to);from=to;
  }
  if(clear)return points;
 }
 return null;
}
function updateJwd(dt){
 if(jwd.punishment)return updateJwdPunishment(dt,false);
 const home=buildings.find(b=>b.id==="jwd-home"),distance=dist(player.x,player.y,home.doorX,home.doorY);
 if(state.campaign&&state.day===1&&jwd.visited)setNeighborLevelActive(false);
 else if(jwd.allocated&&distance<1200&&(!state.campaign||state.day>1&&state.mission>0))setNeighborLevelActive(true);
 else if(jwd.met.size>=3&&!jwd.tour)setNeighborLevelActive(false);
 if(jwd.allocated&&state.mission>0&&!jwd.tour&&!state.dialogue&&(!jwd.visited||jwd.met.size<3)){
  const spot=getNeighborStandingSpot();if(jwd.arrivalActorId!==spot?.actorId){jwd.arrivalAge=0;jwd.arrivalActorId=spot?.actorId}jwd.arrivalAge=atNeighborStandingSpot()?(jwd.arrivalAge||0)+dt:0;
  if(jwd.arrivalAge>=.25){jwd.arrivalAge=0;if(spot.actorId==='jwd-home')visitJwdHome();else talkJwdNeighbor(npcs.find(n=>n.id===spot.actorId));return true}
 }
 updateJwdTour(dt);updateJwdChild(dt);
 if(updateJwdNeighbors(dt,distance))return true;
 if(!jwd.allocated)return false;
 if(!jwd.atHome&&jwd.visited&&distance<85)beginJwdVisit();
 if(jwd.atHome&&jwd.exitPending&&distance>125){
  if(!jwd.visited){visitJwdHome();return true}
 }
 if(jwd.atHome&&!jwd.exitPending&&distance>600)jwd.atHome=false;
 return false;
}
function getMissionWaypoint(){
 if(jwd.punishment||!state.started||state.modal||state.dialogue&&!state.dialogueData?.roaming||state.gameOver||window.GermanyHUD?.paused||window.BuergeramtLevel?.active||state.mission>=missions.length)return null;
 if(!jwd.tour&&inParkingDistrict()){const local=parkingWaypoint();if(local)return local}
 const mission=currentMission();
 if(jwd.tour?.phase==='play')return {id:'hartmut-island',...jwd.tour.islands[jwd.tour.island]};
 if(mission.target==='jwd-tour'){const t=jwd.tour,n=t.leader||t.actor;return{id:n.id,x:n.x,y:n.y,guide:true}}
 if(mission.target==="jwd-neighbors"){const n=nextJwdNeighbor();return n?{id:n.id,x:n.x,y:n.y}:null}
 if(mission.target==="stadtbild"){
  const remaining=normObjects.filter(o=>!o.fixed&&!o.resolved);
  if(remaining.length){const next=remaining.reduce((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)<=Math.hypot(b.x-player.x,b.y-player.y)?a:b);return{id:"stadtbild-"+next.type,x:next.x,y:next.y}}
 }
 const office=buildings.find(b=>b.id===mission.target);
 return office?{id:office.id,x:office.doorX,y:office.doorY}:null;
}
function recordedMouthOpening(clip,mediaTime){
 const energy=clip?.mouthEnergy,hz=clip?.mouthHz;
 if(!energy||!Number.isSafeInteger(energy.length)||energy.length===0||!Number.isFinite(hz)||hz<=0||!Number.isFinite(mediaTime)||mediaTime<0)return 0;
 const index=Math.floor(mediaTime*hz);
 if(!Number.isSafeInteger(index)||index<0||index>=energy.length||!Object.hasOwn(energy,index))return 0;
 const value=energy[index];
 return Number.isFinite(value)?Math.max(0,Math.min(1,value/255)):0;
}
// Only an in-person exchange owns the close-up. Passing remarks and tour travel stay wide.
function getConversationActor(portrait=false){
 if(!state.started||state.gameOver)return null;
 // Keep the street and speaker visible until the answer sheet takes over.
 if(state.modal&&state.quizQuestion&&document.getElementById("quiz-modal").hidden)
  return npcs.includes(state.quizNpc)?state.quizNpc:null;
 const d=state.dialogue&&state.dialogueData;
 if((d?.roaming&&!portrait)||(!d&&state.modal))return null;
 const neighbor=state.characterSpeaker;
 const bark=textOnlyBark||activeStimulus;
 const actor=d?d.actor||d.cameraActor||(neighbor?.jwdRole&&d.speaker===neighbor.name?neighbor:null)
              :bark?.cameraActor||(portrait&&bark?.family==="quiz-result"?bark.actor:null);
 return actor&&(npcs.includes(actor)||police.includes(actor))?actor:null;
}
// A null cue restores the painting. A live [0,0,0,0] actually closes
// pre-open lips. Never sample music or another speaker's output.
let closeupCues;
function prepareCloseupSpeech(){
 closeupCues??=import('./closeup-speech.js?v=20261220-fitted')
  .then(module=>{getConversationShape.sample=module.sampleCloseupSpeech})
  .catch(()=>{}); // Offline: keep the current recording's own envelope.
}
function getConversationOpening(actor){
 return getConversationShape(actor)?.[0]??0;
}
function getConversationShape(actor){
 const item=activeStimulus;
 if(!actor||!state.voiceOn||!item?.speechStarted||document.hidden||window.GermanyHUD?.paused||getConversationActor(true)!==actor)return null;
 const dialogue=state.dialogue&&state.dialogueData;
 if(dialogue?(item.family!=="dialogue"||item.cueToken!==state.dialogueVoiceToken):(item.streetActor||item.actor||item.cameraActor)!==actor)return null;
 if(item.actor&&item.actor!==actor)return null;
 if(item.subtitleMode==="synthetic"){
  if(item.localSpeech?audio?.state!=="running":speechSynthesis.paused)return null;
  return (item.quizTrack||item.voiceTrack)?.sample().shape??null;
 }
 if(item.subtitleMode!=="recorded"||audio?.state!=="running"||!recordedSpeechSource)return null;
 const speech=item.actor&&getStreetSpeech(actor);
 if(item.actor&&speech?.speechStatus!=="playing")return null;
 const time=speech?.mediaTime??item.subtitleElapsed();
 const index=item.recordingSequence?item.recordingSegments.findIndex(s=>s.start<=time&&time<s.end):0;
 const closed=[0,0,0,0];
 if(index<0)return closed;
 const segment=item.recordingSegments?.[index],local=time-(segment?.start??0);
 const buffer=(Array.isArray(recordedSpeechSource)?recordedSpeechSource[index]:recordedSpeechSource)?.buffer;
 if(!buffer||!Number.isFinite(local)||local<=.025||local>=buffer.duration-.015)return closed;
 const path=segment?.path??item.recording,clip=item.recordingSequence?speechCatalog.recordings[path]:item.clip;
 let level;
 if(clip?.mouthEnergy&&clip.mouthHz>0){
  // Energy bins describe a window, so interpolate between their centres.
  const at=Math.max(0,local*clip.mouthHz-.5),i=Math.floor(at),f=at-i;
  const a=clip.mouthEnergy[i],b=clip.mouthEnergy[i+1]??a;
  if(!Number.isFinite(a)||!Number.isFinite(b)||local*clip.mouthHz>=clip.mouthEnergy.length)return closed;
  level=(a+(b-a)*f*f*(3-2*f))/255;
 }else{
  const channel=buffer.getChannelData(0),start=Math.floor(local*buffer.sampleRate);
  const end=Math.min(channel.length,start+Math.ceil(buffer.sampleRate*.025));
  if(end<=start)return closed;
  let power=0;
  for(let i=start;i<end;i++)power+=channel[i]*channel[i];
  level=Math.min(1,Math.max(0,(Math.sqrt(power/(end-start))-.009)*6));
 }
 return getConversationShape.sample?.(path,clip,local,level)??[level,0,0,0];
}
function getNeighborDialogue(){
 if(!state.dialogue||!state.characterSpeaker?.jwdRole)return null;
 const item=activeStimulus,owned=!!item&&item.cueToken===state.dialogueVoiceToken&&item.family==="dialogue",paused=document.hidden||!!window.GermanyHUD?.paused||(owned&&(item.subtitleMode==="recorded"||item.localSpeech)?audio?.state!=="running":owned&&item.subtitleMode==="synthetic"?!!speechSynthesis.paused:false),speaking=!!(state.voiceOn&&owned&&item.speechStarted&&item.subtitleMode!=="silent");
 const clock=owned?Math.max(0,item.subtitleElapsed?.()||0):0;if(!paused)state.neighborSpeechTime=clock;
 const mediaTime=paused?state.neighborSpeechTime||0:clock,mouthOpen=item?.clip?.mouthEnergy==null?undefined:recordedMouthOpening(item.clip,mediaTime);
 return{id:state.characterSpeaker.id,active:true,speaking,line:state.dialogueData.lines[state.dialogueData.i]||"",lineIndex:state.dialogueData.i,cueId:state.dialogueData.jwdCueId||null,cueTarget:state.dialogueData.jwdCueTarget||null,captionTime:state.dialogueData.lineAge||0,mediaTime,mediaDuration:owned?item.subtitleDuration||0:0,cueToken:state.dialogueVoiceToken,paused:!!paused,lineComplete:!!state.dialogueData.lineComplete,awaitingSpeech:!!(state.voiceOn&&!state.dialogueData.captionFallback&&!state.dialogueData.lineComplete&&!speaking),mouthOpen:speaking?mouthOpen:0};
}
window.Germany3DBridge={get germanness(){return state.germanness},getCampaignView:()=>({day:state.day,minutes:state.minutes,desk:state.campaign?.desk||null,enforcements:state.campaign?.removals.length||0}),get turf(){return turf},setStreetMotionObserver:observer=>{streetMotionObserver=observer},getNeighborStandingSpot,getNeighborDialogue,getConversationActor,getStreetSpeech,getConversationOpening,getConversationShape,prepareCloseupSpeech,getQuizActor:()=>state.modal&&state.quizQuestion&&!document.getElementById("quiz-modal").hidden?state.quizNpc:null,getInput:()=>keys,inParkingDistrict,getParkingMeasurement:()=>parkingMeasurement,jwdGardens,jwdNeighborhood,getMissionWaypoint,playFaxTransition:kind=>kind==='welcome'?playFaxFeed():playSynthFaxFeed(),getHUDState:()=>({started:state.started,busy:state.modal||state.gameOver,paused:!!window.GermanyHUD?.paused,missionKey:jwd.tour?"jwd-tour-"+jwd.tour.id:state.dialogue&&state.characterSpeaker?.jwdRole&&npcs.includes(state.characterSpeaker)&&state.dialogueData?.speaker===state.characterSpeaker.name&&state.dialogueData.voiceId&&state.dialogueData.voiceId===jwdVoice(state.characterSpeaker)?"jwd-tour-dialogue":getNeighborStandingSpot()?"jwd-tour-halo":null,lang:state.lang,energy:Math.round(player.energy),wanted:state.wanted}),clearInput,get preparingStart(){return !state.started&&(pendingNeighborEntry||!document.getElementById("intro").classList.contains("hidden"))},queueAssetLoad,promoteAssetLoads:assetLoader.promote,prepareNearbyAssets:prepareNearbyNpcAssets,get assetLoadStatus(){return assetLoader.inspect()},refreshStartup,get startupAssetsReady(){return startupNpcAssetsReady()},get characterAssetStatus(){return {required:[...startupNpcKinds],settled:[...npcAssetLoads].filter(([,e])=>e.settled).map(([k])=>k),failed:[...npcAssetLoads].filter(([,e])=>e.failed).map(([k])=>k)}},WORLD,player,roads,vehicleApproaches,vehicleElevation,crossings,crossingSigns,trafficLights,buildings,grassAreas,walkways,stations,stationElevation,trees,TREE_RADIUS,TREE_ROAD_CLEARANCE,SIDEWALK_WIDTH,schreber,policeGarden,policePath,kiesingerMemorial,denkmalProfiles:DENKMAL_PROFILES,goerlitzerPark,wirtschaftswunderSite,BORDER_Y,BORDER_BAND,borderGates,borderSegments,railLoops,railTracks,trains,fireSources,props,pickups,normObjects,getNPCs:()=>npcs,getPolice:()=>police,getTrafficCars:()=>trafficCars,getPoliceVehicles:()=>policeVehicles,VEHICLE_RENDER_SCALE,getPoliceHelicopters:()=>policeHelicopters,getNpcSpriteCanvas:key=>npcSpriteAtlases[key]?.canvas||null,npcSpriteGrids:Object.fromEntries(Object.entries(npcSpriteAtlases).map(([key,{cols,rows,frameWidth,frameHeight,pivot}])=>[key,{cols,rows,frameWidth,frameHeight,pivot}]))};
const forms={
a38:{code:"A38/1",title:"Passierschein A38 zur Beantragung eines weiteren Antrags",subtitle:"Bitte vollständig ausfüllen. Unvollständige Vollständigkeit gilt als unvollständig.",fields:[["text","VOLLSTÄNDIGER NAME"],["text","GEBURTSORT IN HEUTIGEN GEMEINDEGRENZEN"],["select","MELDESTATUS",["gemeldet","noch nicht gemeldet","gefühltermaßen gemeldet"]],["text","AKTENZEICHEN, FALLS BEREITS VORHANDEN"],["check","Ich bestätige, dass ich dieses Formular freiwillig unfreiwillig ausfülle."]]},
wohnung:{code:"WGB-88",title:"Wohnungsgeberbestätigung zur Bestätigung einer Wohnung",subtitle:"Bestätigen Sie, dass Ihre Wohnung tatsächlich eine Wohnung ist.",fields:[["text","ANSCHRIFT"],["text","WOHNUNGSGEBENDER WOHNUNGSGEBER"],["select","ART DER ÜBERLASSUNG",["vermietet","untervermietet","mysteriös überlassen"]],["text","TATSÄCHLICHES DATUM DER TATSACHE DES EINZUGS"],["check","Ich bestätige das Vorhandensein von Wänden und mindestens einer Tür."]]},
ergaenzung:{code:"ANM-E17",title:"Ergänzungsblatt zur Ergänzung des ergänzten Antrags",subtitle:"Dieses Formular wurde erst durch das vorherige Formular erforderlich.",fields:[["text","VORHERIGES AKTENZEICHEN"],["text","WARUM DIESES AKTENZEICHEN NICHT SCHON VORHER VORLAG"],["select","BEILAGENFORMAT",["A4","A4 gefaltet","A4 aus Überzeugung"]],["check","Ich akzeptiere die Entstehung eines weiteren Verwaltungsvorgangs."]]},
steuer:{code:"F-A-19%",title:"Fragebogen zur steuerlichen Erfassung einer erfassten Person",subtitle:"Die nachfolgenden Zahlen dienen der Erzeugung weiterer Zahlen.",fields:[["text","STEUERLICH RELEVANTER LIEBLINGSBUCHSTABE"],["text","GESCHÄTZTE EINNAHMEN IN EURO, CENT UND GEFÜHL"],["select","ORDNUNGSMÄSSIGKEIT",["ordnungsgemäß","sehr ordnungsgemäß","noch zu prüfen"]],["text","IBAN ODER ERKLÄRUNG DER NICHT-IBAN"],["check","Ich bestätige, dass Nichtwissen kein Dateiformat ist."]]},
versicherung:{code:"KV-100",title:"Antrag auf Nachweis eines Nachweises",subtitle:"Gesundheit ist privat. Dieses Formular ist es nicht.",fields:[["text","VERSICHERTENNUMMER, FALLS VORHANDEN"],["text","ERSATZNUMMER, FALLS NICHT VORHANDEN"],["select","AKTUELLER ZUSTAND",["versichert","voraussichtlich versichert","formularbedingt erschöpft"]],["text","HAUSARZT ODER URLAUBSBEGRÜNDUNG"],["check","Ich akzeptiere, dass eine Karte separat versendet werden könnte."]]},
aufenthalt:{code:"ABH-404",title:"Antrag auf Fortsetzung der Anwesenheit",subtitle:"Für die Vorsprache benötigen Sie einen Nachweis über die erfolgreiche Vorsprache.",fields:[["text","AKTENZEICHEN"],["text","ZWEITES AKTENZEICHEN"],["select","GRUND DES AUFENTHALTS",["Formulare","weitere Formulare","vorübergehend dauerhaft"]],["text","NACHWEIS DES NACHWEISES"],["check","Ich bin für Rückfragen zu Rückfragen erreichbar."]]},
citizenship:{code:"DE-1A",title:"Antrag auf deutsche Staatsangehörigkeit",subtitle:"Für jeden Nachweis ist ein Nachweis über den Nachweis beizulegen.",fields:[["text","NAME"],["select","KENNTNIS DER HAUSORDNUNG",["ausreichend","übertrieben","laminiert"]],["select","VERHÄLTNIS ZUR MÜLLTRENNUNG",["ambitioniert","akademisch","existenziell"]],["text","WARUM IST DIESES FORMULAR NICHT GEHEFTET?"],["check","Ich bestätige, dass meine Geduld amtlich geprüft und für ausreichend befunden wurde."]]}}
function resize(){dpr=Math.min(devicePixelRatio||1,2);width=innerWidth;height=innerHeight;canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}addEventListener("resize",resize);resize();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(ax,ay,bx,by)=>Math.hypot(ax-bx,ay-by),inRect=(x,y,r)=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h,pick=list=>list[Math.floor(Math.random()*list.length)];
const onRoad=(x,y)=>[...roads,...vehicleApproaches].some(r=>inRect(x,y,r)),onCrossing=(x,y)=>crossings.some(r=>inRect(x,y,r)),onGardenGrass=(x,y)=>grassAreas.some(r=>!r.privateGarden&&inRect(x,y,r))||(x>schreber.x+20&&x<schreber.x+schreber.w-20&&y>schreber.y+20&&y<schreber.y+schreber.h-20)||onPoliceGardenGrass(x,y);
function normObjectRadius(object){return object.type==="hedge"?37:object.type==="chairs"?31:26}
function propRadius(p){
 if(p.collisionRadius>0)return p.collisionRadius;if(p.asset==="dumpster-fire")return 98;
 if(p.asset==="faxbillboard")return 87;if(["rasen","muell","db","baustelle","polizeigarten"].includes(p.asset))return 34;
 if(p.satireId){const w=Math.max(12.5,p.w||40);return Math.ceil(Math.hypot(w,Math.max(17.5,w))/2)}
 // The renderer fits these loaded models uniformly inside their x/z bounds. Height is not a ground dimension.
 const fits=propRadius.groundFits||(propRadius.groundFits=Object.freeze({gartenzwerg:[.65,.65],pfandautomat:[1.05,.74],kaffee:[.95,.72],faxkiosk:[1.08,.75],faxgeraet:[1.08,.75],bench:[1.7,.75],litterbin:[.52,.52],bollard:[.22,.22],bicyclerack:[1.7,.65],"liege-blau":[1.19,2.55],"liege-rot":[1.19,2.55],"zwerg-giesskanne":[1.04,.57],"zwerg-schild":[.95,.51],bierkasten:[.75,.54],schubkarre:[1.56,.65],wertstoffcontainer:[1.87,.68],picknicktisch:[2.3,1.98]}));
 if(p.asset==="fahrrad")return 41;if(p.asset==="gartenzwerg")return 23;
 const w=Math.max(26,p.w||48),depth=Math.max(21,w*.55),fit=fits[p.asset];return Math.ceil(Math.max(Math.hypot(w,depth)/2,fit?Math.hypot(...fit)*25:0));
}
// Authored prop dimensions never change during play; active station fixtures still gate contacts at query time.
for(const p of props)p.collisionRadius=propRadius(p);
function groundCircleCandidates(x,y,r){
 // ponytail: fixed authored scenery needs one 256-unit grid; moving bodies keep their live exact scans.
 let grid=groundCircleCandidates.grid;
 if(!grid||grid.props!==props||grid.normObjects!==normObjects||grid.trees!==trees||grid.buildings!==buildings||grid.count!==props.length+normObjects.length+trees.length+buildings.length){
  const records=[...props.map(item=>({item,radius:propRadius(item),prop:true})),...normObjects.map(item=>({item,radius:normObjectRadius(item)})),...trees.map(item=>({item,radius:TREE_RADIUS})),...buildings.map(item=>({item,radius:0,parcel:true}))],cells=new Map();
  for(const record of records){const {item,radius}=record,pad=radius+145+1e-6;
   const right=item.x+(record.parcel?item.w:0),bottom=item.y+(record.parcel?item.h:0);
   for(let cx=Math.floor((item.x-pad)/256);cx<=Math.floor((right+pad)/256);cx++)for(let cy=Math.floor((item.y-pad)/256);cy<=Math.floor((bottom+pad)/256);cy++){
    const key=cx+","+cy;let bucket=cells.get(key);if(!bucket)cells.set(key,bucket=[]);bucket.push(record);
   }
  }
  grid=groundCircleCandidates.grid={props,normObjects,trees,buildings,count:records.length,records,cells,empty:[]};
 }
 // Positions and dimensions are immutable; station activation is checked by each consumer, never cached.
 return r>145?grid.records:grid.cells.get(Math.floor(x/256)+","+Math.floor(y/256))||grid.empty;
}
function staticBlocked(x,y,r=player.r){if(x<r+9||y<r+9||x>WORLD.w-r-9||y>WORLD.h-r-9)return true;if(x>goerlitzerPark.x-r&&x<goerlitzerPark.x+goerlitzerPark.w+r&&y>goerlitzerPark.y-r&&y<goerlitzerPark.y+goerlitzerPark.h+r)return true;if(dist(x,y,wirtschaftswunderSite.x,wirtschaftswunderSite.y)<r+wirtschaftswunderSite.collisionRadius)return true;if(Math.abs(x-kiesingerMemorial.x)<r+173&&Math.abs(y-kiesingerMemorial.y)<r+147)return true;for(const b of buildings)if(x>b.x-r&&x<b.x+b.w+r&&y>b.y-r&&y<b.y+b.h+r)return true;for(const p of props)if(!p.decorative&&(!p.stationFixture||p.active)&&(p.collisionRect?signedRectDistance(x,y,p.collisionRect)<r:dist(x,y,p.x,p.y)<r+propRadius(p)))return true;for(const o of normObjects)if(dist(x,y,o.x,o.y)<r+normObjectRadius(o))return true;for(const tree of trees)if(dist(x,y,tree.x,tree.y)<r+TREE_RADIUS)return true;return false}
function trainCarDistance(x,y,car){const dx=x-car.x,dy=y-car.y,c=Math.cos(car.angle),s=Math.sin(car.angle),along=dx*c+dy*s,across=-dx*s+dy*c;return Math.hypot(Math.max(0,Math.abs(along)-TRAIN_CAR_HALF_LENGTH),Math.max(0,Math.abs(across)-TRAIN_CAR_HALF_WIDTH))}
function trainAt(x,y,r){for(const train of trains)for(const car of train.cars)if(trainCarDistance(x,y,car)<r)return car;return null}
function dynamicBlocker(x,y,fromX,fromY){for(const train of trains)for(const item of train.cars){const next=trainCarDistance(x,y,item),previous=trainCarDistance(fromX,fromY,item);if(groundContactBlocks(next,previous,player.r))return item}for(const item of [...trafficCars,...policeVehicles]){if(item.vortexPhase==="swallowed")continue;if(groundContactBlocks(vehicleBodyDistance(x,y,item),vehicleBodyDistance(fromX,fromY,item),player.r))return item}for(const item of police)if(groundContactBlocks(dist(x,y,item.x,item.y),dist(fromX,fromY,item.x,item.y),player.r+14))return item;return null}
function pushPlayer(dx,dy){const beforeX=player.x,beforeY=player.y;const steps=Math.ceil(Math.hypot(dx,dy)),stepX=dx/steps,stepY=dy/steps;for(let i=0;i<steps;i++){const nx=clamp(player.x+stepX,player.r+9,WORLD.w-player.r-9),ny=clamp(player.y+stepY,player.r+9,WORLD.h-player.r-9);if(blocked(nx,ny)||dynamicBlocker(nx,ny,player.x,player.y)||blockingPedestrian(nx,ny))break;player.x=nx;player.y=ny}if(player.x!==beforeX||player.y!==beforeY)notifyStreetDiscontinuity(player,"forced-push")}
function groundContactBlocks(next,previous,clearance){return next<clearance-1e-6&&(previous>=clearance-1e-6||next<=previous+1e-6)}
function signedRectDistance(x,y,b){return Math.max(b.x-x,x-b.x-b.w,b.y-y,y-b.y-b.h)}
// Full loaded/fallback cars, including wheels and supported station pitch: 3.76 by 2.04 rendered world units.
function vehicleBodyDistance(x,y,car){const dx=x-car.x,dy=y-car.y,c=Math.cos(car.angle||0),s=Math.sin(car.angle||0),along=Math.abs(dx*c+dy*s)-94,across=Math.abs(-dx*s+dy*c)-51;return along>0||across>0?Math.hypot(Math.max(0,along),Math.max(0,across)):Math.max(along,across)}
function orientedBodySeparation(a,b){
 const ac=Math.cos(a.angle||0),as=Math.sin(a.angle||0),bc=Math.cos(b.angle||0),bs=Math.sin(b.angle||0);let gap=-Infinity;
 for(const [x,y] of [[ac,as],[-as,ac],[bc,bs],[-bs,bc]]){const ra=Math.abs(x*ac+y*as)*a.halfLength+Math.abs(-x*as+y*ac)*a.halfWidth,rb=Math.abs(x*bc+y*bs)*b.halfLength+Math.abs(-x*bs+y*bc)*b.halfWidth;gap=Math.max(gap,Math.abs((b.x-a.x)*x+(b.y-a.y)*y)-ra-rb)}
 return gap
}
function vehicleMotionBlocked(x,y,car,fromX=car.x,fromY=car.y,fromAngle=car.angle){
 // Reject only provably distant next poses; exact contacts, escape and swept substeps remain authoritative.
 const next={x,y,angle:car.angle,halfLength:94,halfWidth:51},previous={x:fromX,y:fromY,angle:fromAngle,halfLength:94,halfWidth:51},circle=(item,r)=>Math.abs(item.x-x)<=extX+r+1e-6&&Math.abs(item.y-y)<=extY+r+1e-6&&groundContactBlocks(vehicleBodyDistance(item.x,item.y,next),vehicleBodyDistance(item.x,item.y,previous),r),body=(b,halfLength=b.halfLength,halfWidth=b.halfWidth)=>{const reach=145+halfLength+halfWidth+1e-6;if(Math.abs(b.x-x)>reach||Math.abs(b.y-y)>reach)return false;const obstacle=b.halfLength===halfLength&&b.halfWidth===halfWidth?b:{x:b.x,y:b.y,angle:b.angle,halfLength,halfWidth};return groundContactBlocks(orientedBodySeparation(next,obstacle),orientedBodySeparation(previous,obstacle),0)},rect=b=>x+extX+1e-6>=b.x&&x-extX-1e-6<=b.x+b.w&&y+extY+1e-6>=b.y&&y-extY-1e-6<=b.y+b.h&&body({x:b.x+b.w/2,y:b.y+b.h/2,halfLength:b.w/2,halfWidth:b.h/2,angle:0});
 const extX=Math.abs(Math.cos(car.angle||0))*94+Math.abs(Math.sin(car.angle||0))*51,extY=Math.abs(Math.sin(car.angle||0))*94+Math.abs(Math.cos(car.angle||0))*51;
 if(y<extY+9||y>WORLD.h-extY-9||((x<extX+9||x>WORLD.w-extX-9)||car.roadBound)&&!vehicleOnRoad(x,y,car.angle))return true;
 if(rect(goerlitzerPark)||rect({x:kiesingerMemorial.x-173,y:kiesingerMemorial.y-147,w:346,h:294})||circle(wirtschaftswunderSite,wirtschaftswunderSite.collisionRadius))return true;
 for(const {item,radius,prop,parcel} of groundCircleCandidates(x,y,145))if(parcel?rect(item):(!prop||!item.decorative&&(!item.stationFixture||item.active))&&(item.collisionRect?rect(item.collisionRect):circle(item,radius)))return true;
 for(const train of trains)for(const coach of train.cars)if(body(coach,TRAIN_CAR_HALF_LENGTH,TRAIN_CAR_HALF_WIDTH))return true;
 for(const other of [...trafficCars,...policeVehicles])if(other!==car&&other.vortexPhase!=="swallowed"&&body(other,94,51))return true;
 for(const officer of police)if(circle(officer,14))return true;
 for(const n of npcs)if(circle(n,13))return true;
 return circle(player,player.r)
}
function groundStaticMotionBlocked(x,y,r,fromX,fromY){
 const circle=(cx,cy,radius)=>Math.abs(x-cx)<=r+radius+1e-6&&Math.abs(y-cy)<=r+radius+1e-6&&groundContactBlocks(dist(x,y,cx,cy),dist(fromX,fromY,cx,cy),r+radius),rect=b=>x>=b.x-r&&x<=b.x+b.w+r&&y>=b.y-r&&y<=b.y+b.h+r&&groundContactBlocks(signedRectDistance(x,y,b),signedRectDistance(fromX,fromY,b),r);
 if(groundContactBlocks(x,fromX,r+9)||groundContactBlocks(y,fromY,r+9)||groundContactBlocks(WORLD.w-x,WORLD.w-fromX,r+9)||groundContactBlocks(WORLD.h-y,WORLD.h-fromY,r+9))return true;
 if(rect(goerlitzerPark)||circle(wirtschaftswunderSite.x,wirtschaftswunderSite.y,wirtschaftswunderSite.collisionRadius)||rect({x:kiesingerMemorial.x-173,y:kiesingerMemorial.y-147,w:346,h:294}))return true;
 for(const {item,radius,prop,parcel} of groundCircleCandidates(x,y,r))if(parcel?rect(item):(!prop||!item.decorative&&(!item.stationFixture||item.active))&&(item.collisionRect?rect(item.collisionRect):circle(item.x,item.y,radius)))return true;
 return false
}
function pedestrianRouteContains(n,x,y,r=13){if(n.gardenPaths?.length)return n.gardenPaths.some(b=>x>=b.x+r&&x<=b.x+b.w-r&&y>=b.y+r&&y<=b.y+b.h-r);const b=n.routeBounds;return !b||x>=b.x+r&&x<=b.x+b.w-r&&y>=b.y+r&&y<=b.y+b.h-r}
function responderBlocked(x,y,r,self,fromX=self?.x,fromY=self?.y){
 if(self&&(trafficCars.includes(self)||policeVehicles.includes(self)))return vehicleMotionBlocked(x,y,self,fromX,fromY);
 const origin=Number.isFinite(fromX)&&Number.isFinite(fromY),circle=(item,radius)=>Math.abs(x-item.x)<=r+radius+1e-6&&Math.abs(y-item.y)<=r+radius+1e-6&&(origin?groundContactBlocks(dist(x,y,item.x,item.y),dist(fromX,fromY,item.x,item.y),r+radius):dist(x,y,item.x,item.y)<r+radius);
 if(self?.routeBounds&&!pedestrianRouteContains(self,x,y,r))return true;
 if(origin?groundStaticMotionBlocked(x,y,r,fromX,fromY):staticBlocked(x,y,r))return true;
 if(origin&&Math.abs(stationElevation(x,y)-stationElevation(fromX,fromY))>.11)return true;
 for(const train of trains)for(const car of train.cars)if(Math.abs(x-car.x)<=TRAIN_CAR_HALF_LENGTH+TRAIN_CAR_HALF_WIDTH+r+1e-6&&Math.abs(y-car.y)<=TRAIN_CAR_HALF_LENGTH+TRAIN_CAR_HALF_WIDTH+r+1e-6&&(origin?groundContactBlocks(trainCarDistance(x,y,car),trainCarDistance(fromX,fromY,car),r):trainCarDistance(x,y,car)<r))return true;
 for(const car of [...trafficCars,...policeVehicles])if(car!==self&&car.vortexPhase!=="swallowed"&&Math.abs(x-car.x)<=145+r+1e-6&&Math.abs(y-car.y)<=145+r+1e-6&&(origin?groundContactBlocks(vehicleBodyDistance(x,y,car),vehicleBodyDistance(fromX,fromY,car),r):vehicleBodyDistance(x,y,car)<r))return true;
 for(const officer of police)if(officer!==self&&circle(officer,14))return true;
 for(const n of npcs)if(n!==self&&circle(n,13))return true;
 if(self!==player&&circle(player,player.r))return true;
 return false
}
function moveGroundResponder(entity,dx,dy,r){
 if(!dx&&!dy)return false;
 const beforeX=entity.x,beforeY=entity.y,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy))),stepX=dx/steps,stepY=dy/steps,segments=[];
 let x=beforeX,y=beforeY,avoid=entity.avoid||(entity.crowd?1:Math.random()<.5?-1:1);
 const attempt=(sx,sy)=>{if((!sx&&!sy)||responderBlocked(x+sx,y+sy,r,entity,x,y))return false;segments.push({fromX:x,fromY:y,x:x+sx,y:y+sy});x+=sx;y+=sy;return true};
 for(let i=0;i<steps;i++){
  const movedX=attempt(stepX,0),movedY=attempt(0,stepY),mainBlocked=Math.abs(stepX)>=Math.abs(stepY)?!!stepX&&!movedX:!!stepY&&!movedY;
  if((movedX||movedY)&&!mainBlocked)continue;
  const sideX=-stepY*.72*avoid,sideY=stepX*.72*avoid;
  if(attempt(sideX,sideY))continue;
  if(attempt(-sideX,-sideY)){avoid*=-1;continue}
  if(!attempt(-stepX*.55,-stepY*.55))break;
 }
 const distance=Math.hypot(x-beforeX,y-beforeY),last=segments.at(-1);
 if(last&&holdStreetMovement(entity,distance>.001?x-beforeX:last.x-last.fromX,distance>.001?y-beforeY:last.y-last.fromY))return null;
 entity.avoid=avoid;
 for(const segment of segments){entity.x=segment.x;entity.y=segment.y;notifyStreetAccepted(entity,segment.fromX,segment.fromY)}
 return distance>0
}
function blocked(x,y){return groundStaticMotionBlocked(x,y,player.r,player.x,player.y)||Math.abs(stationElevation(x,y)-stationElevation(player.x,player.y))>.11}
function blockingPedestrian(x,y){let nearest=null,best=player.r+13;for(const n of npcs){const d=dist(x,y,n.x,n.y);if(d<best&&groundContactBlocks(d,dist(player.x,player.y,n.x,n.y),player.r+13)){nearest=n;best=d}}return nearest}
function movePlayerGround(dx,dy){const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy))),sx=dx/steps,sy=dy/steps;let bumped=null;for(let i=0;i<steps;i++){if(sx){const nx=player.x+sx,hit=blockingPedestrian(nx,player.y);if(!blocked(nx,player.y)&&!hit&&!dynamicBlocker(nx,player.y,player.x,player.y)){const fromX=player.x;player.x=nx;notifyStreetAccepted(player,fromX,player.y)}else bumped=bumped||hit}if(sy){const ny=player.y+sy,hit=blockingPedestrian(player.x,ny);if(!blocked(player.x,ny)&&!hit&&!dynamicBlocker(player.x,ny,player.x,player.y)){const fromY=player.y;player.y=ny;notifyStreetAccepted(player,player.x,fromY)}else bumped=bumped||hit}}return bumped}
function pedestrianLane(n,placing=false){
 const b=n.routeBounds,direction=Math.sign(n.vx||n.vy);let side=n.wisdomId?-1:1;
 if(n.wisdomId&&npcs.some(other=>{if(other===n||other.wisdomId||other.special||other.arrested||!!other.vx!==!!n.vx||Math.sign(other.vx||other.vy)!==-direction)return false;const ahead=(n.vx?other.x-n.x:other.y-n.y)*direction;return ahead>=-28&&ahead<96&&pedestrianRouteContains(n,other.x,other.y)}))side=1;
 const center=n.vx?b.y+b.h/2:b.x+b.w/2,offset=(n.vx?1:-1)*side*direction*Math.min(16,(n.vx?b.h:b.w)/2-13);
 const current=n.vx?n.y:n.x,passing=center-offset,gap=28; // Two 13-unit bodies plus a small margin.
 let lane=center+offset;
 if(!placing&&!n.wisdomId&&Math.abs(lane-passing)>=gap){
  // Only the overtaker gives way. Ease out before contact and stay out until
  // the trailing body clears. Oncoming traffic has priority in its own lane.
  const lookAhead=52;
  let pressure=0;
  for(const other of pedestrianLane.peers?.get(n)||npcs){
   if(other===n||other.arrested||other.special||other.lawPending)continue;
   const ahead=(n.vx?other.x-n.x:other.y-n.y)*direction;
   if(ahead < -lookAhead||ahead>lookAhead+gap)continue;
   const speed=(n.vx?other.vx:other.vy)*direction,cross=n.vx?other.y:other.x;
   if(speed<0||Math.abs(cross-passing)<gap){pressure=0;break}
   if(Math.abs(cross-lane)<gap&&(other.pause>0||speed<Math.abs(n.vx||n.vy))){
    // Ease back in without requesting a planted turn. A walker behind
    // can delay the merge, but cannot pull us back into the passing lane.
    const limit=ahead<0?Math.min(1,(current-lane)/(passing-lane)):1;
    pressure=Math.max(pressure,Math.min(limit,(lookAhead-Math.abs(ahead))/20));
   }
  }
  lane+=(passing-lane)*pressure;
 }
 // A clear lane endpoint can still require crossing an obstructed path.
 // Keep the parallel line until the native body/ground checks permit the
 // whole lateral change; forward movement keeps its normal resolver.
 const steps=Math.ceil(Math.abs(lane-current));
 if(placing)return groundStaticMotionBlocked(n.vx?n.x:lane,n.vx?lane:n.y,13,n.x,n.y)?current:lane;
 let x=n.x,y=n.y;
 for(let i=1;i<=steps;i++){
  const across=current+(lane-current)*i/steps,nx=n.vx?n.x:across,ny=n.vx?across:n.y;
  if(responderBlocked(nx,ny,13,n,x,y))return current;
  x=nx;y=ny;
 }
 return lane
}
function createPedestrianMover({move,blocked,contactBlocks,circles}){
 const maneuvers=new WeakMap();
 const routeKey=n=>n.routeBounds&&[n.routeBounds.x,n.routeBounds.y,n.routeBounds.w,n.routeBounds.h].join(':');
 const direction=n=>n.vx&&!n.vy?[Math.sign(n.vx),0]:n.vy&&!n.vx?[0,Math.sign(n.vy)]:null;
 const clear=(n,r,from,to)=>{
  const count=Math.max(1,Math.ceil(Math.hypot(to[0]-from[0],to[1]-from[1])));let x=from[0],y=from[1];
  for(let i=1;i<=count;i++){
   const nx=from[0]+(to[0]-from[0])*i/count,ny=from[1]+(to[1]-from[1])*i/count;
   if(blocked(nx,ny,r,n,x,y))return false;x=nx;y=ny;
  }
  return true;
 };
 function plan(n,dx,dy,r,forward,bodies){
  if(!blocked(n.x+dx,n.y+dy,r,n,n.x,n.y))return null;
  const body=bodies.find(b=>b.actor!==n&&Number.isFinite(b.radius)&&b.radius>0&&
   (b.actor.x-n.x)*forward[0]+(b.actor.y-n.y)*forward[1]>0&&
   contactBlocks(Math.hypot(n.x+dx-b.actor.x,n.y+dy-b.actor.y),Math.hypot(n.x-b.actor.x,n.y-b.actor.y),r+b.radius));
  if(!body){
   // A static corner has no circular actor owner. Find a short, fully checked
   // perpendicular exit and keep its direction through planted turns, just as
   // for a body bypass. The native checks include route, ground and clearance.
   const root=[n.x,n.y],ahead=2*r+Math.abs(dx*forward[0]+dy*forward[1]);
   const b=n.routeBounds,span=forward[0]?b.h:b.w;
   for(const sign of [n.avoid||1,-(n.avoid||1)]){
    const side=[-forward[1]*sign,forward[0]*sign];
    for(let lateral=r/2;lateral<=span-2*r;lateral+=r/2){
     const corner=[n.x+side[0]*lateral,n.y+side[1]*lateral];
     const exit=[corner[0]+forward[0]*ahead,corner[1]+forward[1]*ahead];
     if(!clear(n,r,root,corner)||!clear(n,r,corner,exit))continue;
     return {forward,side,corner,exit,stage:'side',body:null,
      route:routeKey(n),vx:n.vx,vy:n.vy,lastX:n.x,lastY:n.y};
    }
   }
   // An obstructed route without a checked bypass uses ordinary blocked
   // recovery, like a sealed body encounter. Reactive sidesteps here can
   // request opposing planted turns forever without clearing the obstacle.
   return false;
  }
  const clearance=r+body.radius,root=[n.x,n.y],preferred=n.avoid||1;
  for(const sign of [preferred,-preferred]){
   const side=[-forward[1]*sign,forward[0]*sign];
   const lateral=(body.actor.x-n.x)*side[0]+(body.actor.y-n.y)*side[1]+clearance;
   if(!(lateral>0))continue;
   const corner=[n.x+side[0]*lateral,n.y+side[1]*lateral];
   const ahead=(body.actor.x-corner[0])*forward[0]+(body.actor.y-corner[1])*forward[1]+clearance;
   if(!(ahead>0))continue;
   const exit=[corner[0]+forward[0]*ahead,corner[1]+forward[1]*ahead];
   if(!clear(n,r,root,corner)||!clear(n,r,corner,exit))continue;
   return {forward,side,corner,exit,stage:'side',body:body.actor,radius:body.radius,
    bodyX:body.actor.x,bodyY:body.actor.y,route:routeKey(n),vx:n.vx,vy:n.vy,lastX:n.x,lastY:n.y};
  }
  return false;
 }
 const movePedestrian=function(n,dx,dy,r,forward=direction(n)){
  if(!forward||!n.routeBounds||n.gardenPaths?.length){maneuvers.delete(n);return move(n,dx,dy,r)}
  const old=maneuvers.get(n);
  if(!old&&!blocked(n.x+dx,n.y+dy,r,n,n.x,n.y))return move(n,dx,dy,r);
  const bodies=circles();
  let active=old;
  if(active&&(active.forward[0]!==forward[0]||active.forward[1]!==forward[1]||active.lastX!==n.x||active.lastY!==n.y||active.vx!==n.vx||active.vy!==n.vy||
   active.route!==routeKey(n)||active.body&&(active.bodyX!==active.body.x||active.bodyY!==active.body.y||
   !bodies.some(b=>b.actor===active.body&&b.radius===active.radius)))){maneuvers.delete(n);active=null}
  if(!active){active=plan(n,dx,dy,r,forward,bodies);if(active===false)return move(n,0,0,r);if(active)maneuvers.set(n,active)}
  if(!active)return move(n,dx,dy,r);
  let target=active.stage==='side'?active.corner:active.exit,axis=active.stage==='side'?active.side:active.forward;
  let remaining=(target[0]-n.x)*axis[0]+(target[1]-n.y)*axis[1];
  if(remaining<=0){
   if(active.stage==='pass'){maneuvers.delete(n);return move(n,dx,dy,r)}
   active.stage='pass';target=active.exit;axis=active.forward;
   remaining=(target[0]-n.x)*axis[0]+(target[1]-n.y)*axis[1];
  }
  const distance=Math.min(remaining,Math.abs(dx*forward[0]+dy*forward[1])*(active.stage==='side'?.72:1));
  if(!(distance>0)){maneuvers.delete(n);return move(n,dx,dy,r)}
  const sx=axis[0]*distance,sy=axis[1]*distance;
  if(!clear(n,r,[n.x,n.y],[n.x+sx,n.y+sy])){maneuvers.delete(n);return move(n,dx,dy,r)}
  active.progressAxis=axis;
  const fromX=n.x,fromY=n.y,result=move(n,sx,sy,r);
  if(result!==null&&((n.x-fromX)*axis[1]-(n.y-fromY)*axis[0]!==0||
    (n.x-fromX)*axis[0]+(n.y-fromY)*axis[1]<0))maneuvers.delete(n);
  active.lastX=n.x;active.lastY=n.y;
  return result;
 };
 movePedestrian.progress=(n,fromX,fromY)=>{
  const active=maneuvers.get(n),axis=active?.progressAxis;
  return axis?Math.max(0,(n.x-fromX)*axis[0]+(n.y-fromY)*axis[1]):null;
 };
 movePedestrian.invalidate=n=>maneuvers.delete(n);
 return movePedestrian;
}

const movePedestrian=createPedestrianMover({move:moveGroundResponder,blocked:responderBlocked,contactBlocks:groundContactBlocks,
 circles:()=>[{actor:player,radius:player.r},...npcs.map(actor=>({actor,radius:13})),...police.map(actor=>({actor,radius:14}))]});
function pedestrianRouteStalled(n,beforeX,beforeY,dt,maneuverProgress=null){
 const geometric=Number.isFinite(maneuverProgress),direction=Math.sign(n.vx||n.vy),window=n.progressWindow;
 if(!window||window.direction!==direction||!!window.maneuver!==geometric)n.progressWindow={x:beforeX,y:beforeY,elapsed:0,direction,...(geometric?{maneuver:true,travel:0}:{})};
 const sample=n.progressWindow;sample.elapsed+=dt;if(geometric)sample.travel+=Math.max(0,maneuverProgress);if(sample.elapsed<.7)return false;
 const progress=geometric?sample.travel:((n.vx?n.x-sample.x:n.y-sample.y)*direction),stalled=progress<Math.abs(n.vx||n.vy)*sample.elapsed*.15;
 n.progressWindow={x:n.x,y:n.y,elapsed:0,direction,...(geometric?{maneuver:true,travel:0}:{})};return stalled
}
function streetWisdomCanMove(n){
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
  const length=Math.hypot(dx,dy);let x=n.x,y=n.y,clear=true;
  for(let step=0;step<3;step++){const nextX=x+dx/length,nextY=y+dy/length;if(responderBlocked(nextX,nextY,13,n,x,y)){clear=false;break}x=nextX;y=nextY}
  if(clear)return true;
 }
 return false;
}
function initializePedestrianRoutes(){
 // Each fixed sidewalk/platform has only a handful of walkers. Group once,
 // then read live positions without another city-wide scan per walker.
 const groups=new Map();pedestrianLane.peers=new WeakMap();
 const horizontal=horizontalRoads.flatMap(road=>sidewalkSegments.flatMap(segment=>[{x:segment.min,y:road.y-SIDEWALK_WIDTH,w:segment.max-segment.min,h:SIDEWALK_WIDTH},{x:segment.min,y:road.y+road.h,w:segment.max-segment.min,h:SIDEWALK_WIDTH}])),vertical=verticalRoads.flatMap(road=>verticalSidewalkSegments.flatMap(segment=>[{x:road.x-SIDEWALK_WIDTH,y:segment.min,w:SIDEWALK_WIDTH,h:segment.max-segment.min},{x:road.x+road.w,y:segment.min,w:SIDEWALK_WIDTH,h:segment.max-segment.min}]));
 for(const n of npcs){
  movePedestrian.invalidate(n);
  if(n.jwdRole){n.routeBounds=jwdLane;n.gardenPaths=jwdGardens.paths;const station=jwdGardens.stations[n.id];if(station)Object.assign(n,{x:station.x,y:station.y,jwdActivity:station.activity,jwdWorking:true,activityPhase:0});continue}
  if(n.special||n.surveyRole)continue;
  const choices=(n.vx?horizontal:vertical).concat(stations.filter(s=>(s.w>s.h)===!!n.vx));let best=null,bestDistance=Infinity;
  for(const b of choices){const x=clamp(n.x,b.x+13,b.x+b.w-13),y=clamp(n.y,b.y+13,b.y+b.h-13),distance=dist(n.x,n.y,x,y);if(distance<bestDistance){best=b;bestDistance=distance}}
  if(!best){n.unplaced=true;continue}
  n.routeBounds={x:best.x,y:best.y,w:best.w,h:best.h};n.min=(n.vx?best.x:best.y)+13;n.max=(n.vx?best.x+best.w:best.y+best.h)-13;n.avoid=1;
  const along=clamp(n.vx?n.x:n.y,n.min,n.max),lane=pedestrianLane(n,true);let placed=false;
  for(let offset=0;offset<=n.max-n.min&&!placed;offset+=16)for(const sign of offset?[1,-1]:[1])for(const cross of [lane,n.vx?best.y+best.h/2:best.x+best.w/2,n.vx?best.y+best.h/2-16:best.x+best.w/2+16]){
   const position=along+offset*sign,x=n.vx?position:cross,y=n.vx?cross:position;if(position<n.min||position>n.max||!pedestrianRouteContains(n,x,y)||responderBlocked(x,y,13,n,x,y))continue;
   n.x=x;n.y=y;notifyStreetDiscontinuity(n,"route-recovery");placed=true;break
  }
  n.unplaced=!placed;
  if(placed){
   if(!groups.has(best))groups.set(best,[]);
   const peers=groups.get(best);peers.push(n);pedestrianLane.peers.set(n,peers);
  }
 }
 for(let i=npcs.length-1;i>=0;i--)if(npcs[i].unplaced)npcs.splice(i,1);
}
initializePedestrianRoutes();
function toast(msg){const e=document.getElementById("toast");e.textContent=msg;e.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove("show"),2300)}
function renderWurstBadges(){
 const list=document.getElementById("wurst-badges");if(renderWurstBadges.count===state.wurstBadges.size&&list.childElementCount)return;renderWurstBadges.count=state.wurstBadges.size;list.innerHTML="";
 for(const id of WURST_IDS){const def=WURST_TYPES[id],collected=state.wurstBadges.has(id),badge=document.createElement("span"),image=document.createElement("img");badge.className="wurst-badge"+(collected?" collected":"");badge.title=def.label;badge.setAttribute("role","listitem");badge.setAttribute("aria-label",def.label+": "+(collected?"collected":"not collected"));image.src=def.image;image.alt="";image.draggable=false;badge.appendChild(image);list.appendChild(badge)}
 document.getElementById("wurst-count").textContent=state.wurstBadges.size+"/"+WURST_IDS.length
}
function announceWurst(def){const box=document.getElementById("wurst-alert"),image=document.getElementById("wurst-alert-image");image.src=def.image;image.alt=def.label;document.getElementById("wurst-alert-title").textContent=def.label;document.getElementById("wurst-alert-history").textContent=def.history;document.getElementById("wurst-alert-credit").textContent="PHOTO: "+def.photo;box.hidden=false;box.classList.remove("show");void box.offsetWidth;box.classList.add("show");clearTimeout(announceWurst.t);announceWurst.t=setTimeout(()=>{box.hidden=true;box.classList.remove("show")},6200)}
const AUDIO_CLASS=Object.freeze({TEXT:"audio-text",BACKGROUND:"background-music",EFFECT:"sound-effect"}),STIMULUS_PRIORITY=Object.freeze({AMBIENT:1,REACTIVE:2,NEARBY:3,FEATURED:4,CRITICAL:5}),AUDIO_MIX=Object.freeze({FOREGROUND:1,BACKGROUND:.22,ATTACK_SECONDS:.12,RELEASE_SECONDS:.4,REQUIRED_GAP_MS:250,AMBIENT_GAP_MS:2500,AMBIENT_TTL_MS:4000,FEATURED_GAP_MS:3500,TRAIN_GAP_MS:6500,MAX_TRANSIENT_QUEUE:4});
const stimulusQueue=[],stimulusLastServed=new Map(),stimulusBags=new Map(),recordingPromises=new Map();
const audioTextLibrary=speechCatalog,subtitleEnglish=new Map([...englishText,...Object.entries(audioTextLibrary.lines||{})]);
function addSubtitlePool(source,english){if(!source||!english)return;source.forEach((item,index)=>{const text=typeof item==="string"?item:item?.text;if(text&&english[index])subtitleEnglish.set(text,english[index])})}
for(const copy of Object.values(jwdCopy))addSubtitlePool(copy.de,copy.en);
for(const source of [policeBarks.berlin,policeBarks.germany])addSubtitlePool(source,audioTextLibrary.pools.police);
for(const source of [jaywalkerBarks.berlin,jaywalkerBarks.germany])addSubtitlePool(source,audioTextLibrary.pools.jaywalker);
for(const voiceId of Object.keys(crowdCharacterBarks))for(const region of ["berlin","germany"])addSubtitlePool(crowdCharacterBarks[voiceId][region],audioTextLibrary.pools.crowdPersonalized[voiceId][region]);
for(const source of [pedestrianBarks.berlin.sidewalk,pedestrianBarks.germany.sidewalk])addSubtitlePool(source.slice(0,6),audioTextLibrary.pools.sidewalk);
for(const source of [pedestrianBarks.berlin.grass,pedestrianBarks.germany.grass])addSubtitlePool(source,audioTextLibrary.pools.grass);
for(const source of [pedestrianBarks.berlin.road,pedestrianBarks.germany.road])addSubtitlePool(source,audioTextLibrary.pools.road);
for(const archetype of crowdArchetypes)for(const region of ["berlin","germany"])addSubtitlePool(archetype.barks[region],audioTextLibrary.pools[archetype.id==="towel-man"?"towelMan":"towelWoman"]);
for(const source of [npcDenglisch,npcLines])addSubtitlePool(source,audioTextLibrary.pools.npc);
if(typeof innerMonologues!=="undefined")for(const region of ["berlin","germany"])for(const [context,source] of Object.entries(innerMonologues[region]))addSubtitlePool(source,audioTextLibrary.pools.innerMonologues?.[context]);
for(const source of [quizApproaches.berlin,quizApproaches.germany])addSubtitlePool(source,audioTextLibrary.pools.quizApproaches);
addSubtitlePool(railLawQuotes,audioTextLibrary.pools.railLaw);addSubtitlePool(lawPowerLines,audioTextLibrary.pools.lawPower);
for(const entry of Object.values(audioTextLibrary.recordings||{}))if(entry.source&&entry.english)subtitleEnglish.set(entry.source,entry.english);
let activeAudioText=null,activeStimulus=null,textOnlyBark=null,stimulusTimer=null,stimulusGeneration=0,stimulusSequence=0,nextAmbientAt=0,recordedSpeechSource=null,recordedSpeechGain=null,foregroundBus=null,masterBus=null,subtitleFrame=0;
function dynamicEnglishSubtitle(text){let match=text?.match(/^Für (.+) brauchen Sie Formular (.+)\. Very important\.$/);if(match)return `For ${englishText.get(match[1])||match[1]}, you need form ${match[2]}. Very important.`;match=text?.match(/^Für (.+) benötigen Sie Formular (.+)\.$/);if(match)return `For ${englishText.get(match[1])||match[1]}, you need form ${match[2]}.`;return ""}
function englishSubtitle(item){const recording=item.recording&&audioTextLibrary.recordings?.[item.recording];return item.subtitle||recording?.english||subtitleEnglish.get(item.text)||dynamicEnglishSubtitle(item.text)||window.CampaignCaptions?.english(item.text)||item.text||""}
function clearSubtitle(){cancelAnimationFrame(subtitleFrame);subtitleFrame=0;const box=document.getElementById("english-subtitle");box.hidden=true;box.textContent="";document.getElementById("app").classList.remove("subtitles-visible")}
function setSubtitle(text){const box=document.getElementById("english-subtitle");if(box.textContent!==text)box.textContent=text;if(box.hidden===!!text)box.hidden=!text;document.getElementById("app").classList.toggle("subtitles-visible",!!text)}
function startSubtitle(item,elapsed=0){
 if(!item||activeStimulus!==item&&textOnlyBark!==item)return;
 clearSubtitle();if(item.hideCaption)return;
 if(item.family==="quiz"&&item.subtitleMode==="synthetic"&&!item.quizTrack)return;
 const part=item.quizPart||item;
 // Silence has no audio clock. Keep long, locked lines readable for the
 // whole lecture, including pauses, instead of expiring on a wall timer.
 const dialogue=state.dialogue&&state.dialogueData;
 if(item.subtitleMode==="silent"&&dialogue?.locked&&item.cueToken===state.dialogueVoiceToken){
  item.subtitleDuration=dialogueReadingSeconds(dialogue);
  item.subtitleElapsed=()=>dialogue.lineAge;
  item.untilDialogueEnds=true;
 }
 const recording=audioTextLibrary.recordings?.[item.recording],originalCues=item.subtitleMode==="recorded"||item.family==="train"?(state.subtitlesOn?(item.cues||recording?.cues):(item.sourceCues||recording?.sourceCues)):null,full=state.subtitlesOn?(originalCues?.[0]?.[2]||englishSubtitle(part)):(part.text||recording?.source||""),layout=window.GermanySubtitleLayout,speaker=item.captionSpeaker||"";
 document.getElementById("english-subtitle").lang=state.subtitlesOn?"en":"de";
 setSubtitle(full); // The visible box supplies Pretext with its real width and two-line height.
 if(originalCues?.length||item.subtitleDuration){
  const source=originalCues?.length?originalCues:[[0,item.subtitleDuration,full]],cues=layout?.timedCaptions(source,speaker)||source;
  const update=()=>{if(activeStimulus!==item&&textOnlyBark!==item)return;const time=item.subtitleElapsed?.()??elapsed;setSubtitle(layout?.captionAt(cues,time)||cues.find(cue=>cue[0]<=time&&time<cue[1])?.[2]||"\u00a0");if(cues.length&&time<cues.at(-1)[1])subtitleFrame=requestAnimationFrame(update)};
  update();return;
 }
 item.subtitleParts=layout?.paginate(full,speaker)||[speaker?speaker+" · "+full:full];
 setSubtitle(layout?.captionAtProgress(item.subtitleParts,item.subtitleProgress||0)||item.subtitleParts[0]||"");
}
function ensureAudio(){
 // Embedded browsers can offer WebGL without Web Audio. Let the existing
 // caption and wall-clock paths run when no audio device can be opened.
 if(!audio){
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context)return null;
  try{audio=new Context()}catch{return null}
 }
 if(!audio.jwdLecturePaused)audio.resume()?.catch?.(()=>{});
 return audio
}
function masterOutput(){const a=ensureAudio();if(!masterBus){const limiter=a.createDynamicsCompressor();limiter.threshold.value=-3;limiter.knee.value=0;limiter.ratio.value=20;limiter.attack.value=.003;limiter.release.value=.18;masterBus=a.createGain();masterBus.gain.value=.82;masterBus.connect(limiter).connect(a.destination)}return masterBus}
function foregroundOutput(){const a=ensureAudio();if(!foregroundBus){foregroundBus=a.createGain();foregroundBus.audioClass=AUDIO_CLASS.TEXT;foregroundBus.gain.value=AUDIO_MIX.FOREGROUND;foregroundBus.connect(masterOutput())}return foregroundBus}
function soundEffectOutput(){const a=ensureAudio();if(!soundEffectBus){soundEffectBus=a.createGain();soundEffectBus.audioClass=AUDIO_CLASS.EFFECT;soundEffectBus.gain.value=SOUND_EFFECT_LEVEL*(musicDucked||audioTextActive()?AUDIO_MIX.BACKGROUND:1);soundEffectBus.connect(masterOutput())}return soundEffectBus}
function audioTextActive(){return !!activeAudioText}
function setAudioText(owner=null,priority=STIMULUS_PRIORITY.CRITICAL){activeAudioText=owner?{className:AUDIO_CLASS.TEXT,owner,priority}:null;applyAudioDucking()}
function uiTone(freq=440,dur=.08,type="square",gain=.04){const a=ensureAudio();if(!a)return;const o=a.createOscillator(),g=a.createGain(),t=a.currentTime;o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(soundEffectOutput());o.start(t);o.stop(t+dur+.02)}
const FAX_FEED_AUDIO="./assets/fax-machine-paper-feed.mp3";let faxFeedSource=null;
const POLICE_CHASE_SIREN_AUDIO="./assets/audio/police/martinshorn-essen-loop.mp3",POLICE_PASSBY_AUDIO="./assets/audio/police/german-police-passby.mp3";
let policeChaseSource=null,policeChaseGain=null,policeChaseLoading=false,policePassbyNextAt=0,policeSirenFallbackAt=0,policeChaseRetryAt=0;
function policeSirenCars(){if(state.neighborLevel)return [];return policeVehicles.filter(car=>car.lawPickup||state.wanted>=2&&!car.retiring)}
function startPoliceChaseLoop(){if(document.hidden||policeChaseSource||policeChaseLoading||!audio||performance.now()<policeChaseRetryAt)return;policeChaseLoading=true;prepareRecording(POLICE_CHASE_SIREN_AUDIO).then(buffer=>{if(document.hidden||!state.started||state.modal||state.gameOver||!policeSirenCars().length)return;const a=ensureAudio(),source=a.createBufferSource(),gain=a.createGain();source.buffer=buffer;source.loop=true;gain.gain.value=.0001;source.connect(gain).connect(soundEffectOutput());policeChaseSource=source;policeChaseGain=gain;source.onended=()=>{if(policeChaseSource===source){policeChaseSource=null;policeChaseGain=null}};source.start()}).catch(()=>{policeChaseRetryAt=performance.now()+5000}).finally(()=>policeChaseLoading=false)}
function stopPoliceChaseLoop(){if(!policeChaseSource)return;const a=ensureAudio(),source=policeChaseSource,gain=policeChaseGain;policeChaseSource=null;policeChaseGain=null;if(gain){gain.gain.cancelScheduledValues(a.currentTime);gain.gain.setTargetAtTime(.0001,a.currentTime,.08)}try{source.stop(a.currentTime+.35)}catch{}}
function updatePoliceChaseAudio(){const active=state.started&&!state.modal&&!state.gameOver&&policeSirenCars().length;if(!active){stopPoliceChaseLoop();return}startPoliceChaseLoop();if(!policeChaseGain){if(audio&&!document.hidden&&performance.now()>=policeSirenFallbackAt){policeSirenFallbackAt=performance.now()+1300;playSiren()}return}const nearest=Math.min(...policeSirenCars().map(car=>dist(player.x,player.y,car.x,car.y))),proximity=1-clamp((nearest-70)/650,0,1),target=clamp(.1+proximity*.4+Math.max(0,state.wanted-2)*.03,.1,.58);policeChaseGain.gain.value+=(target-policeChaseGain.gain.value)*.09;if(policeChaseSource)policeChaseSource.playbackRate.value=1+Math.max(0,state.wanted-2)*.012}
function playPolicePassby(car){const now=performance.now();if(state.wanted<2||now<policePassbyNextAt)return;policePassbyNextAt=now+5200;const eligible=()=>!document.hidden&&state.started&&!state.modal&&!state.gameOver&&state.wanted>=2&&policeVehicles.includes(car)&&dist(player.x,player.y,car.x,car.y)<260;prepareRecording(POLICE_PASSBY_AUDIO).then(buffer=>{if(!eligible())return;const a=ensureAudio(),source=a.createBufferSource(),gain=a.createGain(),panner=a.createStereoPanner?.(),currentDistance=dist(player.x,player.y,car.x,car.y);source.buffer=buffer;source.playbackRate.value=1+Math.min(.05,(state.wanted-2)*.016);gain.gain.value=clamp(.3+(210-currentDistance)*.0015,.28,.62);source.connect(gain);if(panner){panner.pan.value=clamp((car.x-player.x)/360,-.72,.72);gain.connect(panner).connect(soundEffectOutput())}else gain.connect(soundEffectOutput());source.start()}).catch(()=>{if(eligible())playSiren()})}
function playSynthFaxFeed(){
 const a=ensureAudio();if(!a)return;const t=a.currentTime,wall=performance.now(),out=a.createGain(),sources=[];
 out.gain.setValueAtTime(.0001,t);out.gain.linearRampToValueAtTime(.22,t+.025);out.gain.setValueAtTime(.22,t+.88);out.gain.exponentialRampToValueAtTime(.0001,t+1.08);out.connect(soundEffectOutput());
 const motor=a.createOscillator(),motorGain=a.createGain();motor.type="sawtooth";motor.frequency.setValueAtTime(82,t);motor.frequency.linearRampToValueAtTime(57,t+1.02);motorGain.gain.setValueAtTime(.05,t);motorGain.gain.exponentialRampToValueAtTime(.0001,t+1.05);motor.connect(motorGain).connect(out);motor.start(t);motor.stop(t+1.08);sources.push(motor);
 for(let i=0;i<9;i++){const when=t+.06+i*.105,o=a.createOscillator(),g=a.createGain();o.type=i%3?"square":"sine";o.frequency.setValueAtTime(1180+(i%4)*170,when);o.frequency.linearRampToValueAtTime(820+(i%3)*120,when+.055);g.gain.setValueAtTime(.055,when);g.gain.exponentialRampToValueAtTime(.0001,when+.07);o.connect(g).connect(out);o.start(when);o.stop(when+.075);sources.push(o)}
 const buffer=a.createBuffer(1,Math.floor(a.sampleRate*1.06),a.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(i%173<9?1:.24);
 const paper=a.createBufferSource(),filter=a.createBiquadFilter(),paperGain=a.createGain();paper.buffer=buffer;filter.type="bandpass";filter.frequency.value=720;filter.Q.value=.75;paperGain.gain.setValueAtTime(.055,t);paperGain.gain.exponentialRampToValueAtTime(.0001,t+1.06);paper.connect(filter).connect(paperGain).connect(out);paper.start(t);paper.stop(t+1.07);sources.push(paper);
 // The HUD samples this same clock; suspended audio uses a readable visual fallback.
 return {duration:1.08,elapsed:()=>a.state==="running"?a.currentTime-t:(performance.now()-wall)/1000,cancel:()=>{for(const source of sources)try{source.stop()}catch{}out.disconnect()}};
}
function playFaxFeed(isCurrent=()=>true){
 // The last form can still be feeding when the welcome sheet takes over.
 faxFeedSource?.cancel();
 let source,fallback;
 const feed={cancel(){
  if(faxFeedSource!==feed)return;
  faxFeedSource=null;
  source?.stop();fallback?.cancel();
 }};
 faxFeedSource=feed;
 const current=()=>faxFeedSource===feed&&!document.hidden&&isCurrent();
 prepareRecording(FAX_FEED_AUDIO).then(buffer=>{
  if(!current())return;
  const a=ensureAudio(),gain=a.createGain();
  source=a.createBufferSource();source.buffer=buffer;
  source.connect(gain).connect(soundEffectOutput());
  source.onended=()=>{if(faxFeedSource===feed)faxFeedSource=null};
  source.start();
 }).catch(()=>{if(current())fallback=playSynthFaxFeed()});
 return feed;
}
// A little rising squeal collapses into a wet, low chirp on the effects bus.
function playGrassCry(){
 const a=ensureAudio();if(!a)return;const t=a.currentTime,o=a.createOscillator(),g=a.createGain();
 o.type="triangle";
 o.frequency.setValueAtTime(810+turf.killed%211,t);
 o.frequency.exponentialRampToValueAtTime(1460,t+.035);
 o.frequency.exponentialRampToValueAtTime(94,t+.19);
 o.frequency.exponentialRampToValueAtTime(43,t+.25);
 g.gain.setValueAtTime(0,t);
 g.gain.linearRampToValueAtTime(.043,t+.009);
 g.gain.linearRampToValueAtTime(.017,t+.15);
 g.gain.linearRampToValueAtTime(.052,t+.19);
 g.gain.exponentialRampToValueAtTime(.0001,t+.26);
 o.connect(g).connect(soundEffectOutput());o.start(t);o.stop(t+.27);
}
function playSiren(){const a=ensureAudio();if(!a)return;const t=a.currentTime;for(let i=0;i<6;i++){const o=a.createOscillator(),g=a.createGain(),st=t+i*.18;o.type="sawtooth";o.frequency.setValueAtTime(i%2?920:620,st);o.frequency.linearRampToValueAtTime(i%2?620:920,st+.17);g.gain.setValueAtTime(.0001,st);g.gain.linearRampToValueAtTime(.065,st+.015);g.gain.exponentialRampToValueAtTime(.0001,st+.18);o.connect(g).connect(soundEffectOutput());o.start(st);o.stop(st+.19)}}
function playTrafficHorn(car,aggressive=false){const now=performance.now();if(now<(playTrafficHorn.nextAt||0))return;playTrafficHorn.nextAt=now+260;const a=ensureAudio();if(!a)return;const out=a.createGain(),panner=a.createStereoPanner?.(),t=a.currentTime;out.gain.value=clamp(.05+(360-dist(player.x,player.y,car.x,car.y))*.00008,.04,.075);if(panner){panner.pan.value=clamp((car.x-player.x)/420,-.75,.75);out.connect(panner).connect(masterOutput())}else out.connect(masterOutput());for(const offset of aggressive?[0,.16,.34]:[0,.19])for(const frequency of [178,224]){const o=a.createOscillator(),g=a.createGain(),start=t+offset,length=aggressive&&offset>.3?.34:.16;o.type="square";o.frequency.value=frequency+(car.kind==="trabant"?-12:8);g.gain.setValueAtTime(.0001,start);g.gain.linearRampToValueAtTime(.42,start+.012);g.gain.setValueAtTime(.42,start+length-.055);g.gain.exponentialRampToValueAtTime(.0001,start+length);o.connect(g).connect(out);o.start(start);o.stop(start+length+.01)}car.honkFlash=aggressive?.9:.72}
function nextVariant(pool,values){let state=stimulusBags.get(pool);if(!state||state.values!==values||!state.bag.length){const bag=values.slice();for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}if(state?.last!==undefined&&bag.length>1&&bag.at(-1)===state.last)[bag[0],bag[bag.length-1]]=[bag[bag.length-1],bag[0]];state={values,bag,last:state?.last};stimulusBags.set(pool,state)}state.last=state.bag.pop();return state.last}
function rememberVariant(pool,values,value){let state=stimulusBags.get(pool);if(!state||state.values!==values)state={values,bag:values.slice(),last:undefined};state.bag=state.bag.filter(item=>item!==value);state.last=value;stimulusBags.set(pool,state)}
function setNeighborLevelActive(active){
 if(active&&state.campaign&&(state.day===1||state.wanted))return;
 if(!active&&state.neighborLevel&&(jwd.met.size<3||jwd.tour))return;
 if(state.neighborLevel===active)return;
 state.neighborLevel=active;
 state.runTimer=state.roadTimer=state.grassTimer=state.evasionTimer=0;
 state.runWarned=state.roadWarned=state.grassWarned=false;
 if(active){
  state.wanted=state.wantedCooldown=state.policeContactCooldown=0;
  state.offence="AKTENLAGE: UNAUFFÄLLIG";
  clearPoliceActors();
  for(const car of policeVehicles){
   if(car.lawPickup){
    const pickup=car.lawPickup,n=pickup.target;
    if(npcs.includes(n)&&n.arrested){n.lawRelease={path:pickup.returnPath.slice().reverse(),routeBounds:pickup.routeBounds,vx:pickup.vx,vy:pickup.vy};n.pickupRoute=null}
    n.lawPending=!!n.lawRelease;n.arrested=false;car.lawPickup=null;
   }
   retirePoliceVehicle(car);
  }
  syncPoliceResponse();stopPoliceChaseLoop();
  clearTimeout(violationAlert.t);document.getElementById("violation-alert").hidden=true;
  document.getElementById("law-unlock-prompt").hidden=true;
  clearTimeout(toast.t);document.getElementById("toast").classList.remove("show");document.getElementById("app").classList.remove("enforcement");
 }
 musicPlaybackSerial++;clearTimeout(musicTimer);stopIntroMusic();sungMusicAudio.pause();sungMusicActive=false;wurstTransitioning=false;
 releaseMusicBus();
 if(musicOn)startMusic();updateHud();
}
function neighborActivityActive(){return state.neighborLevel||!!jwd.tour||state.dialogue&&!!state.characterSpeaker?.jwdRole||(!state.campaign||state.day>1)&&jwd.allocated&&state.mission>0&&jwd.met.size<3&&player.x>=jwdLane.x-120&&player.x<=jwdLane.x+jwdLane.w+120&&player.y>=jwdLane.y-120&&player.y<=jwdLane.y+jwdLane.h+120}
function citySpeechAllowed(family){return family==="dialogue"||!neighborActivityActive()}
function speechActorCurrent(item){
 const actor=item.actor,binding=speechCatalog.streetVoice?speechCatalog.streetVoice(item.actorVoiceId,item.clip,item.text):speechCatalog.productionVoices?.[item.actorVoiceId],policeActor=item.family==="police"&&police.includes(actor)&&!("id" in actor)&&!actor.pickupCar&&actor.voiceId==="polizei-heinrich-wachtmeister"&&item.actorId===null,npcActor=npcs.includes(actor)&&typeof actor.id==="string"&&actor.id===item.actorId;
 return !!actor&&(policeActor||npcActor)&&actor.voiceId===item.actorVoiceId&&(item.candidateVoiceId||item.clip?.voiceId||item.voiceKey)===item.actorVoiceId&&binding?.profileId===item.actorProfileId&&binding?.referenceSha256===item.actorReferenceSha256&&binding?.renderer===item.actorRenderer&&binding?.modelRevision===item.actorModelRevision;
}
function getStreetSpeech(actor){
 const item=activeStimulus;
 if(!item?.actor||item.actor!==actor||item.actorGeneration!==stimulusGeneration||!speechActorCurrent(item)||!state.voiceOn)return null;
 const projection={actorId:item.actorId,voiceId:item.actorVoiceId,speechStatus:item.actorSpeechStatus,cueToken:item.actorCueToken,mediaTime:0,mediaDuration:0,mouthOpen:0,paused:false};
 if(item.quizTrack&&item.subtitleMode==="synthetic"&&item.actorSpeechStatus==="playing"){
  const paused=document.hidden||!!window.GermanyHUD?.paused||(item.localSpeech?audio?.state!=="running":speechSynthesis.paused);
  const sample=item.quizTrack.sample();
  return {...projection,speechStatus:paused?"paused":"playing",mediaTime:sample.time,
   mouthOpen:paused?0:sample.shape[0],paused};
 }
 const paths=item.recordingSequence||(item.recording?[item.recording]:[]);
 if(!paths.length||paths.some(path=>{const clip=speechCatalog.recordings?.[path];return !clip||clip.voiceId!==item.actorVoiceId||clip.profileId!==item.actorProfileId||clip.referenceSha256!==item.actorReferenceSha256||clip.renderer!==item.actorRenderer||clip.modelRevision!==item.actorModelRevision})||item.recording&&speechCatalog.recordings[item.recording]?.source!==item.text||item.subtitleMode&&item.subtitleMode!=="recorded")return null;
 if(item.actorSpeechStatus==="finished"||item.actorSpeechStatus==="cancelled")return item.subtitleMode==="recorded"&&item.speechStarted?projection:null;
 if(!item.speechStarted||item.subtitleMode!=="recorded"||!recordedSpeechSource)return {...projection,speechStatus:"queued"};
 const duration=Number(item.subtitleDuration),elapsed=Number(item.subtitleElapsed?.());
 if(!Number.isFinite(duration)||duration<=0||!Number.isFinite(elapsed))return null;
 const paused=document.hidden||!!window.GermanyHUD?.paused||audio?.state!=="running",mediaTime=Math.max(0,Math.min(duration,elapsed)),segment=item.recordingSequence?item.recordingSegments?.find(segment=>segment.start<=mediaTime&&mediaTime<segment.end):null,clip=speechCatalog.recordings[item.recordingSequence?segment?.path:item.recording],clipTime=segment?mediaTime-segment.start:mediaTime;
 const mouthOpen=!paused&&mediaTime>.025&&mediaTime<duration-.015?recordedMouthOpening(clip,clipTime):0;
 return {...projection,speechStatus:paused?"paused":"playing",mediaTime,mediaDuration:duration,mouthOpen,paused:!!paused};
}
function stimulusEligible(item,now=performance.now()){return citySpeechAllowed(item.family)&&(!item.expiresAt||now<=item.expiresAt)&&(!item.isEligible||item.isEligible())}
function chooseStimulusIndex(queue,lastServed,now=performance.now()){let best=-1;for(let i=0;i<queue.length;i++){const item=queue[i];if(!stimulusEligible(item,now)||item.ambient&&now<nextAmbientAt)continue;if(best<0){best=i;continue}const current=queue[best],served=lastServed.get(item.family)||0,currentServed=lastServed.get(current.family)||0;if(item.priority>current.priority||item.priority===current.priority&&(served<currentServed||served===currentServed&&item.queuedAt<current.queuedAt))best=i}return best}
function hasStimulusFamily(family){return activeStimulus?.family===family||stimulusQueue.some(item=>item.family===family)}
function stimulusBusy(){return !!activeStimulus||stimulusQueue.length>0||audioTextActive()}
function queueStimulus(item){if(!state.voiceOn||!stimulusEligible(item))return false;const now=performance.now(),request={priority:STIMULUS_PRIORITY.CRITICAL,ambient:false,queuedAt:now,...item},transient=request.priority<STIMULUS_PRIORITY.CRITICAL;if(request.actor?.special&&npcs.includes(request.actor)&&request.clip?.voiceId===(request.actor.politician||request.actor.special))request.streetActor=request.actor;
 if(request.actor){const actor=request.actor,voiceId=request.candidateVoiceId||request.clip?.voiceId||request.voiceKey,binding=speechCatalog.streetVoice?speechCatalog.streetVoice(voiceId,request.clip,request.text):speechCatalog.productionVoices?.[voiceId];const policeActor=request.family==="police"&&police.includes(actor)&&!("id" in actor)&&!actor.pickupCar&&actor.voiceId==="polizei-heinrich-wachtmeister"&&voiceId===actor.voiceId,npcActor=npcs.includes(actor)&&typeof actor.id==="string"&&actor.id&&actor.voiceId===voiceId;if((npcActor||policeActor)&&binding?.profileId&&binding?.referenceSha256)Object.assign(request,{streetRate:request.clip?.renderedRate?1:speechCatalog.streetPlaybackRates?.[voiceId]??1,actorId:policeActor?null:actor.id,actorVoiceId:voiceId,actorProfileId:binding.profileId,actorReferenceSha256:binding.referenceSha256,actorRenderer:binding.renderer,actorModelRevision:binding.modelRevision,actorGeneration:stimulusGeneration,actorCueToken:Object.freeze({}),actorSpeechStatus:"queued"});else request.actor=null}if(transient&&activeStimulus?.family===request.family)return false;if(transient)request.expiresAt=request.expiresAt||now+AUDIO_MIX.AMBIENT_TTL_MS;for(let i=stimulusQueue.length-1;i>=0;i--)if(!stimulusEligible(stimulusQueue[i],now)||stimulusQueue[i].family===request.family&&(transient?stimulusQueue[i].priority<STIMULUS_PRIORITY.CRITICAL:stimulusQueue[i].ambient))stimulusQueue.splice(i,1);if(transient){const pending=stimulusQueue.map((queued,index)=>({queued,index})).filter(entry=>entry.queued.priority<STIMULUS_PRIORITY.CRITICAL);if(pending.length>=AUDIO_MIX.MAX_TRANSIENT_QUEUE){pending.sort((a,b)=>a.queued.priority-b.queued.priority||a.queued.queuedAt-b.queued.queuedAt);if(request.priority<pending[0].queued.priority)return false;stimulusQueue.splice(pending[0].index,1)}}stimulusQueue.push(request);pumpStimuli();return true}
function voiceHash(text){let h=0;for(let i=0;i<text.length;i++)h=(h*31+text.charCodeAt(i))>>>0;return h}
function prepareRecording(url){
 const cached=recordingPromises.get(url);
 if(cached){recordingPromises.delete(url);recordingPromises.set(url,cached);return cached}
 const a=ensureAudio();
 if(!a)return Promise.reject(new Error("Web Audio unavailable"));
 const clipHash=speechCatalog.recordings?.[url]?.sha256,[path,fragment]=url.split("#");
 const requestUrl=/^[a-f0-9]{64}$/.test(clipHash||"")?path+(path.includes("?")?"&":"?")+"voice="+clipHash+(fragment?"#"+fragment:""):url;
 // Retry transient transport failures inside the original queue slot and deadline.
 const promise=queueAssetLoad(async({signal}={})=>{
  for(let attempt=0;;attempt++){
   let response,bytes;
   try{
    response=await fetch(requestUrl,{signal});
    if(!response.ok)throw new Error("Recorded voice unavailable: "+url);
    bytes=await response.arrayBuffer();
   }catch(error){
    if(attempt||signal?.aborted||error.name==="AbortError"||response&&!response.ok&&response.status<500)throw error;
    continue;
   }
   return a.decodeAudioData(bytes);
  }
 },{foreground:true}).then(buffer=>{
  promise.decodedBytes=buffer.length*buffer.numberOfChannels*4;
  let bytes=0;
  for(const p of recordingPromises.values())bytes+=p.decodedBytes||0;
  for(const [key,p] of recordingPromises){
   if(bytes<=16*1024*1024)break;
   if(p.decodedBytes){bytes-=p.decodedBytes;recordingPromises.delete(key)}
  }
  return buffer;
 }).catch(error=>{recordingPromises.delete(url);throw error});
 recordingPromises.set(url,promise);
 return promise;
}
const TRAIN_PLAYER_OBSTRUCTION_AUDIO=TRAIN_ANNOUNCEMENT_AUDIO[0];
const TRAIN_PLATFORM_AUDIO=TRAIN_ANNOUNCEMENT_AUDIO.slice(1);
const TRAIN_IDLE_SECONDS=5,TRAIN_ENTRY_SECONDS=1,TRAIN_FADE_DISTANCE=320;
let trainAnnouncementNextAt=0,trainStationSeconds=0,trainAudioStation=null,trainIdleSeconds=0,trainIdleStation=null,trainIdleX=player.x,trainIdleY=player.y;
function syncLockedDialogueAudioFocus(a=audio){
 if(!a)return;
 const locked=(activeStimulus?.subtitleMode==='recorded'||activeStimulus?.localSpeech)&&(activeStimulus.family==='quiz'||
  activeStimulus.family==='dialogue'&&state.dialogue&&state.dialogueData?.locked&&activeStimulus.cueToken===state.dialogueVoiceToken);
 if(!locked&&!a.jwdLecturePaused)return;
 const blocked=document.hidden||!!window.GermanyHUD?.paused;
 if(locked&&blocked){
  a.jwdLecturePaused=true;
  if(a.state==='running'&&!a.jwdLecturePausePending){a.jwdLecturePausePending=true;a.suspend().then(()=>{a.jwdLecturePausePending=false;syncLockedDialogueAudioFocus(a)},()=>{a.jwdLecturePausePending=false;a.jwdLecturePaused=false})}
 }else if(a.jwdLecturePaused&&!blocked){a.jwdLecturePaused=false;a.resume().then(()=>syncLockedDialogueAudioFocus(a),()=>{})}
}
function finishStimulus(item,generation){if(generation!==stimulusGeneration||activeStimulus!==item)return;if(item.actor)item.actorSpeechStatus=item.subtitleMode==="recorded"&&item.speechStarted?"finished":"cancelled";recordedSpeechSource=null;recordedSpeechGain=null;clearTimeout(item.loadingTimer);item.distanceGain?.disconnect();clearSubtitle();if(item.done)item.done(item);if(generation!==stimulusGeneration||activeStimulus!==item)return;if(item.ambient)nextAmbientAt=performance.now()+AUDIO_MIX.AMBIENT_GAP_MS;activeStimulus=null;clearTimeout(stimulusTimer);stimulusTimer=setTimeout(()=>{for(let i=stimulusQueue.length-1;i>=0;i--)if(!stimulusEligible(stimulusQueue[i]))stimulusQueue.splice(i,1);if(stimulusQueue.length)pumpStimuli();else setAudioText()},AUDIO_MIX.REQUIRED_GAP_MS)}

function playCaptionStimulus(item,generation){
 const train=item.family==='train'&&audioTextLibrary.recordings?.[item.recording];
 const duration=train?Math.max(3200,(train.cues?.at(-1)?.[1]||train.duration||item.text.length*.042)*1000):Math.max(3200,Math.min(16000,item.text.length*42)),started=performance.now();item.subtitleMode="silent";item.subtitleDuration=duration/1000;item.subtitleElapsed=()=>(performance.now()-started)/1000;item.start?.(item);startSubtitle(item);if(!item.untilDialogueEnds)stimulusTimer=setTimeout(()=>finishStimulus(item,generation),duration)}
// Start voice discovery on the title screen, before the first reading gesture.
try{window.speechSynthesis?.getVoices?.()}catch{}
function officialComputerVoice(voices,preferredNames){
 const localVoices=voices.filter(voice=>voice.localService);
 for(const available of [localVoices,voices])for(const name of preferredNames){const voice=available.find(voice=>new RegExp("\\b"+name+"\\b","i").test(voice.name));if(voice)return voice}
 return [...(localVoices.length?localVoices:voices)].sort((a,b)=>Number(!!b.default)-Number(!!a.default)||(a.voiceURI||a.name).localeCompare(b.voiceURI||b.name))[0]||null;
}
// The broker admits one utterance at a time. Keep just the current language
// warm between sentences, and retire the worker after a quiet minute.
let speechWorker=null;
function renderComputerSpeech(item,text,lang,rate,masculine){
 const voice=lang.startsWith("en")?"en/en-us":"de";
 return new Promise((resolve,reject)=>{
  const a=ensureAudio();
  if(!a)throw Error("No audio device");
  if(speechWorker&&speechWorker.voice!==voice){
   clearTimeout(speechWorker.idle);speechWorker.terminate();speechWorker=null;
  }
  if(!speechWorker){
   speechWorker=new Worker("./assets/vendor/mespeak/2.0.7/mespeak-core.js");
   speechWorker.voice=voice;
  }
  const worker=speechWorker;
  clearTimeout(worker.idle);
  const close=()=>{worker.terminate();if(speechWorker===worker)speechWorker=null};
  const fail=()=>{
   close();item.cancelVoiceWait=null;reject(Error("Computer speech unavailable"));
  };
  item.cancelVoiceWait=worker.onerror=worker.onmessageerror=fail;
  const speak=()=>worker.postMessage({job:"speak",args:["-w","wav.wav","-b","1","-s",String(Math.round(rate*175)),
   "-v",voice+(masculine?"+m3":"+f3"),"--path=/espeak",text]});
  worker.onmessage=({data})=>{
   if(data.rsp==="ready"){
    worker.postMessage({job:"useTransferables"});
    worker.postMessage({job:"loadVoice",args:["voices/"+voice+".json"]});
   }else if(data.rsp==="voiceLoaded"){
    if(!data.success){fail();return}
    worker.ready=true;speak();
   }else if(data.rsp==="wav"){
    item.cancelVoiceWait=worker.onmessage=worker.onerror=worker.onmessageerror=null;
    worker.idle=setTimeout(close,60000);
    resolve(data.audiodata);
   }
  };
  if(worker.ready)speak();
 }).then(data=>audio.decodeAudioData(data));
}
function playSyntheticStimulus(item,generation,partIndex=0,defaultVoice=false){
 const current=()=>generation===stimulusGeneration&&activeStimulus===item;
 if(!current())return;
 if(!stimulusEligible(item)){finishStimulus(item,generation);return}
 // Only a bound examiner may read a missing prompt in a computer voice.
 const quiz=item.family==="quiz"&&item.actor&&item.candidateSegments;
 if(item.family==="rasenmord"||(!quiz&&speechCatalog.productionVoices?.[item.candidateVoiceId]?.fallback==="captions")){
  playCaptionStimulus(item,generation);return;
 }
 item.subtitleMode="synthetic";item.wordStart=0;item.subtitleDuration=0;item.subtitleProgress=0;
 if(quiz)item.quizPart={text:quiz[partIndex],subtitle:item.subtitleSegments[partIndex]};
 const text=(item.quizPart||item).text;
 const {urgent,masculine,voiceKey,lang="de-DE"}=item;
 const officialSpeech=item.candidateVoiceId==="narrator"?speechCatalog.voices.narrator.browserSpeech:null;
 const local=()=>{
  if(!current())return;
  if(!stimulusEligible(item)){finishStimulus(item,generation);return}
  if(typeof Worker!=="function"||!text){
   item.quizPart=null;playCaptionStimulus(item,generation);return;
  }
  item.localSpeech=true;
  const rate=officialSpeech?.rate??speechCatalog.surveyVoices?.[item.candidateVoiceId]?.rate??.93;
  playRecordedStimulus(item,generation,{
   buffer:renderComputerSpeech(item,text,lang,rate,masculine),
   start:()=>trackVoice(rate),done:advancePart
  });
 };
 function trackVoice(rate){
  if(!window.GermanyAmtLips?.createTrack)return;
  if(quiz){item.actorCueToken=Object.freeze({});item.actorSpeechStatus="playing"}
  const track=window.GermanyAmtLips.createTrack(()=>item.subtitleElapsed()*1000);
  item[quiz?"quizTrack":"voiceTrack"]=track;
  track.prepare(item.actorId||item.voiceKey||"speaker",text,rate);track.start("voice");
 }
 function advancePart(){
  if(!current())return;
  if(quiz){
   item.quizTrack?.finish();item.quizTrack=null;item.quizPart=null;clearSubtitle();
   if(partIndex+1<quiz.length){playSyntheticStimulus(item,generation,partIndex+1);return}
  }
  finishStimulus(item,generation);
 }
 if(item.localSpeech||typeof speechSynthesis==="undefined"||typeof SpeechSynthesisUtterance!=="function"){local();return}
 let u,voices;
 try{u=new SpeechSynthesisUtterance(text);voices=speechSynthesis.getVoices()}catch{local();return}
 const matchesLanguage=v=>lang.startsWith("en")?/^en(-|_|$)/i.test(v.lang):/^de(-|_|$)/i.test(v.lang)||/german|deutsch/i.test(v.name);
 const languageVoices=voices.filter(matchesLanguage),localVoices=languageVoices.filter(v=>v.localService),availableVoices=localVoices.length?localVoices:languageVoices,h=voiceHash(voiceKey||text),railVoice=/^BAHN/.test(voiceKey||""),subtitleAuthority=/^SUBTITLE AUTHORITY/.test(voiceKey||""),male=masculine||railVoice||subtitleAuthority?availableVoices.find(v=>/conrad|markus|martin|stefan|hans|klaus|thorsten|yannick|male|männlich/i.test(v.name)):null;
 u.voice=officialSpeech?officialComputerVoice(languageVoices,officialSpeech[lang.startsWith("en")?"en":"de"]):male||availableVoices[h%Math.max(1,availableVoices.length)]||null;u.lang=lang;u.rate=officialSpeech?.rate??(subtitleAuthority?.72:railVoice?.76:(urgent?.96:.88)+(h%4)*.025);u.pitch=officialSpeech?.pitch??(subtitleAuthority?.55:item.candidateVoiceId==="jwd-theodore-maaslos"?1.18:railVoice?.68:masculine?.68:(urgent?.76:.86)+(h%5)*.035);u.volume=railVoice?.94:1;
 if(quiz){
  const female=availableVoices.filter(v=>/hedda|katja|anna|petra|female|weiblich/i.test(v.name));
  if(!masculine&&female.length)u.voice=female[h%female.length];
  if(masculine)u.pitch=.79+(h%5)*.045;
  if(partIndex===0)item.quizVoice={voice:u.voice,rate:u.rate,pitch:u.pitch};
  else Object.assign(u,item.quizVoice);
 }
 const resident=speechCatalog.surveyVoices?.[item.candidateVoiceId];
 if(resident){u.rate=resident.rate;u.pitch=resident.pitch}
 if(defaultVoice)u.voice=null;
 if(officialSpeech&&!u.voice){
  // Voice lists can arrive in batches. Ignore unrelated notifications without
  // resetting the deadline, and skip the wait between offline sentences.
  if(!item.waitedForVoices&&speechSynthesis.addEventListener&&
     !(typeof speechWorker!=="undefined"&&speechWorker?.ready)){
   item.waitedForVoices=true;
   const retry=()=>{
    if(item.cancelVoiceWait!==cancel||!current())return;
    item.cancelVoiceWait();playSyntheticStimulus(item,generation);
   };
   const changed=()=>{
    try{if(!speechSynthesis.getVoices().some(matchesLanguage))return}catch{}
    retry();
   };
   const cancel=item.cancelVoiceWait=()=>{
    speechSynthesis.removeEventListener("voiceschanged",changed);
    clearTimeout(item.loadingTimer);item.cancelVoiceWait=null;
   };
   speechSynthesis.addEventListener("voiceschanged",changed);
   item.loadingTimer=setTimeout(retry,1500);
   return;
  }
  local();return;
 }
 let finished=false,started=false,watchdog,captionTimer,startedAt=0,lastBoundaryAt=0,lastBoundaryIndex=-1;
 const showProgress=progress=>{item.subtitleProgress=Math.max(item.subtitleProgress||0,Math.min(.999,progress));if(!item.hideCaption&&item.subtitleParts?.length)setSubtitle(window.GermanySubtitleLayout?.captionAtProgress(item.subtitleParts,item.subtitleProgress)||item.subtitleParts[0])};
 const reveal=()=>{if(started||!current())return;started=true;item.speechStarted=true;item.start?.(item)};
 const finish=(completed=false)=>{
  if(finished)return;
  finished=true;clearTimeout(watchdog);clearInterval(captionTimer);
  if(!current())return;
  if(!started){local();return}
  if(quiz&&!completed){
   item.quizTrack?.finish();item.quizTrack=null;item.quizPart=null;
   item.speechStarted=false;playCaptionStimulus(item,generation);return;
  }
  advancePart();
 };
 const arm=ms=>{clearTimeout(watchdog);watchdog=setTimeout(()=>{if(finished||!current())return;if(quiz&&speechSynthesis.paused){arm(ms);return}speechSynthesis.cancel();finish()},ms)};
 u.onstart=()=>{if(started||finished||!current())return;startedAt=lastBoundaryAt=performance.now();let pauseAt=0,pausedFor=0;item.subtitleElapsed=()=>{const now=performance.now();if(speechSynthesis.paused){if(!pauseAt)pauseAt=now;return (pauseAt-startedAt-pausedFor)/1000}if(pauseAt){pausedFor+=now-pauseAt;pauseAt=0}return (now-startedAt-pausedFor)/1000};
  trackVoice(u.rate);
  reveal();startSubtitle(item);const estimatedDuration=Math.max(2000,text.trim().split(/\s+/).length*400/u.rate+400);captionTimer=setInterval(()=>{if(finished||!current()){clearInterval(captionTimer);return}if(speechSynthesis.paused)return;if(performance.now()-lastBoundaryAt>=1600)showProgress(item.subtitleElapsed()*1000/estimatedDuration)},180);arm(Math.max(6000,text.split(/\s+/).length*900,quiz?text.length*135:0))};
 u.onboundary=event=>{if(finished||!started||!current()||event.name==="sentence"||typeof event.charIndex!=="number"||event.charIndex<=lastBoundaryIndex)return;lastBoundaryIndex=event.charIndex;lastBoundaryAt=performance.now();item.wordStart=item.subtitleElapsed();(item.quizTrack||item.voiceTrack)?.boundary(event.charIndex);showProgress(event.charIndex/Math.max(1,text.length))};
 u.onend=()=>finish(true);
 u.onerror=event=>{
  if(!finished&&current()&&!officialSpeech&&!started&&!defaultVoice&&u.voice&&
     ["voice-unavailable","language-unavailable","network","synthesis-failed"].includes(event.error)){
   finished=true;clearTimeout(watchdog);
   playSyntheticStimulus(item,generation,partIndex,true);return;
  }
  finish();
 };
 arm(4000);
 try{if(speechSynthesis.paused)speechSynthesis.resume();speechSynthesis.speak(u)}catch{finish()}
}
function playRecordedStimulus(item,generation,local=null){
 let loading=true;
 const sources=[],gains=[],paths=local?[null]:item.recordingSequence||[item.recording];
 const current=()=>generation===stimulusGeneration&&activeStimulus===item;
 function failed(timeout=false){
  if(!loading)return;
  loading=false;
  clearTimeout(item.loadingTimer);
  item.cancelVoiceWait?.();
  for(const source of sources){source.onended=null;try{source.stop()}catch{}try{source.disconnect()}catch{}}
  for(const gain of gains)try{gain.disconnect()}catch{}
  if(!current())return;
  recordedSpeechSource=null;recordedSpeechGain=null;
  try{item.distanceGain?.disconnect()}catch{}
  item.speechStarted=false;
  if(item.actor)item.actorSpeechStatus="queued";
  if(!item.text||!stimulusEligible(item)){finishStimulus(item,generation);return}
  if(local||item.family==="train"||timeout&&item.family!=="quiz"){
   item.quizPart=null;playCaptionStimulus(item,generation);
  }else playSyntheticStimulus(item,generation);
 }
 item.loadingTimer=setTimeout(()=>failed(true),8000);
 const buffers=local?[local.buffer]:paths.map(path=>{
  try{return prepareRecording(path)}catch(error){return Promise.reject(error)}
 });
 Promise.all(buffers).then(async decoded=>{
  if(!loading||!current())return;
  if(!stimulusEligible(item)){finishStimulus(item,generation);return}
  const a=ensureAudio();
  if(a.state==="suspended"&&!a.jwdLecturePaused)await a.resume();
  if(!loading||!current())return;
  if(!stimulusEligible(item)){finishStimulus(item,generation);return}
  if(a.state==="closed"||a.state==="interrupted"||a.state==="suspended"&&!a.jwdLecturePaused){failed();return}
  clearTimeout(item.loadingTimer);
  // Offsets, captions and mouth envelopes stay in original media seconds.
  const t=a.currentTime,rate=local?1:item.streetRate||1,gap=decoded.length>1?.08*rate:0;
  if(item.family==="train"){
   item.distanceGain=a.createGain();item.distanceGain.gain.value=trainAnnouncementVolume(item);
   item.distanceGain.connect(foregroundOutput());
  }
  let offset=0;
  item.recordingSegments=[];
  for(const [index,buffer] of decoded.entries()){
   item.recordingSegments.push({path:paths[index],start:offset,end:offset+buffer.duration});
   const source=a.createBufferSource();sources.push(source);
   const gain=a.createGain();gains.push(gain);
   const when=t+offset/rate,seconds=buffer.duration/rate,ramp=Math.min(AUDIO_MIX.ATTACK_SECONDS,seconds/3);
   if(rate!==1)source.playbackRate.value=rate;
   source.audioClass=AUDIO_CLASS.TEXT;source.buffer=buffer;
   gain.gain.setValueAtTime(.0001,when);
   gain.gain.linearRampToValueAtTime(AUDIO_MIX.FOREGROUND,when+ramp);
   if(seconds>ramp*2){
    gain.gain.setValueAtTime(AUDIO_MIX.FOREGROUND,when+seconds-ramp);
    gain.gain.linearRampToValueAtTime(.0001,when+seconds);
   }
   source.connect(gain).connect(item.distanceGain||foregroundOutput());
   offset+=buffer.duration+gap;
  }
  recordedSpeechSource=sources.length===1?sources[0]:sources;
  recordedSpeechGain=gains.length===1?gains[0]:gains;
  item.subtitleDuration=offset-gap;item.subtitleElapsed=()=>(a.currentTime-t)*rate;
  sources.at(-1).onended=()=>finishStimulus(item,generation);
  if(local)sources[0].onended=()=>{
   if(!current()||recordedSpeechSource!==sources[0])return;
   recordedSpeechSource=null;recordedSpeechGain=null;
   local.done();
  };
  sources.forEach((source,index)=>source.start(t+item.recordingSegments[index].start/rate));
  loading=false;item.speechStarted=true;item.subtitleMode=local?"synthetic":"recorded";
  if(item.actor)item.actorSpeechStatus="playing";
  local?.start();
  item.start?.(item);startSubtitle(item);syncLockedDialogueAudioFocus(a);
 }).catch(()=>failed());
}
function pumpStimuli(){if(activeStimulus||!state.voiceOn)return;clearTimeout(stimulusTimer);if(stimulusQueue.length&&window.BuergeramtLevel?.active&&(window.BuergeramtLevel.audioTextBusy||window.BuergeramtLevel.subtitleBusy)){stimulusTimer=setTimeout(pumpStimuli,40);return}for(let i=stimulusQueue.length-1;i>=0;i--)if(!stimulusEligible(stimulusQueue[i]))stimulusQueue.splice(i,1);const index=chooseStimulusIndex(stimulusQueue,stimulusLastServed);if(index<0){if(stimulusQueue.length){const wait=Math.max(1,nextAmbientAt-performance.now());stimulusTimer=setTimeout(pumpStimuli,wait)}else setAudioText();return}const item=stimulusQueue.splice(index,1)[0],generation=stimulusGeneration;activeStimulus=item;stimulusLastServed.set(item.family,++stimulusSequence);setAudioText(item.family,item.priority);if(item.recording||item.recordingSequence)playRecordedStimulus(item,generation);else playSyntheticStimulus(item,generation)}
function speak(text,{urgent=false,masculine=false,voiceKey="",candidateVoiceId="",candidateSegments=null,subtitleSegments=null,start,done,lang="de-DE",family="dialogue",priority=STIMULUS_PRIORITY.CRITICAL,ambient=false,isEligible,subtitle,captionOnly=false,captionSpeaker="",cueToken,actor=null}={}){if(!state.voiceOn){showWorldBark(captionSpeaker||voiceKey,text,urgent,"","",{family,start,done,subtitle,cueToken,actor});return}const id=candidateVoiceId||voiceKey,recording=speechCatalog.candidateClip?.(id,text),recordingSequence=recording?null:speechCatalog.candidateSequence?.(id,candidateSegments);queueStimulus({family,priority,ambient,isEligible,text,recording,recordingSequence,candidateSegments,subtitleSegments,clip:speechCatalog.recordings?.[recording],urgent,masculine,voiceKey,candidateVoiceId:id,start,done,lang,subtitle,captionOnly,captionSpeaker,cueToken,actor})}
function speakRecorded(text,recording,{urgent=false,masculine=false,voiceKey="",candidateVoiceId="",start,done,family="dialogue",priority=STIMULUS_PRIORITY.CRITICAL,ambient=false,isEligible,subtitle,captionOnly=false,captionSpeaker="",hideCaption=false,cueToken,actor=null}={}){if(!state.voiceOn){if(hideCaption){start?.();done?.()}else showWorldBark(captionSpeaker||voiceKey,text,urgent,"","",{family,start,done,subtitle,cueToken,actor});return}queueStimulus({family,priority,ambient,isEligible,text,recording,urgent,masculine,voiceKey,candidateVoiceId,start,done,subtitle,captionOnly,captionSpeaker,hideCaption,cueToken,actor,clip:speechCatalog.recordings?.[recording]})}
function stopRecordedSpeech(){if(!recordedSpeechSource)return;for(const source of Array.isArray(recordedSpeechSource)?recordedSpeechSource:[recordedSpeechSource]){source.onended=null;try{source.stop()}catch{}}recordedSpeechSource=null;recordedSpeechGain=null}
function speakMerkelLine(text,options={}){const full={...options,voiceKey:"ANGELA MERKEL",candidateVoiceId:"merkel",family:options.family||"politician:merkel"},recording=MERKEL_RECORDINGS[text];if(!recording){speak(text,full);return}speakRecorded(text,recording,full)}
function speakMerzLine(text,options={}){const full={...options,masculine:true,voiceKey:"FRIEDRICH MERZ",candidateVoiceId:"merz",family:options.family||"politician:merz"},recording=MERZ_RECORDINGS[text];if(!recording){speak(text,full);return}speakRecorded(text,recording,full)}
function hideWorldBark(){clearTimeout(showWorldBark.t);if(textOnlyBark){textOnlyBark=null;clearSubtitle()}const box=document.getElementById("police-bark");box.hidden=true;box.classList.remove("law-quote","rail-announcement","caption-only")}
function stopSpeech(completeHumorScold=false){const ticket=state.dialogueData?.neighborTicket;if(ticket&&ticket.status!=="finished")ticket.status="cancelled";stimulusQueue.length=0;if(state.dialogue&&state.dialogueData?.automatic){state.dialogueData.captionFallback=true;document.getElementById("dialogue").hidden=!!state.dialogueData.roaming}clearTimeout(stimulusTimer);activeStimulus?.cancelVoiceWait?.();clearTimeout(activeStimulus?.loadingTimer);if(activeStimulus?.actor)activeStimulus.actorSpeechStatus="cancelled";stimulusGeneration++;if(window.speechSynthesis&&(speechSynthesis.speaking||speechSynthesis.pending))speechSynthesis.cancel();stopRecordedSpeech();activeStimulus?.distanceGain?.disconnect();activeStimulus=null;setAudioText();clearSubtitle();hideWorldBark();cancelHumorScold(completeHumorScold)}
function violationAlert(msg,level){if(state.neighborLevel)return;const alert=document.getElementById("violation-alert"),app=document.getElementById("app");document.getElementById("violation-law").textContent=lawFor(msg);document.getElementById("violation-title").textContent=state.lang==="en"?"RULE VIOLATION":"ORDNUNGSWIDRIGKEIT";document.getElementById("violation-text").textContent=state.lang==="en"?localize(msg):msg;document.getElementById("violation-stars").textContent="★".repeat(level)+"☆".repeat(Math.max(0,5-level));alert.hidden=false;app.classList.remove("enforcement");void app.offsetWidth;app.classList.add("enforcement");clearTimeout(violationAlert.t);violationAlert.t=setTimeout(()=>{alert.hidden=true;app.classList.remove("enforcement")},2200);playSiren()}
function showWorldBark(speaker,msg,urgent=true,recording="",placement="",stimulus={}){
 if(!citySpeechAllowed(stimulus.family||speaker))return false;
 const box=document.getElementById("police-bark"),speakerEl=document.getElementById("bark-speaker"),textEl=document.getElementById("police-bark-text"),captionOnly=placement!=="law";
 let silentItem=null;
 const start=delivery=>{if(delivery&&stimulus.cameraActor)delivery.cameraActor=stimulus.cameraActor;speakerEl.textContent=speaker;textEl.textContent=msg;box.dataset.family=stimulus.family||speaker;box.classList.toggle("law-quote",placement==="law");box.classList.toggle("rail-announcement",placement==="rail");box.classList.toggle("caption-only",captionOnly);box.hidden=false;uiTone(urgent?1280:880,.06,"square",.035);stimulus.start?.(delivery)},done=()=>{if(speakerEl.textContent===speaker&&textEl.textContent===msg){box.hidden=true;box.classList.remove("law-quote","rail-announcement","caption-only")}if(silentItem&&textOnlyBark===silentItem){textOnlyBark=null;clearSubtitle()}stimulus.done?.()};
 const options={urgent,voiceKey:stimulus.voiceKey||speaker,candidateVoiceId:stimulus.candidateVoiceId||"",start,done,captionOnly,captionSpeaker:captionOnly?speaker:"",family:stimulus.family||speaker,priority:stimulus.priority??(urgent?STIMULUS_PRIORITY.REACTIVE:STIMULUS_PRIORITY.AMBIENT),ambient:stimulus.ambient??true,isEligible:stimulus.isEligible,subtitle:stimulus.subtitle,cueToken:stimulus.cueToken,actor:stimulus.actor};
 if(!state.voiceOn){hideWorldBark();const duration=placement==="law"?8500:Math.max(3200,Math.min(16000,msg.length*42)),at=performance.now();silentItem=textOnlyBark={...options,cameraActor:stimulus.cameraActor,text:msg,subtitleMode:"silent",subtitleDuration:duration/1000,subtitleElapsed:()=>(performance.now()-at)/1000};start(silentItem);startSubtitle(silentItem);if(!silentItem.untilDialogueEnds)showWorldBark.t=setTimeout(done,duration);return}
 const profileRecording=options.candidateVoiceId?speechCatalog.candidateClip?.(options.candidateVoiceId,msg):null;if(profileRecording||recording)speakRecorded(msg,profileRecording||recording,options);else if(speaker.startsWith("ANGELA MERKEL"))speakMerkelLine(msg,options);else if(speaker.startsWith("FRIEDRICH MERZ"))speakMerzLine(msg,options);else speak(msg,{...options,masculine:speaker==="POLIZEI"||speaker.startsWith("FRIEDRICH MERZ")||speaker.startsWith("BAHN")})
}
let railLawIndex=0,railHoldTimer=0,railLawNextAt=0,playerHoldingLast=false;
function platformDistance(){let nearest=Infinity;for(const s of stations){const dx=Math.max(s.x-player.x,0,player.x-s.x-s.w),dy=Math.max(s.y-player.y,0,player.y-s.y-s.h);nearest=Math.min(nearest,Math.hypot(dx,dy))}return nearest}
function playerOnRailTrack(){return railLoops.some(loop=>nearestRailLocation(loop,player.x,player.y).distance<58)}
function stationAtPlayer(){return stations.find(s=>player.x-player.r>=s.x&&player.x+player.r<=s.x+s.w&&player.y-player.r>=s.y&&player.y+player.r<=s.y+s.h)||null}
function stationAudioAtPlayer(){return stations.find(s=>{const side=s.side==="west"||s.side==="east",area=side?{x:s.x-105,y:s.y,w:s.w+210,h:s.h}:{x:s.x,y:Math.min(s.y,s.accessY),w:s.w,h:s.h+s.accessH};return signedRectDistance(player.x,player.y,area)<=48})||null}
function trainAudioContextAllowed(){return state.started&&!state.modal&&!state.dialogue&&!state.gameOver&&state.voiceOn&&!document.hidden&&!window.GermanyHUD?.paused&&!window.Germany3D?.levelTransition?.active&&!window.BuergeramtLevel?.active&&!neighborActivityActive()}
function trainAnnouncementVolume(item){const s=item.origin;if(!s)return 1;const dx=Math.max(s.x-player.x,0,player.x-s.x-s.w),dy=Math.max(s.y-player.y,0,player.y-s.y-s.h),distance=clamp(Math.hypot(dx,dy)/TRAIN_FADE_DISTANCE,0,1);return 1-distance*distance*(3-2*distance)}
function requestTrainAnnouncement(distance,recording="",priority=STIMULUS_PRIORITY.AMBIENT,zone="platform"){
 if(!trainAudioContextAllowed()||performance.now()<trainAnnouncementNextAt)return false;
 const station=stationAudioAtPlayer(),track=zone==="track",eligible=()=>trainAudioContextAllowed()&&(track?playerOnRailTrack():stationAudioAtPlayer()===station&&trainAudioStation===station&&trainStationSeconds>=TRAIN_ENTRY_SECONDS);
 if(track?!playerOnRailTrack():!station||trainAudioStation!==station||trainStationSeconds<TRAIN_ENTRY_SECONDS)return false;
 if(hasStimulusFamily("train"))return false;
 const pool=track?[TRAIN_PLAYER_OBSTRUCTION_AUDIO]:TRAIN_PLATFORM_AUDIO,selected=track?TRAIN_PLAYER_OBSTRUCTION_AUDIO:recording&&pool.includes(recording)?recording:nextVariant("train:platform",pool),origin=track?{x:player.x,y:player.y,w:0,h:0}:station;
 const transcript=window.GermanySimulatorAudioText?.recordings?.[selected];
 return queueStimulus({family:"train",zone,priority,text:transcript?.source,subtitle:transcript?.english||transcript?.cues?.map(c=>c[2]).join(" "),ambient:priority===STIMULUS_PRIORITY.AMBIENT,isEligible:eligible,origin,recording:selected,start:()=>{trainIdleSeconds=0},done:()=>{trainIdleSeconds=0;trainAnnouncementNextAt=performance.now()+(AUDIO_MIX.TRAIN_GAP_MS??6500)}})
}
function updateTrainAnnouncement(dt=0){
 const allowed=trainAudioContextAllowed(),station=allowed?stationAtPlayer():null,audioStation=allowed?stationAudioAtPlayer():null,moved=Math.hypot(player.x-trainIdleX,player.y-trainIdleY)>.01,input=keys.ArrowRight||keys.KeyD||keys.ArrowLeft||keys.KeyA||keys.ArrowUp||keys.KeyW||keys.ArrowDown||keys.KeyS;
 trainIdleSeconds=station&&station===trainIdleStation&&!moved&&!input?trainIdleSeconds+dt:0;trainIdleStation=station;trainIdleX=player.x;trainIdleY=player.y;
 trainStationSeconds=audioStation?Math.min(TRAIN_ENTRY_SECONDS,(audioStation===trainAudioStation?trainStationSeconds:0)+dt):0;trainAudioStation=audioStation;
 if(neighborActivityActive()){state.quizApproach=null;state.quizApproachQuestion=null;state.quizApproachQuestion=null;state.quizTimer=Math.max(12,state.quizTimer||0);if(activeStimulus&&activeStimulus.family!=="dialogue")stopSpeech();if(textOnlyBark&&textOnlyBark.family!=="dialogue")hideWorldBark()}
 if(activeStimulus?.family==="train"){
  const item=activeStimulus,volume=trainAnnouncementVolume(item);
  if(!allowed||volume===0||!item.speechStarted&&!stimulusEligible(item)){stopSpeech();trainAnnouncementNextAt=performance.now()+(AUDIO_MIX.TRAIN_GAP_MS??6500)}
  else item.distanceGain?.gain.setTargetAtTime(volume,audio.currentTime,.08);
 }
 for(let i=stimulusQueue.length-1;i>=0;i--)if(!stimulusEligible(stimulusQueue[i]))stimulusQueue.splice(i,1);
 if(!allowed||performance.now()<trainAnnouncementNextAt)return;
 if(playerOnRailTrack()){requestTrainAnnouncement(0,"",STIMULUS_PRIORITY.NEARBY,"track");return}
 if(audioStation&&trainStationSeconds>=TRAIN_ENTRY_SECONDS)requestTrainAnnouncement(0,"",STIMULUS_PRIORITY.NEARBY,"platform");
}
function trafficForwardGap(car,targetX){const delta=car.dir>0?targetX-car.x:car.x-targetX;return delta>=0?delta:delta+TRAFFIC_LANE_LENGTH}
const TRAFFIC_DRIVER_CLIPS=Object.freeze({berlin:["traffic-berlin-01","traffic-berlin-02"],germany:["traffic-germany-01","traffic-germany-02"]});
function shoutTrafficDriver(car){const region=car.kind==="beetle"?"berlin":"germany",clip=speechClip(nextVariant("traffic-driver:"+region,TRAFFIC_DRIVER_CLIPS[region]));if(activeStimulus&&activeStimulus.priority<STIMULUS_PRIORITY.NEARBY&&activeStimulus.family!=="train")stopSpeech();showWorldBark("AUTOFAHRER",clip.text,true,clip.recording,"",{family:"traffic-driver",candidateVoiceId:"verkehr-dieter-hupfer",priority:STIMULUS_PRIORITY.NEARBY,ambient:false,subtitle:clip.english,isEligible:()=>state.started&&!state.modal&&!state.gameOver&&car.vortexPhase==="road"&&dist(player.x,player.y,car.x,car.y)<380})}
function playWirtschaftswunderCrush(car){
 const a=ensureAudio();if(!a)return;const t=a.currentTime,out=a.createGain(),panner=a.createStereoPanner?.(),proximity=1-clamp((dist(player.x,player.y,wirtschaftswunderSite.x,wirtschaftswunderSite.y)-180)/1500,0,1),duration=1.25;
 out.gain.setValueAtTime(.0001,t);out.gain.linearRampToValueAtTime(.27+proximity*.22,t+.018);out.gain.exponentialRampToValueAtTime(.0001,t+duration);if(panner){panner.pan.value=clamp((wirtschaftswunderSite.x-player.x)/700,-.7,.7);out.connect(panner).connect(soundEffectOutput())}else out.connect(soundEffectOutput());
 const buffer=a.createBuffer(1,Math.floor(a.sampleRate*duration),a.sampleRate),data=buffer.getChannelData(0);let seed=(car.vortexImpact*2654435761)>>>0;for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=(seed/2147483648-1)*(1-i/data.length)}const noise=a.createBufferSource(),low=a.createBiquadFilter(),lowGain=a.createGain(),crack=a.createBiquadFilter(),crackGain=a.createGain();noise.buffer=buffer;low.type="lowpass";low.frequency.setValueAtTime(260,t);low.frequency.exponentialRampToValueAtTime(52,t+duration);low.Q.value=1.25;lowGain.gain.value=.9;crack.type="highpass";crack.frequency.value=1150;crackGain.gain.setValueAtTime(.72,t);crackGain.gain.exponentialRampToValueAtTime(.0001,t+.22);noise.connect(low).connect(lowGain).connect(out);noise.connect(crack).connect(crackGain).connect(out);noise.start(t);noise.stop(t+duration);
 for(const [frequency,delay,length,type] of [[72,0,.76,"sawtooth"],[48,.04,1.08,"sine"],[132,.015,.19,"square"]]){const oscillator=a.createOscillator(),gain=a.createGain(),start=t+delay;oscillator.type=type;oscillator.frequency.setValueAtTime(frequency,start);oscillator.frequency.exponentialRampToValueAtTime(Math.max(24,frequency*.42),start+length);gain.gain.setValueAtTime(.0001,start);gain.gain.linearRampToValueAtTime(type==="square"?.2:.42,start+.012);gain.gain.exponentialRampToValueAtTime(.0001,start+length);oscillator.connect(gain).connect(out);oscillator.start(start);oscillator.stop(start+length+.02)}
}
function cubicPoint(a,b,c,d,t){const u=1-t;return u*u*u*a+3*u*u*t*b+3*u*t*t*c+t*t*t*d}
function enterWirtschaftswunder(car){car.vortexPhase="approach";car.vortexT=0;car.vortexStartX=car.x;car.vortexStartY=car.y;car.vortexCrush=0;car.blockedByPlayer=false;car.queued=false;car.hold=0}
function updateWirtschaftswunderCar(car,dt){
 const site=wirtschaftswunderSite;
 if(car.vortexPhase==="approach"){
  const previousX=car.x,previousY=car.y,t=car.vortexT=Math.min(1,car.vortexT+dt/2.65),endX=site.x+site.radius*.92,endY=site.y+site.radius*.2;
  car.x=cubicPoint(car.vortexStartX,site.entryX+car.dir*90,site.x+site.radius*1.55,endX,t);car.y=cubicPoint(car.vortexStartY,car.vortexStartY-210,site.y+site.radius*1.05,endY,t);car.angle=Math.atan2(car.y-previousY,car.x-previousX);
  if(t===1){car.vortexPhase="spiral";car.vortexT=0;car.vortexAngle=.215;car.vortexSink=0}return
 }
 if(car.vortexPhase==="spiral"){
  const t=car.vortexT=Math.min(1,car.vortexT+dt/4.2),ease=t*t*(3-2*t),angle=car.vortexAngle+t*Math.PI*12+t*t*Math.PI*8,radius=site.radius*(.94*(1-ease)+.018),previousX=car.x,previousY=car.y;
  car.x=site.x+Math.cos(angle)*radius;car.y=site.y+Math.sin(angle)*radius;car.angle=Math.atan2(car.y-previousY,car.x-previousX);car.vortexSpin=angle;car.vortexSink=clamp((t-.52)/.48,0,1);car.vortexCrush=clamp((t-.72)/.28,0,1);
  if(t===1){car.vortexPhase="swallowed";car.vortexRespawn=1.15+Math.random()*.9;car.vortexSink=1;car.vortexImpact=++wirtschaftswunderImpact;playWirtschaftswunderCrush(car)}return
 }
 car.vortexRespawn-=dt;if(car.vortexRespawn>0)return;const spawnX=car.dir>0?TRAFFIC_MIN_X:TRAFFIC_MAX_X,clear=vehicleFullyOffMap(spawnX,car.laneY,car.dir>0?0:Math.PI)&&!vehicleCameraVisible(spawnX,car.laneY,car.dir>0?0:Math.PI)&&trafficCars.every(other=>other===car||other.lane!==car.lane||other.vortexPhase!=="road"||Math.abs(other.x-spawnX)>TRAFFIC_BRAKE_DISTANCE)&&!vehicleMotionBlocked(spawnX,car.laneY,{...car,x:spawnX,y:car.laneY,angle:car.dir>0?0:Math.PI},spawnX,car.laneY);if(!clear)return;
 car.x=spawnX;car.y=car.laneY;car.angle=car.dir>0?0:Math.PI;car.speed=70+Math.random()*25;car.vortexPhase="road";car.vortexT=0;car.vortexSink=0;car.vortexSpin=0;car.vortexCrush=0
}
function trafficGroundGap(car){
 let gap=Infinity;
 const check=(item,r)=>{if(item!==car&&Math.abs(item.y-car.y)<51+r)gap=Math.min(gap,trafficForwardGap(car,item.x)-94-r)};
 for(const item of policeVehicles)check(item,107);
 for(const item of police)check(item,14);
 for(const item of npcs)check(item,13);
 for(const item of props)if(!item.decorative&&(!item.stationFixture||item.active))check(item,propRadius(item));
 for(const item of normObjects)check(item,normObjectRadius(item));
 for(const item of trees)check(item,TREE_RADIUS);
 return gap
}
function updateTraffic(dt){
 for(const car of trafficCars){
  car.honkCooldown=Math.max(0,car.honkCooldown-dt);car.honkFlash=Math.max(0,car.honkFlash-dt);
  if(car.vortexPhase!=="road"){updateWirtschaftswunderCar(car,dt);continue}
  let queueGap=Infinity;for(const other of trafficCars)if(other!==car&&other.lane===car.lane&&other.vortexPhase==="road")queueGap=Math.min(queueGap,trafficForwardGap(car,other.x)-188);
  const playerGap=Math.abs(player.y-car.y)<51+player.r+6?trafficForwardGap(car,player.x)-94-player.r:Infinity,obstacleGap=Math.min(queueGap,playerGap,trafficGroundGap(car)),target=obstacleGap<TRAFFIC_BRAKE_DISTANCE?Math.max(0,(obstacleGap-TRAFFIC_STOP_GAP)*1.8):car.cruiseSpeed,rate=target<car.speed?310:car.acceleration;
  car.speed+=clamp(target-car.speed,-rate*dt,rate*dt);const intended=Math.max(0,car.speed*dt),entryGap=car.roadIndex===wirtschaftswunderSite.roadIndex?trafficForwardGap(car,wirtschaftswunderSite.entryX):Infinity,endGap=car.dir>0?TRAFFIC_MAX_X-car.x:car.x-TRAFFIC_MIN_X,spawnX=car.dir>0?TRAFFIC_MIN_X:TRAFFIC_MAX_X,wrapBlocked=endGap<=intended+.01&&(vehicleCameraVisible(car.x,car.y,car.angle)||vehicleCameraVisible(spawnX,car.y,car.angle)||vehicleCameraVisible(car.dir>0?TRAFFIC_MAX_X:TRAFFIC_MIN_X,car.y,car.angle)||vehicleMotionBlocked(spawnX,car.y,car,spawnX,car.y)),requested=Math.min(intended,Math.max(0,obstacleGap-TRAFFIC_STOP_GAP),entryGap,wrapBlocked?Math.max(0,endGap):Infinity);let advance=0;
  while(advance<requested){const step=Math.min(1,requested-advance),nextX=car.x+car.dir*step;if(responderBlocked(nextX,car.y,TRAFFIC_CAR_RADIUS,car,car.x,car.y))break;car.x=nextX;advance+=step}
  if(advance+.01<requested||wrapBlocked&&endGap<=advance+.01)car.speed=0;if(entryGap<=advance+.01){enterWirtschaftswunder(car);continue}if(car.dir>0?car.x>=TRAFFIC_MAX_X:car.x<=TRAFFIC_MIN_X){const wrappedX=car.x-car.dir*TRAFFIC_LANE_LENGTH;if(!wrapBlocked&&vehicleFullyOffMap(car.x,car.y,car.angle)&&vehicleFullyOffMap(wrappedX,car.y,car.angle)&&!vehicleCameraVisible(car.x,car.y,car.angle)&&!vehicleCameraVisible(wrappedX,car.y,car.angle)&&!vehicleMotionBlocked(wrappedX,car.y,car,wrappedX,car.y))car.x=wrappedX;else car.speed=0}
  const wasBlocked=car.blockedByPlayer;car.blockedByPlayer=playerGap<=queueGap+.01&&playerGap<TRAFFIC_BRAKE_DISTANCE;car.queued=advance+.01<intended||obstacleGap<TRAFFIC_BRAKE_DISTANCE;
  if(car.blockedByPlayer&&!wasBlocked){playTrafficHorn(car);shoutTrafficDriver(car);car.honkCooldown=1.1;car.hold=0}
  else if(car.blockedByPlayer&&car.speed<30){car.hold+=dt;if(car.honkCooldown===0){playTrafficHorn(car,true);car.honkCooldown=1.1+Math.random()*1.2}}else car.hold=0
 }
}
function nearestRailLocation(loop,x,y,staticItem=null){
 let cache;
 if(staticItem){
  // Only fixed scenery supplies an identity. Live bodies still project every
  // substep; changed scenery coordinates invalidate their exact result.
  const loops=nearestRailLocation.staticObstacles||(nearestRailLocation.staticObstacles=new WeakMap());
  cache=loops.get(loop);if(!cache)loops.set(loop,cache=new WeakMap());
  const previous=cache.get(staticItem);
  if(previous&&previous.x===x&&previous.y===y&&previous.samples===loop.samples)return previous.result;
 }
 let nearest=null,best=Infinity;for(const sample of loop.samples){const d=(sample.x-x)**2+(sample.y-y)**2;if(d<best){best=d;nearest=sample}}
 const result={progress:nearest.progress,distance:Math.sqrt(best)};
 if(cache)cache.set(staticItem,{x,y,samples:loop.samples,result});
 return result;
}
function signedRailSeparation(from,to,length){return wrapRailProgress(to-from+length/2,length)-length/2}
function startTrainBounce(a,b){
 if(a.reversePending||b.reversePending||a.collisionCooldown>0||b.collisionCooldown>0)return;
 for(const train of [a,b]){train.speed=0;train.bouncePause=TRAIN_BOUNCE_PAUSE;train.reversePending=true;train.collisionCooldown=1.35;train.queued=true;train.bump=1;train.incidentReason="collision";train.incidentUntil=performance.now()+22000}
}
function updateBorderTrains(dt){
 const groundObstacles=[{item:player,radius:player.r,player:true},...trafficCars.filter(item=>item.vortexPhase!=="swallowed").map(item=>({item,radius:107})),...policeVehicles.map(item=>({item,radius:107})),...police.map(item=>({item,radius:14})),...npcs.map(item=>({item,radius:13})),...props.map(item=>({item,radius:propRadius(item),static:true})),...normObjects.map(item=>({item,radius:normObjectRadius(item),static:true})),...trees.map(item=>({item,radius:TREE_RADIUS,static:true}))].filter(({item})=>item.x<900||item.y<900||item.x>WORLD.w-900||item.y>WORLD.h-900);let playerHolding=false;
 // Each train on a loop sees the same obstacle poses in this simulation substep.
 // Project once per loop; discard only obstacles outside the existing exact clearance.
 const obstaclesByLoop=new Map();
 for(const train of trains)if(!obstaclesByLoop.has(train.loopIndex)){
  const loop=railLoops[train.loopIndex],nearby=[];
  for(const obstacle of groundObstacles){const rail=nearestRailLocation(loop,obstacle.item.x,obstacle.item.y,obstacle.static?obstacle.item:null);if(rail.distance<TRAIN_CAR_HALF_WIDTH+obstacle.radius+6)nearby.push({...obstacle,progress:rail.progress})}
  obstaclesByLoop.set(train.loopIndex,nearby);
 }
 for(const train of trains){
  const loop=railLoops[train.loopIndex];train.collisionCooldown=Math.max(0,train.collisionCooldown-dt);if(train.bouncePause>0){train.bouncePause=Math.max(0,train.bouncePause-dt);if(train.bouncePause===0&&train.reversePending){train.dir*=-1;train.reversePending=false;train.speed=0}}
  train.chaos-=dt;if(train.chaos<=0){const event=Math.random();if(event<.55){train.pause=1.4+Math.random()*4.8;train.incidentReason="pause";train.incidentUntil=performance.now()+18000;}train.cruiseSpeed=train.baseSpeed*(.5+Math.random()*1.15);train.chaos=2.8+Math.random()*5.5}
  if(train.pause>0)train.pause=Math.max(0,train.pause-dt);else if(train.incidentReason&&performance.now()>train.incidentUntil)train.incidentReason="";
   let groundGap=Infinity,groundBlocker=null;for(const obstacle of obstaclesByLoop.get(train.loopIndex)){const forward=train.dir>0?wrapRailProgress(obstacle.progress-train.progress,loop.length):wrapRailProgress(train.progress-obstacle.progress,loop.length);const clearanceGap=forward-Math.max(0,obstacle.radius-player.r);if(forward<TRAIN_PLAYER_LOOKAHEAD&&clearanceGap<groundGap){groundGap=clearanceGap;groundBlocker=obstacle}}
  const blockedByGround=!!groundBlocker;train.blockedByPlayer=!!groundBlocker?.player;train.blockedByObstacle=blockedByGround&&!train.blockedByPlayer;if(train.blockedByPlayer)playerHolding=true;
  const target=train.bouncePause>0||train.pause>0||blockedByGround?0:train.cruiseSpeed,rate=target<train.speed?train.acceleration*3.2:train.acceleration;train.speed+=clamp(target-train.speed,-rate*dt,rate*dt);const intended=Math.max(0,train.speed*dt),groundAllowed=blockedByGround?Math.max(0,groundGap-TRAIN_PLAYER_STOP_GAP):Infinity,advance=Math.min(intended,groundAllowed);train.motion=train.dir*advance;train.queued=blockedByGround&&advance+0.01<intended
 }
 const contacts=[];
 for(let pass=0;pass<3;pass++)for(let i=0;i<trains.length;i++)for(let j=i+1;j<trains.length;j++){
  const a=trains[i],b=trains[j];if(a.loopIndex!==b.loopIndex)continue;const loop=railLoops[a.loopIndex],separation=signedRailSeparation(a.progress,b.progress,loop.length),distance=Math.abs(separation),nextSeparation=signedRailSeparation(a.progress+a.motion,b.progress+b.motion,loop.length),nextDistance=Math.abs(nextSeparation);if(nextDistance>=TRAIN_MIN_GAP||nextDistance>=distance)continue;const closure=distance-nextDistance,available=Math.max(0,distance-TRAIN_MIN_GAP),factor=closure>0?clamp(available/closure,0,1):0;a.motion*=factor;b.motion*=factor;a.queued=true;b.queued=true;if(!contacts.some(pair=>pair[0]===a&&pair[1]===b))contacts.push([a,b])
 }
 for(const [a,b] of contacts)startTrainBounce(a,b);
 for(const train of trains){const loop=railLoops[train.loopIndex];train.progress=wrapRailProgress(train.progress+train.motion,loop.length);train.bump=train.reversePending?Math.max(.45,train.bump-dt*.65):Math.max(0,train.bump-dt*3);syncTrainTransform(train)}
 const now=performance.now(),box=document.getElementById("police-bark");railHoldTimer=playerHolding?railHoldTimer+dt:Math.max(0,railHoldTimer-dt*2.5);
 if(playerHolding&&!playerHoldingLast)requestTrainAnnouncement(0,TRAIN_PLAYER_OBSTRUCTION_AUDIO,STIMULUS_PRIORITY.CRITICAL,"track");playerHoldingLast=playerHolding;
 if(railHoldTimer>1.15&&now>=railLawNextAt&&trainAudioContextAllowed()&&stationAtPlayer()&&trainIdleSeconds>=TRAIN_IDLE_SECONDS&&!stimulusBusy()&&box.hidden){railHoldTimer=0;railLawNextAt=now+13500;showWorldBark("BAHNAUFSICHT · AMTLICHER SPIELHINWEIS",railLawQuotes[railLawIndex++%railLawQuotes.length],true,"","law",{family:"train-obstruction",priority:STIMULUS_PRIORITY.CRITICAL,ambient:false,isEligible:()=>trainAudioContextAllowed()&&!!stationAtPlayer()&&trainIdleSeconds>=TRAIN_IDLE_SECONDS})}
}
function announceCurrentRule(speaker=null,manual=false){
 const wisdom=globalThis.StreetWisdom,now=performance.now()/1000;if(!wisdom||!state.started||state.modal||state.gameOver||window.BuergeramtLevel?.active||stimulusBusy()||hasStimulusFamily("rule"))return false;
 const person=speaker||wisdom.nearbySpeaker(npcs,player,now),definition=wisdom.definitions.find(row=>row.id===person?.wisdomId);
 if(!definition||person.arrested||person.lawPending||!npcs.includes(person)||dist(player.x,player.y,person.x,person.y)>180||(!manual&&now-(person.wisdomSpokeAt??-Infinity)<24))return false;
 const index=definition.ruleIndices[(person.wisdomRuleCursor||0)%definition.ruleIndices.length],clip=speechClip(`rule-${String(index+1).padStart(2,"0")}`),eligible=()=>state.started&&!state.modal&&!state.gameOver&&!window.BuergeramtLevel?.active&&!person.arrested&&!person.lawPending&&npcs.includes(person)&&dist(player.x,player.y,person.x,person.y)<=180;
 showWorldBark(person.name+" · REGEL DES AUGENBLICKS",clip.text,false,"","",{family:"rule",cameraActor:manual?person:null,candidateVoiceId:person.voiceId,actor:person,subtitle:clip.english,priority:manual?STIMULUS_PRIORITY.NEARBY:STIMULUS_PRIORITY.AMBIENT,ambient:!manual,isEligible:eligible,start:()=>{person.wisdomSpokeAt=performance.now()/1000;person.wisdomRuleCursor=(person.wisdomRuleCursor||0)+1;person.pause=Math.max(person.pause||0,clip.text.length*.045+1);state.rule=index;state.ruleTimer=0;updateHud()}});return true;
}
function cancelActorStimulus(actor){
 let removed=false;for(let i=stimulusQueue.length-1;i>=0;i--)if(stimulusQueue[i].actor===actor){stimulusQueue[i].actorSpeechStatus="cancelled";stimulusQueue.splice(i,1);removed=true}
 const item=activeStimulus;if(item?.actor!==actor)return removed;
 item.actorSpeechStatus="cancelled";item.cancelVoiceWait?.();clearTimeout(item.loadingTimer);clearTimeout(stimulusTimer);
  activeStimulus=null;if(window.speechSynthesis&&(speechSynthesis.speaking||speechSynthesis.pending))speechSynthesis.cancel();
  stopRecordedSpeech();item.distanceGain?.disconnect();clearSubtitle();hideWorldBark();
 stimulusTimer=setTimeout(()=>{for(let i=stimulusQueue.length-1;i>=0;i--)if(!stimulusEligible(stimulusQueue[i]))stimulusQueue.splice(i,1);if(stimulusQueue.length)pumpStimuli();else setAudioText()},AUDIO_MIX.REQUIRED_GAP_MS);return true
}
function removePoliceActor(actor){cancelActorStimulus(actor);const index=police.indexOf(actor);if(index<0)return false;police.splice(index,1);return true}
function clearPoliceActors(){for(const actor of police.slice())removePoliceActor(actor)}
function policeBark(force=false,offence="",actor=null){if(actor&&(!police.includes(actor)||("id" in actor)||actor.pickupCar||actor.voiceId!=="polizei-heinrich-wachtmeister"))return false;const now=performance.now(),region=state.region,lines=policeBarks[region]||policeBarks.germany;if(!force&&(now-(policeBark.last||0)<2300||hasStimulusFamily("police")))return false;const line=offence.includes("RASEN")||offence.includes("GRÜN")||offence.includes("FUSSBODEN")?lines[1]:nextVariant("police:"+region,lines),isEligible=()=>state.started&&!state.modal&&!state.gameOver&&state.region===region&&state.wanted>0&&(actor?police.includes(actor)&&!("id" in actor)&&!actor.pickupCar&&actor.voiceId==="polizei-heinrich-wachtmeister"&&dist(player.x,player.y,actor.x,actor.y)<400:force||police.some(p=>dist(player.x,player.y,p.x,p.y)<400));return showWorldBark("POLIZEI",line,true,"","",{family:"police",candidateVoiceId:"polizei-heinrich-wachtmeister",actor,priority:STIMULUS_PRIORITY.REACTIVE,ambient:true,isEligible,start:()=>policeBark.last=performance.now()})}
function jaywalkerBark(){if(hasStimulusFamily("jaywalker"))return;const person=nearestPedestrian();if(!person||person.arrested||person.wisdomId)return;const region=state.region,ownedLines=crowdReactiveBarks[person.voiceId]?.[region]?.jaywalker,lines=ownedLines||jaywalkerBarks[region]||jaywalkerBarks.germany,variantPool=ownedLines?`crowd-reactive:${person.voiceId}:${region}:jaywalker`:"jaywalker:"+region,line=nextVariant(variantPool,lines),item=typeof line==="string"?{text:line}:line;showWorldBark(person.name,item.text,true,"","",{family:"jaywalker",candidateVoiceId:person.voiceId,actor:person,subtitle:item.english,priority:STIMULUS_PRIORITY.REACTIVE,ambient:true,isEligible:()=>state.started&&!state.modal&&!state.gameOver&&state.region===region&&playerSurface()==="road"&&!person.arrested&&!person.lawPending&&npcs.includes(person)&&dist(player.x,player.y,person.x,person.y)<360})}
function pedestrianBark(n,surface="sidewalk"){
 if(n?.jwdRole)return false;
 if(n?.wisdomId)return announceCurrentRule(n);
 const now=performance.now();if(!n||now<(n.barkAt||0)||(pedestrianBark.last&&now-pedestrianBark.last<3200))return false;
 const region=state.region,archetype=crowdArchetypeById[n.archetype],personalizedLines=surface==="sidewalk"&&archetype?crowdCharacterBarks[n.voiceId]?.[region]:null,reactiveLines=(surface==="grass"||surface==="road")?crowdReactiveBarks[n.voiceId]?.[region]?.[surface]:null,lines=reactiveLines||personalizedLines|| (surface==="sidewalk"&&archetype?archetype.barks[region]:pedestrianBarks[region][surface]),family=archetype?`pedestrian:${archetype.id}:${region}:${surface}`:`pedestrian:${region}:${surface}`,variantPool=personalizedLines?`pedestrian-personalized:${n.voiceId}:${region}:${surface}`:family,line=nextVariant(reactiveLines?`crowd-reactive:${n.voiceId}:${region}:${surface}`:variantPool,lines),item=typeof line==="string"?{text:line}:line;n.barkAt=now+5600+Math.random()*2600;pedestrianBark.last=now;showWorldBark(n.name,item.text,item.urgent!==false,item.voiceId===n.voiceId?item.recording||"":"","",{family,candidateVoiceId:n.voiceId,actor:n,subtitle:item.english,priority:STIMULUS_PRIORITY.REACTIVE,ambient:true,isEligible:()=>state.started&&!state.modal&&!state.gameOver&&state.region===region&&dist(player.x,player.y,n.x,n.y)<Math.max(140,(n.audioRadius||NPC_COMPLAINT_DISTANCE)+48)});return true
}
function nearestPedestrian(maxDistance=360){let nearest=null,best=maxDistance;for(const n of npcs){if(n.special)continue;const d=dist(player.x,player.y,n.x,n.y);if(d<best){nearest=n;best=d}}return nearest}
function surfaceComplaint(surface){const n=nearestPedestrian();if(!pedestrianBark(n,surface)&&surface==="road")jaywalkerBark()}
const turf=createTurf([...grassAreas,schreber,policeGarden],
 [...walkways,...roads,...vehicleApproaches,...buildings,...jwdGardens.props.map(p=>p.collisionRect)],
 (x,y)=>x>=policeGarden.x&&y>=policeGarden.y&&x<=policeGarden.x+policeGarden.w&&y<=policeGarden.y+policeGarden.h&&onPoliceGardenPath(x,y));
// A cell is a four-blade tuft. A positive stamp records a footfall, a
// negative stamp is blight. Magnitude is always measured on the city clock.
function createTurf(rects,paving,onPolicePath){
 const plots=rects.map(rect=>{
  const {x,y,w,h}=rect,cols=Math.ceil(w/7),rows=Math.ceil(h/7);
  const cuts=paving.filter(p=>p.x<=x+w&&p.x+p.w>=x&&p.y<=y+h&&p.y+p.h>=y);
  const clear=(px,py)=>!cuts.some(p=>px>=p.x&&px<=p.x+p.w&&py>=p.y&&py<=p.y+p.h)&&!onPolicePath(px,py);
  return {rect,cols,rows,dx:w/cols,dy:h/rows,clear,deaths:new Float32Array(cols*rows),revision:0,front:[],next:[]};
 });
 const at=(x,y)=>plots.find(({rect:r})=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h);
 let pending=0,elapsed=0;
 function claim(p,i,j,stamp){
  const k=j*p.cols+i;
  if(p.deaths[k]||!p.clear(p.rect.x+(i+.5)*p.dx,p.rect.y+(j+.5)*p.dy))return;
  p.deaths[k]=stamp;
  (stamp>0?p.front:p.next).push(k);
  pending++;
 }
 function infect(p,i,j,stamp){
  if(i>=0&&i<p.cols&&j>=0&&j<p.rows)return claim(p,i,j,stamp);
  // Probe just over a shared edge. A gap or a corner cannot carry the rot.
  const x=p.rect.x+Math.max(-.001,Math.min(p.rect.w+.001,(i+.5)*p.dx));
  const y=p.rect.y+Math.max(-.001,Math.min(p.rect.h+.001,(j+.5)*p.dy));
  const q=at(x,y);
  if(q&&q!==p&&q.clear(x,y))claim(q,Math.floor((x-q.rect.x)/q.dx),Math.floor((y-q.rect.y)/q.dy),stamp);
 }
 return {plots,time:1,killed:0,nextNotice:0,nextCry:0,nextRally:0,
  advance(dt){
   this.time+=dt;
   if(!pending)return false;
   elapsed+=dt;
   const before=this.killed;
   while(elapsed>=.075&&pending){
    elapsed-=.075;
    pending=0;
    for(const p of plots){
     for(const k of p.front){
      const i=k%p.cols,j=Math.floor(k/p.cols);
      const stamp=-(this.time-elapsed+.3+.10*Math.sin(1.7*i+2.6*j));
      infect(p,i-1,j,stamp);infect(p,i+1,j,stamp);
      infect(p,i,j-1,stamp);infect(p,i,j+1,stamp);
     }
    }
    for(const p of plots){
     if(p.next.length)p.revision++;
     const empty=p.front;empty.length=0;p.front=p.next;p.next=empty;
    }
    this.killed+=4*pending;
   }
   if(!pending)elapsed=0;
   return this.killed!==before;
  },
  walk(fromX,fromY,x,y){
   if(x===fromX&&y===fromY)return false;
   const plot=at(x,y);
   if(!plot||!plot.clear(x,y))return false;
   const {rect,cols,rows,dx,dy,deaths}=plot;
   const col=Math.floor((x-rect.x)/dx),row=Math.floor((y-rect.y)/dy);
   if(deaths[row*cols+col])return false;
   const before=pending;
   for(let j=Math.max(0,row-5);j<=Math.min(rows-1,row+5);j++){
    for(let i=Math.max(0,col-5);i<=Math.min(cols-1,col+5);i++){
     const r2=(rect.x+(i+.5)*dx-x)**2+(rect.y+(j+.5)*dy-y)**2;
     if(r2<=640+150*Math.sin((j*cols+i)*57.17))claim(plot,i,j,this.time+r2*.00038);
    }
   }
   if(before===pending)return false;
   this.killed+=4*(pending-before);
   plot.revision++;
   return true;
  }
 };
}
function grassObituary(n,english){
 const charge=n<500?0:n<2000?1:n<5000?2:3;
 return english?[
  `LAWN MURDER · ${n} blades dead. All they wanted was to grow.`,
  `${n} blades dead. You saved a second. They lost spring.`,
  `${n} blades dead. The widows can identify your shoes.`,
  `${n} blades dead. You turned it into a Berlin dog park.`
 ][charge]:[
  `RASENMORD · ${n} Halme tot. Sie wollten doch nur wachsen.`,
  `${n} Halme tot. Sie sparen Sekunden. Sie kosten uns den Frühling.`,
  `${n} Halme tot. Die Witwen erkennen Ihre Schuhe wieder.`,
  `${n} Halme tot. Dank Ihnen ist das jetzt eine Berliner Hundewiese.`
 ][charge];
}
const lawnWitnesses=new Map();
function eligibleWitness(n){
 return n.crowd&&n.routeBounds&&!n.special&&!n.jwdRole&&!n.surveyRole&&!n.wisdomId&&
  !n.arrested&&!n.lawPending&&!n.lawRelease&&n!==state.quizApproach;
}
function gatherLawnWitnesses(){
 if(lawnWitnesses.size||neighborActivityActive()||turf.time<turf.nextRally)return;
 const distance=n=>dist(player.x,player.y,n.x,n.y);
 const nearby=npcs.filter(n=>eligibleWitness(n)&&distance(n)<=420).sort((a,b)=>distance(a)-distance(b)).slice(0,3);
 if(!nearby.length)return;
 turf.nextRally=turf.time+8;
 for(const [rank,n] of nearby.entries()){
  movePedestrian.invalidate(n);
  n.progressWindow=null;n.blockedTimer=0;
  const side=Math.sign(n.vx?n.x-player.x:n.y-player.y)||1;
  let offset=side*34;
  for(const w of lawnWitnesses.values())if(Math.sign(w.offset)===side)offset+=side*46;
  lawnWitnesses.set(n,{until:turf.time+6.5,callAt:turf.time+.38+rank*2.35,offset});
 }
}
function releaseLawnWitnesses(){
 for(const [n,w] of lawnWitnesses){
  if(turf.time<w.until&&eligibleWitness(n)&&npcs.includes(n)&&!neighborActivityActive()&&dist(n.x,n.y,player.x,player.y)<540)continue;
  movePedestrian.invalidate(n);
  lawnWitnesses.delete(n);
  if(turf.shouting?.actor===n)turf.shouting=null;
 }
}
function approachLawnWitness(n,dt){
 const witness=lawnWitnesses.get(n),b=n.routeBounds;
 const current=()=>lawnWitnesses.get(n)===witness&&eligibleWitness(n)&&!state.modal&&!state.gameOver&&
  !window.GermanyHUD?.paused&&dist(n.x,n.y,player.x,player.y)<460;
 if(!witness.called&&turf.time>=witness.callAt&&!hasStimulusFamily("rasenmord")&&current()){
  witness.called=true;
  // The sign shouts in capitals. Each witness owns a recorded German word.
  showWorldBark(n.name,"RASENMORD!",true,"","",{family:"rasenmord",priority:STIMULUS_PRIORITY.NEARBY,
   actor:n,candidateVoiceId:n.voiceId,voiceKey:n.voiceId,
   ambient:false,subtitle:"LAWN MURDER!",isEligible:current,
   start:()=>{turf.shouting={actor:n,until:turf.time+1.65}}});
 }
 if(updateCharacterReaction(n,dt))return;
 // Project the moving target onto this walker's own strip of pavement.
 // Independent offsets let witnesses flank the culprit without piling up.
 const x=n.x,y=n.y,dx=clamp(player.x+(n.vx?witness.offset:0),b.x+15,b.x+b.w-15)-x,
  dy=clamp(player.y+(n.vx?0:witness.offset),b.y+15,b.y+b.h-15)-y;
 const gap=Math.hypot(dx,dy),range=dist(player.x,player.y,x,y),pace=Math.min(86,gap*2.8);
 const step=Math.min(pace*dt,range-64);
 const turning=!streetMotionObserver?.ownsMovement?.(n)&&globalThis.TouristAnimations?.isTurning(n);
 if(gap>4&&step>0&&!turning&&!(witness.retryAt>turf.time)){
  // Keep the certified bypass through planted turns, even when the witness
  // is heading against their normal patrol. Move to the kerb on arrival.
  const along=n.vx?dx:dy,side=n.vx?dy:dx;
  if(Math.abs(along)>3){
   const sign=Math.sign(along),travel=sign*Math.min(step,Math.abs(along));
   const moved=n.vx?movePedestrian(n,travel,0,13,[sign,0]):movePedestrian(n,0,travel,13,[0,sign]);
   if(moved===false)witness.retryAt=turf.time+.35;
  }else{
   const across=Math.sign(side)*Math.min(step,Math.abs(side)),sx=n.vx?0:across,sy=n.vx?across:0;
   if(!responderBlocked(x+sx,y+sy,13,n,x,y))moveGroundResponder(n,sx,sy,13);
  }
 }
 const moved=dist(x,y,n.x,n.y);
 if(n.spriteKind){
  if(moved>.001)orientCrowdSprite(n,n.x-x,n.y-y);
  else if(turning)orientCrowdSprite(n,dx,dy);
  advanceSpriteGait(n,moved,npcSpriteAtlases[n.spriteKind],CROWD_GAIT_CYCLE_DISTANCE,dt);
 }
 if((gap<=5||range<=65)&&!witness.faced){
  witness.faced=true;
  const angle=Math.atan2(player.x-n.x,n.y-player.y);
  requestCharacterReaction(n,"look",{lookIndex:(Math.round(angle*8/Math.PI)+16)%16});
 }
}
function trampleGrass(dt,px,py){
 const spreading=turf.advance(dt);
 const fresh=turf.walk(px,py,player.x,player.y);
 if(turf.shouting&&turf.time>=turf.shouting.until)turf.shouting=null;
 if(lawnWitnesses.size)releaseLawnWitnesses();
 if(fresh)gatherLawnWitnesses();
 // Announce the first loss, then the settled tally. Never take the live
 // region back from a newer message just to revise a number.
 if(fresh||spreading)turf.settleAt=turf.time+.25;
 const settled=turf.settleAt&&turf.time>=turf.settleAt;
 if((fresh||settled||spreading&&turf.time>=turf.nextNotice)&&!state.neighborLevel){
  const update=(settled||spreading&&turf.time>=turf.nextNotice)&&turf.reported!==turf.killed&&document.getElementById("toast").textContent===turf.notice;
  if((fresh&&turf.time>=turf.nextNotice)||update){
   turf.reported=turf.killed;
   turf.notice=grassObituary(turf.killed,state.lang==="en");
   toast(turf.notice);
   turf.nextNotice=turf.time+2.3;
  }
 }
 if(settled)turf.settleAt=0;
 if(fresh&&turf.time>=turf.nextCry){
  turf.nextCry=turf.time+.32;
  playGrassCry();
 }
}
function playerSurface(){return onGardenGrass(player.x,player.y)?"grass":onRoad(player.x,player.y)&&!onCrossing(player.x,player.y)?"road":"sidewalk"}
function politicianDialogue(n){return politicianLines[n.politician]||[]}
function nextPoliticianLine(n){const lines=politicianDialogue(n);return lines.length?nextVariant("politician:"+n.politician,lines):""}
function merkelBehind(n){return (player.x-n.x)*(n.facingX||1)+(player.y-n.y)*(n.facingY||0)<-24}
function proximityAudioReady(n){
 const near=dist(player.x,player.y,n.x,n.y),radius=n.audioRadius||SPRITE_AUDIO_RADIUS,release=n.audioReleaseRadius||SPRITE_AUDIO_RELEASE_RADIUS;
 if(near>release){n.dialogueNearby=false;return false}
 if(near>=radius)return false;
 n.dialogueNearby=true;return true
}
function featuredSpriteEligible(n){const germanyOnly=n.special==="bayern"||n.special==="alice";return state.started&&!state.modal&&!state.gameOver&&(!germanyOnly||state.region==="germany")&&dist(player.x,player.y,n.x,n.y)<(n.audioRadius||SPRITE_AUDIO_RADIUS)}
function showFeaturedSpriteBark(n,family,item){
 const line=typeof item==="string"?{text:item}:item,now=performance.now();if(hasStimulusFamily(family)||now<(n.barkAt||0)||!line?.text||!featuredSpriteEligible(n))return false;if(!state.voiceOn)n.barkAt=now+Math.max(3200,Math.min(16000,line.text.length*42))+AUDIO_MIX.FEATURED_GAP_MS;
 showWorldBark(n.name,line.text,false,line.recording||"","",{family,actor:n,priority:STIMULUS_PRIORITY.FEATURED,ambient:false,isEligible:()=>featuredSpriteEligible(n),done:()=>{n.barkAt=performance.now()+AUDIO_MIX.FEATURED_GAP_MS}});return true
}
function featuredSpriteFamily(n){return n.special==="merkel"?"politician:merkel":n.special==="borderPourer"?"politician:merz":n.special}
function nearbyFeaturedSprite(){return npcs.find(n=>n.special&&featuredSpriteEligible(n))||null}
function innerMonologue(context,chance=1){
 const now=performance.now(),region=state.region,lines=innerMonologues[region]?.[context];if(!lines?.length||Math.random()>chance||now<(innerMonologue.nextAt||0)||hasStimulusFamily("inner-monologue"))return false;innerMonologue.nextAt=now+5500;const line=nextVariant("inner-monologue:"+region+":"+context,lines),deliver=()=>showWorldBark("SIE · INNERER MONOLOG",line,false,"","",{family:"inner-monologue",candidateVoiceId:player.voiceId,priority:STIMULUS_PRIORITY.REACTIVE,ambient:false,isEligible:()=>state.started&&!state.modal&&!state.gameOver&&state.region===region}),sprite=nearbyFeaturedSprite();if(sprite){if(!hasStimulusFamily(featuredSpriteFamily(sprite)))sprite.barkAt=0;setTimeout(deliver,320)}else deliver();return true
}
const FEATURED_GAIT_CYCLE_DISTANCE=41.6,CROWD_GAIT_CYCLE_DISTANCE=24;
function advanceSpriteGait(n,distance,atlas,cycleDistance=FEATURED_GAIT_CYCLE_DISTANCE,dt=0){
 if(atlas.tourist){
  if(n.special==="alice"){if(distance>.001&&n.spriteStepStart)TouristAnimations.request(n,n.x-n.spriteStepStart[0],n.y-n.spriteStepStart[1],atlas.tourist);else if(!TouristAnimations.isTurning(n)&&n.touristFacing){n.spriteRow=atlas.tourist.walks[n.touristFacing].row;n.spriteFlip=false}}
  return TouristAnimations.advance(n,distance,dt,atlas.tourist,cycleDistance)
 }
 if(!(distance>.001))return false;n.gaitDistance=(n.gaitDistance||0)+distance;n.spriteFrame=Math.floor((n.gaitDistance%cycleDistance)/cycleDistance*atlas.cols)%atlas.cols;return true
}
function holdFeaturedTurn(n,dx,dy,atlas,dt){
 if(!atlas.tourist)return false;TouristAnimations.request(n,dx,dy,atlas.tourist);
 if(!TouristAnimations.isTurning(n))return false;advanceSpriteGait(n,0,atlas,FEATURED_GAIT_CYCLE_DISTANCE,dt);return true
}
function updateMerkel(n,dt){
 const target=n.route[n.target],dx=target[0]-n.x,dy=target[1]-n.y,d=Math.hypot(dx,dy)||1,speed=38,beforeX=n.x,beforeY=n.y;n.facingX=dx/d;n.facingY=dy/d;if(!holdFeaturedTurn(n,dx,dy,npcSpriteAtlases.merkel,dt)){moveGroundResponder(n,n.facingX*speed*dt,n.facingY*speed*dt,13);
 if(!npcSpriteAtlases.merkel.tourist){if(Math.abs(dx)>Math.abs(dy))n.spriteRow=dx<0?1:2;else n.spriteRow=dy<0?3:4}advanceSpriteGait(n,Math.hypot(n.x-beforeX,n.y-beforeY),npcSpriteAtlases.merkel,FEATURED_GAIT_CYCLE_DISTANCE,dt);
 const progress=d-Math.hypot(target[0]-n.x,target[1]-n.y);if(d<10){n.blockedTimer=0;n.target=(n.target+(n.routeDirection||1)+n.route.length)%n.route.length}else{n.blockedTimer=progress>.01?0:(n.blockedTimer||0)+dt;if(n.blockedTimer>.55){n.blockedTimer=0;n.routeDirection=-(n.routeDirection||1);n.target=(n.target+n.routeDirection+n.route.length)%n.route.length}}}
 if(proximityAudioReady(n)&&!hasStimulusFamily("politician:merkel")&&performance.now()>=(n.barkAt||0)){const line=merkelBehind(n)?MERKEL_BEHIND_LINE:nextPoliticianLine(n);showFeaturedSpriteBark(n,"politician:merkel",line)}
}
function nextBayernClip(){return nextVariant("bayern",bayernClips)}
function bayernBark(n,force=false){const now=performance.now();if(!force&&(hasStimulusFamily("bayern")||now<(n.barkAt||0)||state.region!=="germany"))return false;const item=nextBayernClip();if(!force)return showFeaturedSpriteBark(n,"bayern",item);n.barkAt=now+9000;showWorldBark(n.name,item.text,false,item.recording,"",{family:"bayern",actor:n,cameraActor:n,priority:STIMULUS_PRIORITY.CRITICAL,ambient:false});return true}
function chooseBayernTarget(n,blockedSpot=-1){const links=bayernWaypoints[n.spot].links,alternatives=links.filter(spot=>spot!==blockedSpot);n.targetSpot=pick(alternatives.length?alternatives:blockedSpot<0?links:[n.spot])}
function updateBayern(n,dt){
 if(state.region==="germany"&&proximityAudioReady(n))bayernBark(n);
 if(n.hangTimer>0){n.hangTimer-=dt;n.spriteFrame=0;return}
 const target=bayernWaypoints[n.targetSpot],dx=target.x-n.x,dy=target.y-n.y,d=Math.hypot(dx,dy)||1,speed=STANDARD_SPRITE_WALK_SPEED,beforeX=n.x,beforeY=n.y;
 if(holdFeaturedTurn(n,dx,dy,npcSpriteAtlases.bayern,dt))return;
 if(d<7){n.spot=n.targetSpot;n.hangTimer=2+Math.random()*4;chooseBayernTarget(n);n.spriteFrame=2;return}
 moveGroundResponder(n,dx/d*speed*dt,dy/d*speed*dt,13);const progress=d-Math.hypot(target.x-n.x,target.y-n.y);n.blockedTimer=progress>.01?0:(n.blockedTimer||0)+dt;if(n.blockedTimer>.45){n.blockedTimer=0;chooseBayernTarget(n,n.targetSpot)}if(!npcSpriteAtlases.bayern.tourist)n.spriteRow=Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?0:2);advanceSpriteGait(n,Math.hypot(n.x-beforeX,n.y-beforeY),npcSpriteAtlases.bayern,FEATURED_GAIT_CYCLE_DISTANCE,dt)
}
function nextAliceClip(){return nextVariant("alice",aliceClips)}
function aliceBark(n,force=false){
 const now=performance.now();if(!force&&(hasStimulusFamily("alice")||now<(n.barkAt||0)||state.region!=="germany"))return false;const item=nextAliceClip();
 if(!force)return showFeaturedSpriteBark(n,"alice",item);n.barkAt=now+9000;showWorldBark(n.name,item.text,false,item.recording,"",{family:"alice",actor:n,cameraActor:n,priority:STIMULUS_PRIORITY.CRITICAL,ambient:false});return true
}
function updateAlice(n,dt){
 if(state.region==="germany"&&proximityAudioReady(n))aliceBark(n);
 if(npcSpriteAtlases.alice.tourist&&TouristAnimations.isTurning(n)){advanceSpriteGait(n,0,npcSpriteAtlases.alice,FEATURED_GAIT_CYCLE_DISTANCE,dt);return}
 n.spriteStepStart=[n.x,n.y];
 // The gap between dumpster and curb is too tight for a lateral pass.
 // Look one body ahead, plus the actual step for grazing contacts.
 const radius=aliceDumpster.orbitRadius,stride=ALICE_WALK_SPEED*dt;
 const blockedAt=travel=>{
  const angle=n.orbitAngle+travel/radius;
  return responderBlocked(aliceDumpster.x+Math.cos(angle)*radius,aliceDumpster.y+Math.sin(angle)*radius,13,n);
 };
 let direction=n.orbitDirection||1;
 if(blockedAt(direction*24)||blockedAt(direction*stride)){
  if(blockedAt(-direction*24)||blockedAt(-direction*stride)){advanceSpriteGait(n,0,npcSpriteAtlases.alice,FEATURED_GAIT_CYCLE_DISTANCE,dt);return}
  direction=-direction;
  n.orbitDirection=direction;
 }
 const beforeX=n.x,beforeY=n.y,angle=n.orbitAngle+direction*stride/radius;
 const dx=aliceDumpster.x+Math.cos(angle)*radius-n.x,dy=aliceDumpster.y+Math.sin(angle)*radius-n.y;
 const factor=Math.min(1,stride/(Math.hypot(dx,dy)||1));
 if(moveGroundResponder(n,dx*factor,dy*factor,13))n.orbitAngle=Math.atan2(n.y-aliceDumpster.y,n.x-aliceDumpster.x);
 n.spriteRow=direction*Math.cos(n.orbitAngle)>=0?0:1;
 advanceSpriteGait(n,Math.hypot(n.x-beforeX,n.y-beforeY),npcSpriteAtlases.alice,FEATURED_GAIT_CYCLE_DISTANCE,dt)
}
function updateBorderPourer(n,dt){
 const oldState=n.state,m=borderPourerSprite.tourist;let ready=true;
 if(m){const dx=n.state==="cross"||n.state==="frontPour"?0:n.dir,dy=n.state==="cross"?n.lane:n.state==="frontPour"?1:0;TouristAnimations.request(n,dx,dy,m);if(TouristAnimations.isTurning(n)){advanceSpriteGait(n,0,borderPourerSprite,FEATURED_GAIT_CYCLE_DISTANCE,dt);return}ready=n.touristFacing===n.touristRequested}

 const beforeX=n.x,beforeY=n.y;if(ready)n.stateTimer-=dt;
 if(n.state==="sideWalk"){
  moveGroundResponder(n,n.dir*68*dt,(BORDER_Y+n.lane*32-n.y)*Math.min(1,dt*7),13);if(!m){n.spriteRow=n.dir>0?1:3;n.spriteFlip=false}
  if(ready&&n.stateTimer<=0){n.state="sidePour";n.stateTimer=1.05;n.animTime=0}
 }else if(n.state==="sidePour"){
  moveGroundResponder(n,n.dir*44*dt,(BORDER_Y+n.lane*24-n.y)*Math.min(1,dt*8),13);if(!m){n.spriteRow=2;n.spriteFlip=n.dir<0}
  if(ready&&n.stateTimer<=0){n.lane*=-1;n.state="cross";n.stateTimer=.72;n.animTime=0}
 }else if(n.state==="cross"){
  moveGroundResponder(n,n.dir*26*dt,(BORDER_Y+n.lane*34-n.y)*Math.min(1,dt*6.5),13);if(!m){n.spriteRow=n.lane>0?0:4;n.spriteFlip=false}
  if(ready&&n.stateTimer<=0){n.state=n.lane<0?"frontPour":"sideWalk";n.stateTimer=n.lane<0?.95:1.25;n.animTime=0}
 }else if(n.state==="frontPour"){
  moveGroundResponder(n,n.dir*18*dt,(BORDER_Y-30-n.y)*Math.min(1,dt*8),13);if(!m){n.spriteRow=5;n.spriteFlip=false}
  if(ready&&n.stateTimer<=0){n.state="sideWalk";n.stateTimer=1.25;n.animTime=0}
 }
 const moved=Math.hypot(n.x-beforeX,n.y-beforeY);n.blockedTimer=moved>.01?0:(n.blockedTimer||0)+dt;if(n.blockedTimer>.55){n.blockedTimer=0;n.dir*=-1;n.lane*=-1;n.state="sideWalk";n.stateTimer=1.25}advanceSpriteGait(n,moved,borderPourerSprite,FEATURED_GAIT_CYCLE_DISTANCE,dt);
 if(n.x<=n.minX||n.x>=n.maxX){n.x=clamp(n.x,n.minX,n.maxX);n.dir*=-1;n.state="sidePour";n.stateTimer=.9;n.animTime=0}
 if(m&&ready&&!TouristAnimations.isTurning(n)&&oldState===n.state&&m.actions?.[n.state]){
  if(n.actionState!==n.state){n.actionState=n.state;n.actionElapsed=0;n.actionDuration=n.stateTimer+dt}
  n.actionElapsed+=dt;TouristAnimations.action(n,n.state,n.actionElapsed,n.actionDuration,m,FEATURED_GAIT_CYCLE_DISTANCE)
 }else if(oldState!==n.state||!m?.actions?.[n.state]){n.actionState=null;n.actionElapsed=0}
 if(state.wanted<2&&proximityAudioReady(n)&&!hasStimulusFamily("politician:merz")&&performance.now()>=(n.barkAt||0)){
  showFeaturedSpriteBark(n,"politician:merz",nextPoliticianLine(n));
 }
}
function softWarn(msg){if(state.neighborLevel)return;toast((state.lang==="en"?"WARNING · ":"VERWARNUNG · ")+msg);uiTone(520,.055,"square",.025)}
function addGermanness(amount,reason,comment=true){
 const before=state.germanness;state.germanness=clamp(state.germanness+amount,0,GERMANNESS_MAX);const sign=amount>0?"+":"";
 if(state.germanness===before){toast(reason+" · GERMANNESS "+state.germanness+"/"+GERMANNESS_MAX);return}
 particles.push({x:player.x,y:player.y,t:1.25,text:sign+amount+" GERMANNESS"});
 if(amount>0)flashGermannessGain();
 const reaction=amount>0?germannessVoice.gain:germannessVoice.loss;if(comment)showWorldBark("SIE · INNERER KOMMENTAR",reaction.text,amount<0,reaction.recording,"",{family:"quiz-result",candidateVoiceId:player.voiceId,priority:STIMULUS_PRIORITY.CRITICAL,ambient:false});
 if(!state.lawUnlocked&&before<LAW_POWER_THRESHOLD&&state.germanness>=LAW_POWER_THRESHOLD){
  state.lawUnlocked=true;if(state.neighborLevel){updateHud();return}queueNationalAnthem();uiTone(740,.12,"square",.04);setTimeout(()=>uiTone(988,.18,"square",.035),120);
  const prompt=document.getElementById("law-unlock-prompt");prompt.hidden=false;setTimeout(()=>prompt.hidden=true,6500);
  const instruction=state.region==="berlin"?"§-MACHT unlocked. Press § oder Q to quote ein Gesetz!":"§-MACHT freigeschaltet. Drücken Sie § oder Q, um ein Gesetz zu zitieren!";
  toast("GERMANNESS "+state.germanness+"/"+GERMANNESS_MAX+" · §-MACHT FREIGESCHALTET · § ODER Q DRÜCKEN");showWorldBark("§-AMT",instruction,true,"","",{family:"law",priority:STIMULUS_PRIORITY.CRITICAL,ambient:false});
 }else toast(reason+" · GERMANNESS "+sign+amount);
 updateHud();
}
function flashGermannessGain(){const app=document.getElementById("app");app.classList.remove("germanness-gain");void app.offsetWidth;app.classList.add("germanness-gain");clearTimeout(flashGermannessGain.t);flashGermannessGain.t=setTimeout(()=>app.classList.remove("germanness-gain"),760)}
function crossingBank(x,y,c){
 if(!c||onRoad(x,y))return 0;
 if(c.w>c.h)return y>=c.y&&y<=c.y+c.h?(x<c.x+c.w/2?-1:1):0;
 return x>=c.x&&x<=c.x+c.w?(y<c.y+c.h/2?-1:1):0;
}
function updateGermannessEvents(dt,mag,px,py){
 state.ampelClock+=dt;state.lawCooldown=Math.max(0,state.lawCooldown-dt);
 for(const light of trafficLights)light.green=Math.floor((state.ampelClock+light.phaseOffset)/6)%2===1;
 const roadNow=onRoad(player.x,player.y);
 if(!state.wasOnRoad&&roadNow){
  const crossingId=crossings.findIndex(c=>inRect(player.x,player.y,c)),entryBank=crossingBank(px,py,crossings[crossingId]);let approachLight=null,best=Infinity;
  for(const light of trafficLights)if(light.crossingId===crossingId){const d=dist(player.x,player.y,light.waitX,light.waitY);if(d<best){best=d;approachLight=light}}
  const cycle=approachLight?Math.floor((state.ampelClock+approachLight.phaseOffset)/6):-1,waitedAtRed=!!approachLight&&approachLight.green&&approachLight.waitedCycle===cycle-1&&approachLight.rewardCycle!==approachLight.waitedCycle;
  state.crossingRun={valid:entryBank!==0,crossingId,entryBank,signalGreen:!approachLight||approachLight.green,waitedAtRed,light:approachLight};if(approachLight&&!approachLight.green)toast("AMPEL ROT · WARTEN SIE AUF GRÜN")
 }
 if(roadNow&&state.crossingRun?.valid&&!inRect(player.x,player.y,crossings[state.crossingRun.crossingId]))state.crossingRun.valid=false;
 if(state.wasOnRoad&&!roadNow&&state.crossingRun?.valid&&state.crossingRun.signalGreen&&crossingBank(player.x,player.y,crossings[state.crossingRun.crossingId])===-state.crossingRun.entryBank&&state.ampelClock-state.crossRewardAt>4){const run=state.crossingRun,points=run.waitedAtRed?2:1;state.crossRewardAt=state.ampelClock;if(run.waitedAtRed)run.light.rewardCycle=run.light.waitedCycle;addGermanness(points,run.waitedAtRed?"ROTE AMPEL ABGEWARTET · BEI GRÜN GEQUERT":"ZEBRASTREIFEN BEI GRÜN BENUTZT")}
 if(!roadNow)state.crossingRun=null;state.wasOnRoad=roadNow;
 for(const light of trafficLights){const waiting=!light.green&&!roadNow&&mag<.05&&dist(player.x,player.y,light.waitX,light.waitY)<85;light.waitTime=waiting?light.waitTime+dt:0;if(light.waitTime>=1.5)light.waitedCycle=Math.floor((state.ampelClock+light.phaseOffset)/6)}
}
function lawPowerTarget(){
 const hx=Math.sin(player.facing),hy=Math.cos(player.facing);let target=null,best=Infinity;
 for(const n of npcs){
  if(n.special||n.arrested||n.lawPending||!n.crowd)continue;
  const dx=n.x-player.x,dy=n.y-player.y,ahead=dx*hx+dy*hy,side=Math.abs(dx*hy-dy*hx);
  if(ahead<=0||ahead>200||side>30+ahead*.3)continue;
  let clear=true;const steps=Math.ceil(Math.hypot(dx,dy)/8);
  for(let i=1;i<=steps;i++)if(groundStaticMotionBlocked(player.x+dx*i/steps,player.y+dy*i/steps,1,player.x+dx*(i-1)/steps,player.y+dy*(i-1)/steps)){clear=false;break}
  const score=(Math.hypot(dx,dy)<=player.r+13+8?-1000:0)+ahead+side*2;if(clear&&score<best){best=score;target=n}
 }
 return target
}
function useLawPower(){
 if(!state.started||state.modal||window.GermanyHUD?.paused||neighborActivityActive())return;if(!state.lawUnlocked){toast("§-MACHT AB "+LAW_POWER_THRESHOLD+"/"+GERMANNESS_MAX+" GERMANNESS");return}document.getElementById("law-unlock-prompt").hidden=true;if(state.lawCooldown>0){toast("§-MACHT NOCH "+Math.ceil(state.lawCooldown)+" SEKUNDEN IN BEARBEITUNG");return}
 if(policeVehicles.some(car=>car.lawPickup&&!car.retiring)){toast("ABHOLUNG NOCH IN BEARBEITUNG");return}
 const target=lawPowerTarget();if(!target){toast("KEINE ZUSTÄNDIGE PERSON DIREKT VOR IHNEN");return}
 const car=responseSpawn("car",0),pickup=nearestDrivingRoad(target.x,target.y);if(!car||!pickup){toast("STREIFENWAGEN WARTET AUF FREIE ZUFAHRT");return}
 const road=pickup.road;if(road.w>road.h)pickup.x=clamp(pickup.x+car.entryDir*90,road.x+103,road.x+road.w-103);else pickup.y=clamp(pickup.y+(Math.sign(target.y-horizontalRoads[car.roadIndex].y)||1)*90,road.y+103,road.y+road.h-103);
 const quote=nextLawPowerLine(),recording=speechClip(`law-${String(lastLawPowerLine+1).padStart(2,"0")}`).recording+"?v=20261012-short";state.lawCooldown=14;
 if(state.campaign){state.campaign.incident=null;state.campaign.authorized++;fileChanged()}
 state.wanted=0;state.wantedCooldown=0;state.offence="ZUSTÄNDIGKEIT ERFOLGREICH UMGELENKT";syncPoliceResponse();
 clearPoliceActors();target.lawPending=true;if(state.quizApproach===target){state.quizApproach=null;state.quizApproachQuestion=null}
 car.lawPickup={target,routeBounds:target.routeBounds,vx:target.vx,vy:target.vy,returnPath:[],parking:pickup,phase:"approach",officer:null};policeVehicles.push(car);
 hideWorldBark();speakRecorded(quote,recording,{family:"law",candidateVoiceId:player.voiceId,urgent:true,captionSpeaker:"ICH"});toast("§-MACHT AKTIV · "+target.name+" WIRD ABGEHOLT");updateHud();
}
function nextCitizenshipQuestion(){
 const question=peekCitizenshipQuestion();state.quizBag.pop();return question;
}
function peekCitizenshipQuestion(){
 if(!state.quizBag.length){state.quizBag=citizenshipQuestions.map((_,i)=>i);for(let i=state.quizBag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[state.quizBag[i],state.quizBag[j]]=[state.quizBag[j],state.quizBag[i]]}}
 return citizenshipQuestions[state.quizBag.at(-1)];
}
function quizQuestionForCharacter(character){
 peekCitizenshipQuestion();for(let i=state.quizBag.length-1;i>=0;i--){const q=citizenshipQuestions[state.quizBag[i]];if(character.categories.includes(quizQuestionCategory(q)))return q}return null;
}
function setQuizChoicesEnabled(enabled){document.querySelectorAll("#quiz-choices button").forEach(button=>button.disabled=!enabled)}
function showQuizPerson(person){
 const frame=document.querySelector(".quiz-portrait-frame"),image=document.getElementById("quiz-portrait");frame.classList.remove("missing");image.alt=person.alt||person.name;image.onload=()=>frame.classList.remove("missing");image.onerror=()=>frame.classList.add("missing");if(person.portrait)image.src=person.portrait;else{image.removeAttribute("src");frame.classList.add("missing")}
 document.getElementById("quiz-person-name").textContent=person.name;document.getElementById("quiz-person-title").textContent=person.title
}
function startCitizenshipQuiz(n){
 if(state.modal||state.dialogue||state.gameOver||state.quizQuestion||neighborActivityActive()||!npcs.includes(n)||!n.quizzer||n.arrested||n.lawPending)return false;
 const character=quizCharacterForActor(n);if(!character)return false;
 if(state.quizApproach&&state.quizApproach!==n)return false;
 const pending=state.quizApproach?state.quizApproachQuestion:quizQuestionForCharacter(character),bagIndex=pending?state.quizBag.indexOf(citizenshipQuestions.indexOf(pending)):-1;
 if(bagIndex<0||!character.categories.includes(quizQuestionCategory(pending)))return false;
 state.quizBag.splice(bagIndex,1);state.quizQuestion=pending;state.quizApproach=null;state.quizApproachQuestion=null;state.modal=true;state.quizNpc=n;
 // Only an encounter that actually opens earns the full cooldown.
 state.quizTimer=11+Math.random()*8;
 requestCharacterReaction(n,["working","waiting"]);
 stopSpeech(false);const q=state.quizQuestion,copy=state.region==="berlin"?berlinCitizenshipQuestions[q.source]:q,category=quizQuestionCategory(q),isDriving=q.type==="fahrschule",isGrammar=q.type==="grammar";state.quizCopy=copy;state.quizCharacter=character;const approaches=quizApproaches[state.region]||quizApproaches.germany,remark=nextVariant("quiz-approach:"+state.region,approaches),remarkIndex=approaches.indexOf(remark),context=quizContexts[category][state.region],prompt=remark+" "+context+" "+copy.question,subtitleSegments=[audioTextLibrary.pools.quizApproaches?.[remarkIndex]||remark,audioTextLibrary.quizContexts?.[category]||context,audioTextLibrary.questions?.[q.source]||copy.question],subtitle=subtitleSegments.join(" "),modal=document.getElementById("quiz-modal"),choices=document.getElementById("quiz-choices");
 showQuizPerson(character);document.getElementById("quiz-speaker").textContent="EINE FRAGE AN SIE";document.getElementById("quiz-source").textContent=isDriving?"FAHRSCHULE · "+q.source:isGrammar?"GRAMMATIK "+q.level+" · "+q.source:q.type==="technik"?"KUGELLAGER · "+q.source:"BAMF · AUFGABE "+q.source;document.getElementById("quiz-prompt").textContent=prompt;choices.innerHTML="";
 copy.choices.forEach((choice,index)=>{const button=document.createElement("button");button.type="button";button.dataset.answer=index;button.textContent=(state.region==="berlin"?"Choice ":"")+String.fromCharCode(65+index)+" · "+choice;button.disabled=true;choices.appendChild(button)});
 const token=state.quizVoiceToken=(state.quizVoiceToken||0)+1;
 const done=()=>{
  if(token!==state.quizVoiceToken||state.quizNpc!==n||state.quizQuestion!==q)return;
  setQuizChoicesEnabled(true);modal.hidden=false;
 };
 speak(prompt,{voiceKey:character.name,candidateVoiceId:character.voiceId,actor:n,
  masculine:character.fallbackSpriteKind==="towelMan",
  candidateSegments:[remark,context,copy.question],subtitleSegments,subtitle,
  done,family:"quiz",priority:STIMULUS_PRIORITY.CRITICAL,ambient:false});
 return true;
}
function answerCitizenshipQuiz(index){
 const q=state.quizQuestion,copy=state.quizCopy||q,character=state.quizCharacter,quizActor=state.quizNpc;if(!q)return;requestCharacterReaction(state.quizNpc,["review",index===q.answer?"jumping":"failed"]);state.quizVoiceToken=(state.quizVoiceToken||0)+1;document.getElementById("quiz-modal").hidden=true;state.modal=false;state.quizQuestion=null;state.quizCopy=null;state.quizNpc=null;state.quizCharacter=null;
  if(index===q.answer){uiTone(980,.1,"square",.04);addGermanness(1,"RICHTIG · "+(q.type==="fahrschule"?q.source:"AUFGABE "+q.source))}else{
   uiTone(170,.16,"sawtooth",.045);
   const topic=q.type==="fahrschule"?"traffic":q.type||"civic";
   const comments=character?.id&&quizCharacterLibrary.corrections?.[state.region]?.[topic];
   const result={family:"quiz-result",priority:STIMULUS_PRIORITY.CRITICAL,ambient:false};
   // Keep the original recording independent of the examiner voice lookup.
   if(state.voiceOn||!comments){
    const sting=speechClip("quiz-wrong-answer");
    showWorldBark("ENTTÄUSCHTER PRÜFUNGSBEAUFTRAGTER",sting.text,true,sting.recording,"",{...result,subtitle:sting.english});
   }
   if(comments){
    const feedback=nextVariant("quiz-result-"+state.region+"-"+topic,comments);
    showWorldBark(character.name+" · "+character.title,feedback.text,true,"","",{...result,actor:quizActor,candidateVoiceId:character.voiceId,subtitle:feedback.english});
   }
   // Silent barks share a single caption slot. Keep the quiz feedback visible.
   addGermanness(-1,"FALSCH · RICHTIG: "+copy.choices[q.answer],state.voiceOn);
  }
}
document.getElementById("quiz-choices").addEventListener("click",event=>{const button=event.target.closest("button[data-answer]");if(button&&!button.disabled)answerCitizenshipQuiz(Number(button.dataset.answer))});
function quizApproachPace(n){return Math.min(24,Math.max(14,Math.hypot(n.vx||0,n.vy||0)*1.4))}
function updateQuizEncounters(dt){
 if(neighborActivityActive()||state.modal||state.dialogue||state.gameOver||state.quizQuestion)return;
 if(state.quizApproach){const n=state.quizApproach,character=quizCharacterForActor(n),q=state.quizApproachQuestion;if(npcs.includes(n)&&n.quizzer&&!n.arrested&&!n.lawPending&&character&&q&&state.quizBag.includes(citizenshipQuestions.indexOf(q))&&character.categories.includes(quizQuestionCategory(q)))return;state.quizApproach=null;state.quizApproachQuestion=null}
 state.quizTimer-=dt;if(state.quizTimer>0)return;
 peekCitizenshipQuestion();const local=npcs.filter(n=>n.quizzer&&!n.arrested&&!n.lawPending&&quizCharacterForActor(n)&&dist(player.x,player.y,n.x,n.y)<=78+quizApproachPace(n)*(QUIZ_FOLLOW_MAX_SECONDS-2));
 const findPair=allowAsked=>{for(let i=state.quizBag.length-1;i>=0;i--){const question=citizenshipQuestions[state.quizBag[i]],category=quizQuestionCategory(question),candidates=local.filter(n=>(allowAsked||!n.quizAsked)&&quizCharacterForActor(n).categories.includes(category));if(candidates.length)return {question,candidates}}return null};
 let pair=findPair(false);if(!pair&&(pair=findPair(true)))for(const n of npcs)if(n.quizzer)n.quizAsked=false;
 if(pair){pair.candidates.sort((a,b)=>dist(player.x,player.y,a.x,a.y)-dist(player.x,player.y,b.x,b.y));state.quizApproach=pick(pair.candidates.slice(0,Math.min(6,pair.candidates.length)));state.quizApproachQuestion=pair.question;state.quizApproach.quizFollowTime=0}
 if(!pair)state.quizTimer=2+Math.random()*2;
}
function spawnPointVisible(x,y,padding,kind="officer"){if(window.Germany3D?.ready&&window.Germany3D.isWorldPointVisible)return window.Germany3D.isWorldPointVisible(x,y,padding,kind);const p=project(x,y);return p.x>=-padding&&p.x<=width+padding&&p.y>=-padding&&p.y<=height+padding}
function nearestDrivingRoad(x,y){let best=null,distance=Infinity;for(let index=0;index<roads.length;index++){const road=roads[index];if(road.localOnly)continue;const horizontal=road.w>road.h,marginX=horizontal?103:60,marginY=horizontal?60:103,px=clamp(x,road.x+marginX,road.x+road.w-marginX),py=clamp(y,road.y+marginY,road.y+road.h-marginY),d=dist(x,y,px,py);if(d<distance){distance=d;best={x:px,y:py,index,road}}}return best}
function vehicleOnRoad(x,y,angle=0){
 const allRoads=typeof vehicleApproaches==="undefined"?roads:[...roads,...vehicleApproaches],c=Math.cos(angle),s=Math.sin(angle),extX=Math.abs(c)*94+Math.abs(s)*51,extY=Math.abs(s)*94+Math.abs(c)*51,xs=[x-extX,x+extX],ys=[y-extY,y+extY],body={x,y,angle,halfLength:94,halfWidth:51};
 // Road edges partition the body bounds into cells with constant road membership.
 // SAT checks uncovered cells, including the concave corners between junction arms.
 for(const road of allRoads){for(const edge of [road.x,road.x+road.w])if(edge>x-extX&&edge<x+extX)xs.push(edge);for(const edge of [road.y,road.y+road.h])if(edge>y-extY&&edge<y+extY)ys.push(edge)}
 xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b);
 for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
  const w=xs[i]-xs[i-1],h=ys[j]-ys[j-1];if(w<1e-7||h<1e-7)continue;
  const cx=(xs[i]+xs[i-1])/2,cy=(ys[j]+ys[j-1])/2;
  if(!allRoads.some(road=>cx>=road.x&&cx<=road.x+road.w&&cy>=road.y&&cy<=road.y+road.h)&&orientedBodySeparation(body,{x:cx,y:cy,angle:0,halfLength:w/2,halfWidth:h/2})<-1e-7)return false;
 }
 return true
}
function policeDrivingTarget(car,x,y){
 const target=car.retiring?car.exitTarget:nearestDrivingRoad(x,y);if(!target)return{x:car.x,y:car.y};const current=roads[car.roadIndex]||nearestDrivingRoad(car.x,car.y)?.road;if(!current)return target;
 if(current===target.road)return target;
 const horizontal=current.w>current.h,targetHorizontal=target.road.w>target.road.h;let next=target.road;
 if(horizontal===targetHorizontal){let best=Infinity;for(const road of roads){if(road.localOnly||(road.w>road.h)===horizontal)continue;const coordinate=horizontal?road.x+road.w/2:road.y+road.h/2,travel=Math.abs((horizontal?car.x:car.y)-coordinate)+Math.abs((horizontal?target.x:target.y)-coordinate);if(travel<best){best=travel;next=road}}}
 const point=horizontal?{x:next.x+next.w/2,y:current.y+current.h/2,turnApproach:true}:{x:current.x+current.w/2,y:next.y+next.h/2,turnApproach:true};
 if(dist(car.x,car.y,point.x,point.y)<190){car.roadIndex=roads.indexOf(next);return policeDrivingTarget(car,x,y)}return point
}
function driveGroundVehicle(car,desiredSpeed,desiredSteer,dt){
 const current=car.driveSpeed||0,target=current*desiredSpeed<0?0:desiredSpeed,rate=Math.abs(target)<Math.abs(current)?240:90;car.driveSpeed=current+clamp(target-current,-rate*dt,rate*dt);car.steeringAngle=(car.steeringAngle||0)+clamp(clamp(desiredSteer,-.62,.62)-(car.steeringAngle||0),-1.4*dt,1.4*dt);
 const distance=car.driveSpeed*dt,turn=distance/105*Math.tan(car.steeringAngle),steps=Math.max(1,Math.ceil(Math.max((Math.abs(distance)+107*Math.abs(turn))/.8,Math.abs(turn)/.005))),step=distance/steps;let travelled=0;
 for(let i=0;i<steps;i++){const previousAngle=car.angle,rotation=step/105*Math.tan(car.steeringAngle),heading=previousAngle+rotation/2,nextX=car.x+Math.cos(heading)*step,nextY=car.y+Math.sin(heading)*step;car.angle+=rotation;if(vehicleMotionBlocked(nextX,nextY,car,car.x,car.y,previousAngle)){car.angle=previousAngle;car.driveSpeed=0;car.braking=true;break}car.x=nextX;car.y=nextY;travelled+=Math.abs(step)}return travelled
}
function policeDrivingClearance(car,limit,dir=1){for(let distance=4;distance<=limit;distance+=4)if(vehicleMotionBlocked(car.x+Math.cos(car.angle)*distance*dir,car.y+Math.sin(car.angle)*distance*dir,car,car.x,car.y))return Math.max(0,distance-4);return limit}
function groundResponsePoint(minDistance,range,radius,padding=110,kind="officer"){for(let attempt=0;attempt<24;attempt++){const a=Math.random()*Math.PI*2,start=minDistance+Math.random()*range;for(let step=0;step<48;step++){const d=start+step*180,x=clamp(player.x+Math.cos(a)*d,radius+12,WORLD.w-radius-12),rawY=player.y+Math.sin(a)*d,y=state.region==="berlin"?clamp(rawY,BORDER_Y+radius+8,WORLD.h-radius-12):clamp(rawY,radius+12,BORDER_Y-radius-8);if(spawnPointVisible(x,y,padding,kind)||responderBlocked(x,y,radius,null))continue;return{x,y,a}}}return null}
function responseSpawn(kind,index){
 if(kind==="car"){
  const entries=[];for(let roadIndex=0;roadIndex<horizontalRoads.length;roadIndex++){const road=horizontalRoads[roadIndex];for(const dir of [1,-1])entries.push({x:dir>0?TRAFFIC_MIN_X:TRAFFIC_MAX_X,y:road.y+road.h*(dir>0?.75:.25),angle:dir>0?0:Math.PI,roadBound:true,roadIndex,entryDir:dir})}entries.sort((a,b)=>dist(a.x,a.y,player.x,player.y)-dist(b.x,b.y,player.x,player.y));
  for(const candidate of entries){if(!vehicleFullyOffMap(candidate.x,candidate.y,candidate.angle)||vehicleCameraVisible(candidate.x,candidate.y,candidate.angle)||vehicleMotionBlocked(candidate.x,candidate.y,candidate))continue;return{...candidate,lifecycle:"entering",speed:205+state.wanted*16,driveSpeed:0,steeringAngle:0,blockedTime:0,reverseTime:0,hitCooldown:1+index*.2,index,orbit:Math.random()*Math.PI*2,avoid:index%2?1:-1,braking:false,passbyReady:true}}return null
 }
 const point=groundResponsePoint(620,240,10,220,"helicopter");if(!point)return null;const{x,y,a}=point;return{x,y,angle:a+Math.PI,speed:285,driveSpeed:0,hitCooldown:1+index*.2,reinforcement:5+index*2,phase:Math.random()*Math.PI*2,orbit:Math.random()*Math.PI*2,index,rotor:0,spotlight:false,braking:false,passbyReady:true}
}
function retirePoliceVehicle(car){
 if(car.retiring)return;car.retiring=true;car.lifecycle="retiring";let nearest=null,distance=Infinity;const headingY=Math.sin(car.angle),candidates=horizontalRoads.map((road,index)=>({road,index})),ahead=candidates.filter(({road})=>Math.abs(headingY)<.5||(road.y+road.h/2-car.y)*headingY>=-100);car.exitBackwards=ahead.length===0;
 for(const candidate of ahead.length?ahead:candidates){const d=Math.abs(car.y-candidate.road.y-candidate.road.h/2);if(d<distance){nearest=candidate;distance=d}}if(!nearest)return;
 const heading=car.angle+(car.exitBackwards?Math.PI:0),dir=Math.abs(Math.cos(heading))>.25?(Math.cos(heading)>=0?1:-1):(Math.sin(heading)>=0?-1:1);car.exitTarget={x:dir>0?TRAFFIC_MAX_X:TRAFFIC_MIN_X,y:nearest.road.y+nearest.road.h*(dir>0?.75:.25),road:nearest.road,index:nearest.index};
}
function finishPoliceExitRecovery(car){
 if(!car.retiring||!car.exitBackwards||!car.exitTarget)return false;const road=car.exitTarget.road,c=Math.cos(car.angle),s=Math.sin(car.angle),ex=Math.abs(c)*94+Math.abs(s)*51,ey=Math.abs(s)*94+Math.abs(c)*51;
 if(Math.abs(s)>.25||car.x-ex<road.x||car.x+ex>road.x+road.w||car.y-ey<road.y||car.y+ey>road.y+road.h)return false;
 // Once the complete car clears the junction, use its current nose direction. The signed driver brakes before changing gear.
 const dir=c>=0?1:-1;car.exitBackwards=false;car.reverseTime=0;car.blockedTime=0;car.braking=true;car.exitTarget={x:dir>0?TRAFFIC_MAX_X:TRAFFIC_MIN_X,y:road.y+road.h*(dir>0?.75:.25),road,index:car.exitTarget.index};return true;
}
function policeCarDoor(car,side,along=32){return{x:car.x+Math.cos(car.angle)*along-Math.sin(car.angle)*side*68,y:car.y+Math.sin(car.angle)*along+Math.cos(car.angle)*side*68}}
function pickupSegmentClear(actor,from,to,r){
 const steps=Math.max(1,Math.ceil(dist(from.x,from.y,to.x,to.y)/4));let x=from.x,y=from.y;
 for(let i=1;i<=steps;i++){const nx=from.x+(to.x-from.x)*i/steps,ny=from.y+(to.y-from.y)*i/steps;if(responderBlocked(nx,ny,r,actor,x,y))return false;x=nx;y=ny}return true
}
function pickupDetour(actor,target,r,stop){
 // ponytail: local 24-unit grid, 512 expansions; larger mazes wait instead of adding a world navigation service.
 const start={x:actor.x,y:actor.y,cost:0,key:"0,0",ix:0,iy:0},open=[start],costs=new Map([[start.key,0]]);
 for(let visited=0;open.length&&visited<512;visited++){
  open.sort((a,b)=>a.cost+dist(a.x,a.y,target.x,target.y)-b.cost-dist(b.x,b.y,target.x,target.y));const node=open.shift(),d=dist(node.x,node.y,target.x,target.y),end=d>stop?{x:target.x+(node.x-target.x)*stop/d,y:target.y+(node.y-target.y)*stop/d}:node;
  if(pickupSegmentClear(actor,node,end,r)){const route=[end];for(let p=node;p.parent;p=p.parent)route.unshift({x:p.x,y:p.y});return route}
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const ix=node.ix+dx,iy=node.iy+dy;if(Math.abs(ix)>24||Math.abs(iy)>24)continue;const key=ix+","+iy,cost=node.cost+Math.hypot(dx,dy)*24;if(cost>=(costs.get(key)??Infinity))continue;
   const next={x:start.x+ix*24,y:start.y+iy*24,ix,iy,key,cost,parent:node};if(!pickupSegmentClear(actor,node,next,r))continue;costs.set(key,cost);open.push(next)
  }
 }
 return null
}
function walkPickupActor(actor,target,speed,dt,r,stop=6){
 const d=dist(actor.x,actor.y,target.x,target.y),x=actor.x,y=actor.y;actor.pickupRetry=Math.max(0,(actor.pickupRetry||0)-dt);
 if(actor.pickupGoal&&dist(actor.pickupGoal.x,actor.pickupGoal.y,target.x,target.y)>24)actor.pickupRoute=null;
 if(d>stop+.5){
  let point=actor.pickupRoute?.[0]||target,dx=point.x-actor.x,dy=point.y-actor.y,length=Math.hypot(dx,dy),step=Math.min(length,speed*dt,actor.pickupRoute?Infinity:Math.max(0,d-stop)),next=length?{x:actor.x+dx/length*step,y:actor.y+dy/length*step}:actor;
  if(!pickupSegmentClear(actor,actor,next,r)){
   actor.pickupRoute=null;if(!actor.pickupRetry){actor.pickupRoute=pickupDetour(actor,target,r,stop);actor.pickupGoal={x:target.x,y:target.y};actor.pickupRetry=.8}
  }else if(length>.01){moveGroundResponder(actor,dx/length*step,dy/length*step,r);if(actor.pickupRoute&&dist(actor.x,actor.y,point.x,point.y)<2)actor.pickupRoute.shift()}
 }else actor.pickupRoute=null;
 const travelled=dist(x,y,actor.x,actor.y);actor.vx=(actor.x-x)/dt;actor.vy=(actor.y-y)/dt;
 if(travelled>.001){actor.facing=Math.atan2(actor.x-x,y-actor.y);actor.walkPhase=(actor.walkPhase||0)+travelled*.065}
 if(actor.spriteKind){orientCrowdSprite(actor,actor.x-x,actor.y-y);advanceSpriteGait(actor,travelled,npcSpriteAtlases[actor.spriteKind],CROWD_GAIT_CYCLE_DISTANCE,dt)}
 return d
}
function updateLawRelease(n,dt){
 const release=n.lawRelease;
 while(release.path.length>1&&dist(n.x,n.y,release.path[0].x,release.path[0].y)<1)release.path.shift();
 const goal=release.path[0];
 if(goal&&dist(n.x,n.y,goal.x,goal.y)>=1){walkPickupActor(n,goal,85,dt,13,0);return}
 if(goal&&!pedestrianRouteContains({...n,routeBounds:release.routeBounds},n.x,n.y,13)){
  moveGroundResponder(n,goal.x-n.x,goal.y-n.y,13);
  if(!pedestrianRouteContains({...n,routeBounds:release.routeBounds},n.x,n.y,13))return;
 }
 n.routeBounds=release.routeBounds;n.vx=release.vx;n.vy=release.vy;n.lawPending=false;n.lawRelease=null;n.pickupRoute=null;
}
function updateLawPickup(car,dt){
 const pickup=car.lawPickup;if(!pickup||car.retiring)return;
 const n=pickup.target;
 if(!npcs.includes(n)&&pickup.phase!=="return"){if(pickup.officer)removePoliceActor(pickup.officer);n.lawPending=false;retirePoliceVehicle(car);return}
 if(pickup.phase==="approach"){
  if(car.lifecycle==="entering"||dist(car.x,car.y,pickup.parking.x,pickup.parking.y)>65||Math.abs(car.driveSpeed||0)>3)return;
  const c=Math.cos(car.angle),s=Math.sin(car.angle),preferred=(-s*(n.x-car.x)+c*(n.y-car.y))>=0?1:-1;
  for(const [side,along] of [[preferred,32],[preferred,-32],[-preferred,32],[-preferred,-32]]){
   const door=policeCarDoor(car,side,along);if(responderBlocked(door.x,door.y,14,null))continue;
   const officer={...door,fullName:"Heinrich Wachtmeister",voiceId:"polizei-heinrich-wachtmeister",speed:145,barkAt:Infinity,pickupCar:car};pickup.side=side;pickup.officer=officer;pickup.phase="fetch";police.push(officer);break
  }
  return
 }
 const p=pickup.officer;
 if(pickup.phase==="fetch"){
  if(walkPickupActor(p,n,145,dt,14,30)<32){pickup.returnPath=[{x:n.x,y:n.y}];n.arrested=true;n.routeBounds=null;pickup.personAlong=((n.x-p.x)*Math.cos(car.angle)+(n.y-p.y)*Math.sin(car.angle))>=0?32:-32;pickup.phase="escort";toast(n.name+" · FESTGENOMMEN")}
 }else if(pickup.phase==="escort"){
  // Separated door positions retain body collision until boarding.
  const rear=policeCarDoor(car,pickup.side,pickup.personAlong),front=policeCarDoor(car,pickup.side,-pickup.personAlong*3);
  walkPickupActor(p,front,95,dt,14);
  walkPickupActor(n,rear,85,dt,13);
  const last=pickup.returnPath.at(-1);if(dist(n.x,n.y,last.x,last.y)>=8)pickup.returnPath.push({x:n.x,y:n.y});
  if(dist(n.x,n.y,rear.x,rear.y)<9&&dist(p.x,p.y,n.x,n.y)<170){npcs.splice(npcs.indexOf(n),1);
   if(state.campaign){state.campaign.removals.push({name:n.name,id:n.id,day:state.day});fileChanged()}
   car.passengerName=n.name;pickup.phase="return";pickup.boardingTime=.65}
 }else if(pickup.phase==="return"){
  pickup.boardingTime-=dt;const door=policeCarDoor(car,pickup.side,-pickup.personAlong);if(pickup.boardingTime>0||walkPickupActor(p,door,95,dt,14)>9)return;
  removePoliceActor(p);pickup.officer=null;pickup.phase="depart";retirePoliceVehicle(car);toast(car.passengerName+" · IM STREIFENWAGEN ABGEFÜHRT")
 }
}
function syncPoliceResponse(){
 const carCount=state.neighborLevel?0:POLICE_RESPONSE_CARS[state.wanted]||0,helicopterCount=state.neighborLevel?0:POLICE_RESPONSE_HELICOPTERS[state.wanted]||0;
 const active=policeVehicles.filter(car=>!car.retiring&&!car.lawPickup);for(let index=carCount;index<active.length;index++)retirePoliceVehicle(active[index]);
 for(let index=active.length;index<carCount;index++){const car=responseSpawn("car",index);if(!car)break;policeVehicles.push(car)}
 while(policeHelicopters.length<helicopterCount){const helicopter=responseSpawn("helicopter",policeHelicopters.length);if(!helicopter)break;policeHelicopters.push(helicopter)}
 if(policeHelicopters.length>helicopterCount)policeHelicopters.length=helicopterCount
}
function announcePoliceResponse(oldLevel,newLevel){
 if(oldLevel<4&&newLevel>=4)showWorldBark("POLIZEILICHE LUFTAUFSICHT",state.region==="berlin"?"Black helicopter approved. Der Rasenfall is now airborne!":"Schwarzer Hubschrauber genehmigt. Der Rasenfall wird nun aus der Luft bearbeitet!",true);
 else if(oldLevel<2&&newLevel>=2)showWorldBark("EINSATZLEITSTELLE",state.region==="berlin"?"Police car assigned. Please remain exactly where the lawn violation happened!":"Streifenwagen zugeteilt. Bitte verbleiben Sie exakt am Ort des Rasenverstoßes!",true)
}
function wanted(level,msg,instant){if(state.neighborLevel)return;const old=state.wanted;state.wanted=clamp(Math.max(state.wanted,level),0,5);state.offence=msg;state.wantedCooldown=14;const gained=state.wanted-old;if(instant||gained>0)spawnPolice(instant?Math.max(3,state.wanted):Math.min(4,gained+(state.wanted>=3?1:0)),true,msg);syncPoliceResponse();announcePoliceResponse(old,state.wanted);violationAlert(msg,state.wanted);toast(msg+" · "+state.wanted+" STERN"+(state.wanted===1?"":"E"));updateHud()}
function escalate(msg,amount=1,instant=false){wanted(Math.min(5,Math.max(1,state.wanted+amount)),msg,instant)}
function spawnPolice(n,announce=true,offence=""){if(state.neighborLevel)return;const count=Math.min(n,Math.max(0,14-police.length)),before=police.length;for(let i=0;i<count;i++){const point=groundResponsePoint(180,120,14);if(!point)break;police.push({...point,fullName:"Heinrich Wachtmeister",voiceId:"polizei-heinrich-wachtmeister",speed:105+state.wanted*12,barkAt:0,avoid:Math.random()<.5?-1:1})}if(announce&&police.length>before)policeBark(true,offence)}
function updatePoliceResponse(dt){
 syncPoliceResponse();
 for(const car of policeVehicles){
  if(car.lawPickup)updateLawPickup(car,dt);
  if(car.exitBackwards)finishPoliceExitRecovery(car);
  car.hitCooldown=Math.max(0,car.hitCooldown-dt);car.orbit+=dt*(.5+car.index*.08)*car.avoid;const velocity=Math.hypot(player.vx,player.vy),headingX=velocity>10?player.vx/velocity:Math.sin(player.facing),headingY=velocity>10?player.vy/velocity:Math.cos(player.facing),slot=(car.index-(policeVehicles.length-1)/2)*82,lead=155+Math.min(115,velocity*.62)+Math.abs(slot)*.12,playerDx=player.x-car.x,playerDy=player.y-car.y,playerDistance=Math.hypot(playerDx,playerDy)||1,orbitWobble=24;
  let targetX=player.x+headingX*lead-headingY*slot+Math.cos(car.orbit)*orbitWobble,targetY=player.y+headingY*lead+headingX*slot+Math.sin(car.orbit)*orbitWobble;if(velocity<10){const radius=175+car.index*24,targetAngle=car.orbit+car.index*2.1;targetX=player.x+Math.cos(targetAngle)*radius;targetY=player.y+Math.sin(targetAngle)*radius}if(playerDistance<92){targetX=player.x;targetY=player.y}
   const entering=car.lifecycle==="entering"&&!car.retiring,entryRoad=horizontalRoads[car.roadIndex];if(entering&&car.entryDir>0&&car.x>=entryRoad.x+120||entering&&car.entryDir<0&&car.x<=entryRoad.x+entryRoad.w-120)car.lifecycle="active";const pickupHolding=car.lawPickup&&!car.retiring&&car.lawPickup.phase!=="approach",route=entering?{x:car.entryDir>0?entryRoad.x+240:entryRoad.x+entryRoad.w-240,y:car.y}:policeDrivingTarget(car,car.lawPickup&&!car.retiring?car.lawPickup.parking.x:targetX,car.lawPickup&&!car.retiring?car.lawPickup.parking.y:targetY),dx=route.x-car.x,dy=route.y-car.y,d=Math.hypot(dx,dy)||1,desiredAngle=Math.atan2(dy,dx),driveHeading=car.angle+(car.exitBackwards?Math.PI:0),turn=Math.atan2(Math.sin(desiredAngle-driveHeading),Math.cos(desiredAngle-driveHeading)),alignment=Math.max(.15,Math.cos(turn)),cruise=pickupHolding||d<30?0:Math.min(car.speed,Math.max(0,(d-22)*1.4),route.turnApproach?Math.sqrt(8100+480*Math.max(0,d-190)):Infinity)*alignment,clearance=policeDrivingClearance(car,Math.max(80,(car.driveSpeed||0)**2/480+30),car.exitBackwards?-1:1),forwardSpeed=Math.min(cruise,Math.sqrt(480*Math.max(0,clearance-6))),reversing=!pickupHolding&&(car.exitBackwards||(car.reverseTime||0)>0),desiredSpeed=reversing?-55:forwardSpeed,steeringTarget=clamp(turn*1.6,-.62,.62)*(reversing?-1:1);car.reverseTime=Math.max(0,(car.reverseTime||0)-dt);car.braking=Math.abs(desiredSpeed)<Math.abs(car.driveSpeed||0);const requested=Math.abs(car.driveSpeed||0)*dt,travelled=driveGroundVehicle(car,desiredSpeed,steeringTarget,dt);car.blockedTime=!reversing&&d>45&&(clearance<12||requested>.01&&travelled<requested*.25)?(car.blockedTime||0)+dt:0;if(car.blockedTime>.7){car.reverseTime=1.2;car.blockedTime=0;car.braking=true}const contactDx=player.x-car.x,contactDy=player.y-car.y,contactDistance=Math.hypot(contactDx,contactDy)||1;if(contactDistance<190&&car.passbyReady){car.passbyReady=false;playPolicePassby(car)}else if(contactDistance>330)car.passbyReady=true;
   if(state.wanted>=3&&!car.retiring&&!car.lawPickup&&vehicleBodyDistance(player.x,player.y,car)<player.r+4&&car.hitCooldown===0){car.hitCooldown=2.15;pushPlayer(contactDx/contactDistance*105,contactDy/contactDistance*105);player.energy=Math.max(12,player.energy-(8+state.wanted*3));particles.push({x:player.x,y:player.y,t:1,text:"POLIZEILICHE VERDRÄNGUNG"});if(performance.now()>(car.barkAt||0)){car.barkAt=performance.now()+4300;showWorldBark("STREIFENWAGEN",state.region==="berlin"?"Administrative contact! Bitte resist the Motorhaube less!":"Verwaltungskontakt! Bitte leisten Sie der Motorhaube weniger Widerstand!",true)}toast(state.lang==="en"?"POLICE VEHICLE IMPACT · ENERGY REDUCED":"STREIFENWAGENKONTAKT · ENERGIE VERRINGERT")}
 }
 for(let index=policeVehicles.length-1;index>=0;index--){const car=policeVehicles[index];if(car.retiring&&vehicleFullyOffMap(car.x,car.y,car.angle)&&!vehicleCameraVisible(car.x,car.y,car.angle))policeVehicles.splice(index,1)}
 const grass=onGardenGrass(player.x,player.y);
 for(const helicopter of policeHelicopters){
  helicopter.rotor+=dt*17;helicopter.reinforcement-=dt;const tx=player.x+Math.cos(helicopter.phase)*220,ty=player.y+Math.sin(helicopter.phase)*170,dx=tx-helicopter.x,dy=ty-helicopter.y,d=Math.hypot(dx,dy)||1,step=Math.min(d,helicopter.speed*dt);helicopter.angle=Math.atan2(dy,dx);helicopter.x+=dx/d*step;helicopter.y+=dy/d*step;helicopter.spotlight=state.wanted>=4&&dist(player.x,player.y,helicopter.x,helicopter.y)<430;
  if(helicopter.spotlight&&grass){player.energy=Math.max(12,player.energy-dt*(state.wanted===5?4.2:2.8));if(helicopter.reinforcement<=0){helicopter.reinforcement=7.5+Math.random()*3;spawnPolice(1,false);particles.push({x:player.x,y:player.y,t:1.2,text:"LUFTAUFSICHT · VERSTÄRKUNG"})}}
 }
}
function updateHud(){
 if(state.campaign){
  const clock=state.day+' · '+campaign.time(state.minutes),day=document.getElementById('day');
  if(day.textContent!==clock)day.textContent=clock;
 }
 const activeParking=!jwd.tour&&inParkingDistrict()&&parkingSurvey.phase(parkingProgress)!=='member';
 const signature=JSON.stringify([state.campaign?.revision,jwd.tour?.island,state.neighborLevel,state.wanted,state.offence,state.lang,state.mission,jwd.allocated,jwd.visited,jwd.met.size,activeParking?parkingProgress:null,jwd.tour?.id,jwd.tour?.stop,jwd.tour?.phase,state.stadtbild,Math.round(player.energy),state.forms,state.pfand,state.day,state.rule,state.germanness,state.lawUnlocked,Math.ceil(state.lawCooldown),[...state.wurstBadges]]);if(updateHud.previous===signature)return;updateHud.previous=signature;
 document.getElementById("app").classList.toggle("neighbor-level",state.neighborLevel);
 const stars=document.getElementById("stars"),wantedBox=document.querySelector(".wanted");stars.innerHTML="";wantedBox.classList.toggle("hot",state.wanted>0);
 for(let i=0;i<5;i++){const s=document.createElement("span");s.className="star"+(i<state.wanted?" active":"");s.textContent="★";stars.appendChild(s)}
 document.getElementById("offence").textContent=state.lang==="en"?(state.wanted?"ACTIVE VIOLATION FILE":"FILE STATUS: UNREMARKABLE"):state.offence;
 const m=activeParking?parkingMission():currentMission(),frac=state.mission/missions.length+(state.mission===5?state.stadtbild/3/missions.length:0);document.getElementById("mission-title").textContent=localize(m.title);document.getElementById("mission-text").textContent=localize(m.text);document.getElementById("mission-progress").style.width=Math.min(100,frac*100)+"%";
 document.getElementById("energy").textContent=Math.round(player.energy);document.getElementById("forms").textContent=state.forms;document.getElementById("pfand").textContent=state.pfand;if(state.campaign)paper.file(state,jwd,activeParking?campaign.survey(parkingSurvey,parkingProgress):null);else document.getElementById("day").textContent=state.day+"/3";
 const r=rules[state.rule%rules.length];document.getElementById("rule-id").textContent=r[0];document.getElementById("rule-text").textContent=localize(r[1]);
 const fill=document.getElementById("germanness-fill"),power=document.getElementById("law-power"),lawButton=document.getElementById("law-action"),germannessPercent=state.germanness/GERMANNESS_MAX*100;fill.style.height=germannessPercent+"%";fill.style.setProperty("--germanness",germannessPercent+"%");fill.style.filter="grayscale("+(100-germannessPercent)+"%) saturate("+(.25+germannessPercent*.0075)+")";fill.parentElement.setAttribute("aria-valuenow",state.germanness);document.getElementById("germanness-value").textContent=state.germanness+"/"+GERMANNESS_MAX;power.textContent=state.lawUnlocked?(state.lawCooldown>0?"§ IN BEARBEITUNG · "+Math.ceil(state.lawCooldown)+"s":"§ / Q · GESETZ ZITIEREN"):"§-MACHT AB "+LAW_POWER_THRESHOLD+"/"+GERMANNESS_MAX;lawButton.disabled=state.neighborLevel||!state.lawUnlocked;lawButton.title=power.textContent;renderWurstBadges();
}
function openDialogue(speaker,lines,portrait,done,voiceId="",subtitles,roaming=false,automatic=false,actor=null,options=null){
 options=options||{};
 if(state.dialogueData?.jwdTourId&&jwd.tour&&speaker!==jwd.tour.actor.name&&speaker!==jwd.child?.name)cancelJwdTour();
 stopSpeech(false);
 // Spoken information lives on the caption rail. Keep deliberate page turns,
 // actual choices and the existing timed/locked sequences under their owners.
 const autoAdvance=!automatic&&!roaming&&!options.locked&&!options.actionLabel&&!["DE","DEK","GP"].includes(portrait);
 state.modal=!!options.locked||!roaming&&!automatic;
 state.dialogue=true;
 state.dialogueData={speaker,lines,portrait:portrait||"§",done,voiceId,subtitles,i:0,roaming,automatic,autoAdvance,actor,lineAge:0,lineComplete:false,...options};
 renderDialogue();
}
function setDialogueVoiceBusy(busy){state.dialogueVoiceBusy=busy;document.getElementById("dialogue-next").disabled=false;document.getElementById("dialogue-speak").disabled=busy}
function speakDialogueLine(line,start){
 const dialogue=state.dialogueData,lineIndex=dialogue?.i,ticket=dialogue&&state.characterSpeaker?.jwdRole?neighborDialogueTicket(dialogue,line):null;
 if(ticket){
  dialogue.neighborTicket=ticket;
  if(ticket.status!=='issued'){
   if(ticket.owner===dialogue&&ticket.lineIndex===lineIndex)return;
   state.dialogueVoiceToken=(state.dialogueVoiceToken||0)+1;setDialogueVoiceBusy(false);
   dialogue.lineComplete=true;dialogue.captionFallback=ticket.status!=='finished';dialogue.lineAge=ticket.status==='finished'?Infinity:0;
   if(dialogue.captionFallback&&!dialogue.autoAdvance)document.getElementById('dialogue').hidden=false;
   return;
  }
  ticket.status='queued';
 }
 state.neighborSpeechTime=0;
 const token=state.dialogueVoiceToken=(state.dialogueVoiceToken||0)+1,speaker=dialogue?.speaker||'',voiceId=dialogue?.voiceId||'',masculine=speaker.startsWith('FRIEDRICH MERZ')||speechCatalog.voices?.[voiceId]?.gender==='male';
 const eligible=()=>token===state.dialogueVoiceToken&&state.dialogue&&state.dialogueData===dialogue&&dialogue.i===lineIndex&&(!ticket||ticket.status==='queued'||ticket.status==='started');
 const done=delivery=>{if(!eligible())return;if(dialogue.locked&&(!delivery||delivery.subtitleMode!=='recorded'||!delivery.speechStarted))dialogue.captionFallback=true;if(ticket)ticket.status='finished';setDialogueVoiceBusy(false);dialogue.lineComplete=true};
 const options={start:delivery=>{if(!eligible()||ticket?.status==='started')return;if(dialogue.locked&&delivery?.subtitleMode==='silent'){dialogue.captionFallback=true;dialogue.lineAge=0}if(ticket)ticket.status='started';start?.()},done,isEligible:eligible,cueToken:token,actor:dialogue?.actor,subtitle:dialogue?.subtitles?.[lineIndex],family:'dialogue',priority:STIMULUS_PRIORITY.CRITICAL,ambient:false};
 setDialogueVoiceBusy(state.voiceOn);
 if(speaker.startsWith('ANGELA MERKEL'))speakMerkelLine(line,options);else if(speaker.startsWith('FRIEDRICH MERZ'))speakMerzLine(line,options);else speak(line,{...options,masculine,voiceKey:speaker,candidateVoiceId:voiceId});
}
function renderDialogue(){
 const d=state.dialogueData,line=d.lines[d.i],borderMan=d.speaker.startsWith("FRIEDRICH MERZ"),memorial=d.portrait==="DEK"||d.portrait==="GP",welcome=d.portrait==="DE",dialogue=document.getElementById("dialogue"),newLine=d.renderedLineIndex!==d.i;if(newLine){d.renderedLineIndex=d.i;d.lineAge=0;d.lineComplete=false;d.captionFallback=false}
 const controlsHidden=d.automatic||d.autoAdvance;document.getElementById("dialogue-next").hidden=controlsHidden;document.getElementById("dialogue-speak").hidden=controlsHidden;
 dialogue.classList.toggle("automatic",!!d.automatic);dialogue.classList.toggle("locked",!!d.locked);dialogue.classList.toggle("memorial",memorial);dialogue.classList.toggle("welcome",welcome);
 if(newLine||!d.neighborTicket)dialogue.hidden=d.autoAdvance||d.roaming||state.voiceOn&&!welcome&&!d.captionFallback&&!d.locked;
 document.getElementById("speaker").textContent=d.speaker;document.getElementById("portrait").textContent=d.portrait;document.getElementById("dialogue-text").textContent=line;
 document.getElementById("dialogue-next").textContent=d.actionLabel|| (welcome?(state.lang==="en"?"NEXT":"WEITER"):d.i===d.lines.length-1?(state.lang==="en"?"UNDERSTOOD":"VERSTANDEN"):(state.lang==="en"?"CONTINUE":"WEITER"));
 document.getElementById("voice-state").textContent=state.voiceOn?(memorial?(d.portrait==="GP"?"KOSTENTAFEL · BAU + WACHSCHUTZ":"HISTORISCHER TEXT · DEUTSCH"):borderMan?"COMPUTERSTIMME · MÄNNLICH · NUR DEUTSCH":state.region==="berlin"?"COMPUTERSTIMME · DENG-LISCH":"COMPUTERSTIMME · NUR DEUTSCH"):(state.lang==="en"?"VOICE OFF":"STIMME AUS");if(memorial)dialogue.scrollTop=0;if(welcome)document.querySelector(".dialogue-copy").scrollTop=0;
 if(d.autoAdvance&&!line?.trim()){d.lineComplete=true;return}
 speakDialogueLine(line,()=>{if(!d.roaming&&!d.autoAdvance)dialogue.hidden=false})
}
function nextDialogue(fromClock=false,dismiss=false){if(!state.dialogue)return;const locked=state.dialogueData;if(locked?.locked&&(!fromClock||!((locked.lineComplete||!state.voiceOn||locked.captionFallback)&&locked.lineAge>=dialogueReadingSeconds(locked))))return;if(state.dialogueData?.portrait==="DE")window.GermanyHUD?.stopWelcomeFax?.();if(state.dialogueVoiceBusy){state.dialogueVoiceToken=(state.dialogueVoiceToken||0)+1;stopSpeech();setDialogueVoiceBusy(false)}else if(textOnlyBark&&textOnlyBark.cueToken===state.dialogueVoiceToken){state.dialogueVoiceToken=(state.dialogueVoiceToken||0)+1;hideWorldBark()}const d=state.dialogueData;d.i++;if(!dismiss&&d.i<d.lines.length){renderDialogue();return}document.getElementById("dialogue").hidden=true;state.dialogue=false;state.modal=false;if(state.characterSpeaker){requestCharacterReaction(state.characterSpeaker,"review");state.characterSpeaker=null}if(d.done)d.done()}document.getElementById("dialogue-next").onclick=nextDialogue;
document.getElementById("dialogue-speak").onclick=()=>{if(state.dialogue&&!state.dialogueVoiceBusy)speakDialogueLine(state.dialogueData.lines[state.dialogueData.i])};
function showForm(type,annex=null){if(state.gameOver||missions[state.mission]?.form!==type)return;state.activeForm={type,mission:state.mission,annex};
 if(state.campaign){
  const receipt=state.activeForm,defer=document.getElementById('form-defer');
  defer.hidden=false;
  defer.onclick=()=>{
   if(state.gameOver||state.activeForm!==receipt)return;
   state.activeForm=null;state.modal=false;
   document.getElementById('form-modal').hidden=true;
   leaveIndoorBuilding();updateHud();
  };
 }
 const def=forms[type],en=formEnglish[type];state.modal=true;document.getElementById("form-modal").hidden=false;document.getElementById("form-code").textContent=def.code;document.getElementById("form-title").textContent=state.lang==="en"&&en?en[0]:def.title;document.getElementById("form-subtitle").textContent=state.lang==="en"&&en?en[1]+" Official field labels remain in German, naturally.":def.subtitle;document.getElementById("form-error").textContent="";const wrap=document.getElementById("form-fields");wrap.innerHTML="";for(const f of def.fields){if(f[0]==="check"){const lab=document.createElement("label");lab.className="check";const inp=document.createElement("input");inp.type="checkbox";inp.required=true;const span=document.createElement("span");span.textContent=f[1];lab.append(inp,span);wrap.append(lab);continue}const lab=document.createElement("label");lab.className="field";const title=document.createElement("span");title.textContent=f[1];lab.append(title);if(f[0]==="select"){const sel=document.createElement("select");sel.required=true;const empty=document.createElement("option");empty.value="";empty.textContent=state.lang==="en"?"PLEASE SELECT / BITTE AUSWÄHLEN":"BITTE AUSWÄHLEN";sel.append(empty);for(const o of f[2]){const op=document.createElement("option");op.value=o;op.textContent=o;sel.append(op)}lab.append(sel)}else{const inp=document.createElement("input");inp.required=true;inp.autocomplete="off";lab.append(inp)}wrap.append(lab)}document.getElementById("bureaucracy-form").dataset.type=type}
let anmeldungAwarded=false;try{anmeldungAwarded=localStorage.getItem("germany-anmeldung-v1")==="1"}catch{}
function renderAnmeldungBadge(){const badge=document.getElementById("anmeldung-badge"),medal=document.getElementById("anmeldung-medal");badge.hidden=medal.hidden=!anmeldungAwarded;badge.textContent=state.lang==="en"?"✓ ANMELDUNG COMPLETED":"✓ ANMELDUNG ABGESCHLOSSEN";medal.title=state.lang==="en"?"Form A38 award · officially registered":"Formular A38 Auszeichnung · amtlich gemeldet"}
function awardAnmeldung(result){if(jwd.allocated)return;result??={};
 if(state.campaign)Object.assign(state.campaign,{ticket:true,displayName:result.name||"Antragsteller",housing:result.housing||'presented',detours:result.detours||0,
  call:({'silenced':'stumm','declined':'abgelehnt','missed':'verpasst','hung-up':'aufgelegt','answered-hidden':'weggelegt','explained':'Abbruch erklärt','corrected':'Abbruch berichtigt'})[result.callDisposition]||'stumm',
  interruptedCalls:result.interruptedCalls||0});
 allocateJwdHome();addGermanness(3,"ANMELDUNG · AMTLICH GEMELDET");anmeldungAwarded=true;try{localStorage.setItem("germany-anmeldung-v1","1")}catch{}renderAnmeldungBadge();toast(state.lang==="en"?"ANMELDUNG COMPLETED · HOME ALLOCATED IN JWD":"ANMELDUNG ABGESCHLOSSEN · HAUS IN JWD ZUGEWIESEN")}
renderAnmeldungBadge();
function anmeldungNeighborhoodMonologue(){openDialogue("INNERER MONOLOG",["Ja, jetzt bin ich officially gemeldet! Dann schauen wir mal, wie meine neighborhood eigentlich so ist. Vielleicht sind meine Nachbarn ja nett!"],"DE",updateHud,"",["Yeah, now that I am officially registered, let us see what my neighborhood is actually like. Maybe my neighbors are nice!"])}
function showAmtDirectResult(title,copy){const card=document.getElementById("amt-direct-result");document.getElementById("amt-direct-result-title").textContent=title;document.getElementById("amt-direct-result-copy").textContent=copy;document.getElementById("amt-direct-reset").hidden=true;card.hidden=false;state.modal=true}
function amtExitPosition(){
 const office=buildings.find(b=>b.id==="buergeramt"),r=player.r+2;
 const path=walkways.find(p=>office.doorX>=p.x+r&&office.doorX<=p.x+p.w-r&&office.doorY>=p.y&&office.doorY<=p.y+p.h);
 if(!path)return null;
 const road=horizontalRoads.find(p=>p.y>office.y+office.h),areas=[path];
 if(road)areas.push({x:office.x,y:road.y-SIDEWALK_WIDTH,w:office.w,h:SIDEWALK_WIDTH});
 // One bounded arrival scan uses strict body clearance, not movement's overlap-recovery exception.
 for(const area of areas)for(let y=Math.max(area.y+r,area===path?office.doorY+player.r:0);y<=area.y+area.h-r;y+=8)for(let offset=0;offset<=area.w/2-r;offset+=8)for(const side of offset?[1,-1]:[1]){
  const x=office.doorX+offset*side;if(x<area.x+r||x>area.x+area.w-r||responderBlocked(x,y,r,player,null,null))continue;
  return{x,y};
 }
 return null;
}
function returnFromAmt(){
 if(state.campaign&&!jwd.allocated&&state.campaign.ticket){state.campaign.ticket=false;fileChanged()}
 const exit=amtExitPosition();if(exit){player.x=exit.x;player.y=exit.y;notifyStreetDiscontinuity(player,"building-exit")}
 player.vx=player.vy=0;player.facing=Math.PI;clearInput();state.modal=false;
 document.body.classList.remove('amt-direct-mode');
 for(const id of ['amt-direct-result','amt-direct-reset','amt-compact-reset'])document.getElementById(id).hidden=true;
 window.Germany3D?.leaveAmtDirectMode?.();updateHud();
}
let indoorVisit=null;
function enterIndoorBuilding(b,enter){
 if(indoorVisit||window.Germany3D?.levelTransition?.active)return;
 const visit=indoorVisit={building:b,x:player.x,y:player.y};
 stopSpeech();clearInput();player.vx=player.vy=0;state.modal=true;
 const ready=()=>{if(indoorVisit===visit)enter()};
 if(window.Germany3D?.enterBuilding){if(!window.Germany3D.enterBuilding(b.id,ready)){indoorVisit=null;state.modal=false}}
 else ready();
}
function leaveIndoorBuilding(done){
 state.activeForm=null;const visit=indoorVisit;if(!visit){done?.();return}indoorVisit=null;
 const onReturn=()=>{const b=visit.building,x=b.doorX,y=b.doorY+35,clear=!responderBlocked(x,y,player.r,player,null,null);
  player.x=clear?x:visit.x;player.y=clear?y:visit.y;notifyStreetDiscontinuity(player,"indoor-return");player.vx=player.vy=0;clearInput();state.modal=false;done?.();};
 if(!window.Germany3D?.leaveBuilding?.(visit.building.id,{mode:'voluntary',onReturn}))onReturn();
}
function buildingDialogue(b,lines,avatar,done){
 if(b.kind){openDialogue(b.name,lines,avatar,done,"narrator");return}
 enterIndoorBuilding(b,()=>{
  const visit=indoorVisit;
  openDialogue(b.name,lines,avatar,()=>{
   if(state.gameOver||indoorVisit!==visit)return;
   leaveIndoorBuilding();done?.();
  },"narrator");
 });
}
function cancelAmtAppointment(outcome){
 if(state.campaign&&!jwd.allocated&&state.campaign.ticket){state.campaign.ticket=false;fileChanged()}
 if(outcome?.reason!=="kripo"&&outcome?.reason!=="ringing"){
  if(document.body.classList.contains("amt-direct-mode"))showAmtDirectResult("TERMIN ANNULLIERT","Ihre Nummer ist ungültig. Ziehen Sie für einen neuen Versuch eine neue Nummer.");
  else{state.modal=false;toast("TERMIN ANNULLIERT · NEUE NUMMER ZIEHEN")}
  return;
 }
 const exit=amtExitPosition();
 if(exit){player.x=exit.x;player.y=exit.y;notifyStreetDiscontinuity(player,"building-exit")}
 player.vx=player.vy=0;player.facing=Math.PI;clearInput();pendingOfficeEntry=null;
 document.body.classList.remove("amt-direct-mode");
 for(const id of ["amt-direct-result","amt-direct-reset","amt-compact-reset","form-modal"])document.getElementById(id).hidden=true;
 state.started=true;state.modal=false;state.dialogue=false;state.region=regionOf(player.y);
 state.policeContactCooldown=OFFENSE_TIMING.policeContactCooldown;
 window.Germany3D?.leaveAmtDirectMode?.();
 wanted(5,outcome.reason==="kripo"?"KRIMINALPOLIZEI · VORGANG ESKALIERT":"BÜRGERAMT · TELEFONISCHE RUHESTÖRUNG");
}
document.getElementById("bureaucracy-form").onsubmit=e=>{e.preventDefault();const type=e.currentTarget.dataset.type,active=state.activeForm;if(state.gameOver||document.getElementById("form-modal").hidden||!active||active.type!==type||active.mission!==state.mission||missions[state.mission]?.form!==type)return;if(!e.currentTarget.reportValidity()){document.getElementById("form-error").textContent=state.lang==="en"?"PROCEDURE INCOMPLETE. NATURALLY.":"VORGANG UNVOLLSTÄNDIG. NATÜRLICH.";uiTone(130,.14,"square",.04);return}if(state.campaign&&!campaign.commitForm(state,jwd,active))return;state.activeForm=null;document.getElementById("form-modal").hidden=true;state.modal=false;state.forms++;state.mission++;if(type==='citizenship'&&state.campaign){state.modal=true;leaveIndoorBuilding(takeDesk);return;}leaveIndoorBuilding();uiTone(95,.08,"square",.05);setTimeout(()=>uiTone(70,.1,"square",.045),70);toast(state.lang==="en"?"FORM "+forms[type].code+" SUCCESSFULLY MOVED TO ANOTHER PILE":"FORMULAR "+forms[type].code+" ERFOLGREICH IN EINEN ANDEREN STAPEL GELEGT");if(type==="citizenship"){state.citizen=true;endGame(true)}if(type==="a38"){if(directBuergeramt)showAmtDirectResult("ANMELDUNG ABGESCHLOSSEN","Meldebestätigung erhalten. Ihr Abzeichen ist in der Spielakte gespeichert. Formular A38 ist ebenfalls entgegengenommen.");else if(jwd.allocated)anmeldungNeighborhoodMonologue()}updateHud()};
function bureaucrat(b,m){
 if(state.campaign&&state.mission===0&&jwd.allocated){showForm('a38');return}
 if(b.id==="buergeramt"&&state.mission===0)window.BuergeramtLevel.requestFullscreen();
 if(b.id==="buergeramt"&&state.mission===0&&window.Germany3D?.officeAssetsReady===false){window.Germany3D.prepareOfficeAssets();pendingOfficeEntry=()=>bureaucrat(b,m);state.modal=true;toast("AMT WIRD VORBEREITET …");return}
 if(b.id==="buergeramt"&&state.mission===0){stopSpeech(false);state.modal=true;clearInput();const enter=()=>window.BuergeramtLevel.open({voiceOn:()=>state.voiceOn,subtitlesOn:()=>state.subtitlesOn,cityAudioBusy:stimulusBusy,cityAudioActive:audioTextActive,music:setAmtMusicMuted,onClose:returnFromAmt,onCancel:cancelAmtAppointment,onAdmission:()=>{if(state.campaign){state.campaign.ticket=true;fileChanged()}},onRegistration:awardAnmeldung,onForm:()=>{returnFromAmt();showForm(m.form)}});if(window.Germany3D?.enterBuergeramt)window.Germany3D.enterBuergeramt(enter);else enter();return}
 const lines=state.region==="berlin"?["Guten Tag, hello. Bitte waiten Sie, bis Ihr Warten systemseitig confirmed wurde.","Für "+m.title+" brauchen Sie Formular "+forms[m.form].code+". Very important.","Bitte every field ausfüllen. Auch die Felder, die später erst relevant werden."]:[ "Guten Tag. Bitte warten Sie, bis Ihr Warten verwaltungsintern erfasst wurde.","Für "+m.title+" benötigen Sie Formular "+forms[m.form].code+".","Füllen Sie jedes Feld aus. Auch die Felder, deren Zweck sich erst nach der Abgabe ergibt."];
 enterIndoorBuilding(b,()=>{const visit=indoorVisit;openDialogue(b.name,lines,"§",()=>{if(indoorVisit===visit){if(state.campaign)prepareAnnex(m.form);else showForm(m.form)}},"narrator")});
}
function microInteract(p){
 if(p.asset==="jwd-car"){openDialogue("LAMINIERTER HINWEIS · "+p.owner,jwdCopy.carNote.de,"!",null,"narrator");return}
 if(p.id==="db"){openDialogue("DEUTSCHE BAHN",state.region==="berlin"?["Your train nach Deutschland is currently thirty-five Minuten delayed.","Reason: ein previous Vorgang. Thank you for your understanding, maybe."]:["Der Regionalexpress verspätet sich heute um voraussichtlich 35 Minuten.","Grund: vorausgegangener Vorgang. Wir bitten um Verständnis."],"DB",()=>innerMonologue("train"));return}
 if(p.id&&p.id.startsWith("baustelle")){openDialogue("BAUSTELLENLEITUNG",state.region==="berlin"?["This Baustelle is temporary permanent.","Completion is planned for Q4, year currently under review."]:["Diese Baustelle ist vorübergehend dauerhaft eingerichtet.","Die Fertigstellung ist für das vierte Quartal eines noch zu prüfenden Jahres vorgesehen."],"🚧");return}
 if(p.id&&p.id.startsWith("fahrrad")){uiTone(1450,.06,"square",.03);setTimeout(()=>uiTone(1620,.05,"square",.025),55);openDialogue("FAHRRAD",state.region==="berlin"?["Klingeling. You are standing maybe slightly in the Radweg.","Please optimize your body position immediately."]:["Klingeling. Sie stehen geringfügig im Radweg.","Bitte korrigieren Sie Ihre Körperposition unverzüglich."],"🚲",()=>innerMonologue("bicycle",.75));return}
 if(p.id==="kaffee"){if(!p.used){p.used=true;player.energy=clamp(player.energy+24,0,100);uiTone(720,.08,"triangle",.035);toast(state.lang==="en"?"BÜRGERAMT COFFEE +24 ENERGY":"BÜRGERAMT-KAFFEE +24 ENERGIE");updateHud()}else{toast(state.lang==="en"?"MACHINE SAYS: CLEANING":"AUTOMAT: REINIGUNG LÄUFT");innerMonologue("coffee")};return}
 if(p.id&&p.id.startsWith("faxbillboard")){openDialogue("WERBUNG · FAX 3000 PRO",state.region==="berlin"?["NEW: FAX 3000 PRO, now officially more future-ready.","Printed documents arrive angeblich 2,75× faster.","Digitalisierung ist when das Papier schneller ankommt."]:["NEU: FAX 3000 PRO.","Im Spiel angeblich 2,75× schneller beim Versand ausgedruckter Dokumente.","Digitalisierung ist, wenn das Papier schneller ankommt."],"FAX",()=>innerMonologue("fax",.65),"narrator");return}
 if(p.id&&p.id.startsWith("faxgeraet")){openDialogue("FAX 3000 PRO",state.region==="berlin"?["Ready. Papier inserted. Zukunft started.","Please first ausdrucken, unterschreiben, einscannen and then faxen."]:["Bereit. Papier eingelegt. Zukunft gestartet.","Bitte Dokument zuerst ausdrucken, unterschreiben, einscannen und anschließend faxen."],"FAX",()=>innerMonologue("fax",.65),"narrator");return}
 if(p.id&&p.id.startsWith("faxkiosk")){openDialogue("ÖFFENTLICHES FAX / TELEFON",state.region==="berlin"?["Twenty Cent pro Minute. Faxing counts as Fernkommunikation mit Belegpflicht.","A digital upload is technically leider too modern."]:["20 Cent pro Minute. Faxen gilt als Fernkommunikation mit Belegpflicht.","Ein digitaler Upload ist leider aus technischen Gründen zu modern."],"☎",()=>innerMonologue("fax",.65),"narrator");return}
 if(p.id&&p.id.startsWith("pfandautomat")){if(state.pfand>0){const n=state.pfand;state.pfand=0;player.energy=clamp(player.energy+n*4,0,100);uiTone(880,.05,"square",.03);setTimeout(()=>uiTone(1100,.06,"square",.03),70);toast((state.lang==="en"?"DEPOSIT RECEIPT ":"PFANDBON ")+(n*.25).toFixed(2).replace(".",",")+" € · +"+n*4+" ENERGIE");updateHud()}else openDialogue("PFANDAUTOMAT",state.region==="berlin"?["No bottle detected. Insert asset first.","Bitte nicht gegen den Automaten kick-en."]:["Keine Flasche erkannt.","Bitte führen Sie zuerst ein pfandpflichtiges Gebinde zu."],"♻",()=>innerMonologue("pfand"),"narrator");return}
}

function enterJobcenter(b){
 if(!window.Germany3D?.enterJobcenter)return;
 const clip=speechClip("jobcenter-overlord"),entry={x:player.x,y:player.y},record=speechCatalog.recordings?.[clip.recording];
 stopSpeech();stopPoliceChaseLoop();state.modal=true;clearInput();player.vx=player.vy=0;setAmtMusicMuted(true);
 const opened=window.Germany3D.enterJobcenter({recording:clip.recording,text:clip.text,english:record?.english,duration:26.783,effects:()=>{const context=ensureAudio();return context&&{context,output:soundEffectOutput()}},voiceOn:()=>state.voiceOn,subtitlesOn:()=>state.subtitlesOn,onClose:()=>{
  const x=b.doorX,y=b.doorY+65,clear=!responderBlocked(x,y,player.r,player,null,null);
  player.x=clear?x:entry.x;player.y=clear?y:entry.y;notifyStreetDiscontinuity(player,"jobcenter-return");player.facing=0;player.vx=player.vy=0;
  clearInput();clearSubtitle();state.modal=false;setAmtMusicMuted(false);updateHud();
 }});
 if(!opened){state.modal=false;setAmtMusicMuted(false)}
}
function interactBuilding(b,m){
 if(state.campaign&&missions.some(task=>task.target===b.id)&&b.id!==m.target){
  documentChoice('Antrag zurückgestellt','Ihr nächster Vorgang: '+m.title+'. '+m.text,{ok:'Zurück'},()=>{},b.name+' · Eingangsstelle');return
 }
 if(b.id===m.target){
  if(state.mission!==5){bureaucrat(b,m);return}
  if(state.campaign?.inspections.hedge==='exception'&&state.stadtbild>=3){
   documentChoice('Stadtbild · Abgenommen','Eine Tonne, zwei Stühle, eine Abweichung mit Bestandsschutz. Frau Schwabingen hat den Bescheid eingerahmt.',{ok:'Stempel B abholen'},()=>{state.mission++});return
  }
  if(state.stadtbild>=3)buildingDialogue(b,["Ausgezeichnet. Die Mülltonne steht wieder parallel zur gefühlten Bordsteinkante.","Die Stadt ist nun statistisch 14 Prozent weniger individuell.","Stempel B: optische Unbedenklichkeit."],"✓",()=>{state.mission++;updateHud()});
  else buildingDialogue(b,["Gemäß Gestaltungsvorschrift DIN 0815 ist das Stadtbild zu normieren.","Richten Sie die Mülltonne, die Stühle und die Hecke aus.","Individuelle Abweichungen bitte vor ihrer Entstehung genehmigen lassen."],"FM",()=>toast("3 STADTBILD-ABWEICHUNGEN MARKIERT"));
 }else if(b.id==='imbiss')buildingDialogue(b,["Bratwurst +35 Energie. Currywurst +50 Verwaltungsmut.","Senf ist kein gültiges Aktenzeichen."],"🌭");
 else if(b.id==='krugers-kugellager')buildingDialogue(b,["Kugellager zum Mitnehmen: 6202 mit Fettrand, 6304 extra tragfähig.","Unsere Express-Ausgabe läuft rund. Für Sondergrößen ziehen Sie bitte eine Nummer."],"◎");
 else buildingDialogue(b,state.region==='berlin'?["Sie sind hier basically richtig, aber für einen anderen process.","Try Zuständigkeit. Oder Tuesday. Tuesday ist beliebt."]:["Sie sind hier grundsätzlich richtig, aber für einen anderen Vorgang.","Versuchen Sie es mit Zuständigkeit. Oder Dienstag."],"§",()=>innerMonologue('wrongOffice'));
}
function cityInteractionTarget(){
 const parkingTarget=parkingInteractionTarget();
 if(parkingTarget)return parkingTarget;
 const neighbor=npcs.filter(n=>n.jwdRole&&jwdVoice(n)&&dist(player.x,player.y,n.x,n.y)<92).sort((a,b)=>dist(player.x,player.y,a.x,a.y)-dist(player.x,player.y,b.x,b.y))[0];
 if(neighbor)return{kind:"neighbor",object:neighbor};
 if(neighborActivityActive()){const home=buildings.find(b=>b.id==="jwd-home");return home&&dist(player.x,player.y,home.doorX,home.doorY)<112?{kind:"building",object:home}:null;}
 if(dist(player.x,player.y,goerlitzerPark.plaqueX,goerlitzerPark.plaqueY)<96)return{kind:"park",object:goerlitzerPark};
 if(dist(player.x,player.y,kiesingerMemorial.x,kiesingerMemorial.y+195)<96)return{kind:"memorial",object:kiesingerMemorial};
 const building=buildings.find(b=>b.interactive!==false&&dist(player.x,player.y,b.doorX,b.doorY)<112);
 if(building)return{kind:"building",object:building};
 // An adjacent passing citizen cannot take over an active inspection.
 const norm=normObjects.find(o=>!o.fixed&&!o.resolved&&dist(player.x,player.y,o.x,o.y)<92);
 if(norm&&state.mission===5)return{kind:"norm",object:norm};
 let npc=null,nearest=92;
 for(const n of npcs){
  if(n.jwdRole||n.surveyRole||n.arrested||n.lawPending)continue;
  const distance=dist(player.x,player.y,n.x,n.y);
  if(distance<nearest){nearest=distance;npc=n}
 }
 if(npc)return{kind:"npc",object:npc};
 // Beyond talking range E can still focus a passing remark.
 const item=textOnlyBark||activeStimulus,speaker=item?.streetActor||item?.actor||item?.cameraActor;
 if(speaker&&!speaker.arrested&&!speaker.lawPending&&(npcs.includes(speaker)||police.includes(speaker))&&dist(player.x,player.y,speaker.x,speaker.y)<145)return{kind:"speaker",object:speaker,item};

 const prop=props.find(p=>p.id&&p.interactive!==false&&dist(player.x,player.y,p.x,p.y)<96);
 if(prop)return{kind:"prop",object:prop};
 return norm?{kind:"norm",object:norm}:null;
}
function openDenkmalPlaque(){
 const index=window.Germany3D?.denkmalProfileIndex??0;
 const profiles=[...DENKMAL_PROFILES.slice(index),...DENKMAL_PROFILES.slice(0,index)];
 const lines=profiles.flatMap(profile=>profile.lines);
 const subtitles=profiles.flatMap(profile=>profile.lines.map((line,lineIndex)=>profile.subtitles?.[lineIndex]??subtitleEnglish.get(line)));
 openDialogue("DENKMAL · ERINNERUNGSTAFEL",lines,"DEK",undefined,"",subtitles);
}
function interact(){if(window.Germany3D?.levelTransition?.active)return;if(state.dialogue){
  if(state.dialogueData?.automatic)return;
  const repeat=state.dialogueData.streetChat;
  nextDialogue(false,!!repeat);
  if(!repeat)return;
 }
 if(state.modal)return;if(jwd.punishment){updateJwdPunishment(0,true);return}
if(jwd.tour?.phase==='play'){finishIslands(jwd.tour,false);return}
if(state.campaign&&atCampaignDoor()){campaignHome();return}
if(jwd.tour){const t=jwd.tour,guide=t.leader||t.actor;if(dist(player.x,player.y,guide.x,guide.y)<108){if(t.phase==='ready')speakJwdTourLine(t);else toast(state.lang==='en'?'STAY CLOSE · YOUR GUIDE IS SHOWING YOU THE WAY':'BLEIB IN DER NÄHE · DEIN NACHBAR ZEIGT DEN WEG')}return;}const target=cityInteractionTarget();if(!target&&neighborActivityActive())return;if(target?.kind==="parking-resident"){talkParkingResident(target.object);return}if(target?.kind==="parking-station"){useParkingStation(target.object);return}if(target?.kind==="parking-car"){useParkingCar(target.object);return}if(target?.kind==="neighbor"){talkJwdNeighbor(target.object);return}if(target?.kind==="park"){openDialogue("GÖRLITZER PARK · KOSTENTAFEL",goerlitzerPark.lines,"GP");return}if(target?.kind==="memorial"){openDenkmalPlaque();return}const m=currentMission();if(target?.kind==="building"){const b=target.object;if(b.id==="jobcenter"){enterJobcenter(b);return}if(b.residential){if(b.id==="jwd-home")visitJwdHome();else if(b.id==="jwd-fink"||b.id==="jwd-kranz")talkJwdNeighbor(npcs.find(n=>n.id===(b.id==="jwd-fink"?"jwd-swabian":"jwd-parent")));else openDialogue(b.name,jwdCopy.villa.de,"!");return}interactBuilding(b,m);return}if(target?.kind==="speaker"){
 const {item,object}=target;
 item.cameraActor=item.cameraActor===object?null:object;
 return;
}
if(target?.kind==="npc"){const n=target.object;
 if(n.jwdRole){talkJwdNeighbor(n);return}
 if(requestCharacterReaction(n,["working","waiting"]))state.characterSpeaker=n;
 if(n.special){n.dialogueNearby=true;n.barkAt=performance.now()+8000}
 if(n.wisdomId){stopSpeech();announceCurrentRule(n,true);
 }else if(n.special==="borderPourer"){
   openDialogue(n.name,[nextPoliticianLine(n)],"FM",null,"",null,false,false,null,{cameraActor:n,streetChat:true});
 }else if(n.special==="merkel"){
   openDialogue(n.name,[merkelBehind(n)?MERKEL_BEHIND_LINE:nextPoliticianLine(n)],"AM",null,"",null,false,false,null,{cameraActor:n,streetChat:true});
 }else if(n.special==="bayern"){
   stopSpeech();bayernBark(n,true);
 }else if(n.special==="alice"){
   stopSpeech();aliceBark(n,true);
 }else{
   // E asks for one German remark. Rotate the speaker's own approved takes
   // independently of the regional chatter running in the street.
   const rows=n.id?.startsWith("city-")?cityNpcDialogue(n,"germany"):personalCrowdDialogue(n,"germany");
   const voiced=rows?.filter(row=>speechCatalog.candidateClip?.(n.voiceId,row.text));
   const lines=voiced?.length?voiced:rows|| (n.sandale?crowdArchetypeById[n.archetype].barks.germany:npcLines);
   const index=n.chatIndex??(rows||n.sandale?0:n.line||0),line=lines[index%lines.length];
   n.chatIndex=(index+1)%lines.length;
   openDialogue(n.name,[line.text||line],"!",null,n.voiceId,line.english?[line.english]:null,false,false,n,{streetChat:true});
 }
 return
}if(target?.kind==="prop"){microInteract(target.object);return}if(target?.kind==="norm"){const o=target.object;if(state.mission===5){if(state.campaign){inspectStreet(o);return}o.fixed=true;state.stadtbild++;toast("STADTBILD NORMIERT · "+o.label);updateHud()}else{toast("DAS IST NOCH NICHT IHR VORGANG");innerMonologue("wrongTask")};return}toast("HIER IST NIEMAND ZUSTÄNDIG");innerMonologue("lost")}
function collect(){for(const p of pickups){if(p.taken||dist(player.x,player.y,p.x,p.y)>34)continue;p.taken=true;uiTone(p.type==="pfand"?660:880,.1,"square",.04);if(p.type==="pfand"){state.pfand++;addGermanness(1,"PFAND +1 · VERMÖGEN WIEDER LIQUID")}else if(p.wurstType&&!state.wurstBadges.has(p.wurstType)){state.wurstBadges.add(p.wurstType);if(state.wurstBadges.size===Math.ceil(WURST_IDS.length/2))queueWurstSong();player.energy=clamp(player.energy+p.value,0,100);announceWurst(WURST_TYPES[p.wurstType]);addGermanness(1,"EXTRA WURST · "+p.short);particles.push({x:p.x,y:p.y,t:1.4,text:"EXTRA WURST! + "+p.short})}else{player.energy=clamp(player.energy+p.value,0,100);toast(p.label+" +"+p.value+" ENERGIE");particles.push({x:p.x,y:p.y,t:1,text:"+ "+p.label})}updateHud()}}
function endGame(win,result=null){
 if(state.gameOver)return;
 state.gameOver=true;state.modal=true;
 document.getElementById("end-modal").hidden=false;
 const en=state.lang==="en";
 document.getElementById("end-kicker").textContent=win?(en?"ADMINISTRATIVE PROCEDURE COMPLETED":"VERWALTUNGSVORGANG ABGESCHLOSSEN"):(en?"DEADLINE EXPIRED":"FRIST ABGELAUFEN");
 document.getElementById("end-title").textContent=win?(en?"CITIZENSHIP: PROVISIONALLY SUCCESSFUL":"EINBÜRGERUNG: VORLÄUFIG ERFOLGREICH"):(en?"FILE CLOSED: PLEASE QUEUE AGAIN":"VORGANG GESCHLOSSEN: BITTE NEU ANSTELLEN");
 document.getElementById("end-copy").textContent=win?(en?"You have completed enough forms, survived the rules, and demonstrated a suspicious amount of patience. Confirmation of your confirmation will arrive by post.":"Sie haben genügend Formulare ausgefüllt, Regeln überlebt und verdächtig viel Geduld nachgewiesen. Die Bestätigung Ihrer Bestätigung erhalten Sie auf dem Postweg."):(en?"The three-day deadline has expired. Your file was closed for failing to be complete in time. Please join the queue again.":"Die Drei-Tage-Frist ist abgelaufen. Ihr Vorgang wurde wegen fehlender rechtzeitiger Vollständigkeit geschlossen. Bitte stellen Sie sich erneut an.");
 if(result){
  document.getElementById("end-kicker").textContent=win?'DE-1A · AKTE GESCHLOSSEN':'FRIST ABGELAUFEN';
  document.getElementById("end-title").textContent=result.title;
  document.getElementById("end-copy").textContent=[result.copy,result.callback].filter(Boolean).join(" ");
  paper.conclusion(result,state.campaign);
 }
 document.getElementById("restart").textContent=en?"ANOTHER PROCEDURE":"NOCH EIN VORGANG";
}document.getElementById("restart").onclick=()=>location.reload();
function update(dt){try{syncLockedDialogueAudioFocus();updateCitySimulation(dt)}finally{finishStreetSimulationTick(dt)}}
function updateCitySimulation(dt){
 if(window.GermanyHUD?.paused||window.Germany3D?.levelTransition?.active){parkingMeasurement=null;updateTrainAnnouncement(0);return}
 if(state.started&&!state.gameOver)updateJwdPerformance(dt);
 if(state.started&&state.modal&&!state.gameOver)for(const n of npcs){if(window.Germany3D?.hasStreetReaction?.(n))continue;const m=npcSpriteAtlases[n.spriteKind]?.tourist;if(!m?.interactions)continue;if(n===state.quizNpc||n===state.characterSpeaker){if(!n.characterInteraction&&!n.interactionRequest)requestCharacterReaction(n,"waiting")}if(n.touristTurn&&n.interactionRequest)TouristAnimations.advance(n,0,dt,m);else updateCharacterReaction(n,dt)}
 if(!state.started||state.modal){parkingMeasurement=null;updateTrainAnnouncement(0);return}
 if(state.campaign){
  if(window.BuergeramtLevel?.active||document.hidden||state.gameOver||state.campaign.desk)return;
  if(!state.dialogue&&!jwd.punishment&&cityClock(dt))return;
 }

 let sx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),fy=(keys.ArrowUp||keys.KeyW?1:0)-(keys.ArrowDown||keys.KeyS?1:0);
 const mag=Math.hypot(sx,fy);if(mag>1){sx/=mag;fy/=mag}
 if(jwd.punishment&&(jwd.punishment.phase!=='waiting'||mag>.08)){player.vx=player.vy=0;updateJwdPunishment(dt,mag>.08);return}
 const sprint=!!(keys.KeyR||keys.ShiftLeft||keys.ShiftRight);
 const speed=146*(keys.KeyR?2:sprint?1.58:1)*(player.energy<25?.84:1),px=player.x,py=player.y,bumped=movePlayerGround(sx*speed*dt,-fy*speed*dt);
 if(bumped){bumped.pause=Math.max(bumped.pause||0,.48);const surface=playerSurface();if(pedestrianBark(bumped,surface)&&surface==='sidewalk'&&!bumped.wisdomId)pavementOrder(bumped)}
 trampleGrass(dt,px,py);
 updateParkingMeasurement(dt,mag>.05);
 const frameVx=(player.x-px)/Math.max(dt,.001),frameVy=(player.y-py)/Math.max(dt,.001),velocityBlend=Math.min(1,dt*12);player.vx+=(frameVx-player.vx)*velocityBlend;player.vy+=(frameVy-player.vy)*velocityBlend;if(player.x!==px||player.y!==py)player.facing=Math.atan2(player.x-px,player.y-py);
 updateTrainAnnouncement(dt);
 if(updateJwd(dt))return;
 updateRegion();
 updateTraffic(dt);
 updateBorderTrains(dt);
 updateGermannessEvents(dt,mag,px,py);
 updateQuizEncounters(dt);

 if(mag>.05){
   player.energy=clamp(player.energy-dt*(sprint?1.25:.12),0,100);
   if(sprint&&!state.neighborLevel)state.runTimer+=dt;
   else{state.runTimer=Math.max(0,state.runTimer-dt*2.5);if(state.runTimer<.25)state.runWarned=false}
 }else{
   player.energy=clamp(player.energy+dt*.72,0,100);
   state.runTimer=Math.max(0,state.runTimer-dt*3);if(state.runTimer<.25)state.runWarned=false
 }
 if(player.energy<22&&!state.lowEnergyRemarked){state.lowEnergyRemarked=true;innerMonologue("exhaustion")}else if(player.energy>38)state.lowEnergyRemarked=false;
 if(!state.neighborLevel){
 if(state.runTimer>2.5&&!state.runWarned){softWarn(state.lang==="en"?"SPEED IS BECOMING ADMINISTRATIVELY NOTICEABLE":"IHRE GESCHWINDIGKEIT WIRD VERWALTUNGSSEITIG AUFFÄLLIG");state.runWarned=true}
 if(state.runTimer>OFFENSE_TIMING.sprint){escalate(pick(violationPools.sprint),1,false);state.runTimer=0;state.runWarned=false}

 state.jayCooldown=Math.max(0,state.jayCooldown-dt);
 const roadViolation=onRoad(player.x,player.y)&&!onCrossing(player.x,player.y);
 if(roadViolation){
   state.roadTimer+=dt;
   if(state.roadTimer>OFFENSE_TIMING.warn&&!state.roadWarned){softWarn(state.lang==="en"?"PLEASE USE THE GEOMETRICALLY APPROVED CROSSING":"BITTE BENUTZEN SIE DIE GEOMETRISCH VORGESEHENE QUERUNGSSTELLE");surfaceComplaint("road");state.roadWarned=true}
   if(state.roadTimer>OFFENSE_TIMING.road&&state.jayCooldown===0){state.jayCooldown=OFFENSE_TIMING.roadCooldown;escalate(pick(violationPools.jaywalk),1,false);surfaceComplaint("road");state.roadTimer=0;state.roadWarned=false}
 }else{
   state.roadTimer=0;state.roadWarned=false
 }

 state.gardenCooldown=Math.max(0,state.gardenCooldown-dt);
 const grass=onGardenGrass(player.x,player.y),stationGrass=onPoliceGardenGrass(player.x,player.y);
 if(grass){
   state.grassTimer+=dt;
   if(state.grassTimer>OFFENSE_TIMING.warn&&!state.grassWarned){if(turf.time>=turf.nextNotice)softWarn(state.lang==="en"?"PLEASE STEP OFF THE LAWN":"BITTE RUNTER VOM RASEN");if(!lawnWitnesses.size)surfaceComplaint("grass");state.grassWarned=true}
   const triggerAt=stationGrass?OFFENSE_TIMING.stationGrass:OFFENSE_TIMING.grass;
   if(state.grassTimer>triggerAt&&state.gardenCooldown===0){state.gardenCooldown=stationGrass?OFFENSE_TIMING.stationGrassCooldown:OFFENSE_TIMING.grassCooldown;const previous=state.wanted;
    escalate(pick(violationPools.grass),stationGrass?2:1,stationGrass);
    if(state.campaign&&!stationGrass&&state.wanted===previous+1){
     const patch=state.campaign.order?.patch,r=grassAreas[patch];
     if(r&&inRect(player.x,player.y,r)&&campaign.linkOffense(state.campaign,state.day,patch))fileChanged();
    }state.grassTimer=0;state.grassWarned=false}
 }else{
   state.grassTimer=0;state.grassWarned=false
 }

 state.pettyAuditTimer-=dt;
 if(state.pettyAuditTimer<=0){
   state.pettyAuditTimer=OFFENSE_TIMING.auditMin+Math.random()*OFFENSE_TIMING.auditRange;
   const nearBorder=Math.abs(player.y-BORDER_Y)<260,auditChance=(sprint||nearBorder||onCrossing(player.x,player.y))?0.62:0.32;
   if(mag>.08&&!roadViolation&&!grass&&Math.random()<auditChance){const reason=pick(violationPools.audit);
    if(state.campaign){state.campaign.audit=reason;fileChanged()}
    escalate('STICHPROBE · '+reason,1,false);if(state.wanted>=2)policeBark(true)}
 }

 const policeClose=police.some(p=>dist(player.x,player.y,p.x,p.y)<360);
 if(state.wanted>=2&&policeClose&&sprint&&mag>.2){
   state.evasionTimer+=dt;
   if(state.evasionTimer>OFFENSE_TIMING.evasion){state.evasionTimer=0;escalate("ENTZIEHUNG VON EINER LAUFENDEN POLIZEILICHEN ANSPRACHE",1,true)}
 }else state.evasionTimer=Math.max(0,state.evasionTimer-dt*2);

 state.wantedCooldown=Math.max(0,state.wantedCooldown-dt);
 if(state.wanted>0&&state.wantedCooldown===0){state.wanted--;if(state.campaign)state.campaign.incident=null;state.wantedCooldown=10;if(state.wanted===0)state.offence="AKTENLAGE: VORLÄUFIG UNAUFFÄLLIG";syncPoliceResponse()}

 }
 updatePoliceResponse(dt);
 state.policeContactCooldown=Math.max(0,state.policeContactCooldown-dt);

 for(let i=police.length-1;i>=0;i--){
   const p=police[i];if(p.pickupCar||p.encounter)continue;const target=player,rdx=target.x-p.x,rdy=target.y-p.y,d=Math.hypot(rdx,rdy)||1,step=p.speed*dt;moveGroundResponder(p,rdx/d*step,rdy/d*step,14);
   if(d<260&&performance.now()>(p.barkAt||0)){p.barkAt=performance.now()+2200+Math.random()*1800;policeBark(false,"",p)}
   if(d<player.r+14+4){if(state.policeContactCooldown>0)continue;policeContact(p);break}
   else if(state.wanted<2&&d>520)removePoliceActor(p)
 }

 const bark=textOnlyBark||activeStimulus;
 if(bark?.cameraActor&&dist(player.x,player.y,bark.cameraActor.x,bark.cameraActor.y)>=145)bark.cameraActor=null;
 for(const n of npcs){
   if(n.jwdRole||n.surveyRole)continue;
   if(n.lawRelease){updateLawRelease(n,dt);continue}
   if(n.arrested||n.lawPending){if(n.lawPending&&!n.arrested&&n.spriteKind)advanceSpriteGait(n,0,npcSpriteAtlases[n.spriteKind],CROWD_GAIT_CYCLE_DISTANCE,dt);continue}
   if(lawnWitnesses.has(n)&&eligibleWitness(n)){approachLawnWitness(n,dt);continue}
   const reactionManifest=npcSpriteAtlases[n.spriteKind]?.tourist;
   if(reactionManifest?.interactions){
    const near=dist(player.x,player.y,n.x,n.y)<116;n.reactionCooldown=Math.max(0,(n.reactionCooldown||0)-dt);
    if(near&&!n.reactionNear&&!n.reactionCooldown&&n!==state.quizApproach&&!n.characterInteraction&&!n.interactionRequest){const angle=(Math.atan2(player.x-n.x,n.y-player.y)*180/Math.PI+360)%360;requestCharacterReaction(n,["look","waving"],{lookIndex:Math.round(angle/22.5)%16});n.reactionCooldown=12}
    n.reactionNear=near;
    if((n.pause||0)>0&&!n.reactionPauseSeen){n.reactionPauseSeen=true;if(!n.interactionRequest&&!n.characterInteraction)requestCharacterReaction(n,"idle")}else if(!(n.pause>0))n.reactionPauseSeen=false;
    if(updateCharacterReaction(n,dt))continue;
   }
   if(n===bark?.cameraActor&&n!==state.quizApproach)continue;
   if(n.special==="borderPourer"){updateBorderPourer(n,dt);continue}
   if(n.special==="merkel"){updateMerkel(n,dt);continue}
   if(n.special==="bayern"){updateBayern(n,dt);continue}
   if(n.special==="alice"){updateAlice(n,dt);continue}
   if(n.spriteKind&&!streetMotionObserver?.ownsMovement?.(n)&&globalThis.TouristAnimations?.isTurning(n)){orientCrowdSprite(n,n===state.quizApproach?player.x-n.x:n.vx||0,n===state.quizApproach?player.y-n.y:n.vy||0);advanceSpriteGait(n,0,npcSpriteAtlases[n.spriteKind],CROWD_GAIT_CYCLE_DISTANCE,dt);continue}
   if(n===state.quizApproach){const dx=player.x-n.x,dy=player.y-n.y,d=Math.hypot(dx,dy)||1,beforeX=n.x,beforeY=n.y;n.quizFollowTime=(n.quizFollowTime||0)+dt;if(n.quizFollowTime>QUIZ_FOLLOW_MAX_SECONDS||d>QUIZ_FOLLOW_BREAK_DISTANCE){state.quizApproach=null;state.quizApproachQuestion=null;n.quizAsked=true;n.quizFollowTime=0;state.quizTimer=5+Math.random()*4;continue}if(d<78&&!stimulusBusy()){if(startCitizenshipQuiz(n)){state.quizApproach=null;n.quizAsked=true;n.quizFollowTime=0}}else if(d>=78){const pace=quizApproachPace(n);moveGroundResponder(n,dx/d*pace*dt,dy/d*pace*dt,13)}if(d>=78&&n.spriteKind){orientCrowdSprite(n,n.x-beforeX,n.y-beforeY);advanceSpriteGait(n,Math.hypot(n.x-beforeX,n.y-beforeY),npcSpriteAtlases[n.spriteKind],CROWD_GAIT_CYCLE_DISTANCE,dt)}continue}
   if(!n.wisdomId&&dist(player.x,player.y,n.x,n.y)<(n.audioRadius||NPC_COMPLAINT_DISTANCE))pedestrianBark(n,playerSurface());
   if((n.pause||0)>0){n.pause-=dt;continue}
   if(n.wisdomId){n.wisdomExitCheck=(n.wisdomExitCheck||0)-dt;if(n.wisdomExitCheck<=0){n.wisdomExitCheck=.7;n.wisdomBlocked=!streetWisdomCanMove(n)}if(n.wisdomBlocked)continue}
   const lane=n.routeBounds?pedestrianLane(n):null,correction=lane==null?0:lane-(n.vx?n.y:n.x);
   // Keep the forward axis dominant during lane changes so the atlas
   // can walk diagonally without stopping to face sideways.
   const sideStep=.8*Math.abs(n.vx||n.vy)*dt,lateral=clamp(correction,-sideStep,sideStep);
   const dx=(n.vx||0)*dt+(n.vx?0:lateral),dy=(n.vy||0)*dt+(n.vx?lateral:0),beforeX=n.x,beforeY=n.y;
   // Painted navigation already owns planted recovery; audience-facing failure
   // reactions remain with explicit quiz/dialogue events and legacy movement.
   const paintedMovement=streetMotionObserver?.ownsMovement?.(n)===true;if(!paintedMovement)movePedestrian.invalidate(n);
   const moved=paintedMovement?movePedestrian(n,dx,dy,13):moveGroundResponder(n,dx,dy,13);if(moved===null)continue;
   if(!moved){n.pause=.2;if(!paintedMovement)requestCharacterReaction(n,"failed");if(n.vx)n.vx*=-1;else n.vy*=-1;if(n.spriteKind)orientCrowdSprite(n);continue}
   if(n.spriteKind){orientCrowdSprite(n,n.x-beforeX,n.y-beforeY);advanceSpriteGait(n,Math.hypot(n.x-beforeX,n.y-beforeY),npcSpriteAtlases[n.spriteKind],CROWD_GAIT_CYCLE_DISTANCE,dt)}
   const maneuverProgress=paintedMovement?movePedestrian.progress(n,beforeX,beforeY):null,progress=maneuverProgress??(n.vx?(n.x-beforeX)*Math.sign(n.vx):(n.y-beforeY)*Math.sign(n.vy));n.blockedTimer=progress>.001?0:(n.blockedTimer||0)+dt;
   if(n.blockedTimer>.7||pedestrianRouteStalled(n,beforeX,beforeY,dt,maneuverProgress)||(n.vx?(n.x<=n.min+1||n.x>=n.max-1):(n.y<=n.min+1||n.y>=n.max-1))){n.blockedTimer=0;n.pause=.2;if(n.vx)n.vx*=-1;else n.vy*=-1;if(n.spriteKind)orientCrowdSprite(n)}
 }
 state.ruleTimer+=dt;if(state.ruleTimer>RULE_ROTATION_SECONDS){state.ruleTimer=0;state.rule=(state.rule+1)%rules.length;updateHud()}announceCurrentRule();
 for(const p of particles){p.t-=dt;p.y-=12*dt}particles=particles.filter(p=>p.t>0);
 collect();hudRefreshTimer-=dt;if(hudRefreshTimer<=0){hudRefreshTimer=HUD_REFRESH_SECONDS;updateHud()}
}
function project(x,y,z=0){
 const dx=x-player.x,dy=y-player.y;
 const baseZoom=clamp(width/630,.62,.96);
 const depthScale=clamp(1+dy*.00018,.72,1.12);
 const scale=baseZoom*depthScale;
 return{
   x:width*.5+dx*scale,
   y:height*.58+dy*.46*scale-z*.72*scale,
   s:scale,
   d:-dy
 };
}
function poly(points,fill,stroke){
 const pp=points.map(p=>project(p[0],p[1],p[2]||0));
 ctx.beginPath();ctx.moveTo(pp[0].x,pp[0].y);
 for(let i=1;i<pp.length;i++)ctx.lineTo(pp[i].x,pp[i].y);
 ctx.closePath();ctx.fillStyle=fill;ctx.fill();
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()}
}
function groundRect(r,fill,stroke){poly([[r.x,r.y],[r.x+r.w,r.y],[r.x+r.w,r.y+r.h],[r.x,r.y+r.h]],fill,stroke)}
function drawPoliceDiagonalPath(){const dx=policePath.x2-policePath.x1,dy=policePath.y2-policePath.y1,len=Math.hypot(dx,dy)||1,nx=-dy/len*policePath.width*.5,ny=dx/len*policePath.width*.5;poly([[policePath.x1+nx,policePath.y1+ny],[policePath.x2+nx,policePath.y2+ny],[policePath.x2-nx,policePath.y2-ny],[policePath.x1-nx,policePath.y1-ny]],"#a9a59b","#858177")}
function drawCrossing(c){const wide=c.w>c.h,count=8,stripe=.72/count;groundRect(c,"#4f4e4a");for(let i=0;i<count;i+=2){const f=(i+1)/count;if(wide)groundRect({x:c.x+c.w*(f-stripe/2),y:c.y,w:c.w*stripe,h:c.h},"#e5e0d3");else groundRect({x:c.x,y:c.y+c.h*(f-stripe/2),w:c.w,h:c.h*stripe},"#e5e0d3")}}
function drawFireBoundaryGround(){
 groundRect({x:0,y:BORDER_Y-18,w:WORLD.w,h:36},"rgba(55,48,43,.72)","rgba(42,38,34,.8)");
 groundRect({x:0,y:BORDER_Y-4,w:WORLD.w,h:8},"rgba(164,83,50,.5)");
}
function drawFireSource(f){
 if(!f.active)return;const p=project(f.x,f.y,0),s=clamp(p.s,.42,1.12);if(p.x<-100||p.x>width+100||p.y<-180||p.y>height+100)return;
 const t=performance.now()*.001+f.seed*17,base=46*f.intensity*s;ctx.save();ctx.translate(p.x,p.y);ctx.globalCompositeOperation="source-over";
 for(let i=0;i<4;i++){
  const phase=t*(2.2+i*.27)+i*1.9,w=base*(.54+i*.08),h=base*(1.35+i*.16),ox=Math.sin(phase)*base*.18,lean=Math.sin(phase*.73+i)*w*.18;
  ctx.beginPath();ctx.moveTo(ox-w*.5,2);ctx.quadraticCurveTo(ox-w*.18,-h*.38,ox+lean,-h);ctx.quadraticCurveTo(ox+w*.2,-h*.4,ox+w*.5,2);ctx.closePath();
  ctx.fillStyle=i<2?"rgba(161,67,39,.58)":i===2?"rgba(213,123,56,.62)":"rgba(242,201,126,.68)";ctx.fill();
 }
 for(let i=0;i<2;i++){const rise=(t*.23+f.seed+i*.43)%1,x=Math.sin(t*2.1+i*4+f.seed*9)*base*.55,y=-base*(.6+rise*2.2);ctx.fillStyle="rgba(219,143,71,"+(.65-rise*.45)+")";ctx.fillRect(x,y,Math.max(1,2*s),Math.max(1,3*s))}
 const smokeRise=(t*.11+f.seed)%1;ctx.fillStyle="rgba(55,54,51,"+(.2*(1-smokeRise))+")";ctx.beginPath();ctx.arc(Math.sin(t+f.seed*8)*base*.26,-base*(1.35+smokeRise*1.5),base*(.28+smokeRise*.32),0,Math.PI*2);ctx.fill();ctx.restore();
}
function drawGround(){
 ctx.fillStyle="#77756f";ctx.fillRect(0,0,width,height);
 poly([[0,0],[WORLD.w,0],[WORLD.w,WORLD.h],[0,WORLD.h]],"#89867f","#67655f");
 districtLots.forEach(l=>groundRect(l,l.fill,"#77746d"));

 ctx.strokeStyle="rgba(45,45,42,.10)";ctx.lineWidth=1;
 for(let gx=0;gx<=WORLD.w;gx+=180){
   const a=project(gx,0),b=project(gx,WORLD.h);
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
 }
 for(let gy=0;gy<=WORLD.h;gy+=180){
   const a=project(0,gy),b=project(WORLD.w,gy);
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
 }

 roads.forEach(r=>groundRect({x:r.x-SIDEWALK_WIDTH,y:r.y-SIDEWALK_WIDTH,w:r.w+SIDEWALK_WIDTH*2,h:r.h+SIDEWALK_WIDTH*2},"#aaa69d"));
 grassAreas.forEach(r=>groundRect(r,"#68705e","#596052"));
 walkways.forEach(r=>groundRect(r,"#aaa69d","#858177"));
 [...roads,...vehicleApproaches].forEach(r=>groundRect(r,"#5c5b57","#4b4a47"));
 crossings.forEach(drawCrossing);
 drawRailTracks();
 groundRect(schreber,"#68705e","#4d5149");
 groundRect(policeGarden,"#68705e","#4d5149");
 drawPoliceDiagonalPath();
 drawFireBoundaryGround();
}
function drawRailTracks(){
 ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
 for(const loop of railLoops){
  const scalePoint=project(loop.samples[0].x,loop.samples[0].y);ctx.strokeStyle="#343532";ctx.lineWidth=Math.max(2,4*scalePoint.s);
  for(const side of [-1,1]){ctx.beginPath();for(let i=0;i<loop.samples.length;i++){const sample=loop.samples[i],nx=-Math.sin(sample.angle)*11*side,ny=Math.cos(sample.angle)*11*side,p=project(sample.x+nx,sample.y+ny);if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y)}ctx.closePath();ctx.stroke()}
  ctx.strokeStyle="#5b5145";ctx.lineWidth=Math.max(2,7*scalePoint.s);for(let i=0;i<loop.samples.length;i+=3){const sample=loop.samples[i],nx=-Math.sin(sample.angle)*21,ny=Math.cos(sample.angle)*21,p1=project(sample.x-nx,sample.y-ny),p2=project(sample.x+nx,sample.y+ny);ctx.beginPath();ctx.moveTo(p1.x,p1.y);ctx.lineTo(p2.x,p2.y);ctx.stroke()}
 }
 ctx.restore()
}
function buildingObscuresPlayer(b){return b.y<player.y+700&&b.y+b.h>player.y&&player.x>b.x-35&&player.x<b.x+b.w+35}
function drawBuildingLayer(b){ctx.save();if(buildingObscuresPlayer(b))ctx.globalAlpha=.3;drawBuilding(b);ctx.restore()}
function drawPlantSmoke(x,y,z){
 const now=performance.now()/1300;
 for(let i=0;i<6;i++){
   const age=(now+i/6)%1,p=project(x+Math.sin(now*2+i)*18*age,y+age*36,z+age*150),r=(10+age*26)*p.s;
   ctx.fillStyle=`rgba(61,60,57,${.42*(1-age)})`;ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();
 }
}
function drawPlantTower(x,y,h,baseR,neckR,topR,active=false){
 poly([[x-baseR,y,0],[x-neckR,y,h*.64],[x-topR,y,h],[x+topR,y,h],[x+neckR,y,h*.64],[x+baseR,y,0]],active?"#68645e":"#8f8d86","#44433f");
 const top=project(x,y,h),ground=project(x,y,0);ctx.fillStyle=active?"#403d39":"#6d6c67";ctx.beginPath();ctx.ellipse(top.x,top.y,topR*top.s,topR*.28*top.s,0,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle=active?"#b9a16f":"#bbb7ad";ctx.lineWidth=Math.max(2,9*top.s);for(const f of [.56,.78]){const p=project(x,y,h*f);ctx.beginPath();ctx.moveTo(p.x-neckR*p.s,p.y);ctx.lineTo(p.x+neckR*p.s,p.y);ctx.stroke()}
 if(active)drawPlantSmoke(x,y,h);else{ctx.strokeStyle="#4e4c47";ctx.lineWidth=Math.max(1,2*ground.s);ctx.strokeRect(ground.x-baseR*.7*ground.s,ground.y-8*ground.s,baseR*1.4*ground.s,8*ground.s)}
}
function drawPowerPlant(b){
 const hall={...b,kind:null,sign:"",x:b.x+(b.kind==="nuclear"?390:70),y:b.y+155,w:b.kind==="nuclear"?390:520,h:210,hgt:b.kind==="nuclear"?82:105,doorX:b.doorX,doorY:b.y+375};
 if(b.kind==="nuclear"){
   drawPlantTower(b.x+125,b.y+135,225,76,43,62);drawPlantTower(b.x+285,b.y+155,205,68,39,55);drawBuilding(hall);
   const tl=project(hall.x+45,hall.y+hall.h+7,hall.hgt*1.5-20),tr=project(hall.x+hall.w-45,hall.y+hall.h+7,hall.hgt*1.5-20),bl=project(hall.x+45,hall.y+hall.h+7,18),br=project(hall.x+hall.w-45,hall.y+hall.h+7,18);ctx.strokeStyle="#762f29";ctx.lineWidth=Math.max(4,13*tl.s);ctx.beginPath();ctx.moveTo(tl.x,tl.y);ctx.lineTo(br.x,br.y);ctx.moveTo(tr.x,tr.y);ctx.lineTo(bl.x,bl.y);ctx.stroke();
   const left=project(b.x+45,b.y+b.h+7,18),right=project(b.x+b.w-45,b.y+b.h+7,18);ctx.strokeStyle="#762f29";ctx.lineWidth=Math.max(3,9*left.s);ctx.setLineDash([14*left.s,10*left.s]);ctx.beginPath();ctx.moveTo(left.x,left.y);ctx.lineTo(right.x,right.y);ctx.stroke();ctx.setLineDash([]);
 }else{
   drawBuilding(hall);drawPlantTower(b.x+690,b.y+150,275,27,21,24,true);
   const conveyor=project(b.x+560,b.y+230,70),feed=project(b.x+690,b.y+170,145);ctx.strokeStyle="#45433f";ctx.lineWidth=Math.max(5,13*conveyor.s);ctx.beginPath();ctx.moveTo(conveyor.x,conveyor.y);ctx.lineTo(feed.x,feed.y);ctx.stroke();
   const now=performance.now()/1400;for(let i=0;i<6;i++){const f=(now+i/6)%1,x=conveyor.x+(feed.x-conveyor.x)*f,y=conveyor.y+(feed.y-conveyor.y)*f,r=Math.max(2,6*conveyor.s);ctx.fillStyle="#232220";ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
   for(let i=0;i<5;i++){const q=project(hall.x+65+i*86,hall.y+hall.h+7,74);ctx.fillStyle="rgba(238,177,72,.88)";ctx.fillRect(q.x-13*q.s,q.y-7*q.s,26*q.s,14*q.s)}
   const beacon=project(hall.x+hall.w*.5,hall.y+hall.h*.5,hall.hgt*1.5+26);ctx.fillStyle=Math.sin(performance.now()/180)>0?"#f1b334":"#7b4d1a";ctx.beginPath();ctx.arc(beacon.x,beacon.y,Math.max(2,7*beacon.s),0,Math.PI*2);ctx.fill();
 }
 const sign=project(b.x+b.w*.5,b.y+b.h+15,72);ctx.fillStyle=b.kind==="nuclear"?"#762f29":"#31553a";ctx.fillRect(sign.x-170*sign.s,sign.y-27*sign.s,340*sign.s,34*sign.s);ctx.fillStyle="#f0eadc";ctx.font="900 "+Math.max(9,13*sign.s)+"px Arial";ctx.textAlign="center";ctx.fillText(b.kind==="nuclear"?"GESCHLOSSEN · KEIN ZUTRITT":"IN BETRIEB · OFFEN",sign.x,sign.y-9*sign.s);ctx.textAlign="left";
}
function drawBuilding(b){
 if(b.kind){drawPowerPlant(b);return}
 const H=b.hgt*1.5;
 const corners=[[b.x,b.y],[b.x+b.w,b.y],[b.x+b.w,b.y+b.h],[b.x,b.y+b.h]],
       base=corners.map(p=>project(p[0],p[1],0)),
       top=corners.map(p=>project(p[0],p[1],H));
 ctx.fillStyle="#585652";
 ctx.beginPath();ctx.moveTo(base[2].x,base[2].y);ctx.lineTo(base[3].x,base[3].y);ctx.lineTo(top[3].x,top[3].y);ctx.lineTo(top[2].x,top[2].y);ctx.closePath();ctx.fill();
 ctx.fillStyle="#706d67";
 ctx.beginPath();ctx.moveTo(base[1].x,base[1].y);ctx.lineTo(base[2].x,base[2].y);ctx.lineTo(top[2].x,top[2].y);ctx.lineTo(top[1].x,top[1].y);ctx.closePath();ctx.fill();
 ctx.fillStyle="#98958d";
 ctx.beginPath();ctx.moveTo(top[0].x,top[0].y);for(let i=1;i<4;i++)ctx.lineTo(top[i].x,top[i].y);ctx.closePath();ctx.fill();ctx.strokeStyle="#484743";ctx.stroke();

 // rows of front windows make the institutions read as actual multi-storey buildings.
 for(let wx=b.x+55;wx<b.x+b.w-35;wx+=82){
   for(let z=42;z<H-28;z+=50){
     const q=project(wx,b.y+b.h+4,z);
     const ws=Math.max(5,22*q.s),hs=Math.max(4,14*q.s);
     ctx.fillStyle="#444541";ctx.fillRect(q.x-ws/2,q.y-hs/2,ws,hs);
     ctx.fillStyle="rgba(225,220,207,.16)";ctx.fillRect(q.x-ws*.35,q.y-hs*.35,ws*.25,hs*.7);
   }
 }

 // entrance, canopy and bureaucratic plaque.
 const door=project(b.doorX,b.doorY+2,0),canopy=project(b.doorX,b.doorY+1,26);
 ctx.fillStyle="#292a28";ctx.fillRect(door.x-16*door.s,door.y-32*door.s,32*door.s,32*door.s);
 ctx.fillStyle="#b8b3a7";ctx.fillRect(canopy.x-25*canopy.s,canopy.y-4*canopy.s,50*canopy.s,5*canopy.s);
 const plaque=project(b.doorX+36,b.doorY+1,35);
 ctx.fillStyle="#ddd8cb";ctx.fillRect(plaque.x-18*plaque.s,plaque.y-9*plaque.s,36*plaque.s,16*plaque.s);

 // roof vent / antenna.
 const roof=project(b.x+b.w*.5,b.y+b.h*.5,H+16);
 ctx.strokeStyle="#454440";ctx.lineWidth=Math.max(1,2*roof.s);
 ctx.beginPath();ctx.moveTo(roof.x,roof.y);ctx.lineTo(roof.x,roof.y-28*roof.s);ctx.stroke();
 ctx.fillStyle="#64615b";ctx.fillRect(roof.x-12*roof.s,roof.y-6*roof.s,24*roof.s,7*roof.s);

 const sign=project(b.x+b.w*.5,b.y+b.h+8,H*.58);
 if(sign.s>.2){
   ctx.fillStyle="#eee9dd";ctx.font="900 "+Math.max(9,16*sign.s)+"px Arial";ctx.textAlign="center";ctx.fillText(b.name,sign.x,sign.y);
   ctx.font="700 "+Math.max(6,8*sign.s)+"px Arial";ctx.fillText(b.sign,sign.x,sign.y+13*sign.s);ctx.textAlign="left";
 }
}
function drawGarden(){
 for(let i=0;i<4;i++){
   const x=schreber.x+45+i*125,y=schreber.y+110,p=project(x,y,0);
   ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.s,p.s);
   ctx.fillStyle="#8e887c";ctx.fillRect(-26,-42,52,42);
   ctx.fillStyle="#4d4c48";ctx.beginPath();ctx.moveTo(-32,-42);ctx.lineTo(0,-65);ctx.lineTo(32,-42);ctx.fill();ctx.restore()
 }
 const sign=project(schreber.x+schreber.w*.5,schreber.y+schreber.h-30,0);
 ctx.fillStyle="#e5dfd2";ctx.fillRect(sign.x-92*sign.s,sign.y-28*sign.s,184*sign.s,25*sign.s);
 ctx.fillStyle="#171717";ctx.font="900 "+Math.max(7,10*sign.s)+"px Arial";ctx.textAlign="center";
 ctx.fillText("SCHREBERGÄRTEN · RASEN VERBOTEN",sign.x,sign.y-11*sign.s);ctx.textAlign="left";

 // police allotment perimeter fencing.
 const r=policeGarden,posts=[];
 for(let x=r.x;x<=r.x+r.w;x+=120){posts.push([x,r.y],[x,r.y+r.h])}
 for(let y=r.y;y<=r.y+r.h;y+=120){posts.push([r.x,y],[r.x+r.w,y])}
 for(const [x,y] of posts){const p=project(x,y,25);ctx.fillStyle="#4f4e49";ctx.fillRect(p.x-2*p.s,p.y-24*p.s,4*p.s,24*p.s)}

 const maze=project(policeGarden.x+policeGarden.w*.5,policeGarden.y+policeGarden.h-20,0);
 ctx.fillStyle="#e5dfd2";ctx.fillRect(maze.x-115*maze.s,maze.y-30*maze.s,230*maze.s,27*maze.s);
 ctx.fillStyle="#171717";ctx.font="900 "+Math.max(7,10*maze.s)+"px Arial";ctx.textAlign="center";
 ctx.fillText("WACHEN-SCHREBERGARTEN · NUR AUF DEM WEG",maze.x,maze.y-12*maze.s);ctx.textAlign="left";
}
function drawBorderSign(){
 for(const gate of borderGates){
   const p=project(gate.x+gate.w/2,BORDER_Y,104);if(p.x<-260||p.x>width+260||p.y<-210||p.y>height+210)continue;const s=p.s;
   ctx.save();ctx.translate(p.x,p.y);ctx.scale(s,s);
   ctx.fillStyle="#d8d0bd";ctx.strokeStyle="#171717";ctx.lineWidth=5;ctx.fillRect(-154,-92,308,88);ctx.strokeRect(-154,-92,308,88);
   ctx.fillStyle="#762f29";ctx.fillRect(-146,-84,292,18);ctx.fillStyle="#f2ede2";ctx.textAlign="center";ctx.font="900 10px Arial";ctx.fillText("AMTLICHE BRANDMAUER",0,-71);
   ctx.fillStyle="#171717";ctx.font="900 22px Arial";ctx.fillText("DEUTSCHLAND  ⇄  BERLIN",0,-42);
   ctx.font="800 11px Arial";ctx.fillText("NUR DEUTSCH          DENG-LISCH",0,-18);
   ctx.strokeStyle="#252525";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-132,-3);ctx.lineTo(-132,105);ctx.moveTo(132,-3);ctx.lineTo(132,105);ctx.stroke();ctx.restore()
 }
}

function drawCrossingSign(sign){
 const ground=project(sign.x,sign.y,0),p=project(sign.x,sign.y,68);if(p.x<-80||p.x>width+80||p.y<-100||p.y>height+100)return;const s=p.s;
 ctx.strokeStyle="#3a3b39";ctx.lineWidth=Math.max(2,4*s);ctx.beginPath();ctx.moveTo(ground.x,ground.y);ctx.lineTo(p.x,p.y);ctx.stroke();
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(s,s);ctx.fillStyle="#1f4d79";ctx.strokeStyle="#e6e1d5";ctx.lineWidth=3;ctx.fillRect(-18,-18,36,36);ctx.strokeRect(-18,-18,36,36);ctx.fillStyle="#f1ede2";ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(13,12);ctx.lineTo(-13,12);ctx.closePath();ctx.fill();ctx.strokeStyle="#1e1e1d";ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-5,3,0,Math.PI*2);ctx.moveTo(0,-2);ctx.lineTo(-2,6);ctx.moveTo(-2,2);ctx.lineTo(6,5);ctx.moveTo(-2,6);ctx.lineTo(-7,11);ctx.moveTo(-2,6);ctx.lineTo(4,12);ctx.stroke();ctx.restore()
}
function drawTrafficLight(light){
 const ground=project(light.x,light.y,0),p=project(light.x,light.y,60);if(p.x<-80||p.x>width+80||p.y<-100||p.y>height+100)return;const s=p.s;
 ctx.strokeStyle="#363735";ctx.lineWidth=Math.max(2,4*s);ctx.beginPath();ctx.moveTo(ground.x,ground.y);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.save();ctx.translate(p.x,p.y);ctx.scale(s,s);ctx.fillStyle="#2d2e2c";ctx.fillRect(-12,-24,24,48);ctx.fillStyle=light.green?"#4b2725":"#df332c";ctx.beginPath();ctx.arc(0,-12,7,0,Math.PI*2);ctx.fill();ctx.fillStyle=light.green?"#36c469":"#284b31";ctx.beginPath();ctx.arc(0,12,7,0,Math.PI*2);ctx.fill();ctx.restore()
 if(light.sign){ctx.save();ctx.translate(p.x,p.y-43*s);ctx.scale(s,s);ctx.fillStyle="#1f4d79";ctx.strokeStyle="#e6e1d5";ctx.lineWidth=3;ctx.fillRect(-14,-14,28,28);ctx.strokeRect(-14,-14,28,28);ctx.fillStyle="#f1ede2";ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(10,9);ctx.lineTo(-10,9);ctx.closePath();ctx.fill();ctx.restore()}
}

function drawAsset(name,x,y,w,h,angle=0){
 const p=project(x,y,0),img=assets[name];
 if(!img||!img.complete||!img.naturalWidth)return false;
 const margin=Math.max(w,h)*p.s+120;
 if(p.x<-margin||p.x>width+margin||p.y<-margin||p.y>height+margin)return false;
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);
 ctx.drawImage(img,-w*p.s/2,-h*p.s,w*p.s,h*p.s);
 ctx.restore();return true
}
function drawWurstPickup(item){
 const p=project(item.x,item.y,0);if(p.x<-120||p.x>width+120||p.y<-140||p.y>height+140)return;const s=clamp(p.s,.42,1.12),def=WURST_TYPES[item.wurstType],pieces=def.pieces;
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(s,s);ctx.rotate(Math.sin(performance.now()/550+item.variant)*.08);ctx.lineCap="round";
 for(let i=0;i<pieces;i++){const y=(i-(pieces-1)/2)*9,x=pieces===4?(i-1.5)*12:0;ctx.strokeStyle="#292725";ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(x-17,y);ctx.lineTo(x+17,y);ctx.stroke();ctx.strokeStyle=def.color;ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(x-17,y);ctx.lineTo(x+17,y);ctx.stroke();ctx.strokeStyle="rgba(238,226,203,.65)";ctx.lineWidth=1.5;for(let g=-8;g<=8;g+=8){ctx.beginPath();ctx.moveTo(x+g-2,y-4);ctx.lineTo(x+g+2,y+4);ctx.stroke()}}
 ctx.fillStyle="#eee9dc";ctx.strokeStyle="#171717";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,-25,11,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle="#171717";ctx.font="900 8px Arial";ctx.textAlign="center";ctx.fillText(def.mark,0,-22);ctx.font="900 7px Arial";ctx.fillText(def.short,0,25+pieces*2);ctx.restore()
}
function drawBillboard(prop){
 const art=desktopBillboards.matches&&prop.billboard&&assets[prop.billboard.asset];
 if(!art||!art.complete||!art.naturalWidth)return drawAsset(prop.asset,prop.x,prop.y,prop.w,prop.h);
 const p=project(prop.x,prop.y,0),w=190*p.s,h=142.5*p.s,post=28*p.s;
 if(p.x<-w||p.x>width+w||p.y<-h-post||p.y>height+post)return false;
 ctx.save();ctx.translate(p.x,p.y);ctx.strokeStyle="#333432";ctx.lineWidth=Math.max(3,7*p.s);ctx.beginPath();ctx.moveTo(-w*.31,0);ctx.lineTo(-w*.31,-post);ctx.moveTo(w*.31,0);ctx.lineTo(w*.31,-post);ctx.stroke();ctx.fillStyle="#222";ctx.fillRect(-w/2-4*p.s,-h-post-4*p.s,w+8*p.s,h+8*p.s);ctx.drawImage(art,-w/2,-h-post,w,h);ctx.restore();return true
}
function sprite(x,y,label,type,accent){
 const p=project(x,y,0);
 if(p.x<-140||p.x>width+140||p.y<-180||p.y>height+180)return;
 const s=clamp(p.s,.42,1.12),phase=performance.now()/145+(x+y)*.01,swing=Math.sin(phase)*8;
 if(["currywurst","bratwurst","brezel","pfand"].includes(type)&&drawAsset(type,x,y,type==="pfand"?30:54,type==="pfand"?48:40))return;
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(s,s);
 if(type==="person"||type==="police"){const body=type==="police"?"#303943":(accent||"#45443f");ctx.strokeStyle=body;ctx.lineWidth=5;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(-4,-8);ctx.lineTo(-8+swing*.22,13);ctx.moveTo(4,-8);ctx.lineTo(8-swing*.22,13);ctx.moveTo(-7,-23);ctx.lineTo(-13-swing*.35,-5);ctx.moveTo(7,-23);ctx.lineTo(13+swing*.35,-5);ctx.stroke();ctx.fillStyle=body;ctx.fillRect(-9,-30,18,25);ctx.fillStyle="#d0c8b8";ctx.beginPath();ctx.arc(0,-39,8,0,Math.PI*2);ctx.fill();if(type==="police"){ctx.fillStyle="#222b34";ctx.fillRect(-10,-48,20,5);ctx.fillStyle="#eee";ctx.font="900 7px Arial";ctx.fillText("POL",-7,-13)}}
 if(type==="bin"){ctx.fillStyle="#555b54";ctx.fillRect(-15,-34,30,34)}if(type==="chairs"){ctx.strokeStyle="#4f4e49";ctx.lineWidth=3;ctx.strokeRect(-26,-22,20,22);ctx.strokeRect(7,-22,20,22)}if(type==="hedge"){ctx.fillStyle="#4e594a";ctx.fillRect(-36,-28,72,28)}
 if(label&&s>.28){ctx.fillStyle="#171717";ctx.font="800 8px Arial";ctx.textAlign="center";ctx.fillText(label,0,18);ctx.textAlign="left"}ctx.restore()}
function drawRegisteredNpc(n,key,label=n.name){
 const p=project(n.x,n.y,0),atlas=npcSpriteAtlases[key],img=atlas.canvas;if(!img){if(key==="merkel")drawAsset("merkel",n.x,n.y,46,74);else sprite(n.x,n.y,label,"person","#263b59");return}
 if(p.x<-180||p.x>width+180||p.y<-210||p.y>height+210)return;const fw=img.width/atlas.cols,fh=img.height/atlas.rows,s=clamp(p.s,.42,1.12),size=atlas.drawSize;
 ctx.save();ctx.translate(p.x,p.y);ctx.scale((n.spriteFlip?-1:1)*s,s);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.drawImage(img,(n.spriteFrame||0)*fw,(n.spriteRow||0)*fh,fw,fh,-size/2,-size+8,size,size);ctx.restore();
 ctx.fillStyle="#171717";ctx.font="800 "+Math.max(7,8*p.s)+"px Arial";ctx.textAlign="center";ctx.fillText(label,p.x,p.y+18*p.s);ctx.textAlign="left"
}
function drawMerkelNpc(n){drawRegisteredNpc(n,"merkel","ANGELA MERKEL · SATIRE")}
function drawBorderPourer(n){drawRegisteredNpc(n,"borderPourer","FRIEDRICH MERZ · FIKTIONALE SATIRE")}
function drawBayernNpc(n){drawRegisteredNpc(n,"bayern")}
function drawAliceNpc(n){drawRegisteredNpc(n,"alice")}
function drawDistrictLabels(){
 for(const d of districtLabels){
   const p=project(d.x,d.y,4);
   if(p.x<-220||p.x>width+220||p.y<-120||p.y>height+120)continue;
   ctx.fillStyle="rgba(226,221,210,.78)";
   const w=Math.max(110,ctx.measureText(d.text).width+22);
   ctx.fillRect(p.x-w/2,p.y-14,w,21);
   ctx.fillStyle="#34332f";ctx.font="900 9px Arial";ctx.textAlign="center";ctx.fillText(d.text,p.x,p.y);ctx.textAlign="left";
 }
}

function drawPoster(){const p=project(1570,530,90);if(p.x<-160||p.x>width+160||p.y<-180||p.y>height+180)return;const s=p.s;ctx.save();ctx.translate(p.x,p.y);ctx.scale(s,s);ctx.fillStyle="#ded8cb";ctx.fillRect(-58,-72,116,84);ctx.strokeStyle="#222";ctx.strokeRect(-58,-72,116,84);ctx.fillStyle="#777";ctx.beginPath();ctx.ellipse(0,-43,20,25,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#494949";ctx.beginPath();ctx.moveTo(-22,-50);ctx.quadraticCurveTo(0,-72,24,-50);ctx.lineTo(17,-59);ctx.lineTo(-16,-59);ctx.closePath();ctx.fill();ctx.fillStyle="#222";ctx.font="900 8px Arial";ctx.textAlign="center";ctx.fillText("FRIEDRICH MERZ",0,-8);ctx.font="7px Arial";ctx.fillText("SATIRISCHER AUSHANG",0,3);ctx.restore()}
function drawTrain(train){
 const centers=train.cars.map(car=>project(car.x,car.y,0));if(centers.every(p=>p.x<-220||p.x>width+220||p.y<-180||p.y>height+180))return;
 ctx.save();ctx.lineCap="round";for(let i=0;i<centers.length-1;i++){ctx.strokeStyle="#202120";ctx.lineWidth=15;ctx.beginPath();ctx.moveTo(centers[i].x,centers[i].y);ctx.lineTo(centers[i+1].x,centers[i+1].y);ctx.stroke();ctx.strokeStyle="#5b5b56";ctx.lineWidth=5;ctx.stroke()}ctx.restore();
 for(let i=train.cars.length-1;i>=0;i--){const car=train.cars[i],p=centers[i],ahead=project(car.x+Math.cos(car.angle)*100,car.y+Math.sin(car.angle)*100,0),scale=Math.hypot(ahead.x-p.x,ahead.y-p.y)/100,angle=Math.atan2(ahead.y-p.y,ahead.x-p.x),endCar=i===0||i===train.cars.length-1;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);ctx.translate(0,Math.sin(performance.now()*.04+i)*train.bump*4);ctx.scale(scale,scale);ctx.fillStyle="rgba(24,24,23,.28)";ctx.fillRect(-116,15,232,62);ctx.fillStyle="#eee9df";ctx.strokeStyle=train.queued?"#7b2d29":"#343434";ctx.lineWidth=4;ctx.beginPath();ctx.roundRect(-110,-58,220,72,endCar?17:6);ctx.fill();ctx.stroke();ctx.fillStyle="#c43d36";ctx.fillRect(-108,-17,216,25);ctx.fillStyle="#39454b";for(let w=-84;w<=84;w+=42)ctx.fillRect(w,-48,28,19);ctx.fillStyle="#2d2d2c";for(const wheel of [-74,74]){ctx.beginPath();ctx.arc(wheel,17,11,0,Math.PI*2);ctx.fill()}if(i===Math.floor(train.cars.length/2)){ctx.fillStyle="#f0eadf";ctx.font="900 10px Arial";ctx.textAlign="center";ctx.fillText("AMT-BAHN",0,1)}ctx.restore()}
}
function drawTrafficCar(car){
 const p=project(car.x,car.y,0),ahead=project(car.x+Math.cos(car.angle)*100,car.y+Math.sin(car.angle)*100,0);if(p.x<-150||p.x>width+150||p.y<-130||p.y>height+130)return;const scale=Math.hypot(ahead.x-p.x,ahead.y-p.y)/100,angle=Math.atan2(ahead.y-p.y,ahead.x-p.x);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);ctx.scale(scale*VEHICLE_RENDER_SCALE,scale*VEHICLE_RENDER_SCALE);ctx.fillStyle="rgba(20,20,19,.27)";ctx.fillRect(-53,15,106,40);ctx.fillStyle=car.color;ctx.strokeStyle="#292a28";ctx.lineWidth=3;
 if(car.kind==="beetle"){ctx.beginPath();ctx.roundRect(-52,-28,104,48,22);ctx.fill();ctx.stroke();ctx.fillStyle="#39464a";ctx.beginPath();ctx.ellipse(-2,-23,29,20,0,Math.PI,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle="rgba(224,231,226,.42)";ctx.fillRect(0,-39,3,25)}
 else{ctx.beginPath();ctx.roundRect(-52,-27,104,48,6);ctx.fill();ctx.stroke();ctx.fillStyle="#354247";ctx.fillRect(-25,-35,55,26);ctx.strokeRect(-25,-35,55,26);ctx.fillStyle="rgba(225,232,226,.35)";ctx.fillRect(1,-34,3,24);ctx.fillStyle="#ded6b9";ctx.fillRect(39,-22,12,8)}
 ctx.fillStyle="#1f201f";for(const x of [-34,34]){ctx.beginPath();ctx.arc(x,20,9,0,Math.PI*2);ctx.fill()}ctx.fillStyle=car.queued?"#ff3c2e":"#7c2926";ctx.fillRect(-51,-18,5,8);ctx.fillRect(-51,3,5,8);ctx.fillStyle="#ece5c8";ctx.fillRect(46,-18,5,8);ctx.fillRect(46,3,5,8);ctx.restore();if(car.honkFlash>0){ctx.save();ctx.globalAlpha=clamp(car.honkFlash*1.8,0,1);ctx.fillStyle="#171717";ctx.font="900 11px Arial";ctx.textAlign="center";ctx.fillText("MÖÖP! MÖÖP!",p.x,p.y-45*scale);ctx.restore()}
}
function drawPoliceCar(car){
 const p=project(car.x,car.y,0),ahead=project(car.x+Math.cos(car.angle)*100,car.y+Math.sin(car.angle)*100,0);if(p.x<-150||p.x>width+150||p.y<-130||p.y>height+130)return;const scale=Math.hypot(ahead.x-p.x,ahead.y-p.y)/100,angle=Math.atan2(ahead.y-p.y,ahead.x-p.x),flash=Math.floor(performance.now()/125)%2;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);ctx.scale(scale*VEHICLE_RENDER_SCALE,scale*VEHICLE_RENDER_SCALE);ctx.fillStyle="rgba(20,20,19,.3)";ctx.fillRect(-56,14,112,45);ctx.fillStyle="#c8cbc8";ctx.strokeStyle="#252725";ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-55,-31,110,52,12);ctx.fill();ctx.stroke();ctx.fillStyle="#225893";ctx.fillRect(-43,-8,28,19);ctx.fillRect(15,-8,28,19);ctx.fillRect(-11,-30,22,12);ctx.fillStyle="#344047";ctx.fillRect(-25,-25,50,15);ctx.fillStyle=flash?"#2f7cff":"#163f93";ctx.fillRect(-13,-35,12,7);ctx.fillStyle=flash?"#163f93":"#2f7cff";ctx.fillRect(1,-35,12,7);ctx.fillStyle="#222";for(const x of [-37,37]){ctx.beginPath();ctx.arc(x,21,9,0,Math.PI*2);ctx.fill()}ctx.fillStyle="#eef3f5";ctx.font="900 7px Arial";ctx.textAlign="center";ctx.fillText("POLIZEI",-29,4);ctx.fillText("POLIZEI",29,4);ctx.restore()
}
function drawPoliceHelicopter(helicopter){
 const ground=project(helicopter.x,helicopter.y,0),p=project(helicopter.x,helicopter.y,240),s=clamp(p.s,.5,1.08);if(p.x<-190||p.x>width+190||p.y<-190||p.y>height+180)return;ctx.save();if(helicopter.spotlight){const beam=ctx.createLinearGradient(p.x,p.y,ground.x,ground.y);beam.addColorStop(0,"rgba(244,236,174,.18)");beam.addColorStop(1,"rgba(244,236,174,.04)");ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(p.x-10*s,p.y+8*s);ctx.lineTo(ground.x-72*s,ground.y+20*s);ctx.lineTo(ground.x+72*s,ground.y+20*s);ctx.lineTo(p.x+10*s,p.y+8*s);ctx.closePath();ctx.fill()}ctx.fillStyle="rgba(17,17,16,.2)";ctx.beginPath();ctx.ellipse(ground.x,ground.y+9*s,62*s,17*s,0,0,Math.PI*2);ctx.fill();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(Math.sin(helicopter.angle),Math.cos(helicopter.angle)));ctx.scale(s,s);ctx.fillStyle="#171918";ctx.strokeStyle="#050505";ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,0,41,23,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillRect(-4,-6,88,12);ctx.beginPath();ctx.moveTo(78,-6);ctx.lineTo(105,-22);ctx.lineTo(98,0);ctx.lineTo(105,22);ctx.lineTo(78,6);ctx.closePath();ctx.fill();ctx.fillStyle="#28333a";ctx.beginPath();ctx.ellipse(-20,-5,17,12,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#0b0c0c";ctx.lineWidth=5;ctx.rotate(helicopter.rotor);ctx.beginPath();ctx.moveTo(-75,0);ctx.lineTo(75,0);ctx.moveTo(0,-75);ctx.lineTo(0,75);ctx.stroke();ctx.restore()
}
function drawWorld(){
 drawGround();drawGarden();drawDistrictLabels();
 const drawables=[{d:0,fn:drawPlayer},{d:player.y-530,fn:drawPoster}];
 for(const b of buildings)drawables.push({d:player.y-(b.y+b.h),fn:()=>drawBuildingLayer(b)});
 for(const f of fireSources)drawables.push({d:player.y-f.y,fn:()=>drawFireSource(f)});
 for(const train of trains)drawables.push({d:player.y-train.y,fn:()=>drawTrain(train)});
 for(const car of trafficCars)drawables.push({d:player.y-car.y,fn:()=>drawTrafficCar(car)});
 for(const n of npcs)drawables.push({d:player.y-n.y,fn:()=>n.special==="merkel"?drawMerkelNpc(n):n.special==="borderPourer"?drawBorderPourer(n):n.special==="bayern"?drawBayernNpc(n):n.special==="alice"?drawAliceNpc(n):n.spriteKind?drawRegisteredNpc(n,n.spriteKind):sprite(n.x,n.y,n.name,"person","#4f4d48")});
 for(const p of police)drawables.push({d:player.y-p.y,fn:()=>sprite(p.x,p.y,"POLIZEI","police")});
 for(const car of policeVehicles)drawables.push({d:player.y-car.y,fn:()=>drawPoliceCar(car)});
 for(const p of pickups)if(!p.taken)drawables.push({d:player.y-p.y,fn:()=>p.wurstType?drawWurstPickup(p):sprite(p.x,p.y,p.label,p.type==="pfand"?"pfand":p.type)});
 for(const o of normObjects)drawables.push({d:player.y-o.y,fn:()=>sprite(o.x,o.y,o.fixed?"NORMIERT":"! "+o.label,o.type,o.fixed?"#3f5b43":"#6c3d37")});
 for(const prop of props)drawables.push({d:player.y-prop.y,fn:()=>prop.asset==="faxbillboard"?drawBillboard(prop):drawAsset(prop.asset,prop.x,prop.y,prop.w,prop.h)});
 for(const sign of crossingSigns)drawables.push({d:player.y-sign.y,fn:()=>drawCrossingSign(sign)});
 for(const light of trafficLights)drawables.push({d:player.y-light.y,fn:()=>drawTrafficLight(light)});
 drawables.sort((a,b)=>b.d-a.d);for(const d of drawables)d.fn();
 for(const helicopter of policeHelicopters)drawPoliceHelicopter(helicopter);
 for(const p of particles){const q=project(p.x,p.y,40);if(q){ctx.fillStyle="#111";ctx.font="800 10px Arial";ctx.textAlign="center";ctx.fillText(p.text,q.x,q.y);ctx.textAlign="left"}}
}
function drawPlayer(){
 const center=project(player.x,player.y,0),s=clamp(center.s,.42,1.12),x=width*.5,y=height*.58,swing=Math.sin(performance.now()/145)*8;
 ctx.save();ctx.translate(x,y);ctx.scale(s,s);
 ctx.strokeStyle="#252525";ctx.lineWidth=5;ctx.lineCap="round";
 ctx.beginPath();ctx.moveTo(-4,-8);ctx.lineTo(-8+swing*.22,13);ctx.moveTo(4,-8);ctx.lineTo(8-swing*.22,13);
 ctx.moveTo(-7,-23);ctx.lineTo(-13-swing*.35,-5);ctx.moveTo(7,-23);ctx.lineTo(13+swing*.35,-5);ctx.stroke();
 ctx.fillStyle="#252525";ctx.fillRect(-9,-30,18,25);
 ctx.fillStyle="#d3cbbb";ctx.beginPath();ctx.arc(0,-39,8,0,Math.PI*2);ctx.fill();
 ctx.fillStyle="#eee9dd";ctx.font="900 8px Arial";ctx.textAlign="center";ctx.fillText(state.lang==="en"?"YOU":"SIE",0,18);ctx.restore();
}
const interactionHint=document.getElementById("interact-hint");
interactionHint.onclick=()=>{
 if(!state.started||state.modal||state.dialogue||state.gameOver||window.GermanyHUD?.paused)return;
 interact();
};
function nearestInteract(){
 if(state.campaign&&!state.modal&&!state.dialogue&&!window.Germany3D?.levelTransition?.active&&(jwd.tour?.phase==='play'||atCampaignDoor())){
  const hint=document.getElementById('interact-hint');if(hint.disabled)hint.disabled=false;hint.hidden=false;
  hint.textContent=jwd.tour?'E · SPIEL VERLASSEN':state.campaign.promise==='pending'?'E · FESTDIENST':'E · FEIERABEND BEANTRAGEN';return;
 }
 if(window.Germany3D?.levelTransition?.active){document.getElementById("interact-hint").hidden=true;return}const spot=getNeighborStandingSpot();if(spot&&!jwd.tour&&(!state.campaign||dist(player.x,player.y,spot.x,spot.y)<185)){const e=document.getElementById('interact-hint');if(!e.disabled)e.disabled=true;e.hidden=!!state.dialogue;e.textContent=state.lang==='en'?'STAND IN THE GROUND HALO':'STELL DICH IN DEN LEUCHTKREIS';return}if(jwd.tour){const t=jwd.tour,n=t.leader||t.actor,near=dist(player.x,player.y,n.x,n.y)<108,english=state.lang==='en',e=document.getElementById('interact-hint'),text=t.phase==='child-arrive'&&!t.summoned?(english?'KEEP THE DOORWAY CLEAR · HARTMUT IS COMING':'TÜR FREIHALTEN · HARTMUT KOMMT'):t.waitingForGuide?(english?'LEAVE ROOM FOR HEIKO TO JOIN YOU':'PLATZ MACHEN · HEIKO KOMMT NACH'):t.pathBlocked?(english?'GIVE YOUR GUIDE ROOM TO PASS':'PLATZ MACHEN · DEIN NACHBAR MÖCHTE DURCH'):t.phase==='ready'&&near?(english?'STAND IN THE HALO · LISTEN':'IN DEN LEUCHTKREIS STELLEN · ZUHÖREN'):t.waiting?(english?'YOUR GUIDE IS WAITING · CATCH UP':'DEIN NACHBAR WARTET · KOMM NÄHER'):(english?'FOLLOW · ':'FOLGE · ')+n.name;if(!e.disabled)e.disabled=true;e.hidden=!!state.dialogue&&!state.dialogueData?.roaming;if(e.textContent!==text)e.textContent=text;return}let label="";
 if(!state.modal&&!state.dialogue&&!window.GermanyHUD?.paused){
  const target=cityInteractionTarget(),n=target?.object;
  if(target?.kind==="parking-car")label=parkingCarLabel(n);
  else if(target?.kind==="parking-resident")label=n.name;
  else if(target?.kind==="parking-station")label=n.label;
  else if(target?.kind==="neighbor")label=n.name;
  else if(target?.kind==="park")label="GÖRLI · KOSTENTAFEL LESEN";
  else if(target?.kind==="memorial")label="DENKMAL LESEN";
  else if(target?.kind==="building")label=n.name;
  else if(target?.kind==="speaker"){
   const focused=target.item.cameraActor===n;
   label=state.lang==="en"?(focused?"ZOOM OUT":"ZOOM IN"):(focused?"HERAUSZOOMEN":"HERANZOOMEN");
  }
  else if(target?.kind==="npc"&&(!n.jwdRole||jwdVoice(n)))label=n.jwdRole?n.name:n.special==="borderPourer"||n.special==="alice"?(state.region==="berlin"?"SATIRE STATEMENT LISTENING":"SATIRISCHE ERKLÄRUNG ANHÖREN"):(state.region==="berlin"?"COMPLAINT LISTENING":"BESCHWERDE ANHÖREN");
  else if(target?.kind==="prop")label=n.label;
  else if(target?.kind==="norm")label=state.campaign?"PRÜFEN":"AUSRICHTEN";
 }
 const e=document.getElementById("interact-hint");if(e.disabled)e.disabled=false;if(e.hidden!==!label)e.hidden=!label;const text=label?"E · "+label:"";if(e.textContent!==text)e.textContent=text
}
function draw(){nearestInteract()}
// Public-domain and traditional melodies arranged as local WebAudio chiptunes.
// Notes are MIDI numbers, durations are quarter-note units, and null is a rest.
const erikaA=[
 [71,1.5],[72,.5],[74,1],[74,1],[74,1],[79,1],[79,1],[83,1],
 [83,1.5],[81,.5],[79,1],[null,3],
 [78,1],[79,1],[81,1],[null,3],
 [83,1.5],[81,.5],[79,1],[null,3]
];
const erikaB=[
 [74,1.5],[79,.5],[78,1],[78,1],[78,1],[78,1],[76,1],[78,1],
 [79,1],[null,3],
 [78,1.5],[79,.5],[81,1],[81,1],[81,1],[81,1],
 [74,1.5],[72,.5],[71,1],[null,3]
];
const MUSIC=[
 {title:"Erika",weight:6,bpm:120,root:55,notes:[...erikaA,...erikaA,...erikaB,...erikaA]},
 {title:"Deutschlandlied · Nationalhymne",weight:8,bpm:100,root:53,notes:[
  [65,1.5],[67,.5],[69,1],[67,1],[70,1],[69,1],[67,.5],[64,.5],
  [65,1],[74,1],[72,1],[70,1],[69,1],[67,1],[69,.5],[65,.5],
  [72,2],[65,1.5],[67,.5],[69,1],[67,1],[70,1],[69,1],[67,.5],
  [64,.5],[65,1],[74,1],[72,1],[70,1],[69,1],[67,1],[69,.5],
  [65,.5],[72,2],[67,1],[69,1],[67,.5],[64,.5],[60,1],[70,1],
  [69,1],[67,.5],[64,.5],[60,1],[72,1],[70,1],[69,1.5],[69,.5],
  [71,1],[71,.5],[72,.5],[72,2],[77,1.5],[76,.5],[76,.5],[74,.5],
  [72,1],[74,1.5],[72,.5],[72,.5],[70,.5],[69,1],[67,1.5],[69,.25],
  [70,.25],[72,.5],[74,.5],[70,.5],[67,.5],[65,1],[69,.5],[67,.5],
  [65,2],[77,1.5],[76,.5],[76,.5],[74,.5],[72,1],[74,1.5],[72,.5],
  [72,.5],[70,.5],[69,1],[67,1.5],[69,.25],[70,.25],[72,.5],[74,.5],
  [70,.5],[67,.5],[65,1],[69,.5],[67,.5],[65,2]
 ]},
 {title:"Badnerlied · Baden-Württemberg",state:"Baden-Württemberg",weight:5,bpm:112,root:55,notes:[
  [62,1],[67,1],[67,1],[62,1],[62,1],[59,1],[62,.5],[59,.5],
  [55,1],[67,1],[69,1.5],[69,.5],[69,1],[69,1],[71,2],[null,1],
  [71,1],[64,1.5],[64,.5],[69,1.5],[67,.5],[66,1],[67,1],[69,1],
  [71,1],[69,1.5],[66,.5],[69,.5],[67,.5],[66,.5],[64,.5],[62,2],
  [null,1],[62,1],[69,1.5],[67,.5],[66,.5],[67,.5],[69,.5],[71,.5],
  [72,2],[null,1],[74,1],[71,1.5],[69,.5],[67,.5],[66,.5],[67,.5],
  [71,.5],[69,1],[74,.75],[74,.25],[74,.5],[72,.5],[71,.5],[69,.5],
  [67,2],[null,.5],[66,.5],[67,.75],[71,.25],[74,2],[null,.5],[68,.5],
  [69,.75],[71,.25],[74,1],[71,.5],[67,.5],[69,1],[71,.5],[69,.5],
  [67,2],[null,1],[62,1],[67,1],[67,.75],[67,.25],[67,1],[null,1]
 ]},
 {title:"Württembergerlied · Württemberg",region:"Württemberg",weight:5,bpm:114,root:55,notes:[
  [62,.5],[62,.5],[67,1],[67,1],[66,1],[66,1],[59,1],[62,.5],
  [59,.5],[55,1],[67,.5],[67,.5],[69,1],[71,1],[69,1],[71,1],
  [69,.5],[74,.5],[73,.5],[71,.5],[69,1],[67,.5],[67,.5],[66,1.5],
  [66,.5],[69,1.5],[69,.5],[62,2],[null,1],[62,.5],[62,.5],[72,1.5],
  [69,.5],[71,1.5],[67,.5],[71,.5],[69,.5],[69,1],[null,1],[62,.5],
  [62,.5],[72,1.5],[69,.5],[71,1.5],[67,.5],[71,.5],[69,.5],[69,1],
  [null,1],[62,.5],[62,.5],[67,1],[67,1],[69,1],[69,1],[74,1.5],
  [71,.5],[67,1],[69,.5],[66,.5],[64,.5],[72,.5],[71,.5],[69,.5],
  [71,1],[69,1],[67,2]
 ]},
 {title:"Die Gedanken sind frei",bpm:120,root:57,notes:[
  [64,.5],[64,.5],[69,1],[69,1],[73,.5],[69,.5],[64,2],[64,1],
  [62,1],[59,1],[64,1],[61,1],[57,1],[64,.5],[64,.5],[69,1],
  [69,1],[73,.5],[69,.5],[64,2],[64,1],[62,1],[59,1],[64,1],
  [61,1],[57,1],[69,1],[68,1],[71,1.5],[68,.5],[69,1],[73,1],
  [69,1],[68,1],[71,1.5],[68,.5],[69,1],[73,1],[69,1],[66,1],
  [66,1],[69,.5],[66,.5],[64,2],[64,.5],[73,.5],[73,.5],[71,.5],
  [69,1],[68,1],[69,2]
 ]},
 {title:"Kein schöner Land",bpm:102,root:55,notes:[
  [62,.5],[62,.5],[62,.5],[67,1],[71,1],[69,.5],[67,.5],[69,1.5],
  [62,.5],[62,.5],[62,.5],[67,1],[71,1],[69,.5],[67,.5],[69,1.5],
  [71,.5],[67,.5],[69,.5],[71,.5],[74,.5],[72,.5],[71,.5],[69,.5],
  [67,.5],[69,.5],[72,.5],[71,.5],[69,.5],[67,1],[69,1],[71,1],
  [null,.5],[71,.5],[67,.5],[69,.5],[71,.5],[74,.5],[72,.5],[71,.5],
  [69,.5],[67,.5],[69,.5],[72,.5],[71,.5],[69,.5],[67,1],[66,1],[67,1]
 ]},
 {title:"Muss i denn · Schwaben",region:"Schwaben",bpm:84,root:50,notes:[
  [62,.25],[64,.25],[66,.5],[66,.25],[69,.25],[67,.5],[67,.25],[71,.25],
  [69,.5],[69,.25],[67,.25],[66,1],[69,.5],[69,.25],[67,.25],[66,.5],
  [66,.25],[69,.25],[67,.5],[67,.5],[64,.5],[69,.5],[66,1],[null,.5],
  [62,.25],[64,.25],[66,.5],[66,.25],[69,.25],[67,.5],[67,.25],[71,.25],
  [69,.5],[69,.25],[67,.25],[66,1],[69,.5],[69,.25],[67,.25],[66,.5],
  [66,.25],[69,.25],[67,.5],[67,.5],[64,.5],[69,.5],[66,1],[null,.5],
  [62,.25],[66,.25],[64,.75],[66,.25],[67,.5],[64,.5],[66,.75],[67,.25],
  [69,.5],[69,.25],[69,.25],[71,.5],[71,.5],[74,.5],[73,.25],[71,.25],
  [69,1],[null,.5],[62,.25],[66,.25],[69,.5],[69,.25],[71,.25],[69,.5],
  [69,.25],[74,.25],[69,.5],[69,.25],[67,.25],[66,1],[69,.5],[69,.25],
  [67,.25],[66,.5],[66,.25],[69,.25],[67,.5],[67,.5],[64,.5],[69,.5],[66,1]
 ]},
 {title:"Auf de schwäbsche Eisebahne · Schwaben",region:"Schwaben",bpm:116,root:48,notes:[
  [67,.75],[67,.25],[67,.5],[67,.5],[67,.5],[67,.5],[72,.5],[72,.5],
  [69,.5],[69,.5],[69,.5],[69,.5],[69,.5],[69,.5],[74,.5],[74,.5],
  [76,.75],[74,.25],[76,.5],[74,.5],[74,.5],[72,.5],[67,1],[67,.5],
  [67,.5],[69,.5],[71,.5],[72,.5],[72,.5],[72,.5],[null,.5],[67,.5],
  [67,.5],[67,.5],[67,.5],[67,.5],[67,.5],[72,1],[69,.5],[69,.5],
  [69,.5],[69,.5],[69,.5],[69,.5],[74,1],[76,.75],[74,.25],[76,.5],
  [74,.5],[74,.5],[72,.5],[67,1],[67,.5],[67,.5],[69,.5],[71,.5],
  [72,.5],[72,.5],[72,1]
 ]},
 {title:"Das Wandern ist des Müllers Lust",bpm:112,root:55,notes:[
  [62,.5],[67,.75],[62,.25],[59,.5],[60,.5],[62,.75],[64,.25],[62,.5],
  [67,.5],[71,.75],[69,.25],[67,.5],[69,.5],[71,.75],[72,.25],[71,.5],
  [67,.5],[71,1],[69,1],[67,1],[null,.5],[62,.5],[69,.5],[69,.5],
  [71,.25],[69,.25],[68,.25],[69,.25],[66,.5],[69,.5],[62,.5],[62,.5],
  [69,.5],[69,.5],[71,.25],[69,.25],[68,.25],[69,.25],[66,.5],[69,.5],
  [62,.5],[62,.5],[64,.5],[66,.5],[67,.5],[69,.5],[71,.75],[69,.25],
  [67,.5],[71,.5],[74,1],[66,1],[67,1]
 ]},
 {title:"Der Mond ist aufgegangen",bpm:96,root:53,notes:[
  [65,1],[67,1],[65,1],[70,1],[69,1],[67,2],[65,1],[69,1],
  [69,1],[69,1],[74,1],[72,1],[70,2],[69,1],[69,1],[69,1],
  [69,1],[70,1],[69,1],[67,2],[null,1],[65,1],[67,1],[65,1],
  [70,1],[69,1],[67,2],[65,1],[69,1],[69,1],[69,1],[74,1],
  [72,1],[70,2],[69,1],[69,1],[69,1],[69,1],[70,1],[69,1],
  [67,1],[67,1],[65,1]
 ]},
 {title:"Glück auf, der Steiger kommt · Saarland",state:"Saarland",weight:3,bpm:120,root:53,notes:[
  [65,2],[64,1],[67,1],[65,2.75],[null,1.25],[69,2],[67,1],[70,1],
  [69,2],[null,1],[65,.5],[67,.5],[69,1],[69,1],[69,1],[67,.5],
  [69,.5],[70,1],[67,.75],[67,.25],[67,1],[67,.5],[69,.5],[70,1],
  [74,1],[74,1],[72,.5],[70,.5],[72,1],[69,.75],[69,.25],[69,1],
  [60,1],[65,2],[67,2],[69,1],[74,1],[72,1],[70,1],[72,2],
  [70,1],[72,1],[69,2]
 ]},
 {title:"Bayernhymne · Bayern",state:"Bayern",weight:4,bpm:94,root:54,notes:[
  [66,.75],[70,.75],[73,1.83],[71,.75],[70,.75],[68,.75],[66,.75],[70,1],
  [66,1],[61,1.83],[63,.75],[61,.5],[59,.5],[58,1.75],[null,.25],[61,.75],
  [66,2.08],[65,.5],[68,1],[71,1.75],[70,.75],[68,.75],[66,.75],[65,1.83],
  [66,.75],[63,.75],[61,1.75],[null,.25],[68,.75],[70,.75],[71,1.33],[70,.5],
  [68,.75],[66,1.5],[65,.75],[68,.75],[70,.75],[71,1.33],[70,.5],[68,.75],
  [66,.75],[73,1.75]
 ]},
 {title:"Berliner Luft · Berlin",state:"Berlin",bpm:122,root:51,notes:[
  [67,.25],[70,.5],[67,.5],[65,.75],[63,.25],[67,.5],[63,.5],[58,.5],[null,.25],
  [67,.25],[70,.75],[67,.25],[72,.75],[67,.25],[74,1],[null,.75],[68,.25],
  [72,.5],[68,.5],[67,.75],[65,.25],[68,.5],[65,.5],[58,.5],[null,.25],[68,.25],
  [72,.75],[68,.25],[74,.75],[68,.25],[72,1],[null,.75],[67,.25],[70,.5],
  [67,.5],[65,.75],[63,.25],[67,.5],[63,.5],[58,.5],[null,.25],[67,.25],
  [70,.75],[67,.25],[72,.75],[67,.25],[74,1],[null,.75],[74,.25],[77,.5],
  [74,.5],[72,.75],[70,.25],[74,.5],[70,.5],[65,.5],[66,.5],[67,1],[69,1],
  [70,1],[null,1.5],[70,1],[null,1],[70,1],[null,1],[70,3.5],[67,1.5],
  [66,.5],[67,.5],[75,.5],[67,.5],[74,.5],[72,.5],[null,.5],[72,.5],
  [null,.5],[72,.5],[null,1.5],[67,1.5],[66,.5],[67,.5],[75,.5],[67,.5],
  [74,.5],[72,.5],[null,.5],[72,.5],[null,.5],[72,.5],[null,1.5],[72,1.5],
  [70,.5],[68,.5],[67,.5],[65,.5],[64,.5],[67,.5],[null,.5],[67,.5],
  [null,.5],[67,.5],[null,.5],[65,.75],[64,.25]
 ]},
 {title:"Fritze Bollmann · Brandenburg",state:"Brandenburg",bpm:118,root:52,notes:[
  [64,1],[69,.92],[64,.75],[null,.25],[64,1],[66,.75],[null,.25],[66,1.25],
  [null,.25],[69,.33],[68,1.25],[null,.25],[62,.33],[66,.66],[64,1.67],[null,.33],
  [64,.66],[73,1],[71,.75],[null,.25],[69,.66],[71,.75],[null,.25],[66,.75],
  [null,.25],[71,.66],[69,1.25],[null,.25],[69,.33],[71,.66],[73,1.67],[null,.33],
  [64,.66],[73,.75],[null,.25],[71,.75],[null,.25],[69,.66],[71,.75],[null,.25],
  [66,.75],[null,.25],[71,1],[69,1.25],[null,.25],[69,.33],[68,.66],[69,1.67],
  [null,.33],[64,1],[69,.92],[64,.75],[null,.25],[64,1],[66,.75],[null,.25],
  [66,1.25],[null,.25],[69,.33],[68,1.25],[null,.25],[62,.33],[66,.66],[64,1.67],
  [null,.33],[64,.66],[73,1],[71,.75],[null,.25],[69,.66],[71,.75],[null,.25],
  [66,.75],[null,.25],[71,.66],[69,1.25],[null,.25],[69,.33],[71,.66],[73,1.67],
  [null,.33],[64,.66],[73,.75],[null,.25],[71,.75],[null,.25],[69,.66]
 ]},
 {title:"An der Weser · Bremen",state:"Bremen",bpm:96,root:50,notes:[
  [62,1.5],[67,1],[62,.5],[71,1],[67,.5],[76,.5],[74,1],[71,.5],[67,.75],[66,.25],
  [67,.5],[71,.75],[69,.25],[67,2],[66,.5],[null,.5],[66,.5],[64,1.5],[62,1.25],
  [null,.33],[72,.5],[62,.5],[71,1],[null,1],[74,.5],[71,.5],[76,.5],[74,1],
  [71,.5],[69,1],[67,.5],[null,.5],[71,.5],[null,.5],[71,3],[76,.75],[74,.25],
  [72,.5],[71,1.5],[74,3.75],[71,.25],[67,.25],[71,.25],[74,.5],[null,.5],
  [71,.5],[79,2.08],[78,.25],[76,.5],[78,2.5],[71,.5],[76,2.25],[74,.25],
  [72,.5],[71,1.5],[63,1.33],[64,1.33],[null,1.67],[71,.75],[69,.25],[67,.5],
  [76,.5],[74,.75],[72,.25],[71,1],[69,.25],[67,.25],[69,.25],[71,.5],[null,.5],
  [71,.5],[67,.75],[66,.25],[67,.5],[72,.5],[71,.75],[69,.25],[71,.5],
  [63,.25],[75,.25],[71,.25],[75,.25],[71,1],[null,.5],[71,.5]
 ]},
 {title:"Stadt Hamburg an der Elbe Auen · Hamburg",state:"Hamburg",weight:3,bpm:100,root:48,notes:[
  [48,1],[53,5],[55,.5],[57,1],[55,.5],[53,.5],[52,.5],[53,2],[48,1],[53,.5],
  [57,.5],[60,1.5],[58,.5],[57,1],[55,1],[57,2],[53,1],[57,1],[60,2],[55,2],
  [57,2],[null,.67],[57,.5],[55,.5],[53,.5],[52,.5],[55,1],[60,.5],[64,1],
  [62,1],[60,3.5],[null,.5],[65,1],[60,.75],[65,.25],[69,2],[67,1],[64,.75],
  [67,.25],[72,1],[70,1],[69,1.5],[65,2.5],[74,1.5],[70,3.5],[69,.75],
  [67,.25],[72,1],[65,.5],[67,.5],[69,2],[67,2],[65,2.75]
 ]},
 {title:"Hessenlied · Hessen",state:"Hessen",weight:3,bpm:96,root:53,notes:[
  [60,.5],[65,1.5],[69,.25],[72,1.83],[74,.75],[69,.75],[74,.25],[72,.75],[null,.67],
  [77,.5],[76,.75],[74,1],[72,.75],[70,.5],[74,.5],[72,1.75],[null,.25],[69,.75],
  [null,.67],[60,.5],[65,1.5],[69,.25],[72,1.75],[74,.75],[69,.75],[74,.25],
  [72,.75],[null,.67],[74,.5],[76,.75],[74,.5],[72,.5],[77,.75],[76,.5],
  [74,2.25],[null,.25],[72,.75],[null,2.67],[72,4.83],[null,.67],[70,.5],
  [74,.75],[72,.5],[74,.5],[72,.5],[70,.5],[69,.5],[70,.5],[69,.75],[67,.75],
  [null,1.25],[72,.75],[77,1.75],[null,.25],[72,.75],[69,.75],[74,1.75],
  [null,.25],[74,1.5],[79,1.75],[null,.25],[74,.75],[77,.75],[76,2.75],
  [null,.25],[72,.75]
 ]},
 {title:"Wo de Ostseewellen trecken · Mecklenburg-Vorpommern",state:"Mecklenburg-Vorpommern",bpm:94,root:54,notes:[
  [66,2],[64,1],[62,2],[61,1],[62,2],[61,1],[62,2],[66,1],[71,2],[69,1],
  [64,7.75],[66,1],[67,2],[66,1],[67,2],[66,1],[67,2],[69,1],[73,2],
  [71,1],[66,7.75],[69,1],[74,2],[73,1],[76,2.75],[74,2.75],[73,2],
  [71,1],[74,3],[73,5.75],[71,2],[69,1],[73,1]
 ]},
 {title:"Auf der Lüneburger Heide · Niedersachsen",state:"Niedersachsen",bpm:114,root:48,notes:[
  [60,.5],[64,.5],[69,.5],[67,.5],[66,.5],[67,.5],[69,.5],[67,.5],[66,.5],[67,.5],
  [72,.75],[71,.25],[69,.5],[67,.5],[65,1],[62,.75],[65,.25],[71,.5],[69,.5],
  [68,.5],[69,.5],[71,.5],[69,.5],[68,.5],[69,.5],[74,.75],[72,.25],[71,.5],
  [69,.5],[67,1],[71,.75],[69,.25],[67,.5],[65,.5],[64,.5],[69,.5],[67,2],
  [69,1],[68,.5],[69,.5],[71,1],[72,.75],[69,.25],[67,1],[72,.75],[69,.25],
  [67,1],[72,1],[74,1],[67,1],[76,2.5],[74,.5],[72,.5],[69,.5],[67,1],
  [72,.5],[76,.5],[77,1],[71,1],[72,1]
 ]},
 {title:"Westfalenlied · Nordrhein-Westfalen",state:"Nordrhein-Westfalen",weight:3,bpm:104,root:53,notes:[
  [62,.5],[63,.5],[64,.5],[65,1.5],[67,.5],[69,.5],[70,.5],[67,1.5],[69,.5],
  [70,.5],[72,.5],[74,.5],[70,.5],[65,1],[63,.5],[57,.5],[58,1],[null,.5],
  [62,.5],[63,.75],[64,.25],[65,1.5],[67,.5],[69,.75],[70,.25],[69,1],[67,1],
  [69,.75],[70,.25],[72,1.5],[69,.75],[67,.5],[65,1.25],[null,.5],[65,.5],
  [67,.75],[69,.25],[70,1.5],[69,.5],[67,.75],[65,1.25],[64,.5],[67,.5],
  [69,.75],[67,.25],[72,1.5],[65,.5],[67,.75],[69,.25],[65,1],[null,.5],
  [65,1],[67,.5],[69,2],[72,.75],[70,.25],[69,1],[null,.5],[65,.5],
  [67,.5],[69,.5],[70,.75],[72,.25],[73,1.5],[64,.5],[65,1],[null,.5],
  [62,.5],[63,.5],[64,.5],[65,1.5],[67,.5],[69,.75],[70,.25],[67,1.5],
  [63,.5],[65,.75],[66,.25],[67,1.5],[69,.5],[70,.75],[72,.25],[69,1],
  [null,.5],[65,.5],[70,.75],[72,.25],[74,2],[75,.5],[74,.5],[67,1],
  [null,.5],[67,.5],[69,.75],[70,1.75],[69,.75],[67,.5],[65,.25],[74,1],
  [null,.5],[65,.5],[70,.75],[72,.25],[74,2],[77,.5],[75,.5],[67,1],
  [null,.5],[67,.5],[69,.75],[70,1.75],[69,.5],[67,.75],[69,.25],[70,1]
 ]},
 {title:"Ein Jäger aus Kurpfalz · Rheinland-Pfalz",state:"Rheinland-Pfalz",bpm:118,root:53,notes:[
  [60,.5],[65,.5],[69,3],[72,1],[70,1],[69,1],[67,1],[65,.5],[64,.5],[67,3],
  [72,.5],[69,1],[67,1],[65,1],[null,.5],[69,.5],[72,1.5],[70,.5],[69,1.5],
  [72,.5],[77,.5],[72,1],[69,1],[67,1],[65,.5],[64,.5],[67,3],[72,.5],
  [69,1],[67,1],[65,1],[null,.5],[69,.5],[72,1.5],[70,.5],[69,1.5],
  [72,.5],[77,.5],[72,1],[69,1],[67,1],[65,.5],[64,.5],[67,3],
  [72,.5],[69,1],[67,1],[65,1]
 ]},
 {title:"Dar Vugelbärbaam · Sachsen",state:"Sachsen",bpm:116,root:55,notes:[
  [62,1],[67,1.5],[66,.5],[67,1],[59,1],[64,1.5],[62,.5],[60,1.5],
  [66,.5],[64,1],[62,2],[null,1],[60,1.5],[66,.5],[64,1],[62,2],
  [64,1],[62,1.5],[71,.5],[67,1],[62,3],[67,1.5],[66,.5],[67,1],
  [59,1],[64,1.5],[62,2],[66,.5],[64,1],[62,2],[null,1],[60,1.5],
  [66,.5],[64,1],[72,2],[66,1],[67,4]
 ]},
 {title:"An der Saale hellem Strande · Sachsen-Anhalt",state:"Sachsen-Anhalt",bpm:94,root:50,notes:[
  [62,.5],[64,.5],[66,2],[64,.5],[62,.5],[64,2],[62,.5],[64,.5],[66,.5],
  [67,.5],[69,1],[67,.5],[66,.5],[64,1],[null,1],[69,.5],[71,.5],[69,.5],
  [67,.5],[64,2],[66,1],[69,1.5],[71,.5],[69,.5],[67,.5],[64,2],[66,1],
  [69,1],[71,.5],[67,.5],[66,.5],[69,.5],[66,1],[64,1],[62,1]
 ]},
 {title:"Schleswig-Holstein meerumschlungen",state:"Schleswig-Holstein",weight:4,bpm:96,root:51,notes:[
  [63,.75],[67,.25],[68,2],[72,.5],[70,.5],[68,.5],[70,.5],[72,1.5],[70,.5],
  [68,1],[70,.5],[72,.5],[73,1],[72,.5],[70,.5],[68,1],[70,1],[72,2],
  [70,1.5],[68,1],[67,1.5],[72,1.5],[70,1],[68,1.5],[72,2],[70,1],
  [68,1],[67,1],[65,1],[63,2],[68,1],[63,1],[70,1],[63,1],[72,1],
  [73,.5],[72,.5],[70,2],[72,2],[73,3],[72,.5],[70,.5],[68,2],
  [70,2],[72,2],[68,1],[63,1],[70,1],[63,1],[72,1],[73,.5],[72,.5],
  [70,2],[72,2],[77,3],[73,.5],[70,.5],[75,2],[67,2],[68,2]
 ]},
 {title:"Thüringen, holdes Land",state:"Thüringen",weight:3,bpm:104,root:52,notes:[
  [71,1],[64,1],[66,1],[68,1.5],[69,.5],[66,1],[73,1],[71,1],[66,1],
  [69,1.5],[68,1.5],[66,1],[68,1],[70,1],[71,1.5],[66,1.5],[75,.5],
  [73,.5],[71,1],[70,1],[71,2],[null,1],[69,1],[68,.5],[66,.5],[64,.5],
  [63,.5],[71,1.5],[69,.5],[68,1],[71,1],[69,.5],[68,.5],[66,.5],
  [65,.5],[73,1.5],[71,.5],[69,1],[75,1],[73,1],[71,1],[76,1],
  [75,.5],[73,.5],[71,1.5],[69,.5],[68,1],[66,.5],[68,.5],[69,4],
  [76,1],[75,.5],[73,.5],[71,1.5],[69,.5],[68,2],[66,.5],[68,.5],
  [69,1],[68,2]
 ]},
 {title:"Thüringer Kloß-Kantinenjingle · Original",region:"Thüringen",bpm:132,root:50,notes:[
  [62,.25],[66,.25],[69,.5],[74,.5],[71,.5],[69,.25],[67,.25],[66,.5],
  [64,.5],[62,.5],[57,.25],[61,.25],[64,.5],[69,.5],[67,.5],[66,.25],
  [64,.25],[62,1],[null,.5],[69,.25],[71,.25],[74,.5],[78,.5],[76,.5],
  [74,.25],[71,.25],[69,.5],[67,.5],[66,.5],[62,.25],[64,.25],[66,.5],
  [69,.5],[71,.5],[74,1],[null,.5],[74,.25],[73,.25],[71,.5],[69,.5],
  [67,.5],[66,.25],[64,.25],[62,.5],[57,.5],[61,.5],[64,.25],[66,.25],
  [69,.5],[67,.5],[66,.5],[64,.5],[62,1.5]
 ]}
];
state.neighborLevel=document.documentElement.dataset.directLevel==="neighbors"||new URLSearchParams(location.search).get("geheim")==="nachbarn";
const musicSources=new Set();
let backgroundWasPlaying=false;
let audio=null,musicTimer=null,musicBus=null,soundEffectBus=null,musicOn=true,musicDucked=false,amtMusicMuted=false,currentTune=-1,forcedTune=-1,introMusicFinished=false,introRampFrame=0,sungRampFrame=0,sungMusicActive=false,eightBitTracksSinceSong=0,wurstSongPending=false,wurstSongPlayed=false,wurstTransitioning=false,musicPlaybackSerial=0;
const INTRO_MUSIC_AUDIO="./assets/intro-song.mp3";
const WURST_MUSIC=Object.freeze({title:"Wurst",src:"./assets/audio/music/wurst.mp3"});
const SUNG_MUSIC=Object.freeze([
 {title:"Badnerlied",src:"./assets/audio/music/sung/badnerlied.mp3"},
 {title:"Erika",src:"./assets/audio/music/sung/erika.mp3"},
 {title:"Saargebiet",src:"./assets/audio/music/sung/saargebiet.mp3"}
]),SUNG_MUSIC_PLAYLIST=SUNG_MUSIC.map((_,index)=>index),introMusicAudio=new Audio(INTRO_MUSIC_AUDIO),sungMusicAudio=new Audio(),MUSIC_LEVEL=.4,INTRO_MUSIC_LEVEL=.7,SUNG_MUSIC_LEVEL=.7,SOUND_EFFECT_LEVEL=.8;introMusicAudio.preload="none";introMusicAudio.playsInline=true;introMusicAudio.volume=INTRO_MUSIC_LEVEL;introMusicAudio.dataset.audioClass=AUDIO_CLASS.BACKGROUND;sungMusicAudio.preload="metadata";sungMusicAudio.playsInline=true;sungMusicAudio.volume=SUNG_MUSIC_LEVEL;sungMusicAudio.dataset.audioClass=AUDIO_CLASS.BACKGROUND;
function rampIntroVolume(target,duration){cancelAnimationFrame(introRampFrame);const from=introMusicAudio.volume,started=performance.now(),total=Math.max(1,duration*1000),step=now=>{const progress=clamp((now-started)/total,0,1);introMusicAudio.volume=from+(target-from)*progress;if(progress<1)introRampFrame=requestAnimationFrame(step)};introRampFrame=requestAnimationFrame(step)}
function rampSungVolume(target,duration){cancelAnimationFrame(sungRampFrame);const from=sungMusicAudio.volume,started=performance.now(),total=Math.max(1,duration*1000),step=now=>{const progress=clamp((now-started)/total,0,1);sungMusicAudio.volume=from+(target-from)*progress;if(progress<1)sungRampFrame=requestAnimationFrame(step)};sungRampFrame=requestAnimationFrame(step)}
function rampGain(param,target,duration){const t=audio.currentTime;if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(t);else{param.cancelScheduledValues(t);param.setValueAtTime(param.value,t)}param.linearRampToValueAtTime(target,t+duration)}
function releaseMusicBus(duration=.025){
 clearTimeout(musicTimer);const bus=musicBus;if(!bus)return;musicBus=null;
 rampGain(bus.gain,0,duration);
 // Native stop deadlines survive a blocked main thread or a hidden page.
 const retiring=[...musicSources];for(const source of retiring){try{source.stop(audio.currentTime+duration+.01)}catch{}}
 setTimeout(()=>{bus.disconnect();bus.musicFilter?.disconnect();delete bus.musicFilter;for(const source of retiring)if(musicSources.has(source)){source.onended?.();source.onended=null}},(duration+.03)*1000);
}
function applyAudioDucking(){const ducked=musicDucked||audioTextActive(),factor=ducked?AUDIO_MIX.BACKGROUND:1,duration=ducked?AUDIO_MIX.ATTACK_SECONDS:AUDIO_MIX.RELEASE_SECONDS;rampIntroVolume(amtMusicMuted?0:INTRO_MUSIC_LEVEL*factor,duration);rampSungVolume(amtMusicMuted?0:SUNG_MUSIC_LEVEL*factor,duration);if(!audio)return;if(musicBus)rampGain(musicBus.gain,amtMusicMuted?0:currentMusicLevel()*factor,duration);if(soundEffectBus)rampGain(soundEffectBus.gain,SOUND_EFFECT_LEVEL*factor,duration)}
function setAmtMusicMuted(muted){if(amtMusicMuted===muted)return;amtMusicMuted=muted;if(muted){musicPlaybackSerial++;wurstTransitioning=false;clearTimeout(musicTimer);introMusicAudio.pause();sungMusicAudio.pause();releaseMusicBus()}else if(musicOn)startMusic();applyAudioDucking()}
function setMusicDucked(ducked){musicDucked=ducked;applyAudioDucking()}
function currentMusicLevel(){return state.neighborLevel?.14:MUSIC_LEVEL}
function createMusicBus(){const bus=audio.createGain(),filter=audio.createBiquadFilter(),factor=musicDucked||audioTextActive()?AUDIO_MIX.BACKGROUND:1;bus.audioClass=AUDIO_CLASS.BACKGROUND;bus.musicFilter=filter;bus.gain.value=currentMusicLevel()*factor;filter.type="lowpass";filter.frequency.value=1600;filter.Q.value=.45;bus.connect(filter).connect(masterOutput());return bus}
const midiFreq=note=>440*2**((note-69)/12);
const MUSIC_PLAYLIST=MUSIC.map((_,index)=>index);
function nextTune(){
 if(state.neighborLevel){currentTune=1;return MUSIC[currentTune]}
 if(forcedTune>=0){currentTune=forcedTune;forcedTune=-1;rememberVariant("music",MUSIC_PLAYLIST,currentTune);return MUSIC[currentTune]}
 currentTune=nextVariant("music",MUSIC_PLAYLIST);return MUSIC[currentTune]
}
function stopIntroMusic(){if(introMusicFinished)return;introMusicFinished=true;introMusicAudio.pause()}
function queueNationalAnthem(){forcedTune=1;if(musicOn)startMusic()}
function createMusicVoice(type,start,end,finished){
 const o=audio.createOscillator(),g=audio.createGain();o.type=type;g.gain.value=0;o.connect(g).connect(musicBus);
 musicSources.add(o);o.onended=()=>{if(!musicSources.delete(o))return;o.disconnect();g.disconnect();finished?.()};o.start(start);o.stop(end+.02);
 return {frequency:o.frequency,gain:g.gain};
}
function chip(voice,freq,when,dur,gain=.028){const g=voice.gain;voice.frequency.setValueAtTime(freq,when);g.setValueAtTime(0,when);g.linearRampToValueAtTime(gain,when+.018);g.setValueAtTime(gain,when+dur*.68);g.exponentialRampToValueAtTime(.0001,when+dur);g.setValueAtTime(0,when+dur+.001)}
function stamp(voice,when,gain=.014){const g=voice.gain;voice.frequency.setValueAtTime(78,when);voice.frequency.exponentialRampToValueAtTime(48,when+.065);g.setValueAtTime(0,when);g.linearRampToValueAtTime(gain,when+.002);g.exponentialRampToValueAtTime(.0001,when+.08);g.setValueAtTime(0,when+.081)}
function scheduleTheme(){
 if(document.hidden||!audio||!musicOn)return;
 const tune=nextTune(),quarter=60/tune.bpm,start=audio.currentTime+.1,end=start+tune.notes.reduce((beats,[,length])=>beats+length,0)*quarter,bassCycle=[tune.root,tune.root+7,tune.root+12,tune.root+7];let t=start,beatIndex=0;
 // Three continuous voices, rather than hundreds of live/future oscillator nodes.
 const bus=musicBus,serial=musicPlaybackSerial;
 const lead=createMusicVoice("triangle",start,end),bassVoice=createMusicVoice("sine",start,end),percussion=createMusicVoice("triangle",start,end,()=>{
   // A suspended audio clock cannot finish a score or queue another one.
   if(bus!==musicBus||serial!==musicPlaybackSerial)return;
   clearTimeout(musicTimer);musicTimer=setTimeout(()=>{if(bus===musicBus&&serial===musicPlaybackSerial)schedulePlaylistItem()},10);
 });
 eightBitTracksSinceSong++;
 document.getElementById("mute").title=`NOW PLAYING · ${tune.title}`;
 for(const [note,quarters] of tune.notes){
   const dur=quarters*quarter;
   if(note!==null){
     chip(lead,midiFreq(note-12),t,Math.max(.07,dur*.9),.028);
     const bass=bassCycle[Math.floor(beatIndex/2)%bassCycle.length];
     chip(bassVoice,midiFreq(bass-12),t,Math.max(.06,dur*.94),.016);
   }else{
     for(let beat=0;beat<quarters;beat++)stamp(percussion,t+beat*quarter,beat%2?.009:.011);
   }
   if(note!==null&&Math.floor(beatIndex)%2===0)stamp(percussion,t,.0035);
   t+=dur;beatIndex+=quarters;
 }
}
function finishSungMusic(){if(!sungMusicActive)return;sungMusicActive=false;if(musicOn)musicTimer=setTimeout(schedulePlaylistItem,AUDIO_MIX.REQUIRED_GAP_MS)}
function playSungMusic(song=SUNG_MUSIC[nextVariant("sung-music",SUNG_MUSIC_PLAYLIST)]){if(state.neighborLevel)return;const serial=++musicPlaybackSerial;sungMusicActive=true;eightBitTracksSinceSong=0;sungMusicAudio.src=song.src;sungMusicAudio.volume=0;document.getElementById("mute").title=`NOW PLAYING · ${song.title}`;Promise.resolve(sungMusicAudio.play()).then(()=>{if(serial!==musicPlaybackSerial)return;rampSungVolume(SUNG_MUSIC_LEVEL*(musicDucked||audioTextActive()?AUDIO_MIX.BACKGROUND:1),.12);if(song===WURST_MUSIC){wurstSongPending=false;wurstSongPlayed=true;wurstTransitioning=false}}).catch(()=>{if(serial!==musicPlaybackSerial)return;if(song===WURST_MUSIC)wurstTransitioning=false;finishSungMusic()})}
function playWurstSong(){if(state.neighborLevel||document.hidden||amtMusicMuted||!musicOn||!wurstSongPending||wurstTransitioning)return;const serial=++musicPlaybackSerial;wurstTransitioning=true;clearTimeout(musicTimer);releaseMusicBus(.12);if(!introMusicFinished)rampIntroVolume(0,.12);if(sungMusicActive)rampSungVolume(0,.12);setTimeout(()=>{if(serial!==musicPlaybackSerial||!wurstTransitioning)return;if(state.neighborLevel||document.hidden||amtMusicMuted||!musicOn){wurstTransitioning=false;return}stopIntroMusic();sungMusicAudio.pause();sungMusicActive=false;playSungMusic(WURST_MUSIC)},160)}
function queueWurstSong(){if(wurstSongPlayed||wurstSongPending)return;wurstSongPending=true;playWurstSong()}
function schedulePlaylistItem(){if(document.hidden||!audio||!musicOn||amtMusicMuted||sungMusicActive)return;if(!state.neighborLevel&&forcedTune<0&&eightBitTracksSinceSong>=3){playSungMusic();return}if(!musicBus)musicBus=createMusicBus();scheduleTheme()}
const MUSIC_UNLOCK_EVENTS=["pointerdown","click","keydown"];
function removeMusicUnlockListeners(){for(const type of MUSIC_UNLOCK_EVENTS)document.removeEventListener(type,startMusic,true)}
function startMusic(event){
 if(state.neighborLevel)stopIntroMusic();
 if(document.hidden||!musicOn||amtMusicMuted)return;if(!event&&!introMusicFinished&&introMusicAudio.paused)return;if(event)ensureAudio();if(wurstSongPending&&!state.neighborLevel){playWurstSong();return}if(!introMusicFinished){introMusicAudio.play().catch(()=>{});return}if(sungMusicActive){removeMusicUnlockListeners();sungMusicAudio.play().catch(()=>{});return}if(musicBus||!ensureAudio())return;clearTimeout(musicTimer);musicBus=createMusicBus();removeMusicUnlockListeners();schedulePlaylistItem()
}
introMusicAudio.onerror=()=>{introMusicFinished=true;startMusic()};introMusicAudio.onplay=()=>document.getElementById("mute").title="NOW PLAYING · INTRO SONG";introMusicAudio.onended=()=>{introMusicFinished=true;startMusic()};introMusicAudio.addEventListener("playing",removeMusicUnlockListeners,{once:true});for(const type of MUSIC_UNLOCK_EVENTS)document.addEventListener(type,startMusic,{capture:true});startMusic();
sungMusicAudio.onended=finishSungMusic;sungMusicAudio.onerror=finishSungMusic;
document.getElementById("mute").onclick=()=>{musicOn=!musicOn;document.getElementById("mute").textContent=musicOn?"MUSIC ON":"MUSIC OFF";if(musicOn)startMusic();else{musicPlaybackSerial++;wurstTransitioning=false;clearTimeout(musicTimer);stopIntroMusic();sungMusicAudio.pause();sungMusicActive=false;releaseMusicBus()}};
document.addEventListener("visibilitychange",()=>{
 if(activeStimulus?.family==="quiz"&&activeStimulus.subtitleMode==="synthetic"&&!activeStimulus.localSpeech&&globalThis.speechSynthesis){
  if(document.hidden)speechSynthesis.pause();else speechSynthesis.resume();
  activeStimulus.subtitleElapsed?.();
 }
 if(document.hidden){backgroundWasPlaying=!!musicBus||sungMusicActive||!introMusicAudio.paused;musicPlaybackSerial++;wurstTransitioning=false;clearTimeout(musicTimer);cancelAnimationFrame(introRampFrame);cancelAnimationFrame(sungRampFrame);introRampFrame=sungRampFrame=0;introMusicAudio.pause();sungMusicAudio.pause();releaseMusicBus()}
 else if(backgroundWasPlaying){backgroundWasPlaying=false;startMusic({type:"visibilitychange"})}
});
const humorPages=[
 {title:"1. Begriffsprüfung: Humor",text:"Dieses Spielformular dokumentiert ausschließlich die Kenntnisnahme eines kommunikativen Phänomens und ist keine Rechtsberatung. Humor bezeichnet hier eine erkennbare Abweichung zwischen dem wörtlich Erwartbaren und dem tatsächlich Dargestellten. Diese Abweichung kann durch Witz, Gegenteilsrede, Übertreibung, Untertreibung, Widersinn, Nachahmung, falsche Feierlichkeit oder absichtlich bürokratische Umständlichkeit entstehen. Sie kann Belustigung, Überraschung, Unbehagen, Kritik oder liebevolle Verspottung bezwecken. Ob eine bestimmte Person lacht, entscheidet nicht darüber, ob Humor beabsichtigt war. Ein misslungener, langweiliger oder geschmacklich abgelehnter Witz kann weiterhin als humoristische Mitteilung gemeint sein. Mit der Unterschrift wird weder Geschmack noch Zulässigkeit bescheinigt, sondern nur die Möglichkeit nichtwörtlicher Bedeutung anerkannt.",fields:[{type:"signature",label:"ERSTE HANDSCHRIFTLICHE UNTERSCHRIFT"},{type:"check",label:"Ich bestätige, dass Humor als Möglichkeit menschlicher Verständigung existiert."}],buttons:["WORTLAUT GESEHEN","NICHTLACHEN PROTOKOLLIEREN"]},
 {title:"2. Spottbilder, Zusammenhang und Schlusserklärung",text:"Spöttische Verfremdung formt Personen, Einrichtungen oder Verfahren für Kritik, Spott oder komischen Abstand um. Bei der Gegenteilsrede weichen Wortlaut und gemeinte Aussage voneinander ab; beißender Spott verschärft dies. Verspottende Nachahmung greift bekannte Werke oder Ausdrucksweisen auf. Ein Zerrbild überbetont erkennbare Merkmale. Übertreibung steigert Größe, Häufigkeit oder Folgen; Widersinn führt unlogische, unmögliche oder verfahrensmäßig übertriebene Bestandteile ein. Eine vollkommen ernste Vortragsweise trägt komischen Inhalt mit unbewegtem Gesicht, sachlichem Ton oder Amtsstimme vor. Entscheidend ist der Zusammenhang: Titel, Darstellungsform, offenkundige Unmöglichkeit, innere Widersprüche, Anspielungen und Überzeichnung können die nichtwörtliche Absicht zeigen. Aktenzeichen, Kästchen, Stempel und Unterschriftslinien beweisen keine amtliche Herkunft. Humor zu erkennen bedeutet nicht, ihn gutzuheißen. Eine erfundene Handlung einer überzeichnet dargestellten Person ist nicht automatisch eine Tatsachenbehauptung über die wirkliche Person. Ich erkläre daher: Ich weiß grundsätzlich, was Humor ist, und erwäge vor Einleitung eines parlamentarischen Untersuchungsausschusses, dass das Lächerliche mit Absicht lächerlich sein könnte.",fields:[{type:"signature",label:"ZWEITE UND ABSCHLIESSENDE HANDSCHRIFTLICHE UNTERSCHRIFT"},{type:"text",label:"ORT DER HUMORKENNTNISNAHME",minLength:2},{type:"date",label:"DATUM"},{type:"check",label:"Ich verstehe, dass nicht jede Aussage wörtlich gemeint ist."},{type:"check",label:"Ich verstehe, dass persönliches Nichtlachen einen Witz nicht rückwirkend zur Tatsachenbehauptung macht."},{type:"check",label:"Ich erkenne an, dass dieses Formular selbst Teil des Witzes und kein echter Vertrag ist."}],buttons:["SPOTTABSICHT ERKANNT","WÖRTLICHKEIT VERNEINT","ANTRAG ZUM ANTRAG FREIGEBEN"]}
];
const humorPagesEnglish=[
 {title:"1. Conceptual examination: Humor",text:"This game form records only the acknowledgment of a communicative phenomenon and is not legal advice. Humor means an identifiable discrepancy between what would ordinarily be expected from the literal wording and what is actually presented. That discrepancy may arise through jokes, irony, exaggeration, understatement, absurdity, imitation, false solemnity, or intentionally bureaucratic inconvenience. It may aim to produce amusement, surprise, discomfort, criticism, or affectionate mockery. Whether a particular person laughs does not determine whether humor was intended. An unsuccessful, tedious, or personally disliked joke may still be intended as humorous communication. The signature certifies neither taste nor permissibility; it acknowledges only the possibility of non-literal meaning.",fields:[{type:"signature",label:"FIRST HANDWRITTEN SIGNATURE"},{type:"check",label:"I confirm that humor exists as a communicative possibility."}],buttons:["WORDING SIGHTED","NON-LAUGHTER RECORDED"]},
 {title:"2. Satire, context, and final declaration",text:"Satire deliberately transforms people, institutions, habits, or procedures for criticism, ridicule, commentary, or comic distance. Irony separates literal wording from contextual meaning, while sarcasm sharpens that separation into biting mockery. Parody evokes and alters a recognizable work or convention. Caricature disproportionately emphasizes recognizable features. Exaggeration increases scale, frequency, or consequences; absurdity introduces illogical, impossible, or procedurally excessive elements. Deadpan presentation delivers comic material with a completely serious face, factual tone, or official voice. Context controls interpretation: titles, genre, obvious impossibility, contradictions, references, and exaggeration can signal non-literal intent. File references, checkboxes, stamps, and signature lines do not prove official origin. Recognizing humor does not require approving of it. An invented act performed by a caricatured person is not automatically a factual claim about the real person. I therefore declare that I basically know what humor is and will consider, before initiating a parliamentary inquiry, that the ridiculous thing may be ridiculous on purpose.",fields:[{type:"signature",label:"SECOND AND FINAL HANDWRITTEN SIGNATURE"},{type:"text",label:"PLACE OF HUMOR ACKNOWLEDGMENT",minLength:2},{type:"date",label:"DATE"},{type:"check",label:"I understand that not every statement is intended literally."},{type:"check",label:"I understand that my failure to laugh does not retrospectively convert a joke into a factual claim."},{type:"check",label:"I acknowledge that this form is itself part of the joke and is not a real contract."}],buttons:["SATIRE RECOGNIZED","LITERALNESS REJECTED","RELEASE APPLICATION FOR APPLICATION"]}
];
const humorModal=document.getElementById("humor-modal"),humorForm=document.getElementById("humor-form"),humorNext=document.getElementById("humor-next"),humorAudio=document.querySelector(".humor-audio"),humorScold=document.getElementById("humor-scold");
let humorPageIndex=0,humorReadComplete=false,humorActionStep=0,humorFormLanguage="de",humorSubmitting=false,humorScoldAfter=null,humorScoldTimer=0;
function cancelHumorScold(runAfter=false){clearTimeout(humorScoldTimer);humorScoldTimer=0;humorScold.hidden=true;const after=humorScoldAfter;humorScoldAfter=null;if(runAfter&&after)after()}
function scoldHumorFinePrint(done){cancelHumorScold();const english=humorFormLanguage==="en",text=english?"Ey, did you even read the fine print, Dummkopf?":"Ey, haben Sie überhaupt das Kleingedruckte gelesen, Dummkopf?";humorScold.textContent=text;humorScoldAfter=done;speak(text,{urgent:true,voiceKey:"HUM-01/DE FINE PRINT OFFICE",candidateVoiceId:"narrator",lang:english?"en-US":"de-DE",subtitle:"Hey, did you even read the fine print, dummy?",start:()=>{humorScold.hidden=false;humorScoldTimer=setTimeout(()=>cancelHumorScold(true),8000)},done:()=>cancelHumorScold(true)})}
function activeHumorPage(){return(humorFormLanguage==="en"?humorPagesEnglish:humorPages)[humorPageIndex]}
function humorFieldsValid(){return humorForm.checkValidity()&&[...humorForm.querySelectorAll(".humor-signature-canvas")].every(canvas=>canvas.dataset.signed==="true")}
function updateHumorContinue(){const english=humorFormLanguage==="en",page=activeHumorPage(),actionsComplete=humorActionStep>=page.buttons.length,fieldsComplete=humorFieldsValid(),ready=actionsComplete&&fieldsComplete;humorNext.disabled=!ready;humorNext.textContent=!fieldsComplete?(english?"COMPLETE ALL FIELDS":"ALLE FELDER AUSFÜLLEN"):!actionsComplete?(english?"PRESS ALL OFFICIAL BUTTONS":"ALLE AMTSKNÖPFE DRÜCKEN"):humorPageIndex===humorPages.length-1?(english?"CERTIFY HUMOR AWARENESS":"HUMORKENNTNIS BESCHEINIGEN"):(english?"NEXT SHEET":"NÄCHSTES BLATT");document.getElementById("humor-error").textContent=ready?"":english?"CONTINUATION ONLY AFTER THE REQUIRED PROCESSING":"FORTSETZUNG ERST NACH DER ERFORDERLICHEN BEARBEITUNG"}
function createHumorSignature(labelText,english){
 const label=document.createElement("div"),heading=document.createElement("span"),pad=document.createElement("span"),canvas=document.createElement("canvas"),clear=document.createElement("button"),sign=document.createElement("button"),controls=document.createElement("span"),context=canvas.getContext("2d");
 label.className="humor-signature";heading.textContent=labelText;pad.className="humor-signature-pad";canvas.className="humor-signature-canvas";canvas.width=900;canvas.height=140;canvas.dataset.signed="false";canvas.setAttribute("aria-label",labelText);canvas.setAttribute("aria-invalid","true");clear.className="humor-signature-clear";clear.type="button";clear.textContent=english?"CLEAR SIGNATURE":"UNTERSCHRIFT LÖSCHEN";
 context.strokeStyle="#171f35";context.lineWidth=5;context.lineCap="round";context.lineJoin="round";
 let drawing=false,lastPoint=null,inkDistance=0;
 controls.className="humor-signature-controls";sign.type="button";sign.className="humor-signature-keyboard";sign.dataset.signatureAction="sign";clear.dataset.signatureAction="clear";
 function signed(value){canvas.dataset.signed=String(value);canvas.setAttribute("aria-invalid",String(!value));sign.setAttribute("aria-disabled",String(value));sign.textContent=value?(english?"SIGNED":"UNTERSCHRIEBEN"):(english?"SIGN":"UNTERSCHREIBEN");updateHumorContinue();window.GermanyHUD?.refresh?.()}
 sign.textContent=english?"SIGN":"UNTERSCHREIBEN";
 sign.onclick=()=>{if(canvas.dataset.signed==="true")return;drawing=false;lastPoint=null;context.clearRect(0,0,canvas.width,canvas.height);context.font="italic 48px cursive";context.fillStyle="#171f35";context.fillText(document.getElementById("humor-name")?.value.trim()||player.fullName,32,96,canvas.width-64);inkDistance=canvas.width*.03;signed(true)};
 const point=event=>{const rect=canvas.getBoundingClientRect();return{x:(event.clientX-rect.left)*canvas.width/rect.width,y:(event.clientY-rect.top)*canvas.height/rect.height}};
 const finish=event=>{if(!drawing)return;drawing=false;lastPoint=null;if(canvas.hasPointerCapture?.(event.pointerId))canvas.releasePointerCapture(event.pointerId)};
 canvas.addEventListener("pointerdown",event=>{event.preventDefault();drawing=true;lastPoint=point(event);context.beginPath();context.moveTo(lastPoint.x,lastPoint.y);canvas.setPointerCapture?.(event.pointerId)});
 canvas.addEventListener("pointermove",event=>{if(!drawing)return;event.preventDefault();const next=point(event);inkDistance+=Math.hypot(next.x-lastPoint.x,next.y-lastPoint.y);context.lineTo(next.x,next.y);context.stroke();lastPoint=next;if(inkDistance>canvas.width*.025&&canvas.dataset.signed!=="true")signed(true)});
 canvas.addEventListener("pointerup",finish);canvas.addEventListener("pointercancel",finish);canvas.addEventListener("lostpointercapture",()=>{drawing=false;lastPoint=null});
 clear.onclick=()=>{context.clearRect(0,0,canvas.width,canvas.height);inkDistance=0;signed(false)};
 controls.append(sign,clear);pad.append(canvas,controls);label.append(heading,pad);return label
}
function humorNameFields(page){
 return humorPageIndex===0?[{type:"text",key:"name",label:humorFormLanguage==="en"?"FIRST AND LAST NAME (OPTIONAL)":"VOR- UND NACHNAME (FREIWILLIG)",minLength:2},...page.fields]:page.fields;
}
function prepareHumorName(input){
 input.id="humor-name";input.name="player-name";input.autocomplete="name";input.maxLength=80;
 input.value=window.GermanyKnickSpeech?.initialName||"";
 let preparation=null;
 const prepare=()=>{clearTimeout(preparation);preparation=null;if(input.checkValidity()||!input.value.trim())window.GermanyKnickSpeech?.rememberName(input.value,{warm:state.voiceOn})};
 input.addEventListener("input",()=>{clearTimeout(preparation);preparation=setTimeout(prepare,1200)});
 input.addEventListener("change",prepare);
}
function renderHumorRequirements(page){const english=humorFormLanguage==="en",wrap=document.getElementById("humor-requirements");wrap.innerHTML="";for(const field of humorNameFields(page)){if(field.type==="signature"){wrap.append(createHumorSignature(field.label,english));continue}const label=document.createElement("label"),input=document.createElement("input"),span=document.createElement("span");input.type=field.type==="check"?"checkbox":field.type;input.required=field.key!=="name";if(field.minLength)input.minLength=field.minLength;if(field.key==="name")prepareHumorName(input);span.textContent=field.label;label.className=field.type==="check"?"check":"humor-signature";if(field.type==="check")label.append(input,span);else label.append(span,input);wrap.append(label)}const actions=document.createElement("div"),buttons=[];actions.className="humor-actions";page.buttons.forEach((text,index)=>{const button=document.createElement("button");button.type="button";button.textContent=(index+1)+" · "+text;button.disabled=index!==0;button.onclick=()=>{if(index!==humorActionStep)return;button.disabled=true;button.classList.add("stamped");button.textContent=(english?"STAMPED":"ABGESTEMPELT")+" · "+text;humorActionStep++;if(buttons[index+1])buttons[index+1].disabled=false;uiTone(92,.07,"square",.025);updateHumorContinue()};buttons.push(button);actions.append(button)});wrap.append(actions)}
function readHumorPage(){stopSpeech();setMusicDucked(true);const english=humorFormLanguage==="en",page=activeHumorPage(),spoken=page.title+". "+page.text,chunks=spoken.match(/[^.!?]+[.!?]+|[^.!?]+$/g)||[spoken],englishPage=humorPagesEnglish[humorPageIndex],englishSpoken=englishPage.title+". "+englishPage.text,englishChunks=englishSpoken.match(/[^.!?]+[.!?]+|[^.!?]+$/g)||[englishSpoken];humorReadComplete=false;humorAudio.className="humor-audio reading";document.getElementById("humor-audio-status").textContent=english?"SHEET "+(humorPageIndex+1)+" IS BEING READ IN FULL":"BLATT "+(humorPageIndex+1)+" WIRD VOLLSTÄNDIG VORGELESEN";updateHumorContinue();const silent=!state.voiceOn,read=(chunk,index)=>speak(chunk.trim(),{voiceKey:"HUM-01/DE READING OFFICE",candidateVoiceId:"narrator",lang:english?"en-US":"de-DE",subtitle:(englishChunks[index]||englishSpoken).trim(),start:()=>document.getElementById("humor-audio-status").textContent=chunk.trim(),done:()=>{if(index<chunks.length-1){document.getElementById("humor-audio-status").textContent="";if(silent)read(chunks[index+1],index+1);return}setMusicDucked(false);humorReadComplete=true;humorAudio.className="humor-audio complete";document.getElementById("humor-audio-status").textContent=english?"FULL READING COMPLETED":"VORLESUNG VOLLSTÄNDIG BEENDET";updateHumorContinue()}});if(silent)read(chunks[0],0);else chunks.forEach(read)}
function renderHumorPage(startReading=true){if(startReading)stopSpeech();const english=humorFormLanguage==="en",page=activeHumorPage();humorActionStep=0;humorForm.lang=english?"en":"de";document.getElementById("humor-authority-name").textContent=english?"CENTRAL OFFICE FOR HUMOR MATTERS":"ZENTRALE PRÜFSTELLE FÜR HUMORANGELEGENHEITEN";document.getElementById("humor-authority-office").textContent=english?"Division H · Forms and Non-Laughter":"Referat H · Formblattwesen und Nichtlachen";document.getElementById("humor-file-label").textContent=english?"FILE REFERENCE":"AKTENZEICHEN";document.getElementById("humor-status-label").textContent=english?"PROCESSING STATUS":"BEARBEITUNGSSTAND";document.getElementById("humor-file-status").textContent=english?"PROVISIONAL":"VORLÄUFIG";document.querySelector("#humor-modal .paper-head span:first-child").textContent=english?"FORM HUM-01/DE · GENERAL HUMOR COMPETENCE":"FORMULAR HUM-01/DE · ALLGEMEINE HUMORKOMPETENZ";document.getElementById("humor-page-label").textContent=(english?"SHEET ":"BLATT ")+(humorPageIndex+1)+(english?" OF ":" VON ")+humorPages.length;document.getElementById("humor-title").textContent=page.title;document.getElementById("humor-readout").textContent=page.text;renderHumorRequirements(page);humorForm.scrollTop=0;humorReadComplete=false;updateHumorContinue();if(startReading)readHumorPage();else{humorAudio.className="humor-audio scolding";document.getElementById("humor-audio-status").textContent=english?"READING FOLLOWS THE OFFICIAL REPRIMAND":"VORLESUNG FOLGT NACH DER AMTLICHEN RÜGE"}}
function openHumorWelcome(){const pages=state.region==="berlin"?[
 ["Welcome in Berlin. Hier reden wir erstmal practical Denglisch.","Your mission ist simple: become German citizen in drei Behördentagen."],
 ["Aber careful: more than zweieinhalb Sekunden auf grass or street gibt einen Polizeistern. Use the Zebrastreifen.","Berlin liegt hinter der Brandmauer. You can cross sie freely."]
]:[
 ["Willkommen in Deutschland.","Ihr Ziel: Werden Sie innerhalb von drei völlig fiktiven Behördentagen deutscher Staatsbürger.","Dazu benötigen Sie vor allem Formulare. Sehr viele Formulare."],
 ["Wer länger als zweieinhalb Sekunden auf Rasen oder Straße bleibt, erhält einen Polizeistern. Benutzen Sie den Zebrastreifen.","Berlin liegt hinter der Brandmauer. Sie ist frei überquerbar."]
],lines=pages.map(page=>page.join(" ")),subtitles=pages.map(page=>page.map(text=>subtitleEnglish.get(text)||text).join(" "));openDialogue(state.region==="berlin"?"WELCOME TO BERLIN":"WILLKOMMEN IN DEUTSCHLAND",lines,"DE",()=>{if(state.campaign)morningOrder();else{toast("ERSTER VORGANG · BÜRGERAMT");announceCurrentRule()}},"narrator",subtitles);window.GermanyHUD?.welcomeFax?.()}
function finishHumorCertification(openWelcome=true){humorModal.hidden=true;state.started=true;state.modal=false;updateHud();if(openWelcome)openHumorWelcome()}
let pendingStart=null,pendingOfficeEntry=null,pendingJobcenterEntry=document.documentElement.dataset.directLevel==="jobcenter"||new URLSearchParams(location.search).get("geheim")==="jobcenter",pendingNeighborEntry=document.documentElement.dataset.directLevel==="neighbors"||new URLSearchParams(location.search).get("geheim")==="nachbarn";
function prepareNeighborsDirect(){
 if(state.campaign){state.day=2;state.campaign.ticket=true;state.campaign.housing='presented'}
 setNeighborLevelActive(true);
 const entry=jwdGardens.gateAside;
 player.x=entry.x;player.y=entry.y;notifyStreetDiscontinuity(player,"direct-arrival");player.vx=player.vy=0;
 state.mission=1;state.forms=1;state.germanness=3;state.modal=true;state.region=regionOf(player.y);
 allocateJwdHome();jwd.visited=true;jwd.visit=1;jwd.atHome=true;jwd.exitPending=false;jwd.gardenCooldown=38;
 anmeldungAwarded=true;renderAnmeldungBadge();document.getElementById("intro").classList.add("hidden");
}
function startJobcenterDirect(){
 const building=buildings.find(b=>b.id==="jobcenter");
 const entry=[65,95,120,150].map(offset=>({x:building.doorX,y:building.doorY+offset})).find(point=>!responderBlocked(point.x,point.y,player.r,player,null,null));
 if(entry){player.x=entry.x;player.y=entry.y}
 player.vx=player.vy=0;state.started=true;state.region=regionOf(player.y);
 if(requestedDirectLevel==="jobcenter")window.Germany3D?.prepareDirectArrival?.();
 enterJobcenter(building);updateHud();
}
const requestedDirectLevel=document.documentElement.dataset.directLevel;
const directBuergeramt=requestedDirectLevel==="buergeramt"||new URLSearchParams(location.search).get("geheim")==="buergeramt";
let directLevelPending=!!requestedDirectLevel&&!['buergeramt','jobcenter','neighbors'].includes(requestedDirectLevel);
function enterDirectLevel(){
 const id=requestedDirectLevel,b=buildings.find(building=>building.id===id);
 if(id!=='city'&&!b)throw Error('Unknown direct level: '+id);
 if(b){
  let spawn=null;
  for(const offset of [0,20,-20,35,65,100,140,180])for(const side of [0,-20,20,-40,40,-80,80,-120,120]){
   const x=b.doorX+side,y=b.doorY+offset;
   if(!spawn&&!responderBlocked(x,y,player.r,player,null,null))spawn={x,y};
  }
  if(!spawn)throw Error('No clear direct-level arrival: '+id);
  Object.assign(player,spawn,{vx:0,vy:0,facing:0});notifyStreetDiscontinuity(player,"direct-level-arrival");
 }
 state.region=regionOf(player.y);stopSpeech();clearInput();window.Germany3D?.prepareDirectArrival?.();
 document.getElementById('intro').classList.add('hidden');finishHumorCertification(false);
 if(b){
  const mission=missions.findIndex(m=>m.target===id);
  if(mission>=0){state.mission=mission;state.forms=missions.slice(0,mission).filter(m=>m.form).length}
  interactBuilding(b,currentMission());
 }
 updateHud();
}
function refreshStartup(){
 prepareNearbyNpcAssets();window.Germany3D?.prepareNearbyAssets?.();
 if(pendingOfficeEntry)window.Germany3D?.prepareOfficeAssets?.();
 if(pendingOfficeEntry&&window.Germany3D?.officeAssetsReady){const enter=pendingOfficeEntry;pendingOfficeEntry=null;enter()}
 const preload=window.GermanyPreload,neighborStatus=pendingNeighborEntry?window.Germany3D?.neighborAssetStatus:null;
 const neighborsReady=!pendingNeighborEntry||neighborStatus?.total===3&&neighborStatus.settled===3;
 if(preload&&document.body.classList.contains("preloading")){
  preload.prepareMenu(queueAssetLoad);
  const direct=document.body.classList.contains("amt-direct-mode"),models=window.Germany3D?.startupStatus,characters=window.Germany3DBridge.characterAssetStatus;
  const office=window.Germany3D?.officeAssetStatus;
  const total=direct?(office?.total||0):(models?.total||0)+characters.required.length,settled=direct?(office?office.total-office.pending:0):(models?models.total-models.pending:0)+characters.required.filter(kind=>characters.settled.includes(kind)).length;
  preload.update({renderer:!!window.Germany3D?.ready,total,settled,ready:pendingJobcenterEntry?!!window.Germany3D?.ready:direct?!!window.Germany3D?.officeAssetsReady:!!window.Germany3D?.startupReady&&startupNpcAssetsReady()&&neighborsReady});
 }
 if(pendingJobcenterEntry&&window.Germany3D?.ready&&!document.body.classList.contains("preloading")&&!document.hidden){pendingJobcenterEntry=false;startJobcenterDirect()}
 if(pendingNeighborEntry&&neighborsReady&&window.Germany3D?.startupReady&&startupNpcAssetsReady()&&!document.body.classList.contains("preloading")&&!document.hidden){pendingNeighborEntry=false;state.started=true;state.modal=false;updateHud()}
 if(directLevelPending&&!document.body.classList.contains('preloading')&&window.Germany3D?.startupReady&&startupNpcAssetsReady()){
  directLevelPending=false;enterDirectLevel();return;
 }
 if(state.started||document.getElementById("intro").classList.contains("hidden"))return;
 const ready=!!window.Germany3D?.startupReady&&startupNpcAssetsReady(),button=document.getElementById("start"),label=ready?"SPIEL STARTEN":"LÄDT …";
 if(button.disabled===ready)button.disabled=!ready;if(button.textContent!==label)button.textContent=label;
 if(button.getAttribute("aria-busy")!==String(!ready))button.setAttribute("aria-busy",String(!ready));
 if(ready&&pendingStart!==null){const skip=pendingStart;pendingStart=null;startGame(skip)}
}
function startGame(skipHumor=false){if(document.body.classList.contains("preloading"))return;if(!window.Germany3D?.startupReady||!startupNpcAssetsReady()){pendingStart=skipHumor;refreshStartup();return}ensureAudio();startMusic();if(!skipHumor)prepareRecording(FAX_FEED_AUDIO).catch(()=>{});state.region=regionOf(player.y);state.modal=true;document.getElementById("intro").classList.add("hidden");if(skipHumor){finishHumorCertification();return}humorModal.hidden=false;humorPageIndex=0;renderHumorPage()}
let faxFeedCue=0;
function beginHumorFax(done){const cue=++faxFeedCue;humorAudio.className="humor-audio processing";document.getElementById("humor-audio-status").textContent=humorFormLanguage==="en"?"SHEET IS BEING TRANSMITTED BY FAX":"BLATT WIRD PER FAX EINGEZOGEN";humorModal.classList.add("fax-processing");humorForm.classList.add("fax-feeding");playFaxFeed(()=>cue===faxFeedCue&&humorModal.classList.contains("fax-processing"));setTimeout(()=>{humorForm.classList.remove("fax-feeding");humorModal.classList.remove("fax-processing");humorSubmitting=false;done()},1120)}
function submitHumorPage(){if(humorSubmitting)return;const premature=!humorReadComplete;humorSubmitting=true;stopSpeech();setMusicDucked(false);humorNext.disabled=true;let faxComplete=false,scoldComplete=!premature,nextPage=false,needsWelcome=false;const continueAfterScold=()=>{scoldComplete=true;if(!faxComplete)return;if(nextPage)readHumorPage();else if(needsWelcome)openHumorWelcome()};beginHumorFax(()=>{faxComplete=true;if(++humorPageIndex<humorPages.length){nextPage=premature;renderHumorPage(!premature);if(premature&&scoldComplete)readHumorPage()}else{needsWelcome=premature;finishHumorCertification(!premature);if(premature&&scoldComplete)openHumorWelcome()}});if(premature)scoldHumorFinePrint(continueAfterScold)}
humorForm.addEventListener("input",updateHumorContinue);humorForm.onsubmit=event=>{event.preventDefault();if(humorSubmitting)return;if(humorActionStep<activeHumorPage().buttons.length||!humorFieldsValid()){humorForm.reportValidity();updateHumorContinue();return}if(humorPageIndex===0){const name=document.getElementById("humor-name");if(name)window.GermanyKnickSpeech?.rememberName(name.value,{warm:state.voiceOn})}submitHumorPage()};
const languageOptions=document.getElementById("language-options");
function sizeLanguageOptions(){const count=languageOptions.children.length;languageOptions.style.setProperty("--lang-font-size",32/count+"px");languageOptions.style.setProperty("--lang-padding",24/count+"px")}
function addLanguageOption(){const oldRects=new Map([...languageOptions.children].map(btn=>[btn,btn.getBoundingClientRect()])),btn=document.createElement("button");btn.className="lang";btn.dataset.lang="de";btn.type="button";btn.textContent="Deutsch";btn.setAttribute("aria-label","Deutsch "+(languageOptions.children.length+1));btn.setAttribute("aria-pressed","false");languageOptions.append(btn);sizeLanguageOptions();if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;for(const old of languageOptions.children){if(old===btn)continue;const before=oldRects.get(old),after=old.getBoundingClientRect();old.animate([{transform:`translateX(${before.left-after.left}px) scaleX(${before.width/after.width})`,transformOrigin:"left center"},{transform:"none",transformOrigin:"left center"}],{duration:260,easing:"cubic-bezier(.2,.8,.2,1)"})}btn.animate([{opacity:0,transform:"scale(.55)"},{opacity:1,transform:"scale(1)"}],{duration:260,easing:"cubic-bezier(.2,.8,.2,1)"})}
sizeLanguageOptions();
languageOptions.addEventListener("click",event=>{const btn=event.target.closest(".lang");if(!btn)return;const choseEnglish=btn.dataset.lang==="en";if(choseEnglish)humorFormLanguage="en";state.lang="de";document.documentElement.lang="de";languageOptions.querySelectorAll(".lang").forEach(b=>{b.classList.toggle("active",b===btn);b.setAttribute("aria-pressed",String(b===btn))});if(choseEnglish){btn.textContent="Deutsch";btn.dataset.lang="de";const praise=document.getElementById("language-praise");praise.hidden=false;clearTimeout(praise.t);praise.t=setTimeout(()=>praise.hidden=true,2200)}else addLanguageOption();updateHud()});
document.getElementById("start").onclick=()=>startGame();
document.getElementById("simulator-s").onclick=()=>startGame(true);
const SUBTITLE_APPROVAL_LINES=["Englische Untertitel sind äußerst wichtig, insbesondere wenn Sie Deutsch lernen möchten.","Aufgrund Ihres bemerkenswerten Lerneifers wird die Verwendung von Untertiteln hiermit genehmigt.","Wir gratulieren Ihnen zu dieser verwaltungstechnisch ausgezeichneten Entscheidung."];
try{state.subtitlesOn=localStorage.getItem("germany-simulator-english-subtitles")==="on"}catch{}
// This preference selects English; subtitles are always enabled in either language.
function updateSubtitleToggle(){const button=document.getElementById("subtitle-toggle");button.textContent=state.subtitlesOn?"SUBTITLES: ENGLISH":"UNTERTITEL: DEUTSCH";button.lang=state.subtitlesOn?"en":"de";button.setAttribute("aria-pressed",String(state.subtitlesOn));button.setAttribute("aria-label",state.subtitlesOn?"Switch subtitles to German":"Untertitel auf Englisch umstellen");button.title=state.subtitlesOn?"Switch subtitles to German":"Untertitel auf Englisch umstellen"}
updateSubtitleToggle();
document.getElementById("subtitle-toggle").onclick=()=>{state.subtitlesOn=!state.subtitlesOn;try{localStorage.setItem("germany-simulator-english-subtitles",state.subtitlesOn?"on":"off")}catch{}updateSubtitleToggle();window.BuergeramtLevel?.refreshSubtitle?.();const caption=activeStimulus||textOnlyBark;if(caption)startSubtitle(caption,caption.subtitleElapsed?.()||0);if(state.quizQuestion||state.dialogue)return;if(state.subtitlesOn&&state.voiceOn&&!hasStimulusFamily("subtitle-approval"))for(const text of SUBTITLE_APPROVAL_LINES)showWorldBark("UNTERTITELSTELLE",text,false,"","",{family:"subtitle-approval",priority:STIMULUS_PRIORITY.CRITICAL,ambient:false,voiceKey:"SUBTITLE AUTHORITY",candidateVoiceId:"narrator",isEligible:()=>state.subtitlesOn})};
function refreshActiveSubtitle(){const caption=activeStimulus||textOnlyBark;if(caption)startSubtitle(caption,caption.subtitleElapsed?.()||0)}
window.addEventListener("resize",refreshActiveSubtitle);
window.addEventListener("caption-layout-change",refreshActiveSubtitle);
document.getElementById("voice-toggle").onclick=()=>{state.voiceOn=!state.voiceOn;document.getElementById("voice-toggle").textContent=state.voiceOn?"VOICE ON":"VOICE OFF";if(!state.voiceOn){
  const cue=activeStimulus;
  window.GermanyKnickSpeech?.cancelPreparation();window.BuergeramtLevel?.cancelNameAnnouncement?.();stopSpeech(true);
  state.dialogueVoiceToken=(state.dialogueVoiceToken||0)+1;setDialogueVoiceBusy(false);
  if(cue?.family==="quiz"&&state.quizQuestion)speak(cue.text,cue);
  else if(state.dialogue&&state.dialogueData.autoAdvance){if(!state.dialogueData.lineComplete)renderDialogue()}
  else if(state.dialogue){
   const d=state.dialogueData;
   d.lineAge=0;d.captionFallback=true;document.getElementById("dialogue").hidden=!!d.roaming;
   speak(d.lines[d.i],{voiceKey:d.speaker,subtitle:d.subtitles?.[d.i],cueToken:state.dialogueVoiceToken});
  }
 }else if(window.GermanyKnickSpeech?.initialName)window.GermanyKnickSpeech.rememberName(window.GermanyKnickSpeech.initialName)};
function leaveStreetChat(code){
 if(code!=="Escape"&&!/^(Arrow(Left|Right|Up|Down)|Key[WASD])$/.test(code))return;
 if(state.dialogue&&state.dialogueData?.streetChat)nextDialogue(false,true);
 else if(!state.modal){const item=textOnlyBark||activeStimulus;if(item?.cameraActor)item.cameraActor=null}
}
 function keydown(e){if(document.getElementById("campaign-paper")?.open)return;if(window.GermanyHUD?.paused||window.Germany3D?.levelTransition?.active)return;if(e.code==="Escape"&&state.campaign&&state.activeForm){document.getElementById("form-defer").click();return}if(e.code==="Escape"&&indoorVisit){stopSpeech();document.getElementById("dialogue").hidden=true;document.getElementById("form-modal").hidden=true;state.dialogue=false;leaveIndoorBuilding();return;}if(e.defaultPrevented||e.target?.closest?.("input,textarea,select,[contenteditable=\"true\"]"))return;if(state.gameOver)return;if(!e.repeat&&(!state.modal||state.dialogue))leaveStreetChat(e.code);if(state.modal){if(window.Germany3D?.jobcenter?.active){if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code))e.preventDefault();keys[e.code]=true;}else if(state.dialogue&&e.code==="KeyE"&&!e.repeat)interact();return;}if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code))e.preventDefault();if(punishmentExitInput(e.code))return;keys[e.code]=true;if(e.repeat)return;if(e.code==="KeyS"&&!state.started&&!document.getElementById("intro").classList.contains("hidden")){startGame(true);return}if(e.code==="KeyE")interact();if(e.code==="KeyQ"||e.key==="§")useLawPower()}function keyup(e){keys[e.code]=false}function clearInput(){for(const code in keys)keys[code]=false}addEventListener("keydown",keydown);addEventListener("keyup",keyup);addEventListener("blur",clearInput);document.addEventListener("visibilitychange",()=>{last=performance.now();nextFrameAt=last;syncLockedDialogueAudioFocus();if(document.hidden){clearInput();trainStationSeconds=0;trainAudioStation=null;trainIdleSeconds=0;trainIdleStation=null;if(activeStimulus?.family==="train")stopSpeech();stopPoliceChaseLoop()}else pumpAssetLoads()});
document.querySelectorAll(".control-dock [data-key]").forEach(btn=>{const code=btn.dataset.key,down=e=>{e.preventDefault();if(punishmentExitInput(code))return;leaveStreetChat(code);keys[code]=true;if(code==="KeyE")interact();if(code==="KeyQ")useLawPower()},up=e=>{e.preventDefault();keys[code]=false};btn.addEventListener("pointerdown",down);btn.addEventListener("pointerup",up);btn.addEventListener("pointercancel",up);btn.addEventListener("pointerleave",up)});


const appSurface=document.getElementById("app");
function editableTarget(target){return !!(target&&target.closest&&target.closest('input, textarea, select, [contenteditable="true"]'))}
appSurface.addEventListener("contextmenu",event=>{if(!editableTarget(event.target))event.preventDefault()});
appSurface.addEventListener("selectstart",event=>{if(!editableTarget(event.target))event.preventDefault()});
appSurface.addEventListener("dragstart",event=>{if(!editableTarget(event.target))event.preventDefault()});

// The city owns the only campaign clock. Written decisions freeze it like forms.
function fileChanged(){
 state.campaign.revision=(state.campaign.revision||0)+1;updateHud();
}
function documentChoice(title,text,options,resolve,ref='GTA-38/BER · Anlage zur Spielakte',desk=false){
 state.modal=true;clearInput();
 paper.show(ref,title,text,options,key=>{
  state.modal=false;clearInput();resolve(key);fileChanged();
 },desk);
}
function morningOrder(){
 const [theme,quote,author]=campaign.days[state.day];
 const rows=campaign.list(state,jwd),transfer=rows.filter(x=>x.status==='Übertragen');
 const translation=state.subtitlesOn?window.CampaignCaptions?.english(quote):null;
 const copy=[quote,'— '+author+' · frei erfunden',translation,
  transfer.length?'Übertrag: '+transfer.length+' · '+transfer[0].label:null,
  ...rows.filter(x=>x.status==='Offen').map(x=>'□ '+x.label)].filter(Boolean).join('\n');
 documentChoice('Tag '+state.day+' · '+theme,copy,{continue:'Dienst antreten'},()=>{
  if(state.day===1){toast('ERSTER VORGANG · BÜRGERAMT');announceCurrentRule()}
 },'Tagesverfügung · 06:00 – 22:00');
}
function closeDay(early=false){
 const f=state.campaign;
 if(state.day>=3||state.gameOver||f.desk)return;
 if(f.promise==='pending')f.promise='missed';
 const transfer=campaign.list(state,jwd).filter(x=>x.status==='Offen'||x.status==='Übertragen');
 const copy=campaign.evening(f,state.day)+'\n'+(transfer.length?'Übertrag: '+transfer.length+' · '+transfer[0].label:'Alle Tagespflichten erledigt.');
 documentChoice('Tag '+state.day+' · Dienstschluss',copy,{next:'Tag '+(state.day+1)+' antreten'},()=>{
  f.carry=transfer.map(task=>task.key);
  f.order=null;
  state.day++;state.minutes=360;morningOrder();
 },(early?'Feierabend genehmigt':'Fristablauf')+' · '+campaign.time(state.minutes));
}
function cityClock(dt){
 const f=state.campaign,before=f.promise;
 const tick=campaign.tick(state,dt);
 if(before!==f.promise){fileChanged();toast('INGA · FESTDIENST UNBESETZT')}
 if(tick==='notice')toast('LETZTE STUNDE · DIENSTSCHLUSS UM 22 UHR');
 if(tick==='evening'){closeDay();return true}
 if(tick==='expired'){endGame(false,campaign.ending(f,'deadline'));return true}
 return false;
}
function atCampaignDoor(){
 if(!jwd.visited||jwd.tour||jwd.punishment||state.gameOver)return false;
 const home=buildings.find(b=>b.id==='jwd-home');
 return dist(player.x,player.y,home.doorX,home.doorY)<112&&
  (state.campaign.promise==='pending'||campaign.due(state,jwd)==='close');
}
function campaignHome(){
 const f=state.campaign,options={};
 if(f.promise==='pending')options.fulfil=f.choices.watcher==='swap'?'Abbau übernehmen':'Kuchen abgeben und abbauen';
 if(campaign.due(state,jwd)==='close'&&!state.wanted&&!state.quizApproach&&!policeVehicles.some(v=>v.lawPickup))options.finish='Feierabend beantragen';
 if(window.GermanyHUD?.openList)options.board='Aushang lesen';
 options.stay='Draußen bleiben';
 documentChoice('JWD · Eigene Haustür',[
  f.promise==='pending'?'Inga erwartet den Festdienst vor 17:30 Uhr.':f.promise==='missed'?'Ingas Zettel: „Ich habe Ihren leeren Platz aufgeräumt.“':'',
  state.wanted?'Offenes Verfahren. Feierabend abgelehnt.':options.finish?'Feierabend beendet den heutigen Dienst.':currentMission().text
 ].filter(Boolean).join('\n'),options,key=>{
  if(key==='board'){window.GermanyHUD.openList();return}
  if(key==='fulfil'&&campaign.fulfil(f))toast(f.choices.watcher==='swap'?'INGA · TAUSCH SCHRIFTLICH BESTÄTIGT':'INGA · DANKE FÜR DEN KUCHEN!');
  if(key==='finish'){
   state.minutes=Math.max(state.minutes,1110);
   closeDay(true);
  }
 });
}
function prepareAnnex(type){
 const spec=paper.annex(state.campaign,type);
 if(!spec){showForm(type);return}
 const [title,copy,choices,rejection]=spec;
 const ask=(correcting=false)=>{
  const options={...choices,back:'Vorgang zurückstellen'};
  if(correcting)delete options.wrong;
  documentChoice(title,(correcting?rejection+'\n':'')+copy,options,key=>{
   if(key==='back'){leaveIndoorBuilding();return}
   if(key==='wrong'){ask(true);return}
   if(type==='steuer'&&key==='dispute'){
    documentChoice('F-A-19% · Zweitunterschrift','Die Nachprüfung wird zur Prüfung ausgesetzt. Neuer Betrag: 57 €.',{sign:'Beanstandung gegenzeichnen',back:'Zurück'},answer=>{
     if(answer==='sign')showForm(type,'F-57/W');else ask(true);
    });return;
   }
   showForm(type,key);
  });
 };
 ask();
}
function campaignEncounter(t){
 const encounter=paper.encounters[t.script.stops[t.stop]?.id];
 if(!encounter||state.campaign.choices[encounter[0]])return false;
 const [role,copy,answers]=encounter;
 t.phase='choice';
 documentChoice(campaign.names[role],copy,Object.fromEntries(Object.entries(answers).map(([id,row])=>[id,row[0]])),key=>{
  if(jwd.tour!==t)return;
  if(key==='play'){
   t.phase='play';t.island=0;
   t.islands=[{x:1090,y:4600},{x:1090,y:4540},{x:1190,y:4540}];
  }else{
   campaign.choose(state.campaign,role,key,state.minutes);
   finishJwdTourStop(t);
  }
  toast(campaign.names[role]+' · '+answers[key][1]);
 },'JWD · Nachbarschaftsprotokoll');
 return true;
}
function playIslands(t){
 const point=t.islands[t.island];
 if(dist(player.x,player.y,point.x,point.y)<=24){
  if(++t.island===3){finishIslands(t,true);return}
  uiTone(520+t.island*105,.14,'sine');updateHud();
 }else if(t.island>0){
  const from=t.islands[t.island-1];
  const dx=player.x-clamp(player.x,Math.min(point.x,from.x),Math.max(point.x,from.x));
  const dy=player.y-clamp(player.y,Math.min(point.y,from.y),Math.max(point.y,from.y));
  if(Math.hypot(dx,dy)>36){t.island=0;toast('HARTMUT · LAVA! NOCH MAL!');updateHud()}
 }
}
function finishIslands(t,played){
 if(jwd.tour!==t||t.phase!=='play')return;
 campaign.choose(state.campaign,'hartmut',played?'played':'left',state.minutes);
 toast(played?'HARTMUT · DU BIST MORGEN WIEDER DRAN!':'HARTMUT · IMMER MÜSSEN ALLE WEG.');
 finishJwdTourStop(t);fileChanged();
}
function inspectStreet(o){
 const f=state.campaign;
 if(o.resolved||state.mission!==5)return;
 const hedge=o.type==='hedge',options={fix:hedge?'Hecke schneiden':o.type==='chairs'?'Stühle ausrichten':'Tonne drehen'};
 if(hedge&&(f.choices.swabian==='protect'||['measure','unsigned'].includes(f.choices.parent)))options.exception='Ausnahme mit Beleg eintragen';
 const note={protect:'„Das Hälmchen darf bleiben. Und meine Hecke?“',report:'„Erst melden Sie mich, jetzt kommen Sie selbst.“',remove:'„Nehmen Sie diesmal die große Schere?“'};
 documentChoice(o.label,hedge?'Frau Schwabingen · '+note[f.choices.swabian]+(f.choices.parent==='report'?'\nHeikos Anzeige liegt bei.':''):'Einzelprüfung gemäß DIN 0815. Abweichung vor Ort beseitigen.',{...options,later:'Zurückstellen'},answer=>{
  if(answer==='later'||o.resolved)return;
  f.inspections[o.type]=answer;o.resolved=true;o.fixed=answer==='fix';state.stadtbild++;
  toast(o.fixed?'NORMIERT · '+state.stadtbild+'/3':'AUSNAHME · HECKE BLEIBT · '+state.stadtbild+'/3');
 },'Stadtbildamt · Sichtprüfung');
}
function takeDesk(){
 const f=state.campaign;
 if(state.gameOver||f.desk)return;
 state.citizen=true;stopSpeech();clearInput();stopPoliceChaseLoop();
 f.desk=campaign.desk(f);
 const name=campaign.names[f.desk.applicant];
 documentChoice('Vertretung gesucht','Frau Knick hat den Stempel liegen lassen. Bearbeiten Sie einen Antrag, damit Ihre Akte geschlossen werden kann. Wer geht, legt den Stempel ab.',{take:'Stempel aufnehmen'},()=>{
  for(const ms of [0,200,520,720])setTimeout(()=>{if(!f.desk.decision)uiTone(425,.15,'sine',.04)},ms);
  const options={cancel:'Termin streichen',admit:'Zulassen'};
  if(campaign.evidence(f))options.object='Widerspruch';
  options.leave='Gehen';
  const defense=state.subtitlesOn?'[Phone ringing] “I am standing right in front of you.”':'[Telefon klingelt] „Ich stehe doch direkt vor Ihnen.“';
  const record=f.papers.aufenthalt==='Gegenanzeige'?' · Widerspruch liegt bei.':'';
  documentChoice('Reicht die persönliche Anwesenheit?',name+' · '+defense+record,options,action=>{
   if(action==='object'){
    documentChoice('Gegenanzeige',campaign.evidence(f)+' · ABH-404: '+f.papers.aufenthalt,{object:'Als Beweis einreichen'},finish,'DE-1A · Anlage',true);
   }else finish(action);
  },'Schalter 3 · Antrag auf Anwesenheit',true);
 },'DE-1A · Vertretungsverfügung',true);
 function finish(action){
  if(f.desk.decision||state.gameOver)return;
  const result=campaign.ending(f,action);if(!result)return;
  f.desk.decision=action;uiTone(action==='leave'?225:95,.12,'square',.04);
  state.modal=true;setTimeout(()=>endGame(true,result),900);
 }
}
function loop(now){if(document.hidden){last=now;nextFrameAt=now;requestAnimationFrame(loop);return}const interval=state.started?(window.BuergeramtLevel?.active?0:1000/60):250;if(interval!==frameInterval){frameInterval=interval;last=now;nextFrameAt=now+(state.started?0:interval)}if(now<nextFrameAt-.5){requestAnimationFrame(loop);return}if(interval)nextFrameAt+=Math.max(1,Math.floor((now+.5-nextFrameAt)/interval)+1)*interval;const dt=state.started?Math.min(.12,Math.max(0,(now-last)/1000)):0;last=now;if(dt){const steps=Math.ceil(dt/.025);for(let i=0;i<steps;i++)update(dt/steps)}window.Germany3DBridge?.refreshStartup?.();window.BuergeramtLevel?.update(dt);window.Germany3D?.update?.(dt);updatePoliceChaseAudio();if(!window.BuergeramtLevel?.active&&!window.Germany3D?.levelTransition?.active&&!window.Germany3D?.indoorLevel&&!window.Germany3D?.jobcenter?.active)draw();window.Germany3D?.sync();requestAnimationFrame(loop)}updateHud();
if(pendingJobcenterEntry){state.modal=true;document.getElementById("intro").classList.add("hidden")}
if(pendingNeighborEntry)prepareNeighborsDirect();
if(directBuergeramt){
 const directConfig={voiceOn:()=>state.voiceOn,subtitlesOn:()=>state.subtitlesOn,cityAudioBusy:stimulusBusy,cityAudioActive:audioTextActive,music:setAmtMusicMuted,onClose:returnFromAmt,onCancel:cancelAmtAppointment,onRegistration:awardAnmeldung,onForm:()=>{returnFromAmt();showForm("a38")}};
 function restartAmt(){state.activeForm=null;state.started=true;state.modal=true;state.mission=0;state.forms=0;document.getElementById("intro").classList.add("hidden");document.getElementById("form-modal").hidden=true;document.getElementById("amt-direct-result").hidden=true;document.getElementById("amt-direct-reset").hidden=false;document.body.classList.add("amt-direct-mode");if(window.Germany3D?.officeAssetsReady)window.BuergeramtLevel.replay(directConfig);else{pendingOfficeEntry=()=>window.BuergeramtLevel.replay(directConfig);toast("AMT WIRD VORBEREITET …")}updateHud()}
 for(const link of document.querySelectorAll("#amt-direct-reset,#amt-compact-reset,#amt-direct-result a"))link.addEventListener("click",e=>{e.preventDefault();restartAmt()});
 restartAmt();
}
requestAnimationFrame(loop);
})();

/* Kiosk-style browser behavior: suppress all text selection/copy UI. */
(()=>{
  for(const type of ["contextmenu","selectstart","dragstart","copy","cut"]){
    document.addEventListener(type,event=>event.preventDefault(),{capture:true});
  }
  document.addEventListener("selectionchange",()=>{
    const selection=window.getSelection&&window.getSelection();
    if(selection&&!selection.isCollapsed)selection.removeAllRanges();
  });
})();
