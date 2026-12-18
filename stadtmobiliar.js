import {createPatina,enamelWear} from './stadtpatina.js?v=20261217-fassaden';
import {outfitLevel} from './germanness.js';
import {installCharacterPaint} from './sprite-depth.js?v=20261218-character-color-v2';

// One indexed mesh per assembly. Coordinates in Three world units, +Y up,
// +Z front. Sun-bleached paint, cold reflections and enamel share one atlas.
const ink=0x191f21, milk=0xf5ebd2, red=0xb43227, gold=0xeaa829, blue=0x265077,
  steel=0xabadab, green=0x345943, wood=0x995f3e, glass=0xbfc4c1, chalk=0xfffdf5;
const sides=[-1,1], half=Math.PI/2;

export function createStreetArt(T,canvas=()=>document.createElement('canvas')){
  const atlas=canvas(),cells=new Map(),templates=new Map(),liveries=new Map();
  const patina=createPatina(T,canvas);
  atlas.width=atlas.height=1024;
  const ctx=atlas.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,1024,1024);patina.populate(ctx);
  const texture=new T.CanvasTexture(atlas);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const material=new T.MeshStandardMaterial({map:texture,vertexColors:true,roughness:.88});
  // The wardrobe shares the atlas with buildings, but has its own color pass.
  const wardrobeMaterial=installCharacterPaint(material.clone());

  function print(text,bg,fg){
    const key=[text,bg,fg].join('|');
    if(cells.has(key))return cells.get(key);
    const i=cells.size+1;
    if(i>=64)throw Error('Street print atlas full');
    const x=i%4*192,y=Math.floor(i/4)*48;
    ctx.fillStyle=bg;ctx.fillRect(x,y,192,48);
    ctx.strokeStyle=fg;ctx.lineWidth=2;ctx.strokeRect(x+5,y+5,182,38);
    ctx.font='900 30px Arial, sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';
    ctx.fillStyle=fg;ctx.fillText(text,x+96,y+25,171);
    enamelWear(ctx,x,y,i*37);
    const uv=[[3,45],[189,45],[189,3],[3,3]].map(([u,v])=>[(x+u)/1024,1-(y+v)/1024]);
    cells.set(key,uv);texture.needsUpdate=true;
    return uv;
  }

  const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,10,6),
    disc=new T.CylinderGeometry(1,1,1,16),colors=new Map();
  function assembly(name,maintained=false){
    const pos=[],rgb=[],uv=[],indices=[];
    const v=new T.Vector3(),m=new T.Matrix4(),rotation=new T.Quaternion(),up=new T.Vector3(0,1,0);
    const coat=name.startsWith('Hans-Peter')||name.startsWith('Hände')||name.startsWith('Schwarz');
    const clay=name.startsWith('Gartenzwerg')||name.startsWith('Rasenaufsicht')||name.startsWith('Imbiss');
    const skin=c=>c===glass?'glass':c===wood||c===chalk?'wood':c===milk||maintained?'paper':coat?'cloth':clay?'clay':'iron';
    function vertex(c,x,y,z,tex){
      if(!colors.has(c))colors.set(c,new T.Color(c));
      const {r,g,b}=colors.get(c);
      pos.push(x,y,z);rgb.push(r,g,b);uv.push(...tex);
    }
    function add(geo,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
      const offset=pos.length/3,attr=geo.attributes.position,t=geo.attributes.uv,kind=skin(c);
      if(rx?.isQuaternion)rotation.copy(rx);
      else rotation.setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
      m.compose(new T.Vector3(x,y,z),rotation,new T.Vector3(w,h,d));
      for(let i=0;i<attr.count;i++){
        v.fromBufferAttribute(attr,i).applyMatrix4(m);
        vertex(c,v.x,v.y,v.z,patina.paintUV(kind,t.getX(i),t.getY(i)));
      }
      for(const i of geo.index.array)indices.push(i+offset);
    }
    function quad(c,a,b,d,e,tex){
      const i=pos.length/3;
      const kind=c===glass?'glass':maintained?'paper':'lacquer';
      [a,b,d,e].forEach((p,j)=>vertex(c,...p,tex?.[j]||patina.paintUV(kind,j===1||j===2?1:0,j<2?0:1)));
      indices.push(i,i+1,i+2,i,i+2,i+3);
    }
    function plate(text,x,y,z,w,h,bg='#fff1cc',fg='#212628',ry=0,rx=0){
      const q=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,0,'YXZ'));
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>
        new T.Vector3(w*a/2,h*b/2,0).applyQuaternion(q).add(new T.Vector3(x,y,z)).toArray());
      quad(0xffffff,...corners,print(text,bg,fg));
    }
    function rod(c,r,a,b){
      const delta=new T.Vector3(...b).sub(new T.Vector3(...a));
      const length=delta.length(),q=new T.Quaternion().setFromUnitVectors(up,delta.normalize());
      add(disc,c,...a.map((n,i)=>(n+b[i])/2),r,length,r,q);
    }
    function tube(c,r,xyz,steps=16){
      const path=new T.CatmullRomCurve3(xyz.map(p=>new T.Vector3(...p)));
      add(new T.TubeGeometry(path,steps,r,7,false),c,0,0,0,1,1,1);
    }
    function finish(){
      const g=new T.BufferGeometry();
      g.setIndex(indices);
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.computeVertexNormals();
      const mesh=new T.Mesh(g,material);mesh.name=name;
      return mesh;
    }
    return {box:(...p)=>add(cube,...p),oval:(...p)=>add(sphere,...p),
      cylinder:(...p)=>add(disc,...p),add,quad,plate,rod,tube,finish};
  }
  function repeated(key,build){
    if(!templates.has(key))templates.set(key,build());
    return templates.get(key)?.clone();
  }

  // Cross sections have clipped corners. The wheel face, not a wing mirror,
  // must be the outermost point. The survey measures that edge at 50 units/m.
  function parkedCar(p,S){
    const body=p.kind||({vw:'suv',bmw:'saloon',tesla:'electric'})[p.style];
    const registration=p.plate||({vw:'B SA 365',bmw:'B DIN 1',tesla:'B ÖK 1E'})[p.style];
    const w=p.w*S,d=p.d*S,h=p.h*S;
    const paint=p.color??({vw:0x224d46,bmw:0x22334b,tesla:0xf0edde})[p.style];
    const van=body==='van',estate=body==='estate',compact=body==='compact',
      suv=body==='suv',ev=body==='electric';
    const {box,cylinder,rod,plate,quad,finish}=assembly('Klein-Korinthen / '+body+' / '+registration);
    const roof=h*(estate?.81:van?.83:compact?.84:suv?.94:.985);
    const belt=roof*(van?.55:ev?.53:.58);
    const front=(compact?.405:.477)*d,back=-(compact?.405:.475)*d;
    const nose=front-(compact?.174:van?.037:.205)*d;
    const tail=back+(estate||suv||van?.016:compact?.04:ev?.09:.18)*d;
    const rake=(van?.046:ev?.16:compact?.087:.108)*d;
    const round=compact||body==='saloon';
    function ring(width,y,rear,fore,cut){
      return [[-width+cut,y,fore],[width-cut,y,fore],[width,y,fore-cut],[width,y,rear+cut],
        [width-cut,y,rear],[-width+cut,y,rear],[-width,y,rear+cut],[-width,y,fore-cut]];
    }
    function join(a,b,c){
      for(let i=0;i<8;i++){
        const j=(i+1)%8;
        quad(Array.isArray(c)?c[i]:c,a[i],a[j],b[j],b[i]);
      }
    }
    function lid(r,c){
      quad(c,r[0],r[1],r[4],r[5]);quad(c,r[1],r[2],r[3],r[4]);quad(c,r[5],r[6],r[7],r[0]);
    }
    const cut=.092*w,skirt=ring(.442*w,.16,back+.04,front-.04,cut);
    const bumper=ring(.462*w,.27,back,front,cut),shoulder=ring(.462*w,belt-.115,back,front,cut);
    const sill=ring(.418*w,belt,back+.08,front-.08,cut);
    join(skirt,bumper,ink);join(bumper,shoulder,paint);join(shoulder,sill,paint);lid(sill,paint);
    const pane=ring(.409*w,belt+.002,tail,nose,.08);
    const crown=ring((van?.397:.346)*w,roof-.055,tail+(van?.02:ev?.13:.052)*d,nose-rake,.075);
    const top=ring((van?.377:.325)*w,roof,tail+(van?.02:ev?.13:.052)*d+.03,nose-rake-.025,.065);
    join(pane,crown,[glass,paint,glass,paint,van?paint:glass,paint,glass,paint]);
    join(crown,top,paint);lid(top,ev?glass:paint);
    const radius=Math.min(.175*w,belt*.42),axle=d*(compact?.248:.30);
    for(const s of sides){
      const x=s*w;
      for(const z of [-axle,axle]){
        cylinder(ink,x*.447,radius,z,radius,.106*w,radius,0,0,half);
        cylinder(steel,x*.496,radius,z,radius*.7,.008*w,radius*.7,0,0,half);
        cylinder(ink,x*.498,radius,z,radius*.4,.004*w,radius*.4,0,0,half);
        cylinder(gold,x*.499,radius,z,radius*.18,.002*w,radius*.18,0,0,half);
        for(let i=0;i<6;i++){
          const a=i*Math.PI/3;
          box(milk,x*.498,radius+Math.cos(a)*radius*.46,z+Math.sin(a)*radius*.46,.004*w,radius*.36,.04,a);
        }
      }
      const postZ=nose-rake-.38;
      for(const z of estate||suv?[postZ,tail+.52]:[postZ]){
        rod(ink,.047,[x*.411,belt,z],[x*(van?.396:.346),roof-.025,z]);
      }
      for(const dz of [-1,1]){
        for(let i=0;i<8;i++){
          const a=Math.PI*(i+.5)/8;
          box(ink,x*.465,radius+Math.sin(a)*(radius+.037),dz*axle+Math.cos(a)*(radius+.037),.026,.144,.038,-a);
        }
      }
      // One second-hand door, a rub strip and the blistering seam beneath it.
      // Keep every repair inboard of the actual measured tyre edge.
      const a=postZ+.014,b=Math.min(axle-.16,nose-.114);
      if(!ev&&!suv&&s===1){
        const patch=van?0x997137:compact?0x746e60:0x566064;
        quad(patch,[x*.463,.36,b],[x*.463,.36,a],[x*.463,belt-.12,a],[x*.463,belt-.12,b]);
        box(ink,x*.464,(belt+.24)/2,b,.011,belt-.48,.012);
      }
      box(ink,x*.463,.335,0,.014,.078,axle*1.41);
      box(ink,x*.465,belt-.234,0,.018,.042,axle*1.53);
      if(!ev)for(let i=0;i<6;i++){
        const z=(-.62+.219*i)*axle,y=.36+.013*(i%3);
        box(i%2?0x904123:0x633427,x*.468,y,z,.012,.048+.007*i,.112+.031*(i%3),i%2?.13:-.09);
      }
      box(steel,x*.467,belt-.16,postZ+.12,.026,.037,.18);
      box(ink,x*.464,(belt+.194)/2,postZ,.012,belt-.482,.015);
      box(steel,x*.464,belt-.125,0,.014,.025,front-back-1.11);
      if(!compact)box(steel,x*.467,belt-.16,postZ-.43,.026,.037,.18);
      box(paint,x*.446,belt+.066,nose-.135,w*.10,.105,.15);
      if(round){
        box(ink,x*.283,belt-.19,front+.012,.438,.218,.048);
        for(const [offset,r] of [[.33,.102],[.22,.082]]){
          cylinder(steel,x*offset,belt-.19,front+.035,r,.034,r,half);
          cylinder(offset===.22&&compact?gold:milk,x*offset,belt-.19,front+.054,r*.79,.01,r*.79,half);
        }
      }else{
        box(ink,x*.29,belt-.19,front+.007,.373,ev?.073:.179,.028);
        box(milk,x*.288,belt-.19,front+.022,.32,ev?.056:.129,.024);
      }
      box(gold,x*.394,belt-.19,front-.026,.055,.11,.08);
      box(red,x*.29,belt-.18,back-.006,.31,estate?.22:.11,.035);
      box(ink,0,.305,s>0?front:back,w*.74,.08,.048);
      const z=s>0?front:back;
      box(ink,0,.409,z+s*.029,.66,.16,.03);
      plate(registration,0,.41,z+s*.046,.62,.135,'#fffdf1','#14191e',s>0?0:Math.PI);
      box(blue,-s*.304,.41,z+s*.048,.048,.132,.007);
    }
    if(!ev){
      box(ink,0,belt-.19,front+.009,w*.35,round?.218:.167,.035);
      for(const y of [-.04,0,.04])box(steel,0,belt-.19+y,front+.03,w*.34,.012,.01);
    }
    // Parkscheibe and the actual laminated warning lie on the raked windscreen.
    const slope=Math.atan2(rake,roof-.055-belt);
    // The sweep stops short of the immaculate laminated note.
    for(const s of sides)rod(ink,.011,[s*.29-.072,belt+.016,nose+.007],[s*.29+.166,belt+.049,nose-.049*Math.tan(slope)+.017]);
    box(blue,-.29,belt+.108,nose-.10*Math.tan(slope)+.015,.205,.211,.018,-slope);
    cylinder(milk,-.29,belt+.121,nose-.10*Math.tan(slope)+.031,.066,.015,.066,half-slope);
    if(!p.plate)plate(ev?'VORFAHRT':'FINGER WEG',.24,belt+.13,nose-.13*Math.tan(slope)+.029,.44,.17,'#fff6bb','#9c1917',0,-slope);
    const mid=(top[0][2]+top[5][2])/2;
    if(estate||suv){
      for(const x of sides)box(ink,x*.49,roof+.03,mid,.05,.06,top[0][2]-top[5][2]);
      if(estate){
        for(const z of [-.42,.42])box(steel,0,roof+.06,mid+z,1.18,.047,.07);
        // A battered hard case and rolled beach mat jammed into the roof cage.
        box(0xab6431,0,roof+.165,mid,.89,.169,1.24);
        box(0x56372e,0,roof+.147,mid,.908,.023,1.252);
        for(const x of sides){
          box(steel,x*.607,roof+.122,mid,.026,.041,1.53);
          for(const z of sides)box(0x54382d,x*.424,roof+.167,mid+.592*z,.064,.175,.064);
        }
        cylinder(0x48776d,-.532,roof+.167,mid,.096,1.34,.096,half);
        for(const z of [-.61,-.48,.48,.61])cylinder(milk,-.532,roof+.167,mid+z,.098,.061,.098,half);
        for(const z of sides)box(ink,.481,roof+.17,mid+z*.098,.065,.037,.035);
        box(ink,.503,roof+.17,mid,.026,.039,.217);
        for(const z of [-.42,.42])box(ink,0,roof+.17,mid+z,.91,.18,.07);
        plate('RÜGEN',0,roof+.263,mid,.69,.27,'#f8eaca','#235277',0,-half);
      }
    }else if(compact){
      box(milk,0,roof+.085,mid,.95,.17,.28);
      for(const s of sides)plate('FAHRSCHULE',0,roof+.086,mid+s*.143,.94,.17,'#fff5dc','#be2028',s>0?0:Math.PI);
    }else if(van){
      // A roof-mounted out-tray actually feeds a sheet through the van.
      box(ink,0,roof+.065,mid,1.03,.13,.61);
      box(milk,0,roof+.11,mid,1,.095,.56);
      box(ink,0,roof+.16,mid+.06,.74,.018,.052);
      for(let i=0;i<4;i++)box(milk,0,roof+.046+i*.016,mid-.566,.658,.014,.897,0,(i-1)*.056);
      box(milk,0,roof+.20,mid-.20,.63,.018,.52,.16);
      box(milk,0,roof+.18,mid-.689,.63,.018,.519,-.257);
      box(red,.069,roof+.197,mid-.73,.346,.019,.121,-.257,.13);
      for(let i=0;i<4;i++)box(ink,0,roof+.244-i*.012,mid-.36+i*.076,.46,.01,.02,.16);
      for(const s of sides){
        // Blunt cab, ribbed rear vents, a sliding cargo door and a very long fax.
        box(paint,s*w*.399,roof*.753,mid-.38,.061,roof*.412,2.34);
        for(let i=0;i<5;i++)box(ink,s*w*.432,roof*.731+i*.043,mid-1.42,.022,.021,.181);
        box(steel,s*w*.465,belt-.303,mid-.33,.033,.036,2.53);
        box(ink,s*w*.464,belt*.666,mid-1.28,.018,belt*.55,.022);
        box(ink,s*.486,roof+.117,mid-.056,.156,.154,.53);
        for(let i=0;i<5;i++)box(i===3?red:steel,s*.485,roof+.196,mid-.24+i*.091,.096,.027,.046);
        plate('EILFAX',s*(w*.399+.034),roof*.755,mid-.38,1.78,.44,'#ffd12c','#1d252d',s*half);
      }
    }
    const mesh=finish();mesh.userData={body,plate:registration};
    return mesh;
  }

  // Both civilian GLBs have untextured, centred BodyPaint primitives. Project
  // once per shared primitive so the enamel follows the curved bonnet and roof.
  function enamel(mesh,paint,car){
    const g=mesh.geometry;
    if(!g.attributes.uv){
      g.computeBoundingBox();
      const p=g.attributes.position,b=g.boundingBox,size=b.getSize(new T.Vector3());
      const uv=new T.BufferAttribute(new Float32Array(p.count*2),2);
      for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)-b.min.x)/size.x,1-(p.getZ(i)-b.min.z)/size.z);
      g.setAttribute('uv',uv);
    }
    const key=car.kind+car.color;
    if(!liveries.has(key)){
      const c=canvas();c.width=128;c.height=256;
      const x=c.getContext('2d'),berlin=car.kind==='beetle';
      x.fillStyle=car.color;x.fillRect(0,0,128,256);
      x.fillStyle='#ffedcd';x.fillRect(23,0,19,256);
      ['#191c1e','#cc2326','#ffbe18'].forEach((col,i)=>{x.fillStyle=col;x.fillRect(25+5*i,0,5,256)});
      const y=berlin?118:207;
      for(const [r,color] of [[26,'#242221'],[24,'#fff2ce'],[21,'#be2629'],[19,'#fff2ce']]){
        x.fillStyle=color;x.beginPath();x.arc(71,y,r,0,2*Math.PI);x.fill();
      }
      x.textAlign='center';x.textBaseline='middle';x.fillStyle='#201e1c';
      x.font=berlin?'900 35px Georgia':'900 18px Arial';
      x.fillText(berlin?'§':'601',71,y+1);
      x.globalCompositeOperation='multiply';
      x.drawImage(patina.surface('lacquer').image,0,0,128,256);
      x.globalCompositeOperation='source-over';
      const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;liveries.set(key,map);
    }
    paint.map=liveries.get(key);paint.color.setHex(0xffffff);
  }

  function snack(item){
    const type=item.wurstType||item.type;
    return repeated('Imbiss / '+type,()=>{
      const {box,oval,cylinder,tube,rod,add,finish}=assembly('Imbiss / '+type);
      const sauce=0xc63216,dough=0xd78837;
      if(type==='brezel'){
        const points=[[-.225,.17,.025],[-.08,.29,.04],[.17,.48,0],[.30,.42,0],[.30,.23,0],
          [.16,.116,0],[0,.09,0],[-.16,.116,0],[-.30,.23,0],[-.30,.42,0],[-.17,.48,0],
          [0,.33,.11],[.225,.17,.025]];
        tube(0xb76222,.055,points,34);
        oval(dough,0,.099,0,.18,.078,.073);
        for(let i=0;i<points.length;i++){
          const [x,y,z]=points[i];
          box(milk,x,y+.018,z+.053,.024,.021,.022,0,0,i);
        }
      }else if(type==='bratwurst'){
        for(const z of sides)oval(dough,0,.18,z*.095,.29,.127,.071);
        tube(0x9b4925,.075,[[-.36,.3,0],[0,.24,0],[.36,.30,0]]);
        tube(gold,.021,Array.from({length:10},(_,i)=>[(i-4.5)*.064,.314+Math.pow(i-4.5,2)*.002,(i%2-.5)*.072]));
      }else{
        const curry=type==='currywurst'||type==='currywurstBadge',white=type==='weisswurst';
        const n=curry?4:item.pieces||1,col=item.color||0xac6233;
        box(milk,0,.076,0,.72,.035,.43);
        for(const s of sides){
          box(milk,0,.117,s*.217,.74,.105,.022,s*.32);
          box(milk,s*.36,.117,0,.025,.104,.43,0,0,-s*.32);
        }
        if(curry){
          for(let i=0;i<4;i++){
            const x=(i-1.5)*.158;
            cylinder(col,x,.202,0,.10,.135,.10,0,0,half);
            oval(sauce,x,.28,0,.104,.047,.106);
            box(gold,x,.329,.017,.041,.013,.047,0,i);
          }
          for(const d of [-.018,.018])rod(wood,.013,[.23+d,.26,0],[.28+d,.425,0]);
          rod(wood,.023,[.28,.417,0],[.35,.637,0]);
        }else if(type==='teewurst'||type==='mettwurst'){
          for(const s of sides){
            box(0x774224,s*.155,.16,0,.269,.087,.33);
            box(col,s*.155,.216,0,.258,.044,.318);
            for(let i=0;i<4;i++)box(green,s*.15+(i-1.5)*.045,.244,Math.sin(i)*.07,.016,.015,.048,0,i);
          }
          if(type==='teewurst')cylinder(milk,0,.282,0,.089,.056,.089);
        }else{
          const r=n===3?.055:type==='frankfurter'?.052:.082;
          for(let i=0;i<n;i++){
            const z=(i-(n-1)/2)*.14,l=type==='knackwurst'?.195:n===3?.22:.29;
            tube(col,r,[[-l,.206,z],[0,.20,z-.042],[l,.206,z]]);
            for(const s of sides)oval(col,s*l,.206,z,r*.65,r,r);
            if(type==='nuernberger'||type==='thueringer'){
              for(let j=-1;j<2;j++)box(0x71381b,j*.107,.202+r,z-.035,.027,.014,r*1.35,0,.42);
            }
          }
          oval(white?0x9e5e27:gold,.266,.186,.139,.064,.043,.049);
        }
      }
      if(item.wurstType){
        const ring=new T.TorusGeometry(.144,.024,6,20);
        for(const [i,c] of [gold,red,ink].entries())add(ring,c,0,.58+i*.044,0,1,1,1,half);
      }
      return finish();
    });
  }

  // A glazed clay watchman with a folded stocking cap and a brass spade.
  // Local origin is at the soles. Keep the brows visible above the nose.
  function watchman(parts,x,z,coat){
    const {box,oval,cylinder,rod,add}=parts,skin=0xffbb89,white=0xfff8e6;
    for(const s of sides){
      oval(ink,x+s*.1,.081,z+.024,.106,.081,.132);
      oval(coat,x+s*.182,.341,z,.065,.114,.069,0,0,s*.39);
      oval(skin,x+s*.213,.294,z+.032,.051,.056,.055);
      oval(skin,x+s*.155,.619,z,.04,.055,.048);
    }
    oval(coat,x,.28,z,.193,.198,.142);
    cylinder(ink,x,.216,z,.174,.059,.139);
    box(gold,x,.216,z+.144,.082,.062,.025);
    oval(skin,x,.609,z,.164,.155,.132);
    oval(white,x,.487,z+.069,.165,.141,.097);
    for(let i=-1;i<=1;i++)oval(white,x+.073*i,.419+Math.abs(i)*.041,z+.112,.063,.118,.053,0,0,i*.22);
    for(const s of sides){
      oval(ink,x+s*.062,.641,z+.118,.016,.026,.015);
      oval(white,x+s*.07,.669,z+.123,.065,.019,.027,0,0,s*.36);
      box(0x75462f,x+s*.065,.655,z+.139,.089,.009,.009,0,0,s*.32);
      oval(white,x+s*.057,.536,z+.146,.076,.031,.034,0,0,s*-.34);
    }
    box(ink,x,.492,z+.159,.091,.012,.016,0,0,.115);
    oval(0xfa8058,x,.59,z+.144,.064,.057,.058);
    oval(red,x,.743,z,.197,.062,.159);
    add(new T.CylinderGeometry(.065,.181,.254,10),red,x+.038,.856,z,.99,1,.8,0,0,-.31);
    add(new T.ConeGeometry(.076,.19,9),red,x+.15,.989,z,.94,1,.87,0,0,-1.23);
    oval(red,x+.226,1.004,z,.039,.037,.039);
    rod(wood,.017,[x-.221,.103,z+.065],[x-.221,.525,z+.065]);
    box(steel,x-.221,.11,z+.066,.136,.154,.027);
    box(gold,x-.221,.524,z+.066,.107,.041,.039);
  }
  function gnome(kept){
    return repeated(kept?'Hauszwerg':'Bruchzwerg',()=>{
      const parts=assembly(kept?'Gartenzwerg / Aufsicht':'Gartenzwerg / Feierabend');
      watchman(parts,0,0,kept?green:0x7d4838);
      const model=parts.finish(),g=model.geometry;
      if(!kept)g.rotateZ(-half);
      g.computeBoundingBox();
      const bounds=g.boundingBox,size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
      g.translate(-center.x,-bounds.min.y,-center.z);
      g.scale(1/size.x,1/size.y,1/size.z);
      return model;
    });
  }
  function lawn(blueCoat){
    return repeated(blueCoat?'Wachtmeister':'Vereinswart',()=>{
      const parts=assembly('Rasenaufsicht / Rasen betreten verboten');
      const {box,add,plate,oval,finish}=parts,white=chalk;
      box(0x664332,0,.03,0,1.64,.06,.48);
      for(const y of [.122,.364])box(0xd4dedb,0,y,-.188,1.64,.073,.065);
      const point=new T.ConeGeometry(1,1,4);
      for(let i=-4;i<=4;i++){
        const x=i*.186,h=i===1?.348:.43+.006*i*i,lean=i===1?-.115:Math.sin(i*3.67)*.044;
        box(white,x,h/2+.011,-.133,.128,h-.022,.052,0,0,lean);
        if(i!==1)add(point,white,x-lean*h/2,h+.048,-.133,.091,.096,.037,0,Math.PI/4,lean);
        box(0x603829,x,.135,-.105,.02,.021,.011);
      }
      // The order still applies even though the first repair has failed.
      box(wood,.169,.278,-.088,.379,.076,.026,0,0,-.165);
      for(const s of sides)box(steel,.169+s*.145,.278-s*.024,-.071,.024,.021,.012);
      watchman(parts,-.508,.035,blueCoat?blue:green);
      box(wood,.262,.44,-.055,.084,.88,.072);
      box(red,.262,.862,-.049,1.07,.551,.072);
      for(const s of sides){
        const angle=s<0?Math.PI:0;
        plate('RASEN BETRETEN',.262,.99,-.049+s*.04,1.019,.238,'#f7f0cc','#a92017',angle);
        plate('VERBOTEN',.262,.737,-.049+s*.04,1.019,.238,'#f7f0cc','#a92017',angle);
      }
      for(const x of [.378,.654]){
        const h=x>.5?.14:.208;
        box(milk,x,h/2,.076,.064,h,.065);
        oval(red,x,h,.076,.119,.081,.115);
        for(let i=-1;i<2;i++)oval(white,x+i*.062,h+.052,.139-i*i*.021,.017,.021,.022);
      }
      return finish();
    });
  }

  function streetProp(p){
    const type=p.id?.startsWith('kk-')?p.id:p.asset;
    return repeated('Straße / '+(p.id||type),()=>{
      const {box,rod,oval,cylinder,add,plate,finish}=assembly('Straße / '+type);
      const barrier=(y)=>{
        box(milk,0,y,0,1.3,.157,.077);
        for(let i=-2;i<=2;i++)box(red,i*.25,y,0,.129,.16,.08);
      };
      if(type==='fahrrad'){
        for(const x of [-.465,.465]){
          add(new T.TorusGeometry(.302,.034,6,24),ink,x,.336,0,1,1,1);
          add(new T.TorusGeometry(.27,.012,5,24),steel,x,.336,0,1,1,1);
          for(let i=0;i<5;i++){
            const a=i*Math.PI/5;
            box(steel,x,.336,0,.012,.535,.012,0,0,a);
          }
          cylinder(steel,x,.336,0,.047,.106,.047,half);
          box(gold,x+.128,.445,0,.071,.032,.03,0,0,-.7);
        }
        const pedal=[-.054,.296,0],seat=[-.182,.775,0],bars=[.341,.805,0],rear=[-.465,.336,0];
        for(const [a,b] of [[rear,seat],[rear,pedal],[pedal,seat],[seat,bars],[pedal,bars],[bars,[.465,.336,0]]])rod(gold,.027,a,b);
        rod(ink,.026,seat,[-.212,.853,0]);oval(ink,-.22,.868,0,.126,.04,.055);
        cylinder(ink,-.054,.296,.045,.093,.027,.093,half);
        rod(steel,.017,[-.054,.296,.068],[.028,.24,.068]);box(ink,.04,.232,.08,.066,.029,.083);
        rod(steel,.024,bars,[.305,.934,0]);box(ink,.305,.933,0,.05,.05,.412);
        cylinder(milk,.414,.79,0,.054,.084,.054,half);
        box(ink,-.515,.693,0,.44,.03,.245);
        box(gold,-.541,.826,0,.418,.247,.25);
        box(ink,-.541,.956,0,.426,.018,.261);
        // A loose chain, tied parcel and undelivered letters.
        rod(ink,.008,[-.464,.302,.062],[-.059,.213,.062]);
        rod(ink,.008,[-.464,.365,.062],[-.062,.381,.062]);
        for(let i=0;i<4;i++)box(milk,-.526,.976+i*.016,0,.367,.014,.245,0,.09*i-.136);
        box(0xb38959,-.583,1.121,0,.278,.176,.224,0,.104);
        for(const x of [-.674,-.499])box(ink,x,1.09,0,.019,.247,.305);
        box(red,-.755,.716,0,.04,.073,.193);
        for(const s of sides)plate('EILPOST',-.541,.829,s*.127,.407,.128,'#ffcb13','#26201a',s>0?0:Math.PI);
      }else if(type==='ordner'){
        box(ink,0,.059,0,.617,.118,.414);
        for(const [i,c] of [gold,red,ink].entries()){
          const y=.18+.163*i;
          box(milk,0,y,0,.47,.12,.333);
          for(let j=0;j<5;j++)box(j===i?0xb7c5b9:milk,(j%2-.5)*.069,y-.044+j*.021,-.015,.605,.012,.306,0,(j-2)*.064);
          for(const s of sides)box(c,0,y+.069*s,0,.568,.021,.373);
          box(c,0,y,.181,.566,.15,.035);
          plate(['ANLAGE','ANTRAG','ABLEHNUNG'][i],-.047,y,.201,.397,.115);
          cylinder(steel,.209,y,.203,.044,.014,.044,half);
          cylinder(ink,.209,y,.213,.03,.01,.03,half);
        }
        box(wood,0,.627,0,.33,.06,.182);
        cylinder(ink,0,.72,0,.055,.16,.055);oval(red,0,.819,0,.13,.075,.09);
      }else if(type==='wartemarke'){
        cylinder(ink,0,.05,0,.32,.1,.32);cylinder(steel,0,.368,0,.075,.68,.075);
        // A wall-mounted Bakelite ticket snail on an obsolete steel pedestal.
        box(ink,0,1.04,-.103,.412,.53,.161);
        cylinder(ink,0,.973,.024,.326,.168,.326,half);
        cylinder(red,0,.973,.123,.305,.126,.305,half);
        cylinder(0x7d2521,0,.982,.192,.192,.027,.192,half);
        cylinder(gold,0,.982,.212,.079,.029,.079,half);
        box(red,0,.792,.149,.521,.148,.207);
        box(ink,0,.779,.258,.425,.046,.023);
        box(ink,0,1.156,.201,.514,.139,.028);
        plate('BITTE ZIEHEN',0,1.156,.218,.513,.129);
        for(let i=0;i<6;i++){
          const a=i%2?.485:-.485,y=.723-.112*i;
          box(milk,0,y,.307,.234,.128,.012,a);
          if(i)for(const x of [-.066,-.02,.026,.072])box(ink,x,y+.012,.322,.032,.006,.009,a);
        }
        plate('A 404',0,.721,.319,.228,.103,'#fff9ee','#991818',0,-.485);
        for(let i=0;i<3;i++)box(milk,.036*i,.107+i*.007,.245,.242,.009,.245,0,.45*i);
        box(ink,0,1.467,0,.866,.312,.219);
        plate('A 003',0,1.466,.115,.831,.265,'#1c2526','#ffad25');
        box(steel,0,1.292,0,.122,.062,.105);
      }else if(type==='db'){
        for(const s of sides)box(steel,s*.46,.706,0,.058,1.412,.065);
        box(0x172b52,0,1.384,0,1.323,.645,.136);
        plate('RE 1   + 90',0,1.52,.071,1.254,.271,'#11284b','#ffca55');
        plate('WIE GEPLANT',0,1.247,.071,1.254,.208,'#11284b','#fffff6');
        box(ink,0,1.506,.076,1.262,.009,.008);
        // The minute hand has slipped to the bottom of the case.
        const cy=.797;
        cylinder(ink,0,cy,0,.286,.122,.286,half);
        cylinder(milk,0,cy,.062,.254,.024,.254,half);
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6;
          box(ink,.21*Math.sin(a),cy+.21*Math.cos(a),.077,.018,i%3?.041:.08,.012,0,0,-a);
        }
        box(ink,-.063,cy+.027,.094,.164,.031,.011,0,0,-.41);
        box(ink,.017,cy-.156,.088,.178,.018,.009,0,0,-.23);
        box(red,0,cy+.084,.107,.016,.221,.013);
        cylinder(red,0,cy,.113,.029,.025,.029,half);
        for(const s of sides){
          box(ink,s*.46,.043,0,.181,.086,.311);
          for(let i=0;i<3;i++)box(i%2?red:milk,s*.46,.27+i*.061,0,.063,.062,.071);
        }
      }else if(type==='baustelle'||type==='kk-street-sign'){
        for(const s of sides){
          box(ink,s*.466,.061,0,.2,.122,.438);
          box(steel,s*.466,.614,0,.073,1.126,.065);
          cylinder(ink,s*.466,1.18,0,.091,.068,.091);
          oval(gold,s*.466,1.301,0,.103,.119,.10);
        }
        barrier(.32);barrier(.996);
        box(gold,0,.657,0,1.224,.412,.064);
        plate(type==='kk-street-sign'?'KLEIN-KORINTHEN':p.id==='baustelle-ost'?'BIS AUF WEITERES':'FERTIG 20__',0,.657,.034,1.21,.38,'#ffca24','#181d1c');
      }else if(type.startsWith('kk-station-')){
        const id=type.slice(11);
        box(ink,0,.063,0,.853,.126,.571);
        box(green,0,.465,0,.656,.726,.463);
        box(wood,0,.851,0,.901,.087,.63);
        plate(id==='A0'?'ANNAHME':id==='E31'?'EICHAMT':'PRÜFSTELLE',0,.506,.235,.622,.207);
        for(const s of sides)box(ink,s*.348,1.282,-.254,.054,.82,.055);
        box(blue,0,1.604,-.243,.979,.333,.077);
        plate(id,0,1.604,-.2,.961,.32,'#214982','#fff8e9');
        if(id==='E31'){
          box(gold,0,1.108,0,.833,.155,.069);
          for(let i=-4;i<=4;i++)box(ink,i*.088,1.144,.036,.014,i%2?.054:.083,.009);
          box(ink,0,.986,0,.07,.193,.044);
        }else{
          for(let i=0;i<4;i++)box(i%2?milk:steel,-.128,.924+i*.045,.016,.435,.047,.363);
          cylinder(ink,.265,1.015,0,.048,.224,.048);oval(red,.265,1.144,0,.102,.069,.081);
        }
      }else if(type==='bin'){
        for(const s of sides)cylinder(ink,s*.282,.101,-.173,.101,.074,.101,0,0,half);
        box(ink,0,.155,0,.55,.135,.44);
        box(gold,0,.836,0,.657,.078,.558);
        box(ink,0,.906,-.166,.35,.077,.077);
        for(let i=0;i<3;i++)box(i===1?0x99acaa:milk,.19-i*.043,.804+i*.009,.197,.193,.011,.274,0,.38*i-.4);
        for(const s of sides)box(steel,s*.292,.762,0,.026,.048,.464);
        for(const s of sides)box(ink,s*.213,.47,.258,.029,.504,.031);
        plate('RESTZWEIFEL',0,.563,.27,.386,.168);
      }else if(type==='hedge'){
        box(wood,0,.076,0,1.265,.152,.432);
        for(let i=-3;i<=3;i++)oval(i%2?green:0x507039,i*.16,.427,0,.19,.348,.236);
        box(gold,0,.725,.248,1.281,.073,.035);
        for(let i=-6;i<=6;i++)box(ink,i*.095,.731,.269,.012,i%2?.025:.051,.012);
      }else if(type==='chairs'){
        for(const x of [-.29,.29]){
          for(const s of sides){
            for(const z of [-.18,.18])box(steel,x+s*.185,.256,z,.032,.512,.032);
            box(steel,x+s*.185,.695,-.174,.032,.542,.032);
          }
          box(wood,x,.52,0,.465,.05,.428);
          for(let i=0;i<3;i++)box(wood,x,.731+i*.099,-.164,.454,.076,.05,0,0,x>0&&i===2?.114:0);
          box(steel,x,.277,.181,.384,.023,.024,0,0,x>0?.086:0);
          plate(x<0?'SITZ 1':'SITZ 1a',x,.816,-.134,.364,.103);
        }
      }else{
        const lawn=type==='rasen',guard=type==='polizeigarten';
        cylinder(steel,0,.605,0,.048,1.21,.048);
        cylinder(ink,0,.066,0,.158,.132,.158);
        box(ink,0,1.3,0,1.292,.666,.072);
        const bg=lawn?'#f7f0cc':guard?'#1f4480':'#286146',fg=lawn?'#a92017':'#fffdf2';
        plate(lawn?'RASEN BETRETEN':guard?'SOKO':'BITTE TRENNEN',0,1.443,.04,1.249,.29,bg,fg);
        plate(lawn?'VERBOTEN':guard?'RASEN':'AUCH PRIVAT',0,1.15,.04,1.249,.278,bg,fg);
        for(const [i,c] of [ink,red,gold].entries())box(c,0,.956-i*.046,0,.487,.046,.09);
      }
      return finish();
    });
  }

  // Mesh.finish in build-city-assets.py subtracts each source bounding-box
  // centre in the ground plane. Map authoring coordinates into that GLB frame.
  // German-props keeps the scene origin instead.
  const offsets={
    'municipal-office':[-.075,0,-.2875],'berlin-block':[-.0425,0,-.03],
    'brick-utility':[-.0675,0,-.26],'neighborhood-shop':[0,0,-.0975],
    'pfand-machine':[0,0,-.1125],'coffee-machine':[0,0,-.15],'fax-kiosk':[0,0,-.04],
    'streetlamp':[0,0,-.39],'garden-shed':[0,0,-.06],'bench':[0,.0028,.02386]
  };
  function mount(model,type,details){
    if(offsets[type])details.position.set(...offsets[type]);
    model.add(details);
  }

  // Attach at the original Blender coordinates, after fitting. These mounts
  // belong to the default GLBs only. Preview kits have their own dimensions.
  function dress(model,file){
    patina.weather(model);
    const type=file.split('/').pop().split('.')[0];
    const colors={
      'coffee-machine':{'painted-metal':0x903322,'off-white':0xebc787},
      'pfand-machine':{'painted-metal':0x176449,'muted-green':0x9fe956},
      'fax-kiosk':{'painted-metal':gold,'muted-green':0x245575},
      'litter-bin':{'painted-metal':0xf06919,'galvanized-steel':0xeb711e},
      'bollard':{'painted-metal':red},'bench':{'painted-metal':0x184b39,'wood-light':0xc8914e},
      'pfand-bottle':{'muted-green':red,'galvanized-steel':gold},
      'garden-shed':{wood:0x42654f,'wood-light':0xf3daa1,slate:0x823f35},
      'garden-gnome':{'muted-red':red,'blue-coat':0x204877}
    }[type];
    // Loaded city prop instances deliberately share their source palette.
    if(colors)model.traverse(o=>{
      const c=colors[o.material?.name];
      if(c!==undefined)o.material.color.setHex(c);
    });
    const details=repeated('Beschriftung / '+type,()=>{
      const {box,cylinder,oval,plate,add,finish}=assembly('Beschriftung / '+type);
      switch(type){
        case 'pfand-machine':
          plate('BON ODER NIE',0,1.951,.464,.966,.245);
          box(milk,.287,.96,.611,.169,.303,.017,-.25);
          for(let i=0;i<5;i++)box(ink,.281,1.025-i*.043,.607+i*.011,.123,.009,.012);
          break;
        case 'coffee-machine':
          plate('NUR BAR',0,1.966,.465,.963,.205,'#ffe185','#612416');
          plate('0,50 €',-.08,1.598,.523,.414,.17,'#112929','#bbffb3');break;
        case 'fax-kiosk':
          // Two repair forms taped over the previous repair.
          for(const s of sides){
            box(milk,s*.544,1.588,.464,.206,.341,.021,0,0,.063*s);
            for(let i=0;i<4;i++)box(i===0?red:ink,s*.544,1.684-.052*i,.478,.133,.012,.007,0,0,.063*s);
          }
          box(gold,0,2.296,.483,1.4,.344,.108);
          plate('DIGITALAMT',0,2.298,.54,1.36,.317,'#ffcb13','#171817');
          box(milk,0,.919,.52,.52,.558,.025,-.104);
          for(let i=0;i<6;i++)box(ink,0,1.081-i*.057,.52+i*.006,.35,.017,.014);
          box(red,.105,.812,.551,.176,.09,.015,0,0,.22);
          for(let i=0;i<4;i++){
            const angle=i%2?.28:-.28;
            box(milk,0,.572-.157*i,.568,.516,.166,.021,angle);
            for(const x of sides)box(ink,x*.228,.572-.157*i,.584,.016,.018,.007,angle);
          }
          break;
        case 'bicycle-rack':
          // A perfectly locked wheel. The rest of the bicycle is gone.
          add(new T.TorusGeometry(.288,.032,6,24),ink,-.456,.32,0,1,1,1);
          add(new T.TorusGeometry(.257,.014,5,24),steel,-.456,.32,0,1,1,1);
          for(let i=0;i<6;i++)box(steel,-.456,.32,0,.016,.528,.013,0,0,i*Math.PI/6);
          box(gold,-.086,.468,0,.277,.047,.176);break;
        case 'bench':
          // A pale towel staked out to the millimetre, one seat only.
          box(milk,-.485,.554,.044,.644,.036,.492);
          box(milk,-.485,.392,.288,.644,.333,.032);
          [ink,red,gold].forEach((c,i)=>box(c,-.485,.363-i*.045,.307,.641,.045,.011));
          plate('BELEGT',-.485,.575,.034,.584,.222,'#fff2cb','#32241d',0,-half);break;
        case 'litter-bin':
          box(ink,0,.881,0,.311,.09,.171);
          box(ink,0,.786,0,.053,.197,.09);
          plate('REST',0,.881,.089,.298,.087);break;
        case 'bollard':
          for(const y of [.27,.455])cylinder(milk,0,y,0,.074,.088,.074);break;
        case 'streetlamp':
          for(const [i,c] of [milk,red,milk].entries())cylinder(c,0,1.71-i*.112,0,.074,.113,.074);
          break;
        case 'garden-shed':
          plate('RUHEZEIT',-.48,1.282,1.372,.753,.229);
          box(wood,-.476,.774,1.37,.891,.128,.045,0,0,.485);
          for(const s of sides)box(steel,-.476+s*.315,.774+s*.169,1.401,.037,.036,.018);
          // A replacement row of tiles, flaking gutter and plastic rain barrel.
          for(let i=0;i<4;i++)box(i%2?0x622d29:0x9f4b39,-1.34+.296*i,2.382,1.013,.292,.044,.616,.455);
          box(0x705543,0,2.156,1.406,3.226,.074,.071,0,0,.021);
          box(steel,1.305,1.27,1.377,.075,1.81,.067);
          cylinder(green,1.311,.358,1.386,.135,.617,.135);
          for(const y of [.137,.494,.673])cylinder(ink,1.311,y,1.386,.141,.034,.141);
          box(wood,.718,.884,1.432,1,.195,.187);
          for(let i=0;i<5;i++){
            const x=.32+i*.195;
            box(green,x,1.047,1.439,.035,.272,.042);
            oval(i%2?milk:red,x,1.19+i%2*.049,1.418,.101,.116,.108);
          }break;
        case 'garden-gnome-placard':
          plate('RUHE!',.38,.70,.153,.466,.226,'#fff2cf','#c41618');break;
        case 'beer-crate':
          plate('LEERGUT',0,.225,.273,.609,.169);
          for(const x of [-.23,0,.23])for(const z of [-.12,.12]){
            cylinder(milk,x,.43,z,.057,.073,.057);cylinder(gold,x,.56,z,.062,.041,.062);
          }break;
        case 'recycling-containers':
          for(const [i,text] of ['PAPIER','GLAS','GELB'].entries())plate(text,(i-1)*.63,.582,.326,.376,.161);
          break;
        case 'allotment-wheelbarrow':
          for(let i=0;i<4;i++)oval(0x578535,(i%2-.5)*.294,.763,(Math.floor(i/2)-.5)*.2,.149,.129,.114);
          plate('BIO',0,.587,.297,.362,.158);break;
        case 'allotment-picnic-table':
          box(milk,0,.847,0,.842,.03,.673);
          for(const s of sides){
            box(red,.221*s,.866,0,.085,.011,.671);
            cylinder(gold,.479*s,.962,0,.096,.264,.096);
            cylinder(milk,.479*s,1.101,0,.102,.069,.102);
          }
          break;
        case 'reserved-lounger-red':case 'reserved-lounger-blue':
          box(type.endsWith('red')?0xbc332f:0x26549b,0,.795,-.79,1.015,.789,.077,-.7854);
          for(const [i,c] of [ink,red,gold].entries())box(c,0,.657+i*.047,-.587-i*.047,1.019,.067,.018,-.7854);
          plate('RESERVIERT',0,.959,-.884,.951,.233,'#fff6d8','#282323',0,-.7854);break;
        default:return null;
      }
      return finish();
    });
    if(details)mount(model,type,details);
  }


  // Hans-Peter's face, stature and four walking pivots stay the same at every rank.
  // Cache only encountered garments and exchange their geometry on a score change.
  const wearers=new WeakMap();
  function outfit(root,score=0){
    const current=wearers.get(root);
    if(current?.score===score)return;
    const level=outfitLevel(score),vest=level>=3,tracht=level>=7,royal=level===10;
    const skin=0xf2b886,hair=0x5c3927,leather=0x864320,denim=0x355c7c,
      white=0xfffdf3,berry=0xcf2c25,pine=0x166656,sun=0xffc42c,navy=0x143352;
    const shirt=tracht?berry:vest?pine:0x91c7d7;
    const build=(name,draw)=>repeated('wardrobe/'+name,()=>{
      const parts=assembly('Hans-Peter / '+name,true);draw(parts);
      const mesh=parts.finish();mesh.material=wardrobeMaterial;return mesh;
    });
    function body({box,oval,cylinder,rod,add}){
      // Head and the same wire frames in every edition of the ID photograph.
      cylinder(skin,0,1.116,0,.088,.148,.088);
      oval(skin,0,1.29,.033,.202,.187,.192);
      oval(hair,0,1.344,0,.212,.156,.211);
      oval(hair,-.071,1.413,.094,.14,.067,.105,0,0,.22);
      oval(skin,0,1.249,.217,.045,.045,.052);
      box(ink,0,1.308,.225,.067,.018,.02);
      box(hair,0,1.203,.211,.115,.025,.02);
      box(0x743c32,0,1.166,.177,.081,.013,.012,0,0,.097);
      for(const s of sides){
        oval(skin,.2*s,1.278,0,.034,.056,.031);
        box(ink,s*.085,1.309,.212,.133,.105,.026,0,s*.23);
        box(0xc0e2e1,s*.089,1.31,.226,.103,.071,.02,0,s*.23);
        oval(ink,s*.078,1.313,.24,.014,.024,.009);
        box(hair,s*.078,1.34,.238,.091,.017,.01,0,s*.217,s*.099);
        box(ink,.189*s,1.31,.104,.016,.024,.195,0,-s*.32);
      }
      // Fitted shirt, turned collar and separate waistband. Leave a gap between legs.
      box(shirt,0,.82,0,.422,.512,.305);
      box(tracht?leather:denim,0,.522,0,.414,.181,.308);
      cylinder(white,0,1.068,0,.116,.032,.112);
      for(const s of sides)box(white,.061*s,1.037,.159,.087,.089,.017,0,0,s*.53);
      if(!vest){
        box(navy,-.118,.915,.156,.095,.086,.011);
        box(white,-.118,.953,.166,.095,.017,.01);
      }else{
        box(ink,0,.829,.16,.026,.354,.016);
        for(const s of sides){
          if(!tracht)for(let i=0;i<4;i++)box(0x308372,s*.117,.736+i*.082,.159,.166,.072,.018);
          box(ink,.151*s,.784,.168,.093,.149,.023,0,0,-s*.22);
        }
        // A belt bag with a contrasting zip. Later it carries the official seal.
        box(ink,0,.631,0,.434,.075,.317);
        box(navy,0,.617,.195,.329,.135,.091);
        box(0xef8f30,0,.642,.244,.295,.021,.015);
        box(sun,.108,.618,.255,.021,.05,.01);
        if(score>=8){
          cylinder(berry,0,.602,.257,.056,.012,.056,half);
          cylinder(sun,0,.602,.266,.036,.012,.036,half);
        }
      }
      if(tracht){
        for(const s of sides){
          for(let i=0;i<4;i++){
            box(0xffaf9a,s*.154,.75+i*.078,.162,.116,.024,.013);
            box(0xffaf9a,s*(.04+i*.05),.857,.162,.017,.35,.013);
          }
          box(leather,s*.115,.866,.188,.066,.452,.031,0,0,-s*.209);
          box(sun,s*.134,.964,.21,.077,.055,.021,0,0,-s*.209);
          box(leather,s*.134,.964,.223,.048,.03,.01,0,0,-s*.209);
          box(0xde994b,s*.163,.512,.154,.018,.133,.016,0,0,-s*.35);
        }
        box(leather,0,.856,.21,.253,.088,.025);
        for(const s of sides)box(0xa6c452,.067*s,.85,.23,.062,.015,.013,0,0,.43*s);
        for(let i=0;i<4;i++)box(white,0,.859,.234,.083,.013,.011,0,0,i*Math.PI/4);
        cylinder(sun,0,.859,.248,.019,.013,.019,half);
      }
      if(score>=5){
        for(const s of sides)box(tracht?leather:navy,.139*s,.86,-.157,.054,.454,.047,0,0,-s*.14);
        box(navy,0,.781,-.205,.395,.393,.116);
        box(0x388675,0,.742,-.267,.354,.218,.035);
        // Pfand return in the side pocket.
        cylinder(0x239275,-.202,.858,-.225,.06,.265,.06);
        cylinder(white,-.202,.873,-.225,.061,.092,.061);
        cylinder(0x239275,-.202,1.005,-.225,.031,.083,.031);
        cylinder(berry,-.202,1.055,-.225,.037,.026,.037);
      }
      if(level>=4){
        cylinder(0x27aabe,0,1.016,-.224,.087,.56,.087,0,0,half);
        for(const s of sides){
          cylinder(white,s*.181,1.016,-.224,.09,.08,.09,0,0,half);
          cylinder(leather,s*.104,1.016,-.224,.092,.039,.092,0,0,half);
          cylinder(white,s*.281,1.016,-.224,.057,.007,.057,0,0,half);
          cylinder(0x27aabe,s*.286,1.016,-.224,.034,.008,.034,0,0,half);
        }
      }
      if(level>=5){
        // Three binder spines and a laminated blue parking disc facing the camera.
        for(const [i,c] of [ink,berry,sun].entries()){
          const x=(i-1)*.117;
          box(c,x,.762,-.294,.112,.329,.051);
          box(white,x,.877,-.323,.084,.063,.01);
          box(ink,x,.882,-.331,.058,.013,.008);
        }
        box(white,.014,.731,-.334,.209,.191,.012);
        box(0x1350ba,.014,.731,-.343,.189,.172,.013);
        cylinder(white,.014,.752,-.352,.068,.011,.068,half);
        box(navy,.023,.765,-.36,.015,.052,.009,0,0,-.55);
        box(berry,.014,.802,-.36,.023,.026,.008,0,0,.78);
      }
      if(level>=8){
        cylinder(pine,0,1.431,-.001,.302,.044,.268);
        add(new T.CylinderGeometry(.149,.219,.153,12),pine,0,1.515,0,1,1,1);
        cylinder(royal?ink:0x9aca83,0,1.482,0,.215,.056,.202);
        rod(milk,.012,[-.195,1.461,0],[-.317,1.674,-.081]);
        oval(white,-.279,1.61,-.058,.039,.116,.027,-.26,0,.53);
        oval(ink,-.308,1.665,-.071,.031,.049,.023,-.26,0,.53);
        oval(berry,-.192,1.487,.052,.049,.049,.056);
      }
      if(royal){
        // Eight little brass crenellations and a tricolour train over the rucksack.
        cylinder(berry,0,1.528,0,.212,.043,.204);
        cylinder(sun,0,1.569,0,.22,.043,.21);
        const finial=new T.SphereGeometry(1,5,4);
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4;
          box(sun,.189*Math.sin(a),1.615,.189*Math.cos(a),.086,.096,.035,0,a);
          add(finial,sun,.189*Math.sin(a),1.672,.189*Math.cos(a),.031,.031,.031);
        }
        for(const s of sides){
          for(const [i,c] of [ink,berry,sun].entries())
            box(c,s*(.223+i*.022),.703-i*.024,-.181,.037,.822,.039,.19,0,s*.185);
        }
      }
    }
    function leg({box,oval,cylinder}){
      const shoe=level>=2,shorts=level>=1,cloth=tracht?leather:denim;
      cylinder(shorts?white:cloth,0,-.061,0,.079,.322,.079);
      cylinder(cloth,0,.153,0,.097,shorts?.241:.395,.108);
      if(shorts){
        for(const [i,c] of [navy,berry].entries())cylinder(c,0,.011-i*.034,0,.082,.021,.082);
        cylinder(cloth,0,.054,0,.101,.047,.108);
        if(tracht)box(0xe4ac61,0,.152,.108,.022,.132,.013);
        if(score>=11)for(const y of [.123,.19])box(milk,0,y,.119,.052,.052,.013,0,0,.785);
      }
      // The white foot is visible between both straps and beyond the front one.
      oval(shoe?white:navy,0,-.19,.022,.086,.06,.139);
      box(shoe?0xd89a55:white,0,-.246,.023,.178,.035,.285);
      box(ink,0,-.262,.023,.181,.016,.286);
      for(const z of [.015,.089]){
        box(shoe?leather:milk,0,-.132,z,shoe?.178:.13,.025,shoe?.04:.018);
        if(shoe){
          for(const s of sides)box(leather,.082*s,-.18,z,.02,.108,.04);
          box(sun,.044,-.111,z,.058,.015,.05);
          box(leather,.044,-.101,z,.033,.009,.023);
        }
      }
    }
    function arm({box,oval,cylinder,rod,tube},s){
      cylinder(skin,0,-.112,0,.064,.276,.064);
      cylinder(tracht?berry:vest?milk:shirt,0,.135,0,.083,.281,.091);
      oval(tracht?berry:vest?milk:shirt,0,.245,0,.083,.069,.091);
      cylinder(tracht?milk:vest?pine:navy,0,.021,0,.084,.049,.092);
      oval(skin,0,-.25,0,.071,.082,.079);
      oval(skin,-s*.039,-.227,.061,.039,.045,.04);
      if(s>0&&score>=2){
        cylinder(ink,0,-.134,0,.071,.067,.071);
        cylinder(sun,.042,-.13,.061,.056,.024,.056,half);
        cylinder(white,.042,-.13,.077,.042,.016,.042,half);
        box(ink,.048,-.122,.087,.013,.046,.006,0,0,-.49);
      }
      if(s<0&&level>=6){
        // Wield a yellow folding rule. Its hinge and handle travel with the palm.
        const x=-.072;
        rod(sun,.028,[0,-.263,.043],[x,-.232,.119]);
        box(sun,x,-.047,.119,.071,.643,.039);
        box(0xe48422,x+.022,-.047,.097,.05,.624,.012);
        for(let i=0;i<15;i++)box(ink,x-.016,-.338+i*.041,.142,i%5?.019:.042,.01,.009);
        box(sun,x-.084,.463,.119,.073,.486,.039,0,0,.41);
        for(let i=0;i<9;i++)box(ink,x-.023-i*.019,.30+i*.043,.142,i%5?.029:.045,.01,.009,0,0,.41);
        cylinder(ink,x,.251,.15,.035,.017,.035,half);
        cylinder(milk,x,.251,.161,.016,.011,.016,half);
        if(royal){
          box(sun,x-.177,.772,.124,.063,.274,.033);
          for(const [i,c] of [ink,berry,sun].entries())
            box(c,x-.268,.878-i*.061,.122,.17,.062,.032);
        }
      }
      if(s>0&&level>=9){
        // A proper knot with two holes, crossed strands and coarse salt.
        const dough=0xd77a24,x=.172,y=.059,z=.103;
        rod(wood,.027,[.008,-.25,.04],[x,y,z]);
        tube(dough,.039,[[x-.123,y-.083,z+.017],[x+.041,y+.029,z+.025],[x+.126,y+.118,z],
          [x+.218,y+.033,z],[x+.174,y-.074,z],[x,y-.125,z],[x-.174,y-.074,z],
          [x-.218,y+.033,z],[x-.126,y+.118,z],[x-.041,y+.029,z-.027],[x+.123,y-.083,z+.017]],36);
        for(const side of sides)for(const [dx,dy] of [[.132,.117],[.198,.083],[.215,.005],[.176,-.068],[.081,-.114],[.036,.025]])
          box(white,x+side*dx,y+dy,z+.037,.026,.023,.019,0,0,side*.35);
        if(score>=14){
          for(const c of [-1,1])box(sun,x+c*.054,y-.143,z,.069,.105,.043,0,0,-c*.37);
          oval(berry,x,y-.118,z+.041,.047,.05,.032);
        }
      }
    }
    // The last threshold crossed identifies each reusable garment.
    const variant=(...starts)=>starts.filter(n=>score>=n).length;
    const parts=[
      [root,build('Kleidung '+variant(4,5,6,7,8,10,12,15),body)],
      [root.userData.la,build('Zollstock '+variant(4,9,10,15),p=>arm(p,-1))],
      [root.userData.ra,build('Brezel '+variant(2,4,10,13,14),p=>arm(p,1))]
    ];
    const foot=build('Schuh '+variant(1,3,10,11),leg);
    if(!foot.geometry.boundingBox)foot.geometry.computeBoundingBox();
    root.userData.ll.userData.soleBounds=foot.geometry.boundingBox;
    parts.push([root.userData.ll,foot],[root.userData.rl,foot.clone()]);
    if(current)for(const [,mesh] of current.parts)mesh.removeFromParent();
    for(const [parent,mesh] of parts)parent.add(mesh);
    wearers.set(root,{parts,score});
  }

  // Two low relief street miniatures. The tower and cupolas share the wall's
  // draw call and sightlines. Keep all the masonry inside the actual parcel.
  function landmark(id,w,d){
    return repeated('landmark/'+id+'/'+w+'/'+d,()=>{
      const town=id==='rathaus',z=d/2;
      const {box,quad,cylinder,oval,add,finish}=assembly(town?'Rotes Rathaus':'Postfuhramt',true);
      const brick=town?0xe86748:0xffd379,trim=town?0xff9b6b:0xffe8b3,
        bond=town?0xa73a27:0xb74b32,roof=town?0x60696c:0x61a498,
        stone=0xb6a593,frame=0xe6d6b8,pane=0x516e82;
      const top=town?4.56:4.29;
      box(brick,0,top/2,-.08,w-.32,top,d-.26);
      box(stone,0,.15,-.095,w-.16,.3,d-.23);
      for(const [h,c,t] of [[2.03,bond,.16],[2.16,trim,.08]])
        for(const s of sides)box(c,s*(w+1.66)/4,h,-.06,(w-1.66)/2,t,d-.12);
      for(const [h,c,t] of [[top-.25,bond,.14],[top-.12,trim,.08],[top,roof,.14]])
        box(c,0,h,-.06,w,t,d-.12);
      // Raised parapet and standing seams read from the high street camera.
      for(const s of sides){
        box(brick,0,top+.139,s*(z-.22),w-.08,.21,.217);
        box(trim,0,top+.258,s*(z-.22),w-.04,.055,.243);
        for(let i=1;i<=6;i++)box(town?0x78838a:0x47756f,s*i,top+.08,0,.049,.048,d-.48);
      }
      // Round-headed windows with a radial brick surround and stone sill.
      function fanlight(x,spring,r,front,outer){
        const point=(a,radius)=>[x+radius*Math.cos(a),spring+radius*Math.sin(a),front];
        for(let i=0;i<8;i++){
          const a=i*Math.PI/8,b=a+Math.PI/8;
          quad(i%2?outer:trim,point(a,r),point(a,r+.103),point(b,r+.103),point(b,r));
          if(i%2===0)quad(pane,[x,spring,front],point(a,r),point(b,r),point(b+Math.PI/8,r));
        }
      }
      function arch(x,y,r,h,front,outer){
        const spring=y+h-r;
        fanlight(x,spring,r,front,outer);
        box(glass,x,(spring+y)/2,front-.05,2*r,h-r,.1);
        for(const s of sides)box(outer,x+s*(r+.05),(spring+y)/2,front-.05,.1,h-r,.1);
        box(frame,x,y+h*.49,front+.012,.042,h,.023);
        box(frame,x,spring,front+.014,r*2,.044,.024);
        box(trim,x,y-.045,front-.012,2*r+.34,.09,.124);
      }
      for(const s of sides){
        for(let i=0;i<(town?4:3);i++){
          const x=s*(town?1.98+i*1.33:2.27+i*1.58);
          arch(x,.49,town?.39:.573,1.3,z-.13,bond);
          arch(x,2.52,town?.438:.502,1.35,z-.13,town?trim:blue);
          box(bond,x,2.316,z-.157,1.03,.187,.055);
          box(town?trim:blue,x,2.316,z-.116,.88,.107,.04);
          if(!town&&i<2)cylinder(trim,x+s*.79,1.77,z-.127,.154,.087,.154,half);
        }
        for(const x of [s*1.35,s*(w/2-.34)]){
          box(bond,x,top/2,z-.13,.31,top,.24);
          box(trim,x,top/2,z-.012,.15,top,.024);
          box(brick,x,top+.073,z-.28,.46,.32,.5);
          box(trim,x,top+.26,z-.28,.51,.073,.53);
        }
        for(const h of [1.12,3.2]){
          for(let i=-2;i<=2;i++){
            box(trim,s*(w/2-.13),h,i*1.47,.085,1.43,.93);
            box(pane,s*(w/2-.084),h,i*1.47,.038,1.23,.73);
          }
          for(let i=0;i<5;i++){
            const x=s*(.63+i*1.25),back=-z+.021;
            quad(glass,[x+.4,h-.62,back],[x-.4,h-.62,back],[x-.4,h+.62,back],[x+.4,h+.62,back]);
          }
        }
      }
      // Recess the portal behind the black opening of the shared hinged door.
      box(brick,0,2.17,z-.78,2.64,4.34,1.15);
      box(ink,0,1.055,z-.221,1.64,2.11,.052);
      for(const s of sides)box(trim,s*.935,1.15,z-.119,.21,2.3,.23);
      box(bond,0,2.35,z-.067,2.34,.26,.134);
      if(town){
        for(const x of [-.68,0,.68])arch(x,2.79,.215,1.13,z-.062,bond);
        // The campanile, twin belfry openings, gilt minute marks and hipped cap.
        box(brick,0,5.63,z-1.23,2.25,3.52,2.26);
        for(const y of [4.57,5.72,7.19,7.38])
          box(y===7.19?bond:trim,0,y,z-1.23,2.45,.113,2.43);
        for(const s of sides){
          arch(.37*s,4.79,.209,.716,z-.075,bond);
          box(bond,.969*s,5.73,z-.068,.164,2.94,.114);
          box(trim,.969*s,5.73,z-.013,.066,2.94,.021);
        }
        const dial=6.465;
        cylinder(trim,0,dial,z-.069,.665,.079,.665,half);
        cylinder(0x263336,0,dial,z-.027,.593,.036,.593,half);
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6;
          box(0xffdd85,.49*Math.sin(a),dial+.49*Math.cos(a),z-.006,.053,.124,.012,0,0,-a);
        }
        box(milk,-.14,dial+.075,z-.005,.35,.061,.01,0,0,-.49);
        box(milk,.17,dial+.14,z-.005,.48,.058,.01,0,0,.69);
        const cap=new T.CylinderGeometry(.13,1,.6,4,1,false,Math.PI/4);
        add(cap,roof,0,7.734,z-1.23,1.72,1,1.72);
        box(gold,0,8.069,z-1.23,.085,.163,.085);
      }else{
        // Oranienburger Straße. Blue and red ceramic courses, octagonal
        // lantern over the portal and two small copper domes.
        fanlight(0,2.85,1.094,z-.034,blue);
        for(let i=-2;i<=2;i++){
          const a=i*Math.PI/6;
          box(trim,.55*Math.sin(a),2.85+.55*Math.cos(a),z-.021,.04,1.099,.028,0,0,-a);
        }
        box(blue,0,2.815,z-.053,2.37,.078,.099);
        const drum=new T.CylinderGeometry(1,1,1,8,1,false,Math.PI/8);
        const cap=new T.CylinderGeometry(.46,1,1,8,1,false,Math.PI/8);
        const center=z-1.69;
        add(drum,brick,0,4.76,center,1.64,1.09,1.64);
        for(const y of [4.44,5.27])add(drum,blue,0,y,center,1.72,.1,1.72);
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4;
          for(const s of sides)box(pane,1.53*Math.sin(a)+s*.275*Math.cos(a),4.855,
            center+1.53*Math.cos(a)-s*.275*Math.sin(a),.395,.577,.04,0,a);
        }
        add(cap,roof,0,5.771,center,1.79,.954,1.79);
        add(drum,0x345955,0,6.27,center,.84,.114,.84);
        for(const s of sides){
          const x=s*2.35;
          add(drum,trim,x,4.67,center,.69,.74,.69);
          add(drum,bond,x,4.976,center,.731,.131,.731);
          oval(roof,x,5.042,center,.703,.773,.703);
          cylinder(gold,x,5.844,center,.051,.32,.051);
        }
      }
      const model=finish();
      model.userData.entrance={x:0,y:0,z:z-.1};
      return model;
    });
  }

  const boarded=new Set(['formulararchiv','mietpruefung','faxlager']);
  const masonry={
    buergeramt:0xb2624c,hausverwaltung:0xe6cf9e,stadtbild:0xf2eee0,auslaender:0xcacbc1,
    polizei:0xb1bfc0,finanzamt:0xd9cbb4,krankenkasse:0xc4d8d0,sparkasse:0xdbbca8,
    faxamt:0xc7c5bd,ordnungsamt:0xc3b7a3,terminamt:0xdcd2ba,querungsamt:0xb7c5c6,
    fundbuero:0xd1c4ad,laermamt:0xc3caba,spaeti:0xe4ddbb,imbiss:0xefe3c9
  };
  // Apply finishes only after registerMaterials has isolated each building.
  // The GLB source and geometry are shared by both kept and boarded addresses.
  function finishBuilding(model,id){
    if(boarded.has(id)){patina.weather(model,true);return}
    model.traverse(o=>{
      const m=o.material;
      if(!m||m.map||Array.isArray(m))return;
      if(masonry[id]&&['limestone','concrete'].includes(m.name))m.color.setHex(masonry[id]);
      if(id==='buergeramt'&&m.name==='stone-trim')m.color.setHex(0xda9974);
      if(id==='stadtbild'&&m.name==='stone-trim')m.color.setHex(0x578ba8);
      if(id==='hausverwaltung'&&m.name==='stone-trim')m.color.setHex(0xffefd0);
    });
    patina.weather(model,'maintained');
  }

  // Architectural details use the four authored façade grids. They enter the
  // same per-building material registry as the walls, including obstruction fade.
  function facade(model,family,id){
    const worn=boarded.has(id);
    const accent=({sparkasse:red,polizei:blue,finanzamt:green,krankenkasse:0x31818b,
      auslaender:0x825c48,ordnungsamt:blue,terminamt:gold,faxamt:gold,laermamt:red,
      buergeramt:0x912820,formulararchiv:0x667344,imbiss:red,spaeti:green})[id]||0x364f67;
    const details=repeated(family+'/'+id,()=>{
      const {box,oval,finish}=assembly('Amtsfassade / '+family,!worn);
      function noticeboard(x,y,z){
        box(ink,x,y,z,1.02,1.21,.059);
        box(wood,x,y,z+.035,.966,1.147,.021);
        for(let i=0;i<5;i++){
          const a=x+(i%2?.18:-.18)+i*.014,b=y+.283-Math.floor(i/2)*.279;
          box(i===1?0xdeb365:milk,a,b,z+.064+i*.016,.377,.467,.015,0,0,(i-1)*.067);
          for(let line=0;line<4;line++)box(line===0?red:ink,a,b+.13-line*.062,z+.074+i*.016,.249,.023,.005,0,0,(i-1)*.067);
          box(red,a,b+.192,z+.083+i*.016,.039,.037,.011);
        }
      }
      function repair(x,y,z){
        for(const s of sides){
          box(wood,x,y,z+s*.023,1.634,.192,.041,0,0,s*.369);
          for(const end of sides)box(steel,x+end*.603,y+s*end*.233,z+s*.023+.026,.059,.055,.014);
        }
      }
      if(family==='municipal-office'){
        if(worn)repair(5,3.6,4.217);
        noticeboard(-2.011,1.391,4.169);
        box(worn?0x604836:steel,5.876,3.741,4.181,.119,7.263,.114);
        for(const y of [.61,2.58,4.83,6.51])box(steel,5.876,y,4.2,.227,.098,.126);
        // Rathaus Wedding's sober clinker grid, small stone shield and quiet entrance.
        if(id==='buergeramt'){
          for(const y of [2.78,4.59,5.01,6.98])box(0x913e31,0,y,4.069,12,.071,.123);
          box(milk,0,3.68,4.065,.84,.83,.145);
          box(milk,0,3.34,4.062,.61,.61,.142,0,0,Math.PI/4);
          box(accent,0,3.975,4.147,.709,.113,.025);
          box(ink,0,3.54,4.149,.266,.452,.027,0,0,-.24);
          oval(ink,-.094,3.78,4.155,.145,.133,.029);
        }
        for(const [row,y] of [2.55,4.8,7.22].entries()){
          box(accent,0,y,4.14,12.12,.117,.037);
          if(!worn&&id!=='faxamt')continue;
          box(ink,-5.012,y-.185,4.163,1.325,.257,.069);
          box(milk,-5.012,y-.185,4.204,1.21,.174,.017);
          for(let i=0;i<=row;i++)box(accent,-5.47+i*.22,y-.185,4.22,.144,.158,.017);
        }
        if(worn)for(const x of [-3,-1,1,3,5]){
          const slats=x===1?6:x===-3?4:2;
          for(let i=0;i<slats;i++)box(0xb7b19d,x,6.51-i*.115,4.153,1.27,.087,.06,.22,0,x===1&&i>2?-.052*i:0);
        }
        for(const [i,c] of [ink,red,gold].entries())box(c,0,2.411-i*.056,4.981,3.094,.056,.021);
      }else if(family==='berlin-block'){
        noticeboard(1.132,1.471,4.108);
        if(worn)repair(-2.45,6.09,4.207);
        if(id==='stadtbild'){
          // White and cobalt glazed spandrels from the first Hackescher Hof.
          for(const x of [-3.675,-1.225,1.225,3.675]){
            box(blue,x,5.012,4.071,.207,4.62,.132);
            for(const y of [2.86,5.06,7.16])box(0x81b8bb,x,y,4.164,.33,.33,.064,0,0,Math.PI/4);
          }
          for(const x of [-4.9,-2.45,0,2.45,4.9]){
            box(blue,x,7.48,4.132,2.27,.334,.084);
            for(let i=-2;i<=2;i++)box(i%2?milk:0x78b2c3,x+i*.39,7.48,4.19,.221,.221,.046,0,0,Math.PI/4);
          }
        }else for(const x of [-4.9,0,4.9]){
          box(green,x,4.321,4.192,1.31,.201,.135);
          for(let i=-2;i<=2;i++)oval(i%2?red:milk,x+i*.241,4.528,4.183,.144,.142,.118);
          if(id==='hausverwaltung'){
            box(milk,x,2.809,4.193,1.93,.137,.487);
            box(ink,x,3.508,4.406,1.874,.069,.061);
            for(let i=-4;i<=4;i++)box(ink,x+i*.227,3.17,4.406,.041,.65,.043);
          }
        }
      }else if(family==='brick-utility'){
        if(worn)repair(-3.7,2.39,3.707);
        noticeboard(1.948,1.5,3.565);
        for(let i=-5;i<=5;i++)box(i%2?milk:accent,i*.302,3.158,4.426,.303,.156,.036);
        for(const x of [-4.84,4.84])for(let i=0;i<6;i++)box(i%2?ink:gold,x,.648+i*.216,3.674,.235,.215,.029);
      }else{
        noticeboard(-1.106,1.447,2.67);
        for(let i=-8;i<=8;i++)box(i%2?milk:accent,i*.474,2.883,3.084,.474,.265,.042);
      }
      return finish();
    });
    mount(model,family,details);
  }

  function dispose(){
    for(const map of liveries.values())map.dispose();
    for(const mesh of templates.values())mesh?.geometry.dispose();
    material.dispose();texture.dispose();patina.dispose();
  }
  return {surface:patina.surface,weather:patina.weather,parkedCar,enamel,streetProp,lawn,gnome,snack,dress,outfit,facade,finishBuilding,landmark,dispose};
}
