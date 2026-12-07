'use strict';
/* 운영체제 타이쿤 — 시뮬레이션 코어 (DOM 비의존: 헤드리스 테스트 가능) */
var OS = {};
OS.WIN = 120;          // 효율 측정 창 (틱) = 60초
OS.rnd = Math.random;
var BAL = OSD.BAL;       // 밸런스 숫자(balance.js)  // 테스트에서 교체 가능

OS.clamp = function (x, a, b) { return x < a ? a : x > b ? b : x; };

/* 스케줄러 고급 설정 (기본값 = 고급 설정 없이 쓰던 동작) */
OS.schedDefaults = function () {
  var D = BAL.sched;
  return { rr: { q: D.rr.q }, prio: { preempt: D.prio.preempt, aging: D.prio.aging }, sjf: { preempt: D.sjf.preempt },
    mlfq: { layers: D.mlfq.layers, q: D.mlfq.q.slice(), boost: D.mlfq.boost, agePromote: D.mlfq.agePromote, demote: D.mlfq.demote } };
};
/* 임의의 객체를 허용 범위로 보정해 새 설정 반환 */
OS.cleanSchedCfg = function (raw) {
  var D = BAL.sched, c = OS.schedDefaults(), r = raw && typeof raw === 'object' ? raw : {};
  var n = function (v, rg, d) { v = Math.round(+v); return isFinite(v) ? OS.clamp(v, rg[0], rg[1]) : d; };
  var o = function (k) { return r[k] && typeof r[k] === 'object' ? r[k] : {}; };
  c.rr.q = n(o('rr').q, D.rr.qR, c.rr.q);
  c.prio.preempt = o('prio').preempt === undefined ? c.prio.preempt : !!o('prio').preempt;
  c.prio.aging = n(o('prio').aging, D.prio.agingR, c.prio.aging);
  c.sjf.preempt = o('sjf').preempt === undefined ? c.sjf.preempt : !!o('sjf').preempt;
  var m = o('mlfq');
  c.mlfq.layers = n(m.layers, D.mlfq.layersR, c.mlfq.layers);
  if (Array.isArray(m.q)) c.mlfq.q = c.mlfq.q.map(function (d, i) { return n(m.q[i], D.mlfq.qR, d); });
  c.mlfq.boost = m.boost === 0 ? 0 : n(m.boost, D.mlfq.boostR, c.mlfq.boost);
  c.mlfq.agePromote = m.agePromote === 0 ? 0 : n(m.agePromote, D.mlfq.agePromoteR, c.mlfq.agePromote);
  c.mlfq.demote = m.demote === 'allot' ? 'allot' : 'slice';
  return c;
};
OS.setSchedCfg = function (S, patch) {
  if (!S.up.sched_adv) return false;
  var cur = S.schedCfg, next = {};
  Object.keys(cur).forEach(function (k) { next[k] = Object.assign({}, cur[k]); });
  Object.keys(patch).forEach(function (k) { next[k] = Object.assign(next[k] || {}, patch[k]); });
  S.schedCfg = OS.cleanSchedCfg(next);
  S.procs.forEach(function (p) { p.lvl = Math.min(p.lvl, S.schedCfg.mlfq.layers - 1); p.slice = 0; p.used = 0; p.running = false; });
  return true;
};

OS.newState = function () {
  return {
    t: 0, credits: 60, rep: 0, gen: 0, lp: 0, legacy: {}, tokens: 0, osName: 'TyOS', geo: {}, hints: {}, zoom: 'auto',
    best: 0, power: 0, powerInst: 0, ver: 0,
    up: {}, sched: 'fcfs', schedCfg: OS.schedDefaults(),
    procs: [], seq: 0, nextId: 1,
    hist: [], stabHit: 0, inc: 0, cps: 0,
    event: null, lastEvent: null, evCd: 150,
    battle: null, btCd: 200, defeated: {}, dex: {},
    mal: { cpuTax: 0, ramLoss: 0, scan: 0, diskLoss: 0, diskLock: 0 }, fsFrag: 0, fsCd: 0,
    read: {}, speed: 1,
    stats: { done: 0, missed: 0, kills: 0, dropped: 0, quiz: 0, quizOk: 0, wins: 0, losses: 0 },
    log: [], toasts: [], metrics: null, delta: 0, goals: {}, combo: 0, recentQ: [], ach: {}, bestAll: 0, verMax: 0, threat: 0, threatBest: 0
  };
};

OS.lv = function (S, id) { return S.up[id] || 0; };
OS.maxSpeed = function (S) { return OSD.BAL.legacyFx.speeds[Math.min(OS.lg(S, 'lg_speed'), OSD.BAL.legacyFx.speeds.length - 1)]; };
OS.lg = function (S, id) { return (S.legacy && S.legacy[id]) || 0; };

