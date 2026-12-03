'use strict';
/* =========================================================
   규민이 때리기 — 픽셀 격투 (스토리 모드 + 대전 모드)
   ========================================================= */
const W = 256, H = 144, GROUND = 128;
const GRAV = 620, JUMP = 215;
const HERO = '양정우';
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
const wrap = document.getElementById('wrap');
const FONT = "'Galmuri11', 'Galmuri9', 'Apple SD Gothic Neo', monospace";
let K = 1;

const IS_TOUCH = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
if (IS_TOUCH) document.body.classList.add('touch');
const touchUI = () => document.body.classList.contains('touch');
addEventListener('touchstart', () => {
  if (!document.body.classList.contains('touch')) { document.body.classList.add('touch'); resize(); }
}, { passive: true });

function resize() {
  const dpr = window.devicePixelRatio || 1;
  const s = Math.min(wrap.clientWidth / W, wrap.clientHeight / H);
  // integer backing scale for crisp pixels, CSS scale fills the space
  K = Math.max(1, s * dpr >= 2 ? Math.floor(s * dpr) : Math.ceil(s * dpr));
  cv.width = W * K; cv.height = H * K;
  cv.style.width = Math.floor(W * s) + 'px';
  cv.style.height = Math.floor(H * s) + 'px';
}
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 200));
resize();

/* ---------------- palette ---------------- */
const P = {
  ink: '#1a1c2c', red: '#b13e53', orange: '#ef7d57', yellow: '#ffcd75', lgreen: '#a7f070',
  green: '#38b764', teal: '#257179', navy: '#29366f', blue: '#3b5dc9', sky: '#41a6f6',
  cyan: '#73eff7', white: '#f4f4f4', lgray: '#94b0c2', gray: '#566c86', dgray: '#333c57', pink: '#ff8fa3',
  purple: '#5d275d',
};

/* ---------------- sprites ---------------- */
function makeSprite(rows, pal) {
  const h = rows.length, w = rows[0].length;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = rows[y][x];
    if (ch !== '.' && pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); }
  }
  return c;
}
const WHITE = new Proxy({}, { get: () => '#ffffff' });

const HEAD_ROWS = [
  '.....kkkkkkkkkk.....',
  '...kkhhhhhhhhhhkk...',
  '..khhhHHHhhhhhhhhk..',
  '.khhhHHhhhhhhhhhhhk.',
  '.khhhhhhhhhhhhhhhhk.',
  'khhhhhhhhhhhhhhhhhhk',
  'khhhsshhhhhhsshhhhhk',
  'khhssssshhhssssshhhk',
  'khssssssssssssssshhk',
  'kssssssssssssssssssk',
  'kssssssssssssssssssk',
  'kssssssssssssssssssk',
  'kssssssssssssssssssk',
  'kssssssssssssssssssk',
  '.kssssssssssssssssk.',
  '.kssssssssssssssssk.',
  '..kSssssssssssssSk..',
  '...kkSSssssssSSkk...',
];
const rowsWith = (edits) => HEAD_ROWS.map((r, y) => (edits[y] !== undefined ? edits[y] : r));

// 안경 테 (규민) — 렌즈 문자만 바꿔서 선글라스로도 씀
function glassesPx(lens) {
  const out = [];
  for (const [x0, x1] of [[3, 8], [11, 16]]) {
    for (let x = x0; x <= x1; x++) out.push(['g', x, 9], ['g', x, 12]);
    for (const y of [10, 11]) { out.push(['g', x0, y], ['g', x1, y]); for (let x = x0 + 1; x < x1; x++) out.push([lens, x, y]); }
  }
  out.push(['g', 9, 10], ['g', 10, 10], ['g', 1, 10], ['g', 2, 10], ['g', 17, 10], ['g', 18, 10], ['L', 7, 10], ['L', 15, 10]);
  return out;
}
const GLASSES = glassesPx('l');
const SUNGLASSES = glassesPx('q');
const MONOCLE = [['y',13,9],['y',14,9],['y',12,10],['y',12,11],['y',15,10],['y',15,11],['y',13,12],['y',14,12],['y',16,13],['y',16,14],['y',17,15]];
const MUSTACHE = [['k',6,14],['k',7,14],['k',8,14],['k',11,14],['k',12,14],['k',13,14],['k',8,13],['k',9,13],['k',10,13],['k',11,13]];

const EYES = [['e',5,10],['e',6,10],['e',5,11],['e',6,11],['e',13,10],['e',14,10],['e',13,11],['e',14,11],['w',5,10],['w',13,10]];
const X_EYES = [['k',4,10],['k',6,10],['k',5,11],['k',4,12],['k',6,12],['k',13,10],['k',15,10],['k',14,11],['k',13,12],['k',15,12]];
const BROWS = [['k',4,8],['k',5,8],['k',6,9],['k',15,8],['k',14,8],['k',13,9]];
const CHEEKS = [['c',3,13],['c',4,13],['c',15,13],['c',16,13]];
const SMIRK = [['k',8,15],['k',9,16],['k',10,16],['k',11,15]];
const FLAT = [['k',8,15],['k',9,15],['k',10,15],['k',11,15]];
const GRIN = [['k',7,14],['k',8,15],['k',9,15],['k',10,15],['k',11,15],['k',12,14],['m',9,16],['m',10,16]];
const O_MOUTH = [['k',9,14],['k',10,14],['k',8,15],['k',11,15],['k',9,16],['k',10,16],['m',9,15],['m',10,15]];
const TONGUE = [['k',8,15],['k',9,15],['k',10,15],['k',11,15],['m',9,16],['m',10,16],['m',9,17],['m',10,17]];
const WINK_R = [['e',13,10],['e',14,10],['e',13,11],['e',14,11],['w',13,10],['k',4,11],['k',5,11],['k',6,11],['k',7,11]];
const TEARS = [['t',4,13],['t',4,14],['t',15,13],['t',15,14]];

const BASE_PAL = { k: P.ink, h: '#2b2238', H: '#5a4a78', s: '#ffd2a8', S: '#e8a07a', e: P.ink, w: '#ffffff',
  c: P.pink, m: '#e0475b', g: P.ink, l: '#d7ecff', L: '#ffffff', t: '#73c7f7', q: '#29366f', y: P.yellow,
  b: '#e0475b', B: P.red, z: '#c98e6c', p: '#f2d0a0', v: '#1f2a57', d: '#2b2238', a: P.blue, n: P.yellow, o: P.green, f: '#d98a7a' };
