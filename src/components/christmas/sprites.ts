export interface Grid {
  w: number;
  h: number;
  cells: (string | null)[][];
}

type Rect = [number, number, number, number];
type Pair = [string, string];
type Triple = [string, string, string];
type Item = 'mug' | 'phone' | 'cane' | 'bucket' | 'cake';
type ShortStyle = 'mop' | 'neat' | 'quiff' | 'curlyTop' | 'crop';

export interface Hold {
  item: Item;
  raised: boolean;
  steam?: boolean;
  flash?: boolean;
}

export interface Person {
  name: string;
  hair: Triple;
  hairEnds?: Triple;
  skin: Pair;
  fall: 0 | 1 | 2 | 3;
  texture: 'straight' | 'wavy' | 'curly';
  glasses?: 'rect' | 'round' | 'big';
  frame?: string;
  stubble?: boolean;
  earrings?: boolean;
  outfit: {
    top: Pair;
    sleeves: 'long' | 'short' | 'none';
    neck: 'crew' | 'v' | 'strap' | 'collar';
    collar?: string;
    outer?: Pair;
    dress?: boolean;
    stripes?: string;
    pinstripes?: string;
    pants?: Pair;
  };
  side: { short?: ShortStyle; long?: boolean; volume?: boolean; fringe?: boolean };
  front: string[];
}

const OUTLINE = '#2a2233';
const TREE_OUTLINE = '#0d2f1c';

