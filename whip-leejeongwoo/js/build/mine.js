/* 광산. 해금 시대부터 차례로 그린다 */
import { box, sph, cyl, cone, ico, torus } from '../gfx.js';
import { SEAT_Z, pad, each, dress } from './common.js';

function all(b, c, n, st, era) {
  pad(b, c, '#a08e79'); const k = [0.72, 1, 1.05, 1.1][st];
  b.add(ico(2.3), '#857767', [0, 0.8 * k, st ? -3.75 : -3], [0.3, 0.6, 0], [1.75 * k, 1.15 * k, st ? 0.62 : 0.8]); if (st) b.add(ico(1.3), '#978877', [-3.4, 0.5, -2.7], [1, 0.4, 0]).add(ico(1.4), '#75695c', [3, 0.6, -2.6], [0.2, 2, 0]);
  b.add(box(1.7, 1.9, 0.5), '#1f1a1a', [0, 0.95, -1.35]); for (const s of [-1, 1]) b.add(box(0.26, 2.1, 0.34), c.trunk, [s * 0.95, 1.05, -1.2]); b.add(box(2.4, 0.3, 0.4), c.trunk, [0, 2.15, -1.2]); b.glow(sph(0.15, 8, 6), '#ffd76a', [0, 1.8, -0.95]);
  for (const s of [-1, 1]) b.add(box(0.07, 0.07, 2.4), '#5c6068', [s * 0.3, 0.12, 0]); for (let i = 0; i < 5; i++) b.add(box(0.95, 0.05, 0.14), c.trunk, [0, 0.08, -0.9 + i * 0.45]);
  for (let i = 0; i < [0, 1, 2, 3][st]; i++) { const x = [3.9, -3.9, 0][i], z = [0, 0, 0.1][i]; b.add(box(0.95, 0.5, 0.8), c.trim, [x, 0.45, z]); b.add(ico(0.35), ['#57d3e6', '#f2c94c', '#c77dff'][i], [x - 0.1, 0.8, z]); b.add(ico(0.25), '#f2c94c', [x + 0.2, 0.78, z + 0.15]); }
  if (st > 1) { /* 끌어올리는 탑 */ const x = -2.7, h = st > 2 ? 4.6 : 3.4, z = -2; for (const s of [-1, 1]) for (const e of [-1, 1]) b.add(cyl(0.07, 0.09, h, 5), c.trunk, [x + s * 0.45, h / 2, z + e * 0.4], [e * -0.06, 0, s * 0.07]); b.add(box(1.2, 0.16, 1.1), c.trunk, [x, h * 0.55, z]).add(box(0.9, 0.16, 0.9), c.trunk, [x, h - 0.1, z]).add(torus(0.5, 0.09, 16), '#c9803f', [x, h + 0.4, z]).add(box(0.9, 0.07, 0.07), '#c9803f', [x, h + 0.4, z]).add(box(0.07, 0.9, 0.07), '#c9803f', [x, h + 0.4, z]); }
  if (st > 2) for (const [x, h, q, r] of [[2.4, 2.6, '#57d3e6', -0.12], [3.3, 1.9, '#c77dff', -0.35], [1.6, 1.8, '#8ff0ff', 0.25]]) { b.add(cone(0.42, h, 6), q, [x, 1.7 + h / 2, -2.8], [0, 0, r]); b.glow(cone(0.16, h * 0.6, 5), '#ffffff', [x, 1.7 + h * 0.42, -2.42], [0, 0, r]); }
  each(n, (x, i) => { b.add(ico(0.5), '#8b8076', [x, 0.3, SEAT_Z + 1.15], [i, 1, 0]); b.add(cone(0.14, 0.5, 5), ['#57d3e6', '#f2c94c', '#c77dff'][i], [x + 0.22, 0.75, SEAT_Z + 1.1], [0, 0, -0.4]); });
  dress(b, c, st, era);
}
export default [all];
