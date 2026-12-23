/* 들판 장면: 거리별 구역, 흔들리는 수풀, 채찍을 던져 이정우를 뽑는 연출. 뽑는 규칙은 sim.js의 throwWhip에 있다 */
import { THREE, Builder, box, sph, cyl, cone, ico, torus, disposeGroup, setSky } from './gfx.js';
import { palette, hsl } from './palette.js';
import { BAL as B } from './balance.js';
import { ZONES, GRADE_COLORS } from './data.js';
import { burst } from './fx.js';
import * as M from './sim.js';
import { Jeongwoo, SPARK } from './jeongwoo.js';
import { Whip } from './whips.js';
import { openSpace } from './space.js';
import { Bush, LEAVES } from './bushes.js';

export const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, 1, 0.3, 260);
scene.add(new THREE.HemisphereLight('#ffffff', '#b59a78', 1.8)); const sun = new THREE.DirectionalLight('#fff1d6', 2); sun.position.set(-10, 22, 14); scene.add(sun);
const U = 0.6;                                              // 1m = 0.6
const zEnd = B.fieldEnd * U, zoneZ = i => i < 5 ? B.zoneFrom[i] * U : zEnd + 5;
export const halfW = z => aspect < 0.9 ? Math.min(6.5, 2.3 + z * 0.16) : Math.min(13, 3.2 + z * 0.36);     // 그 거리에서 화면에 보이는 폭
let planted = '', S = null, ground = null, aspect = 1, colors = null;
export function resize(w, h) { aspect = w / h; planted = ''; camera.aspect = aspect; camera.fov = aspect < 0.9 ? 58 : 44; camera.updateProjectionMatrix(); }

export function build(state) {
  S = state; endThrow(); if (ground) disposeGroup(ground);
  const c = palette(S.era), b = new Builder(), col = new THREE.Color(), far = new THREE.Color('#3a2c78'); let sd = 11 + S.era;
  const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const zoneCol = i => '#' + col.set(c.ground).lerp(far, i * 0.17).getHexString();
  for (let i = 0; i < 5; i++) {
    const z0 = zoneZ(i) - (i ? 0 : 14), z1 = zoneZ(i + 1); b.add(box(1, 0.5, 1), zoneCol(i), [0, -0.25 - i * 0.002, -(z0 + z1) / 2], [0, 0, 0], [90, 1, z1 - z0]);
    if (i) for (let k = -7; k <= 7; k++) b.add(box(1.5, 0.05, 0.16), '#fff6e0', [k * 3, 0.03, -zoneZ(i)]);
    /* 구역마다 다른 풍경 */
    const n = 10 + i * 5;
    for (let k = 0; k < n; k++) {
      const z = z0 + 1.5 + R() * (z1 - z0 - 2), side = k % 2 ? 1 : -1, x = side * (halfW(Math.max(0, z)) + 2.2 + R() * 13), s = 0.8 + R() * 0.9;
      if (i === 0) { b.add(ico(0.7), c.leaf, [x, 0.3 * s, -z], [R() * 3, 0, 0], s); b.add(sph(0.12, 6, 5), ['#ffd84d', '#ff8fb3', '#ffffff'][k % 3], [x * 0.9, 0.35, -z + 0.7]); }
      else if (i === 1) { b.add(cyl(0.2, 0.3, 1.6, 6), c.trunk, [x, 0.8 * s, -z], [0, 0, 0], s).add(ico(1.35), c.leaf, [x, 2.5 * s, -z], [R() * 3, R(), 0], s); }
      else if (i === 2) { b.add(sph(1, 9, 6), k % 3 ? c.leaf : zoneCol(1), [x * 1.1, 0, -z], [0, 0, 0], [3 * s, 1.5 * s, 2.2 * s]); }
      else if (i === 3) { b.add(cone(1.3, 5.5, 5), k % 2 ? '#8b6f6a' : '#a5867a', [x * 1.05, 2.2 * s, -z], [0, R() * 3, (R() - 0.5) * 0.2], s); }
      else { b.glow(cone(0.5, 3.4, 5), hsl(260 + R() * 100, 0.8, 0.68), [x, 1.4 * s, -z], [(R() - 0.5) * 0.4, 0, (R() - 0.5) * 0.5], s); if (k % 3 === 0) b.add(torus(0.9, 0.16, 14), '#c9a7ff', [x, 3.6 * s, -z], [1.2, R(), 0], s); }
    }
  }
  /* 구역 표지판 */
  for (let i = 1; i < 5; i++) for (const s of [-1, 1]) b.add(cyl(0.09, 0.09, 1.7, 5), c.trunk, [s * (halfW(zoneZ(i)) + 1), 0.85, -zoneZ(i)]).add(box(1.3, 0.55, 0.12), '#fff6e0', [s * (halfW(zoneZ(i)) + 1), 1.6, -zoneZ(i)]);
  ground = b.build(); scene.add(ground); colors = c; plant(); setSky(scene, ...c.sky); scene.fog = new THREE.Fog(c.sky[1], 45, 130);
}

