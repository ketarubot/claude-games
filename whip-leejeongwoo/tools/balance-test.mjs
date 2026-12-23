#!/usr/bin/env node
/* 밸런스 시뮬레이션: 방치·가끔·적극 세 방식으로 돌려 보고 기준(docs/design/balance.md)을 검사한다.
   사용법: node tools/balance-test.mjs [시간(기본 24)]
   세 방식을 스레드로 나눠 동시에 돌린다. */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import * as M from '../js/sim.js';
import { BAL as B } from '../js/balance.js';
import { WHIPS, WORKPLACES, WP, eraName } from '../js/data.js';

const HOURS = isMainThread ? +process.argv[2] || 24 : workerData.hours;
const fails = [], check = (ok, msg) => { console.log((ok ? '  ✓ ' : '  ✗ ') + msg); if (!ok) fails.push(msg); };
const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const POLICY = {
  방치: { hit: 0, every: 240, use: 'throw' },
  가끔: { hit: 0.06, every: 45, use: 'throw' },
  적극: { hit: 0.55, every: 12, use: 'mix' },
  /* 도시락을 쓰는 순서만 다른 적극적인 방식. 먼저 쓰고 남으면 던진다. 어느 하나가 늘 정답이면 안 된다 */
  던지기만: { hit: 0.55, every: 12, use: 'throw' }, 새참먼저: { hit: 0.55, every: 12, use: 'meal' }, 먹이기먼저: { hit: 0.55, every: 12, use: 'feed' },
  자동새참: { hit: 0, every: 240, use: 'throw', auto: true },   // 방치하면서 자동 새참만 켠 경우
};
const MAIN = ['방치', '가끔', '적극'];
/* 던지고 남은 도시락을 쓴다. 새참 먼저는 새참이 끊기지 않을 때만 던지고, 먹이기 먼저는 한도의 1/4 안에서 먹일 사람이 없을 때만 던진다 */
function spend(S, use, used) {
  if (use === 'throw') return; const spare = use === 'mix' ? M.lunchCap(S) * 0.4 : 0; if (S.lunch < spare) return;
  let was = S.lunch; if (use !== 'feed') M.serveMeal(S); used.meal += was - S.lunch; was = S.lunch;
  if (use !== 'meal') { let b = null, bv = 0; M.eachSeat(S, (w, l) => { const c = M.feedCost(w), v = M.seatRate(l, w) / (1 + B.worker.perLv * w.lv) / c; if (c <= S.lunch - spare * 0.5 && (use === 'mix' || c <= M.lunchCap(S) / 4) && v > bv) { bv = v; b = w; } }); if (b) M.feedWorker(S, b.id); used.feed += was - S.lunch; }
}

