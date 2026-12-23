/* 농장. 석기부터 은하까지 차례로 그린다. 앞쪽은 언제나 밭이다 */
import { box, sph, dome, cyl, cone, ico, torus } from '../gfx.js';
import { PI, pad, main, dress, star } from './common.js';

const HALF = [PI / 2, 0, 0], K = [0.8, 1, 1.15, 1.3];
/* 밭 세 줄(일꾼이 선 줄은 비운다). f(x, z, 크기, 칸, 줄) */
const field = (st, f, step = 1) => { for (const r of st ? [0, 1, 3] : [1, 3]) for (let i = 0; i < 9; i += st ? step : 2) f(-4 + i, -0.6 + r * 1.05, K[st], i, r); };
const ridges = (b, m, h = 0.14) => { for (let r = 0; r < 4; r++) b.add(box(8.6, h, 0.55), m, [0, 0.07 + h / 2, -0.6 + r * 1.05]); };

export default [
  (b, c, n, st, era) => {                                   // 채집터: 열매 덤불
    pad(b, c, '#8f9c4c'); field(st, (x, z, k, i, r) => { b.add(ico(0.36), (i + r) % 2 ? '#4f7f35' : '#5f9440', [x, 0.28 * k, z], [i, r, 0], k); for (const [dx, dz] of [[-0.14, 0.24], [0.16, 0.2], [0.02, 0.3]]) b.add(ico(0.085), r % 2 ? '#d8324a' : '#7d4bc4', [x + dx * k, 0.4 * k, z + dz * k]); }, 2);
    main(b, c, era, st, -2.6, -3, 2.6, 1.9, 1.6);
    const basket = (x, z) => { b.add(cyl(0.42, 0.3, 0.42, 10), '#a9743c', [x, 0.25, z]); for (let i = 0; i < 4; i++) b.add(ico(0.15), i % 2 ? '#d8324a' : '#7d4bc4', [x + Math.cos(i * 1.6) * 0.18, 0.5, z + Math.sin(i * 1.6) * 0.18]); };
    basket(0.3, -2.2); if (st) { basket(1.2, -2.5); for (const s of [0, 1]) b.add(cyl(0.06, 0.06, 1.5, 5), '#7a5535', [2.3 + s * 1.7, 0.75, -2.3]); b.add(cyl(0.04, 0.04, 1.9, 5), '#7a5535', [3.15, 1.45, -2.3], [0, 0, PI / 2]); for (let i = 0; i < 4; i++) b.add(cone(0.13, 0.5, 5), i % 2 ? '#c98d4b' : '#6f9a3c', [2.55 + i * 0.4, 1.15, -2.3], [PI, 0, 0]); }
    if (st > 1) { const h = st > 2 ? 2.6 : 1.9, k = st > 2 ? 1.35 : 1; b.add(cyl(0.2, 0.34, h, 7), '#6d4a30', [1.9, h / 2, -3.6]); for (const [x, y, r] of [[0, 0.5, 1], [-0.75, 0.1, 0.7], [0.8, 0.15, 0.72]]) b.add(ico(r), '#4f8a3a', [1.9 + x * k, h + y, -3.6], [x, 1, 0], k * 0.95); for (let i = 0; i < 7; i++) b.add(ico(0.16), '#ff7a3a', [1.9 + Math.cos(i * 0.9) * 0.95 * k, h + 0.2 + Math.sin(i * 2) * 0.35, -2.85 + Math.sin(i) * 0.1]); }
    if (st > 2) for (const s of [-1, 1]) b.add(torus(1.1, 0.13, 12, PI / 2), '#fff6e2', [s * 0.9 - 0.3, 0.1, -1.55], [0, s < 0 ? PI : 0, 0]);
    dress(b, c, st, era);
  },
  (b, c, n, st, era) => {                                   // 논밭: 물 댄 논과 허수아비
    pad(b, c, '#7fb6b0'); for (let r = 0; r < 5; r++) b.add(box(9, 0.2, 0.16), '#9a7446', [0, 0.1, -1.1 + r * 1.05]); for (const x of [-4.5, 0, 4.5]) b.add(box(0.16, 0.2, 4.3), '#9a7446', [x, 0.1, 1]); b.add(box(9.2, 0.12, 2.9), '#c9a468', [0, 0.06, -2.6]);
    field(st, (x, z, k, i, r) => { for (const d of [-0.16, 0, 0.16]) b.add(cone(0.075, 0.8, 4), r % 2 ? '#e8c247' : '#9ccc48', [x + d, 0.1 + 0.36 * k, z], [0, i, -d * 1.6], k); });
    main(b, c, era, st, -2.6, -3, 2.6, 1.8, 1.5);
    const crow = (x, z) => b.add(cyl(0.05, 0.05, 1.7, 5), '#6d4a30', [x, 0.85, z]).add(box(1.3, 0.09, 0.09), '#6d4a30', [x, 1.2, z]).add(box(0.55, 0.6, 0.2), '#d8553f', [x, 1.05, z]).add(sph(0.25, 8, 6), '#f0dcae', [x, 1.75, z]).add(cone(0.46, 0.36, 9), '#c79a3c', [x, 2.02, z]);
    const stack = (x, k) => b.add(cone(0.62, 1.2, 9), '#e2bb55', [x, 0.75 * k, -3], [0, 0, 0], k).add(cyl(0.5, 0.56, 0.4, 9), '#c99c3c', [x, 0.25 * k, -3], [0, 0, 0], k).add(cone(0.12, 0.4, 5), '#a87c26', [x, 1.45 * k, -3], [0, 0, 0], k);
    crow(3.9, -1.7); if (st) { stack(0.4, 1); stack(1.6, st > 1 ? 1.25 : 0.85); }
    if (st > 1) { /* 물레방아 */ const x = 3.2, y = 1.15, z = -3.1, R = st > 2 ? 1.25 : 1; b.add(torus(R, 0.09, 18), '#7a5535', [x, y, z]).add(torus(R, 0.09, 18), '#7a5535', [x, y, z - 0.5]).add(cyl(0.12, 0.12, 0.9, 7), '#5a3a26', [x, y, z - 0.25], HALF); for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.add(box(0.34, 0.08, 0.6), '#a9764a', [x + Math.cos(a) * R, y + Math.sin(a) * R, z - 0.25], [0, 0, a]); if (i < 4) b.add(box(R * 2, 0.07, 0.07), '#8a5d38', [x, y, z], [0, 0, a]); } b.add(box(2.3, 0.08, 1), '#5fb7e0', [x, 0.16, z - 0.2]); }
    if (st > 2) { /* 다락 곳간 */ const x = 1, z = -3.7; for (const s of [-1, 1]) for (const e of [-1, 1]) b.add(cyl(0.09, 0.09, 1.9, 5), '#7a5535', [x + s * 0.7, 0.95, z + e * 0.5]); b.add(box(1.8, 1, 1.3), '#c79a5c', [x, 2.3, z]).add(cone(1.5, 1.3, 4), c.roof, [x, 3.4, z], [0, PI / 4, 0], [1, 1, 0.85]).add(box(0.5, 0.6, 0.06), '#5a3a26', [x, 2.3, z + 0.67]); }
    dress(b, c, st, era);
  },
  (b, c, n, st, era) => {                                   // 포도밭: 덩굴 시렁
    pad(b, c, '#c08a55'); ridges(b, '#a87043', 0.1);
    for (const r of st ? [0, 1, 3] : [1, 3]) { const z = -0.6 + r * 1.05, h = r === 3 ? 0.8 : 0.95 * K[st]; for (let i = 0; i < 5; i++) b.add(cyl(0.05, 0.06, h, 5), '#7d5230', [-4 + i * 2, h / 2, z]); b.add(box(8.2, 0.05, 0.06), '#7d5230', [0, h, z]); for (let i = 0; i < 9; i++) { if (!st && i % 2) continue; const x = -4 + i; b.add(ico(0.3), i % 2 ? '#6f9b3a' : '#86ad48', [x, h - 0.02, z], [i, r, 0], [1.35, 0.75, 0.9]); b.add(cone(0.15, 0.42, 6), i % 3 ? '#7b3fa0' : '#a45cc8', [x + 0.2, h - 0.28, z + 0.2], [PI, 0, 0]); } }
    main(b, c, era, st, -2.4, -3, 2.5, 1.7, 1.6);
    const jar = (x, z, k) => b.add(sph(0.36, 10, 8), c.trim, [x, 0.5 * k, z], [0, 0, 0], [k, k * 1.35, k]).add(cyl(0.22, 0.13, 0.3, 9), '#e0a060', [x, 1.05 * k, z], [0, 0, 0], k).add(torus(0.37, 0.035, 12), '#3f8f7d', [x, 0.55 * k, z], HALF, k);
    for (let i = 0; i < [1, 3, 4, 4][st]; i++) jar(0.3 + i * 0.85, -2.1 - (i % 2) * 0.35, 0.85 + (i % 2) * 0.25);
    if (st > 1) { /* 포도 밟는 통 */ b.add(cyl(0.95, 0.85, 0.7, 14), '#8a5d38', [3, 0.4, -3.5]).add(cyl(0.85, 0.85, 0.1, 14), '#8b3fb0', [3, 0.74, -3.5]); for (const y of [0.2, 0.6]) b.add(torus(0.92, 0.04, 16), c.trim, [3, y, -3.5], HALF); }
    if (st > 2) { /* 기둥 시렁 */ for (const x of [0.4, 1.8, 3.2, 4.4]) b.add(cyl(0.14, 0.17, 3, 9), '#fbf3e2', [x, 1.5, -4]).add(box(0.42, 0.14, 0.42), c.trim, [x, 3.05, -4]); b.add(box(4.6, 0.16, 0.5), '#fbf3e2', [2.4, 3.2, -4]); for (let i = 0; i < 6; i++) { b.add(ico(0.4), '#7fa642', [0.4 + i * 0.8, 3.3, -3.85], [i, 0, 0], [1.2, 0.6, 0.8]); b.add(cone(0.17, 0.5, 6), '#7b3fa0', [0.6 + i * 0.75, 2.9, -3.65], [PI, 0, 0]); } }
    dress(b, c, st, era);
  },
  (b, c, n, st, era) => {                                   // 장원 농장: 밀밭과 풍차
    pad(b, c, '#8a6238'); ridges(b, '#a87c3e'); field(st, (x, z, k, i, r) => { for (const d of [-0.2, 0.08]) b.add(cyl(0.03, 0.03, 0.55, 4), '#d9b24a', [x + d, 0.35 * k, z + d * 0.4], [0, 0, d * 0.4], k).add(sph(0.1, 6, 5), r % 2 ? '#f5cf5a' : '#e8b83c', [x + d, 0.7 * k, z + d * 0.4], [0, 0, 0], [k, k * 2, k]); });
    main(b, c, era, st, -2.5, -3, 2.5, 1.7, 1.5);
    { const h = [1.7, 2.4, 3, 3.6][st], R = [0.95, 1.3, 1.55, 1.8][st], x = 2.9, z = -3.3; b.add(cyl(0.6, 0.95, h, 10), '#d9d2c2', [x, h / 2, z]).add(cone(0.85, 0.9, 10), c.roof, [x, h + 0.42, z]).add(box(0.5, 0.8, 0.1), c.trunk, [x, 0.4, z + 0.9]).add(cyl(0.14, 0.14, 0.5, 8), c.trunk, [x, h - 0.05, z + 0.75], HALF); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.5, X = x + Math.sin(a) * R * 0.55, Y = h - 0.05 + Math.cos(a) * R * 0.55; b.add(box(0.07, R, 0.05), c.trunk, [X, Y, z + 0.98], [0, 0, -a]).add(box(0.42, R * 0.78, 0.04), '#fff6e0', [X + Math.cos(a) * 0.2, Y - Math.sin(a) * 0.2, z + 1], [0, 0, -a]); } }
    const bale = (x, z) => b.add(cyl(0.42, 0.42, 0.7, 12), '#e8c45c', [x, 0.42, z], [0, 0.3, PI / 2]).add(cyl(0.2, 0.2, 0.72, 10), '#c99c3c', [x, 0.42, z], [0, 0.3, PI / 2]);
    if (st) { bale(0.2, -2.2); bale(1, -2.7); } if (st > 1) { bale(0.6, -3.5); b.add(cyl(0.42, 0.42, 0.7, 12), '#f2d06a', [0.6, 1.15, -2.6], [0, 0.3, PI / 2]); }
    if (st > 2) { b.add(cyl(0.62, 0.7, 2.6, 10), '#a5533f', [-4.1 + 4.5, 1.3, -4]).add(dome(0.66, 12, 5), '#c9c3b4', [0.4, 2.6, -4]); }
    dress(b, c, st, era);
  },
  (b, c, n, st, era) => {                                   // 기계 농장: 증기 트랙터와 곡물 탑
    pad(b, c, '#6f4d35'); ridges(b, '#5a3b27', 0.18); field(st, (x, z, k, i, r) => { if (r % 2) b.add(ico(0.27), '#7fbf5a', [x, 0.32, z], [i, 0, 0], k).add(ico(0.16), '#c4e59a', [x, 0.5 * k, z + 0.06], [i, 0, 0], k); else b.add(cyl(0.05, 0.07, 0.9, 5), '#5f9440', [x, 0.5 * k, z], [0, 0, 0], k).add(sph(0.1, 6, 5), '#ffd23f', [x + 0.1, 0.62 * k, z + 0.08], [0, 0, 0], [k, k * 1.9, k]); });
    main(b, c, era, st, -2.8, -3.1, 2.2, 1.6, 1.4);
    const silo = (x, h, r) => { b.add(cyl(r, r, h, 12), '#b9bec4', [x, h / 2, -3.4]).add(cone(r * 1.1, 0.55, 12), '#8a4a38', [x, h + 0.26, -3.4]); for (let y = 0.5; y < h; y += 0.6) b.add(torus(r + 0.01, 0.035, 14), '#7d848c', [x, y, -3.4], HALF); };
    silo(3.6, [1.5, 2.3, 3, 3.7][st], 0.75); if (st > 1) silo(2.1, st > 2 ? 3 : 2.1, 0.62);
    if (st) { /* 증기 트랙터 */ const x = 0.4, z = -2, k = st > 1 ? 1.15 : 1; b.at(x, 0, z, 0, k); b.add(cyl(0.28, 0.28, 1.2, 10), '#2f5d46', [0.35, 0.75, 0], [0, 0, PI / 2]).add(cyl(0.09, 0.12, 0.7, 7), '#2a2d33', [0.75, 1.3, 0]).add(cyl(0.15, 0.09, 0.14, 8), '#c9803f', [0.75, 1.68, 0]).add(box(0.7, 0.1, 0.8), '#8a4a38', [-0.5, 1.6, 0]); for (const s of [-1, 1]) { b.add(cyl(0.6, 0.6, 0.16, 14), '#c0392f', [-0.45, 0.6, s * 0.42], HALF).add(cyl(0.2, 0.2, 0.2, 8), '#2a2d33', [-0.45, 0.6, s * 0.42], HALF).add(cyl(0.3, 0.3, 0.14, 12), '#c0392f', [0.75, 0.3, s * 0.36], HALF).add(cyl(0.035, 0.035, 0.9, 4), '#2a2d33', [-0.75, 1.15, s * 0.32]); } b.at(); }
    if (st > 2) { /* 곡물 나르는 관 */ b.add(cyl(0.12, 0.12, 2.6, 7), '#d9a441', [2.85, 3.7, -3.4], [0, 0, 1.2]).add(cyl(0.1, 0.1, 3, 7), '#d9a441', [1.2, 1.9, -3.4], [0, 0, -0.55]).add(box(0.9, 0.7, 0.8), '#8a4a38', [0.35, 0.4, -3.6]); }
    dress(b, c, st, era);
  },
  (b, c, n, st, era) => {                                   // 스마트팜: 비닐하우스와 물뿌리개
    pad(b, c, '#7a5a42'); for (let r = 0; r < 4; r++) b.add(box(8.8, 0.2, 0.6), r === 2 ? '#cfd6dc' : '#4d3a2c', [0, 0.1, -0.6 + r * 1.05]);
    field(st, (x, z, k, i, r) => { if (r % 2) b.add(cyl(0.035, 0.035, 0.7, 4), '#4f9e46', [x, 0.4, z], [0, 0, 0], k).add(ico(0.2), '#5fc25c', [x, 0.68 * k, z], [i, 0, 0], k).add(ico(0.12), i % 2 ? '#ff4d3d' : '#ff8a3a', [x + 0.15, 0.5 * k, z + 0.15]); else b.add(ico(0.24), i % 2 ? '#8ee06a' : '#5fc25c', [x, 0.32, z], [i, 0, 0], [k * 1.1, k * 0.8, k * 1.1]); });
    const house = (x, w, z, l) => { b.add(cyl(w / 2, w / 2, l, 18, 1), '#d9f3f7', [x, 0.12, z], [PI / 2, 0, 0]); for (let i = 0; i < 4; i++) b.add(torus(w / 2 + 0.02, 0.04, 14, PI), '#ffffff', [x, 0.12, z - l / 2 + i * l / 3]); b.add(box(w, 0.12, l), '#aab4c0', [x, 0.06, z]).glow(box(w * 0.34, w * 0.3, 0.05), '#a8ec8a', [x, 0.12 + w * 0.15, z + l / 2 + 0.03]); };
    house(-2.9, [2, 2.6, 2.9, 3.1][st], -2.9, 2.2); if (st) house(0.2, [0, 2.2, 2.7, 3][st], -2.9, 2.2);
    if (st) for (const x of [-3.5, 0, 3.5]) { b.add(cyl(0.04, 0.05, 1.1, 5), '#4a9fd8', [x, 0.55, -0.05]); for (const s of [-1, 0, 1]) b.glow(sph(0.07, 5, 4), '#bfe8ff', [x + s * 0.32, 1.12 - Math.abs(s) * 0.12, -0.05]); }
    b.add(cyl(0.62, 0.62, 1.1 + st * 0.35, 14), '#4a9fd8', [3.4, 0.55 + st * 0.17, -3.1]).add(dome(0.62, 14, 4), '#e9eef3', [3.4, 1.1 + st * 0.35, -3.1]);
    if (st > 1) { /* 드론 */ const y = 2.6; b.add(box(0.5, 0.16, 0.36), '#34383f', [2, y, -1.4]).glow(sph(0.07, 6, 5), '#ff5c5c', [2, y, -1.2]); for (const s of [-1, 1]) for (const e of [-1, 1]) b.add(cyl(0.26, 0.26, 0.03, 10), '#dfe5ea', [2 + s * 0.42, y + 0.12, -1.4 + e * 0.32]); }
    if (st > 2) { /* 바람개비 발전기 */ b.add(cyl(0.07, 0.13, 4.6, 8), '#ffffff', [1.9, 2.3, -4.1]).add(sph(0.16, 8, 6), '#ffffff', [1.9, 4.65, -3.95]); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.3; b.add(box(0.15, 1.5, 0.05), '#f4f8fb', [1.9 + Math.sin(a) * 0.8, 4.65 + Math.cos(a) * 0.8, -3.85], [0, 0, -a]); } }
    dress(b, c, st, era);
  },
  (b, c, n, st, era) => {                                   // 수경 농장: 재배관과 온실 돔
    pad(b, c, '#8f98ba'); for (let r = 0; r < 4; r++) if (r !== 2) b.add(cyl(0.24, 0.24, 8.7, 10), '#f4f6ff', [0, 0.26, -0.6 + r * 1.05], [0, 0, PI / 2]).glow(box(8.7, 0.05, 0.1), c.trim, [0, 0.27, -0.36 + r * 1.05]);
    field(st, (x, z, k, i, r) => b.add(cone(0.24, 0.4, 6), r % 2 ? '#7be35c' : '#4fd08a', [x, 0.62, z], [PI, i, 0], k).add(ico(0.13), r % 2 ? '#ff6bb0' : '#b8ff8a', [x, 0.7 * k, z]));
    const R = [1.1, 1.5, 1.75, 2][st], x = -2.4, z = -2.8; b.add(cyl(R, R + 0.1, 0.4, 24), c.wall, [x, 0.2, z]).add(cyl(R * 0.92, R * 0.92, 0.08, 20), '#6b4a35', [x, 0.42, z]); for (let i = 0; i < 4; i++) b.add(torus(R * 0.97, 0.045, 18, PI), '#dfe9ff', [x, 0.4, z], [0, i * PI / 4, 0]); b.glow(torus(R * 0.72, 0.035, 26), c.trim, [x, 0.4 + R * 0.68, z], HALF);
    b.add(cyl(0.1, 0.16, R * 0.6, 6), '#80603f', [x, 0.4 + R * 0.3, z]); for (const [dx, y, k] of [[0, 0.62, 0.42], [-0.35, 0.42, 0.3], [0.36, 0.45, 0.32]]) b.add(ico(R * k), '#58c46a', [x + dx * R, 0.4 + R * y, z + 0.1], [dx, 1, 0]); 
    const tube = (X, h, m) => { b.add(cyl(0.42, 0.46, 0.3, 12), '#cfd6ea', [X, 0.15, -3.1]).add(cyl(0.42, 0.42, 0.24, 12), '#cfd6ea', [X, h + 0.35, -3.1]).glow(cyl(0.12, 0.12, h, 8), m, [X, 0.3 + h / 2, -3.1]); for (let i = 0; i < Math.round(h * 2.2); i++) { const a = i * 1.9; b.add(ico(0.2), i % 2 ? '#7be35c' : '#4fd08a', [X + Math.cos(a) * 0.27, 0.55 + i * 0.42, -3.1 + Math.sin(a) * 0.27]); } };
    for (let i = 0; i < [1, 2, 3, 4][st]; i++) tube(0.7 + i * 1.12, [1.2, 1.7, 2.2, 2.9][st], ['#ff9fe0', c.trim, '#b58cff', '#ffe27a'][i]);
    if (st > 2) b.glow(torus(2.2, 0.05, 36), c.trim, [2.4, 3.6, -3.1], [PI / 2 + 0.15, 0, 0], [1, 0.45, 1]);
    dress(b, c, st, era);
  },
  (b, c, n, st, era) => {                                   // 은하 농원: 떠 있는 밭과 빛나는 열매
    pad(b, c, c.edge); for (const r of st ? [0, 1, 3] : [1, 3]) for (const s of [-1, 0, 1]) b.add(box(2.6, 0.16, 0.62), c.path, [s * 2.95, 0.3, -0.6 + r * 1.05]).glow(box(2.3, 0.04, 0.4), c.trim, [s * 2.95, 0.17, -0.6 + r * 1.05]);
    field(st, (x, z, k, i, r) => b.add(cone(0.14, 0.55, 5), c.leaf, [x, 0.55, z], [0, i, 0.12], k).glow(ico(0.14), r % 2 ? c.trim : '#ffffff', [x + 0.06, 0.92 * k, z]));
    main(b, c, era, st, -2.5, -3, 2.4, 1.6, 1.5);
    const isle = (x, y, z, k) => { b.add(cone(0.95, 1.1, 8), c.edge, [x, y - 0.55 * k, z], [PI, 0, 0], k).add(cyl(0.98, 0.95, 0.16, 8), c.ground, [x, y + 0.05 * k, z], [0, 0, 0], k).add(cyl(0.09, 0.14, 0.8, 6), c.trunk, [x, y + 0.5 * k, z], [0, 0, 0], k); for (const [dx, dy, q] of [[0, 1.2, 0.55], [-0.4, 0.95, 0.36], [0.42, 1, 0.38]]) b.add(sph(q, 9, 7), c.leaf, [x + dx * k, y + dy * k, z], [0, 0, 0], k); for (let i = 0; i < 4; i++) b.glow(sph(0.1, 6, 5), i % 2 ? '#ffffff' : c.trim, [x - 0.45 * k + i * 0.3 * k, y + (0.95 + (i % 2) * 0.3) * k, z + 0.45 * k]); };
    isle(2.7, [1.1, 1.4, 1.7, 2][st], -3, [0.75, 1, 1.15, 1.35][st]); if (st > 1) isle(0.7, 1, -3.4, 0.7);
    if (st > 2) { b.glow(torus(1.75, 0.05, 32), c.trim, [2.7, 2.2, -3], [PI / 2 + 0.25, 0, 0]); star(b, 2.7, 4.6, -3); }
    dress(b, c, st, era);
  },
];
