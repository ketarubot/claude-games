/* 들판 장면: 거리별 구역, 야생 이정우, 채찍 던지기 */
import { THREE, Builder, box, sph, cyl, cone, ico, torus, disposeGroup, skyTexture } from './gfx.js';
import { palette, hsl } from './palette.js';
import { BAL as B } from './balance.js';
import { ZONES, GIANT } from './data.js';
import { burst } from './fx.js';
import * as M from './sim.js';
import { Jeongwoo, SPARK } from './jeongwoo.js';
import { Whip } from './whips.js';
import { openSpace } from './space.js';

export const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, 1, 0.3, 260);
scene.add(new THREE.HemisphereLight('#ffffff', '#b59a78', 1.8)); const sun = new THREE.DirectionalLight('#fff1d6', 2); sun.position.set(-10, 22, 14); scene.add(sun);
const U = 0.6;                                              // 1m = 0.6
const zEnd = B.fieldEnd * U, zoneZ = i => i < 5 ? B.zoneFrom[i] * U : zEnd + 5;
export const halfW = z => aspect < 0.9 ? Math.min(6.5, 2.3 + z * 0.16) : Math.min(13, 3.2 + z * 0.36);     // 그 거리에서 조준이 닿는 폭
let S = null, ground = null, aspect = 1;
export function resize(w, h) { aspect = w / h; camera.aspect = aspect; camera.fov = aspect < 0.9 ? 58 : 44; camera.updateProjectionMatrix(); }

export function build(state) {
  S = state; endThrow(); clearWilds(); if (ground) disposeGroup(ground);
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
  ground = b.build(); scene.add(ground); scene.background = skyTexture(...c.sky); scene.fog = new THREE.Fog(c.sky[1], 45, 130);
}