function shop(S, log) {
  for (let n = 0; n < 40; n++) {
    if (M.advanceEra(S)) { log.rate[S.era - 1] = M.rate(S, true); log.era[S.era] = S.stats.time; log.lots[S.era] = S.city.lots.filter(Boolean).length; log.lv[S.era] = S.city.lots.map(l => l ? l.lv : '-').join(' '); M.autoAssign(S); continue; }
    /* 도시: 넓힐 수 있으면 넓히고, 빈 터에는 아직 적게 지은 건물부터 짓는다 */
    const ex = M.nextExpand(S); if (ex.cost <= S.power && ex.cost < M.eraCost(S) * 0.3) { const e = S.era; M.expand(S); (log.ext[ex.kind] ||= []).push([e, S.stats.time - log.era[e]]); continue; }
    const empty = S.city.lots.findIndex((l, n) => !l && n < M.lotCount(S));
    if (empty >= 0) {
      const jobs = {}; M.eachLot(S, l => { jobs[WP[l.type].job] = (jobs[WP[l.type].job] || 0) + 1; });
      const d = [...WORKPLACES].filter(d => M.buildCost(S, empty, d.id) <= S.power).sort((a, b) => M.countOf(S, a.id) - M.countOf(S, b.id) || (jobs[a.job] || 0) - (jobs[b.job] || 0))[0];
      if (d) { M.build(S, empty, d.id); M.autoAssign(S); continue; }
    }
    const r = M.rate(S, true), left = (M.eraCost(S) - S.power) / Math.max(r, 1e-9), opts = [];
    const add = (cost, gain, go) => { if (cost <= S.power && gain > 0) opts.push({ pay: cost / gain, go }); };
    const spare = M.bagWorkers(S).sort((a, b) => M.workerBase(b) - M.workerBase(a))[0];
    const g = M.globalMul(S);
    M.eachLot(S, (l, n) => {
      let own = 0; for (const id of l.seats) { const w = id != null && M.workerById(S, id); if (w) own += M.seatRate(l, w); }
      add(M.wpLvCost(S, n), own * g * B.wp.perLv / (1 + B.wp.perLv * l.lv), () => { M.buyWpLv(S, n); });
      if (spare) add(M.seatCost(S, n), M.seatRate(l, spare) * g, () => { M.buySeat(S, n); M.autoAssign(S); });
    });
    M.eachSeat(S, (w, l) => add(M.workerLvCost(S, w), M.seatRate(l, w) * g * B.worker.perLv / (1 + B.worker.perLv * w.lv), () => M.levelWorker(S, w.id)));
    if (M.mightCost(S) <= S.power && M.mightCost(S) < M.eraCost(S) * 0.1) { M.buyMight(S); if (S.might === B.might.max) log.might = S.stats.time; continue; }
    /* 채찍은 다음 시대 비용의 일부로 산다 */
    const share = c => c <= S.power && c < M.eraCost(S) * 0.12;
    const nw = WHIPS.find(w => S.whips[w.id] === undefined && S.era >= w.era);
    if (nw && share(M.whipPrice(S, nw.id))) { M.buyWhip(S, nw.id); log.whip[nw.id] = S.stats.time; continue; }
    if (share(M.whipUpCost(S, S.whip) * 3)) { M.upWhip(S, S.whip); log.up[S.whip] = S.whips[S.whip]; continue; }
    if (share(M.overseerCost(S) * 2)) { M.buyOverseer(S); continue; }
    opts.sort((a, b) => a.pay - b.pay);
    if (!opts[0] || opts[0].pay > Math.max(60, left * 0.6)) return;
    opts[0].go();
  }
}
function run(name, seed) {
  M.rng.f = seeded(seed); const P = POLICY[name], S = M.newState(); S.settings.autoMeal = !!P.auto; const log = { era: { 0: 0 }, ext: {}, lots: {}, lv: {}, whip: {}, up: {}, big: 0, rate: {}, full: 0, dry: 0, throws: 0, used: { throw: 0, meal: 0, feed: 0 }, zone: {} };
  let next = 0, end = HOURS * 3600;
  for (let t = 0; t < end; t++) {
    const had = S.lunch; M.tick(S, 1); if (S.lunch < had) log.used.meal += had - S.lunch; if (S.lunch >= M.lunchCap(S)) log.full++; if (S.lunch < 1 && S.era === 0) log.dry++;
    if (P.hit) for (const id in S.rt.slack) if (M.rng.f() < P.hit) M.whipHit(S, +id);
    if (t >= next) {
      next = t + P.every;
      const go = P.use === 'meal' ? S.meal > B.meal.sec : P.use === 'feed' ? !S.workers.some(w => M.placed(S).has(w.id) && M.feedCost(w) <= M.lunchCap(S) / 4) : true, was = S.lunch, r = go || M.placed(S).size < 6 ? M.throwWhip(S) : null; log.used.throw += was - S.lunch; spend(S, P.use, log.used); log.zone[S.era] ??= M.zoneAt(M.reach(S));
      for (const c of r?.got || []) {
        if (c.w.size >= 3) log.big++; log.throws++;
        const low = Math.min(...[...M.placed(S).keys()].map(id => M.workerBase(M.workerById(S, id))));
        if (M.placed(S).size < B.city.lots * B.wp.seats || M.workerBase(c.w) > low * 0.5) M.autoAssign(S);
        const bag = M.bagWorkers(S).sort((a, b) => M.workerBase(b) - M.workerBase(a)); bag.slice(6).forEach(w => M.release(S, w.id));
      }
    }
    if (t % (t < 3600 ? 5 : 15) === 0) shop(S, log);
    if (!Number.isFinite(S.power)) { log.bad = true; break; }
  }
  return { S, log, bad: log.bad };
}
const hm = s => s === undefined ? '-' : s < 3600 ? (s / 60).toFixed(1) + '분' : (s / 3600).toFixed(1) + '시간';

