/* 이정우 문명 타이쿤 — 규칙 계산. DOM과 THREE에 의존하지 않는다. */
import { BAL as B } from './balance.js';
import { SPECIES, SP, WORKPLACES, WP, WHIPS, GALAXY_FROM } from './data.js';

export const rng = { f: Math.random };                       // 테스트에서 교체
const rand = (a, b) => a + rng.f() * (b - a);
const cap = v => Number.isFinite(v) ? Math.min(v, B.max) : B.max;

export function newState() {
  const S = {
    v: 1, power: B.start, total: 0, era: 0, nextId: 1, workers: [], wp: {}, whip: 'vine', whips: { vine: 0 }, overseer: 0, dex: {},
    stats: { catches: 0, throws: 0, hits: 0, wrong: 0, bestCombo: 0, time: 0 }, settings: { mute: false, shake: true, flash: true },
  };
  for (const w of WORKPLACES) S.wp[w.id] = { lv: 0, seats: [null] };
  return initRt(S);
}
/* 저장하지 않는 순간 상태 */
export function initRt(S) {
  S.rt = { slack: {}, sulk: {}, boost: {}, combo: 0, comboT: 0, nextSlack: rand(...B.slack.every), fishT: B.fx.fishing.every };
  return S;
}

/* ── 생산 ── */
export const workerById = (S, id) => S.workers.find(w => w.id === id);
export const wpOpen = (S, id) => S.era >= WP[id].era;
export const workerBase = w => cap(B.worker.base * B.worker.genGrowth ** w.gen * B.worker.grade[w.grade] * B.worker.color[w.color] * B.worker.size[w.size] * (1 + B.worker.perLv * w.lv));
export const isMatch = (w, wpId) => SP[w.sp].job === WP[wpId].job;
export const seatRate = (S, wpId, w) => workerBase(w) * (isMatch(w, wpId) ? B.worker.match : 1) * (1 + B.wp.perLv * S.wp[wpId].lv) * (B.wp.baseMul[wpId] || 1);
export function eachSeat(S, fn) {
  for (const d of WORKPLACES) if (wpOpen(S, d.id)) S.wp[d.id].seats.forEach((id, i) => { if (id != null) { const w = workerById(S, id); if (w) fn(w, d.id, i); } });
}
export const placed = S => { const m = new Map(); eachSeat(S, (w, wp, i) => m.set(w.id, { wp, i })); return m; };
export const bagWorkers = S => { const p = placed(S); return S.workers.filter(w => !p.has(w.id)); };

/* 일터 고유 효과. 모두 상한이 있다 */
export function effect(S, wpId) {
  const f = B.fx[wpId]; if (!f || !wpOpen(S, wpId)) return 0;
  let q = 0; const st = S.wp[wpId];
  for (const id of st.seats) { const w = id != null && workerById(S, id); if (w) q += B.fxGrade[w.grade] * (isMatch(w, wpId) ? 1 : 0.5); }
  return Math.min(f.cap, f.per * q / B.wp.seats * (1 + st.lv / (st.lv + B.fxLvHalf)));
}
export const globalMul = S => (1 + effect(S, 'lab')) * (1 + B.dex * Object.keys(S.dex).length);
/* full: 딴짓과 가속을 뺀 기본 생산량 */
export function rate(S, full = false) {
  let t = 0;
  eachSeat(S, (w, wp) => {
    let r = seatRate(S, wp, w);
    if (!full) r *= S.rt.slack[w.id] ? B.slack.out : S.rt.sulk[w.id] > 0 ? B.slack.sulkOut : S.rt.boost[w.id] > 0 ? B.slack.boostMul : 1;
    t += r;
  });
  return cap(t * globalMul(S));
}
export function gain(S, v) { v = Math.max(0, cap(v)); S.power = cap(S.power + v); S.total = cap(S.total + v); return v; }

/* ── 비용 ── */
const discount = S => 1 - effect(S, 'workshop');
export const eraCost = S => cap(S.era < B.eraCost.length ? B.eraCost[S.era] : B.eraCost.at(-1) * B.galaxyCostGrowth ** (S.era - B.eraCost.length + 1));
const wpScale = id => B.wp.eraMul ** WP[id].era;
export const wpLvCost = (S, id) => cap(B.wp.lvBase * wpScale(id) * B.wp.lvGrowth ** S.wp[id].lv * discount(S));
export const seatCost = (S, id) => S.wp[id].seats.length >= B.wp.seats ? Infinity : cap(B.wp.seatBase * wpScale(id) * B.wp.seatGrowth ** (S.wp[id].seats.length - 1) * discount(S));
export const workerLvCost = (S, w) => cap(workerBase({ ...w, lv: 0 }) * B.worker.lvCostSec * B.worker.lvCostGrowth ** w.lv * discount(S));
export const overseerCost = S => S.overseer >= B.overseer.max ? Infinity : cap(B.overseer.cost * B.overseer.growth ** S.overseer * discount(S));
export function pay(S, c) { if (!(c <= S.power)) return false; S.power -= c; return true; }
export const releaseValue = w => workerBase(w) * B.worker.releaseSec;

