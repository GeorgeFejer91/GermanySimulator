import {attachStreetCharacterMouth} from './street-character-mouth.js?v=20261220-fitted';
import {closeupMouth} from './closeup-mouths.js?v=20261220-fitted';
import {loadThreeTexture} from './asset-loaders.js?v=20261219-compact';
import {schwabingenPropFrame,createSchwabingenProps} from './schwabingen-props.js?v=20261209-schwabingen-adult';
import {installSpriteDepth} from './sprite-depth.js?v=20261218-character-color-v2';
import {citySpriteFacing} from './billboard-ground.js?v=20261220-facing';
import {ADULT_STREET_HEIGHT,CHILD_STREET_HEIGHT} from './street-stature.js';
const NEIGHBOR_PAINT={parent:'heiko',watcher:'inga',swabian:'schwabingen',child:'theodore'};
const FRAMES=32,CELL_WIDTH=128,CELL_HEIGHT=192,COLUMNS=16,ROWS=16,PIVOT=180;
const CLIP_OFFSETS=[0,32,64,96,128,136,152,160,176,184,208,232];
const CLIP_COUNTS=[32,32,32,32,8,16,8,16,8,24,24,24];
const NOTEBOOK_OFFSETS=[256,272,288,304];
const FIGURE_PIXELS=170,ADULT_STRIDE=4*9*ADULT_STREET_HEIGHT/FIGURE_PIXELS/.02;
const DISTANCE_PER_CYCLE={parent:ADULT_STRIDE,watcher:ADULT_STRIDE,swabian:4*4*ADULT_STREET_HEIGHT/FIGURE_PIXELS/.02,child:11.52};
const GESTURES={point:9,present:9,call:10,wave:10,wash:11,sweep:11,inspect:8,listen:6};
const MOUTHS={parent:[59,70,37.5,2.8],watcher:[59,69,32.7,2.4],swabian:[59,71,38.2,2.4],child:[55,70,61.5,3.2]};
const ENTRY={settle:.14,look:.2,greet:.35,release:.22};

// Pixel registrations belong to the actual painting, including its profile and
// chore source. Rear views have no visible mouth. Original talk cells are baked.
const PROFILE_MOUTHS={parent:[68,73,33.2,1.5],watcher:[65,70,30.7,1.5],swabian:[79.5,83,38.1,1.45],child:[79,85.5,61,2.6]};
const WORK_MOUTHS={parent:[70,76,41.8,1.8],watcher:[67.5,74,32.2,1.8],swabian:[72,79,38.2,1.8],child:MOUTHS.child};
const NOTEBOOK_KEYS=[[0,0,1,1,2,2,2,3,3,3,4,4,5,5,6,6],null,[6,6,7,7,8,8,9,9,9,9,9,9,10,10,9,9],[9,9,9,9,11,11,11,11,12,12,12,2,2,1,0,0]];
const NOTEBOOK_MOUTHS=[MOUTHS.parent,MOUTHS.parent,
 [60,69,42.4,2],[60,70,42.8,2],[60,69,42.5,2],[59,69,42.7,2],[60,70,44,2],
 [60,69,45.8,2],[61,71,47.5,2],[59,69,46.6,2],[60,69,43.7,2],[60,69,43.6,2],[58,69,43.5,2]];
export function neighborMouthProfile(actor,pose){
 const {row,frame}=pose,role=actor.jwdRole;
 if(!MOUTHS[role]||row===2)return null;
 if(row>=12){
  if(role!=='parent')return null;
  const p=NOTEBOOK_MOUTHS[row===13?6:NOTEBOOK_KEYS[row-12][frame]].slice();
  if(row===13){const wave=Math.sin(frame/16*Math.PI*2),head=Math.max(0,Math.min(1,(47-p[2])/20)),dx=(head*.25+.15)*wave;p[0]+=dx;p[1]+=dx;p[2]+=head*.35*wave}
  return p;
 }
 let p=(row===1||row===3?PROFILE_MOUTHS[role]:row===11?WORK_MOUTHS[role]:MOUTHS[role]).slice();
 if(row===3)p=[128-p[1],128-p[0],p[2],p[3]];
 // These are the same small head fields evaluated by the existing bake.
 const neck={parent:47,watcher:49,swabian:48,child:80}[role];
 if(row===4){const phase=frame*Math.PI/4,upper=Math.max(0,(120-p[2])/100);p[0]+=.65*Math.sin(phase)*upper;p[1]+=.65*Math.sin(phase)*upper;p[2]+=.4*(1-Math.cos(phase))*upper}
 if([6,7,8].includes(row)){
  const phase=frame/(row===7?15:8),wave=Math.sin((row===7?Math.PI:Math.PI*2)*phase),head=Math.max(0,Math.min(1,(neck-p[2])/20));
  const dx=head*wave*(row===8?.75:.25)+Math.max(0,Math.min(1,(140-p[2])/60))*.15*Math.sin(Math.PI*2*phase);
  p[0]+=dx;p[1]+=dx;p[2]+=head*wave*(row===7?1:.35);
 }
 return p;
}

