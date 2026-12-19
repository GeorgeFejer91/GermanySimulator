// One instance per simulation tuft. The lawn holds the timestamps, so walking
// out of view, pausing and coming back never replays a death.
const common=`
 uniform sampler2D deaths;
 uniform vec2 size;
 uniform float clock, motion, cut;
 varying vec3 paint;
 varying float depth;
 float ageAt(vec2 uv){
   float stamp=texture2D(deaths,uv).r;
   return stamp!=0.0 ? clock-abs(stamp) : -1.0;
 }
 float hash(vec2 p){
   vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
 }
 float meadow(vec2 p){
   return .5+.26*sin(p.x*1.8+p.y*.63)+.24*sin(p.y*3.1-sin(p.x*2.7));
 }
 float mowing(float v){return cut>0.0 ? .9+.16*step(.5,fract(v*7.0)) : 1.0;}
 vec3 rot(vec3 fresh,float age,float seed,bool infected){
   vec3 straw=mix(vec3(.29,.145,.05),vec3(.82,.61,.22),seed);
   vec3 bruise=infected ? vec3(.91,.72,.10) : mix(vec3(.57,0.,.022),vec3(1.,.165,.035),seed);
   if(infected)straw=mix(vec3(.37,.26,.12),vec3(.86,.74,.46),seed);
   return mix(fresh,mix(bruise,straw,smoothstep(.48,1.65,age)),smoothstep(0.0,.13,age));
 }
`;
const groundVertex=`
 varying vec2 coord;
 void main(){
   coord=vec2(uv.x,1.0-uv.y);
   vec4 view=modelViewMatrix*vec4(position,1.);
   depth=-view.z;
   gl_Position=projectionMatrix*view;
 }
`;
const groundFragment=`
 varying vec2 coord;
 void main(){
   vec2 p=coord*size;
   float fleck=hash(floor(p*46.));
   float sun=meadow(p);
   vec3 turf=mix(vec3(.012,.35,.095),vec3(.30,.75,.046),.12+.6*sun+.24*fleck);
   turf*=mowing(coord.y);
   if(cut<0.0)turf=mix(turf,vec3(.45,.32,.12),smoothstep(.65,.95,sun));
   vec2 patchUV=coord+(fleck-.5)*.064/size;
   float age=ageAt(patchUV);
   bool infected=texture2D(deaths,patchUV).r<0.;
   vec3 soil=mix(vec3(.57,.005,.028),vec3(.20,.096,.043),smoothstep(.38,1.6,age));
   if(infected){
     vec3 dust=mix(vec3(.34,.24,.14),vec3(.70,.56,.37),sun);
     soil=mix(vec3(.81,.64,.14),dust,smoothstep(.04,1.3,age));
   }
   vec3 tint=mix(turf,soil*(.72+.65*fleck),smoothstep(0.,.16,age));
`;
const bladesVertex=`
 attribute vec3 tuft;
 void main(){
   vec2 p=tuft.xy;
   float seed=tuft.z,tip=position.y;
   float age=ageAt(p/size);
   bool infected=texture2D(deaths,p/size).r<0.;
   float dead=smoothstep(.02,.66,age);
   float twitch=motion*sin(33.*age+seed*9.)*dead*(1.-dead);
   vec2 world=(modelMatrix*vec4(p.x,0.,p.y,1.)).xz;
   float phase=motion*clock;
   float gust=sin(dot(world,vec2(1.7,.74))-phase*2.25)+.38*sin(world.y*3.+phase*3.8+seed);
   float a=position.z+seed*6.28;
   vec2 axis=vec2(cos(a),sin(a));
   float blade=fract(seed*17.+position.z*.35);
   float height=(.16+.18*seed+.08*blade)*(cut>0.0?.58:cut<0.0?1.26:1.);
   float reach=.026+tip*tip*(.05+.07*blade+.105*dead);
   vec2 wind=motion*vec2(.085,.028)*gust*tip*tip*(1.-dead);
   vec2 xz=p+axis*reach+vec2(-axis.y,axis.x)*position.x+wind+tip*twitch*.23;
   if(infected){
     float stubble=smoothstep(.47,.95,meadow(p)+.23*seed);
     height*=mix(1.,stubble*1.6,dead);
     xz=mix(xz,p,dead*(1.-stubble)*.96);
   }
   float y=height*tip*(1.-.91*dead+1.6*twitch);
   vec4 view=modelViewMatrix*vec4(xz.x,max(.004,y),xz.y,1.);
   depth=-view.z;
   float light=.48*meadow(p)+.36*blade+.16*seed;
   vec3 top=mix(vec3(.006,.62,.18),vec3(.74,1.,.08),light);
   vec3 green=mix(vec3(.005,.315,.092),top,tip)*mowing(p.y/size.y);
   green*=.97+.16*sin(p.x*2.+p.y+sin(p.y*3.))+motion*.135*gust;
   paint=rot(green,age,blade,infected);
   gl_Position=projectionMatrix*view;
 }
`;

