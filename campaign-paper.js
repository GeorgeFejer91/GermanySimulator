// Printed documents use German. No new voices, control modes, or storage.
globalThis.CampaignPaper=(()=>{
 'use strict';
 const C=globalThis.GermanyCampaign,byId=id=>document.getElementById(id);
 // Fullscreen may resolve after the first order opened. Keep the dialog
 // above the fullscreen element in the browser's top layer.
 globalThis.addEventListener?.('fullscreenchange',()=>{
  const sheet=byId('campaign-paper');
  if(sheet?.open&&document.fullscreenElement){sheet.close();sheet.showModal()}
 });
 function show(ref,title,text,options,resolve,desk=false){
  const sheet=byId('campaign-paper');
  if(sheet.open)throw new Error('Zwei gleichzeitige Vorgänge');
  sheet.classList.toggle('desk',desk);
  byId('paper-ref').textContent=ref;
  byId('paper-title').textContent=title;
  byId('paper-text').textContent=text;
  let handled=false;
  const actions=byId('paper-actions');
  actions.replaceChildren();
  for(const [key,label] of Object.entries(options)){
   const button=document.createElement('button');
   button.type='button';button.textContent=label;button.dataset.decision=key;
   button.onclick=()=>{
    if(handled||!sheet.open)return;
    handled=true;sheet.close();resolve(key);
   };
   actions.append(button);
  }
  sheet.oncancel=e=>e.preventDefault();
  window.GermanyHUD?.releaseDialog?.();
  sheet.showModal();sheet.scrollTop=0;window.GermanyHUD?.refresh();
 }
 function renderBoard(s,h,local){
  const board=byId('task-board'),tally=byId('task-count');
  if(board.hidden){
   board.hidden=tally.hidden=false;byId('daily-tab').textContent='Verlauf';
   for(const [id,label] of [['file-label','LISTE'],['mission-tab','Laufzettel']]){
    const el=byId(id);el.dataset.de=el.dataset.en=el.textContent=label;
   }
  }
  const {next,rows,done,extra}=C.board(s,h);
  const count=done+'/'+rows.length;
  tally.textContent=count;
  tally.setAttribute('aria-label',done+' von '+rows.length+' Aufgaben erledigt');
  byId('task-day').textContent='Tag '+s.day+' · '+C.days[s.day][0];
  const stamp=byId('task-stamp');
  stamp.dataset.complete=String(done===rows.length);
  stamp.textContent=done===rows.length?'Erledigt':count+' erledigt';
  const district=byId('survey-board');
  district.hidden=!local;
  if(local){
   byId('survey-stamp').textContent=local.done+'/'+local.rows.length+' erledigt';
   renderTasks(byId('survey-rows'),local.rows,local.next);
  }
  renderTasks(byId('task-rows'),rows,local?null:next);
  const note=byId('task-extra');
  note.hidden=!extra;note.textContent=extra;
  note.dataset.state=s.campaign.promise||'';
 }
 function renderTasks(lines,rows,next){
  lines.replaceChildren();
  for(const task of rows){
   const item=document.createElement('li'),label=document.createElement('span');
   item.dataset.task=task.key;
   item.dataset.state=task.done?'done':next===task.key?'current':'later';
   if(task.key===next)item.setAttribute('aria-current','step');
   label.textContent=task.label;
   if(task.done)label.setAttribute('aria-label',task.label+' · erledigt');
   item.append(label);
   const detail=[task.carried?'Übertrag von Tag '+task.day:'',task.detail].filter(Boolean).join(' · ');
   if(detail){
    const note=document.createElement('small');note.textContent=detail;item.append(note);
   }
   lines.append(item);
  }
 }
 function file(s,h,local=null){
  const tab=byId('daily-tab'),page=byId('daily-file'),f=s.campaign;
  tab.hidden=false;
  const list=C.list(s,h),history=C.history(f);
  const key=JSON.stringify([s.day,s.stadtbild,[...h.met],list,history,local]);
  if(page.dataset.signature===key)return;
  page.dataset.signature=key;renderBoard(s,h,local);
  const section=(title,rows)=>{
   if(!rows.length)return;
   const header=document.createElement('h3');header.textContent=title;page.append(header);
   for(const {label,status,key} of rows){
    const row=document.createElement('p'),name=document.createElement('span');
    const count=key==='neighbors'?h.met.size:key==='stadtbild'?s.stadtbild:undefined;
    name.textContent=label+(count==null?'':' · '+count+'/3');row.append(name);
    if(status){const stamp=document.createElement('strong');stamp.textContent=status;stamp.dataset.status=status;row.append(stamp)}
    page.append(row);
   }
  };
  page.replaceChildren();
  section('Übertrag',list.filter(x=>x.status==='Übertragen'));
  for(const day of [s.day,1,2,3].filter((n,i,a)=>a.indexOf(n)===i)){
   section('Tag '+day+' · '+C.days[day][0],list.filter(x=>x.day===day&&x.status!=='Übertragen'));
   if(day===s.day)section('Vermerke',history.map(label=>({label})));
  }
 }
 // The selected annex is a draft. Only a successful submission of the
 // original form commits it. A correction never increments the mission.
 function annex(f,type){
  const original=C.reference(f),revised=C.receipt(f),p=f.papers;
  switch(type){
   case 'wohnung':return ['WGB-88 · Eingangspost',C.housingNote(f)+' Welche Fassung geht weiter?',
    {correct:original+' berichtigen',dispute:f.housing==='withheld'?'Verweigerung protokollieren':'Lesedienst widersprechen',wrong:'Eingang bestreiten'},
    'Der Stempel auf '+original+' widerspricht Ihrer Aussage.'];
   case 'ergaenzung':return ['ANM-E17 · Ersatzblatt',original+' und '+revised+' melden denselben Einzug. Welcher Beleg ersetzt den anderen?',
    {[original]:original+' behalten',[revised]:revised+' behalten',wrong:'Beide Einzüge melden'},
    'Zwei Einzüge erfordern einen Auszug. Einen Beleg streichen.'];
   case 'steuer':return ['F-A-19% · Rechenblatt','Einzug laut '+p.ergaenzung+': 38 €. Bearbeitung: 19 €. Nachprüfung: 7 €. Gedruckte Summe: 57 €.',
    {'F-64':'Auf 64 € berichtigen',dispute:'Nachprüfung bestreiten',wrong:'57 € für alle drei Posten'},
    'Der dritte Posten fehlt. Bitte nachrechnen oder beanstanden.'];
   case 'versicherung':return ['KV-100 · Antragsnachweis','Der Antrag auf Nachweis erfordert einen Nachweis des Antrags. Als Ersatz gilt die Eingangsnummer des Finanzamts.',
    {[p.steuer]:'Steuerbeleg '+p.steuer,'vorläufig':'Vorläufige Nummer anfordern',wrong:'KV-100 mit KV-100 belegen'},
    'Eine Selbstbescheinigung kann ihre eigene Ausstellung erst im Nachhinein bestätigen.'];
   case 'aufenthalt':{
    const issue=f.objection||C.housingNote(f);
    return ['ABH-404 · Anhörung',issue+'\nMaßgeblich: '+p.ergaenzung+'. '+(p.versicherung==='vorläufig'?'Versicherung vorläufig. ':'')+
     (f.removals.length?f.removals.at(-1).name+' fehlt als Zeuge. ':'')+
     (f.choices.parent==='unsigned'?'Heikos Blatt ist nicht unterschrieben. ':'')+'Welche Aussage gilt?',
     {'Berichtigung':'Amt berichtigen','Eigenfehler':'Fehler einräumen','Gegenanzeige':'Beleg vorlegen',wrong:'Kein Widerspruch'},
     'Die beiden Vermerke schließen sich aus. Entscheiden Sie sich für eine Fassung.'];
   }
   case 'citizenship':return ['DE-1A · Schlussprüfung','ABH-404: '+p.aufenthalt+'. KV: '+p.versicherung+'.\nKorrekturen bei der Anmeldung: '+f.detours+'. Telefon: '+f.call+'.\nAbschluss nur nach Übernahme eines offenen Falls.',
    {dienst:'Vertretung übernehmen',wrong:'Selbst bestätigen'},
    'Die eigene Einbürgerung darf erst nach erfolgter Einbürgerung bestätigt werden.'];
   default:return null;
  }
 }
 const encounters={
  'schwabingen-weeds':['swabian','Eine Fuge, ein Hälmchen. Frau Schwabingen reicht Ihnen den Kratzer.',{
   remove:['Hälmchen entfernen','„So. Jetzt fehlt nur noch die Wurzel.“'],protect:['Ausnahme eintragen','„Dann ist es jetzt eine Grünanlage. Wer mäht die?“'],report:['Frau Schwabingen melden','„Mein Name? Den kennen Sie doch schon.“']}],
  'heiko-overhang':['parent','Heikos Blatt nennt Frau Schwabingen als Verantwortliche für drei Zentimeter Überhang.',{
   report:['Anzeige mitzeichnen','„Gut. Dann sind wir schon zwei.“'],measure:['Nur 3 cm vermerken','„Ach, das war jetzt schon die ganze Messung?“'],unsigned:['Blatt zurückgeben','„Sie haben also nichts gesehen. Schriftlich?“']}],
  'theodore-play-path':['hartmut','Drei Inseln. Die Fugen sind Lava. Im Leuchtkreis bist du sicher.',{
   play:['Mitspielen','„Erst geradeaus. Und dann ändere ich die Regeln!“'],left:['Rundgang fortsetzen','„Erwachsene müssen immer gerade weg.“']}],
  'inga-volunteering':['watcher','Ingas Dienstplan. Bis 17:30 Uhr an der eigenen Haustür abgeben.',{
   accept:['Kuchen und Abbau','„Dann trage ich Sie unter Freiwillige ein.“'],swap:['Kuchen gegen Abbau tauschen','„Ich backe. Sie räumen auf. Das bescheinige ich Ihnen.“'],decline:['Absagen','„Und wer organisiert jetzt Ihre Abwesenheit?“']}]
 };
 function conclusion(result,f){
  const panel=byId('end-imprint'),name=f.displayName||'Antragsteller';
  const label={
   deadline:['Wartenummer','A 038',f.housing?C.reference(f):'GTA-38/BER'],
   leave:['','○  ·  ○  ·  ○',''],
   cancel:result.title==='Der perfekte Deutsche'?['Schalter 3',name,'Nächster bitte!']:['Postausgang','DE-1A','Vorläufig'],
   admit:result.title==='Der gute Nachbar'?['JWD · Klingel 38',name,'Nebenan · Familie Maaslos']:['Postausgang','DE-1A','Vorläufig'],
   object:['Eingang bestätigt','GEGEN SIE',C.reference(f)]
  }[result.action];
  panel.dataset.action=result.action;panel.hidden=false;
  panel.replaceChildren(...label.filter(Boolean).map((text,i)=>{
   const el=document.createElement(i===1?'strong':'span');el.textContent=text;return el;
  }));
 }
 return {show,file,annex,encounters,conclusion};
})();
