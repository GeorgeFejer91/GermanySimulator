import {prepareWithSegments,measureLineStats,measureNaturalWidth,setLocale} from './assets/vendor/pretext/dist/layout.js';
import {createModalFocus} from './modal-focus.js?v=20261020-modal-input-release';
import {outfitLevel,wardrobe} from './germanness.js';

const byId=id=>document.getElementById(id),file=byId('case-file'),fax=byId('mission-fax'),rail=byId('city-status'),toggle=byId('file-toggle'),notices=byId('city-notices');
const subtitles=byId('subtitle-toggle'),subtitleAnchor=document.createComment('subtitle control position');subtitles.before(subtitleAnchor);
const subtitleRail=byId('english-subtitle'),captionAnchor=document.createComment('subtitle rail position');subtitleRail.before(captionAnchor);
const noticeAnchor=document.createComment('city notice position');notices.before(noticeAnchor);
const noticeOrder=['violation-alert','law-unlock-prompt','police-bark','wurst-alert','border-alert','toast'];
for(const id of ['law-unlock-prompt','wurst-alert','border-alert'])notices.append(byId(id));
const meter=byId('germanness-hud'),meterAnchor=document.createComment('Germanness HUD position');meter.before(meterAnchor);
const alerts=['toast','police-bark','violation-alert','wurst-alert','law-unlock-prompt','border-alert','dialogue','quiz-modal','form-modal','humor-modal','end-modal'];
const cache=new Map();
const archive=byId('daily-tab'),archiveAnchor=document.createComment('second case-file tab');
archive.before(archiveAnchor);
function slimBoard(){
 const zoom=parseFloat(getComputedStyle(document.documentElement).zoom)||1;
 return !byId('task-board').hidden&&(innerWidth/zoom<=740||innerHeight/zoom<=540);
}
const modalFocus=createModalFocus(byId('app'),{onChange:modal=>{if(modal)window.Germany3DBridge?.clearInput()},restoreTarget:()=>toggle});
let pending=true,mission='',timer=0,reminderAt=0,queued=false,manual=false,language='';
let motion=0,motionTimer=0,sound=null,departing=false,mask=null,kernel=null;
let welcomeSound=null;
const FAX_READ_MS=12000,FAX_GAP_MS=150000;
const visible=el=>!el.hidden&&(el.id!=='toast'||el.classList.contains('show'));
const active=()=>{const s=window.Germany3DBridge?.getHUDState();return s?.started&&!s.busy&&!document.hidden&&!document.body.classList.contains('amt-inside')};
const quiet=()=>active()&&!alerts.some(id=>visible(byId(id)))&&
 !(window.Germany3DBridge.inParkingDistrict?.()&&visible(byId('interact-hint'))&&matchMedia('(pointer:coarse)').matches);
