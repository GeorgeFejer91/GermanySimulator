// November light. Paint is generated once in object space so the marks stay
// on the door, plaster or pavement as the camera moves. Never spend game RNG.
function brush(ctx,seed){
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function polygon(fill,alpha,xy){
    ctx.globalAlpha=alpha;ctx.fillStyle=fill;ctx.beginPath();
    ctx.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)ctx.lineTo(xy[i],xy[i+1]);
    ctx.closePath();ctx.fill();
  }
  function drag(fill,alpha,x,y,dx,dy,width){
    const len=Math.hypot(dx,dy)||1,a=-dy/len*width,b=dx/len*width;
    const px=(u,v)=>[x+dx*u+a*v,y+dy*u+b*v];
    polygon(fill,alpha,[...px(0,-.32),...px(.15,.55),...px(.8,.37),
      ...px(1,.17),...px(.65,.02),...px(.92,-.31),...px(.33,-.46)]);
    for(let k=0;k<3;k++){
      const n=rand()-.5;
      polygon(fill,alpha*.8,[...px(-.1*rand(),n),...px(.35,n+.085),...px(.95+rand()*.16,n-.04)]);
    }
  }
  function striae(n,palette,opacity,scale=1){
    for(let i=0;i<n;i++){
      const x=rand()*280-12,y=rand()*280-12;
      drag(palette[i%palette.length],opacity*(.4+rand()*.6),x,y,
        (8+rand()*53)*scale,(rand()-.7)*18*scale,(1+rand()*20)*scale);
    }
  }
  function crack(x,y,length){
    for(let j=0;j<length;j++){
      const dx=rand()*22-9,dy=rand()*14+1;
      drag('#1e262a',.74,x,y,dx,dy,1.3);
      if(j%3===0)drag('#252127',.65,x,y,-9,4,.93);
      x+=dx*.91;y+=dy*.91;
    }
  }
  return {rand,polygon,drag,striae,crack};
}

