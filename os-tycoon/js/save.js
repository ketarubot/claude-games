'use strict';
/* 운영체제 타이쿤 — localStorage 저장/불러오기, 오프라인 보정 */
var Save = (function () {
  var KEY = 'os-tycoon-v1';
  var FIELDS = ['t', 'credits', 'rep', 'tokens', 'best', 'power', 'ver', 'up', 'sched', 'defeated', 'dex', 'read', 'stats', 'cps', 'speed', 'stabHit', 'osName', 'geo', 'hints', 'zoom', 'gen', 'lp', 'legacy', 'goals', 'ach', 'bestAll', 'verMax', 'threat', 'threatBest', 'combo', 'schedCfg'];
  var SV = {};

  SV.save = function (S) {
    try {
      var o = { savedAt: Date.now() };
      FIELDS.forEach(function (k) { o[k] = S[k]; });
      localStorage.setItem(KEY, JSON.stringify(o));
    } catch (e) { /* 저장 불가 환경은 무시 */ }
  };

  /* 반환: { S, offlineGain, offlineSec, fresh } */
  SV.load = function () {
    var S = OS.newState(), raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }
    if (!raw || typeof raw !== 'object') return { S: S, fresh: true, offlineGain: 0, offlineSec: 0 };
    FIELDS.forEach(function (k) {
      if (raw[k] === undefined || raw[k] === null) return;
      if (typeof S[k] === 'object' && S[k] !== null) S[k] = Object.assign(S[k], raw[k]);
      else S[k] = raw[k];
    });
    if (!OSD.SCHEDS[S.sched] || (S.sched !== 'fcfs' && !S.up['sched_' + S.sched])) S.sched = 'fcfs';
    S.schedCfg = S.up.sched_adv ? OS.cleanSchedCfg(S.schedCfg) : OS.schedDefaults();
    S.osName = OS.cleanName(S.osName);
    if (['auto', 1, 1.25, 1.5].indexOf(S.zoom) < 0) S.zoom = 'auto';
    S.gen = Math.max(0, Math.floor(+S.gen || 0)); S.lp = Math.max(0, Math.floor(+S.lp || 0));
    S.speed = OSD.BAL.legacyFx.speeds.indexOf(S.speed) >= 0 && S.speed <= OS.maxSpeed(S) ? S.speed : 1;
    S.evCd = 120; S.btCd = 200;
    S.metrics = OS.metrics(S);
    var sec = Math.max(0, Math.min(8 * 3600, (Date.now() - (raw.savedAt || Date.now())) / 1000));
    var gain = sec > 30 ? Math.round(sec * (S.cps || 0) * 0.25) : 0;
    S.credits += gain;
    return { S: S, fresh: false, offlineGain: gain, offlineSec: Math.round(sec) };
  };

  SV.reset = function () { try { localStorage.removeItem(KEY); } catch (e) { /* noop */ } };
  return SV;
})();
