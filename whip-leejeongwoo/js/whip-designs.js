/* 채찍 10종의 모양과 연출.
   seg: 줄 마디 하나(+y가 진행 방향, 길이 len). 마디 수는 줄 길이에 맞춰 정해진다. twist(i) 마디 회전, bend 마디 위치 변형
   handle·tip: Builder에 그리고, 따로 움직일 부품은 돌려준다. tier는 0(+0~4), 1(+5~9), 2(+10)
   anim(w, dt): 매 프레임. w.hitT는 때린 뒤 지난 시간(때리기 전에는 -1) */
import { THREE, Builder, box, sph, dome, cyl, cone, capsule, torus, ico, disc } from './gfx.js';
import * as fx from './fx.js';
const PI = Math.PI, Y = new THREE.Vector3(0, 1, 0);
const turn = k => i => new THREE.Quaternion().setFromAxisAngle(Y, i * k);
const part = f => { const b = new Builder(); f(b); return b.build(); };
export const DESIGN = {};

/* ── 덩굴: 나뭇가지 손잡이, 잎 돋은 줄기, 꽃봉오리 ── */
const flower = (b, p, s, c = '#ff7ab0') => { for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; b.add(sph(0.1, 7, 5), c, [p[0] + Math.cos(a) * 0.12 * s, p[1] + Math.sin(a) * 0.12 * s, p[2]], [0, 0, a], [1.1 * s, 0.75 * s, 0.4 * s]); } b.add(sph(0.08, 7, 5), '#ffe066', [p[0], p[1], p[2] + 0.04 * s], [0, 0, 0], s); };
DESIGN.vine = {
  len: 0.36, twist: turn(2.4),
  seg(b, c, t) { b.add(cyl(0.07, 0.07, 0.38, 7), c).add(sph(0.15, 8, 6), t ? '#7ddc62' : '#6cc65a', [0.2, 0.06, 0], [0, 0, 0.5], [1.15, 0.3, 0.7]); if (t === 2) b.add(sph(0.08, 7, 5), '#ff7ab0', [-0.13, -0.05, 0], [0, 0, 0.3], [1.3, 0.8, 1.3]).add(sph(0.045, 6, 5), '#ffe066', [-0.2, -0.05, 0]); },
  handle(b, c, t) {
    b.add(cyl(0.12, 0.16, 0.95, 7), '#7a5535').add(cyl(0.04, 0.07, 0.4, 5), '#7a5535', [0.2, 0.18, 0], [0, 0, -0.9]).add(sph(0.13, 7, 5), '#6cc65a', [0.38, 0.32, 0], [0, 0, 0.6], [1.2, 0.4, 0.8]);
    for (let i = 0; i < 4; i++) b.add(torus(0.15, 0.035, 10), c, [0, -0.3 + i * 0.22, 0], [PI / 2 + 0.25, 0, 0]);
    if (t) flower(b, [0, 0.5, 0.16], 1.2); if (t === 2) { flower(b, [-0.2, 0.2, 0.14], 1, '#fff'); flower(b, [0.2, -0.2, 0.14], 1, '#ffd23f'); }
  },
  tip(b, c, t) { const s = 1 + t * 0.3; b.add(sph(0.17, 8, 6), '#ff7ab0', [0, 0.16, 0], [0, 0, 0], [s, 1.35 * s, s]); for (let i = 0; i < 4; i++) { const a = i * PI / 2; b.add(cone(0.09, 0.34, 4), c, [Math.cos(a) * 0.12 * s, 0.05, Math.sin(a) * 0.12 * s], [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35], s); } },
  hit(at, w, t) { fx.burst(at, { kind: 'leaf', color: ['#4caf50', '#8be78f', '#c5f0a0'], n: 14, up: 3.5, speed: 2.6, g: 5, life: 1.1, size: 1.3 }); fx.burst([at[0], at[1], at[2] + 0.3], { kind: 'star', color: ['#ff7ab0', '#ffd1e4', '#ffe066'], n: 7 + t * 4, up: 1.6, speed: 1.6, g: 1.5, life: 1, size: 1.7 }); },
};

