/* 길을 걸어 다니는 이정우 주민. 장식이라 누를 수 없고 생산량에 영향이 없다.
   얼굴과 옷은 일꾼과 같은 함수로 그리고, 한 번에 그리도록 InstancedMesh를 쓴다 */
import { THREE, MAT, Builder } from './gfx.js';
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

/* ── 움직임 ── */
const walkers = [], pick = a => a[Math.floor(Math.random() * a.length)];
export const crowd = (era, grow) => Math.min(MAX, Math.round(6 + Math.min(era, 7) * 2 + Math.min(grow, 7) * 1.4));
/* 도시가 바뀔 때마다 부른다. 가까운 길이 없으면 다른 길에서 다시 나타난다 */
export function setTown(era, grow, L) {
  model(era); nodes = paths(L); const n = crowd(era, grow);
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
