import tracks from './assets/voices/closeup-cues.js?v=20261220-fitted';
import {sampleViseme} from './speech-mouth.js?v=20261220-fitted';

// Keep only the active line expanded. A multi-part answer starts its own
// clock at each decoded buffer, with closed lips in the scheduled gaps.
let packed, cues;
export function sampleCloseupSpeech(path,clip,time,energy){
 const track=tracks[path];
 if(!track||!clip||clip.sha256&&clip.sha256!==track[0])return null;
 if(packed!==track[1]){
  packed=track[1];cues=[];
  let start=0;
  for(const [,letter,centiseconds] of packed.matchAll(/([A-HX])(\d+)/g)){
   const end=Number(centiseconds)/100;
   cues.push([start,end,letter]);start=end;
  }
 }
 const {open,spread,round,bite}=sampleViseme(cues,time,energy);
 return [open,spread,round,bite];
}
