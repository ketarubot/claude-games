/* 광장. 해금 시대부터 차례로 그린다 */
import { box, sph, dome, cyl, ico, torus, capsule } from '../gfx.js';
import { SEAT_Z, flat, each } from './common.js';

function all(b, c, n, st, era) {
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
}
export default [all];
