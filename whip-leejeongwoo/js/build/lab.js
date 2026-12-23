/* 연구소. 해금 시대부터 차례로 그린다 */
import { box, sph, dome, cyl, cone, torus, capsule } from '../gfx.js';
import { SEAT_Z, flat, pad, each, main, dress } from './common.js';

function all(b, c, n, st, era) {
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
  dress(b, c, st, era);
}
export default [all];