function hash(x: number, y: number): number {
  let h = (Math.imul(x + 31, 374761393) + Math.imul(y + 17, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

function mix(hex: string, target: string, amount: number): string {
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(target.slice(1), 16);
  const channel = (shift: number) => {
    const from = (a >> shift) & 255;
    const to = (b >> shift) & 255;
    return Math.round(from + (to - from) * amount);
  };
  const value = (channel(16) << 16) | (channel(8) << 8) | channel(0);
  return '#' + value.toString(16).padStart(6, '0');
}

function ramp(hex: string) {
  return { base: hex, shade: mix(hex, '#1a1030', 0.28), light: mix(hex, '#ffffff', 0.3) };
}

export function makeGrid(w: number, h: number): Grid {
  const cells: (string | null)[][] = [];
  for (let y = 0; y < h; y += 1) cells.push(new Array(w).fill(null));
  return { w, h, cells };
}

function rect(g: Grid, x: number, y: number, w: number, h: number, colour: string) {
  for (let yy = y; yy < y + h; yy += 1) {
    for (let xx = x; xx < x + w; xx += 1) {
      if (yy >= 0 && yy < g.h && xx >= 0 && xx < g.w) g.cells[yy][xx] = colour;
    }
  }
}

function blit(g: Grid, sprite: Grid, x: number, y: number) {
  for (let yy = 0; yy < sprite.h; yy += 1) {
    for (let xx = 0; xx < sprite.w; xx += 1) {
      const colour = sprite.cells[yy][xx];
      if (colour) rect(g, x + xx, y + yy, 1, 1, colour);
    }
  }
}

function outline(g: Grid, colour: string): Grid {
  const edge: [number, number][] = [];
  for (let y = 0; y < g.h; y += 1) {
    for (let x = 0; x < g.w; x += 1) {
      if (g.cells[y][x]) continue;
      const near =
        (y > 0 && g.cells[y - 1][x]) ||
        (y < g.h - 1 && g.cells[y + 1][x]) ||
        (x > 0 && g.cells[y][x - 1]) ||
        (x < g.w - 1 && g.cells[y][x + 1]);
      if (near) edge.push([x, y]);
    }
  }
  for (const [x, y] of edge) g.cells[y][x] = colour;
  return g;
}

const PRESENT_SHAPES: [number, number][] = [
  [10, 8],
  [13, 7],
  [8, 11],
];

export function drawPresent(colours: Pair, shape: number): Grid {
  const [w, h] = PRESENT_SHAPES[shape % PRESENT_SHAPES.length];
  const box = ramp(colours[0]);
  const ribbon = ramp(colours[1]);
  const g = makeGrid(w + 2, h + 4);
  const mid = 1 + Math.floor(w / 2) - 1;
  rect(g, 1, 3, w, h, box.base);
  rect(g, 1, 3, w, 1, box.light);
  rect(g, 1, 5, w, 1, box.shade);
  rect(g, w - 1, 4, 2, h - 1, box.shade);
  rect(g, 1, 2 + h, w, 1, box.shade);
  rect(g, mid, 3, 2, h, ribbon.base);
  rect(g, mid, 2 + h, 2, 1, ribbon.shade);
  rect(g, mid - 2, 1, 2, 2, ribbon.base);
  rect(g, mid + 2, 1, 2, 2, ribbon.base);
  rect(g, mid, 2, 2, 1, ribbon.shade);
  rect(g, mid - 2, 1, 1, 1, ribbon.light);
  return outline(g, OUTLINE);
}

const TREE_TIERS: Rect[] = [
  [8, 22, 1, 9],
  [17, 34, 4, 14],
  [28, 47, 7, 19],
  [40, 60, 10, 24],
  [53, 72, 13, 28],
];
const GREENS = ['#0f4a2a', '#176233', '#22803c', '#36a34a', '#6ccb5c'];
const STAR = [
  '....X....',
  '....X....',
  '...XXX...',
  'XXXXXXXXX',
  '.XXXXXXX.',
  '..XXXXX..',
  '..XXXXX..',
  '.XXX.XXX.',
  '.X.....X.',
];
const BAUBLES: [number, number, string][] = [
  [-3, 17, '#d83a3a'],
  [5, 27, '#38C6F4'],
  [-9, 30, '#f6d44b'],
  [1, 39, '#B41E8C'],
  [12, 41, '#d83a3a'],
  [-14, 43, '#38C6F4'],
  [-5, 52, '#f6d44b'],
  [17, 54, '#9b59d0'],
  [7, 55, '#d83a3a'],
  [-19, 56, '#B41E8C'],
  [-11, 66, '#d83a3a'],
  [2, 67, '#38C6F4'],
  [14, 66, '#f6d44b'],
  [23, 68, '#B41E8C'],
  [-23, 68, '#9b59d0'],
];
const LIGHTS: [number, number][] = [
  [2, 14],
  [-5, 23],
  [8, 31],
  [-2, 33],
  [-13, 37],
  [14, 45],
  [-8, 44],
  [5, 47],
  [-18, 50],
  [20, 58],
  [-2, 59],
  [-14, 60],
  [10, 62],
  [-25, 63],
  [25, 70],
  [-5, 71],
  [-17, 70],
  [8, 71],
];
const LIGHT_COLOURS = ['#fff3a8', '#ff7a7a', '#8fe3ff', '#ffffff'];

export function drawTree(tick: number): Grid {
  const g = makeGrid(62, 84);
  const cx = 31;

  rect(g, cx - 3, 73, 6, 8, '#6b4423');
  rect(g, cx + 1, 73, 2, 8, '#4a2e17');
  rect(g, cx - 3, 73, 6, 1, '#3a2412');

  for (let t = TREE_TIERS.length - 1; t >= 0; t -= 1) {
    const [y0, y1, hw0, hw1] = TREE_TIERS[t];
    const height = y1 - y0;
    const above = t > 0 ? TREE_TIERS[t - 1] : null;
    for (let y = y0; y <= y1; y += 1) {
      const v = (y - y0) / height;
      const hw = Math.round(hw0 + (hw1 - hw0) * v);
      const fromBottom = y1 - y;
      for (let x = cx - hw; x < cx + hw; x += 1) {
        const m = (((x - cx) % 6) + 6) % 6;
        if (fromBottom === 0 && m !== 2 && m !== 3) continue;
        if (fromBottom === 1 && (m === 0 || m === 5)) continue;
        const u = (x - cx) / hw;
        let tone = 2;
        if (u < -0.3) tone = 3;
        if (u > 0.4) tone = 1;
        if (above && y <= above[1] + 3 && Math.abs(x - cx) < above[3] + 1) tone = 0;
        else {
          const r = hash(x, y) % 9;
          if (r === 0) tone += 1;
          if (r === 1 || r === 2) tone -= 1;
          if (fromBottom <= 1 && u < 0.3) tone += 1;
        }
        rect(g, x, y, 1, 1, GREENS[Math.max(0, Math.min(4, tone))]);
      }
    }
  }

  for (let t = 1; t < TREE_TIERS.length; t += 1) {
    const [y0, y1, , hw1] = TREE_TIERS[t];
    const span = hw1 - 3;
    for (let dx = -span; dx <= span; dx += 2) {
      const sag = Math.round(4 * (1 - (dx * dx) / (span * span)));
      const y = y0 + Math.round((y1 - y0) * 0.58) + sag + Math.round(dx * 0.12);
      const hw = TREE_TIERS[t][2] + ((hw1 - TREE_TIERS[t][2]) * (y - y0)) / (y1 - y0);
      if (Math.abs(dx) < hw - 1) rect(g, cx + dx, y, 1, 1, (dx / 2) % 2 === 0 ? '#f6d44b' : '#c9952a');
    }
  }

  for (const [dx, y, colour] of BAUBLES) {
    const ball = ramp(colour);
    rect(g, cx + dx, y, 3, 3, ball.base);
    rect(g, cx + dx + 2, y + 1, 1, 2, ball.shade);
    rect(g, cx + dx + 1, y + 2, 1, 1, ball.shade);
    rect(g, cx + dx, y, 1, 1, '#ffffff');
  }

  LIGHTS.forEach(([dx, y], index) => {
    const lit = (index + tick) % 2 === 0;
    const colour = LIGHT_COLOURS[index % LIGHT_COLOURS.length];
    rect(g, cx + dx, y, 1, 1, lit ? colour : mix(colour, '#0f4a2a', 0.6));
    if (lit) {
      rect(g, cx + dx - 1, y, 1, 1, mix(colour, '#22803c', 0.55));
      rect(g, cx + dx + 1, y, 1, 1, mix(colour, '#22803c', 0.55));
      rect(g, cx + dx, y - 1, 1, 1, mix(colour, '#22803c', 0.55));
      rect(g, cx + dx, y + 1, 1, 1, mix(colour, '#22803c', 0.55));
    }
  });

  outline(g, TREE_OUTLINE);

  const star = makeGrid(11, 11);
  STAR.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      if (cell !== 'X') return;
      const colour = x > 5 ? '#d99a1e' : x === 4 && y > 2 && y < 6 ? '#fff3a8' : '#f6d44b';
      rect(star, x + 1, y + 1, 1, 1, tick % 2 === 1 && colour === '#f6d44b' ? '#ffe46b' : colour);
    });
  });
  outline(star, '#7a5410');
  blit(g, star, cx - 6, 0);
  return g;
}

const SIDE_FACE = [
  '..................',
  '..................',
  '.....ssssssss.....',
  '...sssssssssss....',
  '..sssssssssssss...',
  '..ssssssssssssss..',
  '..ssssssssssssss..',
  '..ssssssssssssss..',
  '..ssessssssssss...',
  '.sssesssskssssss..',
  '.sssssssskssssss..',
  '..sssssssssssss...',
  '..ssssssssssss....',
  '..smmsssssssss....',
  '..kssssssssss.....',
  '...ksssssssk......',
  '....kkkkkk........',
];

const SIDE_STUBBLE: Rect[] = [
  [2, 12, 1, 1],
  [5, 13, 5, 1],
  [3, 14, 8, 1],
  [4, 15, 7, 1],
];

