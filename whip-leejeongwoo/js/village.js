/* 도시 장면 */
import { THREE, Builder, box, sph, cyl, cone, ico, torus, slab, superPt, disposeGroup, setSky, shadowsDirty } from './gfx.js';
import { palette } from './palette.js';
import { BUILD, SEAT_X, SEAT_Z, hall, cityHall, nextSign, emptyLot } from './buildings.js';
import { SIZE_SCALE, SLACKS } from './data.js';
import { Jeongwoo, SPARK } from './jeongwoo.js';
import { placed, workerById, lotCount, cityLevel, nextExpand, stageOf } from './sim.js';
import { sparkle } from './field.js';
import { burst } from './fx.js';

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 400);
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ── 카메라 ── */
const cam = { x: 0, z: 0, dist: 40, min: 14, max: 70, pitch: 0.92, vh: 1 }, HALF = Math.tan(camera.fov * Math.PI / 360);
export let portrait = false;
let area = null, goal = null;                               // 열린 땅의 범위, 카메라가 옮겨 갈 곳
export function resize(w, h) {
  const was = portrait; portrait = w / h < 0.9;
  camera.aspect = w / h; camera.updateProjectionMatrix(); cam.vh = h;
  if (area) fit(true); return was !== portrait;
}
/* 도시 전체가 보이는 거리. 이정우를 누르기 어려울 만큼 작아지면 거기서 멈추고 나머지는 끌어서 본다 */
const MIN_PX = 11;                                          // 땅 1칸이 화면에서 차지하는 최소 픽셀
function fit(now) {
  const { x, z, w, d } = area, near = Math.min(d, 16) * Math.cos(cam.pitch) * 0.5, full = Math.max(w / (HALF * camera.aspect), d * Math.sin(cam.pitch) / (HALF * (1 - 110 / cam.vh))) + near + 2;   // 앞줄은 더 크게 보이고, 아래쪽은 탭이 가린다
  cam.full = Math.min(full, cam.vh / (2 * HALF * MIN_PX)); cam.max = full * 1.15; goal = home();
  if (now) { Object.assign(cam, goal); goal = null; } back = null;
  const s = Math.max(w, d) + 5; Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s }); sun.shadow.camera.updateProjectionMatrix();
}
const pxUnit = () => cam.vh / (2 * cam.dist * HALF);
export function drag(dx, dy) {
  goal = back = null; const k = 1 / pxUnit(); cam.x -= dx * k; cam.z -= dy * k / Math.sin(cam.pitch); hold();
}
/* 도시가 화면 밖으로 사라지지 않게 잡는다. 멀리서 볼수록 가운데로 모인다 */
function hold() { const { x, z, w, d } = area, r = clamp(1.3 - cam.dist / cam.max, 0.1, 1); cam.x = clamp(cam.x, x - w * r, x + w * r); cam.z = clamp(cam.z, z - d * r, z + d * r + 2); }
export function zoom(f) { goal = back = null; cam.dist = clamp(cam.dist * f, cam.min, cam.max); hold(); }
/* 새 터나 섬, 커진 건물을 잠깐 가까이 보여 준다. 패널이 가리지 않게 살짝 비켜 잡는다 */
let back = null;                                            // 가까이 보기 전의 시점
export function unfocus() { if (back) { goal = back; back = null; } }
/* 도시 전체가 보이는 시점 */
export const home = () => ({ x: area.x, z: area.z + (portrait ? 0.5 : 60 * cam.full * HALF / cam.vh), dist: cam.full });
export function focusLot(n, from) { focusAt(plotPos(n), from); }
function focusAt([x, z], from) { back = from || back || { x: cam.x, z: cam.z, dist: cam.dist }; const d = Math.min(cam.full, portrait ? 58 : 46); lookAt(x + (portrait ? 0 : d * 0.12), z + (portrait ? d * (innerHeight < 620 ? 0.25 : 0.2) : 0), d); }
export function lookAt(x, z, dist = cam.dist) { goal = { x, z, dist: clamp(dist, cam.min, cam.max) }; }
const shakeV = { t: 0, p: 0 };
export function shake(p) { shakeV.t = 0.35; shakeV.p = p; }
export const view = cam;

