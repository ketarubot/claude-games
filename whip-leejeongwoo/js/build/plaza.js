/* 광장. 농경부터 은하까지 차례로 그린다. 둥근 마당은 언제나 있고, 자라면 안경 쓴 이정우 동상이 선다 */
import { box, sph, dome, cyl, cone, ico, torus, capsule } from '../gfx.js';
import { SEAT_Z, PI, flat, each, lamp, star } from './common.js';

const HALF = [PI / 2, 0, 0], SIDE = [0, 0, PI / 2];
const yard = (b, st, out, inn) => { const R = st ? 1 : 0.86; b.add(cyl(1, 1, 0.12, 36), out, [0, 0.03, -0.2], [0, 0, 0], [4.6 * R, 1, 4 * R]).add(cyl(1, 1, 0.12, 36), inn, [0, 0.06, -0.2], [0, 0, 0], [3.7 * R, 1, 3.1 * R]); };
/* 이정우 동상. y는 발밑 높이. how가 glow면 빛으로 된 동상 */
const statue = (b, y, m, hair, k = 1, z = -2.3, how = 'add') => {
  b[how](capsule(0.42, 0.6), m, [0, y + 0.75 * k, z], [0, 0, 0], k)[how](sph(0.5, 12, 8), m, [0, y + 1.75 * k, z], [0, 0, 0], k).add(dome(0.53, 12, 5), hair, [0, y + 1.8 * k, z - 0.04], [0, 0, 0], k);
  b[how](capsule(0.12, 0.7), m, [0.6 * k, y + 1.5 * k, z], [0, 0, -0.5], k)[how](capsule(0.12, 0.6), m, [-0.52 * k, y + 0.75 * k, z], [0, 0, -0.25], k); for (const s of [-1, 1]) b.add(torus(0.15, 0.04, 10), '#3a342c', [s * 0.18 * k, y + 1.77 * k, z + 0.5 * k], [0, 0, 0], k);
};
const GOLD = ['#f2c94c', '#c9952b'];
/* 연설 자리: 발판과 연단 */
const stands = (b, n, foot, desk, top, extra) => each(n, (x, i) => { b.add(cyl(0.55, 0.62, 0.22, 10), foot, [x, 0.14, SEAT_Z]).add(box(0.5, 0.75, 0.32), desk, [x, 0.42, SEAT_Z + 0.95]).add(box(0.62, 0.08, 0.44), top, [x, 0.83, SEAT_Z + 0.95], [0.25, 0, 0]); extra?.(x, i); });
const flowers = b => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add(ico(0.24), ['#ff6b8b', '#ffd84d', '#ffffff'][i], [s * (3.5 + i * 0.12), 0.24, 0.9 + i * 0.4]); };
const lamps = (b, c, st, era) => { if (st > 2) for (const s of [-1, 1]) lamp(b, c, s * 4.1, -0.6, era); };