const SHORT_SIDE: Record<ShortStyle, { offset: number; rows: string[] }> = {
  mop: {
    offset: 0,
    rows: [
      '...h.hhhhhhhh.h...',
      '..hhhhHHhhhhhhh...',
      '.hhhhHhhhhhhhhhh..',
      '.hhhhhhhhhhhhhhhh.',
      '.hhhhhhhhhhhhhhhh.',
      '.hhh..hhhhhhhhhhh.',
      '.h.....hhhhhhhhhh.',
      '........hhhhhhhhh.',
      '.........hhhhhhhh.',
      '..........hhhhhhh.',
      '...........hhhhh..',
      '............hhh...',
    ],
  },
  neat: {
    offset: 0,
    rows: [
      '..................',
      '.....hhhhhhhh.....',
      '...hhhhHhhhhhhh...',
      '..hhhhhhhhhhhhhh..',
      '..hh...hhhhhhhhh..',
      '..........hhhhhh..',
      '...........hhhhh..',
      '...........hhhhh..',
      '.............hhh..',
      '.............hh...',
    ],
  },
  quiff: {
    offset: 0,
    rows: [
      '...hhhhhh.........',
      '..hhhHHhhhhhh.....',
      '..hhhhHhhhhhhhh...',
      '..hhhhhhhhhhhhhh..',
      '..hh...hhhhhhhhh..',
      '..........hhhhhh..',
      '...........hhhhh..',
      '...........hhhhh..',
      '.............hhh..',
      '.............hh...',
    ],
  },
  curlyTop: {
    offset: 1,
    rows: [
      '...hHhhhHhhhhh....',
      '.hHhhhHhhhhHhhhh..',
      '.hhhHhhhhHhhhhHh..',
      '.hHhhhhHhhhhHhhhh.',
      '.hhhhHhhhhhhhhhh..',
      '..hh...hhHhhhhhh..',
      '..........hhhhhh..',
      '............hhh...',
    ],
  },
  crop: {
    offset: 0,
    rows: [
      '...h.hhh.HH.dd....',
      '...hhhhhhhhhhh....',
      '...hhhhhhhhhhhdd..',
      '....HHhhhhhhHHHhh.',
      '......hhhhhHHHhhhh',
      '........hHHHdddHHH',
      '.........HHdddHHHd',
      '..........HHhhhHH.',
      '...........hhhHHH.',
      '...........hdddh..',
      '............ddh...',
    ],
  },
};

const BLACK_TOP: Pair = ['#1c1a24', '#2f2c3b'];