export function advanceEra(S) { if (!pay(S, eraCost(S))) return false; S.era++; return true; }
export const buyWpLv = (S, id) => wpOpen(S, id) && pay(S, wpLvCost(S, id)) && !!++S.wp[id].lv;
export const buySeat = (S, id) => wpOpen(S, id) && pay(S, seatCost(S, id)) && !!S.wp[id].seats.push(null);
export const levelWorker = (S, id) => { const w = workerById(S, id); return !!w && pay(S, workerLvCost(S, w)) && !!++w.lv; };
export const buyOverseer = S => pay(S, overseerCost(S)) && !!++S.overseer;

/* ── 큰 숫자 표기 ── */
const UNITS = ['', '만', '억', '조', '경', '해', '자', '양', '구', '간', '정', '재', '극'];
export function fmt(v) {
  if (!Number.isFinite(v)) return '∞';
  if (v < 0) return '-' + fmt(-v);
  if (v < 100) return String(Math.floor(v * 10) / 10);
  if (v < 1e4) return Math.floor(v).toLocaleString('en-US');
  let u = Math.floor(Math.log10(v) / 4 + 1e-9);
  if (u >= UNITS.length) { const e = Math.floor(Math.log10(v) + 1e-9); return (Math.floor(v / 10 ** e * 100) / 100).toFixed(2) + 'e' + e; }
  const n = v / 1e4 ** u;
  return (n < 100 ? Math.floor(n * 100) / 100 : n < 1000 ? Math.floor(n * 10) / 10 : Math.floor(n)).toLocaleString('en-US') + UNITS[u];
}

/* ── 채찍 ── */
export function whipStats(S, id = S.whip) {
  const W = B.whip, i = WHIPS.findIndex(w => w.id === id), lv = S.whips[id] || 0, k = lv >= 10 ? 2 : lv >= 5 ? 1.5 : 1;
  const has = n => id === n ? k : 0;
  return {
    i, lv,
    len: Math.min(B.fieldEnd, W.len * W.lenGrowth ** i * (1 + W.perLv * lv)),
    bonus: (1 + W.bonus * i) * (1 + W.bonusPerLv * lv) * (1 + W.bronze * has('bronze')),
    gaugeTime: B.gaugeTime * (1 + W.gauge * has('leather')),
    radius: B.catchRadius * (1 + W.radius * has('straw')),
    sulkMul: 1 - W.sulk * has('silk'), chain: has('chain') > 0, chainRange: 7 * has('chain'),
    bounce: has('rubber') > 0, bounceRadius: 1 + 0.5 * has('rubber'),
    boostMul: 1 + W.boost * has('neon'),
    colorMul: 1 + W.color * has('laser'), sizeMul: 1 + W.size * has('blackhole'), twin: W.twin * has('blackhole'),
  };
}

/* ── 낚아채기 ── */
export const zoneAt = d => { let z = 0; B.zoneFrom.forEach((f, i) => { if (d >= f) z = i; }); return z; };
const pickW = ws => { let r = rng.f() * ws.reduce((a, b) => a + b, 0); for (let i = 0; i < ws.length; i++) { r -= ws[i]; if (r < 0) return i; } return ws.length - 1; };
export function chances(S) {
  const obs = 1 + effect(S, 'observatory'), w = whipStats(S);
  const color = {}, size = [0];
  for (const k in B.colorChance) color[k] = B.colorChance[k] * obs * w.colorMul;
  for (let i = 1; i < B.sizeChance.length; i++) size[i] = B.sizeChance[i] * obs * w.sizeMul;
  color.none = 1 - Object.values(color).reduce((a, b) => a + b, 0);
  size[0] = 1 - size.reduce((a, b) => a + b, 0);
  return { color, size };
}
/* 등장할 때 등급·색·크기가 정해진다 */
export function rollWild(S, zone) {
  const r = rng.f(), n = B.spawnGen;
  let gen = r < n.now ? S.era : r < n.now + n.prev ? S.era - 1 : Math.floor(rand(Math.max(0, S.era - 4), S.era));
  gen = Math.max(0, Math.min(S.era, gen));
  const pool = gen >= GALAXY_FROM ? SPECIES : SPECIES.filter(s => s.era === gen);
  const c = chances(S), ck = Object.keys(c.color);
  return { sp: pool[Math.floor(rng.f() * pool.length)].id, gen, grade: pickW(B.gradeByZone[zone]), color: ck[pickW(ck.map(k => c.color[k]))], size: pickW(c.size) };
}
export const bagFull = S => bagWorkers(S).length >= B.bag;
export const dexKeys = w => [`${w.sp}:${w.color}`, `size:${w.size}`];
/* 반환: { w, fresh } — fresh는 도감에 새로 등록됐는지 */
export function catchWild(S, wild) {
  if (bagFull(S)) return null;
  const w = { id: S.nextId++, sp: wild.sp, gen: wild.gen, grade: wild.grade, color: wild.color, size: wild.size, lv: 0, lock: false };
  S.workers.push(w); S.stats.catches++;
  let fresh = false;
  for (const k of dexKeys(w)) if (!S.dex[k]) { S.dex[k] = 1; fresh = true; }
  return { w, fresh };
}
