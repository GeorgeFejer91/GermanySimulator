import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as T from '../assets/vendor/three/0.186.0/build/three.core.js';
import buildingData from '../building-catalogue.js';
import survey from '../parking-survey.js';
import {createStreetArt} from '../stadtmobiliar.js';
import {createLevelDoor} from '../level-transitions.js';
import {outfitLevel,wardrobe} from '../germanness.js';

const window={};
vm.runInNewContext(readFileSync(new URL('../jwd-gardens.js',import.meta.url),'utf8'),{window});
const testCanvas=()=>({getContext:()=>({
  fillRect(){},strokeRect(){},fillText(){},arc(){},beginPath(){},fill(){},scale(){},
  moveTo(){},lineTo(){},closePath(){},drawImage(){},createRadialGradient:()=>({addColorStop(){}})
})});
const art=createStreetArt(T,testCanvas);
function inspect(mesh){
  const g=mesh.geometry;
  assert.ok(g.index.count/3<4000,mesh.name);
  assert.ok(g.attributes.uv.array.every(v=>v>=0&&v<=1),mesh.name+' UV outside the atlas');
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
  return new T.Box3().setFromObject(mesh,true);
}
test('parked cars keep the measured kerb, six distinct bodies and the real registrations',()=>{
  const cars=[...survey.cars,...window.JwdGardens.props.filter(p=>p.asset==='jwd-car')];
  const bodies=new Set();
  for(const car of cars){
    const mesh=art.parkedCar(car,.02), box=inspect(mesh);
    bodies.add(mesh.userData.body);
    if(car.plate)assert.equal(mesh.userData.plate,car.plate);
    assert.ok(Math.abs(box.min.y)<1e-5 && box.max.y<=car.h*.02+.0001,car.id);
    for(const side of ['min','max']){
      assert.ok(Math.abs(Math.abs(box[side].x)-car.w*.01)<1e-5,car.id);
      assert.ok(Math.abs(box[side].z)<=car.d*.01,car.id);
    }
  }
  assert.deepEqual([...bodies].sort(),['compact','electric','estate','saloon','suv','van']);
});
test('props stay in their simulation solids, including after straightening',()=>{
  for(const [asset,r] of Object.entries({fahrrad:41,ordner:21,wartemarke:34,rasen:34,muell:34,db:34,polizeigarten:34,baustelle:34,'kk-station-A0':34,'kk-station-E31':34,'kk-station-C5':34,hedge:37,bin:26,chairs:31})){
    const mesh=art.streetProp({asset,id:asset});
    const box=inspect(mesh),p=mesh.geometry.attributes.position;
    assert.ok(Math.abs(box.min.y)<1e-5,asset);
    for(let i=0;i<p.count;i++)assert.ok(Math.hypot(p.getX(i),p.getZ(i))<=r*.02+.0001,asset);
  }
});
test('every rotating snack and regional collectible is bounded and cached',()=>{
  for(const type of ['brezel','bratwurst','currywurst','nuernberger','frankfurter','thueringer','weisswurst','bockwurst','knackwurst','mettwurst','teewurst','currywurstBadge']){
    const item={type,wurstType:/^(brezel|bratwurst|currywurst)$/.test(type)?null:type,pieces:type==='nuernberger'?3:2,color:'#bb7733'};
    const mesh=art.snack(item),box=inspect(mesh);
    assert.equal(mesh.geometry,art.snack(item).geometry);
    assert.ok(box.min.y>=0&&box.max.y<.85,type);
  }
});
test('full default prop catalogue fits the shared print sheet, with no imported assets',()=>{
  const models=[];
  for(const name of ['city-kit','german-props']){
    const manifest=JSON.parse(readFileSync(new URL('../assets/models/'+name+'/manifest.json',import.meta.url)));
    for(const id of Object.keys(manifest.models)){
      const root=new T.Group();
      art.dress(root,'./assets/models/'+name+'/'+id+'.glb?v=test');
      models.push(...root.children);
    }
  }
  for(const id of ['municipal-office','berlin-block','brick-utility','neighborhood-shop']){
    const root=new T.Group();art.facade(root,id,'buergeramt');models.push(...root.children);
  }
  art.streetProp({asset:'baustelle',id:'kk-street-sign'});
  art.streetProp({asset:'baustelle',id:'baustelle-ost'});
  assert.ok(models.length>=20);
  assert.equal(new Set(models.map(mesh=>mesh.material.map)).size,1);
  for(const mesh of models){
    inspect(mesh);
    assert.ok(mesh.geometry.attributes.uv.array.every(v=>v>=0&&v<=1));
  }
});