export const PEOPLE: Person[] = [
  {
    name: 'Cat',
    hair: ['#a8834f', '#d2ab72', '#ecd3a0'],
    skin: ['#d3a383', '#f0c8a8'],
    fall: 2,
    texture: 'straight',
    outfit: {
      top: ['#d9dbe2', '#f4f5f8'],
      sleeves: 'short',
      neck: 'crew',
      stripes: '#3a4466',
      pants: ['#4a3340', '#5f4352'],
    },
    side: { long: true },
    front: [
      '......hhhhhh......',
      '....hhhhhhhhhh....',
      '...hhhHhhhhHhhh...',
      '..hhhHhhsshhHhhh..',
      '..hhHhssssssshhh..',
      '..hhhsssssssssHh..',
      '..hHhssssssssshh..',
      '..hhsssssssssshh..',
      '..hhssessssesshh..',
      '..hHssessssesshh..',
      '..hhsssssssssshH..',
      '..hhscssnnsscshh..',
      '..hHssmttttmsshh..',
      '..hhkssmmmmsskhh..',
      '..hhhksssssskhHh..',
      '..hHh..ksssk..hhh.',
    ],
  },
  {
    name: 'Claire',
    hair: ['#2b2726', '#6e6966', '#b5b1af'],
    skin: ['#cf9f86', '#eec3ab'],
    fall: 0,
    texture: 'curly',
    outfit: {
      top: ['#6f9fcf', '#93bce3'],
      sleeves: 'short',
      neck: 'v',
      dress: true,
      pinstripes: '#b1cfec',
    },
    side: { short: 'crop' },
    earrings: true,
    front: [
      '.....h.hH.Hd.d....',
      '....hhhhhhhhhh....',
      '...hhhhhhhhhhhd...',
      '..HHHHhhhhhhHHHh..',
      '..HHHhssssssHHhh..',
      '..HHssssssssssdH..',
      '..HssssssssssssH..',
      '..hssssssssssssH..',
      '..ssssssssssssss..',
      '..sssessssssesss..',
      '..sssessssssesss..',
      '..osssssnnssssso..',
      '...scsssssssscs...',
      '...ssmttttttmss...',
      '...kssmmmmmmssk...',
      '....kssssssssk....',
      '.....kkssssskk....',
    ],
  },
  {
    name: 'Maria',
    hair: ['#17110f', '#2a1e1a', '#4a372c'],
    hairEnds: ['#5a3a26', '#7a5236', '#9c6f4c'],
    skin: ['#d6a57e', '#f0c9a2'],
    fall: 1,
    texture: 'straight',
    outfit: { top: ['#d9c27a', '#efdd9f'], sleeves: 'short', neck: 'crew', dress: true },
    side: { long: true },
    front: [
      '......hhhhhh......',
      '....hhhhhhhhhh....',
      '...hhhhHhhHhhhh...',
      '..hhhhHhsshHhhhh..',
      '..hhhhsssssshhhh..',
      '..hhhssssssssshh..',
      '..hhsssssssssshh..',
      '..hhsssssssssshh..',
      '..hhssessssesshh..',
      '..hhssessssesshh..',
      '..hhsssssssssshh..',
      '..hhscssnnsscshh..',
      '..hhssmttttmsshh..',
      '..hhksssmmssskhh..',
      '..hhhksssssskhhh..',
      '..hhh.kkssskk.hhh.',
    ],
  },
  {
    name: 'Elena',
    hair: ['#1f1511', '#3a271c', '#8a6238'],
    skin: ['#b5825c', '#d6a27a'],
    fall: 2,
    texture: 'curly',
    outfit: { top: ['#e0a78e', '#f4c7b2'], sleeves: 'short', neck: 'crew', dress: true },
    side: { long: true },
    front: [
      '.....hHhhhhHh.....',
      '...hHhhhHhhhhHhh..',
      '..hhhHhhhhhHhhhHh.',
      '.hHhhhhhsshhhHhhhh',
      'hhhhHhssssssshhHhh',
      'hHhhhsssssssssHhhh',
      'hhhHhssssssssshhHh',
      'hhhhsssssssssshhhh',
      'hHhhssessssesshHhh',
      'hhhHssessssesshhhH',
      'hhHhsssssssssshhHh',
      'hHhhscssnnsscshHhh',
      'hhhHssmttttmsshhhh',
      'hhHhkssmmmmsskhHhh',
      'hHhhhksssssskhhhHh',
      'hhhHh.kkssskk.hHhh',
    ],
  },
  {
    name: 'Alice',
    hair: ['#b9a070', '#e9d9a8', '#fbf3d6'],
    skin: ['#d9a48a', '#f3c7ae'],
    fall: 2,
    texture: 'wavy',
    outfit: { top: ['#d6cdb8', '#f1ead9'], sleeves: 'short', neck: 'crew', dress: true },
    side: { long: true },
    front: [
      '......hhhhhh......',
      '....hhhhhhhhhh....',
      '...hhhHHhhHHhhh...',
      '..hhhHhhsshhHhhh..',
      '..hhHhssssssshHh..',
      '.hhHhssssssssshhh.',
      '.hhhsssssssssshHh.',
      '.hHhsssssssssshhh.',
      '.hhhssessssesshhh.',
      '.hHhssessssesshhh.',
      '.hhhsssssssssshHh.',
      'hhHhscssnnsscshhhh',
      'hhhhssmttttmsshHhh',
      'hHhhkssmmmmsskhhhh',
      'hhhHhksssssskhhHhh',
      'hhHhh.kkssskk.hhhh',
    ],
  },
  {
    name: 'Karen',
    hair: ['#4f1c12', '#7a2f1e', '#a84a2a'],
    skin: ['#d9a892', '#f2cbb5'],
    fall: 3,
    texture: 'straight',
    outfit: { top: ['#9a7fb0', '#baa3cc'], sleeves: 'short', neck: 'crew', dress: true },
    side: { long: true, fringe: true },
    front: [
      '......hhhhhh......',
      '....hhhhhhhhhhh...',
      '...hhHHhhhhhhhhh..',
      '..hhHHhhhhhhhhhhh.',
      '..hHhhhhhhhsshhhh.',
      '.hhhhhhssssssshhh.',
      '.hhhhsssssssssshh.',
      '.hhhssssssssssshh.',
      '.hhhssessssessshh.',
      '.hhhssessssessshh.',
      '.hhhsssssssssshhh.',
      '.hhhscssnnssscshh.',
      '.hhhsssssssssshhh.',
      '.hhhkssmmmmsskhhh.',
      '.hhhhksssssskhhhh.',
      '.hhhh.kkssskk.hhhh',
    ],
  },
  {
    name: 'Natasha',
    hair: ['#17131c', '#2e2530', '#4c4050'],
    skin: ['#b5825c', '#dcab82'],
    fall: 2,
    texture: 'straight',
    outfit: { top: ['#8fae8f', '#b3cbb0'], sleeves: 'short', neck: 'crew', dress: true },
    side: { long: true, volume: true },
    front: [
      '......hhhhhh......',
      '....hhhhhhhhhh....',
      '...hhhHHHHhhhhh...',
      '..hhhHHhhhhhhhhh..',
      '..hhhhhhhhhhhhhh..',
      '.hhhhhhhhhhhhhhhh.',
      '.hhhhhssssssshhhh.',
      '.hhhssssssssssshh.',
      '.hhhsssssssssshhh.',
      '.hhhssessssesshhh.',
      '.hhhssessssesshhh.',
      '.hhhsssssssssshhh.',
      '.hhhssssnnsssshhh.',
      '.hhhksssssssskhhh.',
      '.hhhhkssmmsskhhhh.',
      '.hhhh.kssssk.hhhh.',
      '.hhhh..kssk..hhhh.',
    ],
  },
  {
    name: 'Rohan',
    hair: ['#141118', '#27222b', '#433b47'],
    skin: ['#96643f', '#b9825a'],
    fall: 0,
    texture: 'straight',
    stubble: true,
    outfit: { top: ['#c9c2b4', '#e6e0d3'], sleeves: 'short', neck: 'crew' },
    side: { short: 'neat' },
    front: [
      '.....hhhhhhhh.....',
      '...hhhhHHhhhhhh...',
      '..hhhhhhhhhhhhhh..',
      '..hhhhhhhhhhhhhh..',
      '..hhhsssssssshhh..',
      '..hhsssssssssshh..',
      '..hssssssssssssh..',
      '.ksssssssssssssk..',
      '.ksssessssssesssk.',
      '.ksssessssssesssk.',
      '..sssssnnnnsssss..',
      '..bssssssssssssb..',
      '..bbsmttttttmsbb..',
      '..bbbsmmmmmmsbbb..',
      '...bbbbssssbbbb...',
      '....bbbbbbbbbb....',
    ],
  },
  {
    name: 'Lachlan',
    hair: ['#6b4a2c', '#8f6a40', '#b89460'],
    skin: ['#dcae92', '#f6d2b8'],
    fall: 0,
    texture: 'curly',
    outfit: { top: BLACK_TOP, sleeves: 'short', neck: 'crew' },
    side: { short: 'curlyTop' },
    front: [
      '....hHhhhHhhhh....',
      '..hHhhhHhhhhHhhh..',
      '.hhhHhhhhHhhhhhHh.',
      '.hHhhhhHhhhhHhhhh.',
      '.hhhhHhhhhhHhhhhh.',
      '..hHhhhsshhhhhHh..',
      '...hssssssssssh...',
      '..kssssssssssssk..',
      '..kssessssssessk..',
      '..kssessssssessk..',
      '...sssssnnsssss...',
      '...scsssssssscs...',
      '...ssmttttttmss...',
      '...kssmmmmmmssk...',
      '....kssssssssk....',
      '.....kkssssskk....',
    ],
  },
  {
    name: 'Rob',
    hair: ['#2a1a12', '#4a2f1e', '#6d4a30'],
    skin: ['#c98f6b', '#f0c39c'],
    fall: 0,
    texture: 'straight',
    glasses: 'rect',
    outfit: { top: ['#2f6b4a', '#3f8a60'], sleeves: 'long', neck: 'collar', collar: '#5aa67c' },
    side: { short: 'mop' },
    front: [
      '...h..hhhhhh.h....',
      '..hhhhhhhhhhhhhh..',
      '.hhhhhHHhhhHhhhhh.',
      'hhhhhHhhhhhhhhhhh.',
      'hhhhhhhhhhhhhhhhhh',
      'hhhhhhhhhhhshhhhhh',
      'hhhhhhhshssssshhhh',
      'hhhhhsssssssssshhh',
      'hhsggggggggggggshh',
      'hhggsssgssgsssgghh',
      'hhsgsesgssgsesgshh',
      'hhsgggggssgggggshh',
      '.sssssssnnssssssk.',
      '.sssmttttttmssssk.',
      '.kssssmmmmmmssssk.',
      '..kssssssssssssk..',
      '...kssssssssssk...',
      '....kkssssskk.....',
    ],
  },
  {
    name: 'Gabriel',
    hair: ['#0f0d13', '#1f1b24', '#3a3440'],
    skin: ['#b98562', '#dcab82'],
    fall: 0,
    texture: 'straight',
    glasses: 'round',
    frame: '#15131a',
    outfit: { top: BLACK_TOP, sleeves: 'long', neck: 'collar', collar: '#3d394b' },
    side: { short: 'quiff' },
    front: [
      '......hhhhhhh.....',
      '....hhhHHhhhhhh...',
      '...hhhHhhhhhhhhh..',
      '...hhhhhhhhhhhhh..',
      '..hhhhsssssssshh..',
      '..hhsssssssssshh..',
      '..hssssssssssssh..',
      '..ksgggssssgggsk..',
      '..ggsesggggsesgg..',
      '..kgsssgssgsssgk..',
      '..ksgggssssgggsk..',
      '...sssssnnsssss...',
      '...scsssssssscs...',
      '...ksssmmmmsssk...',
      '....kssssssssk....',
      '.....kkssssskk....',
    ],
  },
];

