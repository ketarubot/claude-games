'use strict';
/* 운영체제 타이쿤 — 악성코드 침입·전투 (DOM 비의존) */
OS.Battle = (function () {
  var B = {};
  var lvl = function (S, id) { return S.up[id] || 0; };
  var BT = OSD.BAL.battle, C = BT.combat;
  var CD = C.cd;   // 쿨다운(틱)
  B.CD = CD;
  B.cdOf = function (S, name) { return Math.max(1, Math.round(CD[name] * Math.max(C.cdMin, 1 - C.cdPerSoar * lvl(S, 'soar')) * (name === 'backup' && lvl(S, 'snapshot') ? C.snapCdMul : 1))); };

  function powerNow(S) { return Math.max(C.powFloor, S.power || OS.theory(S)); }
  function dmgMul(S) { return Math.pow(powerNow(S) / C.dmgPowDiv, C.dmgPowExp); }
  function blog(b, msg) { b.log.push(msg); if (b.log.length > 7) b.log.shift(); }

  B.needsBoss = function (S) {
    var nv = OS.verInfo(S.ver + 1);
    return nv && nv.boss && S.best >= nv.pow && !S.defeated[nv.boss] ? nv.boss : null;
  };

  B.pickEnemy = function (S) {
    var boss = B.needsBoss(S);
    if (boss && OS.rnd() < BT.bossPick) return boss;
    var P = powerNow(S);
    var keys = Object.keys(OSD.ENEMIES).filter(function (k) {
      var e = OSD.ENEMIES[k];
      return !e.boss && e.ver <= S.ver && e.rec <= P * BT.recMargin && (!e.needUp || S.up[e.needUp]);
    });
    return keys.length ? keys[Math.floor(OS.rnd() * keys.length)] : 'virus';
  };

  /* 위협 레벨: 처치할수록 적이 강해지고(끝없이) 보상도 커진다 */
  B.scale = function (S, e) { return (1 + BT.threatPerLv * (e && e.boss ? BT.bossThreatMul : 1) * (S.threat || 0)) * (1 + BT.verScale * Math.max(0, S.ver - BT.verScaleFrom)); };
  B.start = function (S, key) {
    var e = OSD.ENEMIES[key], maxI = Math.round(C.baseInteg + powerNow(S) * C.baseIntegPow), sc = B.scale(S, e), hp = Math.round(e.hp * sc);
    S.battle = {
      key: key, hp: hp, maxhp: hp, rec: Math.round(e.rec * sc), am: Math.pow(sc, BT.atkScalePow), lvl: S.threat || 0, integ: maxI, maxInteg: maxI, t0: S.t,
      cd: { scan: 0, wall: 0, sand: 0, backup: 0 }, buf: { wall: 0, sand: 0 },
      revealed: false, timer: e.sp === 'encrypt' ? C.encryptTimer : 0, paid: false, minion: 0,
      recAt: Math.round(e.rec * sc), powAt: Math.round(powerNow(S)), log: []
    };
    blog(S.battle, e.icon + ' ' + e.name + ' 침입!');
    OS.say(S, '⚠ ' + e.name + ' 침입! 보안 센터를 확인하세요', 'bad');
  };

  B.maybeSpawn = function (S) {
    if (S.battle) return;
    if (S.t < BT.firstSpawn) return;
    S.btCd -= OS.Goals && OS.Goals.mk(S, 'enemy') > 1 ? OSD.BAL.market.attackSpawnSpeed : 1;
    if (S.btCd > 0) return;
    B.start(S, B.pickEnemy(S));
  };

  function end(S, win) {
    var b = S.battle, e = OSD.ENEMIES[b.key];
    if (win) {
      var lv0 = b.lvl || 0, cr = Math.round(e.cr * (1 + BT.crPerThreat * lv0) * OS.econ(S) * (1 + BT.secInfCr * lvl(S, 'sec_inf')) * (OS.Goals ? OS.Goals.mk(S, 'enemy') : 1)); S.credits += cr; S.tokens += e.tok + Math.floor(lv0 / BT.tokPerFiveThreat); S.rep += OSD.BAL.rep.battleWin;
      S.threat = (S.threat || 0) + 1; S.threatBest = Math.max(S.threatBest || 0, S.threat);
      S.dex[b.key] = (S.dex[b.key] || 0) + 1;
      if (e.boss) S.defeated[b.key] = true;
      S.stats.wins++; if (OS.Goals) OS.Goals.onKill(S);
      S.lastBattle = { t: S.t, win: true, name: e.name, icon: e.icon, cr: cr, tok: e.tok + Math.floor(lv0 / BT.tokPerFiveThreat) };
      OS.say(S, '✅ ' + e.name + ' 처치! +' + cr + ' 크레딧, 보안 코어 +' + (e.tok + Math.floor(lv0 / BT.tokPerFiveThreat)), 'good');
      S.btCd = BT.cdWin[0] + Math.floor(OS.rnd() * BT.cdWin[1]);
    } else {
      var loss = Math.floor(S.credits * BT.lossCr);
      S.threat = Math.max(0, (S.threat || 0) - BT.lossThreat);
      S.credits -= loss; S.rep = Math.max(0, S.rep - OSD.BAL.rep.battleLoss); S.stabHit += BT.lossStab; S.stats.losses++;
      S.lastBattle = { t: S.t, win: false, name: e.name, icon: e.icon, loss: loss };
      OS.say(S, '💥 ' + e.name + '에게 패배… -' + loss + ' 크레딧', 'bad');
      S.btCd = BT.cdLoss[0] + Math.floor(OS.rnd() * BT.cdLoss[1]);
    }
    S.battle = null;
    S.mal.cpuTax = 0; S.mal.ramLoss = 0; S.mal.diskLoss = 0; S.mal.diskLock = 0;
  }

  B.skill = function (S, name) {
    var b = S.battle;
    if (!b) return { ok: false, why: '전투 중이 아님' };
    if (b.cd[name] > 0) return { ok: false, why: '쿨다운' };
    var e = OSD.ENEMIES[b.key];
    if (name === 'sand' && !lvl(S, 'sand')) return { ok: false, why: '샌드박스 미보유' };
    if (name === 'backup' && !lvl(S, 'backup')) return { ok: false, why: '백업 모듈 미보유' };
    b.cd[name] = B.cdOf(S, name);
    if (name === 'scan') {
      var hidden = e.sp === 'hide' && !lvl(S, 'detect');
      var d = C.scanDmg * dmgMul(S) * (1 + C.scanPerAv * lvl(S, 'av')) * (hidden ? C.scanHiddenMul : 1);
      b.hp -= d; S.mal.scan = C.scanDrag;
      if (e.sp === 'disguise' && !b.revealed) { b.revealed = true; blog(b, '정체 간파! 위장이 벗겨졌다'); }
      blog(b, '💉 백신 스캔 -' + Math.round(d));
    } else if (name === 'wall') {
      b.buf.wall = C.wallBuf; blog(b, '🧱 방화벽 가동 (' + C.wallBuf * OSD.TICK + '초)');
    } else if (name === 'sand') {
      b.buf.sand = C.sandBuf; blog(b, '📦 샌드박스 격리 (' + C.sandBuf * OSD.TICK + '초)');
    } else if (name === 'backup') {
      b.integ = Math.min(b.maxInteg, b.integ + b.maxInteg * C.backupHeal);
      if (lvl(S, 'snapshot')) { S.mal.diskLoss = 0; S.mal.diskLock = 0; }
      if (e.sp === 'encrypt') { b.timer = -1; S.mal.diskLock = 0; }
      blog(b, '🗄️ 백업 복구! 무결성 회복');
    }
    return { ok: true };
  };

  B.tick = function (S) {
    var b = S.battle;
    if (!b) { S.mal.cpuTax = Math.max(0, S.mal.cpuTax - 0.01); S.mal.ramLoss = 0; S.mal.diskLoss = 0; S.mal.diskLock = 0; return; }
    var e = OSD.ENEMIES[b.key], k;
    for (k in b.cd) if (b.cd[k] > 0) b.cd[k]--;
    for (k in b.buf) if (b.buf[k] > 0) b.buf[k]--;
    var sand = b.buf.sand > 0, detect = lvl(S, 'detect');

    /* 아군 자동 공격 */
    var auto = C.autoDmg * dmgMul(S) * (1 + C.autoPerAv * lvl(S, 'av'));
    if (e.sp === 'hide' && !detect) auto *= C.autoHiddenMul;
    if (e.sp === 'disguise' && !b.revealed && !detect) auto *= C.autoDisguiseMul;
    b.hp -= auto;

    /* 적 공격 */
    var edmg = e.atk * (b.am || 1) * C.atkMul * Math.sqrt((b.rec || e.rec) / C.atkRecDiv) * (1 + b.minion);
    var red = 1, wl = lvl(S, 'wall');
    if (b.buf.wall > 0) red *= e.sp === 'zeroday' ? C.wallBufMulZeroday : C.wallBufMul;
    red *= e.sp === 'zeroday' ? 1 - C.wallPerLvZeroday * wl : 1 - C.wallPerLv * wl;
    if (sand) red *= C.sandMul;
    if (lvl(S, 'heap') && (e.sp === 'minions' || e.sp === 'zeroday')) red *= C.heapMul;
    b.integ -= edmg * red;

    /* 특수 능력 */
    var age = S.t - b.t0;
    if (e.sp === 'replicate' && !sand) S.mal.cpuTax = Math.min(C.replicateCap, S.mal.cpuTax + C.replicateStep);
    else if (e.sp === 'ramdrain' && !sand && age % C.ramdrainEvery === 0) S.mal.ramLoss = Math.min(C.ramdrainCap, S.mal.ramLoss + 1);
    else if (e.sp === 'steal' && !sand && age % C.stealEvery === 0) S.credits = Math.max(0, S.credits - Math.max(1, S.credits * C.stealRate));
    else if (e.sp === 'wipe' && !sand && age % C.wipeEvery === 0) S.mal.diskLoss = Math.min(C.wipeCap, S.mal.diskLoss + 1);
    else if (e.sp === 'minions' && !sand && age % C.minionEvery === 0 && b.minion < 1) { b.minion += C.minionStep; blog(b, '🕸️ 좀비 PC 합류! 공격 강화'); }
    else if (e.sp === 'encrypt' && b.timer > 0) {
      b.timer--;
      if (S.up.fs_fat && !lvl(S, 'snapshot') && !sand) S.mal.diskLock = C.lockFrac;
      if (b.timer === 0 && !b.paid) {
        b.paid = true;
        var loss = lvl(S, 'snapshot') ? 0 : Math.floor(S.credits * (lvl(S, 'backup') ? C.encryptLossBackup : C.encryptLoss));
        S.credits -= loss; blog(b, '🔒 파일 암호화 완료! -' + loss + ' 크레딧');
        OS.say(S, '🔒 랜섬웨어에 ' + loss + ' 크레딧 몰수', 'bad');
      }
    }

    /* 자동 방어 (레거시) */
    if (OS.lg(S, 'lg_autosk') && S.battle === b) {
      if (b.cd.wall <= 0) B.skill(S, 'wall');
      if (b.cd.scan <= 0) B.skill(S, 'scan');
      if (lvl(S, 'backup') && b.cd.backup <= 0 && b.integ < b.maxInteg * C.autoSkillIntegBelow) B.skill(S, 'backup');
    }

    if (b.hp <= 0) end(S, true);
    else if (b.integ <= 0) end(S, false);
  };

  return B;
})();
