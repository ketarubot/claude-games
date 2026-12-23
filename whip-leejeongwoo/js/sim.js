/* 이정우 문명 타이쿤 — 규칙 계산. DOM과 THREE에 의존하지 않는다. */
import { BAL as B } from './balance.js';
import { SPECIES, SP, WP, WHIPS, SLACK_KEYS, GALAXY_FROM } from './data.js';

export const rng = { f: Math.random };                       // 테스트에서 교체
const rand = (a, b) => a + rng.f() * (b - a);
const cap = v => Number.isFinite(v) ? Math.min(v, B.max) : B.max;

export const newBuilding = type => ({ type, lv: 0, seats: [null], spent: 0 });
export function newState() {
  const S = {
    v: 2, power: B.start, lunch: B.lunch.start, meal: 0, might: 0, total: 0, era: 0, nextId: 1, workers: [], city: { ext: 0, outer: 0, lots: Array(B.city.lots).fill(null) }, whip: 'vine', whips: { vine: 0 }, overseer: 0, dex: {},
    stats: { catches: 0, throws: 0, hits: 0, wrong: 0, bestCombo: 0, time: 0 }, settings: { mute: false, shake: true, flash: true, autoMeal: false },
  };
  S.city.lots[0] = newBuilding('farm');
  return initRt(S);
}
/* 저장하지 않는 순간 상태 */
export function initRt(S) {
  S.rt = { slack: {}, sulk: {}, boost: {}, combo: 0, comboT: 0, nextSlack: rand(...B.slack.every), fishT: B.fx.fishing.every };
  return S;
}

/* ── 생산 ── */
export const workerById = (S, id) => S.workers.find(w => w.id === id);
export const lotAt = (S, n) => S.city.lots[n];               // 아직 짓지 않은 터는 null
export const eachLot = (S, fn) => S.city.lots.forEach((_, n) => { const l = lotAt(S, n); if (l) fn(l, n); });
export const workerBase = w => cap(B.worker.base * B.worker.genGrowth ** w.gen * B.worker.grade[w.grade] * B.worker.color[w.color] * B.worker.size[w.size] * (1 + B.worker.perLv * w.lv));
export const isMatch = (w, type) => SP[w.sp].job === WP[type].job;
const lotMul = l => (1 + B.wp.perLv * l.lv) * (B.wp.baseMul[l.type] || 1);
export const seatRate = (l, w) => workerBase(w) * (isMatch(w, l.type) ? B.worker.match : 1) * lotMul(l);
/* fn(이정우, 건물, 터 번호, 자리 번호) */
export function eachSeat(S, fn) {
  const by = new Map(S.workers.map(w => [w.id, w]));
  eachLot(S, (l, n) => l.seats.forEach((id, i) => { const w = id != null && by.get(id); if (w) fn(w, l, n, i); }));
}
export const placed = S => { const m = new Map(); eachSeat(S, (w, l, lot, i) => m.set(w.id, { lot, i, type: l.type })); return m; };
export const bagWorkers = S => { const p = placed(S); return S.workers.filter(w => !p.has(w.id)); };

