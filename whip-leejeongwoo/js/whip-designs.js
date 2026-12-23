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