/* ── 가죽: 땋은 줄, 뼈 손잡이, 술 장식 ── */
DESIGN.leather = {
  len: 0.17, twist: turn(2.094), word: '찰싹!',
  seg(b, c) { b.add(cyl(0.07, 0.07, 0.18, 6), '#5b371f').add(sph(0.1, 9, 7), c, [0.055, 0.02, 0], [0.5, 0, 0], [0.95, 1.6, 1.15]).add(sph(0.1, 9, 7), '#b07a48', [-0.05, -0.05, 0.03], [-0.5, 0, 0], [0.8, 1.4, 1]); },
  handle(b, c, t) {
    b.add(cyl(0.11, 0.11, 0.8, 8), '#f4ead2'); for (const y of [-0.45, 0.42]) for (const s of [-1, 1]) b.add(sph(0.15, 8, 6), '#fff6e2', [s * 0.11, y, 0]);
    b.add(cyl(0.135, 0.135, 0.4, 8), c, [0, -0.02, 0]); if (t) b.add(torus(0.17, 0.04, 10), '#f2a516', [0, 0.24, 0], [PI / 2, 0, 0]);
    if (t === 2) for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; b.add(cone(0.06, 0.28, 5), '#fffdf2', [Math.cos(a) * 0.22, 0.12, Math.sin(a) * 0.22], [Math.sin(a) * -0.6 + PI, 0, Math.cos(a) * 0.6]); }
  },
  tip(b, c, t) { b.add(sph(0.14, 8, 6), '#6f4526'); const L = 0.45 + t * 0.2; for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; b.add(cone(0.055, 1, 4), i % 2 ? '#d9a873' : c, [Math.cos(a) * 0.13, L / 2 + 0.05, Math.sin(a) * 0.13], [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35], [1, L, 1]); } },
  hit(at, w, t) { fx.burst(at, { color: ['#d9b98c', '#efe0c2', '#b99569'], n: 18 + t * 6, up: 1.4, speed: 2.6, g: 0.6, life: 0.9, size: 2.4, spread: 0.7 }); },
};

/* ── 새끼줄: 꼬인 볏짚, 큰 매듭, 놀라 날아갔다 돌아오는 참새 ── */
const sparrow = () => {
  const g = part(b => { b.add(sph(0.2, 9, 7), '#a8703f', [0, 0, 0], [0, 0, 0], [0.95, 0.9, 1.2]).add(sph(0.16, 8, 6), '#f6e8cf', [0, -0.05, 0.08], [0, 0, 0], [0.9, 0.8, 1]).add(sph(0.15, 8, 6), '#8a5228', [0, 0.17, 0.14]).add(cone(0.045, 0.13, 5), '#3b2a1c', [0, 0.16, 0.32], [PI / 2, 0, 0]).add(box(0.12, 0.03, 0.26), '#7a4a26', [0, 0.02, -0.3], [0.3, 0, 0]); for (const s of [-1, 1]) b.add(sph(0.028, 5, 4), '#1d1a1c', [s * 0.08, 0.2, 0.26]).add(sph(0.05, 5, 4), '#f6e8cf', [s * 0.12, 0.13, 0.2]); });
  g.wings = [-1, 1].map(s => { const w = new THREE.Group(); w.add(part(b => b.add(sph(0.16, 7, 5), '#7a4a26', [s * 0.16, 0, 0], [0, 0, 0], [1.15, 0.25, 0.8]))); w.position.set(s * 0.13, 0.06, -0.02); w.s = s; g.add(w); return w; });
  return g;
};
DESIGN.straw = {
  len: 0.17, thick: 1.15, twist: turn(1.9),
  seg(b, c) { b.add(sph(0.11, 9, 7), c, [0.055, 0, 0], [0.75, 0, 0], [0.9, 1.7, 1]).add(sph(0.11, 9, 7), '#c9a548', [-0.055, 0, 0], [-0.75, 0, 0], [0.9, 1.7, 1]).add(cyl(0.013, 0.013, 0.26, 4), '#fff0b0', [0.16, 0.06, 0], [0, 0, -1]); },
  handle(b, c, t) { b.add(capsule(0.15, 0.6), c); for (let i = 0; i < 5; i++) b.add(torus(0.16, 0.035, 9), i % 2 ? '#d8432f' : '#c9a548', [0, -0.3 + i * 0.15, 0], [PI / 2, 0, 0]); for (let i = 0; i < 7; i++) b.add(cyl(0.02, 0.02, 0.4, 4), '#fff0b0', [Math.cos(i) * 0.1, -0.6, Math.sin(i) * 0.1], [Math.sin(i) * 0.4, 0, -Math.cos(i) * 0.4]); },
  tip(b, c, t, w) {
    const s = 1.15 + t * 0.2; b.add(torus(0.17, 0.095, 12), c, [0, 0.1, 0], [0.5, 0.4, 0], s).add(torus(0.17, 0.095, 12), '#c9a548', [0, 0.1, 0], [-0.9, 0.6, 0.6], s).add(sph(0.14, 8, 6), c, [0, 0.1, 0], [0, 0, 0], s);
    for (let i = 0; i < 6; i++) b.add(cyl(0.018, 0.018, 0.42, 4), '#fff0b0', [Math.cos(i) * 0.09, 0.42 * s, Math.sin(i) * 0.09], [Math.sin(i) * 0.5, 0, -Math.cos(i) * 0.5]);
    w.birds = Array.from({ length: t === 2 ? 3 : 1 }, (_, i) => { const g = sparrow(); g.k = i; return g; }); return w.birds;
  },
  anim(w) {                                                 // 매듭 위에 앉아 있다가, 치면 푸드덕 날아갔다 돌아온다
    const inv = w.tip.quaternion.clone().invert(), k = w.hitT < 0 ? 0 : Math.max(0, Math.sin(Math.min(1, w.hitT / 0.85) * PI));
    for (const g of w.birds) { const a = g.k * 2.1; g.quaternion.copy(inv); g.position.set(Math.cos(a) * (g.k ? 0.35 : 0) + Math.sin(w.t * 6 + a) * k, 0.42 + k * (1.5 + g.k * 0.4), k * 0.7 + (g.k ? 0.15 : 0)).applyQuaternion(inv); g.scale.setScalar(1.15); for (const v of g.wings) v.rotation.z = v.s * (k > 0.02 ? Math.sin(w.t * 45) * 0.95 : -0.9); }
  },
  hit(at, w, t) { fx.burst(at, { kind: 'leaf', color: ['#e2c46c', '#fff0b0', '#c9a548'], n: 16 + t * 5, up: 3, speed: 2.4, g: 4, life: 1, size: 0.9 }); },
};

