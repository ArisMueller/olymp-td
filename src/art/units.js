import { spriteFromRows, makeTexture, OUTLINE } from './pixel.js';

// Alle Figuren als Pixel-Kunst. Jede Zeile ist eine Pixelreihe, jeder Buchstabe eine Farbe.
// Alle Figuren schauen nach rechts (nach links werden sie gespiegelt).

// ---------- Gegner ----------

const SOLDIER = {
  rows: [
    '......c.....t.',
    '.....ccc...ttt',
    '....hhhhh...w.',
    '...hhhhhhh..w.',
    '...hsssssh..w.',
    '...hsesesh..w.',
    '....ssss....w.',
    '...aAAAAa..gw.',
    '..aaAddAaaagw.',
    '..daAddAa...w.',
    '..d.gggg....w.',
    '....aaaa....w.',
    '....aAaa....w.',
    '....l..l....w.',
    '....l..l....w.',
    '...dd..dd...w.',
  ],
  pal: {
    c: '#a3263a', h: '#3b2350', s: '#d8d0c0', e: '#ff4a3a', a: '#5a2a6e', A: '#7d4396',
    d: '#2a1438', l: '#2b2233', w: '#6b4a2a', t: '#c8ccd4', g: '#b08a3a',
  },
};

const SATYR = {
  rows: [
    '.n......n...',
    '..nfffffn...',
    '..fsssssf...',
    '..fsesesf..c',
    '...sssss..cc',
    '...ffsff..c.',
    '..ssssssssc.',
    '.s.ssssss.c.',
    '.s.ssssss...',
    '...FFFFFF...',
    '...FF..FF...',
    '....FF..FF..',
    '....F....F..',
    '...kk...kk..',
  ],
  pal: {
    n: '#efe3c4', f: '#5a3a1e', s: '#d9a066', e: '#2a1a10', F: '#7a5230', k: '#2a1a10', c: '#8a5a2a',
  },
};

const SKELETON = {
  rows: [
    '....bbbb.....',
    '...bbbbbb....',
    '...bkbbkb....',
    '...bbbbbb..t.',
    '....bBbB...t.',
    '.....bb....t.',
    '..bbbbbbb..t.',
    '.b.bBbBb.bht.',
    '.b.bBbBb..h..',
    '.b..bbb......',
    '....bbb......',
    '....b.b......',
    '....b.b......',
    '....b.b......',
    '...bb.bb.....',
  ],
  pal: { b: '#ebe3cc', B: '#a89e88', k: '#1c130d', t: '#c9ccd2', h: '#7a5a3a' },
};

const HOPLITE = {
  rows: [
    '......rrrr......',
    '.....rrrrrr.....',
    '.....hhhhhh...t.',
    '....hhHHHHhh..t.',
    '....hhekkehh..w.',
    '....hhhkkhhh..w.',
    '.....hhkkhh...w.',
    '.SSSS.aaaaaa..w.',
    'SSSSSSaAAAAaa.w.',
    'SSOSSSaAAAAaagw.',
    'SOOOSSaAaaAa..w.',
    'SSOSSSaaaaaa..w.',
    'SSSSSSgggggg..w.',
    '.SSSS.aAaAaa..w.',
    '......l...l...w.',
    '......L...L...w.',
    '.....LL..LL...w.',
  ],
  pal: {
    r: '#7a1020', h: '#5a606c', H: '#8a919c', e: '#ff5a3a', k: '#14100d', S: '#3c3a36', O: '#8a1a24',
    a: '#4a4f5a', A: '#6c7380', g: '#7a6a4a', l: '#2c2a30', L: '#5a606c', w: '#5a3e24', t: '#c9ccd2',
  },
};

const HARPY = {
  rows: [
    'ww....hhhh....ww',
    'wWw..hhffhh..wWw',
    '.wWw.hfeefh.wWw.',
    '.wWWwhffffhwWWw.',
    '..wWWwbbbbwWWw..',
    '...wWwbBBbwWw...',
    '....wwbbbbww....',
    '......bbbb......',
    '......t..t......',
    '.....tt..tt.....',
  ],
  pal: { w: '#6a2c8a', W: '#a46cc8', h: '#2a1a2e', f: '#b8d0a8', e: '#ff3a3a', b: '#8e44ad', B: '#c48ae0', t: '#e9c25a' },
};

