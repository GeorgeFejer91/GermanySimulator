// Pack the four approved action keys at four times the patrol atlas resolution.
// Use the original per-key shoe anchors from the patrol motion build.
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';

const spec=JSON.parse(readFileSync('assets/sprite-sources/police/adult-motion.json'));
const out='assets/characters/closeups';
mkdirSync(out,{recursive:true});
const sha=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const receipts={};
for(const id of ['patrol-male','patrol-female']){
 const keys=spec.characters[id].actions;
 assert.equal(keys.length,4);
 const {source,sourceSha256}=keys[0];
 assert.equal(sha(source),sourceSha256);
 const ops=['[0:v]format=rgba,split=4[a][b][c][d]'];
 for(const [i,key] of keys.entries()){
  assert.equal(key.source,source);
  const [l,t,r,b]=key.component_bounds;
  const [x,y]=key.source_pivot;
  // Include the native antialiased edge. Resample in associated alpha.
  const scale=key.scale*1.25;
  const w=Math.round((r-l+6)*scale),h=Math.round((b-t+6)*scale);
  const dx=Math.round(320-(x-l+3)*scale),dy=Math.round(590-(y-t+3)*scale);
  assert.ok(dx>2&&dy>2&&dx+w<638&&dy+h<766);
  ops.push('['+'abcd'[i]+']crop='+(r-l+6)+':'+(b-t+6)+':'+(l-3)+':'+(t-3)+
   ',format=gbrap,premultiply=inplace=1,scale='+w+':'+h+':flags=lanczos,format=gbrap,unpremultiply=inplace=1,'+
   'format=rgba,pad=640:768:'+dx+':'+dy+':color=black@0[p'+i+']');
 }
 ops.push('[p0][p1][p2][p3]xstack=inputs=4:layout=0_0|640_0|0_768|640_768[out]');
 const path=out+'/'+id+'.webp';
 execFileSync('ffmpeg',['-v','error','-y','-i',source,'-filter_complex',ops.join(';'),'-map','[out]',
  '-frames:v','1','-c:v','libwebp','-quality','96','-compression_level','6',path]);
 // Independently decode the result with Pillow, as in the patrol source checks.
 const rgba=execFileSync('python',['-c','import sys;from PIL import Image;sys.stdout.buffer.write(Image.open(sys.argv[1]).tobytes())',path],{maxBuffer:9e6});
 assert.equal(rgba.length,1280*1536*4);
 const bounds=[];
 for(let i=0;i<4;i++){
  let left=640,top=768,right=0,bottom=0;
  for(let y=0;y<768;y++)for(let x=0;x<640;x++){
   const alpha=rgba[4*((y+(i>>1)*768)*1280+x+(i%2)*640)+3];
   if(alpha<20)continue;
   left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
  }
  assert.ok(left>4&&right<636&&Math.abs(bottom-590)<=2&&Math.abs(top-90)<=2);
  bounds.push([left,top,right,bottom]);
 }
 receipts[id]={source,sourceSha256,sha256:sha(path),bytes:readFileSync(path).length,bounds};
 console.log(id,receipts[id].bytes,bounds);
}
writeFileSync(out+'/patrol.json',JSON.stringify(receipts,null,2)+'\n');

// Reproject the existing square and lip anchors back to the full painting.
// The first portrait pack cropped these entries after the walking sheet resize.
const portraits='assets/characters/portraits';
const table=readFileSync(portraits+'/README.md','utf8');
const registered=table.split('\n').filter(line=>line.startsWith('| ')&&line.includes('/registered/down.png |'));
assert.equal(registered.length,13);
for(const row of registered){
 const [,id,file,x,y,side]=row.split('|').map(s=>s.trim());
 const reg=JSON.parse(readFileSync(file.replace('registered/down.png','registration.json')));
 const down=reg.views.down,source=down.source||reg.raw;
 const [ox,oy]=down.workingOrigin,scale=down.sourcePivot[1]/(472-oy);
 const [left,top,size]=[(x-ox)*scale,(y-oy)*scale,side*scale].map(Math.round);
 assert.ok(left>=0&&top>=-12&&size>Number(side),id);
 const filter='format=rgba,pad=iw:ih+12:0:12:color=black@0,crop='+size+':'+size+':'+left+':'+(top+12)+':exact=1';
 execFileSync('ffmpeg',['-v','error','-y','-i',source,'-vf',filter,
  '-frames:v','1','-c:v','libwebp','-quality','97','-compression_level','5',portraits+'/'+id+'.webp']);
 console.log(id,source,left,top,size);
}