// One 256-unit painted study per substrate. Set the canvas resolution
// independently of the size of the brush.
function study(ctx,kind){
  const {rand,drag,polygon,striae,crack}=brush(ctx,731+kind.charCodeAt(1)*81);
  const base={asphalt:'#46484a',paving:'#8e8d83',yard:'#756f63',grass:'#505b42',
    glass:'#547077',plaster:'#cdc8b6',iron:'#e0d9c9',lacquer:'#eee8d8',wood:'#ddcfba',
    cloth:'#e7dece',paper:'#f4ebd7',clay:'#f3ede4'};
  const rect=(c,x,y,w,h,alpha=1)=>{ctx.globalAlpha=alpha;ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  rect(base[kind],0,0,256,256);
  if(kind==='paving'){
    // Large broken flags, a dark joint and a pale spalled rim, inset repairs.
    for(let j=0;j<8;j++)for(let i=-1;i<5;i++){
      const x=i*64+(j%2)*32,y=j*32;
      rect(['#939286','#a09b8c','#848986','#8c8c83','#767975'][Math.floor(rand()*5)],x,y,64,32);
      rect('#494946',x,y,64,1.6);rect('#555550',x,y,1.5,32);
      drag('#d8caa5',.7,x+2,y+2,57,0,1.8);
      if(rand()<.38)polygon('#4a5150',.6,[x,y,x+13,y+1,x+6,y+3,x,y+8]);
    }
    striae(148,['#545154','#e6dab5','#273738'],.25,.78);
    crack(112,38,7);crack(195,155,8);
  }else if(kind==='grass'){
    striae(470,['#252f2c','#a1a36d','#858254','#453e39','#48584c'],.49,.79);
    for(let i=0;i<420;i++)drag(i%3?'#ac995f':'#272d24',.43,rand()*256,rand()*256,rand()*6-2,-rand()*6,1.35);
  }else if(kind==='asphalt'||kind==='yard'){
    const road=kind==='asphalt';
    striae(200,['#a5947a','#263139','#111f22','#697b82'],road?.165:.12,1.28);
    // Cold tar patches and fractured reflected sky. Broken ends avoid a
    // continuous stripe that might be mistaken for a lane or zebra crossing.
    if(road){
      polygon('#172228',.26,[42,26,103,23,105,73,87,78,38,75,43,59]);
      drag('#baa591',.32,43,75,62,-4,2);
    }
    crack(104,17,7);crack(171,93,13);crack(41,142,8);
    for(const [x,y,w] of [[121,208,104],[9,115,72],[160,56,68]]){
      drag('#1d2b31',road?.68:.21,x,y,w,-5,18);
      for(let j=0;j<13;j++)drag(j%3?'#788e93':'#c8d0bb',(road?.19:.085)+rand()*.19,x+rand()*w*.65,y+rand()*8-5,
        w*(.08+rand()*.22),-1,rand()*2.2);
    }
  }else if(kind==='glass'){
    polygon('#192731',.95,[0,0,256,0,256,74,0,183]);
    polygon('#9aadb0',.72,[0,92,141,26,256,14,256,68,0,181]);
    polygon('#243032',.95,[0,204,53,191,55,147,86,149,89,179,156,156,155,104,197,98,198,145,256,114,256,256,0,256]);
    for(let i=0;i<29;i++){
      const x=rand()*240,y=132-x*.38+rand()*38;
      drag(i%4?'#ced4c6':'#edc178',.55,x,y,10+rand()*76,-13,1+rand()*6);
    }
    for(let i=0;i<41;i++)drag('#b6c6bf',.22,rand()*256,0,-1-rand()*3,rand()*228,1.4);
  }else{
    const wall=kind==='plaster',metal=kind==='iron'||kind==='lacquer';
    const thick=wall||metal;
    striae(wall?185:98,['#555d5d','#fff3c9','#667a80','#926c55','#fffff6'],thick?.39:.18);
    if(wall){
      // A scab of exposed brick under a failed patch.
      polygon('#786254',.78,[15,238,28,187,49,195,66,182,97,209,94,226,76,241]);
      for(let j=0;j<5;j++)for(let i=0;i<3;i++){
        rect(i===j?'#975437':'#a66a49',29+i*18+(j%2)*8,198+j*7,16,5.4,.86);
      }
      for(const x of [38,139,220])crack(x,13+rand()*163,6);
    }
    if(kind==='wood'){
      for(let i=0;i<135;i++)drag(i%2?'#693c31':'#ffedc2',.4,rand()*256,rand()*270-34,rand()*9,rand()*130+3,rand()*3);
    }
    if(thick||kind==='wood'){
      for(let i=0;i<44;i++){
        const x=rand()*256,h=rand()*(wall?158:71);
        drag(i%4?'#263c40':'#7a3d24',.33,x,-8,3,h,rand()*(wall?13:7));
      }
      for(let i=0;i<104;i++){
        const x=rand()*256,h=rand()*(wall?67:44);
        drag(i%4?'#25373a':'#854329',wall?.37:.305,x,260,5,-h,rand()*18);
      }
      for(let i=0;i<31;i++){
        const x=rand()*256,y=rand()>.42?rand()*24+220:rand()*222;
        drag('#6b3926',.72,x,y,4+rand()*15,-2,3+rand()*9);
        drag('#fff5c8',.8,x,y+4,rand()*19,-2,1.6);
      }
    }
    if(kind==='lacquer'){
      drag('#faf5d8',.96,1,55,247,-8,12);
      drag('#73604e',.56,2,85,201,-4,5);
      drag('#534d48',.6,36,207,206,-6,9);
    }
    if(kind==='cloth'||kind==='clay'){
      for(let i=0;i<72;i++)drag(i%3?'#465261':'#ffdb98',.24,rand()*256,rand()*256,21,-24,rand()*14);
    }
  }
  // Pin-sized gaps in the bristle marks.
  for(let i=0;i<940;i++)rect(i%2?'#392c25':'#ffefcc',rand()*256,rand()*256,.5+rand()*2.3,.5+rand(),.28);
  ctx.globalAlpha=1;
}

export function createPatina(T,canvas){
  const maps=new Map();
  function surface(kind){
    if(maps.has(kind))return maps.get(kind);
    const c=canvas();c.width=c.height=['asphalt','paving','plaster','yard'].includes(kind)?512:256;
    const ctx=c.getContext('2d');
    ctx.scale(c.width/256,c.height/256);
    if(kind==='contact'){
      // Dry, slightly offset contact marks. No live shadow pass or depth writes.
      const {rand,drag}=brush(ctx,1701);
      const pool=ctx.createRadialGradient(125,132,22,125,132,122);
      for(const [u,a] of [[0,.95],[.42,.84],[.75,.41],[1,0]])pool.addColorStop(u,'rgba(12,21,26,'+a+')');
      ctx.fillStyle=pool;ctx.fillRect(0,0,256,256);
      for(let i=0;i<80;i++)drag('#0c1518',.22,46+rand()*118,60+rand()*141,12+rand()*68,-rand()*11,rand()*14);
    }else study(ctx,kind);
    const tex=new T.CanvasTexture(c);
    tex.name='Stadt / '+kind;
    if(kind!=='contact')tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    maps.set(kind,tex);return tex;
  }

  // Geometry and materials can be shared independently between GLB clones.
  // Leave authored UVs and textures untouched. Only project bare primitives.
  const projected=new WeakSet();
  function project(g,glass){
    g.computeBoundingBox();
    const p=g.attributes.position,n=g.attributes.normal,b=g.boundingBox,s=b.getSize(new T.Vector3());
    const uv=new T.BufferAttribute(new Float32Array(p.count*2),2);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)-b.min.x,y=p.getY(i)-b.min.y,z=p.getZ(i)-b.min.z;
      const top=Math.abs(n.getY(i))>.65,side=!top&&Math.abs(n.getX(i))>.65;
      const u=(side?z:x)/Math.max(.15,side?s.z:s.x),v=(top?z:y)/Math.max(.15,top?s.z:s.y);
      uv.setXY(i,u*(glass?4:1),v*(glass?3:1));
    }
    g.setAttribute('uv',uv);projected.add(g);
  }
  function weather(root,building=false){
    root.traverse(o=>{
      const g=o.geometry,m=o.material;
      if(!o.isMesh||!g||!m||Array.isArray(m)||!g.attributes.normal)return;
      if(g.attributes.uv&&!projected.has(g))return;
      const name=m.name||'';
      if(/lamp-glass|screen|bottle-glass/.test(name))return;
      // The light brush grain on the paper swatch has no cracks or rust.
      // Keep the same sky in both sets of windows.
      const kind=/^(window-)?glass$/.test(name)?'glass':building==='maintained'?'paper':/wood/.test(name)?'wood':
        /towel/.test(name)?'cloth':/skin|off-white|blue-coat|muted-red/.test(name)?'clay':
        building&&/stone|concrete|brick|cream/.test(name)?'plaster':'iron';
      if(m.map&&m.map!==maps.get(kind))return;
      if(!g.attributes.uv)project(g,kind==='glass');
      if(m.map)return;
      if(kind==='glass')m.color.setHex(0xb9c2bd);
      m.map=surface(kind);m.needsUpdate=true;
    });
  }
  // Seven square swatches share the unused right and lower margins of the
  // sign sheet. No separate material group for each colour of chipped paint.
  const swatches={iron:[3,0],wood:[3,1],glass:[3,2],lacquer:[0,3],cloth:[1,3],paper:[2,3],clay:[3,3]};
  function populate(ctx){
    for(const [kind,[x,y]] of Object.entries(swatches))ctx.drawImage(surface(kind).image,x*256,y*256,256,256);
  }
  function paintUV(kind,u,v){
    const [x,y]=swatches[kind];
    // Three shifts pole UVs beyond the edge on full spheres.
    u=Math.max(0,Math.min(1,u));v=Math.max(0,Math.min(1,v));
    return [(x*256+4+248*u)/1024,1-(y*256+252-248*v)/1024];
  }
  function dispose(){for(const map of maps.values())map.dispose();maps.clear()}
  return {surface,weather,populate,paintUV,dispose};
}

// Age the edge of a sign while keeping the typesetting crisp.
export function enamelWear(ctx,x,y,seed){
  const {rand,drag}=brush(ctx,seed);
  for(let i=0;i<16;i++){
    const u=x+rand()*179,v=y+(i%2?42:5)+rand()*3;
    drag(i%3?'#372f29':'#8c4122',.7,u,v,rand()*10,0,rand()*6);
  }
  for(const u of [x+9,x+183])for(const v of [y+8,y+40]){
    ctx.globalAlpha=.85;ctx.fillStyle='#372822';ctx.fillRect(u-2,v-2,4,4);
    ctx.fillStyle='#e3c18d';ctx.fillRect(u-2,v-2,2,2);
  }
  ctx.globalAlpha=1;
}