// One small point per tuft doubles as an occasional flower and a severed
// leaf or a drop of sap. No object allocation or CPU particle loop on impact.
const flowersVertex=`
 uniform float pixels;
 varying float kind;
 void main(){
   vec2 p=position.xy;
   float seed=position.z,age=ageAt(p/size);
   bool infected=texture2D(deaths,p/size).r<0.;
   bool spray=!infected&&age>=0.0&&age<.76&&motion>0.;
   bool flower=age<0.0&&cut<=0.&&seed>.975;
   bool ghost=!infected&&age>.20&&age<1.52&&motion>0.&&seed>.978;
   bool litter=infected&&age>1.25&&seed>.988;
   if(!spray&&!flower&&!ghost&&!litter){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
   float h=.37+(cut<0.0?.085:0.);
   float width=.137;
   if(litter){
     kind=4.;
     h=.034;
     width=.16;
     paint=seed>.997 ? vec3(.18,.34,.15) : vec3(.93,.87,.71);
   }else if(ghost){
     float life=(age-.20)/1.32;
     kind=3.;
     h=.40+2.6*life;
     p.x+=.26*sin(seed*210.+life*7.);
     width=.69*smoothstep(0.,.14,life)*(1.-smoothstep(.75,1.,life));
     paint=vec3(.89,1.,.80);
   }else if(spray){
     float t=age/.76,angle=seed*282.7;
     p+=vec2(cos(angle),sin(angle))*(.2+fract(seed*41.)*.79)*t;
     h=(.13+(2.2+4.4*seed)*t)*(1.-t);
     width=(.070+.101*seed)*(1.-t*t);
     kind=seed<.69?1.:2.;
     paint=kind<1.5?mix(vec3(.65,0.,.01),vec3(1.,.075,.02),seed):vec3(.73,.88,.18);
   }else{
     p.x+=.057*motion*sin(clock*2.+seed*92.+p.y);
     kind=0.;
     paint=seed>.994?vec3(1.,.74,.06):vec3(1.,.99,.84);
   }
   vec4 view=modelViewMatrix*vec4(p.x,h,p.y,1.);
   depth=-view.z;
   gl_Position=projectionMatrix*view;
   gl_PointSize=clamp(width*pixels/depth,1.,48.);
 }
`;
const flowersFragment=`
 varying float kind;
 void main(){
   vec2 q=gl_PointCoord*2.-1.;
   float r=length(q);
   vec3 tint=paint;
   if(kind<.5){
     if(r>.79+.21*cos(5.*atan(q.y,q.x)))discard;
     if(r<.39)tint=vec3(1.,.53,.036);
   }else if(kind<1.5){
     if(r>.94)discard;
     if(length(q+.31)<.25)tint+=.45;
   }else if(kind<2.5){
     if(abs(q.x+.52*q.y)>.31||r>1.)discard;
   }else if(kind>3.5){
     if(abs(q.y+.37*q.x)>.27||abs(q.x)>.81)discard;
     if(q.x>.32)tint=vec3(.81,.38,.09);
   }else{
     // The plucked daisy's soul, with a pair of leaves and little crossed eyes.
     vec2 leaf=vec2(abs(q.x)-.24,q.y+.77);
     float sprout=length(vec2(leaf.x*.52,leaf.y+.39*leaf.x));
     float body=length(vec2(q.x,max(.16-q.y,0.)))-.69;
     body=max(body,q.y-.77-.094*cos(q.x*14.));
     if(body>.05&&sprout>.19)discard;
     vec2 eye=abs(vec2(abs(q.x)-.32,q.y-.09));
     bool face=max(eye.x,eye.y)<.16&&abs(eye.x-eye.y)<.085;
     face=face||length(vec2(q.x,(q.y-.47)*.76))<.137;
     if(sprout<.16)tint=vec3(.51,1.,.12);
     else if(body>0.||face)tint=vec3(.10,.16,.075);
   }
`;