export function neighborWorkMirrored(actor,row,cameraRight){
  if(row!==11||actor.jwdRole==='child'||!Number.isFinite(actor.facing))return false;
  // Game +y maps to world +z. Work source paint faces screen-right; project
  // the subject-facing vector onto camera-right before choosing its handedness.
  return Math.sin(actor.facing)*cameraRight.x+Math.cos(actor.facing)*cameraRight.z<-.01;
}

function enterState(playback,state){
  if(playback.state!==state){playback.state=state;playback.age=0;playback.terminalShown=false}
}

function spokenFrame(dialogue){
  const time=Math.max(0,Number(dialogue.mediaTime)||0),duration=Number(dialogue.mediaDuration)||0;
  if(time<=.025||duration>0&&time>=duration-.015)return {frame:0,opening:0};
  const line=String(dialogue.line||''),index=duration>0?Math.floor(time/duration*line.length):Math.floor(time*12)%Math.max(1,line.length);
  const letter=(line[Math.min(index,line.length-1)]||'').toLowerCase();
  const measured=Number.isFinite(dialogue.mouthOpen);
  const estimate=/[\s.,!?mbp]/.test(letter)?0:(/[aeiouäöüy]/.test(letter)?.25:.12)+.55*Math.abs(Math.sin(time*16));
  const energy=Math.max(0,Math.min(1,measured?dialogue.mouthOpen:estimate));
  const opening=Math.sqrt(Math.max(0,(energy-.02)/.98));
  if(opening<.06)return {frame:0,opening};
  const shape=/[ouöüw]/.test(letter)?1:/[eiäy]/.test(letter)?2:0;
  return {frame:1+(Math.ceil(opening*5)-1)*3+shape,opening};
}

