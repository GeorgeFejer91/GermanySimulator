import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import catalogue from '../building-catalogue.js';
const directory=new URL('../assets/models/regional/',import.meta.url);
const models=JSON.parse(readFileSync(new URL('manifest.json',directory)));
const sites=catalogue.regionalStreets();

test('the 16 Länder are represented by single-draw Blender models with no external textures',()=>{
  assert.equal(new Set(Object.values(models).map(v=>v.state)).size,16);
  assert.deepEqual(new Set(sites.map(s=>s.model)),new Set(Object.keys(models)));
  let bytes=0;
  for(const [name,record] of Object.entries(models)){
    const data=readFileSync(new URL(name+'.glb',directory));
    assert.equal(data.length,record.bytes);
    assert.equal(createHash('sha256').update(data).digest('hex'),record.sha256);
    bytes+=data.length;
    const gltf=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)));
    assert.equal(gltf.nodes.length,1);
    assert.equal(gltf.meshes.length,1);
    assert.equal(gltf.meshes[0].primitives.length,1);
    assert.equal(gltf.images,undefined);
    assert.equal(gltf.buffers[0].uri,undefined);
    const p=gltf.meshes[0].primitives[0];
    assert.ok(p.attributes.COLOR_0!=null);
    assert.ok(gltf.accessors[p.indices].count/3<=3500);
    const {min,max}=gltf.accessors[p.attributes.POSITION],node=gltf.nodes[0];
    for(const [i,length] of record.dimensions.entries()){
      const extent=(max[i]-min[i])*node.scale[i]/32767;
      assert.ok(Math.abs(extent-length)<.002,name+' exported axis '+i);
    }
  }
  assert.ok(bytes<2000000,'keep the whole kit below 2 MB');
});

test('street frontage, roads, alley clearance and rotation respect the shared solid footprints',()=>{
  const offices=catalogue.createBuildings(560);
  assert.ok(sites.length>=70);
  assert.equal(new Set(sites.map(b=>b.id)).size,sites.length);
  for(const b of sites){
    assert.equal(b.interactive,false);
    const [w,h,d]=models[b.model].dimensions,s=b.height/h;
    assert.ok(Math.abs(b.w-s*(b.turn%2?d:w))<.001);
    assert.ok(Math.abs(b.h-s*(b.turn%2?w:d))<.001);
    for(const other of [...offices,...sites]){
      if(other===b)continue;
      const gap=Math.max(b.x-other.x-other.w,other.x-b.x-b.w,b.y-other.y-other.h,other.y-b.y-b.h);
      assert.ok(gap>=39.99,b.id+' beside '+other.id+' gap '+gap);
    }
  }
  for(const [left,right] of [[1610,1870],[2960,3180],[4960,5140],[6410,6630],[7910,8130],[9560,9740]]){
    assert.ok(sites.every(b=>b.x+b.w<=left-72||b.x>=right+72||b.y+b.h<=488));
    for(const y of [5100,5700,6200,6850]){
      assert.ok(sites.some(b=>b.y<=y&&b.y+b.h>=y&&Math.min(Math.abs(b.x-right),Math.abs(b.x+b.w-left))<240),left+' at '+y);
    }
  }
});
