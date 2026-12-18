import {expandStreetManifest} from '../street-manifest.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { registerStreetCharacterManifest, streetCharacterDetail, resolveStreetCharacter, advanceStreetAnimation, requestStreetReaction } from '../street-character-sprites.js';

const manifestText = await readFile(new URL('../assets/characters/street/manifest.json', import.meta.url), 'utf8');
const manifest = expandStreetManifest(JSON.parse(manifestText));
const entries = Object.entries(manifest.characters);
const motionFamilies = new Set(['stadt-klaus-dieter-klein','stadt-brigitte-mueller','stadt-wolfgang-schulz','stadt-ursula-neumann','stadt-manfred-din','stadt-irmgard-aktenstapel','stadt-guenther-tuev','stadt-hannelore-sparkasse','crowd-brigitte-bueroklammer','crowd-dietmar-din-norm','crowd-guenther-gartenzaun','crowd-hildegard-brotzeit','crowd-horst-hausordnung','crowd-waltraud-wartemarke','quiz-dietmar-schulz','quiz-gisela-becker','quiz-hartmut-keller','quiz-heike-hoffmann','quiz-sabine-krueger','stadt-ute-ruhe','crowd-baerbel-brezel','crowd-irmgard-aktenordner','stadt-karl-heinz-post','stadt-renate-termin']);

test('all forty-three installed standing sprites match shipped manifest hashes and literal identity aliases', async () => {
  assert(Buffer.byteLength(manifestText) <= 262144, 'canonical street metadata must fit the lazy loader budget');
  assert.equal(manifest.schemaVersion, 1);
  assert.equal(entries.length, 43);
  registerStreetCharacterManifest(manifest);
  const aliases = new Set();
  let encodedBytes = 0;
  for (const [id, person] of entries) {
    assert.equal(person.id, id);
    assert.equal(person.standingOnly, !motionFamilies.has(id));
    assert.deepEqual(person.cell, [128, 160]);
    assert.deepEqual(person.pivot, [64, id === 'crowd-irmgard-aktenordner' ? 148 : 150]);
    assert.ok(person.figureHeight >= 118 && person.figureHeight <= 138, id);
    const expectedStanding = id === 'crowd-guenther-gartenzaun' ? './assets/characters/residents/crowd-guenther-gartenzaun/delivery-v2/standing.webp' : id === 'quiz-dietmar-schulz' ? './assets/characters/residents/quiz-dietmar-schulz/delivery-v2/standing.webp' : id === 'crowd-waltraud-wartemarke' ? './assets/characters/residents/crowd-waltraud-wartemarke/delivery-v2/standing.webp' : id === 'crowd-horst-hausordnung' ? './assets/characters/residents/crowd-horst-hausordnung/delivery-v2/standing.webp' : id === 'crowd-dietmar-din-norm' ? './assets/characters/residents/crowd-dietmar-din-norm/delivery-v2/standing.webp' : id === 'stadt-ute-ruhe' ? './assets/characters/residents/stadt-ute-ruhe/delivery-v2/standing.webp' : id === 'crowd-baerbel-brezel' ? './assets/characters/residents/crowd-baerbel-brezel/delivery-v2/standing.webp' : id === 'crowd-hildegard-brotzeit' ? './assets/characters/residents/crowd-hildegard-brotzeit/delivery-v2/standing.webp' : id === 'stadt-guenther-tuev' ? './assets/characters/residents/stadt-guenther-tuev/delivery-v2/standing.webp' : id === 'crowd-irmgard-aktenordner' ? './assets/characters/street-speakers/crowd-irmgard-aktenordner/standing.webp' : id === 'stadt-hannelore-sparkasse' ? './assets/characters/residents/stadt-hannelore-sparkasse/delivery-v2/standing.webp' : id === 'quiz-gisela-becker' ? './assets/characters/street-speakers/quiz-gisela-becker/delivery-adult-v1/standing.webp' : id === 'stadt-karl-heinz-post' ? './assets/characters/residents/stadt-karl-heinz-post/delivery-v2/standing.webp' : id === 'quiz-sabine-krueger' ? './assets/characters/street-speakers/quiz-sabine-krueger/delivery-v2/standing.webp' : id === 'stadt-irmgard-aktenstapel' ? './assets/characters/residents/stadt-irmgard-aktenstapel/delivery-v2/standing.webp' : id === 'stadt-renate-termin' ? './assets/characters/residents/stadt-renate-termin/delivery-v2/standing.webp' : id === 'quiz-hartmut-keller' ? './assets/characters/street-speakers/quiz-hartmut-keller/delivery-adult-v1/standing.webp' : id === 'stadt-brigitte-mueller' ? './assets/characters/residents/stadt-brigitte-mueller/delivery-v2/standing.webp' : id === 'stadt-klaus-dieter-klein' ? './assets/characters/residents/stadt-klaus-dieter-klein/delivery-v2/standing.webp' : id === 'stadt-wolfgang-schulz' ? './assets/characters/residents/stadt-wolfgang-schulz/delivery-v2/standing.webp' : id === 'stadt-ursula-neumann' ? './assets/characters/residents/stadt-ursula-neumann/delivery-v2/standing.webp' : id === 'stadt-manfred-din' ? './assets/characters/residents/stadt-manfred-din/delivery-v2/standing.webp' : id === 'crowd-brigitte-bueroklammer' ? './assets/characters/street-speakers/crowd-brigitte-bueroklammer/delivery-v2/standing.webp' : `./assets/characters/street/${id}-standing.webp`;
    assert.equal(person.standing.file, expectedStanding);
    assert.equal(person.standing.width, 128);
    assert.equal(person.standing.height, 160);
    assert.equal(person.figureWorldHeight, ({'spieler-hans-peter-mustermann':1.5,'polizei-heinrich-wachtmeister':1.56,'jwd-ede-einbruch':1.6})[id] ?? 1.8);
    const bytes = await readFile(new URL('../' + expectedStanding.slice(2), import.meta.url));
    encodedBytes += bytes.length;
    assert.equal(createHash('sha256').update(bytes).digest('hex'), person.standing.sha256, id);
    for (const alias of person.aliases) {
      assert.equal(typeof alias, 'string');
      assert.ok(!alias.includes('$'));
      assert.ok(!aliases.has(alias), `duplicate alias ${alias}`);
      aliases.add(alias);
      assert.equal(resolveStreetCharacter({ id: alias }), id);
    }
  }
  assert.equal(encodedBytes, 510338);
  assert.equal(resolveStreetCharacter({ id: 'player-default' }), 'spieler-hans-peter-mustermann');
  assert.equal(resolveStreetCharacter({ voiceId: 'polizei-heinrich-wachtmeister', id: 'police-27' }), 'polizei-heinrich-wachtmeister');
  assert.equal(resolveStreetCharacter({ id: 'crowd-baerbel-brezel-7' }), null);
});

