'use strict';
/* 운영체제 타이쿤 — 데스크톱 UI (창·작업표시줄·이벤트·루프) */
(function () {
  var esc = Learn.esc;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var fmt = function (n) { return Math.round(n).toLocaleString('ko-KR'); };
  var mobileMQ = window.matchMedia('(max-width: 760px)');

  var loaded = Save.load();
  var S = loaded.S;
  Learn.init(S, function () { cache.help = null; });

  var WINS = [
    { id: 'task', title: '작업 관리자', icon: '📊', q: 'process', x: 96, y: 12, w: 500, h: 470, open: true },
    { id: 'mem', title: '메모리', icon: '🧱', q: 'paging', x: 612, y: 90, w: 340, h: 330, open: true },
    { id: 'shop', title: '커널 상점', icon: '🛒', q: 'critical', x: 330, y: 40, w: 440, h: 500, open: false },
    { id: 'sec', title: '보안 센터', icon: '🛡️', q: 'malware', x: 180, y: 30, w: 400, h: 520, open: false },
    { id: 'sys', title: '시스템 정보', icon: '⚔️', q: null, x: 250, y: 30, w: 380, h: 500, open: false },
    { id: 'help', title: '도움말', icon: '❓', q: null, x: 140, y: 40, w: 420, h: 460, open: false }
  ];
  var wins = {}, cache = {}, zTop = 10, frontId = null, pressing = false;

  function setHTML(key, el, html) { if (cache[key] !== html) { cache[key] = html; el.innerHTML = html; } }
  function pips(l, max) { if (max > 6) return 'Lv ' + l + '/' + max; var s = ''; for (var i = 0; i < max; i++) s += i < l ? '■' : '□'; return s; }
  function R() { return OS.R(S); }

  /* ═══ 창 시스템 ═══ */
  function buildWins() {
    var host = $('#wins'), icons = $('#icons'), tbw = $('#tbWins');
    WINS.forEach(function (d) {
      var el = document.createElement('div');
      el.className = 'win'; el.id = 'w-' + d.id; el.hidden = !d.open;
      el.style.left = d.x + 'px'; el.style.top = d.y + 'px'; el.style.width = d.w + 'px'; el.style.height = d.h + 'px';
      el.innerHTML = '<div class="tb"><span class="ti">' + d.icon + ' ' + d.title + '</span><span class="tbtn">' +
        (d.q ? '<button data-learn="' + d.q + '" title="개념 설명">?</button>' : '') +
        '<button data-wclose="' + d.id + '" aria-label="닫기">✕</button></span></div><div class="wbody"></div>';
      host.appendChild(el);
      wins[d.id] = { d: d, el: el, body: el.querySelector('.wbody'), tb: el.querySelector('.tb') };

      var ic = document.createElement('button');
      ic.className = 'icon'; ic.setAttribute('data-wopen', d.id);
      ic.innerHTML = '<span class="ig">' + d.icon + '</span><span class="il">' + d.title + '</span><span class="alert" hidden>!</span>';
      icons.appendChild(ic);

      var tw = document.createElement('button');
      tw.className = 'tw'; tw.setAttribute('data-wtask', d.id);
      tw.innerHTML = d.icon + '<span class="tn"> ' + d.title + '</span><span class="alert" hidden></span>';
      tbw.appendChild(tw);

      el.addEventListener('pointerdown', function () { raise(d.id); }, true);
      initDrag(d.id);
    });
    // 정적 본문
    wins.task.body.innerHTML =
      '<div class="cores" id="coresRow"></div>' +
      '<div class="tool"><span class="lbl" data-tipc="process">스케줄러</span><span id="schedBtns" class="tool" style="margin:0"></span>' + Learn.qbtn('fcfs') + '<span class="sp"></span>' +
      '<span class="lbl">속도</span><button class="btn" data-speed="1">×1</button><button class="btn" data-speed="2">×2</button><button class="btn" data-speed="4">×4</button></div>' +
      '<div class="ph"><span>프로세스</span><span>RAM</span><span>진행</span><span>마감</span><span data-tip="우선순위 (우선순위 스케줄러에서 효과)">★</span><span></span></div>' +
      '<div id="plist" class="sunk"></div>';
    wins.help.body.innerHTML =
      '<input class="search" id="helpQ" placeholder="개념 검색 (예: 뮤텍스, 파이프, 스래싱)" aria-label="개념 검색">' +
      '<p class="muted" id="helpCnt"></p><div id="helpList"></div>';
    $('#helpQ').addEventListener('input', function () { $('#helpList').innerHTML = Learn.listHTML(this.value); });
  }

  function isMobile() { return mobileMQ.matches; }

  function raise(id) {
    var w = wins[id]; if (!w) return;
    w.el.style.zIndex = ++zTop; frontId = id;
    Object.keys(wins).forEach(function (k) { wins[k].el.classList.toggle('front', k === id && !wins[k].el.hidden); });
  }
  function openWin(id) {
    var w = wins[id]; w.el.hidden = false; cache['w_' + id] = null; raise(id); renderAll();
  }
  function closeWin(id) {
    var w = wins[id]; w.el.hidden = true; w.el.classList.remove('front');
    if (frontId === id) {
      frontId = null;
      var top = null, tz = -1;
      Object.keys(wins).forEach(function (k) { if (!wins[k].el.hidden && (+wins[k].el.style.zIndex || 0) > tz) { tz = +wins[k].el.style.zIndex || 0; top = k; } });
      if (top) raise(top);
    }
    renderTaskbar();
  }
  function initDrag(id) {
    var w = wins[id], sx, sy, ox, oy, on = false;
    w.tb.addEventListener('pointerdown', function (e) {
      if (isMobile() || e.target.closest('button')) return;
      on = true; sx = e.clientX; sy = e.clientY; ox = w.el.offsetLeft; oy = w.el.offsetTop;
      w.tb.setPointerCapture(e.pointerId);
    });
    w.tb.addEventListener('pointermove', function (e) {
      if (!on) return;
      var desk = $('#desk');
      var nx = Math.max(-w.el.offsetWidth + 80, Math.min(desk.clientWidth - 80, ox + e.clientX - sx));
      var ny = Math.max(0, Math.min(desk.clientHeight - 30, oy + e.clientY - sy));
      w.el.style.left = nx + 'px'; w.el.style.top = ny + 'px';
    });
    var end = function () { on = false; };
    w.tb.addEventListener('pointerup', end); w.tb.addEventListener('pointercancel', end);
  }

  /* ═══ 렌더러 ═══ */
  var powSamples = [];

  function renderBadge() {
    var g = OS.gradeOf(S.power);
    $('#bPow').textContent = fmt(S.power);
    var gr = $('#bGrade'); gr.textContent = g.g;
    $('#badge').style.color = g.c;
    powSamples.push(S.power); if (powSamples.length > 12) powSamples.shift();
    var d = S.power - powSamples[0];
    var de = $('#bDelta');
    if (Math.abs(d) < 2) { de.textContent = '— 안정'; de.className = ''; }
    else { de.textContent = (d > 0 ? '▲ ' : '▼ ') + fmt(Math.abs(d)); de.className = d > 0 ? 'up' : 'down'; }
    $('#bVer').textContent = OSD.VERS[S.ver].name;
    $('#trPow').textContent = '⚔ ' + fmt(S.power) + ' ' + g.g;
    $('#trPow').style.color = g.c === '#e9d400' ? '#b79a00' : g.c;
    $('#trCr').textContent = '💰 ' + fmt(S.credits);
    $('#trRep').textContent = '★ ' + S.rep;
    var sec = Math.floor(S.t * OSD.TICK);
    $('#trTime').textContent = Math.floor(sec / 60) + ':' + ('0' + (sec % 60)).slice(-2);
  }
  function flash(txt) {
    var f = $('#bFlash'); f.textContent = txt; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
  }

  function renderTaskbar() {
    Object.keys(wins).forEach(function (id) {
      var w = wins[id], tw = $('[data-wtask="' + id + '"]');
      tw.classList.toggle('act', !w.el.hidden && frontId === id);
    });
    var alert = !!S.battle;
    $('[data-wtask="sec"] .alert').hidden = !alert;
    $('[data-wopen="sec"] .alert').hidden = !alert;
  }

  function renderTask() {
    var r = R(), run = S.procs.filter(function (p) { return p.running; }), h = '', i;
    for (i = 0; i < r.cores; i++) {
      var p = run[i];
      h += p ? '<div class="core on' + (p.swapped ? ' sw' : '') + '"><span class="cn">' + p.icon + ' ' + esc(p.name) + '</span><span class="cn">CPU ' + (i + 1) + (p.swapped ? ' · 스왑' : '') + '</span><i style="width:' + Math.round((1 - p.rem / p.cpu) * 100) + '%"></i></div>'
              : '<div class="core"><span class="cn">💤 유휴</span><span class="cn">CPU ' + (i + 1) + '</span></div>';
    }
    setHTML('cores', $('#coresRow'), h);

    var sb = '';
    Object.keys(OSD.SCHEDS).forEach(function (k) {
      var d = OSD.SCHEDS[k], own = k === 'fcfs' || S.up['sched_' + k];
      var tip = d.desc + (own ? (S.sched === k ? ' (사용 중)' : ' — 전환 시 이론 전투력 ' + sg(OS.schedGain(S, k))) : ' — 커널 상점에서 구매');
      sb += '<button class="btn' + (S.sched === k ? ' on' : '') + '" data-sched="' + k + '"' + (own ? '' : ' disabled') + ' data-tip="' + esc(tip) + '">' + (own ? '' : '🔒') + d.name + '</button>';
    });
    setHTML('sched', $('#schedBtns'), sb);
    document.querySelectorAll('[data-speed]').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-speed') === S.speed); });

    /* 프로세스 목록 (키 기반 갱신) */
    var list = $('#plist'), existing = {}, k2;
    Array.prototype.forEach.call(list.children, function (c) { if (c.dataset.id) existing[c.dataset.id] = c; });
    var empty = list.querySelector('.empty');
    if (!S.procs.length) { if (!empty) list.innerHTML = '<div class="empty">실행 중인 프로세스가 없습니다…</div>'; }
    else if (empty) empty.remove();
    var prev = null;
    S.procs.forEach(function (p) {
      var row = existing[p.id];
      if (!row) {
        row = document.createElement('div'); row.className = 'prow'; row.dataset.id = p.id;
        row.innerHTML = '<span class="pn"></span><span class="pm"></span><div class="bar"><i></i></div><span class="pd"></span><button data-act="boost"></button><button data-act="kill" data-tip="강제 종료 (보상 없음)">✕</button>';
        list.insertBefore(row, prev ? prev.nextSibling : list.firstChild);
      }
      delete existing[p.id];
      var state = p.blocked ? '메모리 부족' : p.swapped ? '스왑' : p.running ? '실행' : '대기';
      row.className = 'prow' + (p.running ? ' run' : '') + (p.swapped ? ' swap' : '') + (p.late ? ' late' : '') + (p.blocked ? ' blk' : '');
      row.children[0].innerHTML = p.icon + ' ' + esc(p.name) + '<small>' + state + '</small>';
      row.children[1].textContent = p.mem + '칸';
      row.children[2].firstChild.style.width = Math.round((1 - Math.max(0, p.rem) / p.cpu) * 100) + '%';
      var left = Math.round((p.dl - S.t) * OSD.TICK);
      row.children[3].textContent = p.late ? '지각' : left + '초';
      row.children[3].className = 'pd' + (p.late ? ' late' : '');
      row.children[4].textContent = p.prio ? '★'.repeat(p.prio) : '☆';
      row.children[4].title = S.sched === 'prio' ? '눌러서 우선순위 변경' : '우선순위 스케줄러에서 효과가 있습니다';
      prev = row;
    });
    for (k2 in existing) existing[k2].remove();
  }
  function sg(n) { n = Math.round(n / 10) * 10; return (n >= 0 ? '+' : '') + fmt(n); }

  function renderMem() {
    var r = R(), ms = OS.memStat(S, r), o = ms.occ, icon = {}, h = '', i;
    S.procs.forEach(function (p) { icon[p.id] = p; });
    for (i = 0; i < r.ramBase; i++) {
      if (i >= r.ram && !o[i]) { h += '<div class="mc lock" data-tip="웜이 점유한 RAM">✖</div>'; continue; }
      var p = o[i] ? icon[o[i]] : null;
      h += p ? '<div class="mc used" style="background:hsl(' + ((p.id * 47) % 360) + ',55%,38%);color:#fff" data-tip="' + esc(p.name) + ' (' + p.mem + '칸)">' + (p.slots[0] === i ? p.icon : '') + '</div>' : '<div class="mc"></div>';
    }
    var sw = S.procs.filter(function (p) { return p.swapped; });
    var used = r.ram - ms.free;
    var html = '<div class="memgrid">' + h + '</div><div style="height:8px"></div>' +
      stat('RAM 사용', used + ' / ' + r.ram + '칸' + (r.ram < r.ramBase ? ' (웜 -' + (r.ramBase - r.ram) + ')' : '')) +
      stat('배치 방식', r.paging ? '페이징 (비연속)' : '연속 할당 (First-fit)') +
      stat('<span data-tipc="frag">외부 단편화</span>', Math.round(ms.frag * 100) + '%', ms.frag > 0.3 ? 'bad' : ms.frag > 0 ? '' : 'ok') +
      stat('<span data-tipc="vmem">스왑 중</span>', r.vmem ? sw.length + '개 (속도 ' + Math.round(r.swapPen * 100) + '%)' : '가상 메모리 없음', sw.length ? 'bad' : '') +
      stat('<span data-tipc="replace">페이지 교체</span>', r.vmem ? (S.up.lru ? 'LRU' : 'FIFO') : '-') +
      stat('메모리 부족 대기', ms.blocked + '개', ms.blocked ? 'bad' : 'ok') +
      '<p class="muted" style="margin-top:8px;line-height:1.5">' +
      (ms.blocked ? '⚠ RAM이 모자라 올라가지 못한 프로세스가 있습니다. RAM 증설 또는 가상 메모리를 고려하세요.' :
       ms.frag > 0.3 ? '⚠ 빈 칸이 조각났습니다. <b>페이징</b>을 도입하면 해결됩니다.' : '메모리 상태가 양호합니다.') + '</p>' +
      '<div class="chips" style="margin-top:6px">' + ['paging', 'frag', 'vmem', 'replace', 'thrash'].map(function (id) {
        return '<button class="chip" data-learn="' + id + '">' + esc(OSD.CONCEPTS[id].name) + Learn.dot(id) + '</button>'; }).join('') + '</div>';
    setHTML('w_mem', wins.mem.body, html);
  }
  function stat(a, b, cls) { return '<div class="stat"><span>' + a + '</span><b' + (cls ? ' class="' + cls + '"' : '') + '>' + b + '</b></div>'; }

  function renderShop() {
    var h = '', grp = '';
    OSD.UPS.forEach(function (u) {
      if (u.grp !== grp) { grp = u.grp; h += '<div class="grp">' + esc(grp) + (u.tok ? ' — 보유 보안 코어 ' + S.tokens : '') + '</div>'; }
      var l = OS.lv(S, u.id), maxed = l >= u.max, c = OS.canBuy(S, u.id), price = maxed ? 0 : OS.cost(S, u.id);
      var gain = !maxed ? OS.previewGain(S, u.id) : 0;
      h += '<div class="item' + (c.ok || maxed ? '' : ' locked') + '"><div class="ig">' + u.icon + '</div><div>' +
        '<div class="nm">' + esc(u.name) + (u.max > 1 ? ' <span class="pips">' + pips(l, u.max) + '</span>' : '') + Learn.qbtn(u.concept) + '</div>' +
        '<div class="ds">' + esc(u.desc(l)) + '</div>' +
        (!maxed ? '<div class="gain">이론 전투력 ' + sg(gain) + '</div>' : '') + '</div>' +
        '<div>' + (maxed ? '<button class="btn" disabled>' + (u.max > 1 ? 'MAX' : '보유 ✔') + '</button>' :
          '<button class="btn buy' + (c.ok ? ' good' : '') + '" data-buy="' + u.id + '"' + (c.ok ? '' : ' disabled') + '>' + (u.tok ? '🧿 ' : '💰 ') + fmt(price) + (!c.ok && c.why.indexOf('필요') > 0 ? '<br><small>' + esc(c.why) + '</small>' : '') + '</button>') + '</div></div>';
    });
    setHTML('w_shop', wins.shop.body, h);
  }

  function renderSec() {
    var h = '', b = S.battle, lb = S.lastBattle;
    if (lb && !b) {
      h += '<div class="res ' + (lb.win ? 'win' : 'lose') + '">' + lb.icon + ' ' + esc(lb.name) + (lb.win ? ' 처치! +' + fmt(lb.cr) + ' 크레딧, 보안 코어 +' + lb.tok : ' 에게 패배… -' + fmt(lb.loss) + ' 크레딧') + '</div>';
    }
    if (b) {
      var e = OSD.ENEMIES[b.key], P = Math.round(S.power), ratio = P / e.rec;
      var cmp = ratio >= 1.15 ? 'adv' : ratio >= 0.85 ? 'even' : 'dis';
      h += '<div class="enemy"><div class="ei">' + e.icon + '</div><div><div class="en">' + esc(e.name) + '</div><div class="ed">' + esc(e.desc) + '</div>' +
        '<div class="mlabel"><span>적 HP</span><span>' + Math.max(0, Math.round(b.hp)) + ' / ' + b.maxhp + '</span></div><div class="meter hp"><i style="width:' + Math.max(0, b.hp / b.maxhp * 100) + '%"></i></div>' +
        '<div class="mlabel"><span>시스템 무결성</span><span>' + Math.max(0, Math.round(b.integ)) + ' / ' + b.maxInteg + '</span></div><div class="meter integ"><i style="width:' + Math.max(0, b.integ / b.maxInteg * 100) + '%"></i></div>' +
        (e.sp === 'encrypt' && b.timer > 0 ? '<div class="mlabel"><span>🔒 암호화까지</span><span>' + Math.ceil(b.timer * OSD.TICK) + '초</span></div><div class="meter tm"><i style="width:' + (b.timer / 90 * 100) + '%"></i></div>' : '') +
        '</div></div>';
      h += '<div class="power-cmp ' + cmp + '">권장 전투력 <b>' + fmt(e.rec) + '</b> / 내 전투력 <b>' + fmt(P) + '</b> — ' + (cmp === 'adv' ? '유리' : cmp === 'even' ? '비등' : '불리') + '</div>';
      var sk = [
        ['scan', '💉 백신 스캔', '큰 피해 + 정체 노출. 5초간 CPU 25% 점유', true],
        ['wall', '🧱 방화벽', '6초간 받는 피해 대폭 감소', true],
        ['sand', '📦 샌드박스', '8초간 특수능력 봉쇄 + 피해 절반', !!S.up.sand],
        ['backup', '🗄️ 백업 복구', '무결성 35% 회복, 랜섬 타이머 해제', !!S.up.backup]
      ];
      h += '<div class="skills">' + sk.map(function (s) {
        var cd = b.cd[s[0]], max = OS.Battle.CD[s[0]], dis = !s[3] || cd > 0;
        return '<button class="btn skill" data-skill="' + s[0] + '"' + (dis ? ' disabled' : '') + '><b>' + s[1] + (s[3] ? '' : ' 🔒') + '</b><small>' + (s[3] ? s[2] : '커널 상점에서 해금') + '</small>' +
          (cd > 0 ? '<span class="cdv" style="width:' + (cd / max * 100) + '%"></span>' : '') + '</button>';
      }).join('') + '</div>';
      h += '<div class="blog">' + (b.log.length ? b.log.map(esc).join('<br>') : '전투 중… 자동 공격이 진행됩니다') + '</div>';
      h += '<p class="muted">전투 중에도 프로세스는 계속 도착합니다. 백신 스캔은 CPU를 쓰므로 효율과 방어 사이에서 선택하세요. ' + Learn.qbtn(e.concept, '관련 개념 ?') + '</p>';
    } else {
      var nv = OS.Battle.needsBoss(S);
      h += '<p>🟢 시스템 감시 중… 악성코드가 침입하면 이곳에서 전투가 시작됩니다.</p>' +
        '<p class="muted">침입 전에 OS 전투력(⚔)을 높여 두세요. 적마다 <b>권장 전투력</b>이 있습니다.' + (nv ? '<br>⚠ <b>' + esc(OSD.ENEMIES[nv].name) + '</b> 처치 시 다음 OS 버전이 해금됩니다.' : '') + '</p>';
    }
    h += '<h5>악성코드 도감</h5><div class="dex">' + Object.keys(OSD.ENEMIES).map(function (k) {
      var e = OSD.ENEMIES[k], n = S.dex[k] || 0;
      return n ? '<div data-tip="' + esc(e.desc + ' (권장 ' + e.rec + ')') + '">' + e.icon + ' ' + esc(e.name) + ' ×' + n + '</div>' : '<div class="unk">❔ ??? (권장 ' + fmt(e.rec) + ')</div>';
    }).join('') + '</div>';
    setHTML('w_sec', wins.sec.body, h);
  }

  function renderSys() {
    var m = S.metrics, g = OS.gradeOf(S.power), nv = OSD.VERS[S.ver + 1], th = OS.theory(S);
    var bars = [['처리량', m.thr, '코어가 오버헤드(스위칭·스왑·악성코드) 없이 일한 비율'], ['응답성', m.resp, '마감 준수율과 평균 대기시간'], ['메모리', m.mem, '단편화·스왑·메모리 부족 대기'],
      ['안정성', m.stab, '사고·전투 중 패널티 (퀴즈 이벤트를 잘 막으면 회복)'], ['보안', m.sec, '보안 업그레이드 수준'], ['가동률', m.util, '코어가 놀지 않고 일한 비율']];
    var h = '<div class="big" style="color:' + g.c + '"><small>OS 전투력</small><div class="bn"><span>' + fmt(S.power) + '</span><span class="gr">' + g.g + '</span></div>' +
      '<small>이론 성능 ' + fmt(th) + ' × 효율 ' + (0.5 + m.eff).toFixed(2) + '</small></div>';
    h += '<h5>효율 지표 (최근 60초)</h5>' + bars.map(function (b) {
      return '<div class="sbar" data-tip="' + esc(b[2]) + '"><span>' + b[0] + '</span><div class="meter"><i style="width:' + Math.round(b[1] * 100) + '%"></i></div><span class="v">' + Math.round(b[1] * 100) + '</span></div>';
    }).join('');
    h += '<div class="ver">현재 <b>' + esc(OSD.VERS[S.ver].name) + '</b> · 최고 전투력 ' + fmt(S.best) + '<br>' +
      (nv ? '다음 <b>' + esc(nv.name) + '</b>: 전투력 ' + fmt(nv.pow) + ' 이상' + (nv.boss ? ' + <b>' + esc(OSD.ENEMIES[nv.boss].name) + '</b> 처치' : '') + (S.best >= nv.pow ? ' <span style="color:var(--ok)">(전투력 조건 달성)</span>' : '') : '🏆 최종 버전에 도달했습니다!') + '</div>';
    h += '<div class="ver">완료 프로세스 ' + fmt(S.stats.done) + ' · 지각 ' + fmt(S.stats.missed) + ' · 보안 코어 🧿 ' + S.tokens + '<br>' +
      '악성코드 처치 ' + S.stats.wins + ' / 패배 ' + S.stats.losses + ' · 사고 대처 ' + S.stats.quizOk + '/' + S.stats.quiz + '<br>' +
      '초당 수입 약 ' + S.cps.toFixed(1) + ' 💰 · 읽은 개념 ' + Learn.readCount() + '/' + Object.keys(OSD.CONCEPTS).length + '</div>';
    h += '<div class="rowb"><button class="btn" data-act2="save">💾 저장</button><button class="btn" data-act2="reset">🗑 초기화</button></div>';
    setHTML('w_sys', wins.sys.body, h);
  }

  function renderHelp() {
    if (cache.help) return;
    cache.help = 1;
    $('#helpList').innerHTML = Learn.listHTML($('#helpQ').value);
    $('#helpCnt').textContent = '읽은 개념 ' + Learn.readCount() + ' / ' + Object.keys(OSD.CONCEPTS).length + ' — 칩을 눌러 자세히 보기';
  }

  /* 이벤트 카드 */
  function renderEvent() {
    var ev = S.event, h = '';
    if (ev) {
      var sc = OS.scenOf(ev.id), left = Math.max(0, ev.ttl - (S.t - ev.t0));
      h = '<div class="evc"><div class="tb"><span class="ti">⚠ ' + esc(sc.title) + '</span><span class="tbtn">' + Learn.qbtn(sc.learn, '?') + '</span></div><div class="eb">' +
        '<div class="timer"><i style="width:' + (left / ev.ttl * 100) + '%"></i></div>' +
        '<span class="tg">' + esc(OSD.EV_NAME[ev.kind]) + '</span>' + esc(sc.text) +
        ev.order.map(function (oi, i) { return '<button class="btn eo" data-ans="' + i + '">' + esc(sc.opts[oi][0]) + '</button>'; }).join('') +
        '<div class="muted">정답 보상 +' + ev.reward + ' 💰 · 모르겠다면 <b>?</b> 버튼으로 개념을 먼저 읽어 보세요</div></div></div>';
    } else if (S.lastEvent) {
      var le = S.lastEvent;
      h = '<div class="evc res' + (le.ok ? '' : ' fail') + '"><div class="tb"><span class="ti">' + (le.ok ? '✅ 정답' : '❌ 오답') + ' — ' + esc(le.title) + '</span><span class="tbtn"><button data-evclose="1">✕</button></span></div><div class="eb">' +
        '<div>내 선택: <b>' + esc(le.picked) + '</b></div><div style="margin-top:4px">' + esc(le.why) + '</div>' +
        '<button class="btn" data-learn="' + le.learn + '" style="margin-top:6px">📖 개념 자세히 보기</button></div></div>';
    }
    setHTML('ev', $('#evbox'), h);
  }

  function renderToasts() {
    if (!S.toasts.length) return;
    var box = $('#toasts');
    S.toasts.splice(0).forEach(function (t) {
      var d = document.createElement('div'); d.className = 'toast ' + t.kind; d.textContent = t.msg; box.appendChild(d);
      setTimeout(function () { d.remove(); }, 4200);
    });
    while (box.children.length > 4) box.firstChild.remove();
  }

  function visible(id) { var w = wins[id]; return !w.el.hidden && (!isMobile() || frontId === id); }
  function renderAll() {
    renderBadge(); renderTaskbar(); renderToasts();
    if (pressing) return;
    if (visible('task')) renderTask();
    if (visible('mem')) renderMem();
    if (visible('shop')) renderShop();
    if (visible('sec')) renderSec();
    if (visible('sys')) renderSys();
    if (visible('help')) renderHelp();
    renderEvent();
  }

  /* ═══ 입력 ═══ */
  document.addEventListener('pointerdown', function (e) { if (e.target.closest('.win, #evbox')) pressing = true; });
  var unpress = function () { setTimeout(function () { pressing = false; }, 40); };
  document.addEventListener('pointerup', unpress); document.addEventListener('pointercancel', unpress);

  document.addEventListener('click', function (e) {
    var t = e.target, el;
    if ((el = t.closest('[data-wopen]'))) { openWin(el.getAttribute('data-wopen')); return; }
    if ((el = t.closest('[data-wtask]'))) {
      var id = el.getAttribute('data-wtask'), w = wins[id];
      if (w.el.hidden) openWin(id); else if (frontId === id && !isMobile()) closeWin(id); else raise(id);
      renderAll(); return;
    }
    if ((el = t.closest('[data-wclose]'))) { closeWin(el.getAttribute('data-wclose')); return; }
    if ((el = t.closest('[data-sched]'))) { OS.setSched(S, el.getAttribute('data-sched')); renderAll(); return; }
    if ((el = t.closest('[data-speed]'))) { S.speed = +el.getAttribute('data-speed'); renderAll(); return; }
    if ((el = t.closest('[data-act]'))) {
      var row = el.closest('.prow'); if (!row) return;
      var pid = +row.dataset.id;
      if (el.getAttribute('data-act') === 'boost') OS.boost(S, pid); else OS.kill(S, pid);
      renderAll(); return;
    }
    if ((el = t.closest('[data-buy]'))) {
      var uid = el.getAttribute('data-buy'), gain = OS.previewGain(S, uid);
      if (OS.buy(S, uid)) { if (gain > 0) flash('▲ +' + fmt(gain)); Save.save(S); cache.help = null; }
      renderAll(); return;
    }
    if ((el = t.closest('[data-skill]'))) { OS.Battle.skill(S, el.getAttribute('data-skill')); renderAll(); return; }
    if ((el = t.closest('[data-ans]'))) { OS.answer(S, +el.getAttribute('data-ans')); Save.save(S); renderAll(); return; }
    if (t.closest('[data-evclose]')) { S.lastEvent = null; renderAll(); return; }
    if ((el = t.closest('[data-act2]'))) {
      if (el.getAttribute('data-act2') === 'save') { Save.save(S); OS.say(S, '저장했습니다', 'good'); }
      else if (confirm('정말 모든 진행 상황을 초기화할까요?')) { Save.reset(); window.removeEventListener('beforeunload', persist); location.reload(); }
      renderAll();
    }
  });

  /* ═══ 시작 ═══ */
  function welcome() {
    Learn.modal('TyOS 커널 관리자에 오신 것을 환영합니다',
      '<ol class="tut"><li><b>작업 관리자</b>에 프로세스가 도착합니다. CPU 코어가 처리하면 💰 크레딧과 ★ 평판을 얻습니다. 마감을 넘기면 지각입니다.</li>' +
      '<li><b>커널 상점</b>에서 코어·RAM·스케줄러·보안을 업그레이드하세요. 각 항목 옆 <b>?</b> 를 누르면 실제 OS 개념을 배울 수 있습니다.</li>' +
      '<li><b>⚔ OS 전투력</b>은 이론 성능 × 실제 효율입니다. 구성이 좋아도 비효율적으로 돌아가면 점수가 떨어집니다.</li>' +
      '<li>가끔 <b>사고 이벤트</b>(경쟁 상태·교착·IPC…)가 터집니다. 알맞은 해법을 고르면 보상!</li>' +
      '<li>🦠 <b>악성코드</b>가 침입하면 <b>보안 센터</b>에서 전투가 벌어집니다. 처치하면 보상과 영구 강화 재료를 얻습니다.</li></ol>' +
      '<button class="btn good" data-mclose="1">시작하기</button>');
  }

  function persist() { Save.save(S); }
  window.addEventListener('beforeunload', persist);
  document.addEventListener('visibilitychange', function () { if (document.hidden) persist(); });

  buildWins();
  raise('task');
  if (isMobile()) { wins.mem.el.hidden = true; }
  if (loaded.fresh) welcome();
  else if (loaded.offlineGain > 0) OS.say(S, '자리를 비운 ' + Math.round(loaded.offlineSec / 60) + '분 동안 백그라운드 처리로 +' + fmt(loaded.offlineGain) + ' 💰', 'good');

  /* 메인 루프: 실제 시간 → 게임 틱 */
  var last = Date.now(), acc = 0, saveAt = 0;
  setInterval(function () {
    var now = Date.now(), dt = now - last; last = now;
    acc += Math.min(dt, 5000) * S.speed;
    var n = 0;
    while (acc >= OSD.TICK * 1000 && n < 80) { OS.tick(S); acc -= OSD.TICK * 1000; n++; }
    if (n > 0) renderAll();
    saveAt += dt; if (saveAt > 8000) { saveAt = 0; persist(); }
  }, 100);

  S.metrics = OS.metrics(S);
  if (!S.power) S.power = OS.theory(S) * (0.5 + S.metrics.eff);
  renderAll();

  window.__os = { S: S, OS: OS, Learn: Learn };   // 디버깅용
})();
