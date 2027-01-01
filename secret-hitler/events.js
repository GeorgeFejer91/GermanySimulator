// Recorded, public announcements only. The physical board owns game state.
export const groups = [
  {
    name: 'Election', deName: 'Wahl',
    events: [
      {
        id: 'nominate', deLabel: 'Nominieren',
        deLine: 'Präsident, einen wählbaren Kanzler vorschlagen!',
        label: 'Nominate',
        line: 'President, nominate an eligible Chancellor!',
        icon: 'M14 4a5 5 0 1 1 0 10 5 5 0 1 1 0-10ZM4 27v-3a8 7 0 0 1 8-7h4q4 0 6 3M25 14v12m-5-5 5 5 5-5'
      },
      {
        id: 'vote', deLabel: 'Abstimmen',
        deLine: 'Karten bereit! Drei, zwei, eins, aufdecken!',
        label: 'Call vote',
        line: 'Ballots ready! Three, two, one, show!',
        icon: 'M10 14 5 8l11-6 7 12M11 8l3 1 2-4M5 14h22l3 6H2zM3 20v9h26v-9M9 17h14'
      },
      {
        id: 'elected', deLabel: 'Gewählt',
        deLine: 'Gewählt! Ab drei faschistischen Gesetzen den Kanzler prüfen!',
        label: 'Vote passed',
        line: 'Elected! Three or more Fascist policies? Check the Chancellor!',
        icon: 'M16 2a14 14 0 1 0 0 28 14 14 0 1 0 0-28ZM8 16l5 5 11-11'
      },
      {
        id: 'rejected', deLabel: 'Abgelehnt',
        deLine: 'Durchgefallen! Wahlzähler eins vor! Bei drei herrscht Chaos!',
        label: 'Vote failed',
        line: 'Vote failed! Advance the tracker one space. Chaos at three!',
        icon: 'M16 2a14 14 0 1 0 0 28 14 14 0 1 0 0-28ZM10 10l12 12M10 22l12-12'
      },
      {
        id: 'check', deLabel: 'Kanzler prüfen',
        deLine: 'Herr Kanzler, sind Sie Hitler? Dann gewinnen die Faschisten!',
        label: 'Chancellor check',
        line: 'Chancellor, are you Hitler? If so, the Fascists win!',
        icon: 'M12 4a5 5 0 1 1 0 10 5 5 0 1 1 0-10ZM2 27v-3q1-7 10-7 4 0 7 2M21 13a4 4 0 1 1 6 3q-2 1-2 5M25 26v1'
      },
      {
        id: 'chaos', deLabel: 'Chaos',
        deLine: 'Chaos! Oberstes Gesetz auslegen! Keine Befugnis! Wahlzähler zurück! Alle wieder wählbar!',
        label: 'Chaos',
        line: 'Chaos! Enact the top policy. Skip its power. Reset the tracker. Everyone is eligible!',
        icon: 'M18 2 6 18h9l-2 12 13-17H16ZM3 5l4 4m19 14 3 4m-3-19 3-4M3 27l4-4'
      }
    ]
  },
  {
    name: 'Policies', deName: 'Gesetze',
    events: [
      {
        id: 'session', deLabel: 'Gesetzgebung',
        deLine: 'Ruhe! Präsident, drei Karten ziehen! Eins verdeckt ablegen, zwei zum Kanzler!',
        label: 'Legislative session',
        line: 'Silence! President, draw three. Discard one in secret. Pass two to the Chancellor!',
        icon: 'M2 12 16 3l14 9zM5 16v9m7-9v9m8-9v9m7-9v9M2 29h28M16 8v1'
      },
      {
        id: 'choose', deLabel: 'Gesetz erlassen',
        deLine: 'Kanzler, eins verdeckt ablegen! Das andere offen auslegen!',
        label: 'Enact a policy',
        line: 'Chancellor, discard one in secret! Play the other face up!',
        icon: 'M5 3h15l6 6v6M20 3v6h6M5 3v26h12M10 12h6m-6 5h5m-5 5h3M17 23l4 4 9-11'
      },
      {
        id: 'liberal', deLabel: 'Liberales Gesetz',
        deLine: 'Liberales Gesetz beschlossen!',
        label: 'Liberal policy',
        line: 'A Liberal policy passes!',
        icon: 'M6 3h15l5 5v21H6zM21 3v5h5M10 23q0-12 12-11 0 11-12 11Zm0 1 7-7'
      },
      {
        id: 'fascist', deLabel: 'Faschistisches Gesetz',
        deLine: 'Faschistisches Gesetz beschlossen!',
        label: 'Fascist policy',
        line: 'A Fascist policy passes!',
        icon: 'M6 3h15l5 5v21H6zM21 3v5h5M10 15l6 4 6-4m-12 6 6 4 6-4'
      },
      {
        id: 'shuffle', deLabel: 'Neu mischen',
        deLine: 'Weniger als drei? Ablage und Reststapel zusammen mischen!',
        label: 'Reshuffle',
        line: 'Under three left? Shuffle the discards into the deck!',
        icon: 'M2 8h4c9 0 10 16 19 16h5m-5-5 5 5-5 5M2 24h4c3 0 5-2 7-5m6-7q3-4 6-4h5m-5-5 5 5-5 5'
      }
    ]
  },
  {
    name: 'Veto', deName: 'Veto',
    events: [
      {
        id: 'veto', deLabel: 'Veto beantragen',
        deLine: 'Fünf faschistische Gesetze! Der Kanzler beantragt ein Veto. Herr Präsident, einverstanden?',
        label: 'Request veto',
        line: 'Five Fascist policies! The Chancellor requests a veto. President, do you agree?',
        icon: 'M16 2a14 14 0 1 0 0 28 14 14 0 1 0 0-28ZM6 6l20 20'
      },
      {
        id: 'accept', deLabel: 'Veto gewährt',
        deLine: 'Veto bewilligt! Beide ablegen! Wahlzähler eins vor!',
        label: 'Veto accepted',
        line: 'Veto granted! Discard both. Advance the tracker one space!',
        icon: 'M4 5h15v20H4zM8 9h7m-7 5h6M12 28h16V11h-5M8 19l4 4L27 5'
      },
      {
        id: 'deny', deLabel: 'Veto abgelehnt',
        deLine: 'Veto abgelehnt! Kanzler, ein Gesetz erlassen!',
        label: 'Veto denied',
        line: 'Veto denied! Chancellor, enact one policy!',
        icon: 'M4 5h15v20H4zM8 9h7m-7 5h6M12 28h16V11h-5M19 18l9 9m-9 0 9-9'
      }
    ]
  },
  {
    name: 'Powers', deName: 'Befugnisse',
    events: [
      {
        id: 'investigate', deLabel: 'Partei prüfen',
        deLine: 'Präsident, eine ungeprüfte Person wählen! Parteiausweis heimlich prüfen und zurückgeben!',
        label: 'Investigate loyalty',
        line: 'President, pick someone unchecked. Privately inspect their party card and return it!',
        icon: 'M13 3a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM20 20l10 10M13 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM8 19q5-7 10 0'
      },
      {
        id: 'special', deLabel: 'Sonderwahl',
        deLine: 'Präsident, einen anderen Spieler zum Kandidaten bestimmen! Danach gilt die alte Reihenfolge!',
        label: 'Special election',
        line: 'President, pick another player for President! Then resume the old rotation!',
        icon: 'M2 21h28M10 30l6-9 6 9M16 21V7M5 12q11-10 22 0M5 12V6m0 6h6M27 12V6m0 6h-6'
      },
      {
        id: 'peek', deLabel: 'Gesetze ansehen',
        deLine: 'Präsident, die obersten drei heimlich ansehen! Unverändert zurücklegen!',
        label: 'Policy peek',
        line: 'President, peek at the top three in secret! Put them back in order!',
        icon: 'M2 16q14-20 28 0-14 20-28 0ZM16 11a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z'
      },
      {
        id: 'execute', deLabel: 'Hinrichtung',
        deLine: 'Präsident, wer wird hingerichtet? Nur bei Hitler wird die Rolle bekannt!',
        label: 'Execution',
        line: 'President, name the player to execute. Unless it is Hitler, keep the role secret!',
        icon: 'M6 19a12 11 0 1 1 20 0l-4 3v6H10v-6ZM9 15a2 2 0 1 0 4 0 2 2 0 1 0-4 0Zm10 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0ZM14 28v-4m4 4v-4'
      }
    ]
  },
  {
    name: 'Endings', deName: 'Spielende',
    events: [
      {
        id: 'blue-win', deLabel: 'Fünf liberale Gesetze',
        deLine: 'Fünf liberale Gesetze! Die Liberalen gewinnen!',
        label: 'Five Liberal policies',
        line: 'Five Liberal policies! The Liberals win!',
        icon: 'M8 3h16v6q0 10-8 12-8-2-8-12zM8 6H2q0 9 7 9m15-9h6q0 9-7 9M16 21v7m-7 1h14M19 7h-5v4h3q4 3-3 5'
      },
      {
        id: 'out', deLabel: 'Hitler hingerichtet',
        deLine: 'Hitler hingerichtet! Die Liberalen gewinnen!',
        label: 'Hitler executed',
        line: 'Hitler executed! The Liberals win!',
        icon: 'M3 4l26 24M29 4 3 28M6 22V12a10 10 0 0 1 20 0v10m-15 4h10M11 12v2m10-2v2'
      },
      {
        id: 'red-win', deLabel: 'Sechs faschistische Gesetze',
        deLine: 'Sechs faschistische Gesetze! Die Faschisten gewinnen!',
        label: 'Six Fascist policies',
        line: 'Six Fascist policies! The Fascists win!',
        icon: 'M8 3h16v6q0 10-8 12-8-2-8-12zM8 6H2q0 9 7 9m15-9h6q0 9-7 9M16 21v7m-7 1h14M18 7q-6 1-4 8a2.5 2.5 0 1 0 0-3'
      },
      {
        id: 'chancellor', deLabel: 'Hitler gewählt',
        deLine: 'Hitler ist Kanzler nach mindestens drei faschistischen Gesetzen! Die Faschisten gewinnen!',
        label: 'Hitler elected',
        line: 'Hitler elected Chancellor after three or more Fascist policies! The Fascists win!',
        icon: 'M5 29v-7q0-5 6-5h10q6 0 6 5v7M16 3a5 5 0 1 0 0 10 5 5 0 1 0 0-10ZM11 17l5 7 5-7M3 29h26'
      }
    ]
  }
];