/* 건물 고유 효과. 같은 종류를 모두 더하고 상한을 적용한다. fxPart는 한 사람 몫, fxMul은 건물 몫 */
const fxPart = (w, type) => B.fxGrade[w.grade] * (isMatch(w, type) ? 1 : 0.5) * B.fx[type].per / B.wp.seats;
const fxMul = l => 1 + l.lv / (l.lv + B.fxLvHalf);
export function effect(S, type) {
  const f = B.fx[type]; if (!f) return 0; let q = 0;
  eachLot(S, l => { if (l.type === type) for (const id of l.seats) { const w = id != null && workerById(S, id); if (w) q += fxPart(w, type) * fxMul(l); } });
  return Math.min(f.cap, q);
}
/* ── 도시락: 농장과 낚시터가 만들고, 회관이 조금 보태서 일꾼이 없어도 막히지 않는다 ── */
export const makesLunch = type => B.lunch.from.includes(type);
export const lunchCap = S => B.lunch.cap + B.lunch.capPer * S.city.lots.filter(l => l && makesLunch(l.type)).length;
/* 1분에 만드는 개수. type을 주면 그 종류의 건물만, full이면 딴짓을 뺀다 */
export function lunchRate(S, full = false, type = null) {
  let t = 0;
  eachSeat(S, (w, l) => { if (makesLunch(l.type) && (!type || l.type === type)) t += B.fxGrade[w.grade] * (isMatch(w, l.type) ? 1 : 0.5) * fxMul(l) * (full ? 1 : idleMul(S, w.id)); });
  t = Math.min(B.lunch.max, t * B.lunch.per); return type ? t : t + B.lunch.hall;
}
/* 한도를 넘게 갖고 있으면 줄이지는 않는다 */
export function addLunch(S, n) { const old = S.lunch; S.lunch = Math.max(old, Math.min(lunchCap(S), old + n)); return S.lunch - old; }
export function payLunch(S, n) { if (!(S.lunch >= n)) return false; S.lunch -= n; return true; }
/* 새참: 잠시 도시 전체 생산량이 오른다. 시간이 넘쳐 버려질 때는 쓰지 않는다 */
export const mealCost = S => Math.max(B.meal.min, Math.ceil(placed(S).size / B.meal.per));
export const mealFull = S => S.meal + B.meal.sec > B.meal.max;
export const canMeal = S => !mealFull(S) && placed(S).size > 0 && S.lunch >= mealCost(S);
export function serveMeal(S) { if (!canMeal(S) || !payLunch(S, mealCost(S))) return false; S.meal += B.meal.sec; return true; }
/* 딴짓하거나 삐졌을 때 일하는 속도 */
const idleMul = (S, id) => S.rt.slack[id] ? B.slack.out : S.rt.sulk[id] > 0 ? B.slack.sulkOut : 1;
export const globalMul = S => (1 + effect(S, 'lab')) * (1 + B.city.outerBonus * S.city.outer) * (1 + B.dex * Object.keys(S.dex).length);
/* full: 딴짓, 가속, 새참을 뺀 기본 생산량 */
export function rate(S, full = false) {
  let t = 0;
  eachSeat(S, (w, l) => {
    let r = seatRate(l, w);
    if (!full) { const k = idleMul(S, w.id); r *= k === 1 && S.rt.boost[w.id] > 0 ? B.slack.boostMul : k; }
    t += r;
  });
  if (!full && S.meal > 0) t *= B.meal.mul;
  return cap(t * globalMul(S));
}
export function gain(S, v) { v = Math.max(0, cap(v)); S.power = cap(S.power + v); S.total = cap(S.total + v); return v; }

/* ── 비용 ── */
const discount = S => 1 - effect(S, 'workshop');
const eraCostAt = e => cap(e < B.eraCost.length ? B.eraCost[e] : B.eraCost.at(-1) * B.galaxyCostGrowth ** (e - B.eraCost.length + 1));
export const eraCost = S => eraCostAt(S.era);
const lotScale = n => B.wp.eraMul ** lotEra(n);
export const wpLvCost = (S, n) => cap(B.wp.lvBase * lotScale(n) * B.wp.lvGrowth ** S.city.lots[n].lv * discount(S));
export const seatCost = (S, n) => { const k = S.city.lots[n].seats.length; return k >= B.wp.seats ? Infinity : cap(B.wp.seatBase * lotScale(n) * B.wp.seatGrowth ** (k - 1) * discount(S)); };
export const workerLvCost = (S, w) => cap(workerBase({ ...w, lv: 0 }) * B.worker.lvCostSec * B.worker.lvCostGrowth ** w.lv * discount(S));
export const overseerCost = S => S.overseer >= B.overseer.max ? Infinity : cap(B.overseer.cost * B.overseer.growth ** S.overseer * discount(S));
export function pay(S, c) { if (!(c <= S.power)) return false; S.power -= c; return true; }
export const releaseValue = w => workerBase(w) * B.worker.releaseSec;

