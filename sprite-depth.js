// Preserve painted silhouettes, but test/write depth on an upright plane through
// the registered sole pivot. No extra draw, texture, frame loop or actor uniform.
// See For-AI/OBJECT-CONSISTENCY.md#painted-sprite-depth-protocol.
// The same sRGB grade follows the atlas, close-up, mouth and Gaussian paint.
// Only the active Anmeldung speaker receives a nonzero pulse.
export function characterColorGlsl(rgb,pulse){
  return `{
    vec3 paint=${rgb};
    float tone=dot(paint,vec3(.2126,.7152,.0722));
    float saturation=1.18+${pulse};
    ${rgb}=clamp(mix(vec3(tone),paint,saturation)+vec3(.088,.064,.043)*tone*(1.-tone),0.,1.);
  }`;
}

export function applyCharacterColor(shader,pulse){
  if(pulse){
    shader.uniforms.characterPulse=pulse;
    shader.fragmentShader='uniform float characterPulse;\n'+shader.fragmentShader;
  }
  shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>',`
  gl_FragColor.rgb=max(gl_FragColor.rgb,vec3(0.));
  #include <colorspace_fragment>
  ${characterColorGlsl('gl_FragColor.rgb',pulse?'characterPulse':'0.')}`);
}

function finishCharacterPaint(shader,pulse){
  applyCharacterColor(shader,pulse);
  shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
#ifdef USE_MAP
  vec2 paintSize=vec2(textureSize(map,0));
  vec2 paintSpan=fwidth(vMapUv)*paintSize;
#endif
#include <alphatest_fragment>
#ifdef USE_MAP
  // Recover local contrast when a rendered pixel covers at most a few
  // texels. Keep transparent edges, atlas padding and mouth cutouts intact.
  float paintFootprint=max(paintSpan.x,paintSpan.y);
  if(paintFootprint<3.0 && diffuseColor.a>.98){
    vec2 delta=max(vec2(1.0),paintSpan*.8)/paintSize;
    vec4 center=textureLod(map,vMapUv,0.0);
    vec4 surround=.25*(textureLod(map,vMapUv+vec2(delta.x,0.),0.0)
                      +textureLod(map,vMapUv-vec2(delta.x,0.),0.0)
                      +textureLod(map,vMapUv+vec2(0.,delta.y),0.0)
                      +textureLod(map,vMapUv-vec2(0.,delta.y),0.0));
    float strength=.74*(1.-smoothstep(1.6,3.,paintFootprint));
    strength*=smoothstep(.97,1.,surround.a)*step(.98,center.a);
    strength*=1.-smoothstep(.015,.1,length(diffuseColor.rgb-center.rgb));
    // Sharpen luminance only. Per-channel gain shifted hue with zoom.
    vec3 weights=vec3(.2126,.7152,.0722);
    float gain=dot(center.rgb-surround.rgb,weights)/(.06+dot(center.rgb+surround.rgb,weights));
    diffuseColor.rgb*=1.+strength*clamp(gain,-.45,.45);
  }
#endif`);
}

export function installCharacterPaint(material){
  const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    finishCharacterPaint(shader,material.userData.pulse);
  };
  material.customProgramCacheKey=()=>key+':character-paint-v2'+(material.userData.pulse?':amt':'');
  return material;
}

const installedMaterials=new WeakSet();
export function installSpriteDepth(T,mesh,foot){
  const geometry=mesh.geometry,material=mesh.material;
  const anchors=new Float32Array(geometry.attributes.position.count*3);
  for(let i=0;i<anchors.length;i+=3)anchors.set(foot,i);
  geometry.setAttribute('spriteDepthFoot',new T.BufferAttribute(anchors,3));
  mesh.userData.spriteDepth='upright-foot-plane';
  material.depthTest=true;material.depthWrite=true;
  if(installedMaterials.has(material))return mesh;
  installedMaterials.add(material);
  material.userData.spriteDepth=true;
  const compile=material.onBeforeCompile,cacheKey=material.customProgramCacheKey();
  material.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    finishCharacterPaint(shader);
    shader.vertexShader=`attribute vec3 spriteDepthFoot;
varying vec3 vSpriteDepthWorld;
varying vec3 vSpriteDepthFoot;
${shader.vertexShader}`.replace('#include <project_vertex>',`#include <project_vertex>
vSpriteDepthWorld=(modelMatrix*vec4(transformed,1.0)).xyz;
vSpriteDepthFoot=(modelMatrix*vec4(spriteDepthFoot,1.0)).xyz;`);
    shader.fragmentShader=`uniform mat4 projectionMatrix;
varying vec3 vSpriteDepthWorld;
varying vec3 vSpriteDepthFoot;
${shader.fragmentShader}`.replace('#include <logdepthbuf_fragment>',`#include <logdepthbuf_fragment>
// Match this actor's horizontal bearing, even away from the screen centre.
// Near overhead the upright plane is edge-on, so retain geometric depth.
vec3 spriteEye=cameraPosition-vSpriteDepthFoot;
vec3 spriteNormal=vec3(spriteEye.x,0.0,spriteEye.z);
vec3 spriteRay=vSpriteDepthWorld-cameraPosition;
float spriteDenominator=dot(spriteRay,spriteNormal);
gl_FragDepth=gl_FragCoord.z;
if(dot(spriteNormal,spriteNormal)>0.0001*dot(spriteEye,spriteEye)&&abs(spriteDenominator)>0.000001){
  float spriteDistance=dot(vSpriteDepthFoot-cameraPosition,spriteNormal)/spriteDenominator;
  vec4 spriteClip=projectionMatrix*viewMatrix*vec4(cameraPosition+spriteRay*spriteDistance,1.0);
  if(spriteDistance<=0.0||spriteClip.w<=0.0||abs(spriteClip.z)>spriteClip.w)discard;
  gl_FragDepth=0.5*(spriteClip.z/spriteClip.w)+0.5;
}`);
  };
  material.customProgramCacheKey=()=>`${cacheKey}:upright-foot-depth-v2:character-paint-v2`;
  material.needsUpdate=true;
  return mesh;
}