function headColours(p: Person): Record<string, string> {
  const [hd, hb, hl] = p.hair;
  const [sk, sb] = p.skin;
  return {
    h: hb,
    H: hl,
    d: hd,
    s: sb,
    k: sk,
    e: '#2b2230',
    w: '#ffffff',
    g: p.frame || '#3d3a4a',
    m: '#a8443c',
    t: '#ffffff',
    n: sk,
    c: mix(sb, '#e0566a', 0.3),
    b: mix(sb, hd, 0.2),
    o: '#e0b040',
  };
}

function stamp(g: Grid, rows: string[], x: number, y: number, colours: Record<string, string>) {
  rows.forEach((row, yy) => {
    [...row].forEach((ch, xx) => {
      if (ch !== '.') rect(g, x + xx, y + yy, 1, 1, colours[ch]);
    });
  });
}

function hairFill(g: Grid, rects: Rect[], p: Person, splitY: number) {
  for (const [x, y, w, h] of rects) {
    for (let yy = y; yy < y + h; yy += 1) {
      for (let xx = x; xx < x + w; xx += 1) {
        const set = p.hairEnds && yy >= splitY ? p.hairEnds : p.hair;
        let colour = set[1];
        const r = hash(xx, yy);
        if (p.texture === 'curly') colour = r % 6 === 0 ? set[2] : r % 6 < 3 ? set[0] : set[1];
        else if (p.texture === 'wavy') colour = r % 8 === 0 ? set[2] : r % 8 === 1 ? set[0] : set[1];
        rect(g, xx, yy, 1, 1, colour);
      }
    }
  }
}

const HEIGHT = 46;

const PANTS: Pair = ['#2b2e44', '#3b3f58'];

const FALL_BOTTOM = [0, 1, 4, 9];

const FALL_STRANDS = [0, 1, 3, 5];

function layout(p: Person) {
  const hy = 25 - p.front.length;
  const base = hy + p.front.length;
  return { hy, base, ty: base + 1 };
}

function drawItem(kind: Item): Grid {
  if (kind === 'mug') {
    const g = makeGrid(6, 7);
    rect(g, 1, 1, 4, 5, '#702f8f');
    rect(g, 1, 1, 4, 1, '#4a2c1a');
    rect(g, 1, 2, 1, 4, '#9a5cb8');
    return outline(g, OUTLINE);
  }
  if (kind === 'bucket') {
    const g = makeGrid(8, 9);
    rect(g, 1, 3, 6, 3, '#9aa3b5');
    rect(g, 2, 6, 4, 2, '#9aa3b5');
    rect(g, 5, 4, 2, 2, '#6f788c');
    rect(g, 5, 6, 1, 2, '#6f788c');
    rect(g, 1, 3, 6, 1, '#f6d44b');
    rect(g, 2, 1, 4, 1, '#6f788c');
    rect(g, 1, 2, 1, 1, '#6f788c');
    rect(g, 6, 2, 1, 1, '#6f788c');
    return outline(g, OUTLINE);
  }
  if (kind === 'cake') {
    const g = makeGrid(9, 8);
    rect(g, 1, 6, 7, 1, '#f4f4f6');
    rect(g, 2, 3, 5, 3, '#f3d9b1');
    rect(g, 2, 4, 5, 1, '#e58aa8');
    rect(g, 2, 2, 5, 1, '#fff7f0');
    rect(g, 4, 1, 1, 1, '#d83a3a');
    return outline(g, OUTLINE);
  }
  if (kind === 'phone') {
    const g = makeGrid(5, 7);
    rect(g, 1, 1, 3, 5, '#22222b');
    rect(g, 1, 1, 1, 1, '#8fe3ff');
    return outline(g, OUTLINE);
  }
  const g = makeGrid(6, 10);
  const cells: [number, number][] = [[2, 1], [3, 1], [1, 2], [1, 3], [4, 2], [4, 3], [4, 4], [4, 5], [4, 6], [4, 7], [4, 8]];
  cells.forEach(([x, y], index) => rect(g, x, y, 1, 1, index % 2 === 0 ? '#d83a3a' : '#ffffff'));
  return outline(g, OUTLINE);
}