if (!isMainThread) { parentPort.postMessage(run(workerData.name, 7)); setTimeout(() => process.exit(0), 200); await new Promise(() => {}); }
console.log(`■ ${HOURS}시간 진행`);
const R = Object.fromEntries(await Promise.all(Object.keys(POLICY).map(n => new Promise((ok, no) => {
  const w = new Worker(new URL(import.meta.url), { workerData: { name: n, hours: HOURS } });
  w.on('message', m => ok([n, m])); w.on('error', no);
}))));
for (const n in R) if (R[n].bad) fails.push(`${n}: 숫자가 깨짐`);
const maxEra = Math.max(...MAIN.map(n => R[n].S.era));
console.log('시대'.padEnd(12), Object.keys(R).join('\t'));
for (let e = 1; e <= Math.min(maxEra, 14); e++) console.log(eraName(e).padEnd(12), Object.values(R).map(r => hm(r.log.era[e])).join('\t'));
for (const n in R) { const { S, log } = R[n]; console.log(`${n}: ${eraName(S.era)}, 초당 ${M.fmt(M.rate(S, true))}, 이정우 레벨 ${Math.max(...S.workers.map(w => w.lv))}, 감독관 ${S.overseer}, 거대 ${log.big}, 채찍 ${WHIPS.filter(w => log.whip[w.id] !== undefined).map(w => `${w.name.split(' ')[0]}(${hm(log.whip[w.id])},+${log.up[w.id] || 0})`).join(' ')}`); }

for (const n in R) console.log(`${n}: 확장(시대 시작부터) ${(R[n].log.ext.lot || []).map(([e, t]) => `${e}:${hm(t)}`).join(' ')} · 외곽 ${(R[n].log.ext.outer || []).length} · 건물 수 ${Object.values(R[n].log.lots).slice(0, 9).join(' ')}`);
for (const n in R) { const l = R[n].log; console.log(`${n}: 뽑기 ${l.throws}명, 도시락 던지기 ${l.used.throw.toFixed(0)} 새참 ${l.used.meal.toFixed(0)} 먹이기 ${l.used.feed.toFixed(0)}, 도시락이 가득 찬 시간 ${(l.full / HOURS / 36).toFixed(0)}%, 첫 시대에 못 던진 시간 ${hm(l.dry)}, 힘 100% ${hm(l.might)}, 시대별 구역 ${Object.values(l.zone).slice(0, 9).join(' ')}`); }
console.log('적극 건물 레벨'); for (const e in R.적극.log.lv) if (e < 13) console.log('  ' + eraName(e).padEnd(10), R.적극.log.lv[e]);