const setText=(el,text)=>{if(el.textContent!==text)el.textContent=text};
const setHidden=(el,hidden)=>{if(el.hidden!==hidden)el.hidden=hidden};
function arm(callback,delay){clearTimeout(timer);timer=setTimeout(()=>{timer=0;callback()},delay)}
function reminder(reset=false){if(reset||!reminderAt)reminderAt=performance.now()+FAX_GAP_MS;arm(()=>{pending=true;schedule()},Math.max(0,reminderAt-performance.now()))}
function cancelTransition(){cancelAnimationFrame(motion);motion=0;clearTimeout(motionTimer);motionTimer=0;sound?.cancel();sound=null;departing=false;fax.classList.remove('fax-leaving');fax.style.removeProperty('mask-image');delete fax.dataset.transition}
// Screen-space Gaussian splatting: overlapping anisotropic alpha kernels mask
// the actual DOM sheet, so its exact text, focus order and hit targets survive.
// One 192x256 mask + 32x32 kernel; at most 30 Hz, only during a 1.08s feed.
function paintSplats(progress){
 if(!mask){mask=document.createElement('canvas');mask.width=192;mask.height=256;kernel=document.createElement('canvas');kernel.width=kernel.height=32;const k=kernel.getContext('2d'),pixels=k.createImageData(32,32);for(let y=0;y<32;y++)for(let x=0;x<32;x++){const i=(y*32+x)*4,r2=((x-15.5)**2+(y-15.5)**2)/25.5;pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=255;pixels.data[i+3]=Math.round(255*Math.exp(-r2/2))}k.putImageData(pixels,0,0)}
 const ctx=mask.getContext('2d');ctx.clearRect(0,0,192,256);
 for(let y=0;y<24;y++)for(let x=0;x<18;x++){const i=y*18+x,local=Math.max(0,Math.min(1,(progress*1.6-y/24*.5-(Math.sin(i*7)+1)*.05)/.8)),scatter=(1-local)**2;ctx.globalAlpha=local;const rx=19+scatter*10,ry=17+scatter*8;ctx.drawImage(kernel,(x+.5)*192/18+Math.sin(i*13)*scatter*28-rx,(y+.5)*256/24+Math.cos(i*9)*scatter*35-ry,rx*2,ry*2)}
 ctx.globalAlpha=Math.max(0,(progress-.8)/.2);ctx.fillStyle='#fff';ctx.fillRect(0,0,192,256);ctx.globalAlpha=1;
 fax.style.maskImage=`url("${mask.toDataURL()}")`;
}
function transitionFax(appear,done){
 cancelTransition();departing=!appear;fax.classList.toggle('fax-leaving',!appear);fax.dataset.transition=appear?'arriving':'departing';
 const started=performance.now();try{sound=window.Germany3DBridge.playFaxTransition()}catch{}
 const clock=sound,duration=clock?.duration||1.08,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const finish=()=>{cancelTransition();if(!appear)fax.hidden=true;done()};
 if(reduced||!CSS.supports('mask-image','linear-gradient(#fff,#fff)')){if(!appear)fax.hidden=true;motionTimer=setTimeout(finish,duration*1000);return}
 try{paintSplats(appear?0:1)}catch{if(!appear)fax.hidden=true;motionTimer=setTimeout(finish,duration*1000);return}
 let previous=started,elapsed=0;
 function frame(now){elapsed=Math.max(elapsed,clock?.elapsed()??(now-started)/1000);const t=Math.min(1,elapsed/duration);if(t>=1){finish();return}if(now-previous>=1000/30){previous=now;paintSplats(appear?t:1-t)}motion=requestAnimationFrame(frame)}
 motion=requestAnimationFrame(frame);
}
function hideFax(animate=false,done=()=>{}){
 clearTimeout(timer);timer=0;
 if(animate&&!fax.hidden)transitionFax(false,done);
 else{cancelTransition();fax.hidden=true;done()}
}
function showFax(){
 pending=false;
 setText(byId('fax-title'),byId('mission-title').textContent);setText(byId('fax-text'),byId('mission-text').textContent);
 setText(byId('mission-announcement'),byId('fax-title').textContent+' · '+byId('fax-text').textContent);
 fax.hidden=false;measure();
 // Twelve readable seconds follow the synchronized feed. Focus alone may hold
 // it for keyboard reading; incidental pointer hover must not pin the reminder.
 transitionFax(true,()=>arm(expire,FAX_READ_MS));
}
function expire(){if(fax.contains(document.activeElement)){arm(expire,3000);return}hideFax(true,()=>{reminder(true);schedule()})}
const fitting=byId('outfit-level'),outfitOpen=byId('outfit-open');
function showOutfit(level,lang=language){
 const current=window.Germany3DBridge.germanness,live=outfitLevel(current)===level;
 const en=lang==='en',entry=wardrobe[level],score=live?current:entry[0];
 const status=live?(en?'You':'Sie'):(en?'Try on':'Anprobe');
 const caption=status+' · '+(en?'Level ':'Stufe ')+level+'/10 · '+score+(en?' pts':' P.');
 setText(byId('outfit-state'),caption);
 setText(byId('outfit-rank'),entry[en?2:1]);
 setText(byId('outfit-note'),entry[en?4:3]);
 fitting.value=level;
 fitting.setAttribute('aria-valuetext',caption+' · '+entry[en?2:1]);
 const photo=byId('outfit-photo');
 if(photo.dataset.score!==String(score)&&window.Germany3D?.drawOutfit){
  window.Germany3D.drawOutfit(photo,score);
  photo.dataset.score=String(score);
 }
}
fitting.oninput=()=>{showOutfit(fitting.valueAsNumber);schedule()};
function page(name){
 const changed=file.dataset.page!==name;
 file.dataset.page=name;
 for(const el of file.querySelectorAll('[data-page]')){
  el.hidden=el.dataset.page!==name;
  if(!el.hidden&&changed)el.scrollTop=0;
 }
 for(const el of file.querySelectorAll('[data-file-page]'))el.setAttribute('aria-pressed',String(el.dataset.filePage===name));
 if(changed)file.scrollTop=0;
 if(name==='status')showOutfit(outfitLevel(window.Germany3DBridge.germanness));
 measure();
}
let returnToOutfit=false;
function openFile(initial='mission'){
 if(!active()||manual||file.open)return;
 returnToOutfit=initial==='status';
 hideFax();pending=false;manual=true;window.Germany3DBridge.clearInput();
 file.append(notices);file.querySelector('.file-header').append(meter);byId('file-close').before(subtitles);file.append(subtitleRail);
 file.showModal();toggle.setAttribute('aria-expanded','true');file.dataset.page='';page(initial);file.scrollTop=0;byId('file-close').focus({preventScroll:true});schedule();
}
function closeFile(){file.close()}
file.addEventListener('close',()=>{manual=false;noticeAnchor.after(notices);meterAnchor.after(meter);subtitleAnchor.after(subtitles);captionAnchor.after(subtitleRail);toggle.setAttribute('aria-expanded','false');window.Germany3DBridge.clearInput();if(!rail.hidden)(returnToOutfit?outfitOpen:toggle).focus({preventScroll:true});if(!document.hidden)reminder(true);schedule()});
byId('file-close').onclick=closeFile;toggle.onclick=()=>openFile();
outfitOpen.onclick=()=>file.open?page('status'):openFile('status');
byId('fax-dismiss').onclick=()=>{pending=false;hideFax(true,()=>reminder(true));toggle.focus({preventScroll:true})};
for(const el of file.querySelectorAll('[data-file-page]'))el.onclick=()=>{
 const slip=file.classList.contains('slip');
 page(el.dataset.filePage);
 if(slip!==file.classList.contains('slip'))byId('file-close').focus({preventScroll:true});
};
addEventListener('keydown',event=>{
 if(event.repeat||event.target.closest?.('input,textarea,select,[contenteditable="true"]'))return;
 if(event.code==='KeyM'&&(active()||manual)){event.preventDefault();event.stopImmediatePropagation();if(manual)closeFile();else openFile()}
 else if(event.code==='Escape'&&!fax.hidden&&!manual){event.preventDefault();pending=false;hideFax(true,()=>reminder(true))}
},true);
function stopWelcomeFax(){welcomeSound?.cancel();welcomeSound=null}
function welcomeFax(){stopWelcomeFax();const dialogue=byId('dialogue');if(document.hidden||dialogue.hidden||!dialogue.classList.contains('welcome'))return;welcomeSound=window.Germany3DBridge?.playFaxTransition()||null}
window.GermanyHUD={openList:()=>openFile(),releaseDialog:()=>modalFocus.sync(null),get paused(){return manual},refresh:schedule,welcomeFax,stopWelcomeFax};