// Paint is authored in display sRGB. Match the city fog at 24–72 metres.
const finish=`
   gl_FragColor=vec4(mix(tint,vec3(.467,.459,.435),smoothstep(24.,72.,depth)),1.);
 }
`;

function bladeFan(T,compact){
 const vertices=[],indices=[];
 for(let i=0;i<4;i++){
  const a=i*1.571,k=vertices.length/3;
  if(compact){
   // Keep all four blades and the same turf cells, with one triangle per blade.
   vertices.push(-.035,0,a,.035,0,a,0,1,a);
   indices.push(k,k+1,k+2);
   continue;
  }
  vertices.push(-.024,0,a,.024,0,a,-.020,.58,a,.020,.58,a,0,1,a);
  indices.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4);
 }
 return {position:new T.Float32BufferAttribute(vertices,3),index:new T.Uint16BufferAttribute(indices,1)};
}

function witnessCall(T){
 const canvas=document.createElement('canvas');
 canvas.width=512;canvas.height=148;
 const ctx=canvas.getContext('2d');
 ctx.beginPath();
 ctx.moveTo(6,11);ctx.lineTo(503,4);ctx.lineTo(506,104);ctx.lineTo(293,109);
 ctx.lineTo(241,143);ctx.lineTo(248,110);ctx.lineTo(9,115);ctx.closePath();
 ctx.fillStyle='#fff7da';ctx.fill();
 ctx.lineWidth=7;ctx.strokeStyle='#28160e';ctx.stroke();
 ctx.fillStyle='#bb1009';ctx.font='italic 900 68px Arial, sans-serif';ctx.textAlign='center';
 ctx.fillText('RASENMORD!',256,84,465);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const call=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}));
 call.center.set(.5,0);
 call.scale.set(2.48,.72,1);
 call.name='Rasenwache';
 call.visible=false;
 return call;
}