/* OS 이름: 제어문자 제거·공백 정리·최대 12자, 비면 기본값 */
OS.NAME_MAX = 12;
OS.cleanName = function (s) {
  s = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim();
  s = Array.from(s).slice(0, OS.NAME_MAX).join('').trim();
  return s || 'TyOS';
};
/* OS 버전 정보: 정의된 7단계 이후는 끝없이 절차 생성 */
OS.verInfo = function (i) {
  if (i < OSD.VERS.length) return OSD.VERS[i];
  var k = i - (OSD.VERS.length - 1), boss = null;
  if (i >= BAL.ver.bossFirst && (i - BAL.ver.bossFirst) % BAL.ver.bossEvery === 0) boss = OS.ensureBoss(i);
  return { name: 'TyOS ' + i + '.0', pow: Math.round(BAL.ver.procBase * Math.pow(BAL.ver.growth, k)), boss: boss };
};
OS.ensureBoss = function (i) {
  var key = 'boss' + i, n = (i - BAL.ver.bossFirst) / BAL.ver.bossEvery, G = BAL.genBoss;
  if (!OSD.ENEMIES[key]) {
    var P = OSD.GEN_PREFIX[n % OSD.GEN_PREFIX.length];
    OSD.ENEMIES[key] = { name: P + ' 변종 (보스)', icon: '👾', rec: Math.round(G.rec * Math.pow(G.recGrowth, n + 1)), hp: Math.round(G.hp * Math.pow(G.hpGrowth, n + 1)),
      atk: G.atk + G.atkStep * n, sp: n % 2 ? 'minions' : 'zeroday', ver: i - 1, cr: Math.round(G.cr * Math.pow(G.crGrowth, n + 1)), tok: G.tok + G.tokStep * (n + 1), boss: true, concept: 'overflow',
      desc: '재설치 이후에도 끝없이 진화하는 변종. 더 강하고 더 빠릅니다.' };
  }
  return key;
};
OS.verName = function (S, i) { return OS.verInfo(i).name.replace(/^TyOS/, S.osName || 'TyOS'); };
/* 절차 생성 프로세스(버전 7 이후 단계마다 1종) */
OS.genProc = function (i) {
  OS._gp = OS._gp || {};
  if (OS._gp[i]) return OS._gp[i];
  var t = i - 6, P = OSD.GEN_PREFIX[(t - 1) % OSD.GEN_PREFIX.length], X = OSD.GEN_SUFFIX[(t - 1) % OSD.GEN_SUFFIX.length], cpu = Math.round(BAL.genProc.cpu * Math.pow(BAL.genProc.growth, t)), G = BAL.genProc;
  return (OS._gp[i] = { name: P + ' ' + X, icon: '🔮', cpu: cpu, mem: Math.min(G.memMax, G.mem + G.memStep * t), reward: Math.round(cpu * G.rewardPerCpu), slack: G.slack, prio: 0, ver: i, w: 2, heavy: true });
};
OS.procDefs = function (S) {
  var o = {}, k, i;
  for (k in OSD.PROCS) o[k] = OSD.PROCS[k];
  for (i = OSD.VERS.length; i <= S.ver; i++) o['gen' + i] = OS.genProc(i);
  return o;
};

OS.say = function (S, msg, kind) {
  S.log.push({ t: S.t, msg: msg, kind: kind || 'info' });
  if (S.log.length > 60) S.log.shift();
  S.toasts.push({ msg: msg, kind: kind || 'info' });
  if (S.toasts.length > 6) S.toasts.shift();
};

/* ── 파생 스탯 ── */
OS.R = function (S) {
  var l = function (id) { return S.up[id] || 0; }, H = BAL.hw;
  var ramBase = H.baseRam + H.ramPerLv * l('ram') + BAL.legacyFx.ram * OS.lg(S, 'lg_ram');
  var cache = l('cache'), cores = 1 + l('cores') + l('numa') + OS.lg(S, 'lg_core'), threads = Math.min(l('smt'), cores);
  return {
    cores: cores, threads: threads, slots: cores + threads, smtMul: H.smtMul, ramBase: ramBase,
    ram: Math.max(2, ramBase - (S.mal.ramLoss || 0)),
    speed: (1 + H.speedClock * l('clock') + H.speedCooling * l('cooling') + H.speedOc2 * l('oc2')) * (1 + H.speedCache * cache),
    csPen: Math.max(H.csPenMin, H.csPenBase - H.csPenPerCache * cache),
    swapPen: Math.min(H.swapMax, (l('lru') ? H.swapLru : H.swapBase) + H.swapNvme * l('nvme')),
    gpu: Math.pow(H.gpuMul, l('gpu')), qcap: H.qcapBase + H.qcapPerLv * l('ptable'),
    daemon: l('daemon'), net: (1 + H.netPerLv * l('net') + H.devPerLv * l('dev')) * (1 + BAL.legacyFx.arrive * OS.lg(S, 'lg_arrive')),
    rewardMul: OS.rewardMul(S), doneMul: 1 + BAL.reward.batchPerLv * l('batch'),
    vmem: !!l('vmem'), paging: !!l('paging'),
    fs: !!l('fs_fat'), inode: !!l('fs_inode'), journal: !!l('journal'), snap: !!l('snapshot'), defrag: l('defrag'),
    disk: l('fs_fat') ? Math.max(2, Math.floor((BAL.fs.baseDisk + BAL.fs.diskPerLv * l('disk')) * (1 - (S.mal.diskLock || 0))) - (S.mal.diskLoss || 0)) : 1e9,
    diskCap: BAL.fs.baseDisk + BAL.fs.diskPerLv * l('disk'),
    fsPen: l('fs_inode') ? BAL.fs.penInode : BAL.fs.penFat
  };
};

