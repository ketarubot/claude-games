/* 외곽 장식: 내가 짓지 않은 집, 나무, 소품. 자리와 모양을 미리 정해 두고 터와 길에 겹치는 것만 뺀다.
   그래서 도시를 넓혀도 남은 집은 그대로 있다. 누를 수 없고 생산량에 영향이 없다 */
import { THREE, box, sph, cyl, cone, ico, torus, gable, dome, capsule } from './gfx.js';
import { hall } from './buildings.js';
const PI = Math.PI;
export const seeded = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
/* 자리: 집은 줄을 맞춰 드문드문, 나무는 촘촘히. q는 자리마다 고정된 난수 */
const sites = (dx, dz, jit, seed) => {
  const l = [], R = seeded(seed), M = 46;
  for (let z = -M, r = 0; z <= M; z += dz, r++) for (let x = -M + (r % 2) * dx / 2; x <= M; x += dx) { const s = { x: x + (R() - 0.5) * jit, z: z + (R() - 0.5) * jit, q: [R(), R(), R(), R()], id: l.length }; s.d = Math.hypot(s.x, s.z); l.push(s); }
  return l;
};
const HOUSES = sites(3.3, 3.2, 0.6, 4243), TREES = sites(2.1, 1.95, 1.2, 977);
/* 연기가 나는 곳. residents.js가 여기서 연기를 피운다 */
export const smokes = [];
const smokeAt = (b, x, y, z) => { smokes.push(new THREE.Vector3(x, y, z).applyMatrix4(b.base)); };
const pickOf = (l, r) => l[Math.floor(r * l.length) % l.length];

/* ── 나무와 바위 ── 원점에 그린다. q는 0~1 난수 */
const broad = (b, c, q) => { b.add(cyl(0.13, 0.2, 1, 6), c.trunk, [0, 0.5, 0]).add(ico(0.95), c.leaf, [0, 1.6, 0], [q[2] * 6, q[3] * 6, 0]).add(ico(0.6), c.leaf, [0.5, 1.25, 0.3], [q[3] * 6, 0, 0]); };
const rock = (b, c, q) => { b.add(ico(0.55), c.edge, [0, 0.2, 0], [q[2] * 6, q[3] * 6, 0], [1.2, 0.8, 1]); };
const spike = (b, c, q) => { b.add(cone(0.5, 1.9, 5), '#a59c8a', [0, 0.8, 0], [0, q[2] * 6, 0.12]).add(cone(0.32, 1, 5), '#8f877a', [0.5, 0.4, 0.2], [0, q[3] * 6, -0.2]); };
const bush = (b, c, q) => { for (const [x, z, r] of [[0, 0, 1], [0.5, 0.15, 0.7], [-0.4, 0.2, 0.75]]) b.add(ico(0.45), c.leaf, [x, 0.3 * r, z], [q[2] * 6, x * 5, 0], r); };

const cypress = (b, c, q) => { b.add(cyl(0.12, 0.16, 0.7, 6), c.trunk, [0, 0.3, 0]).add(sph(0.5, 7, 6), c.leaf, [0, 1.6, 0], [0, 0, 0], [0.8, 2.5, 0.8]); };
const pine = (b, c) => { b.add(cyl(0.12, 0.16, 0.8, 6), c.trunk, [0, 0.4, 0]); for (let j = 0; j < 3; j++) b.add(cone(0.95 - j * 0.24, 1.1, 7), c.leaf, [0, 1.1 + j * 0.62, 0], [0, j, 0]); };

const crystal = (b, c, q) => { b.add(cone(0.35, 1.7, 5), q[1] < 0.5 ? c.leaf : c.trim, [0, 0.75, 0], [0.1, q[3] * 5, 0.12]).add(cone(0.22, 1, 5), c.roof, [0.35, 0.4, 0.1], [0, 0, -0.35]).add(cone(0.18, 0.8, 5), c.leaf, [-0.3, 0.32, 0.15], [0, 0, 0.4]); };
const crater = (b, c) => { b.add(torus(0.7, 0.2, 14), c.edge, [0, 0, 0], [PI / 2, 0, 0]); };
const glowTree = (b, c, q) => { b.add(cyl(0.07, 0.15, 1.3, 6), c.trunk, [0, 0.65, 0]); for (const [x, y, k] of [[0, 1.6, 1], [0.5, 1.25, 0.6], [-0.45, 1.2, 0.55]]) b.add(sph(0.55, 9, 7), q[1] < 0.6 ? c.leaf : c.roof, [x, y, 0], [0, 0, 0], [k, k * 0.75, k]); b.glow(sph(0.1, 6, 5), '#ffffff', [0.2, 1.75, 0.45]).glow(sph(0.08, 6, 5), '#ffffff', [-0.3, 1.45, 0.42]); };