/* ── 청동: 비늘 마디로 이어진 용. 맞으면 덥석 문다 ── */
const COPPER = '#c8743a';
const dragon = c => {                                       // +y가 앞쪽. 아래턱은 따로 움직인다
  const g = part(b => {
    b.add(sph(0.24, 10, 8), c, [0, 0.08, 0], [0, 0, 0], [1, 1.05, 0.95]).add(box(0.3, 0.34, 0.16), c, [0, 0.36, 0.07]).add(box(0.24, 0.06, 0.1), COPPER, [0, 0.52, 0.12]);
    for (const s of [-1, 1]) b.add(sph(0.075, 8, 6), '#ffe27a', [s * 0.15, 0.2, 0.19]).add(sph(0.035, 6, 5), '#1d1a1c', [s * 0.16, 0.225, 0.25]).add(cone(0.06, 0.4, 6), COPPER, [s * 0.15, -0.14, 0.24], [PI + 0.6, 0, s * -0.3]).add(cone(0.03, 0.12, 4), '#fff', [s * 0.1, 0.48, -0.04], [-PI / 2, 0, 0]).add(cone(0.08, 0.26, 4), COPPER, [s * 0.27, -0.02, 0], [0, 0, s * -2.2]);
    for (let i = 0; i < 3; i++) b.add(cone(0.06, 0.18, 4), COPPER, [0, 0.12 - i * 0.14, 0.28 - i * 0.03], [PI / 2 - 0.5, 0, 0]);
  });
  const jaw = part(b => { b.add(box(0.26, 0.36, 0.08), c, [0, 0.18, 0]).add(box(0.18, 0.28, 0.03), '#d8432f', [0, 0.17, 0.05]); for (const s of [-1, 1]) b.add(cone(0.028, 0.1, 4), '#fff', [s * 0.09, 0.3, 0.08], [PI / 2, 0, 0]); });
  jaw.position.set(0, 0.17, -0.1); g.add(jaw); g.jaw = jaw; return g;
};
DESIGN.bronze = {
  len: 0.27, thick: 1.1, word: '덥석!',
  seg(b, c, t) { b.add(cone(0.15, 0.36, 7), c, [0, 0.03, 0], [PI, 0, 0]).add(torus(0.11, 0.028, 9), COPPER, [0, 0.12, 0], [PI / 2, 0, 0]).add(cone(0.05, 0.17, 4), COPPER, [0, 0.08, 0.14], [0.9, 0, 0]); },
  handle(b, c, t, w) {
    b.add(cyl(0.12, 0.15, 0.85, 8), COPPER); for (let i = 0; i < 4; i++) b.add(torus(0.15, 0.03, 10), c, [0, -0.32 + i * 0.18, 0], [PI / 2, 0, 0]); b.add(sph(0.17, 9, 7), c, [0, -0.5, 0]);
    if (t) b.add(sph(0.09, 8, 6), '#ff5c4a', [0, -0.5, 0.14]);
    w.hh = dragon(c); w.hh.position.y = 0.42; w.hh.scale.setScalar(0.85); return w.hh;
  },
  tip(b, c, t, w) { w.heads = (t === 2 ? [0, -1, 1] : [0]).map(s => { const g = dragon(c); g.position.set(s * 0.36, s ? -0.12 : 0, 0); g.rotation.z = s * -0.45; g.scale.setScalar(s ? 0.8 : 1.1 + t * 0.15); return g; }); return w.heads; },
  anim(w) { const k = w.hitT < 0 ? 0.55 + Math.sin(w.t * 9) * 0.12 : w.hitT < 0.09 ? 0.95 * (1 - w.hitT / 0.09) : 0.06 + Math.max(0, Math.sin(w.hitT * 26)) * 0.35 * Math.exp(-w.hitT * 4); for (const h of w.heads) h.jaw.rotation.x = -k; w.hh.jaw.rotation.x = -0.15 - Math.max(0, Math.sin(w.t * 4)) * 0.25; },
  hit(at, w, t) { fx.burst(at, { color: ['#3f9c86', '#d28a4a', '#ffe27a'], n: 14 + t * 5, up: 4, speed: 3.4, size: 1.1 }); fx.burst(at, { kind: 'star', color: '#fff', n: 5, up: 2, speed: 2 }); },
};

