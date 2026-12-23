/* 도시 회관. 시대마다 본채, 별채, 탑, 앞마당이 모두 다르다.
   L은 지금까지 확장한 횟수. 확장할 때마다 본채가 커지고 깃발이 하나씩 늘며, 2번 못이나 분수, 3번 등, 4번 별채, 6번 탑, 8번부터 빛나는 고리가 생긴다.
   바닥은 19.8×9, 높은 것은 가운데(|x| < 2)에만 둔다 */
import { box, sph, dome, cyl, cone, ico, torus, capsule, gable } from '../gfx.js';
import { PI, flat, lamp } from './common.js';

const HALF = [PI / 2, 0, 0], Z = -1.6, FLAGS = ['#d8432f', '#f2a516', '#2f8f5b', '#4a7fd8'], both = f => { for (const s of [-1, 1]) f(s); };
/* 안경 쓴 이정우 얼굴. up은 위를 올려다보는 각도 */
const face = (b, x, y, z, r, m, hair, up = 0) => { b.add(sph(r, 12, 8), m, [x, y, z]).add(dome(r * 1.07, 12, 5), hair, [x, y + r * 0.12, z - r * 0.08], [-up, 0, 0]); both(s => b.add(torus(r * 0.3, r * 0.08, 10), '#2a2420', [x + s * r * 0.36, y + r * Math.sin(up), z + r * 0.98 * Math.cos(up)], [-up, 0, 0])); };
const statue = (b, y, z, k, m, hair) => { b.add(capsule(0.42, 0.6), m, [0, y + 0.75 * k, z], [0, 0, 0], k); face(b, 0, y + 1.75 * k, z, 0.5 * k, m, hair); both(s => b.add(capsule(0.12, 0.7), m, [s * 0.58 * k, y + (s > 0 ? 1.5 : 0.8) * k, z], [0, 0, s > 0 ? -0.5 : -0.25], k)); };
const pool = (b, x, z, rim, water, r = 1.35) => b.add(cyl(1, 1.06, 0.4, 22), rim, [x, 0.22, z], [0, 0, 0], [r, 1, r]).add(cyl(1, 1, 0.06, 22), water, [x, 0.42, z], [0, 0, 0], [r * 0.84, 1, r * 0.84]);
const pole = (b, x, z, m, h = 1.35) => b.add(cyl(0.035, 0.045, h, 5), m, [x, h / 2, z]);