/* ── 여러 시대가 함께 쓰는 소품 ── */
const PLANK = ['#c98d55', '#a9764a', '#7fb0a8', '#d9a05e', '#c96f52', '#8fa7bd', '#e0c07a'], TIN = ['#8f9aa3', '#b5623f', '#6f8f9c', '#a3a8a4', '#c08a4a'];
/* 판잣집: 색이 제각각인 널빤지 벽, 삐딱한 양철 지붕, 난로 연통 */
function shack(b, c, q, k = 1) {
  const w = pickOf(PLANK, q[1]), t = (q[2] - 0.5) * 0.12, W = [1.7 * k, 1.2 * k, 1.35 * k];
  b.add(box(1, 1, 1), w, [0, 0.6 * k, 0], [0, 0, t], W); for (let i = 0; i < 3; i++) b.add(box(0.26, 1.02, 0.04), pickOf(PLANK, (q[2] + i * 0.31) % 1), [(-0.6 + i * 0.52) * k, 0.6 * k, 0.69 * k], [0, 0, t], k);
  b.add(box(1, 1, 1), pickOf(TIN, q[3]), [0, 1.3 * k, 0.05], [0.16, 0, t * 1.4], [2.05 * k, 0.08, 1.8 * k]); for (let i = 0; i < 5; i++) b.add(box(0.05, 0.05, 1), '#5c6068', [(-0.8 + i * 0.4) * k, 1.36 * k, 0.05], [0.16, 0, 0], [1, 1, 1.75 * k]);
  if (q[0] < 0.4) smokeAt(b, -0.57 * k, 2.05 * k, -0.3 * k);
  b.add(box(0.42, 0.78, 0.05), '#4b3627', [0.42 * k, 0.4 * k, 0.72 * k], [0, 0, t], k).glow(box(0.34, 0.3, 0.05), '#ffd98a', [-0.36 * k, 0.72 * k, 0.72 * k], [0, 0, t], k); b.add(cyl(0.07, 0.07, 0.7, 6), '#4e4a4a', [-0.55 * k, 1.6 * k, -0.3 * k], [0, 0, 0.08], k).add(cone(0.14, 0.12, 6), '#4e4a4a', [-0.57 * k, 1.98 * k, -0.3 * k], [0, 0, 0], k);
}
function villa(b, c, q) {
  const w = pickOf(['#fff4e0', '#f9d9c4', '#d9ecd4', '#d6e6f5', '#f3e3f0'], q[1]), r = pickOf(['#d9634a', '#3d7bd9', '#5a8f6a', '#8a6fb0'], q[2]);
  b.add(box(1.7, 1.15, 1.35), w, [0, 0.58, 0]).add(gable(), r, [0, 1.52, 0], [0, PI / 2, 0], [1.65, 0.78, 1.95]).add(box(0.38, 0.72, 0.05), '#7a5535', [0.42, 0.36, 0.69]).add(box(0.5, 0.4, 0.05), '#7cc8f5', [-0.38, 0.62, 0.69]).add(box(0.24, 0.6, 0.24), w, [-0.45, 1.8, -0.2]); b.add(box(0.95, 0.24, 0.2), c.leaf, [-0.4, 0.12, 0.92]);
}
function apartment(b, c, q) {
  const h = q[2] * 5 < 0.5 ? 6 : 4.8, w = pickOf(['#f4ead8', '#e4ebf2', '#f7dccb'], q[3]); b.add(box(1, 1, 1), w, [0, h / 2, 0], [0, 0, 0], [2.3, h, 1.4]).add(box(2.4, 0.16, 1.5), '#8d949c', [0, h + 0.06, 0]).add(box(0.6, 0.45, 0.6), '#aab4c0', [0.5, h + 0.35, 0]).add(box(0.14, 1, 0.05), c.roof, [0, h / 2, 0.71], [0, 0, 0], [1, h, 1]);
  for (let y = 0; y < Math.floor(h / 0.8); y++) for (const x of [-0.82, -0.36, 0.36, 0.82]) b.add(box(0.32, 0.4, 0.05), '#7cc8f5', [x, 0.55 + y * 0.8, 0.71]);
}
/* 둥근 길가의 가로수와 가로등 */
function avenue(b, c, L) {
  const r = L.ring + 1.75, n = Math.round(r * 1.1); for (let i = 0; i < n; i++) { const a = i / n * PI * 2; b.at(Math.cos(a) * r, 0, Math.sin(a) * r, -a, 0.72); if (i % 3) broad(b, c, [0, 0, 0.3, (i % 7) / 7]); else b.add(cyl(0.05, 0.08, 2.6, 6), '#59636e', [0, 1.3, 0]).add(box(0.8, 0.06, 0.08), '#59636e', [-0.35, 2.6, 0]).glow(sph(0.18, 8, 6), '#fff3b0', [-0.7, 2.5, 0]); }
  b.at();
}
/* 자동차. 앞은 +x */
export function car(b, c, m) { b.add(box(1.25, 0.32, 0.62), m, [0, 0.32, 0]).add(box(0.68, 0.28, 0.54), '#bfe3f7', [-0.05, 0.6, 0]).add(box(0.7, 0.06, 0.58), m, [-0.05, 0.76, 0]); for (const s of [-1, 1]) for (const e of [-1, 1]) b.add(cyl(0.15, 0.15, 0.1, 9), '#2a2d33', [s * 0.38, 0.16, e * 0.3], [PI / 2, 0, 0]); }
const lifted = (b, y, f) => { const m = b.base; b.base = m.clone().multiply(m.clone().makeTranslation(0, y, 0)); f(); b.base = m; };
const pad = (b, c, r) => b.glow(cyl(1, 0.55, 0.12, 14), c.trim, [0, 0.12, 0], [0, 0, 0], [r, 1, r]).add(cyl(1, 0.8, 0.14, 14), c.trunk, [0, 0.34, 0], [0, 0, 0], [r, 1, r]);
/* 유리 온실: 뼈대만 그려 안의 나무가 보이게 한다 */
function greenhouse(b, c, q) {
  b.add(cyl(1.02, 1.08, 0.22, 20), '#8a93b5', [0, 0.11, 0]).add(cyl(0.92, 0.92, 0.08, 20), '#6b4a35', [0, 0.22, 0]); for (let i = 0; i < 4; i++) b.add(torus(0.98, 0.028, 18, PI), '#dfe9ff', [0, 0.22, 0], [0, i * PI / 4, 0], [1, 1.35, 1]); b.glow(torus(0.8, 0.03, 26), c.trim, [0, 1, 0], [PI / 2, 0, 0]);
  for (const [x, z, k] of [[0, 0, 1], [0.45, 0.25, 0.6], [-0.45, 0.2, 0.65]]) b.add(cyl(0.06, 0.08, 0.5, 5), '#80603f', [x, 0.45 * k + 0.1, z], [0, 0, 0], k).add(ico(0.36), '#58c46a', [x, 0.88 * k, z], [q[1] * 5, 0, 0], k);
}
/* 둥근 길을 따라 켜진 유도등 */
function beacons(b, c, L) { const r = L.ring + 1.6, n = Math.round(r * 0.8); for (let i = 0; i < n; i++) { const a = i / n * PI * 2; b.add(cyl(0.07, 0.1, 0.4, 6), c.trunk, [Math.cos(a) * r, 0.2, Math.sin(a) * r]).glow(sph(0.13, 7, 5), c.trim, [Math.cos(a) * r, 0.48, Math.sin(a) * r]); } }
/* 줄무늬 천막 가게 */
function tent(b, c, q, colors) {
  const m = pickOf(colors, q[2]); for (const s of [-1, 1]) for (const e of [-1, 1]) b.add(cyl(0.04, 0.05, 1.3, 5), c.trunk, [s * 0.7, 0.6, e * 0.4]);
  for (let i = 0; i < 5; i++) b.add(box(0.33, 0.07, 1.15), i % 2 ? '#fff6e0' : m, [-0.66 + i * 0.33, 1.32, 0.05], [0.22, 0, 0]);
  b.add(box(1.4, 0.42, 0.45), c.trunk, [0, 0.24, 0.25]); for (let i = 0; i < 5; i++) b.add(ico(0.13), ['#ff7a3a', '#7cbf3f', '#e23b30', '#ffd84d'][i % 4], [-0.52 + i * 0.26, 0.52, 0.25]);
}
export function cart(b, c) { b.add(box(1.2, 0.4, 0.75), c.trunk, [0, 0.55, 0]).add(box(1.05, 0.14, 0.6), '#e0b647', [0, 0.78, 0]); for (const e of [-1, 1]) b.add(cyl(0.34, 0.34, 0.08, 10), '#5a3a26', [0, 0.34, e * 0.44], [PI / 2, 0, 0]).add(cyl(0.035, 0.035, 0.9, 5), c.trunk, [0.95, 0.5, e * 0.28], [0, 0, 1.35]); }
/* 옥상 난간이 있는 흙벽돌집 */
function mud(b, c, q) {
  const w = q[1] < 0.5 ? c.wall : '#e0b98a'; b.add(box(1.8, 1.25, 1.4), w, [0, 0.62, 0]).add(box(1.92, 0.16, 1.52), c.trim, [0, 1.3, 0]).add(box(0.46, 0.8, 0.06), '#5a3a26', [0.35, 0.4, 0.71]).add(box(0.3, 0.26, 0.06), '#5a3a26', [-0.45, 0.8, 0.71]);
  for (let i = 0; i < 4; i++) b.add(cyl(0.05, 0.05, 0.2, 5), c.trunk, [-0.66 + i * 0.44, 1.12, 0.78], [PI / 2, 0, 0]);
}
/* 섬 뒤쪽을 따라 도는 성벽. 앞쪽은 터를 가리므로 세우지 않는다 */
function wallArc(b, c, L) {
  const r = L.R - 1.5, n = Math.round(r * 1.5), a0 = -PI * 0.93, a1 = -PI * 0.07;
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * i / n; b.at(Math.cos(a) * r, 0, Math.sin(a) * r, -a - PI / 2); const seg = r * (a1 - a0) / n;
    if (i % 9 === 0) { b.add(cyl(0.95, 1.1, 3, 10), c.wall, [0, 1.5, 0]).add(cyl(1.12, 1.12, 0.3, 10), '#a39d90', [0, 2.95, 0]).add(cone(1.15, 1.5, 10), c.roof, [0, 3.85, 0]); b.glow(box(0.2, 0.42, 0.06), '#ffe0a0', [0, 2, 1.02]); }
    else { b.add(box(1, 1.7, 0.7), c.wall, [0, 0.85, 0], [0, 0, 0], [seg * 1.08, 1, 1]); if (i % 2) b.add(box(0.5, 0.35, 0.7), '#a39d90', [0, 1.86, 0]); }
  }
  b.at();
}