export function neighborFrame(actor,playback,dialogue,dt,running,reducedMotion=false){
  const previous=playback.position||[actor.x,actor.y];
  const dx=actor.x-previous[0],dy=actor.y-previous[1],distance=Math.hypot(dx,dy);
  playback.position=[actor.x,actor.y];
  const active=dialogue?.id===actor.id&&dialogue.active===true;
  const talking=active&&dialogue.speaking===true;
  const listenerWriting=actor.jwdRole==='parent'&&actor.jwdGesture==='notebook-write'&&dialogue?.active&&actor.jwdNotebookSpeaker===dialogue.id;
  const actionOwned=active||!!listenerWriting;
  const advancing=running&&!(actionOwned&&dialogue.paused);
  if(!advancing&&playback.pose&&active===playback.active&&talking===playback.pose.talking&&
     playback.gesture===actor.jwdGesture&&playback.actionOwned===actionOwned&&
     playback.propCueId===dialogue?.cueId&&playback.propCueToken===dialogue?.cueToken&&
     (!talking||playback.cueToken===dialogue.cueToken))return playback.pose;
  if(advancing){playback.distance=(playback.distance||0)+distance;playback.time=(playback.time||0)+dt;playback.age=(playback.age||0)+dt}
  if(distance>.001){
    playback.row=Math.abs(dx)>Math.abs(dy)?dx>0?1:3:dy>0?0:2;
  }
  // jwdMoving is simulation-owned accepted displacement, never desired speed.
  // Speech owns its lips, not the root or distance-driven walk phase.
  const moving=advancing&&(actor.jwdMoving>.001||distance>.001);
  const prop=schwabingenPropFrame(actor,playback.props||(playback.props={}),moving?null:dialogue,reducedMotion,running);
  playback.propCueId=dialogue?.cueId;playback.propCueToken=dialogue?.cueToken;
  const gesture=Object.hasOwn(GESTURES,actor.jwdGesture)?actor.jwdGesture:null;
  const gestureAge=Math.max(0,Number(actor.jwdGestureAge)||0),gestureDuration=Math.max(.1,Number(actor.jwdGestureDuration)||1.4);
  const writing=actor.jwdRole==='parent'&&actor.jwdGesture==='notebook-write'&&(active||listenerWriting);
  const notebook=actor.jwdRole==='parent'&&(active&&actor.jwdGesture==='notebook'||writing)&&!moving;
  if(notebook&&playback.gesture==='notebook-write')playback.carriedNotebook=true;
  else if(!notebook)playback.carriedNotebook=false;
  const gesturing=gesture&&gestureAge<=gestureDuration&&!moving;
  if(active&&!playback.active)enterState(playback,'settle');
  if(!active&&playback.active){enterState(playback,'release');playback.mouthFrame=0;playback.cueToken=null}
  if(talking){
    if(playback.cueToken!==dialogue.cueToken){playback.cueToken=dialogue.cueToken;playback.mouthFrame=0}
    if(advancing){const cue=spokenFrame(dialogue);playback.mouthFrame=cue.frame;playback.mouthOpen=cue.opening}
  }else{
    playback.mouthFrame=0;playback.mouthOpen=0;playback.cueToken=null;
  }
  if(moving)enterState(playback,'walk');
  else if(prop?.held)enterState(playback,'present-prop');
  else if(notebook)enterState(playback,'notebook');
  else if(gesturing)enterState(playback,gesture);
  else if(talking)enterState(playback,'talk');
  else if(active){
    if(playback.state==='walk'||playback.state==='notebook'||Object.hasOwn(GESTURES,playback.state))enterState(playback,'listen');
    if(playback.state==='talk')enterState(playback,'listen');
    if(advancing&&playback.state==='settle'&&playback.age>=ENTRY.settle)enterState(playback,'look');
    else if(advancing&&playback.state==='look'&&playback.age>=ENTRY.look&&playback.terminalShown)enterState(playback,'greet');
    else if(advancing&&playback.state==='greet'&&playback.age>=ENTRY.greet&&playback.terminalShown)enterState(playback,'listen');
  }else if(actor.jwdWorking&&playback.state!=='release')enterState(playback,actor.jwdActivity==='trim'?'inspect':'work');
  else if(playback.state!=='release'||advancing&&playback.age>=ENTRY.release&&playback.terminalShown)enterState(playback,'idle');
  playback.active=active;
  playback.actionOwned=actionOwned;playback.gesture=actor.jwdGesture;
  const state=playback.state;
  let row=4,frame=reducedMotion?0:Math.floor((playback.time||0)*4)%8;
  if(state==='walk'){row=playback.row||0;frame=Math.floor((playback.distance||0)/(DISTANCE_PER_CYCLE[actor.jwdRole]||ADULT_STRIDE)*FRAMES)%FRAMES}
  else if(prop?.held){row=9;frame=prop.frame}
  else if(notebook){
    if(writing){const age=dialogue.mediaDuration>0?dialogue.mediaTime:gestureAge;row=14;frame=reducedMotion?8:4+Math.floor(age*8)%12}
    else{
    const duration=dialogue.mediaDuration>0?dialogue.mediaDuration:gestureDuration;
    const age=Math.max(playback.carriedNotebook?.6:0,dialogue.lineComplete?duration:dialogue.awaitingSpeech?Math.min(.6,gestureAge):Math.max(Math.min(.6,gestureAge),dialogue.mediaDuration>0?dialogue.mediaTime:gestureAge));
    if(age<.6){row=12;frame=Math.min(15,Math.floor(age/.6*15))}
    else if(age>=duration-.5){row=15;frame=Math.min(15,Math.max(0,Math.floor((age-duration+.5)/.5*15)))}
    else if(age>=Math.max(.6,duration*.78)){row=14;frame=Math.min(15,Math.floor((age-Math.max(.6,duration*.78))/Math.max(.1,duration*.22-.5)*15))}
    else{row=13;frame=reducedMotion?0:Math.floor((age-.6)*8)%16}
    if(reducedMotion)frame=row===12?15:row===15?15:row===14?8:0;
    }
  }
  else if(state==='talk'){row=5;frame=playback.mouthFrame||0}
  else if(gesturing){
    row=GESTURES[gesture];
    frame=reducedMotion?Math.floor((CLIP_COUNTS[row]-1)*.5):Math.min(CLIP_COUNTS[row]-1,Math.floor(gestureAge/gestureDuration*(CLIP_COUNTS[row]-1)));
  }
  else if(state==='work'){row=11;frame=reducedMotion?0:Math.floor((playback.time||0)*16)%24}
  else if(state==='inspect'){row=8;frame=reducedMotion?0:Math.floor((playback.time||0)*5)%8}
  else if(state==='listen'){row=6;frame=reducedMotion?0:Math.floor((playback.age||0)*4)%8}
  else if(state==='greet'||state==='release'){row=7;frame=reducedMotion?0:Math.min(15,Math.floor((playback.age||0)/ENTRY[state]*15));if(state==='release')frame=15-frame}
  else if(state==='look'){row=8;frame=reducedMotion?0:Math.min(7,Math.floor((playback.age||0)/ENTRY.look*7))}
  else if(state==='settle'){row=4;frame=0}
  if(ENTRY[state]&&state!=='settle'&&playback.age>=ENTRY[state])playback.terminalShown=true;
  const pose={row,frame,state,moving,talking,cueToken:playback.cueToken,mouthOpen:talking?playback.mouthOpen||0:0,
    visible:true,prop};
  playback.pose=pose;return pose;
}