export function update(dt, S) {
  if (goal) { const k = 1 - Math.exp(-dt * 3.5); let far = 0; for (const n in goal) { const v = goal[n] - cam[n]; cam[n] += v * k; far = Math.max(far, Math.abs(v)); } if (far < 0.02) goal = null; }
  Jeongwoo.iconSize = clamp(cam.dist * (portrait ? 0.032 : 0.032), 1.2, 2.7); updateUnits(dt, S); updatePops(dt);
  shakeV.t = Math.max(0, shakeV.t - dt); const s = shakeV.t > 0 ? shakeV.p * shakeV.t / 0.35 : 0;
  camera.position.set(cam.x + (Math.random() - 0.5) * s, Math.sin(cam.pitch) * cam.dist, cam.z + Math.cos(cam.pitch) * cam.dist + (Math.random() - 0.5) * s);
  camera.lookAt(cam.x, 0, cam.z);
}

/* ── 빛 ── */
const hemi = new THREE.HemisphereLight('#ffffff', '#b59a78', 1.7);
const sun = new THREE.DirectionalLight('#fff1d6', 2.1);
sun.position.set(-24, 45, 21); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.05;
Object.assign(sun.shadow.camera, { near: 1, far: 130 });
scene.add(hemi, sun);

/* ── 지형: 열린 칸마다 둥근 땅을 하나씩 이어 붙여 도시가 터 단위로 자란다 ── */
export const PLOT = { w: 9.4, d: 9 };
const CW = 10.6, CD = 10.4;
/* 가운데 두 칸은 도시 회관. 나머지 칸을 가까운 순서로 번호 매긴다. 같은 거리면 앞쪽, 왼쪽이 먼저다 */
const grid = (cols, rows) => {
  const l = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = (c - (cols - 1) / 2) * CW, z = (r - (rows - 1) / 2) * CD; if (Math.abs(x) + Math.abs(z) > 6) l.push([x, z]); }
  return l.sort((a, b) => Math.round(Math.hypot(...a) - Math.hypot(...b)) || b[1] - a[1] || a[0] - b[0]);
};
const TALL = grid(3, 6), WIDE = grid(6, 3);
export const plotPos = n => (portrait ? TALL : WIDE)[n];
const hallCells = () => portrait ? [[0, -CD / 2], [0, CD / 2]] : [[-CW / 2, 0], [CW / 2, 0]];
let ground = null;
const seeded = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const RX = 6.9, RZ = 6.8, inside = (x, z, [cx, cz], k) => Math.abs((x - cx) / RX) ** 4 + Math.abs((z - cz) / RZ) ** 4 < k ** 4;
/* 은하 외곽: 도시 둘레에 떠 있는 섬. 세로 화면은 위쪽부터 위아래로, 가로 화면은 양옆에 번갈아 붙는다 */
export const ISLES = 8;
function islePos(i) { const s = (portrait ? i > 3 : i % 2) ? 1 : -1, k = [1, 2, 0, 3][portrait ? i % 4 : i >> 1] * 8.4 - 12.6; return portrait ? [k * 0.95, s * 37.6] : [s * 38.6, k]; }
function isle(b, c, era, R, i) {
  const [x, z] = islePos(i), y = -0.5 + (i % 3) * 0.35;
  b.add(slab(3.3, 3.2, 0.7), c.ground, [x, y, z]).add(slab(3, 2.9, 1.4), c.edge, [x, y - 0.7, z]).add(cone(2.4, 2.6, 7), c.edge, [x, y - 3.2, z], [PI, i, 0]);
  const H = [[-1.3, -1, 1.7, 1.5], [1.2, -1.2, 1.9, 1.1 + (i % 3) * 0.7], [0.2, 1, 1.5, 0.9]]; H.forEach(([hx, hz, w, h], k) => hall(shift(b, y), c, era, x + hx, z + hz, w, 1.3, h));
  for (let k = 0; k < 3; k++) b.add(cone(0.3, 1.3, 5), k % 2 ? c.leaf : c.trim, [x + [-2.5, 2.5, -1.7][k], y + 0.6, z + [0.7, 1, 1.9][k]], [0, k, 0.1]);
  for (let k = 0; k < 3; k++) { const t = (k + 1) / 4 * 5.2 + 2.6; b.glow(cyl(0.55, 0.55, 0.12, 6), c.trim, portrait ? [x, -0.15, z - Math.sign(z) * t] : [x - Math.sign(x) * t, -0.15, z]); }
}
/* 높이를 y만큼 옮겨 그리는 Builder */
const shift = (b, y) => ({ add(g, c, p, r, s) { b.add(g, c, [p[0], p[1] + y, p[2]], r, s); return this; }, glow(g, c, p, r, s) { b.glow(g, c, [p[0], p[1] + y, p[2]], r, s); return this; } });
/* 가장 최근에 생긴 섬을 가까이 보여 주며 반짝인다 */
export function popIsle(S) { const i = Math.min(ISLES, S.city.outer) - 1; if (i < 0) return; const [x, z] = islePos(i); focusAt([x, z], home()); burst([x, 2, z], { kind: 'star', color: ['#ffe27a', '#ffffff', '#9fe9ff'], n: 40, up: 6, speed: 5, g: 6, life: 1.4, size: 3, spread: 4 }); }
/* 다음에 넓힐 수 있는 터의 자리. 지금 살 수 없으면 null */
const nextSpot = S => { const x = nextExpand(S); return x.kind === 'lot' && x.cost < Infinity ? plotPos(lotCount(S)) : null; };
/* now: 카메라를 바로 옮긴다. 아니면 새 땅이 보이게 천천히 물러난다 */
export function buildGround(S, now = true) {
  if (ground) disposeGroup(ground);
  const era = S.era, c = palette(era), b = new Builder(), R = seeded(97 + era * 31), cells = [...hallCells(), ...Array.from({ length: lotCount(S) }, (_, i) => plotPos(i))];
  const more = nextSpot(S), all = more ? [...cells, more] : cells, xs = all.map(p => p[0]), zs = all.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  area = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: (x1 - x0) / 2 + 6.2, d: (z1 - z0) / 2 + 6.4 };
  const isles = Math.min(ISLES, S.city.outer); if (isles) { if (portrait) area.d += 8; else area.w += 9; } fit(now); for (let i = 0; i < isles; i++) isle(b, c, era, R, i);
  /* 집이 들어설 자리의 비율. 시대가 바뀌고 확장할수록 나무 사이에 집이 늘어난다 */
  const homes = Math.min(0.5, 0.05 + era * 0.04 + cityLevel(S) * 0.025);
  cells.forEach(([cx, cz], n) => {
    b.add(slab(RX, RZ, 0.9), c.ground, [cx, 0, cz]).add(slab(RX * 0.97, RZ * 0.96, 3.4), c.edge, [cx, -0.9, cz]);
    b.add(box(1, 0.04, 1), c.path, [cx, 0.02, cz + 4.75], [0, 0, 0], [CW + 1.2, 1, 1.1]);
    const side = Math.sign(cx) || (n % 2 ? 1 : -1); b.add(box(1, 0.04, 1), c.path, [cx - side * CW / 2, 0.025, cz], [0, 0, 0], [1.2, 1, CD + 0.6]);
    const N = 20;
    for (let i = 0; i < N; i++) {
      const [px, pz] = superPt(i / N * Math.PI * 2 + R() * 0.12, RX * 0.92, RZ * 0.92), x = cx + px, z = cz + pz, s = 0.7 + R() * 0.5, r = R();
      if (cells.some((o, k) => k !== n && inside(x, z, o, 1.03))) continue;
      const back = pz < 0 || Math.abs(px) > RX * 0.8;
      if (r < homes && i % 2 && back) { hall(b, c, era, x, z, 1.7, 1.3, 0.95); continue; }
      deco(b, c, R, i, x, z, s * (back ? 1 : 0.6));
    }
  });
  ground = b.build({ shadow: true }); scene.add(ground);
  setSky(scene, ...c.sky); shadowsDirty();
}
function deco(b, c, R, i, x, z, h) {
  const kind = c.deco;
  if (i % 5 === 4) b.add(ico(0.55), c.edge, [x, 0.25, z], [R() * 3, R() * 3, 0], [h * 1.2, h * 0.8, h]);
  else if (kind === 'cypress' || kind === 'pine') {
    b.add(cyl(0.12, 0.16, 0.8, 6), c.trunk, [x, 0.4 * h, z], [0, 0, 0], h);
    if (kind === 'pine') for (let j = 0; j < 3; j++) b.add(cone(0.95 - j * 0.24, 1.1, 7), c.leaf, [x, (1.1 + j * 0.62) * h, z], [0, j, 0], h);
    else b.add(sph(0.5, 7, 6), c.leaf, [x, 1.8 * h, z], [0, 0, 0], [h * 0.9, h * 2.6, h * 0.9]);
  } else if (kind === 'crater') {
    if (i % 3) { b.add(cone(0.35, 1.7, 5), i % 2 ? c.leaf : c.trim, [x, 0.7 * h, z], [0.2 * (R() - 0.5), R() * 3, 0.3 * (R() - 0.5)], h); b.add(cone(0.22, 1, 5), c.roof, [x + 0.35 * h, 0.4 * h, z + 0.1], [0, 0, -0.35], h); }
    else b.add(torus(0.7, 0.22, 10), c.edge, [x, 0, z], [Math.PI / 2, 0, 0], h);
  } else if (kind === 'rock' && i % 3 === 0) b.add(cone(0.5, 1.9, 5), '#a59c8a', [x, 0.8 * h, z], [0, R() * 3, 0.12], h);
  else if (kind === 'chimney' && i % 4 === 0) { b.add(cyl(0.28, 0.42, 2.8, 8), c.wall, [x, 1.4 * h, z], [0, 0, 0], h); b.add(cyl(0.34, 0.34, 0.25, 8), c.roof, [x, 2.7 * h, z], [0, 0, 0], h); }
  else if (kind === 'lamp' && i % 4 === 0) { b.add(cyl(0.06, 0.09, 2.6, 6), '#59636e', [x, 1.3, z]); b.glow(sph(0.24, 8, 6), '#fff3b0', [x, 2.65, z]); }
  else {
    b.add(cyl(0.13, 0.2, 1, 6), c.trunk, [x, 0.5 * h, z], [0, 0, 0], h);
    b.add(ico(0.95), c.leaf, [x, 1.6 * h, z], [R() * 3, R() * 3, 0], h); b.add(ico(0.6), c.leaf, [x + 0.5 * h, 1.25 * h, z + 0.3 * h], [R() * 3, 0, 0], h);
  }
}

