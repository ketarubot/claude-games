/* 도시의 건물. st는 성장 단계(0~3). 원점은 터의 가운데, 건물은 뒤쪽(-z), 일꾼 자리는 앞쪽(z=SEAT_Z) */
import { galaxyNo } from './data.js';
import { box, sph, dome, cyl, cone, ico, torus, capsule, pyr, gable, slab } from './gfx.js';
export const SEAT_Z = 1.5, SEAT_X = [-2.75, 0, 2.75];
const PI = Math.PI;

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
const flat = (c, era) => era >= 5 ? c.wall : c.trim;            // 밝은 시대에는 바닥이 튀지 않게 한다
const pad = (b, c, color) => b.add(box(9.2, 0.08, 7.6), color, [0, 0.03, -0.3]);
/* 도시 회관. L은 지금까지 확장한 횟수. 확장할 때마다 본채가 커지고 깃발이 하나씩, 정해진 단계마다 분수, 등, 별채, 탑이 는다 */
export function cityHall(b, c, era, L, tall) {
  const k = Math.min(1, L / 7), W = tall ? 9.4 : 19.8, D = tall ? 19.4 : 9, z = tall ? -5.4 : -1.6, w = 4.2 + k * 3, h = 2.1 + k * 1.3, d = 2.6 + k * 0.9;
  b.add(box(1, 0.08, 1), c.path, [0, 0.03, -0.3], [0, 0, 0], [W, 1, D - 1]); b.add(box(1, 0.08, 1), flat(c, era), [0, 0.05, -0.3], [0, 0, 0], [W - 1.2, 1, D - 2.2]);
  b.add(box(1, 0.4, 1), c.trim, [0, 0.2, z], [0, 0, 0], [w + 1.6, 1, d + 1.6]); b.add(box(1, 0.2, 1), c.trim, [0, 0.1, z + d / 2 + 1], [0, 0, 0], [w * 0.6, 1, 1]);
  hall(b, c, era, 0, z, w, d, h);
  const top = h + 1.2; b.add(cyl(0.06, 0.06, 2.4, 6), c.trunk, [0, top + 1.1, z - 0.3]); b.add(box(1.3, 0.75, 0.06), '#d8432f', [0.68, top + 1.9, z - 0.3]); b.add(sph(0.12, 8, 6), '#f2c94c', [0, top + 2.35, z - 0.3]);
  if (L >= 4) for (const s of [-1, 1]) hall(b, c, era, s * (tall ? 3.1 : 6.4), z + (tall ? 3.6 : 0), tall ? 2 : 3, 1.8, 1.5);
  if (L >= 6) for (const s of [-1, 1]) { const x = s * (tall ? 3.8 : 4.4), Z = z - (tall ? 1.6 : 0.9); b.add(cyl(0.5, 0.62, h + 1.6, 10), c.wall, [x, (h + 1.6) / 2, Z]); b.add(cone(0.78, 1.3, 10), c.roof, [x, h + 2.2, Z]); b.glow(box(0.3, 0.5, 0.06), '#ffe27a', [x, h + 0.7, Z + 0.55]); }
  /* 앞마당: 분수와 등 */
  const f = tall ? [[0, 4.6]] : [[-6.6, 1.9], [6.6, 1.9]];
  for (const [x, Z] of f) {
    const r = tall ? 2.1 : 1.35; b.add(cyl(1, 1.06, 0.4, 24), c.wall, [x, 0.22, Z], [0, 0, 0], [r, 1, r]);
    if (L >= 2) { b.add(cyl(1, 1, 0.06, 24), '#5fb7e0', [x, 0.42, Z], [0, 0, 0], [r * 0.85, 1, r * 0.85]); b.add(cyl(0.22, 0.32, 1.1, 10), c.trim, [x, 0.8, Z]).add(cyl(0.7, 0.3, 0.22, 14), c.trim, [x, 1.4, Z]).add(sph(0.3, 10, 7), '#bfe8fa', [x, 1.65, Z], [0, 0, 0], [1, 1.5, 1]); }
    else b.add(cyl(1, 1, 0.1, 18), '#7a5a3a', [x, 0.4, Z], [0, 0, 0], [r * 0.85, 1, r * 0.85]).add(ico(0.7), c.leaf, [x, 0.95, Z]);
  }
  if (L >= 3) for (const s of [-1, 1]) for (const e of [0, 1]) { const x = tall ? s * 3.6 : s * (2.6 + e * 6.6), Z = tall ? 2.2 + e * 4.8 : 2.9; b.add(cyl(0.06, 0.09, 1.7, 6), c.trunk, [x, 0.85, Z]); b.glow(sph(0.2, 8, 6), '#fff0a8', [x, 1.8, Z]); }
  const n = Math.min(12, L); for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, j = i >> 1, x = tall ? s * 4.3 : s * (1 + j * 1.55), Z = tall ? 8 - j * 1.7 : 3.55; b.add(cyl(0.035, 0.035, 1.3, 5), c.trunk, [x, 0.65, Z]); b.add(box(0.5, 0.34, 0.04), ['#d8432f', '#f2a516', '#2f8f5b', '#4a7fd8'][j % 4], [x + 0.27, 1.1, Z]); }
  if (L > 7) { b.glow(torus(1, 0.03, 40), c.trim, [0, h + 2.6, z], [PI / 2 - 0.25, 0, 0], 2.6 + Math.min(8, L - 7) * 0.18); for (let i = 0; i < Math.min(8, L - 7); i++) { const a = i / Math.min(8, L - 7) * PI * 2; b.glow(sph(0.16, 8, 6), '#fff', [Math.cos(a) * 2.9, h + 2.6 + Math.sin(a) * 0.7, z + Math.sin(a) * 2.7]); } }
}
/* 아직 짓지 않은 터: 줄을 친 땅과 자재 */
export function emptyLot(b, c) {
  b.add(box(8.8, 0.06, 7.2), c.path, [0, 0.02, -0.3]).add(box(7.6, 0.06, 6), c.ground, [0, 0.04, -0.3]);
  for (const s of [-1, 1]) { for (const e of [-1, 1]) b.add(cyl(0.1, 0.12, 1, 6), c.trunk, [s * 4.1, 0.5, -0.3 + e * 3.3]).add(sph(0.16, 8, 6), '#d8432f', [s * 4.1, 1.08, -0.3 + e * 3.3]); b.add(box(8.2, 0.06, 0.06), '#fff6e0', [0, 0.8, -0.3 + s * 3.3]).add(box(0.06, 0.06, 6.6), '#fff6e0', [s * 4.1, 0.8, -0.3]); }
  for (let i = 0; i < 6; i++) b.add(box(2.4, 0.22, 0.34), i % 2 ? '#c98d55' : '#a9764a', [-2.1, 0.18 + (i >> 1) * 0.24, -2.2 + (i % 2) * 0.42]);
  for (let i = 0; i < 5; i++) b.add(ico(0.36), '#a59c8a', [2.2 + (i % 3) * 0.55, 0.26 + (i > 2 ? 0.4 : 0), -2.1 + (i % 2) * 0.4], [i, i, 0]);
  b.add(box(0.95, 0.05, 0.28), '#2f8f5b', [0, 0.12, 0.6], [0, 0, 0], [2, 1, 1.6]).add(box(0.28, 0.05, 0.95), '#2f8f5b', [0, 0.12, 0.6], [0, 0, 0], [1.6, 1, 2]);
}
/* 다음 확장 자리: 떨어져 있는 작은 땅과 표지판 */
export function nextSign(b, c) {
  b.add(slab(3, 2.7, 0.7), c.ground).add(slab(2.8, 2.5, 1.8), c.edge, [0, -0.7, 0]);
  b.add(cyl(0.12, 0.14, 1.9, 6), c.trunk, [0, 0.95, 0]).add(box(2.3, 1.2, 0.16), '#fff6e0', [0, 1.9, 0.08]).add(box(0.8, 0.2, 0.08), '#2f8f5b', [0, 1.9, 0.2]).add(box(0.2, 0.8, 0.08), '#2f8f5b', [0, 1.9, 0.2]);
  for (const x of [-1.6, 1.6]) { b.add(cone(0.3, 0.8, 8), '#f07a28', [x, 0.42, 0.9]).add(cyl(0.22, 0.25, 0.14, 8), '#fff', [x, 0.42, 0.9]); }
}
/* 자리마다 앞에 놓는 물건 */
const each = (n, f) => { for (let i = 0; i < n; i++) f(SEAT_X[i], i); };

