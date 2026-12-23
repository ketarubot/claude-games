/* 건물 그리기에 함께 쓰는 것: 자리, 시대별 본채, 단계별 장식. st는 성장 단계(0~3).
   원점은 터의 가운데, 건물은 뒤쪽(-z), 일꾼 자리는 앞쪽(z=SEAT_Z) */
import { galaxyNo } from '../data.js';
import { box, sph, dome, cyl, cone, ico, torus, capsule, pyr, gable, slab } from '../gfx.js';
export const SEAT_Z = 1.5, SEAT_X = [-2.75, 0, 2.75];
export const PI = Math.PI;

/* 시대별 본채. (x, z) 가운데, w×d 바닥, h 벽 높이 */
const HALLS = [
  (b, c, x, z, w, d, h) => {                                // 석기: 가죽 움집
    b.add(cone(0.72, 1, 9), c.wall, [x, (h + 0.9) / 2, z], [0, 0.2, 0], [w, h + 0.9, d]); b.add(cone(0.3, 0.5, 9), c.roof, [x, h + 0.72, z], [0, 0.2, 0], [w * 0.62, 1, d * 0.62]);
    for (let i = 0; i < 4; i++) b.add(cyl(0.05, 0.05, 1, 5), '#6d4a30', [x + (i - 1.5) * 0.12, h + 1.1, z], [0.25 * (i % 2 ? 1 : -1), 0, (i - 1.5) * -0.3]); const f = z + 0.72 * d * (1 - 0.35 / (h + 0.9)); b.add(cone(0.5, 1.3, 4), '#3b2a1c', [x, 0.62, f - 0.1], [-0.45, 0, 0], [1, 1, 0.4]);
    for (const s of [-1, 1]) b.add(cyl(0.05, 0.07, 1.2, 5), '#fff6e2', [x + s * 0.55, 0.6, f], [-0.35, 0, s * -0.25]);
  },
  (b, c, x, z, w, d, h) => {                                // 농경: 흙벽 초가
    b.add(box(1, 1, 1), c.wall, [x, h * 0.42, z], [0, 0, 0], [w * 0.92, h * 0.84, d]); b.add(sph(0.5, 14, 9), c.roof, [x, h * 0.86, z], [0, 0, 0], [w * 1.26, 1.9, d * 1.5]); b.add(cyl(0.11, 0.11, 1, 6), '#a87c26', [x, h * 0.86 + 0.93, z], [0, 0, PI / 2], [1, w * 0.62, 1]);
    for (let i = 0; i < 3; i++) b.add(torus(0.5, 0.018, 18, PI), '#a87c26', [x + (i - 1) * w * 0.3, h * 0.86, z], [0, PI / 2, 0], [d * 1.4, 1.75 - Math.abs(i - 1) * 0.34, 1]); b.add(box(0.8, h * 0.62, 0.1), c.trim, [x, h * 0.31, z + d / 2 + 0.02]);
  },
  (b, c, x, z, w, d, h) => {                                // 청동기: 기둥과 박공
    b.add(box(1, 1, 1), c.wall, [x, h / 2, z - 0.15], [0, 0, 0], [w * 0.9, h, d * 0.8]); b.add(box(1, 0.2, 1), c.trim, [x, 0.1, z], [0, 0, 0], [w * 1.1, 1, d * 1.2]); const n = Math.max(3, Math.round(w)); for (let i = 0; i < n; i++) b.add(cyl(0.15, 0.18, 1, 9), '#fbf3e2', [x + (i / (n - 1) - 0.5) * w, h / 2 + 0.1, z + d * 0.52], [0, 0, 0], [1, h - 0.1, 1]);
    b.add(box(1, 0.2, 1), c.trim, [x, h + 0.12, z], [0, 0, 0], [w * 1.14, 1, d * 1.26]); b.add(gable(), c.roof, [x, h + 0.62, z], [0, 0, 0], [w * 1.18, 0.85, d * 1.26]); b.add(cyl(0.2, 0.2, 0.08, 12), '#f2c94c', [x, h + 0.55, z + d * 0.64], [PI / 2, 0, 0]);
  },
  (b, c, x, z, w, d, h) => {                                // 중세: 나무 뼈대와 가파른 지붕
    b.add(box(1, 1, 1), '#e9dfc8', [x, h / 2, z], [0, 0, 0], [w, h, d]); b.add(box(1, 0.5, 1), c.wall, [x, 0.25, z], [0, 0, 0], [w * 1.03, 1, d * 1.03]); for (let i = 0; i < 4; i++) b.add(box(0.13, h, 0.08), c.trunk, [x + (i / 3 - 0.5) * (w - 0.12), h / 2, z + d / 2 + 0.03]); for (const s of [-1, 1]) b.add(box(0.1, h * 0.62, 0.07), c.trunk, [x + s * w * 0.33, h * 0.64, z + d / 2 + 0.04], [0, 0, s * 0.6]);
    b.add(box(1, 0.12, 0.08), c.trunk, [x, h - 0.05, z + d / 2 + 0.04], [0, 0, 0], [w, 1, 1]); b.add(gable(), c.roof, [x, h + 0.78, z], [0, PI / 2, 0], [d * 1.35, 1.6, w * 1.12]); b.add(box(0.4, 1.3, 0.4), c.wall, [x + w * 0.32, h + 1.1, z - 0.2]); b.add(box(0.72, 1.15, 0.12), c.trunk, [x, 0.57, z + d / 2 + 0.05]).add(cyl(0.36, 0.36, 0.12, 12), c.trunk, [x, 1.15, z + d / 2 + 0.05], [PI / 2, 0, 0]);
  },
  (b, c, x, z, w, d, h) => {                                // 산업: 벽돌 공장, 톱니 지붕과 굴뚝
    b.add(box(1, 1, 1), c.wall, [x, h / 2, z], [0, 0, 0], [w, h, d]); const n = Math.max(2, Math.round(w / 1.3)); for (let i = 0; i < n; i++) { const X = x + ((i + 0.5) / n - 0.5) * w; b.add(gable(), c.roof, [X, h + 0.36, z], [0, 0, 0], [w / n, 0.75, d * 1.05]); b.glow(box(w / n * 0.5, 0.55, 0.06), '#ffd98a', [X, h * 0.58, z + d / 2 + 0.02]); b.add(box(w / n * 0.56, 0.08, 0.1), c.trim, [X, h * 0.58 - 0.32, z + d / 2 + 0.03]); }
    b.add(cyl(0.2, 0.3, 2, 9), '#8f4a35', [x - w * 0.36, h + 1, z - d * 0.2]).add(cyl(0.25, 0.25, 0.18, 9), c.roof, [x - w * 0.36, h + 1.95, z - d * 0.2]); for (const [i, r] of [[0, 0.24], [1, 0.32], [2, 0.4]]) b.add(sph(r, 7, 5), '#eceae6', [x - w * 0.36 + i * 0.26, h + 2.3 + i * 0.38, z - d * 0.2]);
  },
  (b, c, x, z, w, d, h) => {                                // 현대: 유리 건물
    const H = h * 1.35; b.add(box(1, 1, 1), c.wall, [x, H / 2, z], [0, 0, 0], [w, H, d]); for (let r = 0; r < 2; r++) { b.add(box(1, 0.55, 0.06), '#7cc8f5', [x, H * (0.42 + r * 0.32), z + d / 2 + 0.02], [0, 0, 0], [w * 0.9, 1, 1]); const n = Math.round(w); for (let i = 1; i < n; i++) b.add(box(0.06, 0.55, 0.09), c.wall, [x + (i / n - 0.5) * w * 0.9, H * (0.42 + r * 0.32), z + d / 2 + 0.03]); }
    b.add(box(1, 0.16, 1), c.roof, [x, H + 0.06, z], [0, 0, 0], [w * 1.06, 1, d * 1.08]); b.add(box(0.7, 0.4, 0.6), '#aab4c0', [x + w * 0.24, H + 0.34, z]); b.add(cyl(0.03, 0.03, 1, 5), '#8f959b', [x - w * 0.28, H + 0.6, z]).glow(sph(0.08, 7, 5), '#ff5c5c', [x - w * 0.28, H + 1.12, z]); b.add(box(1, 0.7, 0.07), '#4a9fd8', [x, 0.36, z + d / 2 + 0.03]);
  },
  (b, c, x, z, w, d, h) => {                                // 우주: 돔 기지
    b.add(cyl(0.5, 0.54, 1, 20), c.wall, [x, h * 0.3, z], [0, 0, 0], [w, h * 0.6, d * 1.15]); b.add(dome(0.5, 20, 9), c.wall, [x, h * 0.6, z], [0, 0, 0], [w, h * 1.5, d * 1.15]); b.glow(torus(0.5, 0.02, 30), c.trim, [x, h * 0.6, z], [PI / 2, 0, 0], [w, d * 1.15, 1.6]); b.add(cyl(0.5, 0.5, 1, 12), c.roof, [x, h * 0.35, z + d * 0.5], [PI / 2, 0, 0], [1.1, 0.5, 1.1]); b.glow(cyl(0.38, 0.38, 0.06, 12), '#9fe9ff', [x, h * 0.35, z + d * 0.5 + 0.27], [PI / 2, 0, 0]);
    b.add(cyl(0.03, 0.03, 0.8, 5), c.roof, [x + w * 0.2, h * 1.42, z]).add(cone(0.34, 0.2, 12), c.trim, [x + w * 0.2, h * 1.42 + 0.4, z], [2.6, 0, 0.3]);
  },
];
/* 은하 단계: 세 가지 떠 있는 모양을 돌려 쓰고 색은 palette가 정한다 */
const GALAXY_HALLS = [
  (b, c, x, z, w, d, h) => { b.add(cyl(0.5, 0.3, 0.4, 8), c.trim, [x, 0.2, z], [0, 0, 0], [w, 1, d]); b.add(pyr(), c.wall, [x, h * 0.95, z], [0, 0, 0], [w, h * 1.3, d * 1.2]); b.add(pyr(), c.roof, [x, h * 1.42, z], [0, 0, 0], [w * 0.36, h * 0.48, d * 0.43]); b.glow(torus(0.5, 0.025, 28), c.trim, [x, h, z], [PI / 2 + 0.2, 0, 0], [w * 1.15, d * 1.5, 1.5]); b.glow(ico(0.24), '#fff', [x, h * 0.75, z + d * 0.42]); },
  (b, c, x, z, w, d, h) => { for (let i = 0; i < 3; i++) { const k = 1 - i * 0.26; b.add(cyl(0.5, 0.44, 1, 6), i % 2 ? c.roof : c.wall, [x, h * (0.28 + i * 0.52), z], [0, i * 0.5, 0], [w * k, h * 0.42, d * 1.15 * k]); b.glow(cyl(0.47, 0.47, 0.07, 6), c.trim, [x, h * (0.53 + i * 0.52), z], [0, i * 0.5, 0], [w * k, 1, d * 1.15 * k]); } b.glow(ico(0.3), c.trim, [x, h * 1.85, z], [0, 0, 0], [0.8, 1.6, 0.8]); },
  (b, c, x, z, w, d, h) => { b.add(cyl(0.45, 0.5, 0.3, 14), c.trim, [x, 0.15, z], [0, 0, 0], [w, 1, d]); b.add(sph(0.5, 16, 11), c.wall, [x, h * 0.95, z], [0, 0, 0], [w * 0.72, h * 1.25, d]); b.add(sph(0.5, 16, 11), c.roof, [x, h * 1.02, z], [0, 0, 0], [w * 1.12, h * 0.32, d * 1.45]); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.glow(sph(0.09, 7, 5), c.trim, [x + Math.cos(a) * w * 0.5, h * 0.98, z + Math.sin(a) * d * 0.66]); } },
];
export const hall = (b, c, era, ...a) => (era < HALLS.length ? HALLS[era] : GALAXY_HALLS[(galaxyNo(era) - 1) % 3])(b, c, ...a);
export const flat = (c, era) => era >= 5 ? c.wall : c.trim;            // 밝은 시대에는 바닥이 튀지 않게 한다
export const pad = (b, c, color) => b.add(box(9.2, 0.08, 7.6), color, [0, 0.03, -0.3]);
/* 자리마다 앞에 놓는 물건 */
export const each = (n, f) => { for (let i = 0; i < n; i++) f(SEAT_X[i], i); };