/* 보상 배율: 모든 보너스를 합산한 뒤 체감 함수로 상한(1 + cap)을 둔다 */
OS.rewardMul = function (S) {
  var u = S.up || {}, W = BAL.reward;
  var x = W.kopt * (u.kopt || 0) + W.coin * (u.coin || 0) + W.ach * (OS.Goals ? OS.Goals.achCount(S) : 0) + Math.min(W.repCap, S.rep / W.repDiv) + W.legacy * OS.lg(S, 'lg_income');
  return 1 + W.cap * (1 - Math.exp(-x / W.soft));
};
OS.theory = function (S, up, sched) {
  up = up || S.up; sched = sched || S.sched;
  var l = function (id) { return up[id] || 0; }, T = BAL.theory, H = BAL.hw, id;
  var cores = 1 + l('cores') + l('numa') + OS.lg(S, 'lg_core');
  var ram = H.baseRam + H.ramPerLv * l('ram') + BAL.legacyFx.ram * OS.lg(S, 'lg_ram');
  var t = T.base + ram * T.perRamSlot + T.sched[sched];
  for (id in T.per) t += (id === 'cores' ? cores : l(id)) * T.per[id];
  return t * (1 + T.mul.tuning * l('tuning')) * (1 + T.mul.kopt * l('kopt') + T.mul.sec_inf * l('sec_inf')) * (1 + T.mul.legacy * OS.lg(S, 'lg_power')) * (1 + T.mul.ach * (OS.Goals ? OS.Goals.achCount(S) : 0));
};

OS.secScore = function (S) {
  var l = function (id) { return S.up[id] || 0; };
  return (l('av') / 5 + l('wall') / 5 + (l('sand') ? 1 : 0) + (l('backup') ? 1 : 0) + (l('detect') ? 1 : 0) + (l('heap') ? 1 : 0)) / 6;
};

/* ── 메모리 ── */
OS.occ = function (S, R) {
  var o = new Array(R.ramBase).fill(0);
  S.procs.forEach(function (p) { if (p.slots) p.slots.forEach(function (i) { if (i < o.length) o[i] = p.id; }); });
  return o;
};
OS.memStat = function (S, R) {
  var o = OS.occ(S, R), free = 0, run = 0, best = 0, i;
  for (i = 0; i < R.ram; i++) {
    if (o[i] === 0) { free++; run++; if (run > best) best = run; } else run = 0;
  }
  var frag = (R.paging || free === 0) ? 0 : 1 - best / free;
  var swapped = S.procs.filter(function (p) { return p.swapped; }).length;
  var blocked = S.procs.filter(function (p) { return p.blocked; }).length;
  return { occ: o, free: free, largest: best, frag: frag, swapped: swapped, blocked: blocked };
};
OS.alloc = function (S, p, R) {
  var o = OS.occ(S, R), free = [], i;
  for (i = 0; i < R.ram; i++) if (o[i] === 0) free.push(i);
  if (free.length < p.mem) return null;
  if (R.paging) return free.slice(0, p.mem);
  var run = [];
  for (i = 0; i < R.ram; i++) {
    if (o[i] === 0) { run.push(i); if (run.length === p.mem) return run; } else run = [];
  }
  return null;
};

/* ── 프로세스 ── */
OS.spawn = function (S, R) {
  var defs = OS.procDefs(S);
  var types = Object.keys(defs).filter(function (k) { var d = defs[k]; return d.ver <= S.ver && d.mem <= R.ramBase; });
  if (!types.length) types = ['notepad'];
  /* 버전이 오를수록 낮은 단계 프로세스는 드물어지고 고보상 작업의 비중이 커진다 */
  var wt = function (k) { var d = defs[k]; return d.w * Math.pow(BAL.arrival.oldWeight, Math.max(0, S.ver - d.ver)); };
  var tw = 0;
  types.forEach(function (k) { tw += wt(k); });
  var r = OS.rnd() * tw, key = types[0];
  for (var i = 0; i < types.length; i++) { r -= wt(types[i]); if (r <= 0) { key = types[i]; break; } }
  var d = defs[key];
  var cpu = Math.max(2, Math.round(d.cpu * (BAL.proc.cpuVarLo + OS.rnd() * BAL.proc.cpuVarSpan)));
  var id = S.nextId++;
  return {
    id: id, type: key, name: d.name, icon: d.icon, cpu: cpu, rem: cpu, mem: d.mem,
    heavy: !!d.heavy,
    reward: Math.round(d.reward * (cpu / d.cpu) * R.rewardMul * R.doneMul * (R.fs && d.disk ? BAL.fs.rewardMul : 1) * (d.heavy && OS.Goals ? OS.Goals.mk(S, 'heavy') : 1)), arrive: S.t, dl: S.t + Math.ceil(cpu * d.slack + BAL.proc.dlPad),
    disk: d.disk || 0, dsk: false, dblk: false,
    prio: d.prio, lvl: 0, slice: 0, used: 0, lw: 0, ran: 0, core: null, seq: ++S.seq, slots: null, swapped: false, blocked: false,
    running: false, cs: true, late: false, wait: 0
  };
};