/* 성장 단계 st: 0 오두막, 1 큰 건물, 2 부속 건물과 장식, 3 대형 시설. 본채는 단계마다 커진다 */
const GROW = [0.78, 1, 1.12, 1.28];
const main = (b, c, era, st, x, z, w, d, h) => hall(b, c, era, x, z, w * GROW[st], d * Math.min(1.12, GROW[st]), h * [0.8, 1, 1.18, 1.5][st]);
/* 2단계부터 화단과 울타리, 3단계에는 등과 금빛 장식 */
function dress(b, c, st) {
  if (st < 2) return;
  for (const s of [-1, 1]) { b.add(box(0.16, 0.34, 5.6), c.trim, [s * 4.55, 0.2, -1.2]); b.add(box(0.9, 0.36, 0.5), c.trunk, [s * 4.05, 0.2, 3.05]); for (let i = 0; i < 3; i++) b.add(ico(0.2), ['#ff6b8b', '#ffd84d', '#ffffff'][i], [s * 4.05 + (i - 1) * 0.27, 0.48, 3.05]); }
  if (st < 3) return;
  for (const s of [-1, 1]) for (const z of [-3.9, 1.8]) { b.add(cyl(0.08, 0.11, 2, 6), '#c9952b', [s * 4.55, 1, z]).add(cyl(0.2, 0.12, 0.14, 8), '#f2c94c', [s * 4.55, 2, z]); b.glow(sph(0.22, 8, 6), '#fff0a8', [s * 4.55, 2.24, z]); }
}
const star = (b, x, y, z, k = 1) => b.glow(ico(0.26 * k), '#ffd84d', [x, y, z], [0, 0.4, 0], [1, 1.35, 1]);