const HAT_RED = '#d83a3a';
const HAT_WHITE = '#f4f4f6';

function hatFront(g: Grid, hy: number) {
  rect(g, 15, hy - 6, 3, 1, HAT_RED);
  rect(g, 14, hy - 5, 5, 1, HAT_RED);
  rect(g, 13, hy - 4, 7, 1, HAT_RED);
  rect(g, 12, hy - 3, 8, 1, HAT_RED);
  rect(g, 11, hy - 2, 10, 1, HAT_RED);
  rect(g, 10, hy - 1, 11, 1, HAT_RED);
  rect(g, 9, hy, 12, 2, HAT_RED);
  rect(g, 18, hy - 6, 3, 2, HAT_RED);
  rect(g, 20, hy - 5, 2, 3, HAT_RED);
  rect(g, 17, hy - 4, 2, 4, '#a82626');
  rect(g, 20, hy - 3, 3, 3, HAT_WHITE);
  rect(g, 8, hy + 2, 14, 2, HAT_WHITE);
  rect(g, 8, hy + 3, 14, 1, '#d9dbe2');
}

function hatSide(g: Grid, hx: number, hy: number) {
  rect(g, hx + 7, hy - 5, 3, 1, HAT_RED);
  rect(g, hx + 6, hy - 4, 5, 1, HAT_RED);
  rect(g, hx + 5, hy - 3, 7, 1, HAT_RED);
  rect(g, hx + 4, hy - 2, 9, 1, HAT_RED);
  rect(g, hx + 3, hy - 1, 11, 1, HAT_RED);
  rect(g, hx + 2, hy, 13, 2, HAT_RED);
  rect(g, hx + 10, hy - 5, 4, 2, HAT_RED);
  rect(g, hx + 13, hy - 4, 2, 3, HAT_RED);
  rect(g, hx + 10, hy - 3, 2, 3, '#a82626');
  rect(g, hx + 13, hy - 2, 3, 3, HAT_WHITE);
  rect(g, hx + 1, hy + 2, 15, 2, HAT_WHITE);
  rect(g, hx + 1, hy + 3, 15, 1, '#d9dbe2');
}