/* ── 비단: 천사 날개 손잡이, 리본 줄 ── */
const wing = (s, k) => { const p = new THREE.Group(); p.add(part(b => { b.add(sph(0.16, 9, 7), '#ffffff', [s * 0.12, 0, 0], [0, 0, 0], [1.2, 0.8, 0.4]); for (let i = 0; i < 6; i++) { const L = (0.95 - i * 0.12) * k, a = 0.75 - i * 0.33; b.add(sph(0.5, 8, 6), i % 2 ? '#ffffff' : '#ffeaf5', [s * (0.12 + Math.cos(a) * L * 0.5), Math.sin(a) * L * 0.5 - i * 0.03, -0.02 * i], [0, 0, s * a], [L, 0.2, 0.08]); } })); p.s = s; return p; };
DESIGN.silk = {
  len: 0.3, wave: 0.24, taper: false, gap: 1.12, twist: i => new THREE.Quaternion().setFromAxisAngle(Y, Math.sin(i * 0.33) * 0.75),
  seg(b, c, t) { b.add(box(0.36, 0.31, 0.03), c).add(box(0.05, 0.31, 0.04), t === 2 ? '#ffe27a' : '#ffb3da', [0.17, 0, 0]).add(box(0.05, 0.31, 0.04), t === 2 ? '#ffe27a' : '#ffb3da', [-0.17, 0, 0]); },
  handle(b, c, t, w) {
    b.add(cyl(0.09, 0.09, 0.95, 9), '#fff4fa').add(sph(0.14, 10, 8), '#ffd84d', [0, -0.52, 0]).add(sph(0.15, 10, 8), c, [0, 0.46, 0]); for (let i = 0; i < 5; i++) b.add(torus(0.1, 0.025, 9), c, [0, -0.32 + i * 0.15, 0], [PI / 2 + 0.4, 0, 0]);
    if (t === 2) for (let i = 0; i < 1; i++) b.glow(torus(0.34, 0.035, 26), '#ffe99a', [0, 0.95, 0], [PI / 2 - 0.35, 0, 0]);
    w.wings = []; for (let k = 0; k < (t === 2 ? 2 : 1); k++) for (const s of [-1, 1]) { const g = wing(s, 1 + t * 0.2 - k * 0.3); g.position.set(s * 0.08, 0.2 - k * 0.42, 0.05); g.k = k; w.wings.push(g); } return w.wings;
  },
  tip(b, c, t) { for (const s of [-1, 1]) b.add(sph(0.2, 10, 7), c, [s * 0.2, 0.1, 0], [0, 0, s * 0.5], [1.1, 0.75, 0.4]).add(box(0.12, 0.42, 0.03), '#ff7abf', [s * 0.12, 0.42, 0], [0, 0, s * -0.3]); b.add(sph(0.11, 8, 6), '#ffd84d', [0, 0.1, 0.04]); },
  anim(w) { const f = w.hitT >= 0 && w.hitT < 0.5 ? 26 : 9; for (const g of w.wings) { const a = Math.sin(w.t * f - g.k * 0.7); g.rotation.z = g.s * a * 0.38; g.rotation.y = g.s * a * -0.35; } },
  hit(at, w, t) { fx.burst([at[0], at[1] + 0.8, at[2]], { kind: 'leaf', color: ['#ffffff', '#ffeaf5', '#ffb3da'], n: 14 + t * 6, up: 1.6, speed: 1.7, g: 1.1, life: 1.5, size: 1.3, spread: 1.2 }); },
};