console.log('■ 기준 검사');
const t = (n, e) => R[n].log.era[e];
check(t('방치', 3) !== undefined, '방치해도 중세까지 간다');
check(t('적극', 1) >= 90 && t('적극', 1) <= 600, `적극: 첫 시대 전환 1.5~10분 (${hm(t('적극', 1))})`);
check(t('적극', 7) >= 2 * 3600 && t('적극', 7) <= 9 * 3600, `적극: 은하 1기까지 2~9시간 (${hm(t('적극', 7))})`);
const ratio = t('방치', 5) / t('적극', 5); check(ratio >= 2 && ratio <= 6.5, `현대까지 방치가 적극의 2~6.5배 (${ratio.toFixed(1)}배)`);
{ const l = R.적극.log; check(l.might > t('적극', 6) && l.might < t('적극', 8), `적극: 힘 100%를 은하 1기 무렵에 채운다 (${hm(l.might)})`);
  check(l.dry < t('적극', 1) * 0.5, `적극: 첫 시대에 도시락이 없는 시간이 절반 아래 (${hm(l.dry)})`); check(l.full < HOURS * 360, `적극: 도시락이 가득 찬 채로 있는 시간이 10% 아래 (${(l.full / HOURS / 36).toFixed(1)}%)`);
  const v = ['적극', '던지기만', '새참먼저', '먹이기먼저'].map(n => [n, t(n, 7)]), best = Math.min(...v.map(x => x[1]));
  check(v[0][1] <= best * 1.1, `도시락을 섞어 쓰는 것이 가장 빠르거나 비슷하다 (${v.map(([n, x]) => n + ' ' + hm(x)).join(', ')})`); check(v.every(x => x[1] < best * 1.6), '새참이나 먹이기에 먼저 쓰고 남은 것으로 던져도 1.6배 넘게 뒤처지지 않는다'); }
{ const a = t('자동새참', 5), b = t('방치', 5); check(a < b && a > t('적극', 5) * 2, `자동 새참을 켜면 방치가 빨라지되 적극의 2배보다는 느리다 (현대까지 ${hm(b)} → ${hm(a)})`); }
const gaps = []; for (let e = 8; t('적극', e + 1); e++) gaps.push(t('적극', e + 1) - t('적극', e));
check(gaps.length > 3 && Math.max(...gaps) < 6 * 3600 && Math.min(...gaps) > 600, `은하 단계 간격이 10분~6시간 (${hm(Math.min(...gaps))}~${hm(Math.max(...gaps))})`);
check(WHIPS.slice(1).every(w => R.적극.log.whip[w.id] !== undefined), '적극: 채찍 10종을 모두 산다');
check(WHIPS.slice(1, 9).filter(w => R.적극.log.up[w.id] >= 2).length >= 6, '채찍 대부분을 강화해서 쓴다');
{ const S = M.newState(); let ok = true;
  for (let i = 1; i < WHIPS.length; i++) { S.whips[WHIPS[i - 1].id] = 7; S.whips[WHIPS[i].id] = 0; const a = M.whipStats(S, WHIPS[i - 1].id).len, b = M.whipStats(S, WHIPS[i].id).len; if (Math.abs(b / a - 1) > 0.06) ok = false; }
  check(ok, '새 채찍 +0 길이 ≈ 앞 채찍 +7'); }
{ /* 자이언트·타이탄 하나를 넣었을 때 앞서가는 정도 */
  const lead = m => Math.log(m) / Math.log(B.worker.genGrowth); check(lead(10) < 1.6 && lead(30) < 2.2, `자이언트 ${lead(10).toFixed(1)}시대, 타이탄 ${lead(30).toFixed(1)}시대 앞섬`); }
{ const S = R.적극.S, share = {}; let sum = 0; M.eachSeat(S, (w, l) => { const v = M.seatRate(l, w); share[l.type] = (share[l.type] || 0) + v; sum += v; });
  const mx = Math.max(...Object.values(share)) / sum; check(Object.keys(share).length === 8 && mx < 0.5, `건물 8종을 모두 쓰고 최대 비중 ${(mx * 100).toFixed(0)}%`); }
{ const a = R.적극.log, n = (a.ext.lot || []).length; check(n >= 7 && a.ext.lot.every(([e], i) => e === i), `적극: 시대마다 다음 시대 전에 확장한다 (${n}번)`);
  check(a.lots[7] >= 13 && a.lots[8] === B.city.lots, `적극: 은하 1기에 들어설 때 건물 ${a.lots[7]}채, 2기에 ${a.lots[8]}채`); }
{ /* 같은 사람들로 직업을 고르게 지은 도시와 한두 직업에 몰아 지은 도시를 비교한다 */
  M.rng.f = seeded(11); const mk = types => { const S = M.newState(); S.era = 7; S.city.ext = 7; S.city.lots = types.map((t, i) => ({ ...M.newBuilding(t), lv: 20, seats: [null, null, null] })); return S; };
  const even = mk([...WORKPLACES, ...WORKPLACES].map(d => d.id)), lean = ['farm', 'fishing', 'workshop', 'mine', 'stage'].flatMap(t => [t, t, t]).concat('plaza'), one = mk(lean);
  for (let i = 0; i < 60; i++) { const w = { ...M.rollWild(even, 2), color: 'none', size: 0, lv: 0, lock: false }; for (const S of [even, one]) S.workers.push({ ...w, id: S.nextId++ }); }
  M.autoAssign(even); M.autoAssign(one); const r = M.rate(even, true) / M.rate(one, true); check(r > 1.05, `고르게 지은 도시가 몰아 지은 도시의 ${r.toFixed(2)}배`); }
{ const S = M.newState(); M.rng.f = seeded(3); const n = 200000, c = [0, 0, 0, 0, 0]; for (let i = 0; i < n; i++) c[M.rollWild(S, 0).size]++;
  check(Math.abs(c[1] / n - 0.1) < 0.005 && Math.abs(c[2] / n - 0.04) < 0.003 && Math.abs(c[3] / n - 0.009) < 0.001 && Math.abs(c[4] / n - 0.001) < 0.0004, `크기 확률 ${c.map(x => (x / n * 100).toFixed(2)).join('/')}%`); }
{ const S = R.적극.S; S.era = 400; S.whips.blackhole = 5000; for (const l of S.city.lots) if (l) l.lv = 5000; S.workers.forEach(w => { w.gen = 400; w.lv = 5000; });
  for (let i = 0; i < 5000; i++) M.tick(S, 10); M.catchWild(S, M.rollWild(S, 4)); M.offline(S, 1e9);
  check([S.power, M.rate(S), M.eraCost(S), M.whipUpCost(S, 'blackhole'), M.hitValue(S), M.wpLvCost(S, 0)].every(Number.isFinite), '극단적으로 진행해도 숫자가 깨지지 않는다'); }
console.log(fails.length ? `\n실패 ${fails.length}개` : '\n모두 통과'); process.exit(fails.length ? 1 : 0);