/* ── 건물 ── */
const plots = [];                                           // 터 번호 → { g, key }
export function syncPlots(S) {
  for (let i = 0; i < lotCount(S); i++) {
    const l = S.city.lots[i], n = l?.seats.length, st = l ? stageOf(l.lv) : 0, key = `${S.era}|${l?.type}|${n}|${st}`;
    const p = plots[i] ||= { g: new THREE.Group() }; const [x, z] = plotPos(i); p.g.position.set(x, 0, z); p.x = x; p.z = z;
    if (p.key === key) continue; p.key = key;
    if (p.m) disposeGroup(p.m);
    const b = new Builder(), c = palette(S.era);
    if (l) BUILD[l.type](b, c, S.era, n, st);
    else emptyLot(b, c);
    p.m = b.build({ shadow: true }); p.g.add(p.m); scene.add(p.g);
  }
  put('hall', [0, 0], `${S.era}|${cityLevel(S)}|${portrait}`, (b, c) => cityHall(b, c, S.era, cityLevel(S), portrait));
  put('next', nextSpot(S), S.era, nextSign);
  while (plots.length > lotCount(S)) { const p = plots.pop(); disposeGroup(p.m); p.g.removeFromParent(); }
  shadowsDirty();
}

/* 솟아오르는 연출. from: 시작 높이 비율. 새로 지으면 0, 자랄 때는 0.7 */
export function pop(n, from = 0) {
  const p = plots[n] || extra[n]; if (!p?.m) return; p.pop = 0; p.from = from; p.g.scale.set(1, Math.max(0.01, from), 1);
  const w = n === 'hall' ? 7 : 4; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; burst([p.x + Math.cos(a) * w, 0.4, p.z + Math.sin(a) * 3.4], { color: ['#ffffff', '#e9dcc0', '#cdb98a'], n: 4, up: 1.6, speed: 2.2, g: 1, life: 0.9, size: 3, spread: 1 }); }
  burst([p.x, 4, p.z - 1], { kind: 'star', color: ['#ffe27a', '#ffffff', '#ffb24a'], n: 16, up: 5, speed: 3.4, g: 7, life: 1.1, size: 2.4, spread: 2 });
}
function updatePops(dt) {
  for (const p of [...plots, ...Object.values(extra)]) if (p.pop != null) {
    p.pop = Math.min(1, p.pop + dt / 0.6); const t = p.pop, k = 1 - (1 - t) ** 3 * Math.cos(t * 7);   // 살짝 넘쳤다가 자리를 잡는다
    p.g.scale.y = Math.max(0.01, p.from + (1 - p.from) * k); if (t >= 1) { p.pop = null; p.g.scale.y = 1; }
  }
}

