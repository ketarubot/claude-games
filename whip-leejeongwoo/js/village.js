/* 마을 장면 */
import { THREE, Builder, box, sph, cyl, cone, ico, torus, slab, superPt, disposeGroup, skyTexture, shadowsDirty } from './gfx.js';
import { palette } from './palette.js';
import { BUILD, SEAT_X, SEAT_Z } from './buildings.js';
import { WORKPLACES, SIZE_SCALE, SLACKS } from './data.js';
import { Jeongwoo, SPARK } from './jeongwoo.js';
import { placed, workerById } from './sim.js';
import { sparkle } from './field.js';
import { burst } from './fx.js';

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 220);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ── 카메라 ── */
const cam = { x: 0, z: 0, dist: 40, min: 14, max: 70, pitch: 0.92 };
export let portrait = false;
export function resize(w, h) {
  const was = portrait; portrait = w / h < 0.9;
  camera.aspect = w / h; camera.updateProjectionMatrix();
  cam.vh = h; fit(); return was !== portrait;
}
/* 여덟 일터가 모두 보이는 거리 */
function fit() {
  const t = Math.tan(camera.fov * Math.PI / 360), halfW = portrait ? 11.5 : 22, halfZ = portrait ? 22 : 11.5;
  cam.full = Math.max(halfW / (t * camera.aspect), halfZ * Math.sin(cam.pitch) / t) + 4;
  cam.max = cam.full * 1.15; cam.dist = cam.full; cam.x = 0; cam.z = portrait ? 1.5 : 1;
}
export function drag(dx, dy) {
  const k = 2 * cam.dist * Math.tan(camera.fov * Math.PI / 360) / cam.vh, lx = portrait ? 11 : 21, lz = portrait ? 21 : 11;
  cam.x = clamp(cam.x - dx * k, -lx, lx); cam.z = clamp(cam.z - dy * k / Math.sin(cam.pitch), -lz, lz);
}
export function zoom(f) { cam.dist = clamp(cam.dist * f, cam.min, cam.max); }
const shakeV = { t: 0, p: 0 };
export function shake(p) { shakeV.t = 0.35; shakeV.p = p; }
export const view = cam;

export function update(dt, S) {
  Jeongwoo.iconSize = clamp(cam.dist * (portrait ? 0.036 : 0.032), 1.2, 2.3); updateUnits(dt, S);
  shakeV.t = Math.max(0, shakeV.t - dt); const s = shakeV.t > 0 ? shakeV.p * shakeV.t / 0.35 : 0;
  camera.position.set(cam.x + (Math.random() - 0.5) * s, Math.sin(cam.pitch) * cam.dist, cam.z + Math.cos(cam.pitch) * cam.dist + (Math.random() - 0.5) * s);
  camera.lookAt(cam.x, 0, cam.z);
}

/* ── 빛 ── */
const hemi = new THREE.HemisphereLight('#ffffff', '#b59a78', 1.7);
const sun = new THREE.DirectionalLight('#fff1d6', 2.1);
sun.position.set(-16, 30, 14); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.05;
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 90 });
scene.add(hemi, sun);