export function advanceEra(S) { if (!pay(S, eraCost(S))) return false; S.era++; return true; }
/* 건물에 쓴 문명력은 바꿔 지을 때 일부 돌려주려고 적어 둔다 */
const invest = (S, l, c) => { if (!pay(S, c)) return false; l.spent = cap(l.spent + c); return true; };
export const buyWpLv = (S, n) => { const l = lotAt(S, n); return !!l && invest(S, l, wpLvCost(S, n)) && !!++l.lv; };
export const buySeat = (S, n) => { const l = lotAt(S, n); return !!l && invest(S, l, seatCost(S, n)) && !!l.seats.push(null); };
export const levelWorker = (S, id) => { const w = workerById(S, id); return !!w && pay(S, workerLvCost(S, w)) && !!++w.lv; };
/* 도시락 먹이기. 한도보다 비싸지면 문명력으로만 올릴 수 있다 */
export const feedCost = w => cap(Math.ceil(B.feed.base * B.feed.growth ** w.lv));
export const feedWorker = (S, id) => { const w = workerById(S, id); return !!w && payLunch(S, feedCost(w)) && !!++w.lv; };
export const buyOverseer = S => pay(S, overseerCost(S)) && !!++S.overseer;

/* ── 도시: 확장과 건설 ── */
const CT = B.city;
/* 시대마다 하나, 확장을 살 때마다 하나씩 열린다 */
export const lotCount = S => Math.min(CT.lots, CT.start + Math.min(S.era, CT.maxExt) + S.city.ext);
/* 바로 앞 시대에 열려 있던 터의 수 */
export const lotEraCount = S => lotCount({ ...S, era: Math.max(0, S.era - 1) });
/* 그 터가 처음 열리는 시대. 바깥 터일수록 비싸다 */
export function lotEra(n) { return n <= CT.start ? 0 : Math.min(CT.maxExt, Math.ceil((n - CT.start) / 2)); }
/* 다음 확장. { kind: 'lot' 터 | 'outer' 은하 외곽, cost, era: 못 살 때 필요한 시대 } */
export function nextExpand(S) {
  const { ext, outer } = S.city, max = Math.min(CT.maxExt, S.era + 1);
  if (lotCount(S) < CT.lots) return ext < max ? { kind: 'lot', cost: cap(eraCostAt(ext) * CT.extFrac) } : { kind: 'lot', cost: Infinity, era: S.era + 1 };
  const e = CT.maxExt + outer; return { kind: 'outer', cost: S.era >= e ? cap(eraCostAt(e) * CT.outerFrac) : Infinity, era: e };
}
export function expand(S) { const x = nextExpand(S); if (!pay(S, x.cost)) return null; if (x.kind === 'lot') S.city.ext++; else S.city.outer++; return x.kind; }
export const cityLevel = S => S.city.ext + S.city.outer;
export const countOf = (S, type) => S.city.lots.reduce((a, l) => a + (l?.type === type), 0);
export const stageOf = lv => CT.stages.findLastIndex(x => lv >= x);
/* n번 터에 짓는 비용. 같은 건물이 이미 있으면 비싸진다. 지을 수 없으면 Infinity */
export function buildCost(S, n, type) {
  const old = S.city.lots[n], k = countOf(S, type) - (old?.type === type ? 1 : 0), e = lotEra(n);
  if (n >= lotCount(S) || S.era < WP[type].era || k >= CT.copies || old?.type === type) return Infinity;
  return cap((e ? eraCostAt(e) * CT.buildFrac : CT.buildFirst * (n === 1 ? 1 : 10)) * CT.copyMul ** k * discount(S));
}
/* 이 레벨과 자리를 만드는 데 드는 비용. 예전 저장에는 쓴 비용이 없어 이걸로 채운다 */
export const worthOf = (n, lv, seats) => cap(lotScale(n) * (B.wp.lvBase * (B.wp.lvGrowth ** lv - 1) / (B.wp.lvGrowth - 1) + B.wp.seatBase * (B.wp.seatGrowth ** (seats - 1) - 1) / (B.wp.seatGrowth - 1)));
export const refundOf = l => l ? l.spent * CT.refund : 0;
/* 빈 터에 짓거나 다른 건물로 바꾼다. 있던 이정우는 보관함으로 가고 쓴 비용의 일부를 돌려받는다 */
export function build(S, n, type) {
  const old = S.city.lots[n], c = buildCost(S, n, type), back = refundOf(old); if (!(c <= S.power + back)) return false;
  if (old) for (const id of old.seats) if (id != null) clearRt(S, id);
  S.power = cap(S.power + back - c); S.city.lots[n] = { ...newBuilding(type), spent: c }; return true;
}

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
    might: W.might * has('leather'), free: W.free * has('straw'), bounce: W.bounce * has('rubber'),
    sulkMul: 1 - W.sulk * has('silk'), chain: has('chain') > 0, chainRange: 7 * has('chain'),
    boostMul: 1 + W.boost * has('neon'),
    colorMul: 1 + W.color * has('laser'), sizeMul: 1 + W.size * has('blackhole'), twin: W.twin * has('blackhole'),
  };
}

