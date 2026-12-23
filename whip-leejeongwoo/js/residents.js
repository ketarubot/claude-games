/* 길을 걸어 다니는 이정우 주민, 둥근 길을 도는 탈것, 굴뚝 연기. 장식이라 누를 수 없고 생산량에 영향이 없다.
   얼굴과 옷은 일꾼과 같은 함수로 그리고, 한 번에 그리도록 InstancedMesh를 쓴다 */
import { THREE, MAT, Builder, box, sph, cyl, cone, ico, torus, dome, capsule, disposeGroup } from './gfx.js';
import { car, cart, smokes } from './scenery.js';
import { palette } from './palette.js';
import { drawLook } from './looks.js';
import { PIVOT, glassesGeo } from './jeongwoo.js';
import { SPECIES } from './data.js';
const PI = Math.PI, MAX = 30, KINDS = 3;
export const group = new THREE.Group();

/* ── 걷는 길 ── 마을의 길을 점과 이웃으로 바꾼다. 둥근 길에서는 안쪽으로 걷고 바깥쪽은 탈것이 다닌다 */
let nodes = [];
export const LANE = { walk: -0.65, ride: 0.35 };
function paths(L) {
  const m = new Map(), l = [], r = L.ring + LANE.walk;
  const at = (x, z) => { const k = `${x.toFixed(1)}|${z.toFixed(1)}`; if (!m.has(k)) { const n = { x, z, to: [] }; m.set(k, n); l.push(n); } return m.get(k); };
  const link = (a, b) => { if (a !== b && !a.to.includes(b)) { a.to.push(b); b.to.push(a); } }, chain = a => { for (let i = 1; i < a.length; i++) link(a[i - 1], a[i]); };
  const gates = [];
  for (const h of L.rows) {
    const X = Math.sqrt(Math.max(0, r * r - h.z * h.z)), xs = [...new Set(L.alleys.filter(v => Math.abs(v.z0 - h.z) < 0.1 || Math.abs(v.z1 - h.z) < 0.1).map(v => +v.x.toFixed(2)))].filter(x => Math.abs(x) < X - 0.5).sort((a, b) => a - b);
    const a = at(-X, h.z), b = at(X, h.z); chain([a, ...xs.map(x => at(x, h.z)), b]); gates.push(a, b);
  }
  for (const v of L.alleys) link(at(v.x, v.z0), at(v.x, v.z1));
  gates.sort((a, b) => Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x));
  gates.forEach((g, i) => { const h = gates[(i + 1) % gates.length], a = Math.atan2(g.z, g.x); let d = Math.atan2(h.z, h.x) - a; if (d <= 0) d += PI * 2; const n = Math.max(1, Math.round(d * r / 2)); chain([g, ...Array.from({ length: n - 1 }, (_, k) => at(Math.cos(a + d * (k + 1) / n) * r, Math.sin(a + d * (k + 1) / n) * r)), h]); });
  return l;
}

/* ── 모델 ── 몸통, 왼다리, 오른다리를 따로 그려 다리만 흔든다 */
const PART = ['body', 'legL', 'legR'], HIP = PIVOT.legL[1];
let meshes = [], shade = null, made = -1;
function kindsOf(era) { const own = SPECIES.filter(s => s.era === Math.min(era, 6)); return [null, own[0]?.id, own[2]?.id].slice(0, KINDS); }
export function residentGeo(sp, era) {
  const B = {}; for (const p in PIVOT) B[p] = new Builder();
  drawLook(B, sp, era);
  const body = new Builder(); for (const p of ['torso', 'head', 'armL', 'armR']) { body.at(...PIVOT[p]); body.add(B[p].geometry(), null); } body.at(PIVOT.head[0], PIVOT.head[1] + 0.41, 0.475); body.add(glassesGeo(), null); body.at();
  return { body: body.geometry(), legL: B.legL.geometry(), legR: B.legR.geometry() };
}
function model(era) {
  if (made === era) return; made = era;
  for (const k of meshes) for (const p of PART) { k[p].geometry.dispose(); k[p].dispose(); k[p].removeFromParent(); }
  meshes = kindsOf(era).map(sp => { const g = residentGeo(sp, era), o = {}; for (const p of PART) { o[p] = new THREE.InstancedMesh(g[p], MAT.solid, MAX); o[p].count = 0; o[p].frustumCulled = false; group.add(o[p]); } return o; });
  if (!shade) { shade = new THREE.InstancedMesh(new THREE.CircleGeometry(0.5, 14).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.2, depthWrite: false }), MAX); shade.frustumCulled = false; group.add(shade); }
}