/* ── 지형 ── */
export const PLOT = { w: 9.4, d: 9 };
/* 일터 i번 자리의 중심. 세로 화면은 2열, 가로 화면은 4열 */
export function plotPos(i) {
  const cols = portrait ? 2 : 4, rows = 8 / cols, c = i % cols, r = Math.floor(i / cols);
  return [(c - (cols - 1) / 2) * 10.6, (r - (rows - 1) / 2) * 10.4];
}
let ground = null;
const seeded = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
export function buildGround(era) {
  if (ground) disposeGroup(ground);
  const c = palette(era), b = new Builder(), R = seeded(97 + era * 31), rx = portrait ? 13 : 24, rz = portrait ? 24 : 13.6;
  b.add(slab(rx, rz, 0.9), c.ground).add(slab(rx * 0.985, rz * 0.98, 4), c.edge, [0, -0.9, 0]);
  /* 길: 가운데를 지나고 일터 앞을 잇는다 */
  const cols = portrait ? 2 : 4, rows = 8 / cols;
  for (let r = 0; r < rows; r++) b.add(box(1, 0.04, 1), c.path, [0, 0.02, plotPos(r * cols)[1] + 4.6], [0, 0, 0], [(cols - 1) * 10.6 + 3, 1, 1.2]);
  for (let k = 0; k < cols - 1; k++) b.add(box(1, 0.04, 1), c.path, [(plotPos(k)[0] + plotPos(k + 1)[0]) / 2, 0.025, 1.2], [0, 0, 0], [1.3, 1, (rows - 1) * 10.4 + 5]);
  /* 가장자리 장식 */
  const N = 54;
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2 + R() * 0.1, k = 0.93 + R() * 0.03, [x, z] = superPt(a, rx * k, rz * k), s = 0.7 + R() * 0.6;
    if (i % 5 === 4) { b.add(ico(0.55), c.edge, [x, 0.25, z], [R() * 3, R() * 3, 0], [s * 1.2, s * 0.8, s]); continue; }
    const kind = c.deco, big = z < 0 || Math.abs(x) > rx * 0.8 ? 1 : 0.6, h = s * big;
    if (kind === 'cypress' || kind === 'pine') {
      b.add(cyl(0.12, 0.16, 0.8, 6), c.trunk, [x, 0.4 * h, z], [0, 0, 0], h);
      if (kind === 'pine') for (let j = 0; j < 3; j++) b.add(cone(0.95 - j * 0.24, 1.1, 7), c.leaf, [x, (1.1 + j * 0.62) * h, z], [0, j, 0], h);
      else b.add(sph(0.5, 7, 6), c.leaf, [x, 1.8 * h, z], [0, 0, 0], [h * 0.9, h * 2.6, h * 0.9]);
    } else if (kind === 'crater') {
      if (i % 3) { b.add(cone(0.35, 1.7, 5), i % 2 ? c.leaf : c.trim, [x, 0.7 * h, z], [0.2 * (R() - 0.5), R() * 3, 0.3 * (R() - 0.5)], h); b.add(cone(0.22, 1, 5), c.roof, [x + 0.35 * h, 0.4 * h, z + 0.1], [0, 0, -0.35], h); }
      else b.add(torus(0.7, 0.22, 10), c.edge, [x, 0, z], [Math.PI / 2, 0, 0], h);
    } else if (kind === 'rock' && i % 3 === 0) {
      b.add(cone(0.5, 1.9, 5), '#a59c8a', [x, 0.8 * h, z], [0, R() * 3, 0.12], h);
    } else if ((kind === 'chimney' || kind === 'lamp') && i % 4 === 0) {
      if (kind === 'chimney') { b.add(cyl(0.28, 0.42, 2.8, 8), c.wall, [x, 1.4 * h, z], [0, 0, 0], h); b.add(cyl(0.34, 0.34, 0.25, 8), c.roof, [x, 2.7 * h, z], [0, 0, 0], h); }
      else { b.add(cyl(0.06, 0.09, 2.6, 6), '#59636e', [x, 1.3, z]); b.glow(sph(0.24, 8, 6), '#fff3b0', [x, 2.65, z]); }
    } else {
      b.add(cyl(0.13, 0.2, 1, 6), c.trunk, [x, 0.5 * h, z], [0, 0, 0], h);
      b.add(ico(0.95), c.leaf, [x, 1.6 * h, z], [R() * 3, R() * 3, 0], h); b.add(ico(0.6), c.leaf, [x + 0.5 * h, 1.25 * h, z + 0.3 * h], [R() * 3, 0, 0], h);
    }
  }
  ground = b.build({ shadow: true }); scene.add(ground);
  scene.background = skyTexture(...c.sky); shadowsDirty();
}

