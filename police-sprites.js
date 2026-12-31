import {attachStreetCharacterMouth} from './street-character-mouth.js?v=20261220-fitted';
import {closeupMouth} from './closeup-mouths.js?v=20261220-fitted';
import {loadThreeTexture} from './asset-loaders.js?v=20261219-compact';
import {ADULT_STREET_HEIGHT} from './street-stature.js';
import {citySpriteFacing} from './billboard-ground.js?v=20261220-facing';
import {installSpriteDepth} from './sprite-depth.js?v=20261231-stable-paint';

export const POLICE_TIERS=Object.freeze(['patrol','protective','riot','heavy']);
// The third column of each action row holds the full point or receipt.
// Lift once, then keep the elbow planted for smaller beats during speech.
function gestureLift(age){
  if(age<1)return .5-.5*Math.cos(Math.PI*age);
  return .94+.06*Math.cos((age-1)*Math.PI*2/2.6);
}
export const POLICE_SPRITE_LAYOUT=Object.freeze({columns:8,rows:7,cellWidth:160,cellHeight:192,pivot:472/614.4,figureWorldHeight:ADULT_STREET_HEIGHT,cycleDistance:28*ADULT_STREET_HEIGHT});
export function policeTier(stars){return stars>=5?'heavy':stars>=4?'riot':stars>=3?'protective':'patrol'}

// Distance is collision-resolved game travel since the previous update, not speed.
export function policeSpriteFrame(state,{distance=0,dt=0,talking=false,gesture=null,facing=0,cameraYaw=0,reducedMotion=false}={}){
  const moving=Number.isFinite(distance)&&distance>.001;
  if(moving)state.distance=(state.distance||0)+distance;
  const step=Math.min(.1,Math.max(0,Number.isFinite(dt)?dt:0));
  state.age=(state.age||0)+step;
  const requested=!moving&&(talking||gesture)?(gesture==='ticket'||gesture==='fine'?'ticket':'warning'):null;
  if(requested){
    state.actionAge=requested===state.action?state.actionAge+step:0;
    state.action=requested;
    state.lift=reducedMotion?1:gestureLift(state.actionAge);
  }else if(state.action){
    // Reverse the lift from the current angle, including mid-accent stops.
    state.actionAge=Math.acos(1-2*state.lift)/Math.PI-step;
    if(moving||reducedMotion||state.actionAge<=0)state.action=null;
    else state.lift=gestureLift(state.actionAge);
  }
  const angle=Math.atan2(Math.sin(facing-cameraYaw),Math.cos(facing-cameraYaw));
  const direction=Math.abs(angle)<Math.PI/4?0:Math.abs(angle)>Math.PI*.75?2:angle>0?1:3;
  let row=moving?direction:4,frame=moving?Math.floor((state.distance||0)/POLICE_SPRITE_LAYOUT.cycleDistance*8)%8:direction;
  if(!moving&&state.action){
    row=state.action==='ticket'?6:5;
    return state.pose={row,frame:2,moving,direction,lift:state.lift};
  }
  return state.pose={row,frame,moving,direction};
}

// Contours in the 640 x 768 patrol cells. Only the forearm turns. The neutral
// shirt fills the space behind it, so the finger never leaves a second hand.
const patrolArms={
  warning:{
    patch:[220,154,291,272],elbow:[249,271],angle:2.94,
    male:[[235,265],[238,251],[250,236],[258,216],[257,198],[263,189],[270,186],[272,161],[276,160],[279,166],[279,186],[286,184],[289,190],[288,204],[283,214],[276,219],[271,235],[270,265],[265,275],[253,286],[248,288],[243,287],[238,282]],
    female:[[232,265],[235,253],[248,236],[259,215],[257,195],[262,187],[268,183],[269,159],[274,158],[277,164],[277,182],[284,181],[288,185],[288,201],[283,212],[275,217],[270,237],[267,265],[262,276],[250,287],[246,288],[241,287],[236,282]]
  },
  ticket:{
    patch:[328,266,377,320],elbow:[377,258],angle:-.48,
    male:[[362,260],[366,253],[382,251],[390,256],[391,269],[386,278],[381,285],[382,296],[379,301],[381,311],[351,317],[342,287],[352,285],[355,277],[360,274]],
    female:[[358,258],[362,250],[380,249],[386,255],[384,268],[376,275],[376,286],[372,291],[373,302],[342,307],[334,273],[347,272],[352,263]]
  }
};

