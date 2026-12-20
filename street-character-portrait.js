import {closeupMouth} from './closeup-mouths.js?v=20261220-fitted';
import {attachStreetCharacterMouth} from './street-character-mouth.js?v=20261220-fitted';
/* Street close-ups and quiz faces share the original paint and speech clock. */
// Mouth center and half-width, in a 200-unit square for the registered crops.
// The three full-length neighbors retain the source's native coordinates.
const lips={
 swabian:[232,142,22],parent:[225,126,21],watcher:[226,112,17],
 'stadt-klaus-dieter-klein':[112,86,10],
 'stadt-brigitte-mueller':[117,84,10],
 'stadt-wolfgang-schulz':[118,101,11],
 'stadt-ursula-neumann':[114,95,9],
 'stadt-manfred-din':[101,73,9],
 'stadt-irmgard-aktenstapel':[110,94,10],
 'stadt-guenther-tuev':[102,95,10],
 'stadt-hannelore-sparkasse':[116,97,9],
 'crowd-brigitte-bueroklammer':[109,119,13],
 'crowd-dietmar-din-norm':[104,70,8],
 'crowd-guenther-gartenzaun':[108,76,10],
 'crowd-hildegard-brotzeit':[104,71,8],
 'crowd-horst-hausordnung':[108,77,8],
 'crowd-waltraud-wartemarke':[108,79,10],
 'stadt-ute-ruhe':[106,80,8],
 'crowd-baerbel-brezel':[107,78,10],
 'stadt-karl-heinz-post':[113,91,9],
 'stadt-renate-termin':[108,85,9],
 'crowd-klaus-dieter-knoedel':[111,78,10],
 'jwd-ede-einbruch':[109,77,9],
 'stadt-herbert-rasenaufsicht':[106,74,9],
 'stadt-waltraud-ordnung':[106,77,10],
 'stadt-erwin-archiv':[104,82,10],
 'stadt-heinz-mietnachweis':[105,80,10],
 'stadt-monika-zebra':[109,84,10],
 'stadt-joachim-fundsache':[110,84,10],
 'stadt-norbert-faxrolle':[104,87,9],
 'stadt-edeltraud-trennung':[110,83,10],
 'crowd-elfriede-eingabe':[110,84,10],
 'crowd-manfred-mittagsruhe':[111,69,9],
 'crowd-ruediger-rasenkante':[105,87,11],
 'crowd-irmgard-aktenordner':[120,101,12],
 'patrol-male':[102,82,9],
 'patrol-female':[109,82,9],
 'child':[101,117,13],
 towelMan:[101,87,14],towelWoman:[109,100,11],
 'quiz-dietmar-schulz':[103,64,5],
 'quiz-gisela-becker':[102,71,6],
 'quiz-hartmut-keller':[103,67,5],
 'quiz-heike-hoffmann':[97,69,6],
 'quiz-klaus-dieter-wagner':[98,64,5],
 'quiz-ruediger-schmidt':[106,67,5],
 'quiz-sabine-krueger':[98,75,6],
 'quiz-uwe-moeller':[105,70,5],
 'quiz-brigitte-neumann':[105,63,5]
};
export function portraitPath(id){
 if(!Object.hasOwn(lips,id))return null;
 return id.startsWith('quiz-')?'./assets/quiz-characters/'+id.slice(5)+'.webp':'./assets/characters/portraits/'+id+'.webp';
}
// The front-facing pose is the top-left cell of each featured walker sheet.
// Mouth centre and half-width in native pixels, then the legacy fallback.
const frontLips={
 borderPourer:[[117,106,10],[65,55,5]],
 merkel:[[96,106,11],[64,51,6]],
 alice:[[95,86,6],[63,41,4]],
 bayern:[[97,94,8],[64,47,5]]
};
export function installFrontMouth(T,material,kind,grid){
 const anchors=frontLips[kind];
 if(anchors){
  const native=new T.Vector3(...anchors[grid.frameHeight?0:1]),lip=native.clone();
  if(kind==='alice')material.defines={...material.defines,PAINTED_CAVITY:1};
  const face=closeupMouth(kind),paint=attachStreetCharacterMouth(T,material);
  const opening=material.userData.opening={value:0};
  material.userData.frontLip={native,lip,sync(shape,detail){
   opening.value=shape?.[0]??0;
   let registration=face;
   if(!detail){
    const {cols,rows}=grid,r=face.rect;
    const scale=(grid.textureScale||1)/4;
    registration=grid.frameHeight?
     {rect:[r[0]/cols,1-(1-r[1])/rows,r[2]/cols,r[3]/rows],axes:face.axes.map(n=>n*scale),profile:face.profile}:
     {rect:[lip.x/(128*cols),1-lip.y/(128*rows),lip.z/(128*cols),lip.z*.8/(128*rows)],axes:[lip.z,0,0,lip.z*.8],profile:face.profile};
   }
   paint.sync({texture:material.map,registration,speaking:shape!=null,opening:shape});
  }};
 }
}
function installMouth(material,lip){
 const mouth=material.userData.opening={value:0};
 material.onBeforeCompile=shader=>{
  shader.uniforms.opening=mouth;
  shader.uniforms.lip={value:lip};
  shader.fragmentShader='uniform float opening; uniform vec3 lip;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 offset=(vec2(vMapUv.x,1.0-vMapUv.y)*vec2(textureSize(map,0))-lip.xy);
   float shape=max(0.0,1.0-pow(abs(offset.x)/lip.z,2.0));
   float gap=opening*shape*lip.z*.42;
   float shift=clamp(offset.y,-gap*.25,gap*.75)*(1.0-smoothstep(0.0,lip.z,abs(offset.y)));
   diffuseColor*=texture2D(map,vMapUv+vec2(0.0,shift/float(textureSize(map,0).y)));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.008,.005),smoothstep(.0,1.2,min(offset.y+gap*.25,gap*.75-offset.y)));
  `);
 };
}
export function createStreetPortraitDisplay({THREE:T,renderer,frame,image}){
 const scene=new T.Scene(),camera=new T.OrthographicCamera();let quad=null;
 const viewport=new T.Vector4(),scissor=new T.Vector4(),color=new T.Color(),center=new T.Vector3(),size=new T.Vector3();
 let actor=null,source=null,target=null,canvas=null,context=null,pixels=null,displayPixels=null,last=-Infinity,failed=null,frames=0;
 let detailQuad,detailId,faceY;
 function detailedPortrait({texture,id,opening},mesh){
  if(!detailQuad){
   const material=new T.MeshBasicMaterial({map:texture,transparent:true});
   const scale=texture.image.width===texture.image.height?texture.image.width/200:1;
   installMouth(material,new T.Vector3(...lips[id]).multiplyScalar(scale));
   detailQuad=new T.Mesh(new T.PlaneGeometry(texture.image.width/texture.image.height,1),material);
  }
  detailQuad.material.userData.opening.value=mesh.userData.neighborMouth?.value??opening??0;
  return detailQuad;
 }
 const opacity=image?.style.opacity??'';
 // SRGB8_ALPHA8 encodes associated linear light; decode only translucent pixels.
 const linear=Float64Array.from({length:256},(_,byte)=>{const c=byte/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4});
 function retire(){
  detailId=null;faceY=null;detailQuad?.geometry.dispose();detailQuad?.material.dispose();detailQuad=null;
  target?.dispose();target=null;canvas?.remove();canvas=null;context=null;pixels=null;displayPixels=null;
  // Geometry, material, texture and mouth uniforms belong to the street view.
  if(quad)scene.remove(quad);quad=null;actor=null;source=null;last=-Infinity;
  if(image)image.style.opacity=opacity;
 }
 function clear(){retire();failed=null}
 function update(mesh,owner,now,detail=null,shot=null){
  if((!frame&&!shot)||!owner||!mesh?.geometry||!mesh.material?.map?.image||!Number.isFinite(now)){clear();return false}
  const detailReady=detail?.texture?.image&&Object.hasOwn(lips,detail.id);
  // The unpainted street silhouette has a texture but no facial features.
  // Keep the street visible until either of the actor's paintings is ready.
  if(mesh.userData.personFallback===true&&!detailReady){clear();return false}
  if(failed?.mesh===mesh&&failed?.actor===owner)return false;
  if(actor!==owner||source!==mesh){clear();actor=owner;source=mesh}
  if(!shot&&now-last<.04)return !!canvas;
  let previousTarget,autoClear,autoReset,alpha,saved=false;
  try{
   if(detailReady)mesh=detailedPortrait(detail,mesh);
   if(!shot&&!target){
    const width=Math.min(384,Math.max(256,Math.ceil(128*(globalThis.devicePixelRatio||1)))),height=width;
    canvas=frame.ownerDocument.createElement('canvas');canvas.width=width;canvas.height=height;canvas.dataset.actor=owner.id||'';canvas.setAttribute('aria-hidden','true');
    Object.assign(canvas.style,{position:'absolute',inset:'0',display:'block',width:'100%',height:'100%',objectFit:'contain',pointerEvents:'none'});
    context=canvas.getContext('2d',{alpha:true});if(!context)throw Error('Portrait canvas unavailable');
    target=new T.WebGLRenderTarget(width,height,{depthBuffer:false,stencilBuffer:false,generateMipmaps:false});
    target.texture.colorSpace=T.SRGBColorSpace;target.texture.generateMipmaps=false;
    pixels=new Uint8Array(width*height*4);displayPixels=context.createImageData(width,height);
   }
   if(!quad){quad=new T.Mesh(mesh.geometry,mesh.material);scene.add(quad)}
   quad.geometry=mesh.geometry;quad.material=mesh.material;quad.scale.copy(mesh.scale);
   quad.geometry.computeBoundingBox();const bounds=quad.geometry.boundingBox.clone();bounds.min.multiply(mesh.scale);bounds.max.multiply(mesh.scale);bounds.getCenter(center);bounds.getSize(size);
   // Frame a bust with headroom, including the taller margin on Hartmut.
   const square=mesh===detailQuad&&detail.texture.image.width===detail.texture.image.height;
   const quiz=square&&detail.id.startsWith('quiz-');
   const patrol=square&&detail.id.startsWith('patrol-');
   const halfY=size.y*(frontLips[owner.special] ? .24 : quiz ? .285 : patrol ? .355 : square ? .43 : owner.jwdRole==='child' ? .255 : .19),halfX=halfY;
   if(owner.special==='borderPourer')center.x+=size.x*.022;
   if(patrol)center.x+=size.x*(lips[detail.id][0]/200-.5);
   // The Sandale atlas reserves extra space above each walking frame.
   const top=square ? .5 : owner.sandale ? .34 : frontLips[owner.special] ? (mesh.userData.grid.frameHeight ? .35 : .47) : .515;
   center.y+=size.y*top-halfY;
   detailId=mesh===detailQuad?detail.id:'live';
   if(shot){
    // Fill the main drawing buffer directly. No inset canvas, square crop,
    // pixel readback or resampling through the quiz's small render target.
    const {aspect,progress,bottom}=shot;
    const visible=Math.max(.48,bottom);
    const zoom=.78+.22*progress;
    const height=(owner.special?size.y*.77:halfY*2)/(zoom*visible);
    if(square){
     center.x=size.x*(lips[detail.id][0]/200-.5);
     // A cropped painting ends behind the caption rail or touch controls.
     // Leave headroom and allow for extra hair on the larger silhouettes.
     const scale=Math.min(.86,Math.max(.64,aspect/visible*1.05))*zoom;
     const framing=size.y/(visible*scale);
     center.y=framing*(visible-.5)-size.y*.5;
     camera.top=framing/2;
    }else{
     center.y+=halfY-height/2;
     camera.top=height/2;
    }
    camera.left=-camera.top*aspect;camera.right=-camera.left;camera.bottom=-camera.top;
    camera.position.set(center.x,center.y,5);camera.updateProjectionMatrix();
    // Expose the projected cheek position for rendered checks across crops.
    if(square){
     const [,mouthY,radius]=lips[detail.id];
     faceY=.5+(center.y+size.y*((mouthY-2*radius)/200-.5))/(2*camera.top);
    }else faceY=null;
    return true;
   }
   canvas.dataset.detail=detailId;
   camera.left=-halfX;camera.right=halfX;camera.top=halfY;camera.bottom=-halfY;camera.near=.01;camera.far=20;
   camera.position.set(center.x,center.y,5);camera.lookAt(center.x,center.y,0);camera.updateProjectionMatrix();
   previousTarget=renderer.getRenderTarget();renderer.getViewport(viewport);renderer.getScissor(scissor);
   const scissorTest=renderer.getScissorTest();renderer.getClearColor(color);alpha=renderer.getClearAlpha();autoClear=renderer.autoClear;autoReset=renderer.info.autoReset;
   // setRenderTarget installs its own texel viewport. A CSS viewport here
   // would multiply the portrait by the world's device scale a second time.
   saved={scissorTest};renderer.setRenderTarget(target);renderer.setScissorTest(false);renderer.setClearColor(0,0);renderer.autoClear=true;renderer.info.autoReset=false;
   renderer.render(scene,camera);renderer.readRenderTargetPixels(target,0,0,target.width,target.height,pixels);
   const stride=target.width*4;
   for(let row=0;row<target.height;row++)displayPixels.data.set(pixels.subarray((target.height-1-row)*stride,(target.height-row)*stride),row*stride);
   // Undo association in linear light, then encode straight sRGB for ImageData.
   const rgba=displayPixels.data;for(let i=0;i<rgba.length;i+=4){const alpha=rgba[i+3];if(alpha>0&&alpha<255)for(let c=0;c<3;c++){const value=Math.min(1,linear[rgba[i+c]]*255/alpha);rgba[i+c]=Math.round(255*(value<=.0031308?value*12.92:1.055*value**(1/2.4)-.055))}}
   context.putImageData(displayPixels,0,0);if(!canvas.parentNode)frame.appendChild(canvas);if(image)image.style.opacity='0';last=now;frames++;return true;
  }catch(error){failed={mesh,actor:owner,error:String(error?.message||error)};retire();return false}
  finally{
   if(saved){renderer.setRenderTarget(previousTarget);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(saved.scissorTest);renderer.setClearColor(color,alpha);renderer.autoClear=autoClear;renderer.info.autoReset=autoReset}
  }
 }
 function draw(){
  const {autoClear}=renderer,autoReset=renderer.info.autoReset;
  try{
   renderer.autoClear=false;renderer.info.autoReset=false;
   renderer.clearDepth();renderer.render(scene,camera);
  }finally{renderer.autoClear=autoClear;renderer.info.autoReset=autoReset}
 }
 return{update,draw,clear,dispose:clear,inspect:()=>({active:!!quad,detail:detailId,faceY,actorId:actor?.id||null,frames,failed:!!failed,error:failed?.error||null,width:target?.width||0,height:target?.height||0,rgbaBytes:target?target.width*target.height*4:0})};
}