OS.freeProc = function (S, p) {
  if (p.dsk) S.fsFrag = Math.min(1, (S.fsFrag || 0) + p.disk * (S.up.fs_inode ? BAL.fs.fragInode : BAL.fs.fragFat));
  S.procs = S.procs.filter(function (x) { return x !== p; }); };

/* 대기열이 길어지면 사용자가 요청을 줄인다 (과부하 악순환 방지) */
OS.backoff = function (S, R) { return OS.clamp(BAL.arrival.backoffTop - S.procs.length / R.qcap, BAL.arrival.backoffMin, 1); };
OS.arrivalRate = function (S, R) {
  var A = BAL.arrival;
  return (A.base + A.perVer * S.ver + Math.min(A.repCap, S.rep / A.repDiv)) * (1 + A.perCore * (R.cores - 1) + A.perThread * R.threads) * R.net * OS.backoff(S, R) * (OS.Goals ? OS.Goals.mk(S, 'arrive') : 1);
};

OS.pick = function (S, R, cand) {
  var n = R.slots, s = S.sched, run, rest, key;
  var byKey = function (k) { return function (a, b) { return k(a) - k(b) || a.seq - b.seq; }; };
  var fill = function (k) {
    run = cand.filter(function (p) { return p.running; }).sort(byKey(k)).slice(0, n);
    rest = cand.filter(function (p) { return run.indexOf(p) < 0; }).sort(byKey(k));
    while (run.length < n && rest.length) run.push(rest.shift());
    return run;
  };
  var cfg = S.schedCfg || OS.schedDefaults();
  if (s === 'fcfs') return fill(function (p) { return p.arrive; });
  if (s === 'sjf') {
    if (cfg.sjf.preempt) return cand.slice().sort(byKey(function (p) { return p.rem; })).slice(0, n);
    return fill(function (p) { return p.rem; });
  }
  if (s === 'rr') {
    cand.forEach(function (p) { if (p.running && p.slice >= cfg.rr.q) { p.running = false; p.slice = 0; p.seq = ++S.seq; } });
    return fill(function (p) { return p.seq; });
  }
  if (s === 'prio') {
    key = function (p) { return -(p.prio + Math.floor(p.wait / cfg.prio.aging)); };
    if (!cfg.prio.preempt) return fill(key);
    return cand.slice().sort(function (a, b) { return key(a) - key(b) || a.dl - b.dl; }).slice(0, n);
  }
  /* mlfq */
  var M = cfg.mlfq, L = M.layers, Q = M.q;
  cand.forEach(function (p) {
    if (p.lvl > L - 1) p.lvl = L - 1;
    if (p.running && p.slice >= Q[p.lvl]) {
      p.used += p.slice; p.slice = 0; p.seq = ++S.seq; p.running = false;
      if (M.demote === 'slice' || p.used >= Q[p.lvl] * BAL.sched.mlfq.allotMul) { p.lvl = Math.min(L - 1, p.lvl + 1); p.used = 0; }
    }
    if (M.agePromote && !p.running && p.lvl > 0 && p.lw >= M.agePromote) { p.lvl--; p.lw = 0; p.used = 0; }
  });
  if (M.boost && S.t % M.boost === 0) cand.forEach(function (p) { p.lvl = 0; p.used = 0; });
  return cand.slice().sort(function (a, b) { return a.lvl - b.lvl || a.seq - b.seq; }).slice(0, n);
};

OS.finish = function (S, p) {
  var r = Math.round(p.reward * (p.late ? BAL.proc.lateReward : 1));
  S.credits += r; S.inc += r;
  S.stats.done++;
  if (!p.late) S.rep += BAL.rep.ontime;
  OS.freeProc(S, p);
  if (OS.Goals) OS.Goals.onFinish(S, p);
  return !p.late;
};

/* ── 측정 지표 → 전투력 ── */
OS.metrics = function (S) {
  var R = OS.R(S), h = S.hist, n = h.length;
  var work = 0, cap = 0, busy = 0, ok = 0, miss = 0, qw = 0, x, i;
  for (i = 0; i < n; i++) { x = h[i]; work += x.work; cap += x.cap; busy += x.busy; ok += x.ok; miss += x.miss; qw += x.qw; }
  var ms = OS.memStat(S, R);
  var thr = cap > 0 ? OS.clamp(work / cap, 0, 1) : 1;
  var util = n ? OS.clamp(busy / n / R.cores * 1.15, 0, 1) : 0.5;
  var dl = ok + miss > 0 ? ok / (ok + miss) : 1;
  var wScore = 1 / (1 + (n ? qw / n : 0) / 12);
  var resp = 0.5 * dl + 0.5 * wScore;
  var live = S.procs.length || 1;
  var mem = OS.clamp(1 - 0.6 * ms.frag - 0.3 * (ms.swapped / live) - 0.3 * (ms.blocked / live), 0, 1);
  var stab = OS.clamp(1 - Math.min(0.7, S.stabHit * 0.12) - (S.battle ? 0.12 : 0), 0, 1);
  var sec = 0.1 + 0.9 * OS.secScore(S);
  var W = BAL.effW, eff = W.thr * thr + W.resp * resp + W.mem * mem + W.stab * stab + W.sec * sec + W.util * util;
  return { thr: thr, resp: resp, mem: mem, stab: stab, sec: sec, util: util, dl: dl, eff: eff, frag: ms.frag, swapped: ms.swapped, blocked: ms.blocked };
};

