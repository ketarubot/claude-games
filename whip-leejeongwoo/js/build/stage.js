/* 공연장. 중세부터 은하까지 차례로 그린다. 앞쪽은 언제나 높이 0.36의 무대다 */
import { box, sph, cyl, cone, ico, torus } from '../gfx.js';
import { SEAT_Z, PI, each, lamp, star } from './common.js';

const HALF = [PI / 2, 0, 0];
const deck = (b, side, top, edge) => { b.add(box(8.8, 0.35, 4.2), side, [0, 0.13, 0.9]).add(box(8.8, 0.06, 4.2), top, [0, 0.33, 0.9]); b.add(box(8.8, 0.24, 1.8), side, [0, 0.1, -2.1]); if (edge) b.glow(box(8.8, 0.08, 0.05), edge, [0, 0.25, 3.03]); };
/* 일꾼이 선 자리의 조명 */
const spots = (b, n, m, foot) => each(n, x => { b.add(cyl(0.6, 0.6, 0.05, 14), m, [x, 0.37, SEAT_Z]); foot(x); });
/* 웃는 탈과 우는 탈 */
const masks = (b, y, z, k = 1, m = ['#fff2dc', '#6fa8ff']) => { for (const s of [-1, 1]) { b.add(sph(0.42, 10, 8), m[s < 0 ? 0 : 1], [s * 0.5 * k, y, z], [0, 0, s * -0.2], [k, 1.15 * k, 0.5 * k]).add(torus(0.17, 0.035, 9, PI), '#2a1f1a', [s * 0.5 * k, y - (s < 0 ? 0.08 : 0.24) * k, z + 0.21 * k], [0, 0, s < 0 ? PI : 0], k); for (const e of [-1, 1]) b.add(sph(0.06, 6, 5), '#2a1f1a', [(s * 0.5 + e * 0.15) * k, y + 0.12 * k, z + 0.21 * k], [0, 0, 0], k); } };
const H = [2.1, 3.1, 3.6, 4.2];