export function createNeighborSprite(T,actor,host,queueAsset,camera){
  const name=NEIGHBOR_PAINT[actor.jwdRole];if(!name)return null;
  const child=actor.jwdRole==='child',figureHeight=FIGURE_PIXELS;
  const figureWorldHeight=child?CHILD_STREET_HEIGHT:ADULT_STREET_HEIGHT;
  const height=figureWorldHeight*CELL_HEIGHT/figureHeight;
  const version=name==='schwabingen'?'20261209-schwabingen-adult':child?'20261020-neighbor-face-repair':name==='heiko'?'20261209-neighbor-mouth-anchors':'20261209-adult-paint';
  const owner={retired:false,controller:new AbortController()},playback={},fallback=host.children.slice();
  const props=actor.jwdRole==='swabian'?createSchwabingenProps(T,actor,host,camera):null;
  let atlasMaterial,detailMaterial,detailMouth;
  let sprite=null,texture=null,standing=null,lastTime=null,lastPose=null,mouthUniforms=null,lastMirrored=false,settled=false,failed=false,billboard;
  for(const mesh of fallback)mesh.visible=true;
  const cameraRight=T.Vector3?new T.Vector3(1,0,0):null;
  queueAsset(()=>({x:host.position.x,z:host.position.z}),2,({signal}={})=>new Promise(resolve=>{
    const standingVersion=child?'20261021-crown':version;
    loadThreeTexture(T,`./assets/characters/neighbors/${name}-standing.png?v=${standingVersion}`,signal,signal?owner.controller.signal:undefined).then(loaded=>{
      if(owner.retired||signal?.aborted||sprite){loaded.dispose();resolve(false);return}
      loaded.colorSpace=T.SRGBColorSpace;loaded.generateMipmaps=false;loaded.minFilter=loaded.magFilter=T.LinearFilter;loaded.premultiplyAlpha=true;
      standing=new T.Mesh(new T.PlaneGeometry(height*CELL_WIDTH/CELL_HEIGHT,height),new T.MeshBasicMaterial({map:loaded,transparent:true,alphaTest:.08,depthWrite:true,premultipliedAlpha:true,side:T.DoubleSide}));
      installSpriteDepth(T,standing,[0,-height*(PIVOT/CELL_HEIGHT-.5),0]);
      standing.name=`${name} standing paint`;standing.userData.neighborPaint=true;host.add(standing);resolve(true);
    },error=>{console.warn('Neighbor standing paint unavailable',error);resolve(false)});
  }),owner);
  queueAsset(()=>({x:host.position.x,z:host.position.z}),2,({signal}={})=>new Promise(resolve=>{
    loadThreeTexture(T,`./assets/characters/neighbors/${name}${globalThis.GermanyAssetQueue?.compact||innerWidth<=600&&devicePixelRatio<2?'-mobile':''}.webp?v=${version}`,signal,signal?owner.controller.signal:undefined).then(loaded=>{
      if(owner.retired||signal?.aborted){settled=true;loaded.dispose();resolve(false);return}
      texture=loaded;texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;
      texture.minFilter=texture.magFilter=T.LinearFilter;texture.premultiplyAlpha=true;
      const geometry=new T.PlaneGeometry(height*CELL_WIDTH/CELL_HEIGHT,height);
      const material=new T.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.08,
        depthWrite:true,premultipliedAlpha:true,side:T.DoubleSide});
      atlasMaterial=material;
      const profile=MOUTHS[actor.jwdRole];
      mouthUniforms={neighborMouth:{value:0},neighborCell:{value:new T.Vector2()},neighborLip:{value:new T.Vector4(...profile)},neighborRows:{value:actor.jwdRole==='parent'?20:ROWS}};
      material.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,mouthUniforms);
        shader.fragmentShader=`uniform float neighborMouth;\nuniform float neighborRows;\nuniform vec2 neighborCell;\nuniform vec4 neighborLip;\n${shader.fragmentShader}`;
        const map=T.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )','texture2D( map, neighborUv )');
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
          vec2 neighborUv=vMapUv;
          float neighborCavity=0.0;
          if(neighborMouth>0.0){
            vec2 p=vec2((vMapUv.x*(neighborRows==1.0?1.0:16.0)-neighborCell.x)*128.0,(1.0-(vMapUv.y*neighborRows-neighborCell.y))*192.0);
            float f=clamp((p.x-neighborLip.x)/(neighborLip.y-neighborLip.x),0.0,1.0);
            float joined=pow(sin(f*3.14159265),2.0);
            float guard=exp(-pow((p.y-neighborLip.z)/4.0,4.0));
            float aperture=neighborLip.w*neighborMouth*joined;
            float upper=neighborLip.z-aperture*.25,lower=neighborLip.z+aperture*.75;
            neighborCavity=smoothstep(upper,upper+.35,p.y)*(1.0-smoothstep(lower-.35,lower,p.y))*step(.18,aperture);
            float sy=p.y<upper?p.y+(neighborLip.z-upper)*guard:p.y>lower?p.y-(lower-neighborLip.z)*guard:neighborLip.z;
            if(p.x>=neighborLip.x&&p.x<=neighborLip.y&&abs(p.y-neighborLip.z)<8.0)neighborUv.y+=(p.y-sy)/(192.0*neighborRows);
          }
          ${map}
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.025,.008,.006),neighborCavity);`);
      };
      material.customProgramCacheKey=()=> 'neighbor-pose-lips-v3';
      sprite=new T.Mesh(geometry,material);installSpriteDepth(T,sprite,[0,-height*(PIVOT/CELL_HEIGHT-.5),0]);sprite.name=`${name} painted neighbor`;
      sprite.userData.neighborMouth=mouthUniforms.neighborMouth;
      sprite.userData.neighborPaint=true;sprite.visible=false;host.add(sprite);settled=true;resolve(true);
    },error=>{settled=true;failed=true;console.warn('Neighbor animation unavailable; keeping standing paint',error);resolve(false)});
  }),owner);
  function align(mesh){
    mesh.quaternion.copy(host.quaternion).invert().multiply(billboard);
    mesh.position.set(0,height*(PIVOT/CELL_HEIGHT-.5),0).applyQuaternion(mesh.quaternion);
  }
  return {
    sync(now,hud,dialogue,reducedMotion,detail=null,shape=null,conversing=false){
      const dt=lastTime==null?0:Math.min(.1,Math.max(0,now-lastTime));lastTime=now;
      const running=!!hud?.started&&!hud.paused&&!document.hidden&&(!hud.busy||dialogue?.id===actor.id);
      const pose=neighborFrame(actor,playback,dialogue,dt,running,reducedMotion);lastPose=pose;
      if(sprite||standing||props){
        billboard??=new T.Quaternion();
        billboard.copy(citySpriteFacing(camera,host.position,child,conversing));
      }
      props?.sync(pose.prop,!!sprite,reducedMotion,billboard,!!standing);
      for(const mesh of fallback)mesh.visible=!sprite&&!standing&&pose.visible;
      if(standing){standing.visible=!sprite;align(standing)}
      if(!sprite)return;
      sprite.visible=pose.visible;
      if(!pose.visible)return;
      for(const mesh of fallback)mesh.visible=false;
      // Only frontal listening and talking cells share the standing registration.
      const close=detail&&pose.row>=4&&pose.row<=6;
      if(close&&!detailMaterial){
        // Keep the separate atlas pose shader for chores, profile and notebook.
        detailMaterial=atlasMaterial.clone();
        detailMouth=attachStreetCharacterMouth(T,detailMaterial);
        sprite.material=detailMaterial;
        installSpriteDepth(T,sprite,[0,-height*(PIVOT/CELL_HEIGHT-.5),0]);
      }
      sprite.material=close?detailMaterial:atlasMaterial;
      if(detailMaterial){
        detailMaterial.map=close?detail:null;
        detailMouth.sync({texture:detailMaterial.map,registration:close?closeupMouth(name):null,
          speaking:!!(close&&pose.talking&&shape&&!dialogue.paused),opening:shape});
      }
      const rows=close?1:actor.jwdRole==='parent'?20:ROWS;
      mouthUniforms.neighborRows.value=rows;
      const sourceFrame=pose.row===5?0:pose.frame;
      const slot=(pose.row>=12?NOTEBOOK_OFFSETS[pose.row-12]:CLIP_OFFSETS[pose.row])+sourceFrame,column=slot%COLUMNS,atlasRow=Math.floor(slot/COLUMNS);
      const uv=sprite.geometry.attributes.uv,u0=column/COLUMNS,v0=1-(atlasRow+1)/rows;
      cameraRight.set(1,0,0).applyQuaternion(billboard);
      lastMirrored=neighborWorkMirrored(actor,pose.row,cameraRight);
      const left=lastMirrored?u0+1/COLUMNS:u0,right=lastMirrored?u0:u0+1/COLUMNS;
      if(close){
        uv.setXY(0,0,1);uv.setXY(1,1,1);uv.setXY(2,0,0);uv.setXY(3,1,0);
        mouthUniforms.neighborCell.value.set(0,0);
      }else{
        uv.setXY(0,left,v0+1/rows);uv.setXY(1,right,v0+1/rows);
        uv.setXY(2,left,v0);uv.setXY(3,right,v0);
        mouthUniforms.neighborCell.value.set(column,rows-atlasRow-1);
      }
      uv.needsUpdate=true;
      const lip=neighborMouthProfile(actor,pose);
      if(lip)mouthUniforms.neighborLip.value.set(...(close?MOUTHS[actor.jwdRole]:lip));
      mouthUniforms.neighborMouth.value=lip?pose.mouthOpen:0;
      align(sprite);
    },
    restore(){for(const mesh of fallback)mesh.visible=!sprite&&!standing},
    inspect(){return {loaded:!!sprite,settled,failed,standing:!!standing?.visible,fallback:fallback.some(mesh=>mesh.visible),visible:!!sprite?.visible||!!standing?.visible||fallback.some(mesh=>mesh.visible),row:lastPose?.row??0,frame:lastPose?.frame??0,
      state:lastPose?.state,cueToken:lastPose?.cueToken,mouthOpen:lastPose?.mouthOpen||0,distance:playback.distance||0,props:props?.inspect()||null,
      frames:lastPose?.row>=12?16:CLIP_COUNTS[lastPose?.row??4],mouthProfile:lastPose?neighborMouthProfile(actor,lastPose):null,height:figureWorldHeight,mirrored:lastMirrored}},
    dispose(){props?.dispose();owner.retired=true;owner.controller.abort();texture?.dispose();detailMouth?.dispose();detailMaterial?.dispose();atlasMaterial?.dispose();sprite?.geometry.dispose();if(sprite)host.remove(sprite);standing?.material.map.dispose();standing?.material.dispose();standing?.geometry.dispose();if(standing)host.remove(standing);sprite=null;texture=null;standing=null}
  };
}