OS.gradeOf = function (p) {
  for (var i = 0; i < OSD.GRADES.length; i++) if (p >= OSD.GRADES[i].min) return OSD.GRADES[i];
  return OSD.GRADES[OSD.GRADES.length - 1];
};

/* 업그레이드 구매 시 전투력 변화 미리보기 */
OS.previewGain = function (S, id) {
  var m = S.metrics || OS.metrics(S);
  var mult = BAL.powerBase + m.eff;
  var cur = OS.theory(S) * mult;
  var up = Object.assign({}, S.up), sched = S.sched, u = OSD.UPS.filter(function (x) { return x.id === id; })[0];
  if (!u) return 0;
  up[id] = (up[id] || 0) + 1;
  if (u.sched) sched = u.sched;
  if (u.sched && S.up[id]) return 0;
  return Math.round(OS.theory(S, up, sched) * mult - cur);
};
OS.schedGain = function (S, sid) {
  var m = S.metrics || OS.metrics(S);
  return Math.round((OS.theory(S, S.up, sid) - OS.theory(S)) * (BAL.powerBase + m.eff));
};

/* ── 구매 ── */
OS.upDef = function (id) { return OSD.UPS.filter(function (u) { return u.id === id; })[0]; };
/* 무한 라인 가격은 OS 버전(=기대 수입)에 비례해 올라, 구매 대기 시간이 일정하게 유지된다 */
OS.econ = function (S) { return Math.pow(BAL.econ.infBase, Math.max(0, S.ver - BAL.econ.infFromVer)); };
OS.cost = function (S, id) { var u = OS.upDef(id), c = u.cost(OS.lv(S, id)); return u.tok ? c : Math.round(c * BAL.econ.costMult * (u.inf ? OS.econ(S) : 1) * (OS.Goals ? OS.Goals.mk(S, 'cost') : 1)); };
/* 잠금 사유(없으면 null): 선행 업그레이드 또는 OS 버전 */
OS.lockWhy = function (S, u) {
  if (u.req && !OS.lv(S, u.req)) return '「' + OS.upDef(u.req).name + '」 필요';
  if (u.req2 && !OS.lv(S, u.req2)) return '「' + OS.upDef(u.req2).name + '」 필요';
  if (u.minVer && S.ver < u.minVer) return OS.verName(S, u.minVer) + ' 해금 필요';
  return null;
};
OS.canBuy = function (S, id) {
  var u = OS.upDef(id), l = OS.lv(S, id), lw = OS.lockWhy(S, u);
  if (l >= u.max) return { ok: false, why: '최대' };
  if (lw) return { ok: false, why: lw };
  var c = OS.cost(S, id);
  if (u.tok ? S.tokens < c : S.credits < c) return { ok: false, why: u.tok ? '보안 코어 부족' : '크레딧 부족' };
  return { ok: true };
};
OS.buy = function (S, id) {
  var c = OS.canBuy(S, id);
  if (!c.ok) return false;
  var u = OS.upDef(id), price = OS.cost(S, id);
  if (u.tok) S.tokens -= price; else S.credits -= price;
  S.up[id] = OS.lv(S, id) + 1;
  if (u.sched) { S.sched = u.sched; OS.say(S, '스케줄러가 ' + OSD.SCHEDS[u.sched].name + '로 교체되었습니다', 'good'); }
  OS.say(S, u.name + ' 구매!', 'good');
  S.metrics = OS.metrics(S);
  return true;
};
/* ── 커널 재설치 (프레스티지) ── */
OS.reinstallReq = function (S) { return Math.round(BAL.reinstall.req * Math.pow(BAL.reinstall.reqGrowth, S.gen || 0)); };
OS.reinstallGain = function (S) { return Math.floor(BAL.reinstall.gainMul * Math.pow(Math.max(0, S.best) / BAL.reinstall.gainDiv, BAL.reinstall.gainExp)); };
OS.canReinstall = function (S) { return S.best >= OS.reinstallReq(S) && !S.battle; };
OS.reinstall = function (S) {
  if (!OS.canReinstall(S)) return false;
  var gain = OS.reinstallGain(S), keep = ['ach', 'bestAll', 'verMax', 'threat', 'threatBest', 'osName', 'geo', 'hints', 'zoom', 'tokens', 'dex', 'read', 'defeated', 'stats', 'legacy', 'speed', 'log', 'toasts', 't', 'gen', 'lp'];
  var N = OS.newState(), tuning = S.up.tuning || 0;
  Object.keys(N).forEach(function (k) { if (keep.indexOf(k) < 0) S[k] = N[k]; });
  S.gen = (S.gen || 0) + 1; S.lp = (S.lp || 0) + gain;
  S.up = tuning ? { tuning: tuning } : {};
  S.credits = BAL.reinstall.startCredits + BAL.reinstall.lgCash * OS.lg(S, 'lg_cash');
  S.ver = Math.min(OS.lg(S, 'lg_head'), OSD.VERS.length - 1);
  S.metrics = OS.metrics(S);
  S.power = S.powerInst = OS.theory(S) * (BAL.powerBase + S.metrics.eff);
  OS.say(S, '🔁 커널 재설치 완료! 세대 ' + S.gen + ' · 레거시 포인트 +' + gain, 'good');
  return true;
};
OS.lgCost = function (S, id) { var d = OSD.LEGACY.filter(function (x) { return x.id === id; })[0]; return d.cost(OS.lg(S, id)); };
OS.lgBuy = function (S, id) {
  var d = OSD.LEGACY.filter(function (x) { return x.id === id; })[0], l = OS.lg(S, id), c = d.cost(l);
  if (l >= d.max || S.lp < c) return false;
  S.lp -= c; S.legacy[id] = l + 1;
  S.metrics = OS.metrics(S);
  return true;
};
OS.setSched = function (S, sid) {
  if (sid !== 'fcfs' && !S.up['sched_' + sid]) return false;
  if (S.sched === sid) return true;
  S.sched = sid;
  S.procs.forEach(function (p) { p.running = false; p.slice = 0; p.lvl = 0; p.used = 0; });
  return true;
};
OS.boost = function (S, id) {
  var p = S.procs.filter(function (x) { return x.id === id; })[0];
  if (p) p.prio = (p.prio + 1) % 4;
};
OS.kill = function (S, id) {
  var p = S.procs.filter(function (x) { return x.id === id; })[0];
  if (p) { OS.freeProc(S, p); S.stats.kills++; }
};