/* ── 강철 체인: 톱니바퀴와 증기 굴뚝, 쇠사슬 ── */
const gear = (r, c, n = 10) => part(b => { b.add(cyl(r * 0.8, r * 0.8, 0.12, 18), c, [0, 0, 0], [PI / 2, 0, 0]).add(cyl(r * 0.3, r * 0.3, 0.17, 10), '#d6a545', [0, 0, 0], [PI / 2, 0, 0]); for (let i = 0; i < n; i++) { const a = i / n * PI * 2; b.add(box(r * 0.3, r * 0.32, 0.11), c, [Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, 0], [0, 0, a]); } for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4; b.add(cyl(r * 0.13, r * 0.13, 0.13, 8), '#4e555e', [Math.cos(a) * r * 0.54, Math.sin(a) * r * 0.54, 0], [PI / 2, 0, 0]); } });
DESIGN.chain = {
  len: 0.26, taper: false, gap: 1, wave: 0.07, twist: turn(PI / 2),
  seg(b, c, t) { b.add(torus(0.12, t === 2 ? 0.052 : 0.042, 10), c, [0, 0, 0], [0, 0, 0], [0.8, 1.5, 1]); },
  handle(b, c, t, w) {
    b.add(cyl(0.15, 0.15, 0.85, 9), '#5b626c'); for (const y of [-0.4, 0, 0.4]) b.add(cyl(0.18, 0.18, 0.09, 9), '#d6a545', [0, y, 0]);
    for (let k = 0; k < (t === 2 ? 2 : 1); k++) { const s = k ? 1 : -1; b.add(cyl(0.09, 0.11, 0.5, 8), '#3d434b', [s * 0.28, 0.22, 0]).add(cyl(0.13, 0.1, 0.1, 8), '#d6a545', [s * 0.28, 0.5, 0]).add(box(0.2, 0.1, 0.14), '#3d434b', [s * 0.18, 0, 0]); }
    w.gears = [[0, 0.12, 0.34 + t * 0.06], ...(t === 2 ? [[0.42, -0.14, 0.24], [-0.36, -0.3, 0.2]] : [])].map(([x, y, r], i) => { const g = gear(r, i ? '#d6a545' : c); g.position.set(x, y, 0.2 + i * 0.02); g.v = i % 2 ? -1.45 : i ? 1.7 : 1; return g; }); w.puff = 0; return w.gears;
  },
  tip(b, c, t) { b.add(torus(0.1, 0.04, 10), c, [0, 0.03, 0]).add(ico(0.23 + t * 0.03, 1), '#6b747f', [0, 0.32, 0]); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; b.add(sph(0.05, 6, 5), '#d6a545', [Math.cos(a) * 0.23, 0.32, Math.sin(a) * 0.23]); } },
  anim(w, dt) {
    const v = w.hitT >= 0 && w.hitT < 0.6 ? 16 : 3.5; for (const g of w.gears) g.rotation.z -= dt * v * g.v;
    if (w.g.parent && (w.puff -= dt) < 0) { w.puff = 0.07; const p = new THREE.Vector3(-0.28, 0.6, 0).applyQuaternion(w.handle.quaternion).multiplyScalar(w.handle.scale.x).add(w.handle.position); fx.burst(p.toArray(), { color: ['#ffffff', '#e6ebf0'], n: 1, up: 1.6, speed: 0.4, g: -0.5, life: 0.6, size: 1.5 }); }
  },
  hit(at, w, t) { fx.burst(at, { color: ['#ffffff', '#dfe6ec'], n: 12 + t * 4, up: 2.2, speed: 2, g: -0.4, life: 0.8, size: 2.1, spread: 0.6 }); fx.burst(at, { kind: 'star', color: ['#ffe27a', '#ffb347'], n: 8, up: 4, speed: 4, life: 0.45, size: 0.8 }); },
};