/* ── 일터 ── */
const plots = {};                                           // id → { g, key }
export function syncPlots(S) {
  WORKPLACES.forEach((d, i) => {
    const open = S.era >= d.era, n = S.wp[d.id].seats.length, key = `${S.era}|${open}|${n}`;
    const p = plots[d.id] ||= { g: new THREE.Group() }; const [x, z] = plotPos(i); p.g.position.set(x, 0, z); p.x = x; p.z = z;
    if (p.key === key) return; p.key = key;
    if (p.m) disposeGroup(p.m);
    const b = new Builder(), c = palette(S.era);
    if (open) BUILD[d.id](b, c, S.era, n);
    else {                                                  // 아직 열리지 않은 터: 울타리와 표지판
      b.add(box(8.8, 0.06, 7.2), c.edge, [0, 0.02, -0.3]);
      for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { b.add(cyl(0.08, 0.1, 0.8, 5), c.trunk, [-4.2 + k * 1.68, 0.4, -0.3 + s * 3.4]); if (k < 4) b.add(cyl(0.08, 0.1, 0.8, 5), c.trunk, [s * 4.2, 0.4, -2.6 + k * 1.5]); }
      b.add(box(0.2, 1.6, 0.2), c.trunk, [0, 0.8, 0]).add(box(2.2, 1, 0.16), c.trim, [0, 1.7, 0.05]); b.add(torus(0.17, 0.05, 10, Math.PI), '#5b5552', [0, 1.8, 0.18]).add(box(0.5, 0.36, 0.14), '#f2a516', [0, 1.62, 0.18]);
    }
    p.m = b.build({ shadow: true }); p.g.add(p.m); scene.add(p.g);
  });
  shadowsDirty();
}

/* ── 일하는 이정우 ── */
const units = new Map();                                    // 이정우 id → { j, wp, x, z, walk }
export const unit = id => units.get(id);
/* 큰 이정우는 뒤로 물리고 옆자리를 벌려 서로 가리지 않게 한다 */
function seatPos(S, wp, i) {
  const st = S.wp[wp].seats, sc = k => { const w = st[k] != null && workerById(S, st[k]); return w ? SIZE_SCALE[w.size] : 1; };
  let x = SEAT_X[i]; for (let k = 0; k < st.length; k++) if (k !== i) x += Math.sign(i - k) * (sc(k) - 1) * 0.5;
  return [Math.max(-4.4, Math.min(4.4, x)), SEAT_Z - (sc(i) - 1) * 0.75];
}
/* 시대가 바뀌면 모두 연기 속에서 차례로 옷을 갈아입는다. 그전까지는 옛 옷을 입고 있다 */
export function changeClothes(S) {
  let i = 0; for (const u of units.values()) { u.change = 0.25 + (i++ % 12) * 0.05; }
}
export function syncWorkers(S) {
  const at = placed(S);
  for (const [id, u] of units) if (!at.has(id)) { u.j.dispose(); units.delete(id); }
  for (const [id, { wp, i }] of at) {
    const p = plots[wp], [sx, sz] = seatPos(S, wp, i), x = p.x + sx, z = p.z + sz; let u = units.get(id);
    if (!u) { u = { j: new Jeongwoo(workerById(S, id), S.era), id }; u.j.g.position.set(p.x + (Math.random() - 0.5) * 2, 0, p.z + 4.9); scene.add(u.j.g); units.set(id, u); }
    if (u.j.era !== S.era && !(u.change > 0)) u.j.setEra(S.era);
    if (u.x !== x || u.z !== z) { if (u.wp === wp && u.lay !== portrait) u.j.g.position.set(x, 0, z); else u.walk = true; u.x = x; u.z = z; }
    u.wp = wp; u.lay = portrait;
  }
}
const lift = { stage: 0.36, plaza: 0.25 };
function updateUnits(dt, S) {
  const R = S.rt;
  for (const u of units.values()) {
    const sl = R.slack[u.id], sulk = R.sulk[u.id] > 0, k = sl && SLACKS[sl.kind];
    const g = u.j.g, dx = u.x - g.position.x, dz = u.z - g.position.z, d = Math.hypot(dx, dz);
    if (u.walk && d > 0.05) { const v = Math.min(d, 6 * dt); g.position.x += dx / d * v; g.position.z += dz / d * v; g.position.y = 0; g.rotation.y = Math.atan2(dx, dz); u.j.setPose('walk'); }
    else { if (u.walk) { u.walk = false; g.position.set(u.x, 0, u.z); } g.position.y = lift[u.wp] || 0; g.rotation.y = 0; u.j.setPose(u.hit > 0 ? 'hit' : sl ? sl.kind : sulk ? 'sulk' : u.wp); }
    if (u.change > 0 && (u.change -= dt) <= 0) { const k = u.j.scale; u.j.setEra(S.era); u.hit = 0.75; burst([g.position.x, 1.1 * k, g.position.z + 0.4 * k], { color: ['#ffffff', '#f1ece2', '#ffe9a8'], n: 9, up: 1.2, speed: 1.6, g: -0.6, life: 0.8, size: 2.6 * k, spread: 1.1 * k }); }
    if (u.hit > 0) u.hit -= dt;
    u.j.icon(u.hit > 0 || u.walk ? null : sl ? (sl.kind === 'phone' && S.era < 4 ? k.old : k.icon) : sulk ? '💢' : null);
    if (SPARK[u.j.w.color] && Math.random() < dt * 0.9) sparkle(u.j);
    u.j.update(dt, R.boost[u.id] > 0 ? 1.9 : 1);
  }
}

