(function(root){
  'use strict';
  const catalogue=Object.freeze([
{id:"jobcenter",name:"JOBCENTER BERLIN MITTE",x:9290,y:1260,w:510,h:430,hgt:180,doorX:9545,doorY:1720,sign:"MÜLLERSTRASSE 16 · KUNDEN-EINGANG"},
{id:"jwd-villa-linde",residential:true,variant:"villa",name:"VILLA LINDENHOF",x:110,y:3380,w:200,h:190,hgt:170,doorX:210,doorY:3600,sign:"PRIVATWEG · BITTE GRÜSSEN"},
{id:"jwd-villa-wald",residential:true,variant:"villa",name:"HAUS WALDFRIEDEN",x:430,y:3380,w:240,h:190,hgt:150,doorX:550,doorY:3600,sign:"SEIT 1928 IN GUTER NACHBARSCHAFT"},
{id:"jwd-landhaus",residential:true,variant:"landhaus",name:"LANDHAUS NR. 34",x:790,y:3400,w:170,h:170,hgt:115,doorX:875,doorY:3600,sign:"KEINE WERBUNG · AUCH KEINE IDEEN"},
{id:"jwd-fink",residential:true,storeys:2,name:"FAMILIE SCHWABINGEN",x:100,y:3730,w:240,h:140,hgt:195,doorX:220,doorY:3900,sign:"KEHRWOCHE IST IMMER"},
{id:"jwd-home",residential:true,storeys:1,name:"DEIN ZUHAUSE · JWD",x:410,y:3730,w:240,h:140,hgt:95,doorX:530,doorY:3900,sign:"JANZ WEIT DRAUSSEN · NR. 38"},
{id:"jwd-kranz",residential:true,storeys:3,name:"FAMILIE MAASLOS",x:720,y:3730,w:240,h:140,hgt:265,doorX:840,doorY:3900,sign:"EIGENHEIM · FREMDE SORGEN"},
{id:"buergeramt",name:"BÜRGERAMT",x:150,y:220,w:350,h:250,hgt:115,doorX:325,doorY:500,sign:"TERMIN NUR MIT TERMIN"},
{id:"hausverwaltung",name:"HAUSVERWALTUNG",x:590,y:210,w:330,h:255,hgt:95,doorX:755,doorY:495,sign:"WOHNUNGSGEBERBESTÄTIGUNG"},
{id:"stadtbild",name:"AMT FÜR STADTBILD",x:1390,y:220,w:360,h:245,hgt:105,doorX:1570,doorY:495,sign:"OPTISCHE ORDNUNG · DIN 0815"},
{id:"auslaender",name:"AUSLÄNDERBEHÖRDE",x:1840,y:190,w:430,h:280,hgt:130,doorX:2055,doorY:505,sign:"VORSPRACHE NUR NACH VORSPRACHE"},
{id:"finanzamt",name:"FINANZAMT",x:1420,y:1260,w:360,h:265,hgt:120,doorX:1600,doorY:1555,sign:"STEUERN · NUMMERN · RÜCKFRAGEN"},
{id:"krankenkasse",name:"KRANKENKASSE",x:1900,y:1260,w:340,h:260,hgt:90,doorX:2070,doorY:1550,sign:"BITTE BLEIBEN SIE GESUND"},
{id:"polizei",name:"POLIZEI",x:2900,y:3300,w:650,h:360,hgt:185,doorX:3225,doorY:3690,sign:"ABSCHNITT 08 · GARTENAUFSICHT · RASENKOMPETENZ"},
{id:"spaeti",name:"SPÄTI",x:130,y:620,w:250,h:145,hgt:55,doorX:255,doorY:795,sign:"PFAND · MATE · ALLES"},
{id:"krugers-kugellager",name:"KRÜGERS KUGELLAGER",x:600,y:545,w:300,h:140,hgt:74,doorX:750,doorY:720,sign:"KUGELLAGER ZUM MITNEHMEN"},
{id:"imbiss",name:"WURST-INSEL",x:1900,y:630,w:280,h:150,hgt:55,doorX:2040,doorY:810,sign:"BRATWURST · CURRYWURST"},
{id:"faxamt",name:"BUNDESFAXAMT",x:2700,y:250,w:620,h:380,hgt:180,doorX:3010,doorY:660,sign:"DIGITALISIERUNG DURCH PAPIER"},
{id:"tuev",name:"TÜV-ZENTRUM",x:3700,y:250,w:650,h:390,hgt:175,doorX:4025,doorY:670,sign:"BITTE BLEIBEN SIE PRÜFBAR"},
{id:"sparkasse",name:"SPARKASSE",x:2750,y:1260,w:600,h:400,hgt:165,doorX:3050,doorY:1690,sign:"BERATUNG NUR MIT TERMIN"},
{id:"post",name:"DEUTSCHE POST",x:3700,y:1260,w:650,h:400,hgt:170,doorX:4025,doorY:1690,sign:"BRIEF · FAX · WARTEMARKE"},
{id:"rathaus",name:"RATHAUS",x:2750,y:2320,w:700,h:430,hgt:205,doorX:3100,doorY:2780,sign:"BÜRGERNÄHE NACH TERMINVEREINBARUNG"},
{id:"baumarkt",name:"DIN-BAUMARKT",x:3700,y:2320,w:650,h:430,hgt:160,doorX:4025,doorY:2780,sign:"NORMGERECHTE SCHRAUBEN · ABTEILUNG 7"},
{id:"ordnungsamt",name:"ORDNUNGSAMT",x:4750,y:230,w:850,h:410,hgt:175,doorX:5175,doorY:670,sign:"REGELBEOBACHTUNG · AUCH RÜCKWIRKEND"},
{id:"formulararchiv",name:"BUNDESFORMULARARCHIV",x:6250,y:220,w:850,h:420,hgt:190,doorX:6675,doorY:670,sign:"ABLAGE NUR MIT ABLAGEBESCHEID"},
{id:"terminamt",name:"TERMINVERGABESTELLE",x:7800,y:230,w:920,h:410,hgt:180,doorX:8260,doorY:670,sign:"TERMINE FÜR TERMINANFRAGEN"},
{id:"mietpruefung",name:"MIETPRÜFSTELLE",x:4750,y:1260,w:850,h:400,hgt:150,doorX:5175,doorY:1690,sign:"WOHNRAUM · NACHWEIS · GEGENNACHWEIS"},
{id:"querungsamt",name:"STRASSENQUERUNGSAMT",x:6250,y:1260,w:850,h:400,hgt:185,doorX:6675,doorY:1690,sign:"ZEBRASTREIFEN · WINKEL · AUFSICHT"},
{id:"fundbuero",name:"FUNDBÜRO",x:7800,y:1260,w:920,h:400,hgt:145,doorX:8260,doorY:1690,sign:"VERLORENES BITTE VORHER ANMELDEN"},
{id:"laermamt",name:"AMT FÜR ZIMMERLAUTSTÄRKE",x:4750,y:2320,w:850,h:430,hgt:165,doorX:5175,doorY:2780,sign:"FLÜSTERN NUR NACH ANTRAG"},
{id:"faxlager",name:"BEZIRKSFAXLAGER",x:6250,y:2320,w:850,h:430,hgt:175,doorX:6675,doorY:2780,sign:"PAPIERWEG BESCHLEUNIGT"},
{id:"reinigung",name:"STADTREINIGUNG",x:7800,y:2320,w:920,h:430,hgt:170,doorX:8260,doorY:2780,sign:"TRENNUNG VOR REINIGUNG"},
{id:"sandalenladen",name:"SANDALENHAUS",x:150,y:2380,w:320,h:220,hgt:73,doorX:310,doorY:2630,sign:"SANDALEN · AUCH MIT SOCKEN"},
{id:"sockenladen",name:"SOCKENFACHGESCHÄFT",x:510,y:2380,w:320,h:220,hgt:73,doorX:670,doorY:2630,sign:"SOCKEN · PASSEND ZUR SANDALE"},
{id:"akw",kind:"nuclear",name:"AKW · GESCHLOSSEN",x:4750,y:3370,w:850,h:420,hgt:155,doorX:5175,doorY:3820,sign:"STILLGELEGT · ZUGANG VERSIEGELT"},
{id:"kohlewerk",kind:"coal",name:"KOHLEKRAFTWERK · IN BETRIEB",x:6250,y:3370,w:850,h:420,hgt:170,doorX:6675,doorY:3820,sign:"OFFEN · 24/7 · RAUCHFANG AKTIV"},
{id:"bundestag",name:"DEUTSCHER BUNDESTAG",x:7680,y:3320,w:1200,h:876,hgt:220,doorX:8280,doorY:4226,sign:"REICHSTAGSGEBÄUDE · PLENARBEREICH"}
].map(Object.freeze));

  function createBuildings(offset=0,ids){
    const selected=ids?ids.map(id=>{
      const building=catalogue.find(record=>record.id===id);
      if(!building)throw new RangeError('Unknown building: '+id);
      return building;
    }):catalogue;
    return selected.map(building=>({...building,x:building.x+offset,y:building.y+offset,doorX:building.doorX+offset,doorY:building.doorY+offset}));
  }

  // Ground footprints in the same units as roads. Source dimensions are
  // width, height, depth in Blender metres. Keep the whole model to scale.
  const regionalDimensions={
    "wasserschloss":[14.14,16.72,16.685],
    "stadtwaage":[13.254,20.59,15.345],
    "buddenbrookhaus":[11.3,16.24,14.245],
    "alter-schwede":[11.254,17.17,14.775],
    "jan-bouman-haus":[8.254,10.8031,10.971],
    "haus-lemke":[16.346,3.85,12.32],
    "schoenhof":[15.3692,20.55,14.9342],
    "prellerhaus":[20.61,17.875,11.747],
    "knochenhaueramtshaus":[13.55,24.7,16.1],
    "goethe-haus":[14.63,18.5132,11.185],
    "zollverein":[18.28,24.1335,12.45],
    "spitzhaeuschen":[5.52,14.66,9.1136],
    "altes-rathaus":[24.3,21.38,10.64],
    "haus-am-horn":[13.25,5.365,14.045],
    "historisches-kaufhaus":[19.81,18.54,12.865],
    "pilatushaus":[19.75,10.85,12.38],
    "britz":[15.3,6.255,8.97],
    "haidhausen":[16.52,19.735,10.925],
    "marzahn":[16.23,14.675,10.795],
    "biq":[16.63,15.085,11.92]
  };
  function regionalStreets(){
    const lots=[];
    function row(x,y,width,depth,models,turn=0){
      const sites=models.split(' ').map(model=>{
        const [w,h,d]=regionalDimensions[model];
        return {model,w:turn%2?d:w,d:turn%2?w:d,h};
      });
      // One shared street line, with alleys wide enough to pass on foot.
      const fit=(width-64*(sites.length-1))/sites.reduce((sum,b)=>sum+b.w,0);
      const sizes=sites.map(b=>Math.min(fit,depth/b.d,46));
      const space=width-sites.reduce((sum,b,i)=>sum+b.w*sizes[i],0);
      if(sites.length===1)x+=space/2;
      for(const [i,b] of sites.entries()){
        const s=sizes[i],w=b.w*s,h=b.d*s;
        const top=y+(turn%2?(depth-h)/2:turn?0:depth-h);
        // Locate the street frontage for the shared clearance checks.
        const doorX=x+(turn===1?w:turn===3?0:w/2),doorY=top+(turn===0?h:turn===2?0:h/2);
        lots.push({id:'regional-'+lots.length,model:b.model,turn,x,y:top,
          w,h,doorX,doorY,height:b.h*s,interactive:false});
        x+=w+space/Math.max(1,sites.length-1);
      }
    }
    // Northern rail arc, then the open ends of the east and west streets.
    row(525,364,550,346,'britz');
    row(3490,338,1150,400,'buddenbrookhaus stadtwaage jan-bouman-haus');
    row(5460,345,640,380,'biq');
    row(6920,345,670,370,'prellerhaus');
    row(8420,345,570,380,'alter-schwede jan-bouman-haus');
    row(9840,655,535,580,'wasserschloss');
    row(9840,2910,540,540,'schoenhof');
    row(1980,4150,865,610,'knochenhaueramtshaus goethe-haus');
    row(3370,4520,1440,292,'britz britz britz');
    row(5240,4470,1060,335,'haus-lemke britz');
    row(6750,4470,1060,335,'marzahn britz');

    // The six avenues south of the offices run to the station platforms.
    // Preserve east-west passage between blocks. Outside units also face
    // the avenues, so views from the train and side streets have frontage.
    row(1970,4870,870,490,'spitzhaeuschen goethe-haus');
    row(3290,4870,1560,490,'zollverein marzahn jan-bouman-haus');
    row(5250,4870,1060,490,'haus-am-horn haus-lemke');
    row(6730,4870,1070,490,'prellerhaus jan-bouman-haus');
    row(8230,4870,1210,490,'schoenhof alter-schwede',2);
    row(9840,4880,550,480,'marzahn',3);
    row(1970,5460,870,475,'altes-rathaus');
    row(3290,5460,1560,475,'goethe-haus spitzhaeuschen historisches-kaufhaus');
    row(5250,5460,1060,475,'stadtwaage buddenbrookhaus');
    row(6730,5460,1070,475,'marzahn marzahn');
    row(8230,5460,1210,475,'jan-bouman-haus jan-bouman-haus jan-bouman-haus');
    row(9840,5460,550,475,'alter-schwede',3);
    row(1970,6040,870,440,'jan-bouman-haus spitzhaeuschen',1);
    row(3290,6040,1560,440,'britz haidhausen britz');
    row(5250,6040,1060,440,'goethe-haus spitzhaeuschen jan-bouman-haus');
    row(6730,6040,1070,440,'haus-am-horn haidhausen',2);
    row(8230,6040,1210,440,'biq haus-lemke');
    row(9840,6040,550,440,'jan-bouman-haus',3);
    row(1970,6580,870,420,'historisches-kaufhaus');
    row(3290,6580,1560,420,'pilatushaus haidhausen spitzhaeuschen');
    row(5250,6580,1060,420,'haidhausen haidhausen');
    row(6730,6580,1070,420,'pilatushaus goethe-haus');
    row(8230,6580,1210,420,'haus-lemke pilatushaus');
    row(9840,6580,550,420,'britz');
    row(2410,342,250,350,'spitzhaeuschen');
    row(1970,3890,310,340,'jan-bouman-haus');
    row(2450,3890,365,340,'spitzhaeuschen');
    return lots;
  }

  const api=Object.freeze({catalogue,createBuildings,regionalStreets});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.GermanyBuildings=api;
})(globalThis);