export const BUILD = {
  farm(b, c, era, n, st) {
    pad(b, c, '#8a5f3b'); const rows = st ? [0, 1, 3] : [1, 3], k = [0.8, 1, 1.2, 1.35][st];
    for (let r = 0; r < 4; r++) b.add(box(8.6, 0.14, 0.5), '#74492b', [0, 0.1, -0.6 + r * 1.05]);
    for (const r of rows) for (let i = 0; i < 9; i++) { if (!st && i % 2) continue; const x = -4 + i, z = -0.6 + r * 1.05; b.add(cone(0.2, 0.75, 5), st > 2 ? (r % 2 ? '#ffd23f' : '#9fe04a') : r % 2 ? '#e3b83f' : '#7cbf3f', [x, 0.1 + 0.38 * k, z], [0, i, 0.1], k); if (st > 1 && r === 3) b.add(sph(0.12, 6, 5), i % 2 ? '#ff7a3a' : '#e23b30', [x + 0.25, 0.3, z + 0.1]); }
    main(b, c, era, st, st ? -2.4 : -2.8, -2.9, 2.6, 1.9, 1.6);
    const silo = (x, h, r) => { b.add(cyl(r, r, h, 10), c.trim, [x, h / 2, -3]); b.add(cone(r * 1.27, 0.9, 10), c.roof, [x, h + 0.42, -3]); if (st > 1) b.add(torus(r, 0.05, 14), c.roof, [x, h * 0.6, -3], [PI / 2, 0, 0]); };
    if (st) silo(1.1, [0, 1.7, 2.3, 3.1][st], 0.72); if (st > 1) silo(2.7, st > 2 ? 2.5 : 1.8, 0.62);
    if (st > 1) { const h = st > 2 ? 3.6 : 2.6, x = 4, z = -2.9; b.add(cyl(0.22, 0.42, h, 8), c.wall, [x, h / 2, z]).add(cone(0.4, 0.5, 8), c.roof, [x, h + 0.2, z]); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4; b.add(box(0.28, st > 2 ? 1.7 : 1.25, 0.05), '#fff6e0', [x + Math.sin(a) * 0.75, h - 0.1 + Math.cos(a) * 0.75, z + 0.42], [0, 0, -a]); } b.add(sph(0.13, 7, 5), '#d8432f', [x, h - 0.1, z + 0.48]); }
    else b.add(cyl(0.06, 0.06, 1.8, 5), '#6d4a30', [3.7, 0.9, -2.6]).add(box(1.3, 0.09, 0.09), '#6d4a30', [3.7, 1.25, -2.6]).add(sph(0.26, 8, 6), '#e9cf96', [3.7, 1.9, -2.6]).add(cone(0.42, 0.35, 8), '#c79a3c', [3.7, 2.18, -2.6]);
    if (st > 2) star(b, 1.1, 4.3, -3); dress(b, c, st);
  },
  workshop(b, c, era, n, st) {
    pad(b, c, c.path); main(b, c, era, st, st ? 0.5 : 0.2, -2.5, st > 1 ? 4 : 4.4, 2.3, 2);
    const kiln = (x, h) => { b.add(cyl(0.45, 0.62, h, 8), '#7f7a76', [x, h / 2, -2.6]); b.glow(cyl(0.34, 0.34, 0.1, 8), '#ff8b2b', [x, h + 0.02, -2.6]); b.add(box(1.1, 0.9, 0.3), '#5b5552', [x, 0.45, -1.9]); b.glow(box(0.7, 0.5, 0.1), '#ffb03a', [x, 0.45, -1.74]); if (st > 1) b.add(torus(0.55, 0.07, 12), '#c9803f', [x, h * 0.6, -2.6], [PI / 2, 0, 0]); };
    kiln(-3.2, [1.5, 2.9, 3.4, 4.2][st]); if (st > 2) kiln(-4.1 + 8.1, 3.4);
    each(n, x => { b.add(cyl(0.32, 0.36, 0.5, 8), '#7a5535', [x, 0.25, SEAT_Z + 1]); b.add(box(0.75, 0.2, 0.42), '#4e545c', [x, 0.6, SEAT_Z + 1]); b.add(cone(0.16, 0.4, 5), '#4e545c', [x + 0.5, 0.62, SEAT_Z + 1], [0, 0, -PI / 2]); });
    if (st && st < 3) for (let i = 0; i < 5; i++) b.add(cyl(0.2, 0.2, 1.5, 7), i % 2 ? '#a9764a' : '#8d5f39', [3.9, 0.22 + (i > 2 ? 0.36 : 0), -0.6 + (i > 2 ? 0.2 : 0) + (i % 3) * 0.4], [0, 0, PI / 2]);
    if (st > 1) { /* 기중기 */ const x = st > 2 ? 2.7 : 3.6, h = st > 2 ? 4.8 : 3.6; b.add(box(0.26, h, 0.26), '#f2a516', [x, h / 2, -3.7]); b.add(box(3.4, 0.22, 0.22), '#f2a516', [x - 0.9, h, -3.7]).add(cyl(0.02, 0.02, 1, 4), '#4e545c', [x - 2.3, h - 0.55, -3.7]).add(box(0.7, 0.45, 0.45), '#a9764a', [x - 2.3, h - 1.2, -3.7]); }
    if (st > 2) { b.add(torus(0.7, 0.17, 14), '#f2c94c', [0.5, 3.4, -1.05]); for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.add(box(0.24, 0.3, 0.26), '#f2c94c', [0.5 + Math.sin(a) * 0.92, 3.4 + Math.cos(a) * 0.92, -1.05], [0, 0, -a]); } }
    dress(b, c, st);
  },
  fishing(b, c, era, n, st) {
    pad(b, c, '#d9c48f'); const w = [3.6, 4.45, 4.5, 4.5][st];
    b.add(cyl(1, 1, 0.1, 28), '#3f97c9', [0, 0.1, 3.05], [0, 0, 0], [w, 1, st ? 1.15 : 0.95]); b.add(cyl(1, 1, 0.1, 28), '#7cc8ea', [0.4, 0.115, 3], [0, 0, 0], [w - 1.05, 1, 0.7]);
    each(3, (x, i) => { b.add(ico(0.32), '#8d8c86', [x + 1.3, 0.2, 2.15 + (i % 2) * 0.1], [i, i, 0]); });
    main(b, c, era, st, -2.3, -2.6, 3, 2, 1.7);
    if (st) { /* 말리는 생선 */
      for (const x of [0.6, 3.8]) b.add(cyl(0.07, 0.07, 1.9, 5), '#7a5535', [x, 0.95, -1.6]); b.add(cyl(0.04, 0.04, 3.2, 5), '#7a5535', [2.2, 1.8, -1.6], [0, 0, PI / 2]);
      const m = st > 1 ? 6 : 4; for (let i = 0; i < m; i++) { const x = 1.1 + i * 2.2 / (m - 1), q = ['#7fa8bd', '#e59a7a', '#f2c94c'][i % (st > 2 ? 3 : 2)]; b.add(sph(0.2, 8, 6), q, [x, 1.35, -1.6], [0, 0, 0], [0.55, 1.5, 0.4]); b.add(cone(0.15, 0.24, 4), q, [x, 1.0, -1.6]); }
    } else b.add(cyl(0.45, 0.38, 0.6, 10), '#a9764a', [1.4, 0.3, -1.8]).add(sph(0.2, 7, 5), '#7fa8bd', [1.4, 0.68, -1.8], [0, 0, 0.6], [0.6, 1.4, 0.5]);
    if (st > 1) { /* 배 */ b.add(sph(0.5, 12, 6), '#b0483a', [2.4, 0.5, -3.3], [0, 0, 0], [3, 0.9, 1.3]).add(box(2.3, 0.1, 0.8), '#e9cf96', [2.4, 0.72, -3.3]).add(cyl(0.05, 0.05, 2.4, 6), c.trunk, [2.4, 1.9, -3.3]).add(cone(0.75, 1.7, 3), '#fff6e0', [2.75, 2.1, -3.3], [0, 0, 0], [1, 1, 0.12]); }
    if (st > 2) { /* 등대 */ b.add(cyl(0.42, 0.62, 3.8, 12), '#fff6f0', [4, 1.9, -3.5]); for (const y of [0.9, 2.1, 3.3]) b.add(cyl(0.56 - y * 0.045, 0.6 - y * 0.045, 0.5, 12), '#d8432f', [4, y, -3.5]); b.glow(cyl(0.34, 0.34, 0.5, 10), '#fff0a8', [4, 4.05, -3.5]); b.add(cone(0.55, 0.55, 12), '#d8432f', [4, 4.55, -3.5]); }
    each(n, x => { b.add(cyl(0.02, 0.035, 2, 5), '#8a5a33', [x, 1.55, SEAT_Z + 1.25], [0.95, 0, 0]); b.add(cyl(0.008, 0.008, 1.9, 4), '#ffffff', [x, 1.15, SEAT_Z + 2.05]); b.add(sph(0.09, 8, 6), '#e23b30', [x, 0.2, SEAT_Z + 2.05]); });
    if (st > 2) dress(b, c, 1);
  },
  plaza(b, c, era, n, st) {
    const R = [0.86, 1, 1, 1][st]; b.add(cyl(1, 1, 0.12, 36), c.path, [0, 0.03, -0.2], [0, 0, 0], [4.6 * R, 1, 4 * R]); b.add(cyl(1, 1, 0.12, 36), flat(c, era), [0, 0.06, -0.2], [0, 0, 0], [3.7 * R, 1, 3.1 * R]);
    if (st) { /* 가운데 이정우 동상. 안경도 쓰고 있다. 마지막 단계는 금동상 */
      const y = [0, 0, 0.6, 1.1][st], z = -2.2, m = st > 2 ? '#f2c94c' : '#b9a88a', hair = st > 2 ? '#c9952b' : '#94835f';
      b.add(cyl(0.95, 1.15, 0.8 + y, 8), c.wall, [0, 0.45 + y / 2, z]); if (st > 1) b.add(cyl(1.5, 1.7, 0.3, 8), c.trim, [0, 0.2, z]).add(cyl(1.02, 1.02, 0.14, 8), c.trim, [0, 0.86 + y, z]);
      b.add(capsule(0.42, 0.6), m, [0, 1.6 + y, z]).add(sph(0.5, 12, 8), m, [0, 2.6 + y, z]).add(dome(0.53, 12, 5), hair, [0, 2.65 + y, z - 0.04]);
      b.add(capsule(0.12, 0.7), m, [0.6, 2.35 + y, z], [0, 0, -0.5]).add(capsule(0.12, 0.6), m, [-0.52, 1.6 + y, z], [0, 0, -0.25]); for (const s of [-1, 1]) b.add(torus(0.15, 0.04, 10), '#4d4436', [s * 0.18, 2.62 + y, z + 0.5]);
    } else b.add(cyl(0.08, 0.1, 1.8, 6), c.trunk, [0, 0.9, -2]).add(box(1.7, 0.9, 0.12), c.trim, [0, 1.6, -1.92]).add(cyl(0.6, 0.7, 0.3, 9), c.trunk, [0, 0.18, -2]);
    for (const s of [-1, 1]) {
      b.add(cyl(0.05, 0.05, 2.9, 6), c.trunk, [s * 3.3, 1.45, -1.6]); b.add(box(0.95, 0.6, 0.05), s < 0 ? c.roof : '#d8432f', [s * 3.3 + 0.5, 2.5, -1.6]); if (st) b.add(box(1.5, 0.35, 0.45), c.trunk, [s * 2.6, 0.32, -0.4]);
      if (st > 1) for (const x of [1.9, 2.9]) { const h = st > 2 ? 3 : 2.1; b.add(cyl(0.18, 0.22, h, 10), '#fbf3e2', [s * x, h / 2, -3.1]).add(box(0.6, 0.18, 0.6), c.trim, [s * x, h + 0.08, -3.1]); if (st > 2) b.glow(sph(0.2, 8, 6), '#fff0a8', [s * x, h + 0.36, -3.1]); }
    }
    if (st > 2) { for (const s of [-1, 1]) b.add(box(1.7, 0.24, 0.5), c.roof, [s * 2.4, 3.2, -3.1]); b.glow(torus(0.72, 0.05, 24), '#fff0a8', [0, 4.55, -2.3], [1.35, 0, 0]); }
    each(n, x => { b.add(cyl(0.55, 0.62, 0.22, 10), c.wall, [x, 0.14, SEAT_Z]); b.add(box(0.5, 0.75, 0.32), c.trunk, [x, 0.42, SEAT_Z + 0.95]); b.add(box(0.62, 0.08, 0.44), c.trim, [x, 0.83, SEAT_Z + 0.95], [0.25, 0, 0]); });
    if (st > 1) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add(ico(0.24), ['#ff6b8b', '#ffd84d', '#ffffff'][i], [s * (3.5 + i * 0.12), 0.24, 0.9 + i * 0.4]);
  },
  mine(b, c, era, n, st) {
    pad(b, c, '#a08e79'); const k = [0.72, 1, 1.05, 1.1][st];
    b.add(ico(2.3), '#857767', [0, 0.8 * k, st ? -3.75 : -3], [0.3, 0.6, 0], [1.75 * k, 1.15 * k, st ? 0.62 : 0.8]); if (st) b.add(ico(1.3), '#978877', [-3.4, 0.5, -2.7], [1, 0.4, 0]).add(ico(1.4), '#75695c', [3, 0.6, -2.6], [0.2, 2, 0]);
    b.add(box(1.7, 1.9, 0.5), '#1f1a1a', [0, 0.95, -1.35]); for (const s of [-1, 1]) b.add(box(0.26, 2.1, 0.34), c.trunk, [s * 0.95, 1.05, -1.2]); b.add(box(2.4, 0.3, 0.4), c.trunk, [0, 2.15, -1.2]); b.glow(sph(0.15, 8, 6), '#ffd76a', [0, 1.8, -0.95]);
    for (const s of [-1, 1]) b.add(box(0.07, 0.07, 2.4), '#5c6068', [s * 0.3, 0.12, 0]); for (let i = 0; i < 5; i++) b.add(box(0.95, 0.05, 0.14), c.trunk, [0, 0.08, -0.9 + i * 0.45]);
    for (let i = 0; i < [0, 1, 2, 3][st]; i++) { const x = [3.9, -3.9, 0][i], z = [0, 0, 0.1][i]; b.add(box(0.95, 0.5, 0.8), c.trim, [x, 0.45, z]); b.add(ico(0.35), ['#57d3e6', '#f2c94c', '#c77dff'][i], [x - 0.1, 0.8, z]); b.add(ico(0.25), '#f2c94c', [x + 0.2, 0.78, z + 0.15]); }
    if (st > 1) { /* 끌어올리는 탑 */ const x = -2.7, h = st > 2 ? 4.6 : 3.4, z = -2; for (const s of [-1, 1]) for (const e of [-1, 1]) b.add(cyl(0.07, 0.09, h, 5), c.trunk, [x + s * 0.45, h / 2, z + e * 0.4], [e * -0.06, 0, s * 0.07]); b.add(box(1.2, 0.16, 1.1), c.trunk, [x, h * 0.55, z]).add(box(0.9, 0.16, 0.9), c.trunk, [x, h - 0.1, z]).add(torus(0.5, 0.09, 16), '#c9803f', [x, h + 0.4, z]).add(box(0.9, 0.07, 0.07), '#c9803f', [x, h + 0.4, z]).add(box(0.07, 0.9, 0.07), '#c9803f', [x, h + 0.4, z]); }
    if (st > 2) for (const [x, h, q, r] of [[2.4, 2.6, '#57d3e6', -0.12], [3.3, 1.9, '#c77dff', -0.35], [1.6, 1.8, '#8ff0ff', 0.25]]) { b.add(cone(0.42, h, 6), q, [x, 1.7 + h / 2, -2.8], [0, 0, r]); b.glow(cone(0.16, h * 0.6, 5), '#ffffff', [x, 1.7 + h * 0.42, -2.42], [0, 0, r]); }
    each(n, (x, i) => { b.add(ico(0.5), '#8b8076', [x, 0.3, SEAT_Z + 1.15], [i, 1, 0]); b.add(cone(0.14, 0.5, 5), ['#57d3e6', '#f2c94c', '#c77dff'][i], [x + 0.22, 0.75, SEAT_Z + 1.1], [0, 0, -0.4]); });
    dress(b, c, st);
  },
  lab(b, c, era, n, st) {
    pad(b, c, flat(c, era)); main(b, c, era, st, st ? -1.2 : -0.4, -2.6, 4, 2.1, 2.2);
    if (st) { const h = [0, 1.6, 2, 2.4][st], r = [0, 0.75, 0.85, 1][st]; b.add(cyl(0.7, 0.8, h, 10), c.wall, [2.9, h / 2, -2.6]); b[st > 2 ? 'glow' : 'add'](sph(r, 12, 8), '#7be0b5', [2.9, h + 0.4, -2.6]); b.add(torus(r + 0.2, 0.05, 20), c.roof, [2.9, h + 0.4, -2.6], [1.2, 0.3, 0]); if (st > 1) b.add(torus(r + 0.32, 0.05, 20), c.trim, [2.9, h + 0.4, -2.6], [1.9, -0.4, 0]); if (st > 2) b.add(torus(r + 0.44, 0.05, 20), '#f2c94c', [2.9, h + 0.4, -2.6], [0.4, 0.7, 0]); }
    else b.add(cone(0.3, 0.6, 9), '#5fd0ff', [3, 0.5, -1.8]).add(cyl(0.09, 0.09, 0.3, 7), '#e8f4fa', [3, 0.85, -1.8]);
    if (st > 1) { /* 시험관 */ const m = st > 2 ? 4 : 2; for (let i = 0; i < m; i++) { const x = -4 + i * 0.62, h = 1.3 + (i % 2) * 0.4 + (st > 2 ? 0.6 : 0); b.add(cyl(0.24, 0.24, 0.24, 9), c.trunk, [x, 0.14, -0.95]); b.add(capsule(0.2, h), '#dff3fa', [x, 0.4 + h / 2, -0.95]); b.glow(cyl(0.21, 0.21, h * 0.55, 9), ['#ff6b8b', '#5fd0ff', '#b58cff', '#7be0b5'][i], [x, 0.35 + h * 0.28, -0.95]); } }
    if (st > 2) { b.add(cyl(0.1, 0.16, 4.2, 8), c.trunk, [-3.9, 2.1, -3.3]).add(dome(0.75, 14, 5), '#f4f1ea', [-3.9, 4.5, -3.1], [2.2, 0, 0]).add(cyl(0.03, 0.03, 0.7, 5), c.trunk, [-3.9, 4.6, -2.85], [1, 0, 0]); b.glow(sph(0.13, 7, 5), '#ff5c5c', [-3.9, 4.8, -2.55]); }
    each(n, (x, i) => {
      b.add(box(1.5, 0.12, 0.7), c.trunk, [x, 0.78, SEAT_Z + 1.05]); for (const s of [-1, 1]) b.add(box(0.1, 0.75, 0.55), c.trunk, [x + s * 0.65, 0.4, SEAT_Z + 1.05]);
      const k = ['#ff6b8b', '#5fd0ff', '#b58cff'][i]; b.add(cone(0.2, 0.36, 8), k, [x + 0.45, 1.02, SEAT_Z + 1.05]).add(cyl(0.06, 0.06, 0.18, 6), '#e8f4fa', [x + 0.45, 1.22, SEAT_Z + 1.05]);
      b.add(box(0.46, 0.05, 0.34), '#fffdf2', [x - 0.2, 0.86, SEAT_Z + 1], [0, 0.2, 0]).add(box(0.2, 0.12, 0.3), '#d8432f', [x - 0.6, 0.9, SEAT_Z + 1.05]);
    });
    dress(b, c, st);
  },
  stage(b, c, era, n, st) {
    b.add(box(8.8, 0.35, 4.2), c.trunk, [0, 0.13, 0.9]); b.add(box(8.8, 0.06, 4.2), '#c98d55', [0, 0.33, 0.9]); const H = [2.1, 3.4, 3.9, 4.6][st];
    if (st) b.add(box(8.4, H, 0.35), c.wall, [0, H / 2, -2.4]); else for (const s of [-1, 1]) b.add(cyl(0.1, 0.12, H + 0.3, 6), c.trunk, [s * 4, H / 2, -2.2]);
    for (let i = 0; i < 9; i++) b.add(cyl(0.5, 0.5, 1, 8), i % 2 ? '#b8263a' : '#d43a4c', [-3.9 + i * 0.975, H / 2, -2.15], [0, 0, 0], [1, H - 0.4, 0.4]);
    b.add(box(9.2, 0.6, 0.6), c.roof, [0, H + 0.1, -2.1], [0, 0, 0], [1, st ? 1 : 0.4, st ? 1 : 0.5]); if (st) for (let i = 0; i < 7; i++) b.glow(sph(0.13, 6, 5), i % 2 ? '#ffe27a' : '#fff6cf', [-3.9 + i * 1.3, H + 0.1, -1.76]);
    if (st) for (const s of [-1, 1]) { b.add(sph(0.42, 10, 8), s < 0 ? '#fff2dc' : '#6fa8ff', [s * 0.5, H + 0.7, -2.1], [0, 0, s * -0.2], [1, 1.15, 0.5]); for (const e of [-1, 1]) b.add(sph(0.06, 6, 5), '#2a1f1a', [s * 0.5 + e * 0.15, H + 0.8, -1.86]); }
    if (st > 1) for (const s of [-1, 1]) { for (let j = 0; j < st; j++) { b.add(box(0.85, 0.8, 0.6), '#2f2a33', [s * 4.1, 0.78 + j * 0.84, -1.4]); b.add(cyl(0.27, 0.27, 0.08, 12), '#8f8a99', [s * 4.1, 0.78 + j * 0.84, -1.07], [PI / 2, 0, 0]); } b.add(cyl(0.16, 0.26, 0.45, 8), '#4e545c', [s * 2.6, H - 0.35, -1.5], [0.7, 0, 0]); b.glow(cyl(0.24, 0.24, 0.05, 10), s < 0 ? '#8fd0ff' : '#ff9fd0', [s * 2.6, H - 0.52, -1.35], [0.7, 0, 0]); }
    if (st > 2) { b.add(torus(2.3, 0.2, 24, PI), '#f2c94c', [0, H + 0.35, -2.3]); for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * PI; b.glow(sph(0.12, 6, 5), i % 2 ? '#ff9fd0' : '#fff6cf', [Math.cos(a) * 2.3, H + 0.35 + Math.sin(a) * 2.3, -2.05]); } star(b, 0, H + 1.8, -2.2, 1.7); }
    each(n, x => { b.add(cyl(0.6, 0.6, 0.05, 14), '#ffe9a8', [x, 0.37, SEAT_Z]); b.glow(cone(0.12, 0.2, 6), '#ffe27a', [x, 0.42, 3.05]); });
  },
  observatory(b, c, era, n, st) {
    b.add(cyl(1, 1.05, 0.14, 32), flat(c, era), [0, 0.03, -0.2], [0, 0, 0], [4.6, 1, 4]); const k = [0.68, 1, 1.05, 1.1][st], h = [1.3, 2.2, 2.7, 3.2][st], z = -2.3;
    b.add(cyl(1.9 * k, 2.1 * k, h, 14), c.wall, [0, h / 2, z]); b.add(cyl(2.02 * k, 2.02 * k, 0.25, 14), c.trim, [0, h + 0.05, z]); b.add(dome(1.9 * k, 18, 8), c.roof, [0, h + 0.1, z]);
    b.add(box(0.55 * k, 1.75 * k, 1.2 * k), '#221d33', [0, h + 1.15 * k, z + 0.95 * k], [-0.65, 0, 0]); b.add(cyl(0.24 * k, 0.32 * k, 2.3 * k, 10), st > 2 ? '#f2c94c' : '#e4e8f0', [0, h + 1.6 * k, z + 1.1 * k], [0.85, 0, 0]); b.glow(cyl(0.2 * k, 0.2 * k, 0.06, 10), '#9fe3ff', [0, h + 2.37 * k, z + 1.97 * k], [0.85, 0, 0]);
    b.add(box(0.8, 1.2, 0.1), c.trunk, [0, 0.6, z + 2.08 * k]);
    if (st > 1) for (const s of st > 2 ? [-1, 1] : [1]) { b.add(cyl(0.75, 0.85, 1.6, 12), c.wall, [s * 3, 0.8, -2.9]).add(cyl(0.82, 0.82, 0.14, 12), c.trim, [s * 3, 1.62, -2.9]).add(dome(0.75, 14, 6), c.roof, [s * 3, 1.66, -2.9]); b.glow(box(0.26, 0.4, 0.05), '#ffe27a', [s * 3, 0.95, -2.06]); }
    if (st > 2) { b.glow(torus(2.7, 0.04, 40), '#9fe3ff', [0, h + 0.9, z], [1.25, 0.25, 0]); b.glow(torus(2.45, 0.03, 40), '#ffd84d', [0, h + 0.9, z], [1.8, -0.3, 0]); b.add(sph(0.26, 9, 7), '#ff9d6a', [2.6, h + 1.4, z]).add(sph(0.2, 9, 7), '#8fd0ff', [-2.4, h + 0.5, z + 0.5]); }
    const orbs = [[-3.4, st > 2 ? -0.7 : -2, '#ffd76a'], [3.4, st > 1 ? -1.4 : -2.2, '#ff9d6a'], [3.3, -0.3, '#8fd0ff']]; for (const [x, Z, q] of st ? orbs : orbs.slice(0, 1)) { b.add(cyl(0.05, 0.05, 1.2, 5), c.trunk, [x, 0.6, Z]); b.add(sph(0.36, 10, 8), q, [x, 1.4, Z]); if (q === '#ffd76a') b.add(torus(0.55, 0.06, 16), c.trim, [x, 1.4, Z], [1.25, 0.3, 0]); }
    each(n, x => { for (let i = 0; i < 3; i++) { const a = i * 2.1; b.add(cyl(0.03, 0.03, 1.15, 5), c.trunk, [x + Math.sin(a) * 0.2, 0.55, SEAT_Z + 0.95 + Math.cos(a) * 0.2], [Math.cos(a) * -0.35, 0, Math.sin(a) * 0.35]); } b.add(cyl(0.13, 0.17, 1.05, 8), '#d6a545', [x, 1.3, SEAT_Z + 0.95], [1.05, 0, 0]); });
    if (st > 1) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add(ico(0.22), ['#ff6b8b', '#ffd84d', '#ffffff'][i], [s * (3.75 - i * 0.2), 0.24, 1 + i * 0.42]);
  },
};
