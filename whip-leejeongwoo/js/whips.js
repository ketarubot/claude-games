/* 채찍: 손잡이 + 줄(곡선을 따라 놓은 마디) + 끝장식. 휘두르기와 던지기에 함께 쓴다 */
import { THREE, MAT, Builder, disposeGroup, sph, cyl, capsule } from './gfx.js';
import { WHIP } from './data.js';
import * as fx from './fx.js';

/* 디자인: seg 줄 마디(+y가 진행 방향, 길이 1), n 마디 수, handle, tip, 연출 */
const BASE = {
  n: 26, thick: 1,
  seg: (b, c) => b.add(cyl(0.07, 0.09, 1, 6), c), handle: (b, c) => b.add(capsule(0.13, 0.7), '#6d4a30').add(sph(0.17, 8, 6), c, [0, 0.45, 0]), tip: (b, c) => b.add(sph(0.12, 6, 5), c),
  hit(at, w) { fx.burst(at, { kind: 'star', color: [w.color, '#ffe27a', '#fff'], n: 9, up: 4, size: 1.3 }); },
};
export const DESIGN = {};
const designOf = id => ({ ...BASE, ...DESIGN[id] });
export const tierOf = lv => lv >= 10 ? 2 : lv >= 5 ? 1 : 0;

const UP = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), m = new THREE.Matrix4();
const bez = (o, p0, p1, p2, t) => { const u = 1 - t; return o.set(u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x, u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y, u * u * p0.z + 2 * u * t * p1.z + t * t * p2.z); };

export class Whip {
  constructor(id, lv = 0) {
    this.w = WHIP[id]; this.D = designOf(id); this.tier = tierOf(lv); this.g = new THREE.Group(); this.t = 0; const c = this.w.color, D = this.D;
    const mk = f => { const B = new Builder(), extra = f?.(B, c, this.tier, this); const g = B.build(); if (extra && extra !== B) g.add(...[].concat(extra)); return g; };
    this.handle = mk(D.handle); this.tip = mk(D.tip);
    const B = new Builder(); D.seg(B, c, this.tier); const glow = !B.items.length;
    this.rope = new THREE.InstancedMesh(glow ? Builder.merge(B.glows) : B.geometry(), glow ? MAT.glow : MAT.solid, D.n); this.rope.frustumCulled = false;
    this.g.add(this.handle, this.rope, this.tip); D.init?.(this);
    this.h = new THREE.Vector3(); this.c = new THREE.Vector3(); this.e = new THREE.Vector3(0, 1, 0);
  }
  /* 손잡이 위치, 휘는 점, 끝 위치로 모양을 잡는다. size는 굵기 */
  shape(size = 1) {
    const { D, h, c, e } = this, n = D.n;
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n; bez(a, h, c, e, t0); bez(b, h, c, e, t1); D.bend?.(a, b, i, n, this);
      d.subVectors(b, a); const len = d.length() || 1e-3; q.setFromUnitVectors(UP, d.divideScalar(len)); if (D.twist) q.multiply(D.twist(i));
      const k = size * D.thick * (D.taper === false ? 1 : 1.15 - 0.55 * t0); s.set(k, D.fixed ? k : len * (D.gap || 1.06), k);
      this.rope.setMatrixAt(i, m.compose(a.add(b).multiplyScalar(0.5), q, s));
    }
    this.rope.instanceMatrix.needsUpdate = true;
    this.handle.position.copy(h); d.subVectors(c, h).normalize(); this.handle.quaternion.setFromUnitVectors(UP, d); this.handle.scale.setScalar(size * 1.5);
    this.tip.position.copy(e); d.subVectors(e, c).normalize(); this.tip.quaternion.setFromUnitVectors(UP, d); this.tip.scale.setScalar(size * 1.4);
  }
  update(dt) { this.t += dt; this.D.anim?.(this, dt); }
  dispose() { disposeGroup(this.g); this.rope.geometry.dispose(); this.rope.dispose(); }
}

/* 마을에서 한 번 휘두르기: 카메라 쪽에서 날아와 at을 치고 돌아간다 */
const swings = [], ease = x => 1 - (1 - x) ** 3;
export function swing(scene, id, lv, at, onHit, scale = 1) {
  const w = new Whip(id, lv); scene.add(w.g); swings.push({ w, at: new THREE.Vector3(...at), t: 0, onHit, scale }); return w;
}
const HIT = 0.2, END = 0.62;
export function updateSwings(dt) {
  for (let i = swings.length - 1; i >= 0; i--) {
    const o = swings[i], { w, at, scale: z } = o; o.t += dt; const k = o.t / HIT;
    w.h.set(at.x + 3.1 * z, at.y + 1.6 * z + Math.max(0, 1 - k) * 1.2, at.z + 2.6 * z);
    if (k < 1) { const u = k * k; w.e.set(at.x + (5.4 * (1 - u)) * z, at.y + 5.2 * (1 - u) * z, at.z + 1.2 * (1 - u) * z); w.c.set(at.x + (3.6 - u) * z, at.y + (5.6 - 2.6 * u) * z, at.z + 1.8 * z); }
    else { const u = ease(Math.min(1, (o.t - HIT) / (END - HIT))); w.e.set(at.x + 2 * u * z, at.y + (Math.sin(u * 3) * 1.1) * z, at.z + 1.6 * u * z); w.c.set(at.x + 2.2 * z, at.y + (3 - 2.2 * u) * z, at.z + 2 * z); }
    if (k >= 1 && !o.done) { o.done = true; w.D.hit(at.toArray(), w.w, w.tier); o.onHit?.(); }
    w.update(dt); w.shape(z * Math.min(1, (END - o.t) / 0.14));
    if (o.t >= END) { w.dispose(); swings.splice(i, 1); }
  }
}