/* 시대마다: floor 바닥 색 둘, water(x, z, on) 앞마당의 못(on이 false면 확장 전 모습), flag(x, z, 색) 확장 깃발, main 본채, wing 별채, tower 탑 */
const HALLS = [
  { /* 석기: 족장 움집 */
    floor: c => [c.path, '#c9a878'],
    water(b, c, x, z, on) { for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; b.add(ico(0.36), i % 2 ? '#a59c8a' : '#8f8676', [x + Math.cos(a) * 1.3, 0.2, z + Math.sin(a) * 1.15], [i, i, 0]); } if (on) b.add(cyl(1.15, 1.15, 0.08, 16), '#5fb7e0', [x, 0.16, z]).add(sph(0.3, 7, 5), '#7cbf3f', [x + 0.4, 0.2, z - 0.3], [0, 0, 0], [1, 0.2, 1]); else { for (let i = 0; i < 4; i++) b.add(cyl(0.1, 0.1, 1.2, 5), '#6d4a30', [x, 0.28, z], [1.35, i * 0.8, 0]); b.glow(cone(0.42, 1, 6), '#ff8b2b', [x, 0.75, z]).glow(cone(0.22, 0.6, 5), '#ffe27a', [x, 0.7, z + 0.2]); } },
    flag(b, c, x, z, m) { pole(b, x, z, '#7a5535'); b.add(cone(0.24, 0.55, 3), m, [x, 1.02, z + 0.05], [PI, 0, 0], [1, 1, 0.2]).add(sph(0.09, 6, 5), '#fff6e2', [x, 1.4, z]); },
    main(b, c, { L, w, h, d }) {
      const H = h + 1.3; b.add(cyl(0.62, 0.66, 0.3, 12), '#a59c8a', [0, 0.18, Z], [0, 0, 0], [w * 1.12, 1, d * 1.2]); b.add(cone(0.6, H, 10), c.wall, [0, H / 2 + 0.3, Z], [0, 0.2, 0], [w, 1, d * 1.05]); for (const [y, r] of [[0.32, 0.45], [0.62, 0.27]]) b.add(cyl(r * 0.86, r, H * 0.13, 10), c.roof, [0, H * y + 0.35, Z], [0, 0.2, 0], [w, 1, d * 1.05]);
      for (let i = 0; i < 5; i++) b.add(cyl(0.06, 0.06, 1.3, 5), '#6d4a30', [(i - 2) * 0.13, H + 0.55, Z], [i % 2 ? 0.25 : -0.25, 0, (i - 2) * -0.28]); const f = Z + d * 0.66; b.add(cone(0.7, 1.7, 4), '#3b2a1c', [0, 1, f - 0.3], [-0.3, 0, 0], [1, 1, 0.5]);
      /* 엄니 문 */ both(s => { b.add(torus(1.15, 0.15, 9, PI * 0.55), '#fff6e2', [s * 0.12, 0.25, f + 0.35], [0, s > 0 ? 0 : PI, 0]).add(ico(0.34), '#8f8676', [s * 1.3, 0.35, f + 0.35]); });
      /* 안경 쓴 토템 */ both(s => { const x = s * (w * 0.5 + 1.35), n = L > 1 ? 2 : 1; for (let i = 0; i < n; i++) { const y = 0.6 + i; b.add(cyl(0.42, 0.42, 0.95, 9), i ? '#c0664a' : '#b98a54', [x, y, 0.1]); both(q => b.add(torus(0.15, 0.04, 10), '#2a1f1a', [x + q * 0.17, y + 0.12, 0.53])); b.add(box(0.36, 0.08, 0.08), '#fff6e2', [x, y - 0.22, 0.42]); } both(q => b.add(box(0.7, 0.16, 0.12), ['#f2a516', '#2f8f5b'][(q + 1) / 2], [x + q * 0.5, n - 0.05, 0.1], [0, 0, q * 0.35])); });
    },
    wing(b, c, s) { const x = s * 6.6; b.add(cone(1.6, 2.1, 9), c.wall, [x, 1.05, Z]).add(cone(0.72, 0.95, 9), c.roof, [x, 1.68, Z]).add(cone(0.42, 1, 4), '#3b2a1c', [x, 0.5, Z + 1.25], [-0.5, 0, 0], [1, 1, 0.5]); for (let i = 0; i < 3; i++) b.add(cyl(0.04, 0.04, 0.8, 5), '#6d4a30', [x + (i - 1) * 0.1, 2.2, Z], [0, 0, (i - 1) * -0.35]); },
    tower(b, c, s) { const x = s * 4.5, z = Z - 1.5; both(q => b.add(box(0.5, 2.2, 0.6), '#8f8676', [x + q * 0.65, 1.1, z], [0, q * 0.1, q * 0.03])); b.add(box(2.1, 0.45, 0.75), '#a59c8a', [x, 2.4, z], [0, 0.05, 0.03]); },
  },
  { /* 농경: 촌장댁 */
    floor: c => [c.path, '#dcbd82'],
    water(b, c, x, z, on) { if (on) { pool(b, x, z, '#a59c8a', '#5fb7c8'); for (let i = 0; i < 4; i++) { const a = i * 1.7; b.add(cyl(0.26, 0.26, 0.04, 9), '#5da53c', [x + Math.cos(a) * 0.65, 0.48, z + Math.sin(a) * 0.6]); if (i % 2) b.add(cone(0.16, 0.26, 7), '#ff9fc0', [x + Math.cos(a) * 0.65, 0.62, z + Math.sin(a) * 0.6], [PI, 0, 0]); } } else for (let i = 0; i < 6; i++) { const X = x + (i % 3 - 1) * 0.75, q = z + (i > 2 ? 0.45 : -0.45), k = i > 2 ? 0.8 : 1; b.add(sph(0.38, 9, 7), '#8a5233', [X, 0.42 * k, q], [0, 0, 0], [k, 1.15 * k, k]).add(cyl(0.28, 0.24, 0.1, 9), '#6b3d26', [X, 0.86 * k, q], [0, 0, 0], k); } },
    flag(b, c, x, z, m) { /* 솟대 */ pole(b, x, z, '#8a5d38', 1.5); b.add(sph(0.17, 7, 5), m, [x, 1.58, z], [0, 0, 0], [1.5, 0.8, 0.8]).add(cone(0.07, 0.22, 5), '#f2c94c', [x + 0.3, 1.64, z], [0, 0, -PI / 2]).add(cone(0.1, 0.26, 4), m, [x - 0.28, 1.64, z], [0, 0, 1.1]); },
    main(b, c, { L, w, h, d }) {
      const thatch = (y, W, D, t) => { b.add(sph(0.5, 16, 9), c.roof, [0, y, Z], [0, 0, 0], [W, t, D]); for (let i = 0; i < 5; i++) b.add(torus(0.5, 0.014, 14, PI), '#a87c26', [(i - 2) * W * 0.17, y, Z], [0, PI / 2, 0], [D * (1 - Math.abs(i - 2) * 0.08), t * (0.97 - Math.abs(i - 2) * 0.1), 1]); };
      b.add(box(w + 1.4, 0.5, d + 1), '#a59c8a', [0, 0.27, Z]).add(box(1.8, 0.24, 0.6), '#bdb4a2', [0, 0.16, Z + d / 2 + 0.75]); b.add(box(w * 0.9, h * 0.8, d * 0.85), c.wall, [0, 0.5 + h * 0.4, Z]); const n = 5; for (let i = 0; i < n; i++) b.add(cyl(0.12, 0.13, h * 0.85, 7), '#7a5030', [(i / (n - 1) - 0.5) * w * 1.02, 0.5 + h * 0.42, Z + d * 0.5]);
      for (const x of [-0.3, 0.3]) b.add(box(w * 0.2, h * 0.42, 0.08), '#fff3d6', [x * w, 0.5 + h * 0.42, Z + d * 0.43]).add(box(0.05, h * 0.42, 0.1), '#7a5030', [x * w, 0.5 + h * 0.42, Z + d * 0.44]); b.add(box(1.1, h * 0.62, 0.1), '#7a5030', [0, 0.5 + h * 0.31, Z + d * 0.44]);
      thatch(0.4 + h * 0.86, w * 1.3, d * 1.55, 1.7); const W = w * 0.5, y = h * 0.86 + 1.45; b.add(box(W, 0.9, d * 0.5), c.wall, [0, y + 0.3, Z]).add(box(W * 0.6, 0.3, 0.08), '#5a3a26', [0, y + 0.35, Z + d * 0.26]); thatch(y + 0.72, W * 1.45, d * 0.95, 1.2); b.add(cyl(0.12, 0.12, W * 0.9, 7), '#a87c26', [0, y + 1.32, Z], [0, 0, PI / 2]);
      if (L) both(s => { /* 북과 곡식 */ b.add(cyl(0.5, 0.5, 0.7, 14), '#b8432f', [s * (w * 0.5 + 0.45), 1.15, Z + d * 0.42], HALF).add(cyl(0.44, 0.44, 0.74, 14), '#f7ead0', [s * (w * 0.5 + 0.45), 1.15, Z + d * 0.42], HALF); });
    },
    wing(b, c, s) { /* 다락 곳간 */ const x = s * 6.7; both(q => both(e => b.add(cyl(0.12, 0.14, 1, 6), '#7a5030', [x + q * 1.05, 0.5, Z + e * 0.7]))); b.add(box(2.7, 1.1, 1.9), c.wall, [x, 1.5, Z]).add(box(2.8, 0.12, 2), '#7a5030', [x, 1, Z]).add(box(0.6, 0.75, 0.08), '#7a5030', [x, 1.45, Z + 0.97]).add(sph(0.5, 14, 8), c.roof, [x, 2.1, Z], [0, 0, 0], [3.7, 1.5, 2.9]).add(box(0.4, 0.06, 1.4), '#a87c26', [x, 0.55, Z + 1.5], [0.75, 0, 0]); },
    tower(b, c, s) { const x = s * 4.6, z = Z - 1.5; both(q => both(e => b.add(cyl(0.07, 0.09, 2.7, 5), '#7a5030', [x + q * 0.5, 1.35, z + e * 0.45], [e * -0.05, 0, q * 0.05]))); b.add(box(1.5, 0.12, 1.3), '#a9764a', [x, 2.3, z]).add(cone(1.15, 0.85, 9), c.roof, [x, 3.35, z]); both(q => b.add(cyl(0.05, 0.05, 0.8, 5), '#7a5030', [x + q * 0.6, 2.7, z + 0.4])); },
  },
  { /* 청동기: 대신전 */
    floor: c => ['#e8d2ac', '#f7ecd6'],
    water(b, c, x, z, on) { if (on) { pool(b, x, z, '#fbf3e2', '#4fb8d8'); b.add(cyl(0.2, 0.32, 0.9, 10), '#fbf3e2', [x, 0.8, z]).add(cyl(0.68, 0.26, 0.24, 14), c.trim, [x, 1.32, z]).add(cyl(0.6, 0.6, 0.04, 14), '#bfe8fa', [x, 1.45, z]); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; b.add(cone(0.05, 0.8, 4), '#d8f2fc', [x + Math.cos(a) * 0.72, 0.9, z + Math.sin(a) * 0.72]); } } else { b.add(cyl(0.7, 0.85, 0.4, 12), '#fbf3e2', [x, 0.25, z]).add(sph(0.52, 11, 8), c.trim, [x, 1, z], [0, 0, 0], [1, 1.2, 1]).add(cyl(0.4, 0.22, 0.3, 11), c.trim, [x, 1.65, z]).add(torus(0.53, 0.05, 16), '#3f8f7d', [x, 1.05, z], HALF); } },
    flag(b, c, x, z, m) { pole(b, x, z, '#c9803f', 1.6); b.add(box(0.5, 0.07, 0.07), '#f2c94c', [x, 1.4, z]).add(box(0.42, 0.72, 0.04), m, [x, 1.02, z + 0.02]).add(cyl(0.13, 0.13, 0.05, 10), '#f2c94c', [x, 1.68, z], HALF); },
    main(b, c, { L, w, h, d }) {
      for (let i = 0; i < 3; i++) b.add(box(w + 2 - i * 0.6, 0.24, d + 1.8 - i * 0.6), i % 2 ? '#fbf3e2' : '#e8d2ac', [0, 0.16 + i * 0.24, Z]); b.add(box(w * 0.82, h, d * 0.68), c.wall, [0, 0.7 + h / 2, Z - 0.25]); b.glow(box(0.95, h * 0.72, 0.06), '#ffcf7a', [0, 0.7 + h * 0.36, Z + d * 0.1]).add(box(1.3, h * 0.8, 0.05), '#8a5233', [0, 0.7 + h * 0.4, Z + d * 0.095]);
      const n = 6 + (L > 3 ? 2 : 0); for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * w; b.add(cyl(0.17, 0.21, h, 9), '#fbf3e2', [x, 0.7 + h / 2, Z + d * 0.46]).add(box(0.5, 0.14, 0.5), c.trim, [x, 0.72 + h, Z + d * 0.46]); } both(s => { for (const e of [0.05, -0.35]) b.add(cyl(0.17, 0.21, h, 9), '#fbf3e2', [s * w / 2, 0.7 + h / 2, Z + d * e]); });
      const y = 0.8 + h; b.add(box(w * 1.12, 0.3, d * 1.14), '#fbf3e2', [0, y + 0.1, Z]).add(box(w * 1.14, 0.1, d * 1.16), c.trim, [0, y + 0.28, Z]).add(gable(), c.roof, [0, y + 0.85, Z], [0, 0, 0], [w * 1.16, 1.1, d * 1.16]); b.add(cyl(0.34, 0.34, 0.1, 16), '#f2c94c', [0, y + 0.72, Z + d * 0.585], HALF); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.add(box(0.2, 0.06, 0.06), '#f2c94c', [Math.cos(a) * 0.5, y + 0.72 + Math.sin(a) * 0.4, Z + d * 0.59], [0, 0, a]); }
      b.add(box(1, 0.4, 1), '#fbf3e2', [0, y + 1.45, Z]); statue(b, y + 1.6, Z, 0.62 + Math.min(0.2, L * 0.03), '#f2c94c', '#c9952b');
    },
    wing(b, c, s) { const x = s * 6.8; b.add(box(3.6, 0.3, 2.6), '#e8d2ac', [x, 0.18, Z]).add(box(2.6, 1.4, 1.3), c.wall, [x, 1, Z - 0.3]); for (let i = 0; i < 4; i++) b.add(cyl(0.12, 0.15, 1.5, 8), '#fbf3e2', [x + (i - 1.5) * 0.95, 1.08, Z + 0.85]); b.add(box(3.5, 0.2, 2.5), c.trim, [x, 1.93, Z]).add(gable(), c.roof, [x, 2.33, Z], [0, 0, 0], [3.5, 0.65, 2.5]); },
    tower(b, c, s) { const x = s * 4.55, z = Z + 1.9; b.add(box(0.95, 0.4, 0.95), '#e8d2ac', [x, 0.24, z]).add(cyl(0.24, 0.42, 2.6, 4), '#fbf3e2', [x, 1.7, z], [0, PI / 4, 0]).add(cone(0.25, 0.4, 4), '#f2c94c', [x, 3.2, z], [0, PI / 4, 0]); for (let i = 0; i < 3; i++) b.add(box(0.26, 0.08, 0.04), c.trim, [x, 0.9 + i * 0.5, z + 0.29 - i * 0.03]); },
  },
  { /* 중세: 왕성 */
    floor: c => ['#a59d90', '#cfc8b8'],
    water(b, c, x, z, on) { if (on) { b.add(cyl(1.35, 1.42, 0.5, 8), '#9a958a', [x, 0.27, z]).add(cyl(1.12, 1.12, 0.06, 8), '#4a9fc0', [x, 0.52, z]).add(cyl(0.24, 0.34, 1, 8), '#bdb8ac', [x, 0.95, z]).add(sph(0.3, 9, 7), '#bdb8ac', [x, 1.55, z]); both(s => b.add(torus(0.42, 0.06, 9, PI), '#bfe8fa', [x + s * 0.44, 1.1, z], [0, 0, 0], [1, 1.2, 1])); b.add(cone(0.2, 0.4, 6), '#f2c94c', [x, 1.95, z]); } else { b.add(cyl(1.3, 1.36, 0.3, 14), '#9a958a', [x, 0.18, z]).add(cyl(1.15, 1.15, 0.1, 14), '#5a4a35', [x, 0.32, z]); for (let i = 0; i < 7; i++) { const a = i / 6 * PI * 2, r = i < 6 ? 0.75 : 0; b.add(ico(0.36), '#3f8f45', [x + Math.cos(a) * r, 0.5, z + Math.sin(a) * r]).add(ico(0.14), i % 2 ? '#ff6b8b' : '#ffffff', [x + Math.cos(a) * r, 0.86, z + Math.sin(a) * r + 0.1]); } } },
    flag(b, c, x, z, m) { pole(b, x, z, c.trunk, 1.6); b.add(cone(0.24, 0.75, 3), m, [x + 0.36, 1.38, z], [0, 0, -PI / 2], [1, 1, 0.15]).add(sph(0.08, 6, 5), '#f2c94c', [x, 1.65, z]); },
    main(b, c, { L, w, h, d }) {
      const stone = '#bdb8ac', dark = '#9a958a', teeth = (n, W, y, z, x = 0) => { for (let i = 0; i < n; i++) b.add(box(W / n * 0.55, 0.32, 0.34), stone, [x + ((i + 0.5) / n - 0.5) * W, y + 0.16, z]); };
      b.add(box(w + 0.6, 0.3, d + 0.8), dark, [0, 0.18, Z]).add(box(w, h, d), stone, [0, h / 2 + 0.2, Z]).add(box(w + 0.16, 0.18, d + 0.16), dark, [0, h + 0.2, Z]); teeth(Math.round(w * 1.2), w, h + 0.28, Z + d / 2 - 0.1);
      /* 성문 */ const f = Z + d / 2; b.add(box(2.1, h * 0.92, 0.5), dark, [0, h * 0.46 + 0.2, f + 0.15]).add(box(1.1, 1.2, 0.1), c.trunk, [0, 0.8, f + 0.42]).add(cyl(0.55, 0.55, 0.1, 14), c.trunk, [0, 1.4, f + 0.42], HALF); for (let i = 0; i < 3; i++) b.add(box(0.05, 1.7, 0.06), '#4e545c', [(i - 1) * 0.32, 1.05, f + 0.48]); teeth(4, 2.1, h * 0.92 + 0.2, f + 0.2);
      both(s => { b.glow(box(0.26, 0.6, 0.05), '#ffdf8a', [s * w * 0.32, h * 0.62 + 0.2, f + 0.03]).add(box(0.5, 1.1, 0.05), c.roof, [s * w * 0.2 * (w > 5 ? 1.05 : 1.12), h * 0.55, f + (w > 5 ? 0.03 : 0.44)]);
        /* 모서리 탑 */ const x = s * (w / 2), H = h + 0.7; b.add(cyl(0.62, 0.7, H, 11), stone, [x, H / 2 + 0.1, f - 0.1]).add(cyl(0.74, 0.62, 0.22, 11), dark, [x, H + 0.15, f - 0.1]).add(cone(0.8, 1.15, 11), c.roof, [x, H + 0.82, f - 0.1]).glow(box(0.2, 0.42, 0.06), '#ffdf8a', [x, H * 0.66, f + 0.55]); });
      /* 가운데 큰 탑 */ const T = h + 1.5; b.add(box(1.7, 1.7, 1.6), stone, [0, T - 0.45, Z - 0.3]).add(box(1.95, 0.2, 1.85), dark, [0, T + 0.4, Z - 0.3]).add(cone(1.4, 1.5, 4), c.roof, [0, T + 1.25, Z - 0.3], [0, PI / 4, 0]); both(s => b.glow(box(0.24, 0.5, 0.05), '#ffdf8a', [s * 0.38, T - 0.2, Z + 0.52])); pole(b, 0, Z - 0.3, c.trunk, 0.1); b.add(cyl(0.04, 0.04, 0.9, 5), c.trunk, [0, T + 2.3, Z - 0.3]).add(box(0.7, 0.4, 0.04), '#d8432f', [0.37, T + 2.5, Z - 0.3]);
    },
    wing(b, c, s) { /* 성벽과 마구간 */ const x = s * 6.9; b.add(box(4.2, 1.5, 0.6), '#bdb8ac', [x, 0.78, Z - 1.5]); for (let i = 0; i < 6; i++) b.add(box(0.38, 0.3, 0.6), '#bdb8ac', [x + (i - 2.5) * 0.76, 1.66, Z - 1.5]); b.add(box(2.6, 1.3, 1.5), '#e9dfc8', [x, 0.68, Z + 0.2]); for (let i = 0; i < 4; i++) b.add(box(0.11, 1.3, 0.07), c.trunk, [x + (i / 3 - 0.5) * 2.5, 0.68, Z + 0.98]); b.add(gable(), c.roof, [x, 1.85, Z + 0.2], [0, PI / 2, 0], [2.1, 1.1, 3]).add(box(0.6, 0.85, 0.08), c.trunk, [x, 0.46, Z + 0.98]); },
    tower(b, c, s) { const x = s * 9.1, z = Z - 1.5; b.add(cyl(0.6, 0.7, 2.6, 10), '#bdb8ac', [x, 1.3, z]).add(cone(0.8, 1.2, 10), c.roof, [x, 3.2, z]).glow(box(0.2, 0.4, 0.06), '#ffdf8a', [x, 1.8, z + 0.63]).add(sph(0.1, 6, 5), '#f2c94c', [x, 3.85, z]); },
  },
];

