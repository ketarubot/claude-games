'use strict';
/* 운영체제 타이쿤 — 계약(반복 목표)·시장 이벤트 (DOM 비의존) */
OS.Goals = (function () {
  var G = {};
  var TPS = 2;                       // 초당 틱
  var CLEAN_Q = 6;                   // '깔끔한 대기열' 기준 길이

  G.MARKET = {
    ai:      { name: 'AI 붐',          icon: '🤖', desc: '무거운 작업(렌더링·AI·VM 등) 보상 ×1.6', key: 'heavy', mul: 1.6 },
    traffic: { name: '접속 폭주',       icon: '🌐', desc: '프로세스 도착률 ×1.4', key: 'arrive', mul: 1.4 },
    attack:  { name: '사이버 공격 시즌', icon: '☠️', desc: '악성코드 침입 2배 빠르게, 처치 보상 ×1.6', key: 'enemy', mul: 1.6 },
    sale:    { name: '하드웨어 세일',   icon: '🏷️', desc: '업그레이드 가격 -15%', key: 'cost', mul: 0.85 },
    quiz:    { name: '학습 지원금',     icon: '🎓', desc: '사고 해결 보상 ×2', key: 'quiz', mul: 2 }
  };

  function init(S) {
    if (!S.goals || typeof S.goals !== 'object') S.goals = {};
    var g = S.goals;
    if (!Array.isArray(g.offers)) g.offers = [];
    if (g.cd == null) g.cd = 60;
    if (g.mcd == null) g.mcd = 600;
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
    done:   function (S) { var n = 10 + 4 * S.ver; return { goal: n, mult: 1.0, text: '마감 안에 프로세스 ' + n + '개 완료' }; },
    type:   function (S, R) {
      var defs = OS.procDefs(S), keys = Object.keys(defs).filter(function (k) { var d = defs[k]; return d.ver <= S.ver && d.mem <= R.ramBase && d.cpu >= 8; });
      var k = keys[Math.floor(OS.rnd() * keys.length)] || 'browser', n = 4 + Math.floor(S.ver / 2);
      return { goal: n, mult: 1.2, arg: k, text: '「' + defs[k].name + '」 ' + n + '건 마감 안에 완료' };
    },
    streak: function (S) { var n = 8 + 3 * S.ver; return { goal: n, mult: 1.5, text: '지각 없이 연속 ' + n + '건 완료' }; },
    kills:  function (S) { var n = 1 + Math.floor(S.ver / 3); return { goal: n, mult: 1.3, text: '악성코드 ' + n + '마리 처치' }; },
    quiz:   function () { return { goal: 2, mult: 1.0, text: '사고 이벤트 2건 정답으로 해결' }; },
    clean:  function () { return { goal: 240, mult: 1.1, text: '대기열을 ' + CLEAN_Q + '개 이하로 총 2분 유지', unit: 'tick' }; }
  };
  G.KIND_ICON = { done: '✅', type: '🎯', streak: '🔥', kills: '🦠', quiz: '🧠', clean: '🧹' };

  function reward(S, mult) {
    var ref = Math.max(20, S.cps || 0);
    return { cr: Math.round(ref * 60 * mult), tok: 1 + Math.floor(S.ver / 4), lp: 0 };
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
    g.active = o; g.exp = S.t + 1500; g.offers = [];
    return true;
  };
  G.abandon = function (S) {
    var g = init(S);
    if (!g.active) return;
    g.active = null; g.cd = 120;
  };
  function complete(S) {
    var g = S.goals, a = g.active;
    S.credits += a.cr; S.tokens += a.tok;
    g.done++; g.active = null; g.cd = 480;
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
        g.market = null; g.mcd = 900 + Math.floor(OS.rnd() * 600);
      }
    } else if (--g.mcd <= 0) {
      var ids = Object.keys(G.MARKET), id = ids[Math.floor(OS.rnd() * ids.length)];
      g.market = { id: id, until: S.t + 600 };
      OS.say(S, G.MARKET[id].icon + ' ' + G.MARKET[id].name + '! ' + G.MARKET[id].desc + ' (5분)', 'good');
    }
    /* 계약 */
    if (g.active) {
      if (g.active.kind === 'clean' && S.procs.length <= CLEAN_Q) { g.active.prog++; if (g.active.prog >= g.active.goal) complete(S); }
      if (g.active && S.t >= g.exp) { OS.say(S, '📜 계약 기한 만료…', 'bad'); g.active = null; g.cd = 240; }
    } else if (!g.offers.length && --g.cd <= 0) genOffers(S);
  };
  return G;
})();