/* ── 탈것 ── 앞은 +x. 시대마다 하나이고 색만 다르다 */
function beast(b, m, x) { b.add(box(0.8, 0.42, 0.42), m, [x, 0.62, 0]).add(box(0.32, 0.32, 0.3), m, [x + 0.52, 0.86, 0]).add(box(0.12, 0.14, 0.26), '#3a2c25', [x + 0.7, 0.8, 0]); for (const s of [-1, 1]) { for (const e of [-1, 1]) b.add(box(0.11, 0.42, 0.11), m, [x + s * 0.28, 0.21, e * 0.14]); b.add(cone(0.05, 0.2, 5), '#fff6e2', [x + 0.5, 1.08, s * 0.13], [s * 0.5, 0, 0]); } }
const wheels = (b, r, xs, z, m = '#2a2d33') => { for (const x of xs) for (const s of [-1, 1]) b.add(cyl(0.5, 0.5, 0.1, 12), m, [x, r, s * z], [PI / 2, 0, 0], [r * 2, 1, r * 2]); };
const RIDES = [
  (b, c) => { for (const x of [-0.6, 0.6]) b.add(cyl(0.28, 0.28, 0.95, 9), '#a59c8a', [x, 0.28, 0], [PI / 2, 0, 0]); b.add(box(1.7, 0.12, 0.6), c.trunk, [0, 0.6, 0]); for (const s of [-1, 1]) b.add(cyl(0.05, 0.05, 0.8, 5), c.trunk, [s * 0.55, 1, 0]); b.add(box(1.5, 0.08, 0.9), '#b9824a', [0, 1.42, 0]); },   // 돌바퀴 통나무차
  (b, c) => { cart(b, c); beast(b, '#a87c52', 1.7); },
  (b, c, i) => { b.add(box(0.9, 0.12, 0.7), c.trunk, [0, 0.42, 0]).add(cyl(0.45, 0.45, 0.5, 12), ['#c9803f', '#3f8f7d', '#d8432f'][i % 3], [0.15, 0.72, 0], [0, 0, 0], [0.9, 1, 0.8]); wheels(b, 0.36, [0], 0.44, '#e0b647'); beast(b, '#e9dcc0', 1.35); },
  (b, c, i) => { b.add(box(1.4, 0.4, 0.72), c.trunk, [0, 0.55, 0]).add(cyl(0.42, 0.42, 1.3, 12), ['#fff6e0', '#d9b8a0', '#b9cfe0'][i % 3], [0, 0.85, 0], [0, 0, PI / 2], [0.9, 1, 0.9]); wheels(b, 0.3, [-0.45, 0.45], 0.42, '#5a3a26'); beast(b, '#8a5d38', 1.65); },
  (b, c, i) => { b.add(cyl(0.3, 0.3, 1, 12), '#3a3c42', [0.4, 0.62, 0], [0, 0, PI / 2]).add(cyl(0.09, 0.12, 0.5, 8), '#c9803f', [0.7, 1.1, 0]).add(box(0.75, 0.85, 0.66), ['#8c3b2e', '#2f6f5b', '#3c5a8a'][i % 3], [-0.4, 0.75, 0]).add(box(0.9, 0.08, 0.78), '#2a2d33', [-0.4, 1.2, 0]).glow(sph(0.1, 8, 6), '#ffe27a', [0.92, 0.62, 0]); wheels(b, 0.26, [-0.45, 0.45], 0.36); },
  (b, c, i) => { if (i % 4 === 3) { b.add(box(1.9, 0.75, 0.7), '#5cb85c', [0, 0.6, 0]).add(box(1.7, 0.28, 0.72), '#bfe3f7', [0, 0.74, 0]).add(box(1.92, 0.06, 0.72), '#fff', [0, 1, 0]); wheels(b, 0.18, [-0.6, 0.6], 0.32); } else car(b, c, ['#e5674b', '#ffce3a', '#4a9fd8'][i % 4]); },
  (b, c, i) => { b.add(box(1.3, 0.25, 0.7), '#dfe6f5', [0, 0.42, 0]).add(dome(0.36, 14, 6), '#9fe9ff', [0.15, 0.54, 0]).add(box(0.4, 0.3, 0.6), ['#ff9d6a', '#6c7bf0', '#59f0e0'][i % 3], [-0.45, 0.62, 0]); wheels(b, 0.2, [-0.45, 0, 0.45], 0.38, '#6b7190'); },
  (b, c, i) => { b.add(sph(0.6, 16, 9), i % 2 ? c.roof : c.wall, [0, 0.85, 0], [0, 0, 0], [1.25, 0.34, 1.1]).add(dome(0.34, 14, 6), '#d8fbff', [0, 0.98, 0]).glow(torus(0.62, 0.05, 24), c.trim, [0, 0.82, 0], [PI / 2, 0, 0], [1.1, 0.95, 1]).glow(cyl(0.12, 0.28, 0.06, 12), c.trim, [0, 0.58, 0]); },
];
const rides = []; let rideR = 1;
export function rideModel(era, i) { const b = new Builder(); RIDES[Math.min(era, 7)](b, palette(era), i); return b.build(); }
function setRides(era, grow, L) {
  rideR = L.ring + LANE.ride; const n = 2 + Math.floor(Math.min(grow, 7) / 2.4);
  if (rides.era !== era) { while (rides.length) disposeGroup(rides.pop().g); rides.era = era; }
  while (rides.length < n) { const i = rides.length, g = rideModel(era, i), sh = new THREE.Mesh(shade.geometry, shade.material); sh.userData.shared = true; sh.position.y = 0.06; sh.scale.set(2, 1, 1.1); g.add(sh); g.scale.setScalar(0.95); group.add(g); rides.push({ g, i, v: era < 4 ? 1.3 : 2.6 }); }
  rides.forEach((r, i) => { r.a = i / rides.length * PI * 2 + 0.4; });    // 같은 간격, 같은 빠르기라 부딪히지 않는다
}

