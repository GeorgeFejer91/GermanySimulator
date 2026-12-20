// Render the shipped close-up paints through the same Three.js mouth shader.
// Contact sheets support visual review. This fixture isolates the mouth from
// the game camera. Use check-speakers for actual pose and texture selection.
import {installedPlaywright,chromiumExecutable,serveDirectory} from './browser-harness.mjs';
import {silenceBrowserAudio} from './browser-diagnostics.mjs';
import {mkdirSync,writeFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const root=process.argv[2]||'output/site',out='output/closeup-speech';
mkdirSync(out,{recursive:true});
const ids=readdirSync(join(root,'assets/characters/street/detail')).filter(n=>n.endsWith('.webp')).map(n=>n.slice(0,-5));
const cases=ids.map(id=>[id,0,'./assets/characters/street/detail/'+id+'.webp']);
for(const id of ['patrol-female','patrol-male'])for(let k=0;k<4;k++)cases.push([id,k,'./assets/characters/closeups/'+id+'.webp']);
const {chromium}=installedPlaywright(),server=await serveDirectory(root);
const browser=await chromium.launch({executablePath:chromiumExecutable(chromium),headless:true,args:['--mute-audio','--enable-unsafe-swiftshader']});
const errors=[],results=[];
try{
 const page=await browser.newPage();
 await page.addInitScript(silenceBrowserAudio);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route(server.url+'/',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}));
 await page.goto(server.url);
 await page.evaluate(async()=>{
  const T=await import('./assets/vendor/three/0.186.0/build/three.module.min.js');
  const {closeupMouth}=await import('./closeup-mouths.js');
  const {attachStreetCharacterMouth}=await import('./street-character-mouth.js');
  const {installSpriteDepth}=await import('./sprite-depth.js');
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,10);
  camera.position.z=2;
  const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true});
  renderer.setSize(196,100);
  const material=new T.MeshBasicMaterial({transparent:true,alphaTest:.08,premultipliedAlpha:true});
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material);
  installSpriteDepth(T,mesh,[0,-1,0]);
  const mouth=attachStreetCharacterMouth(T,material);
  scene.add(mesh);
  const shapes=[null,[0,0,0,0],[1,0,0,0],[.65,0,1,0],[.65,1,0,0],[.16,.12,0,1]];
  window.batch=async records=>{
   const sheet=document.createElement('canvas'),rows=[];
   sheet.width=196*6;sheet.height=records.length*124;
   const ctx=sheet.getContext('2d',{willReadFrequently:true});
   ctx.fillStyle='white';ctx.fillRect(0,0,sheet.width,sheet.height);
   ctx.font='15px monospace';ctx.fillStyle='black';
   for(const [j,[id,key,file]] of records.entries()){
    const texture=await new T.TextureLoader().loadAsync(file),{width:w,height:h}=texture.image;
    texture.colorSpace=T.SRGBColorSpace;texture.premultiplyAlpha=true;
    texture.generateMipmaps=false;texture.minFilter=texture.magFilter=T.LinearFilter;
    if(id==='alice')material.defines={...material.defines,PAINTED_CAVITY:1};
    else delete material.defines?.PAINTED_CAVITY;
    material.needsUpdate=true;
    material.map=texture;
    const registration=closeupMouth(id,key),[x,y]=registration.rect,rx=registration.axes[0];
    const scale=Math.min(5,60/rx),uv=mesh.geometry.attributes.uv;
    for(let i=0;i<4;i++)uv.setXY(i,x+(i%2?98:-98)/(w*scale),y+(i<2?50:-50)/(h*scale));
    uv.needsUpdate=true;
    const top=j*124;
    ctx.fillText(id+'  '+key+'     original / closed / open / round / wide / bite',4,top+18);
    let baseline,closure;const changes=[];
    for(const [index,shape] of shapes.entries()){
     mouth.sync({texture,registration,opening:shape,speaking:!!shape});
     renderer.render(scene,camera);
     ctx.drawImage(renderer.domElement,index*196,top+24);
     const pixels=ctx.getImageData(index*196,top+24,196,100).data;
     if(!index)baseline=pixels;
     if(index===1)closure=pixels;
     const reference=index>1?closure:baseline;
     let changed=0;
     for(let i=0;i<pixels.length;i+=4)if(Math.abs(pixels[i]-reference[i])+Math.abs(pixels[i+1]-reference[i+1])+Math.abs(pixels[i+2]-reference[i+2])>12)changed++;
     changes.push(changed);
    }
    rows.push({id,key,w,h,x:x*w,y:(1-y)*h,changes});
    texture.dispose();
   }
   return {png:sheet.toDataURL(),rows};
  };
 });
 for(let i=0;i<cases.length;i+=10){
  const {png,rows}=await page.evaluate(records=>batch(records),cases.slice(i,i+10));
  writeFileSync(join(out,'mouths-'+i+'.png'),Buffer.from(png.split(',')[1],'base64'));
  results.push(...rows);
 }
 assert.deepEqual(errors,[]);
 assert.equal(results.length,58);
 for(const row of results){
  assert.equal(row.changes[1]>0,row.id==='alice',row.id+' source closure');
  assert.ok(row.changes.slice(2).every(n=>n>20),row.id+' changes '+row.changes);
 }
 console.log(results.length,'painted cells checked');
}finally{
 writeFileSync(join(out,'report.json'),JSON.stringify({results,errors},null,2));
 await browser.close();await server.close();
}