export default [
  (b, c, n, st, era) => {                                   // 유랑 극장: 줄무늬 천막과 짚더미
    deck(b, c.trunk, '#b98a54'); for (let i = 0; i < 8; i++) b.add(box(0.03, 0.02, 4.2), '#8a5d38', [-3.85 + i * 1.1, 0.365, 0.9]);
    const h = H[st], R = [3.1, 3.9, 4.2, 4.4][st]; for (let i = 0; i < 9; i++) b.add(box(R * 2 / 9 + 0.02, h * 0.62, 0.14), i % 2 ? '#fff6e0' : '#c0392f', [(i - 4) * R * 2 / 9, h * 0.31 + 0.1, -2.3 + Math.abs(i - 4) * 0.06]);
    for (let i = 0; i < 9; i++) b.add(cone(R * 0.235, h * 0.52, 4), i % 2 ? '#fff6e0' : '#c0392f', [(i - 4) * R * 0.17, h * 0.62 + 0.1 + h * 0.2, -2.7], [0, PI / 4, (4 - i) * 0.13], [0.55, 1, 0.7]); for (let i = 0; i < 9; i++) b.add(cone(0.24, 0.4, 3), i % 2 ? '#c0392f' : '#f2c94c', [(i - 4) * R * 2 / 9, h * 0.62 - 0.05, -2.08 + Math.abs(i - 4) * 0.06], [PI, 0, 0], [1.6, 1, 0.3]);
    b.add(cyl(0.05, 0.05, 1, 5), c.trunk, [0, h + 0.45, -2.7]).add(box(0.7, 0.4, 0.04), '#3c6fb0', [0.38, h + 0.75, -2.7]);
    const bale = (x, z, y = 0) => b.add(box(0.95, 0.5, 0.6), '#e2bb55', [x, 0.61 + y, z], [0, x * 0.1, 0]).add(box(0.05, 0.52, 0.62), '#a87c26', [x - 0.22, 0.61 + y, z], [0, x * 0.1, 0]).add(box(0.05, 0.52, 0.62), '#a87c26', [x + 0.22, 0.61 + y, z], [0, x * 0.1, 0]);
    bale(-3.7, -0.7); if (st) { bale(3.7, -0.7); masks(b, h * 0.62 + 0.55, -1.95, 1); } if (st > 1) { bale(-3.6, -0.75, 0.5); b.add(cyl(0.5, 0.5, 0.6, 14), '#b8432f', [3.7, 1.18, -0.7]).add(cyl(0.44, 0.44, 0.64, 14), '#f7ead0', [3.7, 1.18, -0.7]); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add(cone(0.14, 0.5, 3), ['#3c6fb0', '#f2c94c', '#2f8f5b'][i], [s * (2.6 + i * 0.7), h * 0.62 + 0.7 - i * 0.22, -2.1], [PI, 0, 0], [1, 1, 0.3]); }
    if (st > 2) { for (const s of [-1, 1]) { b.add(cyl(0.45, 0.52, 2.7, 9), '#bdb8ac', [s * 4, 1.35, -3.3]).add(cone(0.68, 1.1, 9), c.roof, [s * 4, 3.25, -3.3]); } star(b, 0, h + 1.15, -2.7, 1.1); }
    if (st > 1) for (const s of [-1, 1]) lamp(b, c, s * 4.55, 1, era); spots(b, n, '#d9b98c', x => b.glow(cone(0.09, 0.2, 5), '#ffb03a', [x, 0.52, 3.02]).add(cyl(0.12, 0.09, 0.1, 7), '#4e545c', [x, 0.4, 3.02]));
  },
  (b, c, n, st, era) => {                                   // 극장: 붉은 막과 금빛 틀
    deck(b, '#5a3a2e', '#a9683c'); const h = H[st]; b.add(box(8.6, h, 0.35), c.wall, [0, h / 2, -2.5]);
    for (let i = 0; i < 9; i++) b.add(cyl(0.5, 0.5, 1, 8), i % 2 ? '#a81f33' : '#cf3548', [-3.5 + i * 0.875, h / 2, -2.2], [0, 0, 0], [0.92, h - 0.4, 0.4]); for (let i = 0; i < 5; i++) b.add(sph(0.82, 12, 6), '#b8263a', [-3.2 + i * 1.6, h - 0.35, -2.02], [0, 0, 0], [1, 0.62, 0.35]).add(torus(0.8, 0.035, 14, PI), '#f2c94c', [-3.2 + i * 1.6, h - 0.35, -1.76], [0, 0, PI], [1, 0.62, 1]);
    for (const s of [-1, 1]) b.add(cyl(0.28, 0.32, h, 10), '#f2c94c', [s * 4.15, h / 2, -2]).add(box(0.8, 0.25, 0.75), '#c9952b', [s * 4.15, h, -2]).add(box(0.8, 0.3, 0.75), '#c9952b', [s * 4.15, 0.45, -2]); b.add(box(9, 0.42, 0.6), '#c9952b', [0, h + 0.2, -2.15]);
    if (st) masks(b, h + 0.85, -2.05, 1.1, ['#f7e2a0', '#f2c94c']); for (let i = 0; i < [3, 5, 7, 7][st]; i++) b.glow(sph(0.13, 6, 5), '#ffe9a8', [(i - ([3, 5, 7, 7][st] - 1) / 2) * 1.15, h + 0.2, -1.8]);
    if (st > 1) { /* 특별석 */ for (const s of [-1, 1]) { b.add(cyl(0.72, 0.5, 0.5, 12), '#f2c94c', [s * 3.95, 1.75, -1.35]).add(cyl(0.62, 0.62, 0.1, 12), '#8f1f30', [s * 3.95, 2, -1.35]).add(cyl(0.14, 0.2, 1.4, 8), '#c9952b', [s * 3.95, 0.9, -1.35]); } }
    if (st > 2) { b.add(torus(1.9, 0.17, 22, PI), '#f2c94c', [0, h + 0.4, -2.3]); for (let i = 0; i < 7; i++) { const a = (i + 0.5) / 7 * PI; b.glow(sph(0.12, 6, 5), '#fff6cf', [Math.cos(a) * 1.9, h + 0.4 + Math.sin(a) * 1.9, -2.1]); } star(b, 0, h + 2.55, -2.3, 1.2); }
    if (st > 1) for (const s of [-1, 1]) lamp(b, c, s * 4.55, 0.8, era); spots(b, n, '#ffe9a8', x => b.add(cyl(0.2, 0.2, 0.22, 9, 1), '#c9952b', [x, 0.44, 3], HALF).glow(sph(0.12, 7, 5), '#ffe27a', [x, 0.46, 2.95]));
  },
  (b, c, n, st, era) => {                                   // 콘서트홀: 큰 화면과 스피커
    deck(b, '#22262e', '#3c4350', '#ff4fa0'); const h = H[st], w = [4.4, 5.6, 6.2, 6.6][st];
    b.add(box(w, h * 0.72, 0.25), '#15181e', [0, h * 0.62, -2.5]).glow(box(w - 0.25, h * 0.72 - 0.25, 0.04), '#4b2fb8', [0, h * 0.62, -2.35]); for (let i = 0; i < 11; i++) b.glow(box(w * 0.055, 0.3 + Math.abs(Math.sin(i * 1.7)) * h * 0.4, 0.04), ['#ff4fa0', '#ffce3a', '#4fd8ff'][i % 3], [(i - 5) * w * 0.083, h * 0.34 + Math.abs(Math.sin(i * 1.7)) * h * 0.2, -2.31]);
    for (const s of [-1, 1]) for (let j = 0; j < [1, 2, 3, 4][st]; j++) { const y = 0.75 + j * 0.8; b.add(box(0.95, 0.76, 0.7), '#22262e', [s * 4, y, -1.7]).add(cyl(0.27, 0.27, 0.06, 12), '#8f979f', [s * 4, y, -1.33], HALF).add(cyl(0.12, 0.12, 0.08, 9), '#15181e', [s * 4, y, -1.31], HALF); }
    if (st) { /* 조명 틀 */ const y = h + 0.35; for (const e of [-0.14, 0.14]) b.add(box(8.6, 0.07, 0.07), '#aab4c0', [0, y + e, -2]); for (let i = 0; i < 12; i++) b.add(box(0.05, 0.4, 0.05), '#aab4c0', [-4 + i * 0.73, y, -2], [0, 0, i % 2 ? 0.8 : -0.8]); for (const s of [-1, 1]) b.add(box(0.14, y, 0.14), '#aab4c0', [s * 4.3, y / 2, -2.3]); const m = [0, 4, 6, 6][st]; for (let i = 0; i < m; i++) { const x = (i - (m - 1) / 2) * 1.25, q = ['#ff4fa0', '#4fd8ff', '#ffce3a'][i % 3]; b.add(cyl(0.13, 0.2, 0.34, 8), '#22262e', [x, y - 0.35, -1.9], [0.5, 0, 0]).glow(cyl(0.19, 0.19, 0.04, 10), q, [x, y - 0.52, -1.81], [0.5, 0, 0]); } }
    if (st > 1) { /* 드럼 */ b.add(cyl(0.5, 0.5, 0.45, 14), '#e5674b', [0, 0.85, -1.2], HALF).add(cyl(0.43, 0.43, 0.48, 14), '#ffffff', [0, 0.85, -1.2], HALF); for (const s of [-1, 1]) b.add(cyl(0.26, 0.26, 0.24, 10), '#e5674b', [s * 0.62, 1.15, -1.25]).add(cyl(0.34, 0.34, 0.03, 12), '#f2c94c', [s * 1, 1.6, -1.35], [0.2, 0, s * -0.2]).add(cyl(0.02, 0.02, 1.2, 4), '#aab4c0', [s * 1, 1, -1.35]); }
    if (st > 2) { /* 네온 음표 */ const y = h + 1.35; b.glow(sph(0.34, 9, 7), '#ff4fa0', [-0.55, y - 0.3, -2.1], [0, 0, 0.4], [1.2, 0.85, 0.5]).glow(sph(0.34, 9, 7), '#ff4fa0', [0.65, y - 0.1, -2.1], [0, 0, 0.4], [1.2, 0.85, 0.5]).glow(box(0.11, 1.3, 0.1), '#ff4fa0', [-0.22, y + 0.35, -2.1]).glow(box(0.11, 1.3, 0.1), '#ff4fa0', [0.98, y + 0.55, -2.1]).glow(box(1.3, 0.26, 0.1), '#ff4fa0', [0.38, y + 1.05, -2.1], [0, 0, 0.165]); }
    spots(b, n, '#59657a', x => b.add(box(0.6, 0.24, 0.3), '#15181e', [x, 0.46, 2.85], [-0.4, 0, 0]).glow(box(0.42, 0.05, 0.05), '#4fd8ff', [x, 0.52, 2.7]));
  },
  (b, c, n, st, era) => {                                   // 홀로그램 공연장: 빛의 막
    deck(b, '#6b7190', '#dfe4f5', c.trim); const h = H[st], w = [6, 7.6, 8, 8.2][st], hues = ['#59f0e0', '#6cb8ff', '#8f8cff', '#c77dff', '#ff8fe0'];
    for (let i = 0; i < 15; i++) { const x = (i - 7) * w / 15, k = 0.75 + Math.sin(i * 1.1) * 0.12 + Math.abs(i - 7) * 0.03; b.glow(box(w / 15 * 0.62, h * k, 0.05), hues[Math.floor(i / 3)], [x, 0.35 + h * k / 2, -2.4 + Math.abs(i - 7) * 0.05]); } b.add(box(w + 0.4, 0.3, 0.6), '#f4f6ff', [0, 0.45, -2.3]);
    for (const s of [-1, 1]) b.add(cyl(0.34, 0.44, 0.5, 12), '#f4f6ff', [s * 4, 0.6, -1.3]).add(sph(0.38, 11, 8), '#8a93b5', [s * 4, 1.1, -1.3]).glow(cyl(0.2, 0.2, 0.08, 12), '#ffffff', [s * 3.8, 1.2, -0.98], [PI / 2, 0, s * 0.5]);
    if (st) { /* 빛으로 된 이정우 가수 */ const k = [0, 0.85, 1.05, 1.25][st], y = 0.7, z = -1.75; b.glow(cone(0.55, 1.1, 10), '#a8fff5', [0, y + 0.55 * k, z], [0, 0, 0], k).glow(sph(0.42, 11, 8), '#d8fffa', [0, y + 1.45 * k, z], [0, 0, 0], k).glow(sph(0.44, 11, 6), '#2fb8c8', [0, y + 1.6 * k, z - 0.08], [0, 0, 0], [k, k * 0.8, k]); for (const s of [-1, 1]) b.glow(torus(0.13, 0.035, 10), '#1d3f66', [s * 0.16 * k, y + 1.45 * k, z + 0.42 * k], [0, 0, 0], k).glow(cyl(0.08, 0.08, 0.7, 6), '#a8fff5', [s * 0.55 * k, y + 1.1 * k, z], [0, 0, s * -0.9], k); }
    if (st > 1) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.glow(torus(0.3 + i * 0.17, 0.035, 18), hues[i + 1], [s * (2.4 + i * 0.2), h * 0.62 + i * 0.12, -1.8], [0, s * 0.5, 0]);
    if (st > 2) { b.add(cyl(0.09, 0.09, 0.5, 6), '#8a93b5', [0, h + 1, -2.2]).add(sph(0.6, 14, 9), '#cfd6ea', [0, h + 1.6, -2.2]); for (let i = 0; i < 12; i++) { const a = i * 2.4, v = (i / 12 - 0.5) * 1.7; b.glow(box(0.16, 0.16, 0.05), hues[i % 5], [Math.cos(a) * 0.55 * Math.sqrt(1 - v * v * 0.9), h + 1.6 + v * 0.55, -2.2 + Math.abs(Math.sin(a)) * 0.58 * Math.sqrt(1 - v * v * 0.9)]); } b.glow(torus(1, 0.04, 30), c.trim, [0, h + 1.6, -2.2], [PI / 2 + 0.25, 0, 0]); }
    if (st > 1) for (const s of [-1, 1]) lamp(b, c, s * 4.55, 1, era); spots(b, n, '#b8c0dc', x => b.glow(torus(0.6, 0.04, 22), c.trim, [x, 0.42, SEAT_Z], HALF).glow(box(0.5, 0.06, 0.06), '#ffffff', [x, 0.42, 2.95]));
  },
  (b, c, n, st, era) => {                                   // 은하 공연장: 고리 무대
    deck(b, c.edge, c.wall, c.trim); const h = H[st], R = h * 0.62, y = 0.4 + R;
    b.add(torus(R, 0.2, 34), c.roof, [0, y, -2.6]).glow(torus(R * 0.86, 0.06, 34), c.trim, [0, y, -2.5]).glow(cyl(R * 0.84, R * 0.84, 0.04, 30), c.edge, [0, y, -2.65], HALF); for (let i = 0; i < 12; i++) { const a = i * 0.72, r = R * (0.08 + i * 0.062); b.glow(ico(0.08 + (i % 3) * 0.04), i % 3 ? '#ffffff' : c.leaf, [Math.cos(a) * r, y + Math.sin(a) * r, -2.55]); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + 0.2; b.glow(sph(0.14, 7, 5), i % 2 ? '#ffffff' : c.trim, [Math.cos(a) * R, y + Math.sin(a) * R, -2.35]); }
    for (const s of [-1, 1]) for (let j = 0; j < [1, 2, 3, 3][st]; j++) b.add(ico(0.42), j % 2 ? c.trunk : c.roof, [s * (3.7 - j * 0.12), 0.85 + j * 0.85, -1.7], [j, 0.5, 0], [1.2, 0.8, 1]).glow(cyl(0.2, 0.2, 0.06, 10), c.trim, [s * (3.7 - j * 0.12), 0.85 + j * 0.85, -1.3], HALF);
    if (st > 1) for (const s of [-1, 1]) { b.add(cone(0.36, 2, 5), c.leaf, [s * 4.1, 1.2, -2.9], [0, 0, s * -0.1]).add(box(1.3, 0.16, 0.9), c.roof, [s * 2.7, 2.1, -1.9], [0, 0, s * 0.1]).glow(box(1, 0.05, 0.6), c.trim, [s * 2.7, 1.98, -1.9], [0, 0, s * 0.1]); }
    if (st > 2) { b.glow(torus(R * 1.22, 0.05, 40), c.trim, [0, y, -2.6], [0.25, 0.35, 0]); star(b, 0, y + R + 0.55, -2.6, 1.5); }
    spots(b, n, c.trunk, x => b.glow(torus(0.58, 0.05, 22), c.trim, [x, 0.42, SEAT_Z], HALF).glow(ico(0.12), '#ffffff', [x, 0.52, 2.95]));
  },
];