/* 회관과 확장 표지판 */
const extra = {};
function put(k, at, key, draw) {
  const p = extra[k] ||= { g: new THREE.Group() }; if (!at) { if (p.m) disposeGroup(p.m); p.m = null; p.key = null; p.on = false; return; }
  p.on = true; [p.x, p.z] = at; p.g.position.set(p.x, 0, p.z); scene.add(p.g); if (p.key === key) return; p.key = key; if (p.m) disposeGroup(p.m);
  const b = new Builder(); draw(b, palette(+String(key).split('|')[0])); p.m = b.build({ shadow: true }); p.g.add(p.m);
}

/* ── 일하는 이정우 ── */
const units = new Map();                                    // 이정우 id → { j, wp, x, z, walk }
export const unit = id => units.get(id);
/* 큰 이정우는 뒤로 물리고 옆자리를 벌려 서로 가리지 않게 한다 */
function seatPos(S, lot, i) {
  const st = S.city.lots[lot].seats, sc = k => { const w = st[k] != null && workerById(S, st[k]); return w ? SIZE_SCALE[w.size] : 1; };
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
  for (const [id, { lot, i, type }] of at) {
    const p = plots[lot], [sx, sz] = seatPos(S, lot, i), x = p.x + sx, z = p.z + sz; let u = units.get(id);
    if (!u) { u = { j: new Jeongwoo(workerById(S, id), S.era), id }; u.j.g.position.set(p.x + (Math.random() - 0.5) * 2, 0, p.z + 4.9); scene.add(u.j.g); units.set(id, u); }
    if (u.j.era !== S.era && !(u.change > 0)) u.j.setEra(S.era);
    if (u.x !== x || u.z !== z) { if (u.lot === lot && u.lay !== portrait) u.j.g.position.set(x, 0, z); else u.walk = true; u.x = x; u.z = z; }
    u.lot = lot; u.wp = type; u.lay = portrait;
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
  const n = plots.findIndex(p => Math.abs(g.x - p.x) < 4.8 && g.z - p.z < 4.6 && g.z - p.z > -5.6); if (n >= 0) return n;
  if (hallCells().some(([cx, cz]) => Math.abs(g.x - cx) < 5.4 && Math.abs(g.z - cz) < 5.3)) return 'hall';
  const e = extra.next; return e?.on && Math.abs(g.x - e.x) < 3.4 && Math.abs(g.z - e.z) < 3.4 ? 'next' : null;
}
export const labelAt = n => { const p = plots[n] || extra[n]; return p && p.on !== false && toScreen(p.x, 0, p.z + (n === 'hall' ? portrait ? 9.4 : 4.3 : n === 'next' ? 2.2 : 4.3)); };
let onTap = null; export const setTap = f => { onTap = f; }; export const tap = (x, y) => onTap?.(x, y);
export const plotCenter = (n, y = 1, dz = 0) => { const p = plots[n]; return [p.x, y, p.z + dz]; };
/* 화면 밖에서 딴짓하는 이정우: 가장자리에 띄울 화살표의 위치와 방향 */
export function hidden(S) {
  const l = [], top = 104, bottom = innerHeight - 74, cx = innerWidth / 2, cy = (top + bottom) / 2;
  for (const id in S.rt.slack) {
    const u = units.get(+id), p = u && !u.walk && toScreen(u.j.g.position.x, 1.2, u.j.g.position.z); if (!p || (p.x > 8 && p.x < innerWidth - 8 && p.y > top - 20 && p.y < bottom + 8)) continue;
    const dx = p.x - cx, dy = p.y - cy, k = Math.min((cx - 28) / Math.max(1e-6, Math.abs(dx)), (cy - top - 24) / Math.max(1e-6, Math.abs(dy))), a = { id: +id, x: cx + dx * k, y: cy + dy * k, a: Math.atan2(dy, dx) };
    if (!l.some(o => Math.hypot(o.x - a.x, o.y - a.y) < 46)) l.push(a);   // 겹치면 하나만 보여 준다
  }
  return l;
}
export function goTo(id) { const u = units.get(id); if (u) { back = null; lookAt(u.x, u.z); } }
/* 멀리서 보면 이름표를 아이콘과 레벨로 줄인다 */
export const compact = () => pxUnit() * CW < 96;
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