export function createLivingGrass(T,world,bridge,S,X,Z,jwdScenery,compact=false){
 const {turf}=bridge,clock={value:0},motion={value:1},pixels={value:1};
 const fan=bladeFan(T,compact),surfaces=[],call=witnessCall(T),screen=new T.Vector3();
 world.add(call);
 for(const plot of turf.plots){
  const {rect,cols,rows,clear}=plot,w=rect.w*S,d=rect.h*S;
  const height=rect===bridge.policeGarden ? .021 : rect===bridge.schreber ? .020 : .011;
  const deaths=new T.DataTexture(plot.deaths,cols,rows,T.RedFormat,T.FloatType);
  deaths.needsUpdate=true;
  const uniforms={clock,motion,pixels,deaths:{value:deaths},size:{value:new T.Vector2(w,d)},
   cut:{value:rect.kept===undefined?0:rect.kept?1:-1}};
  const material=(vertex,fragment)=>new T.ShaderMaterial({uniforms,side:T.DoubleSide,
   vertexShader:common+vertex,fragmentShader:common+fragment+finish});
  const soil=material(groundVertex,groundFragment);
  const blades=material(bladesVertex,'void main(){ vec3 tint=paint;');
  const flowers=material(flowersVertex,flowersFragment);
  const ground=new T.Mesh(new T.PlaneGeometry(w,d),soil);
  ground.rotation.x=-Math.PI/2;
  ground.position.set(X(rect.x)+w/2,height,Z(rect.y)+d/2);
  ground.name='Living turf';
  world.add(ground);
  if(rect.kept!==undefined){
   ground.name='JWD garden / '+rect.id;
   ground.userData.jwdProp={id:rect.id,asset:'jwd-garden',kept:rect.kept,nonSolidDecoration:true,lot:rect};
   jwdScenery.push(ground);
  }

  // Split broad lawns into cullable blocks. All blocks share the same blade
  // triangles and timestamp texture. Use a local seed, never gameplay RNG.
  let seed=(rect.x*65537+rect.y)>>>0;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const block=48,tiles=[];
  for(let y=0;y<rows;y+=block)for(let x=0;x<cols;x+=block){
   const roots=[];
   for(let j=y;j<Math.min(y+block,rows);j++)for(let i=x;i<Math.min(x+block,cols);i++){
    const u=(i+.5)/cols,v=(j+.5)/rows;
    if(!clear(rect.x+u*rect.w,rect.y+v*rect.h))continue;
    roots.push((u+(random()-.5)*.8/cols)*w,(v+(random()-.5)*.8/rows)*d,random());
   }
   if(!roots.length)continue;
   const data=new Float32Array(roots),geometry=new T.InstancedBufferGeometry();
   geometry.setAttribute('position',fan.position);
   geometry.setIndex(fan.index);
   geometry.setAttribute('tuft',new T.InstancedBufferAttribute(data,3));
   geometry.instanceCount=data.length/3;
   const dots=new T.BufferGeometry();
   dots.setAttribute('position',new T.BufferAttribute(data,3));
   const field=new T.Mesh(geometry,blades),sprigs=new T.Points(dots,flowers);
   const cx=(x+Math.min(x+block,cols))*.5*w/cols,cz=(y+Math.min(y+block,rows))*.5*d/rows;
   geometry.boundingSphere=dots.boundingSphere=new T.Sphere(new T.Vector3(cx,.5,cz),Math.hypot(cx-x*w/cols,cz-y*d/rows)+1.4);
   field.position.set(X(rect.x),height,Z(rect.y));sprigs.position.copy(field.position);
   world.add(field,sprigs);
   tiles.push({field,sprigs,x:field.position.x+cx,z:field.position.z+cz});
  }
  surfaces.push({plot,deaths,tiles,soil,blades,flowers,ground,revision:0});
 }
 return {
  update(px,pz,pixelScale,reduced,camera,compact){
   const shout=turf.shouting;
   call.visible=!!shout&&shout.until>turf.time;
   if(call.visible){
    const {x,y}=shout.actor;
    call.position.set(X(x),bridge.stationElevation(x,y)+1.85,Z(y));
    // Off-screen or dock-covered speakers still have the subtitle rail.
    screen.copy(call.position).project(camera);
    const edge=call.scale.x*camera.projectionMatrix.elements[0]/(2*call.position.distanceTo(camera.position));
    call.visible=Math.abs(screen.x)+edge<1&&screen.y<.92&&screen.y>(compact&&innerHeight<480?-.26:-.76);
   }
   clock.value=turf.time;motion.value=reduced?0:1;pixels.value=pixelScale;
   for(const surface of surfaces){
    if(surface.revision!==surface.plot.revision){
     surface.deaths.needsUpdate=true;
     surface.revision=surface.plot.revision;
    }
    for(const tile of surface.tiles){
     tile.field.visible=tile.sprigs.visible=(tile.x-px)**2+(tile.z-pz)**2<18**2;
    }
   }
  },
  dispose(){
   call.material.map.dispose();call.material.dispose();
   for(const {tiles,deaths,soil,blades,flowers,ground} of surfaces){
    for(const {field,sprigs} of tiles){field.geometry.dispose();sprigs.geometry.dispose()}
    ground.geometry.dispose();deaths.dispose();soil.dispose();blades.dispose();flowers.dispose();
   }
  }
 };
}