/* ── 시대별 마을 ──
   house 집, back 뒤쪽에만 서는 큰 건물, prop 집 사이 소품: [그리는 함수, 높이]
   tree [함수, 비율], town 집의 비율, wood 가장자리 숲의 비율, park 마을 안 나무의 비율, props 소품의 비율 */
const KITS = [
  { /* 석기: 울창한 숲속의 움막 */
    town: 0.24, wood: 0.97, park: 0.5, props: 0.05, tree: [broad, broad, broad, broad, broad, bush, spike, rock],
    house: [[(b, c) => hall(b, c, 0, 0, 0, 1.7, 1.4, 0.8), 2.4], [(b, c) => {   // 통나무에 기댄 가죽 천막
      b.add(gable(), '#c49a68', [0, 0.65, 0], [0, 0, 0], [1.8, 1.3, 1.7]).add(gable(), '#3b2a1c', [0, 0.45, 0.6], [0, 0, 0], [0.8, 0.9, 0.55]); for (const s of [-1, 1]) b.add(cyl(0.05, 0.05, 1.9, 5), c.trunk, [s * 0.38, 0.8, 0.88], [0, 0, s * 0.72]);
    }, 1.8]],
    back: [[(b, c) => { for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + 0.3; b.add(box(0.5, 1.8, 0.35), i % 2 ? '#a59c8a' : '#8f877a', [Math.cos(a) * 1.3, 0.85, Math.sin(a) * 1.1], [0, -a, 0.05 * (i - 2)]); } b.add(box(1.7, 0.32, 0.45), '#a59c8a', [0, 1.9, -1], [0, 0.1, 0.04]); }, 2.2]],
    prop: [[(b) => { for (let i = 0; i < 3; i++) b.add(cyl(0.08, 0.08, 1, 5), '#6d4a30', [0, 0.12, 0], [PI / 2, 0, i * 1.05]); b.glow(cone(0.24, 0.7, 6), '#ff9a2b', [0, 0.5, 0]).glow(cone(0.13, 0.42, 5), '#ffe27a', [0, 0.45, 0.12]); smokeAt(b, 0, 0.9, 0); for (let i = 0; i < 7; i++) b.add(ico(0.14), '#8f877a', [Math.cos(i * 0.9) * 0.62, 0.06, Math.sin(i * 0.9) * 0.62]); }, 0.9],
      [(b, c) => { for (const s of [-1, 1]) b.add(cyl(0.05, 0.06, 1.3, 5), c.trunk, [s * 0.7, 0.6, 0]); b.add(cyl(0.04, 0.04, 1.6, 5), c.trunk, [0, 1.2, 0], [0, 0, PI / 2]).add(box(0.8, 0.8, 0.05), '#b9824a', [0, 0.75, 0]); }, 1.3]],
  },
  { /* 농경: 초가마을과 밭 */
    town: 0.5, wood: 0.8, park: 0.2, props: 0.2, tree: [broad, broad, broad, broad, bush, rock],
    house: [[(b, c, q) => { hall(b, c, 1, 0, 0, 1.9, 1.3, 1.05); if (q[2] < 0.3) smokeAt(b, 0.4, 1.9, 0); }, 2.1], [(b, c) => { hall(b, c, 1, -0.25, 0, 1.5, 1.2, 0.95); for (let i = 0; i < 5; i++) b.add(cyl(0.05, 0.05, 0.6, 5), c.trim, [-1 + i * 0.55, 0.28, 1.2]); b.add(box(2.4, 0.07, 0.06), c.trim, [0.05, 0.42, 1.2]); b.add(cyl(0.22, 0.17, 0.42, 9), '#9a5a38', [0.95, 0.2, 0.6]).add(cyl(0.16, 0.13, 0.32, 9), '#b26d45', [1.2, 0.16, 0.85]); }, 2]],
    back: [[(b, c) => { for (const s of [-1, 1]) for (const e of [-1, 1]) b.add(cyl(0.09, 0.1, 1.2, 6), c.trunk, [s * 0.8, 0.6, e * 0.55]); b.add(box(2, 1, 1.5), c.wall, [0, 1.6, 0]).add(gable(), c.roof, [0, 2.6, 0], [0, 0, 0], [2.6, 1.1, 2]).add(box(0.5, 0.65, 0.08), c.trim, [0, 1.5, 0.76]); for (let i = 0; i < 4; i++) b.add(box(0.5, 0.06, 0.1), c.trunk, [0, 0.2 + i * 0.27, 1.15 - i * 0.1]); }, 3.2]],
    prop: [[(b, c) => { b.add(cyl(0.5, 0.55, 0.5, 10), '#a59c8a', [0, 0.25, 0]).add(cyl(0.38, 0.38, 0.06, 10), '#3f97c9', [0, 0.5, 0]); for (const s of [-1, 1]) b.add(cyl(0.05, 0.05, 1.2, 5), c.trunk, [s * 0.45, 0.8, 0]); b.add(gable(), c.roof, [0, 1.55, 0], [0, PI / 2, 0], [0.9, 0.4, 1.3]); }, 1.7],
      [(b) => { b.add(cone(0.65, 1.2, 9), '#e0b647', [0, 0.6, 0]).add(cyl(0.05, 0.05, 1.5, 5), '#8a5d38', [0, 0.8, 0]); }, 1.5],
      [(b) => { b.add(box(1.8, 0.08, 1.5), '#8a5f3b', [0, 0.05, 0]); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) b.add(cone(0.12, 0.45, 5), r % 2 ? '#e3b83f' : '#7cbf3f', [-0.66 + i * 0.44, 0.3, -0.48 + r * 0.48]); }, 0.6],
      [(b, c) => { for (const s of [-1, 0, 1]) b.add(cyl(0.05, 0.06, 0.7, 5), c.trunk, [s * 0.75, 0.33, 0]); for (const y of [0.25, 0.5]) b.add(box(1.7, 0.07, 0.06), c.trunk, [0, y, 0.03]); }, 0.7]],
  },
  { /* 청동기: 흙벽돌집과 시장, 뒤쪽 언덕의 신전 */
    town: 0.6, wood: 0.55, park: 0.16, props: 0.22, tree: [cypress, cypress, cypress, bush, rock],
    house: [[(b, c, q) => mud(b, c, q, 1), 1.9], [(b, c, q) => { mud(b, c, q, 1); b.add(box(1, 0.75, 0.95), '#e0b98a', [-0.3, 1.75, -0.1]).add(box(1.1, 0.12, 1.05), c.trim, [-0.3, 2.15, -0.1]).add(box(0.24, 0.3, 0.06), '#5a3a26', [-0.3, 1.75, 0.4]); }, 2.4], [(b, c) => hall(b, c, 2, 0, 0, 1.8, 1.3, 1), 2.2]],
    back: [[(b, c) => { b.add(box(3, 0.3, 2.3), c.trim, [0, 0.15, 0]).add(box(2.6, 0.3, 1.9), '#efe0c4', [0, 0.42, 0]); b.add(box(1.5, 1.6, 1), c.wall, [0, 1.35, -0.1]); for (let i = 0; i < 4; i++) for (const e of [-1, 1]) b.add(cyl(0.12, 0.14, 1.6, 8), '#fbf3e2', [-0.99 + i * 0.66, 1.35, e * 0.72]); b.add(box(2.5, 0.18, 1.85), c.trim, [0, 2.22, 0]).add(gable(), c.roof, [0, 2.7, 0], [0, 0, 0], [2.6, 0.8, 1.95]); }, 3.2]],
    prop: [[(b, c, q) => tent(b, c, q, ['#e5674b', '#f2c94c', '#3f8f7d']), 1.6], [(b) => { for (const [x, z, k, q] of [[0, 0, 1, '#b8683c'], [0.45, 0.2, 0.75, '#d08a52'], [-0.4, 0.25, 0.65, '#9a5230']]) b.add(sph(0.26, 9, 7), q, [x, 0.3 * k, z], [0, 0, 0], [k, 1.25 * k, k]).add(cyl(0.12, 0.09, 0.2, 8), q, [x, 0.66 * k, z], [0, 0, 0], k); }, 0.8],
      [(b) => { b.add(cyl(0.24, 0.28, 1.1, 9), '#fbf3e2', [0, 0.55, 0]).add(box(0.7, 0.14, 0.7), '#fbf3e2', [0, 0.07, 0]).add(cyl(0.24, 0.24, 0.9, 9), '#efe0c4', [0.75, 0.24, 0.3], [PI / 2, 0, 0.8]); }, 1.2]],
  },
  { /* 중세: 나무집과 장터, 뒤쪽을 감싼 성벽 */
    town: 0.66, wood: 0.75, park: 0.16, props: 0.18, tree: [pine, pine, pine, pine, bush],
    house: [[(b, c, q) => { hall(b, c, 3, 0, 0, 1.6, 1.3, 1); if (q[2] < 0.35) smokeAt(b, 0.5, 2.8, -0.2); }, 2.6], [(b, c, q) => {   // 2층이 튀어나온 집
      const roof = q[2] < 0.5 ? c.roof : '#5a7ba6'; b.add(box(1.4, 0.95, 1.2), c.wall, [0, 0.48, 0]).add(box(1.65, 0.85, 1.4), '#e9dfc8', [0, 1.35, 0.05]); for (const s of [-1, 0, 1]) b.add(box(0.1, 0.85, 0.06), c.trunk, [s * 0.76, 1.35, 0.77]); b.add(box(1.65, 0.1, 0.06), c.trunk, [0, 0.95, 0.77]).add(gable(), roof, [0, 2.3, 0.05], [0, PI / 2, 0], [1.75, 1.1, 1.85]); b.add(box(0.45, 0.7, 0.06), c.trunk, [0, 0.35, 0.62]); for (const s of [-1, 1]) b.glow(box(0.3, 0.32, 0.06), '#ffe0a0', [s * 0.38, 1.38, 0.77]);
    }, 2.9]],
    back: [[(b, c) => { b.add(box(1.5, 1.7, 2.3), c.wall, [0, 0.85, 0]).add(gable(), c.roof, [0, 2.2, 0], [0, 0, 0], [1.75, 1, 2.45]); b.add(box(0.95, 3, 0.95), c.wall, [0, 1.5, 1.1]).add(cone(0.78, 1.9, 4), c.roof, [0, 3.9, 1.1], [0, PI / 4, 0]); b.add(cyl(0.3, 0.3, 0.06, 14), '#ffe27a', [0, 2.4, 1.6], [PI / 2, 0, 0]).add(box(0.42, 0.75, 0.06), c.trunk, [0, 0.38, 1.6]); }, 4.8]],
    prop: [[(b, c, q) => tent(b, c, q, ['#d8432f', '#5a7ba6', '#f2c94c']), 1.6], [(b, c) => cart(b, c), 1], [(b) => { for (const [x, z] of [[0, 0], [0.5, 0.1], [0.24, 0.45]]) b.add(cyl(0.22, 0.22, 0.55, 9), '#9a6b3f', [x, 0.28, z]).add(cyl(0.235, 0.235, 0.07, 9), '#5c6068', [x, 0.32, z]); }, 0.6]],
    extra: wallArc,
  },
  { /* 산업: 알록달록한 판자촌, 뒤쪽은 공장 */
    town: 0.9, wood: 0.34, park: 0.04, props: 0.5, tree: [broad, broad, bush, rock],
    house: [[(b, c, q) => shack(b, c, q), 1.9], [(b, c, q) => shack(b, c, q), 1.9], [(b, c, q) => { shack(b, c, q); b.add(box(1.05, 0.85, 0.95), pickOf(PLANK, q[3]), [0.2, 1.85, -0.1], [0, 0.12, 0.03]).add(box(1.35, 0.07, 1.25), pickOf(TIN, q[1]), [0.2, 2.34, -0.05], [0.14, 0.12, 0.05]); b.glow(box(0.3, 0.3, 0.05), '#ffd98a', [0.2, 1.9, 0.4], [0, 0.12, 0]); }, 2.7]],
    back: [[(b, c) => hall(b, c, 4, 0, 0, 2.7, 1.7, 1.8), 4.6], [(b) => { b.add(cyl(0.42, 0.62, 4.4, 10), '#a8553c', [0, 2.2, 0]).add(cyl(0.47, 0.47, 0.3, 10), '#f3e6cf', [0, 3.6, 0]).add(cyl(0.5, 0.5, 0.22, 10), '#4e4a4a', [0, 4.4, 0]); smokeAt(b, 0, 4.6, 0); b.add(box(1.9, 1.1, 1.4), '#8f4a35', [0.5, 0.55, 0.6]).add(box(2.05, 0.14, 1.55), '#4e4a4a', [0.5, 1.15, 0.6]); }, 4.6]],
    prop: [[(b, c, q) => {   // 빨랫줄
      for (const s of [-1, 1]) b.add(cyl(0.04, 0.05, 1.5, 5), c.trunk, [s * 0.95, 0.72, 0]); b.add(box(1.9, 0.025, 0.025), '#fff6e0', [0, 1.4, 0]); for (let i = 0; i < 4; i++) b.add(box(0.34, i % 2 ? 0.44 : 0.56, 0.03), ['#fffaf0', '#7fb6d9', '#e5674b', '#f2c94c', '#8fc27a'][(i + Math.floor(q[2] * 5)) % 5], [-0.65 + i * 0.43, i % 2 ? 1.17 : 1.11, 0], [0, 0, (i % 2 - 0.5) * 0.1]);
    }, 1.5], [(b, c, q) => shack(b, c, q, 0.72), 1.5], [(b, c, q) => shack(b, c, q, 0.72), 1.5], [(b) => { for (const [x, y, z] of [[0, 0.22, 0], [0.5, 0.22, 0.1], [0.22, 0.64, 0.05]]) b.add(box(0.42, 0.42, 0.42), y > 0.5 ? '#c98d55' : '#a9764a', [x, y, z], [0, x, 0]); b.add(cyl(0.2, 0.2, 0.55, 9), '#4a7f8f', [-0.45, 0.28, 0.1]); }, 0.9],
      [(b, c) => { for (const s of [-1, 1]) for (const e of [-1, 1]) b.add(cyl(0.05, 0.05, 1.1, 5), c.trunk, [s * 0.35, 0.55, e * 0.35]); b.add(cyl(0.52, 0.52, 0.8, 10), '#a9764a', [0, 1.45, 0]).add(cone(0.6, 0.35, 10), '#5c6068', [0, 2, 0]); }, 2.2]],
  },
  { /* 현대: 주택가와 상가, 공원, 뒤쪽 아파트 */
    town: 0.74, wood: 0.62, park: 0.22, props: 0.17, tree: [broad, broad, broad, bush],
    house: [[villa, 2.1], [villa, 2.1], [(b, c, q) => {   // 2층 상가
      const m = pickOf(['#ff8a5c', '#4a9fd8', '#5cb85c', '#e2589a'], q[2]); b.add(box(1.9, 1.9, 1.4), pickOf(['#f7efe2', '#e9eef3', '#ffe9cf'], q[1]), [0, 0.95, 0]).add(box(2, 0.12, 1.5), '#8d949c', [0, 1.95, 0]); b.add(box(1.6, 0.62, 0.05), '#7cc8f5', [0, 0.42, 0.71]).add(box(1.9, 0.08, 0.5), m, [0, 0.88, 0.9], [0.25, 0, 0]).add(box(1.5, 0.3, 0.08), m, [0, 1.14, 0.73]); for (const x of [-0.5, 0.5]) b.add(box(0.5, 0.36, 0.05), '#7cc8f5', [x, 1.57, 0.71]);
    }, 2.1]],
    back: [[apartment, 6], [apartment, 6], [(b, c, q) => {   // 유리 고층
      b.add(box(1.7, 6.4, 1.5), '#6fb4e0', [0, 3.2, 0]); for (let i = 0; i < 8; i++) b.add(box(1.76, 0.1, 1.56), '#e9eef3', [0, 0.8 + i * 0.78, 0]); for (const x of [-0.42, 0.42]) b.add(box(0.07, 6.3, 0.05), '#e9eef3', [x, 3.2, 0.77]); b.add(cyl(0.04, 0.05, 1.2, 5), '#8f959b', [0, 7, 0]).glow(sph(0.1, 7, 5), '#ff5c5c', [0, 7.6, 0]);
    }, 7.6]],
    prop: [[(b) => { b.add(cyl(0.05, 0.08, 2.1, 6), '#59636e', [0, 1.05, 0]).add(box(0.6, 0.06, 0.08), '#59636e', [0.25, 2.1, 0]).glow(sph(0.15, 8, 6), '#fff3b0', [0.5, 2, 0]); }, 2.2], [(b) => { b.add(box(1.1, 0.08, 0.4), '#b9793f', [0, 0.34, 0]).add(box(1.1, 0.36, 0.07), '#b9793f', [0, 0.6, -0.2]); for (const s of [-1, 1]) b.add(box(0.08, 0.32, 0.36), '#59636e', [s * 0.42, 0.16, 0]); }, 0.8],
      [(b) => { b.add(box(1.4, 0.05, 1), '#f2d58a', [0, 0.04, 0]).add(box(0.09, 0.9, 0.09), '#e2589a', [-0.45, 0.45, 0]).add(box(0.5, 0.07, 0.4), '#e2589a', [-0.45, 0.85, 0]).add(box(0.95, 0.06, 0.36), '#ffce3a', [0.15, 0.48, 0], [0, 0, -0.72]); }, 1], [(b, c) => car(b, c, '#e5674b'), 0.8]],
    extra: avenue,
  },
  { /* 우주: 캡슐 주거지와 온실 */
    town: 0.66, wood: 0.5, park: 0.08, props: 0.24, tree: [crystal, crystal, crater, rock],
    house: [[(b, c, q) => {   // 눕힌 캡슐
      const m = pickOf([c.trim, '#ff9d6a', '#b58cff', '#ffce3a'], q[2]); b.add(capsule(0.62, 1.1, 12), c.wall, [0, 0.75, 0], [0, 0, PI / 2]); for (const x of [-0.5, 0.5]) b.add(torus(0.63, 0.05, 18), m, [x, 0.75, 0], [0, PI / 2, 0]).add(box(0.14, 0.3, 1), '#8a93b5', [x, 0.12, 0]); for (const x of [-0.75, 0.75]) b.glow(sph(0.2, 10, 7), '#9fe9ff', [x, 0.85, 0.5]); b.add(box(0.5, 0.75, 0.1), m, [0, 0.55, 0.6]).glow(box(0.3, 0.2, 0.04), '#fff3b0', [0, 0.75, 0.66]);
    }, 1.5], [(b, c) => hall(b, c, 6, 0, 0, 1.8, 1.4, 1.1), 2.2], [greenhouse, 1.8]],
    back: [[(b, c) => { b.add(cyl(0.55, 0.8, 4, 12), c.wall, [0, 2, 0]); for (const y of [1.2, 2.3, 3.4]) b.glow(torus(0.68, 0.06, 24), c.trim, [0, y, 0], [PI / 2, 0, 0]); b.add(cyl(1.5, 0.7, 0.7, 16), '#cfd6ea', [0, 4.2, 0]).add(dome(1.45, 18, 7), c.roof, [0, 4.5, 0]); for (let i = 0; i < 6; i++) b.glow(sph(0.14, 7, 5), '#fff3b0', [Math.cos(i) * 1.32, 4.35, Math.sin(i) * 1.32]); }, 6],
      [(b, c) => { b.add(cyl(0.5, 0.55, 3.4, 12), '#f4f6ff', [0, 2.2, 0]).add(cone(0.5, 1.2, 12), '#ff6b6b', [0, 4.5, 0]).glow(sph(0.24, 10, 7), '#9fe9ff', [0, 3.1, 0.42]); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5; b.add(box(0.1, 1.1, 0.7), '#ff6b6b', [Math.sin(a) * 0.7, 0.9, Math.cos(a) * 0.7], [0, a, 0]); } b.add(cyl(1.2, 1.3, 0.2, 16), '#8a93b5', [0, 0.1, 0]).add(box(0.2, 3.4, 0.2), '#ffce3a', [-1.05, 1.7, 0]).add(box(0.8, 0.1, 0.16), '#ffce3a', [-0.7, 2.8, 0]); }, 5.2]],
    prop: [[(b, c) => { b.add(cyl(0.05, 0.08, 1.2, 6), '#8a93b5', [0, 0.6, 0]).add(cone(0.6, 0.32, 14), c.wall, [0, 1.35, 0.1], [2.4, 0, 0]).glow(sph(0.09, 7, 5), '#ff5c5c', [0, 1.6, 0.35]); }, 1.8], [(b) => { for (const s of [-1, 1]) { b.add(box(0.75, 0.05, 0.9), '#2f4fae', [s * 0.42, 0.65, 0], [0.5, 0, 0]).add(box(0.77, 0.03, 0.05), '#cfd6ea', [s * 0.42, 0.68, 0], [0.5, 0, 0]); } b.add(cyl(0.05, 0.05, 0.65, 5), '#8a93b5', [0, 0.32, 0]); }, 1],
      [(b, c) => { b.add(cyl(0.05, 0.07, 1.1, 6), '#8a93b5', [0, 0.55, 0]).glow(torus(0.26, 0.05, 16), c.trim, [0, 1.35, 0]); }, 1.6]],
    extra: beacons,
  },
];
/* 은하: 땅에서 살짝 떠 있는 집과 탑. 모양은 단계마다 달라지는 hall을 쓰고 색은 palette가 정한다 */
const GALAXY = {
  town: 0.66, wood: 0.62, park: 0.12, props: 0.2, tree: [glowTree, glowTree, crystal, crystal, crater],
  house: [[(b, c, q, era) => { pad(b, c, 0.95); lifted(b, 0.45, () => hall(b, c, era, 0, 0, 1.8, 1.4, 1)); }, 2.6], [(b, c, q) => { pad(b, c, 0.8); const m = q[2] < 0.5 ? c.roof : c.wall; b.add(sph(0.72, 14, 9), m, [0, 1.2, 0], [0, 0, 0], [1, 0.85, 1]).glow(torus(0.86, 0.045, 26), c.trim, [0, 1.2, 0], [1.35, q[1], 0]).glow(cyl(0.2, 0.2, 0.05, 12), '#ffffff', [0, 1.25, 0.7], [PI / 2, 0, 0]); }, 2]],
  back: [[(b, c) => { pad(b, c, 1.2); for (let i = 0; i < 4; i++) { const k = 1 - i * 0.2; b.add(cyl(0.8, 0.95, 1, 6), i % 2 ? c.roof : c.wall, [0, 1.1 + i * 1.25, 0], [0, i * 0.5, 0], [k, 1, k]).glow(cyl(0.9, 0.9, 0.08, 6), c.trim, [0, 1.72 + i * 1.25, 0], [0, i * 0.5, 0], [k, 1, k]); } b.glow(ico(0.35), '#ffffff', [0, 6.1, 0], [0, 0, 0], [0.8, 1.6, 0.8]); }, 6.6],
    [(b, c) => { b.add(torus(1.7, 0.2, 30), c.trunk, [0, 2, 0]).glow(torus(1.45, 0.05, 30), c.trim, [0, 2, 0]).glow(cyl(1.42, 1.42, 0.04, 28), c.leaf, [0, 2, -0.05], [PI / 2, 0, 0]).add(box(2.2, 0.35, 1), c.roof, [0, 0.17, 0]); }, 3.9]],
  prop: [[(b, c) => { b.add(cyl(0.05, 0.09, 1.2, 6), c.trunk, [0, 0.6, 0]).glow(ico(0.24), c.trim, [0, 1.45, 0], [0, 0, 0], [1, 1.4, 1]); }, 1.8], [(b, c) => { for (const [x, y, k] of [[0, 0.9, 1], [0.55, 1.3, 0.6], [-0.5, 1.15, 0.5]]) b.add(box(0.5, 0.5, 0.5), k > 0.9 ? c.wall : c.roof, [x, y, 0], [0.6, 0.7 + x, 0.3], k); }, 1.8]],
  extra: beacons,
};
export const kitOf = era => KITS[era] || GALAXY;
const ROW = [0, 0, 0, 0.12, -0.12, 0.25, -0.25];              // 집은 대체로 앞을 보고 조금씩만 비스듬하다

