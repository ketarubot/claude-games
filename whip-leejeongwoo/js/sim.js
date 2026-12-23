/* 이정우 문명 타이쿤 — 규칙 계산. DOM과 THREE에 의존하지 않는다. */
import { BAL as B } from './balance.js';
import { SPECIES, SP, WORKPLACES, WP, WHIPS, SLACK_KEYS, GALAXY_FROM } from './data.js';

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

/* 일터 고유 효과. 모두 상한이 있다. fxPart는 한 사람 몫, fxMul은 일터 몫 */
const fxPart = (w, type) => B.fxGrade[w.grade] * (isMatch(w, type) ? 1 : 0.5) * B.fx[type].per / B.wp.seats;
const fxMul = st => 1 + st.lv / (st.lv + B.fxLvHalf);
export function effect(S, wpId) {
  const f = B.fx[wpId]; if (!f || !wpOpen(S, wpId)) return 0;
  let q = 0; const st = S.wp[wpId];
  for (const id of st.seats) { const w = id != null && workerById(S, id); if (w) q += fxPart(w, wpId); }
  return Math.min(f.cap, q * fxMul(st));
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
    i, lv, k,                                               // k: 고유 능력의 강화 단계(1, 1.5, 2)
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

/* ── 배치 ── */
const clearRt = (S, id) => { delete S.rt.slack[id]; delete S.rt.sulk[id]; delete S.rt.boost[id]; };
export function unassign(S, id) { for (const d of WORKPLACES) { const st = S.wp[d.id].seats; st.forEach((x, i) => { if (x === id) st[i] = null; }); } clearRt(S, id); }
/* 자리에 넣는다. 다른 자리에 있던 이정우면 두 자리를 맞바꾼다 */
export function assign(S, id, wpId, i) {
  const st = S.wp[wpId].seats; if (!wpOpen(S, wpId) || i >= st.length || !workerById(S, id)) return false;
  const from = placed(S).get(id), old = st[i];
  if (old === id) return true;
  if (old != null) clearRt(S, old);
  clearRt(S, id);
  if (from) S.wp[from.wp].seats[from.i] = old;
  st[i] = id;
  return true;
}
/* 이 이정우를 넣었을 때 총생산량이 가장 많이 느는 자리. 늘지 않으면 null */
export function bestSeat(S, id) {
  const w = workerById(S, id), m = globalMul(S); let best = null; if (!w) return null;
  for (const d of WORKPLACES) if (wpOpen(S, d.id)) S.wp[d.id].seats.forEach((x, i) => {
    const o = x != null && workerById(S, x), g = (seatRate(S, d.id, w) - (o ? seatRate(S, d.id, o) : 0)) * m; if (x !== id && g > (best ? best.gain : 0)) best = { wp: d.id, i, old: x, gain: g };
  });
  return best;
}
/* 총생산량이 가장 커지게 채운다. 강한 순서로 넣은 뒤, 맞바꿔서 늘면 채택한다. 바뀌는 값만 다시 계산한다 */
export function autoAssign(S) {
  const seats = []; for (const d of WORKPLACES) if (wpOpen(S, d.id)) S.wp[d.id].seats.forEach((_, i) => seats.push({ at: d.id, type: d.id, i, k: (1 + B.wp.perLv * S.wp[d.id].lv) * (B.wp.baseMul[d.id] || 1), fx: d.id === 'lab' ? fxMul(S.wp[d.id]) : 0 }));
  const base = new Map(S.workers.map(w => [w, workerBase(w)])), top = [...S.workers].sort((a, b) => base.get(b) - base.get(a)).slice(0, seats.length + 8), cur = seats.map(() => null);
  const val = (w, s) => w ? base.get(w) * (isMatch(w, s.type) ? B.worker.match : 1) * s.k : 0, fx = (w, s) => w && s.fx ? fxPart(w, s.type) * s.fx : 0;
  const total = (v, q) => v * (1 + Math.min(B.fx.lab.cap, q));
  let V = 0, Q = 0;
  for (const w of top) {
    let best = -1, bv = -1; seats.forEach((s, i) => { if (!cur[i]) { const v = val(w, s); if (v > bv) { bv = v; best = i; } } });
    if (best >= 0) { cur[best] = w; V += bv; Q += fx(w, seats[best]); }
  }
  const used = new Set(cur.filter(Boolean));
  const keep = (v, q) => { if (total(V + v, Q + q) > total(V, Q) * (1 + 1e-9)) { V += v; Q += q; return true; } return false; };
  for (let pass = 0; pass < 8; pass++) {
    let better = false;
    for (let a = 0; a < seats.length; a++) {
      const A = seats[a];
      for (let b = a + 1; b < seats.length; b++) {
        const D = seats[b], x = cur[a], y = cur[b]; if (x === y || A.at === D.at) continue;
        if (keep(val(y, A) + val(x, D) - val(x, A) - val(y, D), fx(y, A) + fx(x, D) - fx(x, A) - fx(y, D))) { cur[a] = y; cur[b] = x; better = true; }
      }
      for (const w of top) { const x = cur[a]; if (used.has(w)) continue; if (keep(val(w, A) - val(x, A), fx(w, A) - fx(x, A))) { used.delete(x); used.add(w); cur[a] = w; better = true; } }
    }
    if (!better) break;
  }
  seats.forEach((s, i) => { S.wp[s.at].seats[s.i] = cur[i] ? cur[i].id : null; });
  const p = placed(S); for (const w of S.workers) if (!p.has(w.id)) clearRt(S, w.id);
}
export function release(S, id) {
  const w = workerById(S, id); if (!w || w.lock) return 0;
  unassign(S, id); S.workers = S.workers.filter(x => x !== w);
  return gain(S, releaseValue(w));
}

/* ── 딴짓과 채찍질 ── */
const SL = B.slack;
export const maxSlack = S => Math.min(SL.max, SL.maxBase + Math.floor(placed(S).size / SL.perWorkers));
export const comboTime = S => SL.comboTime + effect(S, 'stage');
export const comboMul = S => 1 + SL.comboStep * Math.min(SL.comboMax, S.rt.combo);
export const hitValue = S => rate(S, true) * SL.hitSec * comboMul(S) * whipStats(S).bonus * (1 + effect(S, 'plaza'));
const wake = (S, id, mul = 1) => { delete S.rt.slack[id]; S.rt.boost[id] = SL.boost * mul; };
export function startSlack(S, id, kind) { S.rt.slack[id] = { kind, t: 0, end: rand(...SL.self) }; }
/* 반환: { ok, gain, combo } 명중 / { ok:false } 오폭 / null 삐진 중이거나 자리에 없음 */
export function whipHit(S, id) {
  if (!placed(S).has(id)) return null;
  const w = whipStats(S), R = S.rt;
  if (R.slack[id]) {
    const g = gain(S, hitValue(S));
    wake(S, id, w.boostMul); R.combo++; R.comboT = comboTime(S); S.stats.hits++;
    S.stats.bestCombo = Math.max(S.stats.bestCombo, R.combo);
    return { ok: true, gain: g, combo: R.combo };
  }
  if (R.sulk[id] > 0) return null;
  R.sulk[id] = SL.sulk * w.sulkMul; delete R.boost[id]; R.combo = 0; R.comboT = 0; S.stats.wrong++;
  return { ok: false };
}

/* ── 시간 진행. 반환: 화면에 알릴 사건 목록 ── */
export function tick(S, dt) {
  const R = S.rt, ev = [];
  S.stats.time += dt; gain(S, rate(S) * dt);
  for (const k of ['sulk', 'boost']) for (const id in R[k]) if ((R[k][id] -= dt) <= 0) delete R[k][id];
  if (R.comboT > 0 && (R.comboT -= dt) <= 0) { R.combo = 0; ev.push({ t: 'comboEnd' }); }
  const watch = S.overseer ? B.overseer.from - B.overseer.per * S.overseer : Infinity;
  for (const id in R.slack) {
    const s = R.slack[id]; s.t += dt;
    if (s.t >= watch) { const g = gain(S, rate(S, true) * SL.hitSec * B.overseer.bonus); wake(S, id); ev.push({ t: 'overseer', id: +id, gain: g }); }
    else if (s.t >= s.end) { delete R.slack[id]; ev.push({ t: 'back', id: +id }); }
  }
  if ((R.nextSlack -= dt) <= 0) {
    R.nextSlack = rand(...SL.every);
    if (Object.keys(R.slack).length < maxSlack(S)) {
      const c = [], ws = [], calm = 1 - effect(S, 'farm');
      eachSeat(S, (w, wp) => { if (!R.slack[w.id] && !R.sulk[w.id] && !R.boost[w.id]) { c.push(w.id); ws.push((B.wp.slackW[wp] || 1) * (wp === 'farm' ? calm : 1)); } });
      if (c.length) { const id = c[pickW(ws)], kind = SLACK_KEYS[Math.floor(rng.f() * SLACK_KEYS.length)]; startSlack(S, id, kind); ev.push({ t: 'slack', id, kind }); }
    }
  }
  if (effect(S, 'fishing') > 0 && (R.fishT -= dt) <= 0) { R.fishT = B.fx.fishing.every; ev.push({ t: 'bigfish', gain: gain(S, rate(S, true) * effect(S, 'fishing')) }); }
  return ev;
}

/* 게임을 떠나 있던 시간의 보상 */
export function offline(S, sec) {
  sec = Math.max(0, Math.min(B.offline.capSec, Number.isFinite(sec) ? sec : 0));
  if (sec < B.offline.min) return { sec: 0, gain: 0 };
  return { sec, gain: gain(S, rate(S, true) * B.offline.rate * sec) };
}

/* ── 채찍 구매와 강화 ── */
const whipIdx = id => WHIPS.findIndex(w => w.id === id);
export const whipPrice = (S, id) => S.whips[id] !== undefined ? Infinity : cap(B.whip.price[whipIdx(id)] * discount(S));
export const whipMaxed = (S, id) => id !== 'blackhole' && S.whips[id] >= B.whip.max;
export function whipUpCost(S, id) {
  if (S.whips[id] === undefined || whipMaxed(S, id)) return Infinity;
  return cap(Math.max(B.whip.upBase, B.whip.price[whipIdx(id)] * B.whip.upFrac) * B.whip.upGrowth ** S.whips[id] * discount(S));
}
export function buyWhip(S, id) { if (S.era < WHIPS[whipIdx(id)].era || !pay(S, whipPrice(S, id))) return false; S.whips[id] = 0; S.whip = id; return true; }
export const upWhip = (S, id) => pay(S, whipUpCost(S, id)) && !!++S.whips[id];
