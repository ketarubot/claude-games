/* 공연장. 해금 시대부터 차례로 그린다 */
import { box, sph, cyl, cone, torus } from '../gfx.js';
import { SEAT_Z, PI, each, star } from './common.js';

function all(b, c, n, st, era) {
  b.add(box(8.8, 0.35, 4.2), c.trunk, [0, 0.13, 0.9]); b.add(box(8.8, 0.06, 4.2), '#c98d55', [0, 0.33, 0.9]); const H = [2.1, 3.4, 3.9, 4.6][st];
  if (st) b.add(box(8.4, H, 0.35), c.wall, [0, H / 2, -2.4]); else for (const s of [-1, 1]) b.add(cyl(0.1, 0.12, H + 0.3, 6), c.trunk, [s * 4, H / 2, -2.2]);
  for (let i = 0; i < 9; i++) b.add(cyl(0.5, 0.5, 1, 8), i % 2 ? '#b8263a' : '#d43a4c', [-3.9 + i * 0.975, H / 2, -2.15], [0, 0, 0], [1, H - 0.4, 0.4]);
  b.add(box(9.2, 0.6, 0.6), c.roof, [0, H + 0.1, -2.1], [0, 0, 0], [1, st ? 1 : 0.4, st ? 1 : 0.5]); if (st) for (let i = 0; i < 7; i++) b.glow(sph(0.13, 6, 5), i % 2 ? '#ffe27a' : '#fff6cf', [-3.9 + i * 1.3, H + 0.1, -1.76]);
  if (st) for (const s of [-1, 1]) { b.add(sph(0.42, 10, 8), s < 0 ? '#fff2dc' : '#6fa8ff', [s * 0.5, H + 0.7, -2.1], [0, 0, s * -0.2], [1, 1.15, 0.5]); for (const e of [-1, 1]) b.add(sph(0.06, 6, 5), '#2a1f1a', [s * 0.5 + e * 0.15, H + 0.8, -1.86]); }
  if (st > 1) for (const s of [-1, 1]) { for (let j = 0; j < st; j++) { b.add(box(0.85, 0.8, 0.6), '#2f2a33', [s * 4.1, 0.78 + j * 0.84, -1.4]); b.add(cyl(0.27, 0.27, 0.08, 12), '#8f8a99', [s * 4.1, 0.78 + j * 0.84, -1.07], [PI / 2, 0, 0]); } b.add(cyl(0.16, 0.26, 0.45, 8), '#4e545c', [s * 2.6, H - 0.35, -1.5], [0.7, 0, 0]); b.glow(cyl(0.24, 0.24, 0.05, 10), s < 0 ? '#8fd0ff' : '#ff9fd0', [s * 2.6, H - 0.52, -1.35], [0.7, 0, 0]); }
  if (st > 2) { b.add(torus(2.3, 0.2, 24, PI), '#f2c94c', [0, H + 0.35, -2.3]); for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * PI; b.glow(sph(0.12, 6, 5), i % 2 ? '#ff9fd0' : '#fff6cf', [Math.cos(a) * 2.3, H + 0.35 + Math.sin(a) * 2.3, -2.05]); } star(b, 0, H + 1.8, -2.2, 1.7); }
  each(n, x => { b.add(cyl(0.6, 0.6, 0.05, 14), '#ffe9a8', [x, 0.37, SEAT_Z]); b.glow(cone(0.12, 0.2, 6), '#ffe27a', [x, 0.42, 3.05]); });
}
export default [all];
