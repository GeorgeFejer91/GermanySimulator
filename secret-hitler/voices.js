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
  original: ['Enough praise for today!', 'Nicht geschimpft ist genug gelobt!'],
  fritz: ['Out with everything that pays no rent!', 'Es muss alles raus, was keine Miete zahlt!'],
  horst: ['Order! Even chaos has a drawer!', 'Ordnung muss sein! Auch im Chaos!'],
  guenther: ['Well, we shall see about that!', 'Na, das werden wir ja sehen!'],
  egon: ['My pig is whistling! On a Sunday!', 'Ich glaub, mein Schwein pfeift! Am Sonntag!'],
  wolfram: ['Eat what is put on the table!', 'Gegessen wird, was auf den Tisch kommt!'],
  lotti: ['One thin slice! Lengthwise!', 'Ein schmales Stück Kuchen! Der Länge nach!'],
  hilde: ['We have always done it this way!', 'Das haben wir schon immer so gemacht!']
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