// Native dialog restoration runs while the busy HUD still hides the list.
byId('campaign-paper').addEventListener('close',()=>{
 schedule();
 requestAnimationFrame(()=>{
  if(active()&&(document.activeElement===document.body||byId('campaign-paper').contains(document.activeElement)))toggle.focus({preventScroll:true});
 });
});

function sync(){
 queued=false;
 const state=window.Germany3DBridge?.getHUDState();if(!state)return;
 if(byId('dialogue').hidden||!byId('dialogue').classList.contains('welcome'))stopWelcomeFax();
 setHidden(rail,!state.started||document.body.classList.contains('amt-inside'));rail.classList.toggle('city-busy',!active());
 if(!manual){if(!rail.hidden){if(subtitles.parentElement!==rail)rail.append(subtitles)}else if(subtitles.parentElement===rail)subtitleAnchor.after(subtitles)}
 byId('app').classList.toggle('neighbor-tour',!!state.missionKey?.startsWith('jwd-tour-'));
 const lang=state.lang==='en'?'en':'de';
 const score=window.Germany3DBridge.germanness;
 if(score!==undefined){
  const level=outfitLevel(score);
  setText(outfitOpen,'GERMANNESS · LV '+level);
  const title=(lang==='en'?'View outfit':'Kleidung ansehen')+' · '+wardrobe[level][lang==='en'?2:1];
  if(outfitOpen.title!==title)outfitOpen.title=title;
  if(file.open&&file.dataset.page==='status'&&language!==lang){
   showOutfit(fitting.valueAsNumber,lang);
  }
 }
 if(language!==lang){language=lang;if(typeof setLocale==='function')setLocale(lang);cache.clear();for(const el of document.querySelectorAll('[data-de]'))setText(el,el.dataset[lang]);byId('fax-dismiss').setAttribute('aria-label',lang==='en'?'Hide mission':'Auftrag ausblenden')}
 byId('app').classList.toggle('has-board',!byId('task-board').hidden);
 const notice=noticeOrder.find(id=>visible(byId(id))&&!byId(id).classList.contains('caption-only'));
 for(const id of noticeOrder)byId(id).classList.toggle('notice-deferred',id!==notice);
 setHidden(byId('energy-warning'),state.energy>35);setText(byId('energy-warning'),(lang==='en'?'ENERGY ':'ENERGIE ')+state.energy);
 const objective=byId('mission-title').textContent+'\n'+byId('mission-text').textContent;
 const next=state.missionKey==='jwd-tour-halo'?state.missionKey+'\n'+objective:state.missionKey||objective;
 if(next!==mission){mission=next;pending=true;hideFax()}
 // On small views the counter itself announces the new list. Suppress
 // the fax motor as well as the paper when the playfield cannot fit it.
 const slim=slimBoard();
 if(slim&&pending&&!manual&&active()&&quiet())setText(byId('mission-announcement'),objective);
 if(!active()||!quiet()||manual||slim){if(!fax.hidden||motion||motionTimer){hideFax();if(!pending)reminder(true)}if(!active()){clearTimeout(timer);timer=0}}
 else if(pending)showFax();
 else if(!timer&&!motion&&!motionTimer&&!departing)reminder();
 // Speech remains visible inside the file; an actual game modal takes ownership.
 if(manual&&!active())closeFile();
 const modal=['end-modal','humor-modal','form-modal','quiz-modal'].map(byId).find(visible)||
   (state.busy&&visible(byId('dialogue'))?byId('dialogue'):null);
 modalFocus.sync(modal?.querySelector('[role="dialog"]')||modal);
 measure(notice);
}
function schedule(){if(queued||document.hidden)return;queued=true;requestAnimationFrame(sync)}

