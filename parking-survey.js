(function(root){
  "use strict";

  const limit=30,requiredReports=5,playerReach=56,measureSeconds=1.8;
  const saveKey="gta-city-klein-korinthen-v1",legacySaveKey="gta-klein-korinthen-v1";
  // Keep the JWD gate fixed. Each parking row gets a full bay and a walking
  // break before the next row. The turning street, station and rails follow it.
  const rows=[5310,5840,6280],turnY=rows.at(-1)+180,streetTop=5160;
  const southExtension=turnY+140+120-4800;
  const bounds={x:280,y:4800,w:1330,h:southExtension};
  const roads=[
    {x:515,y:streetTop,w:385,h:turnY-streetTop},
    {x:1150,y:streetTop,w:355,h:turnY-streetTop},
    {x:515,y:turnY,w:990,h:140}
  ].map(road=>({...road,localOnly:true}));
  const crosswalks=[5580,6010];
  const crossings=crosswalks.flatMap(y=>roads.slice(0,2).map(road=>({x:road.x,y,w:road.w,h:90,uncontrolled:true})));
  const paths=[
    {x:1052,y:4760,w:76,h:236},
    // Continue the avenue pavement above the plot's grass on both walking lanes.
    {x:1538,y:bounds.y,w:72,h:bounds.h},
    {x:443,y:4948,w:1167,h:streetTop-4948},
    {x:900,y:crosswalks[0],w:250,h:crosswalks[1]+90-crosswalks[0]},
    {x:443,y:turnY+140,w:1167,h:120}
  ];
  const plots=[{...bounds,privateGarden:true}];
  const trees=[[395,5045],[626,4880],[378,5365],[365,5635],[380,6060],[354,6350],
    [1025,5475],[1020,5950],[1025,6395]].map(([x,y])=>({x,y}));

  const house=(id,name,x,y,w,h,sign)=>({
    id,name,x,y,w,h,sign,hgt:w>200?204:172,doorX:x+w/2,doorY:y+h+12,
    residential:true,storeys:2,interactive:false,
    wallColor:id==="kk-clubhouse"?0xe1cfab:undefined,roofColor:id==="kk-clubhouse"?0x755058:id==="kk-werkstatt"?0x526259:undefined
  });
  const buildings=[
    house("kk-clubhouse","VEREINSHEIM",1260,4808,228,132,"VEREIN ZUR WAHRUNG DES RECHTEN WINKELS"),
    house("kk-haus-blinker","FAMILIE BLINKER",298,5150,145,145,"AM GUTEN GRUND 3"),
    house("kk-haus-puenktlich","FRAU PÜNKTLICH",310,5440,133,132,"AM GUTEN GRUND 5"),
    {...house("kk-werkstatt","RONNYS WERKSTATT",296,5770,147,156,"DAS WAR VORHER SCHON SO"),storeys:1},
    house("kk-haus-heckenmass","DR. UTE HECKENMASS",960,5220,130,124,"GARTENORDNUNG"),
    house("kk-haus-auslegung","HERR AUSLEGUNG",960,6150,130,126,"RUHEZEIT"),
    {...house("kk-vorstand","DER VORSITZENDE",298,6140,145,142,"SONDERGENEHMIGUNG"),storeys:3,wallColor:0xb7c4b8}
  ];
  const residents=[
    {id:"kk-dietmar",name:"DIETMAR KANTENREITER",surveyRole:"dietmar",streetCharacterId:"crowd-dietmar-din-norm",x:1265,y:4970,facing:0},
    {id:"kk-gisela",name:"GISELA DURCHSCHLAG",surveyRole:"gisela",streetCharacterId:"crowd-irmgard-aktenordner",x:1460,y:4970,facing:0},
    {id:"kk-ronny",name:"RONNY RESTBREITE",surveyRole:"ronny",streetCharacterId:"stadt-guenther-tuev",x:466,y:5730,facing:Math.PI/2},
    {id:"kk-ute",name:"DR. UTE HECKENMASS",surveyRole:"ute",streetCharacterId:"stadt-ute-ruhe",x:993,y:5700,facing:0}
  ];
  const stations=[
    {id:"A0",x:895,y:4975,label:"A0 · ANTRAGSANNAHME"},
    {id:"E31",x:1040,y:5090,label:"E31 · EICHALTAR"},
    {id:"C5",x:1360,y:5080,label:"C5 · SCHLUSSPRÜFUNG"}
  ];
  const carRows=[
    ["BAR KL 101",0,1,rows[0],46,0xb56d38,"estate"],
    ["BAR RU 204",1,-1,rows[0]+20,18,0x51797b,"compact"],
    ["BAR MM 303",0,1,rows[1],67,0xe0c695,"van"],
    ["BAR EX 404",1,-1,rows[1]+5,54,0x9b4f45,"estate"],
    ["BAR DIN 30",0,-1,rows[0]+100,30,0x57684e,"compact"],
    ["BAR NA 606",0,-1,rows[2]-10,82,0x8a87a1,"van"],
    ["BAR JA 707",1,1,rows[0]+50,39,0xc3a444,"compact"],
    ["BAR OK 808",1,1,rows[1]-5,12,0xe1ddd0,"compact"],
    ["BAR RR 909",1,1,rows[2],58,0x6d879a,"estate"],
    ["BAR VK 1",0,1,rows[2],73,0x343b3e,"suv"]
  ];
  const cars=carRows.map(([plate,roadIndex,side,y,gapCm,color,kind],i)=>{
    const road=roads[roadIndex],w=kind==="suv"?100:90,d=kind==="van"?240:220;
    const curbX=side<0?road.x:road.x+road.w;
    const x=curbX-side*(w/2+gapCm/2);
    // The main avenue shares the east sidewalk. Stay curbside of both walking lanes.
    const setback=roadIndex===1&&side===1?20:35;
    return {
      id:"kk-"+String(i+1).padStart(2,"0"),plate,roadIndex,side,x,y,curbX,gapCm,color,w,d,
      h:kind==="suv"||kind==="van"?83:kind==="compact"?68:74,style:kind==="suv"||kind==="van"?"vw":"bmw",
      asset:"jwd-car",turn:side>0?2:0,interactive:false,collisionRadius:Math.hypot(w,d)/2,
      collisionRect:{x:x-w/2,y:y-d/2,w,h:d},measure:{x:curbX+side*setback,y}
    };
  });

  const prop=(id,asset,x,y,w,h,label)=>({id,asset,x,y,w,h,label,interactive:false});
  const notice=(id,x,y,w,h,label,poster)=>({
    ...prop(id,"verein-sign",x,y,w,h,label),poster,
    collisionRect:{x:x-w/2,y:y-4,w,h:8},collisionRadius:Math.hypot(w,8)/2
  });
  const props=[
    ...cars,
    notice("kk-street-sign",1185,4830,140,75,"Klein-Korinthen · Parkkontrolle ↓"),
    notice("kk-schwabingen",875,4850,240,160,"ICH SEH DAS. · 30 cm","./assets/billboards/schwabingen-30cm.webp"),
    ...stations.map(({id,x,y,label})=>notice("kk-station-"+id,x,y,95,65,label)),
    prop("kk-bench","bench",690,4955,68,46),
    prop("kk-bench-south","bench",1018,5850,68,46),
    {...prop("kk-gnome","jwd-gnome",1010,5740,24,44),d:22,kept:true},
    {...prop("kk-gnome-2","jwd-gnome",1060,5740,24,44),d:22,kept:true}
  ];

  const freshProgress=()=>({version:2,stage:"arrival",permits:[],measured:[],reports:[]});
  const validIds=(ids,valid)=>[...new Set(Array.isArray(ids)?ids:[])].filter(valid);
  const violations=cars.filter(car=>car.gapCm>limit);
  function progressFromSave(saved){
    if(!saved||![1,2].includes(saved.version)||!["patrol","return","member"].includes(saved.stage))return freshProgress();
    const previous=saved.version===1?["A0","E31",...(saved.stage==="member"?["C5"]:[])]:saved.permits;
    const permits=[];
    if(Array.isArray(previous)&&previous.includes("A0"))permits.push("A0");
    if(permits.length&&previous.includes("E31"))permits.push("E31");
    const measured=permits.includes("E31")?validIds(saved.measured,id=>cars.some(car=>car.id===id)):[];
    const reports=validIds(saved.reports,id=>measured.includes(id)&&violations.some(car=>car.id===id));
    const enough=reports.length>=requiredReports;
    if(enough&&previous.includes("C5"))permits.push("C5");
    const stage=enough?saved.stage==="member"&&permits.includes("C5")?"member":"return":"patrol";
    return {version:2,stage,permits,measured,reports};
  }
  function phase(progress){
    if(progress.stage==="arrival"||progress.stage==="member")return progress.stage;
    if(!progress.permits.includes("A0"))return "A0";
    if(!progress.permits.includes("E31"))return "E31";
    if(progress.reports.length<requiredReports)return "patrol";
    return progress.permits.includes("C5")?"return":"C5";
  }
  function applyAction(progress,{type,id}){
    const step=phase(progress);
    if(type==="join"&&step==="arrival")return {...progress,stage:"patrol"};
    if(type==="stamp"&&stations.some(station=>station.id===id)&&step===id)return {...progress,permits:[...progress.permits,id]};
    if(type==="graduate"&&step==="return")return {...progress,stage:"member"};
    if(!progress.permits.includes("E31"))return progress;
    if(type==="measure"&&cars.some(car=>car.id===id)&&!progress.measured.includes(id)){
      return {...progress,measured:[...progress.measured,id]};
    }
    if(type==="report"&&progress.measured.includes(id)&&!progress.reports.includes(id)&&violations.some(car=>car.id===id)){
      const reports=[...progress.reports,id];
      return {...progress,reports,stage:step==="member"?"member":reports.length>=requiredReports?"return":"patrol"};
    }
    return progress;
  }

  const distance=(point,target)=>Math.hypot(point.x-target.x,point.y-target.y);
  function targetAt(point){
    return cars.find(car=>car.side*(point.x-car.curbX)>=0&&distance(point,car.measure)<=playerReach)||null;
  }
  function nextCar(progress,point){
    const pending=cars.filter(car=>!progress.measured.includes(car.id)||
      car.gapCm>limit&&!progress.reports.includes(car.id));
    return pending.reduce((best,car)=>!best||distance(point,car.measure)<distance(point,best.measure)?car:best,null);
  }
  const api=Object.freeze({
    bounds,roads,crossings,paths,plots,trees,buildings,residents,stations,cars,props,southExtension,
    playerReach,limit,requiredReports,measureSeconds,saveKey,legacySaveKey,progressFromSave,phase,applyAction,targetAt,nextCar
  });
  if(typeof module==="object")module.exports=api;
  else root.ParkingSurvey=api;
})(globalThis);
