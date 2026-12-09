// Items für den Helden: Ausrüstung (dauerhaft) und Tränke (zum Verbrauchen).
// Gekauft wird beim Händler in der Bauphase, mit demselben Gold wie die Türme.

// ---------- Seltenheit ----------
// Jedes Ausrüstungsteil startet gewöhnlich und lässt sich bis legendär aufwerten.
// Nur legendäre Teile haben zusätzlich einen besonderen Effekt.
export const RARITIES = [
  { name: 'Gewöhnlich', color: 0xb8b8b8, text: '#c8c8c8' },
  { name: 'Selten', color: 0x3d8bfd, text: '#5aa0ff' },
  { name: 'Episch', color: 0xb45cf0, text: '#c37cf5' },
  { name: 'Legendär', color: 0xff8a1f, text: '#ffa040' },
];

export const GEAR_SLOTS = 4;
export const CHEST_SLOTS = 4; // Truhe für abgelegte Ausrüstung (in der Bauphase gratis tauschen)
export const POTION_SLOTS = 2;
export const POTION_STACK = 3; // so viele gleiche Tränke passen in ein Fach
export const GEAR_SELL_REFUND = 0.5; // Verkauf: die Hälfte von allem, was man dafür bezahlt hat

// Preise: Kaufen, dann Aufwerten auf Selten, Episch, Legendär
export const GEAR_COSTS = [60, 80, 120, 180];