const CENTAUR = {
  rows: [
    '..........hhh....t',
    '.........hhssh...t',
    '.........hsess..w.',
    '..........sss...w.',
    '.........sssss.sw.',
    '........s.ssss.sw.',
    '........s.ssss..w.',
    '..........gggg..w.',
    '..BBBBBBBBBBBBB.w.',
    '.TBBBBBBBBBBBBBBw.',
    'T.BBBBBBBBBBBBBB..',
    'T.BBbBBBBBBBbBBB..',
    '...BbbbbbbbbbbB...',
    '...LL.L....L.LL...',
    '...L..L....L..L...',
    '...L..L....L..L...',
    '..kk.kk...kk.kk...',
  ],
  pal: {
    h: '#2a1a10', s: '#c98a56', e: '#1c130d', w: '#6b4a2a', t: '#c9ccd2', g: '#5b9bd8',
    B: '#7a4a26', b: '#5c361b', T: '#2a1a10', L: '#6a3e1f', k: '#1c130d',
  },
};

const COW = {
  rows: [
    '.............',
    '..wwwwwww.hh.',
    '.wwkkwwwwwhhh',
    'twwkkwwkkwwew',
    't.wwwwwkkwwpp',
    '..wwwwwwwww..',
    '..w.w...w.w..',
    '..k.k...k.k..',
  ],
  pal: { w: '#f4f1ea', k: '#2a2420', h: '#e0d6c0', e: '#1c130d', p: '#e89aa0', t: '#2a2420' },
};

// Der Riesenkrebs (Boss) wird mit Formen gezeichnet
function drawCrab(p) {
  const red = '#c0392b';
  const light = '#e2603f';
  const dark = '#7e1f17';
  // Beine (je 3 pro Seite)
  for (let i = 0; i < 3; i++) {
    const y = 15 + i * 3;
    p.line(9, y, 3, y + 4, dark);
    p.line(3, y + 4, 2, y + 7, dark);
    p.line(31, y, 37, y + 4, dark);
    p.line(37, y + 4, 38, y + 7, dark);
  }
  // Panzer
  p.ellipse(20, 17, 13, 8, dark);
  p.ellipse(20, 16, 13, 7, red);
  p.ellipse(18, 14, 9, 4, light);
  for (let i = 0; i < 5; i++) p.px(13 + i * 3, 19, dark);
  // Scheren
  for (const side of [-1, 1]) {
    const cx = 20 + side * 15;
    p.line(20 + side * 9, 13, cx, 8, dark);
    p.ellipse(cx, 6, 5, 4, red);
    p.ellipse(cx - side, 5, 3, 2, light);
    p.line(cx - side, 6, cx + side * 4, 5, dark); // Spalt zwischen den Scherenhälften
  }
  // Augen auf Stielen
  p.rect(16, 6, 1, 5, dark);
  p.rect(23, 6, 1, 5, dark);
  p.rect(15, 4, 3, 3, '#f4f1ea');
  p.rect(22, 4, 3, 3, '#f4f1ea');
  p.px(16, 5, '#1c130d');
  p.px(23, 5, '#1c130d');
}

// ---------- Helden ----------

const HERKULES = {
  rows: [
    '....mmmmm.....',
    '...mLLLLLm....',
    '..mLLeLeLLm...',
    '..mLsssssLm...',
    '..mLsesesLm.c.',
    '..m.sbbbs.m.cc',
    '...LLbbbLL..cc',
    '..sLLsssLLs.c.',
    '.ss.tttttss.c.',
    '.s..ttttt.sc..',
    '....ggggg.....',
    '....ttttt.....',
    '....s...s.....',
    '....s...s.....',
    '...ww...ww....',
  ],
  pal: {
    m: '#7a4a14', L: '#c8902a', e: '#3a2410', s: '#d9a066', b: '#4a2a14', c: '#8a5a2a',
    t: '#a0522d', g: '#e9c25a', w: '#5a3a1e',
  },
};

