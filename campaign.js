// One run, no persistence. The city owns time, the mission index and the actors.
globalThis.GermanyCampaign=(()=>{
 'use strict';
 const days=[null,
  ['Anwesenheit nachweisen','„Ich denke, also bin ich. Wo ich bin, entnehmen Sie bitte der Meldebestätigung.“','René Descartes'],
  ['Sich einfügen','„Der Mensch ist nur da ganz Mensch, wo er nach Dienstplan spielt.“','Friedrich Schiller'],
  ['Zuständigkeit übernehmen','„In unserem Kopf sitzt ein Polizist, und der muss befördert werden!“','Immanuel Kant']];
 const tasks=[
  [1,'ticket','Nummer ziehen und am Schalter erscheinen', (s,h)=>s.campaign.ticket||h.allocated],
  [1,'registration','Frau Knick die Anwesenheit nachweisen', (s,h)=>h.allocated],
  [1,'a38','Passierschein A38 abgeben',s=>s.mission>=1],
  [1,'home','Wohnung in JWD beziehen',(s,h)=>h.visited],
  [2,'neighbors','Drei Nachbarn kennenlernen',(s,h)=>h.met.size>=3],
  [2,'wohnung','Hausverwaltung · Einzug klären',s=>s.mission>=2],
  [2,'ergaenzung','Bürgeramt · Ersatzblatt einreichen',s=>s.mission>=3],
  [2,'steuer','Finanzamt · Beträge prüfen',s=>s.mission>=4],
  [3,'versicherung','Krankenkasse · Nachweis nachweisen',s=>s.mission>=5],
  [3,'stadtbild','Drei Abweichungen prüfen und abnehmen lassen',s=>s.mission>=6],
  [3,'aufenthalt','Ausländerbehörde · Widerspruch aufklären',s=>s.mission>=7],
  [3,'citizenship','DE-1A · Einbürgerung beantragen',s=>s.mission>=8],
  [3,'desk','Einen Antrag bearbeiten',s=>!!s.campaign.desk?.decision]];
 const names={swabian:'Frau Schwabingen',parent:'Heiko',watcher:'Inga Maaslos',hartmut:'Hartmut',konrad:'Konrad'};
 function create(){
  return {elapsed:0,notified:0,carry:[],ticket:false,housing:null,detours:0,call:'',papers:{},choices:{},promise:null,
   inspections:{},authorized:0,removals:[],order:null,incident:null,objection:null,audit:null,serial:0,desk:null};
 }
 function list(s,h){
  return tasks.map(([day,key,label,done])=>({day,key,label,
   status:day>s.day?'Gesperrt':done(s,h)?'Erledigt':day<s.day?'Übertragen':'Offen'}));
 }
 function due(s,h){
  return tasks.find(([day,,,done])=>day<=s.day&&!done(s,h))?.[1]||'close';
 }
 // Only the membership of the morning's carryover is frozen. Every tick
 // mark comes from a live receipt, including tasks finished after a deadline.
 function board(s,h){
  const f=s.campaign,next=due(s,h);
  const rows=list(s,h).filter(r=>r.day===s.day||r.status==='Übertragen'||f.carry.includes(r.key));
  for(const row of rows){
   row.carried=row.day<s.day;
   row.done=row.status==='Erledigt';
   if(row.key==='neighbors'){
    const met=['swabian','parent','watcher'].filter(role=>h.met.has('jwd-'+role));
    row.detail=h.met.size+'/3'+(met.length?' · Erledigt: '+met.map(role=>names[role]).join(', '):'');
   }
   if(row.key==='stadtbild'){
    const left=[['bin','Tonne'],['chairs','Stühle'],['hedge','Hecke']].filter(([key])=>!f.inspections[key]);
    row.detail=s.stadtbild<3?s.stadtbild+'/3 · Noch offen: '+left.map(([,label])=>label).join(', '):
     row.done?'Stempel B erhalten':'3/3 · Stempel B im Amt abholen';
   }
  }
  const extra={pending:'Inga · '+(f.choices.watcher==='swap'?'Abbau übernehmen':'Kuchen und Abbau')+' · an der Haustür vor 17:30 Uhr',
   kept:'Inga · Festdienst erledigt',missed:'Inga · Festdienst verpasst'}[f.promise]||'';
  return {next,rows,done:rows.filter(r=>r.done).length,extra};
 }
 function survey(rules,progress){
  const next=rules.phase(progress),total=rules.requiredReports;
  const items=[
   ['arrival','Bei Dietmar im Verein vorsprechen'],
   ['A0','Antragsberechtigung an A0 beantragen'],
   ['E31','Zollstock an E31 eichen'],
   ['patrol','Falschparker melden',Math.min(total,progress.reports.length)+'/'+total+' · '+progress.measured.length+' Wagen vermessen'],
   ['C5','Meldungen an C5 prüfen lassen'],
   ['return','Mitgliedsausweis bei Gisela abholen']
  ];
  const done=next==='member'?items.length:items.findIndex(([key])=>key===next);
  return {next,done,rows:items.map(([key,label,detail],i)=>({key,label,detail,done:i<done}))};
 }
 function commitForm(s,h,active){
  if(active.mission!==s.mission||due(s,h)!==active.type)return false;
  if(active.type==='a38')return h.allocated;
  if(!active.annex)return false;
  s.campaign.papers[active.type]=active.annex;
  return true;
 }
 function time(m){return [Math.floor(m/60),Math.floor(m%60)].map(n=>String(n).padStart(2,'0')).join(':')}
 function tick(s,dt){
  if(s.mission>=8)return null;
  const f=s.campaign;f.elapsed+=dt;
  if(f.order&&f.elapsed>f.order.until){f.order=null;f.revision=(f.revision||0)+1}
  s.minutes=Math.min(1320,s.minutes+dt*1.5);
  if(s.minutes>=1050&&f.promise==='pending')f.promise='missed';
  if(s.minutes>=1320)return s.day<3?'evening':'expired';
  if(s.minutes>=1260&&f.notified!==s.day){f.notified=s.day;return 'notice'}
  return null;
 }
 function choose(f,role,value,minutes){
  if(f.choices[role])return;
  f.choices[role]=value;
  if(role==='watcher'&&value!=='decline')f.promise=minutes<1050?'pending':'missed';
 }
 function fulfil(f){
  if(f.promise!=='pending')return false;
  f.promise='kept';return true;
 }
 function helped(f){
  const c=f.choices;
  return Number(c.swabian==='protect')+
   Number(c.parent==='unsigned')+Number(c.hartmut==='played')+Number(f.promise==='kept');
 }
 function reports(f){return Object.keys(f.choices).filter(role=>f.choices[role]==='report')}
 function order(f,day,speaker,patch){
  f.order={day,speaker,patch,until:f.elapsed+12,ref:'G-'+String(++f.serial).padStart(3,'0')};return f.order;
 }
 function linkOffense(f,day,patch){
  const o=f.order;
  if(!o||f.incident||o.day!==day||o.patch!==patch||f.elapsed>o.until)return false;
  f.incident=o;f.order=null;return true;
 }
 function settle(f,contest){
  const o=f.incident;f.incident=null;
  if(!o||!contest)return 0;
  f.objection=o.ref+' · '+o.speaker+' · Rasenverstoß aufgehoben. Unbefugte Weisung befolgt.';return 1;
 }
 function reference(f){return f.housing==='withheld'?'M-38/N':'M-38/A'}
 function receipt(f){return f.papers.wohnung==='dispute'?'WGB-88/W':'WGB-88/B'}
 function housingNote(f){
  if(!f.housing)return 'Ohne Anmeldung kein Wohnsitz. Ohne Wohnsitz keine Anmeldung.';
  return reference(f)+(f.housing==='withheld'?' · Nach Verweigerung nachgereicht.':' · Eingang bestätigt.')+' Der Eingang beim Lesedienst ist nicht eingegangen.';
 }
 function service(f){
  const c=f.choices;
  return [
   {protect:'Hälmchen unter Schutz gestellt',remove:'Fuge ausgekratzt',report:'Frau Schwabingen angezeigt'}[c.swabian],
   {measure:'Hecke nachgemessen',unsigned:'Unterschrift verweigert',report:'Heikos Anzeige mitgezeichnet'}[c.parent],
   {played:'Hartmuts Lava überlebt',left:'Spiel abgebrochen'}[c.hartmut],
   {pending:'Inga wartet vor 17:30 Uhr zu Hause',kept:c.watcher==='swap'?'Inga bestätigt den Tausch':'Kuchen und Abbau erledigt',missed:'Inga hat vergeblich gewartet'}[f.promise]||
   (c.watcher==='decline'?'Festdienst abgelehnt':'')
  ].filter(Boolean).join(' · ');
 }
 function evening(f,day){
  return day===1?housingNote(f):(service(f)||'Keine Dienstleistungen erfasst.')+'\nNamentliche Anzeigen: '+reports(f).length+'. '+(reports(f).length?'Verwaltungseignung festgestellt.':'Das Fehlen von Meldungen wurde gemeldet.');
 }
 function evidence(f){return f.objection||(f.housing?reference(f)+' · Eingang bestätigt und bestritten':null)}
 function history(f){
  const p=f.papers;
  return [f.housing&&housingNote(f),f.housing&&('Korrekturen: '+f.detours+' · Telefon: '+(f.call||'stumm')+(f.interruptedCalls?' · Abbrüche: '+f.interruptedCalls:'')),
   p.wohnung&&receipt(f)+(p.ergaenzung?' · '+p.ergaenzung+' maßgeblich':''),
   p.steuer&&('Steuer: '+p.steuer),p.versicherung&&('KV: '+p.versicherung),service(f),
   f.audit&&('Stichprobe · '+f.audit),f.order&&('Weisung '+f.order.ref+' · '+f.order.speaker+' · Gehweg verlassen, Rasen betreten.'),f.incident&&('Weisung '+f.incident.ref+' · '+f.incident.speaker),f.objection,
   f.authorized&&('§ · '+f.authorized+' angeordnet, '+f.removals.length+' abgeholt'+(f.removals.length?' · Zuletzt: '+f.removals.at(-1).name:'')),
   f.inspections.hedge&&('Hecke: '+(f.inspections.hedge==='exception'?'Ausnahme':'normiert')),p.aufenthalt&&('ABH-404 · '+p.aufenthalt)].filter(Boolean);
 }
 function desk(f){
  const c=f.choices;
  const applicant=reports(f).length||c.swabian==='protect'?'swabian':
   f.promise==='kept'||f.promise==='missed'?'watcher':c.parent?'parent':'konrad';
  return {applicant,enforcements:reports(f).length+f.removals.length,protected:f.inspections.hedge==='exception'||f.choices.swabian==='protect',decision:null};
 }
 function callback(f){
  const c=f.choices;
  if(f.removals.length)return f.removals.at(-1).name+' fehlt als Zeuge.';
  if(reports(f).length)return 'Ihre Anzeige gegen Frau Schwabingen liegt bei.';
  if(f.promise==='missed')return 'Inga hat Ihren Platz bis zum Schluss freigehalten.';
  if(f.promise==='kept')return 'Inga bestätigt den Festdienst.';
  if(c.parent==='unsigned')return 'Heikos Blatt ist noch immer leer.';
  if(c.hartmut==='played')return 'Hartmut hat eine Insel für Sie reserviert.';
  if(c.swabian==='protect')return 'Das Hälmchen lebt noch.';
  return 'Anlage: '+reference(f)+' · '+f.detours+' Korrekturen.';
 }
 function ending(f,action){
  let title,copy;
  const name=names[f.desk?.applicant]||'Konrad';
  if(action==='deadline'){title='Der ewige Antragsteller';copy='Ihre Frist ist abgelaufen. Der Automat druckt eine neue Nummer. Aktenzeichen '+(f.housing?reference(f):'GTA-38/BER')+'. Ihre Wartezeit wird angerechnet. Auf die Wartezeit.'}
  else if(action==='leave'){title='Der Mensch';copy='Der Stempel bleibt liegen. Draußen ruft Hartmut, dass man jetzt auch auf die Fugen treten darf.'}
  else if(action==='object'&&evidence(f)){title='Der Staatsfeind';copy=evidence(f)+'. Ihre Beschwerde wurde als Beweismittel gegen Sie zugelassen.'}
  else if(action==='admit'&&helped(f)>=2&&(!f.promise||f.promise==='kept')){title='Der gute Nachbar';copy=name+' darf bleiben. In JWD hat jemand die Klingelschilder zusammengerückt. Jetzt passt Ihr Name daneben.'}
  else if(action==='cancel'&&(reports(f).length||f.removals.length)){title='Der perfekte Deutsche';copy='Termin von '+name+' wegen Klingelns aufgehoben. Das Schild am Schalter trägt jetzt Ihren Namen. Der Nächste, bitte.'}
  else if(['admit','cancel'].includes(action)){title='Vorläufig erfolgreich';copy=name+(action==='admit'?' ist anwesend.':' muss eine neue Nummer ziehen.')+' Sie sind vorläufig eingebürgert. Die Bestätigung Ihrer Bestätigung kommt per Post.'}
  else return null;
  return {title,copy,action,callback:action==='deadline'?null:callback(f)};
 }
 return {days,names,create,list,due,board,survey,commitForm,time,tick,choose,fulfil,helped,reports,order,linkOffense,settle,reference,receipt,housingNote,service,evening,evidence,history,desk,ending};
})();