// stat = welchen Wert das Teil verbessert, values = Bonus pro Seltenheit
export const GEAR = {
  sword: {
    name: 'Bronzeschwert',
    icon: '🗡️',
    stat: 'damage',
    values: [0.15, 0.25, 0.4, 0.6],
    legendary: 'Treffer setzen Gegner 3 Sekunden in Brand.',
  },
  hoplon: {
    name: 'Hoplon',
    icon: '🛡️',
    stat: 'armor',
    values: [0.2, 0.28, 0.36, 0.45], // wird zur Rüstung des Helden addiert (höchstens 80 % insgesamt)
    legendary: 'Jeder 4. Treffer gegen den Helden wird ganz abgeblockt.',
  },
  boots: {
    name: 'Flügelschuhe des Hermes',
    icon: '👟',
    stat: 'speed',
    values: [0.12, 0.18, 0.25, 0.35],
    legendary: 'Fällt ein Gegner in seiner Nähe, ist er 2 Sekunden noch schneller.',
  },
  belt: {
    name: 'Gürtel der Hippolyta',
    icon: '💪',
    stat: 'health',
    values: [60, 100, 150, 220],
    legendary: 'Einmal pro Welle überlebt er einen tödlichen Treffer.',
  },
  amulet: {
    name: 'Eulenamulett',
    icon: '🦉',
    stat: 'cooldown',
    values: [0.08, 0.12, 0.17, 0.22],
    legendary: 'Jede 5. Fähigkeit ist sofort wieder bereit.',
  },
  fleece: {
    name: 'Goldenes Vlies',
    icon: '🐏',
    stat: 'regen',
    values: [3, 5, 8, 12],
    legendary: 'Heilt auch Hopliten und Krieger in seiner Nähe.',
  },
  laurel: {
    name: 'Lorbeerkranz',
    icon: '🌿',
    stat: 'xp',
    values: [0.15, 0.25, 0.35, 0.5],
    legendary: 'Gegner, die in seiner Nähe fallen, geben 25 % mehr Gold.',
  },
  string: {
    name: 'Sehne des Apollon',
    icon: '🏹',
    stat: 'attackSpeed',
    values: [0.1, 0.16, 0.23, 0.3],
    legendary: 'Jeder 4. Angriff macht doppelten Schaden.',
  },
  // ab Karte 2 beim Händler (fromMap)
  mirror: {
    name: 'Spiegelschild',
    icon: '🪞',
    stat: 'armor',
    values: [0.12, 0.17, 0.23, 0.3],
    fromMap: 2,
    special: 'Wirft Medusas Blick zurück: Sie wird selbst 3 s zu Stein.',
    legendary: 'Pfeile und Speere von Gegnern prallen ab und fliegen zum Schützen zurück.',
  },
  lionskin: {
    name: 'Löwenfell',
    icon: '🦁',
    stat: 'rangedArmor',
    values: [0.25, 0.35, 0.45, 0.6], // so viel weniger Schaden von Pfeilen, Speeren und Federn
    fromMap: 2,
    legendary: 'Pfeile, Speere und Federn machen gar keinen Schaden mehr.',
  },
  torch: {
    name: 'Fackel der Hekate',
    icon: '🔥',
    stat: 'fire',
    values: [0.15, 0.25, 0.35, 0.5], // Zusatzschaden bei jedem Angriff (Anteil vom Schaden des Helden)
    fromMap: 2,
    special: 'Das Feuer geht durch Rüstung und Magie-Schutz: gut gegen Statuen und Schattengeister.',
    legendary: 'Gegner in seiner Nähe fangen Feuer.',
  },
  midas: {
    name: 'Ring des Midas',
    icon: '💍',
    stat: 'gold',
    values: [0.06, 0.1, 0.14, 0.2], // mehr Gold von jedem besiegten Gegner
    fromMap: 2,
    legendary: 'Manchmal wird ein besiegter Gegner zu Gold: Er bringt 5-mal so viel.',
  },
  // ab Karte 3 beim Händler (Wahl «D1 L1 I1», 08.12.)
  trident: {
    name: 'Dreizack des Poseidon',
    icon: '🔱',
    stat: 'splash',
    values: [0.25, 0.35, 0.45, 0.6], // so viel vom Schaden bekommen bis zu 2 Gegner direkt neben dem Ziel
    fromMap: 3,
    radius: 55, // so nah müssen sie am Ziel stehen
    flood: { every: 5, length: 140, width: 60, push: 70, damage: 0.5 }, // legendär: Flutwelle
    legendary: 'Jeder 5. Angriff löst eine Flutwelle aus, die Gegner vor dem Helden ein Stück zurückspült.',
  },
  lyre: {
    name: 'Leier des Orpheus',
    icon: '🎵',
    stat: 'lyre',
    values: [0.1, 0.15, 0.22, 0.3], // so viel langsamer laufen Gegner rund um den Helden
    fromMap: 3,
    radius: 130,
    heal: 10, // legendär: so viele Leben pro Sekunde für Hopliten und Krieger in der Nähe
    legendary: 'Hopliten und Krieger in seiner Nähe heilen sich laufend.',
  },
  wings: {
    name: 'Flügel des Ikarus',
    icon: '🪶',
    stat: 'speed',
    values: [0.08, 0.12, 0.18, 0.25],
    fromMap: 3,
    special: 'Der Held flattert hoch: Er wird nicht umgeworfen und nicht gepackt (Stierkrieger, Minotaurus).',
    legendary: 'Der Held schwebt: Brahm und Yanndalf treffen auch Flieger.',
  },
  // ab Karte 4 beim Händler (Wahl «Z3», 09.12.)
  zeusRing: {
    name: 'Blitzring des Zeus',
    icon: '⚡',
    stat: 'bolt',
    values: [0.8, 1.2, 1.7, 2.3], // so viel vom Schaden des Helden macht der grosse Blitzschlag
    fromMap: 4,
    charge: 6000, // so lange lädt sich der Ring auf (nur in Wellen)
    radius: 70, // alle Gegner so nah am Ziel werden getroffen
    stun: 1000, // legendär: so lange sind die Getroffenen gelähmt (Bosse nicht)
    special: 'Trifft der Blitz den unsichtbaren Hades, wird er wieder sichtbar, und die Türme treffen ihn.',
    legendary: 'Der Blitzschlag lähmt die getroffenen Gegner 1 Sekunde lang (Bosse nicht).',
  },
};