/* 화면 좌표 → 땅 위의 점 */
const ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v3 = new THREE.Vector3(), v2 = new THREE.Vector2();
export function groundAt(x, y) { ray.setFromCamera(v2.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), camera); return ray.ray.intersectPlane(floor, v3) ? v3.clone() : null; }
export function toScreen(x, y, z) { v3.set(x, y, z).project(camera); return { x: (v3.x + 1) / 2 * innerWidth, y: (1 - v3.y) / 2 * innerHeight, ok: v3.z < 1 }; }
export function plotAt(x, y) {
  const g = groundAt(x, y); if (!g) return null;
  for (const id in plots) { const p = plots[id]; if (Math.abs(g.x - p.x) < 4.8 && g.z - p.z < 4.6 && g.z - p.z > -5.6) return id; }
  return null;
}
export const labelAt = id => { const p = plots[id]; return p && toScreen(p.x, 0, p.z + 4.3); };
let onTap = null; export const setTap = f => { onTap = f; }; export const tap = (x, y) => onTap?.(x, y);
export const plotCenter = (id, y = 1, dz = 0) => { const p = plots[id]; return [p.x, y, p.z + dz]; };
export const headAt = id => { const u = units.get(id); if (!u) return null; const p = u.j.g.position; return toScreen(p.x, p.y + u.j.top + 0.3, p.z); };
/* 탭한 곳에서 가장 가까운 이정우. 큰 이정우는 판정도 크다 */
export function unitAt(x, y) {
  let best = null, bd = Infinity;
  for (const u of units.values()) {
    if (u.walk) continue;
    const p = u.j.g.position, c = toScreen(p.x, p.y + 1.15 * u.j.scale, p.z), t = toScreen(p.x, p.y + 2.3 * u.j.scale, p.z), r = Math.max(26, Math.abs(c.y - t.y) * 1.25), d = Math.hypot(c.x - x, c.y - y) / r;
    if (d < 1 && d < bd) { bd = d; best = u; }
  }
  return best;
}
/* 체인 채찍: 근처에서 딴짓하는 가장 가까운 한 명 */
export function slackerNear(u, range, S) {
  let b = null, bd = range; const p = u.j.g.position;
  for (const o of units.values()) { if (o === u || o.walk || !S.rt.slack[o.id]) continue; const d = Math.hypot(o.j.g.position.x - p.x, o.j.g.position.z - p.z); if (d < bd) { bd = d; b = o; } }
  return b;
}
