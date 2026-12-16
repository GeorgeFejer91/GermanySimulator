(function(root){
  "use strict";

  const southExtension=1320,limit=30,requiredReports=5,playerReach=56,measureSeconds=1.8;
  const saveKey="gta-city-klein-korinthen-v1",legacySaveKey="gta-klein-korinthen-v1";
  const bounds={x:355,y:4800,w:1245,h:1450};
  const roads=[
    {x:715,y:5090,w:272,h:1040},
    {x:1225,y:5090,w:260,h:1040},
    {x:715,y:6020,w:770,h:110}
  ].map(road=>({...road,localOnly:true}));
  const crossings=roads.slice(0,2).map(road=>({x:road.x,y:5440,w:road.w,h:80,uncontrolled:true}));
  const paths=[
    {x:1052,y:4760,w:76,h:236},
    {x:660,y:4948,w:960,h:142},
    {x:987,y:5580,w:238,h:92}
  ];
  const plots=[{...bounds,privateGarden:true}];
  const trees=[[555,5045],[389,5500],[427,5970],[1108,5410],[1105,5958],[1537,6190]].map(([x,y])=>({x,y}));

  const house=(id,name,x,y,w,h,sign)=>({
    id,name,x,y,w,h,sign,hgt:w>200?204:172,doorX:x+w/2,doorY:y+h+12,
    residential:true,storeys:2,interactive:false,
    wallColor:id==="kk-clubhouse"?0xe1cfab:undefined,roofColor:id==="kk-clubhouse"?0x755058:id==="kk-werkstatt"?0x526259:undefined
  });
  const buildings=[
    house("kk-clubhouse","VEREINSHEIM",1150,4808,180,132,"VEREIN ZUR WAHRUNG DES RECHTEN WINKELS"),
    house("kk-haus-blinker","FAMILIE BLINKER",435,5130,220,144,"AM GUTEN GRUND 3"),
    house("kk-haus-puenktlich","FRAU PÜNKTLICH",470,5400,185,132,"AM GUTEN GRUND 5"),
    house("kk-werkstatt","RONNYS WERKSTATT",418,5705,237,156,"DAS WAR VORHER SCHON SO"),
    house("kk-haus-heckenmass","DR. UTE HECKENMASS",1046,5210,119,124,"GARTENORDNUNG"),
    house("kk-haus-auslegung","HERR AUSLEGUNG",1047,5780,119,126,"RUHEZEIT")
  ];
  const residents=[
    {id:"kk-dietmar",name:"DIETMAR KANTENREITER",surveyRole:"dietmar",x:1163,y:4970,facing:0},
    {id:"kk-gisela",name:"GISELA DURCHSCHLAG",surveyRole:"gisela",x:1325,y:4968,facing:0},
    {id:"kk-ronny",name:"RONNY RESTBREITE",surveyRole:"ronny",x:640,y:5655,facing:Math.PI/2},
    {id:"kk-ute",name:"DR. UTE HECKENMASS",surveyRole:"ute",x:1090,y:5690,facing:0}
  ];
  const stations=[
    {id:"A0",x:995,y:4975,label:"A0 · ANTRAGSANNAHME"},
    {id:"E31",x:1131,y:5062,label:"E31 · EICHALTAR"},
    {id:"C5",x:1380,y:5010,label:"C5 · SCHLUSSPRÜFUNG"}
  ];
  const carRows=[
    ["BAR KL 101",0,1,5210,46,0xcb692c,"estate"],
    ["BAR RU 204",1,-1,5230,18,0x207574,"compact"],
    ["BAR MM 303",0,1,5655,67,0xf7b91a,"van"],
    ["BAR EX 404",1,-1,5660,54,0xae2921,"estate"],
    ["BAR DIN 30",0,-1,5310,30,0x456036,"compact"],
    ["BAR NA 606",0,-1,5835,82,0xe9d7a4,"van"],
    ["BAR JA 707",1,1,5260,39,0xcf9821,"compact"],
    ["BAR OK 808",1,1,5650,12,0xf2e5cf,"compact"],
    ["BAR RR 909",1,1,5900,58,0x3c6790,"estate"],
    ["BAR VK 1",0,1,5900,73,0x293034,"suv"]
  ];
  const cars=carRows.map(([plate,roadIndex,side,y,gapCm,color,kind],i)=>{
    const road=roads[roadIndex],w=kind==="suv"?100:90,d=kind==="van"?240:220;
    const curbX=side<0?road.x:road.x+road.w;
    const x=curbX-side*(w/2+gapCm/2);
    return {
      id:"kk-"+String(i+1).padStart(2,"0"),plate,roadIndex,side,x,y,curbX,gapCm,color,kind,w,d,
      h:kind==="suv"||kind==="van"?83:kind==="compact"?68:74,style:kind==="suv"||kind==="van"?"vw":"bmw",
      asset:"jwd-car",turn:side>0?2:0,interactive:false,collisionRadius:Math.hypot(w,d)/2,
      collisionRect:{x:x-w/2,y:y-d/2,w,h:d},measure:{x:curbX+side*35,y}
    };
  });

  const prop=(id,asset,x,y,w,h,label)=>({id,asset,x,y,w,h,label,interactive:false});
  const props=[
    ...cars,
    prop("kk-street-sign","baustelle",1144,4825,72,65,"KLEIN-KORINTHEN"),
    ...stations.map(({id,x,y,label})=>prop("kk-station-"+id,"baustelle",x,y,45,65,label)),
    prop("kk-bench","bench",1454,5000,68,46),
    {...prop("kk-gnome","jwd-gnome",1072,5740,24,44),d:22,kept:true},
    {...prop("kk-gnome-2","jwd-gnome",1138,5740,24,44),d:22,kept:true}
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