export const GEAR_ORDER = ['sword', 'hoplon', 'boots', 'belt', 'amulet', 'fleece', 'laurel', 'string', 'mirror', 'lionskin', 'torch', 'midas', 'trident', 'lyre', 'wings', 'zeusRing'];

// Belohnungen von Bossen: bleiben über alle Karten, eigenes Fach neben den Tränken
export const TROPHIES = {
  medusaHead: {
    name: 'Medusenhaupt',
    key: 'R',
    stone: 3000, // so lange werden die Gegner zu Stein (Bosse halb so lange)
    range: 200,
    angle: 70, // Öffnung des Kegels in Grad
    desc: 'Taste R, einmal pro Welle: Alle Gegner vor dem Helden (Richtung Maus) werden 3 s zu Stein.',
    color: '#b8ff80', // Farbe der Taste
    ring: 0x9dff5a, // Rand des Fachs, wenn bereit
  },
  minotaurHorn: {
    name: 'Horn des Minotaurus',
    key: 'G',
    range: 240, // so weit stürmt der Held
    width: 40, // wer so nah an seinem Weg ist, wird umgeworfen
    damage: 2, // so viel mal sein normaler Schaden
    stun: 2000, // so lange liegen die Gegner am Boden (Bosse halb so lange)
    desc: 'Taste G, einmal pro Welle: Der Held stürmt los (Richtung Maus) und wirft alle Gegner auf seinem Weg um.',
    color: '#ffb060',
    ring: 0xff8a3a,
  },
  kerberosCollar: {
    name: 'Halsband des Kerberos',
    key: 'Z',
    radius: 150, // so nah müssen die Gegner beim Helden sein
    fear: 3000, // so lange fliehen sie zurück (Bosse halb so lange)
    desc: 'Taste Z, einmal pro Welle: Drei Hundeköpfe bellen, und alle Gegner in der Nähe fliehen 3 s zurück.',
    color: '#ff9a40',
    ring: 0xff7a20,
  },
};

// Reihenfolge der Belohnungs-Fächer
export const TROPHY_ORDER = ['medusaHead', 'minotaurHorn', 'kerberosCollar'];

// So wird ein Bonus im Laden angezeigt
export function statText(stat, v) {
  const pct = Math.round(v * 100);
  switch (stat) {
    case 'damage':
      return `+${pct} % Schaden`;
    case 'armor':
      return `+${pct} % Rüstung`;
    case 'speed':
      return `+${pct} % Lauftempo`;
    case 'health':
      return `+${v} Leben`;
    case 'cooldown':
      return `−${pct} % Abklingzeit`;
    case 'regen':
      return `+${v} Leben/s, auch im Kampf`;
    case 'xp':
      return `+${pct} % Erfahrung`;
    case 'attackSpeed':
      return `+${pct} % Angriffstempo`;
    case 'rangedArmor':
      return `−${pct} % Schaden von Fernangriffen`;
    case 'fire':
      return `+${pct} % Feuerschaden`;
    case 'gold':
      return `+${pct} % Gold von jedem Gegner`;
    case 'splash':
      return `${pct} % Schaden auch an Gegnern daneben`;
    case 'lyre':
      return `Gegner in der Nähe ${pct} % langsamer`;
    case 'bolt':
      return `Alle 6 s ein Blitzschlag (${pct} % Schaden)`;
    default:
      return '';
  }
}