/* ── 수풀: 지금 닿는 거리에 던질 수풀이 나란히 있고, 나머지는 구역마다 흩어져 있다 ── */
const near = [], far = [], rnd = (a, b) => a + Math.random() * (b - a);
const reach = () => Math.max(4, M.reach(S) * U);           // 아주 가까우면 손잡이에 가려서 조금 띄운다
/* 힘이나 채찍이 바뀌어 닿는 거리가 달라지면 다시 심는다 */
function plant() {
  const r = reach(), z = M.zoneAt(M.reach(S)), key = `${r.toFixed(2)}|${S.era}|${aspect.toFixed(2)}`; if (key === planted || !colors) return; planted = key;
  for (const b of [...near, ...far]) b.dispose(); near.length = far.length = 0; const w = halfW(r) * 0.78, n = Math.max(3, Math.min(5, 2 * Math.floor(w / 2.6) + 1)), size = Math.min(1.7, (aspect < 0.9 ? 0.72 : 0.9) + r * 0.013);
  for (let i = 0; i < n; i++) { const k = i / (n - 1) * 2 - 1; near.push(new Bush(colors, z, size).put(k * w, -r + Math.abs(k) * r * 0.06)); }
  for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) {
    const d = rnd(Math.max(2, zoneZ(i) + 1.5), Math.min(zEnd, zoneZ(i + 1) - 1.5)), h = halfW(d), x = (k - 1.5) / 1.5 * h * 0.9 + rnd(-0.6, 0.6); if (Math.abs(d - r) < 3.2 || d < r && Math.abs(x) < h * 0.55) continue;   // 던질 수풀과 날아가는 길은 비워 둔다
    far.push(new Bush(colors, i, 0.8 + d * 0.012).put(x, -d));
  }
  for (const b of [...near, ...far]) scene.add(b.g); aim = Math.max(-1, Math.min(1, aim));
}
/* 고른 수풀. 어느 수풀이든 확률은 같다 */
export let aim = 0;
export function drag(dx) { aim = Math.max(-1, Math.min(1, aim + dx / (Math.min(innerWidth, 900) * 0.42))); }
const target = () => near[Math.round((aim + 1) / 2 * (near.length - 1))];
export let tap = null; export const setTap = f => { tap = f; };
/* 화면에서 누른 수풀을 고른다 */
export function pickAt(x, y) {
  let b = null, bd = 70; near.forEach((o, i) => { const p = toScreen(o.x, 0.9 * o.size, o.z), d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; b = i; } });
  if (b === null || T) return false; aim = b / (near.length - 1) * 2 - 1; return true;
}

