// Start times and minimum silent beats are measured on the MP3 clock.
// Both editions use the same recognition windows. Only the opening differs.
const shut = ["Everybody, eyes shut!", "Alle Augen zu!"];
const open = ["Everyone, eyes open!", "Alle Augen auf!"];
export function revealTrack(count, language, edition) {
  const small = count < 7;
  const cabaret = edition === 'radio';
  const lines = small ? [
    [0, cabaret ? ["Order in the house! Eyes shut!", "Ruhe im Saal! Alle Augen zu!"] : shut, 1.8],
    [3.85, ["Fascist and Hitler, open your eyes! Find each other!", "Faschist und Hitler, Augen auf! Seht einander an!"], 4.4],
    [11.65, shut, 1.8],
    [15, open]
  ] : [
    [0, cabaret ? ["Order! Eyes shut! Fists out!", "Ruhe! Augen zu! Faust nach vorn!"] : ["Eyes shut! Hold out a fist!", "Augen zu! Faust nach vorn!"], 1],
    [3, ["Hitler, eyes shut! Thumb up!", "Hitler, Augen zu! Daumen hoch!"], 0.7],
    [5.65, ["Other Fascists, eyes open! Find each other and the thumb!", "Faschisten außer Hitler, Augen auf! Sucht einander und den Daumen!"], 2.85],
    [12.35, ["Eyes shut! Hands down!", "Augen zu! Hände runter!"], 1.25],
    [15, open]
  ];
  return {
    file: small ? 'five-six' : 'seven-ten',
    seconds: 16.8,
    cues: lines.map(([start, text, pause = 0]) => [start, text[language === 'de' ? 1 : 0], pause])
  };
}