const ATHENE = {
  rows: [
    '....ccccc....t',
    '...cHHHHH....t',
    '...HHHHHHH...t',
    '...HsssssH...w',
    '...HsesesH...w',
    '....sssss...gw',
    '..hhwwwwwhh.sw',
    '.GGGwwwwwss.w.',
    'GGoGGwwwww..w.',
    'GoooGbbbbb..w.',
    'GGoGGwwwww..w.',
    '.GGGwwwwwww.w.',
    '....wwwwwww.w.',
    '.....s...s..w.',
    '....kk..kk....',
  ],
  pal: {
    c: '#3d8bfd', H: '#d9a63a', s: '#f0c8a0', e: '#2a2a5a', h: '#5a3a1e', w: '#f4f1ea', G: '#e9c25a',
    o: '#7a8a5a', b: '#3d6fb5', g: '#f0c8a0', k: '#7a5a3a', t: '#e0e4ea',
  },
};

const YANNICK = {
  rows: [
    '....hhhhh.....',
    '...hhhhhhh....',
    '...hsssssh....',
    '...ssesess....',
    '....sssss.....',
    '.....sss......',
    '..jjjjjjjjj...',
    '.sjjjWWWjjjs..',
    '.s.jjjWjjj.sbb',
    '.s.jjWWWjj.bBb',
    '...jjjjjjj..b.',
    '...ooooooo....',
    '...ooo.ooo....',
    '....s...s.....',
    '....v...v.....',
    '...kk...kk....',
  ],
  pal: {
    h: '#3a2614', s: '#e0a878', e: '#1c130d', j: '#2f6fd8', W: '#f4f1ea', o: '#f4f1ea',
    b: '#f2c230', B: '#2f6fd8', v: '#f4f1ea', k: '#1c130d',
  },
};

// ---------- Hopliten der Kaserne und Krieger des Ares ----------

const HOPLITE_ROWS = [
  '....rrr....',
  '...rrrrr.t.',
  '...HHHHH.t.',
  '...HsesH.w.',
  '...HsssH.w.',
  '.BBBtttttg.',
  'BBoBBttttw.',
  'BoooBttttw.',
  'BBoBBggggw.',
  '.BBBtttt.w.',
  '....l..l.w.',
  '....l..l.w.',
  '...kk.kk.w.',
];

const HOPLITE_PAL = {
  r: '#c0392b', H: '#d9a63a', s: '#e0a878', e: '#1c130d', B: '#c9a227', o: '#8a1a24',
  t: '#f4f1ea', g: '#8a6a3a', l: '#d9a63a', k: '#5a3a1e', w: '#6b4a2a',
};

const ARES_PAL = {
  ...HOPLITE_PAL,
  r: '#1c130d', H: '#8a1a1a', B: '#a8261e', o: '#1c130d', t: '#5a1a14', l: '#8a1a1a', g: '#3a2a1a',
};

// Erstellt alle Figuren-Texturen (nur einmal pro Spiel)
export function createUnitTextures(scene) {
  spriteFromRows(scene, 'enemy-soldier', SOLDIER.rows, SOLDIER.pal);
  spriteFromRows(scene, 'enemy-satyr', SATYR.rows, SATYR.pal);
  spriteFromRows(scene, 'enemy-skeleton', SKELETON.rows, SKELETON.pal);
  spriteFromRows(scene, 'enemy-hoplite', HOPLITE.rows, HOPLITE.pal);
  spriteFromRows(scene, 'enemy-harpy', HARPY.rows, HARPY.pal);
  spriteFromRows(scene, 'enemy-centaur', CENTAUR.rows, CENTAUR.pal);
  spriteFromRows(scene, 'enemy-cow', COW.rows, COW.pal);
  makeTexture(scene, 'enemy-crab', 40, 28, drawCrab, { outline: OUTLINE });

  spriteFromRows(scene, 'hero-herkules', HERKULES.rows, HERKULES.pal);
  spriteFromRows(scene, 'hero-athene', ATHENE.rows, ATHENE.pal);
  spriteFromRows(scene, 'hero-yannick', YANNICK.rows, YANNICK.pal);

  spriteFromRows(scene, 'unit-hoplite', HOPLITE_ROWS, HOPLITE_PAL);
  spriteFromRows(scene, 'unit-ares', HOPLITE_ROWS, ARES_PAL);
}