test('only three addresses get boarded windows and distressed walls, even when sharing a GLB',()=>{
  const source=new T.BoxGeometry();source.deleteAttribute('uv');
  for(const [family,worn,clean] of [
    ['municipal-office','formulararchiv','buergeramt'],
    ['berlin-block','mietpruefung','hausverwaltung'],
    ['brick-utility','faxlager','tuev']
  ]){
    for(const id of [clean,worn,clean]){
      const wall=new T.MeshStandardMaterial();wall.name=family==='brick-utility'?'brick':'concrete';
      const model=new T.Group();model.add(new T.Mesh(source,wall));
      art.facade(model,family,id);
      art.finishBuilding(model,id);
      assert.equal(wall.map,art.surface(id===worn?'plaster':'paper'),id);
      const detail=model.children.at(-1),n=detail.geometry.attributes.normal;
      inspect(detail);
      // The crossed planks have slanting edges at +/- .369 radians.
      const boards=Array.from({length:n.count},(_,i)=>n.getX(i)).some(x=>Math.abs(Math.abs(x)-Math.sin(.369))<1e-5);
      assert.equal(boards,id===worn,id);
    }
  }
});

test('Berlin civic silhouettes stay on their lots, below the Bundestag and clear of the door',()=>{
  for(const id of ['rathaus','post']){
    const b=buildingData.catalogue.find(b=>b.id===id),w=b.w*.02,d=b.h*.02;
    const model=art.landmark(id,w,d),bounds=inspect(model);
    assert.ok(bounds.max.y>6&&bounds.max.y<8.2);
    assert.ok(Math.abs(bounds.min.y)<1e-5);
    assert.ok(bounds.min.x>=-w/2-.001&&bounds.max.x<=w/2+.001);
    assert.ok(bounds.min.z>=-d/2-.001&&bounds.max.z<=d/2+.001);
    const door=createLevelDoor(T,{width:1.4,height:2.1});
    door.group.position.copy(model.userData.entrance);
    const closed=new T.Box3().setFromObject(door.group,true);
    assert.ok(closed.max.z<=d/2,id+' closed handles stay inside the lot');
    const opening=new T.Box3().setFromObject(door.opening,true);
    for(const x of [-.65,0,.65])for(const y of [.12,1.66,2.08]){
      const ray=new T.Raycaster(new T.Vector3(x,y,d/2+.6),new T.Vector3(0,0,-1));
      const hit=ray.intersectObject(model)[0];
      assert.ok(hit&&hit.point.z<opening.min.z&&hit.distance<1,id+' portal behind the door');
    }
    door.dispose();
    assert.equal(model.geometry,art.landmark(id,w,d).geometry);
  }
});

function playerRig(){
  const root=new T.Group();
  for(const [name,x,y] of [['la',-.27,.76],['ra',.27,.76],['ll',-.1,.27],['rl',.1,.27]]){
    const joint=root.userData[name]=new T.Group();joint.position.set(x,y,0);root.add(joint);
  }
  return root;
}

test('starter clothes, comb-over, hands and shoes preserve body height and articulated joints',()=>{
  const root=playerRig();
  art.outfit(root);
  const body=root.children.at(-1).geometry.attributes.position;
  for(let i=0;i<body.count;i++)assert.ok(Math.hypot(body.getX(i),body.getZ(i))<=.320001);
  for(const joint of Object.values(root.userData))assert.equal(joint.children.length,1);
  const box=new T.Box3().setFromObject(root,true);
  assert.ok(Math.abs(box.min.y)<1e-5 && Math.abs(box.max.y-1.5)<1e-5);
});