// ---------- Tränke ----------
// Einsetzen mit den Tasten 1 und 2 (nur während einer Welle).
export const POTIONS = {
  nectar: {
    name: 'Nektar',
    icon: '🏺',
    cost: 30,
    heal: 0.5, // heilt die Hälfte der Lebenspunkte
    desc: 'Heilt sofort die Hälfte der Lebenspunkte.',
  },
  hermes: {
    name: 'Trank des Hermes',
    icon: '💨',
    cost: 25,
    duration: 8000,
    speed: 0.6, // +60 % Lauftempo
    desc: '8 Sekunden lang viel schneller laufen.',
  },
  fire: {
    name: 'Griechisches Feuer',
    icon: '🔥',
    cost: 40,
    target: 'point', // wird wie eine Fähigkeit gezielt
    castRange: 350,
    radius: 70,
    duration: 5000,
    damage: 12, // pro halbe Sekunde, für alle Gegner am Boden im Feuer
    desc: 'Topf an die Stelle der Maus werfen: Der Boden brennt 5 Sekunden.',
  },
  obolus: {
    name: 'Obolus für Charon',
    icon: '🪙',
    cost: 60,
    passive: true, // wirkt von selbst
    desc: 'Fällt der Held, kommt er sofort zurück. Wirkt von selbst.',
  },
  // ab Karte 2 beim Händler (fromMap)
  pomegranate: {
    name: 'Granatapfel',
    icon: '🍎',
    cost: 45,
    fromMap: 2,
    duration: 6000,
    heal: 0.4, // heilt in dieser Zeit zusammen 40 % der Lebenspunkte
    revive: 0.4, // fällt er in dieser Zeit, steht er mit 40 % wieder auf
    desc: '6 Sekunden lang heilt der Held (zusammen 40 % seiner Leben). Fällt er in dieser Zeit, steht er sofort wieder auf.',
  },
  caltrops: {
    name: 'Fussangeln',
    icon: '📍',
    cost: 35,
    fromMap: 2,
    target: 'point', // wird wie eine Fähigkeit gezielt
    castRange: 350,
    radius: 60,
    duration: 8000,
    slow: 0.5, // Gegner laufen dort nur halb so schnell
    damage: 5, // pro halbe Sekunde
    desc: 'Eisenspitzen an die Stelle der Maus werfen: Gegner am Boden laufen dort 8 Sekunden lang halb so schnell und verlieren Leben.',
  },
  // ab Karte 3 beim Händler (Wahl «A1 P1», 08.12.)
  aiolos: {
    name: 'Schlauch des Aiolos',
    icon: '🌬️',
    cost: 40,
    fromMap: 3,
    target: 'cone', // Richtung Maus, wie ein Fächer vor dem Helden
    castRange: 240, // so weit reicht der Wind
    angle: 70, // so breit ist der Fächer (Grad)
    push: 130, // so weit fliegen Gegner den Weg zurück (Flieger 1,5-mal, Bosse ein Viertel)
    desc: 'Windstoss Richtung Maus: Alle Gegner vor dem Helden werden ein gutes Stück den Weg zurückgeblasen, Flieger noch weiter, Bosse nur ein wenig.',
  },
  artemis: {
    name: 'Pfeile der Artemis',
    icon: '🏹',
    cost: 45,
    fromMap: 3,
    duration: 10000,
    speed: 2, // so viel schneller schiessen die Türme
    desc: 'Alle Türme schiessen 10 Sekunden lang doppelt so schnell. Spinnennetze auf den Türmen fallen sofort ab.',
  },
  // ab Karte 4 beim Händler (Wahl «T1», 09.12.)
  trojan: {
    name: 'Trojanisches Pferd',
    icon: '🐴',
    cost: 60,
    fromMap: 4,
    target: 'point', // wird wie eine Fähigkeit gezielt, das Pferd steht dann auf dem nächsten Weg
    castRange: 300,
    radius: 80, // Gegner so nah am Pferd bleiben staunend stehen
    wonder: 4000, // so lange staunen sie (Bosse und Seelen nicht)
    count: 4, // dann springen so viele Krieger heraus
    duration: 15000, // und kämpfen so lange mit
    health: 160,
    damage: 14,
    attackDelay: 800,
    desc: 'Ein grosses Holzpferd auf den Weg stellen (Richtung Maus): Die Gegner halten es für ein Geschenk und bleiben 4 Sekunden lang staunend stehen. Dann springen 4 Krieger heraus und kämpfen 15 Sekunden lang mit. Bosse und Seelen lassen sich nicht täuschen.',
  },
};

export const POTION_ORDER = ['nectar', 'hermes', 'fire', 'obolus', 'pomegranate', 'caltrops', 'aiolos', 'artemis', 'trojan'];
