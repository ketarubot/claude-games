/* 도시 장면 */
import { THREE, Builder, box, sph, cyl, cone, slab, disposeGroup, setSky, shadowsDirty } from './gfx.js';
import { palette } from './palette.js';
import { BUILD, SEAT_X, SEAT_Z, hall, cityHall, nextSign, emptyLot } from './buildings.js';
import { SIZE_SCALE, SLACKS } from './data.js';
import { Jeongwoo, SPARK } from './jeongwoo.js';
import { placed, workerById, lotCount, cityLevel, nextExpand, stageOf } from './sim.js';
import { drawScenery, seeded } from './scenery.js';
import * as residents from './residents.js';
import { sparkle } from './field.js';
import { burst } from './fx.js';

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(36, 1, 1, 900);
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ── 카메라 ── */
const cam = { x: 0, z: 0, dist: 40, min: 14, max: 70, pitch: 0.92, vh: 1 }, HALF = Math.tan(camera.fov * Math.PI / 360);
let portrait = false;                                       // 세로 화면이면 아래쪽 창을 피해 잡는다
let area = null, world = 0, goal = null;                    // 열린 터의 범위, 섬 전체의 반지름, 카메라가 옮겨 갈 곳
export function resize(w, h) {
  portrait = w / h < 0.9;
  camera.aspect = w / h; camera.updateProjectionMatrix(); cam.vh = h;
  if (area) fit(true);
}
/* 도시 전체가 보이는 거리. 이정우를 누르기 어려울 만큼 작아지면 거기서 멈추고 나머지는 끌어서 본다 */
const MIN_PX = 11;                                          // 땅 1칸이 화면에서 차지하는 최소 픽셀
function fit(now) {
  const { w, d } = area, far = (w, d) => Math.max(w / (HALF * camera.aspect), d * Math.sin(cam.pitch) / (HALF * (1 - 110 / cam.vh))) + Math.min(d, 16) * Math.cos(cam.pitch) * 0.5 + 2, full = far(w, d);   // 앞줄은 더 크게 보이고, 아래쪽은 탭이 가린다
  cam.full = Math.min(full, cam.vh / (2 * HALF * MIN_PX)); cam.max = Math.max(cam.full, far(world, world)) * 1.04; goal = home();
  if (now) { Object.assign(cam, goal); goal = null; } back = null;
  const s = world + 2; Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s }); sun.shadow.camera.updateProjectionMatrix();
}
const pxUnit = () => cam.vh / (2 * cam.dist * HALF);
export function drag(dx, dy) {
  goal = back = null; const k = 1 / pxUnit(); cam.x -= dx * k; cam.z -= dy * k / Math.sin(cam.pitch); hold();
}
/* 섬이 화면 밖으로 사라지지 않게 잡는다. 멀리서 볼수록 가운데로 모인다 */
function hold() { const k = land.R * 0.92 * clamp(1.2 - cam.dist / cam.max, 0.1, 1) / Math.max(1e-6, Math.hypot(cam.x, cam.z)); if (k < 1) { cam.x *= k; cam.z *= k; } }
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
  Jeongwoo.iconSize = clamp(cam.dist * (portrait ? 0.032 : 0.032), 1.2, 2.7); updateUnits(dt, S); updatePops(dt); residents.update(dt);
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

/* ── 지형: 회관을 중심으로 한 원형 섬 ── */
export const PLOT = { w: 9.4, d: 9 };
const CW = 10.6, CD = 10.4, STREET = 4.75;                  // 칸의 크기, 칸 가운데에서 앞길까지
/* 3·4·4·4·3칸 다섯 줄. 가운데 두 칸은 도시 회관이고 나머지는 가까운 순서로 번호 매긴다. 같은 거리면 앞쪽, 왼쪽이 먼저다 */
const GRID = [3, 4, 4, 4, 3].flatMap((n, r) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * CW, (r - 2) * CD])).filter(([x, z]) => Math.abs(x) + Math.abs(z) > 6)
  .sort((a, b) => Math.round(Math.hypot(...a) - Math.hypot(...b)) || b[1] - a[1] || a[0] - b[0]);