export function drawFront(p: Person, wave: number | null, hat: boolean): Grid {
  const g = makeGrid(30, HEIGHT);
  const { hy, base, ty } = layout(p);
  const [sk, sb] = p.skin;
  const [td, tb] = p.outfit.top;
  const outer = p.outfit.outer;
  const sleeve = outer || p.outfit.top;
  const [pd, pb] = p.outfit.pants || PANTS;
  const stripes = p.outfit.stripes;
  const bottom = ty + FALL_BOTTOM[p.fall];

  if (p.fall) {
    const back: Rect[] = [];
    if (p.texture === 'curly') {
      back.push([4, hy + 6, 22, bottom - hy - 5]);
      for (let y = hy + 8; y + 2 <= bottom; y += 5) back.push([3, y, 1, 3], [26, y, 1, 3]);
    } else if (p.texture === 'wavy') {
      back.push([5, hy + 8, 20, bottom - hy - 7], [6, bottom + 1, 4, 1], [20, bottom + 1, 4, 1]);
      for (let y = hy + 11; y + 2 <= bottom; y += 6) back.push([4, y, 1, 3], [25, y, 1, 3]);
    } else {
      back.push([6, hy + 8, 18, bottom - hy - 7]);
    }
    hairFill(g, back, p, ty + 2);
  }

  rect(g, 11, ty + 10, 4, 7, pb);
  rect(g, 15, ty + 10, 4, 7, pb);
  rect(g, 15, ty + 11, 1, 6, pd);
  rect(g, 18, ty + 10, 1, 7, pd);
  if (p.outfit.dress) {
    rect(g, 11, ty + 13, 4, 4, sb);
    rect(g, 15, ty + 13, 4, 4, sk);
  }
  rect(g, 10, ty + 17, 5, 2, '#2a2a33');
  rect(g, 15, ty + 17, 5, 2, '#2a2a33');
  rect(g, 10, ty + 17, 10, 1, '#444456');

  rect(g, 13, base, 4, 1, sk);
  rect(g, 10, ty, 10, 10, tb);
  rect(g, 18, ty + 1, 2, 9, td);
  rect(g, 10, ty + 9, 10, 1, td);
  if (p.outfit.dress) {
    rect(g, 9, ty + 9, 12, 5, tb);
    rect(g, 19, ty + 9, 2, 5, td);
    rect(g, 9, ty + 13, 12, 1, td);
  }
  if (outer) {
    rect(g, 10, ty, 2, 10, outer[1]);
    rect(g, 18, ty, 2, 10, outer[0]);
  }
  if (p.outfit.neck === 'crew') rect(g, 13, ty, 4, 1, sk);
  if (p.outfit.neck === 'v') {
    rect(g, 13, ty, 4, 1, sk);
    rect(g, 14, ty + 1, 2, 2, sk);
  }
  if (p.outfit.neck === 'strap') {
    rect(g, 10, ty, 10, 2, sb);
    rect(g, 11, ty, 1, 2, tb);
    rect(g, 18, ty, 1, 2, tb);
    rect(g, 13, ty + 1, 4, 1, sk);
  }
  if (p.outfit.neck === 'collar') {
    rect(g, 12, ty, 2, 2, p.outfit.collar ?? tb);
    rect(g, 16, ty, 2, 2, p.outfit.collar ?? tb);
    rect(g, 14, ty, 2, 1, sk);
    rect(g, 15, ty + 2, 1, 7, td);
  }

  const arm = (x: number, shaded: boolean, from: number) => {
    const cloth = shaded ? sleeve[0] : sleeve[1];
    const flesh = shaded ? sk : sb;
    const covered = p.outfit.sleeves === 'long' ? 7 : p.outfit.sleeves === 'short' ? 3 : 0;
    for (let i = from; i < 9; i += 1) rect(g, x, ty + 1 + i, 2, 1, i < covered ? cloth : flesh);
  };
  arm(8, false, 0);
  if (wave === null) arm(20, true, 0);
  if (stripes) {
    for (let y = ty + 2; y < ty + 9; y += 2) rect(g, 10, y, 10, 1, stripes);
    rect(g, 8, ty + 2, 2, 1, stripes);
    if (wave === null) rect(g, 20, ty + 2, 2, 1, stripes);
  }
  if (p.outfit.pinstripes) {
    const end = p.outfit.dress ? 13 : 9;
    for (let x = 11; x < 20; x += 3) {
      const start = p.outfit.neck === 'v' && x === 14 ? 3 : 1;
      rect(g, x, ty + start, 1, end - start, p.outfit.pinstripes);
    }
  }

  if (p.fall) {
    const end = ty + FALL_STRANDS[p.fall];
    const strands: Rect[] =
      p.texture === 'curly'
        ? [[5, base, 5, end - base + 1], [20, base, 5, end - base + 1]]
        : p.texture === 'wavy'
          ? [[6, base, 4, end - base + 1], [20, base, 4, end - base + 1]]
          : [[7, base, 2, end - base + 1], [21, base, 2, end - base + 1]];
    hairFill(g, strands, p, ty + 2);
  }

  stamp(g, p.front, 6, hy, headColours(p));
  if (hat) hatFront(g, hy);

  if (wave !== null) {
    const cloth = p.outfit.sleeves === 'none' ? sb : sleeve[1];
    const fore = p.outfit.sleeves === 'long' ? sleeve[1] : sb;
    rect(g, 20, ty + 1, 2, 2, cloth);
    if (wave === 0) {
      rect(g, 22, ty - 1, 2, 3, cloth);
      rect(g, 23, ty - 5, 2, 4, fore);
      rect(g, 23, ty - 8, 2, 3, sb);
    } else {
      rect(g, 22, ty - 1, 2, 3, cloth);
      rect(g, 24, ty - 4, 2, 4, fore);
      rect(g, 26, ty - 7, 2, 3, sb);
    }
  }

  return outline(g, OUTLINE);
}

