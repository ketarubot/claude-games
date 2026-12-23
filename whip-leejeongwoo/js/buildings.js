/* 도시의 건물 고르기, 빈 터, 확장 표지판. 건물과 도시 회관의 모습은 js/build/에 있다 */
import { WP } from './data.js';
import { box, sph, cyl, cone, ico, slab } from './gfx.js';
import farm from './build/farm.js';
import workshop from './build/workshop.js';
import fishing from './build/fishing.js';
import plaza from './build/plaza.js';
import mine from './build/mine.js';
import lab from './build/lab.js';
import stage from './build/stage.js';
import observatory from './build/observatory.js';
export { SEAT_X, SEAT_Z, hall } from './build/common.js';
export { cityHall } from './build/cityhall.js';

/* 지금 시대의 모습으로 그린다. 은하 단계는 마지막 모습을 쓴다. n: 자리 수, st: 성장 단계 */
const LOOKS = { farm, workshop, fishing, plaza, mine, lab, stage, observatory };
export const BUILD = Object.fromEntries(Object.entries(LOOKS).map(([k, l]) => [k, (b, c, era, n, st) => l[Math.max(0, Math.min(l.length - 1, era - WP[k].era))](b, c, n, st, era)]));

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
