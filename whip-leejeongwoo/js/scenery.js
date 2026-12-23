/* 외곽 장식: 내가 짓지 않은 집, 나무, 소품. 자리와 모양을 미리 정해 두고 터와 길에 겹치는 것만 뺀다.
   그래서 도시를 넓혀도 남은 집은 그대로 있다. 누를 수 없고 생산량에 영향이 없다 */
import { box, sph, cyl, cone, ico, torus, gable } from './gfx.js';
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
const pickOf = (l, r) => l[Math.floor(r * l.length) % l.length];

/* ── 나무와 바위 ── 원점에 그린다. q는 0~1 난수 */
const broad = (b, c, q) => { b.add(cyl(0.13, 0.2, 1, 6), c.trunk, [0, 0.5, 0]).add(ico(0.95), c.leaf, [0, 1.6, 0], [q[2] * 6, q[3] * 6, 0]).add(ico(0.6), c.leaf, [0.5, 1.25, 0.3], [q[3] * 6, 0, 0]); };
const rock = (b, c, q) => { b.add(ico(0.55), c.edge, [0, 0.2, 0], [q[2] * 6, q[3] * 6, 0], [1.2, 0.8, 1]); };
const spike = (b, c, q) => { b.add(cone(0.5, 1.9, 5), '#a59c8a', [0, 0.8, 0], [0, q[2] * 6, 0.12]).add(cone(0.32, 1, 5), '#8f877a', [0.5, 0.4, 0.2], [0, q[3] * 6, -0.2]); };
const bush = (b, c, q) => { for (const [x, z, r] of [[0, 0, 1], [0.5, 0.15, 0.7], [-0.4, 0.2, 0.75]]) b.add(ico(0.45), c.leaf, [x, 0.3 * r, z], [q[2] * 6, x * 5, 0], r); };

const cypress = (b, c, q) => { b.add(cyl(0.12, 0.16, 0.7, 6), c.trunk, [0, 0.3, 0]).add(sph(0.5, 7, 6), c.leaf, [0, 1.6, 0], [0, 0, 0], [0.8, 2.5, 0.8]); };
const pine = (b, c) => { b.add(cyl(0.12, 0.16, 0.8, 6), c.trunk, [0, 0.4, 0]); for (let j = 0; j < 3; j++) b.add(cone(0.95 - j * 0.24, 1.1, 7), c.leaf, [0, 1.1 + j * 0.62, 0], [0, j, 0]); };

