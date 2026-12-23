/* 이정우 모델: 몸체 + 시대 옷차림 층 + 종류 소품 층 + 변이 색. 부위별로 하나의 지오메트리로 합쳐 캐시한다.
   얼굴 규칙(필수): 반뿔테 안경과 살짝 튀어나온 광대는 어떤 조합에서도 유지한다. */
import { THREE, MAT, Builder, box, sph, dome, cyl, capsule, torus, disc, ico } from './gfx.js';
import { SIZE_SCALE } from './data.js';

export const SKIN = '#f3c49b', CHEEK = '#f9cfa8', HAIR = '#2b211d', INK = '#1d1a1c';

/* ── 부위: 원점은 관절 위치 ── */
export const PIVOT = { torso: [0, 0.62, 0], head: [0, 1.34, 0], armL: [-0.4, 1.22, 0], armR: [0.4, 1.22, 0], legL: [-0.17, 0.6, 0], legR: [0.17, 0.6, 0] };
const PARTS = Object.keys(PIVOT);

function baseHead(b, hair) {
  b.add(sph(0.5, 16, 12), SKIN, [0, 0.42, 0], [0, 0, 0], [0.98, 0.98, 0.94]);
  b.add(sph(0.3, 12, 8), SKIN, [0, 0.16, 0.12], [0, 0, 0], [1.05, 0.72, 0.95]);            // 턱
  for (const s of [-1, 1]) {
    b.add(sph(0.14, 12, 8), CHEEK, [s * 0.335, 0.275, 0.262], [0, s * 0.75, s * 0.4], [1.15, 0.62, 0.8]);   // 광대
    b.add(sph(0.1, 8, 6), SKIN, [s * 0.5, 0.38, 0], [0, 0, 0], [0.6, 1, 0.8]);             // 귀
    b.add(sph(0.058, 8, 6), INK, [s * 0.18, 0.4, 0.437], [0, 0, 0], [0.8, 1.15, 0.5]);     // 눈
  }
  b.add(sph(0.06, 8, 6), '#eab288', [0, 0.32, 0.49], [0, 0, 0], [0.9, 0.9, 0.8]);          // 코
  b.add(torus(0.08, 0.018, 8, Math.PI), '#a5503f', [0, 0.2, 0.44], [0.25, 0, Math.PI]);    // 입
  hair(b);
}
export const HAIRS = {
  neat(b) {
    b.add(dome(0.535, 16, 7, Math.PI * 0.47), HAIR, [0, 0.45, -0.045], [-0.3, 0, 0], [1, 1, 0.98]);
    b.add(sph(0.2, 8, 6), HAIR, [0.14, 0.83, 0.25], [0.3, 0, -0.35], [1.7, 0.55, 0.9]); b.add(sph(0.16, 8, 6), HAIR, [-0.24, 0.8, 0.22], [0.3, 0, 0.5], [1.2, 0.55, 0.9]);
  },
};

/* 반뿔테: 위는 굵은 검은 테, 아래는 가는 금속 테 */
function glassesGeo() {
  const b = new Builder();
  for (const s of [-1, 1]) {
    b.add(torus(0.145, 0.034, 10, Math.PI), INK, [s * 0.18, 0, 0], [0, s * 0.12, 0], [1.08, 0.92, 1]);
    b.add(box(0.085, 0.075, 0.06), INK, [s * 0.335, 0.055, -0.025], [0, s * 0.3, 0]);
    b.add(torus(0.145, 0.012, 10, Math.PI), '#c9d0d8', [s * 0.18, 0, 0], [0, s * 0.12, Math.PI], [1.08, 0.92, 1]);
    b.add(box(0.03, 0.045, 0.46), INK, [s * 0.44, 0.05, -0.25], [0, s * -0.16, 0]);
  }
  b.add(box(0.1, 0.03, 0.03), '#c9d0d8', [0, 0.02, 0.01]);
  return b.geometry();
}
const lensGeo = () => { const b = new Builder(); for (const s of [-1, 1]) b.add(disc(0.14, 14), '#dff3ff', [s * 0.18, 0, 0.005], [0, s * 0.12, 0], [1.08, 0.92, 1]); return b.geometry(); };
const lensMat = new THREE.MeshBasicMaterial({ color: '#e6f6ff', transparent: true, opacity: 0.28, depthWrite: false });
const glintMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false });
let GL = null;