/* 성장 단계 st: 0 오두막, 1 큰 건물, 2 부속 건물과 장식, 3 대형 시설. 본채는 단계마다 커진다 */
export const GROW = [0.78, 1, 1.12, 1.28];
export const main = (b, c, era, st, x, z, w, d, h) => hall(b, c, era, x, z, w * GROW[st], d * Math.min(1.12, GROW[st]), h * [0.8, 1, 1.18, 1.5][st]);
const FLOWERS = ['#ff6b8b', '#ffd84d', '#ffffff'];
/* 시대별 울타리(옆면)와 앞 모서리 장식 */
const SIDES = [
  (b, c, s) => { for (let i = 0; i < 6; i++) b.add(ico(0.26), i % 2 ? '#9a917f' : '#b3a994', [s * 4.55, 0.16, -3.8 + i * 1.05], [i, i, 0]); b.add(cone(0.13, 0.9, 5), '#fff6e2', [s * 4.2, 0.45, 3], [0, 0, s * 0.35]); },
  (b, c, s) => { for (let i = 0; i < 5; i++) b.add(cyl(0.06, 0.06, 0.75, 5), '#a9874a', [s * 4.55, 0.37, -3.8 + i * 1.3]); b.add(box(0.07, 0.07, 5.3), '#c8a65e', [s * 4.55, 0.5, -1.2]).add(sph(0.26, 9, 7), '#8a5a3a', [s * 4.2, 0.26, 3]).add(cyl(0.15, 0.15, 0.1, 8), '#6b4128', [s * 4.2, 0.5, 3]); },
  (b, c, s) => { b.add(box(0.22, 0.36, 5.4), '#c98f5c', [s * 4.55, 0.2, -1.2]).add(box(0.3, 0.08, 5.5), c.trim, [s * 4.55, 0.42, -1.2]).add(sph(0.24, 9, 7), c.trim, [s * 4.2, 0.36, 3], [0, 0, 0], [1, 1.35, 1]).add(cyl(0.16, 0.08, 0.22, 8), c.trim, [s * 4.2, 0.74, 3]); },
  (b, c, s) => { for (let i = 0; i < 5; i++) b.add(box(0.1, 0.62, 0.14), c.trunk, [s * 4.55, 0.31, -3.8 + i * 1.3]); for (const y of [0.25, 0.48]) b.add(box(0.06, 0.08, 5.3), c.trunk, [s * 4.55, y, -1.2]); flowerBox(b, c, s); },
  (b, c, s) => { for (let i = 0; i < 9; i++) b.add(cone(0.06, 0.75, 4), '#34373d', [s * 4.55, 0.37, -3.8 + i * 0.65]); b.add(box(0.05, 0.05, 5.4), '#34373d', [s * 4.55, 0.42, -1.2]).add(cyl(0.24, 0.24, 0.55, 10), '#8f6a45', [s * 4.2, 0.28, 3]).add(torus(0.24, 0.03, 12), '#34373d', [s * 4.2, 0.38, 3], [PI / 2, 0, 0]); },
  (b, c, s) => { b.add(box(0.36, 0.42, 5.4), '#4fae5c', [s * 4.5, 0.22, -1.2]).add(box(0.4, 0.1, 5.5), '#d5dbe0', [s * 4.5, 0.05, -1.2]); flowerBox(b, c, s); },
  (b, c, s) => { b.add(box(0.14, 0.2, 5.4), '#8a93b5', [s * 4.55, 0.12, -1.2]).glow(box(0.08, 0.06, 5.4), c.trim, [s * 4.55, 0.26, -1.2]).add(cyl(0.2, 0.26, 0.4, 8), '#cfd6ea', [s * 4.2, 0.2, 3]).glow(sph(0.15, 8, 6), c.trim, [s * 4.2, 0.46, 3]); },
  (b, c, s) => { for (let i = 0; i < 5; i++) b.glow(ico(0.13), i % 2 ? c.trim : c.leaf, [s * 4.55, 0.4 + (i % 2) * 0.16, -3.8 + i * 1.3], [0, i, 0], [1, 1.7, 1]); b.add(ico(0.3), c.roof, [s * 4.2, 0.5, 3], [0.4, 0.3, 0]); },
];
function flowerBox(b, c, s) { b.add(box(0.9, 0.36, 0.5), c.trunk, [s * 4.05, 0.2, 3.05]); for (let i = 0; i < 3; i++) b.add(ico(0.2), FLOWERS[i], [s * 4.05 + (i - 1) * 0.27, 0.48, 3.05]); }
/* 시대별 등: 횃불, 초롱, 화로, 등잔, 가스등, 가로등, 유도등, 떠 있는 빛 */
export function lamp(b, c, x, z, era) {
  const e = Math.min(era, 7), post = (r, h, m) => b.add(cyl(r, r * 1.35, h, 6), m, [x, h / 2, z]);
  if (e === 0) { post(0.08, 1.7, '#7a5535'); b.glow(cone(0.2, 0.55, 6), '#ff9a3a', [x, 1.95, z]).glow(cone(0.1, 0.3, 5), '#ffe27a', [x, 1.95, z + 0.12]); }
  else if (e === 1) { post(0.06, 2, '#8a5d38'); b.glow(sph(0.25, 9, 7), '#ff8a5c', [x, 1.95, z], [0, 0, 0], [1, 1.2, 1]).add(cyl(0.14, 0.14, 0.08, 8), '#5a3a26', [x, 2.27, z]); }
  else if (e === 2) { post(0.13, 1.5, '#fbf3e2'); b.add(cyl(0.34, 0.16, 0.26, 10), c.trim, [x, 1.6, z]).glow(cone(0.22, 0.5, 6), '#ffb03a', [x, 1.95, z]); }
  else if (e === 3) { post(0.08, 1.9, c.trunk); b.glow(box(0.26, 0.36, 0.26), '#ffdf8a', [x, 2.05, z]).add(cone(0.28, 0.26, 4), '#34373d', [x, 2.36, z], [0, PI / 4, 0]); }
  else if (e === 4) { post(0.07, 2.1, '#2f3238'); b.glow(cyl(0.2, 0.13, 0.38, 6), '#ffe9a8', [x, 2.25, z]).add(cone(0.26, 0.22, 6), '#2f3238', [x, 2.54, z]); }
  else if (e === 5) { post(0.05, 2.3, '#8f979f'); b.add(box(0.6, 0.06, 0.12), '#8f979f', [x - Math.sign(x) * 0.25, 2.3, z]).glow(box(0.36, 0.05, 0.14), '#fffbe0', [x - Math.sign(x) * 0.36, 2.25, z]); }
  else if (e === 6) { post(0.09, 1.5, '#cfd6ea'); b.glow(torus(0.24, 0.05, 16), c.trim, [x, 1.8, z]).glow(sph(0.1, 7, 5), '#ffffff', [x, 1.8, z]); }
  else b.glow(ico(0.24), '#ffffff', [x, 1.9, z], [0, 0.4, 0], [0.8, 1.6, 0.8]).glow(torus(0.36, 0.03, 18), c.trim, [x, 1.9, z], [PI / 2, 0, 0]);
}
/* 2단계부터 울타리, 3단계에는 등. 모두 시대에 맞는 모양이다 */
export function dress(b, c, st, era) {
  if (st < 2) return; for (const s of [-1, 1]) SIDES[Math.min(era, 7)](b, c, s);
  if (st > 2) for (const s of [-1, 1]) for (const z of [-3.9, 1.8]) lamp(b, c, s * 4.55, z, era);
}
export const star = (b, x, y, z, k = 1) => b.glow(ico(0.26 * k), '#ffd84d', [x, y, z], [0, 0.4, 0], [1, 1.35, 1]);