/* 창이 가린 만큼 화면의 중심을 부드럽게 옮긴다 */
const pad = { r: 0, b: 0, x: 0, y: 0 }; export function setPad(r, b) { pad.r = r; pad.b = b; }
/* 좁은 화면: 던질 수풀이 창에 가리면 보일 만큼만 올린다 */
const lift = () => { const b = near[0]; return b ? Math.max(0, toScreen(b.x, 0, b.z).y + pad.y - (innerHeight - pad.b - 16)) : 0; };
function movePad(dt) {
  const k = 1 - Math.exp(-dt * 9), ease = (v, to) => Math.abs(to - v) < 0.5 ? to : v + (to - v) * k; pad.x = ease(pad.x, pad.r / 2); pad.y = ease(pad.y, !pad.b ? 0 : T?.st === 'show' ? pad.b * 0.38 : lift());
  if (pad.x || pad.y) camera.setViewOffset(innerWidth, innerHeight, pad.x, pad.y, innerWidth, innerHeight); else if (camera.view?.enabled) camera.clearViewOffset();
}
/* ── 카메라: 닿는 곳까지 보여 주고, 드러나는 순간에는 가까이 간다 ── */
const look = new THREE.Vector3(0, 0, -5), pos = new THREE.Vector3(0, 8, 10), tl = new THREE.Vector3(), tp = new THREE.Vector3();
let shakeT = 0, shakeP = 0; export function shake(p, t = 0.6) { shakeT = t; shakeP = p; }
function moveCam(dt) {
  movePad(dt); const r = reach(), show = T?.st === 'show'; let v = 5;
  if (show) { const k = T.big, d = (aspect < 0.9 ? 7.5 : 6.5) + k * (aspect < 0.9 ? 4.4 : 2.6); tl.set(T.to.x, 1.25 * k, T.to.z + 1); tp.set(T.to.x * 0.8, 1.6 + k * 1.3, T.to.z + 1 + d); v = 9; }
  else { tl.set(0, 0, -r * 0.5); tp.set(0, 5 + r * 0.42, 7 + r * 0.16); }
  const k = 1 - Math.exp(-dt * v); look.lerp(tl, k); pos.lerp(tp, k); camera.position.copy(pos); camera.lookAt(look);
  if (shakeT > 0) { shakeT -= dt; const a = shakeP * Math.max(0, shakeT); camera.position.x += (Math.random() - 0.5) * a; camera.position.y += (Math.random() - 0.5) * a; }
  camera.updateMatrixWorld();
}
export function sparkle(j) { const p = j.g.position, k = j.scale; burst([p.x, p.y + 1.3 * k, p.z + 0.3], { kind: 'star', color: SPARK[j.w.color], n: 2, speed: 0.7, up: 0.8, g: 0.5, size: 0.7, spread: 1.5 * k, life: 0.8 }); }

