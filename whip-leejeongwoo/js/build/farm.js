/* 농장. 해금 시대부터 차례로 그린다 */
import { box, sph, cyl, cone, torus } from '../gfx.js';
import { PI, pad, main, dress, star } from './common.js';

function all(b, c, n, st, era) {
  pad(b, c, '#8a5f3b'); const rows = st ? [0, 1, 3] : [1, 3], k = [0.8, 1, 1.2, 1.35][st];
  for (let r = 0; r < 4; r++) b.add(box(8.6, 0.14, 0.5), '#74492b', [0, 0.1, -0.6 + r * 1.05]);
  for (const r of rows) for (let i = 0; i < 9; i++) { if (!st && i % 2) continue; const x = -4 + i, z = -0.6 + r * 1.05; b.add(cone(0.2, 0.75, 5), st > 2 ? (r % 2 ? '#ffd23f' : '#9fe04a') : r % 2 ? '#e3b83f' : '#7cbf3f', [x, 0.1 + 0.38 * k, z], [0, i, 0.1], k); if (st > 1 && r === 3) b.add(sph(0.12, 6, 5), i % 2 ? '#ff7a3a' : '#e23b30', [x + 0.25, 0.3, z + 0.1]); }
  main(b, c, era, st, st ? -2.4 : -2.8, -2.9, 2.6, 1.9, 1.6);
  const silo = (x, h, r) => { b.add(cyl(r, r, h, 10), c.trim, [x, h / 2, -3]); b.add(cone(r * 1.27, 0.9, 10), c.roof, [x, h + 0.42, -3]); if (st > 1) b.add(torus(r, 0.05, 14), c.roof, [x, h * 0.6, -3], [PI / 2, 0, 0]); };
  if (st) silo(1.1, [0, 1.7, 2.3, 3.1][st], 0.72); if (st > 1) silo(2.7, st > 2 ? 2.5 : 1.8, 0.62);
  if (st > 1) { const h = st > 2 ? 3.6 : 2.6, x = 4, z = -2.9; b.add(cyl(0.22, 0.42, h, 8), c.wall, [x, h / 2, z]).add(cone(0.4, 0.5, 8), c.roof, [x, h + 0.2, z]); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4; b.add(box(0.28, st > 2 ? 1.7 : 1.25, 0.05), '#fff6e0', [x + Math.sin(a) * 0.75, h - 0.1 + Math.cos(a) * 0.75, z + 0.42], [0, 0, -a]); } b.add(sph(0.13, 7, 5), '#d8432f', [x, h - 0.1, z + 0.48]); }
  else b.add(cyl(0.06, 0.06, 1.8, 5), '#6d4a30', [3.7, 0.9, -2.6]).add(box(1.3, 0.09, 0.09), '#6d4a30', [3.7, 1.25, -2.6]).add(sph(0.26, 8, 6), '#e9cf96', [3.7, 1.9, -2.6]).add(cone(0.42, 0.35, 8), '#c79a3c', [3.7, 2.18, -2.6]);
  if (st > 2) star(b, 1.1, 4.3, -3); dress(b, c, st);
}
export default [all];
