/* 도시의 건물 고르기, 도시 회관, 빈 터, 확장 표지판. 건물마다 모습은 js/build/에 있다 */
import { WP } from './data.js';
import { box, sph, cyl, cone, ico, torus, slab } from './gfx.js';
import { PI, hall, flat } from './build/common.js';
import farm from './build/farm.js';
import workshop from './build/workshop.js';
import fishing from './build/fishing.js';
import plaza from './build/plaza.js';
import mine from './build/mine.js';
import lab from './build/lab.js';
import stage from './build/stage.js';
import observatory from './build/observatory.js';
export { SEAT_X, SEAT_Z, hall } from './build/common.js';

/* 지금 시대의 모습으로 그린다. 은하 단계는 마지막 모습을 쓴다. n: 자리 수, st: 성장 단계 */
const LOOKS = { farm, workshop, fishing, plaza, mine, lab, stage, observatory };
export const BUILD = Object.fromEntries(Object.entries(LOOKS).map(([k, l]) => [k, (b, c, era, n, st) => l[Math.max(0, Math.min(l.length - 1, era - WP[k].era))](b, c, n, st, era)]));

/* 도시 회관. L은 지금까지 확장한 횟수. 확장할 때마다 본채가 커지고 깃발이 하나씩, 정해진 단계마다 분수, 등, 별채, 탑이 는다 */
export function cityHall(b, c, era, L) {
  const k = Math.min(1, L / 7), W = 19.8, D = 9, z = -1.6, w = 4.2 + k * 3, h = 2.1 + k * 1.3, d = 2.6 + k * 0.9;
  b.add(box(1, 0.08, 1), c.path, [0, 0.03, -0.3], [0, 0, 0], [W, 1, D - 1]); b.add(box(1, 0.08, 1), flat(c, era), [0, 0.05, -0.3], [0, 0, 0], [W - 1.2, 1, D - 2.2]);
  b.add(box(1, 0.4, 1), c.trim, [0, 0.2, z], [0, 0, 0], [w + 1.6, 1, d + 1.6]); b.add(box(1, 0.2, 1), c.trim, [0, 0.1, z + d / 2 + 1], [0, 0, 0], [w * 0.6, 1, 1]);
  hall(b, c, era, 0, z, w, d, h);
  const top = h + 1.2; b.add(cyl(0.06, 0.06, 2.4, 6), c.trunk, [0, top + 1.1, z - 0.3]); b.add(box(1.3, 0.75, 0.06), '#d8432f', [0.68, top + 1.9, z - 0.3]); b.add(sph(0.12, 8, 6), '#f2c94c', [0, top + 2.35, z - 0.3]);
  if (L >= 4) for (const s of [-1, 1]) hall(b, c, era, s * 6.4, z, 3, 1.8, 1.5);
  if (L >= 6) for (const s of [-1, 1]) { const x = s * 4.4, Z = z - 0.9; b.add(cyl(0.5, 0.62, h + 1.6, 10), c.wall, [x, (h + 1.6) / 2, Z]); b.add(cone(0.78, 1.3, 10), c.roof, [x, h + 2.2, Z]); b.glow(box(0.3, 0.5, 0.06), '#ffe27a', [x, h + 0.7, Z + 0.55]); }
  /* 앞마당: 분수와 등 */
  const f = [[-6.6, 1.9], [6.6, 1.9]];
  for (const [x, Z] of f) {
    const r = 1.35; b.add(cyl(1, 1.06, 0.4, 24), c.wall, [x, 0.22, Z], [0, 0, 0], [r, 1, r]);
    if (L >= 2) { b.add(cyl(1, 1, 0.06, 24), '#5fb7e0', [x, 0.42, Z], [0, 0, 0], [r * 0.85, 1, r * 0.85]); b.add(cyl(0.22, 0.32, 1.1, 10), c.trim, [x, 0.8, Z]).add(cyl(0.7, 0.3, 0.22, 14), c.trim, [x, 1.4, Z]).add(sph(0.3, 10, 7), '#bfe8fa', [x, 1.65, Z], [0, 0, 0], [1, 1.5, 1]); }
    else b.add(cyl(1, 1, 0.1, 18), '#7a5a3a', [x, 0.4, Z], [0, 0, 0], [r * 0.85, 1, r * 0.85]).add(ico(0.7), c.leaf, [x, 0.95, Z]);
  }
  if (L >= 3) for (const s of [-1, 1]) for (const e of [0, 1]) { const x = s * (2.6 + e * 6.6), Z = 2.9; b.add(cyl(0.06, 0.09, 1.7, 6), c.trunk, [x, 0.85, Z]); b.glow(sph(0.2, 8, 6), '#fff0a8', [x, 1.8, Z]); }
  const n = Math.min(12, L); for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, j = i >> 1, x = s * (1 + j * 1.55), Z = 3.55; b.add(cyl(0.035, 0.035, 1.3, 5), c.trunk, [x, 0.65, Z]); b.add(box(0.5, 0.34, 0.04), ['#d8432f', '#f2a516', '#2f8f5b', '#4a7fd8'][j % 4], [x + 0.27, 1.1, Z]); }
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