/* L: { R 섬 반지름, ring 둥근 길, free(x, z, r) 비어 있는지, room(x, z, w) 뒤의 터를 가리지 않는 최대 높이 } */
export function drawScenery(b, c, era, grow, L) {
  const kit = kitOf(era);
  smokes.length = 0; const used = [], town = Math.min(0.96, kit.town + grow * 0.03);
  const draw = ([f, h], s, k) => { const top = L.room(s.x, s.z, 1.1), z = Math.min(k, top / h); if (z < 0.62) return false; b.at(s.x, 0, s.z, pickOf(ROW, s.q[3]), z); f(b, c, s.q, era); b.at(); return true; };
  for (const s of HOUSES) {
    if (s.d > L.R - 2.2 || !L.free(s.x, s.z, 1.15)) continue;
    const out = Math.max(0, s.d - L.ring) / (L.R - L.ring), far = s.z < -L.ring * 0.55 && s.d > L.ring;   // 뒤쪽 바깥은 가릴 것이 없다
    if (far && kit.back && s.q[2] < 0.2 && s.d < L.R - 3) { if (draw(pickOf(kit.back, s.q[1]), s, 1.15)) used.push(s); continue; }
    if (s.q[0] < town * (1 - out * 0.7) && draw(pickOf(kit.house, s.q[1]), s, 0.92 + s.q[2] * 0.25)) used.push(s);
  }
  for (const s of TREES) {
    if (s.d > L.R - (kit.extra === wallArc && s.z < 0 ? 2.8 : 0.9) || !L.free(s.x, s.z, 0.6) || used.some(u => Math.abs(u.x - s.x) < 1.9 && Math.abs(u.z - s.z) < 1.7)) continue;
    const edge = s.d > L.ring + 1.5, top = L.room(s.x, s.z, 0.8);
    if (!edge && s.q[0] < kit.props) { draw(pickOf(kit.prop, s.q[1]), s, 1); continue; }
    if (s.q[0] > (edge ? kit.wood : kit.props + kit.park)) continue;
    const k = Math.min(0.75 + s.q[1] * 0.55, top / 2.4); if (k < 0.3) continue;
    b.at(s.x, 0, s.z, s.q[3] * 6, k); pickOf(kit.tree, s.q[2] * 0.999)(b, c, s.q); b.at();
  }
  kit.extra?.(b, c, L);
}
