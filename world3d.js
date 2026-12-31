import {createStreetArt} from './stadtmobiliar.js?v=20261231-stable-paint';
import {createLivingGrass} from './living-grass.js?v=20261220-grass';
import {createPoliceSprites,policeTier,POLICE_SPRITE_LAYOUT} from './police-sprites.js?v=20261231-focus';
import {ADULT_STREET_HEIGHT,CHILD_STREET_HEIGHT,STREET_DOOR_HEIGHT} from './street-stature.js';
import {createDenkmalHologram} from './denkmal-hologram.js?v=20261216-denkmal';
import {createStreetPortraitDisplay,portraitPath,installFrontMouth} from './street-character-portrait.js?v=20261220-fitted';
import {modelLoaderWithSignal,loadTextureImage} from './asset-loaders.js?v=20261219-compact';
import {createAmtTouchPicker} from './buergeramt-touch-target.js?v=20261013-double-tap';
import {createAmtGaussianScene,loadAmtSplatModule} from './buergeramt-gaussian-scene.js?v=20261231-office-lips';
import {officeMouthPaintGlsl as mouthPaintGlsl,mouthProfileValues,validateMouthProfile} from './buergeramt-mouth-paint.js?v=20261231-office-lips';
import {createAmtFloor} from './buergeramt-floor.js?v=20261014-rivulets1';
import {createAmtPortraitMelt} from './buergeramt-portrait-melt.js?v=20261014-rivulets1';
import {createAmtLampWear} from './buergeramt-lamps.js?v=20261012-counter-recovery';
import {createPotatoMirror} from './buergeramt-potato-mirror.js?v=20261023-realtime-performance';
import {amtWalkDirection,createAmtWalkSpare} from './buergeramt-walk-view.js?v=20261013-smooth-turning';
import {prepareWithSegments,measureNaturalWidth,measureLineStats} from './assets/vendor/pretext/dist/layout.js';
import {createJobcenterBuilding,createJobcenterEncounter} from './jobcenter.js?v=20261020-explicit-update';
import {createCityDaylight} from './city-daylight.js?v=20261220-grass';
import {createLevelDoor} from './level-transitions.js?v=20261014-building-levels';
import {createBuildingLevels} from './building-levels.js?v=20261020-explicit-update';
import {createNeighborSprite} from './neighbor-sprites.js?v=20261231-stable-paint';
import {citySpriteFacing,createBillboardGroundProjector} from './billboard-ground.js?v=20261220-facing';
import {installSpriteDepth,installCharacterPaint,applyCharacterColor} from './sprite-depth.js?v=20261231-stable-paint';
import {createAtlasCharacterMouth} from './atlas-character-mouth.js?v=20261220-fitted';
import {createStreetDetail,streetCharacterDetail,loadStreetCharacterManifest,resolveStreetCharacter,createStreetCharacterSprite,advanceStreetAnimation,acceptsStreetSimulation,requestStreetSimulationMove,acceptStreetSimulationSegment,tickStreetSimulation,invalidateStreetSimulation,inspectStreetSimulation,requestStreetReaction as requestPaintedStreetReaction,hasStreetReaction as hasPaintedStreetReaction,cancelStreetReaction as cancelPaintedStreetReaction} from './street-character-sprites.js?v=20261231-pullback';
const THREE_URL="./assets/vendor/three/0.186.0/build/three.module.min.js";
const GLTF_LOADER_URL="./assets/vendor/three/0.186.0/examples/jsm/loaders/GLTFLoader.js";
function buergeramtDoorRadiance(time,reducedMotion=false){
  if(reducedMotion)return {phase:2,next:0,blend:0,pulse:.9};
  const phase=Math.floor(time/3)%3,t=Math.max(0,time%3-2);
  return {phase,next:(phase+1)%3,blend:t*t*(3-2*t),pulse:.78+.22*Math.sin(time*Math.PI*2/2.8)};
}
function showRendererFailure(error){
  window.GermanyPreload?.fail();
  const app=document.getElementById("app");if(!app)return;document.getElementById("world3d")?.remove();app.classList.add("three-failed");
  let notice=app.querySelector(".render-error");if(!notice){notice=document.createElement("section");notice.className="render-error";notice.innerHTML="<b>3D-RENDERER NICHT VERFÜGBAR</b><p>Germany Simulator benötigt WebGL und konnte die 3D-Welt nicht laden.</p><button type=\"button\">NEU LADEN</button>";notice.querySelector("button").onclick=()=>location.reload();app.append(notice)}
  console.error("3D renderer unavailable",error);
}
(async()=>{
  const app=document.getElementById("app");if(!app)return;
  let amtDirectRoute=document.documentElement.dataset.directLevel==="buergeramt"||new URLSearchParams(location.search).get("geheim")==="buergeramt";
  const canvas=document.createElement("canvas");canvas.id="world3d";Object.assign(canvas.style,{position:"fixed",inset:"0",width:"100%",height:"100%",zIndex:"3",pointerEvents:"none",background:"#77756f"});app.prepend(canvas);
  let T;try{T=await import(THREE_URL)}catch(e){showRendererFailure(e);return}
  let GLTFLoader=null;if(!amtDirectRoute)try{({GLTFLoader}=await import(GLTF_LOADER_URL))}catch(e){console.warn("GLB models unavailable; procedural 3D stand-ins remain active",e)}
  const bridge=await new Promise(resolve=>{let n=0;const f=()=>window.Germany3DBridge?resolve(window.Germany3DBridge):(++n>120?resolve(null):setTimeout(f,50));f()});if(!bridge){showRendererFailure(new Error("3D simulation bridge unavailable"));return}
  const S=.02,H=.038,ox=bridge.WORLD.w*S/2,oz=bridge.WORLD.h*S/2,X=x=>x*S-ox,Z=y=>y*S-oz;
  const lowPower=!!globalThis.GermanyAssetQueue?.compact;
  const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:"default"});renderer.outputColorSpace=T.SRGBColorSpace;
  const jobcenter=createJobcenterEncounter(T,renderer,Object.freeze({getInput:bridge.getInput,clearInput:bridge.clearInput}));
  const scene=new T.Scene(),daylight=createCityDaylight(T,scene);
  // Geometry beyond the fully opaque haze adds no city detail.
  const camera=new T.PerspectiveCamera(48,innerWidth/innerHeight,.1,scene.fog.far+2),initialPlayerX=X(bridge.player.x),initialPlayerZ=Z(bridge.player.y);camera.position.set(initialPlayerX,11.5,initialPlayerZ+14);camera.lookAt(initialPlayerX,1,initialPlayerZ-2.7);
  const art=createStreetArt(T);
  const mat=(c,r=1)=>new T.MeshStandardMaterial({color:c,roughness:r});
  const M={ground:mat(0x89867f),road:mat(0x555552),walk:mat(0xaaa69d),cross:mat(0xd2cdc0),path:mat(0xa9a59b),border:mat(0xb8aa8e),wall:mat(0x3a3935),dark:mat(0x333432),win:mat(0x414544,.55),metal:mat(0x505252,.7),blue:mat(0x1f4d79,.8),skin:mat(0xcabca8),npc:mat(0x55524d),player:mat(0x273b4d),police:mat(0x303943),merkel:mat(0x77746d)};
  M.win.name="window-glass";
  // Match world-space UVs across junctions and sloped rail approaches.
  for(const [m,kind,tile] of [[M.ground,"yard",8],[M.road,"asphalt",8.5],[M.walk,"paving",4.2],[M.path,"paving",4.2]]){
    m.color.setHex(0xffffff);m.map=art.surface(kind);m.userData.tileSize=tile;
  }
  M.win.map=art.surface("glass");M.win.color.setHex(0xb9c2bd);
  M.metal.map=art.surface("iron");M.cross.map=art.surface("paper");
  const world=new T.Group();scene.add(world);
  const neighborHalo=new T.Group();neighborHalo.name="Neighbor standing halo";neighborHalo.visible=false;world.add(neighborHalo);
  for(const [inner,outer,color,opacity] of [[.26,.82,0xffcf33,.17],[.31,.39,0x151515,.58],[.39,.47,0xe32b30,.58],[.47,.55,0xffcf33,.58]]){
    const ring=new T.Mesh(new T.RingGeometry(inner,outer,48),new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;neighborHalo.add(ring);
    ring.userData.baseColor=ring.material.color.clone();
  }
  neighborHalo.children[0].material.dispose();
  neighborHalo.children[0].material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    uniforms:{strength:{value:.3}},vertexShader:'varying vec2 ground;void main(){ground=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform float strength;varying vec2 ground;void main(){float r=length(ground);float red=exp(-pow((r-.43)/.12,2.));float gold=exp(-pow((r-.53)/.15,2.));gl_FragColor=vec4(vec3(1.,.025,.035)*red+vec3(1.,.65,.04)*gold,(red+gold)*strength*.45);}'
  });
  let cityAnimationTime=0;
  function syncNeighborHalo(){
    const spot=bridge.getNeighborStandingSpot?.();neighborHalo.visible=!!spot;if(!spot)return;
    neighborHalo.position.set(X(spot.x),.09+bridge.stationElevation(spot.x,spot.y),Z(spot.y));neighborHalo.userData.spot=spot;
    const breathing=amtReducedMotion.matches?.5:.5+.5*Math.sin(cityAnimationTime*2*Math.PI/3.2);
    neighborHalo.scale.setScalar(.92+.16*breathing);
    neighborHalo.children[0].material.uniforms.strength.value=.24+.28*breathing;
    for(const ring of neighborHalo.children.slice(1)){ring.material.opacity=.42+.24*breathing;ring.material.color.copy(ring.userData.baseColor).multiplyScalar(.82+.32*breathing)}
  }
  const modelLoader=GLTFLoader?new GLTFLoader():null;
  const cityModelJobs=[],startupModelJobs=new Set();
  let cityModelActive=0,startupModelsCaptured=false,lastCityAdmission=-Infinity;
  const assetViewFrustum=new T.Frustum(),assetViewMatrix=new T.Matrix4(),assetViewSphere=new T.Sphere();
  function updateAssetView(){camera.updateMatrixWorld();assetViewMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);assetViewFrustum.setFromProjectionMatrix(assetViewMatrix)}
  function isCityAssetVisible(job){
    if(job.owner?.sites)return job.owner.sites.some(slot=>assetViewFrustum.intersectsBox(slot.viewBounds))
      ||job.owner.quay?.some(box=>assetViewFrustum.intersectsBox(box));
    if(job.owner?.nearRail)return false;
    const positions=job.owner?.train?.cars?.map(car=>({x:X(car.x),z:Z(car.y)}))||[job.position(X(bridge.player.x),Z(bridge.player.y))];
    return positions.some(position=>{assetViewSphere.center.set(position.x,4,position.z);assetViewSphere.radius=job.radius+8;return assetViewFrustum.intersectsSphere(assetViewSphere)})
  }
  function cityModelsEnabled(){return !amtDirectRoute&&!document.hidden&&!window.BuergeramtLevel?.active&&!document.body.classList.contains("amt-direct-mode")}
  function cityModelDistance(job,x=X(bridge.player.x),z=Z(bridge.player.y)){
    const position=job.position(x,z);return Math.max(0,Math.hypot(position.x-x,position.z-z)-job.radius);
  }
  function queueCityAsset(position,radius,task,owner=null){
    // The active speaker is already in reach. Use the next shared slot
    // without waiting for the scenery scan or adding another loader.
    if(owner?.foreground&&bridge.queueAssetLoad){
      return bridge.queueAssetLoad(task,{foreground:true,signal:owner.controller.signal}).catch(error=>{
        if(!owner.retired)console.warn("Keeping current speaker paint",error);
        return false;
      });
    }
    const job={position,radius,task,owner,state:"pending",failed:false};cityModelJobs.push(job);
    return job;
  }
  function queueCityModel(...args){if(modelLoader)return queueCityAsset(...args)}
  function captureStartupAssets(){updateAssetView();if(!amtDirectRoute)for(const job of cityModelJobs)if(!job.owner?.deferred&&(cityModelDistance(job,initialPlayerX,initialPlayerZ)<=30||isCityAssetVisible(job)))startupModelJobs.add(job)}
  function startupModelsReady(){return startupModelsCaptured&&[...startupModelJobs].every(job=>job.state==="settled")}
  function prepareNearbyAssets(freshStreetBodies=false){
    if(!cityModelsEnabled())return;
    const now=performance.now();if(startupModelsReady()&&!freshStreetBodies&&now-lastCityAdmission<250)return;lastCityAdmission=now;updateAssetView();prepareStreetPaint();
    for(let i=cityModelJobs.length-1;i>=0;i--){const job=cityModelJobs[i];if(job.owner?.retired&&job.state!=="active"){job.state="settled";job.task=job.position=job.owner=null;cityModelJobs.splice(i,1)}}
    // ponytail: a fixed authored city needs one spatial scan, not a second loader loop or streaming framework.
    const awaitingStart=bridge.preparingStart;
    const nearby=cityModelJobs.filter(job=>{
      if(job.state!=="pending"||job.owner?.retired)return false;
      if(job.owner?.deferred&&(awaitingStart||!bridge.getHUDState?.().started))return false;
      return startupModelJobs.has(job)||!awaitingStart&&(cityModelDistance(job)<=30||isCityAssetVisible(job));
    });
    if(bridge.preparingStart)for(const job of nearby)startupModelJobs.add(job);
    nearby.sort((a,b)=>Number(startupModelJobs.has(b))-Number(startupModelJobs.has(a))||cityModelDistance(a)-cityModelDistance(b));
    for(const job of nearby){
      if(cityModelActive>=2)break;
      cityModelActive++;job.state="active";
      const run=({signal}={})=>{
        if(!cityModelsEnabled()||job.owner?.retired){job.state=job.owner?.retired?"settled":"pending";return false}
        return job.task({signal});
      };
      const loaded=bridge.queueAssetLoad?bridge.queueAssetLoad(run,{streaming:!startupModelJobs.has(job)}):Promise.resolve().then(run);
      loaded.then(ok=>{if(job.state==="active"){job.state="settled";job.failed=!ok;job.task=null}},error=>{job.state="settled";job.failed=true;job.task=null;console.warn("Keeping procedural city asset",error)}).finally(()=>{
        cityModelActive--;
        // Before Start, finish the selected neighborhood. During play, only the existing admission tick starts new work.
        if(!startupModelsReady())prepareNearbyAssets();
      });
    }
    if(startupModelsReady()){
      const office=bridge.buildings.find(b=>b.id==="buergeramt");
      if(bridge.getHUDState?.().started&&office&&Math.hypot(bridge.player.x-office.doorX,bridge.player.y-office.doorY)<1500)loadAmtImages({background:true});
      else if(!bridge.getHUDState&&office&&Math.hypot(bridge.player.x-office.doorX,bridge.player.y-office.doorY)<1500)loadAmtImages();
    }
  }

  const box=(w,h,d,m,x,y,z,p=world)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,y,z);p.add(q);return q};
  const plane=(w,d,m,x,z,y=.002)=>{const q=new T.Mesh(new T.PlaneGeometry(w,d),m),tile=m.userData.tileSize;if(tile){const uv=q.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(x-w/2+uv.getX(i)*w)/tile,(z-d/2+(1-uv.getY(i))*d)/tile)}q.rotation.x=-Math.PI/2;q.position.set(x,y,z);world.add(q);return q};
  function staticBoxes(name,material,parts,parent=world){
    if(!parts.length)return;const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),material,parts.length),dummy=new T.Object3D();mesh.name=name;
    parts.forEach(([x,y,z,w,h,d,angle=0],i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=angle;dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});mesh.computeBoundingSphere();parent.add(mesh);
  }
  // Keep the batches local. A single city-wide batch submits every kerb
  // and grate even if the camera can only see the next intersection.
  function streetBoxes(name,material,parts){
    const blocks=new Map();
    for(const part of parts){
      const key=Math.floor(part[0]/32)+','+Math.floor(part[2]/32);
      if(!blocks.has(key))blocks.set(key,[]);
      blocks.get(key).push(part);
    }
    for(const block of blocks.values())staticBoxes(name,material,block);
  }
  const rect=(r,m,y=.005)=>plane(r.w*S,r.h*S,m,X(r.x+r.w/2),Z(r.y+r.h/2),y);
  plane(bridge.WORLD.w*S,bridge.WORLD.h*S,M.ground,0,0,0);
  const sidewalk=bridge.SIDEWALK_WIDTH||28;
  // The simulation owns these physical entry/exit roads. Follow its smooth
  // platform elevations instead of drawing cars over an invisible corridor.
  for(const road of bridge.vehicleApproaches||[]){
    const positions=[],uv=[],indices=[],segments=Math.ceil(road.w/25),tile=M.road.userData.tileSize;
    for(let i=0;i<=segments;i++){
      const x=road.x+road.w*i/segments;
      for(const y of [road.y,road.y+road.h]){
        positions.push(X(x),(bridge.vehicleElevation?.(x,y)||0)+.016,Z(y));
        uv.push(X(x)/tile,Z(y)/tile);
      }
      if(i<segments){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2)}
    }
    const geometry=new T.BufferGeometry();geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
    const mesh=new T.Mesh(geometry,M.road);mesh.name="Vehicle approach / "+road.side+" / "+road.roadIndex;world.add(mesh);
  }
  bridge.roads.forEach(r=>rect({x:r.x-sidewalk,y:r.y-sidewalk,w:r.w+sidewalk*2,h:r.h+sidewalk*2},M.walk,.008));
  (bridge.walkways||[]).forEach(r=>rect(r,M.path,.014));
  const kerbs=[],markings=[],drains=[],grates=[],inside=(r,x,y,pad=0)=>x>=r.x-pad&&x<=r.x+r.w+pad&&y>=r.y-pad&&y<=r.y+r.h+pad;
  bridge.roads.forEach(r=>{
    rect(r,M.road,.015);const horizontal=r.w>r.h,total=horizontal?r.w:r.h;
    for(let p=55;p<total-55;p+=110){const x=horizontal?r.x+p:r.x+r.w/2,y=horizontal?r.y+r.h/2:r.y+p;
      if(bridge.roads.some(other=>other!==r&&inside(other,x,y,28))||bridge.crossings.some(c=>inside(c,x,y,28)))continue;
      markings.push([X(x),.031,Z(y),horizontal?1.05:.055,.012,horizontal?.055:1.05]);
    }
    for(const side of [-1,1])for(let p=26;p<total-26;p+=52){const x=horizontal?r.x+p:r.x+(side<0?-3:r.w+3),y=horizontal?r.y+(side<0?-3:r.h+3):r.y+p;
      // Dropped kerbs at crossings and no kerbs through intersecting carriageways.
      if(bridge.roads.some(other=>other!==r&&inside(other,x,y,10))||bridge.crossings.some(c=>inside(c,x,y,30)))continue;
      kerbs.push([X(x),.048,Z(y),horizontal?1.01:.12,.07,horizontal?.12:1.01]);
      if(p%624!==26)continue;const gx=X(x)+(horizontal?0:-side*.19),gz=Z(y)+(horizontal?-side*.19:0);
      drains.push([gx,.031,gz,horizontal?.45:.27,.024,horizontal?.27:.45]);
      for(let j=-2;j<=2;j++)grates.push([gx+(horizontal?j*.075:0),.046,gz+(horizontal?0:j*.075),horizontal?.026:.23,.012,horizontal?.23:.026]);
    }
  });
  bridge.crossings.forEach(c=>{
    const surface=bridge.stationElevation(c.x+c.w/2,c.y+c.h/2),h=c.w>c.h;
    for(let i=0;i<8;i+=2){
      const f=(i+1)/8;
      markings.push([X(c.x+c.w*(h?f:.5)),surface+.04,Z(c.y+c.h*(h?.5:f)),h?c.w*S/8*.72:c.w*S,.025,h?c.h*S:c.h*S/8*.72]);
    }
  });
  streetBoxes("Road markings",M.cross,markings);streetBoxes("Stone kerbs",M.walk,kerbs);streetBoxes("Storm drains",M.dark,drains);streetBoxes("Drain grilles",M.metal,grates);
  const railMaterial=mat(0x343532,.58),sleeperMaterial=mat(0x594f43,.94),sleepers=[];
  for(const loop of bridge.railLoops||[]){
    for(const side of [-1,1]){const points=loop.samples.map(p=>new T.Vector3(X(p.x-Math.sin(p.angle)*11*side),.075,Z(p.y+Math.cos(p.angle)*11*side))),curve=new T.CatmullRomCurve3(points,true,"centripetal");world.add(new T.Mesh(new T.TubeGeometry(curve,points.length,.035,4,true),railMaterial))}
    for(let i=0;i<loop.samples.length;i+=3){const p=loop.samples[i];sleepers.push([X(p.x),.045,Z(p.y),.88,.035,.13,Math.PI/2-p.angle])}
  }
  streetBoxes("Rail sleepers",sleeperMaterial,sleepers);
  const particleVertex=`
    attribute vec4 params;
    uniform float uTime,uPixelScale,uRise,uWobble,uWind,uSmoke,uFadeStart;
    varying float vAge,vOpacity;
    void main(){
      float age=fract(uTime/params.x+params.y);
      vec3 p=position;
      p.y+=uRise*age*(.75+.5*params.w);
      p.x+=(sin(uTime*(2.4+params.w*2.)+params.w*31.)+sin(age*9.+params.w*47.)*.5)*uWobble*age+uWind*age*age;
      p.z+=cos(uTime*2.1+params.w*29.)*uWobble*.4*age;
      vec4 eye=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*eye;
      float growth=mix(1.-age*.35,.72+age*1.1,uSmoke);
      gl_PointSize=clamp(params.z*growth*uPixelScale/max(1.,-eye.z),1.,64.);
      vAge=age;
      vOpacity=smoothstep(0.,.12,age)*(1.-smoothstep(uFadeStart,1.,age));
    }`;
  const particleFragment=`
    uniform sampler2D uMask;
    uniform vec4 uCrop;
    uniform vec3 uHot,uCool;
    uniform float uOpacity;
    varying float vAge,vOpacity;
    void main(){
      float shape=texture2D(uMask,uCrop.xy+gl_PointCoord*uCrop.zw).g;
      float alpha=shape*vOpacity*uOpacity;
      if(alpha<.008)discard;
      gl_FragColor=vec4(mix(uCool,uHot,pow(1.-vAge,1.5)),alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const particleRandom=(i,salt)=>{const n=Math.sin((i+1)*127.1+salt*311.7)*43758.5453;return n-Math.floor(n)};
  const particleLayer=(count,texture,{spreadX,spreadZ,baseY,life,size,rise,wobble,wind,opacity,hot,cool,fadeStart,smoky=false,crop=[0,0,1,1],blending=T.NormalBlending,positionAt})=>{
    const positions=new Float32Array(count*3),params=new Float32Array(count*4);
    for(let i=0;i<count;i++){positions.set(positionAt?positionAt(i):[(particleRandom(i,1)*2-1)*spreadX,baseY+particleRandom(i,2)*.16,(particleRandom(i,3)*2-1)*spreadZ],i*3);params.set([life[0]+particleRandom(i,4)*life[1],(i+particleRandom(i,5)*.7)/count,size[0]+particleRandom(i,6)*size[1],particleRandom(i,7)],i*4)}
    const geometry=new T.BufferGeometry();geometry.setAttribute("position",new T.BufferAttribute(positions,3));geometry.setAttribute("params",new T.BufferAttribute(params,4));
    const material=new T.ShaderMaterial({uniforms:{uTime:{value:0},uPixelScale:{value:1},uRise:{value:rise},uWobble:{value:wobble},uWind:{value:wind},uSmoke:{value:smoky?1:0},uFadeStart:{value:fadeStart},uMask:{value:texture},uCrop:{value:new T.Vector4(...crop)},uHot:{value:new T.Color(hot)},uCool:{value:new T.Color(cool)},uOpacity:{value:opacity}},vertexShader:particleVertex,fragmentShader:particleFragment,transparent:true,depthWrite:false,blending});
    const points=new T.Points(geometry,material);points.frustumCulled=false;return points;
  };
  const fireGround=new T.MeshBasicMaterial({color:0x5d3f31,transparent:true,opacity:.58,depthWrite:false});rect({x:0,y:bridge.BORDER_Y-18,w:bridge.WORLD.w,h:36},fireGround,.026);
  function makeFlameTexture(){
    const c=document.createElement("canvas");c.width=128;c.height=256;const g=c.getContext("2d");
    g.fillStyle="rgba(54,53,50,.16)";[[64,54,34],[42,88,24],[82,103,28]].forEach(([x,y,r])=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()});
    const outer=g.createLinearGradient(0,66,0,250);outer.addColorStop(0,"rgba(206,111,55,.08)");outer.addColorStop(.36,"rgba(181,73,39,.58)");outer.addColorStop(1,"rgba(129,48,31,.72)");g.fillStyle=outer;g.beginPath();g.moveTo(13,250);g.quadraticCurveTo(18,167,48,111);g.quadraticCurveTo(56,83,66,45);g.quadraticCurveTo(84,117,77,145);g.quadraticCurveTo(104,124,115,250);g.closePath();g.fill();
    const inner=g.createLinearGradient(0,126,0,250);inner.addColorStop(0,"rgba(239,204,137,.24)");inner.addColorStop(.48,"rgba(224,139,63,.72)");inner.addColorStop(1,"rgba(195,84,39,.78)");g.fillStyle=inner;g.beginPath();g.moveTo(31,250);g.quadraticCurveTo(34,183,63,128);g.quadraticCurveTo(78,176,73,198);g.quadraticCurveTo(94,180,101,250);g.closePath();g.fill();
    const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.generateMipmaps=false;tx.minFilter=T.LinearFilter;return tx
  }
  const flameTexture=makeFlameTexture(),flameGeometry=new T.PlaneGeometry(1.48,1.95);flameGeometry.translate(0,.975,0);
  const flameMaterial=new T.MeshBasicMaterial({map:flameTexture,transparent:true,opacity:.82,depthWrite:false,side:T.DoubleSide}),fireCount=bridge.fireSources.length;
  const firePlaneA=new T.InstancedMesh(flameGeometry,flameMaterial,fireCount),firePlaneB=new T.InstancedMesh(flameGeometry,flameMaterial,fireCount),fireDummy=new T.Object3D();firePlaneA.frustumCulled=firePlaneB.frustumCulled=false;world.add(firePlaneA,firePlaneB);
  const billboardLoader=new T.TextureLoader(),fireMaskStatus={loaded:0,failed:0},fireReadyListeners=[];
  function cityTexture(url,position,radius,onLoad,onError){
    const texture=new T.Texture();
    queueCityAsset(position,radius,({signal}={})=>signal?loadTextureImage(url,signal).then(image=>{
      if(signal.aborted)return false;texture.image=image;texture.needsUpdate=true;onLoad?.(texture);return true;
    }).catch(error=>{onError?.(error);return false}):new Promise(resolve=>billboardLoader.load(url,loaded=>{
      texture.image=loaded.image;texture.needsUpdate=true;onLoad?.(texture);resolve(true);
    },undefined,error=>{onError?.(error);resolve(false)})));
    return texture;
  }
  const fireAssetSites=[...bridge.fireSources,...(bridge.props||[]).filter(p=>p.asset==="dumpster-fire")];
  const nearestFireAsset=(x,z)=>fireAssetSites.reduce((nearest,site)=>{const position={x:X(site.x),z:Z(site.y)};return !nearest||Math.hypot(position.x-x,position.z-z)<Math.hypot(nearest.x-x,nearest.z-z)?position:nearest},null);
  const fireReady=fn=>{fireReadyListeners.push(fn);if(fireMaskStatus.loaded===2)fn()};
  const maskLoaded=()=>{if(++fireMaskStatus.loaded===2)fireReadyListeners.forEach(fn=>fn())},maskFailed=()=>{fireMaskStatus.failed++};
  const flameMask=cityTexture("./assets/fire/kenney-flame-01.png",nearestFireAsset,1,maskLoaded,maskFailed);
  const coreMask=cityTexture("./assets/fire/kenney-flame-05.png",nearestFireAsset,1,maskLoaded,maskFailed);
  for(const texture of [flameMask,coreMask]){texture.generateMipmaps=false;texture.minFilter=T.LinearFilter}
  const lineFire=new T.Group(),lineParticleLayers=[],pointsPerSource=innerWidth<700?[6,4]:[8,5],sourceSpan=bridge.WORLD.w*S/fireCount;
  const linePosition=(perSource,i)=>{const f=bridge.fireSources[Math.floor(i/perSource)];return f.active?[X(f.x)+(particleRandom(i,1)*2-1)*sourceSpan*.53,.08+particleRandom(i,2)*.18,Z(f.y)+(particleRandom(i,3)*2-1)*.22]:[0,-1000,0]};
  lineParticleLayers.push(particleLayer(fireCount*pointsPerSource[0],flameMask,{positionAt:i=>linePosition(pointsPerSource[0],i),life:[1.05,.72],size:[1.3,.7],rise:2.6,wobble:.24,wind:.04,opacity:.82,hot:0xff7b22,cool:0xb82b12,fadeStart:.62}));
  lineParticleLayers.push(particleLayer(fireCount*pointsPerSource[1],coreMask,{positionAt:i=>linePosition(pointsPerSource[1],i),life:[.76,.56],size:[.9,.5],rise:2.15,wobble:.17,wind:.03,opacity:.7,hot:0xffd26a,cool:0xf04b18,fadeStart:.52,crop:[.32,.17,.36,.66],blending:T.AdditiveBlending}));
  lineFire.add(...lineParticleLayers);lineFire.visible=false;world.add(lineFire);
  fireReady(()=>{lineFire.visible=true;firePlaneA.visible=firePlaneB.visible=false});
  const emberLayers=innerWidth<700?1:2,emberCount=fireCount*emberLayers,emberPositions=new Float32Array(emberCount*3),emberGeometry=new T.BufferGeometry();emberGeometry.setAttribute("position",new T.BufferAttribute(emberPositions,3));
  const fireEmbers=new T.Points(emberGeometry,new T.PointsMaterial({color:0xe0a05c,size:.075,transparent:true,opacity:.72,depthWrite:false}));fireEmbers.frustumCulled=false;world.add(fireEmbers);
  function updateFire(now,pixelScale){
    const sources=bridge.fireSources,nearLine=Math.abs(bridge.player.y-bridge.BORDER_Y)<1900;
    for(const layer of lineParticleLayers){layer.material.uniforms.uTime.value=now*.001;layer.material.uniforms.uPixelScale.value=pixelScale}
    if(firePlaneA.visible){
      for(let i=0;i<sources.length;i++){
        const f=sources[i],visible=f.active&&nearLine&&Math.abs(f.x-bridge.player.x)<1900,wave=.9+Math.sin(now*.005+f.seed*19)*.12,scale=visible?f.intensity*wave:0;
        fireDummy.position.set(X(f.x),.03,Z(f.y));fireDummy.rotation.set(0,0,Math.sin(now*.003+f.seed*11)*.045);fireDummy.scale.set(scale,scale*(.9+Math.sin(now*.007+f.seed*7)*.1),scale);fireDummy.updateMatrix();firePlaneA.setMatrixAt(i,fireDummy.matrix);
        fireDummy.rotation.set(0,Math.PI/2,Math.sin(now*.0037+f.seed*13)*.04);fireDummy.updateMatrix();firePlaneB.setMatrixAt(i,fireDummy.matrix);
      }
      firePlaneA.instanceMatrix.needsUpdate=firePlaneB.instanceMatrix.needsUpdate=true;
    }
    for(let i=0;i<emberCount;i++){
      const sourceIndex=Math.floor(i/emberLayers),layer=i%emberLayers,f=sources[sourceIndex],visible=f.active&&nearLine&&Math.abs(f.x-bridge.player.x)<1900,rise=(now*.00022+f.seed+layer*.47)%1,j=i*3;
      emberPositions[j]=visible?X(f.x)+Math.sin(now*.002+f.seed*21+layer)*.18:0;emberPositions[j+1]=visible?.25+rise*1.9:-100;emberPositions[j+2]=visible?Z(f.y)+Math.cos(now*.0017+f.seed*17+layer)*.13:0;
    }
    emberGeometry.attributes.position.needsUpdate=true;
  }
  const pp=bridge.policePath,ax=X(pp.x1),az=Z(pp.y1),bx=X(pp.x2),bz=Z(pp.y2),len=Math.hypot(bx-ax,bz-az),path=box(pp.width*S,.03,len,M.path,(ax+bx)/2,.04,(az+bz)/2);path.rotation.y=Math.atan2(bx-ax,bz-az);
  function label(a,b,bg="#ded9cc",fg="#222"){const c=document.createElement("canvas");c.width=768;c.height=150;const g=c.getContext("2d");g.fillStyle=bg;g.fillRect(0,0,768,150);g.fillStyle=fg;g.textAlign="center";g.font="900 42px Arial";g.fillText(a,384,65);g.font="700 20px Arial";g.fillText(b||"",384,112);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const s=new T.Sprite(new T.SpriteMaterial({map:tx}));s.scale.set(4.6,.9,1);return s}
  const placardFontLoad=async({signal}={})=>{
    const faces=await document.fonts.load('900 70px "Grenze"').catch(()=>[]);
    if(signal?.aborted)return false;
    if(faces.length)return true;
    const font=await new FontFace("Grenze","url(./assets/fonts/grenze/Grenze.ttf)",{weight:"100 900"}).load();
    if(signal?.aborted)return false;
    document.fonts.add(font);return true;
  };
  const placardLayouts=[],placardFontReady=typeof FontFace==="undefined"?Promise.resolve(false):(bridge.queueAssetLoad?bridge.queueAssetLoad(placardFontLoad):placardFontLoad()).catch(()=>false);
  function buildingPlacard(b,w,x,y,z){
    const canvas=document.createElement("canvas"),mobile=lowPower||innerWidth<700;canvas.width=mobile?512:768;canvas.height=mobile?128:192;
    const ctx=canvas.getContext("2d");ctx.setTransform(canvas.width/768,0,0,canvas.height/192,0,0);
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    const width=Math.min(2.65,w*.52,Math.max(1.8,1.65+b.name.length*.045));
    const sign=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));
    sign.scale.set(width,width/4,1);sign.position.set(x,y,z);
    let image=new Image();const layout={id:b.id,textureWidth:canvas.width,artReady:false,fontReady:false,titleWidth:0,titleMaxWidth:530,titleLines:0,worldWidth:width,worldHeight:width/4,x,y,z,facadeWidth:w};placardLayouts.push(layout);let artReady=false,fontReady=false;
    const titleParts={auslaender:["AUSLÄNDER","BEHÖRDE"],formulararchiv:["BUNDES","FORMULARARCHIV"],terminamt:["TERMIN","VERGABESTELLE"],querungsamt:["STRASSEN","QUERUNGSAMT"],sockenladen:["SOCKENFACH","GESCHÄFT"],laermamt:["AMT FÜR ZIMMER","LAUTSTÄRKE"]};
    function linesFor(text,weight,oneSize,twoSize,smallest,forced){
      const family=fontReady?'"Grenze"':'"Grenze",Georgia,serif',words=text.split(/\s+/);
      if(!forced)for(let px=oneSize;px>=Math.max(smallest,oneSize-22);px--){ctx.font=`${weight} ${px}px ${family}`;if(ctx.measureText(text).width<=530)return {parts:[text],px}}
      const candidates=forced?[forced]:words.slice(1).map((_,i)=>[words.slice(0,i+1).join(" "),words.slice(i+1).join(" ")]);
      for(let px=twoSize;px>=smallest;px--){
        ctx.font=`${weight} ${px}px ${family}`;
        const fitting=candidates.filter(parts=>parts.every(part=>ctx.measureText(part).width<=530));
        if(fitting.length){fitting.sort((a,b)=>Math.max(...a.map(x=>ctx.measureText(x).width))-Math.max(...b.map(x=>ctx.measureText(x).width)));return {parts:fitting[0],px}}
      }
      for(let px=smallest;px>=14;px--){ctx.font=`${weight} ${px}px ${family}`;if(ctx.measureText(text).width<=530)return {parts:[text],px}}
      return {parts:[text],px:14};
    }
    function draw(){
      ctx.clearRect(0,0,768,192);
      ctx.fillStyle="#e8dfcb";ctx.fillRect(0,0,768,192);
      if(artReady){ctx.save();ctx.beginPath();ctx.rect(18,18,154,156);ctx.clip();ctx.drawImage(image,8,16,224,224,18,18,154,156);ctx.restore()}
      ctx.strokeStyle="#2f2923";ctx.lineWidth=8;ctx.strokeRect(5,5,758,182);
      ctx.strokeStyle="#8b392d";ctx.lineWidth=3;ctx.strokeRect(12,12,744,168);
      ctx.fillStyle="#4c4439";for(const bolt of [23,745]){ctx.beginPath();ctx.arc(bolt,96,4,0,Math.PI*2);ctx.fill()}
      ctx.fillStyle="#8b392d";ctx.fillRect(184,24,3,144);
      ctx.fillStyle="#231b16";ctx.textAlign="center";ctx.textBaseline="middle";
      const family=fontReady?'"Grenze"':'"Grenze",Georgia,serif';
      const title=linesFor(b.name,900,70,59,29,titleParts[b.id]);
      ctx.font=`900 ${title.px}px ${family}`;
      layout.titleWidth=Math.max(...title.parts.map(part=>ctx.measureText(part).width));
      layout.titleLines=title.parts.length;
      const titleYs=title.parts.length===1?[97]:[68,124];
      title.parts.forEach((part,i)=>ctx.fillText(part,465,titleYs[i],530));
      texture.needsUpdate=true;
    }
    draw();queueCityAsset(()=>({x:X(b.x+b.w/2),z:Z(b.y+b.h/2)}),Math.hypot(b.w*S,b.h*S)/2,async({signal}={})=>{
      try{const loaded=await loadTextureImage(`./assets/building-placards/${b.id}.webp`,signal);if(signal?.aborted)return false;image=loaded;artReady=layout.artReady=true;draw();return true}catch{return false}
    });
    placardFontReady.then(ready=>{fontReady=layout.fontReady=ready;draw()});
    return sign;
  }
  function bearingShopSign(w,d){
    const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=176;
    const ctx=canvas.getContext("2d");
    ctx.fillStyle="#fff0d4";ctx.fillRect(0,0,1024,176);
    ctx.fillStyle="#f36b17";ctx.fillRect(0,0,1024,13);ctx.fillRect(0,163,1024,13);
    ctx.fillStyle="#db2865";ctx.fillRect(0,13,177,150);
    ctx.strokeStyle="#fff0d4";ctx.lineWidth=10;
    for(const radius of [58,29]){ctx.beginPath();ctx.arc(88,88,radius,0,Math.PI*2);ctx.stroke()}
    for(let i=0;i<8;i++){const angle=i*Math.PI/4;ctx.beginPath();ctx.arc(88+43*Math.cos(angle),88+43*Math.sin(angle),8,0,Math.PI*2);ctx.fillStyle="#fff0d4";ctx.fill()}
    ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillStyle="#dc2865";ctx.font="900 55px Arial,sans-serif";ctx.fillText("KRÜGERS",590,58,770);
    ctx.fillStyle="#3f2626";ctx.font="900 73px Arial,sans-serif";ctx.fillText("KUGELLAGER",590,124,770);
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    const sign=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));
    sign.scale.set(Math.min(5.3,w*.91),.64,1);sign.position.set(0,1.76,d/2+.35);return sign;
  }
  function stationPlatform(s){
    const g=new T.Group(),length=Math.max(s.w,s.h)*S,depth=Math.min(s.w,s.h)*S,edge=-depth/2,back=depth/2-.52,stone=mat(0xb9b7ae),yellow=mat(0xc8ad63),glass=new T.MeshStandardMaterial({color:0xabc1c6,roughness:.18,transparent:true,opacity:.38,depthWrite:false,side:T.DoubleSide});
    const opaqueBoxes=new Map(),box=(w,h,d,material,x,y,z)=>{
      if(material.transparent){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);g.add(mesh);return mesh}
      if(!opaqueBoxes.has(material))opaqueBoxes.set(material,[]);
      opaqueBoxes.get(material).push([x,y,z,w,h,d]);
    };
    const throughRoad=(bridge.vehicleApproaches||[]).find(r=>r.side===s.side&&r.y>=s.y&&r.y+r.h<=s.y+s.h),passHalf=throughRoad?throughRoad.h*S/2:0;
    g.position.set(X(s.x+s.w/2),0,Z(s.y+s.h/2));g.rotation.y=s.side==="west"?Math.PI/2:s.side==="east"?-Math.PI/2:s.side==="south"?Math.PI:0;world.add(g);
    box(length,.3,depth,stone,0,.15,0,g);
    const edgeParts=passHalf?[-1,1].map(side=>({width:length/2-passHalf,x:side*(length/4+passHalf/2)})):[{width:length,x:0}];
    for(const part of edgeParts){box(part.width,.08,.12,M.cross,part.x,.34,edge,g);box(part.width,.025,.25,yellow,part.x,.39,edge+.29,g)}
    for(let i=-Math.floor(length/2);i<=Math.floor(length/2);i++)if(!passHalf||Math.abs(i)>passHalf+.03)box(.035,.027,.25,M.dark,i,.41,edge+.29,g);
    if(!passHalf)for(let step=0;step<3;step++){const top=.3-step*.1;box(length,top,.4,stone,0,top/2,depth/2+.2+step*.4,g);box(length,.025,.06,M.cross,0,top+.013,depth/2+.39+step*.4,g)}
    const canopy=Math.min(7,length*.43);box(canopy,.14,1.45,glass,0,2.65,back,g);
    for(const px of [-canopy/2+.18,canopy/2-.18])for(const pz of [-.54,.54])box(.08,2.35,.08,M.metal,px,1.48,back+pz,g);
    for(const side of [-1,1]){const x=side*(canopy/2-.18);box(.06,1.36,1.08,glass,x,1.55,back,g);box(.07,.07,1.08,M.metal,x,2.23,back,g)}
    const benches=passHalf?bridge.props.filter(p=>p.stationId===s.id&&p.fallbackOnly&&p.type==="bench").map(p=>({x:(p.y-s.y-s.h/2)*S*(s.side==="west"?-1:1),z:(p.x-s.x-s.w/2)*S*(s.side==="west"?1:-1)})):[{x:-canopy*.28,z:back},{x:canopy*.28,z:back}];
    for(const {x:dx,z} of benches){box(1.13,.08,.38,M.metal,dx,.66,z,g);box(1.13,.45,.07,M.metal,dx,.92,z+.2,g);for(const leg of [-.42,.42])box(.06,.36,.06,M.metal,dx+leg,.44,z,g)}
    const jwd=s.name==="JWD",board=label(jwd?"JWD":"ZUGVERSPÄTUNG",jwd?"AMT-BAHN · JANZ WEIT DRAUSSEN":`BAHNHOF ${s.name} · GLEIS 1`,"#16558b","#f6f6f3");board.name="Station name / "+s.name;board.scale.set(Math.min(4,length*.3),.72,1);board.position.set(0,3.14,back);g.add(board);
    for(const side of [-1,1]){const x=side*(length/2-1);box(.07,1.9,.07,M.metal,x,1.25,back,g);const sign=label(jwd?"JWD":"AMT-BAHN",side<0?"GLEIS 1 · +35 MIN":"ABFAHRT UNBESTIMMT","#16558b","#f6f6f3");sign.name="Platform sign / "+s.name;sign.scale.set(2.45,.54,1);sign.position.set(x,2.45,back);g.add(sign)}
    const clockFace=new T.Mesh(new T.CircleGeometry(.26,24),M.cross);clockFace.position.set(-canopy*.58,2.47,back+.58);g.add(clockFace);const clockRim=new T.Mesh(new T.TorusGeometry(.27,.03,6,24),M.dark);clockRim.position.copy(clockFace.position);g.add(clockRim);box(.02,.17,.02,M.dark,clockFace.position.x,2.51,clockFace.position.z+.02,g);
    box(.48,1.18,.4,M.metal,canopy*.61,.9,back,g);box(.32,.43,.025,M.dark,canopy*.61,1.16,back+.22,g);
    for(const [material,parts] of opaqueBoxes)staticBoxes("Station platform / "+s.id,material,parts,g);
  }
  const stationSlots=(bridge.stations||[]).map(state=>{
    const before=new Set(world.children);stationPlatform(state);
    const fallback=new T.Group();fallback.name="Original station / "+state.id;
    for(const child of [...world.children])if(!before.has(child))fallback.add(child);
    world.add(fallback);return{state,fallback,model:null,fixtures:bridge.props.filter(p=>p.stationFixture&&!p.fallbackOnly&&p.stationId===state.id)};
  });
  function makeWirtschaftswunderSite(site){
    if(!site)return null;
    const centerX=X(site.x),centerZ=Z(site.y),mouth=site.radius*S,gravel=mat(0x494846,.98),yellow=mat(0xd4a72c,.82),black=mat(0x171817,.68),red=mat(0xa6382f,.8),white=mat(0xe2ddd1,.88);
    plane(site.siteW*S,site.siteH*S,gravel,centerX,centerZ,.021);
    const feeder=bridge.roads[site.roadIndex],startX=X(site.entryX),startZ=Z(feeder.y+feeder.h*.5),endX=X(site.x+site.radius*.92),endZ=Z(site.y+site.radius*.42),length=Math.hypot(endX-startX,endZ-startZ),access=box(1.6,.026,length,gravel,(startX+endX)/2,.028,(startZ+endZ)/2);access.rotation.y=Math.atan2(endX-startX,endZ-startZ);
    const vertexShader="uniform float uTime;uniform float uLayer;uniform float uImpact;varying vec2 vUv;void main(){vUv=uv;vec2 p=(uv-.5)*2.0;float r=length(p),edge=1.0-smoothstep(.76,1.0,r);vec3 q=position;float ripple=sin(r*31.0-uTime*7.2+uLayer*1.7)+.55*sin(r*53.0+uTime*4.8-uLayer);q.z+=ripple*edge*(.065+.026*uLayer)+uImpact*sin(r*72.0-uTime*15.0)*edge*.19;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.0);}",fragmentShader="uniform float uTime;uniform float uLayer;uniform float uOpacity;uniform float uImpact;varying vec2 vUv;void main(){vec2 p=(vUv-.5)*2.0;float r=length(p);if(r>1.0)discard;float a=atan(p.y,p.x),spin=uTime*(8.8+uLayer*2.8),arm=sin(a*8.0-r*38.0+spin),wake=sin(r*68.0-spin*1.45+a*2.0),ring=.5+.5*sin(r*73.0-uTime*8.4+uLayer*2.1),groove=smoothstep(-.52,.74,arm*.68+wake*.32),rim=smoothstep(.62,.98,r),shade=(.008+.105*groove+.038*ring+.13*uImpact*ring)*pow(r,.58);vec3 color=vec3(shade*.4,shade*.47,shade*.58)+rim*.022+uImpact*vec3(.055,.09,.15)*ring;color*=smoothstep(.045,.27,r);float alpha=(1.0-smoothstep(.96,1.0,r))*uOpacity;gl_FragColor=vec4(color,alpha);}";
    const layers=[1,.81,.61].map((scale,index)=>{const material=new T.ShaderMaterial({uniforms:{uTime:{value:0},uLayer:{value:index},uOpacity:{value:index ? .58 : 1},uImpact:{value:0}},vertexShader,fragmentShader,transparent:index>0,depthWrite:index===0,side:T.DoubleSide}),mesh=new T.Mesh(new T.PlaneGeometry(mouth*2,mouth*2,48,48),material);mesh.rotation.x=-Math.PI/2;mesh.scale.setScalar(scale);mesh.position.set(centerX,.036+index*.022,centerZ);mesh.renderOrder=3+index;world.add(mesh);return{mesh,material,index,scale}});
    const rim=new T.Mesh(new T.TorusGeometry(mouth*.985,.12,10,72),black);rim.rotation.x=Math.PI/2;rim.position.set(centerX,.075,centerZ);world.add(rim);
    const funnel=new T.Mesh(new T.CylinderGeometry(mouth*.98,mouth*.08,1.35,72,1,true),new T.MeshBasicMaterial({color:0x020303,side:T.DoubleSide,transparent:true,opacity:.92,depthWrite:false}));funnel.position.set(centerX,-.58,centerZ);funnel.renderOrder=2;world.add(funnel);
    const lightning=new T.Group(),bolts=[];lightning.position.set(centerX,.06,centerZ);lightning.visible=false;for(let index=0;index<5;index++){const positions=new Float32Array(24),geometry=new T.BufferGeometry();geometry.setAttribute("position",new T.BufferAttribute(positions,3));const material=new T.LineBasicMaterial({color:index%2?0xb9d7ff:0xf1f6ff,transparent:true,opacity:1,blending:T.AdditiveBlending,depthWrite:false}),line=new T.Line(geometry,material);line.frustumCulled=false;lightning.add(line);bolts.push({geometry,material,index})}world.add(lightning);const flash=new T.PointLight(0xa9d2ff,0,13,2);flash.position.set(centerX,.4,centerZ);world.add(flash);
    const signCanvas=document.createElement("canvas");signCanvas.width=1024;signCanvas.height=256;const sg=signCanvas.getContext("2d");sg.fillStyle="#d4a72c";sg.fillRect(0,0,1024,256);sg.strokeStyle="#171817";sg.lineWidth=24;sg.strokeRect(12,12,1000,232);sg.fillStyle="#171817";sg.textAlign="center";sg.font="900 96px Arial Black, Arial";sg.fillText("WIRTSCHAFTSWUNDER!",512,164,920);const signTexture=new T.CanvasTexture(signCanvas);signTexture.colorSpace=T.SRGBColorSpace;
    const signRadius=mouth+.65,signAngles=[70,160,250,340].map(degrees=>degrees*Math.PI/180);
    function siteSign(angle){const group=new T.Group();for(const px of [-1.35,1.35])box(.09,1.42,.09,M.metal,px,.71,0,group);box(3.25,1.02,.13,yellow,0,1.43,0,group);const material=new T.MeshBasicMaterial({map:signTexture,side:T.DoubleSide}),front=new T.Mesh(new T.PlaneGeometry(3.08,.86),material),back=front.clone(),dx=Math.cos(angle)*signRadius,dz=Math.sin(angle)*signRadius;front.position.set(0,1.43,.071);back.position.set(0,1.43,-.071);back.rotation.y=Math.PI;group.add(front,back);group.position.set(centerX+dx,0,centerZ+dz);group.rotation.y=Math.atan2(dx,dz);world.add(group)}
    signAngles.forEach(siteSign);
    for(let i=0;i<12;i++){const side=i%4,index=Math.floor(i/4),x=side<2?centerX+(index-1)*2.05:centerX+(side===2?-site.siteW*S*.49:site.siteW*S*.49),z=side<2?centerZ+(side===0?-site.siteH*S*.49:site.siteH*S*.49):centerZ+(index-1)*2.15,barrier=box(side<2?1.7:.18,.28,side<2?.18:1.7,(i+index)%2?red:white,x,.16,z);if(side>=2)barrier.rotation.y=0}
    return{site,centerX,centerZ,layers,rim,lightning,bolts,flash,impactAt:-1,impactSerial:0}
  }
  const wirtschaftswunderVisual=makeWirtschaftswunderSite(bridge.wirtschaftswunderSite);
  function strikeWirtschaftswunder(serial){
    const visual=wirtschaftswunderVisual;if(!visual||serial<=visual.impactSerial)return;visual.impactSerial=serial;visual.impactAt=performance.now();visual.lightning.visible=true;
    for(const bolt of visual.bolts){const positions=bolt.geometry.attributes.position.array,angle=serial*2.399+bolt.index*1.257,height=4.2+(bolt.index%3)*.72;for(let step=0;step<8;step++){const f=step/7,spread=f*(1.45+bolt.index*.22),jitter=step?Math.sin(serial*5.31+bolt.index*7.17+step*3.83)*.34*(1-f*.28):0,i=step*3;positions[i]=Math.cos(angle)*spread+Math.cos(angle+Math.PI/2)*jitter;positions[i+1]=f*height+Math.sin(step*4.1+bolt.index)*.12;positions[i+2]=Math.sin(angle)*spread+Math.sin(angle+Math.PI/2)*jitter}bolt.geometry.attributes.position.needsUpdate=true}
  }
  function updateWirtschaftswunder(now){
    if(!wirtschaftswunderVisual)return;const visual=wirtschaftswunderVisual,viewX=Math.max(-.16,Math.min(.16,(camera.position.x-visual.centerX)*.012)),viewZ=Math.max(-.16,Math.min(.16,(camera.position.z-visual.centerZ)*.012)),impact=Math.max(0,1-(now-visual.impactAt)/720);
    for(const layer of visual.layers){layer.material.uniforms.uTime.value=now*.001;layer.material.uniforms.uImpact.value=impact;const depth=layer.index*.42,pulse=1+Math.sin(now*.009+layer.index*1.9)*(.018+impact*.045);layer.mesh.scale.setScalar(layer.scale*pulse);layer.mesh.position.x=visual.centerX-viewX*depth;layer.mesh.position.z=visual.centerZ-viewZ*depth;layer.mesh.rotation.z=-now*.00115*(layer.index+1)}visual.rim.rotation.z=now*.0024;visual.rim.scale.setScalar(1+Math.sin(now*.012)*.018+impact*.07);visual.lightning.visible=impact>0;if(impact>0){const flicker=.35+.65*Math.abs(Math.sin(now*.086));for(const bolt of visual.bolts)bolt.material.opacity=impact*flicker;visual.flash.intensity=impact*8*flicker}else visual.flash.intensity=0
  }
  function pedestrianSign(s){const g=new T.Group(),post=new T.Mesh(new T.CylinderGeometry(.035,.045,1.55,8),M.metal);post.position.y=.775;g.add(post);box(.58,.58,.06,M.cross,0,1.64,0,g);box(.48,.48,.07,M.blue,0,1.64,.04,g);const tri=new T.Mesh(new T.ConeGeometry(.19,.38,3),M.cross);tri.rotation.z=Math.PI;tri.position.set(0,1.64,.09);g.add(tri);g.position.set(X(s.x),0,Z(s.y));g.rotation.y=(s.turn||0)*Math.PI/2;world.add(g)}
  bridge.crossingSigns.forEach(pedestrianSign);
  const trafficLightSlots=[];
  function pedestrianLight(light){const g=new T.Group(),post=new T.Mesh(new T.CylinderGeometry(.035,.045,1.45,8),M.metal),red=new T.MeshBasicMaterial({color:0xdf332c}),green=new T.MeshBasicMaterial({color:0x284b31});post.position.y=.725;g.add(post);box(.42,.82,.22,M.dark,0,1.62,0,g);const redLamp=new T.Mesh(new T.SphereGeometry(.115,10,7),red),greenLamp=new T.Mesh(new T.SphereGeometry(.115,10,7),green);redLamp.position.set(0,1.82,.13);greenLamp.position.set(0,1.44,.13);g.add(redLamp,greenLamp);if(light.sign){box(.46,.46,.06,M.cross,0,2.26,0,g);box(.37,.37,.07,M.blue,0,2.26,.04,g);const tri=new T.Mesh(new T.ConeGeometry(.145,.29,3),M.cross);tri.rotation.z=Math.PI;tri.position.set(0,2.26,.09);g.add(tri)}g.position.set(X(light.x),0,Z(light.y));g.rotation.y=(light.turn||0)*Math.PI/2;world.add(g);
    // Lamps can sit directly in front of a speaker. Isolate their materials
    // so only the obstructing signal fades, including its animated lamps.
    const slot={light,group:g,materials:new Set(),opacity:1};
    registerMaterials(g,slot);
    slot.red=redLamp.material;slot.green=greenLamp.material;
    trafficLightSlots.push(slot);
  }
  (bridge.trafficLights||[]).forEach(pedestrianLight);
  const cityModelRoot="./assets/models/city-kit/",cityModelUrl=file=>cityModelRoot+file+".glb?v=20260926-city1";
  const germanPropUrl=file=>"./assets/models/german-props/"+file+".glb?v=20260929-props1";
  const buildingModels={
    hausverwaltung:cityModelUrl("berlin-block"),mietpruefung:cityModelUrl("berlin-block"),
    stadtbild:cityModelUrl("berlin-block"),tuev:cityModelUrl("brick-utility"),
    baumarkt:cityModelUrl("brick-utility"),faxlager:cityModelUrl("brick-utility"),
    reinigung:cityModelUrl("brick-utility"),spaeti:cityModelUrl("neighborhood-shop"),imbiss:cityModelUrl("neighborhood-shop"),
    bundestag:"./assets/models/bundestag/bundestag.glb",
    sandalenladen:germanPropUrl("sandal-shop"),sockenladen:germanPropUrl("sock-shop"),
    "krugers-kugellager":"./assets/models/german-props/krugers-kugellager.glb?v=20261011-published-features"
  };
  const powerModels={
    coalBuilding:"./assets/models/power-plants/coal-building.glb",
    coalStack:"./assets/models/power-plants/coal-stack.glb",
    coolingTower:"./assets/models/power-plants/cooling-tower.glb",
    nuclearTransformer:"./assets/models/power-plants/nuclear-transformer.glb",
    nuclearSign:"./assets/models/power-plants/nuclear-warning-sign.glb"
  };
  const buildingSlots=[],gardenSlots=[],trainSlots=[],cityAssetSlots=[],localModels=new Map();
  let kiesingerMonument;
  const satireKitEnabled=new URLSearchParams(location.search).get("satireKit")==="1";
  const detailPropLoader=satireKitEnabled
    ?import("./assets/models/satire-kit/loader.js?v=20261020-bounded-assets").catch(error=>{console.warn("Satire kit unavailable; using originals",error);return null})
    :new URLSearchParams(location.search).get("propDetails")==="1"
      ?import("./assets/models/prop-details/loader.js?v=20260930-prop-details1").catch(error=>{console.warn("Prop detail study unavailable; using originals",error);return null})
      :null;
  if(satireKitEnabled)for(const slot of stationSlots.filter(slot=>slot.state.name!=="JWD"))queueCityModel(()=>({x:X(slot.state.x+slot.state.w/2),z:Z(slot.state.y+slot.state.h/2)}),Math.hypot(slot.state.w*S,slot.state.h*S)/2,async({signal}={})=>{try{
    const module=await detailPropLoader;if(signal?.aborted||!module)return false;await module.installStationKit(T,world,[slot],modelLoaderWithSignal(modelLoader,signal),{S,X,Z,signal});return true;
  }catch(error){console.warn("Original stations retained",error);return false}},slot);
  function loadLocalModel(url,signal){
    if(!localModels.has(url)){
      const loader=modelLoaderWithSignal(modelLoader,signal);
      const load=typeof detailPropLoader!=='undefined'&&detailPropLoader
        ?detailPropLoader.then(module=>module?module.loadWithDetailFallback(url,loader):loader.loadAsync(url))
        :loader.loadAsync(url);
      localModels.set(url,load.catch(error=>{console.warn("Keeping procedural stand-ins for "+url,error);return null}));
    }
    return localModels.get(url);
  }
  function staticCityMatrixUpdate(){}
  function prepareStaticCitySlot(slot){
    // These owners never animate transforms. Rebuild once when a model replaces its stand-in.
    if(!["streetlamp","deciduous-tree","garden-shed"].includes(slot.file))return;
    slot.group.updateWorldMatrix(true,true);
    slot.viewBounds=new T.Box3().setFromObject(slot.group);
    slot.group.traverse(node=>{node.updateMatrix();node.matrixAutoUpdate=false});
    slot.group.updateMatrixWorld=staticCityMatrixUpdate;
  }
  function installCityModel(group,fallback,file,fit,location=null,prepare=null,occluder=null){
    const slot={file,group,fallback,model:null};cityAssetSlots.push(slot);prepareStaticCitySlot(slot);if(!modelLoader)return;
    return queueCityModel(()=>location?{x:X(location.x),z:Z(location.y)}:{x:group.position.x,z:group.position.z},Math.hypot(fit.x,fit.z)/2,async({signal}={})=>{
      try{const gltf=await loadLocalModel(file.startsWith("./")?file:cityModelUrl(file),signal);if(signal?.aborted||!gltf)return false;const model=gltf.scene.clone(true);fitResponseModel(model,fit);prepare?.(model);model.name=file;group.add(model);slot.model=model;fallback.visible=false;
        if(occluder)registerMaterials(model,occluder);
        prepareStaticCitySlot(slot);return true}
      catch(error){console.warn("Keeping procedural city asset "+file,error);return false}
    },slot);
  }
  // Screen-space navigation cue, drawn by the same renderer after the city.
  const missionHudScene=new T.Scene(),missionHudCamera=new T.OrthographicCamera(-1,1,1,-1,.1,400);
  // Leave depth room for the tilted body and glow on both sides of the HUD plane.
  missionHudCamera.position.z=200;missionHudScene.add(new T.HemisphereLight(0xe4e0d6,0x454440,2.3));
  const missionHudLight=new T.DirectionalLight(0xf4f1e8,1.4);missionHudLight.position.set(-3,5,7);missionHudScene.add(missionHudLight);
  const missionDirection=new T.Vector3();
  const missionPointer=new T.Group();missionPointer.name="Mission sausage pointer";missionPointer.visible=false;
  missionHudScene.add(missionPointer);
  const missionGuide=document.getElementById('mission-guide'),pointerSpace=document.getElementById('mission-pointer-space');
  // The fixed HUD anchor is a quarter of the way in from the non-glowing end.
  const sausagePivotZ=-.42,sausageBody=new T.Group();sausageBody.scale.set(1.6,1.6,.84);sausageBody.position.z=-sausagePivotZ*.84;missionPointer.add(sausageBody);
  const sausageFallback=new T.Group(),sausageProfile=[[0,.18],[.24,.176],[.43,.167],[.59,.149],[.65,.125],[.70,.085],[.73,.035],[.755,.023],[.775,.024],[.81,.065],[.845,.078],[.875,.068]];
  const casingPoints=[new T.Vector2(0,-.875),...sausageProfile.slice(1).reverse().map(([z,r])=>new T.Vector2(r,-z)),...sausageProfile.map(([z,r])=>new T.Vector2(r,z)),new T.Vector2(0,.875)];
  const casingGeometry=new T.LatheGeometry(casingPoints,32).rotateX(Math.PI/2),casingVertices=casingGeometry.attributes.position;
  for(let i=0;i<casingVertices.count;i++){const x=casingVertices.getX(i),y=casingVertices.getY(i),z=casingVertices.getZ(i),gathered=Math.max(0,Math.min(1,(Math.abs(z)-.72)/.06)),fold=1+.22*Math.cos(Math.atan2(y,x)*6+Math.sign(z)*(Math.abs(z)-.72)*22)*gathered;casingVertices.setXYZ(i,x*fold-.028*z*z,y*fold+.18,z)}
  casingGeometry.computeVertexNormals();
  const sausageSkin=new T.MeshPhysicalMaterial({color:0xf3e8cd,roughness:.27,metalness:0,clearcoat:.9,clearcoatRoughness:.12});sausageFallback.add(new T.Mesh(casingGeometry,sausageSkin));
  const wurstPrintCanvas=document.createElement('canvas');wurstPrintCanvas.width=1024;wurstPrintCanvas.height=256;
  const wurstPrintTexture=new T.CanvasTexture(wurstPrintCanvas);wurstPrintTexture.colorSpace=T.SRGBColorSpace;
  const wurstPrintCrop=new T.Vector2(0,1);
  const wurstPrintFlip={value:0};
  async function paintWurstPrint(){
    await placardFontReady;
    let family='"Grenze"';
    try{const faces=await document.fonts.load('700 176px "UnifrakturCook"','Wegweiser');if(faces.length)family='"UnifrakturCook"'}catch{}
    const ctx=wurstPrintCanvas.getContext('2d'),font=`700 176px ${family}`,text='Wegweiser';
    ctx.clearRect(0,0,1024,256);ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
    const prepared=prepareWithSegments(text,font,{letterSpacing:0}),naturalWidth=measureNaturalWidth(prepared),stats=measureLineStats(prepared,960);
    missionPointer.userData.print={text,font,naturalWidth,lineCount:stats.lineCount,innerWidth:960,lineHeight:192,innerHeight:224,fit:naturalWidth<=958&&stats.lineCount===1?'one-line':'unavailable'};
    const ink=ctx.createLinearGradient(512-naturalWidth/2,0,512+naturalWidth/2,0);ink.addColorStop(0,'#101010');ink.addColorStop(.333,'#101010');ink.addColorStop(.333,'#dd0000');ink.addColorStop(.667,'#dd0000');ink.addColorStop(.667,'#ffcc00');ink.addColorStop(1,'#ffcc00');
    ctx.strokeStyle='#261b12';ctx.lineWidth=10;ctx.strokeText(text,512,128);ctx.fillStyle=ink;ctx.fillText(text,512,128);wurstPrintCrop.set((512-naturalWidth/2-16)/1024,(512+naturalWidth/2+16)/1024);wurstPrintTexture.needsUpdate=true;
  }
  paintWurstPrint().catch(()=>{missionPointer.userData.print={text:'Wegweiser',fit:'unavailable'}});
  function glowSausageTip(root){
    const copies=new Map();root.traverse(node=>{if(!node.material)return;
      const copy=source=>{if(copies.has(source))return copies.get(source);const material=sausageSkin.clone();
      material.onBeforeCompile=shader=>{
        shader.uniforms.wurstPrint={value:wurstPrintTexture};shader.uniforms.wurstPrintCrop={value:wurstPrintCrop};shader.uniforms.wurstPrintFlip=wurstPrintFlip;shader.uniforms.wurstCurve={value:new T.Vector3(0,.028,0)};
        shader.vertexShader="varying float vWurstTip; varying vec2 vWurstPrint; varying float vWurstFace; varying float vWurstTie; varying vec2 vWurstSkin; uniform vec3 wurstCurve;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvWurstTip = smoothstep(0.62, 0.875, position.z);\nfloat centre = wurstCurve.x - wurstCurve.y * position.z * position.z - wurstCurve.z * position.z;\nvWurstPrint = vec2((0.62 - position.z) / 1.24, (position.x - centre) / 0.34 + 0.5); vWurstFace = -normal.y; vWurstTie = smoothstep(0.73, 0.75, abs(position.z)) * (1.0 - smoothstep(0.775, 0.79, abs(position.z))); vWurstSkin = position.xz * 90.0;");
        shader.fragmentShader="varying float vWurstTip; varying vec2 vWurstPrint; varying float vWurstFace; varying float vWurstTie; varying vec2 vWurstSkin; uniform sampler2D wurstPrint; uniform vec2 wurstPrintCrop; uniform float wurstPrintFlip;\n"+shader.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\nfloat herb = step(0.985, fract(sin(dot(floor(vWurstSkin), vec2(12.9898, 78.233))) * 43758.5453)) * (1.0 - smoothstep(0.10, 0.30, length(fract(vWurstSkin) - 0.5)));\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.24, 0.28, 0.10), herb * 0.45); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.52, 0.39, 0.22), vWurstTie * 0.65);\nvec2 printUV = mix(vWurstPrint, vec2(1.0) - vWurstPrint, wurstPrintFlip); vec4 ink = texture2D(wurstPrint, vec2(mix(wurstPrintCrop.x, wurstPrintCrop.y, printUV.x), printUV.y)); ink.a *= smoothstep(0.15, 0.45, vWurstFace) * step(0.0, vWurstPrint.x) * step(vWurstPrint.x, 1.0) * step(0.0, vWurstPrint.y) * step(vWurstPrint.y, 1.0);\ndiffuseColor.rgb = mix(diffuseColor.rgb, ink.rgb, ink.a);\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.005, 0.002), vWurstTip * 0.9);").replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance += ink.rgb * ink.a * 0.25 + vec3(2.4, 0.005, 0.002) * vWurstTip;");
      };material.customProgramCacheKey=()=>"mission-sausage-printed-red-tip";copies.set(source,material);return material;
    };node.material=Array.isArray(node.material)?node.material.map(copy):copy(node.material)});
  }
  glowSausageTip(sausageFallback);sausageBody.add(sausageFallback);
  const tipCanvas=document.createElement('canvas');tipCanvas.width=tipCanvas.height=64;
  const tipCtx=tipCanvas.getContext('2d'),tipGradient=tipCtx.createRadialGradient(32,32,0,32,32,32);
  tipGradient.addColorStop(0,'rgba(255,35,15,.9)');tipGradient.addColorStop(.3,'rgba(255,0,0,.55)');tipGradient.addColorStop(1,'rgba(255,0,0,0)');tipCtx.fillStyle=tipGradient;tipCtx.fillRect(0,0,64,64);
  const tipTexture=new T.CanvasTexture(tipCanvas);tipTexture.colorSpace=T.SRGBColorSpace;
  const sausageTipGlow=new T.Sprite(new T.SpriteMaterial({map:tipTexture,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
  sausageTipGlow.name='Red sausage tip glow';sausageTipGlow.position.set(0,.18*1.6,.83*.84-sausagePivotZ*.84);sausageTipGlow.scale.set(.34,.34,1);missionPointer.add(sausageTipGlow);
  if(bridge.getMissionWaypoint)installCityModel(sausageBody,sausageFallback,"./assets/models/mission-sausage/sausage.glb?v=20261011-casing-pivot",{x:.5,y:.36,z:1.75},bridge.player,glowSausageTip);
  function showMissionPointer(visible){
    missionPointer.visible=visible&&missionGuide?.dataset.pointerFit!=='file';
    if(missionGuide&&missionGuide.hidden===visible){missionGuide.hidden=!visible;window.GermanyHUD?.refresh();if(visible)layoutMissionPointer()}
  }
  function layoutMissionPointer(){
    const rect=pointerSpace?.getBoundingClientRect(),size=rect?.width?Math.min(rect.width,rect.height):192;
    const x=rect?.width?(rect.left+rect.right)/2:innerWidth/2,top=rect?.width?rect.top:Math.max(document.querySelector('.hud')?.getBoundingClientRect().bottom||0,document.querySelector('.help')?.getBoundingClientRect().bottom||0)+8;
    missionPointer.position.set(x-innerWidth/2,innerHeight/2-top-size/2,0);
    missionPointer.scale.setScalar(size/2.5);missionPointer.userData.screen={x,y:top+size/2,size,fit:missionGuide?.dataset.pointerFit||'fit'};
    if(missionPointer.userData.screen.fit==='file')missionPointer.visible=false;
    Object.assign(missionHudCamera,{left:-innerWidth/2,right:innerWidth/2,top:innerHeight/2,bottom:-innerHeight/2});missionHudCamera.updateProjectionMatrix();
  }
  function updateMissionPointer(nearDenkmal){
    const target=bridge.getConversationActor?.()?null:bridge.getMissionWaypoint?.();
    // Keep the screen-space pointer clear of nearby guides and the hologram.
    showMissionPointer(!nearDenkmal&&!!target&&Math.hypot(target.x-bridge.player.x,target.y-bridge.player.y)>(target.guide?185:36));
    missionPointer.userData.target=target?.id||null;
    if(!target)return;
    const dx=target.x-bridge.player.x,dz=target.y-bridge.player.y;
    // Retain camera-relative depth as well as the screen bearing: +Z is the red end.
    camera.updateMatrixWorld(true);missionDirection.set(dx,0,dz).transformDirection(camera.matrixWorldInverse);
    missionPointer.userData.heading=Math.atan2(dx,dz);
    missionPointer.rotation.set(-Math.atan2(Math.hypot(missionDirection.x,missionDirection.y),missionDirection.z),0,Math.atan2(-missionDirection.x,missionDirection.y),'ZXY');
    wurstPrintFlip.value=missionPointer.rotation.z<0?1:0;
  }
  if(pointerSpace)new ResizeObserver(layoutMissionPointer).observe(pointerSpace);
  function registerMaterials(root,slot){
    const copies=new Map();
    root.traverse(o=>{
      if(!o.material)return;
      const copy=m=>{
        if(copies.has(m))return copies.get(m);
        const c=m.clone();
        c.userData.baseOpacity=m.opacity;c.userData.baseTransparent=m.transparent;c.userData.baseDepthWrite=m.depthWrite;
        if(c.name==="window-glass")slot.lightWindow?.(c);
        if(c.name==="lamp-glass")daylight.lamp(c);
        copies.set(m,c);slot.materials.add(c);return c;
      };
      o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material);
    });
    // Bounds are a broad phase only: visible solid meshes decide obstruction.
    slot.viewBounds=new T.Box3().setFromObject(slot.group);
  }
  function grayMaterial(source,nodeName){
    const c=source&&source.color,lum=c?(c.r*.2126+c.g*.7152+c.b*.0722):.5,name=((source&&source.name)||"")+" "+(nodeName||"");
    if(/dome.?glass/i.test(name))return new T.MeshStandardMaterial({color:0x789095,roughness:.2,metalness:.08,transparent:true,opacity:.5,depthWrite:false,side:T.DoubleSide});
    let color=lum<.24?0x343634:lum<.48?0x5d5d58:lum<.72?0x77766f:0x9a9890;
    if(c&&c.b>c.r*1.12&&c.b>c.g*1.04)color=0x3d4445;
    if(/window|glass/i.test(name))color=0x394041;
    return new T.MeshStandardMaterial({color,roughness:/window|glass/i.test(name)?.48:.94,metalness:.01});
  }
  const trainModelUrls=[
    "./assets/models/kenney-trains/train-electric-city-a.glb",
    // The full train is readable at a distance for one draw per coach.
    "./assets/models/open-l-gauge-nwagen/n-wagen-coach-compact.glb",
    "./assets/models/kenney-trains/train-electric-city-c.glb"
  ];
  function makeTrainCarFallback(){
    const g=new T.Group(),red=mat(0xc43d36,.72),white=mat(0xeee9df,.82),glass=mat(0x39454b,.42),wheel=mat(0x292a29,.55);
    box(1.16,.92,4.72,white,0,.62,0,g);box(1.18,.34,4.68,red,0,.45,0,g);for(const side of [-1,1])for(let q=-1.75;q<=1.75;q+=.5)box(.06,.26,.33,glass,side*.61,.83,q,g);for(const side of [-1,1])for(const q of [-1.65,1.65]){const w=new T.Mesh(new T.CylinderGeometry(.16,.16,.09,10),wheel);w.rotation.z=Math.PI/2;w.position.set(side*.6,.18,q);g.add(w)}
    return g
  }
  function fitTrainPart(source,fit){
    const model=new T.Group();model.add(source);source.updateMatrixWorld(true);let bounds=new T.Box3().setFromObject(source),size=bounds.getSize(new T.Vector3());if(size.x>size.z){source.rotation.y+=Math.PI/2;source.updateMatrixWorld(true);bounds=new T.Box3().setFromObject(source);size=bounds.getSize(new T.Vector3())}if(!size.x||!size.y||!size.z)throw new Error("empty train asset bounds");const center=bounds.getCenter(new T.Vector3());source.position.x-=center.x;source.position.y-=bounds.min.y;source.position.z-=center.z;model.scale.set(fit.x/size.x,fit.y/size.y,fit.z/size.z);return model
  }
  function installTrainModel(slot){
    return queueCityModel((x,z)=>slot.train.cars.reduce((nearest,car)=>{const position={x:X(car.x),z:Z(car.y)};return !nearest||Math.hypot(position.x-x,position.z-z)<Math.hypot(nearest.x-x,nearest.z-z)?position:nearest},null),2.6,async({signal}={})=>{
      try{const sources=[];for(const url of trainModelUrls){const source=await loadLocalModel(url,signal);if(signal?.aborted||!source)return false;sources.push(source)}for(let i=0;i<slot.cars.length;i++){const sourceIndex=i===0?0:i===slot.cars.length-1?2:1,source=sources[sourceIndex].scene.clone(true),fit=sourceIndex===1?{x:1.12,y:1.28,z:4.82}:{x:1.24,y:1.62,z:4.7},model=fitTrainPart(source,fit);slot.cars[i].group.add(model);slot.cars[i].fallback.visible=false;slot.cars[i].model=model}return true}
      catch(e){console.warn("Keeping procedural AMT-Bahn train",e);return false}
    },slot);
  }
  // Defer the high-detail coach until a player approaches the railway.
  // Never reserve a startup slot or decode it on a compact device.
  let coachDetail=null;
  if(!lowPower)queueCityModel((x,z)=>{
    let nearest=Infinity,position={x:Infinity,z:Infinity};
    for(const train of bridge.trains)for(const car of train.cars){
      const dx=X(car.x)-x,dz=Z(car.y)-z,d=dx*dx+dz*dz;
      if(d<nearest){nearest=d;position.x=x+dx;position.z=z+dz}
    }
    return position;
  },0,async({signal}={})=>{
    if(underPressure)return true;
    const gltf=await loadLocalModel("./assets/models/open-l-gauge-nwagen/n-wagen-coach.glb?v=20260920-1",signal);
    if(!gltf||signal?.aborted)return false;
    coachDetail=fitTrainPart(gltf.scene.clone(true),{x:1.12,y:1.28,z:4.82});
    return true;
  },{deferred:true,nearRail:true});
  const gangwayGeometry=new T.BoxGeometry(.42,.48,1),gangwayMaterial=mat(0x252625,.62);
  for(const train of bridge.trains||[]){const slot={train,cars:train.cars.map(()=>{const group=new T.Group(),fallback=makeTrainCarFallback();group.add(fallback);world.add(group);return{group,fallback,model:null}}),gangways:train.cars.slice(1).map(()=>{const mesh=new T.Mesh(gangwayGeometry,gangwayMaterial);world.add(mesh);return mesh})};trainSlots.push(slot);installTrainModel(slot)}
  function fitResponseModel(model,fit){model.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());if(!size.x||!size.y||!size.z)throw new Error("empty response asset bounds");const s=Math.min(fit.x/size.x,fit.y/size.y,fit.z/size.z);model.scale.setScalar(s);model.position.set(-center.x*s,-bounds.min.y*s,-center.z*s)}
  function responseMaterial(source,kind){const copy=source.clone(),name=(source.name||"").toLowerCase(),c=source.color,lum=c?c.r*.2126+c.g*.7152+c.b*.0722:.5;if(kind==="helicopter")copy.color.setHex(lum>.65?0x282b29:lum>.3?0x171918:0x090a09);else if(/white/.test(name))copy.color.setHex(0xc3c7c5);else if(/bluelight/.test(name)){copy.color.setHex(0x246cff);copy.emissive=new T.Color(0x123b92);copy.emissiveIntensity=1.5}copy.roughness=.72;return copy}
  function installResponseModel(slot,url,kind,fit){
    return queueCityModel(()=>({x:X(slot.state.x),z:Z(slot.state.y)}),Math.hypot(fit.x,fit.z)/2,async({signal}={})=>{
      try{const gltf=await loadLocalModel(url,signal);if(signal?.aborted||!gltf||slot.retired)return false;const model=gltf.scene.clone(true),materials=new Map();model.traverse(o=>{if(!o.isMesh)return;o.material=Array.isArray(o.material)?o.material.map(m=>{if(!materials.has(m))materials.set(m,responseMaterial(m,kind));return materials.get(m)}):(()=>{const m=o.material;if(!materials.has(m))materials.set(m,responseMaterial(m,kind));return materials.get(m)})()});fitResponseModel(model,fit);slot.group.add(model);slot.model=model;slot.fallback.visible=false;return true}
      catch(e){console.warn("Keeping procedural police "+kind,e);return false}
    },slot);
  }
  const vehicleModels={beetle:{file:"beetle",length:2.48},trabant:{file:"trabant",length:2.30},police:{file:"police-estate",length:2.55}};
  function bindVehicleParts(slot,model){
    slot.wheels=[];slot.steering=[];slot.brakes=[];slot.beacons=[];
    const materials=new Map();
    model.traverse(o=>{
      if(o.userData.wheel)slot.wheels.push({node:o,radius:o.userData.radius*model.scale.x});
      if(o.userData.steer)slot.steering.push(o);
      if(!o.isMesh)return;
      const bind=m=>{
        if(materials.has(m))return materials.get(m);
        if(!/^(BodyPaint|BrakeLens|BeaconLeft|BeaconRight)$/.test(m.name))return m;
        const copy=m.clone();materials.set(m,copy);
        if(m.name==="BodyPaint"){
          copy.color.set(slot.state.color);
          if(model!==slot.fallback)art.enamel(o,copy,slot.state);
        }
        if(m.name==="BrakeLens"){copy.emissive.setHex(0xff2715);slot.brakes.push(copy)}
        if(m.name.startsWith("Beacon")){copy.emissive.setHex(0x1265ff);slot.beacons.push({material:copy,left:m.name==="BeaconLeft"})}
        return copy;
      };
      o.material=Array.isArray(o.material)?o.material.map(bind):bind(o.material);
    });
    slot.materials=[...(slot.materials||[]),...materials.values()];
  }
  function installVehicleModel(slot){
    const spec=vehicleModels[slot.kind];
    return queueCityModel(()=>({x:X(slot.state.x),z:Z(slot.state.y)}),Math.hypot(1.3,spec.length)*slot.renderScale/2,async({signal}={})=>{try{
      const gltf=await loadLocalModel("./assets/models/vehicles/"+spec.file+".glb?v=20260927-cars2",signal);if(signal?.aborted||!gltf||slot.retired)return false;
      const model=gltf.scene.clone(true);fitResponseModel(model,{x:1.3,y:1.15,z:spec.length});
      // Every visible detail belongs to the GLB. Hide the complete fallback, including its lights and wheels.
      bindVehicleParts(slot,model);slot.group.add(model);slot.model=model;slot.fallback.visible=false;return true;
    }catch(error){console.warn("Keeping procedural "+slot.kind+" car",error);return false}},slot);
  }
  function makeVehicleSlot(car,kind){
    const group=new T.Group(),fallback=new T.Group(),paint=mat(kind==="police"?0xb9c2c6:car.color,.4),glass=mat(0x34444d,.25),rubber=mat(0x17191a,.8),chrome=mat(0xbac2c5,.4),red=mat(0x82251f,.35);
    paint.name=kind==="police"?"PoliceSilver":"BodyPaint";red.name="BrakeLens";
    box(1.07,.40,2.18,paint,0,.44,0,fallback);
    if(kind==="beetle"){const roof=new T.Mesh(new T.SphereGeometry(1,24,16),paint);roof.scale.set(.47,.46,.85);roof.position.set(0,.60,-.04);fallback.add(roof)}
    else box(.91,.37,kind==="police"?1.50:1.09,glass,0,.82,-.13,fallback);
    for(const side of [-1,1])for(const z of [-.72,.72]){
      const suffix=(z>0?"F":"R")+(side<0?"L":"R"),steer=new T.Group(),wheel=new T.Group();steer.position.set(side*.55,.19,z);fallback.add(steer);steer.add(wheel);
      if(z>0)steer.userData.steer=suffix;wheel.userData={wheel:suffix,radius:.19};
      const tyre=new T.Mesh(new T.CylinderGeometry(.19,.19,.14,24),rubber),hub=new T.Mesh(new T.CylinderGeometry(.105,.105,.15,16),chrome);tyre.rotation.z=hub.rotation.z=Math.PI/2;wheel.add(tyre,hub);
    }
    for(const side of [-1,1]){box(.14,.08,.025,red,side*.39,.47,-1.105,fallback);box(.16,.09,.025,chrome,side*.39,.47,1.105,fallback)}
    if(kind==="police"){
      box(.85,.055,.20,chrome,0,1.045,-.1,fallback);
      for(const side of [-1,1]){const blue=mat(0x1265dd,.22);blue.name=side<0?"BeaconLeft":"BeaconRight";box(.24,.075,.19,blue,side*.29,1.10,-.1,fallback)}
    }
    const renderScale=bridge.VEHICLE_RENDER_SCALE||1.4;group.scale.setScalar(renderScale);
    group.add(fallback);world.add(group);
    const slot={state:car,kind,group,fallback,model:null,renderScale,lastX:car.x,lastY:car.y,lastAngle:car.angle,travel:0};
    bindVehicleParts(slot,fallback);installVehicleModel(slot);return slot;
  }
  function makePoliceCarSlot(car){return makeVehicleSlot(car,"police")}
  function makeTrafficCarSlot(car){return makeVehicleSlot(car,car.kind==="beetle"?"beetle":"trabant")}
  function syncVehicleScale(slot,scale=1,crush=0){
    const base=slot.renderScale||1;
    slot.group.scale.set(base*scale*(1+crush*.82),base*scale*(1-crush*.68),base*scale*(1-crush*.3));
  }
  function vehicleRoadPitch(car){
    if(!bridge.vehicleElevation)return 0;
    const axle=105/2,c=Math.cos(car.angle),s=Math.sin(car.angle);
    return -Math.atan2(bridge.vehicleElevation(car.x+c*axle,car.y+s*axle)-bridge.vehicleElevation(car.x-c*axle,car.y-s*axle),105*S);
  }
  function syncVehicleWheels(slot){
    const car=slot.state,dx=car.x-slot.lastX,dy=car.y-slot.lastY,distance=Math.hypot(dx,dy),turn=Math.atan2(Math.sin(car.angle-slot.lastAngle),Math.cos(car.angle-slot.lastAngle));
    // Actual displacement stops wheel motion in queues/modals; respawn teleports do not spin the tyres.
    if(distance>.0001&&distance<160){
      const direction=Math.sign(dx*Math.cos(car.angle)+dy*Math.sin(car.angle))||1;
      slot.travel=(slot.travel+distance*S*direction)%10000;
      const steer=Math.max(-.42,Math.min(.42,-Math.atan(turn*1.5*(slot.renderScale||1)/(distance*S))));
      if(!Number.isFinite(car.steeringAngle))for(const node of slot.steering)node.rotation.y=steer;
    }
    // Wheel steering follows the driver, including steering at rest; the body
    // still turns only through signed travel in the simulation.
    if(Number.isFinite(car.steeringAngle))for(const node of slot.steering)node.rotation.y=-car.steeringAngle;
    for(const {node,radius} of slot.wheels)node.rotation.x=slot.travel/(radius*(slot.renderScale||1));
    for(const material of slot.brakes)material.emissiveIntensity=(car.queued||car.braking)?.8:0;
    const flash=Math.floor(performance.now()/125)%2;
    for(const {material,left} of slot.beacons)material.emissiveIntensity=car.retiring&&!car.lawPickup?0:!!flash===left?2.6:.08;
    slot.lastX=car.x;slot.lastY=car.y;slot.lastAngle=car.angle;
  }
  function removeVehicleSlot(slot){slot.retired=true;world.remove(slot.group);for(const material of slot.materials)material.dispose()}
  function makePoliceHelicopterSlot(helicopter){
    const group=new T.Group(),fallback=new T.Group(),black=mat(0x111312,.48),glass=mat(0x253038,.34);box(1.1,.72,2.05,black,0,.56,0,fallback);box(.74,.46,.72,glass,0,.65,-.88,fallback);box(.2,.18,2.35,black,0,.6,2.05,fallback);const tail=new T.Mesh(new T.ConeGeometry(.5,1.1,3),black);tail.rotation.x=Math.PI/2;tail.position.set(0,.76,3.22);fallback.add(tail);group.add(fallback);const rotor=new T.Group(),bladeGeo=new T.BoxGeometry(4.8,.035,.12),bladeA=new T.Mesh(bladeGeo,black),bladeB=bladeA.clone();bladeB.rotation.y=Math.PI/2;rotor.add(bladeA,bladeB);rotor.position.y=1.55;group.add(rotor);const beam=new T.Mesh(new T.ConeGeometry(2.35,6.4,20,1,true),new T.MeshBasicMaterial({color:0xf1e6a6,transparent:true,opacity:.1,depthWrite:false,side:T.DoubleSide}));beam.position.y=-2.85;beam.visible=false;group.add(beam);world.add(group);const slot={state:helicopter,group,fallback,model:null,rotor,beam};installResponseModel(slot,"./assets/models/police-response/black-helicopter.glb","helicopter",{x:3.55,y:1.5,z:4.65});return slot
  }
  function cityBuildingYScale(url,height,sourceHeight){
    // Authored entrance heights in tools/build-city-assets.py. Parcel fitting
    // must leave the 1.50-unit player at least .20 units of headroom.
    const doors={"municipal-office":2.1,"berlin-block":2.2,"brick-utility":2.9,"neighborhood-shop":2.35};
    const family=Object.keys(doors).find(name=>url.includes("/city-kit/"+name+".glb"));
    return Math.max(height/sourceHeight,family?1.7/doors[family]:0);
  }
  function installBuildingModel(slot,url,w,h,d){
    return queueCityModel(()=>({x:slot.group.position.x,z:slot.group.position.z}),Math.hypot(w,d)/2,async({signal}={})=>{try{
      const gltf=await loadLocalModel(url,signal);if(signal?.aborted||!gltf)return false;const model=gltf.scene.clone(true);
      const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
      if(!size.x||!size.y||!size.z)throw new Error("empty building bounds");
      const landmark=slot.building.id==="bundestag",s=Math.min(w/size.x,h/size.y,d/size.z),sx=landmark?s:w/size.x,sy=landmark?s:cityBuildingYScale(url,h,size.y),sz=landmark?s:d/size.z;
      model.scale.set(sx,sy,sz);model.position.set(-center.x*sx,-bounds.min.y*sy,-center.z*sz);
      const fronts={"municipal-office":4.17,"berlin-block":4.17,"brick-utility":3.67,"neighborhood-shop":2.67},family=Object.keys(fronts).find(name=>url.includes('/city-kit/'+name+'.glb'));
      const entranceZ=family?fronts[family]:landmark?40.9:url.includes('/german-props/')?2.71:size.z/2;
      slot.entrance={x:model.position.x,y:model.position.y+(landmark?5.4*sy:0),z:model.position.z+entranceZ*sz+.10};
      if(landmark){const apron=box(w,.07,d,M.walk,0,.035,0,slot.group);apron.userData.occlusionDecoration=true}
      if(family)art.facade(model,family,slot.building.id);
      slot.group.add(model);slot.model=model;slot.fallback.visible=false;registerMaterials(model,slot);
      if(family||url.includes('/german-props/'))art.finishBuilding(model,slot.building.id);
      if(slot.building.id==="buergeramt"&&buergeramtDoorGlow){
        // Authored municipal-office glass entrance, before its metal handles/trim.
        buergeramtDoorGlow.group.position.set(model.position.x,.85,model.position.z+4.17*sz);
        buergeramtDoorGlow.size.set(1.7*sx,2.1*sy);
        buergeramtDoorGlow.face.scale.set(buergeramtDoorGlow.size.x,buergeramtDoorGlow.size.y,1);
        buergeramtDoorGlow.group.position.y=model.position.y+1.05*sy;
      }
      if(slot.door)mountBuildingDoor(slot);if(landmark)matchKiesingerHeight();return true;
    }catch(e){console.warn("Keeping procedural building for "+slot.building.id,e);return false}},slot);
  }
  function mountBuildingDoor(slot){
    const b=slot.building,home=b.id==='jwd-home',villa=b.variant==='villa',landhaus=b.variant==='landhaus';
    if(!slot.door){
      const width=b.residential?.82:b.id==='jobcenter'?2.5:1.4,height=b.residential?STREET_DOOR_HEIGHT:b.id==='jobcenter'?2.3:2.1;
      slot.door=createLevelDoor(T,{width,height,color:b.id==='jobcenter'?0xa92327:b.residential?0x75604b:0x343b3e});slot.group.add(slot.door.group);
      slot.door.group.traverse(node=>{if(!node.material)return;const m=node.material;m.userData.baseOpacity=m.opacity;m.userData.baseTransparent=m.transparent;m.userData.baseDepthWrite=m.depthWrite;slot.materials.add(m)});
    }
    let x=(b.doorX-b.x-b.w/2)*S,z=b.h*S/2+.22;
    if(b.residential)z=b.h*S/2-(home?.6:villa?.76:landhaus?.53:.36)+.15;
    if(b.kind){x=3.1;z=b.kind==='nuclear'?2.35:1.98;}
    if(slot.entrance){x=slot.entrance.x;z=slot.entrance.z;}
    if(b.id==='buergeramt'&&slot.model&&buergeramtDoorGlow){x=buergeramtDoorGlow.group.position.x;z=buergeramtDoorGlow.group.position.z+.14;}
    slot.door.group.position.set(x,slot.entrance?.y||0,z);slot.viewBounds=new T.Box3().setFromObject(slot.group);
  }
  const coalSmoke=[],coalBelt=[];
  function installPlantModel(slot,url,fit,placements,keepColors=false,fallback=null){
    return queueCityModel(()=>({x:slot.group.position.x,z:slot.group.position.z}),Math.hypot(slot.building.w*S,slot.building.h*S)/2,async({signal}={})=>{try{
      const gltf=await loadLocalModel(url,signal);if(signal?.aborted||!gltf)return false;
      for(const p of placements){
        const model=gltf.scene.clone(true),materials=new Map();
        if(!keepColors)model.traverse(o=>{if(!o.isMesh)return;o.material=Array.isArray(o.material)?o.material.map(m=>{if(!materials.has(m))materials.set(m,grayMaterial(m,o.name));return materials.get(m)}):(()=>{const m=o.material;if(!materials.has(m))materials.set(m,grayMaterial(m,o.name));return materials.get(m)})()});
        const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
        if(!size.x||!size.y||!size.z)throw new Error("empty plant asset bounds");
        const s=Math.min(fit.x/size.x,fit.y/size.y,fit.z/size.z);model.scale.setScalar(s);model.position.set(p.x-center.x*s,p.y-bounds.min.y*s,p.z-center.z*s);slot.group.add(model);registerMaterials(model,slot);
      }
      if(fallback)fallback.visible=false;return true;
    }catch(e){console.warn("Keeping procedural power-plant asset "+slot.building.id+" / "+url,e);return false}},slot);
  }
  function powerPlant(b,i){
    const g=new T.Group(),w=b.w*S,d=b.h*S,slot={building:b,group:g,fallback:g,model:null,materials:new Set(),opacity:1};g.position.set(X(b.x+b.w/2),0,Z(b.y+b.h/2));world.add(g);buildingSlots.push(slot);
    if(b.kind==="nuclear"){
      const coolingFallback=new T.Group(),transformerFallback=new T.Group(),signFallback=new T.Group();g.add(coolingFallback,transformerFallback,signFallback);
      const tower=(x,z,h,rb,rn,rt)=>{const geo=new T.LatheGeometry([new T.Vector2(rb,0),new T.Vector2(rn,h*.62),new T.Vector2(rt,h)],24),q=new T.Mesh(geo,mat(0x85847f,.96));q.position.set(x,0,z);coolingFallback.add(q)};
      tower(-5.1,-1.35,4.8,1.42,.78,1.08);tower(-2.05,-.55,4.35,1.25,.7,.96);box(7.5,2.8,3.7,mat(0x66645f,.98),3.2,1.4,.35,g);box(7.7,.14,3.9,mat(0x8d8a82),3.2,2.87,.35,g);
      box(2.5,1.5,1.8,M.metal,2.4,.75,-2.35,transformerFallback);box(.62,.82,.5,mat(0xd1b73f),-6.4,.95,d/2+.12,signFallback);
      for(let x=-w/2+.55;x<w/2-.45;x+=1.15){box(.82,.24,.1,x%2<1?mat(0x762f29):M.cross,x,.72,d/2+.12,g);box(.1,1.25,.1,M.metal,x-.42,.62,d/2+.08,g)}
      const red=mat(0x762f29),slashA=box(5.8,.28,.14,red,3.2,1.45,2.23,g),slashB=box(5.8,.28,.14,red,3.2,1.45,2.24,g);slashA.rotation.z=.42;slashB.rotation.z=-.42;
      const l=buildingPlacard(b,w,3.2,2.42,2.28);g.add(l);registerMaterials(g,slot);
      installPlantModel(slot,powerModels.coolingTower,{x:2.8,y:4.8,z:2.8},[{x:-5.1,y:0,z:-1.35},{x:-2.05,y:0,z:-.55}],false,coolingFallback);
      installPlantModel(slot,powerModels.nuclearTransformer,{x:3.2,y:2.55,z:2.4},[{x:2.4,y:0,z:-2.35}],true,transformerFallback);
      installPlantModel(slot,powerModels.nuclearSign,{x:.62,y:1.7,z:.5},[{x:-6.4,y:0,z:d/2+.12}],true,signFallback);
    }else{
      const hall=new T.Group(),stackFallback=new T.Group();g.add(hall,stackFallback);
      box(w*.57,3.7,d*.55,mat(0x615f5a,.98),-.3,1.85,-.55,hall);box(w*.59,.15,d*.57,mat(0x8e8b83),-.3,3.78,-.55,hall);
      const stackX=5.6,stackZ=-.6,stack=new T.Mesh(new T.CylinderGeometry(.38,.52,5.15,18),mat(0x5d5953,.94));stack.position.set(stackX,2.575,stackZ);stackFallback.add(stack);
      const conveyor=box(4.4,.3,.48,M.metal,2.6,1.9,1.42,g);conveyor.rotation.z=.36;
      const lit=new T.MeshStandardMaterial({color:0xffbf57,emissive:0x9d5313,emissiveIntensity:1.8,roughness:.5});for(let x=-4.35;x<2.1;x+=1.3){box(.62,.38,.08,lit,x,1.15,1.8,g);box(.62,.38,.08,lit,x,2.05,1.8,g)}
      box(1.65,2.05,.09,M.dark,3.1,1.025,1.81,g);box(2.15,.05,1.1,M.walk,3.1,.035,2.25,g);
      for(let j=0;j<7;j++){const q=box(.25,.2,.25,M.dark,0,0,0,g);coalBelt.push({mesh:q,index:j,from:new T.Vector3(.55,1.2,1.42),to:new T.Vector3(4.65,2.65,1.42)})}
      const gateL=box(2.35,.16,.1,mat(0x31553a),-w/2+.45,.78,d/2+.13,g),gateR=box(2.35,.16,.1,mat(0x31553a),w/2-.45,.78,d/2+.13,g);gateL.rotation.y=.82;gateR.rotation.y=-.82;
      const l=buildingPlacard(b,w,3.1,2.46,1.96);g.add(l);registerMaterials(g,slot);
      installPlantModel(slot,powerModels.coalBuilding,{x:3.2,y:3.3,z:3.1},[{x:-5.95,y:0,z:-.75}]);
      installPlantModel(slot,powerModels.coalStack,{x:1.1,y:5.15,z:1.1},[{x:stackX,y:0,z:stackZ}],false,stackFallback);
      for(let j=0;j<10;j++){const m=new T.MeshBasicMaterial({color:0x1d1c1a,transparent:true,depthWrite:false}),q=new T.Mesh(new T.SphereGeometry(.38,10,7),m);g.add(q);coalSmoke.push({mesh:q,x:stackX,y:4.95,z:stackZ,index:j})}
    }
  }
  let buergeramtDoorGlow=null;
  function makeBuergeramtDoorGlow(slot,dx,z,width){
    const group=new T.Group();group.name="Bürgeramt radiant entrance";group.userData.occlusionDecoration=true;group.position.set(dx,.85,z);slot.group.add(group);
    const size=new T.Vector2(width,1.7),skin=new T.MeshStandardMaterial({color:0x080a0e,emissive:0x080a0e,emissiveIntensity:1,roughness:.3});
    const face=new T.Mesh(new T.PlaneGeometry(1,1),skin);face.scale.set(size.x,size.y,1);group.add(face);
    const glowColors=[new T.Color(0x9da9b5),new T.Color(0xff2424),new T.Color(0xffce00)],flagColors=[new T.Color(0x080a0e),new T.Color(0xdd0000),new T.Color(0xffce00)];
    const raysMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,side:T.DoubleSide,
      uniforms:{uTime:{value:0},uPulse:{value:1},uColor:{value:glowColors[2].clone()},uDoorSize:{value:size}},
      vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`
        uniform float uTime,uPulse;uniform vec3 uColor;uniform vec2 uDoorSize;varying vec2 vUv;
        void main(){
          vec2 p=(vUv-.5)*5.,q=abs(p)-uDoorSize*.5;
          float outside=length(max(q,0.)),r=length(p),angle=atan(p.y,p.x);
          float halo=exp(-outside*4.)*.55*smoothstep(-.025,.05,max(q.x,q.y));
          float spokes=pow(max(0.,cos(angle*18.+sin(uTime*.8)*.15)),14.);
          float rays=spokes*smoothstep(.04,.3,outside)*(1.-smoothstep(.9,2.45,r));
          float ripple=.72+.28*sin(r*7.-uTime*2.1);
          float alpha=(halo+rays*ripple*.65)*uPulse*(1.-smoothstep(2.3,2.5,r));
          if(alpha<.004)discard;gl_FragColor=vec4(uColor,alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`});
    const rays=new T.Mesh(new T.PlaneGeometry(5,5),raysMaterial);rays.position.z=.13;group.add(rays);
    const light=new T.PointLight(0xffce00,0,4.5,2);light.position.set(0,0,.6);group.add(light);
    // ponytail: one retained door plane, one GPU ray plane and one local light; no bloom pass, downloads or extra loop.
    buergeramtDoorGlow={slot,group,size,face,skin,rays,raysMaterial,light,glowColors,flagColors,time:0,lastTime:performance.now(),phase:2,pulse:.9};
  }
  function updateBuergeramtDoorGlow(now){
    const glow=buergeramtDoorGlow;if(!glow)return;
    const hud=bridge.getHUDState?.(),dt=Math.min(.1,Math.max(0,(now-glow.lastTime)/1000));glow.lastTime=now;
    glow.group.visible=glow.slot.group.visible&&!document.hidden&&(hud?.started??true);
    if(!glow.group.visible){glow.light.intensity=0;return}
    const reduced=amtReducedMotion.matches;
    if(!reduced&&!hud?.busy&&!window.GermanyHUD?.paused)glow.time+=dt;
    const state=buergeramtDoorRadiance(glow.time,reduced),{phase,next,blend,pulse}=state;
    glow.phase=phase;glow.pulse=pulse;
    glow.skin.color.copy(glow.flagColors[phase]).lerp(glow.flagColors[next],blend);glow.skin.emissive.copy(glow.skin.color);glow.skin.emissiveIntensity=1.2+pulse*1.6;
    const doorSkin=glow.slot.door?.skin;if(doorSkin){doorSkin.color.copy(glow.skin.color);doorSkin.emissive.copy(glow.skin.emissive);doorSkin.emissiveIntensity=glow.skin.emissiveIntensity;}
    glow.raysMaterial.uniforms.uColor.value.copy(glow.glowColors[phase]).lerp(glow.glowColors[next],blend);
    glow.raysMaterial.uniforms.uPulse.value=pulse;glow.raysMaterial.uniforms.uTime.value=reduced?0:glow.time;
    const dark=(phase===0?1-blend:next===0?blend:0);
    glow.light.color.copy(glow.raysMaterial.uniforms.uColor.value);glow.light.intensity=(.3+2.7*(1-dark))*pulse;
  }
  function residentialBuilding(b){
    const g=new T.Group(),fallback=new T.Group(),w=b.w*S,d=b.h*S,home=b.id==="jwd-home",villa=b.variant==="villa",landhaus=b.variant==="landhaus",storeys=Math.max(1,Math.min(3,b.storeys||(villa?2:1))),wallHeight=b.storeys?2.65+(storeys-1)*2.4:villa?Math.min(4.4,Math.max(3.35,b.hgt*H*.67)):landhaus?2.75:2.65,roofHeight=b.storeys?Math.min(w*.44,Math.max(.9,b.hgt*H-wallHeight)):Math.max(.9,b.hgt*H-wallHeight);
    const stucco={"jwd-fink":0xd9c8a0,"jwd-kranz":0xb2c4ba,"jwd-villa-linde":0xd6cdb7,"jwd-villa-wald":0xbdc9bb,"jwd-landhaus":0xcbad91};
    const plaster=mat(home?0xaaa18b:b.wallColor??stucco[b.id]??0xd2c5ae),roof=mat(home?0x514d42:b.roofColor??(b.id==="jwd-villa-linde"?0x62646a:landhaus?0x705444:0x884f3c)),trim=mat(home?0x655e4e:0xe7dfc9),hedge=mat(0x455b38),wood=mat(landhaus?0x526350:0x75604b),glass=mat(0xcbd6cf,.6),linen=mat(0xc7baa2);
    if(home){plaster.map=art.surface("plaster");roof.map=art.surface("iron")}
    wood.map=art.surface("wood");
    glass.map=art.surface("glass");linen.map=art.surface("cloth");trim.map=art.surface("wood");
    const owned=[plaster,roof,trim,hedge,wood,glass,linen],unit=new T.BoxGeometry(1,1,1);
    const part=(name,x,y,z,sx,sy,sz,material)=>{const mesh=new T.Mesh(unit,material);mesh.name=name;mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);fallback.add(mesh);return mesh};
    g.name=b.name||b.id;g.userData.jwdArchitecture={storeys,wallHeight,roofHeight};g.add(fallback);
    // Grounded structure/props stay within the simulation's solid rectangle.
    // The covered porch is overhead only; its open lane has no invisible posts.
    part("Foundation",0,.07,0,w,.14,d,trim);
    const recess=home?.6:villa?.76:landhaus?.53:.36;part("House walls",0,wallHeight/2,-recess/2,w,wallHeight,d-recess,plaster);
    const shape=new T.Shape();shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(0,roofHeight);shape.closePath();
    const pitched=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,steps:1}),roof);pitched.name="Pitched roof";pitched.position.set(0,wallHeight,-d/2);fallback.add(pitched);
    part("Chimney",w*.29,wallHeight+roofHeight*.67,-d*.2,.32,.92,.37,trim);
    const front=d/2-recess;
    part("Front door",0,STREET_DOOR_HEIGHT/2,front+.018,.82,STREET_DOOR_HEIGHT,.035,wood);
    part("Door handle",.27,.92,front+.06,.045,.12,.04,trim);
    function windowAt(x,y,z){
      part("Window frame",x,y,z+.028,.91,.97,.04,trim);
      part("Window glass",x,y,z+.055,.75,.8,.018,glass);
      part("Window mullion",x,y,z+.075,.045,.8,.025,trim);
      if(home){part("Shabby closed blind",x,y+.15,z+.09,.78,.52,.03,wood);for(let i=0;i<3;i++)part("Blind slat",x,y-.05+i*.15,z+.11,.78,.025,.015,trim)}
      else{part("Curtains",x-.24,y,z+.08,.17,.79,.03,linen);part("Curtains",x+.24,y,z+.08,.17,.79,.03,linen);part("Roller shutter box",x,y+.57,z+.07,.99,.15,.14,trim);part("Window sill",x,y-.53,z+.095,1.01,.09,.19,trim)}
    }
    for(const x of [-w*.29,w*.29])windowAt(x,1.68,front);
    if(b.storeys&&storeys>1){
      for(let floor=1;floor<storeys;floor++){
        for(const x of [-w*.29,w*.29])windowAt(x,1.68+floor*2.4,front);
        part("Floor cornice",0,2.65+(floor-1)*2.4,front+.07,w,.12,.14,trim);
      }
      for(const side of [-1,1]){
        part("Eaves gutter",side*(w/2-.05),wallHeight-.04,0,.09,.10,d,wood);
        part("Downpipe",side*(w/2-.09),wallHeight/2,front+.13,.065,wallHeight,.065,wood);
        for(let row=1;row<=6;row++)part("Roof tile course",side*w/2*row/7,wallHeight+roofHeight*(1-row/7)+.022,0,.055,.035,d-.04,roof).rotation.z=-side*Math.atan2(roofHeight,w/2);
      }
      part("Ridge tiles",0,wallHeight+roofHeight+.035,0,.15,.10,d,roof);
      part("Eaves cornice",0,wallHeight-.06,front+.07,w,.14,.14,trim);
    }
    if(villa){
      part("Stucco floor cornice",0,2.64,front+.075,w,.13,.15,trim);
      for(const x of [-w*.29,w*.29])windowAt(x,wallHeight-.68,front);
      const bayX=b.id==="jwd-villa-wald"?w*.29:-w*.29;
      part("Garden bay",bayX,.69,front+.27,1.04,1.38,.54,plaster);
      part("Bay window frame",bayX,1.68,front+.48,1.04,1.0,.12,trim);
      part("Bay window",bayX,1.68,front+.549,.87,.81,.02,glass);
      part("Bay mullion",bayX,1.68,front+.567,.045,.82,.015,trim);
      part("Bay ledge",bayX,1.12,front+.3,1.1,.11,.62,trim);
      const dormerY=wallHeight+roofHeight*.45,dormerX=-bayX;
      part("Dormer cheek",dormerX,dormerY+.31,front+.1,.86,.62,.77,plaster);
      part("Dormer window",dormerX,dormerY+.33,front+.494,.57,.4,.022,glass);
      part("Dormer mullion",dormerX,dormerY+.33,front+.511,.037,.42,.015,trim);
      const dormerShape=new T.Shape();dormerShape.moveTo(-.5,0);dormerShape.lineTo(.5,0);dormerShape.lineTo(0,.38);dormerShape.closePath();
      const dormerRoof=new T.Mesh(new T.ExtrudeGeometry(dormerShape,{depth:.83,bevelEnabled:false,steps:1}),roof);dormerRoof.name="Dormer roof";dormerRoof.position.set(dormerX,dormerY+.62,front-.3);fallback.add(dormerRoof);
    }else if(landhaus){
      for(const x of [-w*.29,w*.29])for(const side of [-1,1])part("Timber shutter",x+side*.48,1.68,front+.065,.13,.99,.045,wood);
      part("Landhouse gable timber",0,wallHeight+roofHeight*.34,d/2-.026,.105,roofHeight*.7,.044,wood);
      part("Landhouse eaves timber",0,wallHeight-.06,front+.06,w,.13,.08,wood);
    }
    if(home){
      part("Porch canopy",0,2.5,d/2+.75,w*.68,.14,1.95,roof);
      for(const x of [-1.3,1.3])part("Porch sign bracket",x,2.83,d/2+1.64,.065,.59,.065,trim);
      part("Roof tarpaulin patch",-w*.19,wallHeight+roofHeight*.62,-.4,1.3,.05,1.55,wood).rotation.z=Math.atan2(roofHeight,w/2);
      part("Plaster patch",-w*.37,.62,front+.021,.66,.72,.035,trim);
      part("Bare mattress",-1.38,.26,d/2-.23,1.35,.23,.42,linen);
      part("Mattress stain",-1.19,.381,d/2-.23,.43,.014,.27,wood);
      part("Empty crate",1.54,.35,d/2-.29,.62,.58,.5,wood);
      part("Crate slit",1.54,.38,d/2-.033,.47,.08,.025,M.dark);
      part("Crate lid",1.59,.67,d/2-.29,.68,.055,.53,trim).rotation.z=.13;
    }else{
      for(const side of [-1,1]){
        part("Clipped front hedge",side*w*.32,.41,d/2-.17,w*.3,.7,.32,hedge);
        part("Flower box",side*w*.29,1.12,front+.07,.93,.19,.16,wood);
        for(const offset of [-.27,0,.27])part("Geranium",side*w*.29+offset,1.27,front+.07,.15,.15,.12,roof);
      }
      if(villa||landhaus){
        for(const side of [-1,1])part("Garden gate pillar",side*.54,.49,d/2-.13,.14,.98,.22,trim);
        for(const x of [-.32,-.16,0,.16,.32])part("Garden gate rail",x,.43,d/2-.13,.025,.72,.025,wood);
        for(const y of [.19,.72])part("Garden gate crossbar",0,y,d/2-.13,.91,.03,.035,wood);
        part("Mailbox",w*.405,.9,d/2-.155,.23,.26,.18,wood);
        part("Mailbox slot",w*.405,.946,d/2-.058,.14,.025,.014,M.dark);
      }
    }
    const title=home?"JWD · DEIN ZUHAUSE":b.name||b.id,l=label(title,home?"JANZ WEIT DRAUSSEN":"",home?"#d1c3a5":"#e4dfcf"),signCanvas=l.material.map.image;
    signCanvas.width=384;signCanvas.height=home?112:80;const ink=signCanvas.getContext("2d");ink.fillStyle=home?"#d1c3a5":"#e4dfcf";ink.fillRect(0,0,signCanvas.width,signCanvas.height);ink.strokeStyle="#655e51";ink.lineWidth=3;ink.strokeRect(3,3,378,signCanvas.height-6);ink.fillStyle="#222";ink.textAlign="center";ink.textBaseline="middle";
    let titleSize=home?31:35;for(;titleSize>16;titleSize--){ink.font=`900 ${titleSize}px Arial`;if(ink.measureText(title).width<=356)break}ink.fillText(title,192,home?39:40);
    if(home){ink.font="700 26px Arial";ink.fillText("JANZ WEIT DRAUSSEN",192,81)}
    l.material.map.needsUpdate=true;l.material.map.generateMipmaps=false;l.material.map.minFilter=T.LinearFilter;l.scale.set(home?3.45:Math.min(2.45,w*.66),home?1.006:.51,1);l.position.set(0,home?3.15:2.31,home?d/2+1.77:front+(b.id.startsWith('kk-')?.24:.095));l.userData.occlusionDecoration=true;l.userData.jwdText=home?"JWD · DEIN ZUHAUSE / JANZ WEIT DRAUSSEN":title;l.raycast=()=>{};g.add(l);
    // One native instance batch per house/material keeps the six-house street
    // inexpensive while preserving exact geometry for the normal sightline ray.
    const batches=new Map();for(const mesh of fallback.children)if(mesh.geometry===unit){if(!batches.has(mesh.material))batches.set(mesh.material,[]);batches.get(mesh.material).push(mesh)}
    for(const [material,parts] of batches)if(parts.length>1){const batch=new T.InstancedMesh(unit,material,parts.length);batch.name="Residential details";batch.userData.jwdParts=parts.map(part=>part.name);parts.forEach((part,i)=>{part.updateMatrix();batch.setMatrixAt(i,part.matrix);fallback.remove(part)});batch.computeBoundingBox();batch.computeBoundingSphere();fallback.add(batch)}
    g.position.set(X(b.x+b.w/2),0,Z(b.y+b.h/2));world.add(g);
    const sourceSign=l.material,slot={building:b,group:g,fallback,label:l,model:null,materials:new Set(),opacity:1};buildingSlots.push(slot);registerMaterials(g,slot);sourceSign.dispose();
    // registerMaterials owns per-building copies; the temporary palette can retire.
    for(const material of owned)material.dispose();l.userData.jwdSign=true;
  }
  function building(b,i){
    if(b.model){regionalBuilding(b);return}
    if(b.residential){residentialBuilding(b);return}
    if(b.kind){powerPlant(b,i);return}
    if(b.id==="jobcenter"){
      const built=createJobcenterBuilding(T,b.w*S,b.h*S,b.hgt*H),g=built.group;
      g.position.set(X(b.x+b.w/2),0,Z(b.y+b.h/2));world.add(g);
      const slot={building:b,group:g,fallback:g,label:built.label,model:null,materials:new Set(),opacity:1};buildingSlots.push(slot);registerMaterials(g,slot);
      for(const material of built.materials)material.dispose();return;
    }
    const g=new T.Group(),fallback=new T.Group(),w=b.w*S,d=b.h*S;
    if(b.id==="rathaus"||b.id==="post"){
      const model=art.landmark(b.id,w,d),label=buildingPlacard(b,w,0,2.48,d/2+.065);
      g.add(model,label);g.position.set(X(b.x+b.w/2),0,Z(b.y+b.h/2));world.add(g);
      fallback.visible=false;
      const slot={building:b,group:g,fallback,label,model,entrance:model.userData.entrance,materials:new Set(),opacity:1};
      const original=label.material;buildingSlots.push(slot);registerMaterials(g,slot);original.dispose();
      return;
    }
    const h=Math.max(2.8,b.hgt*H),shop=b.id==="krugers-kugellager",cols=[0x65645f,0x706f69,0x5c5d59,0x7a7871],bm=mat(shop?0xe8dac3:cols[i%cols.length],.98);
    g.add(fallback);box(w,h,d,bm,0,h/2,0,fallback);box(w*1.03,.16,d*1.03,mat(shop?0xf36b17:0x89877f),0,h+.08,0,fallback);
    const dx=(b.doorX-(b.x+b.w/2))*S;box(Math.min(1.3,w*.18),1.7,.1,M.dark,dx,.85,d/2+.06,fallback);
    if(shop){box(w*.98,.6,.12,mat(0xd72b67),0,2.10,d/2+.08,fallback);box(w*.98,.11,.64,mat(0xffe2b5),0,1.80,d/2+.30,fallback)}
    else box(Math.min(2,w*.32),.1,.62,mat(0xaaa69b),dx,1.82,d/2+.28,fallback);
    const cn=Math.max(2,Math.min(7,Math.floor(w/1.25))),rn=Math.max(2,Math.min(5,Math.floor(h/1.05)));
    for(let r=0;r<rn;r++)for(let c=0;c<cn;c++)box(.48,.31,.04,shop?M.dark:M.win,-w*.41+c*(w*.82/Math.max(1,cn-1)),.9+r*Math.max(.64,(h-1.6)/Math.max(1,rn-1)),d/2+.025,fallback);
    const l=shop?bearingShopSign(w,d):buildingPlacard(b,w,dx,2.23,d/2+.22);g.add(l);g.position.set(X(b.x+b.w/2),0,Z(b.y+b.h/2));world.add(g);
    const slot={building:b,group:g,fallback,label:l,model:null,materials:new Set(),opacity:1};
    if(["buergeramt","hausverwaltung","finanzamt","stadtbild","auslaender"].includes(b.id))slot.lightWindow=daylight.window;
    buildingSlots.push(slot);registerMaterials(g,slot);
    if(b.id==="buergeramt")makeBuergeramtDoorGlow(slot,dx,d/2+.12,Math.min(1.3,w*.18));
    const url=buildingModels[b.id]||cityModelUrl("municipal-office");installBuildingModel(slot,b.id==="bundestag"?url+"?v=20260926-city1":url,w,h,d);
  }
  // The unplayable gap behind the rail loop gives the station camera room
  // to turn. Paint the water once, without a reflection pass or a new file.
  const canal=new T.Group(),canalBounds=new T.Box3();
  function buildCanal(){
    const bank=Z(0),width=225,surface=document.createElement('canvas');
    surface.width=512;surface.height=256;
    const c=surface.getContext('2d'),wash=c.createLinearGradient(0,0,0,256);
    wash.addColorStop(0,'#253b40');wash.addColorStop(.52,'#678489');wash.addColorStop(.94,'#506c70');wash.addColorStop(1,'#25383a');
    c.fillStyle=wash;c.fillRect(0,0,512,256);
    let seed=127;
    const sample=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const reflections=['#bd8b76','#b69276','#d7d0bc','#965a50','#d7b373'];
    for(let i=0;i<2200;i++){
      const x=sample()*512,y=sample()*256;
      c.globalAlpha=.05+sample()*.3;
      c.fillStyle=sample()<.8-y/160?reflections[Math.floor(x*5/512)]:sample()<.55?'#c7dee1':'#28424a';
      c.fillRect(x,y,2+sample()*26,.5+sample()*1.5);
    }
    const map=new T.CanvasTexture(surface);map.colorSpace=T.SRGBColorSpace;
    map.wrapS=T.RepeatWrapping;map.repeat.x=6;
    const water=mat(0xffffff,.52);water.map=map;
    canal.add(plane(width,21,water,0,bank-10.5,-.49),plane(width,17,M.walk,0,bank-29.5,0));
    staticBoxes('Quay wall',M.wall,[-21,0].map(z=>[0,-.29,bank+z,width,.58,.24]),canal);
    staticBoxes('Quay coping',M.border,[-21,-.18].map(z=>[0,.045,bank+z,width,.09,.36]),canal);
    const moorings=[];
    for(let x=-110;x<=110;x+=5){
      moorings.push([x,.22,bank-21.4,.22,.44,.22],[x,.44,bank-21.4,.36,.1,.36]);
    }
    staticBoxes('Mooring posts',M.dark,moorings,canal);
    canalBounds.setFromObject(canal);world.add(canal);
  }
  // A single, texture-free draw per lot, even before its Blender mesh arrives.
  const regionalFamilies=new Map(),regionalCube=new T.BoxGeometry(1,1,1);
  function regionalBuilding(b){
    const group=new T.Group(),sideways=b.turn%2;
    const w=(sideways?b.h:b.w)*S,d=(sideways?b.w:b.h)*S,h=b.height*S;
    group.position.set(X(b.x+b.w/2),0,Z(b.y+b.h/2));world.add(group);
    const floors=Math.max(1,Math.floor(h/2.5)),bays=Math.max(2,Math.floor(w/1.5));
    const fallback=new T.InstancedMesh(regionalCube,new T.MeshStandardMaterial({roughness:.9}),2+2*floors*bays);
    const matrix=new T.Matrix4(),color=new T.Color();
    let index=0;
    function block(x,y,z,a,c,e,tint){
      fallback.setMatrixAt(index,matrix.makeScale(a,c,e).setPosition(x,y,z));
      fallback.setColorAt(index++,color.setHex(tint));
    }
    block(0,h*.45,0,w,h*.9,d-.08,[0x9b6c53,0xab9b82,0xd1bb93,0xaa8772][b.model.length%4]);
    block(0,h*.95,0,w,h*.1,d,0x535257);
    for(const side of [-1,1])for(let i=0;i<floors;i++)for(let j=0;j<bays;j++){
      block(w*((j+.5)/bays-.5),h*(i+.48)/floors,side*(d/2-.035),w*.53/bays,h*.45/floors,.06,0x37484e);
    }
    fallback.rotation.y=b.turn*Math.PI/2;
    group.add(fallback);
    const slot={building:b,group,fallback,model:null,materials:new Set(),opacity:1};
    buildingSlots.push(slot);
    const source=fallback.material;
    registerMaterials(group,slot);source.dispose();
    if(!regionalFamilies.has(b.model))regionalFamilies.set(b.model,[]);
    regionalFamilies.get(b.model).push(slot);
  }
  function streamRegionalBuildings(){
    for(const [name,sites] of regionalFamilies){
      // A repeated terrace takes just one admission, download and decode.
      const nearest=(x,z)=>{
        let closest=null,distance=Infinity;
        for(const {group:{position:p}} of sites){
          const d=(p.x-x)**2+(p.z-z)**2;
          if(d<distance){distance=d;closest=p}
        }
        return closest;
      };
      // Continue the northern skyline beyond the tracks. No playable parcel,
      // collision body or door exists outside the rail loop. Leave room
      // for the camera to swing behind a speaker on the northern platform.
      const quay=[],index=['buddenbrookhaus','stadtwaage','jan-bouman-haus','alter-schwede','goethe-haus'].indexOf(name);
      if(index>=0)for(let i=index;i<30;i+=5){
        const x=(i-14.5)*7.5,z=Z(0)-25;
        quay.push(new T.Box3(new T.Vector3(x-3.7,0,z-11),new T.Vector3(x+3.7,16,z)));
      }
      queueCityModel(nearest,8,async({signal}={})=>{
        const file='./assets/models/regional/'+name+'.glb?v=1';
        const gltf=await loadLocalModel(file,signal);
        if(!gltf||signal?.aborted)return false;
        const bounds=new T.Box3().setFromObject(gltf.scene);
        const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
        if(!size.y||!size.x||!size.z)return false;
        for(const parcel of quay){
          // Reuse the same single mesh, material and geometry. Three culls
          // these meshes individually as the player travels along the rail.
          const house=gltf.scene.children[0].clone(),s=7.36/size.x;
          house.scale.multiplyScalar(s);
          house.position.sub(center).multiplyScalar(s);
          house.position.add(new T.Vector3(parcel.max.x-3.7,size.y*s/2,parcel.max.z-size.z*s/2));
          house.updateMatrix();house.matrixAutoUpdate=false;world.add(house);
        }
        for(const slot of sites){
          const model=gltf.scene.clone(true),b=slot.building,scale=b.height*S/size.y;
          model.scale.setScalar(scale);
          model.rotation.y=b.turn*Math.PI/2;
          model.position.set(-center.x,-bounds.min.y,-center.z).multiplyScalar(scale).applyQuaternion(model.quaternion);
          slot.group.add(model);slot.model=model;
          const shell=slot.fallback;
          shell.visible=false;slot.group.remove(shell);shell.dispose();
          slot.materials.delete(shell.material);shell.material.dispose();
          registerMaterials(model,slot);
        }
        return true;
      },{deferred:true,sites,quay});
    }
  }
  function buildCityBlocks(){
    bridge.buildings.forEach(building);
    for(const slot of buildingSlots)if(!slot.building.model)mountBuildingDoor(slot);
    streamRegionalBuildings();buildCanal();
  }
  if(!amtDirectRoute)buildCityBlocks();

  const bannerMaterials=new Map(),landmarkBanners=[];
  function landmarkBanner(kind,parent,w,h,x,y,z,turn=0){
    if(!bannerMaterials.has(kind)){
      const c=document.createElement("canvas"),wide=kind==="price",cdu=kind.startsWith("cdu");c.width=wide?1536:cdu?512:768;c.height=wide?320:cdu?768:512;
      const ctx=c.getContext("2d"),cw=c.width,ch=c.height;
      ctx.fillStyle=wide?"#ecd272":cdu?"#eee9dc":"#ae2528";ctx.fillRect(0,0,cw,ch);ctx.textAlign="center";ctx.textBaseline="middle";
      if(cdu){
        ctx.fillStyle="#20231f";ctx.font="900 178px Arial, sans-serif";ctx.fillText("CDU",cw/2,ch*.43,cw-56);
        ["#20231f","#b72429","#e4b63c"].forEach((color,i)=>{ctx.fillStyle=color;ctx.fillRect(52,ch*.66+i*21,cw-104,21)});
        if(kind==="cdu-history"){ctx.fillStyle="#20231f";ctx.font="700 47px Arial, sans-serif";ctx.fillText("AB 1948",cw/2,ch*.86)}
      }else if(kind==="reich-1933-1945"){
        // Historical flag: co-official from March 1933; sole national flag from September 1935.
        ctx.fillStyle="#f5efe4";ctx.beginPath();ctx.arc(cw/2,230,162,0,Math.PI*2);ctx.fill();
        ctx.save();ctx.translate(cw/2,230);ctx.rotate(Math.PI/4);ctx.fillStyle="#171817";
        for(let i=0;i<4;i++){ctx.fillRect(-18,-110,36,128);ctx.fillRect(-18,-110,96,36);ctx.rotate(Math.PI/2)}ctx.restore();
        ctx.fillStyle="#eee9dc";ctx.fillRect(0,458,cw,54);ctx.fillStyle="#20231f";ctx.font="700 40px Arial, sans-serif";ctx.fillText("1933–1945",cw/2,486);
      }else{
        const copy=bridge.goerlitzerPark.priceFlag;
        ctx.fillStyle="#fff000";ctx.fillRect(0,0,cw,ch);
        ctx.strokeStyle="#ec1424";ctx.lineWidth=18;ctx.strokeRect(13,13,cw-26,ch-26);
        // Cheap sale-sticker stripes, oversized price, and a crooked party-logo badge.
        ctx.save();ctx.beginPath();ctx.rect(24,24,cw-48,ch-48);ctx.clip();ctx.strokeStyle="#ec1424";ctx.lineWidth=14;
        for(let x=-ch;x<cw+ch;x+=50){ctx.beginPath();ctx.moveTo(x,24);ctx.lineTo(x+36,60);ctx.moveTo(x,ch-60);ctx.lineTo(x+36,ch-24);ctx.stroke()}ctx.restore();
        ctx.font="italic 900 178px Arial, sans-serif";ctx.lineJoin="round";ctx.lineWidth=14;ctx.strokeStyle="#fff";ctx.strokeText(copy.amount,565,172,1060);ctx.lineWidth=5;ctx.strokeStyle="#211c17";ctx.strokeText(copy.amount,565,172,1060);ctx.fillStyle="#ec1424";ctx.fillText(copy.amount,565,172,1060);
        ctx.save();ctx.translate(1318,160);ctx.rotate(-.07);ctx.fillStyle="#fff";ctx.fillRect(-176,-92,352,184);ctx.strokeStyle="#211c17";ctx.lineWidth=5;ctx.strokeRect(-176,-92,352,184);ctx.fillStyle="#151518";ctx.font="italic 900 102px Arial, sans-serif";ctx.fillText("CDU",0,0,290);ctx.restore();
      }
      const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
      if(wide){let logo;queueCityAsset(()=>({x:X(bridge.goerlitzerPark.x+bridge.goerlitzerPark.w/2),z:Z(bridge.goerlitzerPark.y+bridge.goerlitzerPark.h/2)}),Math.hypot(bridge.goerlitzerPark.w*S,bridge.goerlitzerPark.h*S)/2,async({signal}={})=>{
        try{logo=await loadTextureImage(bridge.goerlitzerPark.priceFlag.logo,signal);if(signal?.aborted)return false;ctx.save();ctx.translate(1318,160);ctx.rotate(-.07);ctx.fillStyle="#fff";ctx.fillRect(-170,-86,340,172);ctx.drawImage(logo,-166,-48,332,96);ctx.restore();texture.needsUpdate=true;return true}catch{return false}
      })}
      bannerMaterials.set(kind,new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));
    }
    const geometry=new T.PlaneGeometry(w,h,12,6),positions=geometry.attributes.position,uv=geometry.attributes.uv;
    for(let i=0;i<positions.count;i++)positions.setZ(i,Math.sin(uv.getX(i)*Math.PI*3)*Math.sin(uv.getY(i)*Math.PI)*Math.min(.12,w*.045));geometry.computeVertexNormals();
    const mesh=new T.Mesh(geometry,bannerMaterials.get(kind));mesh.name=kind+" banner";mesh.position.set(x,y,z);mesh.rotation.y=turn;parent.add(mesh);landmarkBanners.push({kind,mesh});return mesh;
  }
  function matchKiesingerHeight(){
    const landmark=buildingSlots.find(s=>s.building.id==="bundestag");if(!kiesingerMonument||!landmark)return;
    const target=new T.Box3().setFromObject(landmark.model||landmark.fallback);
    kiesingerMonument.scale.setScalar(1);
    const bounds=new T.Box3().setFromObject(kiesingerMonument);
    kiesingerMonument.scale.setScalar((target.max.y-target.min.y)/bounds.max.y);
  }
  function makeKiesingerMemorial(site){
    if(!site)return;
    const g=new T.Group(),granite=mat(0x77736b,.96),stone=mat(0xb5ada0,.93),shadow=mat(0x4b4a45,.98),gold=new T.MeshStandardMaterial({color:0xb3965b,metalness:.45,roughness:.59});
    // The entire apron fits inside the reserved 350 × 300 world-unit parcel.
    box(6.9,.16,5.85,shadow,X(site.x),.08,Z(site.y));
    box(6.48,.28,5.4,granite,0,.3,0,g);
    box(5.95,.32,4.92,stone,0,.6,0,g);
    box(4.25,.22,3.2,shadow,0,.87,-.13,g);
    box(3.88,2.55,2.83,granite,0,2.25,-.13,g);
    box(4.3,.24,3.24,stone,0,3.65,-.13,g);
    box(3.66,.42,2.72,shadow,0,3.98,-.13,g);
    box(3.48,.12,2.6,gold,0,4.24,-.13,g);
    for(const x of [-1.84,1.84]){
      box(.11,2.22,.1,stone,x,2.25,1.34,g);
      box(.2,.18,.21,gold,x,3.4,1.36,g);
    }
    for(const x of [-2.76,2.76]){
      box(.68,.22,.68,granite,x,.82,-1.94,g);
      const shaft=new T.Mesh(new T.CylinderGeometry(.23,.29,5.58,10),stone);shaft.position.set(x,3.72,-1.94);g.add(shaft);
      box(.78,.3,.78,stone,x,6.61,-1.94,g);
      box(.9,.1,.9,gold,x,6.83,-1.94,g);
    }
    box(6.3,.36,.55,stone,0,7.15,-1.94,g);
    box(6.42,.09,.64,gold,0,7.39,-1.94,g);

    const hologram=createDenkmalHologram(T,g,bridge.denkmalProfiles);
    box(3.22,1.55,.08,shadow,0,2.33,1.34,g);
    for(const profile of bridge.denkmalProfiles){
      queueCityAsset(()=>({x:X(site.x),z:Z(site.y)}),4,async({signal}={})=>{
        if(modelLoader){
          const gltf=await loadLocalModel("./assets/models/denkmal/"+profile.id+".glb?v=20261216-denkmal",signal);
          if(signal?.aborted)return false;
          if(gltf&&hologram.setBust(profile.id,gltf.scene))return true;
        }
        const image=await loadTextureImage("./assets/memorial-portraits/"+(profile.portraitFile??profile.id+".jpg"),signal);
        if(signal?.aborted)return false;
        hologram.setPortrait(profile.id,image);
        return true;
      });
    }
    for(const x of [-2.85,2.85]){
      box(.045,3.95,.045,gold,x,.9+3.95/2,1.55,g);box(1.52,.055,.055,gold,x,4.62,1.55,g);
      landmarkBanner("cdu-history",g,1.42,2.5,x,3.34,1.61);
    }
    box(2.58,.055,.055,gold,0,4.88,1.68,g);landmarkBanner("reich-1933-1945",g,2.5,1.67,0,4.01,1.74);
    g.position.set(X(site.x),0,Z(site.y));world.add(g);kiesingerMonument=g;matchKiesingerHeight();
    return hologram;
  }
  const denkmal=makeKiesingerMemorial(bridge.kiesingerMemorial);

  const signSlots=[];
  function registerStreetSign(group){
    group.updateWorldMatrix(true,false);
    const slot={group,materials:new Set(),opacity:1};
    registerMaterials(group,slot);signSlots.push(slot);
  }
  function makeGoerlitzerPark(site){
    if(!site)return;
    const g=new T.Group();g.name="Görlitzer Park · satirical security miniature";g.position.set(X(site.x+site.w/2),0,Z(site.y+site.h/2));world.add(g);
    const w=site.w*S,d=site.h*S,steel=mat(0x414b46,.58),concrete=mat(0x8e8e83),olive=mat(0x60664d),sand=mat(0xb4a887),grass=mat(0x657353),water=mat(0x536d68,.38),yellow=mat(0xcdb55b),lamp=new T.MeshBasicMaterial({color:0xffefbc});
    // The repeated security structure is one instance batch per material; wire is one line batch.
    const batches=new Map(),dummy=new T.Object3D(),segments=[],barbs=[],up=new T.Vector3(0,1,0);
    function save(material){dummy.updateMatrix();if(!batches.has(material))batches.set(material,[]);batches.get(material).push(dummy.matrix.clone())}
    function block(material,x,y,z,bw,bh,bd,turn=0){dummy.position.set(x,y,z);dummy.scale.set(bw,bh,bd);dummy.rotation.set(0,turn,0);save(material)}
    function brace(ax,ay,az,bx,by,bz,thickness=.075){const direction=new T.Vector3(bx-ax,by-ay,bz-az);dummy.position.set((ax+bx)/2,(ay+by)/2,(az+bz)/2);dummy.scale.set(thickness,direction.length(),thickness);dummy.quaternion.setFromUnitVectors(up,direction.normalize());save(steel)}
    function line(target,a,b){target.push(...a,...b)}
    function sign(lines,bw,bh,x,y,z,background="#d9d2b9",foreground="#252a25"){
      const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=Math.round(1024*bh/bw);const ctx=canvas.getContext("2d"),ch=canvas.height;
      ctx.fillStyle=background;ctx.fillRect(0,0,1024,ch);ctx.strokeStyle=foreground;ctx.lineWidth=14;ctx.strokeRect(10,10,1004,ch-20);ctx.fillStyle=foreground;ctx.textAlign="center";
      const step=(ch-38)/lines.length;lines.forEach((text,i)=>{ctx.font=`${i===0?900:800} ${Math.min(i===0?70:63,step*.74)}px Arial, sans-serif`;ctx.fillText(text,512,26+step*(i+.65),950)});
      const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
      // A reverse angle can look through either side of the board. Give the
      // plate and backing one fade, independent of the batched park fence.
      const board=new T.Group();board.position.set(x,y,z);g.add(board);
      const face=new T.MeshBasicMaterial({map:texture});
      board.add(new T.Mesh(new T.PlaneGeometry(bw,bh),face));
      box(bw+.12,bh+.12,.1,steel,0,0,-.06,board);
      registerStreetSign(board);face.dispose();
    }
    block(grass,0,.035,0,w-.5,.06,d-.5);
    // The only lawn inspector allowed inside the already sealed park.
    const zwerg=art.lawn(true);zwerg.position.set(1.75,.065,2.83);g.add(zwerg);
    block(sand,0,.073,1.6,w-3.3,.035,.63);block(sand,-2.55,.074,-.15,.63,.038,d-3.7);block(sand,2.7,.073,-2.05,5.5,.035,.55,-.15);
    // The shallow Görli Loch, pond, and empty benches remain visibly a miniature public park.
    const hollow=new T.Mesh(new T.LatheGeometry([new T.Vector2(1.9,.08),new T.Vector2(1.65,.4),new T.Vector2(1.35,.36),new T.Vector2(.8,.1),new T.Vector2(0,.09)],40),grass);hollow.position.set(.75,0,-.65);g.add(hollow);
    const bowl=new T.Mesh(new T.LatheGeometry([new T.Vector2(1.31,.36),new T.Vector2(.72,.105),new T.Vector2(0,.095)],36),sand);bowl.position.copy(hollow.position);g.add(bowl);
    const pond=new T.Mesh(new T.CircleGeometry(.95,32),water);pond.rotation.x=-Math.PI/2;pond.scale.set(1.35,.65,1);pond.position.set(-4.6,.085,-.75);g.add(pond);
    for(const [x,z] of [[-3.9,2.12],[3.7,1.95]]){block(olive,x,.47,z,1.3,.12,.44);block(olive,x,.79,z-.21,1.3,.52,.1);for(const offset of [-.46,.46])block(steel,x+offset,.25,z,.07,.46,.35)}
    const sides=[[-w/2+.43,-d/2+.43,w/2-.43,-d/2+.43],[w/2-.43,-d/2+.43,w/2-.43,d/2-.43],[w/2-.43,d/2-.43,-w/2+.43,d/2-.43],[-w/2+.43,d/2-.43,-w/2+.43,-d/2+.43]];
    for(const inset of [0,.72])for(let side=0;side<4;side++){
      const source=sides[side],a=new T.Vector3(source[0]-Math.sign(source[0])*inset,0,source[1]-Math.sign(source[1])*inset),b=new T.Vector3(source[2]-Math.sign(source[2])*inset,0,source[3]-Math.sign(source[3])*inset),delta=b.clone().sub(a),length=delta.length(),tangent=delta.clone().normalize(),normal=new T.Vector3(-tangent.z,0,tangent.x),height=inset?2.96:3.54;
      const point=(t,y)=>[a.x+tangent.x*t,y,a.z+tangent.z*t];
      block(concrete,(a.x+b.x)/2,.23,(a.z+b.z)/2,side%2?.3:length,.42,side%2?length:.3);
      const count=Math.ceil(length/1.65);
      for(let i=0;i<=count;i++){const t=i/count*length,[x,,z]=point(t,0);block(steel,x,height/2,z,.12,height,.12);brace(x,height-.12,z,x+normal.x*.26,height+.31,z+normal.z*.26,.07);if(i<count&&i%2===0)brace(x,.48,z,...point(Math.min(length,t+length/count),height-.25),.055)}
      for(const y of [.52,1.65,height-.16])brace(...point(0,y),...point(length,y),.06);
      // Clipped diagonal strands form a real open diamond mesh, not an opaque wall.
      const bottom=.45,top=height-.12,span=top-bottom;
      for(const slope of [-1,1])for(let origin=-span;origin<length+span;origin+=.29){const lo=Math.max(0,slope>0?-origin:origin-length),hi=Math.min(span,slope>0?length-origin:origin);if(hi>lo)line(segments,point(origin+slope*lo,bottom+lo),point(origin+slope*hi,bottom+hi))}
      const turns=Math.round(length/.48),curve=new T.Curve();curve.getPoint=t=>{const angle=t*turns*Math.PI*2,r=.27;return new T.Vector3(a.x+delta.x*t+normal.x*Math.cos(angle)*r,height+.21+Math.sin(angle)*r,a.z+delta.z*t+normal.z*Math.cos(angle)*r)};
      const coil=new T.Mesh(new T.TubeGeometry(curve,turns*12,.027,4,false),steel);coil.name="Coiled razor wire";g.add(coil);
      for(let i=0;i<=turns*3;i++){const t=i/(turns*3),p=curve.getPoint(t),offset=.11;line(barbs,[p.x-tangent.x*offset,p.y-offset,p.z-tangent.z*offset],[p.x+tangent.x*offset,p.y+offset,p.z+tangent.z*offset]);line(barbs,[p.x-normal.x*offset,p.y+offset,p.z-normal.z*offset],[p.x+normal.x*offset,p.y-offset,p.z+normal.z*offset])}
    }
    // Four absurdly tall watchtowers dwarf the tiny lawn. All feet stay inside the sealed footprint.
    for(const [x,z] of [[-w/2+1.2,-d/2+1.2],[w/2-1.2,-d/2+1.2],[-w/2+1.2,d/2-1.2],[w/2-1.2,d/2-1.2]]){
      block(concrete,x,.22,z,1.6,.44,1.6);
      for(const dx of [-.51,.51])for(const dz of [-.51,.51])block(steel,x+dx,2.05,z+dz,.13,3.9,.13);
      for(const dz of [-.51,.51]){brace(x-.51,.44,z+dz,x+.51,3.85,z+dz,.09);brace(x+.51,.44,z+dz,x-.51,3.85,z+dz,.09)}
      block(steel,x,3.92,z,1.65,.2,1.65);block(olive,x,4.45,z,1.46,.9,1.46);block(M.win,x,5.08,z,1.38,.44,1.38);block(olive,x,5.46,z,1.65,.24,1.65);block(steel,x,5.66,z,1.86,.16,1.86);
      for(const dx of [-.67,.67])for(const dz of [-.67,.67])block(steel,x+dx,5.1,z+dz,.075,.61,.075);
      block(steel,x,6.08,z,.045,.74,.045);block(yellow,x,6.38,z,.16,.14,.16);
      // Floodlamp bars and CCTV housings use unlit lenses, without adding per-tower shadow lights.
      block(steel,x,5.69,z+.9,1.1,.075,.1);
      for(const dx of [-.35,.35]){block(steel,x+dx,5.59,z+.94,.46,.28,.25);block(lamp,x+dx,5.59,z+1.072,.37,.17,.025)}
      block(steel,x+.77,4.74,z+.64,.34,.065,.07);block(M.cross,x+.84,4.78,z+.77,.18,.16,.36);block(M.dark,x+.84,4.78,z+.958,.12,.11,.024);
      for(let rung=0;rung<11;rung++)line(segments,[x-.22,.47+rung*.31,z+.59],[x+.22,.47+rung*.31,z+.59]);brace(x-.23,.43,z+.59,x-.23,3.8,z+.59,.05);brace(x+.23,.43,z+.59,x+.23,3.8,z+.59,.05);
    }
    const front=d/2-.4;
    for(const x of [-1.33,1.33]){block(concrete,x,1.85,front,.3,3.7,.45);block(yellow,x,1.16,front+.24,.31,.64,.045);block(M.dark,x,1.18,front+.266,.32,.15,.014)}
    for(const y of [.48,1.85,3.28])block(steel,0,y,front,2.52,.13,.16);for(const x of [-1.2,0,1.2])block(steel,x,1.88,front,.1,2.8,.16);
    brace(-1.17,.55,front+.07,1.17,3.23,front+.07,.1);brace(1.17,.55,front+.075,-1.17,3.23,front+.075,.1);
    const chain=new T.InstancedMesh(new T.TorusGeometry(.11,.032,5,10),steel,9);chain.name="Chained shut gate";
    for(let i=0;i<9;i++){dummy.position.set((i-4)*.17,1.58+Math.abs(i-4)*.055,front+.2);dummy.scale.set(.8,1.3,1);dummy.rotation.set(0,i%2?Math.PI/2:0,Math.PI/2);dummy.updateMatrix();chain.setMatrixAt(i,dummy.matrix)}g.add(chain);block(yellow,0,1.43,front+.23,.24,.3,.13);
    for(const x of [-2.9,2.9])block(steel,x,4,-front,.07,1.5,.07);
    sign(["GÖRLITZER PARK","SICHERHEITSZONE · ZUTRITT VERBOTEN"],6.4,.86,0,4.6,-front+.16);
    for(const x of [-4.3,4.3])sign(["ZUTRITT VERBOTEN","PARK BENUTZEN: UNTERSAGT"],2.7,.81,x,1.93,front+.1,"#d0b85d");
    // Keep the advertising below the razor wire so the camera can see the park.
    for(const x of [-6.15,-1.25])landmarkBanner("cdu",g,.65,1,x,2.6,front+.29);
    const priceTag=landmarkBanner("price",g,3.8,.79,-3.7,2.6,front+.29);priceTag.rotation.z=-.18;
    const plaqueX=(site.plaqueX-site.x-site.w/2)*S,plaqueZ=(site.plaqueY-site.y-site.h/2)*S;
    for(const x of [plaqueX-2.35,plaqueX+2.35])block(steel,x,1.18,plaqueZ-.15,.1,2.36,.1);
    sign(["GÖRLITZER PARK",...(site.signLines||[]),"KOSTEN & KLÜNGEL? · E: AKTEN"],5.6,2.42,plaqueX,2.35,plaqueZ,"#f1ecdc","#171b18");
    for(const [material,matrices] of batches){const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),material,matrices.length);mesh.name="Park security structure";matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.computeBoundingSphere();g.add(mesh)}
    for(const [positions,color,name] of [[segments,0x77837a,"Double chain mesh fence"],[barbs,0xafb7a6,"Razor wire barbs"]]){const geometry=new T.BufferGeometry();geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));const mesh=new T.LineSegments(geometry,new T.LineBasicMaterial({color}));mesh.name=name;g.add(mesh)}
  }
  makeGoerlitzerPark(bridge.goerlitzerPark);

  // The old passable perimeter is a low edging. Stop the slats short of
  // both ends of the diagonal path, including the width of the paving.
  function fence(r){
    const parts=[],x0=X(r.x),x1=X(r.x+r.w),z0=Z(r.y),z1=Z(r.y+r.h);
    function run(start,end,fixed,across){
      const length=end-start,count=Math.round(length/.22);
      const put=(u,y,v,w,h,d)=>parts.push(across?[u,y,v,w,h,d]:[v,y,u,d,h,w]);
      for(const y of [.088,.204])put((start+end)/2,y,fixed,length,.048,.045);
      for(let i=0;i<count;i++)put(start+(i+.5)*length/count,.158,fixed+.043,.113,.316,.044);
    }
    const halfGap=pp.width*S/Math.sqrt(2)+.18;
    run(x0,X(pp.x2)-halfGap,z0,true);run(X(pp.x2)+halfGap,x1,z0,true);
    run(x0,X(pp.x1)-halfGap,z1,true);
    run(z0,z1,x0,false);run(z0,z1-halfGap,x1,false);
    staticBoxes("Weißer Gartenzaun",mat(0xfffdf5),parts);
  }
  fence(bridge.policeGarden);
  // Use each road's already-offset coordinates: the old raw-city lamp list missed the rail gutter.
  const lampSlots=[],lampGlass=mat(0xb2b1a2,.35);
  lampGlass.name="lamp-glass";
  function lightStreetlamp(model){
    if(!detailPropLoader)art.dress(model,"streetlamp");
  }
  bridge.roads.filter(r=>r.w>r.h&&!r.localOnly).forEach((r,row)=>[700,1450,2800,4050,5200,6750,8300].filter((_,i)=>row===0||i!==1).forEach(x=>{
    const g=new T.Group(),fallback=new T.Group(),p=new T.Mesh(new T.CylinderGeometry(.04,.05,2.5,8),M.metal);p.position.y=1.25;fallback.add(p);box(.45,.05,.05,M.metal,.12,2.4,0,fallback);
    box(.22,.075,.16,lampGlass,.24,2.34,0,fallback);
    g.add(fallback);g.position.set(X(r.x+x),0,Z(r.y-sidewalk*.72));world.add(g);
    const slot={group:g,materials:new Set(),opacity:1};
    registerMaterials(g,slot);lampSlots.push(slot);
    installCityModel(g,fallback,"streetlamp",{x:.75,y:3.35,z:.75},null,lightStreetlamp,slot);
  }));
  (bridge.trees||[]).forEach(({x,y},i)=>{const g=new T.Group(),fallback=new T.Group(),tr=new T.Mesh(new T.CylinderGeometry(.12,.16,1.3,7),mat(0x65594a));tr.position.y=.65;fallback.add(tr);const crown=new T.Mesh(new T.IcosahedronGeometry(.75,1),mat(0x4e5949));crown.position.y=1.7;fallback.add(crown);g.add(fallback);g.position.set(X(x),0,Z(y));g.rotation.y=i*2.39996;world.add(g);installCityModel(g,fallback,"deciduous-tree",{x:1.5,y:3.3,z:1.5})});
  const desktopBillboards={matches:!lowPower&&!amtDirectRoute&&matchMedia("(min-width: 700px)").matches};
  function faxFallbackTexture(){const c=document.createElement("canvas");c.width=768;c.height=250;const x=c.getContext("2d");x.fillStyle="#ded9cc";x.fillRect(0,0,768,250);x.strokeStyle="#222";x.lineWidth=12;x.strokeRect(6,6,756,238);x.fillStyle="#222";x.textAlign="center";x.font="900 50px Arial";x.fillText("FAX 3000 PRO",384,70);x.font="900 32px Arial";x.fillText("2,75× SCHNELLER",384,124);x.font="700 18px Arial";x.fillText("DIE ZUKUNFT DER DIGITALISIERUNG IST PAPIER",384,195);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return tx}
  function propLabel(g,text,y=1.25,w=1.7){if(!text)return;const l=label(text,"");l.scale.set(w,.32,1);l.position.set(0,y,.08);g.add(l)}
  const propModels={gartenzwerg:["garden-gnome",.65,1.25,.65],pfandautomat:["pfand-machine",1.05,1.65,.74],kaffee:["coffee-machine",.95,1.5,.72],faxkiosk:["fax-kiosk",1.08,1.75,.75],faxgeraet:["fax-kiosk",1.08,1.5,.75],bench:["bench",1.7,1,.75],litterbin:["litter-bin",.52,.9,.52],bollard:["bollard",.22,.86,.22],bicyclerack:["bicycle-rack",1.7,.8,.65],
    "liege-blau":[germanPropUrl("reserved-lounger-blue"),1.19,1.12,2.55],"liege-rot":[germanPropUrl("reserved-lounger-red"),1.19,1.12,2.55],
    "zwerg-giesskanne":[germanPropUrl("garden-gnome-watering"),1.04,1.26,.57],"zwerg-schild":[germanPropUrl("garden-gnome-placard"),.95,1.26,.51],
    bierkasten:[germanPropUrl("beer-crate"),.75,.58,.54],schubkarre:[germanPropUrl("allotment-wheelbarrow"),1.56,.75,.65],
    wertstoffcontainer:[germanPropUrl("recycling-containers"),1.87,1.21,.68],picknicktisch:[germanPropUrl("allotment-picnic-table"),2.3,.83,1.98]};
  const warnedScenery=new Set(),dumpsterFlames=[],jwdScenery=[];
  function jwdBoxParts(group){
    const geometry=new T.BoxGeometry(1,1,1),rows=new Map();
    const part=(name,material,x,y,z,w,h,d)=>{const matrix=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion(),new T.Vector3(w,h,d));if(!rows.has(material))rows.set(material,[]);rows.get(material).push({name,matrix})};
    part.finish=()=>{for(const [material,parts] of rows){const batch=new T.InstancedMesh(geometry,material,parts.length);batch.name="JWD fitted details";batch.userData.jwdParts=parts.map(row=>row.name);parts.forEach((row,i)=>batch.setMatrixAt(i,row.matrix));batch.computeBoundingBox();batch.computeBoundingSphere();group.add(batch)}};
    return part;
  }
  function jwdGardenProp(p,g){
    const w=p.w*S,d=p.d*S,h=p.h*S,part=jwdBoxParts(g),green=mat(p.kept?0x385c30:0x667044),earth=mat(0x6d553b);
    green.map=art.surface("cloth");earth.map=art.surface("wood");
    const sphere=(name,material,x,y,z,sx,sy,sz)=>{const mesh=new T.Mesh(new T.SphereGeometry(1,9,6),material);mesh.name=name;mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);g.add(mesh);return mesh};
    if(p.asset==="jwd-car"){
      g.add(art.parkedCar(p,S));
    }else if(p.asset==="jwd-hedge"){
      if(p.round){part("Topiary stem",earth,0,h*.19,0,w*.12,h*.38,d*.12);sphere("Clipped topiary",green,0,h*.60,0,w*.49,h*.40,d*.49)}
      else if(p.kept){part("Clipped hedge",green,0,h*.49,0,w,h*.98,d);part("Freshly trimmed top",mat(0x4c733b),0,h*.986,0,w*.98,h*.025,d*.985)}
      else{part("Overgrown hedge core",green,0,h*.31,0,w*.83,h*.62,d*.98);const pale=mat(0x7a804f);for(let i=0;i<7;i++){const scale=.24+((i*7)%5)*.025,center=.52+((i*3)%4)*.035;sphere("Untrimmed hedge shoot",i%3?pale:green,0,h*center,-d*.42+i*d*.14,w*.5,h*scale,d*.078)}}
    }else{
      const zwerg=art.gnome(p.kept);zwerg.scale.set(w,h,d);g.add(zwerg);
    }
    part.finish();g.userData.jwdProp={id:p.id,asset:p.asset,style:p.style,kept:p.kept,collisionRect:p.collisionRect,declared:{w,d,h}};jwdScenery.push(g);
    // Retire unused palette entries: every live material belongs to this group.
    const used=new Set();g.traverse(node=>{if(node.material)used.add(node.material)});for(const material of [green,earth])if(!used.has(material))material.dispose();
  }
  function vereinSign(p,g){
    const w=p.w*S,h=p.h*S,entry=p.id==="kk-street-sign",y=(entry||p.poster?2.12:1.55)+h/2;
    const canvas=document.createElement("canvas"),ink=canvas.getContext("2d");
    canvas.width=480;canvas.height=Math.round(480*h/w);
    const [title,subtitle]=p.label.split(" · ");
    ink.fillStyle=entry?"#f3c337":"#f5eedb";ink.fillRect(0,0,480,canvas.height);
    ink.strokeStyle=entry?"#171717":"#1d3946";ink.lineWidth=10;ink.strokeRect(8,8,464,canvas.height-16);
    ink.textAlign="center";ink.textBaseline="middle";
    ink.fillStyle=ink.strokeStyle;ink.font=entry?"900 57px Arial":p.poster?"900 74px Arial":"900 190px Arial";
    ink.fillText(title,240,canvas.height*.36,442);
    if(!entry){ink.fillRect(0,canvas.height*.7,480,canvas.height*.3);ink.fillStyle="#fff6de"}
    ink.font="bold 45px Arial";ink.fillText(subtitle,240,canvas.height*(entry?.72:.85),442);
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    const face=new T.MeshBasicMaterial({map:texture});
    const board=new T.Mesh(new T.PlaneGeometry(w,h),face);
    board.position.set(0,y,.07);g.add(board);
    box(w,h,.12,M.metal,0,y,0,g);
    for(const x of p.poster?[-w*.35,w*.35]:[0])box(.09,y,.09,M.metal,x,y/2,0,g);
    g.name=p.id;
    if(p.poster)cityTexture(p.poster,()=>({x:g.position.x,z:g.position.z}),w/2,loaded=>{
      loaded.colorSpace=T.SRGBColorSpace;board.material.map=loaded;board.material.needsUpdate=true;texture.dispose();
    });
  }
  // Garden structures can cover a player's legs without hiding their head.
  // They use the façade sightlines but never register a door or mission.
  function gardenStructure(p,group,fallback=null){
    group.position.set(X(p.x),0,Z(p.y));world.add(group);
    const slot={id:p.id,group,fallback,materials:new Set(),opacity:1,obstructing:false};
    registerMaterials(group,slot);gardenSlots.push(slot);
    return slot;
  }
  function prop(p){
    const g=new T.Group();
    if(["jwd-car","jwd-hedge","jwd-gnome"].includes(p.asset))jwdGardenProp(p,g);
    else if(p.asset==="verein-sign")vereinSign(p,g);
    else if(p.asset==="beet"){
      const bed=art.lawn(p.x%3===0);bed.scale.set(p.w/82,Math.min(1,p.w/64),1);g.add(bed);
      gardenStructure(p,g);return;
    }else if(p.asset==="gartenlaube"){
      const fallback=new T.Group();g.add(fallback);
      box(1.5,1.1,1.15,mat(0x898379),0,.55,0,fallback);
      const roof=new T.Mesh(new T.ConeGeometry(1.09,.6,4),M.dark);
      roof.position.y=1.4;roof.rotation.y=Math.PI/4;fallback.add(roof);
      const slot=gardenStructure(p,g,fallback);
      installCityModel(g,fallback,"garden-shed",{x:p.w*S,y:p.h*S,z:p.d*S},null,detailPropLoader?null:model=>art.dress(model,"garden-shed"),slot);
      return;
    }else if(p.satireId){
      const fallback=new T.Group();g.add(fallback);
      box(Math.max(.25,p.w*S),Math.max(.25,p.h*S),Math.max(.25,p.w*S*.6),M.metal,0,Math.max(.25,p.h*S)/2,0,fallback);
      if(detailPropLoader)queueCityModel(()=>({x:g.position.x,z:g.position.z}),Math.hypot(p.w*S,Math.max(.35,p.w*S))/2,async({signal}={})=>{try{
        const module=await detailPropLoader,asset=await module?.loadSatireModel(p.satireId,modelLoaderWithSignal(modelLoader,signal));
        if(signal?.aborted||!asset)return false;const model=asset.scene.clone(true);fitResponseModel(model,{x:p.w*S,y:p.h*S,z:Math.max(.35,p.w*S)});g.add(model);fallback.visible=false;return true;
      }catch(error){if(!warnedScenery.has(p.satireId)){warnedScenery.add(p.satireId);console.warn('Keeping procedural scenery for '+p.satireId,error)}return false}});
    }else if(p.asset==="jwd-street-sign"){
      const neighborhood=bridge.jwdNeighborhood||{},canvas=document.createElement("canvas");canvas.width=512;canvas.height=320;
      const ink=canvas.getContext("2d");ink.fillStyle="#f4ca38";ink.fillRect(0,0,512,260);ink.strokeStyle="#171717";ink.lineWidth=9;ink.beginPath();ink.roundRect(9,9,494,242,12);ink.stroke();ink.fillStyle="#171717";ink.textAlign="center";ink.textBaseline="middle";ink.font="900 104px Arial";ink.fillText("JWD",256,82);ink.font="700 37px Arial";ink.fillText("Janz weit draußen",256,159);ink.font="700 31px Arial";ink.fillText("Berlin",256,214);
      ink.fillStyle="#eeeee9";ink.fillRect(0,268,512,52);ink.lineWidth=4;ink.strokeRect(3,271,506,46);ink.fillStyle="#171717";ink.font="700 32px Arial";ink.fillText(neighborhood.street||"AM FISCHTAL",256,295);
      const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
      const steel=mat(0x424b4b),board=new T.Mesh(new T.PlaneGeometry(2.8,1.75),new T.MeshBasicMaterial({map:texture}));board.name="JWD Ortsschild";board.position.set(0,2.9,.055);g.add(board);const reverse=board.clone();reverse.name="JWD Ortsschild reverse";reverse.position.z=-.055;reverse.rotation.y=Math.PI;g.add(reverse);
      const pole=new T.Mesh(new T.CylinderGeometry(.047,.047,3.5,8),steel);pole.name="Street sign post";pole.position.y=1.75;g.add(pole);
      const base=new T.Mesh(new T.CylinderGeometry(.09,.09,.1,8),steel);base.name="Street sign foot";base.position.y=.05;g.add(base);
      g.name=p.id;g.userData.jwdSign={text:"JWD / Janz weit draußen / Berlin / "+(neighborhood.street||"AM FISCHTAL"),x:p.x,y:p.y,collisionRadius:p.collisionRadius};jwdScenery.push(g);
    }else if(p.asset==="faxbillboard"){
      const art=desktopBillboards.matches&&p.billboard,bw=art?4.4:4.8,bh=art?3.3:1.65,tx=faxFallbackTexture(),material=new T.MeshStandardMaterial({map:tx,roughness:.9}),board=new T.Mesh(new T.BoxGeometry(bw,bh,.12),material);
      board.position.y=art?3.5:2.8;g.add(board);[-bw*.35,bw*.35].forEach(v=>box(.1,art?2.3:2.2,.1,M.metal,v,art?1.15:1.1,0,g));
      if(art)cityTexture(art.src,()=>({x:g.position.x,z:g.position.z}),Math.hypot(bw,.12)/2,loaded=>{loaded.colorSpace=T.SRGBColorSpace;loaded.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());material.map.dispose();material.map=loaded;material.needsUpdate=true});
    }else if(p.asset==="dumpster-fire"){
      const steel=mat(0x394542),rim=mat(0x1f2826),soot=mat(0x171918),cardboard=mat(0x9b7850),paper=mat(0xcac5b8),bag=mat(0x292a26);
      steel.map=art.surface("iron");cardboard.map=art.surface("wood");paper.map=art.surface("paper");
      box(3.2,.13,1.9,steel,0,.19,0,g);
      box(3,.08,1.7,soot,0,.74,0,g);
      for(const x of [-1.55,1.55])box(.12,1.32,1.9,steel,x,.91,0,g);
      for(const z of [-.89,.89])box(3.2,1.32,.12,steel,0,.91,z,g);
      for(const x of [-1.55,1.55])box(.17,.11,2.03,rim,x,1.61,0,g);
      for(const z of [-.89,.89])box(3.34,.11,.17,rim,0,1.61,z,g);
      for(const x of [-1.15,1.15])for(const z of [-.64,.64]){const wheel=new T.Mesh(new T.CylinderGeometry(.2,.2,.12,12),soot);wheel.rotation.z=Math.PI/2;wheel.position.set(x,.2,z);g.add(wheel)}
      const sign=(lines,w,h,x,y,z,turn=0)=>{const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=256;const ctx=canvas.getContext("2d");ctx.fillStyle="#e0d7c3";ctx.fillRect(0,0,1024,256);for(const [i,color] of ["#171717","#b7272b","#dbad35"].entries()){ctx.fillStyle=color;ctx.fillRect(0,i*19,1024,19)}ctx.fillStyle="#1d2522";ctx.textAlign="center";ctx.font="900 76px Arial";ctx.fillText(lines[0],512,145,940);ctx.font="900 58px Arial";ctx.fillText(lines[1],512,216,940);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));face.position.set(x,y,z);face.rotation.y=turn;g.add(face)};
      sign(["EINIGKEIT UND RECHT","UND FREIHEIT"],2.9,.74,0,1.02,1.003);
      const stencilCanvas=document.createElement("canvas");stencilCanvas.width=512;stencilCanvas.height=64;const stencilInk=stencilCanvas.getContext("2d");stencilInk.fillStyle="#ad2527";stencilInk.fillRect(0,0,512,64);stencilInk.fillStyle="#fff4da";stencilInk.textAlign="center";stencilInk.font="900 43px Arial";stencilInk.fillText("RESTMÜLL · BRENNBAR",256,48,490);const stencilTexture=new T.CanvasTexture(stencilCanvas);stencilTexture.colorSpace=T.SRGBColorSpace;const stencil=new T.Mesh(new T.PlaneGeometry(2.9,.26),new T.MeshBasicMaterial({map:stencilTexture}));stencil.position.set(0,.43,1.005);g.add(stencil);
      sign(["FÜR DAS VATERLAND","ORDNUNG BIS ZUR ASCHE"],1.58,.7,-1.625,1.02,0,-Math.PI/2);
      sign(["FÜR DAS VATERLAND","ORDNUNG BIS ZUR ASCHE"],1.58,.7,1.625,1.02,0,Math.PI/2);
      for(const side of [-1,1]){const pole=new T.Mesh(new T.CylinderGeometry(.028,.032,3.35,8),rim);pole.position.set(side*1.75,1.77,.64);g.add(pole);for(let stripe=0;stripe<3;stripe++)box(.72,.18,.025,mat([0x111111,0xb3202b,0xd9a92f][stripe]),side*(1.75+.39),3.26-stripe*.18,.64,g)}
      for(const [x,z,a] of [[-.9,-.27,-.26],[.45,-.23,.3],[.95,.35,-.18]]){const carton=box(.68,.52,.48,cardboard,x,1.16,z,g);carton.rotation.y=a;box(.63,.025,.08,paper,x,1.43,z,g)}
      for(const [x,z,s] of [[-1.03,.42,.52],[.05,.4,.44],[1.05,-.45,.38]]){const sack=new T.Mesh(new T.SphereGeometry(s,12,8),bag);sack.scale.set(1,.78,.74);sack.position.set(x,1.22,z);g.add(sack);const knot=new T.Mesh(new T.ConeGeometry(.12,.22,7),bag);knot.position.set(x,1.58,z);g.add(knot)}
      for(const [x,z,a] of [[-.48,.48,.5],[.65,.52,-.6],[-.45,-.5,-.2]]){const sheet=box(.46,.035,.36,paper,x,1.5,z,g);sheet.rotation.y=a;sheet.rotation.z=a*.35}
      for(const [x,z] of [[-.13,-.42],[.38,-.53]]){const can=new T.Mesh(new T.CylinderGeometry(.11,.11,.32,10),mat(0x8d918a,.48));can.rotation.z=.85;can.position.set(x,1.4,z);g.add(can)}
      const flames=new T.Group(),fallback=new T.Group(),fire=new T.Group(),smoke=new T.Group();flames.position.y=1.28;fire.visible=false;smoke.visible=false;
      for(const turn of [0,Math.PI/2]){const flame=new T.Mesh(flameGeometry,flameMaterial);flame.rotation.y=turn;flame.scale.set(1.8,1.1,1);fallback.add(flame)}
      flames.add(fallback,fire);
      const maskStatus=fireMaskStatus,mask=flameMask;
      fireReady(()=>{fallback.visible=false;fire.visible=true});
      const smokeMask=cityTexture("./assets/fire/kenney-smoke-05.png",()=>({x:g.position.x,z:g.position.z}),2,()=>{smoke.visible=true});
      smokeMask.generateMipmaps=false;smokeMask.minFilter=T.LinearFilter;
      const mobile=innerWidth<700;
      const outer=particleLayer(mobile?38:56,mask,{spreadX:1.28,spreadZ:.43,baseY:.13,life:[1.15,.75],size:[.72,.42],rise:2,wobble:.2,wind:.03,opacity:.64,hot:0xffa43d,cool:0xc43c19,fadeStart:.56});
      const core=particleLayer(mobile?26:38,coreMask,{spreadX:1.12,spreadZ:.34,baseY:.14,life:[.85,.55],size:[.6,.3],rise:2.25,wobble:.14,wind:.02,opacity:.66,hot:0xffdc78,cool:0xf05e20,fadeStart:.48,crop:[.32,.17,.36,.66],blending:T.AdditiveBlending});
      const plume=particleLayer(mobile?16:24,smokeMask,{spreadX:.85,spreadZ:.3,baseY:2.12,life:[2.5,1.7],size:[1.05,.48],rise:3.2,wobble:.24,wind:.38,opacity:.37,hot:0x3e403d,cool:0x777570,fadeStart:.67,smoky:true});
      fire.add(outer,core);smoke.add(plume);g.add(smoke);for(const x of [-.8,0,.8])box(.42,.025,.24,new T.MeshBasicMaterial({color:0xe54d1b}),x,.12,0,fire);
      const emberPositions=new Float32Array(24*3),emberGeometry=new T.BufferGeometry();emberGeometry.setAttribute("position",new T.BufferAttribute(emberPositions,3));const embers=new T.Points(emberGeometry,new T.PointsMaterial({color:0xffb348,size:.085,transparent:true,opacity:.9,depthWrite:false}));g.add(embers);
      const glow=new T.PointLight(0xff7929,3.2,6,2);glow.position.set(0,2,0);g.add(glow,flames);dumpsterFlames.push({fallback,fire,smoke,glow,particleLayers:[outer,core,plume],maskStatus,mask,coreMask,smokeMask,embers,emberPositions});
    }else if(p.asset==="gartenzwerg"){
      const body=new T.Mesh(new T.ConeGeometry(.22,.65,10),mat(0x6f3c32));body.position.y=.36;g.add(body);const head=new T.Mesh(new T.SphereGeometry(.16,10,7),M.skin);head.position.y=.78;g.add(head);const hat=new T.Mesh(new T.ConeGeometry(.2,.48,10),mat(0x8b2d28));hat.position.y=1.06;g.add(hat);
    }else if(["fahrrad","ordner","wartemarke","rasen","muell","db","baustelle","polizeigarten"].includes(p.asset)){
      g.add(art.streetProp(p));
      if(p.label)propLabel(g,p.label,1.98,p.id?.startsWith("kk-")?2.45:1.55);
    }else{
      const h=Math.max(.8,(p.h||54)*S),w=Math.max(.52,(p.w||48)*S);box(w,h,Math.max(.42,w*.55),p.asset.includes("fax")?mat(0xb7b2a7):mat(0x666760),0,h/2,0,g);if(!["bench","litterbin","bollard","bicyclerack","liege-blau","liege-rot","zwerg-giesskanne","zwerg-schild","bierkasten","schubkarre","wertstoffcontainer","picknicktisch"].includes(p.asset))propLabel(g,p.label||p.asset.toUpperCase(),h*.62,Math.max(.9,w*.92));
    }
    const asset=propModels[p.asset];if(asset){const fallback=new T.Group();for(const child of [...g.children])if(!child.isSprite)fallback.add(child);g.add(fallback);installCityModel(g,fallback,asset[0],{x:asset[1],y:asset[2],z:asset[3]},null,detailPropLoader?null:model=>art.dress(model,asset[0]));for(const child of g.children)if(child.isSprite)child.position.y=asset[2]+.22}
    g.position.set(X(p.x),p.heightOffset||0,Z(p.y));g.rotation.y=(p.turn||0)*Math.PI/2;world.add(g);
    if(p.asset==="verein-sign")registerStreetSign(g);
  }
  const livingGrass=createLivingGrass(T,world,bridge,S,X,Z,jwdScenery,lowPower,daylight);
  bridge.props.filter(p=>!p.stationFixture).forEach(prop);for(const root of jwdScenery)root.userData.jwdBounds=new T.Box3().setFromObject(root);
  function normObject(o){
    const g=new T.Group(),material=mat(0x6c3d37);
    g.add(art.streetProp({asset:o.type}));
    material.map=art.surface(o.type==="chairs"?"wood":o.type==="hedge"?"cloth":"iron");
    // Retain the mission's red-to-green correction and physical straightening.
    if(o.type==="hedge")box(1.25,.126,.52,material,0,.33,0,g);
    else if(o.type==="chairs")for(const x of [-.29,.29])box(.47,.092,.441,material,x,.455,0,g);
    else box(.58,.68,.49,material,0,.46,0,g);
    propLabel(g,o.label,1.18,1.65);g.position.set(X(o.x),0,Z(o.y));g.rotation.y=.08;world.add(g);
    return {state:o,group:g,material};
  }
  const normObjectSlots=(bridge.normObjects||[]).map(normObject);
  // One flat contact wash beneath stationary street furniture. It sits on the
  // paving outside the solid and obstruction groups, never on a raised platform.
  function groundContacts(){
    const spots=[];
    for(const p of bridge.props){
      if(p.stationFixture||p.heightOffset||p.satireId)continue;
      const model=propModels[p.asset],rect=p.collisionRect;
      const w=rect?.w*S||model?.[1]||Math.max(.5,(p.w||44)*S);
      const d=rect?.h*S||model?.[3]||Math.max(.3,(p.d||25)*S);
      const turn=!rect&&p.turn%2;
      spots.push([p.x,p.y,turn?d:w,turn?w:d]);
    }
    for(const p of bridge.trees||[])spots.push([p.x,p.y,.74,.62]);
    for(const p of bridge.normObjects||[])spots.push([p.x,p.y,p.type==="bin"?.61:1.1,.55]);
    for(const b of bridge.buildings)spots.push([b.x+b.w/2,b.y+b.h/2,b.w*S,b.h*S]);
    const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({map:art.surface("contact"),transparent:true,opacity:.81,depthWrite:false}),spots.length);
    mesh.name="Ground / contact wash";mesh.renderOrder=-2;
    const transform=new T.Matrix4();
    spots.forEach(([x,y,w,d],i)=>{
      transform.makeScale(w*1.52+.78,1,d*1.51+.74).setPosition(X(x)+.09,.025,Z(y)-.065);
      mesh.setMatrixAt(i,transform);
    });
    world.add(mesh);
    return mesh;
  }
  const contacts=groundContacts();
  const surveyTape=new T.Group();
  surveyTape.name="Klein-Korinthen curb measurement";
  const tapeMaterial=new T.MeshBasicMaterial({color:0xffd544});
  const tape=box(1,.034,.11,tapeMaterial,0,0,0,surveyTape);
  const tapeEnds=[-1,1].map(side=>box(.026,.034,.23,tapeMaterial,side*.5,0,0,surveyTape));
  surveyTape.visible=false;
  world.add(surveyTape);
  function syncSurveyTape(){
    const attempt=bridge.getParkingMeasurement?.();
    surveyTape.visible=!!attempt;
    if(!attempt)return;
    const {car}=attempt,span=car.gapCm/100;
    surveyTape.position.set(X(car.curbX)-car.side*span/2,.18,Z(car.y+car.d*.30));
    tape.scale.x=span;
    tapeEnds[0].position.x=-span/2;
    tapeEnds[1].position.x=span/2;
  }
  const personFallbackMaterials=new Map();
  function personFallbackMaterial(kind){
    if(personFallbackMaterials.has(kind))return personFallbackMaterials.get(kind);
    const canvas=document.createElement("canvas");canvas.width=96;canvas.height=192;
    const paint=canvas.getContext("2d"),body=kind==="police"?"#303943":kind==="player"?"#242424":"#55524d";
    if(kind==="adult"){
      paint.strokeStyle=body;paint.lineWidth=14;paint.lineCap="round";
      paint.beginPath();paint.moveTo(37,111);paint.lineTo(36,175);paint.moveTo(59,111);paint.lineTo(60,175);paint.stroke();
      paint.lineWidth=12;paint.beginPath();paint.moveTo(27,59);paint.lineTo(19,94);paint.lineTo(17,126);
      paint.moveTo(69,59);paint.lineTo(77,94);paint.lineTo(79,126);paint.stroke();
      paint.fillStyle=body;paint.beginPath();paint.moveTo(27,52);paint.lineTo(69,52);paint.lineTo(65,114);paint.lineTo(31,114);paint.closePath();paint.fill();
      paint.fillRect(25,174,23,10);paint.fillRect(49,174,23,10);
      paint.fillStyle="#cabca8";paint.fillRect(41,37,14,19);paint.beginPath();paint.ellipse(48,24,12,16,0,0,Math.PI*2);paint.fill();
      for(const x of [17,79]){paint.beginPath();paint.arc(x,126,5,0,Math.PI*2);paint.fill()}
    }else{
      paint.strokeStyle=body;paint.lineWidth=14;paint.lineCap="round";
      paint.beginPath();paint.moveTo(32,91);paint.lineTo(17,137);paint.moveTo(64,91);paint.lineTo(79,137);
      paint.moveTo(37,133);paint.lineTo(35,175);paint.moveTo(59,133);paint.lineTo(61,175);paint.stroke();
      paint.fillStyle=body;paint.fillRect(28,77,40,63);paint.fillRect(24,174,22,10);paint.fillRect(52,174,22,10);
      paint.fillStyle="#cabca8";paint.beginPath();paint.arc(48,43,35,0,Math.PI*2);paint.fill();
      if(kind==="police"){paint.fillStyle="#222b34";paint.fillRect(13,8,70,13);paint.fillRect(7,18,82,8)}
    }
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;
    texture.minFilter=texture.magFilter=T.LinearFilter;texture.premultiplyAlpha=true;
    const material=new T.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.08,depthWrite:true,premultipliedAlpha:true,side:T.DoubleSide});
    personFallbackMaterials.set(kind,material);return material;
  }
  function character(kind,height=kind==="police"?POLICE_SPRITE_LAYOUT.figureWorldHeight:kind==="adult"?ADULT_STREET_HEIGHT:1.5){
    if(kind==="police"){
      const root=new T.Group();
      box(.42,.76,.3,M.police,0,1.16,0,root);
      const head=new T.Mesh(new T.SphereGeometry(.18,10,7),M.skin);head.position.y=1.84;root.add(head);
      const neck=new T.Mesh(new T.CylinderGeometry(.08,.08,.12,8),M.skin);neck.position.y=1.6;root.add(neck);
      const leg=new T.CylinderGeometry(.06,.07,.78,8),arm=new T.CylinderGeometry(.05,.06,.7,8);
      const ll=new T.Mesh(leg,M.police),rl=ll.clone(),la=new T.Mesh(arm,M.police),ra=la.clone();
      ll.position.set(-.1,.39,0);rl.position.set(.1,.39,0);la.position.set(-.27,1.19,0);ra.position.set(.27,1.19,0);
      root.add(ll,rl,la,ra);root.userData={ll,rl,la,ra};root.name="police animated 3D fallback";
      const cap=new T.Mesh(new T.CylinderGeometry(.19,.19,.08,10),M.dark);cap.position.y=2.06;root.add(cap);
      for(const part of root.children){part.position.multiplyScalar(height/2.1);part.scale.multiplyScalar(height/2.1)}
      return root;
    }
    if(kind==="player"){
      const root=new T.Group(),material=M.player;
      box(.36,.592,.26,material,0,.758,0,root);
      const head=new T.Mesh(new T.SphereGeometry(.2,10,7),M.skin);head.scale.set(.86,1,.86);head.position.y=1.3;root.add(head);
      const leg=new T.CylinderGeometry(.06,.07,.5,8),arm=new T.CylinderGeometry(.05,.06,.48,8);
      const ll=new T.Mesh(leg,material),rl=ll.clone(),la=new T.Mesh(arm,material),ra=la.clone();
      ll.position.set(-.1,.27,0);rl.position.set(.1,.27,0);la.position.set(-.27,.76,0);ra.position.set(.27,.76,0);
      root.add(ll,rl,la,ra);root.userData={ll,rl,la,ra};root.name=kind+" animated 3D model";
      return root;
    }
    const root=new T.Group(),planeHeight=height*192/176;
    const paint=new T.Mesh(new T.PlaneGeometry(planeHeight*.5,planeHeight),personFallbackMaterial(kind));
    paint.name=`${kind} procedural 2D fallback`;paint.userData.personFallback=true;
    if(kind==="adult")paint.userData.streetFallbackHeight=height;
    installSpriteDepth(T,paint,[0,-planeHeight*(184/192-.5),0]);
    root.add(paint);root.userData.personFallback=paint;return root;
  }
  function fitStreetFallback(root,person){
    if(!person)return;
    const atlas=root.isMesh&&root.userData.grid&&!root.userData.grid.groundProjection&&(root.userData.towelManSprite||root.userData.towelWomanSprite);
    const paint=root.userData.personFallback||(atlas?root:null),height=person.figureWorldHeight;
    if(!paint||paint.userData.streetFallbackHeight===height)return;
    const planeHeight=height*192/176,previous=paint.geometry;
    paint.geometry=new T.PlaneGeometry(planeHeight*.5,planeHeight);previous.dispose();
    paint.material=personFallbackMaterial("adult");paint.userData.streetFallbackHeight=height;
    installSpriteDepth(T,paint,[0,-planeHeight*(184/192-.5),0]);
    if(atlas)paint.userData.plantedHeight=planeHeight*(184/192-.5);
  }
  function syncChar(q,o,l=0){
    const previousX=q.userData.worldX??o.x,previousY=q.userData.worldY??o.y,travel=Math.hypot(o.x-previousX,o.y-previousY);q.userData.worldX=o.x;q.userData.worldY=o.y;q.userData.walkPhase=(q.userData.walkPhase||0)+travel*.13;q.position.set(X(o.x),l+bridge.stationElevation(o.x,o.y),Z(o.y));
    if(o.surveyRole)q.rotation.y=o.facing;
    if(o.wisdomId){if(travel>.01)q.rotation.y=Math.atan2(o.x-previousX,o.y-previousY);else if(o.pause>0)q.rotation.y=Math.atan2(bridge.player.x-o.x,bridge.player.y-o.y)}
    if(q.userData.ll){
      if(travel>.01)q.rotation.y=Math.atan2(o.x-previousX,o.y-previousY);
      const target=travel>.01?Math.sin(q.userData.walkPhase)*.38:0,s=q.userData.walkSwing=(q.userData.walkSwing||0)+(target-(q.userData.walkSwing||0))*(travel>.01?1:.28);
      q.userData.ll.rotation.x=s;q.userData.rl.rotation.x=-s;q.userData.la.rotation.x=-s*.7;q.userData.ra.rotation.x=s*.7;
      // Rotate the sole's toe and heel about the ankle. Raise only the joint
      // whose lowest corner would otherwise sink into the paving.
      const sole=q.userData.ll.userData?.soleBounds;
      if(sole){
        const base=-sole.min.y,vertical=base*Math.cos(s),sine=Math.sin(s);
        const toe=sole.max.z*sine,heel=sole.min.z*sine;
        q.userData.ll.position.y=Math.max(base,vertical+Math.max(toe,heel));
        q.userData.rl.position.y=Math.max(base,vertical-Math.min(toe,heel));
      }
    }
  }
  function jwdCharacter(n){
    const root=n.jwdRole==='child'?character('npc',CHILD_STREET_HEIGHT):character('adult');
    root.name=n.id;root.userData.jwdRole=n.jwdRole;
    root.position.set(X(n.x),bridge.stationElevation(n.x,n.y),Z(n.y));
    root.userData.neighborPaint=createNeighborSprite(T,n,root,queueCityAsset,camera);return root;
  }
  function syncJwdCharacter(q,n){
    if(q.userData.neighborPaint){q.position.set(X(n.x),bridge.stationElevation(n.x,n.y),Z(n.y));if(Number.isFinite(n.facing))q.rotation.y=n.facing;return}
    syncChar(q,n);if(Number.isFinite(n.facing))q.rotation.y=n.facing;
  }
  const atlasTextureCache=new Map(),atlasMaterialCache=new Map(),projectBillboardFeet=createBillboardGroundProjector(T),atlasDepthFoot=new T.Vector3();
  function atlasSprite(kind,scale,adultStreet=false){
    const source=bridge.getNpcSpriteCanvas?.(kind),grid=bridge.npcSpriteGrids?.[kind];if(!source||!grid)return null;
    let tx=atlasTextureCache.get(kind);if(!tx){tx=new T.Texture(source);tx.needsUpdate=true;tx.colorSpace=T.SRGBColorSpace;tx.generateMipmaps=false;tx.minFilter=tx.magFilter=T.LinearFilter;tx.premultiplyAlpha=true;atlasTextureCache.set(kind,tx)}
    let material=atlasMaterialCache.get(kind);if(!material){material=new T.MeshBasicMaterial({map:tx,transparent:true,alphaTest:.08,depthWrite:true,premultipliedAlpha:true,side:T.DoubleSide});installFrontMouth(T,material,kind,grid);
      const anchor=material.userData.frontLip;
      if(anchor)anchor.lip.multiplyScalar(grid.textureScale||1);
      atlasMaterialCache.set(kind,material)}
    // Sandale masters use a 161 px neutral span. Their archive fallback uses 110 px.
    if(adultStreet)scale=ADULT_STREET_HEIGHT*(grid.frameHeight?grid.frameHeight/161:128/110);
    const pivot=grid.pivot?grid.pivot[1]/grid.frameHeight:adultStreet?121/128:null;
    const geometry=new T.PlaneGeometry(scale*(grid.frameWidth&&grid.frameHeight?grid.frameWidth/grid.frameHeight:1),scale,1,grid.groundProjection?32:1),uv=geometry.attributes.uv,q=new T.Mesh(geometry,material);q.userData={[kind+"Sprite"]:true,atlasKind:kind,grid,adultStreet,plantedHeight:pivot===null?null:scale*(pivot-.5),baseUv:Float32Array.from(uv.array),spriteFrame:-1,spriteRow:-1,spriteFlip:null};installSpriteDepth(T,q,[0,-(q.userData.plantedHeight??scale/2),0]);return q
  }
  function specialSprite(n){return n.special==="borderPourer"?atlasSprite("borderPourer",Germany3DBridge.npcSpriteGrids.borderPourer.pivot?2.62*224/208:2.62):n.special==="merkel"?atlasSprite("merkel",2.42):n.special==="bayern"?atlasSprite("bayern",2.91):n.special==="alice"?atlasSprite("alice",2.42):null}
  function npcSprite(n){
    const sprite=specialSprite(n)||(n.spriteKind?atlasSprite(n.spriteKind,n.spriteScale||2.42,!n.special&&!n.politician):null);
    if(sprite&&n.sandale){
      sprite.userData.atlasMouth=createAtlasCharacterMouth(T,sprite,n);
      installSpriteDepth(T,sprite,[0,-(sprite.userData.plantedHeight??sprite.geometry.parameters.height/2),0]);
    }
    const id=registeredStreetPaint(n);if(sprite&&id)fitStreetFallback(sprite,streetPaintManifest[id]);
    return sprite;
  }
  function npcAppearance(n){return n.jwdRole?jwdCharacter(n):npcSprite(n)||character(n.special||n.politician?"npc":"adult")}
  function syncAtlasSprite(q,o,height,front=false,detail=null){
    const ground=bridge.stationElevation(o.x,o.y),p=q.userData.plantedHeight;
    atlasDepthFoot.set(X(o.x),ground,Z(o.y));
    q.quaternion.copy(citySpriteFacing(camera,atlasDepthFoot,!q.userData.adultStreet&&!q.userData.streetFallbackHeight,front));
    q.position.set(0,p??height,0).applyQuaternion(q.quaternion).add(atlasDepthFoot);
    if(q.userData.streetFallbackHeight)return;
    const grid=q.userData.grid,frame=front?0:o.spriteFrame||0,row=front?0:o.spriteRow||0,flip=!front&&!!o.spriteFlip;
    const anchor=q.material.userData.frontLip;
    const shape=front?(bridge.getConversationShape?bridge.getConversationShape(o):[bridge.getConversationOpening(o),0,0,0]):null;
    if(!grid.frameHeight)detail=null;
    if(detail){
      q.material.map=detail;
      if(!q.userData.detailActive){
        q.geometry.attributes.uv.copyArray(q.userData.baseUv);q.geometry.attributes.uv.needsUpdate=true;
        q.userData.detailActive=true;
        q.userData.spriteFrame=q.userData.spriteRow=0;q.userData.spriteFlip=false;
        if(anchor)anchor.lip.copy(anchor.native).multiplyScalar(detail.image.width/grid.frameWidth);
      }
      q.userData.atlasMouth?.sync(grid,o,bridge.getStreetSpeech?.(o),bridge.getHUDState?.()?.paused===true,true,shape);
    }else{
      if(q.userData.detailActive){
        q.userData.detailActive=false;q.userData.spriteFrame=-1;
        q.material.map=atlasTextureCache.get(q.userData.atlasKind);
        if(anchor)anchor.lip.copy(anchor.native).multiplyScalar(grid.textureScale||1);
      }
      const source=bridge.getNpcSpriteCanvas?.(q.userData.atlasKind);if(source&&q.material.map.image!==source){q.material.map.image=source;q.material.map.needsUpdate=true}
      if(frame!==q.userData.spriteFrame||row!==q.userData.spriteRow||flip!==q.userData.spriteFlip){const uv=q.geometry.attributes.uv,base=q.userData.baseUv,u0=frame/grid.cols,v0=1-(row+1)/grid.rows;for(let i=0;i<uv.count;i++){const bx=base[i*2],by=base[i*2+1];uv.setXY(i,u0+(flip?1-bx:bx)/grid.cols,v0+by/grid.rows)}uv.needsUpdate=true;q.userData.spriteFrame=frame;q.userData.spriteRow=row;q.userData.spriteFlip=flip}
      q.userData.atlasMouth?.sync(grid,front?{spriteRow:0,spriteFrame:0}:o,bridge.getStreetSpeech?.(o),bridge.getHUDState?.()?.paused===true,false,front?shape:undefined);
    }
    anchor?.sync(shape,detail);
    if(grid.groundProjection)projectBillboardFeet(q,camera,ground+.012);
  }
  function syncMerkel(q,o,front,detail){syncAtlasSprite(q,o,1.21,front,front?detail:null)}
  function syncBayern(q,o,front,detail){syncAtlasSprite(q,o,1.455,front,front?detail:null)}
  function syncAlice(q,o,front,detail){syncAtlasSprite(q,o,1.21,front,front?detail:null)}
  function syncBorderPourer(q,o,front,detail){syncAtlasSprite(q,o,1.31,front,front?detail:null)}
  function pickup(item){const type=item.type,g=new T.Group();if(type==="pfand"){const m=new T.Mesh(new T.CylinderGeometry(.07,.09,.5,9),mat(0x566153)),fallback=new T.Group();m.position.y=.25;fallback.add(m);g.add(fallback);installCityModel(g,fallback,"pfand-bottle",{x:.18,y:.55,z:.18},item,detailPropLoader?null:model=>art.dress(model,"pfand-bottle"))}else g.add(art.snack(item));return g}

  let streetPaintManifest=null,streetPaintManifestError=null;
  function installStreetMotionObserver(manifest){
    if(!bridge.setStreetMotionObserver)return;
    const enabled=Object.values(manifest).some(person=>person.standingOnly!==true&&(person.motionRig?.contactPlayback?.schemaVersion===1||person.atlasMotion?.schemaVersion===1));
    bridge.setStreetMotionObserver(enabled?{
      accepts:actor=>registeredStreetPaint(actor)!==null&&acceptsStreetSimulation(actor),
      ownsMovement:actor=>registeredStreetPaint(actor)!==null&&inspectStreetSimulation(actor).atlasMotion?.ready===true,
      requestMove:requestStreetSimulationMove,
      accepted(actor,fromX,fromY,toX,toY){
        acceptStreetSimulationSegment(actor,{fromRoot:[X(fromX),bridge.stationElevation(fromX,fromY),Z(fromY)],
          toRoot:[X(toX),bridge.stationElevation(toX,toY),Z(toY)],distance2d:Math.hypot(toX-fromX,toY-fromY),dx:toX-fromX,dy:toY-fromY});
      },
      tick(actor,dt,paused,speechPaused=paused){
        const options={rootWorld:[X(actor.x),bridge.stationElevation(actor.x,actor.y),Z(actor.y)],paused,
          reducedMotion:amtReducedMotion.matches,waiting:actor.pause>0,working:!!actor.jwdWorking,speaking:false};
        const speech=bridge.getStreetSpeech?.(actor);
        if(speech)Object.assign(options,{speechStatus:speech.speechStatus,cueToken:speech.cueToken,mediaTime:speech.mediaTime,
          mediaDuration:speech.mediaDuration,mouthOpen:speech.mouthOpen,speechPaused:speechPaused||speech.paused===true});
        tickStreetSimulation(actor,dt,options);
      },
      discontinuity:invalidateStreetSimulation,
      failed(actor,reason){invalidateStreetSimulation(actor,'OBSERVER_ERROR: '+reason)},
    }:null);
  }
  const streetPaintOwner={retired:false};
  function registeredStreetPaint(actor){
    if(actor===bridge.player||bridge.getPolice().includes(actor)||actor.sandale)return null;
    if(actor.special||actor.politician||actor.jwdRole||['tourist-guenther-liegestuhl','touristin-walburga-handtuch'].includes(actor.voiceId))return null;
    const id=resolveStreetCharacter(actor);
    return id&&Object.hasOwn(streetPaintManifest||{},id)&&streetPaintManifest[id].standing?id:null;
  }
  function npcSpriteRequired(actor){
    if(!cityModelsEnabled()||jobcenter.active||buildingLevels.office)return true;
    if(!streetPaintManifest)return streetPaintManifestError?true:null;
    if(!registeredStreetPaint(actor))return true;
    const view=npcMeshes.get(actor)?.userData.streetPaintView;
    if(!view)return false;
    const status=view.paint.inspect();
    return status.loaded?false:status.failed||status.retired?true:null;
  }
  function readyStreetReactionView(actor){
    const root=actor===bridge.player?playerMesh:npcMeshes.get(actor)||policeMeshes.get(actor);
    if(!root)return null;
    const id=registeredStreetPaint(actor),view=root.userData.streetPaintView;
    if(!id||!view||view.actor!==actor||view.id!==id||!view.host.visible||view.host.parent!==scene||root.visible)return null;
    const status=view.paint.inspect();
    return status.loaded===true&&status.motionLoaded===true&&!status.failed&&!status.retired?view:null;
  }
  function requestStreetReaction(actor,names,options={}){
    const view=readyStreetReactionView(actor);
    if(!view||!view.paint.canPlayReaction(names))return false;
    const accepted=requestPaintedStreetReaction(actor,names,options);
    if(accepted)view.bodyReactionOwned=true;
    return accepted;
  }
  function hasStreetReaction(actor){
    return hasPaintedStreetReaction(actor)&&!!readyStreetReactionView(actor);
  }
  function releaseStreetPaint(root){
    const view=root.userData.streetPaintView;if(!view)return;
    if(view.bodyReactionOwned&&(view.actor===bridge.player&&root===playerMesh||npcMeshes.get(view.actor)===root||policeMeshes.get(view.actor)===root))cancelPaintedStreetReaction(view.actor,{bodyOnly:true});
    view.paint.dispose();scene.remove(view.host);root.visible=view.fallbackVisible;
    delete root.userData.streetPaintView;
  }
  function forEachStreetBody(visit){
    visit(bridge.player,playerMesh);
    for(const [actor,root] of npcMeshes)visit(actor,root);
    for(const [actor,root] of policeMeshes)visit(actor,root);
  }
  function releaseStreetPaintViews(){forEachStreetBody((actor,root)=>releaseStreetPaint(root))}
  function prepareStreetPaint(){
    if(!streetPaintManifest||streetPaintOwner.retired||!cityModelsEnabled()||jobcenter.active||buildingLevels.office)return;
    const motionAllowed=startupModelsReady()&&!bridge.preparingStart&&bridge.getHUDState?.().started;
    forEachStreetBody((actor,root)=>{
      const id=registeredStreetPaint(actor),view=root.userData.streetPaintView;
      const demand={position:()=>({x:X(actor.x),z:Z(actor.y)}),radius:2};
      const distance=cityModelDistance(demand),visible=isCityAssetVisible(demand);
      if(view&&(!id||id!==view.id||distance>46&&!visible))releaseStreetPaint(root);
      if(!id||root.userData.streetCharacter||distance>30&&!visible)return;
      fitStreetFallback(root,streetPaintManifest[id]);
      if(!root.userData.streetPaintView){
        const host=new T.Group();host.name='Street paint / '+(actor.id||id);host.visible=false;
        host.position.set(X(actor.x),bridge.stationElevation(actor.x,actor.y),Z(actor.y));
        const paint=createStreetCharacterSprite(T,actor,host,queueCityAsset,camera);
        if(!paint)return;
        root.userData.streetPaintView={actor,id,host,paint,x:actor.x,y:actor.y,fallbackVisible:root.visible,startupRequired:!startupModelsReady()||!!bridge.preparingStart,presented:false};
        scene.add(host);
      }
      const current=root.userData.streetPaintView;
      if(motionAllowed&&streetPaintManifest[id].standingOnly!==true&&current.paint.loaded)current.paint.prepareMotion();
    });
  }
  function syncStreetPaint(root,actor,dt,front=false,detail=null){
    const view=root.userData.streetPaintView;if(!view)return false;
    const hud=bridge.getHUDState?.(),paused=document.hidden||!!hud?.paused||hud?.started===false;
    const dx=actor.x-view.x,dy=actor.y-view.y;
    view.x=actor.x;view.y=actor.y;
    const options={dx,dy,paused,reducedMotion:amtReducedMotion.matches,waiting:actor.pause>0,working:!!actor.jwdWorking,speaking:false};
    const speech=bridge.getStreetSpeech?.(actor);
    if(speech){
      options.speechStatus=speech.speechStatus;options.cueToken=speech.cueToken;
      options.mediaTime=speech.mediaTime;options.mediaDuration=speech.mediaDuration;
      options.mouthOpen=speech.mouthOpen;options.paused=paused||speech.paused===true;
    }
    if(!acceptsStreetSimulation(actor)||!inspectStreetSimulation(actor).owned)advanceStreetAnimation(actor,paused||dt<=0?0:Math.hypot(dx,dy),Math.max(0,Math.min(.1,dt)),options);
    view.host.position.set(X(actor.x),bridge.stationElevation(actor.x,actor.y),Z(actor.y));
    const shape=front?bridge.getConversationShape?.(actor):null;
    view.paint.sync(true,front,detail,shape);
    const loaded=view.paint.loaded;
    if(loaded){root.userData.worldX=actor.x;root.userData.worldY=actor.y;}
    view.host.visible=loaded&&view.fallbackVisible;root.visible=loaded?false:view.fallbackVisible;
    if(loaded)view.presented=true;
    return loaded;
  }
  // The existing preload checks startupReady before sync. Require one presentation
  // of successful required standing paint before allowing that preload to clear.
  // Failed assets retain the existing playable fallback and remain visible in diagnostics.
  function streetStartupPresented(){
    let ready=true;
    forEachStreetBody((actor,root)=>{
      const view=root.userData.streetPaintView;
      if(view?.startupRequired&&view.paint.inspect().loaded&&!view.presented)ready=false;
    });
    return ready;
  }
  // Focus the existing body in the city. Only the answer sheet owns a portrait.
  const extraDetails=new Map();
  for(const name of ['heiko','inga','schwabingen','theodore','towelMan','towelWoman','borderPourer','alice','merkel','bayern']){
    const grid=bridge.npcSpriteGrids?.[name];
    const width=grid?.frameWidth?grid.frameWidth*4:1024,height=grid?.frameHeight?grid.frameHeight*4:1536;
    extraDetails.set(name,{file:'./assets/characters/street/detail/'+name+'.webp',width,height,version:'20261218-character-color'});
  }
  const streetDetail=createStreetDetail(T,queueCityAsset,actor=>({x:X(actor.x),z:Z(actor.y)}));
  addEventListener('pagehide',()=>streetDetail(null));
  const touchDock=document.querySelector('.control-dock');
  const captionRail=document.getElementById('english-subtitle');
  let shotBottom=1;
  function fitConversation(){
    const dock=touchDock.getBoundingClientRect();
    const rail=captionRail.getBoundingClientRect();
    shotBottom=Math.min(dock.height?dock.top/innerHeight:1,rail.height?rail.top/innerHeight:1);
  }
  const shotBounds=new ResizeObserver(fitConversation);
  shotBounds.observe(touchDock);
  shotBounds.observe(captionRail);
  addEventListener("resize",fitConversation);
  function speakerMesh(actor){
    const root=npcMeshes.get(actor)||policeMeshes.get(actor);
    if(!root)return null;
    const body=displayedStreetRoot(root);
    const painted=node=>node.isMesh&&node.visible&&node.material?.map?.image;
    if(painted(body))return body;
    return body.children.find(node=>painted(node)&&(node.userData.neighborPaint||node.userData.policePaint))
      ||body.children.find(painted);
  }
  const quizPortrait=createStreetPortraitDisplay({THREE:T,renderer,frame:document.querySelector(".quiz-portrait-frame"),image:document.getElementById("quiz-portrait")});
  function syncQuizPortrait(now){
    const actor=bridge.getQuizActor?.(),hud=bridge.getHUDState?.(),mesh=actor&&speakerMesh(actor);
    if(document.hidden||hud?.paused||!mesh){quizPortrait.clear();return}
    quizPortrait.update(mesh,actor,now/1000,speakerDetail(actor));
  }
  function displayedStreetRoot(root){const view=root.userData.streetPaintView;return view?.host.visible?view.host:root}
  const speakerHead=new T.Vector3(),speakerChest=new T.Vector3();
  const speakerLeft=new T.Vector3(),speakerRight=new T.Vector3();
  const silhouette=[[0,0.2],[0,0.65],[0,0.9],[-0.12,0.9],[0.12,0.9],[0,1.4]];
  const bodyTargets=silhouette.map(()=>new T.Vector3());
  function conversationSightlines(speaker){
    const points=streetPlayerSightlineTargets();
    if(!speaker)return points;
    if(!points){
      // Articulated players have no painted UV targets.
      const {x,y}=bridge.player,base=bridge.stationElevation(x,y);
      silhouette.forEach(([side,up],i)=>bodyTargets[i].set(X(x)+side,base+up,Z(y)));
    }
    const height=speaker.jwdRole==='child'?CHILD_STREET_HEIGHT:ADULT_STREET_HEIGHT;
    const ground=bridge.stationElevation(speaker.x,speaker.y);
    speakerHead.set(X(speaker.x),ground+height*.9,Z(speaker.y));
    speakerChest.copy(speakerHead);speakerChest.y-=height*.22;
    // Narrow poles can cover just one eye. The featured cast has wider heads.
    const side=height*(speaker.special ? .14 : .05);
    const yaw=camera.userData.listenerYaw??0;
    const sx=side*Math.cos(yaw),sz=side*Math.sin(yaw);
    speakerLeft.copy(speakerHead);speakerLeft.x-=sx;speakerLeft.z+=sz;
    speakerRight.copy(speakerHead);speakerRight.x+=sx;speakerRight.z-=sz;
    return [...(points||bodyTargets),speakerHead,speakerChest,speakerLeft,speakerRight];
  }
  function streetPlayerSightlineTargets(){
    const view=playerMesh.userData.streetPaintView;
    if(view?.host.visible)return view.paint.occlusionTargets?.()||null;
    const paint=playerMesh.userData.personFallback;
    if(!paint||paint.material.visible===false)return null;
    for(let node=paint;node;node=node.parent)if(node.visible===false)return null;
    const samples=paint.userData.playerOcclusionPixels??=[[48,23],[24,43],[72,43],[48,105],[35,179],[61,179]];
    const targets=paint.userData.playerOcclusionTargets??=samples.map(()=>new T.Vector3());
    const {width,height}=paint.geometry.parameters;
    paint.updateWorldMatrix(true,false);
    for(let i=0;i<samples.length;i++)targets[i].set((samples[i][0]/96-.5)*width,(.5-samples[i][1]/192)*height,0).applyMatrix4(paint.matrixWorld);
    return targets;
  }
  function inspectStreetPaint(){
    const actors=[];
    forEachStreetBody((actor,root)=>{
      const view=root.userData.streetPaintView,displayed=displayedStreetRoot(root);
      if(!registeredStreetPaint(actor)&&!view)return;
      const bounds=new T.Box3().setFromObject(displayed),size=bounds.getSize(new T.Vector3());
      actors.push({actorId:actor.id||null,voiceId:actor.voiceId||null,characterId:view?.id||registeredStreetPaint(actor),
        displayed:displayed===root?'fallback':'paint',fallbackVisible:root.visible,displayedRoot:displayed.name||displayed.type,
        position:displayed.position.toArray(),bounds:bounds.isEmpty()?null:{min:bounds.min.toArray(),max:bounds.max.toArray(),height:size.y},paint:view?.paint.inspect()||null,startupRequired:!!view?.startupRequired,presented:!!view?.presented,standingOnly:streetPaintManifest?.[view?.id]?.standingOnly===true});
    });
    return {manifestLoaded:!!streetPaintManifest,manifestError:streetPaintManifestError,actors};
  }
  const streetManifestJob=queueCityAsset(()=>({x:X(bridge.player.x),z:Z(bridge.player.y)}),0,async({signal}={})=>{
    try{
      const manifest=await loadStreetCharacterManifest();if(streetPaintOwner.retired||signal?.aborted)return false;
      streetPaintManifest=manifest;installStreetMotionObserver(manifest);prepareStreetPaint();
      if(!startupModelsReady()||bridge.preparingStart)captureStartupAssets();
      return true;
    }catch(error){streetPaintManifestError=String(error?.message||error);console.warn('Street paint manifest unavailable; keeping existing bodies',error);return false}
  },streetPaintOwner);

  function retireNpcMesh(q){
    if(!q)return;
    releaseStreetPaint(q);
    q.userData.atlasMouth?.dispose();
    q.userData.neighborPaint?.dispose();
    scene.remove(q);
    // Atlas materials/textures are shared. Only retire per-actor geometry.
    const geometries=new Set();q.traverse(node=>{if(node.geometry)geometries.add(node.geometry);if(node.isInstancedMesh)node.dispose()});
    for(const geometry of geometries)geometry.dispose();
    for(const material of q.userData.ownedMaterials||[])material.dispose();
  }
  addEventListener("pagehide",event=>{
    quizPortrait.clear();
    releaseStreetPaintViews();
    for(const [actor,mesh] of npcMeshes)mesh.userData.atlasMouth?.sync(mesh.userData.grid,actor,null,true);
    if(event.persisted)return;
    for(const mesh of npcMeshes.values())mesh.userData.atlasMouth?.dispose();
    livingGrass.dispose();

    for(const slot of gardenSlots)for(const m of slot.materials)m.dispose();
    contacts.dispose();contacts.geometry.dispose();contacts.material.dispose();
    art.dispose();
    streetPaintOwner.retired=true;
    for(const material of personFallbackMaterials.values()){material.map.dispose();material.dispose()}
    personFallbackMaterials.clear();
    for(const [state,mesh] of npcMeshes)if(state.jwdRole)retireNpcMesh(mesh);
    for(const slot of buildingSlots)if(slot.building.residential){
      const geometries=new Set();slot.group.traverse(node=>{if(node.geometry)geometries.add(node.geometry);if(node.isInstancedMesh)node.dispose()});
      for(const geometry of geometries)geometry.dispose();
      for(const material of slot.materials)material.dispose();
      slot.label.material.map.dispose();
    }
    for(const root of jwdScenery){
      const geometries=new Set(),materials=new Set(),textures=new Set();root.traverse(node=>{if(node.geometry)geometries.add(node.geometry);if(node.isInstancedMesh)node.dispose();if(node.material){materials.add(node.material);if(node.material.map)textures.add(node.material.map)}});
      for(const geometry of geometries)geometry.dispose();for(const material of materials)material.dispose();for(const texture of textures)texture.dispose();
    }
  });

  const playerMesh=character("player");art.outfit(playerMesh,bridge.germanness);scene.add(playerMesh);

  // The file photo uses the street wardrobe on two stationary rigs. Render only
  // when requested, on the shared renderer. Never turn or dress the live actor.
  let fittingRoom;
  function drawOutfit(canvas,score){
    if(!fittingRoom){
      const room=new T.Scene(),lens=new T.OrthographicCamera(-1.605,1.605,1.07,-1.07,.1,10);
      lens.position.set(0,2.1,5);lens.lookAt(0,.856,0);
      const key=new T.DirectionalLight(0xfff5df,2.1);
      key.position.set(3,5,4);room.add(key,new T.HemisphereLight(0xfffdf8,0xffdbc3,1.95));
      const models=[character("player"),character("player")];
      models[0].position.x=-.729;models[0].rotation.y=-.395;
      models[1].position.x=.735;models[1].rotation.y=Math.PI+.46;
      room.add(...models);
      fittingRoom={room,lens,models};
    }
    const {room,lens,models}=fittingRoom;
    for(const model of models)art.outfit(model,score);
    const {width:w,height:h}=canvas,ctx=canvas.getContext("2d");
    const target=new T.WebGLRenderTarget(w,h),previous=renderer.getRenderTarget();
    target.texture.colorSpace=T.SRGBColorSpace;
    const color=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha(),reset=renderer.info.autoReset;
    try{
      renderer.info.autoReset=false;renderer.setRenderTarget(target);renderer.setClearColor(0,0);
      renderer.clear();renderer.render(room,lens);
      const pixels=new Uint8Array(w*h*4),image=ctx.createImageData(w,h);
      renderer.readRenderTargetPixels(target,0,0,w,h,pixels);
      for(let y=0;y<h;y++)image.data.set(pixels.subarray(y*w*4,(y+1)*w*4),(h-y-1)*w*4);
      ctx.putImageData(image,0,0);
    }finally{
      renderer.setRenderTarget(previous);renderer.setClearColor(color,alpha);renderer.info.autoReset=reset;
      target.dispose();
    }
  }
  const npcMeshes=new Map(),policeMeshes=new Map(),trafficCarMeshes=new Map(),policeVehicleMeshes=new Map(),policeHelicopterMeshes=new Map(),pickupMeshes=new Map();
  if(!amtDirectRoute)for(const car of bridge.getTrafficCars?.()||[])trafficCarMeshes.set(car,makeTrafficCarSlot(car));
  bridge.getNPCs().forEach(n=>{const q=npcAppearance(n);scene.add(q);npcMeshes.set(n,q)});
  bridge.pickups.forEach(p=>{const q=pickup(p);scene.add(q);pickupMeshes.set(p,q)});
  const buildingSightline=new T.Raycaster(),sightlineTarget=new T.Vector3(),sightlineDirection=new T.Vector3(),sightlineBounds=new T.Box3();
  const streetOccluders=buildingSlots.concat(signSlots,gardenSlots,trafficLightSlots,lampSlots);
  let previousOcclusionTime=performance.now();
  function buildingObstructsPlayer(slot,paintTargets=null){
    const px=X(bridge.player.x),pz=Z(bridge.player.y),ground=bridge.stationElevation(bridge.player.x,bridge.player.y);
    // Sample the actual player's silhouette, never an expanded contact footprint.
    for(const point of paintTargets||silhouette){
      if(paintTargets)sightlineTarget.copy(point);
      else sightlineTarget.set(px+point[0],ground+point[1],pz);
      sightlineDirection.subVectors(sightlineTarget,camera.position);
      const distance=sightlineDirection.length();
      buildingSightline.set(camera.position,sightlineDirection.normalize());buildingSightline.near=0;buildingSightline.far=distance-.02;
      if(slot.viewBounds&&!buildingSightline.ray.intersectsBox(slot.viewBounds))continue;
      const hits=buildingSightline.intersectObject(slot.group,true);
      if(hits.some(hit=>{
        let node=hit.object;while(node){if(!node.visible||node===slot.label||node.userData.occlusionDecoration)return false;if(node===slot.group)break;node=node.parent}
        const materials=hit.object.material,m=Array.isArray(materials)?materials[hit.face?.materialIndex||0]:materials;
        // Authored glass does not hide the player, even while the facade fades.
        return m&&(m.userData.baseOpacity??m.opacity)>=.65;
      }))return true;
    }
    return false;
  }
  function updateBuildingOcclusion(now=performance.now(),paintTargets=null,slots=buildingSlots){
    const dt=Math.max(0,(now-previousOcclusionTime)/1000);previousOcclusionTime=now;
    // The box encloses every finite camera-to-paint ray, including speakers.
    // Skipped objects still restore their material gradually as usual.
    if(paintTargets)sightlineBounds.setFromPoints(paintTargets).expandByPoint(camera.position);
    for(const slot of slots){
      slot.obstructing=(!paintTargets||!slot.viewBounds||sightlineBounds.intersectsBox(slot.viewBounds))&&buildingObstructsPlayer(slot,paintTargets);
      if(!slot.obstructing&&slot.opacity===1)continue;
      const target=slot.obstructing?.03:1;
      slot.opacity+=(target-slot.opacity)*(1-Math.exp(-(target<slot.opacity?12:8)*dt));
      if(Math.abs(slot.opacity-target)<.001)slot.opacity=target;
      const faded=slot.opacity<.985;
      for(const m of slot.materials){
        const transparent=faded||m.userData.baseTransparent;
        if(m.transparent!==transparent){m.transparent=transparent;m.needsUpdate=true}
        m.opacity=slot.opacity*m.userData.baseOpacity;m.depthWrite=!faded&&m.userData.baseDepthWrite;
      }
    }
  }
  function updatePowerPlants(){const now=performance.now()*.00016;for(const p of coalSmoke){const t=(now+p.index/coalSmoke.length)%1;p.mesh.position.set(p.x+Math.sin(now*25+p.index)*.52*t,p.y+t*4.5,p.z+Math.cos(now*19+p.index)*.4*t);p.mesh.scale.setScalar(.9+t*1.8);p.mesh.material.opacity=.88*(1-t)}for(const p of coalBelt){const t=(now*4+p.index/coalBelt.length)%1;p.mesh.position.lerpVectors(p.from,p.to,t);p.mesh.rotation.x+=.05;p.mesh.rotation.z+=.04}}
  // The Amt uses the same renderer and canvas as the city, with its own close camera.
  const amtScene=new T.Scene();amtScene.background=new T.Color(0xb8b4a5);
  const amtDayColor=amtScene.background.clone();amtScene.fog=new T.FogExp2(0x040308,0);
  const amtCamera=new T.PerspectiveCamera(69,innerWidth/innerHeight,.06,35),amtMobile=lowPower||matchMedia("(max-width: 700px), (pointer: coarse)").matches;
  amtScene.add(new T.HemisphereLight(0xffffff,0x716b5c,2.2));
  const amtLight=new T.DirectionalLight(0xffeac7,1.5);amtLight.position.set(-3,5,2);amtScene.add(amtLight);
  const am=(color)=>new T.MeshStandardMaterial({color,roughness:.93});
  const paper=am(0xd8cfb7),floor=am(0x777467),wall=am(0xc0b9a7),trim=am(0x554e44),desk=am(0x615e51),screen=am(0x192f32),seat=am(0x536565),skin=am(0xc7a58b),hair=am(0xaaa9a1),coat=am(0x454b4b),otherCoat=am(0x76756d),amber=am(0xeec66d),eye=am(0x27231e),lamp= new T.MeshBasicMaterial({color:0xf7edcf});
  function amtPatina(material,base,seed,repeats){
    const canvas=document.createElement("canvas");canvas.width=canvas.height=256;
    const ctx=canvas.getContext("2d");ctx.fillStyle=base;ctx.fillRect(0,0,256,256);
    let state=seed;const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<1700;i++){const x=random()*256,y=random()*256,r=.3+random()*3.2;
      ctx.fillStyle=random()>.48?"rgba(30,25,18,.075)":"rgba(255,246,214,.065)";
      ctx.fillRect(x,y,r*2,r)}
    for(let i=0;i<55;i++){const x=random()*256,y=random()*256;
      ctx.strokeStyle="rgba(31,25,22,.10)";ctx.lineWidth=.35+random()*.75;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(random()-.5)*24,y+(random()-.5)*8);ctx.stroke()}
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(repeats[0],repeats[1]);
    texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    material.map=texture;material.color.set(0xffffff);material.needsUpdate=true;
  }
  amtPatina(wall,"#b7b3a4",53,[3,2]);
  amtPatina(desk,"#666154",27,[2,1]);amtPatina(seat,"#586b68",77,[1,1]);
  function ab(w,h,d,material,x,y,z){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);amtScene.add(mesh);return mesh}
  function ac(rTop,rBottom,h,material,x,y,z){const mesh=new T.Mesh(new T.CylinderGeometry(rTop,rBottom,h,12),material);mesh.position.set(x,y,z);amtScene.add(mesh);return mesh}
  function amtLabel(words,width=512,height=160,background="#263539",foreground="#e9dfbf",fontRatio=.38){
    const c=document.createElement("canvas");c.width=width;c.height=height;const ctx=c.getContext("2d");ctx.fillStyle=background;ctx.fillRect(0,0,width,height);ctx.fillStyle=foreground;ctx.font=`bold ${Math.floor(height*fontRatio)}px Arial`;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(words,width/2,height/2,width-22);const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;return{canvas:c,ctx,texture};
  }
  function amtPlate(words,x,y,z,w,h){const label=amtLabel(words);const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:label.texture}));mesh.position.set(x,y,z);amtScene.add(mesh);return mesh}
  // Wide, worn waiting hall. Registration is at the left wall; Schalter 3 is to the right.
  const amtFloorEffect=createAmtFloor({THREE:T,renderer,material:floor,mobile:amtMobile});
  addEventListener("pagehide",()=>amtFloorEffect.dispose(),{once:true});
  const steel=am(0x777e78),paperGrey=am(0xb6b3a5),red=am(0x8b3431),rubber=am(0x343937);
  ab(15.4,.12,19.2,floor,0,-.06,-.85);ab(15.4,4,.16,wall,0,2,-10.45);
  for(const x of [-7.7,7.7])ab(.16,4,19.2,wall,x,2,-.85);
  ab(15.4,.12,19.2,paper,0,4.05,-.85);
  const amtLampMaterials=[];
  for(const z of [-7.4,-3.8,0,3.8,7.4]){const material=lamp.clone();amtLampMaterials.push(material);ab(2.8,.025,.54,material,0,3.97,z);ab(2.95,.04,.62,trim,0,4,z)}
  const amtLampWear=createAmtLampWear({THREE:T,materials:amtLampMaterials,floor:amtFloorEffect});
  addEventListener("pagehide",()=>amtLampWear.update(null),{once:true});
  for(const z of [-7.3,-2.9,2,6.7]){ab(.035,.05,15.1,trim,0,3.84,z);ab(15.1,.05,.035,trim,0,3.84,z)}
  for(const x of [-7.57,7.57]){ab(.035,.11,19,trim,x,.26,-.85);ab(.035,.11,19,trim,x,2.15,-.85)}
  // The actual doorway matches the simulation threshold at z=5.55.
  // The left wall has a closed mirror recess; simulation keeps its glass solid.
  const potatoMirror=window.BuergeramtStory.potatoMirror;
  const mirrorLeft=potatoMirror.x-potatoMirror.width/2,mirrorRight=potatoMirror.x+potatoMirror.width/2;
  for(const [left,right] of [[-7.7,mirrorLeft],[mirrorRight,-1.35],[1.35,7.7]])ab(right-left,4,.16,wall,(left+right)/2,2,5.55);
  ab(potatoMirror.width,4-potatoMirror.height,.16,wall,potatoMirror.x,(4+potatoMirror.height)/2,5.55);
  const amtPotatoMirror=createPotatoMirror({THREE:T,scene:amtScene,mirror:potatoMirror,mobile:amtMobile||matchMedia("(pointer: coarse)").matches});
  addEventListener("pagehide",event=>event.persisted?amtPotatoMirror.update(null):amtPotatoMirror.dispose());
  addEventListener("visibilitychange",()=>{if(document.hidden)amtPotatoMirror.update(null)});
  ab(2.7,.82,.16,wall,0,3.59,5.55);
  for(const x of [-1.35,1.35])ab(.08,3.2,.18,trim,x,1.6,5.55);
  const amtLevelDoor=createLevelDoor(T,{width:2.6,height:3.16,color:0xa7aaa1});amtLevelDoor.group.position.z=5.55;amtLevelDoor.group.rotation.y=Math.PI;amtScene.add(amtLevelDoor.group);
  amtPlate("EINGANG / AUSGANG",0,3.35,5.66,2.7,.35);
  ab(1.5,1.57,.58,screen,-4.65,.78,.8);ab(1.14,.72,.025,amber,-4.65,1.18,1.11);
  amtPlate("ANMELDUNG",-4.65,1.68,1.13,1.56,.34);
  ab(14.5,.94,1.12,desk,0, .49,-9.1);ab(14.7,.1,1.21,trim,0,1,-9.03);
  const plainDeskSupplies=[],amtCounterSigns=[];let monitorThree;
  for(const [i,x] of [-5.8,-1.6,3.9,6.2].entries()){
    ab(.055,1.65,.85,steel,x+1.15,1.83,-9.74);
    amtCounterSigns.push(amtPlate(`SCHALTER ${i+1}`,x,2.65,-10.31,1.82,.39));
    const monitor=ab(.6,.37,.09,screen,x-.38,1.24,-9.48);
    plainDeskSupplies.push(monitor);
    if(i===2)monitorThree=monitor;
    plainDeskSupplies.push(ab(.5,.035,.35,paperGrey,x+.36,1.08,-8.78));
    plainDeskSupplies.push(ab(.08,.055,.11,red,x+.39,1.14,-8.79));
    for(let f=0;f<3;f++)plainDeskSupplies.push(ab(.36,.01,.24,paper,x-.35+f*.16,1.055+f*.005,-8.72-f*.1));
  }
  for(const [x,z] of [[-5.9,1.7],[-2.1,1.7],[1.7,1.7],[5.5,1.7],[-5.9,-1.1],[-2.1,-1.1],[1.7,-1.1],[5.5,-1.1]]){
    ab(.74,.07,.68,seat,x,.52,z);ab(.7,.76,.07,seat,x,.92,z-.31);
    for(const leg of [-.28,.28])ab(.045,.45,.045,steel,x+leg,.25,z);
    ab(.9,.05,.045,steel,x,.6,z+.32);
  }
  for(const [words,x,z] of [["IHR BESUCH",-6.3,-10.35],["MELDEWESEN",-4.4,-10.35],["HAUSORDNUNG",5.8,-10.35],["FORMULARE",6.4,-10.35]]){
    amtPlate(words,x,2.15,z,.95,.5);
  }
  for(const x of [-6.8,6.8]){ab(.48,1.3,.4,paperGrey,x,.67,-4.65);amtPlate("FORMULAR",x,1.45,-4.43,.45,.22)}
  for(const [x,z] of [[-4.2,3.6],[4.3,3.6]]){ac(.12,.12,.62,steel,x,.31,z);ab(.86,.045,.045,red,x,.63,z)}
  // The QR is painted onto the sign after the phone invitation is generated.
  const qrCanvas=document.createElement("canvas");qrCanvas.width=256;qrCanvas.height=256;
  const qrCtx=qrCanvas.getContext("2d");qrCtx.fillStyle="#f6f3e9";qrCtx.fillRect(0,0,256,256);
  const qrTexture=new T.CanvasTexture(qrCanvas);qrTexture.colorSpace=T.SRGBColorSpace;
  ab(2.8,2.65,.12,trim,0,1.54,-4.22);
  ab(2.63,2.48,.025,paper,0,1.54,-4.145);
  amtPlate("SCANNEN · NAME EINTRAGEN",0,2.46,-4.11,2.48,.4);
  const qrMesh=new T.Mesh(new T.PlaneGeometry(1.76,1.76),new T.MeshBasicMaterial({map:qrTexture}));
  qrMesh.position.set(0,1.39,-4.103);amtScene.add(qrMesh);
  let amtQrSource="";
  function setAmtQr(svg){if(!svg||svg===amtQrSource)return;amtQrSource=svg;const picture=new Image();picture.onload=()=>{qrCtx.fillStyle="#f6f3e9";qrCtx.fillRect(0,0,256,256);qrCtx.drawImage(picture,0,0,256,256);qrTexture.needsUpdate=true};picture.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg)}
  const amtCharacters=[],amtTextureLoader=new T.TextureLoader();
  // The simulation includes the complete frame's shallow wall projection.
  const president=window.BuergeramtStory.presidentPortrait,presidentFrame=new T.Group();
  presidentFrame.name="Bundespräsident · Frank-Walter Steinmeier";
  presidentFrame.position.set(president.x,2.22,president.z);presidentFrame.rotation.y=Math.PI;presidentFrame.scale.setScalar(.88);amtScene.add(presidentFrame);
  const frameGold=new T.MeshStandardMaterial({color:0xe2b853,metalness:.05,roughness:.4,emissive:0x7a541e,emissiveIntensity:.4}),frameDark=am(0x51402a);
  function portraitBox(w,h,d,material,x,y,z){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);presidentFrame.add(mesh);return mesh}
  portraitBox(1.72,2.25,.09,frameDark,0,0,0);
  for(const [w,h,x,y] of [[.13,2.25,-.795,0],[.13,2.25,.795,0],[1.72,.13,0,1.06],[1.72,.13,0,-1.06]])portraitBox(w,h,.12,frameGold,x,y,.065);
  for(const [w,h,x,y] of [[.028,2,-.733,0],[.028,2,.733,0],[1.49,.028,0,.99],[1.49,.028,0,-.99]])portraitBox(w,h,.04,frameGold,x,y,.14);
  const rosetteGeometry=new T.SphereGeometry(.075,8,6);
  for(const x of [-.795,.795])for(const y of [-1.06,1.06]){const rosette=new T.Mesh(rosetteGeometry,frameGold);rosette.position.set(x,y,.11);rosette.scale.z=.4;presidentFrame.add(rosette)}
  const presidentFallback=amtLabel("BUNDESPRÄSIDENT",512,256,"#443b2c","#ead39a");
  const presidentMaterial=new T.MeshBasicMaterial({map:presidentFallback.texture});
  const presidentCanvas=new T.Mesh(new T.PlaneGeometry(1.45,1.94),presidentMaterial);presidentCanvas.position.z=.125;presidentFrame.add(presidentCanvas);
  const amtPortraitMelt=createAmtPortraitMelt({THREE:T,material:presidentMaterial,frame:presidentFrame,floor:amtFloorEffect,position:president,width:1.45*.88});
  addEventListener("pagehide",()=>amtPortraitMelt.update(null),{once:true});
  const presidentName=amtLabel("FRANK-WALTER STEINMEIER",768,128,"#e1c174","#17130c",.75),presidentNameplate=new T.Mesh(new T.PlaneGeometry(1.55,.16),new T.MeshBasicMaterial({map:presidentName.texture}));
  presidentNameplate.position.set(0,-1.06,.14);presidentFrame.add(presidentNameplate);
  function amtPaintMaterial(height){
    const material=new T.MeshBasicMaterial({transparent:true,alphaTest:.035,depthWrite:true,side:T.DoubleSide,forceSinglePass:true});
    const breath={value:0};material.userData.breath=breath;material.userData.pulse={value:0};
    material.onBeforeCompile=shader=>{shader.uniforms.amtBreath=breath;shader.uniforms.amtBodyHeight={value:height};
      // Continuous chest/shoulder motion, with the lower body and sole pivot planted.
      shader.vertexShader="uniform float amtBreath;\nuniform float amtBodyHeight;\n"+shader.vertexShader.replace("#include <begin_vertex>",
        "#include <begin_vertex>\nfloat amtUpper=smoothstep(-amtBodyHeight*.42,amtBodyHeight*.1,position.y);transformed.y+=.008*amtBreath*amtUpper;transformed.x*=1.+.006*amtBreath*amtUpper;");
    };
    return installCharacterPaint(material);
  }
  function amtTexture(url,onLoad,onError,required=false){
    let retired=false;
    const request=new AbortController();
    const texture=new T.Texture(),load=({signal}={})=>retired?Promise.resolve(null):signal?loadTextureImage(url,signal).then(image=>{
      if(retired||signal.aborted)return null;texture.image=image;texture.needsUpdate=true;onLoad?.(texture);return texture;
    }):new Promise(resolve=>amtTextureLoader.load(url,loaded=>{
      if(!retired){texture.image=loaded.image;texture.needsUpdate=true;onLoad?.(texture)}resolve(texture);
    },undefined,error=>{onError?.(error);resolve(null)}));
    texture.addEventListener("dispose",()=>{retired=true;request.abort()});
    texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;
    texture.minFilter=texture.magFilter=T.LinearFilter;
    const loading=(bridge.queueAssetLoad?bridge.queueAssetLoad(load,{background:required&&officePreparationBackground,group:required?'office':null,signal:request.signal}):load()).catch(error=>{onError?.(error);return null});
    if(required){officeAssetTotal++;officeAssetPending++;loading.then(result=>{if(!result)officeAssetFailures++}).finally(officeAssetSettled)}
    return texture;
  }
  function amtUv(actor,col,row,cols,rows){
    const u0=col/cols,v0=1-(row+1)/rows;
    for(let i=0;i<actor.uv.count;i++)actor.uv.setXY(i,u0+actor.base[i*2]/cols,v0+actor.base[i*2+1]/rows);
    actor.uv.needsUpdate=true;
  }
  function amtCharacter(name,x,z,phase=0,height=1.9,identity={}){
    const performance=name==="clerk";
    const url=`./assets/buergeramt/characters/${performance?"clerk-performance":name}${amtMobile?"-mobile":""}.webp?v=20261011-published-features`;
    const geometry=new T.PlaneGeometry(height*192/416,height),uv=geometry.attributes.uv,base=Float32Array.from(uv.array);
    const mesh=new T.Mesh(geometry,amtPaintMaterial(height));
    mesh.position.set(x,height/2,z);amtScene.add(mesh);
    const actor={name,url,mesh,uv,base,phase,frame:-1,renderKey:"",performance,lead:performance&&x===3.9,lipId:performance?(x===3.9?"clerk":x===-5.8?"clerk-left":"clerk-middle"):name,...identity};
    window.GermanyAmtLips.installMask(T,actor);amtCharacters.push(actor);
  }
  amtCharacter("clerk",3.9,-9.77,.25,1.82,{id:"amt-brunhilde-knick",fullName:"Brunhilde Knick",voiceId:"amt-brunhilde-knick",animationId:"clerk-desk-3",counter:3});
  amtCharacter("clerk",-5.8,-9.77,1.4,1.76,{id:"amt-brunhilde-knick",fullName:"Brunhilde Knick",voiceId:"amt-brunhilde-knick",animationId:"clerk-desk-1",counter:1});
  amtCharacter("clerk",-1.6,-9.77,2.2,1.76,{id:"amt-brunhilde-knick",fullName:"Brunhilde Knick",voiceId:"amt-brunhilde-knick",animationId:"clerk-desk-2",counter:2});
  amtCharacter("clerk",6.2,-9.77,2.8,1.82,{id:"amt-brunhilde-knick",fullName:"Brunhilde Knick",voiceId:"amt-brunhilde-knick",animationId:"clerk-desk-4",counter:4});
  amtCharacter("renter",-5.9,1.39,0,1.83,{id:"amt-konrad-wohnungszettel",fullName:"Konrad Wohnungszettel",voiceId:"amt-konrad-wohnungszettel"});
  amtCharacter("parent",5.5,1.39,1.1,1.9,{id:"amt-mechthild-elternbogen",fullName:"Mechthild Elternbogen",voiceId:"amt-mechthild-elternbogen"});
  amtCharacter("pensioner",1.7,-1.39,2.0,1.82,{id:"amt-wolfram-rentenbescheid",fullName:"Wolfram Rentenbescheid",voiceId:"amt-wolfram-rentenbescheid"});
  const amtMoving=[],amtWalkSpare=createAmtWalkSpare();
  for(const [id,height] of [["aktenkurier",1.96],["archivbotin",1.77],["formularsammler",1.85],
                            ["nummernfluesterer",1.84],["nachtschichtmelderin",1.8],["pfandarchitektin",1.72],
                            ["kopiependler",1.84],["warteschlangenpoetin",1.83]]){
    const geometry=new T.PlaneGeometry(height*320/416,height),uv=geometry.attributes.uv,base=Float32Array.from(uv.array);
    const mesh=new T.Mesh(geometry,amtPaintMaterial(height));
    mesh.visible=false;amtScene.add(mesh);
    const walkFrames=["aktenkurier","archivbotin"].includes(id)?16:8;
    const actor={id,height,mesh,uv,base,walkFrames,cell:-1,renderKey:""};
    window.GermanyAmtLips.installMask(T,actor);amtMoving.push(actor);
  }
  const amtPaintedProps=[];
  function amtPaintedProp(column,width,height,x,y,z,turn=0){
    const geometry=new T.PlaneGeometry(width,height),uv=geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setX(i,(column*384+4+uv.getX(i)*376)/1536);
    uv.needsUpdate=true;
    const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({transparent:true,alphaTest:.035,depthWrite:true,side:T.DoubleSide}));
    mesh.position.set(x,y,z);mesh.rotation.y=turn;mesh.visible=false;
    amtScene.add(mesh);amtPaintedProps.push(mesh);
  }
  // Both floor piles sit beyond the archive shelves' front ends (z=-5.74).
  amtPaintedProp(0,.95,2.5,-6.8,1.28,-5.55);
  amtPaintedProp(1,1.05,2.75,6.8,1.4,-5.55);
  amtPaintedProp(2,.65,1.45,-6.65,2.58,-10.27);
  amtPaintedProp(3,1.15,2.85,7.55,1.55,.2,-Math.PI/2);
  let amtImagesRequested=false,officeDetail=null,officeAssetPending=0,officeAssetFailures=0,officeAssetTotal=0,officePreparationBackground=false,officeShadersRequested=false;
  const amtStationaryDetails=new Map();
  async function compileAmtPaint(root,fog=root.material?.fog,signal){
    const compile=(reflection,part=root)=>{
      if(root!==amtScene&&!root.parent)throw new DOMException('Retired office paint','AbortError');
      const material=root.material,previous=material?.fog,mask=amtCamera.layers.mask;if(material)material.fog=fog;
      // Light counts also participate in Basic-material program keys. Match
      // the real room, actor, and reflected-actor passes, then restore now.
      amtCamera.layers.mask=root===amtScene?1:reflection?6:2;
      try{return reflection?amtPotatoMirror.prepare(renderer,part,amtCamera,amtScene):renderer.compileAsync(part,amtCamera,amtScene)}
      finally{if(material)material.fog=previous;amtCamera.layers.mask=mask}
    };
    if(root===amtScene&&officePreparationBackground&&(lowPower||globalThis.GermanyAssetQueue?.pressure)){
      // Three traverses every mesh synchronously before it can poll shader
      // completion. Give the city frames between small groups, with the real
      // scene as the light source. Only read the original meshes and parents.
      const objects=[],boxMaterials=new Set();
      function collect(node){
        // The waiting room repeats the same plain boxes for every chair
        // and desk. Their dimensions do not affect the program key. Keep
        // instanced draws, children and custom geometries on their own path.
        if(node.constructor===T.Mesh&&!node.children.length&&node.geometry.type==='BoxGeometry'){
          if(boxMaterials.has(node.material))return;
          boxMaterials.add(node.material);
        }
        if(node.material)objects.push(node); // compile also visits its descendants
        else node.children.forEach(collect);
      }
      collect(root);
      for(const reflection of [false,true])for(let i=0;i<objects.length;i+=12){
        if(officePreparationBackground)await new Promise(resolve=>{
          if(globalThis.requestIdleCallback)globalThis.requestIdleCallback(resolve,{timeout:60});
          else setTimeout(resolve,16);
        });
        if(signal?.aborted)throw signal.reason||new DOMException('Office preparation cancelled','AbortError');
        const batch=new T.Group();
        // Borrow references for compile only. add() would detach live objects.
        batch.children=objects.slice(i,i+12);
        await compile(reflection,batch);
      }
      return;
    }
    await compile(false);await compile(true);
  }
  function officeAssetSettled(){
    officeAssetPending--;
    if(officeAssetPending||officeShadersRequested)return;
    officeShadersRequested=true;officeAssetTotal++;officeAssetPending++;
    const prepare=async({signal}={})=>{await compileAmtPaint(amtScene,undefined,signal);if(!signal?.aborted)await compileAmtPaint(amtActorEnvironment)};
    (bridge.queueAssetLoad?bridge.queueAssetLoad(prepare,{background:officePreparationBackground,group:'office'}):prepare())
      .catch(error=>{officeAssetFailures++;console.warn('Bürgeramt shader preparation unavailable',error)})
      .finally(()=>officeAssetPending--);
  }
  function loadAmtImages({background=false}={}){
    if(amtImagesRequested){
      if(!background&&officePreparationBackground){
        officePreparationBackground=false;
        bridge.promoteAssetLoads?.('office');
      }
      return;
    }
    amtImagesRequested=true;officePreparationBackground=background;
    officeAssetTotal++;officeAssetPending++;
    const loadLipProfiles=async({signal}={})=>{
      const response=await fetch('./assets/buergeramt/characters/mouth-profiles.json?v=20261231-office-lips',{signal});
      if(!response.ok)throw new Error('Lip profiles unavailable: '+response.status);
      const profiles=await response.json();if(!signal?.aborted)window.GermanyAmtLips.setProfiles(profiles,validateMouthProfile);
    };
    (bridge.queueAssetLoad?bridge.queueAssetLoad(loadLipProfiles,{background:officePreparationBackground,group:'office'}):loadLipProfiles()).catch(error=>{officeAssetFailures++;console.warn('Bürgeramt painted lip profiles unavailable',error)}).finally(officeAssetSettled);
    amtTexture('./assets/buergeramt/mirror/potato-skin.webp?v=20261013-live-mirror',texture=>amtPotatoMirror.setSkinTexture(texture),undefined,true);
    amtTexture("./assets/buergeramt/president-steinmeier.webp?v=20261012-portrait",texture=>{presidentMaterial.map=texture;presidentMaterial.needsUpdate=true;amtPortraitMelt.setTexture(texture);presidentFallback.texture.dispose()},undefined,true);
    officeAssetTotal++;officeAssetPending++;
    const loadDetail=({signal}={})=>import("./assets/buergeramt/office-detail.js?v=20261011-published-features").then(()=>{
      if(signal?.aborted)return;
      const detail=window.GermanyAmtOfficeDetail.create(T,{compact:amtMobile,anisotropy:renderer.capabilities.getMaxAnisotropy()});
      detail.attach(amtEnvironment);isolateAmtMaterials(amtEnvironment);
      officeDetail=detail;
      for(const mesh of plainDeskSupplies)mesh.visible=false;
      window.BuergeramtLevel?.setOfficeObstacles(detail.obstacles);
    });
    (bridge.queueAssetLoad?bridge.queueAssetLoad(loadDetail,{background:officePreparationBackground,group:'office'}):loadDetail()).catch(error=>{officeAssetFailures++;console.warn("Bürgeramt office detail unavailable",error)}).finally(officeAssetSettled);
    const textures=new Map();
    for(const actor of amtCharacters){
      let texture=textures.get(actor.url);
      if(!texture){texture=amtTexture(actor.url,undefined,undefined,true);textures.set(actor.url,texture)}
      actor.atlas=texture;actor.mesh.material.map=texture;actor.mesh.material.needsUpdate=true;
      const detailUrl=`./assets/buergeramt/characters/${actor.performance?"clerk-performance":actor.name}-detail.webp?v=20261011-published-features`;
      actor.detailUrl=detailUrl;
    }
    for(const actor of amtMoving){
      const url=`./assets/buergeramt/characters/${actor.id}-motion${amtMobile?"-mobile":""}.webp?v=20261011-published-features`;
      const texture=amtTexture(url,()=>{actor.mesh.visible=true},error=>console.warn("Bürgeramt character unavailable",actor.id,error),true);
      actor.atlas=texture;
      actor.mesh.material.map=texture;actor.mesh.material.needsUpdate=true;
    }
    const texture=amtTexture("./assets/buergeramt/office-props.webp?v=20261011-published-features",
      ()=>{for(const mesh of amtPaintedProps)mesh.visible=true},undefined,true);
    texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;
    texture.minFilter=texture.magFilter=T.LinearFilter;
    for(const mesh of amtPaintedProps){mesh.material.map=texture;mesh.material.needsUpdate=true}
  }
  function amtSnapshot(actor){const height=actor.height||actor.mesh.geometry.parameters.height;return{rotation:actor.mesh.rotation.y,height,foot:actor.mesh.position.y-height*actor.mesh.scale.y/2,ground:[actor.mesh.position.x,actor.mesh.position.z],direction:actor.direction,renderKey:actor.renderKey,opacity:actor.mesh.material.opacity,depthTest:actor.mesh.material.depthTest,renderOrder:actor.mesh.renderOrder,layer:actor.mesh.layers.mask,foreground:!!actor.mesh.userData.amtForeground}}
  function clearAmtTurnPaint(){
    const actor=amtMoving[0];
    if(!actor.turnDetail)return;
    if(actor.mesh.material.map===actor.turnDetail){actor.mesh.material.map=actor.atlas;actor.mesh.material.needsUpdate=true;actor.renderKey=""}
    actor.turnDetail.dispose();actor.turnDetail=null;
  }
  function clearAmtWalkDetails(){
    amtWalkSpare.release();
    for(const actor of amtMoving){
      if(actor.mesh.material.map===actor.walkDetail||actor.mesh.material.map===actor.detail){actor.mesh.material.map=actor.atlas;actor.renderKey=""}
      actor.walkDetail?.dispose();actor.walkDetail=null;actor.walkDirection="";actor.walkView="";
      actor.detail?.dispose();actor.detail=null;
    }
  }
  addEventListener("pagehide",clearAmtWalkDetails);
  function animateAmtCharacters(now,level){
    const speech=level.lipSpeech;
    for(const actor of amtCharacters){
      actor.mesh.rotation.set(0,Math.atan2(amtCamera.position.x-actor.mesh.position.x,amtCamera.position.z-actor.mesh.position.z),0);
      const speaking=speech?.active&&(speech.actor===actor.id||speech.actor===actor.lipId||actor.performance&&speech.actor==="clerk-"+actor.counter);
      const frame=actor.performance?actor.lead?level.clerkPerformance.row*8+level.clerkPerformance.frame:Math.floor(now/250+actor.phase*8)%8:Math.floor(now/1000*24+actor.phase*24)%64;
      actor.frame=frame;
      const distance=Math.hypot(amtCamera.position.x-actor.mesh.position.x,amtCamera.position.z-actor.mesh.position.z),close=speaking||distance<4.5||officeAim===actor;
      if((close||distance<6)&&!actor.detail&&actor.detailUrl){
        if(!amtStationaryDetails.has(actor.detailUrl))amtStationaryDetails.set(actor.detailUrl,amtTexture(actor.detailUrl));
        actor.detail=amtStationaryDetails.get(actor.detailUrl);
      }
      const detailed=close&&!!actor.detail?.image;
      const texture=detailed?actor.detail:actor.atlas;
      if(texture&&actor.mesh.material.map!==texture){actor.mesh.material.map=texture;actor.mesh.material.needsUpdate=true}
      const paintedFrame=actor.performance?(window.GermanyAmtLips?.clerkPaintFrame?.(frame)??frame):frame;
      const row=Math.floor(paintedFrame/8),col=paintedFrame%8;
      actor.mouthPose=actor.performance?row:undefined;
      const key=detailed?actor.performance?`detail:${row===5?8+col:row}`:"detail":"atlas:"+paintedFrame;
      if(key!==actor.renderKey){actor.renderKey=key;
        if(detailed&&actor.performance)amtUv(actor,row===5?col:row,row===5?1:0,8,2);
        else if(detailed)amtUv(actor,0,0,1,1);
        else amtUv(actor,col,row,8,actor.performance?6:8);
      }
      const breath=Math.sin(now/1900+actor.phase*3)*.78+Math.sin(now/3300+actor.phase*5)*.22;
      actor.mesh.material.userData.breath.value=breath;
      actor.mesh.rotation.set(0,Math.atan2(amtCamera.position.x-actor.mesh.position.x,amtCamera.position.z-actor.mesh.position.z),0);
      actor.mesh.scale.set(1,1,1);actor.mesh.position.y=actor.mesh.geometry.parameters.height/2;
      const id=actor.lead?'clerk':actor.animationId??actor.id,fogExempt=level.fever?.active&&level.fever.id===id;
      if(actor.mesh.material.fog===fogExempt){actor.mesh.material.fog=!fogExempt;actor.mesh.material.needsUpdate=true}
    }
  }
  const amtNeutral=new T.Color(0xffffff),amtTone={dread:new T.Color(0xaeb3c9),warning:new T.Color(0xc7adb8),procedural:new T.Color(0xc0c8c0),relief:new T.Color(0xd6c5a5)};
  const amtTint=new T.Color(),amtGlow=window.BuergeramtFever.createGlow();
  // One soft light behind the speaker. It inherits the billboard and mirror
  // pose, respects room depth and never writes depth into transparent gaps.
  const amtHalo=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{phase:{value:0},strength:{value:0}},
    vertexShader:`varying vec2 point;
      void main(){point=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 point;
      uniform float phase, strength;
      void main(){
        float r=length(point);
        float bend=.07*sin(6.*point.y+phase)*cos(5.*point.x-phase);
        float rim=(r-.43-.055*sin(phase)+bend)/.18;
        float falloff=(.54*exp(-rim*rim)+.46*exp(-3.*r*r))*(1.-smoothstep(.76,1.,r));
        vec3 hue=.54+.46*cos(vec3(0.,2.1,4.2)+phase+4.*point.x+5.*r);
        gl_FragColor=vec4(hue,strength*(.78+.22*sin(phase))*falloff);
      }`
  }));
  // Paint before the transparent Gaussian patches, which do not write depth.
  // Sorting at the same order as the face lets the glow cover leaning poses.
  amtHalo.layers.set(1);amtHalo.renderOrder=199;amtHalo.visible=false;
  let amtHaloOwner=null;
  const amtHaloTarget=new T.Vector3();
  function updateAmtColor(level){
    const mood=level.characterMood;
    const dt=amtGlow.update(level,amtReducedMotion.matches);
    const blend=1-Math.exp(-dt/1.05);
    amtHalo.visible=false;
    for(const actor of [...amtCharacters,...amtMoving]){
      const {mesh}=actor,material=mesh.material;
      const selected=mood?.id===(actor.lead?'clerk':actor.id);
      // Ease the actual color so switching tone or counter cannot snap a tint.
      const tint=selected?Math.min(actor.lead ? .22 : .25,.08+Math.abs(mood.valence)*(actor.lead ? .16 : .2)):0;
      amtTint.copy(amtNeutral).lerp(amtTone[mood?.tone]||amtTone.procedural,tint);
      material.color.lerp(amtTint,blend);
      const glowing=amtGlow.strength>0&&amtGlow.id===(actor.animationId??actor.id);
      material.userData.pulse.value=glowing?amtGlow.pulse:0;
      if(!glowing)continue;
      const {width,height}=mesh.geometry.parameters;
      const face=window.GermanyAmtLips?.displayedMouth(actor);
      amtHaloTarget.set(width*((face?.[0]??.5)-.5),height*((face?.[1]??.76)-.45),-.045);
      amtHalo.position.lerp(amtHaloTarget,amtHaloOwner===mesh?1-Math.exp(-dt/.22):1);
      amtHaloOwner=mesh;
      amtHalo.scale.set(height*.61,height*.71,1);
      amtHalo.material.uniforms.phase.value=amtGlow.phase;
      amtHalo.material.uniforms.strength.value=amtGlow.strength;
      amtHalo.visible=true;
    }
    if(!amtHalo.visible)amtHaloOwner=null;
  }
  function animateAmtMoving(now,level){
    const states=level.characters||[];
    for(const actor of amtMoving){
      const state=states.find(item=>item.id===actor.id);
      if(!state)continue;
      actor.mesh.position.set(state.x,actor.height/2,state.z);
      actor.mesh.rotation.set(0,Math.atan2(amtCamera.position.x-state.x,amtCamera.position.z-state.z),0);
      const distance=Math.hypot(amtCamera.position.x-state.x,amtCamera.position.z-state.z),close=distance<5||officeAim===actor;
      if(close&&!actor.detail){const url=`./assets/buergeramt/characters/${actor.id}-detail.webp?v=20261011-published-features`;
        actor.detail=amtTexture(url,undefined,error=>console.warn("Bürgeramt detail unavailable",actor.id,error));}
      const omen=level.omen,facePlayer=actor.id==="aktenkurier"&&["approach","blackout","glare","unwind"].includes(omen.phase);
      const fogExempt=actor.id==="aktenkurier"&&!!omen.phase||level.fever?.active&&level.fever.id===actor.id;
      if(actor.mesh.material.fog===fogExempt){actor.mesh.material.fog=!fogExempt;actor.mesh.material.needsUpdate=true}
      const turning=actor.id==="aktenkurier"&&omen.phase==="turn",departing=actor.id==="aktenkurier"&&["depart","recover"].includes(omen.phase);
      if(actor.id==="aktenkurier"){
        if(actor.turnVisit!==omen.visit){clearAmtTurnPaint();actor.turnVisit=omen.visit}
        // Prepare only this encounter's selected variant through the shared queue.
        // A failed load retains the existing directional paint without retrying.
        if(omen.phase==="approach"&&!actor.turnDetail){
          const small=lowPower||amtMobile&&(window.devicePixelRatio||1)<1.5;
          actor.turnDetail=amtTexture(`./assets/buergeramt/characters/aktenkurier-turn${small?"-mobile":""}.webp?v=20261011-painted-turn`);
        }
        if(!omen.phase)clearAmtTurnPaint();
      }
      const heading=state.heading??({down:0,right:Math.PI/2,up:Math.PI,left:-Math.PI/2}[state.direction]??0);
      const relative=Math.atan2(Math.sin(heading-actor.mesh.rotation.y),Math.cos(heading-actor.mesh.rotation.y));
      const travelDirection=amtWalkDirection(relative,actor.walkView);actor.walkView=travelDirection;
      const direction=facePlayer?"down":departing?"up":turning?state.direction:travelDirection;
      actor.direction=direction;
      // Hold the registered frontal gesture as the paint becomes a relief.
      const row=facePlayer&&omen.life.opacity>0?5:state.mode==="walk"||turning?({down:0,right:1,up:2,left:3}[direction]??0):({work:4,gesture:5,look:6,flinch:7}[state.mode]??4);
      if(close&&row<4&&!turning&&actor.walkDirection!==direction){
        if(actor.mesh.material.map===actor.walkDetail){actor.mesh.material.map=actor.atlas}
        const previousDirection=actor.walkDirection;
        actor.walkDirection=direction;
        const smallDetail=amtMobile&&actor.walkFrames===16;
        const url=`./assets/buergeramt/characters/${actor.id}-walk-${direction}-detail${smallDetail?"-mobile":""}.webp?v=20261011-published-features`;
        actor.walkDetail=amtWalkSpare.exchange(actor.id,direction,actor.walkDetail,previousDirection,()=>amtTexture(url,undefined,error=>console.warn("Bürgeramt walk detail unavailable",actor.id,error)));
      }
      // The simulation's distance clock keeps its cadence and action boundaries.
      // Denser art samples the same normalized phase; it never speeds up the walk.
      const sample=turning?0:row<4?Math.min(actor.walkFrames-1,Math.floor((state.phase??state.frame/8)*actor.walkFrames)):state.frame;
      const cell=row<4?row*actor.walkFrames+sample:4*actor.walkFrames+(row-4)*8+sample;
      actor.cell=cell;
      const actionDetail=close&&row>=4&&!!actor.detail?.image;
      const walkDetail=close&&row<4&&actor.walkDirection===direction&&!!actor.walkDetail?.image;
      const turnDetail=turning&&!!actor.turnDetail?.image,turnFrame=Math.min(8,Math.floor(omen.turnProgress*9));
      actor.mouthPose=turnDetail||row<4?null:row-4;
      actor.mouthWalk=row<4&&!turning?{direction,sample}:null;
      actor.mouthSample=sample;
      const texture=turnDetail?actor.turnDetail:actionDetail?actor.detail:walkDetail?actor.walkDetail:actor.atlas;
      if(texture&&actor.mesh.material.map!==texture){const hadMap=!!actor.mesh.material.map;actor.mesh.material.map=texture;if(!hadMap)actor.mesh.material.needsUpdate=true}
      const key=turnDetail?`turn:${turnFrame}`:actionDetail?`detail:${row}`:walkDetail?`walk:${row}:${sample}`:`atlas:${cell}`;
      if(key!==actor.renderKey){actor.renderKey=key;
        if(turnDetail)amtUv(actor,turnFrame%3,Math.floor(turnFrame/3),3,3);
        else if(actionDetail)amtUv(actor,row-4,0,4,1);
        else if(walkDetail)amtUv(actor,sample%4,Math.floor(sample/4),4,actor.walkFrames/4);
        else {const cols=actor.walkFrames===16?12:8;amtUv(actor,cell%cols,Math.floor(cell/cols),cols,8)}
      }
      if(distance>7){amtWalkSpare.release(actor.id);actor.walkDetail?.dispose();actor.walkDetail=null;actor.walkDirection="";actor.detail?.dispose();actor.detail=null}
      actor.mesh.material.userData.breath.value=Math.sin(now/1750+actor.height*7)*.75+Math.sin(now/2900+actor.height*11)*.25;
      actor.mesh.scale.y=1;actor.mesh.position.y=actor.height/2;
    }
    updateAmtColor(level);
  }
  const callCanvas=document.createElement("canvas");callCanvas.width=768;callCanvas.height=256;const callCtx=callCanvas.getContext("2d");const callTexture=new T.CanvasTexture(callCanvas);callTexture.colorSpace=T.SRGBColorSpace;
  ab(3.3,1.1,.11,screen,0,3.43,-4.22);
  const callMesh=new T.Mesh(new T.PlaneGeometry(3,1),new T.MeshBasicMaterial({map:callTexture}));callMesh.position.set(0,3.43,-4.151);amtScene.add(callMesh);
  const omenScene=new T.Scene(),omenCamera=new T.OrthographicCamera(-1,1,1,-1,0,1),omenFocus=new T.Vector3(),feverCorner=new T.Vector3();
  const omenMaterial=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,
    uniforms:{focus:{value:new T.Vector2(.5,.5)},radius:{value:new T.Vector2(.25,.45)},bodyWindow:{value:new T.Vector4(0,0,1,1)},strength:{value:0},clock:{value:0},reveal:{value:0},theme:{value:0},tint:{value:new T.Color()},progress:{value:0}},
    vertexShader:"varying vec2 spotUv;void main(){spotUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}",
    fragmentShader:`varying vec2 spotUv;uniform vec2 focus;uniform vec2 radius;
      uniform vec4 bodyWindow;uniform float strength;uniform float clock;uniform float reveal;uniform float theme;uniform vec3 tint;uniform float progress;
      float lineInk(float d,float width){return exp(-d*d/(width*width));}
      float boxInk(vec2 p,vec2 b){vec2 q=abs(p)-b;return lineInk(abs(max(q.x,q.y)),.018);}
      mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
      float digit(vec2 p,float n){
        // Seven-segment bureaucracy, continuously transported rather than flashing.
        float a=step(abs(p.x),.12)*lineInk(p.y-.22,.017),d=step(abs(p.x),.12)*lineInk(p.y+.22,.017),g=step(abs(p.x),.12)*lineInk(p.y,.017);
        float b=lineInk(p.x-.13,.017)*step(abs(p.y-.11),.10),c=lineInk(p.x-.13,.017)*step(abs(p.y+.11),.10);
        float e=lineInk(p.x+.13,.017)*step(abs(p.y+.11),.10),f=lineInk(p.x+.13,.017)*step(abs(p.y-.11),.10);
        return n<.5?a+b+c+d+e+f:n<1.5?b+c:n<2.5?a+b+g+e+d:n<3.5?a+b+g+c+d:n<4.5?f+g+b+c:n<5.5?a+f+g+c+d:n<6.5?a+f+g+c+d+e:n<7.5?a+b+c:n<8.5?a+b+c+d+e+f+g:a+b+c+d+f+g;
      }
      float motif(vec2 p,float t){
        float m=0.;
        if(theme<1.5){m=lineInk(length(p)-1.15-.10*sin(t),.04);}
        else if(theme<2.5){ // archive drawers: depth compresses around the witness
          vec2 q=vec2(p.x*(1.+.18*sin(p.y*.7+t)),p.y+t*.22);vec2 c=mod(q+vec2(.75,.22),vec2(1.5,.44))-vec2(.75,.22);
          m=boxInk(c,vec2(.64,.17))+lineInk(length(c-vec2(0.,.015))-.055,.012);
        }else if(theme<3.5){ // forms bend along one continuous fold
          vec2 q=rot(.12*sin(t*.3))*p;q.x+=.25*sin(q.y*.8+t);vec2 c=mod(q+vec2(.7,.85),vec2(1.4,1.7))-vec2(.7,.85);
          m=boxInk(c,vec2(.54,.71))+lineInk(c.x-.15*sin(c.y*3.+t),.018)+.3*lineInk(sin(c.y*22.),.13)*step(abs(c.x),.43);
        }else if(theme<4.5){
          vec2 q=vec2(p.x,p.y+t*.18),cell=floor((q+vec2(.4,.5))/vec2(.8,1.));vec2 c=mod(q+vec2(.4,.5),vec2(.8,1.))-vec2(.4,.5);
          float n=mod(abs(cell.x+cell.y*3.),10.);m=digit(c,n)+.15*boxInk(c,vec2(.32,.39));
        }else if(theme<5.5){ // phone windows sink; no ringing flash
          vec2 q=rot(.08*sin(t*.25))*p;q.y+=t*.12;vec2 c=mod(q+vec2(.55,.85),vec2(1.1,1.7))-vec2(.55,.85);
          m=boxInk(c,vec2(.28,.55))+lineInk(length(c-vec2(0.,-.43))-.035,.012)+.5*lineInk(c.y-.11*sin(c.x*10.+t),.025)*step(abs(c.x),.21);
        }else if(theme<6.5){
          vec2 q=p;q.x+=.24*sin(q.y*.9+t*.4);float edge=lineInk(abs(q.x)-1.3,.022);float teeth=.3*lineInk(abs(q.x)-1.29-.05*sin(q.y*35.),.018);
          m=edge+teeth+.5*lineInk(sin((q.y+t*.20)*28.),.13)*step(abs(q.x),1.23);
        }else if(theme<7.5){
          for(int i=0;i<6;i++){float z=float(i)*.28;vec2 q=rot(.10*sin(t*.18+z))*p;m+=boxInk(q,vec2(.95+z,.9+z*.8))*(.65-z*.2);}
        }else if(theme<8.5){
          vec2 q=vec2(p.x,p.y+t*.12),c=mod(q+vec2(.6,.8),vec2(1.2,1.6))-vec2(.6,.8);
          m=boxInk(c,vec2(.30,.50))+lineInk(length(c-vec2(0.,.40))-.31,.018)*step(.40,c.y)+.4*lineInk(c.y+.1,.02)*step(abs(c.x),.23);
        }else if(theme<9.5){
          vec2 q=rot(t*.10)*p;float r=length(q);m=lineInk(r-1.38-.10*progress,.032)+lineInk(r-1.65,.018);
          m+=.45*lineInk(sin(atan(q.y,q.x)*24.),.15)*lineInk(r-1.53,.09);
        }else if(theme<10.5){
          vec2 q=p;q.x+=.17*sin(q.y+t*.3);vec2 c=mod(q+vec2(.9,.8),vec2(1.8,1.6))-vec2(.9,.8);
          m=boxInk(c,vec2(.73,.62))+boxInk(c-vec2(.28,.12),vec2(.24,.28))+lineInk(c.x+.24,.016)*step(abs(c.y),.60);
        }else if(theme<11.5){
          vec2 q=p;q.y+=t*.11;vec2 c=mod(q+vec2(.9,.20),vec2(1.8,.40))-vec2(.9,.20);
          float blank=smoothstep(-.6,.6,sin(q.y*.8-t*.2));m=boxInk(c,vec2(.82,.14))+.4*lineInk(c.y,.018)*step(abs(c.x),.65)*blank;
        }else{
          vec2 q=rot(-t*.08)*p;float r=length(q),a=atan(q.y,q.x);m=lineInk(r-1.35,.023)+.55*lineInk(sin(a*12.),.12)*lineInk(r-1.24,.10);
          m+=lineInk(q.x*cos(t*.13)+q.y*sin(t*.13),.024)*smoothstep(.8,1.,r)*(1.-smoothstep(1.18,1.4,r));
        }return min(1.,m);
      }
      void main(){
        vec2 p=(spotUv-focus)/radius;float d=length(p);
        float dark=smoothstep(.66,1.04,d),halo=exp(-pow((d-.86)/.13,2.0));
        vec3 ink=vec3(.035,.020,.055)*(.88+.12*sin(clock*.8+d*2.0));
        vec3 color=mix(vec3(.003,.002,.007),ink,halo);
        // The moving tunnel is now a Gaussian volume. This only seals its edges.
        float window=exp(-pow((d-1.02)/.42,2.0));
        if(theme>.5){
          // Slow liquid space around one clear painted body; never a second body.
          vec2 q=p*(1.+.035*sin(d*.8-clock*.2));float marks=motif(q,clock);
          vec2 edge=max(max(bodyWindow.xy-spotUv,spotUv-bodyWindow.zw),vec2(0.));
          float outside=smoothstep(.015,.085,length(edge));color=vec3(.004,.003,.008)+tint*(marks*.34+halo*.045)*outside;
          gl_FragColor=vec4(color,strength*outside*.985);
        }else gl_FragColor=vec4(color,strength*clamp(dark*.99+halo*.27-reveal*window*.60,0.0,.995));
      }`
  });
  omenScene.add(new T.Mesh(new T.PlaneGeometry(2,2),omenMaterial));
  function projectAmtFeverWindow(actor,renderCamera=amtCamera){
    // Protect the visible painting, including the face at very close E distances.
    // Four authored plane corners are enough; no per-frame scene bounds traversal.
    const positions=actor.mesh.geometry.attributes.position;let x0=1,y0=1,x1=0,y1=0;
    for(let i=0;i<positions.count;i++){
      feverCorner.fromBufferAttribute(positions,i).applyMatrix4(actor.mesh.matrixWorld).project(renderCamera);
      const x=T.MathUtils.clamp((feverCorner.x+1)/2,0,1),y=T.MathUtils.clamp((feverCorner.y+1)/2,0,1);
      x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
    }
    const uniforms=omenMaterial.uniforms;uniforms.bodyWindow.value.set(x0,y0,x1,y1);
    uniforms.focus.value.set((x0+x1)/2,(y0+y1)/2);
    uniforms.radius.value.set(Math.max(.18,(x1-x0)*.65),Math.max(.32,(y1-y0)*.65));
  }
  const amtReducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
  const policePaint=createPoliceSprites(T,{queueAsset:queueCityAsset,camera,mobile:amtMobile});let policeVisualSequence=0;
  addEventListener("pagehide",event=>{if(!event.persisted)policePaint.dispose()});
  const amtEnvironment=new T.Group(),amtActorEnvironment=new T.Group(),amtIsolation={value:0},amtIsolationMaterials=new WeakSet(),amtStructuralMaterials=new Map();
  function isolateAmtMaterials(root){root.traverse(object=>{
    for(const material of (Array.isArray(object.material)?object.material:object.material?[object.material]:[])){
      if(amtIsolationMaterials.has(material))continue;
      amtIsolationMaterials.add(material);
      const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
      const keep={value:0};material.userData.amtKeep=keep;
      material.onBeforeCompile=function(shader,renderer){compile.call(this,shader,renderer);shader.uniforms.amtIsolation=amtIsolation;shader.uniforms.amtKeep=keep;
        shader.fragmentShader="uniform float amtIsolation;uniform float amtKeep;\n"+shader.fragmentShader.replace("#include <opaque_fragment>","outgoingLight *= 1.0 - amtIsolation * (1.0 - amtKeep);\n#include <opaque_fragment>");};
      material.customProgramCacheKey=()=>key+":omen-isolation";material.needsUpdate=true;
    }
  })}
  // A parent preserves authored child visibility and material state on restoration.
  for(const object of [...amtScene.children])if(object!==amtMoving[0].mesh)amtEnvironment.add(object);
  isolateAmtMaterials(amtEnvironment);amtScene.add(amtEnvironment);
  isolateAmtMaterials(amtMoving[0].mesh);
  // Structural desks can occlude a seated patron. Fade them as surfaces rather
  // than leaving an opaque black rectangle in front of the isolated painting.
  for(const actor of [...amtCharacters,...amtMoving])if(actor!==amtMoving[0])amtActorEnvironment.add(actor.mesh);
  amtScene.add(amtActorEnvironment);
  amtEnvironment.traverse(object=>{for(const material of(Array.isArray(object.material)?object.material:object.material?[object.material]:[])){
    if(!amtStructuralMaterials.has(material))amtStructuralMaterials.set(material,{opacity:material.opacity,transparent:material.transparent,depthWrite:material.depthWrite});
  }});
  function fadeAmtStructure(strength){for(const [material,original]of amtStructuralMaterials){
    const fading=strength>0;material.opacity=original.opacity*(1-strength);
    const transparent=fading||original.transparent;if(material.transparent!==transparent){material.transparent=transparent;material.needsUpdate=true}
    material.depthWrite=fading?false:original.depthWrite;
  }}
  const amtGaussian=createAmtGaussianScene({THREE:T,renderer,scene:amtScene,camera:amtCamera,compilePaint:compileAmtPaint,actorLayer:1,queueLoad:bridge.queueAssetLoad,mobile:amtMobile,reducedMotion:amtReducedMotion});
  let amtOmenSplat=null,amtOmenRequest=null,amtOmenVisit=-1,amtOmenSkipped=false,amtOmenFailure="";
  function clearAmtOmenSplat(){
    amtOmenRequest?.abort();amtOmenRequest=null;
    amtOmenSplat?.dispose();amtOmenSplat=null;
    const actor=amtMoving[0];actor.mesh.material.opacity=1;
    actor.mesh.visible=!!actor.atlas?.image;
  }
  function updateAmtOmenSplat(level){
    if(!level.active){clearAmtOmenSplat();return}
    const omen=level.omen,actor=amtMoving[0];
    if(omen.visit!==amtOmenVisit){
      clearAmtOmenSplat();amtOmenVisit=omen.visit;amtOmenSkipped=false;amtOmenFailure="";
    }
    if(omen.phase==="recover"||!omen.enabled){clearAmtOmenSplat();amtOmenSkipped=true;return}
    // A late optional asset never replaces the actor halfway through his line.
    if(omen.life.opacity>0&&!amtOmenSplat){amtOmenSkipped=true;amtOmenRequest?.abort()}
    if(!amtOmenRequest&&!amtOmenSplat&&!amtOmenSkipped&&!document.hidden){
      const request=new AbortController(),visit=amtOmenVisit;amtOmenRequest=request;
      const prepare=async({signal}={})=>{
        signal?.addEventListener('abort',()=>request.abort(signal.reason),{once:true});
        if(request.signal.aborted||document.hidden||!level.active)return null;
        const module=await loadAmtSplatModule();
        request.signal.throwIfAborted();
        const effect=await module.createOmenSplat({THREE:T,renderer,scene:amtScene,signal:request.signal,owner:await amtGaussian.getOwner()});
        if(request.signal.aborted){effect?.dispose();return null}return effect;
      };
      (bridge.queueAssetLoad?bridge.queueAssetLoad(prepare,{foreground:true,signal:request.signal}):prepare()).then(effect=>{
        if(request.signal.aborted||visit!==amtOmenVisit||amtOmenSkipped||!level.active){effect?.dispose();return}
        if(effect)amtOmenSplat=effect;
      }).catch(error=>{
        if(request.signal.aborted&&request.signal.reason?.name!=='TimeoutError')return;
        amtOmenSkipped=true;amtOmenFailure=error.message;console.warn("Bürgeramt omen keeps painted fallback",error);
      }).finally(()=>{if(amtOmenRequest===request)amtOmenRequest=null});
    }
    const opacity=amtOmenSplat?.update({...omen,lipSpeech:level.lipSpeech},actor.mesh,amtCamera,amtReducedMotion.matches)||0;
    // Representation ownership is binary. The volume gains/loses depth while
    // staying solid; fading both bodies would expose the room through their sum.
    actor.mesh.material.opacity=1;
    actor.mesh.visible=opacity<.999&&!!actor.atlas?.image;
  }
  let amtMouthSplat=null;
  addEventListener("pagehide",()=>{amtMouthSplat?.dispose();amtMouthSplat=null},{once:true});
  function updateAmtMouth(level,now){
    const speech=level.lipSpeech,actor=speech?.actor&&([...amtMoving,...amtCharacters].find(item=>item.id===speech.actor||item.lipId===speech.actor||item.performance&&speech.actor==="clerk-"+item.counter));
    if(!amtMouthSplat&&actor&&speech.active&&window.GermanyAmtLips.displayedMouthProfile(actor))amtMouthSplat=window.GermanyAmtLips.createPaintSplat(T,mouthPaintGlsl,mouthProfileValues,(mesh,fog)=>{
      const prepare=()=>compileAmtPaint(mesh,fog);
      return bridge.queueAssetLoad?bridge.queueAssetLoad(prepare):prepare();
    },applyCharacterColor);
    amtMouthSplat?.update(actor||null,speech,now);
  }
  let lastCall="",amtHiDpi=false;
  function restoreAmtCharacterLayers(){
    amtHalo.visible=false;amtHaloOwner=null;
    for(const actor of [...amtCharacters,...amtMoving]){
      actor.mesh.material.userData.pulse.value=0;
      actor.mesh.material.color.copy(amtNeutral);
      actor.mesh.material.opacity=1;actor.mesh.material.depthTest=true;actor.mesh.renderOrder=100;actor.mesh.layers.set(0);actor.mesh.userData.amtForeground=false;
      const keep=actor.mesh.material.userData.amtKeep;if(keep)keep.value=0;
    }
  }
  // The last case borrows Schalter 3 after the episode has closed. Its camera,
  // props and sitter never become interaction targets or change the queue.
  const neighborDetails={swabian:"schwabingen",parent:"heiko",watcher:"inga"};
  const closeups=new Map();
  function neighborDetail(role){
    if(!Object.hasOwn(neighborDetails,role))return null;
    if(!closeups.has(role))closeups.set(role,amtTexture("./assets/characters/neighbors/"+neighborDetails[role]+"-detail.webp?v=20261217-closeup"));
    return closeups.get(role);
  }
  function speakerDetail(actor){
    const id=actor.jwdRole||(actor.sandale&&actor.spriteKind)||(policeMeshes.has(actor)?'patrol-'+actor.policeVariant:registeredStreetPaint(actor));
    if(!id)return null;
    const opening=bridge.getConversationOpening?.(actor)??bridge.getStreetSpeech?.(actor)?.mouthOpen;
    const neighbor=neighborDetail(id);
    if(neighbor)return {id,texture:neighbor,opening};
    const path=portraitPath(id);
    if(!path)return null;
    if(!closeups.has(id))closeups.set(id,amtTexture(path+'?v=20261217-detail'));
    return {id,texture:closeups.get(id),opening};
  }
  let lastCounter=null;
  function createLastCounter(){
    const root=new T.Group(),view=new T.PerspectiveCamera(46,1,.04,35);
    root.position.x=3.9;
    view.position.set(3.9,1.49,-10.04);
    view.lookAt(3.9,1.1,-8.51);
    function part(geometry,material,x,y,z,parent=root){
      const mesh=new T.Mesh(geometry,material);
      mesh.position.set(x,y,z);parent.add(mesh);return mesh;
    }
    // Keep an open document slot beneath the safety glass.
    const glass=new T.MeshBasicMaterial({color:0xb5d0ca,transparent:true,opacity:.08,depthWrite:false});
    for(const side of [-1,1])part(new T.BoxGeometry(.035,1.65,.04),steel,.71*side,1.875,-8.6);
    part(new T.BoxGeometry(1.38,1.45,.012),glass,0,1.975,-8.6);
    part(new T.BoxGeometry(1.38,.009,.017),steel,0,1.25,-8.6);
    part(new T.BoxGeometry(.72,.83,.09),seat,0,1.01,-7.76);
    const plate=amtLabel("SCHALTER 3",480,96);
    part(new T.PlaneGeometry(.45,.09),new T.MeshBasicMaterial({map:plate.texture}),.43,1.325,-8.615).rotation.y=Math.PI;

    // The full-size applicant is seated behind the counter. Show just the
    // upper body, keeping the real chair back behind the painting.
    const fallback=personFallbackMaterial("adult").map;
    const portrait=amtPaintMaterial(1.12);
    portrait.map=fallback;
    const sitter=part(new T.PlaneGeometry(1,1.12),portrait,0,1.2,-8.07);
    sitter.rotation.y=Math.PI;
    const uv=sitter.geometry.attributes.uv;
    uv.setY(2,.45);uv.setY(3,.45);
    const photos={
      swabian:"schwabingen-standing.png?v=20261209-schwabingen-adult",
      parent:"heiko-standing.png?v=20261209-neighbor-mouth-anchors",
      watcher:"inga-standing.png?v=20261209-adult-paint"
    };
    const textures=new Map();
    function applicantTexture(id){
      if(!Object.hasOwn(photos,id)){
        const actor=amtCharacters.find(actor=>actor.name==="renter");
        actor.detailUrl??="./assets/buergeramt/characters/renter-detail.webp?v=20261011-published-features";
        if(!actor.detail){
          if(!amtStationaryDetails.has(actor.detailUrl))amtStationaryDetails.set(actor.detailUrl,amtTexture(actor.detailUrl));
          actor.detail=amtStationaryDetails.get(actor.detailUrl);
        }
        return actor.detail;
      }
      const detail=neighborDetail(id);
      if(detail?.image)return detail;
      if(!textures.has(id))textures.set(id,amtTexture("./assets/characters/neighbors/"+photos[id]));
      return textures.get(id);
    }

    // A lit phone lies beyond the glass, facing its owner.
    const phone=new T.Group();root.add(phone);
    // Center the handset in the document slot. The loaded detail layer
    // has a full-height in-tray to the applicant's left.
    phone.position.set(-.035,1.052,-8.507);phone.rotation.y=.08;
    part(new T.BoxGeometry(.085,.014,.15),rubber,0,.007,0,phone);
    const glow=new T.MeshBasicMaterial({color:0x9fe0c9});
    part(new T.BoxGeometry(.076,.002,.131),glow,0,.015,0,phone);
    for(const side of [-1,1])part(new T.CylinderGeometry(.011,.011,.002,16),side>0?red:seat,.019*side,.017,.041,phone);
    const folder=part(new T.BoxGeometry(.218,.024,.293),paperGrey,0,1.063,-8.754);
    const form=amtLabel("DE-1A",320,448,"#efe6cb","#353434",.085);
    const ink=form.ctx;
    ink.fillStyle="#efe6cb";ink.fillRect(0,0,320,448);ink.fillStyle="#353434";ink.fillText("DE-1A",160,44);
    for(let i=0;i<6;i++)ink.fillRect(24,92+i*32,272,2);
    const sheet=part(new T.PlaneGeometry(.21,.288),new T.MeshBasicMaterial({map:form.texture}),0,1.076,folder.position.z);
    sheet.rotation.set(-Math.PI/2,0,Math.PI);
    const impression=new T.MeshBasicMaterial({transparent:true,depthWrite:false});
    const seal=part(new T.PlaneGeometry(.17,.064),impression,0,1.077,-8.83);
    seal.rotation.set(-Math.PI/2,0,Math.PI-.09);
    const marks={};
    for(const [id,words] of [["admit","ZUGELASSEN"],["cancel","ABGELEHNT"],["object","WIDERSPRUCH"]]){
      const color=id==="admit"?"#254c68":"#902620";
      const print=amtLabel(words,384,144,"transparent",color,.32);
      print.ctx.lineWidth=7;print.ctx.strokeStyle=color;print.ctx.strokeRect(8,8,368,128);
      marks[id]=print.texture;
    }
    const stamp=new T.Group();root.add(stamp);
    part(new T.BoxGeometry(.132,.012,.077),rubber,0,.006,0,stamp);
    part(new T.BoxGeometry(.14,.035,.086),red,0,.029,0,stamp);
    part(new T.CylinderGeometry(.024,.037,.106,20),trim,0,.099,0,stamp);
    part(new T.SphereGeometry(.052,20,12),red,0,.163,0,stamp).scale.y=.81;
    let time=0,elapsed=0,choice=null;
    return function draw(state,dt){
      if(choice!==state.decision){elapsed=0;choice=state.decision}
      const step=amtReducedMotion.matches||document.hidden||window.GermanyHUD?.paused?0:Math.min(.1,Math.max(0,dt));
      time+=step;elapsed+=step;
      const texture=applicantTexture(state.applicant);
      portrait.map=texture?.image?texture:fallback;
      sitter.scale.x=2.036*portrait.map.image.width/portrait.map.image.height;
      portrait.userData.breath.value=amtReducedMotion.matches?0:Math.sin(time*2.4)*.68;
      glow.color.setHex(choice?0x2a3639:0x9fe0c9);
      if(!choice&&!amtReducedMotion.matches)glow.color.multiplyScalar(.75+.25*Math.cos(time*7));
      const t=amtReducedMotion.matches?1:Math.min(1,elapsed/.8);
      const filing=Object.hasOwn(marks,choice),reach=filing?Math.sin(t*Math.PI):0;
      const tilt=choice==="leave"?Math.PI*.5*T.MathUtils.smoothstep(t,0,.62):0;
      stamp.position.set(.192*(1-reach),1.051+.027*reach+.119*Math.abs(Math.sin(t*Math.PI*2))*(filing?1:0)+.07*Math.sin(tilt),-8.76-.07*reach);
      stamp.rotation.z=-tilt;
      seal.visible=filing&&t>=.5;
      if(seal.visible)impression.map=marks[choice];
      if(view.aspect!==camera.aspect){view.aspect=camera.aspect;view.updateProjectionMatrix()}
      const actors=amtActorEnvironment.visible,courier=amtMoving[0].mesh,visible=courier.visible;
      const fog=amtScene.fog,background=amtScene.background;
      const monitorVisible=monitorThree.visible;
      monitorThree.visible=false;amtActorEnvironment.visible=false;courier.visible=false;
      amtScene.fog=null;amtScene.background=amtDayColor;amtScene.add(root);
      try{renderer.render(amtScene,view)}
      finally{
        amtScene.remove(root);amtScene.fog=fog;amtScene.background=background;
        monitorThree.visible=monitorVisible;amtActorEnvironment.visible=actors;courier.visible=visible;
      }
    };
  }
  // The lens belongs to presentation. Never turn the player, move a hit
  // target or change the camera supplied by an entrance or ejection.
  let officeAim=null;
  const officeView=new T.Vector4(),officeVelocity=new T.Vector4(),officeGoal=new T.Vector4();
  function frameOfficeSpeaker(level,dt,pullCamera){
    const view=level.view;
    amtCamera.position.set(view.x,1.68,view.z);
    amtCamera.rotation.set(view.pitch||0,-view.yaw,0,"YXZ");
    let fov=69;
    if(pullCamera){
      officeAim=null;
      amtCamera.position.copy(pullCamera.position);
      amtCamera.quaternion.copy(pullCamera.quaternion);
      fov=pullCamera.fov;
    }else{
      const atDesk=level.counterConversation&&!level.omen.phase&&!level.leaving;
      const id=atDesk?"clerk":!level.omen.phase&&!level.leaving&&level.characterMood?.id;
      const actor=id==="clerk"?amtCharacters.find(a=>a.counter===level.activeClerkCounter)
        :id&&[...amtCharacters,...amtMoving].find(a=>a.id===id||a.name===id);
      const near=actor&&Math.hypot(actor.mesh.position.x-view.x,actor.mesh.position.z-view.z)<5;
      officeGoal.set(0,0,0,0);
      if(near){
        if(!officeAim){officeView.set(0,0,0,0);officeVelocity.set(0,0,0,0)}
        officeAim=actor;
        const {x,y,z}=officeAim.mesh.position;
        // The painting's registered mouth can sit well off the plane center,
        // especially on wide gesture frames. Aim just above it.
        // The clerk's stamp and refusal poses move her mouth across the
        // sheet. Frame the middle of that range, independent of animation.
        const mouth=officeAim.performance?[.62,.76]:window.GermanyAmtLips?.displayedMouth(officeAim);
        const offset=((mouth?.[0]??.5)-.5)*officeAim.mesh.geometry.parameters.width;
        const bearing=Math.atan2(view.x-x,view.z-z);
        const dx=x+offset*Math.cos(bearing)-view.x,dz=view.z-z+offset*Math.sin(bearing);
        const distance=Math.max(.15,Math.hypot(dx,dz));
        // Reserve the bottom for responses. Keep both temples inside a
        // narrow viewport and widen naturally at very short distances.
        // All office dialogue paintings use 832 px per pose, including
        // the two rows of the clerk sheet. Hold the lens through pose changes.
        const span=dialogueSpan(Math.max(1.05,(atDesk ? .70 : .60)/amtCamera.aspect),
          officeAim.mesh.geometry.parameters.height,832,1.24);
        const lens=T.MathUtils.clamp(2*Math.atan(span/(2*distance))*180/Math.PI,28,69);
        const pitch=Math.atan2(y*2*((mouth?.[1]??.82)+.06)-1.68,distance)-Math.atan(.36*Math.tan(lens*Math.PI/360));
        officeGoal.set(pitch-(view.pitch||0),view.yaw-Math.atan2(dx,dz),lens-69,1);
      }
      if(officeAim){
        // Ease the actual offsets, so changing speakers during a line
        // preserves turn and lens velocity. Walking still owns the base view.
        officeGoal.y=officeView.y+shortTurn(officeGoal.y-officeView.y);
        // Admission already places the player at the desk. Keep that shot
        // through replies, phone events and the final handover.
        approachShot(officeView,officeVelocity,officeGoal,dt,atDesk||amtReducedMotion.matches||level.omen.phase,12);
        if(!near&&officeView.w<.001)officeAim=null;
        else{
          amtCamera.rotation.set((view.pitch||0)+officeView.x,-view.yaw+officeView.y,0,"YXZ");
          fov+=officeView.z;
        }
      }
    }
    if(amtCamera.fov!==fov){amtCamera.fov=fov;amtCamera.updateProjectionMatrix()}
  }
  function renderAmt(pullCamera=null,dt=0){const level=window.BuergeramtLevel;
    if(!level||!level.active&&!document.body.classList.contains("amt-direct-mode")){
      amtFloorEffect.update(null);amtPortraitMelt.update(null);amtLampWear.update(null);amtPotatoMirror.update(null);
      clearAmtTurnPaint();
      clearAmtWalkDetails();
      if(amtOmenSplat||amtOmenRequest)clearAmtOmenSplat();
      amtMouthSplat?.dispose();amtMouthSplat=null;
      amtGaussian.clear();
      amtIsolation.value=0;amtEnvironment.visible=true;amtActorEnvironment.visible=true;fadeAmtStructure(0);
      if(amtHiDpi)restoreAmtCharacterLayers();
      officeAim=null;
      if(amtHiDpi){amtHiDpi=false;resize()}
      return false;
    }
    if(!amtHiDpi){amtHiDpi=true;resize()}
    amtLampWear.update(level.floorState,amtReducedMotion.matches);
    amtPotatoMirror.update(document.hidden||!level.active?null:level.view);
    amtFloorEffect.update(level.floorState,amtReducedMotion.matches,level.view,level.characters);amtPortraitMelt.update(level.floorState,amtReducedMotion.matches);
    loadAmtImages();
    for(const actor of amtCharacters)if(actor.performance){actor.lead=actor.counter===level.activeClerkCounter;actor.lipId=actor.lead?"clerk":"clerk-"+actor.counter}
    const fever=level.fever;
    amtIsolation.value=Math.max(level.omen.life.isolation,fever?.strength||0);amtEnvironment.visible=amtIsolation.value<.9999;amtActorEnvironment.visible=level.omen.life.isolation<.9999;fadeAmtStructure(fever?.strength||0);
    for(const actor of [...amtCharacters,...amtMoving]){
      const id=actor.lead?'clerk':actor.animationId??actor.id,foreground=!!(level.omen.phase&&id==='aktenkurier'||fever?.active&&id===fever.id);
      const keep=actor.mesh.material.userData.amtKeep;if(keep)keep.value=foreground?1:0;
      // People composite after the effects using the room's existing depth.
      // Equal order retains camera-depth sorting between people and paint.
      actor.mesh.userData.amtForeground=foreground;actor.mesh.renderOrder=200;actor.mesh.layers.set(1);
      actor.mesh.material.depthTest=true;
    }
    const darkness=Math.max(level.omen.strength,amtIsolation.value);amtScene.fog.density=.46*Math.pow(darkness,1.2);amtScene.background.copy(amtDayColor).lerp(amtScene.fog.color,darkness);frameOfficeSpeaker(level,dt,pullCamera);if(level.qrSvg)setAmtQr(level.qrSvg);const now=(level.floorState?.visualTime??performance.now()/1000)*1000;animateAmtCharacters(now,level);animateAmtMoving(now,level);amtGaussian.prepareGeneration(level.clerkPerformance.animation?.generation??0);updateAmtOmenSplat(level);amtGaussian.update(level,amtCharacters,amtMoving,amtCamera);amtGaussian.render(amtCamera);updateAmtMouth(level,now);const calls=level.queueCalls,call=JSON.stringify(calls);if(call!==lastCall){lastCall=call;callCtx.fillStyle="#152527";callCtx.fillRect(0,0,768,256);callCtx.textBaseline="middle";callCtx.fillStyle="#ef6455";calls.forEach(({number,counter},index)=>{const y=35+index*62;callCtx.textAlign="left";callCtx.font="bold 38px monospace";callCtx.fillText("SCHALTER "+counter,20,y,420);callCtx.textAlign="right";callCtx.font="bold 42px monospace";callCtx.fillText(number,748,y,220)});callTexture.needsUpdate=true}
    function drawView(renderCamera,reflection=false){
    amtGaussian.render(renderCamera,true);renderCamera.layers.set(0);
    renderer.render(amtScene,renderCamera);
    const omen=level.omen,themed=fever?.active&&fever.strength>0,selected=themed?[...amtCharacters,...amtMoving].find(actor=>(actor.lead?'clerk':actor.animationId??actor.id)===fever.id):null;
    if(omen.strength>0||selected){
      const uniforms=omenMaterial.uniforms;
      if(selected)projectAmtFeverWindow(selected,renderCamera);
      else{omenFocus.set(omen.x,1.04,omen.z).project(renderCamera);uniforms.focus.value.set((omenFocus.x+1)/2,(omenFocus.y+1)/2);uniforms.radius.value.set(Math.min(.43,.31/Math.max(.75,innerWidth/innerHeight)),.47)}
      uniforms.strength.value=themed?fever.strength:omen.strength;uniforms.clock.value=amtReducedMotion.matches?0:themed?fever.time*fever.theme.speed:omen.life.time;
      uniforms.theme.value=themed?fever.theme.index:0;uniforms.progress.value=themed?fever.progress:0;if(themed)uniforms.tint.value.setRGB(...fever.theme.color);
      uniforms.reveal.value=themed||amtReducedMotion.matches?0:amtOmenSplat?.inspect().reveal||0;
      renderer.autoClear=false;renderer.render(omenScene,omenCamera);renderer.autoClear=true;
    }
    // Retain room depth; a Color background would otherwise force a clear on
    // this second pass even with autoClear disabled.
    const background=amtScene.background;amtScene.background=null;
    renderer.autoClear=false;renderCamera.layers.set(1);
    if(reflection)renderCamera.layers.enable(2);
    // The touch picker measures even hidden children. Borrow the speaker's
    // transform only for the draw, including when the mirror turns it.
    try{
      amtHaloOwner?.add(amtHalo);
      renderer.render(amtScene,renderCamera);
    }finally{
      amtHalo.removeFromParent();
      renderCamera.layers.set(0);renderer.autoClear=true;amtScene.background=background;
    }
    }
    amtPotatoMirror.render(renderer,amtCamera,mirrorCamera=>{
      const actors=[...amtCharacters,...amtMoving],poses=actors.map(actor=>[actor.mesh.rotation.clone(),actor.mesh.visible,actor.mesh.material.opacity]);
      const clouds=new Set(amtGaussian.inspect().actors.filter(actor=>actor.cloudVisible).map(actor=>actor.id)),omenVisible=amtOmenSplat?.inspect().visible;
      // Packed volumes are generated for the main camera. The reflected view
      // uses their existing paint rather than an edge-on stale GPU silhouette.
      try{
        for(const actor of actors){
          actor.mesh.rotation.set(0,Math.atan2(mirrorCamera.position.x-actor.mesh.position.x,mirrorCamera.position.z-actor.mesh.position.z),0);
          if(clouds.has(actor.lead?'clerk':actor.animationId??actor.id)||omenVisible&&actor===amtMoving[0]){actor.mesh.visible=true;actor.mesh.material.opacity=1}
        }
        amtGaussian.withReflectedView(mirrorCamera,()=>drawView(mirrorCamera,true));
      }finally{actors.forEach((actor,i)=>{actor.mesh.rotation.copy(poses[i][0]);actor.mesh.visible=poses[i][1];actor.mesh.material.opacity=poses[i][2]})}
    });
    drawView(amtCamera);
    amtLampWear.render(renderer);
    return true}
  const pickAmtTarget=createAmtTouchPicker({THREE:T,scene:amtScene,camera:amtCamera});
  function pickAmtInteraction(x,y){
    if(!window.BuergeramtLevel?.active)return null;
    const gaussian=amtGaussian.inspect().actors;
    const targets=[...amtCharacters,...amtMoving].map(actor=>({renderedProxy:gaussian.some(slot=>slot.visible&&slot.id===(actor.lead?'clerk':actor.animationId??actor.id)),objects:[actor.mesh,...(actor.counter?[amtCounterSigns[actor.counter-1]]:[])],interaction:actor.counter?{desk:actor.counter}:{actorId:actor.id}}));
    targets.push({objects:[amtLevelDoor.group],interaction:{exit:true}},{objects:[presidentFrame],interaction:{portrait:true}},{objects:[amtScene.getObjectByName('Kartoffelspiegel')],interaction:{mirror:true}});
    return pickAmtTarget(x,y,innerWidth,innerHeight,targets);
  }
  let streetCloseup=false,closeupBuffer=false,underPressure=0;
  function observeFrame(dt,active){
    const queue=globalThis.GermanyAssetQueue;
    if(queue?.observeFrame?.(dt,active)){
      underPressure=queue.pressure;
      resize(true);
    }
  }
  function resize(scaleChangeOnly=false){
    const pixels=Math.max(1,innerWidth*innerHeight);
    // Recover one sample per CSS pixel for speech where the profile allows
    // it, even when a busy street has reduced the walking resolution.
    const budget=closeupBuffer?Math.max(Math.min(pixels,lowPower?820000:1600000),
      underPressure===2?540000:lowPower||underPressure?820000:2400000)
      :underPressure===2?230400:lowPower?(underPressure?360000:540000):(underPressure?540000:1600000);
    const ratio=Math.min(devicePixelRatio||1,closeupBuffer?3:1,Math.sqrt(budget/pixels));
    if(scaleChangeOnly===true&&renderer.getPixelRatio()===ratio)return;
    renderer.setDrawingBufferSize(innerWidth,innerHeight,ratio);
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    amtCamera.aspect=innerWidth/innerHeight;amtCamera.updateProjectionMatrix();layoutMissionPointer();
  }
  resize();addEventListener("resize",resize,{passive:true});
  const spawnProbe=new T.Vector3();
  const vehicleViewFrustum=new T.Frustum(),vehicleViewMatrix=new T.Matrix4(),vehicleViewBounds=new T.Box3();
  function isVehicleVisible(x,y,angle=0){
    camera.updateMatrixWorld();
    vehicleViewMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    vehicleViewFrustum.setFromProjectionMatrix(vehicleViewMatrix);
    // Conservative complete-car envelope includes maximum steering, mirrors,
    // roof lamps and its ground shadow, regardless of loaded/fallback model.
    const radius=107*S,elevation=bridge.vehicleElevation?.(x,y)||0,px=X(x),pz=Z(y);
    vehicleViewBounds.min.set(px-radius,elevation-.5,pz-radius);
    vehicleViewBounds.max.set(px+radius,elevation+2.25,pz+radius);
    return vehicleViewFrustum.intersectsBox(vehicleViewBounds);
  }
  function isWorldPointVisible(x,y,padding=0,kind="officer"){const height=kind==="helicopter"?6.8:kind==="car"?.7:1;spawnProbe.set(X(x),height,Z(y)).project(camera);const padX=padding/Math.max(1,innerWidth)*2,padY=padding/Math.max(1,innerHeight)*2;return spawnProbe.z>=-1&&spawnProbe.z<=1&&spawnProbe.x>=-1-padX&&spawnProbe.x<=1+padX&&spawnProbe.y>=-1-padY&&spawnProbe.y<=1+padY}
  function inspectJwdAssets(){
    const geometries=new Set(),materials=new Set(),textures=new Set();let meshes=0,triangles=0,instanceBytes=0;
    function inspect(root){
      root.updateWorldMatrix(true,true);
      const bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3());
      root.traverse(node=>{
        if(node.geometry){meshes++;geometries.add(node.geometry);triangles+=(node.geometry.index?.count||node.geometry.attributes.position?.count||0)/3*(node.isInstancedMesh?node.count:1);instanceBytes+=node.instanceMatrix?.array.byteLength||0}
        for(const material of node.material?(Array.isArray(node.material)?node.material:[node.material]):[]){materials.add(material);if(material.map)textures.add(material.map)}
      });
      return {min:bounds.min.toArray(),max:bounds.max.toArray(),width:size.x,height:size.y,depth:size.z,ground:bounds.min.y};
    }
    const houses=buildingSlots.filter(slot=>slot.building.residential&&slot.building.id.startsWith("jwd-")).map(slot=>({id:slot.building.id,variant:slot.building.variant||"house",...slot.group.userData.jwdArchitecture,bounds:inspect(slot.group),solid:[slot.building.x,slot.building.y,slot.building.w,slot.building.h],visible:slot.group.visible,opacity:slot.opacity,doorHeight:STREET_DOOR_HEIGHT,sign:slot.label.userData.jwdText}));
    const actors=[...npcMeshes].filter(([state])=>state.jwdRole).map(([state,root])=>({id:state.id,role:state.jwdRole,position:[state.x,state.y],worldPosition:displayedStreetRoot(root).position.toArray(),bounds:inspect(displayedStreetRoot(root)),facing:root.rotation.y,walkPhase:root.userData.walkPhase||0,swing:root.userData.walkSwing||0,activity:state.jwdActivity||null,working:!!state.jwdWorking,activityPhase:root.userData.jwdWorkPhase??0,paint:root.userData.streetPaintView?.paint.inspect()||root.userData.neighborPaint?.inspect()||null,workVisible:!!root.userData.jwdWork?.work.visible}));
    const scenery=jwdScenery.filter(root=>!root.userData.jwdProp?.id?.startsWith("kk-")).map(root=>({...root.userData.jwdSign,...root.userData.jwdProp,bounds:inspect(root)}));
    let geometryBytes=0;for(const geometry of geometries){for(const attribute of Object.values(geometry.attributes))geometryBytes+=attribute.array.byteLength;geometryBytes+=geometry.index?.array.byteLength||0}
    const textureBytes=[...textures].reduce((sum,texture)=>sum+(texture.image?.width||0)*(texture.image?.height||0)*4,0);
    return {houses,actors,scenery,gardens:scenery.filter(p=>p.asset==="jwd-garden"),vehicles:scenery.filter(p=>p.asset==="jwd-car"),cost:{meshes,triangles,geometries:geometries.size,geometryBytes,instanceBytes,materials:materials.size,textures:textures.size,textureBytes,assetRequests:0}};
  }
  function inspectAssets(){
    const pointerBounds=new T.Box3().setFromObject(missionPointer);
    const bounds=model=>{if(!model)return null;const b=new T.Box3().setFromObject(model),s=b.getSize(new T.Vector3());return{width:s.x,height:s.y,depth:s.z,ground:b.min.y}};
    const glow=buergeramtDoorGlow,doorRadiance=glow?{visible:glow.group.visible&&glow.slot.group.visible,loaded:!!glow.slot.model,phase:["black","red","gold"][glow.phase],time:glow.time,pulse:glow.pulse,color:glow.skin.color.getHexString(),rayTime:glow.raysMaterial.uniforms.uTime.value,rayColor:glow.raysMaterial.uniforms.uColor.value.getHexString(),lightIntensity:glow.light.intensity,position:glow.group.getWorldPosition(new T.Vector3()).toArray(),doorSize:glow.size.toArray(),depthTest:glow.raysMaterial.depthTest,depthWrite:glow.raysMaterial.depthWrite}:null;
    return{doorRadiance,policePaint:policePaint.inspect(),jwd:inspectJwdAssets(),missionPointer:{visible:missionPointer.visible,target:missionPointer.userData.target,loaded:!sausageFallback.visible,heading:missionPointer.userData.heading,screenHeading:missionPointer.rotation.z,screen:missionPointer.userData.screen,pixelBounds:{left:pointerBounds.min.x+innerWidth/2,right:pointerBounds.max.x+innerWidth/2,top:innerHeight/2-pointerBounds.max.y,bottom:innerHeight/2-pointerBounds.min.y},position:missionPointer.position.toArray(),shape:sausageBody.scale.toArray(),pivot:{sourceZ:sausagePivotZ,position:sausageBody.localToWorld(new T.Vector3(0,0,sausagePivotZ)).toArray(),centre:sausageBody.getWorldPosition(new T.Vector3()).toArray()},print:missionPointer.userData.print,printFlip:wurstPrintFlip.value,tip:{position:sausageTipGlow.getWorldPosition(new T.Vector3()).toArray(),depthTest:sausageTipGlow.material.depthTest,depthWrite:sausageTipGlow.material.depthWrite},bounds:bounds(missionPointer)},brandmauerFire:{loaded:lineFire.visible,fallback:firePlaneA.visible,particles:lineParticleLayers.map(layer=>layer.geometry.attributes.position.count),...fireMaskStatus},dumpsterFire:dumpsterFlames.map(({fire,smoke,fallback,maskStatus,mask,coreMask,smokeMask})=>({loaded:fire.visible,smoke:smoke.visible,fallback:fallback.visible,...maskStatus,images:[mask.image?.width||0,coreMask.image?.width||0,smokeMask.image?.width||0]})),streetCharacters:null,streetPaint:inspectStreetPaint(),placards:placardLayouts.map(item=>({...item})),buildings:buildingSlots.filter(s=>!s.building.kind).map(s=>({id:s.building.id,loaded:!!s.model,fallback:s.fallback.visible,bounds:bounds(s.building.residential||s.building.id==="jobcenter"||(s.building.model&&!s.model)?s.fallback:s.model),glass:[...s.materials].filter(m=>/glass/i.test(m.name)).map(m=>({name:m.name,opacity:m.opacity,baseOpacity:m.userData.baseOpacity}))})),city:cityAssetSlots.map(s=>({file:s.file,loaded:!!s.model,fallback:s.fallback.visible,bounds:bounds(s.model)})),monument:kiesingerMonument?{bounds:bounds(kiesingerMonument),scale:kiesingerMonument.scale.y,loaded:!!kiesingerMonument.getObjectByName("KiesingerSculpture")}:null,banners:landmarkBanners.map(({kind,mesh})=>({kind,bounds:bounds(mesh)})),vehicles:[...trafficCarMeshes.values(),...policeVehicleMeshes.values()].map(s=>({id:s.state.id,kind:s.kind,loaded:!!s.model,fallback:s.fallback.visible,bounds:bounds(s.model),wheels:s.wheels.map(w=>({name:w.node.name,angle:w.node.rotation.x,radius:w.radius})),steering:s.steering.map(o=>o.rotation.y),brakes:s.brakes.map(m=>m.emissiveIntensity),beacons:s.beacons.map(b=>b.material.emissiveIntensity)})),sources:[...localModels.keys()],render:{...renderer.info.render},memory:{...renderer.info.memory}};
  }
  // Prune complete off-camera groups, including the many meshes in distant stand-ins.
  const renderFrustum=new T.Frustum(),renderViewMatrix=new T.Matrix4(),trainRenderSphere=new T.Sphere();
  function visibleGroupMatrixUpdate(force){if(this.visible)T.Object3D.prototype.updateMatrixWorld.call(this,force)}
  function updateGroupVisibility(speaker=null){
    camera.updateMatrixWorld();renderViewMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);renderFrustum.setFromProjectionMatrix(renderViewMatrix);
    for(const slot of gardenSlots)if(!slot.fallback)slot.group.visible=renderFrustum.intersectsBox(slot.viewBounds);
    for(const slot of cityAssetSlots)if(slot.viewBounds)slot.group.visible=renderFrustum.intersectsBox(slot.viewBounds);
    forEachStreetBody((_actor,root)=>{
      const paint=root.userData.personFallback;if(!paint)return;
      paint.quaternion.copy(root.quaternion).invert().multiply(citySpriteFacing(camera,root.position,!paint.userData.streetFallbackHeight,_actor===speaker));
      const pivot=paint.geometry.parameters.height*(184/192-.5);
      paint.position.set(0,pivot,0).applyQuaternion(paint.quaternion);
    });
    for(const root of jwdScenery){root.updateMatrixWorld=visibleGroupMatrixUpdate;const wasVisible=root.visible;root.visible=renderFrustum.intersectsBox(root.userData.jwdBounds);if(root.visible&&!wasVisible)root.updateMatrixWorld(true)}
    for(const slot of buildingSlots){
      if(slot.building.kind)continue; // Plant smoke/belts need their full motion envelope.
      slot.group.updateMatrixWorld=visibleGroupMatrixUpdate;
      const wasVisible=slot.group.visible,visible=renderFrustum.intersectsBox(slot.viewBounds);slot.group.visible=visible;
      if(visible&&!wasVisible)slot.group.updateMatrixWorld(true);
    }
    for(const slot of trainSlots)for(const car of slot.cars){
      // Covers either full coach mesh, procedural stand-in, roof and bump displacement.
      trainRenderSphere.center.set(car.group.position.x,.9,car.group.position.z);trainRenderSphere.radius=3.4;
      car.group.updateMatrixWorld=visibleGroupMatrixUpdate;
      const visible=renderFrustum.intersectsSphere(trainRenderSphere);car.group.visible=visible;
      if(!visible||!coachDetail||!car.model||car===slot.cars[0]||car===slot.cars.at(-1))continue;
      const dx=car.group.position.x-X(bridge.player.x),dz=car.group.position.z-Z(bridge.player.y);
      const near=!underPressure&&dx*dx+dz*dz<(car.detail?.visible?18*18:15*15);
      if(near&&!car.detail){car.detail=coachDetail.clone(true);car.group.add(car.detail)}
      if(car.detail)car.detail.visible=near;
      car.model.visible=!near;
    }
  }
  // Only these owned roots gate updateMatrixWorld; Box3/updateWorldMatrix diagnostics remain available.
  let parkCameraFrame=0,lawPickupCameraFrame=0,neighborTourCameraFrame=0,previousCameraTime=performance.now();
  // Pitch, yaw, log magnification and blend with the current city view.
  const conversationView=new T.Vector4(0,0,0,0),conversationVelocity=new T.Vector4(0,0,0,0);
  // Match a source pixel to a drawing-buffer pixel at the speaker plane.
  // On a very dense screen or a missing key, keep a readable two-shot.
  function dialogueSpan(framing,height,texels,maxWidening){
    const nativeSpan=texels>0?canvas.height*height/texels:framing;
    return Math.max(framing,Math.min(framing*maxWidening,nativeSpan));
  }
  const conversationTarget=new T.Vector4(),conversationStep=new T.Vector4(),cityAngles=new T.Euler(0,0,0,'YXZ');
  // Orbit about the two actors' actual location. Keep movement headings and
  // collision authoritative, including when a speaker starts behind the player.
  const orbit=new T.Vector4(0,0,0,0),orbitLead=orbit.clone(),orbitMid=orbit.clone(),orbitTarget=orbit.clone();
  let partner=null,shoulder=1,listenerAngle=null,turnSpeed=0;
  const shortTurn=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));
  // Let steady 20–30 Hz displays complete a shot on time. After a hitch
  // restart with one ordinary step instead of replaying the missing time.
  function shotStep(dt){return dt>.08?1/30:Math.min(.05,Math.max(0,dt))}
  function approachOrbit(dt,reduced){
    // Exact integration of three successive dampers. Even a change to the
    // opposite speaker starts with continuous angular speed and acceleration.
    if(reduced){orbit.copy(orbitTarget);orbitMid.copy(orbit);orbitLead.copy(orbit);return}
    if(dt<=0)return;
    const k=4.2*dt,decay=Math.exp(-k);
    orbitLead.sub(orbitTarget);orbitMid.sub(orbitTarget);
    orbit.sub(orbitTarget).addScaledVector(orbitMid,k).addScaledVector(orbitLead,k*k/2).multiplyScalar(decay).add(orbitTarget);
    orbitMid.addScaledVector(orbitLead,k).multiplyScalar(decay).add(orbitTarget);
    orbitLead.multiplyScalar(decay).add(orbitTarget);
  }
  function approachShot(value,velocity,target,dt,reduced,rate){
    if(reduced){value.copy(target);velocity.set(0,0,0,0);return}
    if(dt<=0)return;
    const step=shotStep(dt),decay=Math.exp(-rate*step);
    value.sub(target);
    const change=conversationStep.copy(value).multiplyScalar(rate).add(velocity).multiplyScalar(step);
    value.add(change).multiplyScalar(decay);
    velocity.addScaledVector(change,-rate).multiplyScalar(decay);
    if(value.lengthSq()<1e-7&&velocity.lengthSq()<1e-6){
      value.set(0,0,0,0);velocity.set(0,0,0,0);
    }
    value.add(target);
  }
  function faceConversationPartner(player,actor,dt,reduced){
    if(!actor&&listenerAngle==null)return player.facing;
    const dx=actor&&actor.x-player.x,dz=actor&&actor.y-player.y;
    const bearing=actor&&Math.hypot(dx,dz)>.01?Math.atan2(dx,dz):player.facing;
    const current=listenerAngle??player.facing;
    const delta=shortTurn(bearing-current);
    // The listener turns before the lens closes in. Release the override as
    // soon as the ordinary walking heading has caught up.
    if(reduced||Math.abs(delta)<.001&&Math.abs(turnSpeed)<.01){
      turnSpeed=0;
      listenerAngle=actor?bearing:null;
      return bearing;
    }
    const step=shotStep(dt),rate=actor?8:12,decay=Math.exp(-rate*step);
    const change=(turnSpeed-rate*delta)*step;
    turnSpeed=(turnSpeed-rate*change)*decay;
    return listenerAngle=current+delta+(change-delta)*decay;
  }
  function updateConversationCamera(actor,dt,px,pz,detailHeight,bottom=1,reduced=false){
    const view=conversationView,velocity=conversationVelocity;
    // Keep the planted front at its last bearing during pullback. Returning
    // to the normal billboard on the dismissal frame would snap the face.
    if(actor)camera.userData.listenerYaw=null;
    if(!actor&&!view.w&&!partner)return;
    orbitTarget.set(0,0,0,0);
    const goal=conversationTarget.set(0,0,0,0);
    const dx=actor?X(actor.x)-px:0,dz=actor?Z(actor.y)-pz:0;
    const separation=Math.hypot(dx,dz);
    if(actor&&separation<=145*S){
      // Keep the speaker's face clear of the listener's nearer shoulder.
      const height=actor.jwdRole==='child'?CHILD_STREET_HEIGHT:ADULT_STREET_HEIGHT;
      const x=px+dx-camera.position.x,z=pz+dz-camera.position.z;
      const y=bridge.stationElevation(actor.x,actor.y)+height*(actor.special ? .8 : .69)-camera.position.y;
      const distance=Math.hypot(x,y,z),flat=Math.hypot(x,z);
      // In portrait, reserve a shoulder and head even beside a shorter child.
      const framing=Math.max(Math.max(1.05,height*(actor.special?1.36:.76))/Math.max(.48,bottom),1.12/camera.aspect);
      // Measure the last painted cell from the plane's opposite corners.
      // The patrol gesture adds vertices after the four original corners.
      // Reduced motion uses the declared front from the first frame so
      // decoding a texture never causes a second, instantaneous zoom.
      const mesh=reduced?null:speakerMesh(actor),uv=mesh?.geometry.attributes.uv;
      const texels=uv?mesh.material.map.image.height*Math.abs(uv.getY(0)-uv.getY(mesh.userData.policePaint?3:uv.count-1)):detailHeight;
      const span=dialogueSpan(framing,mesh?.geometry.parameters?.height??height,texels,1.5);
      const fit=distance*Math.tan(camera.fov*Math.PI/360)*2/span;
      const pitch=Math.atan2(y,flat)-Math.atan((1-bottom)*span/(2*distance));
      const baseYaw=Math.atan2(-x,-z);
      goal.set(pitch,baseYaw,Math.log(fit),1);
      if(separation>.0002){
        const bearing=Math.atan2(-dx,-dz);
        const relative=shortTurn(bearing-baseYaw-orbit.w);
        if(partner!==actor)shoulder=relative<0?-1:1;
        partner=actor;
        const side=actor.special ? .56 : .44;
        const offset=shoulder*Math.asin(Math.min(.56,side/separation));
        orbitTarget.set(dx,camera.position.y+y,dz,orbit.w+shortTurn(relative-offset));
        camera.userData.listenerYaw=bearing;
      }
    }
    // The camera swings into position just ahead of the existing zoom.
    // Unwrap both entry and return to avoid a whole revolution at +/- pi.
    if(!goal.w)orbitTarget.w=orbit.w+shortTurn(-orbit.w);
    approachShot(view,velocity,goal,dt,reduced,2.8);
    approachOrbit(shotStep(dt),reduced);
    camera.userData.listenerTurn=T.MathUtils.smoothstep(view.w,.46,.88);
    if(!goal.w&&!camera.userData.listenerTurn)camera.userData.listenerYaw=null;
    const zoom=Math.exp(view.z);
    if(camera.zoom!==zoom){camera.zoom=zoom;camera.updateProjectionMatrix()}
    if(!view.w){
      if(!goal.w){partner=null;orbit.set(0,0,0,0);orbitMid.copy(orbit);orbitLead.copy(orbit)}
      return;
    }
    cityAngles.setFromQuaternion(camera.quaternion);
    cityAngles.x=cityAngles.x*(1-view.w)+view.x;
    cityAngles.y=cityAngles.y*(1-view.w)+view.y;
    // Rotate the eye and the aim together. Lower the angle enough to see the
    // listener's shoulder, without dollying through the pair or sliding feet.
    const cx=px+orbit.x,cz=pz+orbit.z,eye=camera.position;
    const x=eye.x-cx,y=eye.y-orbit.y,z=eye.z-cz;
    const flat=Math.hypot(x,z),radius=Math.hypot(flat,y);
    const elevation=Math.atan2(y,flat),incline=Math.min(.33,.51/Math.max(.1,Math.hypot(orbit.x,orbit.z)));
    const lift=(elevation-incline)*view.w;
    const bearing=Math.atan2(x,z)+orbit.w,reach=radius*Math.cos(elevation-lift);
    eye.set(cx+reach*Math.sin(bearing),orbit.y+radius*Math.sin(elevation-lift),cz+reach*Math.cos(bearing));
    cityAngles.x+=lift;
    cityAngles.y+=orbit.w;
    camera.quaternion.setFromEuler(cityAngles);
    // Frame a little toward the listener, leaving the speaking face dominant.
    const lateral=orbit.z*Math.sin(bearing)-orbit.x*Math.cos(bearing);
    camera.rotateY(-Math.atan2(lateral*.35*view.w,radius));
  }
  function prepareLevelExterior(){
    conversationView.set(0,0,0,0);conversationVelocity.set(0,0,0,0);
    orbit.set(0,0,0,0);orbitMid.copy(orbit);orbitLead.copy(orbit);turnSpeed=0;
    partner=listenerAngle=camera.userData.listenerYaw=null;
    camera.zoom=1;camera.updateProjectionMatrix();
    leaveAmtDirectMode();art.outfit(playerMesh,bridge.germanness);syncChar(playerMesh,bridge.player,0);playerMesh.rotation.y=bridge.player.facing;
    const px=X(bridge.player.x),pz=Z(bridge.player.y),elevation=bridge.stationElevation(bridge.player.x,bridge.player.y);
    camera.position.set(px,11.5+elevation,pz+14);camera.lookAt(px,1+elevation,pz-2.7);
    updateGroupVisibility();updateBuildingOcclusion(undefined,streetPlayerSightlineTargets(),streetOccluders);
  }
  const buildingLevels=createBuildingLevels({THREE:T,renderer,scene,camera,clearInput:()=>bridge.clearInput?.(),mobile:amtMobile,reducedMotion:amtReducedMotion,
    getDoor:id=>buildingSlots.find(slot=>slot.building.id===id)?.door,
    getBounds:id=>{const root=buildingSlots.find(slot=>slot.building.id===id)?.group;return root?new T.Box3().setFromObject(root):null},
    prepareExterior:prepareLevelExterior,
    getInterior:id=>{
      if(id==='jobcenter')return jobcenter.exitView();
      if(id!=='buergeramt'||!window.BuergeramtLevel?.active)return null;
      const view=window.BuergeramtLevel.view;amtCamera.position.set(view.x,1.68,view.z);amtCamera.rotation.set(view.pitch||0,-view.yaw,0,'YXZ');
      return {camera:amtCamera,door:amtLevelDoor,render:pullCamera=>renderAmt(pullCamera)};
    }});
  const enterBuergeramt=done=>buildingLevels.enter('buergeramt',done);
  function enterJobcenter(config={}){
    if(buildingLevels.active||jobcenter.active)return false;
    const opened=jobcenter.open({...config,transitionOut:exit=>buildingLevels.leave('jobcenter',exit)});
    if(opened)buildingLevels.enter('jobcenter',()=>bridge.clearInput?.());
    return opened;
  }
  let previousPresentationTime=performance.now();
  document.addEventListener('visibilitychange',()=>{previousPresentationTime=performance.now()});
  addEventListener('pagehide',()=>buildingLevels.suspend());
  addEventListener('pageshow',()=>{previousPresentationTime=performance.now();buildingLevels.resume()});
  canvas.addEventListener('webglcontextlost',()=>buildingLevels.suspend());
  canvas.addEventListener('webglcontextrestored',()=>buildingLevels.resume());
  captureStartupAssets();
  startupModelsCaptured=true;
  function leaveAmtDirectMode(){
    if(!amtDirectRoute)return;
    amtDirectRoute=false;
    // Direct office entry skipped city GLBs; its existing procedural buildings make the exit playable immediately.
    buildCityBlocks();
    streetOccluders.push(...buildingSlots);
  }
  window.Germany3D={ready:true,npcSpriteRequired,isWorldPointVisible,isVehicleVisible,pickAmtInteraction,drawOutfit,get quizPortrait(){return quizPortrait.inspect()},requestStreetReaction,hasStreetReaction,get amtPotatoMirror(){return amtPotatoMirror.inspect()},clearAmtFloor(){clearAmtWalkDetails();amtFloorEffect.update(null);amtPortraitMelt.update(null);amtLampWear.update(null);amtPotatoMirror.update(null);if(amtDirectRoute&&!window.BuergeramtLevel?.active)renderer.clear()},get amtLamps(){return amtLampWear.inspect()},get amtPortraitMelt(){return amtPortraitMelt.inspect()},get amtFloor(){return {...amtFloorEffect.inspect(),opacity:floor.opacity,transparent:floor.transparent,depthWrite:floor.depthWrite}},prepareNearbyAssets,prepareOfficeAssets:loadAmtImages,clearAmtOmenSplat,enterBuergeramt,clearAmtGaussianAnimations(){amtMouthSplat?.dispose();amtMouthSplat=null;amtGaussian.clear();restoreAmtCharacterLayers()},
  leaveAmtDirectMode,enterJobcenter,leaveJobcenter:()=>jobcenter.close(),get jobcenter(){return jobcenter.inspect()},
  enterBuilding:(id,done)=>buildingLevels.enter(id,done,true),leaveBuilding:(id,config)=>buildingLevels.leave(id,config),
  cancelLevelTransition:id=>buildingLevels.cancel(id),
  get indoorLevel(){return buildingLevels.office},get levelTransition(){return buildingLevels.inspect()},
  get amtEntry(){const s=buildingLevels.inspect();return {...s,...s.vortex,active:s.active&&s.kind==='enter'&&s.id==='buergeramt'}},
  get levelDoors(){return buildingSlots.filter(slot=>slot.door).map(slot=>({id:slot.building.id,...slot.door?.inspect()}))},
  get nearbyAssetsReady(){updateAssetView();return cityModelJobs.every(job=>job.state==="settled"||job.owner?.deferred&&!bridge.getHUDState?.().started||cityModelDistance(job)>30&&!isCityAssetVisible(job))},
  get officeAssetsReady(){return amtImagesRequested&&officeAssetPending===0},get officeAssetStatus(){return {total:officeAssetTotal,pending:officeAssetPending,failed:officeAssetFailures}},
  get neighborAssetStatus(){const paint=[...npcMeshes.values()].map(q=>q.userData.neighborPaint).filter(Boolean).map(p=>p.inspect());return {total:paint.length,settled:paint.filter(p=>p.settled).length,failed:paint.filter(p=>p.failed).length}},
  get startupReady(){return startupModelsReady()&&streetStartupPresented()},get startupStatus(){return {total:startupModelJobs.size,pending:[...startupModelJobs].filter(job=>job.state!=="settled").length,active:cityModelActive,failed:[...startupModelJobs].filter(job=>job.failed).length}},
  prepareDirectArrival:prepareLevelExterior,
  get gardenVisibility(){return gardenSlots.map(s=>({id:s.id,opacity:s.opacity,obstructing:s.obstructing,fallback:!!s.fallback?.visible}))},
  get buildingVisibility(){return buildingSlots.map(slot=>({id:slot.building.id,opacity:slot.opacity,obstructing:!!slot.obstructing}))},
  update(dt){
    // The main loop supplies zero elapsed gameplay time throughout the title and questionnaire.
    observeFrame(dt,!streetCloseup&&!buildingLevels.active&&!document.hidden&&!window.GermanyHUD?.paused);
    if(document.hidden||window.GermanyHUD?.paused){jobcenter.update(0);return}
    buildingLevels.update(dt);
    if(!buildingLevels.active)jobcenter.update(dt);
    if(!buildingLevels.active&&!buildingLevels.office&&!jobcenter.active&&!window.BuergeramtLevel?.active)cityAnimationTime+=Math.min(.1,Math.max(0,dt));
  },sync(){
    const presentationNow=performance.now(),presentationDt=(presentationNow-previousPresentationTime)/1000;previousPresentationTime=presentationNow;
    const level=window.BuergeramtLevel,campaign=bridge.getCampaignView?.();
    const inCity=!level?.active&&!amtDirectRoute&&!buildingLevels.active&&!buildingLevels.office&&!jobcenter.active&&!campaign?.desk;
    const actor=inCity&&!document.hidden&&!window.GermanyHUD?.paused&&bridge.getConversationActor?.();
    const speaker=actor&&Math.hypot(actor.x-bridge.player.x,actor.y-bridge.player.y)<=145?actor:null;
    const pullingBack=inCity&&!speaker&&camera.zoom>2&&!amtReducedMotion.matches&&!document.hidden&&!window.GermanyHUD?.paused;
    const previous=pullingBack&&streetDetail.returning();
    const painted=speaker||(previous&&bridge.getNPCs().includes(previous)?previous:null);
    const detail=painted&&(streetCharacterDetail(registeredStreetPaint(painted))||
      extraDetails.get(painted.special||(painted.sandale?painted.spriteKind:painted.jwdRole==='child'?'theodore':neighborDetails[painted.jwdRole])));
    if(speaker)bridge.prepareCloseupSpeech?.();
    const focusTexture=streetDetail(painted,detail);
    if(streetCloseup!==!!speaker){streetCloseup=!!speaker;app.classList.toggle("face-to-face",streetCloseup)}
    const close=!!(speaker||pullingBack||campaign?.desk||jobcenter.active||
      level?.active&&(level.counterConversation||level.characterMood||officeAim||level.omen.phase));
    if(closeupBuffer!==close){closeupBuffer=close;resize(true)}
    if(!cityModelsEnabled()||jobcenter.active||buildingLevels.office)releaseStreetPaintViews();
    if(!bridge.getQuizActor?.()||document.hidden||window.GermanyHUD?.paused||buildingLevels.active||buildingLevels.office||jobcenter.active||window.BuergeramtLevel?.active||amtDirectRoute)quizPortrait.clear();
    if(buildingLevels.render()){showMissionPointer(false);previousOcclusionTime=presentationNow;return}
    if(jobcenter.render()){showMissionPointer(false);previousOcclusionTime=performance.now();return}
    if(buildingLevels.active)return;
    if(amtDirectRoute&&!window.BuergeramtLevel?.active){clearAmtOmenSplat();amtMouthSplat?.dispose();amtMouthSplat=null;amtGaussian.clear();loadAmtImages();return}
    if(renderAmt(null,presentationDt)){showMissionPointer(false);if(buergeramtDoorGlow){buergeramtDoorGlow.light.intensity=0;buergeramtDoorGlow.lastTime=performance.now()}previousOcclusionTime=performance.now();return}
    if(campaign?.desk){
      showMissionPointer(false);quizPortrait.clear();previousOcclusionTime=presentationNow;
      lastCounter??=createLastCounter();
      lastCounter(campaign.desk,presentationDt);
      return;
    }
    daylight.sync(campaign?.minutes);
    // Register actual new bodies before the existing admission scan. In particular,
    // police can acquire their own standing lease as soon as their real actor exists.
    const ns=bridge.getNPCs(),ps=bridge.getPolice();
    let freshStreetBodies=false;
    for(const actor of ns)if(!npcMeshes.has(actor)){const root=npcAppearance(actor);scene.add(root);npcMeshes.set(actor,root);freshStreetBodies=true}
    for(const actor of ps)if(!policeMeshes.has(actor)){const root=character("police");syncChar(root,actor,.04);scene.add(root);policeMeshes.set(actor,root);actor.policeVariant??=policeVisualSequence++%2?"female":"male";policePaint.attach(actor,root,{tier:policeTier(bridge.getHUDState?.().wanted||1),variant:actor.policeVariant});freshStreetBodies=true}
    prepareNearbyAssets(freshStreetBodies);

    // Resolve the current eye before any painted body or attached prop is posed.
    const vehicles=bridge.getPoliceVehicles?.()||[];
    const px=X(bridge.player.x),pz=Z(bridge.player.y),now=performance.now(),memorial=bridge.kiesingerMemorial;
    const plaqueDistance=memorial?Math.hypot(bridge.player.x-memorial.x,bridge.player.y-memorial.y-195):Infinity;
    const frame=memorial&&bridge.player.y>memorial.y+100?Math.max(0,Math.min(1,(370-plaqueDistance)/190))*Math.min(1,kiesingerMonument?.scale.y||1):0;
    const playerElevation=bridge.stationElevation(bridge.player.x,bridge.player.y);
    camera.position.set(px,11.5+playerElevation+3.5*frame,pz+14+2*frame);
    camera.lookAt(px+(memorial?(X(memorial.x)-px)*frame:0),1+playerElevation+3.6*frame,pz-2.7+(memorial?(Z(memorial.y)-(pz-2.7))*frame:0));
    const park=bridge.goerlitzerPark,parkDistance=park?Math.hypot(bridge.player.x-park.plaqueX,bridge.player.y-park.plaqueY):Infinity;
    const parkTarget=park&&bridge.player.y>park.y+park.h-30?Math.max(0,Math.min(1,(440-parkDistance)/250)):0;
    const cameraStep=Math.min(.05,Math.max(0,(now-previousCameraTime)/1000)),pickupInView=innerWidth>innerHeight&&matchMedia("(pointer:coarse)").matches&&vehicles.some(car=>car.lawPickup&&Math.hypot(car.x-bridge.player.x,car.y-bridge.player.y)<500);
    lawPickupCameraFrame+=((pickupInView?1:0)-lawPickupCameraFrame)*(1-Math.exp(-8*cameraStep));
    const shallowPhone=innerWidth>innerHeight&&innerHeight<=500&&matchMedia('(pointer:coarse)').matches;
    const shallowTour=shallowPhone&&bridge.getHUDState?.().missionKey?.startsWith('jwd-tour-');
    // Keep the near-wheel ruler clear of landscape touch controls.
    const tourLift=shallowTour?(document.getElementById('app')?.dataset.tourLayout==='compact'?1.875:1):(shallowPhone&&bridge.inParkingDistrict?.() ? .9 : 0);
    neighborTourCameraFrame+=(tourLift-neighborTourCameraFrame)*(1-Math.exp(-8*cameraStep));
    parkCameraFrame+=(parkTarget-parkCameraFrame)*(1-Math.exp(-6*cameraStep));previousCameraTime=now;
    if(parkCameraFrame>.001){const narrow=Math.max(0,Math.min(1,.95/camera.aspect-1)),cx=X(park.x+park.w/2),cz=Z(park.y+park.h/2),focus=parkCameraFrame*(1-.65*narrow);camera.position.set(px+(cx-px)*focus,11.5+(5+2*narrow)*parkCameraFrame,pz+14+2*narrow*parkCameraFrame);camera.lookAt(px+(cx-px)*focus,1+parkCameraFrame,pz-2.7+(cz-(pz-2.7))*parkCameraFrame)}
    if(Math.max(lawPickupCameraFrame,neighborTourCameraFrame)>.001)camera.rotateX(-.16*Math.max(lawPickupCameraFrame,neighborTourCameraFrame));
    const detailHeight=detail?.height??(speaker?.encounter?POLICE_SPRITE_LAYOUT.cellHeight*4:0);
    updateConversationCamera(speaker,document.hidden||window.GermanyHUD?.paused?0:presentationDt,px,pz,detailHeight,shotBottom,amtReducedMotion.matches);

    syncNeighborHalo();
    syncSurveyTape();
    updateMissionPointer();
    art.outfit(playerMesh,bridge.germanness);
    if(!syncStreetPaint(playerMesh,bridge.player,presentationDt)){syncChar(playerMesh,bridge.player,0);playerMesh.rotation.y=faceConversationPartner(bridge.player,speaker,document.hidden||window.GermanyHUD?.paused?0:presentationDt,amtReducedMotion.matches);}
    for(const slot of trainSlots){for(let i=0;i<slot.cars.length;i++){const car=slot.train.cars[i],group=slot.cars[i].group,jolt=Math.sin(performance.now()*.04+i)*slot.train.bump*.1;group.position.set(X(car.x),.07+jolt,Z(car.y));group.rotation.y=Math.PI/2-car.angle}for(let i=0;i<slot.gangways.length;i++){const a=slot.train.cars[i],b=slot.train.cars[i+1],ax=X(a.x),az=Z(a.y),bx=X(b.x),bz=Z(b.y),mesh=slot.gangways[i],length=Math.hypot(bx-ax,bz-az);mesh.position.set((ax+bx)/2,.54,(az+bz)/2);mesh.rotation.y=Math.atan2(bx-ax,bz-az);mesh.scale.z=Math.max(.18,length-4.64)}}
    const streetNow=performance.now()/1000;
    ns.forEach(n=>{
      const facing=painted===n,texture=facing?focusTexture:null;
      let q=npcMeshes.get(n),kind=n.special||n.spriteKind;
      if(kind&&!q?.userData[kind+"Sprite"]&&!q?.userData.streetPaintView?.paint.loaded){const sprite=npcSprite(n);if(sprite){if(q){if(q.userData.streetPaintView){sprite.userData.streetPaintView=q.userData.streetPaintView;delete q.userData.streetPaintView}retireNpcMesh(q)}q=sprite;scene.add(q);npcMeshes.set(n,q)}}
      if(!q){q=npcAppearance(n);scene.add(q);npcMeshes.set(n,q)}
      if(syncStreetPaint(q,n,presentationDt,facing,texture))return;
      if(n.jwdRole){q.userData.neighborPaint?.restore();syncJwdCharacter(q,n);q.userData.neighborPaint?.sync(streetNow,bridge.getHUDState?.(),bridge.getNeighborDialogue?.(),amtReducedMotion.matches,texture,speaker===n?bridge.getConversationShape?.(n):null,speaker===n)}
      else if(q.userData.borderPourerSprite)syncBorderPourer(q,n,facing,texture);
      else if(q.userData.merkelSprite)syncMerkel(q,n,facing,texture);
      else if(q.userData.bayernSprite)syncBayern(q,n,facing,texture);
      else if(q.userData.aliceSprite)syncAlice(q,n,facing,texture);
      else if(n.spriteKind&&q.userData[n.spriteKind+"Sprite"]){
        // A queued Sandale gesture may be side-on. Keep the speaking front
        // and its own mouth for the full exchange, even during atlas loading.
        syncAtlasSprite(q,n,1.21,facing,n.sandale?texture:null);
      }
      else if(q.userData.grid)syncAtlasSprite(q,{...n,spriteFrame:q.userData.spriteFrame,spriteRow:q.userData.spriteRow,spriteFlip:q.userData.spriteFlip},1.21);
      else syncChar(q,n);
    });
    for(const [n,q] of npcMeshes)if(!ns.includes(n)){retireNpcMesh(q);npcMeshes.delete(n)}
    ps.forEach(p=>{const q=policeMeshes.get(p);const distance=Math.hypot(p.x-(q.userData.policeX??p.x),p.y-(q.userData.policeY??p.y));q.userData.policeX=p.x;q.userData.policeY=p.y;syncChar(q,p,.04);if(speaker===p&&camera.userData.listenerYaw!=null)q.rotation.y=camera.userData.listenerYaw;policePaint.update(p,{distance,dt:document.hidden||window.GermanyHUD?.paused?0:presentationDt,tier:policeTier(p.encounter?1:bridge.getHUDState?.().wanted||1),facing:p.facing??q.rotation.y,talking:!!p.encounter,closeup:speaker===p,shape:speaker===p?bridge.getConversationShape?.(p):null,gesture:p.gesture,reducedMotion:amtReducedMotion.matches})});for(const [p,q] of policeMeshes)if(!ps.includes(p)){policePaint.detach(p);retireNpcMesh(q);policeMeshes.delete(p)}
    const traffic=bridge.getTrafficCars?.()||[];traffic.forEach(car=>{let slot=trafficCarMeshes.get(car);if(!slot){slot=makeTrafficCarSlot(car);trafficCarMeshes.set(car,slot)}const sink=car.vortexSink||0,crush=car.vortexCrush||0,scale=Math.max(.055,1-sink*.93),impact=car.vortexImpact||0;if(impact&&impact!==slot.vortexImpact){slot.vortexImpact=impact;strikeWirtschaftswunder(impact)}slot.group.visible=car.vortexPhase!=="swallowed";slot.group.position.set(X(car.x),(bridge.vehicleElevation?.(car.x,car.y)||0)+.07-sink*.72,Z(car.y));syncVehicleScale(slot,scale,crush);slot.group.rotation.order="YXZ";slot.group.rotation.set(vehicleRoadPitch(car)-sink*1.18,Math.PI/2-car.angle,Math.sin((car.vortexSpin||0)*1.7)*sink*.62);syncVehicleWheels(slot)});for(const [car,slot] of trafficCarMeshes)if(!traffic.includes(car)){removeVehicleSlot(slot);trafficCarMeshes.delete(car)}
    vehicles.forEach(car=>{let slot=policeVehicleMeshes.get(car);if(!slot){slot=makePoliceCarSlot(car);policeVehicleMeshes.set(car,slot)}slot.group.position.set(X(car.x),(bridge.vehicleElevation?.(car.x,car.y)||0)+.07,Z(car.y));slot.group.rotation.order="YXZ";slot.group.rotation.set(vehicleRoadPitch(car),Math.PI/2-car.angle,0);syncVehicleWheels(slot)});for(const [car,slot] of policeVehicleMeshes)if(!vehicles.includes(car)){removeVehicleSlot(slot);policeVehicleMeshes.delete(car)}
    const helicopters=bridge.getPoliceHelicopters?.()||[];helicopters.forEach(helicopter=>{let slot=policeHelicopterMeshes.get(helicopter);if(!slot){slot=makePoliceHelicopterSlot(helicopter);policeHelicopterMeshes.set(helicopter,slot)}slot.group.position.set(X(helicopter.x),6.8+Math.sin(performance.now()*.003+helicopter.phase)*.18,Z(helicopter.y));slot.group.rotation.y=Math.PI/2-helicopter.angle;slot.rotor.rotation.y=helicopter.rotor;slot.beam.visible=helicopter.spotlight});for(const [helicopter,slot] of policeHelicopterMeshes)if(!helicopters.includes(helicopter)){slot.retired=true;world.remove(slot.group);policeHelicopterMeshes.delete(helicopter)}
    bridge.pickups.forEach(p=>{const q=pickupMeshes.get(p);q.visible=!p.taken;if(q.visible){q.position.set(X(p.x),.2,Z(p.y));q.rotation.y+=.012}});
    for(const slot of normObjectSlots){slot.material.color.setHex(slot.state.fixed?0x3f5b43:0x6c3d37);const target=slot.state.fixed?0:.08;slot.group.rotation.y+=(target-slot.group.rotation.y)*.18}
    for(const slot of trafficLightSlots){slot.red.color.setHex(slot.light.green?0x4b2725:0xdf332c);slot.green.color.setHex(slot.light.green?0x36c469:0x284b31)}
    const fireNow=performance.now(),firePixelScale=renderer.domElement.height/(2*Math.tan(camera.fov*Math.PI/360));updateFire(fireNow,firePixelScale);
    for(const {fallback,particleLayers,glow,embers,emberPositions} of dumpsterFlames){
      fallback.scale.y=.98+Math.sin(fireNow*.009)*.06;glow.intensity=3.2+Math.sin(fireNow*.017)*.65;
      for(const layer of particleLayers){layer.material.uniforms.uTime.value=fireNow*.001;layer.material.uniforms.uPixelScale.value=firePixelScale}
      for(let i=0;i<24;i++){const rise=(fireNow*.00028+i*.618033)%1,j=i*3;emberPositions[j]=Math.sin(i*19.3)*1.25+Math.sin(fireNow*.002+i)*.18;emberPositions[j+1]=1.5+rise*2.6;emberPositions[j+2]=Math.cos(i*8.1)*.54}embers.geometry.attributes.position.needsUpdate=true;
    }
    updatePowerPlants();
    updateGroupVisibility(speaker);
    livingGrass.update(px,pz,firePixelScale,amtReducedMotion.matches,camera,amtMobile,cityAnimationTime);
    updateBuergeramtDoorGlow(now);updateBuildingOcclusion(undefined,conversationSightlines(speaker),streetOccluders);updateWirtschaftswunder(now);denkmal?.update(now,amtReducedMotion.matches);updateMissionPointer(plaqueDistance<96);
    canal.visible=renderFrustum.intersectsBox(canalBounds);
    renderer.render(scene,camera);
    if(!speaker&&missionPointer.visible){renderer.autoClear=false;renderer.clearDepth();renderer.info.autoReset=false;renderer.render(missionHudScene,missionHudCamera);renderer.info.autoReset=true;renderer.autoClear=true}
    syncQuizPortrait(now);
  },layoutMissionPointer,inspectAssets,setAmtQr,get denkmalProfileIndex(){return denkmal?.index??0},get denkmal(){return denkmal?.inspect()??null},get amtLipSplat(){return amtMouthSplat?.inspect()||null},get amtGaussian(){return amtGaussian.inspect()},get amtCinematicReady(){const status=amtOmenSplat?.inspect();return amtOmenSkipped||!!status?.ready||!!status?.failure},get amtOmenSplat(){return {visit:amtOmenVisit,loading:!!amtOmenRequest,skipped:amtOmenSkipped,failure:amtOmenFailure,...(amtOmenSplat?.inspect()||{ready:false,visible:false})}},get amtOmenStaging(){return {isolation:amtIsolation.value,environmentVisible:amtEnvironment.visible}},get amtOffice(){return officeDetail?.inspect()||null},get amtCharacters(){return [...amtCharacters.map(actor=>({name:actor.name,id:actor.animationId??actor.id,...amtSnapshot(actor),frame:actor.frame,loaded:!!actor.mesh.material.map?.image,mapped:!!actor.mesh.material.map,visible:actor.mesh.visible,detail:actor.mesh.material.map===actor.detail,texelHeight:actor.mesh.material.map?.image?.height||0,breath:actor.mesh.material.userData.breath.value})),...amtMoving.map(actor=>({name:actor.id,...amtSnapshot(actor),frame:actor.cell,loaded:!!actor.mesh.material.map?.image,mapped:!!actor.mesh.material.map,visible:actor.mesh.visible,detail:actor.mesh.material.map===actor.detail||actor.mesh.material.map===actor.walkDetail||actor.mesh.material.map===actor.turnDetail,turnPrepared:!!actor.turnDetail,turnReady:!!actor.turnDetail?.image,texelHeight:actor.mesh.material.map?.image?.height||0,breath:actor.mesh.material.userData.breath.value,tint:actor.mesh.material.color.getHexString(),position:[actor.mesh.position.x,actor.mesh.position.z]}))]}};
  app.classList.add("three-ready");
})().catch(showRendererFailure);

