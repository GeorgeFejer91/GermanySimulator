import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../assets/vendor/three/0.186.0/build/three.module.min.js';
import {createCityDaylight} from '../city-daylight.js';

test('city warms at sunset, lights windows and preserves the two-light budget',()=>{
 const scene=new T.Scene(),sky=createCityDaylight(T,scene);
 const view=()=>[scene.background.getHex(),scene.children[0].intensity,scene.children[1].intensity];
 const noon=view(),bulb=new T.MeshStandardMaterial();
 assert.equal(scene.children.length,2);
 sky.lamp(bulb);assert.equal(bulb.emissiveIntensity,0);
 sky.sync(360);assert.notDeepEqual(view(),noon);
 sky.sync(420);assert.deepEqual(view(),noon);
 sky.sync(1050);assert.deepEqual(view(),noon);
 sky.sync(1095);const amber=view();assert.notDeepEqual(amber,noon);
 assert.ok(bulb.emissiveIntensity>0&&bulb.emissiveIntensity<1.45);
 sky.sync(1140);const night=view();assert.notDeepEqual(night,amber);
 assert.equal(bulb.emissiveIntensity,1.45);
 const window=new T.MeshStandardMaterial();sky.window(window);assert.equal(window.emissiveIntensity,.42);
 sky.sync(1320);assert.deepEqual(view(),night);
 assert.ok(scene.fog.color.equals(scene.background));
 sky.sync(690);assert.deepEqual(view(),noon);assert.equal(window.emissiveIntensity,0);
 sky.sync(undefined);assert.deepEqual(view(),noon);
});
test('the same clock minute has the same light after travel or instant early close',()=>{
 const scene=new T.Scene(),sky=createCityDaylight(T,scene);sky.sync(1110);
 const color=scene.background.clone(),sun=scene.children[1].position.clone();
 for(let i=360;i<=1110;i++)sky.sync(i);
 assert.ok(scene.background.equals(color));assert.ok(scene.children[1].position.equals(sun));
 assert.equal(scene.children.length,2);
});
