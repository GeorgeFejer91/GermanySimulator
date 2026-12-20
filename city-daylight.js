// Only the exterior scene owns these lights. A missing campaign clock (e.g.
// the renderer diagnostic) uses the original daylight, including its fog.
export function createCityDaylight(T,scene){
  const stop=(minute,haze,sky,ground,fill,sun,key,position,lamps)=>({
    minute,haze:new T.Color(haze),sky:new T.Color(sky),ground:new T.Color(ground),
    fill,sun:new T.Color(sun),key,position:new T.Vector3(...position),lamps
  });
  const day=stop(420,0x606a6b,0xd3dadf,0x383330,1.9,0xffdfb8,1.55,[-20,25,11],0);
  const stops=[
    stop(360,0xcfb6a4,0xc0c6d9,0x61514b,1.8,0xffcb93,1.6,[-32,7,10],.24),
    day,{...day,minute:1050},
    stop(1095,0xb47c5b,0xbbadb1,0x59483f,1.65,0xffad5f,1.85,[32,7,10],.48),
    stop(1140,0x303d55,0x91a6c4,0x505973,1.55,0xb8cffc,.62,[21,20,19],1)
  ];
  const sky=new T.HemisphereLight(),sun=new T.DirectionalLight();
  scene.add(sky,sun);
  scene.background=day.haze.clone();
  scene.fog=new T.Fog(day.haze,18,62);
  // The procedural lawn shades in display space. Share the city's two lights.
  const grass={sunDir:new T.Vector3(),lightTint:new T.Color(),haze:new T.Color()};
  const sunlight=new T.Color();
  // Keep the existing light count. The window/lens materials themselves emit
  // light and late-loading models inherit the current level immediately.
  const emitters=new Map();
  let level=0,lastMinute=null;
  function register(material,peak){
    material.emissive.setHex(0xffce84);
    material.emissiveIntensity=level*peak;
    emitters.set(material,peak);
  }
  function sync(minutes){
    const minute=Number.isFinite(minutes)?Math.min(1140,Math.max(360,minutes)):day.minute;
    if(minute===lastMinute)return;
    lastMinute=minute;
    let index=0;
    while(index<stops.length-2&&stops[index+1].minute<minute)index++;
    const a=stops[index],b=stops[index+1];
    const t=T.MathUtils.smoothstep(minute,a.minute,b.minute);
    scene.background.lerpColors(a.haze,b.haze,t);
    scene.fog.color.copy(scene.background);
    sky.color.lerpColors(a.sky,b.sky,t);
    sky.groundColor.lerpColors(a.ground,b.ground,t);
    sky.intensity=T.MathUtils.lerp(a.fill,b.fill,t);
    sun.color.lerpColors(a.sun,b.sun,t);
    sun.intensity=T.MathUtils.lerp(a.key,b.key,t);
    sun.position.lerpVectors(a.position,b.position,t);
    grass.sunDir.copy(sun.position).normalize();
    grass.lightTint.copy(sky.color).multiplyScalar(sky.intensity*.4)
      .add(sunlight.copy(sun.color).multiplyScalar(sun.intensity*.34)).convertLinearToSRGB();
    grass.haze.copyLinearToSRGB(scene.fog.color);
    const next=T.MathUtils.lerp(a.lamps,b.lamps,t);
    if(next!==level){
      level=next;
      for(const [material,peak] of emitters)material.emissiveIntensity=level*peak;
    }
  }
  sync();
  return {sync,grass,window:material=>register(material,.42),lamp:material=>register(material,1.45)};
}
