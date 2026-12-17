import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../assets/vendor/three/0.186.0/build/three.module.min.js';
import {readFileSync} from 'node:fs';
import {createStreetPortraitDisplay,portraitPath} from '../street-character-portrait.js';

function fixture(){
 const image={style:{opacity:'.7'}},children=[],writes=[];
 const frame={clientWidth:120,ownerDocument:{createElement(){return{style:{},dataset:{},setAttribute(){},getContext(){return{createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h}),putImageData:data=>writes.push(data.data.slice())}},remove(){children.splice(children.indexOf(this),1);this.parentNode=null}}}},appendChild(node){children.push(node);node.parentNode=this}};
 const state={target:{original:true},viewport:new THREE.Vector4(3,4,900,700),scissor:new THREE.Vector4(5,6,80,90),test:true,color:new THREE.Color('#abcdef'),alpha:.6};
 const before={...state,viewport:state.viewport.clone(),scissor:state.scissor.clone(),color:state.color.clone()};
 const draws=[],targets=[];
 const renderer={autoClear:false,info:{autoReset:true},getRenderTarget:()=>state.target,setRenderTarget(v){state.target=v;if(v?.isRenderTarget&&!targets.includes(v)){targets.push(v);v.disposals=0;v.addEventListener('dispose',()=>v.disposals++)}},getViewport:v=>v.copy(state.viewport),setViewport(...v){state.viewport.copy(v.length===1?v[0]:new THREE.Vector4(...v))},getScissor:v=>v.copy(state.scissor),setScissor:v=>state.scissor.copy(v),getScissorTest:()=>state.test,setScissorTest:v=>state.test=v,getClearColor:v=>v.copy(state.color),getClearAlpha:()=>state.alpha,setClearColor(c,a){state.color.set(c);state.alpha=a},
  render(scene,camera){if(this.fail)throw Error('GPU lost');const mesh=scene.children[0];draws.push({geometry:mesh.geometry,material:mesh.material,camera,opening:mesh.material.userData.opening})},
  readRenderTargetPixels(target,x,y,w,h,data){for(let row=0;row<h;row++)for(let col=0;col<w;col++){const i=(row*w+col)*4;data[i]=row===0?255:0;data[i+2]=row===h-1?255:0;data[i+3]=255}}
 };
 const geometry=new THREE.PlaneGeometry(1.6,2),material=new THREE.MeshBasicMaterial({map:new THREE.Texture({width:128,height:160})}),mesh=new THREE.Mesh(geometry,material);mesh.position.set(9,4,12);mesh.rotation.y=.8;
 const actor={id:'actual-gisela'},display=createStreetPortraitDisplay({THREE,renderer,frame,image});
 return{image,frame,children,writes,state,before,renderer,draws,targets,mesh,actor,display};
}

test('live portrait samples the actual mesh material/UV and restores the shared renderer completely',()=>{
 const f=fixture(),transform=f.mesh.matrix.clone(),position=f.mesh.position.clone();
 f.mesh.material.userData.opening=.7;
 assert.equal(f.display.update(f.mesh,f.actor,0),true);assert.equal(f.children.length,1);assert.equal(f.draws.length,1);
 assert.equal(f.draws[0].geometry,f.mesh.geometry);assert.equal(f.draws[0].material,f.mesh.material);assert.equal(f.draws[0].opening,.7);
 assert.deepEqual(f.mesh.position,position);assert.deepEqual(f.mesh.matrix,transform);
 for(const key of ['target','test','alpha'])assert.equal(f.state[key],f.before[key]);
 for(const key of ['viewport','scissor','color'])assert.deepEqual(f.state[key],f.before[key]);
 assert.equal(f.renderer.autoClear,false);assert.equal(f.renderer.info.autoReset,true);
 assert.equal(f.image.style.opacity,'0');assert.equal(f.children[0].dataset.actor,f.actor.id);
 assert.deepEqual([...f.writes[0].slice(0,4)],[0,0,255,255],'readback is flipped from GPU bottom-up');
 f.display.dispose();
});

test('bounded sampling uses the current source after pause-sized gaps and actor replacement, without owning shared resources',()=>{
 const f=fixture();let geometryDisposals=0,materialDisposals=0;f.mesh.geometry.addEventListener('dispose',()=>geometryDisposals++);f.mesh.material.addEventListener('dispose',()=>materialDisposals++);
 f.display.update(f.mesh,f.actor,0);f.mesh.material.userData.opening=.2;f.display.update(f.mesh,f.actor,.01);assert.equal(f.draws.length,1);
 f.display.update(f.mesh,f.actor,9);assert.equal(f.draws.at(-1).opening,.2);assert.equal(f.draws.length,2);
 const next={id:'actual-heike'};f.display.update(f.mesh,next,9.001);assert.equal(f.children[0].dataset.actor,next.id);assert.equal(f.draws.length,3);
 f.display.update(null,null,10);assert.equal(f.children.length,0);assert.equal(f.image.style.opacity,'.7');assert(f.targets.every(t=>t.disposals===1));
 f.display.dispose();assert.equal(geometryDisposals,0);assert.equal(materialDisposals,0);
});