export default [
  (b, c, n, st, era) => {                                   // 마을 마당: 장승과 북
    yard(b, st, '#c9a468', '#ddbf86');
    /* 안경 쓴 장승 */ const pole = (x, h, m) => { b.add(cyl(0.34, 0.38, h, 9), m, [x, h / 2, -2.4]).add(sph(0.1, 6, 5), '#2a1f1a', [x - 0.14, h * 0.8, -2.06]).add(sph(0.1, 6, 5), '#2a1f1a', [x + 0.14, h * 0.8, -2.06]).add(box(0.12, 0.26, 0.16), '#7a5535', [x, h * 0.68, -2.02]).add(box(0.4, 0.09, 0.08), '#fff6e2', [x, h * 0.55, -2.04]).add(cyl(0.14, 0.42, 0.28, 9), '#3a2c25', [x, h + 0.1, -2.4]); for (const s of [-1, 1]) b.add(torus(0.15, 0.03, 10), '#2a1f1a', [x + s * 0.16, h * 0.8, -2.0]); };
    const h = [1.9, 2.5, 3, 3.5][st]; pole(-0.75, h, '#b98a54'); pole(0.75, h * 0.92, '#c0664a');
    const drum = (x, z, k) => { b.add(cyl(0.6, 0.6, 0.85, 14), '#b8432f', [x, 0.85 * k, z], SIDE, k).add(cyl(0.52, 0.52, 0.9, 14), '#f7ead0', [x, 0.85 * k, z], SIDE, k); for (const s of [-1, 1]) b.add(box(0.14, 0.9, 0.9), '#7a5535', [x + s * 0.25 * k, 0.35 * k, z], [0, 0, 0], [k, k * 0.6, k]); };
    if (st) drum(-2.7, -1.7, 1); if (st > 1) drum(2.7, -1.7, 1.15); else b.add(cyl(0.05, 0.05, 2.6, 5), '#7a5535', [2.8, 1.3, -1.7]).add(box(0.95, 0.5, 0.05), '#f2a516', [3.25, 2.3, -1.7]);
    if (st > 1) { for (const s of [-1, 1]) b.add(cyl(0.06, 0.08, 3.2, 5), '#7a5535', [s * 2.4, 1.6, -3.3]); for (let i = 0; i < 9; i++) b.add(cone(0.2, 0.4, 3), ['#d8432f', '#f2a516', '#2f8f5b', '#4a7fd8'][i % 4], [-2 + i * 0.5, 2.95 - Math.sin(i / 8 * PI) * 0.35, -3.3], [PI, 0, 0], [1, 1, 0.3]); }
    if (st > 2) { statue(b, 0.55, '#c9a06a', '#7a5535', 0.7, -1.2); b.add(cyl(0.6, 0.75, 0.55, 9), '#a59c8a', [0, 0.28, -1.2]); }
    lamps(b, c, st, era); stands(b, n, '#a9764a', '#8a5d38', '#c98d55');
  },
  (b, c, n, st, era) => {                                   // 아고라: 반원 기둥과 석상
    yard(b, st, '#e8d2ac', '#f7ecd6'); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.add(box(0.12, 0.02, 0.9), '#d9a873', [Math.cos(a) * 1.7, 0.13, -0.2 + Math.sin(a) * 1.4], [0, -a + PI / 2, 0]); }
    const m = [4, 5, 7, 7][st], h = [1.5, 2.1, 2.6, 3.1][st]; for (let i = 0; i < m; i++) { const a = PI + (i + 0.5) / m * PI, x = Math.cos(a) * 3.7, z = -1.1 + Math.sin(a) * 2.6; if (m % 2 && i === m >> 1 && st < 1) continue; b.add(cyl(0.2, 0.24, h, 9), '#fbf3e2', [x, h / 2, z]).add(box(0.62, 0.16, 0.62), c.trim, [x, h + 0.06, z], [0, -a, 0]).add(box(0.62, 0.16, 0.62), '#e8d2ac', [x, 0.12, z], [0, -a, 0]); if (st > 1 && i) { const a0 = PI + (i - 0.5) / m * PI, X = Math.cos(a0) * 3.7, Z = -1.1 + Math.sin(a0) * 2.6; b.add(box(Math.hypot(x - X, z - Z) + 0.3, 0.26, 0.4), '#fbf3e2', [(x + X) / 2, h + 0.27, (z + Z) / 2], [0, -Math.atan2(z - Z, x - X), 0]); } }
    if (st) { const y = [0, 0.7, 0.9, 1.2][st], [g, r] = st > 2 ? GOLD : ['#f4ecdc', '#d9cbb0']; b.add(box(1.7, 0.3, 1.5), '#e8d2ac', [0, 0.2, -2]).add(box(1.2, y, 1.1), '#fbf3e2', [0, y / 2 + 0.2, -2]); statue(b, y + 0.25, g, r, 0.95, -2); } else b.add(cyl(0.7, 0.8, 0.35, 12), '#fbf3e2', [0, 0.25, -2]).add(sph(0.34, 10, 7), c.trim, [0, 0.8, -2], [0, 0, 0], [1, 1.3, 1]);
    if (st) for (const s of [-1, 1]) b.add(box(1.5, 0.24, 0.5), '#fbf3e2', [s * 2.5, 0.36, -0.3], [0, s * 0.35, 0]).add(box(1.1, 0.2, 0.3), '#d9c4a0', [s * 2.5, 0.18, -0.3], [0, s * 0.35, 0]);
    lamps(b, c, st, era); stands(b, n, '#fbf3e2', '#f1e2c4', c.trim, x => b.add(torus(0.13, 0.04, 9), '#6f9a3c', [x, 0.5, SEAT_Z + 1.13]));
  },
  (b, c, n, st, era) => {                                   // 장터 광장: 우물과 천막 가게
    yard(b, st, c.path, '#cfc8b8'); for (let i = 0; i < 14; i++) b.add(box(0.5, 0.03, 0.34), i % 2 ? '#b9b2a2' : '#a9a293', [-3 + (i * 1.37) % 6, 0.13, -1.8 + (i * 0.83) % 3], [0, i, 0]);
    const stall = (x, z, m) => { b.add(box(1.6, 0.6, 0.65), c.trunk, [x, 0.35, z]); for (const s of [-1, 1]) b.add(cyl(0.05, 0.05, 1.8, 5), c.trunk, [x + s * 0.75, 0.95, z + 0.25]); for (let i = 0; i < 4; i++) b.add(box(0.43, 0.09, 1.15), i % 2 ? '#fff6e0' : m, [x + (i - 1.5) * 0.43, 1.86, z], [0.28, 0, 0]); for (let i = 0; i < 4; i++) b.add(ico(0.14), ['#e23b30', '#f2a516', '#7cbf3f', '#e8b83c'][i], [x - 0.5 + i * 0.34, 0.74, z + 0.12]); };
    if (st) stall(-3, -1.9, '#c0392f'); if (st > 1) stall(3, -1.9, '#3c6fb0');
    { const y = [0, 0, 0.5, 0.9][st]; b.add(cyl(0.95, 1.02, 0.7, 14), '#9a958a', [0, 0.38, -2.2]).add(cyl(0.75, 0.75, 0.06, 14), '#4a9fc0', [0, 0.72, -2.2]); if (st < 2) { for (const s of [-1, 1]) b.add(cyl(0.07, 0.07, 1.7, 5), c.trunk, [s * 0.8, 1.3, -2.2]); b.add(cone(1.25, 0.75, 4), c.roof, [0, 2.45, -2.2], [0, PI / 4, 0], [1, 1, 0.75]).add(cyl(0.05, 0.05, 1.6, 5), c.trunk, [0, 1.75, -2.2], SIDE).add(cyl(0.16, 0.13, 0.28, 8), '#a9764a', [0, 1.2, -2.2]); } else { b.add(cyl(0.45, 0.6, 1 + y, 8), '#bdb8ac', [0, 0.6 + y / 2, -2.2]).add(cyl(0.72, 0.5, 0.2, 10), '#d9d2c2', [0, 1.1 + y, -2.2]); statue(b, 1.1 + y, ...(st > 2 ? GOLD : ['#a9a498', '#8b867c']), 0.9, -2.2); } }
    for (const s of [-1, 1]) { const h = [2.2, 2.8, 3.2, 3.6][st]; b.add(cyl(0.05, 0.06, h, 6), c.trunk, [s * 1.7, h / 2, -3.4]).add(box(0.7, 1.05, 0.05), s < 0 ? c.roof : '#3c6fb0', [s * 1.7 + 0.38, h - 0.6, -3.4]).add(cone(0.35, 0.35, 3), s < 0 ? c.roof : '#3c6fb0', [s * 1.7 + 0.38, h - 1.27, -3.4], [PI, 0, 0], [1, 1, 0.12]).add(sph(0.1, 6, 5), '#f2c94c', [s * 1.7, h + 0.05, -3.4]); }
    if (st > 1) flowers(b); lamps(b, c, st, era); stands(b, n, '#9a958a', c.trunk, '#a9764a');
  },
  (b, c, n, st, era) => {                                   // 시민 광장: 시계탑과 정자
    yard(b, st, '#8f8478', '#d9c7a4'); const h = [2.3, 3, 3.7, 4.3][st], w = 0.95 + st * 0.08;
    b.add(box(w, h, w), c.wall, [0, h / 2, -3.2]).add(box(w + 0.25, 0.3, w + 0.25), '#d9c7a4', [0, 0.2, -3.2]).add(box(w + 0.2, 0.16, w + 0.2), '#d9c7a4', [0, h - 1.05, -3.2]).add(cone(w * 0.85, 1.1, 4), c.roof, [0, h + 0.5, -3.2], [0, PI / 4, 0]).glow(cyl(0.4, 0.4, 0.06, 18), '#fff6d8', [0, h - 0.5, -3.2 + w / 2 + 0.03], HALF).add(torus(0.41, 0.05, 18), '#c9803f', [0, h - 0.5, -3.2 + w / 2 + 0.06]).add(box(0.05, 0.3, 0.03), '#22262e', [0, h - 0.4, -3.2 + w / 2 + 0.09]).add(box(0.22, 0.05, 0.03), '#22262e', [0.08, h - 0.5, -3.2 + w / 2 + 0.09]);
    if (st) { const y = [0, 0.5, 0.7, 0.8][st]; b.add(cyl(0.62, 0.8, y + 0.2, 8), '#a59c8a', [0, y / 2 + 0.1, -1.55]); statue(b, y + 0.15, ...(st > 2 ? GOLD : ['#6f8f82', '#50695f']), 0.78, -1.55); }
    if (st > 1) { /* 음악 정자 */ for (const s of st > 2 ? [-1, 1] : [1]) { const x = s * 2.75; b.add(cyl(1, 1.08, 0.3, 8), '#d9c7a4', [x, 0.18, -2.3]); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; b.add(cyl(0.05, 0.05, 1.5, 5), '#fff6e0', [x + Math.cos(a) * 0.85, 1.05, -2.3 + Math.sin(a) * 0.85]); } b.add(cone(1.2, 0.7, 8), '#3f7a5f', [x, 2.12, -2.3]).add(sph(0.12, 7, 5), '#f2c94c', [x, 2.52, -2.3]); } }
    for (const s of [-1, 1]) lamp(b, c, s * 3.6, -0.5, era); if (st) for (const s of [-1, 1]) b.add(box(1.3, 0.09, 0.4), '#8a5d38', [s * 2.5, 0.42, -0.5]).add(box(1.3, 0.35, 0.07), '#8a5d38', [s * 2.5, 0.68, -0.7]).add(box(0.9, 0.36, 0.3), '#34373d', [s * 2.5, 0.2, -0.5]);
    if (st > 1) flowers(b); stands(b, n, '#a59c8a', '#5a4433', '#c9803f', x => b.add(cone(0.16, 0.3, 9), '#c9803f', [x + 0.1, 1.02, SEAT_Z + 1], [2.2, 0, 0]));
  },
  (b, c, n, st, era) => {                                   // 미디어 광장: 전광판과 분수
    yard(b, st, '#c3cad1', '#eef1f4'); const w = [2.8, 3.8, 4.4, 5][st], h = [1.5, 1.9, 2.2, 2.5][st], y = [1.7, 2, 2.3, 2.6][st];
    for (const s of [-1, 1]) b.add(box(0.22, y, 0.22), '#59636e', [s * w * 0.32, y / 2, -3.4]); b.add(box(w, h, 0.26), '#22262e', [0, y + 0.1, -3.4]).glow(box(w - 0.24, h - 0.24, 0.05), '#3f8fe8', [0, y + 0.1, -3.25]);
    /* 화면 속 이정우 얼굴 */ const q = h * 0.32; b.glow(cyl(q, q, 0.04, 20), '#ca8779', [0, y + 0.02, -3.2], HALF).glow(cyl(q * 1.04, q * 1.04, 0.05, 20, 1), '#2a211d', [0, y + 0.02 + q * 0.52, -3.19], HALF, [1, 1, 0.55]); for (const s of [-1, 1]) b.glow(torus(q * 0.3, q * 0.07, 12), '#1a1613', [s * q * 0.4, y + 0.02, -3.15]); b.glow(box(q * 0.5, q * 0.1, 0.03), '#8f3a34', [0, y - q * 0.52, -3.15]);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.glow(box(w * 0.18, h * 0.12, 0.03), ['#ffce3a', '#ff6bb0', '#7be35c'][i], [s * w * 0.36, y + 0.1 + (1 - i) * h * 0.26, -3.21]);
    if (st) { /* 분수 */ b.add(cyl(1.3, 1.36, 0.3, 24), '#aab4c0', [0, 0.2, -1.5]).add(cyl(1.15, 1.15, 0.05, 24), '#5fc0f0', [0, 0.36, -1.5]); for (let i = 0; i < 6 + st * 2; i++) { const a = i / (6 + st * 2) * PI * 2; b.glow(cone(0.07, 0.7, 5), '#dff4ff', [Math.cos(a) * 0.85, 0.65, -1.5 + Math.sin(a) * 0.7]); } if (st > 1) { b.add(cyl(0.3, 0.4, 0.5, 10), '#eef1f4', [0, 0.55, -1.5]); statue(b, 0.75, ...(st > 2 ? GOLD : ['#c3cad1', '#8f979f']), 0.55, -1.5); } }
    for (const s of [-1, 1]) { b.add(cyl(0.42, 0.36, 0.45, 12), '#ffffff', [s * 3.2, 0.3, -0.7]).add(ico(0.52), '#4fae5c', [s * 3.2, 0.88, -0.7]); if (st > 1) b.add(cyl(0.3, 0.4, 2.2, 12), '#eef1f4', [s * 3.4, 1.1, -2.1]).glow(cyl(0.41, 0.42, 1.2, 12), s < 0 ? '#ff6bb0' : '#ffce3a', [s * 3.4, 1.3, -2.1]); }
    if (st > 2) star(b, 0, y + h / 2 + 0.45, -3.3, 1.2); lamps(b, c, st, era); stands(b, n, '#aab4c0', '#dfe5ea', '#4a9fd8', x => b.add(cyl(0.02, 0.02, 0.35, 4), '#22262e', [x, 1.02, SEAT_Z + 0.95]).add(sph(0.08, 7, 5), '#22262e', [x, 1.22, SEAT_Z + 0.93]));
  },
  (b, c, n, st, era) => {                                   // 홀로그램 광장: 빛으로 된 동상
    yard(b, st, '#cfd6ea', '#6b7190'); for (const r of [3.4, 2.3]) b.glow(torus(r, 0.05, 40), c.trim, [0, 0.13, -0.2], HALF, [1, 0.84, 1]);
    const k = [0.85, 1.15, 1.45, 1.75][st]; b.add(cyl(1.1, 1.3, 0.4, 20), '#f4f6ff', [0, 0.25, -2.4]).glow(cyl(0.95, 0.95, 0.06, 20), c.trim, [0, 0.48, -2.4]); statue(b, 0.65, '#7ff3ea', '#2fb8c8', k, -2.4, 'glow'); for (let i = 0; i <= st; i++) b.glow(torus(0.72 * k, 0.03, 24), '#ffffff', [0, 0.75 + i * 0.62 * k * 0.9, -2.4], HALF);
    const ring = (x, m) => b.add(cyl(0.12, 0.3, 0.8, 8), '#f4f6ff', [x, 0.4, -1.8]).glow(ico(0.42), m, [x, 1.6, -1.8], [0.4, 0.5, 0]).glow(torus(0.65, 0.03, 20), '#ffffff', [x, 1.6, -1.8], [1.2, 0.3, 0]); if (st) { ring(-2.8, '#b58cff'); ring(2.8, '#ff9fe0'); }
    if (st > 1) for (const s of [-1, 1]) { b.add(box(0.12, 2.4, 0.12), '#cfd6ea', [s * 1.75, 1.2, -3.4]).glow(box(1.1, 0.75, 0.04), s < 0 ? '#6c7bf0' : '#ff9d6a', [s * 2.25, 2.3, -3.35]).glow(box(0.75, 0.08, 0.05), '#ffffff', [s * 2.25, 2.42, -3.32]).glow(box(0.5, 0.08, 0.05), '#ffffff', [s * 2.35, 2.2, -3.32]); }
    if (st > 2) b.glow(torus(1.9, 0.05, 40), c.trim, [0, 3.9, -2.4], [PI / 2 + 0.2, 0, 0]); lamps(b, c, st, era);
    stands(b, n, '#f4f6ff', '#8a93b5', '#cfd6ea', x => b.glow(box(0.5, 0.26, 0.03), c.trim, [x, 1.05, SEAT_Z + 0.9], [-0.2, 0, 0]));
  },
  (b, c, n, st, era) => {                                   // 은하 광장: 떠 있는 동상
    yard(b, st, c.path, flat(c, era)); b.glow(torus(3.1, 0.06, 40), c.trim, [0, 0.13, -0.2], HALF, [1, 0.84, 1]); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.glow(ico(0.11), c.trim, [Math.cos(a) * 4.1, 0.2, -0.2 + Math.sin(a) * 3.5]); }
    const y = [0.9, 1.1, 1.3, 1.5][st], k = [0.8, 1, 1.15, 1.3][st]; b.add(cone(1.1, 1, 8), c.roof, [0, y - 0.5, -2.4], [PI, 0, 0]).add(cyl(1.12, 1.08, 0.18, 8), c.wall, [0, y + 0.05, -2.4]).glow(cone(0.5, 0.45, 8), c.trim, [0, 0.35, -2.4]); statue(b, y + 0.15, ...(st > 2 ? GOLD : [c.trunk, c.roof]), k, -2.4);
    b.glow(torus(1.35, 0.05, 32), c.trim, [0, y + 0.9 * k, -2.4], [PI / 2 + 0.25, 0, 0], k);
    if (st) for (const s of [-1, 1]) { b.add(cone(0.36, 1.7 + st * 0.3, 5), c.leaf, [s * 2.9, 0.9, -2.1], [0, 0, s * -0.12]).add(cone(0.24, 1.1, 5), c.roof, [s * 3.4, 0.55, -1.8], [0, 0, s * -0.3]); }
    if (st > 1) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add(box(0.4, 0.4, 0.4), i % 2 ? c.roof : c.wall, [s * (1.9 + i * 0.35), 1.9 + i * 0.6, -3.2], [i, i * 0.7, 0.4]);
    if (st > 2) { for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.glow(sph(0.12, 6, 5), i % 2 ? '#ffffff' : c.trim, [Math.cos(a) * 2.2, y + 1.5 + Math.sin(a) * 0.5, -2.4 + Math.sin(a) * 1.2]); } star(b, 0, y + 3.5, -2.4, 1.2); } lamps(b, c, st, era);
    stands(b, n, c.trunk, c.roof, c.trim, x => b.glow(ico(0.12), '#ffffff', [x, 1.05, SEAT_Z + 0.95]));
  },
];
