/* 공방. 해금 시대부터 차례로 그린다 */
import { box, cyl, cone, torus } from '../gfx.js';
import { SEAT_Z, PI, pad, each, main, dress } from './common.js';

function all(b, c, n, st, era) {
  pad(b, c, c.path); main(b, c, era, st, st ? 0.5 : 0.2, -2.5, st > 1 ? 4 : 4.4, 2.3, 2);
  const kiln = (x, h) => { b.add(cyl(0.45, 0.62, h, 8), '#7f7a76', [x, h / 2, -2.6]); b.glow(cyl(0.34, 0.34, 0.1, 8), '#ff8b2b', [x, h + 0.02, -2.6]); b.add(box(1.1, 0.9, 0.3), '#5b5552', [x, 0.45, -1.9]); b.glow(box(0.7, 0.5, 0.1), '#ffb03a', [x, 0.45, -1.74]); if (st > 1) b.add(torus(0.55, 0.07, 12), '#c9803f', [x, h * 0.6, -2.6], [PI / 2, 0, 0]); };
  kiln(-3.2, [1.5, 2.9, 3.4, 4.2][st]); if (st > 2) kiln(-4.1 + 8.1, 3.4);
  each(n, x => { b.add(cyl(0.32, 0.36, 0.5, 8), '#7a5535', [x, 0.25, SEAT_Z + 1]); b.add(box(0.75, 0.2, 0.42), '#4e545c', [x, 0.6, SEAT_Z + 1]); b.add(cone(0.16, 0.4, 5), '#4e545c', [x + 0.5, 0.62, SEAT_Z + 1], [0, 0, -PI / 2]); });
  if (st && st < 3) for (let i = 0; i < 5; i++) b.add(cyl(0.2, 0.2, 1.5, 7), i % 2 ? '#a9764a' : '#8d5f39', [3.9, 0.22 + (i > 2 ? 0.36 : 0), -0.6 + (i > 2 ? 0.2 : 0) + (i % 3) * 0.4], [0, 0, PI / 2]);
  if (st > 1) { /* 기중기 */ const x = st > 2 ? 2.7 : 3.6, h = st > 2 ? 4.8 : 3.6; b.add(box(0.26, h, 0.26), '#f2a516', [x, h / 2, -3.7]); b.add(box(3.4, 0.22, 0.22), '#f2a516', [x - 0.9, h, -3.7]).add(cyl(0.02, 0.02, 1, 4), '#4e545c', [x - 2.3, h - 0.55, -3.7]).add(box(0.7, 0.45, 0.45), '#a9764a', [x - 2.3, h - 1.2, -3.7]); }
  if (st > 2) { b.add(torus(0.7, 0.17, 14), '#f2c94c', [0.5, 3.4, -1.05]); for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.add(box(0.24, 0.3, 0.26), '#f2c94c', [0.5 + Math.sin(a) * 0.92, 3.4 + Math.cos(a) * 0.92, -1.05], [0, 0, -a]); } }
  dress(b, c, st, era);
}
export default [all];