/* ── 카메라: 지금 채찍이 닿는 곳까지 보여 준다 ── */
const look = new THREE.Vector3(0, 0, -5), pos = new THREE.Vector3(0, 8, 10), tl = new THREE.Vector3(), tp = new THREE.Vector3();
export let aim = 0; const AIM = () => aspect < 0.9 ? 0.2 : 0.36;
export function drag(dx) { aim = Math.max(-AIM(), Math.min(AIM(), aim + dx * (aspect < 0.9 ? 0.0018 : 0.0014))); }
let shakeT = 0, shakeP = 0; export function shake(p, t = 0.6) { shakeT = t; shakeP = p; }
const reach = () => M.whipStats(S).len * U;
function moveCam(dt) {
  const r = reach(); tl.set(0, 0, -r * 0.5); tp.set(0, 5 + r * 0.42, 7 + r * 0.16);
  const k = 1 - Math.exp(-dt * 5); look.lerp(tl, k); pos.lerp(tp, k); camera.position.copy(pos); camera.lookAt(look);
  if (shakeT > 0) { shakeT -= dt; const a = shakeP * Math.max(0, shakeT); camera.position.x += (Math.random() - 0.5) * a; camera.position.y += (Math.random() - 0.5) * a; }
}
/* ── 야생 이정우 ── */
const PER = () => aspect < 0.9 ? [3, 4, 3, 3, 4] : [5, 5, 4, 4, 5], wilds = [], rnd = (a, b) => a + Math.random() * (b - a);
const spot = i => { const z = rnd(Math.max(3, zoneZ(i) + 0.6), Math.min(zEnd, zoneZ(i + 1) - 0.8)), h = halfW(z) * 0.85; return [rnd(-h, h), -z]; };
function spawn(i) {
  const w = M.rollWild(S, i), j = new Jeongwoo(w, S.era), [x, z] = spot(i);
  j.g.position.set(x, 0, z); j.g.rotation.y = rnd(0, 6); j.ring(); if (w.size >= GIANT) j.icon(w.size > GIANT ? '👑' : '⭐'); scene.add(j.g);
  wilds.push({ w, j, zone: i, tx: x, tz: z, wait: rnd(0, 3), life: rnd(45, 90), born: 0 });
}
export const wildList = () => wilds;
function clearWilds() { wilds.forEach(o => o.j.dispose()); wilds.length = 0; }
function refill() { const per = PER(); for (let i = 0; i < 5; i++) for (let n = wilds.filter(o => o.zone === i).length; n < per[i]; n++) spawn(i); }
const FUN = ['idle', 'idle', 'dance', 'snack', 'nap'];
export function sparkle(j) { const p = j.g.position, k = j.scale; burst([p.x, p.y + 1.3 * k, p.z + 0.3], { kind: 'star', color: SPARK[j.w.color], n: 2, speed: 0.7, up: 0.8, g: 0.5, size: 0.7, spread: 1.5 * k, life: 0.8 }); }
function updateWilds(dt) {
  for (let i = wilds.length - 1; i >= 0; i--) {
    const o = wilds[i], g = o.j.g; o.born += dt;
    if (SPARK[o.w.color] && Math.random() < dt * 2.2) sparkle(o.j);
    if (o.held) { o.j.update(dt); continue; }
    o.life -= dt; if (o.life <= 0 && o.w.size < 3) { g.scale.multiplyScalar(1 - Math.min(1, dt * 6)); if (g.scale.x < 0.05) { o.j.dispose(); wilds.splice(i, 1); } continue; }
    g.scale.setScalar(o.j.scale * Math.min(1, o.born * 2.5));
    const dx = o.tx - g.position.x, dz = o.tz - g.position.z, d = Math.hypot(dx, dz);
    if (d > 0.1) { const v = Math.min(d, 1.5 * dt); g.position.x += dx / d * v; g.position.z += dz / d * v; g.rotation.y = Math.atan2(dx, dz); o.j.setPose('walk'); }
    else if ((o.wait -= dt) <= 0) { [o.tx, o.tz] = spot(o.zone); const r = Math.min(1, 4 / Math.hypot(o.tx - g.position.x, o.tz - g.position.z)); o.tx = g.position.x + (o.tx - g.position.x) * r; o.tz = g.position.z + (o.tz - g.position.z) * r; o.wait = rnd(1.5, 5); o.fun = FUN[Math.floor(rnd(0, FUN.length))]; }
    else { o.j.setPose(o.fun || 'idle'); g.rotation.y += (0 - g.rotation.y) * Math.min(1, dt * 4); }
    o.j.update(dt, 0.6);
  }
  refill();
}
/* ── 던지기: 누르면 게이지가 왕복하고, 떼면 날아가 가장 가까운 이정우를 끌어온다 ── */
let chargeT = -1, T = null, cb = {};
export const setCallbacks = o => { cb = o; };
export const charging = () => chargeT >= 0;
export const busy = () => !!T;
/* 0~1을 왕복. 가까운 쪽에서 시작한다 */
export const gauge = () => { const k = chargeT / M.whipStats(S).gaugeTime % 2; return k > 1 ? 2 - k : k; };
const landAt = g => { const d = reach() * (B.throwMin + (1 - B.throwMin) * g); return [Math.sin(aim) * d, -Math.cos(aim) * d]; };
export function charge() { if (T || chargeT >= 0 || M.bagFull(S)) return false; chargeT = 0; return true; }
export function cancel() { chargeT = -1; }
const near = (x, z, max) => { let b = null, bd = max; for (const o of wilds) { const p = o.j.g.position, d = Math.hypot(p.x - x, p.z - z); if (!o.held && o.life > 0 && d < bd) { bd = d; b = o; } } return b; };
export function release() {
  if (chargeT < 0) return; let [x, z] = landAt(gauge()); chargeT = -1; S.stats.throws++;
  if (!S.stats.catches) { const o = near(x, z, 1e9); if (o) { x = o.j.g.position.x; z = o.j.g.position.z; } }   // 첫 시도는 반드시 성공
  const w = new Whip(S.whip, S.whips[S.whip]); scene.add(w.g); if (w.D.space) openSpace(1.7);
  T = { w, st: 'fly', t: 0, to: new THREE.Vector3(x, 0.9, z), got: [], first: !S.stats.catches };
}
function endThrow() { if (!T) return; const t = T; T = null; t.w.dispose(); t.got.forEach(g => g.o.j.dispose()); t.got.forEach(g => { const i = wilds.indexOf(g.o); if (i >= 0) wilds.splice(i, 1); }); if (t.got.length) cb.caught?.(t.got.map(g => g.r)); }
function grab(o) { const r = M.catchWild(S, o.w); if (!r) return; o.held = true; o.j.icon(null); o.j.setPose('hit'); o.from = o.j.g.position.clone(); T.got.push({ o, r }); }
function land() {
  const { to } = T, st = M.whipStats(S), R = st.radius * U, o = near(to.x, to.z, T.first ? 1e9 : R);
  if (!o && st.bounce && !T.bounced) { const n = near(to.x, to.z, R * st.bounceRadius); if (n) { T.bounced = true; T.b0 = to.clone(); T.b1 = n; T.w.strike([to.x, 0.6, to.z]); cb.bounce?.(); return 'bounce'; } }
  if (o) { grab(o); if (T.got.length && Math.random() < st.twin) { const n = near(to.x, to.z, R * 2.5); if (n) grab(n); } }
  T.w.strike([to.x, 1, to.z]); cb.land?.(T.got.map(g => g.o)); return T.got.length ? 'grip' : 'back';
}
/* 손잡이는 채찍이 길어져도 화면 오른쪽 아래에 크게 보인다 */
const HAND = new THREE.Vector3(), hand = () => HAND.set(aspect < 0.9 ? 0.5 : 0.3, aspect < 0.9 ? -0.22 : -0.3, 0.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(9.5).add(camera.position), ez = x => x * x * (3 - 2 * x), FLY = 0.42, GRIP = 0.22, PULL = 0.75, BACK = 0.4;
function updateThrow(dt) {
  if (chargeT >= 0) chargeT += dt;
  if (!T) return; T.t += dt; const { w, to } = T; w.h.copy(hand());
  const next = (st) => { T.st = st; T.t = 0; };
  if (T.st === 'fly') {
    const k = Math.min(1, T.t / FLY), u = k * k; w.e.lerpVectors(HAND, to, u); w.e.y += Math.sin(u * Math.PI) * (1.6 + to.length() * 0.14); w.c.lerpVectors(HAND, to, u * 0.45); w.c.y += 1.5 + to.length() * 0.18 * (1 - u * 0.5);
    if (k >= 1) next(land());
  } else if (T.st === 'bounce') {                           // 고무 채찍: 통 튀어 한 번 더
    const k = Math.min(1, T.t / 0.35), p = T.b1.j.g.position; to.set(T.b0.x + (p.x - T.b0.x) * k, 0.9, T.b0.z + (p.z - T.b0.z) * k); w.e.copy(to).y += Math.sin(k * Math.PI) * 2.6; w.c.lerpVectors(HAND, to, 0.5); w.c.y += 1.5 + Math.sin(k * Math.PI) * 2;
    if (k >= 1) next(land());
  } else if (T.st === 'grip') { w.e.copy(to).y += Math.sin(T.t * 60) * 0.05; w.c.lerpVectors(HAND, to, 0.5); w.c.y += 0.6; if (T.t >= GRIP) next('pull'); }
  else {
    const pull = T.st === 'pull', k = Math.min(1, T.t / (pull ? PULL : BACK)), u = ez(k);
    w.e.lerpVectors(to, HAND, u * 0.92); w.e.y += Math.sin(u * Math.PI) * (pull ? 2.4 : 0.6); w.c.lerpVectors(HAND, w.e, 0.5); w.c.y += pull ? 0.4 : 1.2 * (1 - u);
    if (k >= 1) { endThrow(); return; }
  }
  T.got.forEach(({ o }, i) => { const g = o.j.g; g.position.copy(w.e); g.position.x += i * 1.2; g.position.y = Math.max(0, w.e.y - 1.1 * o.j.scale); g.rotation.y = T.st === 'pull' ? T.t * 11 : 0; g.scale.setScalar(o.j.scale * (T.st === 'pull' ? 1 - (w.D.suck ? 0.95 : 0.45) * Math.min(1, T.t / PULL) : 1)); });
  w.update(dt); w.shape(1.15 + to.length() * 0.018, 0.95);
}
/* 조준선과 착지 고리 */
const guide = new THREE.InstancedMesh(new THREE.CircleGeometry(0.13, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false }), 24), ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd84d', transparent: true, opacity: 0.95, depthWrite: false }));
guide.frustumCulled = false; scene.add(guide, ring); const gm = new THREE.Matrix4();
function updateGuide() {
  guide.visible = !T; ring.visible = !T && chargeT >= 0; if (T) return; const r = reach();
  for (let i = 0; i < 24; i++) { const d = r * (i + 1) / 24, k = 0.7 + d * 0.05; gm.makeScale(k, 1, k).setPosition(Math.sin(aim) * d, 0.06, -Math.cos(aim) * d); guide.setMatrixAt(i, gm); }
  guide.instanceMatrix.needsUpdate = true;
  if (ring.visible) { const [x, z] = landAt(gauge()), k = M.whipStats(S).radius * U; ring.position.set(x, 0.09, z); ring.scale.set(k, 1, k); }
}
export function update(dt) { Jeongwoo.iconSize = 1.5; moveCam(dt); updateWilds(dt); updateThrow(dt); updateGuide(); }
const v = new THREE.Vector3();
export function toScreen(x, y, z) { v.set(x, y, z).project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, ok: v.z < 1 }; }
/* 구역 이름표 자리 */
export const zoneLabels = () => ZONES.map((n, i) => ({ n, ...toScreen(0, 0, -(i ? zoneZ(i) + 0.9 : 1.2)), on: zoneZ(i) < reach() * 1.25 }));
export const landScreen = () => T ? toScreen(T.to.x, 1.6, T.to.z) : null;
/* 화면 가운데 앞쪽에 터지는 축하 */
export function celebrate(colors, n) { const d = new THREE.Vector3(0, 0, -9).applyQuaternion(camera.quaternion).add(camera.position); burst(d.toArray(), { kind: 'star', color: colors, n, speed: 5, up: 5, g: 6, size: 1.5, spread: 2, life: 1.3 }); }