/* ── 고무: 끝에 커다란 만화 장갑 손 ── */
const glove = (s = 1) => part(b => {
  b.add(cyl(0.2, 0.17, 0.14, 12), '#ff8a1f', [0, 0.02, 0]).add(torus(0.19, 0.055, 14), '#ffffff', [0, 0.11, 0], [PI / 2, 0, 0]).add(sph(0.3, 12, 9), '#ffffff', [0, 0.38, 0], [0, 0, 0], [1.05, 1, 0.62]);
  for (let i = 0; i < 3; i++) b.add(capsule(0.1, 0.24), '#ffffff', [(i - 1) * 0.2, 0.74 - Math.abs(i - 1) * 0.05, 0], [0, 0, (1 - i) * 0.24]); b.add(capsule(0.1, 0.2), '#ffffff', [s * 0.36, 0.42, 0], [0, 0, s * -1]);
  for (let i = 0; i < 3; i++) b.add(capsule(0.018, 0.13), '#2a1f1a', [(i - 1) * 0.12, 0.42, 0.185], [-0.1, 0, 0]);
});
DESIGN.rubber = {
  len: 0.16, thick: 1.25, taper: false, gap: 1.35, wave: 0.3, word: '뽀용!',
  seg(b, c, t) { b.add(cyl(0.09, 0.09, 0.17, 9), c); if (t === 2) b.add(cyl(0.1, 0.1, 0.05, 9), '#ffd84d'); },
  handle(b, c, t) { b.add(capsule(0.17, 0.55, 12), '#3f7be0').add(cyl(0.2, 0.2, 0.13, 12), '#ffd84d', [0, 0.36, 0]).add(sph(0.2, 10, 8), c, [0, -0.45, 0]); for (let i = 0; i < 3; i++) b.add(torus(0.18, 0.035, 12), '#2c5cb0', [0, -0.2 + i * 0.18, 0], [PI / 2, 0, 0]); },
  tip(b, c, t, w) { w.hands = (t === 2 ? [-1, 1] : [1]).map(s => { const g = glove(s); if (t === 2) { g.position.x = s * 0.33; g.rotation.z = s * -0.3; } g.scale.setScalar(1.05 + t * 0.12); return g; }); return w.hands; },
  anim(w) { const k = w.hitT < 0 ? Math.sin(w.t * 12) * 0.05 : Math.sin(w.hitT * 34) * 0.4 * Math.exp(-w.hitT * 5); w.hands.forEach((g, i) => { const z = (w.tier === 2 ? 1.05 : 1.1) + w.tier * 0.1; g.scale.set(z * (1 + k), z * (1 - k), z); }); },
  hit(at, w, t) { fx.burst(at, { color: ['#ff8a1f', '#ffc48a', '#ffd84d'], n: 12 + t * 4, up: 5, speed: 3, g: 12, size: 1.4 }); },
};

/* ── 네온 전기: 플러그 손잡이, 번개처럼 꺾인 네온관 ── */
const bolt = (b, s = 1, c = '#fffbd0') => { b.glow(box(0.07, 0.3, 0.05), c, [0.05 * s, 0.12 * s, 0], [0, 0, -0.45], s).glow(box(0.2, 0.06, 0.05), c, [0, 0, 0], [0, 0, 0.15], s).glow(box(0.07, 0.3, 0.05), c, [-0.05 * s, -0.12 * s, 0], [0, 0, -0.45], s); };
DESIGN.neon = {
  n: 15, thick: 1, wave: 0.03, taper: false, word: '파지직!', afro: true,
  seg(b, c) { b.glow(cyl(0.075, 0.075, 1, 7), c); },
  /* 마디마다 좌우로 꺾는다. 전기라서 가만히 있지 않고 튄다 */
  bend(a, b, i, n, w, size) { const z = j => j <= 0 || j >= n ? 0 : (j % 2 ? 1 : -1) * 0.34 * size * (0.75 + 0.35 * Math.sin(Math.floor(w.t * 14) * 7.3 + j * 4.1)); a.x += z(i); a.y += z(i) * 0.5; b.x += z(i + 1); b.y += z(i + 1) * 0.5; },
  handle(b, c, t, w) {
    b.add(cyl(0.2, 0.2, 0.5, 10), '#2b303a', [0, -0.08, 0]).add(cyl(0.1, 0.18, 0.24, 10), '#2b303a', [0, 0.28, 0]); for (const s of [-1, 1]) b.add(box(0.06, 0.32, 0.12), '#d5dbe2', [s * 0.1, -0.48, 0]);
    b.glow(torus(0.205, 0.03, 14), c, [0, 0.1, 0], [PI / 2, 0, 0]).glow(torus(0.205, 0.03, 14), '#59f0ff', [0, -0.2, 0], [PI / 2, 0, 0]); const m = new Builder(); bolt(m, 0.7, c); const g = m.build(); g.position.set(0, -0.05, 0.22);
    w.rings = Array.from({ length: t === 2 ? 3 : t ? 1 : 0 }, (_, i) => part(b => { for (let k = 0; k < 7; k++) { const a = k / 7 * PI * 2, r = 0.42 + (k % 2) * 0.12; b.glow(box(0.27, 0.045, 0.045), i % 2 ? '#59f0ff' : c, [Math.cos(a) * r, 0, Math.sin(a) * r], [0, -a + PI / 2 + (k % 2 ? 0.5 : -0.5), 0]); } })); w.rings.forEach((r, i) => { r.position.y = -0.3 + i * 0.35; }); return [g, ...w.rings];
  },
  tip(b, c, t) { b.glow(sph(0.12, 8, 6), '#ffffff').glow(torus(0.2, 0.035, 14), '#59f0ff', [0, 0.05, 0], [PI / 2, 0, 0]); bolt(b, 1.5 + t * 0.3, c); },
  anim(w) { w.rings.forEach((r, i) => { r.rotation.y = w.t * (5 + i * 2) * (i % 2 ? -1 : 1); r.scale.setScalar(1 + Math.sin(w.t * 30 + i) * 0.07); }); w.tip.children.forEach(m => { m.visible = Math.sin(w.t * 50) > -0.85; }); },
  hit(at, w, t) { fx.burst(at, { kind: 'star', color: ['#f4ff2b', '#ffffff', '#59f0ff'], n: 16 + t * 6, up: 4, speed: 5, g: 3, life: 0.5, size: 1.2 }); },
};