function createOfficerMesh(T,height,variant,map){
  const width=height*160/192;
  const geometry=new T.PlaneGeometry(width,height);
  const index=[...geometry.index.array],points=[[0,0],[640,0],[0,768],[640,768]];
  const corners=[0,1,3,2],body=corners.map(i=>new T.Vector2(...points[i]));
  const gestures={};
  for(const [name,arm] of Object.entries(patrolArms)){
    const [l,t,r,b]=arm.patch,patch=[[l,t],[r,t],[r,b],[l,b]],outline=arm[variant];
    // Leave the original elbow below the cuff out of the stationary torso.
    const opening=name==='warning'?[...patch.slice(0,3),[267,b],[267,291],[l,291]]:patch;
    const start=index.length,offset=points.length,fill=offset+opening.length;
    const vectors=path=>path.map(([x,y])=>new T.Vector2(x,y));
    // Keep the four corners, sole pivot and depth material of the same plane.
    for(const face of T.ShapeUtils.triangulateShape(body,[vectors(opening)]))
      for(const i of face.reverse())index.push(i<4?corners[i]:offset+i-4);
    // The opening and the fill share positions, but sample different cells.
    index.push(fill,fill+2,fill+1,fill,fill+3,fill+2);
    for(const face of T.ShapeUtils.triangulateShape(vectors(outline),[]))
      for(const i of face.reverse())index.push(fill+4+i);
    points.push(...opening,...patch,...outline);
    gestures[name]={start,count:index.length-start,offset,fill,end:points.length,arm};
  }
  const position=new T.BufferAttribute(new Float32Array(points.length*3),3);
  const uv=new T.BufferAttribute(new Float32Array(points.length*2),2);
  const place=(i,x,y)=>position.setXYZ(i,width*(x/640-.5),height*(.5-y/768),0);
  points.forEach(([x,y],i)=>place(i,x,y));
  geometry.setIndex(index);
  geometry.setAttribute('position',position);
  geometry.setAttribute('uv',uv);
  geometry.deleteAttribute('normal');
  geometry.setDrawRange(0,6);
  const material=new T.MeshBasicMaterial({map,transparent:true,alphaTest:.08,depthWrite:true,premultipliedAlpha:true,side:T.DoubleSide});
  const mesh=new T.Mesh(geometry,material);
  const mouth=attachStreetCharacterMouth(T,material);
  installSpriteDepth(T,mesh,[0,-height*(POLICE_SPRITE_LAYOUT.pivot-.5),0]);
  // Give the foreground paint its own depth, 1 cm ahead of the shirt.
  // Moving the flat vertices alone would still write the same foot-plane depth.
  for(const {fill,end} of Object.values(gestures)){
    for(let i=fill+4;i<end;i++)geometry.attributes.spriteDepthFoot.setZ(i,.01);
  }
  function poseArm(name,lift,u,v,w,h,detail){
    if(!name){geometry.setDrawRange(0,6);return}
    const {start,count,offset,fill,end,arm}=gestures[name];
    const [cx,cy]=arm.elbow,angle=arm.angle*(1-lift),c=Math.cos(angle),s=Math.sin(angle);
    for(let i=offset;i<end;i++){
      const [x,y]=points[i],shirt=i>=fill&&i<fill+4;
      const left=shirt?0:u,bottom=shirt&&detail ? .5 : v;
      uv.setXY(i,left+w*x/640,bottom+h*(1-y/768));
      if(i>=fill+4)place(i,cx+c*(x-cx)-s*(y-cy),cy+s*(x-cx)+c*(y-cy));
    }
    position.needsUpdate=true;
    geometry.setDrawRange(start,count);
  }
  return {mesh,mouth,poseArm};
}

