// Original miniature street objects. One indexed mesh per assembly. Coordinates
// are in Three world units, +Y up, +Z front. Printed faces share a local atlas.
const ink=0x202426, milk=0xfff1d2, red=0xd12c29, gold=0xffbe15, blue=0x1557a0,
  steel=0x9ca5a3, green=0x347457, wood=0xb8753b, glass=0x294654;
const sides=[-1,1], half=Math.PI/2;

export function createStreetArt(T,canvas=()=>document.createElement('canvas')){
  const atlas=canvas(),cells=new Map(),templates=new Map(),liveries=new Map();
  atlas.width=atlas.height=768;
  const ctx=atlas.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,768,768);
  const texture=new T.CanvasTexture(atlas);
  texture.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshStandardMaterial({map:texture,vertexColors:true,roughness:.72});
  const plain=[.125,.969];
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
    const uv=[[3,45],[189,45],[189,3],[3,3]].map(([u,v])=>[(x+u)/768,1-(y+v)/768]);
    cells.set(key,uv);texture.needsUpdate=true;
    return uv;
  }

  const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,10,6),
    disc=new T.CylinderGeometry(1,1,1,16),colors=new Map();
  function assembly(name){
    const pos=[],rgb=[],uv=[],indices=[];
    const v=new T.Vector3(),m=new T.Matrix4(),rotation=new T.Quaternion(),up=new T.Vector3(0,1,0);
    function vertex(c,x,y,z,tex=plain){
      if(!colors.has(c))colors.set(c,new T.Color(c));
      const {r,g,b}=colors.get(c);
      pos.push(x,y,z);rgb.push(r,g,b);uv.push(...tex);
    }
    function add(geo,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
      const offset=pos.length/3,attr=geo.attributes.position;
      if(rx?.isQuaternion)rotation.copy(rx);
      else rotation.setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
      m.compose(new T.Vector3(x,y,z),rotation,new T.Vector3(w,h,d));
      for(let i=0;i<attr.count;i++){
        v.fromBufferAttribute(attr,i).applyMatrix4(m);
        vertex(c,v.x,v.y,v.z);
      }
      for(const i of geo.index.array)indices.push(i+offset);
    }
    function quad(c,a,b,d,e,tex){
      const i=pos.length/3;
      [a,b,d,e].forEach((p,j)=>vertex(c,...p,tex?.[j]));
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
    const nose=front-(compact?.16:van?.115:.205)*d;
    const tail=back+(estate||suv||van?.016:compact?.04:ev?.09:.18)*d;
    const rake=(van?.065:ev?.16:.108)*d;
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
      box(ink,x*.463,.335,0,.014,.078,axle*1.41);
      box(steel,x*.467,belt-.16,postZ+.12,.026,.037,.18);
      box(ink,x*.464,(belt+.194)/2,postZ,.012,belt-.482,.015);
      box(steel,x*.464,belt-.125,0,.014,.025,front-back-1.11);
      if(!compact)box(steel,x*.467,belt-.16,postZ-.43,.026,.037,.18);
      box(paint,x*.446,belt+.066,nose-.135,w*.10,.105,.15);
      box(milk,x*.288,belt-.19,front+.008,.32,ev?.056:.115,.035);
      box(gold,x*.394,belt-.19,front-.026,.055,.11,.08);
      box(red,x*.29,belt-.18,back-.006,.31,estate?.22:.11,.035);
      box(ink,0,.305,s>0?front:back,w*.74,.08,.048);
      const z=s>0?front:back;
      box(ink,0,.409,z+s*.029,.66,.16,.03);
      plate(registration,0,.41,z+s*.046,.62,.135,'#fffdf1','#14191e',s>0?0:Math.PI);
      box(blue,-s*.304,.41,z+s*.048,.048,.132,.007);
    }
    if(!ev){
      box(ink,0,belt-.19,front+.009,w*.35,.144,.035);
      for(const y of [-.04,0,.04])box(steel,0,belt-.19+y,front+.03,w*.34,.012,.01);
    }
    // Parkscheibe and the actual laminated warning lie on the raked windscreen.
    const slope=Math.atan2(rake,roof-.055-belt);
    box(blue,-.29,belt+.108,nose-.10*Math.tan(slope)+.015,.205,.211,.018,-slope);
    cylinder(milk,-.29,belt+.121,nose-.10*Math.tan(slope)+.031,.066,.015,.066,half-slope);
    if(!p.plate)plate(ev?'VORFAHRT':'FINGER WEG',.24,belt+.13,nose-.13*Math.tan(slope)+.029,.44,.17,'#fff6bb','#9c1917',0,-slope);
    const mid=(top[0][2]+top[5][2])/2;
    if(estate||suv){
      for(const x of sides)box(ink,x*.49,roof+.03,mid,.05,.06,top[0][2]-top[5][2]);
      if(estate){
        for(const z of [-.42,.42])box(steel,0,roof+.06,mid+z,1.18,.047,.07);
        box(0xc97428,0,roof+.165,mid,.89,.169,1.24);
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
      box(milk,0,roof+.20,mid-.20,.63,.018,.52,.16);
      for(let i=0;i<4;i++)box(ink,0,roof+.244-i*.012,mid-.36+i*.076,.46,.01,.02,.16);
      for(const s of sides){
        box(paint,s*w*.396,roof*.753,mid-.38,.075,roof*.41,1.88);
        plate('EILFAX',s*(w*.396+.04),roof*.755,mid-.38,1.78,.44,'#ffd12c','#1d252d',s*half);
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
      oval(white,x+s*.07,.677,z+.113,.053,.016,.022,0,0,s*.21);
      oval(white,x+s*.057,.536,z+.146,.076,.031,.034,0,0,s*-.34);
    }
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
      const {box,add,plate,oval,finish}=parts,white=0xfffdf5;
      box(0x664332,0,.03,0,1.64,.06,.48);
      for(const y of [.122,.364])box(0xd4dedb,0,y,-.188,1.64,.073,.065);
      const point=new T.ConeGeometry(1,1,4);
      for(let i=-4;i<=4;i++){
        const x=i*.186,h=.43+.006*i*i;
        box(white,x,h/2,-.133,.128,h,.052);
        add(point,white,x,h+.048,-.133,.091,.096,.037,0,Math.PI/4);
      }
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
        for(const s of sides)plate('EILPOST',-.541,.829,s*.127,.407,.128,'#ffcb13','#26201a',s>0?0:Math.PI);
      }else if(type==='ordner'){
        box(ink,0,.059,0,.617,.118,.414);
        for(const [i,c] of [gold,red,ink].entries()){
          const y=.18+.163*i;
          box(milk,0,y,0,.47,.12,.333);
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
        box(ink,0,.933,0,.635,.688,.404);
        box(red,0,.93,.028,.589,.619,.425);
        plate('BITTE ZIEHEN',0,1.135,.245,.556,.142);
        cylinder(gold,0,.975,.259,.087,.07,.087,half);
        box(ink,0,.819,.248,.42,.044,.044);
        box(milk,0,.744,.313,.288,.208,.02,-.64);
        plate('A 404',0,.741,.334,.27,.112,'#fff9ee','#991818',0,-.64);
        box(ink,0,1.467,0,.866,.312,.219);
        plate('A 003',0,1.466,.115,.831,.265,'#1c2526','#ffad25');
        box(steel,0,1.292,0,.122,.062,.105);
      }else if(type==='db'){
        for(const s of sides)box(steel,s*.46,.706,0,.058,1.412,.065);
        box(0x172b52,0,1.384,0,1.323,.645,.136);
        plate('RE 1   + 90',0,1.52,.071,1.254,.271,'#11284b','#ffca55');
        plate('WIE GEPLANT',0,1.247,.071,1.254,.208,'#11284b','#fffff6');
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
          for(let i=0;i<3;i++)box(wood,x,.731+i*.099,-.164,.454,.076,.05);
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
          box(gold,0,2.296,.483,1.4,.344,.108);
          plate('DIGITALAMT',0,2.298,.54,1.36,.317,'#ffcb13','#171817');
          box(milk,0,.919,.52,.52,.558,.025,-.104);
          for(let i=0;i<6;i++)box(ink,0,1.081-i*.057,.52+i*.006,.35,.017,.014);
          box(red,.105,.812,.551,.176,.09,.015,0,0,.22);break;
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


  // Leave the articulated limbs, foot pivot and sightline height alone. A full
  // Posttasche and the three tabs are readable even when walking away.
  function outfit(root){
    const {box,oval,cylinder,rod,finish}=assembly('Hans-Peter / Dienstweg');
    const skin=0xddac84,hair=0x594431,leather=0x824721;
    box(milk,0,.948,.152,.184,.259,.017);
    box(red,0,.922,.166,.057,.216,.018);
    box(ink,0,1.012,.179,.067,.042,.016);
    cylinder(skin,0,1.113,0,.082,.134,.082);
    oval(skin,0,1.29,.033,.195,.184,.185);
    oval(hair,0,1.359,-.02,.21,.141,.205);
    oval(hair,-.071,1.413,.094,.14,.067,.105,0,0,.22);
    oval(skin,0,1.252,.218,.048,.048,.057);
    box(ink,0,1.311,.223,.118,.015,.017);
    box(hair,0,1.194,.197,.115,.029,.028);
    for(const s of sides){
      oval(skin,.2*s,1.278,0,.034,.056,.031);
      box(ink,s*.085,1.309,.212,.133,.105,.026,0,s*.23);
      box(0xc0d7cd,s*.089,1.31,.226,.103,.071,.02,0,s*.23);
      oval(ink,s*.078,1.313,.24,.013,.022,.008);
      box(ink,.189*s,1.31,.104,.016,.024,.195,0,-s*.32);
      rod(leather,.027,[s*.113,.668,-.215],[s*.158,1.081,-.121]);
      box(0x456176,s*.12,.934,.161,.064,.276,.021,0,0,-s*.46);
    }
    box(leather,0,.743,-.203,.386,.385,.088);
    box(gold,0,.808,-.255,.348,.21,.023);
    box(ink,0,.706,-.269,.069,.083,.012);
    for(const [i,c] of [ink,red,gold].entries()){
      box(c,0,.663-i*.039,-.25,.358,.04,.019);
      box(milk,0,.97+i*.029,-.176+i*.027,.31,.152,.021);
      box(c,(i-1)*.09,1.051+i*.029,-.176+i*.027,.081,.036,.023);
    }
    root.add(finish());
    const hand=assembly('Hände'),shoe=assembly('Schwarz auf Weiß');
    hand.oval(skin,0,-.253,0,.048,.071,.058);
    shoe.oval(0x382d23,0,-.218,.031,.083,.052,.125);
    const palm=hand.finish(),boot=shoe.finish();
    root.userData.la.add(palm);root.userData.ra.add(palm.clone());
    root.userData.ll.add(boot);root.userData.rl.add(boot.clone());
  }

  // Architectural details use the four authored façade grids. They enter the
  // same per-building material registry as the walls, including obstruction fade.
  function facade(model,family,id){
    const accent=({sparkasse:red,post:gold,polizei:blue,finanzamt:green,krankenkasse:0x31818b,
      auslaender:0x825c48,ordnungsamt:blue,terminamt:gold,faxamt:gold,laermamt:red,
      buergeramt:0x912820,formulararchiv:0x667344,imbiss:red,spaeti:green})[id]||0x364f67;
    const details=repeated(family+accent,()=>{
      const {box,oval,finish}=assembly('Amtsfassade / '+family);
      if(family==='municipal-office'){
        // A filing cabinet writ large: labelled tabs and identical venetian blinds.
        for(const [row,y] of [2.55,4.8,7.22].entries()){
          box(accent,0,y,4.14,12.12,.117,.037);
          box(ink,-5.012,y-.185,4.163,1.325,.257,.069);
          box(milk,-5.012,y-.185,4.204,1.21,.174,.017);
          for(let i=0;i<=row;i++)box(accent,-5.47+i*.22,y-.185,4.22,.144,.158,.017);
        }
        for(const x of [-3,-1,1,3,5]){
          const slats=x===1?6:x===-3?4:2;
          for(let i=0;i<slats;i++)box(0xb7b19d,x,6.51-i*.115,4.153,1.27,.087,.06,.22);
        }
        for(const [i,c] of [ink,red,gold].entries())box(c,0,2.411-i*.056,4.981,3.094,.056,.021);
      }else if(family==='berlin-block'){
        for(const x of [-4.9,0,4.9]){
          box(green,x,4.321,4.192,1.31,.201,.135);
          for(let i=-2;i<=2;i++)oval(i%2?red:milk,x+i*.241,4.528,4.183,.144,.142,.118);
        }
      }else if(family==='brick-utility'){
        for(let i=-5;i<=5;i++)box(i%2?milk:accent,i*.302,3.158,4.426,.303,.156,.036);
        for(const x of [-4.84,4.84])for(let i=0;i<6;i++)box(i%2?ink:gold,x,.648+i*.216,3.674,.235,.215,.029);
      }else{
        for(let i=-8;i<=8;i++)box(i%2?milk:accent,i*.474,2.883,3.084,.474,.265,.042);
      }
      return finish();
    });
    mount(model,family,details);
  }

  function dispose(){
    for(const map of liveries.values())map.dispose();
    for(const mesh of templates.values())mesh?.geometry.dispose();
    material.dispose();texture.dispose();
  }
  return {parkedCar,enamel,streetProp,lawn,gnome,snack,dress,outfit,facade,dispose};
}
