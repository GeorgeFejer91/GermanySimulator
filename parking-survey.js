(function(root){
  "use strict";

  const limit=30,requiredReports=5,playerReach=56,measureSeconds=1.8;
  const saveKey="gta-city-klein-korinthen-v1",legacySaveKey="gta-klein-korinthen-v1";
  // Keep tall signs and the clubhouse beyond the camera's view of all three
  // neighbors. The station and rail loop follow the last row of parking bays.
  const gardenEnd=4800,clubY=gardenEnd+360,streetTop=clubY+360;
  const rows=[streetTop+150,streetTop+680,streetTop+1120],turnY=rows.at(-1)+180;
  const southExtension=turnY+140+120-gardenEnd;
  const bounds={x:280,y:gardenEnd,w:1330,h:southExtension};
  const roads=[
    {x:515,y:streetTop,w:385,h:turnY-streetTop},
    {x:1150,y:streetTop,w:355,h:turnY-streetTop},
    {x:515,y:turnY,w:990,h:140}
  ].map(road=>({...road,localOnly:true}));
  const crosswalks=[streetTop+420,streetTop+850];
  const crossings=crosswalks.flatMap(y=>roads.slice(0,2).map(road=>({x:road.x,y,w:road.w,h:90,uncontrolled:true})));
  const paths=[
    {x:1052,y:4760,w:76,h:clubY+196-4760},
    // Both ends of the promenade meet the existing paved garden walks.
    {x:742,y:4760,w:76,h:260},
    {x:742,y:4944,w:868,h:76},
    // Continue the avenue pavement above the plot's grass on both walking lanes.
    {x:1538,y:bounds.y,w:72,h:bounds.h},
    {x:443,y:clubY+148,w:1167,h:212},
    {x:900,y:crosswalks[0],w:250,h:crosswalks[1]+90-crosswalks[0]},
    {x:443,y:turnY+140,w:1167,h:120}
  ];
  const plots=[{...bounds,privateGarden:true}];
  const trees=[[395,clubY+245],[626,clubY+80],[378,streetTop+205],[365,streetTop+475],
    [380,streetTop+900],[354,turnY-110],[1025,streetTop+315],[1020,streetTop+790],
    [1025,turnY-65]].map(([x,y])=>({x,y}));

  const house=(id,name,x,y,w,h,sign)=>({
    id,name,x,y,w,h,sign,hgt:w>200?204:172,doorX:x+w/2,doorY:y+h+12,
    residential:true,storeys:2,interactive:false,
    wallColor:id==="kk-clubhouse"?0xe1cfab:undefined,roofColor:id==="kk-clubhouse"?0x755058:id==="kk-werkstatt"?0x526259:undefined
  });
  const buildings=[
    house("kk-clubhouse","VEREINSHEIM",1260,clubY+8,228,132,"VEREIN ZUR WAHRUNG DES RECHTEN WINKELS"),
    house("kk-haus-blinker","FAMILIE BLINKER",298,streetTop-10,145,145,"AM GUTEN GRUND 3"),
    house("kk-haus-puenktlich","FRAU PÜNKTLICH",310,streetTop+280,133,132,"AM GUTEN GRUND 5"),
    {...house("kk-werkstatt","RONNYS WERKSTATT",296,streetTop+610,147,156,"DAS WAR VORHER SCHON SO"),storeys:1},
    house("kk-haus-heckenmass","DR. UTE HECKENMASS",960,streetTop+60,130,124,"GARTENORDNUNG"),
    house("kk-haus-auslegung","HERR AUSLEGUNG",960,rows[2]-130,130,126,"RUHEZEIT"),
    {...house("kk-vorstand","DER VORSITZENDE",298,rows[2]-140,145,142,"SONDERGENEHMIGUNG"),storeys:3,wallColor:0xb7c4b8}
  ];
  const residents=[
    {id:"kk-dietmar",name:"DIETMAR KANTENREITER",surveyRole:"dietmar",streetCharacterId:"crowd-dietmar-din-norm",x:1265,y:clubY+170,facing:0},
    {id:"kk-gisela",name:"GISELA DURCHSCHLAG",surveyRole:"gisela",streetCharacterId:"crowd-irmgard-aktenordner",x:1460,y:clubY+170,facing:0},
    {id:"kk-ronny",name:"RONNY RESTBREITE",surveyRole:"ronny",streetCharacterId:"stadt-guenther-tuev",x:466,y:streetTop+570,facing:Math.PI/2},
    {id:"kk-ute",name:"DR. UTE HECKENMASS",surveyRole:"ute",streetCharacterId:"stadt-ute-ruhe",x:993,y:streetTop+540,facing:0}
  ];
  const stations=[
    {id:"A0",x:895,y:clubY+175,label:"A0 · ANTRAGSANNAHME"},
    {id:"E31",x:1040,y:clubY+290,label:"E31 · EICHALTAR"},
    {id:"C5",x:1360,y:clubY+280,label:"C5 · SCHLUSSPRÜFUNG"}
  ];
  const carRows=[
    ["BAR KL 101",0,1,rows[0],46,0xcb692c,"estate"],
    ["BAR RU 204",1,-1,rows[0]+20,18,0x207574,"compact"],
    ["BAR MM 303",0,1,rows[1],67,0xf7b91a,"van"],
    ["BAR EX 404",1,-1,rows[1]+5,54,0xae2921,"estate"],
    ["BAR DIN 30",0,-1,rows[0]+100,30,0x456036,"compact"],
    ["BAR NA 606",0,-1,rows[2]-10,82,0xe9d7a4,"van"],
    ["BAR JA 707",1,1,rows[0]+50,39,0xcf9821,"compact"],
    ["BAR OK 808",1,1,rows[1]-5,12,0xf2e5cf,"compact"],
    ["BAR RR 909",1,1,rows[2],58,0x3c6790,"estate"],
    ["BAR VK 1",0,1,rows[2],73,0x293034,"suv"]
  ];
  const cars=carRows.map(([plate,roadIndex,side,y,gapCm,color,kind],i)=>{
    const road=roads[roadIndex],w=kind==="suv"?100:90,d=kind==="van"?240:220;
    const curbX=side<0?road.x:road.x+road.w;
    const x=curbX-side*(w/2+gapCm/2);
    // The main avenue shares the east sidewalk. Stay curbside of both walking lanes.
    const setback=roadIndex===1&&side===1?20:35;
    return {
      id:"kk-"+String(i+1).padStart(2,"0"),plate,roadIndex,side,x,y,curbX,gapCm,color,kind,w,d,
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
    notice("kk-schwabingen",875,clubY+50,240,160,"ICH SEH DAS. · 30 cm","./assets/billboards/schwabingen-30cm.webp"),
    ...[990,1190].flatMap(x=>[4900,5080].map(y=>({
      ...prop("kk-topiary-"+x+"-"+y,"jwd-hedge",x,y,34,48),d:34,kept:true,round:true,
      collisionRect:{x:x-17,y:y-17,w:34,h:34},collisionRadius:Math.hypot(17,17)
    }))),
    prop("kk-bench-garden","bench",885,4890,68,46),
    prop("kk-bench-avenue","bench",1380,4890,68,46),
    ...stations.map(({id,x,y,label})=>notice("kk-station-"+id,x,y,95,65,label)),
    prop("kk-bench","bench",690,clubY+155,68,46),
    prop("kk-bench-south","bench",1018,rows[1]+10,68,46),
    {...prop("kk-gnome","jwd-gnome",1010,streetTop+580,24,44),d:22,kept:true},
    {...prop("kk-gnome-2","jwd-gnome",1060,streetTop+580,24,44),d:22,kept:true}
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