// Actual, bounded text measurements with the shipped Pretext version. DOM owns
// wrapping; a long file page scrolls at zoom rather than truncating instructions.
const fitSelectors=['#daily-tab','.task-sheet h3','.task-sheet strong','.task-lines span','.task-lines small','#task-extra','#task-count','#file-label','#day','#end-imprint strong','#end-imprint span','#campaign-paper small','#campaign-paper h2','#campaign-paper p','#campaign-paper button','#daily-file h3','#daily-file span','#daily-file strong','#end-kicker','#end-title','#end-copy','#restart','#form-modal .paper-head span','#form-title','#form-subtitle','#form-fields .field>span','#form-fields .check>span','#form-error','#bureaucracy-form button','#interact-hint','.dialogue.locked #speaker','.dialogue.locked #dialogue-text','.dialogue.welcome #speaker','.dialogue.welcome #dialogue-text','#humor-requirements .humor-signature>span:not(.humor-signature-pad)','.humor-signature-controls button','.dialogue-actions button','#subtitle-toggle','#city-status button','#energy-warning','.wanted small','#fax-title','#fax-text','.fax-heading>span','#mission-fax button','.file-header h2','.file-header button','.file-tabs button','.file-page button','.mission-body small','#anmeldung-badge','.anmeldung-medal-label','#mission-title','#mission-text','.rule small','#rule-id','#rule-text','.stats span','#outfit-open','#outfit-state','#outfit-rank','#outfit-note','#germanness-value','#law-power','.wurst-pass>b','.file-controls dt','.file-controls dd','.file-page>a','#toast','#bark-speaker','#police-bark-text','#violation-law','#violation-title','#violation-text','#city-notices small','#city-notices strong','#city-notices b','#city-notices p','#city-notices em','#city-notices .wurst-alert-body span'];
function measure(notice){
 if(typeof setLocale==='function')setLocale(language||'de');
 const pageZoom=parseFloat(getComputedStyle(document.documentElement).zoom)||1;
 const preferred=parseFloat(getComputedStyle(document.documentElement).fontSize)||16;
 const hintFont=parseFloat(getComputedStyle(byId('interact-hint')).fontSize)||0;
 const compactTour=byId('app').classList.contains('neighbor-tour')&&matchMedia('(pointer:coarse)').matches&&innerWidth>innerHeight&&(innerHeight/pageZoom<260||hintFont>14);
 byId('app').dataset.tourLayout=compactTour?'compact':'normal';
 const campaignSheet=byId('campaign-paper');
 if(campaignSheet?.open){
  campaignSheet.style.setProperty('--paper-width',innerWidth/pageZoom+'px');
  campaignSheet.style.setProperty('--paper-height',innerHeight/pageZoom+'px');
  campaignSheet.dataset.compact=String(innerWidth/pageZoom<560);
 }
 document.body.style.setProperty('--humor-viewport-width',innerWidth/pageZoom+'px');
 document.body.style.setProperty('--humor-viewport-height',innerHeight/pageZoom+'px');
 const layout=innerWidth/pageZoom<Math.max(300,preferred*18)?'stack':'paired';
 if(document.body.dataset.hudLayout!==layout)document.body.dataset.hudLayout=layout;
 const depth=innerHeight/pageZoom<preferred*20&&innerWidth/pageZoom>700?'shallow':'normal';
 if(document.body.dataset.hudDepth!==depth)document.body.dataset.hudDepth=depth;
 const guide=byId('mission-guide'),guideZoom=parseFloat(getComputedStyle(document.documentElement).zoom)||1;
 guide.classList.toggle('compact',innerWidth/guideZoom<=1000||matchMedia('(pointer:coarse)').matches);
 guide.classList.toggle('stacked',depth==='shallow'||innerWidth/guideZoom<=Math.max(700,preferred*28));
 guide.classList.toggle('large-text',innerWidth/guideZoom<=700&&parseFloat(getComputedStyle(document.documentElement).fontSize)>20);
 document.body.style.setProperty('--wegweiser-clearance',guide.hidden?'0px':guide.getBoundingClientRect().bottom/guideZoom+8+'px');
 window.Germany3D?.layoutMissionPointer();
 if(file.open&&!byId('task-board').hidden){
  const slip=file.dataset.page==='mission'&&slimBoard();
  if(slip!==file.classList.contains('slip')){
   file.classList.toggle('slip',slip);
   if(slip)subtitles.before(archive);else archiveAnchor.after(archive);
   setText(archive,slip?'Akte':'Verlauf');
  }
 }
 if(file.open){const viewportZoom=parseFloat(getComputedStyle(document.documentElement).zoom)||1;file.style.setProperty('--file-viewport-width',innerWidth/viewportZoom+'px');file.style.setProperty('--file-viewport-height',innerHeight/viewportZoom+'px');file.style.setProperty('--file-caption-height',subtitleRail.getBoundingClientRect().height/viewportZoom+'px')}
 // A landscape phone has room alongside the arrow, but often none below it.
 const sideWidth=(innerWidth-guide.getBoundingClientRect().right)/guideZoom-24;
 const besideGuide=!manual&&!guide.hidden&&innerHeight/guideZoom<500&&sideWidth>=Math.max(240,preferred*15)&&notice;
 notices.style.width=besideGuide?Math.min(440,sideWidth)+'px':'';
 notices.style.left=besideGuide?'auto':'';
 if(besideGuide&&document.body.dataset.hudFit==='file')delete document.body.dataset.hudFit;
 for(const el of document.querySelectorAll(fitSelectors.join(','))){
  if(!el.getClientRects().length||el.hidden)continue;
  const text=el.textContent.trim();if(!text)continue;
  const css=getComputedStyle(el),font=`${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`,spacing=parseFloat(css.letterSpacing)||0,line=parseFloat(css.lineHeight)||parseFloat(css.fontSize)*1.4;
  const zoom=parseFloat(getComputedStyle(document.documentElement).zoom)||1;
  const width=el.getBoundingClientRect().width/zoom-parseFloat(css.borderLeftWidth)-parseFloat(css.borderRightWidth)-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight),height=el.clientHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom);
  if(width<=0)continue;
  try{
   if(!document.fonts.check(font)||typeof Intl.Segmenter!=='function')throw Error('font unavailable');
   const locale=el.closest('[lang]')?.lang||language||'de';if(typeof setLocale==='function')setLocale(locale);const key=JSON.stringify([text,font,spacing,locale]);let prepared=cache.get(key);
   if(!prepared){prepared=prepareWithSegments(text,font,{letterSpacing:spacing});if(cache.size>=96)cache.delete(cache.keys().next().value);cache.set(key,prepared)}
   const usable=Math.max(1,width-(parseFloat(css.wordSpacing)||0)*(text.match(/ /g)||[]).length);
   const stats=measureLineStats(prepared,usable+.1),natural=measureNaturalWidth(prepared);
   el.dataset.pretextFit=stats.maxLineWidth<=usable+1&&stats.lineCount*line<=height+2?(stats.lineCount===1&&natural<=usable+1?'one-line':'wrapped'):'reflow';
   el.dataset.measurement='pretext-0.0.9';
   if(el.matches('button')){
    const min=Math.max(44,Math.ceil(stats.lineCount*line+parseFloat(css.paddingTop)+parseFloat(css.paddingBottom)+parseFloat(css.borderTopWidth)+parseFloat(css.borderBottomWidth)));
    if(el.style.minHeight!==min+'px')el.style.minHeight=min+'px';
   }
  }catch{el.dataset.pretextFit='unavailable';el.dataset.measurement='unavailable';el.style.removeProperty('min-height')}
 }
 if(file.open){
  const p=file.querySelector('.file-page:not([hidden])'),css=getComputedStyle(file),zoom=parseFloat(getComputedStyle(document.documentElement).zoom)||1;
  const anchors=(file.querySelector('.file-header').getBoundingClientRect().height+file.querySelector('.file-tabs').getBoundingClientRect().height)/zoom;
  const reading=Math.max(80,(parseFloat(getComputedStyle(document.documentElement).fontSize)||16)*3),insets=(parseFloat(css.paddingTop)||0)+(parseFloat(css.paddingBottom)||0)+(parseFloat(css.rowGap)||14)*3;
  // At enlarged text sizes, scroll the whole paper if its fixed anchors would
  // leave no readable page. Never trap the mission in a zero-height inner pane.
  file.dataset.layout=anchors+insets+reading>file.clientHeight?'scroll':'bounded';
  p.dataset.fit=p.scrollHeight>p.clientHeight+1?'scroll':'fit';
 }
 // Stack warnings above speech without covering either, including long text.
 const zoom=parseFloat(getComputedStyle(document.documentElement).zoom)||1;
 const subtitleBottom=subtitles.getBoundingClientRect().bottom/zoom;
 if(!manual)document.body.style.setProperty('--subtitle-toggle-bottom',subtitleBottom+'px');
 document.body.style.setProperty('--subtitle-toggle-height',subtitles.getBoundingClientRect().height/zoom+'px');
 const top=rail.hidden?12:rail.getBoundingClientRect().bottom/zoom+8,dock=document.querySelector('.control-dock');
 document.body.style.setProperty('--welcome-top',Math.max(top,subtitleBottom+8)+'px');
 const bottom=dock.getClientRects().length?dock.getBoundingClientRect().top/zoom:innerHeight/zoom-(parseFloat(getComputedStyle(byId('app')).getPropertyValue('--subtitle-height'))||0);
 const guideBounds=guide.getBoundingClientRect(),noticeBounds=notices.getBoundingClientRect();
 if(guide.classList.contains('stacked')&&!rail.hidden){guide.style.top=top+'px';const available=Math.max(0,bottom-top-12);guide.dataset.pointerFit=available>=160?'fit':'file';guide.style.gridTemplateRows=Math.max(160,Math.min(192,available))+'px'}else{guide.dataset.pointerFit='fit';guide.style.removeProperty('top');guide.style.removeProperty('grid-template-rows')}
 window.Germany3D?.layoutMissionPointer();
 const finalGuide=guide.getBoundingClientRect();
 const noticeTop=Math.max(top,subtitleBottom+8,!guide.hidden&&guide.dataset.pointerFit!=='file'&&(!noticeBounds.width||finalGuide.left<noticeBounds.right&&finalGuide.right>noticeBounds.left)?finalGuide.bottom/zoom+8:0);
 const fit=bottom-noticeTop-12<44?'file':'play';if(document.body.dataset.hudFit!==fit)document.body.dataset.hudFit=fit;
 if(!manual){notices.style.top=noticeTop+'px';notices.style.maxHeight=Math.max(44,Math.min(innerHeight/zoom*.34,bottom-noticeTop-12))+'px'}
 else{notices.style.removeProperty('top');notices.style.removeProperty('max-height')}
 if(!fax.hidden){fax.style.top=noticeTop+'px';fax.style.maxHeight=Math.max(44,bottom-noticeTop-12)+'px'}
}
const observer=new MutationObserver(schedule);
for(const id of [...alerts,'interact-hint','mission-guide','subtitle-toggle','mission-title','mission-text','energy','stars','day','germanness-value','law-power','wurst-badges','anmeldung-badge','intro'])observer.observe(byId(id),{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden','class']});
observer.observe(document.body,{attributes:true,attributeFilter:['class']});
observer.observe(document.documentElement,{attributes:true,attributeFilter:['style','lang']});
const bounds=new ResizeObserver(schedule);for(const el of [byId('mission-guide'),subtitles,file,rail,byId('bureaucracy-form'),document.querySelector('.control-dock')])bounds.observe(el);
addEventListener('resize',schedule,{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopWelcomeFax();queued=false;const wasVisible=!fax.hidden;hideFax();if(wasVisible){pending=false;reminderAt=performance.now()+FAX_GAP_MS}if(manual)closeFile()}else schedule()});
addEventListener('pagehide',()=>{stopWelcomeFax();hideFax();cache.clear();mask=kernel=null});
addEventListener('pageshow',schedule);
document.fonts.ready.then(()=>{cache.clear();schedule()});schedule();
