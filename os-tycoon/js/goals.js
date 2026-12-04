'use strict';
/* 운영체제 타이쿤 — 계약(반복 목표)·시장 이벤트 (DOM 비의존) */
OS.Goals = (function () {
  var G = {};
  var GB = OSD.BAL.goals, MK = OSD.BAL.market;
  var CLEAN_Q = GB.cleanQ;           // '깔끔한 대기열' 기준 길이

  G.MARKET = {
    ai:      { name: 'AI 붐',          icon: '🤖', desc: '무거운 작업(렌더링·AI·VM 등) 보상 ×' + MK.ai, key: 'heavy', mul: MK.ai },
    traffic: { name: '접속 폭주',       icon: '🌐', desc: '프로세스 도착률 ×' + MK.traffic, key: 'arrive', mul: MK.traffic },
    attack:  { name: '사이버 공격 시즌', icon: '☠️', desc: '악성코드 침입 ' + MK.attackSpawnSpeed + '배 빠르게, 처치 보상 ×' + MK.attack, key: 'enemy', mul: MK.attack },
    sale:    { name: '하드웨어 세일',   icon: '🏷️', desc: '업그레이드 가격 -' + Math.round((1 - MK.sale) * 100) + '%', key: 'cost', mul: MK.sale },
    quiz:    { name: '학습 지원금',     icon: '🎓', desc: '사고 해결 보상 ×' + MK.quiz, key: 'quiz', mul: MK.quiz }
  };

  function init(S) {
    if (!S.goals || typeof S.goals !== 'object') S.goals = {};
    var g = S.goals;
    if (!Array.isArray(g.offers)) g.offers = [];
    if (g.cd == null) g.cd = GB.firstOffer;
    if (g.mcd == null) g.mcd = GB.marketFirst;
    if (!g.done) g.done = 0;
    return g;
  }
  G.init = init;

  /* 시장 이벤트 배율 */
  G.mk = function (S, key) {
    var m = S.goals && S.goals.market;
    if (!m) return 1;
    var d = G.MARKET[m.id];
    return d && d.key === key ? d.mul : 1;
  };

  var KINDS = {
    done:   function (S) { var K = GB.kinds.done, n = K.base + K.perVer * S.ver; return { goal: n, mult: K.mult, text: '마감 안에 프로세스 ' + n + '개 완료' }; },
    type:   function (S, R) {
      var defs = OS.procDefs(S), keys = Object.keys(defs).filter(function (k) { var d = defs[k]; return d.ver <= S.ver && d.mem <= R.ramBase && d.cpu >= 8; });
      var K = GB.kinds.type, k = keys[Math.floor(OS.rnd() * keys.length)] || 'browser', n = K.base + Math.floor(S.ver / K.verDiv);
      return { goal: n, mult: K.mult, arg: k, text: '「' + defs[k].name + '」 ' + n + '건 마감 안에 완료' };
    },
    streak: function (S) { var K = GB.kinds.streak, n = K.base + K.perVer * S.ver; return { goal: n, mult: K.mult, text: '지각 없이 연속 ' + n + '건 완료' }; },
    kills:  function (S) { var K = GB.kinds.kills, n = K.base + Math.floor(S.ver / K.verDiv); return { goal: n, mult: K.mult, text: '악성코드 ' + n + '마리 처치' }; },
    quiz:   function () { var K = GB.kinds.quiz; return { goal: K.base, mult: K.mult, text: '사고 이벤트 ' + K.base + '건 정답으로 해결' }; },
    clean:  function () { return { goal: GB.cleanTicks, mult: GB.kinds.clean.mult, text: '대기열을 ' + CLEAN_Q + '개 이하로 총 2분 유지', unit: 'tick' }; }
  };
  G.KIND_ICON = { done: '✅', type: '🎯', streak: '🔥', kills: '🦠', quiz: '🧠', clean: '🧹' };

  function reward(S, mult) {
    var ref = Math.max(GB.minCps, S.cps || 0);
    return { cr: Math.round(ref * GB.rewardCps * mult), tok: 1 + Math.floor(S.ver / GB.tokPerVer), lp: 0 };
  }
  function make(S, kind) {
    var R = OS.R(S), c = KINDS[kind](S, R), r = reward(S, c.mult);
    return { kind: kind, goal: c.goal, arg: c.arg || null, text: c.text, prog: 0, cr: r.cr, tok: r.tok, lp: r.lp };
  }
  function genOffers(S) {
    var g = S.goals, kinds = Object.keys(KINDS), out = [];
    if (!S.stats.kills && S.stats.wins === 0 && S.ver === 0) kinds = kinds.filter(function (k) { return k !== 'kills'; });
    while (out.length < 3 && kinds.length) {
      var i = Math.floor(OS.rnd() * kinds.length);
      out.push(make(S, kinds.splice(i, 1)[0]));
    }
    g.offers = out;
    OS.say(S, '📜 새 계약이 도착했습니다 (계약 창)', 'info');
  }

  G.accept = function (S, i) {
    var g = init(S), o = g.offers[i];
    if (!o || g.active) return false;
    g.active = o; g.exp = S.t + GB.offerExpire; g.offers = [];
    return true;
  };
  G.abandon = function (S) {
    var g = init(S);
    if (!g.active) return;
    g.active = null; g.cd = GB.cdAbandon;
  };
  function complete(S) {
    var g = S.goals, a = g.active;
    S.credits += a.cr; S.tokens += a.tok;
    g.done++; g.active = null; g.cd = GB.cdDone;
    OS.say(S, '📜 계약 완료! +' + a.cr + ' 💰 🧿' + a.tok, 'good');
  }
  function bump(S, kind, n, arg) {
    var g = S.goals, a = g && g.active;
    if (!a || a.kind !== kind) return;
    if (a.arg && arg !== a.arg) return;
    a.prog = Math.min(a.goal, a.prog + n);
    if (a.prog >= a.goal) complete(S);
  }
  G.onFinish = function (S, p) {
    var a = S.goals && S.goals.active;
    if (!a) return;
    if (p.late) { if (a.kind === 'streak') a.prog = 0; return; }
    bump(S, 'done', 1); bump(S, 'streak', 1); bump(S, 'type', 1, p.type);
  };
  G.onKill = function (S) { bump(S, 'kills', 1); };
  G.onQuiz = function (S, ok) { if (ok) bump(S, 'quiz', 1); };

  G.tick = function (S) {
    var g = init(S);
    /* 시장 이벤트 */
    if (g.market) {
      if (S.t >= g.market.until) {
        OS.say(S, G.MARKET[g.market.id].icon + ' ' + G.MARKET[g.market.id].name + ' 종료', 'info');
        g.market = null; g.mcd = GB.marketGapMin + Math.floor(OS.rnd() * GB.marketGapSpan);
      }
    } else if (--g.mcd <= 0) {
      var ids = Object.keys(G.MARKET), id = ids[Math.floor(OS.rnd() * ids.length)];
      g.market = { id: id, until: S.t + GB.marketDur };
      OS.say(S, G.MARKET[id].icon + ' ' + G.MARKET[id].name + '! ' + G.MARKET[id].desc + ' (5분)', 'good');
    }
    /* 계약 */
    if (g.active) {
      if (g.active.kind === 'clean' && S.procs.length <= CLEAN_Q) { g.active.prog++; if (g.active.prog >= g.active.goal) complete(S); }
      if (g.active && S.t >= g.exp) { OS.say(S, '📜 계약 기한 만료…', 'bad'); g.active = null; g.cd = GB.cdExpire; }
    } else if (!g.offers.length && --g.cd <= 0) genOffers(S);
  };

  /* ── 업적 (단계형, 영구 소폭 보너스) ── */
  var FAM = [
    { k: 'done',   icon: '📦', f: function (S) { return S.stats.done; },                 t: [100, 500, 2000, 10000, 50000, 200000], text: function (n) { return '프로세스 ' + n.toLocaleString('ko-KR') + '개 완료'; } },
    { k: 'quiz',   icon: '🧠', f: function (S) { return S.stats.quizOk; },               t: [5, 20, 60, 150, 400],                  text: function (n) { return '사고 ' + n + '건 정답 해결'; } },
    { k: 'wins',   icon: '🦠', f: function (S) { return S.stats.wins; },                 t: [3, 10, 30, 100, 300],                  text: function (n) { return '악성코드 ' + n + '마리 처치'; } },
    { k: 'gen',    icon: '🔁', f: function (S) { return S.gen || 0; },                   t: [1, 2, 3, 5, 8, 12],                    text: function (n) { return '커널 ' + n + '회 재설치'; } },
    { k: 'ver',    icon: '🏷️', f: function (S) { return S.verMax || 0; },                t: [2, 4, 6, 8, 10, 14],                   text: function (n) { return 'OS 버전 ' + n + ' 단계 도달'; } },
    { k: 'threat', icon: '☠️', f: function (S) { return S.threatBest || 0; },            t: [5, 15, 30, 60, 100],                   text: function (n) { return '위협 레벨 ' + n + ' 달성'; } },
    { k: 'ctr',    icon: '📜', f: function (S) { return (S.goals && S.goals.done) || 0; }, t: [3, 10, 30, 100],                      text: function (n) { return '계약 ' + n + '건 완료'; } },
    { k: 'power',  icon: '⚔️', f: function (S) { return Math.max(S.bestAll || 0, S.best || 0); }, t: [5000, 10000, 25000, 50000, 100000, 250000], text: function (n) { return '전투력 ' + n.toLocaleString('ko-KR') + ' 달성'; } },
    { k: 'dex',    icon: '📖', f: function (S) { return Object.keys(S.dex || {}).length; }, t: [3, 6, 9, 12],                       text: function (n) { return '악성코드 도감 ' + n + '종 등록'; } },
    { k: 'read',   icon: '🎓', f: function (S) { return Object.keys(S.read || {}).length; }, t: [5, 15, 30],                       text: function (n) { return 'OS 개념 ' + n + '개 읽기'; } }
  ];
  G.ACH = [];
  FAM.forEach(function (fm) {
    fm.t.forEach(function (n, i) { G.ACH.push({ id: fm.k + i, icon: fm.icon, text: fm.text(n), n: n, f: fm.f }); });
  });
  G.achCount = function (S) { return Object.keys(S.ach || {}).length; };
  G.achTick = function (S) {
    if (!S.ach) S.ach = {};
    if (S.ver > (S.verMax || 0)) S.verMax = S.ver;
    if (S.best > (S.bestAll || 0)) S.bestAll = S.best;
    G.ACH.forEach(function (a) {
      if (!S.ach[a.id] && a.f(S) >= a.n) { S.ach[a.id] = true; OS.say(S, '🏆 업적 달성: ' + a.text, 'good'); }
    });
  };
  var _tick = G.tick;
  G.tick = function (S) { _tick(S); if (S.t % 20 === 0) G.achTick(S); };
  return G;
})();
