// Der Weg durch das ganze Spiel: die Karten der Reihe nach, mit Ort auf der Landkarte (MapScene)
// und der kurzen Geschichte, die vor der Karte erscheint.
// ready: false = die Karte gibt es noch nicht (auf der Landkarte steht dann «bald»).
//
// Entscheide (Auswahl 07.12.): A2 Landkarte zwischen den Karten, S1 Sterne nach übrigen Leben,
// G1 jede Karte mit eigenem Startgold, H1 gleicher Held fürs ganze Spiel,
// D2 Schwierigkeit vor jeder Karte (und beim Weiterspielen) änderbar, T1 vorläufige Geschichte.

export const CAMPAIGN = [
  {
    id: 'map1',
    name: 'Das Küstendorf',
    at: { x: 902, y: 352 }, // Ort auf der Landkarte (Bildschirm-Pixel)
    won: 'Das Küstendorf ist gerettet!', // steht auf dem Siegbild
    story: null, // Karte 1 beginnt direkt nach der Götterwahl
  },
  {
    id: 'map2',
    name: 'Der Bergpass',
    at: { x: 574, y: 196 },
    won: 'Der Bergpass ist frei!',
    // VORLÄUFIG (T1): im Februar mit Insider-Witzen fertig schreiben
    story:
      'Das Küstendorf ist gerettet! Doch die Flüchtlinge erzählen Schreckliches: ' +
      'Am Bergpass stehen Hirten und Ziegen plötzlich als Statuen am Wegrand, ' +
      'und aus dem alten Tempel auf dem Felsen leuchten grüne Augen.\n\n' +
      'Medusa ist erwacht. Ihre Steinwächter, die Schatten gefallener Krieger und ' +
      'die Stymphalischen Vögel ziehen durch den Pass hinunter ins Bergdorf.',
  },
  {
    id: 'map3',
    name: 'Das Labyrinth',
    at: { x: 790, y: 610 },
    won: 'Das Tor nach Knossos hält!',
    // VORLÄUFIG (T1): im Februar mit Insider-Witzen fertig schreiben
    story:
      'Medusa ist besiegt! Mit ihrem letzten Atem zischt sie: «Ihr kommt zu spät. ' +
      'Der Weg aus der Unterwelt führt durch das Labyrinth.»\n\n' +
      'Auf Kreta, tief unter dem Palast von Knossos, liegen die Gänge des Minotaurus. ' +
      'Sie reichen hinab bis zur Unterwelt, und von dort steigt das Heer herauf, ' +
      'durch zwei Eingänge zugleich. Haltet das Tor zum Palast!',
  },
  {
    id: 'map4',
    name: 'Der Eingang zur Unterwelt',
    at: { x: 404, y: 600 },
    won: 'Die Unterwelt ist besiegt!',
    // VORLÄUFIG (T1): im Februar mit Insider-Witzen fertig schreiben
    story:
      'Der Minotaurus ist besiegt! Doch tief unten im Labyrinth geht eine Treppe weiter hinab, ' +
      'und von dort weht ein kalter Wind herauf.\n\n' +
      'Am Ende der Treppe fliesst der Styx. Hinter ihm warten Hades und sein dreiköpfiger Hund Kerberos, ' +
      'und aus drei Höhlen strömt das ganze Heer der Toten zum Tor in die Oberwelt. ' +
      'Das ist die letzte Schlacht: Haltet das Tor!',
  },
];

// Der Schluss nach dem Sieg über Hades (Wahl «A1 S1 C1 B2 N2», 09.12.):
// Schlussgeschichte → Fest im Küstendorf → Abspann (Rolltext) → Schriftrolle mit der Geburtstags-Botschaft.
// {hero} wird durch den Namen des Helden ersetzt.
export const ENDING = {
  title: 'Das Ende der Unterwelt',
  // VORLÄUFIG: im Februar mit Insider-Witzen fertig schreiben
  story:
    'Mit einem letzten Schrei zerfällt Hades zu schwarzem Rauch. Sein Helm fällt klirrend auf die Steine, ' +
    'und hinter ihm stürzen die Höhlen der Unterwelt ein. Das Tor zur Oberwelt ist für immer verschlossen.\n\n' +
    '{hero} steigt die lange Treppe hinauf ins Licht und wandert heim, durch das Labyrinth, über den Bergpass, ' +
    'bis ans Meer. Dort, im Küstendorf, wo alles begann, brennen schon die Feuer: ' +
    'Ganz Griechenland feiert seine Helden!',
  // Die Geburtstags-Botschaft auf der Schriftrolle (vom Nutzer, 09.12.)
  greeting: 'Alles Gute zum Geburtstag!',
  message:
    'Happy BDAY Dr. Handsome.\n\n' +
    'Mach witer so, aber lueg, dass au mol chasch chille.\n' +
    'Bruch di no ganz lang, also muesch uf di ufpasse.\n' +
    'Uf dass mir viel geili Täg und Öbig\nchönd verbringe zeme.',
  signature: 'Aris',
  date: '5. März 2027',
};

export function campaignEntry(id) {
  return CAMPAIGN.find((m) => m.id === id) || null;
}

// Welche Karte nach dieser kommt (null nach der letzten)
export function nextMapId(id) {
  const i = CAMPAIGN.findIndex((m) => m.id === id);
  return i >= 0 && i + 1 < CAMPAIGN.length ? CAMPAIGN[i + 1].id : null;
}

// Sterne nach übrigen Leben (S1): 18 oder mehr = 3, 10 bis 17 = 2, sonst 1
export function starsForLives(lives) {
  if (lives >= 18) return 3;
  if (lives >= 10) return 2;
  return 1;
}

// Was vom Helden auf die nächste Karte mitkommt (Stufe, Fähigkeiten, Items, Trophäen)
export function heroProgress(hero) {
  return {
    level: hero.level,
    xp: hero.xp,
    skillPoints: hero.skillPoints,
    ranks: [...hero.ranks],
    gear: [...hero.gear],
    chest: [...hero.chest],
    potions: hero.potions.map((p) => (p ? { ...p } : p)),
    trophies: [...hero.trophies],
  };
}