/* ── 던지기: 날아가기 → (튕기기) → 드러나기 → 끌어오기 ── */
let T = null, cb = {};
export const setCallbacks = o => { cb = o; };
export const busy = () => !!T;
/* r: sim의 throwWhip 결과. 이미 뽑혀서 보관함에 있고 여기서는 보여 주기만 한다 */
export function launch(r) {
  const b = target(), w = new Whip(S.whip, S.whips[S.whip]); scene.add(w.g); if (w.D.space) openSpace(2.4);
  T = { w, r, st: 'fly', t: 0, b, to: new THREE.Vector3(b.x, 0.9, b.z), got: r.got.map(g => ({ r: g, j: new Jeongwoo(g.w, S.era) })) }; T.big = Math.max(...T.got.map(g => g.j.scale));
}
/* 연출을 끝내고 결과를 알린다. 들판을 떠날 때도 부른다 */
export function endThrow() { if (!T) return; clearView(false); const t = T; T = null; t.w.dispose(); t.got.forEach(g => g.j.dispose()); beam.visible = false; cb.caught?.(t.r.got); }
/* 튕겨서 갈 수풀: 다음 구역에서 가장 가까운 것 */
function hop() {
  const l = far.filter(b => b.zone === T.r.zone).sort((a, b) => Math.hypot(a.x - T.b.x, a.z - T.b.z) - Math.hypot(b.x - T.b.x, b.z - T.b.z)); if (l[0]) return l[0];
  const b = new Bush(colors, T.r.zone, T.b.size).put(T.b.x * 0.5, -(zoneZ(T.r.zone) + 3)); scene.add(b.g); far.push(b); return b;
}
function hit(b, n) { b.pop(); burst([b.x, 0.9 * b.size, b.z], { kind: 'leaf', color: LEAVES[b.zone](colors), n, speed: 3.6, up: 5, g: 8, size: 1.3 * b.size, spread: 1.4 * b.size, life: 0.9 }); }
/* 가까이 간 카메라 앞을 막는 수풀은 드러나는 동안 감춘다 */
const clearView = on => { for (const b of [...near, ...far]) b.g.visible = !on || b === T.b || b.z < T.b.z + 0.6 || Math.abs(b.x - T.b.x) > 3.4 + (b.z - T.b.z) * 0.3; };
function show() {
  clearView(true);
  hit(T.b, 34); T.w.strike([T.to.x, 1, T.to.z]);
  T.got.forEach((g, i) => { g.x = T.to.x + (T.got.length > 1 ? (i ? 1 : -1) * (0.45 + g.j.scale * 0.55) : 0); g.j.g.position.set(g.x, 0, T.to.z); g.j.ring(); scene.add(g.j.g); });
  const best = T.got.reduce((a, b) => b.j.w.grade > a.j.w.grade ? b : a).j.w; beam.material.color.set(best.grade ? GRADE_COLORS[best.grade] : '#ffffff'); beam.position.set(T.to.x, 0, T.to.z + 0.6); beam.visible = true;
  cb.show?.(T.got.map(g => g.j), T.r);
}
/* 손잡이는 채찍이 길어져도 화면 오른쪽 아래에 크게 보인다 */
const HAND = new THREE.Vector3(), hand = () => HAND.set(aspect < 0.9 ? 0.5 : 0.3, aspect < 0.9 ? -0.22 : -0.3, 0.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(9.5).add(camera.position), ez = x => x * x * (3 - 2 * x), FLY = 0.42, HOP = 0.4, SHOW = 1.05, PULL = 0.7;
const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 9, 28, 1, true).translate(0, 4.5, 0), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.4, side: THREE.BackSide, depthWrite: false })); beam.visible = false; scene.add(beam);
function updateThrow(dt) {
  if (!T) return; T.t += dt; const { w, to } = T; w.h.copy(hand());
  const next = st => { T.st = st; T.t = 0; };
  if (T.st === 'fly') {
    const k = Math.min(1, T.t / FLY), u = k * k; w.e.lerpVectors(HAND, to, u); w.e.y += Math.sin(u * Math.PI) * (1.6 + to.length() * 0.14); w.c.lerpVectors(HAND, to, u * 0.45); w.c.y += 1.5 + to.length() * 0.18 * (1 - u * 0.5);
    if (k >= 1) { if (T.r.zone !== T.r.from) { hit(T.b, 12); w.strike([to.x, 0.8, to.z]); T.b0 = to.clone(); T.b = hop(); cb.bounce?.(); next('hop'); } else { show(); next('show'); } }
  } else if (T.st === 'hop') {                              // 고무 채찍: 통 튀어 다음 구역으로
    const k = Math.min(1, T.t / HOP); to.set(T.b0.x + (T.b.x - T.b0.x) * k, 0.9, T.b0.z + (T.b.z - T.b0.z) * k); w.e.copy(to).y += Math.sin(k * Math.PI) * 3.4; w.c.lerpVectors(HAND, to, 0.5); w.c.y += 1.5 + Math.sin(k * Math.PI) * 2;
    if (k >= 1) { show(); next('show'); }
  } else if (T.st === 'show') {                             // 수풀에서 튀어나와 누구인지 드러난다
    const k = Math.min(1, T.t / 0.45), up = Math.sin(k * Math.PI) * 1.7;
    T.got.forEach(({ j, x }) => { j.g.position.set(x, up * j.scale ** 0.5, to.z + ez(k) * (0.7 + j.scale * 0.5)); j.g.scale.setScalar(j.scale * Math.min(1, 0.25 + k * 1.1)); j.g.rotation.y = (1 - ez(k)) * 6.28; j.setPose('hit'); if (SPARK[j.w.color] && Math.random() < dt * 8) sparkle(j); });
    beam.scale.set(T.big * Math.min(1, k * 1.5), 1, T.big * Math.min(1, k * 1.5)); beam.material.opacity = 0.5 * Math.min(1, (SHOW - T.t) * 4);
    const g = T.got[0].j.g.position; w.e.set(g.x, g.y + 1 * T.got[0].j.scale, g.z); w.c.lerpVectors(HAND, w.e, 0.5); w.c.y += 0.5;
    if (T.t >= SHOW) { beam.visible = false; clearView(false); T.p0 = w.e.clone(); T.got.forEach(o => { o.s0 = o.j.g.position.clone(); }); next('pull'); }
  } else {
    const k = Math.min(1, T.t / PULL), u = ez(k); w.e.lerpVectors(T.p0, HAND, u * 0.9); w.e.y += Math.sin(u * Math.PI) * 1.6; w.c.lerpVectors(HAND, w.e, 0.5); w.c.y += 0.4;
    T.got.forEach(({ j, s0 }) => { j.g.position.copy(s0).add(w.e).sub(T.p0); j.g.rotation.y = T.t * 11; j.g.scale.setScalar(j.scale * (1 - (w.D.suck ? 0.95 : 0.55) * u)); });
    if (k >= 1) { endThrow(); return; }
  }
  T.got.forEach(g => g.j.update(dt)); w.update(dt); w.shape(T.st === 'show' ? 0.9 : 1.15 + to.length() * 0.018, 0.95);
}
/* 고른 수풀까지의 점선과 고리 */
const guide = new THREE.InstancedMesh(new THREE.CircleGeometry(0.13, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false }), 9), ring = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd84d', transparent: true, opacity: 0.95, depthWrite: false }));
guide.frustumCulled = false; scene.add(guide, ring); const gm = new THREE.Matrix4(); let ringT = 0;
function updateGuide(dt) {
  guide.visible = ring.visible = !T; if (T) return; const b = target(), d = Math.hypot(b.x, b.z);
  for (let i = 0; i < 9; i++) { const f = (i + 1) / 10 * (1 - 1.4 * b.size / d), k = 0.7 + d * f * 0.05; gm.makeScale(k, 1, k).setPosition(b.x * f, 0.06, b.z * f); guide.setMatrixAt(i, gm); }
  guide.instanceMatrix.needsUpdate = true; ringT += dt; ring.position.set(b.x, 0.09, b.z); ring.scale.setScalar(b.size * (1.65 + Math.sin(ringT * 5) * 0.07));
}
export function update(dt) { Jeongwoo.iconSize = 1.5; if (!T) plant(); moveCam(dt); for (const b of near) b.update(dt); for (const b of far) b.update(dt); updateThrow(dt); updateGuide(dt); }
const v = new THREE.Vector3();
export function toScreen(x, y, z) { v.set(x, y, z).project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, ok: v.z < 1 }; }
/* 구역 이름표 자리 */
export const zoneLabels = () => ZONES.map((n, i) => ({ n, ...toScreen(0, 0, -(i ? zoneZ(i) + 0.9 : 1.2)), on: !T && zoneZ(i) < reach() * 1.25 }));
export const landScreen = (y = 1.6) => T ? toScreen(T.to.x, y * T.big, T.to.z + 1) : null;
/* 화면 가운데 앞쪽에 터지는 축하 */
export function celebrate(colors, n) { const d = new THREE.Vector3(0, 0, -9).applyQuaternion(camera.quaternion).add(camera.position); burst(d.toArray(), { kind: 'star', color: colors, n, speed: 5, up: 5, g: 6, size: 1.5, spread: 2, life: 1.3 }); }