test('eleven wardrobe ranks retain the 15 point economy and give every gain a distinct garment',()=>{
  assert.deepEqual(Array.from({length:16},(_,i)=>outfitLevel(i)),[0,1,1,2,3,3,4,5,5,6,7,7,8,9,9,10]);
  assert.equal(wardrobe.length,11);
  for(const [level,[at,...copy]] of wardrobe.entries()){
    assert.equal(outfitLevel(at),level);
    assert.equal(copy.length,4);assert.ok(copy.every(text=>text.trim()));
  }
  const actor=playerRig(),portrait=playerRig(),joints=Object.values(actor.userData);
  const garments=root=>[root.children.at(-1),...Object.values(root.userData).map(p=>p.children[0])];
  const seen=[],materials=new Set();
  for(let score=0;score<=15;score++){
    art.outfit(actor,score);
    const pieces=garments(actor);
    assert.equal(actor.children.length,5);
    assert.ok(joints.every(j=>j.children.length===1));
    for(const piece of pieces){inspect(piece);materials.add(piece.material)}
    const bounds=new T.Box3().setFromObject(actor,true);
    assert.ok(Math.abs(bounds.min.y)<1e-5 && bounds.max.y>=1.499 && bounds.max.y<1.78,'height '+score);
    assert.ok(bounds.min.x>-.8&&bounds.max.x<.8,'props '+score);
    const ids=pieces.map(p=>p.geometry.id);
    if(score)assert.notDeepEqual(ids,seen.at(-1));
    seen.push(ids);
    art.outfit(portrait,15-score);
    art.outfit(actor,score);
    assert.ok(garments(actor).every((p,i)=>p===pieces[i]),'preview and steady frames cannot remount the actor');
  }
  assert.equal(materials.size,1);
  assert.equal(new Set(seen.map(ids=>ids.join())).size,16);
  actor.userData.la.rotation.x=.24;
  for(let score=15;score>=0;score--){
    art.outfit(actor,score);
    assert.deepEqual(garments(actor).map(p=>p.geometry.id),seen[score]);
    assert.equal(actor.userData.la.rotation.x,.24);
  }
});

test('the walking sole stays above ground and inside the player radius, including the longest stride',()=>{
  const source=readFileSync(new URL('../world3d.js',import.meta.url),'utf8');
  const sync=vm.runInNewContext('('+source.slice(source.indexOf('  function syncChar('),source.indexOf('  function jwdCharacter('))+')',
    {bridge:{stationElevation:()=>0},X:x=>x*.02,Z:y=>y*.02});
  const actor=playerRig(),player={x:0,y:0};
  const vertex=new T.Vector3();
  for(let score=0;score<=15;score++){
    art.outfit(actor,score);
    for(let i=0;i<=12;i++){
      const step=.2;
      actor.userData.walkPhase=i*Math.PI/6-step*.13;
      actor.userData.worldX=player.x;actor.userData.worldY=player.y-step;
      sync(actor,player);
      actor.updateMatrixWorld(true);
      for(const foot of [actor.userData.ll,actor.userData.rl]){
        const mesh=foot.children[0],points=mesh.geometry.attributes.position;
        let min=Infinity,max=0;
        for(let j=0;j<points.count;j++){
          vertex.fromBufferAttribute(points,j).applyMatrix4(mesh.matrixWorld);
          min=Math.min(min,vertex.y);max=Math.max(max,Math.hypot(vertex.x,vertex.z));
        }
        assert.ok(Math.abs(min)<1e-6,'sole '+min);
        assert.ok(max<=.32,'extended foot '+max);
      }
      const total=new T.Box3().setFromObject(actor,true);
      assert.ok(total.min.x>=-.7&&total.max.x<=.7&&total.max.y<1.78,'clear doorway');
    }
  }
});

test('paint projection reuses UVs, respects original positions and separates regional finishes',()=>{
  const kit=createStreetArt(T,testCanvas);
  const geometry=new T.BoxGeometry(1,1,2),original=geometry.attributes.position.array.slice();
  geometry.deleteAttribute('uv');
  const paint=kind=>{
    const m=new T.MeshStandardMaterial();
    kit.enamel({geometry},m,{kind,color:'#f0deb2'});
    return m.map;
  };
  const first=paint('beetle'),uv=geometry.attributes.uv;
  assert.equal(first,paint('beetle'));
  assert.notEqual(first,paint('trabant'));
  assert.equal(uv,geometry.attributes.uv);
  assert.ok(uv.array.every(x=>x>=0&&x<=1));
  assert.deepEqual(original,geometry.attributes.position.array);
  kit.dispose();
});

