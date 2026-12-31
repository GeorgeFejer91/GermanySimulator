// Native-image Gaussian patches transport the whole painting on the paired paths.
import {officeMouthPaintGlsl as mouthPaintGlsl,nativeMouthRect,nativeMouthAngle,nativeMouthProfile,mouthProfileValues} from './buergeramt-mouth-paint.js?v=20261231-office-lips';
const smooth=value=>{const t=Math.max(0,Math.min(1,value));return t*t*(3-2*t)};
// A bounded spatial delay gives liquid motion, using only the existing phase.
// Its slope stays positive and returns to one at both authored endpoints.
export function gaussianFlowPhase(phase,midpoint,envelope=Math.sin(Math.PI*phase)**2){
  return phase+.085*Math.sin(midpoint[1]*9+midpoint[0]*6)*envelope;
}
export const gaussianFlowGlsl={
  phase:(phase,midpoint,envelope)=>`(${phase}+.085*sin((${midpoint}).y*9.+(${midpoint}).x*6.)*(${envelope}))`,
};
export function anchorBlend(manifest,sample){
  const pair=manifest.segments[sample.segment],u=Math.max(0,Math.min(1,sample.u));
  return{state:u<=.5?pair.from:pair.to,opacity:1,mix:smooth(u),effect:sample.arc===null?0:Math.sin(Math.PI*u)**2};
}
// In the same height-normalized coordinates as the paired patches, describe
// the lip centre and the half-vector between the actual painted corners.
export function lipFrame(state,[width,height]){
  const [x,y,w,h]=state.mouth_xywh,{corners:[left,right],crease}=state.mouth_profile;
  const cos=Math.cos(state.mouth_angle),sin=Math.sin(state.mouth_angle);
  const cx=(left+right)*w/2,cy=crease[2]*h;
  const dx=(right-left)*w/2,dy=(crease[4]-crease[0])*h/2;
  return [(x+cx*cos-cy*sin-width/2)/height,1-(y+cx*sin+cy*cos)/height,
    (dx*cos-dy*sin)/height,-(dx*sin+dy*cos)/height];
}
export async function createPaintedAnchor({THREE,owner,manifest,manifestUrl,signal,queueLoad,paired}){
  const spec=manifest.anchors;
  if(!spec)return null;
  signal?.throwIfAborted?.();
  const states=manifest.states.map(state=>state.id),frames=spec.frames;
  const mouthRects=new Map(states.map(id=>[id,nativeMouthRect(manifest,id)]));
  const mouthAngles=new Map(states.map(id=>[id,nativeMouthAngle(manifest,id)]));
  const mouthProfiles=new Map(states.map(id=>[id,mouthProfileValues(nativeMouthProfile(manifest,id))]));
  if(spec.maximum_resident!==3||!(spec.fade_seconds>0&&spec.fade_seconds<=.15)||!frames||Object.keys(frames).length!==states.length)throw new Error('Invalid painted anchor manifest');
  for(const id of states){const frame=frames[id];if(!frame||!/^[\w.-]+\.webp$/.test(frame.file)||!(frame.bytes>0&&frame.bytes<=8_000_000)||frame.width!==manifest.canvas_xy[0]||frame.height!==manifest.canvas_xy[1])throw new Error('Invalid painted anchor frame')}
  if(!owner.attachPaint||!owner.retirePaint)throw new Error('Painted anchor owner unavailable');
  const lipFrames=new Map(manifest.states.map(state=>[state.id,lipFrame(state,manifest.canvas_xy)]));
  for(const pair of manifest.segments){
    if(pair.paint_warp_gain!==undefined&&(!Number.isFinite(pair.paint_warp_gain)||pair.paint_warp_gain<0||pair.paint_warp_gain>1))throw new Error('Invalid painted warp gain');
  }
  const cache=new Map(),failures=new Map(),controller=new AbortController();let disposed=false,wanted=[],pending=null,preparing=null,selected=null,opacity=0;
  const geometry=new THREE.PlaneGeometry(manifest.canvas_xy[0]/manifest.canvas_xy[1],1);
  geometry.setAttribute('anchorSlot',new THREE.Float32BufferAttribute(new Float32Array(4),1));
  let patches=null;
  if(paired){
    if(!Number.isInteger(paired.count)||paired.count<1||paired.count>20000||!paired.textures?.length||!(paired.stride>0)||!Number.isInteger(paired.rows))throw new Error('Invalid native Gaussian patches');
    const quad=new THREE.PlaneGeometry(2,2);
    patches=new THREE.InstancedBufferGeometry();patches.index=quad.index;
    for(const [key,attribute] of Object.entries(quad.attributes))patches.setAttribute(key,attribute);
    patches.setAttribute('anchorSlot',new THREE.InstancedBufferAttribute(Float32Array.from({length:paired.count},(_,i)=>i),1));
    patches.instanceCount=paired.count;
  }
  // Every support is coplanar. One double-sided pass preserves its paint and
  // avoids compiling/drawing separate front and back variants of each actor.
  const material=new THREE.MeshBasicMaterial({transparent:true,alphaTest:.0001,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true});
  const breath={value:0},mouth={value:0},lipShape={value:new THREE.Vector4()},mouthA={value:new THREE.Vector4()},mouthB={value:new THREE.Vector4()},mapB={value:null},mix={value:0},phase={value:0},segment={value:0},mode={value:0},effect={value:0};material.userData.breath=breath;
  const speaking={value:0};
  const mouthAngleA={value:0},mouthAngleB={value:0};
  const frameA={value:new THREE.Vector4()},frameB={value:new THREE.Vector4()};
  const profileUniforms=()=>({curves:{value:new THREE.Matrix4()},lower:{value:new THREE.Vector4()},ends:{value:new THREE.Vector4()},tail:{value:new THREE.Vector3()},style:{value:new THREE.Vector3()}});
  const profileA=profileUniforms(),profileB=profileUniforms();
  const number=value=>Number(value).toPrecision(9),aspect=number(manifest.canvas_xy[1]/manifest.canvas_xy[0]);
  const ownedPaths=(paired?.trajectories??[]).map(item=>`
    if(int(anchorSegment)==${item.segment}&&slot>=${item.start_slot}&&slot<${item.end_slot}){
      vec2 pivotA=vec2(${item.pivot_start.map(number)}),pivotB=vec2(${item.pivot_end.map(number)});
      u=gaussianFlowPhase(anchorPhase,.5*(pivotA+pivotB),anchorEffect/.75);
      float angle=${number(item.angle_radians)},theta=u*angle;
      vec2 localB=endpoints.zw-pivotB;
      vec2 unturnedB=vec2(cos(angle)*localB.x+sin(angle)*localB.y,-sin(angle)*localB.x+cos(angle)*localB.y);
      vec2 local=mix(endpoints.xy-pivotA,unturnedB,u);
      p=mix(pivotA,pivotB,u)+anchorRotate(local,theta);
      turn=theta;endTurn=angle;
    }
  `).join('\n');
  // Three's default key sees the closure's source, not its embedded constants.
  // A shared owner must not reuse the clerk's aspect/record rows for a regular.
  const programKey=JSON.stringify(['native-gaussian-paint-v7-lip-frame',manifest.canvas_xy,paired?.rows,paired?.stride,ownedPaths]);
  material.customProgramCacheKey=()=>programKey;
  material.onBeforeCompile=shader=>{
    shader.uniforms.anchorSpeaking=speaking;
    shader.uniforms.lipFrameA=frameA;shader.uniforms.lipFrameB=frameB;
    for(const [suffix,profile] of [['A',profileA],['B',profileB]])for(const [name,uniform] of Object.entries(profile))shader.uniforms['anchorLip'+name[0].toUpperCase()+name.slice(1)+suffix]=uniform;
    shader.uniforms.anchorLipAngleA=mouthAngleA;shader.uniforms.anchorLipAngleB=mouthAngleB;
    shader.uniforms.anchorBreath=breath;shader.uniforms.anchorMouth=mouth;shader.uniforms.anchorLipShape=lipShape;shader.uniforms.anchorMouthA=mouthA;shader.uniforms.anchorMouthB=mouthB;shader.uniforms.anchorMapB=mapB;shader.uniforms.anchorMix=mix;shader.uniforms.anchorPhase=phase;
    shader.uniforms.anchorSegment=segment;shader.uniforms.anchorMode=mode;shader.uniforms.anchorEffect=effect;
    shader.uniforms.anchorXY={value:paired?.textures[0]??null};shader.uniforms.anchorStart={value:paired?.textures[1]??null};shader.uniforms.anchorEnd={value:paired?.textures[2]??null};
    shader.vertexShader=`attribute float anchorSlot;uniform sampler2D anchorXY;uniform sampler2D anchorStart;uniform sampler2D anchorEnd;uniform float anchorSegment;uniform float anchorMode;uniform float anchorPhase;uniform float anchorMix;uniform float anchorEffect;varying vec2 anchorUvA;varying vec2 anchorUvB;varying vec2 anchorKernel;varying vec2 anchorPresent;varying float anchorPaintMix;
      float gaussianFlowPhase(float phase,vec2 midpoint,float envelope){return ${gaussianFlowGlsl.phase('phase','midpoint','envelope')};}
      varying vec2 anchorPoint;
      vec2 anchorRotate(vec2 p,float a){return vec2(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y);}
      `+shader.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=vec3(position);
      vec2 q=position.xy+vec2(0.,.5);
      anchorPoint=q;
      anchorUvA=vec2(q.x*${aspect}+.5,q.y);anchorUvB=anchorUvA;anchorKernel=vec2(0.);anchorPresent=vec2(1.);
      anchorPaintMix=anchorMix;
      if(anchorMode>.5){
        int slot=int(anchorSlot+.1);ivec2 cell=ivec2(slot%256,slot/256+int(anchorSegment)*${paired?.rows??1});
        vec4 endpoints=texelFetch(anchorXY,cell,0);
        anchorPresent=step(vec2(.001),vec2(texelFetch(anchorStart,cell,0).a,texelFetch(anchorEnd,cell,0).a));
        float u=gaussianFlowPhase(anchorPhase,.5*(endpoints.xy+endpoints.zw),anchorEffect/.75),turn=0.,endTurn=0.;vec2 p=mix(endpoints.xy,endpoints.zw,u);
        ${ownedPaths}
        anchorPaintMix=smoothstep(0.,1.,u);
        // Liquid motion follows the paired paths without a separate wave.
        float radius=${number((paired?.stride??1)/manifest.canvas_xy[1]*2.7)};
        vec2 local=position.xy*radius;
        transformed=vec3(p+anchorRotate(local,turn)-vec2(0.,.5),0.);
        anchorPoint=transformed.xy+vec2(0.,.5);
        vec2 a=endpoints.xy+local,b=endpoints.zw+anchorRotate(local,endTurn);
        anchorUvA=vec2(a.x*${aspect}+.5,a.y);anchorUvB=vec2(b.x*${aspect}+.5,b.y);
        anchorKernel=position.xy*2.7;
      }
    `);
    shader.fragmentShader='uniform float anchorSpeaking;uniform mat4 anchorLipCurvesA,anchorLipCurvesB;uniform vec4 anchorLipLowerA,anchorLipLowerB,anchorLipEndsA,anchorLipEndsB;uniform vec3 anchorLipTailA,anchorLipTailB;uniform vec3 anchorLipStyleA,anchorLipStyleB;uniform float anchorLipAngleA;uniform float anchorLipAngleB;uniform float anchorBreath;uniform float anchorMouth;uniform vec4 anchorLipShape;uniform vec4 anchorMouthA;uniform vec4 anchorMouthB;uniform sampler2D anchorMapB;uniform float anchorMix;uniform float anchorMode;uniform float anchorEffect;varying vec2 anchorUvA;varying vec2 anchorUvB;varying vec2 anchorKernel;varying vec2 anchorPresent;varying float anchorPaintMix;\n'+mouthPaintGlsl+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 uvA=anchorUvA,uvB=anchorUvB;
      float paintMix=anchorPaintMix;
      if(anchorMode>.5&&anchorMix>0.&&anchorMix<1.){
        // All overlapping patches at one point must sample the same lip
        // coordinates. Fade back to the body paths outside the lower face.
        vec4 frame=mix(lipFrameA,lipFrameB,anchorMix);
        vec2 delta=anchorPoint-frame.xy;
        if(dot(delta,delta)<6.25*dot(frame.zw,frame.zw)){
          vec2 local=transpose(lipBasis(frame.zw))*delta/dot(frame.zw,frame.zw);
          float weight=1.-smoothstep(1.12,2.4,length(local*vec2(1.,1.35)));
          uvA=mix(uvA,lipUv(lipFrameA,local),weight);
          uvB=mix(uvB,lipUv(lipFrameB,local),weight);
          paintMix=mix(paintMix,anchorMix,weight);
        }
      }
      vec4 oralShape=anchorLipShape;oralShape.x=anchorMouth;
      vec4 a=amtMouthPaint(map,uvA,anchorMouthA,oralShape,anchorLipAngleA,anchorLipCurvesA,anchorLipLowerA,anchorLipEndsA,anchorLipTailA,anchorLipStyleA,anchorSpeaking);
      vec4 b=amtMouthPaint(anchorMapB,uvB,anchorMouthB,oralShape,anchorLipAngleB,anchorLipCurvesB,anchorLipLowerB,anchorLipEndsB,anchorLipTailB,anchorLipStyleB,anchorSpeaking);
      a*=step(0.,uvA.x)*step(uvA.x,1.)*step(0.,uvA.y)*step(uvA.y,1.);
      b*=step(0.,uvB.x)*step(uvB.x,1.)*step(0.,uvB.y)*step(uvB.y,1.);
      a*=anchorPresent.x;b*=anchorPresent.y;
      float coverage=mix(a.a,b.a,paintMix);vec3 ink=mix(a.rgb*a.a,b.rgb*b.a,paintMix);
      diffuseColor*=vec4(coverage>1e-5?ink/coverage:vec3(0.),coverage);
      // Native image samples remain sharp inside each moving Gaussian support.
      if(anchorMode>.5){
        // Optical-depth partition prevents overlapping patches from turning a
        // half-transparent edge opaque. 6.20 is the truncated grid kernel mass.
        float weight=exp(-.5*dot(anchorKernel,anchorKernel));
        float mass=6.20;
        diffuseColor.a=1.-exp(log(max(1.-diffuseColor.a,1e-5))*weight/mass);
      }
      float paintLightness=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=mix(vec3(paintLightness),diffuseColor.rgb,1.085+.055*anchorBreath)*(1.015+.035*anchorBreath);
    `);
    shader.fragmentShader=`uniform vec4 lipFrameA,lipFrameB;
      varying vec2 anchorPoint;
      mat2 lipBasis(vec2 axis){return mat2(axis,vec2(-axis.y,axis.x));}
      vec2 lipUv(vec4 frame,vec2 local){
        vec2 p=frame.xy+lipBasis(frame.zw)*local;
        return vec2(p.x*${aspect}+.5,p.y);
      }
    `+shader.fragmentShader;
  };
  const mesh=new THREE.Mesh(geometry,material);mesh.frustumCulled=false;mesh.visible=false;mesh.userData.anchorActive=false;owner.attachPaint(mesh);
  const free=entry=>{entry.texture.dispose();entry.bitmap.close()};
  async function load(id,requestSignal=controller.signal){
    if(disposed||controller.signal.aborted||requestSignal.aborted)return;
    for(const [key,entry] of cache)if(!wanted.includes(key)&&cache.size>=3){cache.delete(key);free(entry)}
    const frame=frames[id],response=await fetch(new URL(frame.file,manifestUrl),{signal:requestSignal});
    if(!response.ok)throw new Error('Painted anchor unavailable: '+id);
    const bytes=await response.arrayBuffer();if(bytes.byteLength!==frame.bytes)throw new Error('Invalid painted anchor length');
    const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/webp'}),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'});
    if(disposed||controller.signal.aborted||requestSignal.aborted){bitmap.close();return}
    if(bitmap.width!==frame.width||bitmap.height!==frame.height){bitmap.close();throw new Error('Invalid painted anchor dimensions')}
    if(!wanted.includes(id)){bitmap.close();return}
    if(cache.size>=3){bitmap.close();return}
    const texture=new THREE.Texture(bitmap);texture.flipY=false;texture.colorSpace=THREE.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;
    cache.set(id,{texture,bitmap});
  }
  function pump(){
    if(disposed||pending||globalThis.document?.hidden)return;
    const id=wanted.find(id=>!cache.has(id)&&!failures.has(id));if(!id)return;
    const task=async({signal:requestSignal}={})=>{if(disposed||globalThis.document?.hidden)return;try{await load(id,requestSignal||controller.signal)}catch(error){if(!disposed&&!controller.signal.aborted)failures.set(id,error.message)}};
    pending=Promise.resolve().then(()=>queueLoad?queueLoad(task,{signal:controller.signal}):task()).catch(error=>{if(!disposed&&!controller.signal.aborted)failures.set(id,error.message)}).finally(()=>{pending=null});
  }
  const onAbort=()=>api.dispose();
  const api={
    update(sample,source,visible,animation={}){
      if(disposed)return 0;
      mesh.visible=false;mesh.userData.anchorActive=!!visible;
      if(!visible)return 0;
      const pair=manifest.segments[sample.segment],blend=anchorBlend(manifest,sample);
      const direction=sample.arc?.endsWith('-back')||sample.arc==='work-gesture-work'&&animation.phase>.5?-1:1;
      const adjacent=manifest.segments[(sample.segment+direction+manifest.segments.length)%manifest.segments.length];
      const next=direction>0&&adjacent.from===pair.to?adjacent.to:direction<0&&adjacent.to===pair.from?adjacent.from:null;
      wanted=[...new Set([pair.from,pair.to,next].filter(Boolean))];selected=blend.state;opacity=blend.opacity;
      phase.value=sample.u;segment.value=sample.segment;effect.value=animation.reducedMotion?0:.75*blend.effect;
      for(const [id,center] of [[pair.from,mouthA],[pair.to,mouthB]])center.value.fromArray(mouthRects.get(id));
      frameA.value.fromArray(lipFrames.get(pair.from));frameB.value.fromArray(lipFrames.get(pair.to));
      speaking.value=animation.speaking?1:0;
      for(const [id,uniforms] of [[pair.from,profileA],[pair.to,profileB]]){
        const profile=mouthProfiles.get(id);
        for(const name of ['curves','lower','ends','tail','style'])uniforms[name].value.fromArray(profile[name]);
      }
      mouthAngleA.value=mouthAngles.get(pair.from);mouthAngleB.value=mouthAngles.get(pair.to);
      lipShape.value.fromArray(animation.speaking?animation.lipShape||[0,0,0,0]:[0,0,0,0]);
      mouth.value=animation.speaking?(animation.lipShape?.[0]??0):0;
      pump();
      const height=source.geometry.parameters.height*source.scale.y;
      mesh.position.copy(source.position);mesh.quaternion.copy(source.quaternion);
      // The registered canvas sets aspect; retain any additional host stretch.
      const sy=source.scale.y||1;
      mesh.scale.set(height*(source.scale.x??sy)/sy,height,height*(source.scale.z??sy)/sy);
      mesh.renderOrder=source.renderOrder??0;material.depthTest=source.material?.depthTest??true;
      material.color.copy(source.material?.color??new THREE.Color(1,1,1));const atmosphere=animation.atmosphere??1;material.color.r*=atmosphere;material.color.g*=atmosphere;material.color.b*=atmosphere;breath.value=source.material?.userData?.breath?.value??0;
      if(material.fog!==source.material?.fog){material.fog=source.material?.fog;material.needsUpdate=true}
      const a=cache.get(pair.from),b=cache.get(pair.to),entry=a??b;
      if(!entry)return 0;
      // A delayed neighbor keeps the available painting intact, never stretched.
      if(!a||!b)phase.value=a?0:1;
      mode.value=a&&b&&patches?1:0;mesh.geometry=mode.value?patches:geometry;
      if(material.map!==entry.texture){material.map=entry.texture;material.needsUpdate=true}
      mapB.value=b?.texture??entry.texture;mix.value=a&&b?blend.mix:a?0:1;
      if(!a)mapB.value=entry.texture;
      material.opacity=opacity;mesh.visible=true;return opacity;
    },
    async settle(){for(let n=0;n<3;n++){pump();if(!pending)break;await pending}},
    inspect(){return{state:selected,pair:manifest.segments[segment.value],mouthA:[mouthA.value.x,mouthA.value.y,mouthA.value.z,mouthA.value.w],mouthB:[mouthB.value.x,mouthB.value.y,mouthB.value.z,mouthB.value.w],opacity:mesh.visible?opacity:0,textureMix:mix.value,phase:phase.value,lipShape:[lipShape.value.x,lipShape.value.y,lipShape.value.z,lipShape.value.w],technique:mode.value?'native-texture-gaussians':'native-anchor-fallback',splatCount:mode.value?paired.count:0,visible:!disposed&&mesh.visible,resident:cache.size,pending:!!pending,failures:Object.fromEntries(failures),dimensions:mesh.visible?[spec.frames[states[0]].width,spec.frames[states[0]].height]:null}},
    dispose(){if(disposed)return;disposed=true;controller.abort();signal?.removeEventListener?.('abort',onAbort);mesh.visible=false;mesh.userData.anchorActive=false;owner.retirePaint(mesh);geometry.dispose();patches?.dispose();if(preparing)preparing.then(()=>material.dispose(),()=>material.dispose());else material.dispose();for(const entry of cache.values())free(entry);cache.clear()},
  };
  signal?.addEventListener?.('abort',onAbort,{once:true});
  wanted=[manifest.segments[0].from,manifest.segments[0].to];
  try{
    for(const id of wanted)await load(id);
    signal?.throwIfAborted?.();
    material.map=cache.get(wanted[0]).texture;mapB.value=cache.get(wanted[1]).texture;
    mesh.geometry=patches??geometry;
    // Keep the original sprite until the actual mapped shader is ready. This
    // remains inside the shared bounded preparation job, never the draw pass.
    // Native readiness polling still owns this material's program after the
    // view retires. Keep only that material alive until this exact wait ends.
    preparing=Promise.resolve(owner.preparePaint?.(mesh));
    try{await preparing}finally{preparing=null}
    signal?.throwIfAborted?.();
    mesh.geometry=geometry;
    return api;
  }catch(error){api.dispose();throw error}
}
