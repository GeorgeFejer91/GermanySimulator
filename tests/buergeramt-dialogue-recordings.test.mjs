import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {harness} from './amt-harness.mjs';

test('every office answer and current Knick line has exact selected-profile audio',()=>{
 const context=vm.createContext({window:{},location:{search:''},URLSearchParams});
 for(const file of ['buergeramt-story.js','For-AI/AUDIO-TEXT-LIBRARY.js'])vm.runInContext(readFileSync(file,'utf8'),context);
 const story=context.window.BuergeramtStory,catalog=context.window.GermanySimulatorAudioText,runtime=readFileSync('buergeramt.js','utf8');
 const nodes=Object.values(story.registration.nodes);
 const answers=[...nodes.flatMap(node=>node.choices.map(choice=>choice.label)),...runtime.matchAll(/\{label:("(?:\\.|[^"\\])*")\s*,run:/g)].map(value=>typeof value==='string'?value:JSON.parse(value[1]));
 const knick=[...nodes.flatMap(node=>[node.line,...node.choices.map(choice=>choice.reply)]),...story.phoneWarnings,...story.outburst.lines,story.phoneDismissal.line,story.clerkRefusal,...[...runtime.matchAll(/content\(story\.(?:clerkIdentity|registration)\.speaker,("(?:\\.|[^"\\])*")/g)].map(match=>JSON.parse(match[1]))];
 assert.equal(answers.length,105);assert.equal(knick.length,168);
 for(const [voiceId,lines] of [[story.playerIdentity.voiceId,answers],[story.clerkIdentity.voiceId,knick]])for(const text of lines){
  const path=catalog.recordedClip(voiceId,text);assert(path,`${voiceId}: ${text}`);
  const clip=catalog.recordings[path];assert.equal(clip.source,text);assert.equal(clip.voiceId,voiceId);assert.equal(clip.profileId,catalog.productionVoices[voiceId].profileId);
  assert.equal(createHash('sha256').update(readFileSync(path.replace(/^\.\//,''))).digest('hex'),clip.sha256);
 }
});

test('counter audio tapers only the edges, preserves natural silence and retires interrupted clips',async()=>{
 const h=harness(),players=[],released=[],blobs=[],signals=[];
 const story=h.window.BuergeramtStory;
 const rate=48000,voice=new Float32Array(rate).fill(.5);
 let tail=0;
 const media={
  AbortController,Blob,
  URL:class extends URL{
   static createObjectURL(blob){blobs.push(blob);return 'blob:'+blobs.length}
   static revokeObjectURL(url){released.push(url)}
  },
  Audio:class{
   constructor(){players.push(this)}
   play(){this.played=true;this.onplaying();return Promise.resolve()}
   pause(){} removeAttribute(){this.src=''} load(){}
  },
  fetch:async(url,{signal})=>{signals.push(signal);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)}},
  OfflineAudioContext:class{
   async decodeAudioData(){
    const samples=new Float32Array(rate+tail);samples.set(voice);
    return {sampleRate:rate,numberOfChannels:1,getChannelData:()=>samples};
   }
  }
 };
 h.counter();
 h.config.voiceOn=()=>true;
 Object.assign(h.context,media);Object.assign(h.window,media);
 h.window.GermanySimulatorAudioText={recordedClip:()=> './counter.mp3'};
 const flush=()=>new Promise(done=>setImmediate(done));
 h.links[0].message({type:'phone-hidden'});
 await flush();
 const pcm=new Int16Array(await blobs[0].arrayBuffer(),44);
 assert.equal(pcm.length,rate+7680);
 assert.equal(pcm[0],0);assert.equal(pcm[rate-1],0);
 assert(pcm[120]>0&&pcm[120]<pcm[240]);
 assert(pcm[rate-432]<pcm[rate-865]&&pcm[rate-432]>0);
 assert(pcm.subarray(240,rate-865).every(v=>v===16384));
 assert(pcm.subarray(rate).every(v=>v===0));
 assert.equal(players[0].played,true);
 tail=rate/4;players[0].onended();await flush();
 assert.deepEqual(released,['blob:1']);
 assert.equal(blobs[1].size,44+2*(rate+tail),'keep the existing pause');
 assert.equal(h.node('amt-line').textContent,story.registration.nodes.presence.line);
 players[1].onended();h.action(0);h.level.replay(h.config);await flush();
 assert.equal(signals[2].aborted,true);
 assert.equal(players[2].played,undefined);
 assert.deepEqual(released,['blob:1','blob:2']);
});