export const plotPos = n => GRID[n];
const HALL_CELLS = [[-CW / 2, 0], [CW / 2, 0]];
/* 둥근 길과 섬의 반지름. 열린 터와 다음 터가 늘 안에 들어가고, 확장할 때마다 커진다 */
const REACH = GRID.map(([x, z]) => Math.hypot(Math.abs(x) + CW / 2, Math.abs(z) + CD / 2));
const ringOf = n => Math.max(...REACH.slice(0, Math.min(REACH.length, n + 1))) + 1.4, radiusOf = n => ringOf(n) + 6.4 + n * 0.22;
/* 길: 줄마다 둥근 길까지 뻗는 앞길, 열린 칸 양옆의 골목, 섬을 도는 둥근 길. 그리기, 장식 피하기, 주민이 걷는 데 함께 쓴다 */
let land = null;
function plan(S) {
  const n = lotCount(S), open = GRID.slice(0, n), cells = [...HALL_CELLS, ...open], ring = ringOf(n), R = radiusOf(n), hs = new Set(), vs = new Map();
  for (const [x, z] of cells) { hs.add(z + STREET).add(z - CD + STREET); for (const s of [-1, 1]) { const X = x + s * CW / 2; if (X || z) vs.set(`${X.toFixed(1)}|${z}`, { x: X, z0: z - CD + STREET, z1: z + STREET }); } }
  const next = nextSpot(S), rows = [...hs].sort((a, b) => a - b).map(z => ({ z, x: Math.sqrt(ring * ring - z * z) })), alleys = [...vs.values()];
  const free = (x, z, r) => !(Math.abs(Math.hypot(x, z) - ring) < 1.15 + r || rows.some(h => Math.abs(z - h.z) < 0.7 + r && Math.abs(x) < h.x + r) || alleys.some(v => Math.abs(x - v.x) < 0.7 + r && z > v.z0 - r && z < v.z1 + r)
    || cells.some(([cx, cz]) => Math.abs(x - cx) < 4.7 + r && z > cz - 4.7 - r && z < cz + 4.2 + r) || (next && Math.hypot(x - next[0], z - next[1]) < 3.9 + r));
  /* 카메라가 앞에서 내려다보므로 높이 h는 뒤로 0.76h만큼 가린다 */
  const room = (x, z, w) => { let h = 9; for (const [cx, cz] of next ? [...cells, next] : cells) if (Math.abs(x - cx) < 4.7 + w && z > cz) h = Math.min(h, (z - cz - 3.2) / 0.76); return h; };
  return land = { n, cells, next, ring, R, rows, alleys, free, room };
}
let ground = null;
/* 은하 외곽: 섬 둘레에 고르게 떠 있는 작은 섬. 잘 보이는 뒤와 옆부터 채운다 */
export const ISLES = 8;
const ISLE_AT = [-3, -5, -1, -7, 1, 7, 3, 5].map(k => k * Math.PI / 8);
const islePos = i => [Math.cos(ISLE_AT[i]) * (land.R + 7), Math.sin(ISLE_AT[i]) * (land.R + 7)];
function isle(b, c, era, R, i) {
  const [x, z] = islePos(i), y = -0.5 + (i % 3) * 0.35;
  b.add(slab(3.3, 3.2, 0.7), c.ground, [x, y, z]).add(slab(3, 2.9, 1.4), c.edge, [x, y - 0.7, z]).add(cone(2.4, 2.6, 7), c.edge, [x, y - 3.2, z], [PI, i, 0]);
  const H = [[-1.3, -1, 1.7, 1.5], [1.2, -1.2, 1.9, 1.1 + (i % 3) * 0.7], [0.2, 1, 1.5, 0.9]]; H.forEach(([hx, hz, w, h], k) => hall(shift(b, y), c, era, x + hx, z + hz, w, 1.3, h));
  for (let k = 0; k < 3; k++) b.add(cone(0.3, 1.3, 5), k % 2 ? c.leaf : c.trim, [x + [-2.5, 2.5, -1.7][k], y + 0.6, z + [0.7, 1, 1.9][k]], [0, k, 0.1]);
  for (let k = 0; k < 3; k++) { const t = 3.5 + k * 1.3; b.glow(cyl(0.55, 0.55, 0.12, 6), c.trim, [x * (1 - t / (land.R + 7)), -0.15, z * (1 - t / (land.R + 7))]); }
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
  const era = S.era, c = palette(era), b = new Builder(), L = plan(S), { R, ring, cells, next } = L, all = next ? [...cells, next] : cells;
  const xs = all.map(p => p[0]), zs = all.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), isles = Math.min(ISLES, S.city.outer);
  area = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: (x1 - x0) / 2 + 7, d: (z1 - z0) / 2 + 9 }; world = R + (isles ? 11 : 1); fit(now);
  /* 땅과 길. 얇은 원판을 겹쳐 둥근 길을 만든다 */
  const disc = (r, top, h, color, k = 1) => b.add(cyl(1, k, 1, 96), color, [0, top - h / 2, 0], [0, 0, 0], [r, h, r]);
  disc(R, 0, 0.9, c.ground); disc(R * 0.985, -0.9, 2.2, c.edge, 0.93); disc(R * 0.9, -3.1, 2.6, c.edge, 0.72); disc(ring + 1.1, 0.02, 0.02, c.path); disc(ring - 1.1, 0.035, 0.02, c.ground);
  for (const h of L.rows) b.add(box(1, 0.02, 1), c.path, [0, 0.042, h.z], [0, 0, 0], [h.x * 2, 1, 1.2]);
  for (const v of L.alleys) b.add(box(1, 0.02, 1), c.path, [v.x, 0.041, (v.z0 + v.z1) / 2], [0, 0, 0], [1.2, 1, v.z1 - v.z0]);
  drawScenery(b, c, era, cityLevel(S), L); const rnd = seeded(97); for (let i = 0; i < isles; i++) isle(b, c, era, rnd, i);
  ground = b.build({ shadow: true }); scene.add(ground, residents.group); residents.setTown(era, cityLevel(S), L);
  setSky(scene, ...c.sky); shadowsDirty();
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
  put('hall', [0, 0], `${S.era}|${cityLevel(S)}`, (b, c) => cityHall(b, c, S.era, cityLevel(S)));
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
    p.pop = Math.min(1, p.pop + dt / 0.6); const t = Math.max(0, p.pop), k = 1 - (1 - t) ** 3 * Math.cos(t * 7);   // 살짝 넘쳤다가 자리를 잡는다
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
/* 시대가 바뀔 때: 이정우들은 차례로 옷을 갈아입고, 건물은 화면이 번쩍인 뒤 차례로 솟아오른다 */
export function changeClothes(S) {
  [extra.hall, ...plots].forEach((p, i) => { if (p) { p.pop = -0.5 - i * 0.08; p.from = 0.7; p.g.scale.y = 0.7; } });
  let i = 0; for (const u of units.values()) { u.change = 0.25 + (i++ % 12) * 0.05; }
}
/* 새참: 일하던 이정우들이 잠깐 도시락을 먹는다 */
export function serveMeal(S) { let i = 0; for (const u of units.values()) if (!S.rt.slack[u.id] && !(S.rt.sulk[u.id] > 0)) u.eat = 2.6 + (i++ % 7) * 0.12; }
export function syncWorkers(S) {
  const at = placed(S);
  for (const [id, u] of units) if (!at.has(id)) { u.j.dispose(); units.delete(id); }
  for (const [id, { lot, i, type }] of at) {
    const p = plots[lot], [sx, sz] = seatPos(S, lot, i), x = p.x + sx, z = p.z + sz; let u = units.get(id);
    if (!u) { u = { j: new Jeongwoo(workerById(S, id), S.era), id }; u.j.g.position.set(p.x + (Math.random() - 0.5) * 2, 0, p.z + 4.9); scene.add(u.j.g); units.set(id, u); }
    if (u.j.era !== S.era && !(u.change > 0)) u.j.setEra(S.era);
    if (u.x !== x || u.z !== z) { u.walk = true; u.x = x; u.z = z; }
    u.lot = lot; u.wp = type;
  }
}
const lift = { stage: 0.36, plaza: 0.25 };
function updateUnits(dt, S) {
  const R = S.rt;
  for (const u of units.values()) {
    const sl = R.slack[u.id], sulk = R.sulk[u.id] > 0, k = sl && SLACKS[sl.kind];
    const g = u.j.g, dx = u.x - g.position.x, dz = u.z - g.position.z, d = Math.hypot(dx, dz);
    if (u.walk && d > 0.05) { const v = Math.min(d, 6 * dt); g.position.x += dx / d * v; g.position.z += dz / d * v; g.position.y = 0; g.rotation.y = Math.atan2(dx, dz); u.j.setPose('walk'); }
    else { if (u.walk) { u.walk = false; g.position.set(u.x, 0, u.z); } g.position.y = lift[u.wp] || 0; g.rotation.y = 0; u.j.setPose(u.hit > 0 ? 'hit' : sl ? sl.kind : sulk ? 'sulk' : u.eat > 0 ? 'lunch' : u.wp); }
    if (u.eat > 0) u.eat -= dt;
    if (u.change > 0 && (u.change -= dt) <= 0) { const k = u.j.scale; u.j.setEra(S.era); u.hit = 0.75; burst([g.position.x, 1.1 * k, g.position.z + 0.4 * k], { color: ['#ffffff', '#f1ece2', '#ffe9a8'], n: 9, up: 1.2, speed: 1.6, g: -0.6, life: 0.8, size: 2.6 * k, spread: 1.1 * k }); }
    if (u.hit > 0) u.hit -= dt;
    u.j.icon(u.hit > 0 || u.walk ? null : sl ? (sl.kind === 'phone' && S.era < 4 ? k.old : k.icon) : sulk ? '💢' : u.eat > 0 ? '🍱' : null);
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
  if (HALL_CELLS.some(([cx, cz]) => Math.abs(g.x - cx) < 5.4 && Math.abs(g.z - cz) < 5.3)) return 'hall';
  const e = extra.next; return e?.on && Math.abs(g.x - e.x) < 3.4 && Math.abs(g.z - e.z) < 3.4 ? 'next' : null;
}
/* 섬 전체가 보일 만큼 멀면 이름표가 겹치므로 숨긴다 */
export const labelAt = n => { const p = plots[n] || extra[n]; return p && pxUnit() * CW > 44 && p.on !== false && toScreen(p.x, 0, p.z + (n === 'next' ? 2.2 : 4.3)); };
let onTap = null; export const setTap = f => { onTap = f; }; export const tap = (x, y) => onTap?.(x, y);
export const plotCenter = (n, y = 1, dz = 0) => { const p = plots[n]; return [p.x, y, p.z + dz]; };
/* 화면 밖에서 딴짓하는 이정우: 가장자리에 띄울 화살표의 위치와 방향 */
let padR = 0, padB = 0; export function setPad(r, b) { padR = r; padB = b; }   // 창이 가린 폭과 높이
export function hidden(S) {
  const l = [], top = 104, bottom = innerHeight - Math.max(74, padB), right = innerWidth - padR, w = right - (padR ? 0 : 60), cx = w / 2, cy = (top + bottom) / 2;
  for (const id in S.rt.slack) {
    const u = units.get(+id), p = u && !u.walk && toScreen(u.j.g.position.x, 1.2, u.j.g.position.z); if (!p || (p.x > 8 && p.x < right - 8 && p.y > top - 20 && p.y < bottom + 8)) continue;
    const dx = p.x - cx, dy = p.y - cy, k = Math.min((cx - 28) / Math.max(1e-6, Math.abs(dx)), (cy - top - 24) / Math.max(1e-6, Math.abs(dy))), a = { id: +id, x: cx + dx * k, y: cy + dy * k, a: Math.atan2(dy, dx) };
    if (!l.some(o => Math.hypot(o.x - a.x, o.y - a.y) < 46)) l.push(a);   // 겹치면 하나만 보여 준다
  }
  return l;
}
export function goTo(id) { const u = units.get(id); if (u) { back = null; const d = cam.dist; lookAt(u.x + (padR ? d * 0.12 : 0), u.z + (padB ? d * 0.2 : 0)); } }
/* 멀리서 보면 이름표를 아이콘과 레벨로 줄인다 */
export const cellPx = () => pxUnit() * CW;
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
