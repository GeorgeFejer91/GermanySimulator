// Stable IDs are shared by preferences, playback and the offline cache.
export const voices = {
  original: 'Otto Originalton',
  fritz: 'Fritz von Rampensau',
  horst: 'Dr. Horst Stempelwut',
  guenther: 'Günther Knisterfunk',
  egon: 'Egon Ätherknall',
  wolfram: 'Wolfram von Donnerkeil',
  lotti: 'Lotti von Kaffeeklatsch',
  hilde: 'Hildegard Dienstvorschrift'
};

// Each portrait has a separate audition. No preview advances the table's rotation.
export const sayings = {
  original: ['Well then! That is enough praise for one day.', 'So! Nicht geschimpft ist genug gelobt.'],
  fritz: ['Everything that pays no rent must come out!', 'Es muss alles raus, was keine Miete zahlt!'],
  horst: ['Order must prevail. Even the disorder has its own drawer.', 'Ordnung muss sein. Selbst die Unordnung hat ihre eigene Schublade.'],
  guenther: ['Now then, let us see. Then we shall see what we see.', 'Na, dann schauen wir mal. Dann werden wir schon sehen.'],
  egon: ['I do believe my pig is whistling. And on a Sunday!', 'Ich glaub, mein Schwein pfeift. Und das am Sonntag!'],
  wolfram: ['We shall eat what is put on the table. Even if it is the table!', 'Es wird gegessen, was auf den Tisch kommt. Und wenn es der Tisch selber ist!'],
  lotti: ['A little cake never hurt anyone. Just cut me a narrow slice. The long way!', 'Ein Stückchen Kuchen schadet nie. Für mich bloß ein ganz schmales. Der Länge nach!'],
  hilde: ['We have always done it this way. And that, my dear, is a very good reason!', 'Das haben wir schon immer so gemacht. Und damit basta, mein Fräulein!']
};

export const portrait = key => '../assets/secret-hitler/portraits/' + (key || 'default') + '.svg';

export function recordingPath(voice, language, cue, edition = 'short') {
  const folder = voice === 'original' ? '' : voice + '/';
  return '../assets/secret-hitler/' + (edition === 'radio' ? 'radio/' : '') +
    folder + (language === 'de' ? 'de/' : '') + cue + '.mp3';
}

export function validVoice(id) {
  return typeof id === 'string' && (id === 'random' || Object.hasOwn(voices, id));
}

// Keep policy history even when an election or other event intervenes.
export function voicePicker() {
  let last, lastPolicy;
  return (choice, cue) => {
    const policy = cue === 'liberal' || cue === 'fascist';
    const options = Object.keys(voices).filter(id => id !== last && (!policy || id !== lastPolicy));
    last = choice === 'random' ? options[Math.floor(Math.random() * options.length)] : choice;
    if (policy) lastPolicy = last;
    return last;
  };
}