export function cityHall(b, c, era, L) {
  const A = HALLS[Math.min(era, HALLS.length - 1)], k = Math.min(1, L / 7), m = { L, era, w: 4.2 + k * 3, h: 2 + k * 0.9, d: 2.6 + k * 0.7 }, [out, inn] = A.floor(c, era);
  b.add(box(19.8, 0.08, 8), out, [0, 0.03, -0.3]).add(box(18.6, 0.08, 6.8), inn, [0, 0.05, -0.3]).add(box(2.4, 0.03, 2.6), out, [0, 0.1, 2]);
  A.main(b, c, m); both(s => { A.water(b, c, s * 6.6, 1.9, L >= 2, era); if (L >= 4) A.wing(b, c, s, era); if (L >= 6) A.tower(b, c, s, era); });
  if (L >= 3) both(s => { for (const x of [2.6, 9.2]) lamp(b, c, s * x, 2.9, era); });
  for (let i = 0; i < Math.min(12, L); i++) A.flag(b, c, (i % 2 ? 1 : -1) * (1 + (i >> 1) * 1.55), 3.5, FLAGS[(i >> 1) % 4], era);
  /* 외곽 확장: 빛나는 고리와 별 */
  const n = Math.min(8, L - 7); if (n > 0) { const y = m.h + 2.4; b.glow(torus(2.6 + n * 0.18, 0.08, 40), c.trim, [0, y, Z], [PI / 2 - 0.25, 0, 0]); for (let i = 0; i < n; i++) { const a = i / n * PI * 2; b.glow(sph(0.16, 8, 6), '#fff', [Math.cos(a) * 2.9, y + Math.sin(a) * 0.7, Z + Math.sin(a) * 2.7]); } }
}