/* ── 레이저: 펼쳐지는 금속 날개, 떨어져 떠 있는 빛 마디 ── */
const blade = (s, k) => { const p = new THREE.Group(); p.add(part(b => { for (let i = 0; i < 3; i++) { const L = (0.95 - i * 0.24) * k; b.add(box(L, 0.13, 0.05), i % 2 ? '#8d97a5' : '#c6cfda', [s * (0.1 + L / 2), -i * 0.15, 0], [0, 0, s * (0.4 - i * 0.12)]).glow(box(L * 0.8, 0.03, 0.06), '#ff2436', [s * (0.12 + L / 2), -i * 0.15 - 0.035, 0], [0, 0, s * (0.4 - i * 0.12)]); } })); p.s = s; return p; };
DESIGN.laser = {
  len: 0.62, wave: 0.02, taper: false, gap: 1, word: '삐융!',
  seg(b, c, t) { b.glow(cyl(0.085, 0.085, 0.4, 8), c).glow(cyl(0.04, 0.04, 0.46, 6), '#fff').glow(torus(t === 2 ? 0.15 : 0.12, 0.018, 12), '#ff8f98', [0, 0.23, 0], [PI / 2, 0, 0]).glow(cyl(0.018, 0.018, 0.62, 5), '#ff8f98'); },
  handle(b, c, t, w) {
    b.add(cyl(0.12, 0.15, 0.95, 8), '#3a414d').add(cyl(0.18, 0.14, 0.2, 8), '#c6cfda', [0, 0.4, 0]).add(cyl(0.17, 0.12, 0.16, 8), '#c6cfda', [0, -0.45, 0]).glow(cyl(0.13, 0.13, 0.06, 8), c, [0, 0.52, 0]); for (let i = 0; i < 3; i++) b.glow(box(0.13, 0.05, 0.05), c, [0, -0.2 + i * 0.17, 0.13]);
    w.wings = []; for (let k = 0; k < (t === 2 ? 2 : 1); k++) for (const s of [-1, 1]) { const g = blade(s, 1 + t * 0.18 - k * 0.3); g.position.set(s * 0.1, 0.32 - k * 0.45, 0.02); w.wings.push(g); } return w.wings;
  },
  tip(b, c, t) { b.glow(ico(0.17 + t * 0.03), '#fff', [0, 0.1, 0], [0, 0, 0], [0.8, 1.6, 0.8]).glow(torus(0.27, 0.03, 16), c, [0, 0.1, 0], [PI / 2, 0, 0]).glow(cone(0.08, 0.35, 4), c, [0, 0.5, 0]); },
  anim(w) { const o = Math.min(1, w.t / 0.22), e = 1 - (1 - o) ** 3; for (const g of w.wings) g.rotation.z = g.s * ((1 - e) * -1.7 + Math.sin(w.t * 5) * 0.05); },
  hit(at, w, t) { for (let i = 0; i < 3; i++) fx.burst(at, { color: ['#ff2436', '#ff8f98', '#ffffff'][i], n: 6 + t * 2, up: 1.5 + i * 2, speed: 5 - i, g: 0.4, life: 0.45, size: 0.9 }); },
};