/* ── 연기 ── */
const PUFFS = 60, smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.26, 1), new THREE.MeshLambertMaterial({ color: '#f1eee8' }), PUFFS); smoke.frustumCulled = false; smoke.count = 0; group.add(smoke);
let clock = 0;
function updateSmoke(dt) {
  clock += dt; const src = Math.min(20, smokes.length), step = smokes.length / Math.max(1, src); let n = 0;
  for (let i = 0; i < src; i++) { const o = smokes[Math.floor(i * step)]; for (let j = 0; j < 3; j++) { const t = (clock * 0.28 + i * 0.37 + j / 3) % 1, k = Math.sin(Math.min(1, t * 1.15) * PI) * (0.5 + t * 0.9); smoke.setMatrixAt(n++, m4.compose(p.set(o.x + t * 0.5, o.y + t * 1.7, o.z), q.identity(), s.setScalar(Math.max(0.001, k)))); } }
  smoke.count = n; smoke.instanceMatrix.needsUpdate = true;
}

/* ── 움직임 ── */
const walkers = [], pick = a => a[Math.floor(Math.random() * a.length)];
export const crowd = (era, grow) => Math.min(MAX, Math.round(6 + Math.min(era, 7) * 2 + Math.min(grow, 7) * 1.4));
/* 도시가 바뀔 때마다 부른다. 가까운 길이 없으면 다른 길에서 다시 나타난다 */
export function setTown(era, grow, L) {
  model(era); setRides(era, grow, L); nodes = paths(L); const n = crowd(era, grow);
  while (walkers.length > n) walkers.pop();
  while (walkers.length < n) { const i = walkers.length; walkers.push({ kind: i % KINDS, k: 0.6 + (i * 0.37 % 1) * 0.16, v: 0.9 + (i * 0.61 % 1) * 0.7, t: i, wait: 0, x: null, ry: 0 }); }
  for (const w of walkers) {
    const near = w.x == null ? null : nodes.reduce((a, b) => (b.x - w.x) ** 2 + (b.z - w.z) ** 2 < (a.x - w.x) ** 2 + (a.z - w.z) ** 2 ? b : a);
    if (near && Math.hypot(near.x - w.x, near.z - w.z) < 2.5) { w.to = near; w.from = null; } else { w.from = pick(nodes); w.to = pick(w.from.to); const f = Math.random(); w.x = w.from.x + (w.to.x - w.from.x) * f; w.z = w.from.z + (w.to.z - w.from.z) * f; }
  }
}
export const positions = () => walkers.map(w => [w.x, w.z]);
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qx = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), off = new THREE.Vector3();
export function update(dt) {
  updateSmoke(dt); for (const r of rides) { r.a += r.v / rideR * dt; r.g.position.set(Math.cos(r.a) * rideR, 0, Math.sin(r.a) * rideR); r.g.rotation.y = -r.a - PI / 2; }
  if (!walkers.length) return; const n = meshes.map(() => 0); let i = 0;
  for (const w of walkers) {
    let go = 0;
    if (w.wait > 0) w.wait -= dt;
    else {
      const dx = w.to.x - w.x, dz = w.to.z - w.z, d = Math.hypot(dx, dz), step = w.v * dt;
      if (d <= step) { const next = w.to.to.filter(o => o !== w.from); w.from = w.to; w.to = pick(next.length ? next : w.from.to); w.x = w.from.x; w.z = w.from.z; if (Math.random() < 0.06) w.wait = 1 + Math.random() * 2.5; }
      else { w.x += dx / d * step; w.z += dz / d * step; go = 1; const a = Math.atan2(dx, dz); w.ry += Math.atan2(Math.sin(a - w.ry), Math.cos(a - w.ry)) * Math.min(1, dt * 8); }
    }
    w.t += dt * w.v * 6.5; const sw = Math.sin(w.t) * 0.55 * go, k = w.k, side = 0.26, bx = w.x - Math.cos(w.ry) * side, bz = w.z + Math.sin(w.ry) * side, y = Math.abs(Math.cos(w.t)) * 0.07 * go;   // 오른쪽으로 비켜 걷는다
    const M = meshes[w.kind], at = n[w.kind]++; s.setScalar(k);
    q.setFromAxisAngle(Y, w.ry).multiply(qx.setFromAxisAngle(X, 0)); m4.compose(p.set(bx, y * k + 0.05, bz), q, s); M.body.setMatrixAt(at, m4);
    for (const [part, d] of [['legL', 1], ['legR', -1]]) { q.setFromAxisAngle(Y, w.ry); off.set(PIVOT[part][0], HIP, 0).multiplyScalar(k).applyQuaternion(q); q.multiply(qx.setFromAxisAngle(X, sw * d)); m4.compose(p.set(bx + off.x, off.y + y * k + 0.05, bz + off.z), q, s); M[part].setMatrixAt(at, m4); }
    shade.setMatrixAt(i++, m4.compose(p.set(bx, 0.065, bz), q.identity(), s));
  }
  meshes.forEach((M, k) => { for (const part of PART) { M[part].count = n[k]; M[part].instanceMatrix.needsUpdate = true; } }); shade.count = i; shade.instanceMatrix.needsUpdate = true;
}