test('bare shop and municipal windows reflect the same sky without touching authored maps or UVs',()=>{
  const kit=createStreetArt(T,testCanvas);
  const mesh=name=>{
    const obj=new T.Mesh(new T.BoxGeometry(1,2,3),new T.MeshStandardMaterial());
    obj.material.name=name;obj.geometry.deleteAttribute('uv');return obj;
  };
  for(const [name,kind] of [['glass','glass'],['window-glass','glass'],['concrete','plaster'],['slate','iron'],['pale-wood','wood'],['towel-red','cloth']]){
    const obj=mesh(name),copy=obj.clone(),other=mesh(name);
    copy.material=obj.material.clone();other.material=obj.material;
    const points=obj.geometry.attributes.position.array.slice();
    kit.weather(obj,true);
    const uv=obj.geometry.attributes.uv;
    for(const node of [copy,other,obj]){
      kit.weather(node,true);
      assert.equal(node.material.map,kit.surface(kind),name);
      assert.ok(node.geometry.attributes.uv.array.every(Number.isFinite));
      assert.deepEqual(node.geometry.attributes.position.array,points);
    }
    assert.equal(obj.geometry.attributes.uv,uv);
  }
  const textured=mesh('glass'),mapped=mesh('wood'),light=mesh('lamp-glass');
  const authored=textured.material.map=new T.Texture();
  mapped.geometry=new T.BoxGeometry();
  for(const node of [textured,mapped,light])kit.weather(node,true);
  assert.equal(textured.material.map,authored);
  assert.equal(mapped.material.map,null);assert.equal(light.material.map,null);
  kit.dispose();
});

test('street paint is cached and released and the print and brush regions never overlap',()=>{
  const kit=createStreetArt(T,testCanvas);
  const released=[],kinds=['asphalt','paving','yard','grass','contact','glass','wood','plaster','iron','cloth','paper','lacquer','clay'];
  for(const name of kinds){
    const map=kit.surface(name);
    assert.equal(map,kit.surface(name));
    assert.equal(map.colorSpace,T.SRGBColorSpace);
    map.addEventListener('dispose',()=>released.push(name));
  }
  const mesh=kit.lawn(true),uv=mesh.geometry.attributes.uv;
  assert.equal(mesh.material.map.image.width,1024);
  const swatch=i=>uv.getX(i)>.75||uv.getY(i)<.25;
  let prints=0;
  for(let i=0;i<mesh.geometry.index.count;i+=3){
    const tri=[0,1,2].map(n=>swatch(mesh.geometry.index.getX(i+n)));
    assert.ok(tri.every(v=>v===tri[0]));
    if(!tri[0])prints++;
  }
  assert.equal(prints,8,'two lines, both faces, two triangles per line');
  kit.dispose();
  assert.deepEqual(released.sort(),kinds.sort());
});

test('garden watchmen, upright and fallen dwarves share print and collision bounds',()=>{
  for(const blue of [false,true]){
    const bed=art.lawn(blue),box=inspect(bed);
    assert.ok(box.min.y===0&&box.max.y<=1.14);
    for(const k of ['min','max']){
      assert.ok(Math.abs(box[k].x)<=.82&&Math.abs(box[k].z)<=.24);
    }
    assert.equal(bed.geometry,art.lawn(blue).geometry);
    const dwarf=inspect(art.gnome(blue));
    assert.deepEqual(dwarf.min.toArray(),[-.5,0,-.5]);
    assert.deepEqual(dwarf.max.toArray(),[.5,1,.5]);
  }
});

test('trim touches each exported canopy and bands encircle the streetlamp shaft',()=>{
  for(const [name,material] of [['municipal-office','dark-stone'],['brick-utility','painted-metal'],
    ['neighborhood-shop','muted-green'],['streetlamp','galvanized-steel']]){
    const file=readFileSync(new URL('../assets/models/city-kit/'+name+'.glb',import.meta.url));
    const data=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)).toString());
    const face=data.meshes[0].primitives.find(p=>data.materials[p.material].name===material);
    const bounds=data.accessors[face.attributes.POSITION],root=new T.Group();
    if(name==='streetlamp')art.dress(root,name);
    else art.facade(root,name,'test');
    const box=new T.Box3().setFromObject(root,true);
    if(name==='streetlamp'){
      assert.ok(Math.abs(box.min.z-bounds.min[2])<.005);
      assert.ok(Math.abs(box.max.z-bounds.min[2]-.146)<.005);
    }else{
      assert.ok(box.max.z>=bounds.max[2]&&box.max.z-bounds.max[2]<.03,name);
    }
  }
});