test('every active registered street speaker has a matching eight-times full-body cell',async()=>{
  const active=entries.filter(([id])=>!['spieler-hans-peter-mustermann','polizei-heinrich-wachtmeister','jwd-ede-einbruch'].includes(id));
  assert.equal(active.length,40);
  registerStreetCharacterManifest(manifest);
  const hashes=new Set();
  for(const [id,p] of active){
    const {file,width,height,sha256}=streetCharacterDetail(id);
    assert.deepEqual(streetCharacterDetail(id),manifest.details[id]);
    assert.ok(p.mouthPaint?.file||p.mouthPaint?.standing,id+' needs a registered mouth');
    assert.equal(file,'./assets/characters/street/detail/'+id+'.webp');
    assert.deepEqual([width,height],p.cell.map(n=>8*n));
    const bytes=await readFile(new URL('../'+file.slice(2),import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),sha256,id);
    assert.equal(bytes.toString('ascii',12,16),'VP8X');
    assert.deepEqual([bytes.readUIntLE(24,3)+1,bytes.readUIntLE(27,3)+1],[width,height],id);
    hashes.add(sha256);
  }
  assert.equal(hashes.size,active.length);
});

test('neighbors, beach visitors and featured cast ship matching front cells',async()=>{
  const groups=[
    [['heiko','inga','schwabingen','theodore'],1024,1536],
    [['towelMan','towelWoman','alice','merkel','bayern'],768,832],
    [['borderPourer'],896,896]
  ];
  for(const [ids,width,height] of groups)for(const id of ids){
    const bytes=await readFile(new URL('../assets/characters/street/detail/'+id+'.webp',import.meta.url));
    assert.equal(bytes.toString('ascii',12,16),'VP8X');
    assert.deepEqual([bytes.readUIntLE(24,3)+1,bytes.readUIntLE(27,3)+1],[width,height],id);
  }
});

test('all nine examiners can speak on their own standing and front-facing street frames',async()=>{
  const examiners=entries.filter(([id])=>id.startsWith('quiz-'));
  assert.equal(examiners.length,9);
  for(const [id,p] of examiners){
    assert.ok(p.mouthPaint?.file,id);
    const data=JSON.parse(await readFile(p.mouthPaint.file,'utf8'));
    assert.equal(data.sources.standing,p.standing.sha256,id);
    assert.ok(data.standing,id);
    const front=p.atlasMotion?.neutral;
    if(front)assert.ok(data.frames[front.row*p.grid[0]+front.col],id);
  }
});