/* ── 힘: 던질 때 채찍 길이의 몇 %를 쓰는지 정한다 ── */
export const mightPct = (S, lv = S.might) => Math.min(1, B.might.base + B.might.per * lv);
export const mightCost = S => S.might >= B.might.max ? Infinity : cap(eraCostAt(Math.floor(S.might / 2)) * B.might.frac[S.might % 2] * discount(S));
export const buyMight = S => pay(S, mightCost(S)) && !!++S.might;
/* 채찍 능력까지 더한 힘과 지금 닿는 거리(m) */
export const throwPct = S => Math.min(1, mightPct(S) + whipStats(S).might);
export const reach = S => whipStats(S).len * throwPct(S);

/* ── 던져서 뽑기 ── */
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
/* 구역의 확률로 한 명을 정한다 */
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

/* 던질 수 없는 이유. 던질 수 있으면 null */
export const throwBlock = S => bagFull(S) ? 'bag' : S.lunch >= 1 ? null : 'lunch';
/* 한 번 던진다. 도시락을 쓰고 그 자리에서 뽑아 보관함에 넣는다. 실패는 없다.
   반환: { got: [{ w, fresh }], zone, from: 처음 닿은 구역, free: 도시락을 아꼈는지 } / 던질 수 없으면 null */
export function throwWhip(S) {
  if (throwBlock(S)) return null;
  const st = whipStats(S), from = zoneAt(reach(S)), free = rng.f() < st.free, zone = from < B.zoneFrom.length - 1 && rng.f() < st.bounce ? from + 1 : from;
  if (!free) payLunch(S, 1); S.stats.throws++;
  const got = [catchWild(S, rollWild(S, zone))]; if (rng.f() < st.twin && !bagFull(S)) got.push(catchWild(S, rollWild(S, zone)));
  return { got, zone, from, free };
}