/* ── 옷차림 ── */
const tube = (b, color, r = 0.33) => b.add(capsule(r, 0.3, 12), color, [0, 0.32, 0], [0, 0, 0], [1, 1, 0.82]);
const arm = (b, sleeve, long = false) => { b.add(capsule(0.1, 0.32), long ? sleeve : SKIN, [0, -0.24, 0]); b.add(capsule(0.12, long ? 0.26 : 0.08), sleeve, [0, long ? -0.18 : -0.08, 0]); b.add(sph(0.12, 8, 6), SKIN, [0, -0.5, 0]); };
const leg = (b, pants, shoe, long = true) => { b.add(capsule(0.115, 0.28), long ? pants : SKIN, [0, -0.26, 0]); b.add(box(0.2, 0.13, 0.32), shoe, [0, -0.53, 0.05]); };
export const OUTFITS = [];
const plain = {
  torso: b => tube(b, '#6fa8dc'), head: b => baseHead(b, HAIRS.neat), arm: b => arm(b, '#6fa8dc'), leg: b => leg(b, '#4a5568', '#3a2f2a'),
};
const outfitOf = gen => OUTFITS[Math.min(gen, OUTFITS.length - 1)] || plain;

const cache = new Map();
function lookGeo(sp, era, color) {
  const key = `${sp}|${era}|${color}`; if (cache.has(key)) return cache.get(key);
  const o = outfitOf(era), B = {}; for (const p of PARTS) B[p] = new Builder();
  o.torso(B.torso, era); o.head(B.head, era);
  for (const [k, s] of [['L', -1], ['R', 1]]) { o.arm(B['arm' + k], s, era); o.leg(B['leg' + k], s, era); }
  const g = {}; for (const p of PARTS) g[p] = B[p].geometry();
  cache.set(key, g); return g;
}

const shadowGeo = new THREE.CircleGeometry(0.55, 20).rotateX(-Math.PI / 2);
const shadowMat = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.22, depthWrite: false });

export class Jeongwoo {
  /* w: { sp, gen, grade, color, size }, era: 지금 마을의 시대(옷차림) */
  constructor(w, era) {
    this.w = w; this.g = new THREE.Group(); this.rig = new THREE.Group(); this.g.add(this.rig);
    this.scale = SIZE_SCALE[w.size]; this.g.scale.setScalar(this.scale);
    const sh = new THREE.Mesh(shadowGeo, shadowMat); sh.position.y = 0.05; sh.userData.shared = true; this.shadow = sh; this.g.add(sh);
    this.p = {};
    for (const p of PARTS) { const m = new THREE.Mesh(undefined, MAT.solid); m.position.set(...PIVOT[p]); m.userData.shared = true; this.p[p] = m; }
    this.rig.add(...Object.values(this.p));
    GL ||= { frame: glassesGeo(), lens: lensGeo() };
    this.glasses = new THREE.Group();
    const f = new THREE.Mesh(GL.frame, MAT.solid), l = new THREE.Mesh(GL.lens, w.grade >= 2 ? glintMat.clone() : lensMat); f.userData.shared = l.userData.shared = true; this.lens = l;
    this.glasses.add(f, l); this.p.head.add(this.glasses);
    this.t = Math.random() * 10; this.pose = 'idle'; this.setEra(era); this.resetPose();
  }
  setEra(era) { this.era = era; const g = lookGeo(this.w.sp, era, this.w.color); for (const p of PARTS) this.p[p].geometry = g[p]; }
  resetPose() {
    for (const p of PARTS) { this.p[p].rotation.set(0, 0, 0); this.p[p].position.set(...PIVOT[p]); }
    this.rig.position.set(0, 0, 0); this.rig.rotation.set(0, 0, 0); this.rig.scale.set(1, 1, 1);
    this.glasses.position.set(0, 0.41, 0.475); this.glasses.rotation.set(0, 0, 0);
  }
  /* 머리 위 높이(월드) */
  get top() { return 2.35 * this.scale; }
  dispose() { this.g.removeFromParent(); }
}