const CAP_ROWS = HEAD_ROWS.map((r, y) => (y === 5 ? 'kvvvvvvvvvvvvvvvvvvk' : (y === 6 || y === 7) ? r.replace(/h/g, 'd') : r));
const LONG_ROWS = HEAD_ROWS.map((r, y) => {
  if (y < 8 || y > 15) return r;
  const a = r.split('');
  for (const x of [1, 2]) if (a[x] === 's') { a[x] = 'h'; break; }
  for (const x of [18, 17]) if (a[x] === 's') { a[x] = 'h'; break; }
  return a.join('');
});
const SLICK_ROWS = rowsWith({ 6: 'khhsssssssssssssshhk', 7: 'khssssssssssssssshhk' });

const HEAD_DEFS = {
  me: {
    rows: rowsWith({ 4: '.kbbbbbbbbbbbbbbbbk.', 5: 'kBBBBBBBBBBBBBBBBBBk' }),
    pal: { h: '#6b4226', H: '#9a6a3c' },
    faces: { normal: [...EYES, ...BROWS, ...FLAT], hit: [...X_EYES, ...O_MOUTH],
      win: [['k',4,11],['k',5,10],['k',6,10],['k',7,11],['k',12,11],['k',13,10],['k',14,10],['k',15,11], ...CHEEKS, ...GRIN],
      angry: [...EYES, ...BROWS, ...O_MOUTH] },
  },
  gyumin: {
    rows: HEAD_ROWS, pal: {},
    faces: { normal: [...GLASSES, ...EYES, ...CHEEKS, ...SMIRK], taunt: [...GLASSES, ...WINK_R, ...CHEEKS, ...TONGUE],
      hit: [...GLASSES, ['k',4,11],['k',5,11],['k',6,11],['k',7,11],['k',12,11],['k',13,11],['k',14,11],['k',15,11], ...TEARS, ...O_MOUTH],
      glint: [...GLASSES.map(([, x, y]) => ['L', x, y]), ['g',9,10],['g',10,10], ...SMIRK] },
  },
  chulsoo: {
    rows: HEAD_ROWS, pal: { h: '#3a2a1a', H: '#6b4a2a' },
    faces: { normal: [...SUNGLASSES, ['k',8,15],['k',9,15],['k',10,15],['k',11,14]], taunt: [...SUNGLASSES, ...TONGUE],
      hit: [...SUNGLASSES, ...TEARS, ...O_MOUTH] },
  },
  mansu: {
    rows: rowsWith({ 6: 'khhssssssssssssssshk', 7: 'khsssssssssssssssshk' }),
    pal: { h: '#4a4048', H: '#6a6070' },
    faces: { normal: [...EYES, ...BROWS, ...FLAT, ['z',6,16],['z',8,16],['z',11,16],['z',13,16]],
      taunt: [...EYES, ...BROWS, ...GRIN], hit: [...X_EYES, ...O_MOUTH, ['z',6,16],['z',13,16]] },
  },
  youngchul: {
    rows: HEAD_ROWS, pal: { h: '#e8b030', H: '#fff1a8' },
    faces: { normal: [...EYES, ...GRIN, ['p',14,13],['p',15,13],['p',16,13],['S',15,13]],
      taunt: [...WINK_R, ...TONGUE, ['p',14,13],['p',15,13],['p',16,13]], hit: [...X_EYES, ...O_MOUTH, ['p',14,13],['p',15,13],['p',16,13]] },
  },
  park: {
    rows: HEAD_ROWS, pal: { h: '#566c86', H: '#94b0c2', l: '#fff6c7' },
    faces: { normal: [...EYES, ...MONOCLE, ...MUSTACHE, ['k',4,8],['k',5,8],['k',6,8]],
      taunt: [...EYES, ...MONOCLE, ...MUSTACHE, ['m',9,16],['m',10,16],['k',9,15],['k',10,15]],
      hit: [...X_EYES, ...O_MOUTH, ...MUSTACHE] },
  },
  // ---- 2편 ----
  doyun: {
    rows: CAP_ROWS, pal: { h: P.teal, H: '#3fa0a8' },
    faces: { normal: [...EYES, ['k',4,9],['k',5,9],['k',6,9],['k',13,9],['k',14,9],['k',15,9], ...SMIRK],
      taunt: [...WINK_R, ...TONGUE], hit: [...X_EYES, ...O_MOUTH] },
  },
  taeho: {
    rows: rowsWith({ 6: 'khhssssssssssssssshk', 7: 'khsssssssssssssssshk' }), pal: { h: '#2b2238', H: '#4a3d5c' },
    faces: { normal: [...EYES, ...BROWS, ...FLAT, ['m',15,12],['m',16,13]], taunt: [...EYES, ...BROWS, ...GRIN],
      hit: [...X_EYES, ...O_MOUTH] },
  },
  harin: {
    rows: HEAD_ROWS, pal: { h: P.pink, H: '#ffd0d8' },
    faces: { normal: [...EYES, ...CHEEKS, ...SMIRK, ['a',3,14],['a',4,15],['n',16,12],['o',15,15]],
      taunt: [...WINK_R, ...TONGUE, ['a',3,14],['n',16,12]], hit: [...X_EYES, ...O_MOUTH, ['a',3,14],['o',15,15]] },
  },
  gangcheol: {
    rows: LONG_ROWS, pal: { h: '#29203a', H: '#5a4a78' },
    faces: { normal: [['e',5,11],['e',6,11],['e',13,11],['e',14,11],['k',4,9],['k',5,9],['k',6,10],['k',15,9],['k',14,9],['k',13,10], ...FLAT],
      taunt: [['e',5,11],['e',6,11],['e',13,11],['e',14,11],['k',4,9],['k',5,9],['k',6,10],['k',15,9],['k',14,9],['k',13,10], ...GRIN],
      hit: [...X_EYES, ...O_MOUTH] },
  },
  jiwoon: {
    rows: SLICK_ROWS, pal: { h: '#3a2a5a', H: '#8a7ab0' },
    faces: { normal: [['k',5,10],['k',6,10],['e',5,11],['e',6,11],['k',13,10],['k',14,10],['e',13,11],['e',14,11], ...SMIRK],
      taunt: [['k',5,10],['k',6,10],['e',5,11],['e',6,11],['k',13,10],['k',14,10],['e',13,11],['e',14,11], ...GRIN],
      hit: [...X_EYES, ...O_MOUTH] },
  },
};
// ---- 외전 ----
// 임소리의 동그란 안경: 모서리를 깎은 로즈골드 테 (규민이의 각진 검은 테와 구별)
const ROUND_GLASSES = [];
for (const [x0, x1] of [[3, 8], [11, 16]]) {
  for (let x = x0 + 1; x < x1; x++) ROUND_GLASSES.push(['f', x, 8], ['f', x, 12]);
  for (const y of [9, 10, 11]) { ROUND_GLASSES.push(['f', x0, y], ['f', x1, y]); for (let x = x0 + 1; x < x1; x++) ROUND_GLASSES.push(['l', x, y]); }
}
ROUND_GLASSES.push(['f', 9, 10], ['f', 10, 10], ['f', 1, 10], ['f', 2, 10], ['f', 17, 10], ['f', 18, 10], ['L', 7, 9], ['L', 15, 9]);
const HAIRPIN = [['b', 14, 3], ['b', 15, 3], ['B', 15, 4], ['b', 16, 4]];
const SORI_ROWS = rowsWith({ 6: 'khhhhhhhhhhhhhhhhhhk', 7: 'khhhsshhhhhhsshhhhhk' }).map((r, y) => LONG_ROWS[y] !== HEAD_ROWS[y] && y > 7 ? LONG_ROWS[y] : r);
HEAD_DEFS.sori = {
  rows: SORI_ROWS, pal: { h: '#6b4226', H: '#9a6a3c', b: P.pink, B: '#e0607e' },
  faces: {
    normal: [...ROUND_GLASSES, ...EYES, ...CHEEKS, ['k',9,15],['k',10,15], ...HAIRPIN],
    hit:    [...ROUND_GLASSES, ['k',4,10],['k',5,10],['k',6,10],['k',7,10],['k',12,10],['k',13,10],['k',14,10],['k',15,10], ...TEARS, ...O_MOUTH, ...HAIRPIN],
    win:    [...ROUND_GLASSES, ['k',4,11],['k',5,10],['k',6,10],['k',7,11],['k',12,11],['k',13,10],['k',14,10],['k',15,11], ...CHEEKS, ...GRIN, ...HAIRPIN],
    angry:  [...ROUND_GLASSES, ...EYES, ['k',4,7],['k',5,7],['k',12,7],['k',13,7], ...O_MOUTH, ...HAIRPIN],
  },
};
// 외전2: 윤미수(긴 흑갈색 머리, 안경 없음)와 동생 윤형노
const MISU_ROWS = rowsWith({ 6: 'khhhhhhhhhhhhhhhhhhk', 7: 'khhhhshhhhhhhshhhhhk' }).map((r, y) => LONG_ROWS[y] !== HEAD_ROWS[y] && y > 7 ? LONG_ROWS[y] : r);
const GLARE = [['k',4,9],['k',5,9],['k',6,9],['k',7,10],['k',15,9],['k',14,9],['k',13,9],['k',12,10]]; // 째려보는 눈썹
HEAD_DEFS.misu = {
  rows: MISU_ROWS, pal: { h: '#241c30', H: '#4a3d5c' },
  faces: {
    normal: [...EYES, ...GLARE, ...FLAT],
    hit:    [...X_EYES, ...O_MOUTH],
    win:    [['e',5,11],['e',6,11],['e',13,11],['e',14,11],['k',4,10],['k',5,10],['k',6,10],['k',13,10],['k',14,10],['k',15,10], ...SMIRK],
    angry:  [...EYES, ['k',4,8],['k',5,8],['k',6,9],['k',7,9],['k',15,8],['k',14,8],['k',13,9],['k',12,9], ...O_MOUTH],
  },
};
HEAD_DEFS.hyungno = {
  rows: rowsWith({ 4: '.khhhhhhhhhhhhhhhhk.', 6: 'khhshhhhhhhhhhhshhhk' }), pal: { h: '#241c30', H: '#4a3d5c' },
  faces: { normal: [...EYES, ...CHEEKS, ...GRIN], win: [...EYES, ...CHEEKS, ...GRIN], hit: [...X_EYES, ...O_MOUTH] },
};
HEAD_DEFS.minji = {
  rows: rowsWith({ 4: '.kbbbbbbbbbbbbbbbbk.' }), pal: { h: '#2b2238', H: '#4a3d5c', b: P.pink },
  faces: { normal: [...EYES, ...CHEEKS, ...GRIN], taunt: [...WINK_R, ...CHEEKS, ...TONGUE], hit: [...X_EYES, ...O_MOUTH] },
};
const TIRED = [['e',5,11],['e',6,11],['e',13,11],['e',14,11],['z',5,12],['z',6,12],['z',13,12],['z',14,12]];
HEAD_DEFS.jaehyun = {
  rows: CAP_ROWS, pal: { h: P.gray, H: P.lgray, v: P.dgray },
  faces: { normal: [...TIRED, ...FLAT], taunt: [...TIRED, ...GRIN], hit: [...X_EYES, ...O_MOUTH] },
};
HEAD_DEFS.hangyeol = {
  rows: SLICK_ROWS, pal: { h: '#3b3b5a', H: '#6a6a8a' },
  faces: { normal: [...EYES, ...BROWS, ...FLAT], taunt: [...EYES, ...BROWS, ...SMIRK], hit: [...X_EYES, ...O_MOUTH] },
};
// 스트리머 이규민: 원래 얼굴들에 헤드셋을 얹어요
const HEADSET = [];
for (let x = 4; x <= 15; x++) HEADSET.push(['q', x, 1]);
for (const y of [8, 9, 10, 11]) HEADSET.push(['q', 0, y], ['q', 1, y], ['q', 18, y], ['q', 19, y]);
HEADSET.push(['q', 2, 12], ['q', 3, 13], ['q', 4, 14], ['n', 5, 14]);
HEAD_DEFS.gyuminStream = {
  rows: HEAD_ROWS, pal: { q: '#e0475b', n: P.white },
  faces: Object.fromEntries(Object.entries(HEAD_DEFS.gyumin.faces).map(([k, v]) => [k, [...v, ...HEADSET]])),
};
function headSprite(rows, pal, face) {
  const a = rows.map(r => r.split(''));
  for (const [ch, x, y] of face) if (y < a.length) a[y][x] = ch;
  return makeSprite(a, pal);
}
const HEAD = {};
for (const id in HEAD_DEFS) {
  const d = HEAD_DEFS[id], pal = { ...BASE_PAL, ...d.pal };
  HEAD[id] = {};
  for (const f in d.faces) HEAD[id][f] = headSprite(d.rows, pal, d.faces[f]);
}
HEAD.white = makeSprite(HEAD_ROWS, WHITE);
HEAD.gyuminEvil = HEAD.gyumin;
const headOf = (id, face) => HEAD[id][face] || HEAD[id].normal;