/* ── 배치 ── */
const clearRt = (S, id) => { delete S.rt.slack[id]; delete S.rt.sulk[id]; delete S.rt.boost[id]; };
export function unassign(S, id) { for (const l of S.city.lots) l?.seats.forEach((x, i) => { if (x === id) l.seats[i] = null; }); clearRt(S, id); }
/* 자리에 넣는다. 다른 자리에 있던 이정우면 두 자리를 맞바꾼다 */
export function assign(S, id, lot, i) {
  const st = lotAt(S, lot)?.seats; if (!st || i >= st.length || !workerById(S, id)) return false;
  const from = placed(S).get(id), old = st[i];
  if (old === id) return true;
  if (old != null) clearRt(S, old);
  clearRt(S, id);
  if (from) S.city.lots[from.lot].seats[from.i] = old;
  st[i] = id;
  return true;
}
/* 이 이정우를 넣었을 때 총생산량이 가장 많이 느는 자리. 늘지 않으면 null */
export function bestSeat(S, id) {
  const w = workerById(S, id), m = globalMul(S); let best = null; if (!w) return null;
  eachLot(S, (l, lot) => l.seats.forEach((x, i) => {
    const o = x != null && workerById(S, x), g = (seatRate(l, w) - (o ? seatRate(l, o) : 0)) * m; if (x !== id && g > (best ? best.gain : 0)) best = { lot, type: l.type, i, old: x, gain: g };
  }));
  return best;
}
/* 자리마다 한 명씩, 점수 합이 가장 큰 배정(헝가리안 방법). score[자리][사람], 사람 수 ≥ 자리 수 */
function bestMatch(score) {
  const n = score.length, m = score[0].length, u = new Float64Array(n + 1), v = new Float64Array(m + 1), own = new Int32Array(m + 1), way = new Int32Array(m + 1);
  for (let i = 1; i <= n; i++) {
    own[0] = i; let j0 = 0; const low = new Float64Array(m + 1).fill(Infinity), done = new Uint8Array(m + 1);
    do {
      done[j0] = 1; const i0 = own[j0], row = score[i0 - 1]; let d = Infinity, j1 = 0;
      for (let j = 1; j <= m; j++) if (!done[j]) { const c = -row[j - 1] - u[i0] - v[j]; if (c < low[j]) { low[j] = c; way[j] = j0; } if (low[j] < d) { d = low[j]; j1 = j; } }
      for (let j = 0; j <= m; j++) if (done[j]) { u[own[j]] += d; v[j] -= d; } else low[j] -= d;
      j0 = j1;
    } while (own[j0]);
    do { const j1 = way[j0]; own[j0] = own[j1]; j0 = j1; } while (j0);
  }
  const r = new Array(n); for (let j = 1; j <= m; j++) if (own[j]) r[own[j] - 1] = j - 1; return r;
}
/* 자동 배치: 도시 전체의 초당 생산량이 가장 큰 배치를 찾는다.
   생산량 = 자리 합계 × (1 + 연구소 효과). 연구소 효과를 얼마나 쳐줄지(k)를 바꿔 가며 최적 배정을 풀고 가장 좋은 것을 고른다 */
