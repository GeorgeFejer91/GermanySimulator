// Inject deterministic positions and dialogue owners into the packaged build.
// No shipping test endpoint. Draw the same meshes, decisions, office and HUD.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {installedPlaywright,chromiumExecutable,serveDirectory} from './browser-harness.mjs';
import {checkStreetBuffer,silenceBrowserAudio} from './browser-diagnostics.mjs';

const voiced=process.argv.includes('--speech');
const root=process.argv[2]||'output/site',out=voiced?'output/browser-ci/voiced-speakers':'output/browser-ci/speakers';
mkdirSync(out,{recursive:true});
const {chromium}=installedPlaywright();
const args=['--mute-audio','--enable-unsafe-swiftshader'];
if(process.env.CHROMIUM_MESA==='1')args.push('--enable-gpu','--use-cmd-decoder=passthrough','--use-gl=angle','--use-angle=gl','--ozone-platform=x11','--ignore-gpu-blocklist');
const browser=await chromium.launch({executablePath:chromiumExecutable(chromium),headless:true,args});
const server=await serveDirectory(root),errors=[],results=[];
try{
 const page=await browser.newPage({viewport:{width:960,height:640},hasTouch:true});
 await page.addInitScript(silenceBrowserAudio);
 page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
 page.on('console',msg=>{if(/Shader Error|VALIDATE_STATUS/.test(msg.text()))errors.push(msg.text())});
 await page.route('https://**',route=>route.abort());
 async function instrument(file,edits){
  let body=readFileSync(join(root,file),'utf8').replace(/\r\n/g,'\n');
  for(const [mark,extra] of edits){assert.ok(body.includes(mark),file+' fixture changed');body=body.replace(mark,extra+mark)}
  await page.route('**/'+file+'*',r=>r.fulfill({contentType:'text/javascript; charset=utf-8',body}));
 }
 // Capture the same silent line across slow PNG encoding and viewport changes.
 await instrument('game.js',[
   // Prevent street events between staged shots while keeping dialogue and rendering live.
   ['if(state.started&&!state.gameOver)updateJwdPerformance(dt);', 'if(window.city?.staging&&!state.dialogue)return;'],
   ['placement==="law"?8500:', 'options.family==="dialogue"?120000:'],['requestAnimationFrame(loop);\n})();',
   'window.city={state,npcs,player,speakRecorded,get item(){return activeStimulus},nextDialogue,openDialogue,summonJwdChild,stopSpeech,policeContact,getConversationActor,startCitizenshipQuiz,takeDesk};']]);
 if(voiced)await instrument('street-character-mouth.js',[
   ['attachedMaterials.set(material,mouth);','material.probeMouth=inspect;']
 ]);
 await instrument('world3d.js',[
   ['window.Germany3D={','window.lens={orbit,orbitTarget,registeredStreetPaint,camera,amtCamera,speakerMesh,playerMesh,scene,conversationVelocity,conversationView,conversationTarget,bridge};'],
   ['updateConversationCamera(speaker,','window.lens.frame={speaker,width:innerWidth,height:innerHeight};'],
   ['sitter.rotation.y=Math.PI;', 'window.lens.sitter=sitter;']
 ]);
 // Keep each caption open while software rendering, texture IO and PNG
 // encoding run. Real-time progression is checked by the lifecycle suite.
 await instrument('buergeramt.js',[
   ['window.BuergeramtLevel={','window.office={view,refuseCounter,showCharacter,characters,story};'],
   ['const owner=attempt,visibleCue=cue,readableMs=speechReadableMs(text,delivery)/timeScale();','delivery.readableMs=120000;']
 ]);
 let releaseTexture;
 const delay=new Promise(resolve=>{releaseTexture=resolve});
 await page.route('**/street/detail/schwabingen.webp*',async route=>{await delay;await route.continue()});
 const wait=fn=>page.waitForFunction(fn,null,{timeout:90000});
 // Wait for this actor's actual camera and texture, including after a resize.
 const settle=async (width=0)=>page.waitForFunction(width=>{
  const actor=city.getConversationActor(),mesh=actor&&lens.speakerMesh(actor);
  // The dialogue can switch before the renderer has seen the new actor.
  const frame=lens.frame;
  if(!frame||frame.speaker!==actor||frame.width!==innerWidth||frame.height!==innerHeight)return false;
  if(!mesh)return false;
  if(width){
   const image=mesh.material.map.image;
   const height=actor.jwdRole?1536:actor.special==='borderPourer'?896:actor.sandale||actor.special?832:1280;
   if(image.width!==width||image.height!==height)return false;
   // Compact sheets can have the same dimensions as a single close-up.
   const uv=mesh.geometry.attributes.uv;
   if((actor.jwdRole||actor.sandale)&&Math.abs(uv.getX(1)-uv.getX(0))!==1)return false;
  }
  // A speaker switch can change the shoulder even at the same zoom.
  if(lens.orbit.clone().sub(lens.orbitTarget).lengthSq()>.00001)return false;
  return lens.conversationTarget.w===1&&lens.conversationView.clone().sub(lens.conversationTarget).lengthSq()<.00025&&
    lens.conversationVelocity.length()<.045;
 },width,{timeout:60000});
 // Once the silent shot has settled, feed the same actor a real catalog
 // recording. Observe the actual material instead of assuming that an active
 // audio clock reached the mesh. No global test endpoints in the live game.
 const checked=new Set();
 async function speechCheck(){
  const target=await page.evaluate(()=>{
   const a=city.getConversationActor();
   if(!a)return null;
   const id=lens.registeredStreetPaint(a)||a.special||a.jwdRole||a.spriteKind||'patrol-'+a.policeVariant;
   const voice=({parent:'jwd-heiko-maaslos',watcher:'jwd-inga-maaslos',swabian:'jwd-frau-schwabingen',
    child:'jwd-theodore-maaslos',borderPourer:'merz',towelMan:'tourist-guenther-liegestuhl',towelWoman:'touristin-walburga-handtuch',
    'patrol-male':'polizei-heinrich-wachtmeister','patrol-female':'polizei-heinrich-wachtmeister'})[id]||id;
   const paths=Object.entries(GermanySimulatorAudioText.recordings).filter(([,v])=>v.voiceId===voice);
   const path=(paths.find(([p,v])=>v.mouthEnergy&&v.durationMs>1500)||paths[0])?.[0];
   return {id,voice,path};
  });
  if(!target||checked.has(target.id))return;
  assert.ok(target.path,target.id+' recording');
  const trace=await page.evaluate(async({path,voice})=>{
   const a=city.getConversationActor(),{state}=city,clip=GermanySimulatorAudioText.recordings[path];
   city.stopSpeech();state.voiceOn=true;state.dialogueData.lineComplete=false;
   state.dialogueData.lines[state.dialogueData.i]=clip.source;
   const cueToken=++state.dialogueVoiceToken;
   city.speakRecorded(clip.source,path,{actor:a.voiceId===voice?a:null,candidateVoiceId:voice,cueToken});
   const start=performance.now(),frames=[];
   let began=false;
   while(performance.now()-start<12000){
    await new Promise(requestAnimationFrame);
    const item=city.item;
    if(item?.recording===path&&item.speechStarted){
     began=true;
     const mesh=lens.speakerMesh(a),p=mesh?.material.probeMouth?.();
     if(p?.active&&p.texture===mesh.material.map){
      frames.push({time:item.subtitleElapsed(),shape:p.opening,rect:p.rect});
      if(frames.length>=12&&new Set(frames.map(f=>f.shape[0].toFixed(3))).size>=5&&frames.some(f=>f.shape.slice(1).some(v=>v>0)))break;
     }
    }else if(began)break;
   }
   state.voiceOn=false;city.stopSpeech();Germany3D.sync();
   return {began,frames,after:lens.speakerMesh(a)?.material.probeMouth?.().active};
  },target);
  writeFileSync(join(out,target.id+'.json'),JSON.stringify({...target,...trace}));
  assert.ok(trace.began&&trace.frames.length>1&&trace.after===false,target.id+' did not acquire and release mouth');
  assert.ok(trace.frames.some(f=>f.shape[0]>.02&&f.shape.slice(1).some(v=>v>0)),target.id+' lacks timed articulation');
  assert.ok(trace.frames.every((f,i)=>!i||f.time>=trace.frames[i-1].time),target.id+' clock reversed');
  checked.add(target.id);
 }
 function checkDetailSwap(fallback,detail,columns){
  assert.equal(fallback.columns,columns);
  assert.equal(detail.columns,1);
  assert.equal(detail.uuid,fallback.uuid);
  assert.notEqual(detail.textureId,fallback.textureId);
 }
 const shot=async label=>{
  await page.waitForTimeout(220);
  const bytes=await page.screenshot({timeout:90000,path:join(out,label+'.png')});
  const data=await page.evaluate(async()=>{
   const world=document.getElementById('world3d');
   const bounds=document.querySelector('#campaign-paper[open]')?.getBoundingClientRect();
   if(document.querySelector('.speaker-frame'))throw Error('Unexpected duplicate street portrait');
   const actor=city.getConversationActor();
   let street=null;
   if(actor){
    const mesh=lens.speakerMesh(actor);
    if(!mesh?.visible||!mesh.parent?.visible||!lens.playerMesh.visible||
       mesh.parent!==lens.scene&&mesh.parent.parent!==lens.scene)
      throw Error('Speaker and player must remain in the city scene');
    const id=lens.registeredStreetPaint(actor);
    const head=mesh.parent===lens.scene?mesh.position.clone():mesh.parent.position.clone();
    if(id&&!mesh.userData.streetPaint)throw Error('Missing registered body '+id);
    if(mesh.parent===lens.scene){
     // The front atlases have different padding. Project the middle of the
     // face just above its measured lips, away from hair and the top HUD.
     const {closeupMouth}=await import('./closeup-mouths.js');
     const [u,v,,ry]=closeupMouth(actor.special||actor.spriteKind).rect;
     const {width,height}=mesh.geometry.parameters;
     mesh.localToWorld(head.set((u-.5)*width,(v+1.5*ry-.5)*height,0));
    }else head.y+=actor.jwdRole==='child' ? .88 : 1.6;
    head.project(lens.camera);
    const texture=mesh.material.map.image,uv=mesh.geometry.attributes.uv;
    const player=lens.playerMesh,axis=head.clone().set(actor.x-city.player.x,0,actor.y-city.player.y).normalize();
    const facing=body=>body.getWorldDirection(axis.clone()).setY(0).normalize().dot(axis);
    const listener=player.position.clone();listener.y+=1.31;listener.project(lens.camera);
    street={playerFacing:facing(player),speakerFacing:-facing(mesh),listenerX:listener.x,listenerY:listener.y,
      id:id||actor.special||actor.jwdRole||actor.spriteKind||actor.policeVariant,faceY:(1-head.y)/2,x:head.x,
      pixels:world.width,pixelHeight:world.height,dpr:devicePixelRatio,
      pressure:GermanyAssetQueue.pressure,compact:GermanyAssetQueue.compact,texture:[texture.width,texture.height],uuid:mesh.uuid,
      textureId:mesh.material.map.uuid,columns:1/Math.abs(uv.getX(1)-uv.getX(0))};
   }
   const face=document.querySelector('.quiz-portrait-frame canvas');
   const r=face?.getBoundingClientRect();
   let obscured=false;
   if(face?.closest(".quiz-portrait-frame")){
    // Hit-test the actual stacking order. The quiz sits above the city HUD.
    const before=face.style.pointerEvents;
    face.style.pointerEvents='auto';
    try{
     for(const dx of [.35,.5,.65])for(const dy of [.27,.43,.57]){
      const stack=document.elementsFromPoint(r.left+r.width*dx,r.top+r.height*dy);
      if(!stack.includes(face)||stack.slice(0,stack.indexOf(face)).some(el=>el.closest('button,#city-notices,.dialogue,.control-dock')))obscured=true;
     }
    }finally{face.style.pointerEvents=before}
   }
   let ink=0,centerInk=0;
   if(face){
    const rgba=face.getContext('2d').getImageData(0,0,face.width,face.height).data;
    for(let i=3;i<rgba.length;i+=4)if(rgba[i]>96)ink++;
    ink/=face.width*face.height;
    // A bust clipped below center can still pass a brightness check on the paper.
    let samples=0;
    for(let y=Math.floor(face.height*.30);y<face.height*.55;y++)
     for(let x=Math.floor(face.width*.38);x<face.width*.62;x++){
      samples++;
      if(rgba[(y*face.width+x)*4+3]>96)centerInk++;
     }
    centerInk/=samples;
   }
   return {filter:getComputedStyle(world).filter,w:innerWidth,h:innerHeight,zoom:lens.camera.zoom,street,
    portrait:r&&{obscured,detail:face.dataset.detail,pixels:face.width,left:r.left,width:r.width,top:r.top,bottom:r.bottom,ink,centerInk},
    desk:bounds&&{texels:lens.sitter.material.map.image.height,top:bounds.top,bottom:bounds.bottom},
    fov:lens.amtCamera.fov};
  });
  // Sample the delivered pixels including CSS filters and any overlays.
  const faceY=data.street?.faceY??null;
  const metrics=await page.evaluate(async ({png,box,desk,faceY,faceX})=>{
   const image=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
   const c=document.createElement('canvas'),s=Math.round(box?box.width*.38:innerHeight*(desk ? .13 : .16));
   c.width=c.height=s;
   const ctx=c.getContext('2d');
   const x=box?box.left+box.width*.5:innerWidth*(1+faceX)/2;
   const y=box?box.top+box.width*.42:innerHeight*(faceY??(desk ? .22 : .35));
   ctx.drawImage(image,Math.round(x-s/2),Math.round(y-s/2),s,s,0,0,s,s);image.close();
   const rgba=ctx.getImageData(0,0,s,s).data;
   let light=0,squares=0,colour=0,edges=0,last=0;
   for(let i=0;i<rgba.length;i+=4){
    const r=rgba[i],g=rgba[i+1],b=rgba[i+2],luma=.213*r+.715*g+.072*b;
    light+=luma;squares+=luma*luma;
    colour+=Math.max(r,g,b)-Math.min(r,g,b);
    if((i/4)%s)edges+=Math.abs(luma-last);
    last=luma;
   }
   const n=s*s;
   return {light:Math.round(light/n),contrast:Math.round(Math.sqrt(squares/n-(light/n)**2)),chroma:Math.round(colour/n),edge:Math.round(100*edges/n)/100};
  },{png:bytes.toString('base64'),box:data.portrait,desk:!!data.desk,faceY,faceX:data.street?.x??0});
  Object.assign(data,metrics);
  console.log(label,JSON.stringify(data));results.push({label,...data});
  assert.equal(data.filter,'none',label);
  assert.ok(metrics.light>45&&metrics.light<235&&metrics.contrast>10&&metrics.chroma>13&&metrics.edge>1.3,label+' face lost detail or colour');
  if(data.street){
   const {x,faceY,pixels,pixelHeight,dpr,pressure,compact}=data.street;
   const {playerFacing,speakerFacing,listenerX,listenerY}=data.street;
   checkStreetBuffer({vw:data.w,vh:data.h,dpr,w:pixels,h:pixelHeight,pressure,compact},true);
   assert.ok(Math.abs(x)<.39&&faceY>.06&&faceY<.48,label+' street framing');
   assert.ok(playerFacing>.999&&speakerFacing>.999,label+' reciprocal bearing');
   assert.ok(Math.abs(listenerX)<.89&&Math.abs(listenerY)<1&&x*listenerX<0,label+' pair framing');
  }
  if(data.portrait){
   const {ink,pixels,width,left,top,bottom}=data.portrait;
   assert.ok(!data.portrait.obscured&&ink>.06&&data.portrait.centerInk>.35&&width>=60&&pixels>=width&&left>=0&&top>=0&&left+width<=data.w&&bottom<=data.h,label+' cropped or empty portrait');
  }
  if(voiced&&data.street&&!label.includes('loading')&&label!=='waiting-for-detail')await speechCheck();
  return data;
 };
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await wait(()=>window.Germany3D?.startupReady&&window.city&&!document.body.classList.contains('preloading'));
 await page.keyboard.press('s');await wait(()=>city.state.dialogue);
 await page.evaluate(()=>{
  city.staging=true;city.state.voiceOn=false;city.stopSpeech();
  for(let n=0;city.state.dialogue&&n<16;n++)city.nextDialogue(true);
 });
 await page.locator('#campaign-paper[open] [data-decision="continue"]').click();
 if(await page.evaluate(()=>!!document.fullscreenElement))await page.evaluate(()=>document.exitFullscreen());
 await wait(()=>!city.state.modal&&!city.state.dialogue);
 const canvasFilter=()=>page.evaluate(()=>getComputedStyle(document.getElementById('world3d')).filter);
 assert.equal(await canvasFilter(),'none','wide view must use the same saturation as speech');
 for(const role of ['street','borderPourer','merkel','bayern','alice','swabian','parent','watcher','child','police',...(voiced?['police-female']:[])]){
  if(role==='swabian'){
   // Approach before holding the foreground request. Compact profiles
   // defer streaming the animation sheet while any request is active.
   await page.evaluate(()=>{
    const n=city.npcs.find(a=>a.jwdRole==='swabian');
    Object.assign(city.player,{x:n.x+45,y:n.y+36});
   });
   await wait(()=>{
    const n=city.npcs.find(a=>a.jwdRole==='swabian');
    const uv=lens.speakerMesh(n)?.geometry.attributes.uv;
    return uv&&Math.abs(uv.getX(1)-uv.getX(0))===1/16;
   });
  }
  await page.evaluate(role=>{
   const {player,npcs,state}=city;
   if(role.startsWith('police')){
    state.wanted=1;state.policeContactCooldown=0;
    city.policeContact({x:player.x+40,y:player.y-28,facing:0,phase:0,policeVariant:role==='police'?'male':'female'});return;
   }
   if(role==='child')city.summonJwdChild({actor:npcs.find(a=>a.jwdRole==='parent')});
   const n=npcs.find(a=>role==='street'?a.id?.startsWith('city-'):a.jwdRole===role||a.special===role);
   if(!n)throw Error('Missing actor '+role);
   Object.assign(player,{x:n.x+45,y:n.y+36});
   if(n.jwdRole)state.characterSpeaker=n;
   city.openDialogue(n.name,['Guten Tag!'],'!',null,n.voiceId,null,false,false,n);
  },role);
  let fallback;
  if(role==='swabian'){
   await settle();
   fallback=await shot('waiting-for-detail');
   releaseTexture();
   await settle(1024);
  }else if(role.startsWith('police')){
   await page.waitForFunction(role=>lens.speakerMesh(city.getConversationActor())?.userData.closeup===(role==='police'?'patrol-male':'patrol-female'),role);
   await settle();
  }else if(await page.evaluate(()=>!!city.getConversationActor()?.special)){
   await wait(()=>lens.speakerMesh(city.getConversationActor())?.userData.grid);
   await settle(role==='borderPourer'?896:768);
   assert.deepEqual(await page.evaluate(()=>{const pose=lens.speakerMesh(city.getConversationActor()).userData;return[pose.spriteRow,pose.spriteFrame]}),[0,0]);
  }else await settle(1024);
  const data=await shot(role);
  assert.ok(data.street);
  if(fallback)checkDetailSwap(fallback.street,data.street,16);
  if(['swabian','street','police'].includes(role)){
   for(const [width,height] of [[320,568],[844,390]]){
    await page.setViewportSize({width,height});await page.waitForTimeout(100);await settle();await shot(role+'-talk-'+width);
   }
   await page.setViewportSize({width:960,height:640});
  }
  await page.evaluate(()=>city.nextDialogue(true));
  await wait(()=>!city.state.dialogue&&!city.getConversationActor());
  assert.equal(await canvasFilter(),data.filter,role+' changed color after dismissal');
 }
 // Exercise each registered resident independently of the randomized quiz bag.
 await page.setViewportSize({width:390,height:844});
 const ids=await page.evaluate(()=>[...new Set(city.npcs.map(lens.registeredStreetPaint).filter(Boolean))]);
 assert.ok(ids.length>=40,'street roster incomplete');
 for(const id of ids){
  // A preceding conversation can still own the lens during the return spring.
  if(id.startsWith('quiz-'))await wait(()=>lens.camera.zoom<1.01);
  await page.evaluate(id=>{
   const n=city.npcs.find(a=>lens.registeredStreetPaint(a)===id);
   Object.assign(city.player,{x:n.x+45,y:n.y+36});
   city.openDialogue(n.name,['Guten Tag!'],'!',null,n.voiceId,null,false,false,n);
  },id);
  await settle(1024);
  const data=await shot(id);
  assert.equal(data.street.id,id);
  assert.deepEqual(data.street.texture,[1024,1280]);
  assert.ok(Math.abs(data.street.x)<.32&&data.street.faceY>.08&&data.street.faceY<.45,id);
  await page.evaluate(()=>city.nextDialogue(true));
  await wait(()=>!city.state.dialogue&&!city.getConversationActor());
 }
 // Sandale uses padded turn sheets instead of the registered street renderer.
 for(const kind of ['towelMan','towelWoman']){
  let resume,fallback;
  const delayed=new Promise(resolve=>{resume=resolve});
  await page.route('**/street/detail/'+kind+'.webp*',async route=>{await delayed;await route.continue()});
  await page.evaluate(kind=>{
   const n=city.npcs.find(a=>a.sandale&&a.spriteKind===kind);
   // Hold an in-progress side pose through both the loading and detail shots.
   const pose={row:1,col:1,ms:120000,role:'settle'};
   n.characterInteraction={from:'down',frames:[pose],index:0,elapsed:0,names:['working']};
   n.spriteRow=pose.row;n.spriteFrame=pose.col;
   Object.assign(city.player,{x:n.x+45,y:n.y+36});
   city.openDialogue(n.name,['Guten Tag!'],'!',null,n.voiceId,null,false,false,n);
  },kind);
  try{
   await settle();
   fallback=await shot(kind+'-loading');
   assert.deepEqual(await page.evaluate(()=>{
    const actor=city.getConversationActor(),pose=lens.speakerMesh(actor).userData;
    return [!!actor.characterInteraction,pose.spriteRow,pose.spriteFrame];
   }),[true,0,0]);
  }finally{resume()}
  await settle(768);
  const data=await shot(kind);
  checkDetailSwap(fallback.street,data.street,8);
  assert.equal(data.street.id,kind);
  assert.deepEqual(data.street.texture,[768,832]);
  await page.evaluate(()=>{city.getConversationActor().characterInteraction=null;city.nextDialogue(true)});
  await wait(()=>!city.state.dialogue&&!city.getConversationActor());
 }
 await page.setViewportSize({width:960,height:640});
 await wait(()=>lens.camera.zoom<1.01);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.evaluate(()=>{
  const n=city.npcs.find(a=>a.jwdRole==='parent');
  Object.assign(city.player,{x:n.x+45,y:n.y+36});
  city.state.characterSpeaker=n;
  city.openDialogue(n.name,['Guten Tag!'],'!',null,n.voiceId,null,false,false,n);
 });
 await settle(1024);
 assert.ok((await shot('reduced-motion')).zoom>4);
 await page.evaluate(()=>city.nextDialogue(true));
 await wait(()=>!city.state.dialogue&&!city.getConversationActor());
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.evaluate(()=>{
  for(const n of city.npcs){
   if(!n.quizzer)continue;
   Object.assign(city.player,{x:n.x+45,y:n.y+36});
   if(city.startCitizenshipQuiz(n))return;
  }
  throw Error('Missing quiz actor');
 });
 await wait(()=>Germany3D.quizPortrait.active&&document.querySelector('.quiz-portrait-frame canvas')?.dataset.detail?.startsWith('quiz-'));
 await page.evaluate(()=>{city.staging=false});
 await shot('quiz');
 await page.setViewportSize({width:390,height:844});await shot('quiz-phone');
 await page.setViewportSize({width:844,height:390});await shot('quiz-landscape');
 await page.evaluate(()=>{
  document.getElementById('quiz-modal').hidden=true;
  Object.assign(city.state,{quizQuestion:null,quizNpc:null,modal:false});
  city.state.campaign.choices.swabian='protect';city.takeDesk();
 });
 await page.locator('[data-decision="take"]').click();
 for(const role of ['swabian','parent','watcher','konrad']){
  await page.evaluate(role=>{
   city.state.campaign.desk.applicant=role;
   const el=document.getElementById('paper-text');
   el.textContent=GermanyCampaign.names[role]+' · '+el.textContent.split(' · ').slice(1).join(' · ');
   Germany3D.sync();
  },role);
  await wait(()=>lens.sitter?.material.map?.image?.height>=700);
  for(const [width,height] of [[320,568],[390,844],[844,390],[1280,720]]){
   await page.setViewportSize({width,height});
   const data=await shot(role+'-'+width);
   assert.ok(data.desk.texels>=700&&data.desk.top>=height*.36&&data.desk.bottom<=height+1);
  }
 }
 await page.evaluate(()=>{
  document.getElementById('campaign-paper').close();city.state.campaign.desk=null;
  BuergeramtLevel.open({voiceOn:()=>false,subtitlesOn:()=>true,cinematics:false});
  Object.assign(office.view,{x:3.9,z:-8.15,yaw:0,pitch:0});office.refuseCounter(3);
 });
 await wait(()=>lens.amtCamera.fov<45&&Germany3D.amtCharacters.some(a=>a.id==='clerk-desk-3'&&a.detail));
 await shot('clerk');
 await page.setViewportSize({width:844,height:390});await shot('clerk-landscape');
 await page.setViewportSize({width:390,height:844});await shot('clerk-phone');
 await page.evaluate(()=>{
  const a=office.characters[1];
  Object.assign(office.view,{x:a.x,z:a.z+1.6,yaw:0,pitch:0});office.showCharacter(a);
 });
 await wait(()=>Germany3D.amtCharacters.some(a=>a.name===office.characters[1].id&&a.detail));
 await shot('patron-phone');
 await page.setViewportSize({width:844,height:390});await shot('patron-landscape');
 await page.setViewportSize({width:1280,height:720});await shot('patron');
 // Keep the eye on the inside of the office wall at the two entrance routes.
 await page.setViewportSize({width:390,height:844});
 for(const [index,x] of [-5.8,-1.6,3.9,6.2].entries()){
  await page.evaluate(([i,x])=>{
   Object.assign(office.view,{x,z:-8.15,yaw:.24,pitch:-.14});
   office.refuseCounter(i+1);
  },[index,x]);
  await page.waitForFunction(i=>Germany3D.amtCharacters.some(a=>a.id==='clerk-desk-'+(i+1)&&a.detail),index,{timeout:30000});
  await shot('clerk-'+(index+1));
 }
 const count=await page.evaluate(()=>office.characters.length);assert.ok(count>=8);
 for(let i=0;i<count;i++){
  const id=await page.evaluate(i=>{
   const a=office.characters[i],reverse=a.z>3.5;
   Object.assign(office.view,{x:a.x,z:a.z+(reverse?-1.6:1.6),yaw:reverse?Math.PI:0,pitch:0});
   office.showCharacter(a);return a.id;
  },i);
  await page.waitForFunction(id=>Germany3D.amtCharacters.some(a=>a.name===id&&a.detail),id,{timeout:30000});
  await shot('moving-'+id);
 }
 const patrons=await page.evaluate(()=>Object.keys(office.story.patrons));assert.ok(patrons.length>=3);
 for(const id of patrons){
  await page.evaluate(id=>{
   const a=office.story.patrons[id];
   Object.assign(office.view,{x:a.x,z:a.z+1.6,yaw:0,pitch:0});
   office.showCharacter({id,static:true});
  },id);
  await page.waitForFunction(id=>Germany3D.amtCharacters.some(a=>a.id===id&&a.detail),id,{timeout:30000});
  await shot('patron-'+id);
 }
 assert.deepEqual(errors,[]);
 if(voiced)assert.equal(checked.size,52);
 console.log('PASS',results.length,'speaker frames',checked.size,'recorded speakers');
}finally{
 writeFileSync(join(out,'report.json'),JSON.stringify({results,errors},null,2));
 await browser.close();await server.close();
}