/* ── 여러 시대가 함께 쓰는 소품 ── */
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
    prop: [[(b) => { for (let i = 0; i < 3; i++) b.add(cyl(0.08, 0.08, 1, 5), '#6d4a30', [0, 0.12, 0], [PI / 2, 0, i * 1.05]); b.glow(cone(0.24, 0.7, 6), '#ff9a2b', [0, 0.5, 0]).glow(cone(0.13, 0.42, 5), '#ffe27a', [0, 0.45, 0.12]); for (let i = 0; i < 7; i++) b.add(ico(0.14), '#8f877a', [Math.cos(i * 0.9) * 0.62, 0.06, Math.sin(i * 0.9) * 0.62]); }, 0.9],
      [(b, c) => { for (const s of [-1, 1]) b.add(cyl(0.05, 0.06, 1.3, 5), c.trunk, [s * 0.7, 0.6, 0]); b.add(cyl(0.04, 0.04, 1.6, 5), c.trunk, [0, 1.2, 0], [0, 0, PI / 2]).add(box(0.8, 0.8, 0.05), '#b9824a', [0, 0.75, 0]); }, 1.3]],
  },
  { /* 농경: 초가마을과 밭 */
    town: 0.5, wood: 0.8, park: 0.2, props: 0.2, tree: [broad, broad, broad, broad, bush, rock],
    house: [[(b, c) => hall(b, c, 1, 0, 0, 1.9, 1.3, 1.05), 2.1], [(b, c) => { hall(b, c, 1, -0.25, 0, 1.5, 1.2, 0.95); for (let i = 0; i < 5; i++) b.add(cyl(0.05, 0.05, 0.6, 5), c.trim, [-1 + i * 0.55, 0.28, 1.2]); b.add(box(2.4, 0.07, 0.06), c.trim, [0.05, 0.42, 1.2]); b.add(cyl(0.22, 0.17, 0.42, 9), '#9a5a38', [0.95, 0.2, 0.6]).add(cyl(0.16, 0.13, 0.32, 9), '#b26d45', [1.2, 0.16, 0.85]); }, 2]],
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
    house: [[(b, c) => hall(b, c, 3, 0, 0, 1.6, 1.3, 1), 2.6], [(b, c, q) => {   // 2층이 튀어나온 집
      const roof = q[2] < 0.5 ? c.roof : '#5a7ba6'; b.add(box(1.4, 0.95, 1.2), c.wall, [0, 0.48, 0]).add(box(1.65, 0.85, 1.4), '#e9dfc8', [0, 1.35, 0.05]); for (const s of [-1, 0, 1]) b.add(box(0.1, 0.85, 0.06), c.trunk, [s * 0.76, 1.35, 0.77]); b.add(box(1.65, 0.1, 0.06), c.trunk, [0, 0.95, 0.77]).add(gable(), roof, [0, 2.3, 0.05], [0, PI / 2, 0], [1.75, 1.1, 1.85]); b.add(box(0.45, 0.7, 0.06), c.trunk, [0, 0.35, 0.62]); for (const s of [-1, 1]) b.glow(box(0.3, 0.32, 0.06), '#ffe0a0', [s * 0.38, 1.38, 0.77]);
    }, 2.9]],
    back: [[(b, c) => { b.add(box(1.5, 1.7, 2.3), c.wall, [0, 0.85, 0]).add(gable(), c.roof, [0, 2.2, 0], [0, 0, 0], [1.75, 1, 2.45]); b.add(box(0.95, 3, 0.95), c.wall, [0, 1.5, 1.1]).add(cone(0.78, 1.9, 4), c.roof, [0, 3.9, 1.1], [0, PI / 4, 0]); b.add(cyl(0.3, 0.3, 0.06, 14), '#ffe27a', [0, 2.4, 1.6], [PI / 2, 0, 0]).add(box(0.42, 0.75, 0.06), c.trunk, [0, 0.38, 1.6]); }, 4.8]],
    prop: [[(b, c, q) => tent(b, c, q, ['#d8432f', '#5a7ba6', '#f2c94c']), 1.6], [(b, c) => cart(b, c), 1], [(b) => { for (const [x, z] of [[0, 0], [0.5, 0.1], [0.24, 0.45]]) b.add(cyl(0.22, 0.22, 0.55, 9), '#9a6b3f', [x, 0.28, z]).add(cyl(0.235, 0.235, 0.07, 9), '#5c6068', [x, 0.32, z]); }, 0.6]],
    extra: wallArc,
  },
];
const ROW = [0, 0, 0, 0.12, -0.12, 0.25, -0.25];              // 집은 대체로 앞을 보고 조금씩만 비스듬하다