/* 수동 조각 모음 */
OS.defragNow = function (S) {
  if (!S.up.fs_fat || S.fsCd > 0 || !(S.fsFrag > 0.001)) return false;
  S.fsFrag = Math.max(0, S.fsFrag - BAL.fs.manualDefrag); S.fsCd = BAL.fs.manualCd;
  return true;
};

/* ── 퀴즈 이벤트 ── */
OS.spawnEvent = function (S) {
  /* 최근 8문항은 피해서 출제 */
  S.recentQ = S.recentQ || [];
  var pool = OSD.SCEN.filter(function (q) { return S.recentQ.indexOf(q.id) < 0 && (!q.needUp || S.up[q.needUp]); });
  if (!pool.length) pool = OSD.SCEN.filter(function (q) { return !q.needUp || S.up[q.needUp]; });
  var sc = pool[Math.floor(OS.rnd() * pool.length)];
  S.recentQ.push(sc.id); if (S.recentQ.length > BAL.quiz.recent) S.recentQ.shift();
  var upId = OSD.EV_UP[sc.kind];
  var Q = BAL.quiz, reward = Math.round((Q.rewardBase + Q.rewardPerVer * (S.ver + 1)) * (1 + Q.infPerLv * OS.lv(S, 'quiz_inf')) * (OS.Goals ? OS.Goals.mk(S, 'quiz') : 1));
  if (upId && S.up[upId]) {
    S.credits += Math.round(reward * Q.autoHalf);
    OS.say(S, '「' + sc.title + '」 — 자동으로 해결됨 (+' + Math.round(reward * Q.autoHalf) + ')', 'info');
    return;
  }
  var ac = Q.autoPerLv * OS.lg(S, 'lg_autoq');
  if (ac > 0 && OS.rnd() < ac) {
    var half = Math.round(reward * Q.autoHalf);
    S.credits += half;
    OS.say(S, '🤖 「' + sc.title + '」 — 자동 대응 완료 (+' + half + ')', 'info');
    return;
  }
  // 옵션 순서 섞기
  var order = sc.opts.map(function (_, i) { return i; });
  for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(OS.rnd() * (i + 1)); var t = order[i]; order[i] = order[j]; order[j] = t; }
  S.event = { id: sc.id, kind: sc.kind, order: order, t0: S.t, ttl: Q.ttl, left: Q.ttl, reward: reward };
};
/* 사고 연속 정답 콤보: 보상 +10%씩, 최대 ×3 */
OS.comboMul = function (S) { return Math.min(BAL.quiz.comboCap, 1 + BAL.quiz.comboStep * Math.max(0, (S.combo || 0) - 1)); };
OS.scenOf = function (id) { return OSD.SCEN.filter(function (s) { return s.id === id; })[0]; };
OS.answer = function (S, optIdx) {
  var ev = S.event;
  if (!ev) return;
  var sc = OS.scenOf(ev.id), o = sc.opts[ev.order[optIdx]];
  var ok = !!o[1], why = o[2];
  S.stats.quiz++;
  if (ok) {
    S.combo = (S.combo || 0) + 1; S.stats.bestCombo = Math.max(S.stats.bestCombo || 0, S.combo);
    var cm = OS.comboMul(S), rw = Math.round(ev.reward * cm);
    S.stats.quizOk++; S.credits += rw; S.stabHit = Math.max(0, S.stabHit - 1);
    OS.say(S, '사고 해결! +' + rw + ' 크레딧' + (S.combo > 1 ? ' (🔥 콤보 ×' + cm.toFixed(1) + ')' : ''), 'good');
  } else {
    var Q = BAL.quiz, loss = Math.round(Math.min(S.credits * Q.lossRate, Q.lossBase + Q.lossPerVer * S.ver));
    S.combo = 0; S.credits -= loss; S.stabHit += Q.stabWrong;
    OS.say(S, '잘못된 대처… -' + loss + ' 크레딧', 'bad');
  }
  if (OS.Goals) OS.Goals.onQuiz(S, ok);
  S.lastEvent = { ok: ok, why: why, title: sc.title, learn: sc.learn, picked: o[0] };
  S.event = null;
  S.evCd = BAL.quiz.cdMin + Math.floor(OS.rnd() * BAL.quiz.cdSpan);
};
OS.eventTimeout = function (S) {
  var ev = S.event, sc = OS.scenOf(ev.id);
  var Q = BAL.quiz, loss = Math.round(Math.min(S.credits * Q.timeoutRate, Q.timeoutBase + Q.timeoutPerVer * S.ver));
  S.combo = 0; S.credits -= loss; S.stabHit += 1;
  S.stats.quiz++;
  OS.say(S, '「' + sc.title + '」 방치! -' + loss, 'bad');
  var good = sc.opts.filter(function (o) { return o[1]; })[0];
  S.lastEvent = { ok: false, why: '정답: ' + good[0] + ' — ' + good[2], title: sc.title, learn: sc.learn, picked: '(시간 초과)' };
  S.event = null;
  S.evCd = BAL.quiz.cdMin + Math.floor(OS.rnd() * BAL.quiz.cdSpan);
};