/* ---------------- stage backgrounds ---------------- */
function bgCanvas() { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; }
function seeded(n) { let s = n; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

const BG_MAKERS = {
  roof(night = false) {
    const [c, g] = bgCanvas(); const rnd = seeded(11);
    const bands = night ? [[0, '#0b0c18'], [28, '#141526'], [52, '#1f2a57'], [74, '#29366f']]
      : [[0, '#3b2a5a'], [18, P.purple], [34, '#8a3359'], [48, P.red], [60, '#d4584f'], [70, P.orange], [80, '#f7a35c']];
    for (const [y, col] of bands) { g.fillStyle = col; g.fillRect(0, y, W, H - y); }
    if (night) {
      for (let i = 0; i < 26; i++) { g.fillStyle = P.white; g.fillRect(rnd() * W | 0, rnd() * 50 | 0, 1, 1); }
      g.fillStyle = '#fff6c7';
      for (let y = -9; y <= 9; y++) { const hw = Math.round(Math.sqrt(81 - y * y)); g.fillRect(200 - hw, 36 + y, hw * 2, 1); }
      g.fillStyle = '#e8dca0'; g.fillRect(196, 32, 3, 3); g.fillRect(203, 40, 2, 2);
    } else {
    g.fillStyle = '#fff1a8';
    for (let y = -13; y <= 13; y++) { const hw = Math.round(Math.sqrt(169 - y * y)); g.fillRect(196 - hw, 82 + y, hw * 2, 1); }
    g.fillStyle = P.yellow;
    for (let y = -10; y <= 10; y++) { const hw = Math.round(Math.sqrt(100 - y * y)); g.fillRect(196 - hw, 82 + y, hw * 2, 1); }
    }
    let x = 0;
    while (x < W) { const w = 8 + (rnd() * 18 | 0), h = 14 + (rnd() * 26 | 0); g.fillStyle = '#5a3a6a'; g.fillRect(x, 96 - h, w, h + 10); x += w + (rnd() * 3 | 0); }
    x = -4;
    while (x < W) {
      const w = 12 + (rnd() * 20 | 0), h = 8 + (rnd() * 20 | 0);
      g.fillStyle = P.dgray; g.fillRect(x, 100 - h, w, h + 10);
      for (let wy = 100 - h + 3; wy < 100; wy += 4) for (let wx = x + 2; wx < x + w - 2; wx += 4)
        if (rnd() < (night ? 0.55 : 0.3)) { g.fillStyle = P.yellow; g.fillRect(wx, wy, 2, 2); }
      x += w + 2;
    }
    if (night) { // 지운문구 네온 간판
      g.fillStyle = P.ink; g.fillRect(118, 56, 46, 12);
      g.fillStyle = P.pink; g.fillRect(119, 57, 44, 10);
      g.fillStyle = P.white; for (let k = 0; k < 4; k++) g.fillRect(123 + k * 10, 59, 6, 6);
    }
    g.fillStyle = P.lgray; g.fillRect(6, 70, 40, 46);
    g.fillStyle = P.gray; g.fillRect(6, 70, 40, 3); g.fillRect(6, 70, 2, 46);
    g.fillStyle = P.navy; g.fillRect(18, 88, 16, 28);
    g.fillStyle = P.ink; g.fillRect(31, 102, 2, 2);
    g.fillStyle = P.cyan; g.fillRect(22, 92, 8, 5);
    g.fillStyle = P.gray;
    for (let fx = 50; fx < W; fx += 9) g.fillRect(fx, 96, 2, 22);
    g.fillRect(48, 96, W - 48, 2); g.fillRect(48, 106, W - 48, 1);
    g.fillStyle = P.lgray; g.fillRect(48, 96, W - 48, 1);
    floor(g, '#7d8fa3', P.lgray, '#6a7b8f', rnd);
    return c;
  },
  alley() {
    const [c, g] = bgCanvas(); const rnd = seeded(5);
    g.fillStyle = '#141526'; g.fillRect(0, 0, W, 40);
    g.fillStyle = '#fff6c7'; g.fillRect(214, 10, 8, 8); g.fillStyle = '#141526'; g.fillRect(217, 9, 6, 6);
    for (let i = 0; i < 20; i++) { g.fillStyle = P.white; g.fillRect(rnd() * W | 0, rnd() * 34 | 0, 1, 1); }
    g.fillStyle = '#6a3434'; g.fillRect(0, 30, W, 86);
    g.fillStyle = '#4e2626';
    for (let y = 30; y < 116; y += 6) {
      g.fillRect(0, y, W, 1);
      for (let x = (y / 6) % 2 ? 0 : 6; x < W; x += 12) g.fillRect(x, y, 1, 6);
    }
    // 안경파 낙서
    g.fillStyle = P.cyan;
    for (const cx of [116, 136]) for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2; g.fillRect(Math.round(cx + Math.cos(t) * 8), Math.round(64 + Math.sin(t) * 6), 2, 2); }
    g.fillRect(124, 63, 4, 2);
    // lamp
    g.fillStyle = P.ink; g.fillRect(38, 40, 4, 76); g.fillRect(38, 40, 16, 3);
    g.fillStyle = P.yellow; g.fillRect(48, 43, 8, 3);
    g.fillStyle = 'rgba(255,205,117,0.15)'; g.beginPath(); g.moveTo(46, 46); g.lineTo(30, 116); g.lineTo(74, 116); g.lineTo(58, 46); g.fill();
    // dumpster
    g.fillStyle = P.ink; g.fillRect(186, 92, 46, 24);
    g.fillStyle = P.teal; g.fillRect(188, 94, 42, 20);
    g.fillStyle = '#1d5a60'; g.fillRect(188, 94, 42, 4);
    floor(g, '#333c57', '#41496a', '#2a3048', rnd);
    return c;
  },
  arcade() {
    const [c, g] = bgCanvas(); const rnd = seeded(9);
    g.fillStyle = '#251a38'; g.fillRect(0, 0, W, 116);
    g.fillStyle = P.pink; g.fillRect(0, 26, W, 2);
    g.fillStyle = P.cyan; g.fillRect(0, 30, W, 1);
    for (let i = 0; i < 5; i++) {
      const x = 8 + i * 50, body = i % 2 ? P.blue : P.red;
      g.fillStyle = P.ink; g.fillRect(x - 1, 61, 32, 56);
      g.fillStyle = body; g.fillRect(x, 62, 30, 54);
      g.fillStyle = P.ink; g.fillRect(x + 4, 68, 22, 16);
      g.fillStyle = i % 2 ? P.lgreen : P.cyan; g.fillRect(x + 5, 69, 20, 14);
      g.fillStyle = P.ink; for (let k = 0; k < 4; k++) g.fillRect(x + 7 + (rnd() * 14 | 0), 72 + (rnd() * 8 | 0), 2, 2);
      g.fillStyle = P.dgray; g.fillRect(x + 2, 88, 26, 6);
      g.fillStyle = P.yellow; g.fillRect(x + 6, 89, 3, 3);
      g.fillStyle = P.red; g.fillRect(x + 16, 89, 3, 3); g.fillRect(x + 21, 89, 3, 3);
      g.fillStyle = P.yellow; g.fillRect(x + 4, 63, 22, 3);
    }
    g.fillStyle = '#3b2a5a'; g.fillRect(0, 116, W, H - 116);
    g.fillStyle = '#2b1d42';
    for (let y = 116; y < H; y += 7) for (let x = ((y - 116) / 7) % 2 ? 0 : 8; x < W; x += 16) g.fillRect(x, y, 8, 7);
    g.fillStyle = P.pink; g.fillRect(0, 116, W, 1);
    return c;
  },
  market() {
    const [c, g] = bgCanvas(); const rnd = seeded(3);
    g.fillStyle = P.sky; g.fillRect(0, 0, W, 60);
    g.fillStyle = '#73cff7'; g.fillRect(0, 40, W, 20);
    g.fillStyle = P.white; g.fillRect(30, 20, 24, 4); g.fillRect(36, 16, 10, 4); g.fillRect(160, 28, 22, 4); g.fillRect(166, 24, 8, 4);
    for (let i = 0; i < 3; i++) {
      const x = 6 + i * 84;
      g.fillStyle = '#8a5a3c'; g.fillRect(x + 4, 56, 3, 60); g.fillRect(x + 69, 56, 3, 60);
      for (let s = 0; s < 76; s += 6) { g.fillStyle = (s / 6) % 2 ? P.white : (i === 1 ? P.red : i ? P.green : P.orange); g.fillRect(x + s, 50, 6, 10); }
      g.fillStyle = P.ink; g.fillRect(x, 60, 76, 1);
      g.fillStyle = '#6b4226'; g.fillRect(x + 2, 92, 72, 24);
      g.fillStyle = '#9a6a3c'; g.fillRect(x + 2, 92, 72, 3);
      if (i === 1) { // 떡볶이 판
        g.fillStyle = P.ink; g.fillRect(x + 14, 82, 48, 11);
        g.fillStyle = '#d43c2c'; g.fillRect(x + 15, 83, 46, 9);
        g.fillStyle = '#f7c58a'; for (let k = 0; k < 14; k++) g.fillRect(x + 17 + (rnd() * 40 | 0), 84 + (rnd() * 6 | 0), 4, 2);
        g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x + 24, 74, 1, 6); g.fillRect(x + 40, 72, 1, 7); g.fillRect(x + 52, 75, 1, 5);
      } else {
        for (let k = 0; k < 10; k++) { g.fillStyle = pick([P.red, P.yellow, P.lgreen, P.orange]); g.fillRect(x + 8 + k * 6, 87, 5, 5); }
      }
    }
    floor(g, '#b5a48c', '#cdbda4', '#9c8c74', rnd);
    return c;
  },
  office() {
    const [c, g] = bgCanvas(); const rnd = seeded(7);
    g.fillStyle = '#6b4a3a'; g.fillRect(0, 0, W, 116);
    g.fillStyle = '#5a3c2e'; for (let x = 0; x < W; x += 16) g.fillRect(x, 0, 1, 116);
    g.fillStyle = '#4a3024'; g.fillRect(0, 84, W, 2);
    // window with blinds
    g.fillStyle = P.ink; g.fillRect(150, 22, 84, 56);
    g.fillStyle = '#73cff7'; g.fillRect(152, 24, 80, 52);
    g.fillStyle = P.lgray; for (let y = 26; y < 76; y += 5) g.fillRect(152, y, 80, 2);
    // 안경 액자
    g.fillStyle = P.yellow; g.fillRect(36, 30, 44, 32);
    g.fillStyle = P.white; g.fillRect(39, 33, 38, 26);
    g.fillStyle = P.ink;
    for (const cx of [50, 66]) { g.fillRect(cx - 6, 42, 12, 2); g.fillRect(cx - 6, 50, 12, 2); g.fillRect(cx - 6, 42, 2, 10); g.fillRect(cx + 4, 42, 2, 10); }
    g.fillRect(56, 44, 4, 2);
    // desk
    g.fillStyle = P.ink; g.fillRect(88, 95, 58, 21);
    g.fillStyle = '#3b2418'; g.fillRect(89, 96, 56, 20);
    g.fillStyle = '#5a3c2e'; g.fillRect(89, 96, 56, 3);
    g.fillStyle = P.white; g.fillRect(96, 92, 10, 4);
    // plant
    g.fillStyle = '#8a5a3c'; g.fillRect(238, 100, 10, 16);
    g.fillStyle = P.green; g.fillRect(236, 88, 14, 12); g.fillRect(240, 82, 6, 6);
    g.fillStyle = '#4a1f3e'; g.fillRect(0, 116, W, H - 116);
    g.fillStyle = '#5d275d'; for (let y = 118; y < H; y += 6) for (let x = (y / 6) % 2 ? 0 : 6; x < W; x += 12) g.fillRect(x, y, 2, 2);
    g.fillStyle = '#7a3a6e'; g.fillRect(0, 116, W, 1);
    return c;
  },
  roofNight() { return BG_MAKERS.roof(true); },
  // ---- 외전 ----
  fanmeet() {
    const [c, g] = bgCanvas(); const rnd = seeded(71);
    g.fillStyle = '#2b1d42'; g.fillRect(0, 0, W, 116);
    g.fillStyle = 'rgba(255,205,117,0.12)';
    for (const sx of [40, 128, 216]) { g.beginPath(); g.moveTo(sx - 4, 0); g.lineTo(sx + 4, 0); g.lineTo(sx + 30, 116); g.lineTo(sx - 30, 116); g.fill(); }
    g.fillStyle = P.ink; g.fillRect(56, 12, 144, 34);
    g.fillStyle = P.pink; g.fillRect(58, 14, 140, 30);
    g.fillStyle = P.white; // 현수막의 안경 로고
    for (const cx of [116, 140]) for (let a = 0; a < 32; a++) { const t = a / 32 * Math.PI * 2; g.fillRect(Math.round(cx + Math.cos(t) * 7), Math.round(29 + Math.sin(t) * 6), 2, 2); }
    g.fillRect(124, 28, 8, 2);
    g.fillStyle = '#3b2a5a'; g.fillRect(0, 84, W, 32);
    for (let i = 0; i < 26; i++) { // 응원봉 든 관객 실루엣
      const x = 4 + i * 10 + (rnd() * 4 | 0), y = 94 + (rnd() * 6 | 0);
      g.fillStyle = '#1a1328'; g.fillRect(x - 3, y, 7, 22); g.fillRect(x - 2, y - 5, 5, 5);
      g.fillStyle = [P.pink, P.cyan, P.yellow][i % 3]; g.fillRect(x + 3, y - 10, 2, 6);
    }
    floor(g, '#5a3f2a', '#7a5a3c', '#4a3220', rnd);
    return c;
  },
  editroom() {
    const [c, g] = bgCanvas(); const rnd = seeded(81);
    g.fillStyle = '#141526'; g.fillRect(0, 0, W, 116);
    g.fillStyle = '#1d1f36'; for (let x = 0; x < W; x += 24) g.fillRect(x, 0, 1, 116);
    g.fillStyle = P.ink; g.fillRect(40, 92, 180, 24);
    g.fillStyle = '#2b2238'; g.fillRect(41, 93, 178, 6);
    for (const [mx, mw] of [[50, 52], [108, 56], [170, 44]]) { // 모니터와 편집 타임라인
      g.fillStyle = P.ink; g.fillRect(mx - 1, 50, mw + 2, 36);
      g.fillStyle = '#29366f'; g.fillRect(mx, 51, mw, 34);
      for (let r = 0; r < 4; r++) for (let x = mx + 2; x < mx + mw - 4; x += 4 + (rnd() * 8 | 0)) {
        g.fillStyle = [P.orange, P.lgreen, P.sky, P.pink][r]; g.fillRect(x, 66 + r * 4, 2 + (rnd() * 6 | 0), 2);
      }
      g.fillStyle = P.red; g.fillRect(mx + (mw / 2 | 0), 62, 1, 20);
      g.fillStyle = P.dgray; g.fillRect(mx + mw / 2 - 2, 86, 4, 6);
    }
    g.fillStyle = P.yellow; g.fillRect(16, 24, 18, 24); g.fillStyle = P.ink; g.fillRect(19, 28, 12, 2); g.fillRect(19, 34, 8, 2);
    floor(g, '#262d42', '#333c57', '#1d2236', rnd);
    return c;
  },
  studio() {
    const [c, g] = bgCanvas(); const rnd = seeded(91);
    g.fillStyle = P.dgray; g.fillRect(0, 0, W, 116);
    for (let y = 4; y < 84; y += 8) for (let x = (y / 8) % 2 ? 0 : 4; x < 150; x += 8) { g.fillStyle = '#29304a'; g.fillRect(x, y, 6, 6); } // 흡음재
    g.fillStyle = P.white; // 링라이트
    for (let a = 0; a < 48; a++) { const t = a / 48 * Math.PI * 2; g.fillRect(Math.round(30 + Math.cos(t) * 14), Math.round(40 + Math.sin(t) * 14), 2, 2); }
    g.fillStyle = P.gray; g.fillRect(29, 54, 2, 62);
    g.fillStyle = P.ink; g.fillRect(160, 14, 90, 66); // 방송 화면
    g.fillStyle = '#141526'; g.fillRect(162, 16, 86, 62);
    g.fillStyle = P.red; g.fillRect(166, 20, 18, 7); g.fillStyle = P.white; g.fillRect(169, 22, 12, 3);
    for (let i = 0; i < 9; i++) { g.fillStyle = [P.lgreen, P.cyan, P.pink, P.yellow][i % 4]; g.fillRect(166, 32 + i * 5, 6, 2); g.fillStyle = P.lgray; g.fillRect(174, 32 + i * 5, 12 + (rnd() * 50 | 0), 2); }
    g.fillStyle = P.ink; g.fillRect(70, 94, 90, 22);
    g.fillStyle = '#3b2a5a'; g.fillRect(71, 95, 88, 21);
    g.fillStyle = P.ink; g.fillRect(100, 82, 3, 13); g.fillRect(97, 78, 9, 5); // 마이크
    g.fillStyle = P.lgray; g.fillRect(98, 79, 7, 3);
    floor(g, '#333c57', '#41496a', '#262d42', rnd);
    return c;
  },
  stationery() {
    const [c, g] = bgCanvas(); const rnd = seeded(21);
    g.fillStyle = P.sky; g.fillRect(0, 0, W, 40);
    g.fillStyle = P.white; g.fillRect(180, 12, 24, 4); g.fillRect(186, 8, 10, 4);
    g.fillStyle = '#f2e2bf'; g.fillRect(0, 22, W, 94);
    g.fillStyle = P.red; g.fillRect(0, 22, W, 14);
    g.fillStyle = P.white; for (let x = 72; x < 186; x += 14) g.fillRect(x, 25, 10, 8);
    for (let s = 0; s < W; s += 8) { g.fillStyle = (s / 8) % 2 ? P.white : P.red; g.fillRect(s, 36, 8, 6); }
    g.fillStyle = P.ink; g.fillRect(14, 50, 140, 58);
    g.fillStyle = '#cfe7f7'; g.fillRect(16, 52, 136, 54);
    for (const y of [70, 88, 104]) {
      g.fillStyle = '#9a6a3c'; g.fillRect(16, y, 136, 2);
      for (let x = 18; x < 148; x += 4 + (rnd() * 3 | 0)) {
        g.fillStyle = [P.red, P.blue, P.yellow, P.green, P.pink, P.orange][rnd() * 6 | 0];
        const h = 8 + (rnd() * 6 | 0); g.fillRect(x, y - h, 3, h);
      }
    }
    g.fillStyle = P.ink; g.fillRect(176, 52, 40, 64);
    g.fillStyle = '#8a5a3c'; g.fillRect(178, 54, 36, 62);
    g.fillStyle = '#cfe7f7'; g.fillRect(182, 58, 28, 24);
    g.fillStyle = P.yellow; g.fillRect(208, 86, 3, 3);
    g.fillStyle = P.pink; g.fillRect(226, 98, 22, 18); g.fillStyle = P.white; g.fillRect(226, 98, 22, 5);
    floor(g, '#b5a48c', '#cdbda4', '#9c8c74', rnd);
    return c;
  },
  library() {
    const [c, g] = bgCanvas(); const rnd = seeded(31);
    const BOOK = ['#b13e53', '#3b5dc9', '#38b764', '#ffcd75', '#5d275d', '#ef7d57', '#94b0c2'];
    g.fillStyle = '#4a3024'; g.fillRect(0, 0, W, 116);
    for (let x = 0; x < W; x += 64) {
      g.fillStyle = '#6b4226'; g.fillRect(x + 2, 14, 60, 102);
      for (let y = 26; y < 116; y += 16) {
        g.fillStyle = '#3b2418'; g.fillRect(x + 4, y - 12, 56, 12);
        let bx = x + 5;
        while (bx < x + 57) {
          const w = 2 + (rnd() * 3 | 0), h = 8 + (rnd() * 4 | 0);
          g.fillStyle = BOOK[rnd() * BOOK.length | 0]; g.fillRect(bx, y - h, w, h); bx += w + 1;
        }
        g.fillStyle = '#8a5a3c'; g.fillRect(x + 2, y, 60, 2);
      }
    }
    g.fillStyle = P.ink; g.fillRect(96, 2, 64, 10); g.fillStyle = P.green; g.fillRect(98, 4, 60, 6);
    g.fillStyle = P.white; for (let k = 0; k < 3; k++) g.fillRect(114 + k * 10, 5, 6, 4);
    floor(g, '#8a5a3c', '#a87048', '#6b4226', rnd);
    return c;
  },
  artroom() {
    const [c, g] = bgCanvas(); const rnd = seeded(41);
    const PAINT = [P.red, P.yellow, P.blue, P.green, P.pink, P.orange];
    g.fillStyle = '#e8eef5'; g.fillRect(0, 0, W, 116);
    g.fillStyle = '#cfd8e3'; g.fillRect(0, 84, W, 32);
    g.fillStyle = P.ink; g.fillRect(170, 14, 70, 46);
    g.fillStyle = '#73cff7'; g.fillRect(172, 16, 66, 42);
    g.fillStyle = P.white; g.fillRect(204, 16, 2, 42); g.fillRect(172, 36, 66, 2);
    for (const x of [18, 96]) {
      g.fillStyle = '#8a5a3c'; g.fillRect(x + 4, 40, 2, 76); g.fillRect(x + 30, 40, 2, 76); g.fillRect(x + 17, 34, 2, 82);
      g.fillStyle = P.ink; g.fillRect(x, 38, 36, 30); g.fillStyle = P.white; g.fillRect(x + 1, 39, 34, 28);
      for (let k = 0; k < 6; k++) { g.fillStyle = PAINT[rnd() * 6 | 0]; g.fillRect(x + 3 + (rnd() * 24 | 0), 41 + (rnd() * 20 | 0), 4 + (rnd() * 5 | 0), 3 + (rnd() * 4 | 0)); }
    }
    for (let k = 0; k < 14; k++) { g.fillStyle = PAINT[rnd() * 6 | 0]; g.fillRect(rnd() * W | 0, 70 + (rnd() * 40 | 0), 3, 2); }
    floor(g, '#b8c2cc', '#d0d8e0', '#9aa4ae', rnd);
    for (let k = 0; k < 10; k++) { g.fillStyle = PAINT[rnd() * 6 | 0]; g.fillRect(rnd() * W | 0, 119 + (rnd() * 22 | 0), 4, 2); }
    return c;
  },
  gym() {
    const [c, g] = bgCanvas(); const rnd = seeded(51);
    g.fillStyle = '#2b2238'; g.fillRect(0, 0, W, 116);
    g.fillStyle = '#3a2f4a'; for (let x = 0; x < W; x += 20) g.fillRect(x, 0, 2, 116);
    g.fillStyle = '#6b4226'; g.fillRect(56, 92, 144, 24); g.fillStyle = '#8a5a3c'; g.fillRect(56, 92, 144, 3);
    g.fillStyle = '#7a2a3c'; g.fillRect(60, 22, 136, 70);
    g.fillStyle = P.red; for (let x = 60; x < 196; x += 8) g.fillRect(x, 22, 5, 70);
    g.fillStyle = P.yellow; g.fillRect(56, 18, 144, 4);
    g.fillStyle = P.white; g.fillRect(92, 30, 72, 12); g.fillStyle = P.pink; g.fillRect(94, 32, 68, 8);
    g.fillStyle = P.white; g.fillRect(10, 40, 22, 16); g.fillStyle = P.red; g.fillRect(16, 56, 12, 2);
    g.fillStyle = P.lgray; g.fillRect(31, 44, 2, 30);
    floor(g, '#c98e4a', '#e0a860', '#a8743a', rnd);
    g.fillStyle = P.white; g.fillRect(0, 130, W, 1); g.fillRect(W / 2, 116, 1, 28);
    return c;
  },
  // ---- 외전2: 고등학교 ----
  classroom() {
    const [c, g] = bgCanvas(); const rnd = seeded(101);
    g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, W, 116);
    g.fillStyle = '#d4c49e'; g.fillRect(0, 88, W, 28);
    g.fillStyle = '#6b4226'; g.fillRect(0, 86, W, 2);
    g.fillStyle = '#5d3a26'; g.fillRect(58, 14, 140, 56);            // 칠판 틀
    g.fillStyle = '#2f5a46'; g.fillRect(61, 17, 134, 50);
    g.fillStyle = '#e8eef5';
    for (const [x, y, w] of [[70, 26, 30], [70, 34, 46], [70, 42, 22], [130, 28, 40], [140, 46, 24]]) g.fillRect(x, y, w, 1);
    g.fillStyle = P.white; g.fillRect(166, 52, 20, 8); g.fillStyle = '#2f5a46'; g.fillRect(168, 54, 16, 4); // 지우개
    g.fillStyle = '#5d3a26'; g.fillRect(58, 70, 140, 3);
    g.fillStyle = P.white; for (let k = 0; k < 4; k++) g.fillRect(64 + k * 7, 68, 4, 2);    // 분필
    for (const x of [8, 214]) { g.fillStyle = P.ink; g.fillRect(x, 16, 34, 40); g.fillStyle = '#9fd7f7'; g.fillRect(x + 2, 18, 30, 36); g.fillStyle = P.white; g.fillRect(x + 16, 18, 2, 36); g.fillRect(x + 2, 34, 30, 2); }
    for (let x = 4; x < W; x += 52) { // 책상
      g.fillStyle = '#8a5a3c'; g.fillRect(x, 98, 34, 5); g.fillStyle = '#a87048'; g.fillRect(x, 98, 34, 2);
      g.fillStyle = P.gray; g.fillRect(x + 3, 103, 2, 13); g.fillRect(x + 29, 103, 2, 13);
    }
    floor(g, '#a87048', '#c98e5a', '#8a5a3c', rnd);
    return c;
  },
  canteen() {
    const [c, g] = bgCanvas(); const rnd = seeded(111);
    g.fillStyle = '#f2e6d0'; g.fillRect(0, 0, W, 116);
    g.fillStyle = P.red; g.fillRect(0, 6, W, 14);                       // 매점 간판
    g.fillStyle = P.white; for (let x = 0; x < W; x += 16) g.fillRect(x, 20, 8, 4);
    g.fillStyle = P.red; for (let x = 8; x < W; x += 16) g.fillRect(x, 20, 8, 4);
    g.fillStyle = P.white; g.fillRect(100, 9, 56, 8); g.fillStyle = P.red; g.fillRect(102, 11, 52, 4);
    for (const y of [36, 58]) { // 진열대 선반과 빵·우유
      g.fillStyle = '#8a5a3c'; g.fillRect(20, y + 14, 216, 3);
      for (let x = 24; x < 232; x += 14) {
        const k = rnd() * 3 | 0;
        g.fillStyle = P.ink; g.fillRect(x, y + 2, 11, 12);
        g.fillStyle = k === 0 ? '#e0a860' : k === 1 ? P.white : P.pink; g.fillRect(x + 1, y + 3, 9, 10);
        if (k === 1) { g.fillStyle = P.blue; g.fillRect(x + 1, y + 6, 9, 3); }
      }
    }
    g.fillStyle = '#6b4226'; g.fillRect(0, 84, W, 32); g.fillStyle = '#8a5a3c'; g.fillRect(0, 84, W, 4); // 계산대
    g.fillStyle = P.yellow; for (const x of [40, 120, 200]) { g.fillRect(x, 90, 18, 10); g.fillStyle = P.ink; g.fillRect(x + 3, 93, 12, 1); g.fillRect(x + 3, 96, 8, 1); g.fillStyle = P.yellow; }
    floor(g, '#b8c2cc', '#d0d8e0', '#9aa4ae', rnd);
    return c;
  },
  musicroom() {
    const [c, g] = bgCanvas(); const rnd = seeded(121);
    g.fillStyle = '#3b2a5a'; g.fillRect(0, 0, W, 116);
    g.fillStyle = '#4a3a6a'; for (let x = 0; x < W; x += 8) for (let y = (x / 8) % 2 * 4; y < 116; y += 8) g.fillRect(x, y, 2, 2); // 흡음판
    g.fillStyle = P.ink; g.fillRect(20, 52, 74, 46); g.fillStyle = '#1a1c2c'; g.fillRect(22, 54, 70, 30);  // 피아노
    g.fillStyle = P.white; g.fillRect(22, 84, 70, 8);
    g.fillStyle = P.ink; for (let x = 26; x < 90; x += 6) g.fillRect(x, 84, 3, 5);
    g.fillStyle = P.ink; g.fillRect(26, 92, 3, 24); g.fillRect(86, 92, 3, 24);
    g.fillStyle = P.gray; g.fillRect(150, 50, 2, 66); g.fillRect(140, 112, 22, 2);                  // 악보대
    g.fillStyle = P.ink; g.fillRect(136, 40, 30, 20); g.fillStyle = P.white; g.fillRect(137, 41, 28, 18);
    g.fillStyle = P.ink; for (const y of [44, 48, 52, 56]) g.fillRect(139, y, 24, 1);
    g.fillStyle = P.ink; g.fillRect(186, 14, 56, 40); g.fillStyle = P.yellow; g.fillRect(188, 16, 52, 36); // 음표 포스터
    g.fillStyle = P.ink; g.fillRect(204, 24, 2, 18); g.fillRect(200, 40, 6, 4); g.fillRect(220, 22, 2, 18); g.fillRect(216, 38, 6, 4); g.fillRect(204, 24, 18, 2);
    floor(g, '#6b4226', '#8a5a3c', '#4a2e1c', rnd);
    return c;
  },
  factory() {
    const [c, g] = bgCanvas(); const rnd = seeded(61);
    g.fillStyle = P.dgray; g.fillRect(0, 0, W, 116);
    g.fillStyle = '#29304a'; for (let y = 0; y < 116; y += 12) g.fillRect(0, y, W, 1);
    g.fillStyle = P.gray; g.fillRect(0, 14, W, 5); g.fillRect(40, 14, 5, 60); g.fillRect(200, 14, 5, 40);
    g.fillStyle = P.lgray; g.fillRect(0, 14, W, 1);
    g.fillStyle = P.gray;
    for (let a = 0; a < 12; a++) { const t = a / 12 * Math.PI * 2; g.fillRect(Math.round(150 + Math.cos(t) * 14) - 2, Math.round(46 + Math.sin(t) * 14) - 2, 4, 4); }
    for (let y = -11; y <= 11; y++) { const hw = Math.round(Math.sqrt(121 - y * y)); g.fillRect(150 - hw, 46 + y, hw * 2, 1); }
    g.fillStyle = P.dgray; g.fillRect(146, 42, 8, 8);
    g.fillStyle = P.ink; g.fillRect(0, 92, W, 10); g.fillStyle = '#262d42'; g.fillRect(0, 93, W, 8);
    for (let x = 4; x < W; x += 8) { g.fillStyle = P.gray; g.fillRect(x, 96, 3, 3); }
    for (let x = 10; x < W; x += 26) { g.fillStyle = P.pink; g.fillRect(x, 84, 14, 8); g.fillStyle = P.white; g.fillRect(x, 84, 14, 3); g.fillStyle = P.ink; g.fillRect(x, 91, 14, 1); }
    for (let x = 0; x < W; x += 8) { g.fillStyle = (x / 8) % 2 ? P.ink : P.yellow; g.fillRect(x, 110, 8, 6); }
    floor(g, '#566c86', '#6a7f99', '#47596f', rnd);
    return c;
  },
};
function floor(g, base, top, line, rnd) {
  g.fillStyle = base; g.fillRect(0, 116, W, H - 116);
  g.fillStyle = top; g.fillRect(0, 116, W, 2);
  g.fillStyle = line;
  for (const y of [123, 133, 143]) g.fillRect(0, y, W, 1);
  for (let tx = 0; tx < W; tx += 32) { g.fillRect(tx, 118, 1, 5); g.fillRect(tx + 16, 124, 1, 9); g.fillRect(tx + 8, 134, 1, 9); }
  for (let i = 0; i < 30; i++) { g.fillStyle = rnd() < 0.5 ? top : line; g.fillRect(rnd() * W | 0, 119 + rnd() * 24 | 0, 1, 1); }
}
const BGS = {};
const bgOf = k => BGS[k] || (BGS[k] = BG_MAKERS[k]());
