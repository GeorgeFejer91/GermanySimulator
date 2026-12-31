import {attachStreetCharacterMouth} from './street-character-mouth.js?v=20261220-fitted';
import {closeupMouth} from './closeup-mouths.js?v=20261220-fitted';
import {loadThreeTexture} from './asset-loaders.js?v=20261219-compact';
import {ADULT_STREET_HEIGHT} from './street-stature.js';
import {citySpriteFacing} from './billboard-ground.js?v=20261220-facing';
import {installSpriteDepth} from './sprite-depth.js?v=20261218-character-color-v2';

export const POLICE_TIERS=Object.freeze(['patrol','protective','riot','heavy']);
// Same source keys and holds as adult_rows in tools/build-police-sprites.py.
const gestureKeys=[[0,1,2,2,2,1,0,0],[0,1,3,3,3,1,0,0]];
export const POLICE_SPRITE_LAYOUT=Object.freeze({columns:8,rows:7,cellWidth:160,cellHeight:192,pivot:472/614.4,figureWorldHeight:ADULT_STREET_HEIGHT,cycleDistance:28*ADULT_STREET_HEIGHT});
export function policeTier(stars){return stars>=5?'heavy':stars>=4?'riot':stars>=3?'protective':'patrol'}

// Distance is collision-resolved game travel since the previous update, not speed.
export function policeSpriteFrame(state,{distance=0,dt=0,talking=false,gesture=null,facing=0,cameraYaw=0,reducedMotion=false}={}){
  const moving=Number.isFinite(distance)&&distance>.001;
  if(moving)state.distance=(state.distance||0)+distance;
  state.age=(state.age||0)+Math.min(.1,Math.max(0,Number.isFinite(dt)?dt:0));
  const requested=!moving&&(talking||gesture)?(gesture==='ticket'||gesture==='fine'?'ticket':'warning'):null;
  if(requested&&requested!==state.action){state.action=requested;state.actionAge=0}
  else if(state.action)state.actionAge=(state.actionAge||0)+Math.min(.1,Math.max(0,dt||0));
  if(!requested&&state.action&&(moving||Math.floor(state.actionAge*8)%8>=6||reducedMotion))state.action=null;
  const angle=Math.atan2(Math.sin(facing-cameraYaw),Math.cos(facing-cameraYaw));
  const direction=Math.abs(angle)<Math.PI/4?0:Math.abs(angle)>Math.PI*.75?2:angle>0?1:3;
  let row=moving?direction:4,frame=moving?Math.floor((state.distance||0)/POLICE_SPRITE_LAYOUT.cycleDistance*8)%8:direction;
  if(!moving&&state.action){
    row=state.action==='ticket'?6:5;
    frame=reducedMotion?2:Math.floor(state.actionAge*8)%8;
  }
  return state.pose={row,frame,moving,direction};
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
      state.mesh=new T.Mesh(new T.PlaneGeometry(height*160/192,height),new T.MeshBasicMaterial({map:state.resource.texture,transparent:true,alphaTest:.08,depthWrite:true,premultipliedAlpha:true,side:T.DoubleSide}));
      state.mouth=attachStreetCharacterMouth(T,state.mesh.material);
      installSpriteDepth(T,state.mesh,[0,-height*(POLICE_SPRITE_LAYOUT.pivot-.5),0]);
      state.mesh.name=`${state.tier}-${state.variant} painted police`;state.mesh.userData.policePaint=true;state.host.add(state.mesh);
    }
    if(!state.mesh)return false;
    for(const {mesh} of state.fallback)mesh.visible=false;
    // Keep the existing depth material, pose clock, world dimensions and root.
    const detail=pose.row>=5&&state.detail?.texture;
    const col=detail?gestureKeys[pose.row-5][pose.frame]:pose.frame;
    const w=detail ? .5 : 1/8,h=detail ? .5 : 1/7;
    const uv=state.mesh.geometry.attributes.uv,u=(detail?col%2:col)*w,v=1-((detail?col>>1:pose.row)+1)*h;
    state.mesh.material.map=detail||state.resource.texture;
    state.mesh.userData.closeup=detail?state.resource.key:null;
    const opening=options.closeup&&options.talking?options.shape:null;
    const key=pose.row>=5?gestureKeys[pose.row-5][pose.frame]:null;
    let registration=key!=null?closeupMouth(state.resource.key,key):null;
    if(registration&&!detail){
      // Both atlases use these four action keys, at different cell sizes.
      const r=registration.rect,scale=state.resource.texture.image.width/8/640;
      registration={rect:[u+(2*r[0]-key%2)*w,v+(2*r[1]-1+(key>>1))*h,2*r[2]*w,2*r[3]*h],
        axes:registration.axes.map(n=>n*scale),profile:registration.profile};
    }
    state.mouth.sync({texture:state.mesh.material.map,registration,speaking:opening!=null,opening});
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