/* ── 메인 틱 ── */
OS.tick = function (S) {
  S.t++;
  S.delta = 0;
  S.mal.scan = Math.max(0, S.mal.scan - 1);
  if (OS.Battle) OS.Battle.tick(S);
  var R = OS.R(S), i, p;
  var rec = { busy: 0, work: 0, cap: 0, ok: 0, miss: 0, qw: 0 };

  /* 도착 */
  var ar = OS.arrivalRate(S, R), arrivals = Math.floor(ar) + (OS.rnd() < ar - Math.floor(ar) ? 1 : 0);
  while (arrivals-- > 0) {
    if (S.procs.length >= R.qcap) { S.stats.dropped++; S.rep = Math.max(0, S.rep - BAL.rep.drop); }
    else S.procs.push(OS.spawn(S, R));
  }

  /* 메모리 적재 (도착 순) */
  S.procs.slice().sort(function (a, b) { return a.arrive - b.arrive; }).forEach(function (q) {
    if (q.slots) return;
    var slots = OS.alloc(S, q, R);
    if (slots) { q.slots = slots; q.swapped = false; q.blocked = false; }
    else if (R.vmem) { q.swapped = true; q.blocked = false; }
    else q.blocked = true;
  });

  /* 파일 시스템 유지보수: 자동 조각 모음·정전 (디스크 칸은 처음 실행될 때 잡는다 — 아래 스케줄링) */
  if (R.fs) {
    var F = BAL.fs;
    if (R.defrag) S.fsFrag = Math.max(0, (S.fsFrag || 0) - F.defragRate * R.defrag);
    if (S.fsCd > 0) S.fsCd--;
    if (S.ver >= F.outageVer && OS.rnd() < F.outageP) {   /* 정전 */
      var hit = S.procs.filter(function (q) { return q.running && q.dsk; });
      if (R.journal) OS.say(S, '⚡ 정전 발생 — 저널을 재생해 작업을 복구했습니다', 'info');
      else {
        hit.forEach(function (q) { q.rem = Math.min(q.cpu, q.rem + q.cpu * F.outageLose); });
        S.fsFrag = Math.min(1, (S.fsFrag || 0) + F.outageFrag);
        OS.say(S, '⚡ 정전! 저널링이 없어 ' + hit.length + '개 작업의 진행도를 잃었습니다', 'bad');
      }
    }
  }

  /* 마감 처리 */
  S.procs.slice().forEach(function (q) {
    if (!q.late && S.t > q.dl) {
      q.late = true; S.stats.missed++; rec.miss++; S.rep = Math.max(0, S.rep - BAL.rep.late);
    } else if (q.late && S.t > q.dl + (q.dl - q.arrive)) {
      S.rep = Math.max(0, S.rep - BAL.rep.expired); OS.freeProc(S, q);
    }
  });

  /* 스케줄링 */
  var cand = S.procs.filter(function (q) { return q.slots || q.swapped; });
  if (R.fs) {   /* 디스크 작업은 처음 실행될 때 디스크 칸을 잡는다. 남은 용량 안에서만 후보가 된다 */
    var du = 0;
    S.procs.forEach(function (q) { if (q.dsk) du += q.disk; });
    cand = cand.filter(function (q) {
      if (!q.disk || q.dsk) return true;
      q.dblk = du + q.disk > R.disk;
      if (!q.dblk) du += q.disk;
      return !q.dblk;
    });
  }
  var run = OS.pick(S, R, cand);
  if (R.fs) run.forEach(function (q) { if (q.disk) { q.dsk = true; q.dblk = false; } });
  cand.forEach(function (q) { if (run.indexOf(q) < 0) { q.running = false; q.core = null; } });
  /* 코어·스레드 칸 배정: 계속 실행 중인 프로세스는 같은 칸을 유지, 새로 시작하면 빈 칸에 (표시용, 계산에는 영향 없음) */
  var taken = [];
  run.forEach(function (q) { if (q.running && q.core != null && q.core < R.slots && !taken[q.core]) taken[q.core] = true; else q.core = null; });
  run.forEach(function (q) { if (q.core == null) { var ci = 0; while (taken[ci]) ci++; q.core = ci; taken[ci] = true; } });
  var cu = S.coreUse || (S.coreUse = []);
  for (var ck = 0; ck < R.slots; ck++) cu[ck] = (cu[ck] || 0) * 0.95 + (taken[ck] ? 0.05 : 0);
  cu.length = R.slots;
  var drag = Math.min(0.7, (S.mal.cpuTax || 0) + (S.mal.scan > 0 ? 0.25 : 0));
  /* SMT: 실행 중인 수가 물리 코어 수를 넘으면, 넘은 만큼의 코어에서 두 스레드가 함께 돌아 각각 느려진다 */
  var smtN = 2 * Math.max(0, run.length - R.cores);
  run.forEach(function (q, qi) {
    if (!q.running) { q.running = true; q.cs = true; q.slice = 0; }
    var f = qi < smtN ? R.smtMul : 1;
    var eff = f * R.speed * (1 - drag) * (q.swapped ? R.swapPen : 1) * (q.cs ? 1 - R.csPen : 1) * (q.heavy ? R.gpu : 1) * (R.fs && q.disk ? 1 - R.fsPen * (S.fsFrag || 0) : 1);
    q.cs = false; q.slice++; q.ran++;
    q.rem -= eff;
    rec.busy++; rec.cap += R.speed * f; rec.work += eff;
  });
  run.forEach(function (q) { if (q.rem <= 0) { if (OS.finish(S, q)) rec.ok++; } });

  /* 백그라운드 데몬: 놀고 있는 코어가 수익 창출 */
  if (R.daemon && run.length < R.cores) {
    var DM = BAL.daemon, idle = R.cores - run.length, dg = idle * R.speed * R.daemon * DM.perCore * (1 + DM.perVer * S.ver) * R.rewardMul;
    S.credits += dg; S.inc += dg; S.idleInc = (S.idleInc || 0) + dg;
  }

  /* 대기 시간 */
  var qs = 0, qn = 0;
  S.procs.forEach(function (q) { if (!q.running) { q.wait++; q.lw = (q.lw || 0) + 1; qs += q.wait; qn++; } else q.lw = 0; });
  rec.qw = qn ? qs / qn : 0;

  S.hist.push(rec);
  if (S.hist.length > OS.WIN) S.hist.shift();
  S.stabHit = Math.max(0, S.stabHit - 0.006);

  if (OS.Goals) OS.Goals.tick(S);

  /* 퀴즈 이벤트 */
  /* 문제 제한 시간은 게임 속도(×2, ×4)와 무관하게 실제 시간 기준: 틱마다 1/속도만큼만 줄인다 */
  if (S.event) { S.event.left = (S.event.left == null ? S.event.ttl : S.event.left) - 1 / (S.speed || 1); if (S.event.left < 0) OS.eventTimeout(S); }
  else if (--S.evCd <= 0) { OS.spawnEvent(S); if (!S.event) S.evCd = BAL.quiz.cdMin + Math.floor(OS.rnd() * BAL.quiz.cdSpan); }

  /* 전투 침입 스케줄 */
  if (OS.Battle) OS.Battle.maybeSpawn(S);

  /* 전투력 */
  S.metrics = OS.metrics(S);
  S.powerInst = OS.theory(S) * (BAL.powerBase + S.metrics.eff);
  var prev = S.power;
  S.power = S.power ? S.power + (S.powerInst - S.power) * 0.2 : S.powerInst;
  S.delta = S.power - prev;
  if (S.power > S.best) S.best = S.power;

  /* 버전 해금 */
  var nv = OS.verInfo(S.ver + 1);
  if (nv && S.best >= nv.pow && (!nv.boss || S.defeated[nv.boss])) {
    S.ver++;
    OS.say(S, '🎉 ' + OS.verName(S, S.ver) + ' 해금! 새 프로세스가 등장합니다', 'good');
  }

  /* 초당 수입 (EMA) */
  if (S.t % 2 === 0) { S.cps = S.cps * 0.97 + S.inc * 0.03; S.inc = 0; }
};
