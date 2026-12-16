import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as T from '../assets/vendor/three/0.186.0/build/three.module.min.js';
import {citySpriteFacing,createBillboardGroundProjector} from '../billboard-ground.js';

test('city paint faces the eye with at most 45 degrees between its normal and the sightline',()=>{
 const camera=new T.PerspectiveCamera(48,2,.1,150),foot=new T.Vector3(3,2,-7);
 camera.rotation.set(-.42,.3,.1,'YXZ');
 for(const degrees of [0,20,35,44.99,45,45.01,56,67,80,90]){
  const elevation=degrees*Math.PI/180;
  for(let i=0;i<24;i++){
   const yaw=i*Math.PI/12;
   const sightline=new T.Vector3(Math.sin(yaw)*Math.cos(elevation),Math.sin(elevation),Math.cos(yaw)*Math.cos(elevation));
   camera.position.copy(foot).addScaledVector(sightline,12);
   for(const full of [false,true]){
    const r=citySpriteFacing(camera,foot,full);
    const normal=new T.Vector3(0,0,1).applyQuaternion(r);
    assert.ok(normal.dot(sightline)>=Math.SQRT1_2-1e-10);
    if(degrees<90)assert.ok(normal.clone().setY(0).normalize().distanceTo(sightline.clone().setY(0).normalize())<1e-9);
    if(full)assert.ok(normal.distanceTo(sightline)<1e-9);
    if(!full&&degrees<=45)assert.ok(Math.abs(normal.y)<1e-10);
   }
  }
 }
});

test('painted feet project to pavement without changing their camera silhouette',()=>{
 const project=createBillboardGroundProjector(T),camera=new T.PerspectiveCamera(48,1.6,.1,150);
 camera.position.set(0,11.5,14);camera.lookAt(0,1,-2.7);camera.updateMatrixWorld();
 const geometry=new T.PlaneGeometry(1.47,2.35,1,32),mesh=new T.Mesh(geometry);
 mesh.quaternion.copy(camera.quaternion);mesh.position.set(0,0,0).add(new T.Vector3(0,.97,0).applyQuaternion(mesh.quaternion));mesh.updateMatrixWorld(true);
 const source=Float32Array.from(geometry.attributes.position.array),before=[];
 for(let i=0;i<geometry.attributes.position.count;i++)before.push(new T.Vector3().fromArray(source,i*3).applyMatrix4(mesh.matrixWorld));
 assert(before.some(point=>point.y<0),'fixture contains painted depth below the old flat pivot');
 project(mesh,camera,.012);
 for(let i=0;i<geometry.attributes.position.count;i++){
  const actual=new T.Vector3().fromBufferAttribute(geometry.attributes.position,i).applyMatrix4(mesh.matrixWorld);
  assert(actual.y>=.012-1e-6,'no projected geometry lies beneath pavement');
  const expected=before[i].clone().project(camera),screen=actual.clone().project(camera);
  assert(Math.hypot(screen.x-expected.x,screen.y-expected.y)<1e-6,'projection follows the same camera ray');
 }
 const once=Float32Array.from(geometry.attributes.position.array);project(mesh,camera,.012);
 assert.deepEqual(geometry.attributes.position.array,once,'successive frames do not accumulate deformation');
 mesh.position.y+=3;project(mesh,camera,.012);
 assert.deepEqual(geometry.attributes.position.array,source,'clear elevated geometry restores exact source vertices');
 geometry.dispose();mesh.material.dispose();
});