export function autoAssign(S) {
  const seats = []; eachLot(S, (l, at) => l.seats.forEach((id, i) => seats.push({ at, type: l.type, i, id, k: lotMul(l), fx: l.type === 'lab' ? fxMul(l) : 0 })));
  if (!seats.length || !S.workers.length) return;
  /* 같은 직업·등급이면 기본 생산량이 높은 사람만 있으면 된다. 자리 수보다 뒤에 있으면 뽑힐 일이 없다 */
  const seen = {}, base = new Map(S.workers.map(w => [w, workerBase(w)])), pool = [...S.workers].sort((a, b) => base.get(b) - base.get(a)).filter(w => { const k = SP[w.sp].job + w.grade; return (seen[k] = (seen[k] || 0) + 1) <= seats.length; });
  const top = base.get(pool[0]) * Math.max(...seats.map(s => s.k)) * B.worker.match, val = seats.map(s => pool.map(w => base.get(w) * (isMatch(w, s.type) ? B.worker.match : 1) * s.k / top)), fx = seats.map(s => pool.map(w => s.fx ? fxPart(w, s.type) * s.fx : 0));
  const people = pool.length; while (pool.length < seats.length) { pool.push(null); val.forEach(r => r.push(0)); fx.forEach(r => r.push(0)); }
  const score = c => { let v = 0, q = 0; c.forEach((j, i) => { v += val[i][j]; q += fx[i][j]; }); return { c, v, q, t: v * (1 + Math.min(B.fx.lab.cap, q)) }; };
  const at = new Map(pool.map((w, j) => [w?.id, j])), stay = seats.map(s => at.get(s.id) ?? -1);
  /* 점수가 같으면 지금 자리에 그대로 둔다 */
  const solve = k => score(bestMatch(val.map((r, i) => r.map((x, j) => (x + k * fx[i][j]) * (stay[i] === j ? 1 + 1e-10 : 1)))));
  let best = solve(0);
  if (seats.some(s => s.fx)) {
    const cap = B.fx.lab.cap, l = [best], add = k => { const r = solve(k); l.push(r); return r; }; let lo = 0, hi = best.v;
    if (add(hi).q > cap) for (let n = 0; n < 10; n++) { const k = (lo + hi) / 2; if (add(k).q > cap) hi = k; else lo = k; }
    add(best.v / (1 + Math.min(cap, l[1].q))); l.sort((a, b) => b.t - a.t);
    /* 효과가 상한 근처면 작은 차이가 남는다. 좋은 후보 몇 개와 지금 배치를 맞바꾸기로 다듬어 고른다 */
    const from = l.filter((r, i) => i === 0 || r.t < l[i - 1].t).slice(0, 4); if (stay.every(j => j >= 0)) from.push(score([...stay]));
    for (const r of from) { polish(r); if (r.t > best.t * (1 + 1e-9)) best = r; }
  }
  function polish(r) {
    const c = r.c, own = new Int32Array(pool.length).fill(-1); c.forEach((j, i) => { own[j] = i; });
    for (let again = true, n = 0; again && n < 6; n++) {
      again = false;
      for (let a = 0; a < c.length; a++) for (let j = 0; j < pool.length; j++) {
        const x = c[a], b = own[j]; if (x === j) continue;
        const v = r.v + val[a][j] - val[a][x] + (b < 0 ? 0 : val[b][x] - val[b][j]), q = r.q + fx[a][j] - fx[a][x] + (b < 0 ? 0 : fx[b][x] - fx[b][j]), t = v * (1 + Math.min(B.fx.lab.cap, q));
        if (t > r.t * (1 + 1e-9)) { c[a] = j; own[j] = a; own[x] = b; if (b >= 0) c[b] = x; Object.assign(r, { v, q, t }); again = true; }
      }
    }
  }
  best.c.forEach((j, i) => { S.city.lots[seats[i].at].seats[seats[i].i] = j < people ? pool[j].id : null; });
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
  S.stats.time += dt; gain(S, rate(S) * dt); addLunch(S, lunchRate(S) / 60 * dt); S.meal = Math.max(0, S.meal - dt);
  if (S.settings.autoMeal && S.lunch >= lunchCap(S) && serveMeal(S)) ev.push({ t: 'meal' });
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
      eachSeat(S, (w, l) => { if (!R.slack[w.id] && !R.sulk[w.id] && !R.boost[w.id]) { c.push(w.id); ws.push((B.wp.slackW[l.type] || 1) * (l.type === 'farm' ? calm : 1)); } });
      if (c.length) { const id = c[pickW(ws)], kind = SLACK_KEYS[Math.floor(rng.f() * SLACK_KEYS.length)]; startSlack(S, id, kind); ev.push({ t: 'slack', id, kind }); }
    }
  }
  if (effect(S, 'fishing') > 0 && (R.fishT -= dt) <= 0) { R.fishT = B.fx.fishing.every; ev.push({ t: 'bigfish', gain: gain(S, rate(S, true) * effect(S, 'fishing')) }); }
  return ev;
}

/* 게임을 떠나 있던 시간의 보상 */
export function offline(S, sec) {
  sec = Math.max(0, Math.min(B.offline.capSec, Number.isFinite(sec) ? sec : 0));
  const lunch = addLunch(S, lunchRate(S, true) / 60 * B.offline.rate * sec), g = gain(S, rate(S, true) * B.offline.rate * sec);
  return sec < B.offline.min ? { sec: 0, gain: g, lunch } : { sec, gain: g, lunch };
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