/* L: { R 섬 반지름, ring 둥근 길, free(x, z, r) 비어 있는지, room(x, z, w) 뒤의 터를 가리지 않는 최대 높이 } */
export function drawScenery(b, c, era, grow, L) {
  const kit = KITS[era]; if (!kit) return plain(b, c, era, grow, L);
  const used = [], town = Math.min(0.96, kit.town + grow * 0.03);
  const draw = ([f, h], s, k) => { const top = L.room(s.x, s.z, 1.1), z = Math.min(k, top / h); if (z < 0.62) return false; b.at(s.x, 0, s.z, pickOf(ROW, s.q[3]), z); f(b, c, s.q, era); b.at(); return true; };
  for (const s of HOUSES) {
    if (s.d > L.R - 2.2 || !L.free(s.x, s.z, 1.15)) continue;
    const out = Math.max(0, s.d - L.ring) / (L.R - L.ring), far = s.z < -L.ring * 0.55 && s.d > L.ring;   // 뒤쪽 바깥은 가릴 것이 없다
    if (far && kit.back && s.q[2] < 0.2 && s.d < L.R - 3) { if (draw(pickOf(kit.back, s.q[1]), s, 1.15)) used.push(s); continue; }
    if (s.q[0] < town * (1 - out * 0.7) && draw(pickOf(kit.house, s.q[1]), s, 0.92 + s.q[2] * 0.25)) used.push(s);
  }
  for (const s of TREES) {
    if (s.d > L.R - (kit.extra && s.z < 0 ? 2.8 : 0.9) || !L.free(s.x, s.z, 0.6) || used.some(u => Math.abs(u.x - s.x) < 1.9 && Math.abs(u.z - s.z) < 1.7)) continue;
    const edge = s.d > L.ring + 1.5, top = L.room(s.x, s.z, 0.8);
    if (!edge && s.q[0] < kit.props) { draw(pickOf(kit.prop, s.q[1]), s, 1); continue; }
    if (s.q[0] > (edge ? kit.wood : kit.props + kit.park)) continue;
    const k = Math.min(0.75 + s.q[1] * 0.55, top / 2.4); if (k < 0.3) continue;
    b.at(s.x, 0, s.z, s.q[3] * 6, k); pickOf(kit.tree, s.q[2] * 0.999)(b, c, s.q); b.at();
  }
  kit.extra?.(b, c, L);
}
/* 아직 마을을 만들지 않은 시대 */
function plain(b, c, era, grow, L) {
  const used = [], town = Math.min(0.85, 0.12 + era * 0.07 + grow * 0.025);
  for (const s of HOUSES) {
    const near = 1 - Math.max(0, s.d - L.ring) / (L.R - L.ring) * 0.75;
    if (s.q[0] > town * near || s.d > L.R - 2.2 || !L.free(s.x, s.z, 1.15)) continue;
    const top = L.room(s.x, s.z, 1); if (top < 1.6) continue;
    hall(b, c, era, s.x, s.z, 1.9, 1.5, Math.min(1.1, top * 0.5)); used.push(s);
  }
  for (const s of TREES) {
    if (s.d > L.R - 0.9 || !L.free(s.x, s.z, 0.55) || used.some(u => Math.abs(u.x - s.x) < 1.9 && Math.abs(u.z - s.z) < 1.7)) continue;
    const top = L.room(s.x, s.z, 0.6), edge = s.d > L.ring + 1; if (s.q[0] > (edge ? 0.8 : 0.5)) continue;
    deco(b, c, seeded(s.id * 71 + 13), s.id, s.x, s.z, Math.min(0.75 + s.q[1] * 0.55, top / 2.6));
  }
}
function deco(b, c, R, i, x, z, h) {
  const kind = c.deco;
  if (i % 5 === 4) b.add(ico(0.55), c.edge, [x, 0.25, z], [R() * 3, R() * 3, 0], [h * 1.2, h * 0.8, h]);
  else if (kind === 'cypress' || kind === 'pine') {
    b.add(cyl(0.12, 0.16, 0.8, 6), c.trunk, [x, 0.4 * h, z], [0, 0, 0], h);
    if (kind === 'pine') for (let j = 0; j < 3; j++) b.add(cone(0.95 - j * 0.24, 1.1, 7), c.leaf, [x, (1.1 + j * 0.62) * h, z], [0, j, 0], h);
    else b.add(sph(0.5, 7, 6), c.leaf, [x, 1.8 * h, z], [0, 0, 0], [h * 0.9, h * 2.6, h * 0.9]);
  } else if (kind === 'crater') {
    if (i % 3) { b.add(cone(0.35, 1.7, 5), i % 2 ? c.leaf : c.trim, [x, 0.7 * h, z], [0.2 * (R() - 0.5), R() * 3, 0.3 * (R() - 0.5)], h); b.add(cone(0.22, 1, 5), c.roof, [x + 0.35 * h, 0.4 * h, z + 0.1], [0, 0, -0.35], h); }
    else b.add(torus(0.7, 0.22, 10), c.edge, [x, 0, z], [PI / 2, 0, 0], h);
  } else if (kind === 'rock' && i % 3 === 0) b.add(cone(0.5, 1.9, 5), '#a59c8a', [x, 0.8 * h, z], [0, R() * 3, 0.12], h);
  else if (kind === 'chimney' && i % 4 === 0) { b.add(cyl(0.28, 0.42, 2.8, 8), c.wall, [x, 1.4 * h, z], [0, 0, 0], h); b.add(cyl(0.34, 0.34, 0.25, 8), c.roof, [x, 2.7 * h, z], [0, 0, 0], h); }
  else if (kind === 'lamp' && i % 4 === 0) { b.add(cyl(0.06, 0.09, 2.6, 6), '#59636e', [x, 1.3, z]); b.glow(sph(0.24, 8, 6), '#fff3b0', [x, 2.65, z]); }
  else {
    b.add(cyl(0.13, 0.2, 1, 6), c.trunk, [x, 0.5 * h, z], [0, 0, 0], h);
    b.add(ico(0.95), c.leaf, [x, 1.6 * h, z], [R() * 3, R() * 3, 0], h); b.add(ico(0.6), c.leaf, [x + 0.5 * h, 1.25 * h, z + 0.3 * h], [R() * 3, 0, 0], h);
  }
}
