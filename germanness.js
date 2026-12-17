// The existing 15-point economy owns the score. Only the wardrobe has eleven ranks.
// [first score, German title, English title, German note, English note]
export const wardrobe=[
  [0,'Nicht deutsch','Not German','Turnschuhe. Der Rest ergibt sich.','Trainers. No particular plans.'],
  [1,'Sockensaison','Sock season','Hose kurz, Socken lang.','Short trousers. Long white tennis socks.'],
  [3,'Doppelschnalle','Double buckle','Die Sandale sitzt. Die Socke bleibt.','Two cork sandals. Both socks stay on.'],
  [4,'Funktion vor Mode','Dressed for the weather','Funktionsweste und Bauchtasche. Es könnte nieseln.','Outdoor vest and bum bag. It might drizzle.'],
  [6,'Liege reserviert','Sunbed reserved','Das Handtuch ist seit 05:59 Uhr im Dienst.','The beach towel has been on duty since 05:59.'],
  [7,'Ordnung im Rücken','Filed in triplicate','Taschenordner mit Register. Parkscheibe laminiert.','Filing system on your back. Laminated parking disc.'],
  [9,'Zollstock im Anschlag','Ruler at the ready','Die Parklücke wird persönlich nachgemessen.','Every parking gap gets a second opinion.'],
  [10,'Dienstlederhose','Regulation Lederhosen','Karohemd. Hosenträger. Die Bauchtasche bleibt.','Checked shirt and braces. The bum bag stays.'],
  [12,'Hutpflicht','Mandatory hat','Filzhut mit Feder. Jetzt auch in Berlin.','A feathered Alpine hat. Even in Berlin.'],
  [13,'Brezelaufsicht','Pretzel inspector','Salzgehalt nach Augenmaß. Breite per Zollstock.','Salt by eye. Width by folding ruler.'],
  [15,'Über über über über deutsch','Über über über über German','Zollstock-Zepter, Brezel und Bundeskrone. Das Handtuch bleibt auf der Liege.','Folding-rule sceptre, pretzel and federal crown. The sunbed is still reserved.']
];
export function outfitLevel(score){
  for(let i=wardrobe.length-1;i>0;i--)if(score>=wardrobe[i][0])return i;
  return 0;
}
