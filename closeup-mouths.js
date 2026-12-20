// Measurements on the decoded street/detail front paintings, +y down.
// [left, right, crease at 0/25/50/75/100%, upper lift and lower drop at
// the three interior knots, spread, purse, tooth exposure]. Keep the outer
// knots joined. The source cavity is not the shadow beneath a moustache.
const fronts={
 'stadt-klaus-dieter-klein':[483,535,[280,276,274,273,273],[2,4,3],[8,14,9],.12,.28,.54],
 'stadt-brigitte-mueller':[509,548,[276,274,272,270,271],[3,5,4],[8,13,7],.15,.36,.78],
 'stadt-wolfgang-schulz':[491,547,[307,302,300,300,305],[1,2,1],[9,16,10],.09,.24,.31],
 'stadt-ursula-neumann':[535,578,[298,296,294,294,297],[3,5,3],[8,14,8],.14,.33,.7],
 'stadt-manfred-din':[497,538,[257,253,252,252,257],[2,3,2],[8,13,8],.09,.25,.4],
 'stadt-irmgard-aktenstapel':[504,546,[300,298,296,295,296],[3,4,3],[7,12,8],.13,.37,.73],
 'stadt-guenther-tuev':[509,555,[298,295,294,295,298],[2,3,2],[7,13,7],.1,.28,.41],
 'stadt-hannelore-sparkasse':[516,560,[308,306,303,303,306],[2,5,4],[7,14,10],.14,.38,.76],
 'crowd-brigitte-bueroklammer':[505,568,[346,341,339,340,345],[5,7,5],[11,19,12],.13,.35,.62],
 'crowd-dietmar-din-norm':[490,533,[250,246,244,244,248],[2,4,2],[8,14,8],.1,.27,.54],
 'crowd-guenther-gartenzaun':[504,550,[259,254,252,253,258],[2,3,2],[8,14,9],.08,.24,.45],
 'crowd-hildegard-brotzeit':[523,558,[250,247,247,247,249],[2,4,2],[6,11,7],.16,.35,.71],
 'crowd-horst-hausordnung':[484,526,[250,245,244,244,248],[1,1.5,1],[7,12,8],.07,.23,.26],
 'crowd-klaus-dieter-knoedel':[513,555,[246,241,239,241,246],[.5,1,.5],[6,11,7],.065,.19,.24],
 'crowd-waltraud-wartemarke':[491,540,[267,260,257,258,264],[2,4,2],[8,15,9],.11,.34,.61],
 'quiz-dietmar-schulz':[499,548,[271,265,261,261,265],[1,2,1],[8,14,8],.08,.21,.33],
 'quiz-gisela-becker':[502,537,[257,257,257,258,262],[3,4,2],[7,12,6],.15,.36,.72],
 'quiz-hartmut-keller':[480,519,[274,270,268,266,267],[1,3,2],[6,11,8],.08,.25,.39],
 'quiz-heike-hoffmann':[493,538,[257,259,260,261,262],[3,5,3],[9,15,8],.16,.33,.83],
 'quiz-klaus-dieter-wagner':[486,539,[271,264,262,262,269],[2,3,2],[8,14,9],.1,.27,.45],
 'quiz-ruediger-schmidt':[489,544,[266,259,257,258,264],[1,2,1],[8,14,8],.08,.22,.33],
 'quiz-sabine-krueger':[538,576,[273,271,269,267,265],[2,4,3],[7,12,7],.14,.32,.72],
 'quiz-uwe-moeller':[497,546,[246,239,235,236,241],[2,3,2],[7,14,9],.09,.26,.4],
 'stadt-ute-ruhe':[482,520,[271,267,265,265,266],[2,4,3],[7,13,8],.14,.35,.69],
 'crowd-baerbel-brezel':[484,529,[261,261,259,260,261],[3,5,3],[8,14,8],.15,.36,.74],
 'crowd-irmgard-aktenordner':[524,577,[304,298,295,295,301],[3,5,4],[8,16,11],.12,.31,.59],
 'quiz-brigitte-neumann':[510,549,[262,258,256,256,261],[2,4,2],[7,12,7],.12,.33,.67],
 'stadt-karl-heinz-post':[484,539,[295,290,287,287,292],[1,2,1],[8,15,10],.08,.24,.32],
 'stadt-herbert-rasenaufsicht':[483,535,[259,253,252,252,258],[2,3,2],[8,15,10],.1,.29,.5],
 'stadt-waltraud-ordnung':[489,529,[281,277,275,275,279],[2,4,3],[7,13,8],.13,.34,.57],
 'stadt-erwin-archiv':[482,539,[290,283,280,281,288],[1,2,1],[9,15,9],.075,.23,.29],
 'stadt-renate-termin':[513,557,[279,277,276,276,279],[3,5,3],[9,14,8],.15,.35,.74],
 'stadt-heinz-mietnachweis':[481,527,[293,288,286,287,292],[2,3,2],[7,12,8],.1,.26,.4],
 'stadt-monika-zebra':[508,553,[288,286,283,284,286],[3,4,3],[8,14,9],.13,.34,.68],
 'stadt-joachim-fundsache':[498,548,[349,345,343,344,348],[1,2,1],[8,14,8],.08,.24,.32],
 'stadt-norbert-faxrolle':[489,540,[399,394,390,392,398],[1,1.5,1],[7,13,9],.065,.2,.27],
 'stadt-edeltraud-trennung':[497,541,[305,302,299,300,305],[2,4,2],[7,13,7],.14,.32,.63],
 'crowd-elfriede-eingabe':[479,524,[288,285,283,283,285],[3,4,3],[7,13,8],.13,.33,.65],
 'crowd-manfred-mittagsruhe':[493,545,[258,250,247,248,255],[2,3,2],[8,15,9],.09,.27,.42],
 'crowd-ruediger-rasenkante':[494,549,[287,282,281,282,286],[1,2,1],[9,15,9],.075,.24,.34],
 heiko:[484,558,[305,300,298,299,307],[3,5,3],[11,21,12],.12,.29,.48],
 inga:[496,551,[264,261,262,261,264],[4,6,4],[10,17,10],.15,.37,.7],
 schwabingen:[498,573,[313,309,307,307,314],[3,5,3],[11,20,12],.105,.32,.55],
 theodore:[454,574,[491,493,490,486,478],[7,12,6],[24,37,18],.14,.37,.81],
 // The shouting source includes exposed teeth and a tongue. Close the whole
 // painted opening on a bilabial, not just the gap between the teeth.
 alice:[357,403,[350,348,349,348,350],[12,13,12],[12,15,12],.09,.24,.97,
        [350,335,335,335,350],[350,362,363,362,350]],
 bayern:[357,424,[382,380,381,379,382],[4,6,3],[11,20,12],.11,.32,.61],
 borderPourer:[435,509,[431,426,427,426,430],[3,4,3],[12,21,13],.09,.28,.5],
 merkel:[339,430,[424,430,433,430,428],[5,8,6],[16,26,14],.13,.31,.82],
 towelMan:[368,413,[266,260,258,260,266],[1,1.5,1],[7,12,7],.07,.22,.26],
 towelWoman:[389,423,[274,269,267,268,273],[2,3,2],[6,11,6],.12,.32,.52]
};
// Local to each 640 x 768 action cell. The hand changes, the head shifts
// by a few pixels. The two gesture sequences revisit these same four keys.
const patrol={
 'patrol-male':[[315,334,162.6],[312,331,162.8],[315,334,162.6],[314,333,163]],
 'patrol-female':[[309,327,158.4],[310,328,158.6],[308,326,158.8],[305,323,158.9]]
};
function fit([left,right,line,lift,drop,spread,purse,teeth,upper=line,lower=line],width,height,col=0,row=0,cols=1,rows=1){
 const x=(left+right)/2,y=line[2],rx=(right-left)/2,ry=rx*.8;
 // Distribute the jaw excursion across the lower lip. Avoid pinching
 // the centre into a point while retaining unequal left and right travel.
 drop=[drop[0]*.7+drop[1]*.27,drop[1]*.83,drop[2]*.7+drop[1]*.27];
 const local=points=>points.map(value=>(value-y)/ry);
 const limit=(values,sign)=>local(line.map((v,i)=>i===0||i===4?v:v+sign*values[i-1]));
 return {rect:[(col+x/width)/cols,1-(row+y/height)/rows,rx/(width*cols),ry/(height*rows)],
  axes:[rx,0,0,ry],profile:{corners:[-1,1],crease:local(line),source_upper:local(upper),source_lower:local(lower),
   open_upper:limit(lift,-1),open_lower:limit(drop,1),width:[spread,purse],teeth}};
}

const faces=new Map();
for(const [id,measurements] of Object.entries(fronts)){
 const size=id==='borderPourer'?[896,896]:['alice','merkel','bayern','towelMan','towelWoman'].includes(id)?[768,832]:
  ['heiko','inga','schwabingen','theodore'].includes(id)?[1024,1536]:[1024,1280];
 faces.set(id,fit(measurements,...size));
}
for(const [id,poses] of Object.entries(patrol)){
 poses.forEach(([left,right,y],key)=>{
  const lips=id==='patrol-male'?
   [[y+1.5,y-.1,y,y+.1,y+1.7],[.7,1.2,.7],[3,5,2.8],.105,.29,.54]:
   [[y+1.6,y+.1,y,y+.2,y+1.4],[1,1.5,.9],[3.1,5.4,3],.14,.34,.72];
  faces.set(id+key,fit([left,right,...lips],640,768,key%2,key>>1,2,2));
 });
}
export function closeupMouth(id,key=0){
 return faces.get(Object.hasOwn(patrol,id)?id+key:id)??null;
}
