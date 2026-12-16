import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as T from '../assets/vendor/three/0.186.0/build/three.core.js';
import survey from '../parking-survey.js';
import {createStreetArt} from '../stadtmobiliar.js';

const window={};
vm.runInNewContext(readFileSync(new URL('../jwd-gardens.js',import.meta.url),'utf8'),{window});
const art=createStreetArt(T,()=>({getContext:()=>({fillRect(){},fillText(){},strokeRect(){}})}));
function inspect(mesh){
  const g=mesh.geometry;
  assert.ok(g.index.count/3<4000,mesh.name);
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

test('satchel, comb-over, hands and shoes preserve body height and articulated joints',()=>{
  const root=new T.Group();
  for(const [name,x,y] of [['la',-.27,.76],['ra',.27,.76],['ll',-.1,.27],['rl',.1,.27]]){
    const joint=root.userData[name]=new T.Group();joint.position.set(x,y,0);root.add(joint);
  }
  art.outfit(root);
  for(const joint of Object.values(root.userData))assert.equal(joint.children.length,1);
  const box=new T.Box3().setFromObject(root,true);
  assert.ok(Math.abs(box.min.y)<1e-5 && Math.abs(box.max.y-1.5)<1e-5);
});

test('paint projection reuses UVs, respects original positions and separates regional finishes',()=>{
  const kit=createStreetArt(T,()=>({getContext:()=>({fillRect(){},fillText(){},arc(){},beginPath(){},fill(){}})}));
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