test('all solid beds and allotment sheds fit their grass and keep doors and paths clear',()=>{
  const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
  const line=prefix=>game.split('\n').find(row=>row.startsWith(prefix));
  const slice=(a,b)=>game.slice(game.indexOf(a),game.indexOf(b,game.indexOf(a)));
  const ctx=vm.createContext({window,parkingSurvey:survey,GermanyBuildings:buildingData,stations:[],crossings:[],faxBillboardPool:[]});
  vm.runInContext(readFileSync(new URL('../goerlitzer-park.js',import.meta.url),'utf8'),ctx);
  const city=game.match(/CITY=\{w:\d+,h:[^}]+\},RAIL_GUTTER=\d+,WORLD=\{[^;]+\}/)[0];
  const layout=vm.runInContext([
    'const '+city+';',line('const offsetWorldPoint='),line('const horizontalRoads='),line('const verticalRoads='),
    line('const roads='),line('const SIDEWALK_WIDTH='),line('const policeGarden='),line('const policePath='),
    line('const schreber='),'const goerlitzerPark=window.GoerlitzerPark;',
    slice('const props=[','const aliceDumpster='),slice('const buildings=','const missions='),
    '({props,buildings,walkways,roads,grassAreas,trees,policeGarden,policePath,schreber})'
  ].join('\n'),ctx);
  const {props,buildings,walkways,roads,grassAreas,trees,policeGarden,policePath,schreber}=layout;
  const beds=props.filter(p=>p.asset==='beet'),sheds=props.filter(p=>p.asset==='gartenlaube');
  assert.equal(beds.length,42);assert.equal(sheds.length,10);
  // Match the loader's uniform fit before adding the local shed details.
  // A barrel can clear the wall but still project past the collision rectangle.
  const file=readFileSync(new URL('../assets/models/city-kit/garden-shed.glb',import.meta.url));
  const glb=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)).toString());
  const bounds=new T.Box3(),shed=new T.Group();
  for(const primitive of glb.meshes[0].primitives){
    const {min,max}=glb.accessors[primitive.attributes.POSITION];
    bounds.expandByPoint(new T.Vector3(...min));bounds.expandByPoint(new T.Vector3(...max));
  }
  const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
  art.dress(shed,'garden-shed');
  for(const {id,collisionRect:r,h} of sheds){
    const fit=Math.min(r.w/size.x,h/size.y,r.h/size.z);
    shed.scale.setScalar(fit);shed.position.set(-center.x*fit,-bounds.min.y*fit,-center.z*fit);
    const box=new T.Box3().setFromObject(shed,true);
    for(const side of ['min','max']){
      assert.ok(Math.abs(box[side].x)<=r.w/2+.01,id+' width');
      assert.ok(Math.abs(box[side].z)<=r.h/2+.01,id+' depth');
    }
    assert.ok(box.min.y>=-.01&&box.max.y<=h+.01,id+' height');
  }
  const inside=(r,p)=>p.x>=r.x&&p.x+p.w<=r.x+r.w&&p.y>=r.y&&p.y+p.h<=r.y+r.h;
  for(const r of [...window.JwdGardens.lots,policeGarden,schreber])assert.ok(beds.some(p=>inside(r,p.collisionRect)));
  const distance=(r,x,y)=>Math.hypot(Math.max(0,r.x-x,x-r.x-r.w),Math.max(0,r.y-y,y-r.y-r.h));
  for(const p of survey.props.filter(o=>o.asset==='jwd-gnome')){
    const radius=vm.runInNewContext('('+slice('function propRadius(p){','// Authored prop dimensions')+')')(p);
    for(const path of walkways)assert.ok(distance(path,p.x,p.y)>=radius,p.id+' touches a path');
  }
  for(const p of [...beds,...sheds]){
    const r=p.collisionRect;
    assert.ok([...grassAreas,policeGarden,schreber].some(g=>inside(g,r)),p.id+' fits its lawn');
    for(const b of buildings)assert.ok(distance(r,b.doorX,b.doorY)>=32,p.id+' near '+b.id);
    for(const t of trees)assert.ok(distance(r,t.x,t.y)>=38,p.id+' tree');
    for(const other of [...walkways,...roads,...buildings,...props.filter(o=>o!==p&&o.collisionRect).map(o=>o.collisionRect)]){
      assert.ok(r.x+r.w<=other.x||other.x+other.w<=r.x||r.y+r.h<=other.y||other.y+other.h<=r.y,p.id+' intersects '+JSON.stringify(other));
    }
    for(let i=0;i<=600;i++){
      const t=i/600,{x1,y1,x2,y2,width}=policePath;
      assert.ok(distance(r,x1+t*(x2-x1),y1+t*(y2-y1))>=width/2,p.id+' diagonal path');
    }
  }
});
