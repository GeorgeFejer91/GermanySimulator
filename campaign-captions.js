// Last lookup after the voice catalogue and authored dialogue. No playback,
// storage or text substitution on controls. Unknown sources stay detectable.
globalThis.CampaignCaptions=(()=>{
 "use strict";
 const lines=new Map([
  ["Kugellager zum Mitnehmen: 6202 mit Fettrand, 6304 extra tragfähig.","Ball bearings to go! A 6202 with a rim of grease, or a 6304 for extra heavy loads."],
  ["Unsere Express-Ausgabe läuft rund. Für Sondergrößen ziehen Sie bitte eine Nummer.","Our express counter runs like clockwork. For special sizes, please take a number."],
  ["„Ich denke, also bin ich. Wo ich bin, entnehmen Sie bitte der Meldebestätigung.“","“I think, therefore I am. For my whereabouts, please consult the registration certificate.”"],
  ["„Der Mensch ist nur da ganz Mensch, wo er nach Dienstplan spielt.“","“A person is only fully human when playing according to the duty roster.”"],
  ["„In unserem Kopf sitzt ein Polizist, und der muss befördert werden!“","“There is a Policeman inside our head, and he needs to be promoted!”"],
  ["Hier ist die Kriminalpolizei am Apparat!","This is the criminal police speaking!"]
 ]);
 const counters=["eins","zwei","drei","vier"];
 function english(text){
  if(typeof text!=="string")return;
  if(lines.has(text))return lines.get(text);
  // Match the exact personal speech templates, including commas and accents
  // inside the name. Never treat a free-standing name or number as dialogue.
  const queue=text.match(/^(.{2,80}), bitte zu Schalter (eins|zwei|drei|vier)!$/);
  if(queue)return `${queue[1]}, please go to counter ${counters.indexOf(queue[2])+1}!`;
  const opening=text.match(/^Spricht hier (.{2,80})\? Hier ist die Kriminalpolizei am Apparat!/);
  const story=globalThis.BuergeramtStory;
  if(opening){
   if(text===opening[0])return `Is this ${opening[1]}? This is the criminal police speaking!`;
   if(text===story?.call.opening(opening[1]))return story.call.openingEnglish(opening[1]);
  }
  const final=globalThis.GermanySimulatorAudioText?.clips?.["kriminalpolizei-phone-05"];
  if(final?.english&&text.endsWith(", "+final.source)){
   const name=text.slice(0,-final.source.length-2);
   if(name.length>=2&&name.length<=80)return name+", "+final.english;
  }
 }
 return Object.freeze({english});
})();
