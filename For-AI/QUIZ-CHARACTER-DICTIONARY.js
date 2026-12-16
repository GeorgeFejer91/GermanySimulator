(function(){
"use strict";

// Runtime and durable authority for fictional roaming-quiz identities.
// Portrait identity is fixed: do not randomize a name independently from its image.
const characters=Object.freeze([
 Object.freeze({id:"gisela-becker",voiceId:"quiz-gisela-becker",fallbackSpriteKind:"towelWoman",name:"Gisela Becker",title:"BESORGTE BÜRGERIN",office:"Referat für vorsorgliche Besorgnis",authority:"selbst bescheinigt",specialty:"laminierte Eingaben",categories:Object.freeze(["civic","grammar-b1"]),portrait:"./assets/quiz-characters/gisela-becker.webp",alt:"Fiktive Gisela Becker mit laminierter Eingabe und Aktenordner"}),
 Object.freeze({id:"ruediger-schmidt",voiceId:"quiz-ruediger-schmidt",fallbackSpriteKind:"towelMan",name:"Rüdiger Schmidt",title:"GRAMMATIKPOLIZEI",office:"Kasuswacht Nord",authority:"durch Rotstift",specialty:"Artikel und Nebensätze",categories:Object.freeze(["grammar-b1","grammar-b2","grammar-c1"]),portrait:"./assets/quiz-characters/ruediger-schmidt.webp",alt:"Fiktiver Rüdiger Schmidt mit rotem Korrekturstift und Grammatikbuch"}),
 Object.freeze({id:"sabine-krueger",voiceId:"quiz-sabine-krueger",fallbackSpriteKind:"towelWoman",name:"Sabine Krüger",title:"SELBSTERNANNTE SPRACHLEHRERIN",office:"Mobile Korrekturstelle",authority:"mündlich behauptet",specialty:"ungefragte Verbesserungen",categories:Object.freeze(["grammar-b1","grammar-b2"]),portrait:"./assets/quiz-characters/sabine-krueger.webp",alt:"Fiktive Sabine Krüger mit Korrekturkarte und erhobenem Zeigefinger"}),
 Object.freeze({id:"uwe-moeller",voiceId:"quiz-uwe-moeller",fallbackSpriteKind:"towelMan",name:"Uwe Möller",title:"VERTRETER DER BÜRGEREMPÖRUNG",office:"Sprecherrat der schweigenden Mehrheit",authority:"per Rundmail",specialty:"Sammelbeschwerden",categories:Object.freeze(["civic","traffic","technik"]),portrait:"./assets/quiz-characters/uwe-moeller.webp",alt:"Fiktiver Uwe Möller mit Klemmbrett und entschlossener Beschwerdemiene"}),
 Object.freeze({id:"brigitte-neumann",voiceId:"quiz-brigitte-neumann",fallbackSpriteKind:"towelWoman",name:"Brigitte Neumann",title:"SPRECHERIN DER STADTBILDWACHT",office:"Arbeitskreis Sichtachsen",authority:"durch Ortskenntnis",specialty:"Hecken, Kanten, Kästen",categories:Object.freeze(["civic","traffic","technik"]),portrait:"./assets/quiz-characters/brigitte-neumann.webp",alt:"Fiktive Brigitte Neumann mit Fernglas und Zollstock"}),
 Object.freeze({id:"klaus-dieter-wagner",voiceId:"quiz-klaus-dieter-wagner",fallbackSpriteKind:"towelMan",name:"Klaus-Dieter Wagner",title:"FREIWILLIGES ORDNUNGSAMT",office:"Außendienst ohne Auftrag",authority:"ausdrücklich keine",specialty:"Abstände unter 2 cm",categories:Object.freeze(["traffic","civic","technik"]),portrait:"./assets/quiz-characters/klaus-dieter-wagner.webp",alt:"Fiktiver Klaus-Dieter Wagner in neutraler Warnweste mit Maßband und Notizblock"}),
 Object.freeze({id:"heike-hoffmann",voiceId:"quiz-heike-hoffmann",fallbackSpriteKind:"towelWoman",name:"Heike Hoffmann",title:"NACHBARSCHAFTLICHE HINWEISPERSON",office:"Hausordnungsbeobachtung",authority:"durch Schlüsselbund",specialty:"Müll und Ruhezeiten",categories:Object.freeze(["civic","traffic"]),portrait:"./assets/quiz-characters/heike-hoffmann.webp",alt:"Fiktive Heike Hoffmann mit Schlüsselbund und farbigen Sortierkarten"}),
 Object.freeze({id:"dietmar-schulz",voiceId:"quiz-dietmar-schulz",fallbackSpriteKind:"towelMan",name:"Dr. Dietmar Schulz",title:"INOFFIZIELLER ZERTIFIKATSPRÜFER",office:"Prüfstelle für spontane Gespräche",authority:"akademisch vermutet",specialty:"B1 bis tatsächlich C1",categories:Object.freeze(["grammar-b1","grammar-b2","grammar-c1"]),portrait:"./assets/quiz-characters/dietmar-schulz.webp",alt:"Fiktiver Dietmar Schulz mit Stoppuhr und leeren Prüfungsblättern"}),
 Object.freeze({id:"hartmut-keller",voiceId:"quiz-hartmut-keller",fallbackSpriteKind:"towelMan",name:"Hartmut Keller",title:"PARA-POLIZEILICHER NACHBAR",office:"Privatleitstelle Fensterbank",authority:"durch Dauerbeobachtung",specialty:"Hecken, Wege, Kennzeichen",categories:Object.freeze(["civic","traffic","technik"]),portrait:"./assets/quiz-characters/hartmut-keller.webp",alt:"Fiktiver Hartmut Keller mit Funkgerät, Taschenlampe und leerem Vorfallsblock"})
]);

// The joke belongs to the self-appointed examiner. The last field is the
// subtitle for both readings. Keep the two pools stable for nextVariant.
const remarks={
 civic:[
  ["Wie lange sind Sie eigentlich schon hier? Ach, so lange. Dann war die Frage wohl zu leicht.",
   "How long sind Sie eigentlich schon hier? Oh, that long. Dann war das wohl too easy.",
   "How long have you been here, anyway? Oh, that long. I guess the question was too easy."],
  ["Beim Bürgergeldantrag verstehen Sie bestimmt jedes Wort, was? Meinen füllt meine Tochter aus.",
   "Beim Bürgergeldantrag verstehen Sie bestimmt every word, was? My daughter does mine.",
   "I bet you understand every word when you apply for benefits, eh? My daughter fills mine in."],
  ["Ich hätte das auf Anhieb gewusst. Moment, auf welcher Seite steht die Lösung?",
   "I knew that sofort. Moment, which page has die Lösung?",
   "I knew that right away. Hang on, which page has the answer?"],
  ["Wir üben das noch mal. Wir heißt in diesem Fall Sie.",
   "We need to practise das noch mal. By we, I mean Sie.",
   "We need to practise that again. By ‘we’ I mean you."],
  ["Ich helfe Ihnen gern beim Einleben. Sie wohnen länger hier als ich? Das tut jetzt nichts zur Sache.",
   "I'll help you settle in. Sie wohnen hier longer than me? That's irrelevant.",
   "I'll help you settle in. You've lived here longer than I have? That's irrelevant."]
 ],
 grammar:[
  ["Nur ein gut gemeinter Hinweis. Wie lange sind Sie schon hier? Und so reden Sie noch immer?",
   "Just a friendly Hinweis. How long sind Sie schon hier? Und so reden Sie still?",
   "Just a friendly tip. How long have you been here? And you still talk like that?"],
  ["Ach, ich hab Sie verstanden. Ich wollte nur, dass alle hier den Fehler mitkriegen.",
   "I understood Sie. I just wanted alle hier to hear den Fehler.",
   "Oh, I understood you. I just wanted everyone here to hear the mistake."],
  ["Sie sprechen schon fast wie meine Tochter. Im September kommt sie in die Schule.",
   "Sie klingen almost like my daughter. She starts Schule in September.",
   "You sound almost like my daughter. She starts school in September."],
  ["Ganz lieb gemeint. Wer hat Ihnen denn bescheinigt, dass Sie das können? Ich ruf da kurz an.",
   "No offence. Wer hat das Zertifikat signed? I'll give them a quick Anruf.",
   "No offence. Who signed off on your certificate? I'll give them a quick call."],
  ["Sagen Sie es noch mal richtig. Ich warte. Ich bin extra eine Haltestelle früher ausgestiegen.",
   "Say it again, diesmal richtig. I'll wait. Ich bin extra one stop früher ausgestiegen.",
   "Say it again, correctly this time. I'll wait. I got off a stop early just for this."]
 ],
 traffic:[
  ["Sie fahren doch hoffentlich Bahn? Ich frage nur aus Rücksicht auf die anderen.",
   "You do take die Bahn, right? Ich frage nur for everyone else's sake.",
   "You do take the train, I hope? I'm only asking for everyone else's sake."],
  ["Darf ich Ihnen einen Tipp geben? Lassen Sie den Schlüssel stecken. In der Wohnungstür.",
   "A little Tipp. Leave the key in the lock. In der Wohnungstür.",
   "A little tip. Leave the key in the lock. In your front door."],
  ["Wo haben Sie denn den Führerschein gemacht? Ach, bei uns? Dann schreibe ich gleich mal hin.",
   "Where did you do Ihren Führerschein? Oh, here? I'll write them gleich.",
   "Where did you get your licence? Oh, here? I'll write to them at once."]
 ],
 technik:[
  ["Dann lesen Sie die Anleitung. Gibt's auch mit Bildern. Ich hab die Bilder laminiert.",
   "Read die Anleitung. There's a picture version. Hab ich Ihnen laminiert.",
   "Read the manual. There's a picture version. I laminated it for you."],
  ["Fassen Sie bitte nichts an. Ich erklär's Ihnen, sobald mein Enkel zurückruft.",
   "Please nichts anfassen. I'll explain sobald mein Enkel calls back.",
   "Please don't touch anything. I'll explain as soon as my grandson calls back."]
 ]
};
const corrections=Object.freeze(Object.fromEntries(["germany","berlin"].map((region,column)=>[
 region,Object.freeze(Object.fromEntries(Object.entries(remarks).map(([topic,rows])=>[
  topic,Object.freeze(rows.map(row=>Object.freeze({text:row[column],english:row[2]})))
 ])))
])));

const archetypeLexicon=Object.freeze([
 "Gutbürger","besorgter Bürger","aufmerksame Mitbürgerin","Anwohner mit Regelinteresse","Ordnungsfreundin","Hausordnungsbeauftragter","Nachbarschaftswacht","Quartiersbeobachterin","Stadtbildpate","Gehwegaufsicht","Ruhestandskontrolleur","Mülltrennungsmentorin","Vorgartenkurator","Heckenhöhenbeobachterin","Parkplatzethiker","Laminierungsbeauftragte","Eingabefreund","Beschwerdebevollmächtigte","Vertreter der Bürgerempörung","Sprecherin der schweigenden Mehrheit","Freiwilliges Ordnungsamt","Schatten-Ordnungsamt","Hilfshausmeisterin","Formularpatriot","Regelbotschafterin","Normenfreund","DIN-Flüsterin","Grammatikpolizei","Kasuswacht","Artikeldienst","Nebensatzaufsicht","Kommakontrollrat","Dativschutzbund","Präpositionsprüfstelle","selbsternannte Sprachlehrerin","ehrenamtlicher Ausspracheprüfer","B1-Türsteherin","Zertifikatsorakel","Einbürgerungsquizwart","Integrationsindikatorin","Bürgerinitiative Saubere Grammatik","Verein für kontrollierte Umgangssprache","Sprachstandspate","Akzentbeobachterin","Redewendungsbeauftragter","Amtlichkeitsenthusiastin","Zuständigkeitsberater","Verfahrensbegleiterin ohne Auftrag","para-polizeilicher Nachbar","Fensterbankleitstelle","private Heckenstreife"
]);

const nameBank=Object.freeze({
 given:Object.freeze(["Gisela","Brigitte","Heike","Sabine","Monika","Ingrid","Renate","Petra","Anke","Karin","Ute","Ursula","Helga","Elke","Rüdiger","Uwe","Klaus-Dieter","Dietmar","Norbert","Wolfgang","Jürgen","Manfred","Bernd","Horst","Günter","Hartmut"]),
 family:Object.freeze(["Becker","Schmidt","Müller","Schneider","Fischer","Weber","Meyer","Wagner","Hoffmann","Schulz","Schäfer","Koch","Richter","Klein","Wolf","Neumann","Schwarz","Krüger","Werner","Hartmann","Vogel","Friedrich","Keller","Franke","Berger"])
});

window.GermanySimulatorQuizCharacters=Object.freeze({version:2,characters,corrections,archetypeLexicon,nameBank});
})();
