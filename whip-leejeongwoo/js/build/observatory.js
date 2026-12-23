/* 천문대. 해금 시대부터 차례로 그린다 */
import { box, sph, dome, cyl, ico, torus } from '../gfx.js';
import { SEAT_Z, flat, each } from './common.js';

function all(b, c, n, st, era) {
  b.add(cyl(1, 1.05, 0.14, 32), flat(c, era), [0, 0.03, -0.2], [0, 0, 0], [4.6, 1, 4]); const k = [0.68, 1, 1.05, 1.1][st], h = [1.3, 2.2, 2.7, 3.2][st], z = -2.3;
  b.add(cyl(1.9 * k, 2.1 * k, h, 14), c.wall, [0, h / 2, z]); b.add(cyl(2.02 * k, 2.02 * k, 0.25, 14), c.trim, [0, h + 0.05, z]); b.add(dome(1.9 * k, 18, 8), c.roof, [0, h + 0.1, z]);
  b.add(box(0.55 * k, 1.75 * k, 1.2 * k), '#221d33', [0, h + 1.15 * k, z + 0.95 * k], [-0.65, 0, 0]); b.add(cyl(0.24 * k, 0.32 * k, 2.3 * k, 10), st > 2 ? '#f2c94c' : '#e4e8f0', [0, h + 1.6 * k, z + 1.1 * k], [0.85, 0, 0]); b.glow(cyl(0.2 * k, 0.2 * k, 0.06, 10), '#9fe3ff', [0, h + 2.37 * k, z + 1.97 * k], [0.85, 0, 0]);
  b.add(box(0.8, 1.2, 0.1), c.trunk, [0, 0.6, z + 2.08 * k]);
  if (st > 1) for (const s of st > 2 ? [-1, 1] : [1]) { b.add(cyl(0.75, 0.85, 1.6, 12), c.wall, [s * 3, 0.8, -2.9]).add(cyl(0.82, 0.82, 0.14, 12), c.trim, [s * 3, 1.62, -2.9]).add(dome(0.75, 14, 6), c.roof, [s * 3, 1.66, -2.9]); b.glow(box(0.26, 0.4, 0.05), '#ffe27a', [s * 3, 0.95, -2.06]); }
  if (st > 2) { b.glow(torus(2.7, 0.04, 40), '#9fe3ff', [0, h + 0.9, z], [1.25, 0.25, 0]); b.glow(torus(2.45, 0.03, 40), '#ffd84d', [0, h + 0.9, z], [1.8, -0.3, 0]); b.add(sph(0.26, 9, 7), '#ff9d6a', [2.6, h + 1.4, z]).add(sph(0.2, 9, 7), '#8fd0ff', [-2.4, h + 0.5, z + 0.5]); }
  const orbs = [[-3.4, st > 2 ? -0.7 : -2, '#ffd76a'], [3.4, st > 1 ? -1.4 : -2.2, '#ff9d6a'], [3.3, -0.3, '#8fd0ff']]; for (const [x, Z, q] of st ? orbs : orbs.slice(0, 1)) { b.add(cyl(0.05, 0.05, 1.2, 5), c.trunk, [x, 0.6, Z]); b.add(sph(0.36, 10, 8), q, [x, 1.4, Z]); if (q === '#ffd76a') b.add(torus(0.55, 0.06, 16), c.trim, [x, 1.4, Z], [1.25, 0.3, 0]); }
  each(n, x => { for (let i = 0; i < 3; i++) { const a = i * 2.1; b.add(cyl(0.03, 0.03, 1.15, 5), c.trunk, [x + Math.sin(a) * 0.2, 0.55, SEAT_Z + 0.95 + Math.cos(a) * 0.2], [Math.cos(a) * -0.35, 0, Math.sin(a) * 0.35]); } b.add(cyl(0.13, 0.17, 1.05, 8), '#d6a545', [x, 1.3, SEAT_Z + 0.95], [1.05, 0, 0]); });
  if (st > 1) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add(ico(0.22), ['#ff6b8b', '#ffd84d', '#ffffff'][i], [s * (3.75 - i * 0.2), 0.24, 1 + i * 0.42]);
}
export default [all];
