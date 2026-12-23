/* 들판 장면: 거리별 구역, 야생 이정우, 채찍 던지기 */
import { THREE, Builder, box, sph, cyl, cone, ico, torus, disposeGroup, skyTexture } from './gfx.js';
import { palette, hsl } from './palette.js';
import { BAL as B } from './balance.js';
import { ZONES } from './data.js';
import * as M from './sim.js';
import { Jeongwoo } from './jeongwoo.js';

export const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, 1, 0.3, 260);
scene.add(new THREE.HemisphereLight('#ffffff', '#b59a78', 1.8)); const sun = new THREE.DirectionalLight('#fff1d6', 2); sun.position.set(-10, 22, 14); scene.add(sun);
const U = 0.6;                                              // 1m = 0.6
const zEnd = B.fieldEnd * U, zoneZ = i => i < 5 ? B.zoneFrom[i] * U : zEnd + 5;
export const halfW = z => aspect < 0.9 ? Math.min(6.5, 2.3 + z * 0.16) : Math.min(13, 3.2 + z * 0.36);     // 그 거리에서 조준이 닿는 폭
let S = null, ground = null, aspect = 1;
export function resize(w, h) { aspect = w / h; camera.aspect = aspect; camera.fov = aspect < 0.9 ? 58 : 44; camera.updateProjectionMatrix(); }

export function build(state) {
  S = state; clearWilds(); if (ground) disposeGroup(ground);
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
const reach = () => M.whipStats(S).len * U;
function moveCam(dt) {
  const r = reach(); tl.set(0, 0, -r * 0.5); tp.set(0, 5 + r * 0.42, 7 + r * 0.16);
  const k = 1 - Math.exp(-dt * 5); look.lerp(tl, k); pos.lerp(tp, k); camera.position.copy(pos); camera.lookAt(look);
}
/* ── 야생 이정우 ── */
const PER = [5, 5, 4, 4, 5], wilds = [], rnd = (a, b) => a + Math.random() * (b - a);
const spot = i => { const z = rnd(Math.max(4.2, zoneZ(i) + 1), Math.min(zEnd, zoneZ(i + 1) - 0.8)), h = halfW(z) * 0.85; return [rnd(-h, h), -z]; };
function spawn(i) {
  const w = M.rollWild(S, i), j = new Jeongwoo(w, S.era), [x, z] = spot(i);
  j.g.position.set(x, 0, z); j.g.rotation.y = rnd(0, 6); scene.add(j.g);
  wilds.push({ w, j, zone: i, tx: x, tz: z, wait: rnd(0, 3), life: rnd(45, 90), born: 0 });
}
export const wildList = () => wilds;
function clearWilds() { wilds.forEach(o => o.j.dispose()); wilds.length = 0; }
function refill() { for (let i = 0; i < 5; i++) for (let n = wilds.filter(o => o.zone === i).length; n < PER[i]; n++) spawn(i); }
const FUN = ['idle', 'idle', 'dance', 'snack', 'nap'];
function updateWilds(dt) {
  for (let i = wilds.length - 1; i >= 0; i--) {
    const o = wilds[i], g = o.j.g; o.born += dt;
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
export function update(dt) { moveCam(dt); updateWilds(dt); }
const v = new THREE.Vector3();
export function toScreen(x, y, z) { v.set(x, y, z).project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, ok: v.z < 1 }; }
/* 구역 이름표 자리 */
export const zoneLabels = () => ZONES.map((n, i) => ({ n, ...toScreen(0, 0, -(i ? zoneZ(i) + 0.9 : 1.2)), on: zoneZ(i) < reach() * 1.25 }));