export function createPoliceSprites(T,{queueAsset,camera,mobile=false}={}){
  const actors=new Map(),resources=new Map();let retired=false;
  const height=POLICE_SPRITE_LAYOUT.figureWorldHeight*614.4/400;
  function release(resource){
    if(--resource.refs>0)return;
    resource.owner.retired=true;resource.owner.controller.abort();resource.texture?.dispose();
    if(resources.get(resource.key)===resource)resources.delete(resource.key);
  }
  function acquire(name,host,closeup=false){
    const key=closeup?'close-'+name:name;
    let resource=resources.get(key);if(resource){resource.refs++;return resource}
    resource={key,refs:1,texture:null,settled:false,failed:false,owner:{retired:false,foreground:closeup,controller:new AbortController()}};
    resources.set(key,resource);
    const load=async({signal}={})=>{
      try{
        const path=closeup?`./assets/characters/closeups/${name}.webp?v=20261217-detail`:
          `./assets/characters/police/${key}${mobile?'-mobile':''}.webp?v=20261023-police-adults`;
        const texture=await loadThreeTexture(T,path,signal,resource.owner.controller.signal);
        if(resource.owner.retired||retired||signal?.aborted){texture.dispose();return false}
        if(closeup&&(texture.image.width!==1280||texture.image.height!==1536)){
          texture.dispose();throw Error('Unexpected patrol action texture size');
        }
        texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=texture.magFilter=T.LinearFilter;texture.premultiplyAlpha=true;
        resource.texture=texture;return true;
      }catch(error){if(!resource.owner.retired){resource.failed=true;console.warn(closeup?'Patrol close-up unavailable; retaining action atlas':'Police paint unavailable; retaining 3D officer',error)}return false}
      finally{resource.settled=true}
    };
    // The game supplies its shared two-job, distance/visibility admission queue.
    const position=(x=0,z=0)=>{
      let nearest=host,best=Infinity;
      for(const state of actors.values())if(state.resource===resource||state.pending?.resource===resource||state.detail===resource){
        const distance=Math.hypot(state.host.position.x-x,state.host.position.z-z);
        if(distance<best){best=distance;nearest=state.host}
      }
      return {x:nearest.position.x,z:nearest.position.z};
    };
    if(queueAsset)queueAsset(position,2,load,resource.owner);
    else {resource.failed=true;resource.settled=true} // Never bypass admission.
    return resource;
  }
  function attach(actor,host,{tier='patrol',variant='male'}={}){
    detach(actor);if(retired)return null;
    tier=POLICE_TIERS.includes(tier)?tier:'patrol';variant=variant==='female'?'female':'male';
    const state={actor,host,tier,variant,resource:acquire(`${tier}-${variant}`,host),fallback:host.children.map(mesh=>({mesh,visible:mesh.visible})),mesh:null,distance:0,age:0,pose:null};
    actors.set(actor,state);return state;
  }
  function detach(actor){
    const state=actors.get(actor);if(!state)return;
    if(state.detail)release(state.detail);
    if(state.pending)release(state.pending.resource);
    for(const {mesh,visible} of state.fallback)mesh.visible=visible;
    if(state.mesh){state.mouth?.dispose();state.host.remove(state.mesh);state.mesh.geometry.dispose();state.mesh.material.dispose()}
    release(state.resource);actors.delete(actor);
  }
  function update(actor,options={}){
    let state=actors.get(actor);if(!state||retired)return false;
    if(options.tier&&options.tier!==state.tier&&POLICE_TIERS.includes(options.tier)){
      // A tier swap retains the old paint until its replacement has decoded.
      if(state.pending?.tier!==options.tier){if(state.pending)release(state.pending.resource);state.pending={tier:options.tier,resource:acquire(`${options.tier}-${state.variant}`,state.host)}}
    }else if(options.tier&&state.pending){release(state.pending.resource);state.pending=null}
    if(state.pending?.resource.texture){release(state.resource);state.resource=state.pending.resource;state.tier=state.pending.tier;state.pending=null;if(state.mesh){state.mesh.material.map=state.resource.texture;state.mesh.material.needsUpdate=true}}
    const view=options.camera||camera;
    const cameraYaw=view?Math.atan2(view.position.x-state.host.position.x,view.position.z-state.host.position.z):0;
    const pose=policeSpriteFrame(state,{...options,cameraYaw});
    if(options.closeup&&options.talking&&state.tier==='patrol'&&!state.pending){
      state.detail??=acquire(state.resource.key,state.host,true);
    }else if(state.detail){release(state.detail);state.detail=null}
    if(!state.mesh&&state.resource.texture){
      Object.assign(state,createOfficerMesh(T,height,state.variant,state.resource.texture));
      state.mesh.name=`${state.tier}-${state.variant} painted police`;state.mesh.userData.policePaint=true;state.host.add(state.mesh);
    }
    if(!state.mesh)return false;
    for(const {mesh} of state.fallback)mesh.visible=false;
    // Keep the existing depth material, pose clock, world dimensions and root.
    const detail=pose.row>=5&&state.detail?.texture;
    const key=pose.row>=5?pose.row-3:null;
    const col=detail?key:pose.frame;
    const w=detail ? .5 : 1/8,h=detail ? .5 : 1/7;
    const uv=state.mesh.geometry.attributes.uv,u=(detail?col%2:col)*w,v=1-((detail?col>>1:pose.row)+1)*h;
    state.mesh.material.map=detail||state.resource.texture;
    state.mesh.userData.closeup=detail?state.resource.key:null;
    const opening=options.closeup&&options.talking?options.shape:null;
    let registration=key!=null?closeupMouth(state.resource.key,key):null;
    if(registration&&!detail){
      // Both atlases use these four action keys, at different cell sizes.
      const r=registration.rect,scale=state.resource.texture.image.width/8/640;
      registration={rect:[u+(2*r[0]-key%2)*w,v+(2*r[1]-1+(key>>1))*h,2*r[2]*w,2*r[3]*h],
        axes:registration.axes.map(n=>n*scale),profile:registration.profile};
    }
    state.mouth.sync({texture:state.mesh.material.map,registration,speaking:opening!=null,opening});
    state.poseArm(state.tier==='patrol'&&!options.reducedMotion&&state.action,pose.lift,u,v,w,h,!!detail);
    uv.setXY(0,u,v+h);uv.setXY(1,u+w,v+h);uv.setXY(2,u,v);uv.setXY(3,u+w,v);uv.needsUpdate=true;
    if(view){
      state.mesh.quaternion.copy(state.host.quaternion).invert().multiply(citySpriteFacing(view,state.host.position,false,options.closeup));
      state.mesh.position.set(0,height*(POLICE_SPRITE_LAYOUT.pivot-.5),0).applyQuaternion(state.mesh.quaternion);
    }
    return true;
  }
  return {attach,update,detach,
    inspect(){return {mobile,retired,resources:[...resources.values()].map(r=>({key:r.key,refs:r.refs,loaded:!!r.texture,settled:r.settled,failed:r.failed})),actors:[...actors.values()].map(s=>({tier:s.tier,variant:s.variant,loaded:!!s.mesh,pose:s.pose,distance:s.distance,pending:s.pending?.tier||null}))}},
    dispose(){for(const actor of actors.keys())detach(actor);retired=true}
  };
}