/* ── 블랙홀: 소용돌이치는 구멍, 별자리 줄, 도는 행성 ── */
const swirl = (r, arms = 2, dots = 34) => part(b => { const C = ['#ffd9a0', '#ff8ad0', '#a34dff', '#5b7bff']; for (let k = 0; k < arms; k++) for (let i = 0; i < dots; i++) { const f = i / dots, a = k / arms * PI * 2 + f * 5.2, R = r * (0.42 + f * 0.75); b.glow(sph(0.055, 5, 4), C[Math.min(3, Math.floor(f * 4))], [Math.cos(a) * R, 0, Math.sin(a) * R], [0, -a, 0], [1.5, 0.5, 1.5 - f * 0.7]); } });
const hole = r => part(b => { b.glow(sph(r, 18, 12), '#07040d').glow(torus(r * 1.08, r * 0.09, 28), '#c98bff').glow(torus(r * 1.22, r * 0.05, 28), '#6f3bd6'); });
DESIGN.blackhole = {
  len: 0.5, wave: 0.2, taper: false, gap: 1, word: '슈우욱!', suck: true, space: true, twist: turn(1.1),
  seg(b, c, t) { b.glow(cyl(0.075, 0.075, 0.5, 7), c).glow(cyl(0.02, 0.02, 0.52, 4), '#b777ff', [0.08, 0, 0]).glow(cyl(0.02, 0.02, 0.52, 4), '#b777ff', [-0.08, 0, 0]).glow(ico(0.13), '#ffffff', [0, 0.25, 0]).glow(ico(0.06), '#ffd9a0', [0.22, -0.05, 0.05]).glow(cyl(0.01, 0.01, 0.34, 4), '#d9c2ff', [0.12, 0.1, 0.03], [0, 0, 0.75]); },
  handle(b, c, t, w) {
    b.add(cyl(0.11, 0.14, 0.7, 8), '#2a1f45', [0, -0.3, 0]); for (let i = 0; i < 3; i++) b.glow(torus(0.14, 0.025, 14), '#a34dff', [0, -0.5 + i * 0.2, 0], [PI / 2, 0, 0]);
    const r = 0.3 + t * 0.05, o = new THREE.Group(); o.position.y = 0.32; w.hole = hole(r); w.disk = swirl(0.62 + t * 0.12); const tilt = new THREE.Group(); tilt.rotation.x = 0.45; tilt.add(w.disk); o.add(w.hole, tilt);
    if (t === 2) { w.gal = swirl(1.25, 4, 40); const g2 = new THREE.Group(); g2.rotation.set(-0.35, 0, 0.5); g2.add(w.gal); o.add(g2); }
    w.planets = [['#ff9d6a', 0.1, 0.85], ['#6fd0ff', 0.13, 1.08], ['#ffe27a', 0.08, 1.3], ['#7be0b5', 0.11, 1.5]].slice(0, 2 + t).map(([k, s, R], i) => { const p = part(q => { q.add(sph(s, 10, 8), k); if (i === 1) q.add(torus(s * 1.6, s * 0.18, 18), '#fff2c9', [0, 0, 0], [1.2, 0.3, 0]); }); p.R = R; p.i = i; o.add(p); return p; }); return o;
  },
  tip(b, c, t, w) { const g = new THREE.Group(); w.th = hole(0.17 + t * 0.03); w.td = swirl(0.36 + t * 0.06, 2, 18); w.td.rotation.x = 0.8; g.position.y = 0.15; g.add(w.th, w.td); return g; },
  anim(w, dt) {
    const v = w.hitT >= 0 && w.hitT < 1 ? 3 : 1; w.disk.rotation.y -= dt * 4 * v; w.td.rotation.z -= dt * 7 * v; if (w.gal) w.gal.rotation.y -= dt * 1.4 * v;
    for (const p of w.planets) { const a = w.t * (2.4 - p.i * 0.4) + p.i * 1.9; p.position.set(Math.cos(a) * p.R, Math.sin(a) * 0.3 * (p.i % 2 ? 1 : -1), Math.sin(a) * p.R * 0.8); }
  },
  hit(at, w, t) { fx.burst(at, { kind: 'star', color: ['#ffffff', '#b777ff', '#ffd9a0'], n: 18 + t * 6, up: 1, speed: 4, g: -1.5, life: 0.9, size: 1 }); fx.burst(at, { color: ['#14101f', '#6f3bd6'], n: 12, up: 1.5, speed: 2.4, g: -2, life: 0.8, size: 1.6 }); },
};