test('shipped external street mouths fit the runtime fetch budget and match their registered digests', async () => {
  for (const [id, person] of entries) {
    if (!person.mouthPaint?.file) continue;
    const bytes = await readFile(new URL('../' + person.mouthPaint.file.slice(2), import.meta.url));
    assert(bytes.length <= 262144, `${id} mouth data exceeds the runtime 256 KiB budget`);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), person.mouthPaint.sha256, id);
  }
});

test('the planted atlas pilot preserves standing registration and ships both exact movement variants',async()=>{
  const person=manifest.characters['crowd-irmgard-aktenordner'];
  assert.deepEqual(entries.filter(([,value])=>!value.standingOnly).map(([id])=>id),[...motionFamilies]);
  assert.equal(person.atlasMotion.schemaVersion,1);assert.equal(person.motionRig,undefined);
  assert.deepEqual(person.grid,[21,17]);assert.deepEqual(person.atlasMotion.neutral,{row:0,col:18});
  assert.equal(person.strideDistance,22.16*1.8/2.77*136/person.figureHeight);
  for(const [index,direction] of ['down','right','up','left'].entries()){
    assert.equal(person.atlasMotion.walks[direction].frames,16);
    assert.equal(person.clips[direction].offset,index*person.grid[0]);
    assert.equal(person.clips[direction].count,16);
  }
  for(const from of ['down','right','up','left'])for(const to of ['down','right','up','left']){
    if(from===to)continue;
    assert(person.atlasMotion.transitions[from+'-to-'+to].frames.length>=7);
  }
  const dedicated=new Set();
  for(const [index,direction] of ['down','right','up','left'].entries()){
    assert.deepEqual(Object.keys(person.atlasMotion.settles[direction]).map(Number).sort((a,b)=>a-b),Array.from({length:16},(_,i)=>i));
    for(const settle of Object.values(person.atlasMotion.settles[direction])){
      assert.equal(settle.frames.length,5);
      assert.deepEqual(settle.frames.at(-1),{row:index,col:18,ms:70});
      for(const frame of settle.frames.slice(0,-1)){
        assert(Number.isInteger(frame.row)&&frame.row>=0&&frame.row<person.grid[1]);
        assert(Number.isInteger(frame.col)&&frame.col>=0&&frame.col<person.grid[0]);
        assert(!Object.values(person.atlasMotion.walks).some(w=>frame.row===w.row&&frame.col<w.frames),'settle must not advance ordinary gait');
        const slot=frame.row*person.grid[0]+frame.col;assert(!dedicated.has(slot),'settle cell aliases another phase');dedicated.add(slot);
      }
    }
  }
  assert.equal(dedicated.size,256);
  for(const [variant,image] of Object.entries(person.variants)){
    assert.deepEqual([image.width,image.height],variant==='desktop'?[2016,2040]:[1848,1870]);
    assert(image.width<=2048&&image.height<=2048&&image.width*image.height*4<=16*1024*1024);
    const bytes=await readFile(new URL('../'+image.file.slice(2),import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),image.sha256,variant);
    assert.equal(bytes.subarray(12,16).toString(),'VP8L');
    const bits=bytes.readUInt32LE(21);
    assert.equal((bits&0x3fff)+1,image.width);assert.equal(((bits>>>14)&0x3fff)+1,image.height);
  }
});

test('standing-only admission keeps motion and mouth claims absent', async () => {
  const standing=structuredClone(manifest);
  standing.characters['stadt-ute-ruhe']=JSON.parse(await readFile(new URL('../assets/sprite-sources/resident-motion/stadt-ute-ruhe/adult-v1/pre-admission-person.json',import.meta.url),'utf8'));
  assert.equal(standing.characters['stadt-ute-ruhe'].standingOnly,true);
  registerStreetCharacterManifest(standing);
  const actor = { id: 'city-ute-ruhe', x: 0, y: 0 };
  const pose = advanceStreetAnimation(actor, 4, 0.1, { speaking: true, cueToken: 'test' });
  assert.equal(pose.clip, 'standing');
  assert.equal(pose.slot, 0);
  assert.equal(pose.mouthOpen, 0);
  assert.equal(requestStreetReaction(actor, 'wave'), false);
  const malformed = structuredClone(standing);
  malformed.characters['stadt-ute-ruhe'].clips = { idle: { offset: 0, count: 1 } };
  assert.throws(() => registerStreetCharacterManifest(malformed), /cannot declare motion metadata/);
  assert.equal(resolveStreetCharacter(actor), 'stadt-ute-ruhe');
  registerStreetCharacterManifest(manifest);
});