export function drawSide(
  p: Person,
  frame: number,
  carrying: Pair | null,
  hold: Hold | null,
  hat: boolean,
): Grid {
  const g = makeGrid(30, HEIGHT);
  const { base, ty } = layout(p);
  const [sk, sb] = p.skin;
  const [td, tb] = p.outfit.outer || p.outfit.top;
  const stride = frame % 2 === 0;
  const nearForward = frame === 0;
  const dy = stride ? 1 : 0;
  const up = (x: number, y: number, w: number, h: number, colour: string) =>
    rect(g, x, y + dy, w, h, colour);
  const pants = p.outfit.dress ? sb : (p.outfit.pants || PANTS)[1];
  const pantsShade = p.outfit.dress ? sk : (p.outfit.pants || PANTS)[0];

  const leg = (forward: boolean, colour: string, shoe: string) => {
    if (forward) {
      rect(g, 13, ty + 10, 5, 3, colour);
      rect(g, 11, ty + 13, 5, 4, colour);
      rect(g, 9, ty + 17, 7, 2, shoe);
    } else {
      rect(g, 15, ty + 10, 5, 3, colour);
      rect(g, 17, ty + 13, 5, 3, colour);
      rect(g, 18, ty + 16, 5, 2, shoe);
    }
  };
  if (stride) {
    leg(!nearForward, pantsShade, '#1d1d25');
    leg(nearForward, pants, '#2a2a33');
  } else {
    rect(g, 14, ty + 10, 5, 7, pants);
    rect(g, 18, ty + 10, 1, 7, pantsShade);
    rect(g, 12, ty + 17, 7, 2, '#2a2a33');
  }

  up(13, ty, 8, 10, tb);
  up(19, ty + 1, 2, 9, td);
  up(13, ty + 9, 8, 1, td);
  if (p.outfit.dress) {
    up(12, ty + 9, 10, 5, tb);
    up(20, ty + 9, 2, 5, td);
    up(12, ty + 13, 10, 1, td);
  }
  if (p.outfit.outer && !carrying) up(13, ty + 1, 1, 8, p.outfit.top[1]);
  if (p.outfit.neck === 'strap') up(13, ty, 8, 2, sb);
  if (p.outfit.neck === 'collar') up(13, ty, 3, 2, p.outfit.collar ?? tb);
  up(15, base, 4, 1, sk);
  if (p.outfit.stripes) {
    for (let y = ty + 2; y < ty + 9; y += 2) up(13, y, 8, 1, p.outfit.stripes);
  }
  if (p.outfit.pinstripes) {
    const end = p.outfit.dress ? 13 : 9;
    for (let x = 14; x < 21; x += 3) up(x, ty + 1, 1, end - 1, p.outfit.pinstripes);
  }

  const hx = 8;
  const hy = base - SIDE_FACE.length + dy;
  const colours = headColours(p);
  stamp(g, SIDE_FACE, hx, hy, colours);
  if (p.stubble) for (const [x, y, w, h] of SIDE_STUBBLE) rect(g, hx + x, hy + y, w, h, colours.b);
  if (p.earrings) rect(g, hx + 9, hy + 11, 1, 2, colours.o);

  if (p.side.short) {
    const short = SHORT_SIDE[p.side.short];
    stamp(g, short.rows, hx, hy - short.offset, colours);
  } else {
    const bottom = ty + FALL_BOTTOM[p.fall] + dy;
    const local: Rect[] = [[5, 1, 8, 1], [3, 2, 12, 1], [2, 3, 14, 1], [2, 4, 2, 1], [7, 4, 10, 1], [7, 5, 10, 3], [8, 8, 9, 9]];
    if (p.side.volume) local.push([4, -1, 8, 1], [3, 0, 11, 1], [2, 1, 13, 1]);
    if (p.side.fringe) local.push([2, 4, 5, 1], [2, 5, 3, 1]);
    if (p.texture === 'wavy') local.push([17, 6, 1, 2], [17, 11, 1, 2], [7, 9, 1, 2]);
    if (p.texture === 'curly') local.push([6, 4, 12, 13], [4, 0, 9, 1], [2, 1, 15, 3], [18, 5, 1, 3], [18, 10, 1, 3]);
    const rects = local.map(([x, y, w, h]): Rect => [hx + x, hy + y, w, h]);
    const top = base + dy;
    if (p.texture === 'curly') rects.push([18, top, 9, bottom - top + 1], [27, top + 1, 1, 3]);
    else if (p.texture === 'wavy') rects.push([19, top, 7, bottom - top + 1], [26, top + 2, 1, 3], [26, top + 8, 1, 2]);
    else rects.push([19, top, 6, bottom - top + 1]);
    hairFill(g, rects, p, ty + 2 + dy);
  }

  if (p.glasses) {
    const f = colours.g;
    const tall = p.glasses === 'big' ? 1 : 0;
    const gx = hx + 2;
    const gy = hy + 7;
    if (p.glasses === 'round') {
      rect(g, gx + 1, gy, 2, 1, f);
      rect(g, gx + 1, gy + 3, 2, 1, f);
    } else {
      rect(g, gx, gy, 4 + tall, 1, f);
      rect(g, gx, gy + 3 + tall, 4 + tall, 1, f);
    }
    rect(g, gx, gy + 1, 1, 2 + tall, f);
    rect(g, gx + 3 + tall, gy + 1, 1, 2 + tall, f);
    rect(g, gx + 1, gy + 1, 1, 2, '#ffffff');
    rect(g, gx + 4 + tall, gy + 1, 4 - tall, 1, f);
  }

  if (hat) hatSide(g, hx, hy);

  const covered = p.outfit.sleeves;
  const upper = covered === 'none' ? sb : tb;
  const upperShade = covered === 'none' ? sk : td;
  const lower = covered === 'long' ? tb : sb;
  const lowerShade = covered === 'long' ? td : sk;
  up(15, ty + 1, 3, 4, upper);
  up(14, ty + 1, 1, 4, upperShade);
  up(18, ty + 1, 1, 4, upperShade);
  if (carrying) {
    blit(g, drawPresent(carrying, 0), 1, ty - 5 + dy);
    up(15, ty + 1, 3, 4, upper);
    up(9, ty + 4, 9, 3, lower);
    up(9, ty + 7, 9, 1, lowerShade);
    up(7, ty + 4, 2, 3, sb);
  } else if (hold) {
    const item = drawItem(hold.item);
    if (hold.raised) {
      const top =
        hold.item === 'phone' || hold.item === 'bucket' ? ty - 11 : hold.item === 'mug' ? ty - 9 : ty - 10;
      up(13, ty + 2, 3, 3, lower);
      up(11, ty - 1, 3, 3, lower);
      up(9, ty - 4, 2, 3, sb);
      blit(g, item, 9 - item.w, top + dy);
      if (hold.flash) {
        up(0, ty - 10, 3, 1, '#ffffff');
        up(1, ty - 11, 1, 3, '#ffffff');
      }
    } else {
      up(10, ty + 4, 8, 3, lower);
      up(10, ty + 7, 8, 1, lowerShade);
      up(8, ty + 4, 2, 3, sb);
      blit(g, item, 9 - item.w, ty + 7 - item.h + dy);
      if (hold.item === 'mug') up(5 + (hold.steam ? 1 : 0), ty - 2, 1, 1, '#c9cbd3');
    }
  } else {
    const swing = stride ? (nearForward ? 2 : -2) : 0;
    up(15 + swing, ty + 5, 3, 3, lower);
    up(14 + swing, ty + 5, 1, 3, lowerShade);
    up(18 + swing, ty + 5, 1, 3, lowerShade);
    up(15 + swing + Math.sign(swing), ty + 8, 3, 2, sb);
  }

  if (p.outfit.stripes) up(15, ty + 2, 3, 1, p.outfit.stripes);

  return outline(g, OUTLINE);
}

const DUCKLING_ROWS = ['..yy....', '.yeyy...', 'ooyyy..y', '..yyyyyy', '..yyyyyy', '...dyyd.'];

const DUCKLING_COLOURS = { y: '#f7d84a', d: '#e0b53a', e: '#2a2233', o: '#f08a2e' };

export function drawDuckling(frame: number): Grid {
  const g = makeGrid(10, 9);
  const feet = frame % 2 === 0 ? '...o.o..' : '..o...o.';
  stamp(g, [...DUCKLING_ROWS, feet], 1, 1, DUCKLING_COLOURS);
  return outline(g, OUTLINE);
}

export const PRESENT_COLOURS: Pair[] = [
  ['#d83a3a', '#f6d44b'],
  ['#38C6F4', '#ffffff'],
  ['#B41E8C', '#f6d44b'],
  ['#702f8f', '#FF8C50'],
  ['#2e9e4f', '#d83a3a'],
];