test('street conversations draw the original texture directly and leave the quiz canvas alone',()=>{
 const f=fixture(),display=createStreetPortraitDisplay({THREE,renderer:f.renderer});
 let depthClears=0;f.renderer.clearDepth=()=>depthClears++;
 const texture=new THREE.Texture({width:188,height:188}),detail={id:'crowd-brigitte-bueroklammer',texture,opening:.65};
 for(const [aspect,bottom] of [[16/9,1],[390/844,.84],[844/390,.66]]){
  assert.ok(display.update(f.mesh,f.actor,1,detail,{aspect,bottom,progress:1}));
  display.draw();
  const drawn=f.draws.at(-1),camera=drawn.camera;
  assert.equal(drawn.material.map,texture);assert.equal(drawn.material.userData.opening.value,.65);
  assert.ok(Math.abs(camera.right/camera.top-aspect)<1e-6);
  assert.ok(display.inspect().faceY>0&&display.inspect().faceY<bottom);
  assert.equal(f.targets.length,0);assert.equal(f.children.length,0);
  assert.equal(f.renderer.autoClear,false);assert.equal(f.renderer.info.autoReset,true);
 }
 assert.equal(depthClears,3);display.clear();assert.equal(display.inspect().active,false);
});

test('failed readback restores state, shows static fallback and cannot retry every frame',()=>{
 const f=fixture();f.renderer.fail=true;
 assert.equal(f.display.update(f.mesh,f.actor,0),false);assert.equal(f.display.inspect().failed,true);assert.equal(f.image.style.opacity,'.7');assert.equal(f.children.length,0);assert.equal(f.state.target,f.before.target);assert.deepEqual(f.state.viewport,f.before.viewport);
 const allocations=f.targets.length;f.display.update(f.mesh,f.actor,1);assert.equal(f.targets.length,allocations);
 f.display.update(null,null,2);f.renderer.fail=false;assert.equal(f.display.update(f.mesh,f.actor,3),true);
 f.display.dispose();f.display.dispose();assert(f.targets.every(t=>t.disposals===1));
});

test('sRGB target pixels are unassociated in linear light before straight-alpha ImageData',()=>{
 const f=fixture();
 f.renderer.readRenderTargetPixels=(_target,_x,_y,_w,_h,data)=>{
  for(let i=0;i<data.length;i+=4)data.set([64,32,16,128],i);
 };
 f.display.update(f.mesh,f.actor,0);
 assert.deepEqual([...f.writes[0].slice(0,4)],[90,47,26,128]);
 f.display.dispose();
});

test('each registered street speaker resolves to its own detailed source',()=>{
 const {characters}=JSON.parse(readFileSync('assets/characters/street/manifest.json','utf8'));
 const residents=Object.keys(characters).filter(id=>!['spieler-hans-peter-mustermann','polizei-heinrich-wachtmeister'].includes(id));
 const portraits=new Set();
 for(const id of [...residents,'child','patrol-male','patrol-female','towelMan','towelWoman']){
  const path=portraitPath(id);
  assert.ok(path&&!portraits.has(path),id);
  portraits.add(path);
  const bytes=readFileSync(path);
  assert.equal(bytes.toString('ascii',8,12),'WEBP',id);
 }
 assert.equal(portraitPath('unregistered'),null);
});

test('a slow neighbor load never enlarges a blank silhouette, whichever painting arrives first',()=>{
 const f=fixture(),shot={aspect:1.5,bottom:.8,progress:1};
 const detail={id:'swabian',texture:new THREE.Texture()};
 const placeholder=f.mesh.clone();
 placeholder.userData.personFallback=true;
 assert.equal(f.display.update(placeholder,f.actor,0,detail,shot),false);
 assert.equal(f.display.inspect().active,false);
 f.mesh.userData.neighborPaint=true;
 assert.ok(f.display.update(f.mesh,f.actor,1,detail,shot));
 assert.equal(f.display.inspect().detail,'live');
 assert.equal(f.display.update(placeholder,f.actor,2,detail,shot),false);
 assert.equal(f.display.inspect().active,false);
 detail.texture.image={width:448,height:736};
 assert.ok(f.display.update(placeholder,f.actor,3,detail,shot));
 assert.equal(f.display.inspect().detail,'swabian');
 f.display.dispose();
});

test('delayed detail picks up the speaker clock and never takes ownership of a source texture',()=>{
 const f=fixture(),id='stadt-monika-zebra',texture=new THREE.Texture();
 let disposed=0;
 texture.addEventListener('dispose',()=>disposed++);
 assert.ok(f.display.update(f.mesh,f.actor,0,{id,texture,opening:.2}));
 assert.equal(f.children[0].dataset.detail,'live');
 texture.image={width:179,height:179};
 assert.ok(f.display.update(f.mesh,f.actor,1,{id,texture,opening:.7}));
 const drawn=f.draws.at(-1);
 assert.equal(f.children[0].dataset.detail,id);
 assert.equal(drawn.material.map,texture);
 assert.equal(drawn.material.userData.opening.value,.7);
 f.display.update(f.mesh,f.actor,2,{id,texture});
 assert.equal(drawn.material.userData.opening.value,0);
 f.display.clear();assert.equal(disposed,0);assert.equal(f.children.length,0);
});
