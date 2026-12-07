'use strict';
/* 운영체제 타이쿤 — 데스크톱 UI (창·작업표시줄·이벤트·루프) — 단순화판 */
Save.boot().then(function (loaded) {
  var esc = Learn.esc;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var fmt = function (n) { return Math.round(n).toLocaleString('ko-KR'); };
  var mobileMQ = window.matchMedia('(max-width: 760px)');

  var S = loaded.S;
  Learn.init(S, function () { cache.help = null; });

  var CORE = { task: 1, shop: 1, sec: 1 };      // 작업표시줄에 항상 보이는 창
  var WINS = [
    { id: 'task', title: '작업 관리자', icon: '📊', q: 'process', x: 60, y: 12, w: 480, h: 440, open: true },
    { id: 'shop', title: '커널 상점', icon: '🛒', q: 'critical', x: 330, y: 40, w: 440, h: 500, open: false },
    { id: 'sec', title: '보안 센터', icon: '🛡️', q: 'malware', x: 180, y: 30, w: 400, h: 480, open: false },
    { id: 'ctr', title: '계약', icon: '📜', q: null, x: 200, y: 50, w: 400, h: 460, open: false },
    { id: 'mem', title: '리소스 모니터', icon: '📈', q: 'paging', x: 500, y: 60, w: 400, h: 440, open: false },
    { id: 'sys', title: '시스템 정보', icon: '⚔️', q: null, x: 250, y: 30, w: 380, h: 440, open: false },
    { id: 'help', title: '도움말', icon: '❓', q: null, x: 140, y: 40, w: 420, h: 460, open: false }
  ];
  var TABS = [['hw', '하드웨어'], ['sch', '스케줄러'], ['mem', '메모리'], ['fs', '저장소'], ['sec', '보안'], ['ext', '운영'], ['etc', '기타']];
  var TAB_OF = { '하드웨어': 'hw', '스케줄러': 'sch', '메모리': 'mem', '저장소': 'fs', '보안': 'sec', '운영': 'ext', '동기화·IPC': 'etc', '영구 (보안 코어)': 'etc' };
  var MAX_ROWS = 8;
  var MOD = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘' : 'Win';

  var wins = {}, cache = {}, zTop = 10, frontId = null, press = null;   // press: 지금 누르고 있는 요소 { el, t }
  var ui = { seen: {}, rtab: 'mem', tab: 'hw', fold: false, dex: false, rec: false, open: {}, dd: false };

  /* 누르고 있는 요소가 들어 있는 컨테이너만 교체를 미룬다(교체되면 click이 유실됨). 나머지 화면은 계속 갱신 */
  function setHTML(key, el, html) {
    if (cache[key] === html) return;
    if (press) {
      if (Date.now() - press.t > 2500 || !press.el.isConnected) press = null;       // 해제 누락 안전장치
      else if (el.contains(press.el)) return;
    }
    cache[key] = html; el.innerHTML = html;
  }
  function R() { return OS.R(S); }
  function sg(n) { n = Math.round(n / 10) * 10; return (n >= 0 ? '+' : '') + fmt(n); }

  /* ═══ 창 시스템 ═══ */
  function buildWins() {
    var host = $('#wins'), tbw = $('#tbWins');
    WINS.forEach(function (d) {
      var el = document.createElement('div');
      el.className = 'win'; el.id = 'w-' + d.id; el.hidden = !d.open;
      applyGeo(el, d);
      if (S.geo && S.geo[d.id]) applyGeo(el, S.geo[d.id]);
      el.innerHTML = '<div class="tb"><span class="ti">' + d.icon + ' ' + d.title + '</span><span class="tbtn">' +
        (d.q ? '<button data-learn="' + d.q + '" title="개념 설명">?</button>' : '') +
        '<button data-wmax="' + d.id + '" data-tip="최대화/복원 — ' + MOD + '+방향키로 정렬 (자세히: ' + 'TyOS 메뉴 ▸ 창 단축키)" aria-label="최대화">▢</button>' +
        '<button data-wclose="' + d.id + '" aria-label="닫기">✕</button></span></div><div class="wbody"></div>' +
        ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map(function (k) { return '<i class="rz rz-' + k + '" data-dir="' + k + '"></i>'; }).join('');
      host.appendChild(el);
      wins[d.id] = { d: d, el: el, body: el.querySelector('.wbody'), tb: el.querySelector('.tb') };

      var tw = document.createElement('button');
      tw.className = 'tw'; tw.setAttribute('data-wtask', d.id);
      tw.innerHTML = d.icon + '<span class="tn"> ' + d.title + '</span><span class="alert" hidden></span>';
      tbw.appendChild(tw);

      el.addEventListener('pointerdown', function () { raise(d.id); }, true);
      var g = S.geo && S.geo[d.id];
      if (g && g.snap && SNAP_NEXT[g.snap]) { wins[d.id].snap = g.snap; wins[d.id].prev = g.prev ? { x: g.prev.x * Z, y: g.prev.y * Z, w: g.prev.w * Z, h: g.prev.h * Z } : null; setRect(wins[d.id], snapRect(g.snap)); markSnap(wins[d.id]); }
      initDrag(d.id);
      initResize(d.id);
    });
    wins.task.body.innerHTML =
      '<div class="cores" id="coresRow"></div>' +
      '<div class="tool"><span class="lbl" data-tipc="fcfs">스케줄러</span><span id="schedSelBox"></span>' + Learn.qbtn('fcfs') +
      '<span class="sp"></span><button class="btn" id="speedBtn" data-tip="게임 속도">×1</button></div>' +
      '<div id="plist" class="sunk"></div>';
    wins.help.body.innerHTML =
      '<input class="search" id="helpQ" placeholder="개념 검색 (예: 뮤텍스, 파이프, 스래싱)" aria-label="개념 검색">' +
      '<p class="muted" id="helpCnt"></p><div id="helpList"></div>';
    $('#helpQ').addEventListener('input', function () { $('#helpList').innerHTML = Learn.listHTML(this.value); });
    buildMenu();
  }

  function buildMenu() {
    $('#startMenu').innerHTML = WINS.map(function (d) {
      return '<button data-wopen="' + d.id + '">' + d.icon + ' ' + d.title + '</button>';
    }).join('') + '<hr><button data-keys="1">⌨ 창 단축키</button><button data-learn="process">📖 OS 기초 개념</button>';
  }

  function isMobile() { return mobileMQ.matches; }

  function raise(id) {
    var w = wins[id]; if (!w) return;
    w.el.style.zIndex = ++zTop; frontId = id;
    if (zTop > 1200) {   // 이벤트 카드(1500)보다 아래로 유지
      var order = Object.keys(wins).sort(function (a, b) { return (+wins[a].el.style.zIndex || 0) - (+wins[b].el.style.zIndex || 0); });
      order.forEach(function (k, i) { wins[k].el.style.zIndex = 10 + i; }); zTop = 10 + order.length;
      w.el.style.zIndex = ++zTop;
    }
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
  /* ── 창 크기·위치 (저장됨) ── */
  var MIN_W = 260, MIN_H = 160;   // 현재 배율이 곱해진 px (applyZoom에서 갱신)
  /* ── 화면 배율 (최대 1.5배): 자동 = 화면 너비에 비례, 직접 선택도 가능 ── */
  var Z = 1;
  function curZ() {
    if (isMobile()) return 1;
    return S.zoom === 'auto' ? Math.min(1.5, Math.max(1, Math.round(innerWidth / 800 * 20) / 20)) : +S.zoom;
  }
  function applyZoom(z, rescale) {
    var ratio = z / Z;
    Z = z; MIN_W = 260 * Z; MIN_H = 160 * Z; SNAP_T = 8 * Z; SNAP_CORNER = 70 * Z;
    document.documentElement.style.setProperty('--z', Z);
    if (!rescale) return;
    Object.keys(wins).forEach(function (id) {
      var w = wins[id];
      if (w.snap) setRect(w, snapRect(w.snap));
      else { var r = rectOf(w); applyGeoPx(w.el, { x: r.x * ratio, y: r.y * ratio, w: r.w * ratio, h: r.h * ratio }); }
      if (w.prev) w.prev = { x: w.prev.x * ratio, y: w.prev.y * ratio, w: w.prev.w * ratio, h: w.prev.h * ratio };
      saveGeo(id);
    });
    cache.w_sys = null; renderAll();
  }
  var zt = null;
  window.addEventListener('resize', function () {
    clearTimeout(zt);
    zt = setTimeout(function () { var z = curZ(); if (z !== Z) applyZoom(z, true); }, 150);
  });
  function deskSize() { var d = $('#desk'); return { w: d.clientWidth, h: d.clientHeight }; }
  /* 저장·기본 지오메트리는 배율 1 기준 단위. 화면에 적용할 때 Z를 곱한다 */
  function applyGeo(el, g) {
    applyGeoPx(el, { x: g.x * Z, y: g.y * Z, w: g.w * Z, h: g.h * Z });
  }
  function applyGeoPx(el, g) {
    var D = deskSize(), n = function (v, f) { return typeof v === 'number' && isFinite(v) ? v : f; };
    var w = Math.min(D.w, Math.max(MIN_W, n(g.w, 400))), h = Math.min(D.h, Math.max(MIN_H, n(g.h, 400)));
    var x = Math.min(D.w - w, Math.max(0, n(g.x, 0))), y = Math.min(D.h - h, Math.max(0, n(g.y, 0)));
    el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.width = w + 'px'; el.style.height = h + 'px';
  }
  function saveGeo(id) {
    var el = wins[id].el;
    var w = wins[id];
    var u = function (r) { return r ? { x: r.x / Z, y: r.y / Z, w: r.w / Z, h: r.h / Z } : null; };
    S.geo[id] = { x: el.offsetLeft / Z, y: el.offsetTop / Z, w: el.offsetWidth / Z, h: el.offsetHeight / Z, snap: w.snap || null, prev: u(w.prev) };
    Save.save(S);
  }
  function initResize(id) {
    var w = wins[id], st = null;
    Array.prototype.forEach.call(w.el.querySelectorAll('.rz'), function (h) {
      h.addEventListener('pointerdown', function (e) {
        if (isMobile()) return;
        e.preventDefault(); e.stopPropagation(); raise(id);
        w.snap = null; w.prev = null; markSnap(w);
        st = { dir: h.getAttribute('data-dir'), sx: e.clientX, sy: e.clientY, x: w.el.offsetLeft, y: w.el.offsetTop, w: w.el.offsetWidth, h: w.el.offsetHeight };
        h.setPointerCapture(e.pointerId);
      });
      h.addEventListener('pointermove', function (e) {
        if (!st) return;
        var D = deskSize(), dx = e.clientX - st.sx, dy = e.clientY - st.sy, d = st.dir;
        var x = st.x, y = st.y, nw = st.w, nh = st.h;
        if (d.indexOf('e') >= 0) nw = Math.min(D.w - st.x, Math.max(MIN_W, st.w + dx));
        if (d.indexOf('s') >= 0) nh = Math.min(D.h - st.y, Math.max(MIN_H, st.h + dy));
        if (d.indexOf('w') >= 0) { var right = st.x + st.w; x = Math.min(right - MIN_W, Math.max(0, st.x + dx)); nw = right - x; }
        if (d.indexOf('n') >= 0) { var bottom = st.y + st.h; y = Math.min(bottom - MIN_H, Math.max(0, st.y + dy)); nh = bottom - y; }
        w.el.style.left = x + 'px'; w.el.style.top = y + 'px'; w.el.style.width = nw + 'px'; w.el.style.height = nh + 'px';
      });
      var end = function () { if (!st) return; st = null; saveGeo(id); renderAll(); hintSnap(); };
      h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end);
    });
  }

  /* ── 창 정렬(스냅): Win/⌘/Ctrl+Alt + 방향키, 화면 가장자리로 끌기, 제목줄 더블클릭 ── */
  var SNAP_T = 8, SNAP_CORNER = 70;   // 배율 적용값
  function snapRect(st) {
    var D = deskSize(), hw = Math.floor(D.w / 2), hh = Math.floor(D.h / 2);
    return {
      l: { x: 0, y: 0, w: hw, h: D.h }, r: { x: hw, y: 0, w: D.w - hw, h: D.h }, max: { x: 0, y: 0, w: D.w, h: D.h },
      tl: { x: 0, y: 0, w: hw, h: hh }, tr: { x: hw, y: 0, w: D.w - hw, h: hh },
      bl: { x: 0, y: hh, w: hw, h: D.h - hh }, br: { x: hw, y: hh, w: D.w - hw, h: D.h - hh }
    }[st];
  }
  function rectOf(w) { return { x: w.el.offsetLeft, y: w.el.offsetTop, w: w.el.offsetWidth, h: w.el.offsetHeight }; }
  function setRect(w, r) {
    w.el.style.left = r.x + 'px'; w.el.style.top = r.y + 'px'; w.el.style.width = r.w + 'px'; w.el.style.height = r.h + 'px';
  }
  function applySnap(id, st) {
    var w = wins[id];
    if (!w || w.el.hidden) return;
    if (st === null) { if (w.prev) applyGeoPx(w.el, w.prev); w.snap = null; w.prev = null; }
    else { if (!w.snap) w.prev = rectOf(w); setRect(w, snapRect(st)); w.snap = st; }
    markSnap(w);
    saveGeo(id); renderAll();
  }
  function markSnap(w) {   // 오른쪽 위를 차지하는 정렬 창은 제목줄 버튼이 전투력 배지에 가리지 않게 비움
    w.el.classList.toggle('snapped', !!w.snap);
    w.el.classList.toggle('snap-tr', ['r', 'tr', 'max'].indexOf(w.snap) >= 0);
  }
  var SNAP_NEXT = {   // [현재 상태][키] → 다음 상태 (윈도우 11 방식)
    '': { Left: 'l', Right: 'r', Up: 'max', Down: '' },
    l: { Left: 'l', Right: '', Up: 'tl', Down: 'bl' }, r: { Left: '', Right: 'r', Up: 'tr', Down: 'br' },
    max: { Left: 'l', Right: 'r', Up: 'max', Down: '' },
    tl: { Left: 'tl', Right: 'tr', Up: 'max', Down: 'l' }, tr: { Left: 'tl', Right: 'tr', Up: 'max', Down: 'r' },
    bl: { Left: 'bl', Right: 'br', Up: 'l', Down: 'bl' }, br: { Left: 'bl', Right: 'br', Up: 'r', Down: 'br' }
  };
  function snapKey(dir) {
    var id = frontId, w = id && wins[id];
    if (!w || w.el.hidden || isMobile()) return false;
    var nx = SNAP_NEXT[w.snap || ''][dir];
    applySnap(id, nx === '' ? null : nx);
    return true;
  }
  document.addEventListener('keydown', function (e) {
    var dir = { ArrowLeft: 'Left', ArrowRight: 'Right', ArrowUp: 'Up', ArrowDown: 'Down' }[e.key];
    if (!dir || !(e.metaKey || (e.ctrlKey && e.altKey)) || e.shiftKey) return;
    if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
    if (!$('#modalRoot').hidden) return;
    if (snapKey(dir)) e.preventDefault();
  });
  function keysModal() {
    var k = function (s) { return '<kbd>' + s + '</kbd>'; }, m = k(MOD), alt = k('Ctrl') + '+' + k('Alt');
    var rows = [
      [m + '+' + k('←') + ' / ' + k('→'), '앞에 있는 창을 왼쪽 / 오른쪽 절반으로'],
      [m + '+' + k('↑'), '위쪽 사분면 → 최대화 (반분할 상태에서 누르면 위 ¼)'],
      [m + '+' + k('↓'), '복원 (반분할·최대화 → 원래 크기), 반분할에서는 아래 ¼'],
      [alt + '+방향키', MOD + '+방향키가 OS·브라우저에 가로채일 때 쓰는 대체 조합'],
      ['제목줄을 가장자리로 끌기', '왼쪽·오른쪽 끝 = 절반, 위쪽 끝 = 최대화, 모서리 = ¼ (놓기 전에 미리보기)'],
      ['제목줄 더블클릭 · ▢ 버튼', '최대화 / 복원'],
      ['가장자리·모서리 끌기', '창 크기 조절 (크기와 위치는 저장됨)']
    ];
    Learn.modal('창 단축키', '<table class="keys">' + rows.map(function (r) { return '<tr><th>' + r[0] + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>' +
      '<p class="muted">모바일에서는 창이 항상 전체 화면이라 정렬 기능을 쓰지 않습니다.</p>');
  }
  function hintSnap() {   // 창을 처음 옮기거나 조절할 때 한 번만 안내
    if (isMobile() || S.hints.snap) return;
    S.hints.snap = 1;
    OS.say(S, '💡 ' + MOD + '+방향키로도 창을 정렬할 수 있어요 (TyOS ▸ 창 단축키)', 'info');
    Save.save(S); renderAll();
  }
  function toggleMax(id) { applySnap(id, wins[id].snap === 'max' ? null : 'max'); }

  function snapZone(x, y) {      // 끌고 있는 포인터 위치 → 스냅 상태
    var D = deskSize();
    if (x <= SNAP_T) return y <= SNAP_CORNER ? 'tl' : y >= D.h - SNAP_CORNER ? 'bl' : 'l';
    if (x >= D.w - SNAP_T) return y <= SNAP_CORNER ? 'tr' : y >= D.h - SNAP_CORNER ? 'br' : 'r';
    if (y <= SNAP_T) return 'max';
    return null;
  }
  function showPreview(st) {
    var pv = $('#snapPrev');
    if (!st) { pv.hidden = true; return; }
    var r = snapRect(st);
    pv.style.left = r.x + 'px'; pv.style.top = r.y + 'px'; pv.style.width = r.w + 'px'; pv.style.height = r.h + 'px'; pv.hidden = false;
  }

  function initDrag(id) {
    var w = wins[id], sx, sy, ox, oy, on = false, zone = null, moved = false;
    w.snap = w.snap || null; w.prev = w.prev || null;
    w.tb.addEventListener('pointerdown', function (e) {
      if (isMobile() || e.target.closest('button')) return;
      on = true; moved = false; zone = null; sx = e.clientX; sy = e.clientY; ox = w.el.offsetLeft; oy = w.el.offsetTop;
      w.tb.setPointerCapture(e.pointerId);
    });
    w.tb.addEventListener('pointermove', function (e) {
      if (!on) return;
      if (!moved && Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) < 4) return;
      moved = true;
      var D = deskSize();
      if (w.snap) {          // 정렬된 창을 끌면 원래 크기로 복원하며 포인터를 따라감
        var pr = w.prev || { w: 420, h: 380 }, fx = (e.clientX - w.el.offsetLeft) / w.el.offsetWidth;
        w.snap = null; w.prev = null; markSnap(w);
        setRect(w, { x: Math.round(e.clientX - pr.w * fx), y: 0, w: pr.w, h: pr.h });
        ox = w.el.offsetLeft; oy = 0; sx = e.clientX; sy = e.clientY;
      }
      var nx = Math.max(-w.el.offsetWidth + 80, Math.min(D.w - 80, ox + e.clientX - sx));
      var ny = Math.max(0, Math.min(D.h - 30, oy + e.clientY - sy));
      w.el.style.left = nx + 'px'; w.el.style.top = ny + 'px';
      zone = snapZone(e.clientX, e.clientY); showPreview(zone);
    });
    var end = function () {
      if (!on) return;
      on = false; showPreview(null);
      if (moved && zone) applySnap(id, zone); else if (moved) saveGeo(id);
      if (moved) hintSnap();
      zone = null;
    };
    w.tb.addEventListener('pointerup', end); w.tb.addEventListener('pointercancel', end);
    w.tb.addEventListener('dblclick', function (e) { if (!isMobile() && !e.target.closest('button')) toggleMax(id); });
  }

  /* ═══ 렌더러 ═══ */
  function renderBadge() {
    var g = OS.gradeOf(S.power);
    $('#bPow').textContent = fmt(S.power);
    $('#bGrade').textContent = g.g;
    $('#badge').style.color = g.c;
    setText($('#trCr'), '💰 ' + fmt(S.credits));
    setText($('#trRep'), '★ ' + S.rep);
    delta('#trCr', 'cr', S.credits);
    delta('#trRep', 'rep', S.rep);
    var tip = '평판 ★ ' + S.rep + ' — 클릭하면 시스템 정보에서 효과를 자세히 봅니다';
    if ($('#trRep').getAttribute('data-tip') !== tip) $('#trRep').setAttribute('data-tip', tip);
  }
  /* 자원 증감 표시: 숫자 위로 +N / -N 이 떠오르고 항목이 잠깐 반짝임 */
  function setText(el, txt) {   // 떠오르는 +N 요소를 지우지 않도록 텍스트 노드만 갱신
    var n = el.firstChild;
    if (n && n.nodeType === 3) { if (n.nodeValue !== txt) n.nodeValue = txt; } else el.insertBefore(document.createTextNode(txt), el.firstChild);
  }
  var lastRes = {};
  function delta(sel, key, val) {
    var prev = lastRes[key]; lastRes[key] = val;
    if (prev === undefined) return;
    var d = Math.round(val - prev);
    if (!d) return;
    var host = $(sel);
    host.classList.remove('pulse-up', 'pulse-down'); void host.offsetWidth;
    host.classList.add(d > 0 ? 'pulse-up' : 'pulse-down');
    var fl = document.createElement('span');
    fl.className = 'fl ' + (d > 0 ? 'up' : 'down');
    fl.textContent = (d > 0 ? '+' : '−') + fmt(Math.abs(d));
    host.appendChild(fl);
    while (host.querySelectorAll('.fl').length > 3) host.querySelector('.fl').remove();
    setTimeout(function () { fl.remove(); }, 1300);
  }
  function flash(txt) {
    var f = $('#bFlash'); f.textContent = txt; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
  }

  function renderTaskbar() {
    Object.keys(wins).forEach(function (id) {
      var w = wins[id], tw = $('[data-wtask="' + id + '"]');
      tw.hidden = !CORE[id] && w.el.hidden;
      tw.classList.toggle('act', !w.el.hidden && frontId === id);
    });
    $('[data-wtask="sec"] .alert').hidden = !S.battle;
    var gg = S.goals || {}; $('[data-wtask="ctr"] .alert').hidden = !(gg.offers && gg.offers.length && !gg.active);
    var mk = gg.market, mel = $('#trMk');
    mel.hidden = !mk;
    if (mk) { var md = OS.Goals.MARKET[mk.id], left = Math.max(0, Math.ceil((mk.until - S.t) / 2)); setText(mel, md.icon + ' ' + md.name + ' ' + Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2)); mel.setAttribute('data-tip', md.desc); }
  }

  function renderTask() {
    var r = R(), run = S.procs.filter(function (p) { return p.running; }), h = '', i;
    var byCore = {};
    run.forEach(function (q) { if (q.core != null) byCore[q.core] = q; });
    for (i = 0; i < r.slots; i++) {
      var p = byCore[i], th = i >= r.cores, lb = th ? '스레드 ' + (i - r.cores + 1) : 'CPU ' + (i + 1);
      h += p ? '<div class="core on' + (th ? ' thr' : '') + (p.swapped ? ' sw' : '') + '"><span class="cn">' + p.icon + ' ' + esc(p.name) + '</span><span class="cn">' + lb + (p.swapped ? ' · 스왑' : '') + '</span><i style="width:' + Math.round((1 - p.rem / p.cpu) * 100) + '%"></i></div>'
              : '<div class="core' + (th ? ' thr' : '') + '"><span class="cn">💤 유휴</span><span class="cn">' + lb + '</span></div>';
    }
    setHTML('cores', $('#coresRow'), h);

    /* 스케줄러 드롭다운 (보유한 것만) */
    var opts = Object.keys(OSD.SCHEDS).filter(function (k) { return k === 'fcfs' || S.up['sched_' + k]; });
    var one = opts.length < 2, open = ui.dd && !one;
    var sb = '<div class="dd"><button class="btn dd-btn" data-dd="1" aria-haspopup="listbox" aria-expanded="' + open + '"' +
      (one ? ' disabled data-tip="커널 상점에서 새 스케줄러를 해금하세요"' : '') + '><span>' + OSD.SCHEDS[S.sched].name + '</span><i>▾</i></button>' +
      (open ? '<div class="dd-list" role="listbox">' + opts.map(function (k) {
        var d = OSD.SCHEDS[k], cur = S.sched === k;
        return '<button class="dd-opt' + (cur ? ' on' : '') + '" role="option" aria-selected="' + cur + '" data-sched="' + k + '" data-tip="' + esc(d.desc) + '">' +
          '<span>' + (cur ? '✔ ' : '') + d.name + '</span>' + (cur ? '' : '<small>' + sg(OS.schedGain(S, k)) + '</small>') + '</button>';
      }).join('') + '</div>' : '') + '</div>' +
      '<button class="btn gear" data-schedcfg="1" aria-label="스케줄러 고급 설정"' + (S.up.sched_adv ? ' data-tip="스케줄러 고급 설정 (⚠ 이해도가 높은 사람에게만 권장)"' : ' disabled data-tip="커널 상점 → 스케줄러 → 고급 설정을 구매하면 열립니다"') + '>⚙</button>';
    setHTML('sched', $('#schedSelBox'), sb);
    var sbtn = $('#speedBtn'), locked = OS.maxSpeed(S) <= 1;
    if (locked && S.speed !== 1) S.speed = 1;
    sbtn.textContent = '×' + S.speed; sbtn.disabled = locked;
    sbtn.setAttribute('data-tip', locked ? '게임 속도 — 커널 재설치 후 레거시 상점의 「시간 가속」으로 해금' : '게임 속도 (최대 ×' + OS.maxSpeed(S) + ')');

    /* 프로세스: 마감 임박 순 최대 8행 */
    var sorted = S.procs.slice().sort(function (a, b) { return a.dl - b.dl; });
    var show = ui.plAll ? sorted : sorted.slice(0, MAX_ROWS), hidden = sorted.length - show.length, ph = '';
    show.forEach(function (p) {
      var state = p.blocked ? '메모리 부족' : p.dblk ? '디스크 부족' : p.swapped ? '스왑' : p.running ? '실행' : '대기';
      var cls = 'prow' + (p.running ? ' run' : '') + (p.swapped ? ' swap' : '') + (p.late ? ' late' : '') + (p.blocked ? ' blk' : '') + (ui.open[p.id] ? ' x' : '');
      var left = Math.round((p.dl - S.t) * OSD.TICK);
      ph += '<div class="' + cls + '" data-prow="' + p.id + '"><span class="pn">' + p.icon + ' ' + esc(p.name) + '<small>' + state + '</small></span>' +
        '<div class="bar"><i style="width:' + Math.round((1 - Math.max(0, p.rem) / p.cpu) * 100) + '%"></i></div>' +
        '<span class="pd' + (p.late ? ' late' : '') + '">' + (p.late ? '지각' : left + '초') + '</span><span class="more">' + (ui.open[p.id] ? '▴' : '▾') + '</span>' +
        (ui.open[p.id] ? '<div class="pex">RAM ' + p.mem + '칸<button class="btn" data-act="boost" data-pid="' + p.id + '">' + (p.prio ? '★'.repeat(p.prio) : '☆') + ' 우선순위</button><button class="btn" data-act="kill" data-pid="' + p.id + '">종료</button></div>' : '') +
        '</div>';
    });
    if (hidden > 0) ph += '<button class="btn more-line" data-plall="1">▸ 외 ' + hidden + '개 대기 중 — 모두 보기</button>';
    else if (ui.plAll && sorted.length > MAX_ROWS) ph += '<button class="btn more-line" data-plall="1">▾ 접기 (' + MAX_ROWS + '개만 보기)</button>';
    if (!show.length) ph = '<div class="empty">실행 중인 프로세스가 없습니다…</div>';
    setHTML('plist', $('#plist'), ph);
  }

  /* ── 리소스 모니터: 자원별로 어떤 프로세스가 얼마나 쓰는지 ── */
  function pstate(p) { return p.running ? '실행' : p.blocked ? '메모리 대기' : p.dblk ? '디스크 대기' : p.swapped ? '스왑' : p.late ? '지각' : '대기'; }
  function pcls(p) { return p.running ? 'ok' : (p.blocked || p.dblk || p.late) ? 'bad' : p.swapped ? 'warn' : ''; }
  function pname(p) { return p.icon + ' ' + esc(p.name); }
  function prow(p, right, bar) {
    return '<div class="rrow"><span class="rn">' + pname(p) + '</span>' + (bar != null ? '<div class="meter"><i style="width:' + Math.round(bar * 100) + '%"></i></div>' : '<span></span>') + '<b class="' + pcls(p) + '">' + right + '</b></div>';
  }
  function renderMemTab(r) {
    var ms = OS.memStat(S, r), o = ms.occ, byId = {}, h = '', i;
    S.procs.forEach(function (p) { byId[p.id] = p; });
    for (i = 0; i < r.ramBase; i++) {
      if (i >= r.ram && !o[i]) { h += '<div class="mc lock" data-tip="웜이 점유한 RAM">✖</div>'; continue; }
      var p = o[i] ? byId[o[i]] : null;
      h += p ? '<div class="mc used" style="background:hsl(' + ((p.id * 47) % 360) + ',55%,38%);color:#fff" data-tip="' + esc(p.name) + ' (' + p.mem + '칸)">' + (p.slots[0] === i ? p.icon : '') + '</div>' : '<div class="mc"></div>';
    }
    var used = r.ram - ms.free;
    var warn = ms.blocked ? '⚠ RAM이 모자라 대기 중인 프로세스가 있습니다. RAM 증설이나 가상 메모리를 고려하세요.' :
      ms.frag > 0.3 ? '⚠ 빈 칸이 조각났습니다. 페이징을 도입하면 해결됩니다.' : '✔ 메모리 상태가 양호합니다.';
    var list = S.procs.filter(function (q) { return q.slots || q.swapped || q.blocked; }).sort(function (a, b) { return b.mem - a.mem; }).slice(0, 10);
    return '<div class="memgrid">' + h + '</div>' +
      '<div class="line' + (ms.blocked || ms.frag > 0.3 ? ' warn' : '') + '">' + warn + '</div>' +
      stat('RAM 사용', used + ' / ' + r.ram + '칸') +
      stat('<span data-tipc="frag">단편화</span>', r.paging ? '없음 (페이징)' : Math.round(ms.frag * 100) + '%', ms.frag > 0.3 ? 'bad' : 'ok') +
      (r.vmem ? stat('<span data-tipc="vmem">스왑 중</span>', ms.swapped + '개', ms.swapped ? 'bad' : '') : stat('대기', ms.blocked + '개', ms.blocked ? 'bad' : 'ok')) +
      '<h5>RAM 점유 프로세스</h5>' + (list.length ? list.map(function (q) { return prow(q, q.slots ? q.mem + '칸' : q.swapped ? '스왑 ' + q.mem + '칸' : '대기 ' + q.mem + '칸', q.mem / Math.max(1, r.ram)); }).join('') : '<div class="empty">메모리를 쓰는 프로세스가 없습니다</div>');
  }
  function renderCpuTab(r) {
    var run = S.procs.filter(function (q) { return q.running; }), byCore = {}, cu = S.coreUse || [], h = '', i;
    run.forEach(function (q) { if (q.core != null) byCore[q.core] = q; });
    for (i = 0; i < r.slots; i++) {
      var q = byCore[i], th = i >= r.cores, use = cu[i] || 0;
      h += '<div class="rrow"><span class="rn">' + (th ? '스레드 ' + (i - r.cores + 1) : 'CPU ' + (i + 1)) + ' <small>' + (q ? pname(q) : '💤 유휴') + '</small></span><div class="meter"><i style="width:' + Math.round(use * 100) + '%"></i></div><b>' + Math.round(use * 100) + '%</b></div>';
    }
    var share = S.procs.filter(function (q) { return q.ran > 0; }).map(function (q) { return { q: q, v: Math.min(1, q.ran / Math.max(1, S.t - q.arrive)) }; })
      .sort(function (a, b) { return b.v - a.v; }).slice(0, 8);
    var m = S.metrics || OS.metrics(S);
    return '<h5>코어·스레드별 사용률 <small>(최근 10초)</small></h5>' + h +
      stat('<span data-tipc="ctxswitch">컨텍스트 스위칭 손실</span>', Math.round(r.csPen * 100) + '%', r.csPen > 0.3 ? 'bad' : '') +
      stat('가동률', Math.round(m.util * 100) + '%', m.util < 0.4 ? 'bad' : 'ok') +
      (r.threads ? stat('<span data-tipc="smt">SMT 스레드</span>', r.threads + '개 (함께 돌면 ×' + r.smtMul + ')') : '') +
      '<h5>프로세스별 CPU 점유율 <small>(도착 이후 실행 시간 비율)</small></h5>' +
      (share.length ? share.map(function (x) { return prow(x.q, Math.round(x.v * 100) + '%', x.v); }).join('') : '<div class="empty">아직 CPU를 쓴 프로세스가 없습니다</div>');
  }
  function renderDiskTab(r) {
    var h = '';
    if (r.fs) h += renderStorage(r);
    if (r.vmem) h += (r.fs ? '<h5>스왑 (가상 메모리)</h5>' : '') + renderSwap(r);
    return h;
  }
  function renderStorage(r) {
    var used = 0, cells = '', k = 0, held = S.procs.filter(function (q) { return q.dsk; }), wait = S.procs.filter(function (q) { return q.dblk; });
    held.forEach(function (q) {
      used += q.disk;
      for (var i = 0; i < q.disk; i++) cells += '<div class="mc used" style="background:hsl(' + ((q.id * 47) % 360) + ',55%,38%);color:#fff" data-tip="' + esc(q.name) + ' (' + q.disk + '칸)">' + (i === 0 ? q.icon : '') + '</div>';
      k += q.disk;
    });
    var free = Math.max(0, r.disk - k);
    for (var j = 0; j < free; j++) cells += '<div class="mc"></div>';
    for (var l = r.disk; l < r.diskCap; l++) cells += '<div class="mc lock" data-tip="악성코드가 점유한 디스크">✖</div>';
    var frag = S.fsFrag || 0, lost = r.diskCap - r.disk;
    var warn = lost > 0 ? '⚠ 악성코드 때문에 디스크 ' + lost + '칸을 쓸 수 없습니다.' : wait.length ? '⚠ 디스크가 모자라 대기 중인 작업이 있습니다. 디스크 증설을 고려하세요.' :
      frag > 0.5 ? '⚠ 조각화가 심해 디스크 작업이 느립니다. 조각 모음을 하세요.' : '✔ 저장소 상태가 양호합니다.';
    var cd = S.fsCd > 0, can = !cd && frag > 0.01;
    return '<div class="memgrid">' + cells + '</div>' +
      '<div class="line' + (lost > 0 || wait.length || frag > 0.5 ? ' warn' : '') + '">' + warn + '</div>' +
      stat('디스크 사용', used + ' / ' + r.disk + '칸', wait.length ? 'bad' : 'ok') +
      stat('<span data-tipc="defrag">조각화</span>', Math.round(frag * 100) + '%', frag > 0.5 ? 'bad' : frag > 0.25 ? 'warn' : 'ok') +
      stat('디스크 작업 속도', '×' + (1 - r.fsPen * frag).toFixed(2)) +
      stat('<span data-tipc="' + (r.inode ? 'inode' : 'fat') + '">파일 시스템</span>', r.inode ? 'ext (inode)' : 'FAT') +
      stat('<span data-tipc="journal">저널링</span>', r.journal ? '켜짐' : '없음', r.journal ? 'ok' : '') +
      stat('<span data-tipc="snapshot">스냅샷</span>', r.snap ? '켜짐' : '없음', r.snap ? 'ok' : '') +
      '<div class="rowb"><button class="btn' + (can ? ' good' : '') + '" data-defrag="1"' + (can ? '' : ' disabled') + '>🧹 조각 모음' + (cd ? ' (' + Math.ceil(S.fsCd * OSD.TICK) + '초)' : '') + '</button></div>' +
      '<h5>디스크 점유 프로세스</h5>' + (held.length ? held.sort(function (a, b) { return b.disk - a.disk; }).slice(0, 10).map(function (q) { return prow(q, q.disk + '칸', q.disk / Math.max(1, r.disk)); }).join('') : '<div class="empty">없음</div>') +
      (wait.length ? '<h5>디스크 대기 중</h5>' + wait.slice(0, 6).map(function (q) { return prow(q, '대기 ' + q.disk + '칸'); }).join('') : '');
  }
  function renderSwap(r) {
    var sw = S.procs.filter(function (q) { return q.swapped; }).sort(function (a, b) { return b.wait - a.wait; }).slice(0, 10), live = S.procs.length || 1;
    var warn = sw.length / live > 0.4 ? '⚠ 스왑 중인 프로세스가 많아요 (스래싱). RAM 증설이나 NVMe를 고려하세요.' : sw.length ? '디스크로 밀려난 프로세스가 있어요. 스왑 중에는 느리게 실행됩니다.' : '✔ 스왑이 필요 없을 만큼 RAM이 충분합니다.';
    return '<div class="line' + (sw.length / live > 0.4 ? ' warn' : '') + '">' + warn + '</div>' +
      stat('스왑 중 프로세스', sw.length + '개', sw.length ? 'bad' : 'ok') +
      stat('스왑 중 실행 속도', '×' + r.swapPen.toFixed(2)) +
      stat('<span data-tipc="replace">페이지 교체</span>', S.up.lru ? 'LRU' : '기본 (FIFO)') +
      stat('NVMe 스토리지', (S.up.nvme || 0) + ' / 3단계') +
      '<h5>스왑 중인 프로세스</h5>' + (sw.length ? sw.map(function (q) { return prow(q, q.mem + '칸 · 대기 ' + Math.round(q.wait * OSD.TICK) + '초'); }).join('') : '<div class="empty">없음</div>');
  }
  function renderGpuTab(r) {
    var heavy = S.procs.filter(function (q) { return q.heavy; }).sort(function (a, b) { return (b.running - a.running) || a.arrive - b.arrive; }).slice(0, 10), onGpu = heavy.filter(function (q) { return q.running; }).length;
    return '<div class="line">무거운 작업(렌더링·AI·VM 등)만 GPU의 가속을 받습니다. 일반 작업은 CPU로만 처리돼요.</div>' +
      stat('GPU 가속기', 'Lv ' + (S.up.gpu || 0) + ' / ' + OSD.UPS.filter(function (u) { return u.id === 'gpu'; })[0].max) +
      stat('가속 배율', '×' + r.gpu.toFixed(2), 'ok') +
      stat('GPU 사용 중', onGpu + '개 / 무거운 작업 ' + heavy.length + '개') +
      '<h5>무거운 프로세스</h5>' + (heavy.length ? heavy.map(function (q) { return prow(q, (q.running ? 'GPU 가속 ×' + r.gpu.toFixed(2) : pstate(q)), 1 - q.rem / q.cpu); }).join('') : '<div class="empty">무거운 작업이 없습니다</div>');
  }
  function renderTblTab(r) {
    var list = S.procs.slice().sort(function (a, b) { return a.dl - b.dl; }).slice(0, 12), n = S.procs.length;
    var warn = n >= r.qcap ? '⚠ 프로세스 테이블이 가득 찼어요. 새 요청은 버려지고 평판이 떨어집니다.' : n / r.qcap > 0.8 ? '⚠ 테이블이 거의 찼어요.' : '✔ 여유가 있습니다.';
    var cnt = { run: 0, wait: 0, swap: 0, blk: 0, late: 0 };
    S.procs.forEach(function (q) { if (q.running) cnt.run++; else if (q.blocked || q.dblk) cnt.blk++; else if (q.swapped) cnt.swap++; else cnt.wait++; if (q.late) cnt.late++; });
    return '<div class="line' + (n / r.qcap > 0.8 ? ' warn' : '') + '">' + warn + '</div>' +
      '<div class="rrow"><span class="rn">테이블 사용</span><div class="meter"><i style="width:' + Math.round(Math.min(1, n / r.qcap) * 100) + '%"></i></div><b>' + n + ' / ' + r.qcap + '</b></div>' +
      stat('실행 · 대기', cnt.run + ' · ' + cnt.wait) + stat('스왑 · 메모리 대기', cnt.swap + ' · ' + cnt.blk, cnt.blk ? 'bad' : '') + stat('마감 지남', cnt.late + '개', cnt.late ? 'bad' : 'ok') +
      '<h5>마감 임박 순</h5>' + (list.length ? list.map(function (q) { var left = Math.round((q.dl - S.t) * OSD.TICK); return prow(q, pstate(q) + ' · ' + (left >= 0 ? left + '초 남음' : '지각 ' + (-left) + '초')); }).join('') : '<div class="empty">프로세스가 없습니다</div>');
  }
  function renderMem() {
    var r = R(), tabs = [['mem', '메모리', 'paging'], ['cpu', 'CPU', r.threads ? 'smt' : 'ctxswitch']];
    if (r.vmem || r.fs) tabs.push(['dsk', r.vmem ? '스왑·디스크' : '저장소', r.fs ? 'fs_basic' : 'vmem']);
    if (S.up.gpu) tabs.push(['gpu', 'GPU', 'cache']);
    tabs.push(['tbl', '프로세스', 'process']);
    if (!tabs.some(function (t) { return t[0] === ui.rtab; })) ui.rtab = 'mem';
    var cur = tabs.filter(function (t) { return t[0] === ui.rtab; })[0];
    var body = ui.rtab === 'cpu' ? renderCpuTab(r) : ui.rtab === 'dsk' ? renderDiskTab(r) : ui.rtab === 'gpu' ? renderGpuTab(r) : ui.rtab === 'tbl' ? renderTblTab(r) : renderMemTab(r);
    var html = '<div class="tabs">' + tabs.map(function (t) { return '<button class="btn' + (ui.rtab === t[0] ? ' on' : '') + '" data-rtab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="rhead"><span>' + cur[1] + '</span>' + Learn.qbtn(cur[2]) + '</div>' + body;
    setHTML('w_mem', wins.mem.body, html);
  }
  function stat(a, b, cls) { return '<div class="stat"><span>' + a + '</span><b' + (cls ? ' class="' + cls + '"' : '') + '>' + b + '</b></div>'; }

  function renderShop() {
    var byTab = {}, buyable = {};
    var tabs = TABS.slice();
    tabs.push(['lg', '🔁 재설치']);
    tabs.forEach(function (t) { byTab[t[0]] = []; buyable[t[0]] = 0; });
    OSD.UPS.forEach(function (u) {
      var tab = TAB_OF[u.grp], l = OS.lv(S, u.id), maxed = l >= u.max, c = OS.canBuy(S, u.id);
      var locked = !maxed && !!OS.lockWhy(S, u);
      var it = { u: u, l: l, maxed: maxed, c: c, locked: locked, price: maxed ? 0 : OS.cost(S, u.id) };
      byTab[tab].push(it);
      if (c.ok) buyable[tab]++;
    });
    if (OS.canReinstall(S)) buyable.lg = 1;
    if (ui.tab === 'lg') { renderLegacy(tabs, buyable); return; }
    var h = '<div class="tabs">' + tabs.map(function (t) {
      return '<button class="btn' + (ui.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + (buyable[t[0]] ? '<i></i>' : '') + '</button>';
    }).join('') + '</div>';
    var items = byTab[ui.tab];
    var active = items.filter(function (x) { return !x.maxed && !x.locked; }).sort(function (a, b) { return (b.c.ok - a.c.ok) || (a.price - b.price); });
    var rest = items.filter(function (x) { return x.maxed || x.locked; });
    if (ui.tab === 'etc' && S.tokens > 0) h += '<div class="line">🧿 보유 보안 코어 ' + S.tokens + '</div>';
    h += active.map(shopRow).join('');
    if (!active.length) h += '<div class="empty">이 탭의 구매 가능한 항목을 모두 샀습니다 ✔</div>';
    if (rest.length) {
      h += '<button class="btn fold" data-fold="1">' + (ui.fold ? '▾' : '▸') + ' 잠금·완료 (' + rest.length + ')</button>';
      if (ui.fold) h += rest.map(shopRow).join('');
    }
    setHTML('w_shop', wins.shop.body, h);
  }
  function renderLegacy(tabs, buyable) {
    var h = '<div class="tabs">' + tabs.map(function (t) {
      return '<button class="btn' + (ui.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + (buyable && buyable[t[0]] ? '<i></i>' : '') + '</button>';
    }).join('') + '</div>';
    h += reinstallBlock();
    h += '<div class="line">🧬 보유 레거시 포인트 ' + S.lp + ' · 세대 ' + S.gen + '<br><small>재설치해도 유지되는 영구 업그레이드</small></div>';
    h += OSD.LEGACY.map(function (d) {
      var l = OS.lg(S, d.id), maxed = l >= d.max, c = d.cost(l), ok = !maxed && S.lp >= c;
      return '<div class="item' + (ok || maxed ? '' : ' locked') + '"><div class="ig">' + d.icon + '</div><div><div class="nm">' + esc(d.name) + ' <span class="lv">Lv ' + l + (d.max < 99 ? '/' + d.max : '') + '</span></div>' +
        '<div class="ds" title="' + esc(d.desc(l)) + '">' + esc(d.desc(l)) + '</div></div><div>' +
        (maxed ? '<button class="btn" disabled>MAX</button>' : '<button class="btn buy' + (ok ? ' good' : '') + '" data-lgbuy="' + d.id + '"' + (ok ? '' : ' disabled') + '>🧬 ' + c + '</button>') + '</div></div>';
    }).join('');
    setHTML('w_shop', wins.shop.body, h);
  }
  function shopRow(x) {
    var u = x.u, gain = !x.maxed && !x.locked ? OS.previewGain(S, u.id) : 0;
    var btn = x.maxed ? '<button class="btn" disabled>' + (u.max > 1 ? 'MAX' : '보유 ✔') + '</button>' :
      '<button class="btn buy' + (x.c.ok ? ' good' : '') + '" data-buy="' + u.id + '"' + (x.c.ok ? '' : ' disabled') + '>' + (u.tok ? '🧿 ' : '💰 ') + fmt(x.price) + '</button>';
    return '<div class="item' + (x.c.ok || x.maxed ? '' : ' locked') + '"><div class="ig">' + u.icon + '</div><div>' +
      '<div class="nm">' + esc(u.name) + (u.max > 1 ? ' <span class="lv">Lv ' + x.l + (u.max < 99 ? '/' + u.max : '') + '</span>' : '') + Learn.qbtn(u.concept) + '</div>' +
      '<div class="ds" title="' + esc(u.desc(x.l)) + '">' + (x.locked ? '🔒 ' + esc(OS.lockWhy(S, u)) : esc(u.desc(x.l))) + '</div>' +
      (gain > 0 ? '<div class="gain">⚔ ' + sg(gain) + '</div>' : '') + '</div><div>' + btn + '</div></div>';
  }

  function renderSec() {
    var h = '', b = S.battle, lb = S.lastBattle;
    if (lb && !b && (lb.t == null || S.t - lb.t >= OSD.BAL.battle.resultShow / OSD.TICK)) { S.lastBattle = lb = null; }   // 결과 알림은 일정 시간 뒤 사라짐
    if (lb && !b) {
      h += '<div class="res ' + (lb.win ? 'win' : 'lose') + '">' + lb.icon + ' ' + esc(lb.name) + (lb.win ? ' 처치! +' + fmt(lb.cr) + '💰 🧿' + lb.tok : ' 패배… -' + fmt(lb.loss) + '💰') + ' <button class="btn" data-lbclose="1" aria-label="닫기" style="float:right;padding:0 0.375rem">✕</button></div>';
    }
    if (b) {
      var e = OSD.ENEMIES[b.key], P = Math.round(S.power), ratio = P / (b.rec || e.rec);
      var cmp = ratio >= 1.15 ? 'adv' : ratio >= 0.85 ? 'even' : 'dis';
      h += '<div class="enemy"><div class="ei">' + e.icon + '</div><div><div class="en" data-tip="' + esc(e.desc) + '">' + esc(e.name) + Learn.qbtn(e.concept) + '</div>' +
        '<div class="mlabel"><span>적 HP</span><span>' + Math.max(0, Math.round(b.hp)) + ' / ' + b.maxhp + '</span></div><div class="meter hp"><i style="width:' + Math.max(0, b.hp / b.maxhp * 100) + '%"></i></div>' +
        '<div class="mlabel"><span>무결성</span><span>' + Math.max(0, Math.round(b.integ)) + ' / ' + b.maxInteg + '</span></div><div class="meter integ"><i style="width:' + Math.max(0, b.integ / b.maxInteg * 100) + '%"></i></div>' +
        (e.sp === 'encrypt' && b.timer > 0 ? '<div class="mlabel"><span>🔒 암호화까지</span><span>' + Math.ceil(b.timer * OSD.TICK) + '초</span></div><div class="meter tm"><i style="width:' + (b.timer / 90 * 100) + '%"></i></div>' : '') +
        '</div></div>';
      h += '<div class="power-cmp ' + cmp + '">위협 Lv ' + (b.lvl || 0) + ' · 권장 ' + fmt(b.rec || e.rec) + ' / 내 ' + fmt(P) + ' — ' + (cmp === 'adv' ? '유리' : cmp === 'even' ? '비등' : '불리') + '</div>';
      var sk = [['scan', '💉 백신 스캔', '큰 피해·정체 노출 (CPU 점유)', true], ['wall', '🧱 방화벽', '6초간 피해 감소', true],
        ['sand', '📦 샌드박스', '특수능력 봉쇄', !!S.up.sand], ['backup', '🗄️ 백업 복구', '무결성 회복', !!S.up.backup]].filter(function (s) { return s[3]; });
      h += '<div class="skills">' + sk.map(function (s) {
        var cd = b.cd[s[0]], max = OS.Battle.cdOf(S, s[0]);
        return '<button class="btn skill" data-skill="' + s[0] + '"' + (cd > 0 ? ' disabled' : '') + '><b>' + s[1] + '</b><small>' + s[2] + '</small>' +
          (cd > 0 ? '<span class="cdv" style="width:' + (cd / max * 100) + '%"></span>' : '') + '</button>';
      }).join('') + '</div>';
      h += '<div class="blog">' + (b.log.length ? b.log.slice(-2).map(esc).join('<br>') : '자동 공격 진행 중…') + '</div>';
    } else {
      var nv = OS.Battle.needsBoss(S);
      h += '<div class="line">🟢 감시 중 — 악성코드가 침입하면 전투가 시작됩니다.<br>☠ 위협 레벨 ' + (S.threat || 0) + ' (최고 ' + (S.threatBest || 0) + ') — 처치할수록 적과 보상이 커집니다.' + (nv ? '<br>⚠ ' + esc(OSD.ENEMIES[nv].name) + ' 처치 시 다음 OS 버전 해금' : '') + '</div>';
    }
    var known = Object.keys(S.dex).length;
    h += '<button class="btn fold" data-dex="1">' + (ui.dex ? '▾' : '▸') + ' 악성코드 도감 (' + known + '/' + Object.keys(OSD.ENEMIES).length + ')</button>';
    if (ui.dex) h += '<div class="dex" style="margin-top:6px">' + Object.keys(OSD.ENEMIES).map(function (k) {
      var e2 = OSD.ENEMIES[k], n = S.dex[k] || 0;
      return n ? '<div data-tip="' + esc(e2.desc + ' (권장 ' + e2.rec + ')') + '">' + e2.icon + ' ' + esc(e2.name) + ' ×' + n + '</div>' : '<div class="unk">❔ ??? (권장 ' + fmt(e2.rec) + ')</div>';
    }).join('') + '</div>';
    setHTML('w_sec', wins.sec.body, h);
  }

  function renderCtr() {
    var g = OS.Goals.init(S), h = '', a = g.active;
    if (g.market) { var md = OS.Goals.MARKET[g.market.id]; h += '<div class="line">' + md.icon + ' <b>' + esc(md.name) + '</b> — ' + esc(md.desc) + '</div>'; }
    else h += '<div class="line muted">시장 이벤트: 다음 이벤트를 기다리는 중…</div>';
    h += '<h5>진행 중인 계약</h5>';
    if (a) {
      var left = Math.max(0, Math.ceil((g.exp - S.t) / 2));
      h += '<div class="item"><div class="ig">' + OS.Goals.KIND_ICON[a.kind] + '</div><div><div class="nm">' + esc(a.text) + '</div>' +
        '<div class="mlabel"><span>진행</span><span>' + (a.kind === 'clean' ? Math.round(a.prog / 2) + ' / ' + Math.round(a.goal / 2) + '초' : a.prog + ' / ' + a.goal) + '</span></div><div class="meter"><i style="width:' + Math.round(a.prog / a.goal * 100) + '%"></i></div>' +
        '<div class="ds">보상 💰 ' + fmt(a.cr) + ' · 🧿 ' + a.tok + ' · 남은 ' + Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2) + '</div></div>' +
        '<div><button class="btn" data-cabandon="1">포기</button></div></div>';
    } else if (g.offers.length) {
      h += '<div class="muted" style="margin:4px 0">하나를 골라 수락하세요 (제한 시간 12분)</div>' + g.offers.map(function (o, i) {
        return '<div class="item"><div class="ig">' + OS.Goals.KIND_ICON[o.kind] + '</div><div><div class="nm">' + esc(o.text) + '</div>' +
          '<div class="ds">보상 💰 ' + fmt(o.cr) + ' · 🧿 ' + o.tok + '</div></div><div><button class="btn good" data-caccept="' + i + '">수락</button></div></div>';
      }).join('');
    } else h += '<div class="empty">다음 계약을 준비하는 중… (곧 도착합니다)</div>';
    h += '<div class="line muted">완료한 계약 ' + (g.done || 0) + '건</div>';
    setHTML('w_ctr', wins.ctr.body, h);
  }

  function reinstallBlock() {
    var req = OS.reinstallReq(S), ok = OS.canReinstall(S), gain = OS.reinstallGain(S);
    return '<div class="line rein">🔁 <b>커널 재설치</b>' + (S.gen ? ' · 세대 ' + S.gen : '') + ' · 🧬 ' + S.lp + ' LP<br><small>' +
      (ok ? '지금 재설치하면 레거시 포인트 +' + gain + ' (진행도·업그레이드 초기화, 영구 보너스는 유지)' : '필요 최고 전투력 ' + fmt(req) + ' (현재 ' + fmt(S.best) + ')') + '</small>' +
      '<div class="rowb"><button class="btn' + (ok ? ' good' : '') + '" data-reinstall="1"' + (ok ? '' : ' disabled') + '>🔁 재설치 (+' + gain + ' LP)</button></div></div>';
  }
  function reinstallModal() {
    Learn.modal('커널을 재설치할까요?', '<p>크레딧·업그레이드·OS 버전이 <b>처음 상태</b>로 돌아갑니다.</p><p>대신 <b>🧬 레거시 포인트 +' + OS.reinstallGain(S) + '</b>를 얻고, 세대가 올라갑니다. 레거시 업그레이드·도감·보안 코어·업적은 그대로 남습니다.</p>' +
      '<div class="rowb"><button class="btn good" data-reinstall-ok="1">재설치</button><button class="btn" data-mclose="1">취소</button></div>');
  }

  /* ── 스케줄러 고급 설정 ── */
  var ADV_WARN = '<p>⚠ <b>고급 설정은 필수가 아닙니다.</b></p><p>운영체제와 스케줄링을 <b>깊이 이해하는 사람에게만 권장</b>합니다. 값을 잘못 고르면 응답성·처리량이 오히려 떨어지거나 마감을 놓치는 일이 늘 수 있습니다. 잘 모르겠다면 기본값 그대로 두세요.</p>';
  function advWarn(act, label) {
    Learn.modal('고급 설정 — 주의', ADV_WARN + '<div class="rowb"><button class="btn good" data-advok="' + esc(act) + '">' + label + '</button><button class="btn" data-mclose="1">취소</button></div>');
  }
  function advRow(name, path, val, hint, lo, hi, unit, zeroOff) {
    return '<div class="advrow"><span class="an">' + name + '</span><span class="ac"><button class="btn" data-cfgstep="' + path + '|-1"' + (val <= lo ? ' disabled' : '') + '>−</button><b>' +
      (zeroOff && !val ? '끔' : val + (unit || '')) + '</b><button class="btn" data-cfgstep="' + path + '|1"' + (val >= hi ? ' disabled' : '') + '>＋</button></span><small>' + hint + '</small></div>';
  }
  function advToggle(name, path, val, labels, hint) {
    return '<div class="advrow"><span class="an">' + name + '</span><span class="ac">' + labels.map(function (l, i) {
      return '<button class="btn' + (val === l[0] ? ' on' : '') + '" data-cfgset="' + path + '|' + l[0] + '">' + l[1] + '</button>';
    }).join('') + '</span><small>' + hint + '</small></div>';
  }
  function openAdvCfg() {
    var c = S.schedCfg, B = OSD.BAL.sched, mb = document.querySelector('#modalRoot .mbody'), st = mb ? mb.scrollTop : 0, h = '';
    var owned = Object.keys(OSD.SCHEDS).filter(function (k) { return k === 'fcfs' || S.up['sched_' + k]; });
    h += '<p><small>⚠ 필수 아님 · 이해도가 높은 사람에게만 권장</small></p><h4>스케줄링 알고리즘</h4><div class="rowb">' + owned.map(function (k) {
      return '<button class="btn' + (S.sched === k ? ' on' : '') + '" data-advalg="' + k + '">' + (S.sched === k ? '✔ ' : '') + OSD.SCHEDS[k].name + '</button>';
    }).join('') + '</div>';
    var sec = function (k, title, body) { return '<h4>' + title + (S.sched === k ? ' <small>(사용 중)</small>' : '') + '</h4>' + body; };
    if (S.up.sched_sjf) h += sec('sjf', 'SJF', advToggle('선점', 'sjf.preempt', c.sjf.preempt, [[false, 'SJF (비선점)'], [true, 'SRTF (선점)']], '선점하면 더 짧은 작업이 오는 즉시 갈아타 대기시간↓, 컨텍스트 스위칭 손실↑'));
    if (S.up.sched_rr) h += sec('rr', '라운드 로빈', advRow('타임 퀀텀', 'rr.q', c.rr.q, '작으면 응답성↑·전환 손실↑, 크면 FCFS에 가까워짐', B.rr.qR[0], B.rr.qR[1], '틱'));
    if (S.up.sched_prio) h += sec('prio', '우선순위',
      advToggle('선점', 'prio.preempt', c.prio.preempt, [[true, '선점'], [false, '비선점']], '선점: 급한 작업이 즉시 CPU를 가져감 / 비선점: 실행 중인 작업이 끝나거나 양보할 때까지 유지') +
      advRow('에이징 간격', 'prio.aging', c.prio.aging, '대기 N틱마다 우선순위 +1. 짧을수록 기아는 줄지만 우선순위 의미가 약해짐', B.prio.agingR[0], B.prio.agingR[1], '틱'));
    var m = c.mlfq, qs = '';
    for (var i = 0; i < m.layers; i++) qs += advRow('층 ' + (i + 1) + ' 퀀텀', 'mlfq.q.' + i, m.q[i], i === 0 ? '최상층 — 짧은 작업이 먼저 끝나는 곳' : '', B.mlfq.qR[0], B.mlfq.qR[1], '틱');
    h += sec('mlfq', 'MLFQ',
      advRow('레이어 수', 'mlfq.layers', m.layers, '층이 많을수록 세밀하게 분류하지만 긴 작업이 맨 아래로 밀림', B.mlfq.layersR[0], B.mlfq.layersR[1], '개') + qs +
      advRow('주기적 승격', 'mlfq.boost', m.boost, '이 간격마다 모든 작업을 최상층으로 되돌림(기아 방지). 끄면 아래층 작업이 굶을 수 있음', 0, B.mlfq.boostR[1], '틱', true) +
      advRow('대기 승격', 'mlfq.agePromote', m.agePromote, '한 번도 CPU를 못 받고 N틱 기다리면 한 층 승격', 0, B.mlfq.agePromoteR[1], '틱', true) +
      advToggle('강등 규칙', 'mlfq.demote', m.demote, [['slice', '퀀텀 소진 즉시'], ['allot', '층 할당량 누적']], '즉시: 한 퀀텀 다 쓰면 강등 / 누적: 층 퀀텀×' + B.mlfq.allotMul + '만큼 쌓여야 강등 (잘게 쪼개 쓰는 작업도 결국 강등)'));
    h += '<div class="rowb"><button class="btn" data-cfgreset="1">기본값으로 되돌리기</button><button class="btn" data-mclose="1">닫기</button></div>';
    Learn.modal('스케줄러 고급 설정', h);
    var nb = document.querySelector('#modalRoot .mbody'); if (nb) nb.scrollTop = st;
  }
  function cfgPatch(path, fn) {
    var p = path.split('.'), c = S.schedCfg, patch = {};
    if (p[0] === 'mlfq' && p[1] === 'q') { var q = c.mlfq.q.slice(); q[+p[2]] = fn(q[+p[2]]); patch.mlfq = { q: q }; }
    else { patch[p[0]] = {}; patch[p[0]][p[1]] = fn(c[p[0]][p[1]]); }
    return patch;
  }

  /* ── 클라우드 저장 상태·계정 ── */
  function hm(t) { var d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  var LEGAL = '<a href="../privacy.html" target="_blank" rel="noopener">개인정보처리방침</a> · <a href="../terms.html" target="_blank" rel="noopener">서비스 약관</a>';
  function googleModal(kind) {
    var link = kind === 'link';
    Learn.modal(link ? 'Google 계정 연결' : '다른 기기에서 이어하기',
      '<p>' + (link ? 'Google 계정을 연결하면 <b>이메일 주소와 프로필 이름</b>이 저장되고, 다른 기기에서도 같은 진행을 이어할 수 있어요.' :
        'Google 계정에 연결된 진행을 불러옵니다. <b>이 기기의 현재 진행은 사라져요.</b> 로그인 시 이메일 주소와 프로필 이름이 사용돼요.') + '</p>' +
      '<p>계속하기 전에 아래 내용을 읽어 주세요.</p><p>' + LEGAL + '</p>' +
      '<p><small>[동의하고 계속]을 누르면 위 개인정보처리방침과 서비스 약관에 동의한 것으로 봅니다.</small></p>' +
      '<div class="rowb"><button class="btn good" data-cloud="' + kind + 'ok">동의하고 계속</button><button class="btn" data-cloud="cancel">취소</button></div>');
  }
  function cloudBlock() {
    var i = Save.info, h = '<h5>☁ 클라우드 저장</h5><div class="line cloud">';
    if (i.state === 'offline') return h + '저장 없이 플레이 중이에요. 새로고침하면 진행이 사라집니다.<div class="rowb"><button class="btn" data-cloud="reload">다시 접속</button></div></div>';
    if (i.state === 'conflict') return h + '<b>⚠ 다른 기기·탭에서 먼저 저장했어요.</b> 저장이 멈춰 있습니다.<div class="rowb"><button class="btn good" data-cloudres="force">이 화면 진행으로 덮어쓰기</button><button class="btn" data-cloudres="reload">서버 진행 불러오기</button></div></div>';
    h += (i.state === 'error' ? '⚠ 저장에 실패했어요. 자동으로 다시 시도합니다.' : '자동 저장 중' + (i.at ? ' · 마지막 ' + hm(i.at) : '')) + '<br>';
    if (i.anon) h += '<small>익명 계정이에요. Google 계정을 연결하면 다른 기기에서도 이어할 수 있고, 브라우저 데이터를 지워도 진행이 남아요.</small>' +
      '<div class="rowb"><button class="btn good" data-cloud="link">Google 계정 연결</button><button class="btn" data-cloud="signin" data-tip="이미 Google 계정을 연결한 진행을 불러옵니다 (이 기기의 현재 진행은 사라져요)">다른 기기에서 이어하기</button></div>';
    else h += '<small>Google 계정 연결됨' + (i.email ? ' · ' + esc(i.email) : '') + '</small><div class="rowb"><button class="btn" data-cloud="signout">로그아웃</button></div>';
    return h + '<div class="legal"><small>' + LEGAL + '</small></div></div>';
  }
  Save.onStatus(function (i) {
    if (i.state === 'conflict') {
      Learn.modal('다른 곳에서 저장했어요', '<p>같은 계정으로 <b>다른 기기나 탭</b>에서 이 게임을 이어서 플레이한 기록이 있어요. 그래서 저장을 잠시 멈췄습니다.</p><p>어느 진행을 쓸까요?</p>' +
        '<div class="rowb"><button class="btn good" data-cloudres="force">이 화면 진행으로 덮어쓰기</button><button class="btn" data-cloudres="reload">서버 진행 불러오기</button></div>');
    } else if (i.state === 'error') OS.say(S, '☁ 클라우드 저장에 실패했어요. 자동으로 다시 시도합니다', 'bad');
    cache.w_sys = null;
  });

  function renderSys() {
    var m = S.metrics, g = OS.gradeOf(S.power), nv = OS.verInfo(S.ver + 1), th = OS.theory(S);
    var bars = [['처리량', m.thr, '코어가 오버헤드 없이 일한 비율'], ['응답성', m.resp, '마감 준수율과 평균 대기시간'], ['메모리', m.mem, '단편화·스왑·메모리 부족'],
      ['안정성', m.stab, '사고·전투 중 패널티'], ['보안', m.sec, '보안 업그레이드 수준'], ['가동률', m.util, '코어가 놀지 않고 일한 비율']];
    var h = '<div class="big" style="color:' + g.c + '"><small>OS 전투력</small><div class="bn"><span>' + fmt(S.power) + '</span><span class="gr">' + g.g + '</span></div>' +
      '<small>이론 ' + fmt(th) + ' × 효율 ' + (0.5 + m.eff).toFixed(2) + '</small></div>';
    h += '<h5>효율 지표 (최근 60초)</h5>' + bars.map(function (b) {
      return '<div class="sbar" data-tip="' + esc(b[2]) + '"><span>' + b[0] + '</span><div class="meter"><i style="width:' + Math.round(b[1] * 100) + '%"></i></div><span class="v">' + Math.round(b[1] * 100) + '</span></div>';
    }).join('');
    var A = OSD.BAL.arrival, W = OSD.BAL.reward, RP = OSD.BAL.rep;
    var rA = Math.min(A.repCap, S.rep / A.repDiv), rW = Math.min(W.repCap, S.rep / W.repDiv);
    var needA = Math.round(A.repCap * A.repDiv), needW = Math.round(W.repCap * W.repDiv);
    h += '<h5>★ 평판 ' + fmt(S.rep) + '</h5>' +
      '<div class="sbar"><span>도착률</span><div class="meter"><i style="width:' + Math.round(Math.min(1, S.rep / needA) * 100) + '%"></i></div><span class="v">+' + (rA * 100).toFixed(1) + '%p</span></div>' +
      '<div class="sbar"><span>보상</span><div class="meter"><i style="width:' + Math.round(Math.min(1, S.rep / needW) * 100) + '%"></i></div><span class="v">+' + (rW * 100).toFixed(0) + '%p</span></div>' +
      '<div class="line"><small>도착률은 평판 ' + needA + ', 보상은 ' + needW + '에서 최대. 마감 내 완료 +' + RP.ontime + ' · 처치 +' + RP.battleWin + ' / 지각·드롭 −' + RP.late + ' · 전투 패배 −' + RP.battleLoss + '</small></div>';
    h += '<div class="line">' + esc(OS.verName(S, S.ver)) + (nv ? ' → ' + esc(OS.verName(S, S.ver + 1)) + ': 전투력 ' + fmt(nv.pow) + (nv.boss ? ' + ' + esc(OSD.ENEMIES[nv.boss].name) + ' 처치' : '') + (S.best >= nv.pow ? ' (전투력 달성)' : '') : '') + '</div>';
    h += '<button class="btn fold" data-rec="1">' + (ui.rec ? '▾' : '▸') + ' 기록</button>';
    if (ui.rec) h += '<div class="line">완료 ' + fmt(S.stats.done) + ' · 지각 ' + fmt(S.stats.missed) + ' · 최고 전투력 ' + fmt(S.best) + '<br>악성코드 ' + S.stats.wins + '승 ' + S.stats.losses + '패 · 사고 대처 ' + S.stats.quizOk + '/' + S.stats.quiz +
      '<br>보안 코어 🧿 ' + S.tokens + ' · 읽은 개념 ' + Learn.readCount() + '/' + Object.keys(OSD.CONCEPTS).length + '</div>';
    h += '<button class="btn fold" data-achb="1">' + (ui.ach ? '▾' : '▸') + ' 🏆 업적 (' + OS.Goals.achCount(S) + '/' + OS.Goals.ACH.length + ')</button>';
    if (ui.ach) h += '<div class="line">' + OS.Goals.ACH.map(function (a) {
      var got = S.ach && S.ach[a.id];
      return '<div style="opacity:' + (got ? 1 : 0.5) + '">' + (got ? '🏆' : '🔒') + ' ' + esc(a.text) + (got ? '' : ' <small>(' + fmt(Math.min(a.f(S), a.n)) + '/' + fmt(a.n) + ')</small>') + '</div>';
    }).join('') + '<small>업적 1개당 보상 +1%·전투력 +0.3% (합산)</small></div>';
    h += cloudBlock();
    h += '<div class="small-links"><button data-act2="zoom" data-tip="화면 요소 크기 (최대 1.5배). 클릭할 때마다 자동 → 100% → 125% → 150%">화면 크기: ' + (S.zoom === 'auto' ? '자동 ×' + Z : Math.round(S.zoom * 100) + '%') + '</button><button data-act2="rename">OS 이름 변경</button><button data-act2="save">저장</button><button data-act2="reset">초기화</button></div>';
    setHTML('w_sys', wins.sys.body, h);
  }

  function renderHelp() {
    if (cache.help) return;
    cache.help = 1;
    $('#helpList').innerHTML = Learn.listHTML($('#helpQ').value);
    $('#helpCnt').textContent = '읽은 개념 ' + Learn.readCount() + ' / ' + Object.keys(OSD.CONCEPTS).length;
  }

  /* 이벤트 카드 */
  function renderEvent() {
    var ev = S.event, h = '';
    if (ev) {
      var sc = OS.scenOf(ev.id), left = Math.max(0, ev.left == null ? ev.ttl : ev.left);
      h = '<div class="evc q"><div class="tb"><span class="ti">⚠ ' + esc(OSD.EV_NAME[ev.kind]) + ' 사고 — ' + esc(sc.title) + '</span><span class="tbtn">' + Learn.qbtn(sc.learn, '? 개념') + '</span></div><div class="eb">' +
        '<div class="tline"><span>남은 시간 <b id="evSec"></b></span><span>정답 보상 +' + Math.round(ev.reward * OS.comboMul({ combo: (S.combo || 0) + 1 })) + ' 💰' + (S.combo ? ' · 🔥 연속 ' + S.combo : '') + '</span></div>' +
        '<div class="timer"><i id="evBar"></i></div>' +
        '<p class="qtext">' + esc(sc.text) + '</p>' +
        ev.order.map(function (oi, i) { return '<button class="btn eo" data-ans="' + i + '"><b class="ol">' + 'ABC'.charAt(i) + '</b><span>' + esc(sc.opts[oi][0]) + '</span></button>'; }).join('') + '</div></div>';
    } else if (S.lastEvent) {
      var le = S.lastEvent;
      h = '<div class="evc res' + (le.ok ? '' : ' fail') + '"><div class="tb"><span class="ti">' + (le.ok ? '✅ 정답' : '❌ 오답') + '</span><span class="tbtn"><small id="resSec" style="margin-right:6px;opacity:.8"></small><button data-evclose="1">✕</button></span></div><div class="eb">' +
        esc(le.why) + '<br><button class="btn" data-learn="' + le.learn + '" style="margin-top:6px">📖 개념 보기</button></div></div>';
    }
    setHTML('ev', $('#evbox'), h);       // 문제 카드는 이벤트당 한 번만 그려 애니메이션이 재시작되지 않게 함
    document.body.classList.toggle('ev', !!ev);
    if (ev) {                              // 남은 시간만 제자리에서 갱신
      var lf = Math.max(0, ev.left == null ? ev.ttl : ev.left);
      var es = $('#evSec'), eb = $('#evBar');
      if (es) es.textContent = Math.ceil(lf * OSD.TICK) + '초';
      if (eb) eb.style.width = (lf / ev.ttl * 100) + '%';
    }
  }

  /* 답변 결과 카드: 3초 동안 아무 조작이 없으면 자동으로 닫힘 (카드 위 마우스 이동·클릭·터치·키 입력 시 다시 3초) */
  var RES_MS = 3000, resFor = null, resUntil = 0;
  function resTouch() { resUntil = Date.now() + RES_MS; }
  ['pointermove', 'pointerdown', 'keydown', 'focusin'].forEach(function (ev) { $('#evbox').addEventListener(ev, resTouch); });
  function resLabel() {
    var el = $('#resSec');
    if (el) el.textContent = Math.max(1, Math.ceil((resUntil - Date.now()) / 1000)) + '초 뒤 닫힘';
  }
  setInterval(function () {
    if (!S.lastEvent || S.event) { resFor = null; return; }
    if (resFor !== S.lastEvent) { resFor = S.lastEvent; resTouch(); resLabel(); return; }
    if (!$('#modalRoot').hidden) { resTouch(); resLabel(); return; }   // 개념 창을 보는 동안은 유지
    if (Date.now() > resUntil) { S.lastEvent = null; resFor = null; renderAll(); return; }
    resLabel();
  }, 250);

  function renderToasts() {
    if (!S.toasts.length) return;
    var box = $('#toasts');
    S.toasts.splice(0).forEach(function (t) {
      if (/구매!$/.test(t.msg)) return;               // 구매 알림은 버튼·배지 반응으로 충분
      var d = document.createElement('div'); d.className = 'toast ' + t.kind; d.textContent = t.msg; box.appendChild(d);
      setTimeout(function () { d.remove(); }, 3000);
    });
    while (box.children.length > 2) box.firstChild.remove();
  }

  function visible(id) { var w = wins[id]; return !w.el.hidden && (!isMobile() || frontId === id); }
  function renderAll() {
    /* 새 사건이 생기면 해당 창을 바로 연다 (처음 생길 때 한 번만): 계약 도착·악성코드 침입·재설치 가능 */
    var gg = S.goals, trig = {
      ctr: !!(gg && gg.offers && gg.offers.length && !gg.active),
      sec: !!S.battle,
      shop: OS.canReinstall(S)
    };
    var fire = null;
    Object.keys(trig).forEach(function (id) {
      if (trig[id] && !ui.seen[id]) { ui.seen[id] = true; if (!fire && wins[id].el.hidden) fire = id; }
      else if (!trig[id]) ui.seen[id] = false;
    });
    if (fire) { openWin(fire); return; }
    renderBadge(); renderTaskbar(); renderToasts();
    if (visible('task')) renderTask();
    if (visible('mem')) renderMem();
    if (visible('shop')) renderShop();
    if (visible('sec')) renderSec();
    if (visible('sys')) renderSys();
    if (visible('ctr')) renderCtr();
    if (visible('help')) renderHelp();
    renderEvent();
  }

  /* ═══ 입력 ═══ */
  document.addEventListener('pointerdown', function (e) { if (e.target.closest('.win, #evbox')) press = { el: e.target, t: Date.now() }; }, true);
  /* 손을 뗀 뒤(click 처리 이후) 미뤄 둔 갱신을 반영. pointerup이 오지 않는 경우(우클릭·창 밖·포커스 이동)도 해제 */
  var unpress = function () { if (!press) return; setTimeout(function () { press = null; renderAll(); }, 40); };
  ['pointerup', 'pointercancel', 'lostpointercapture', 'contextmenu'].forEach(function (n) { document.addEventListener(n, unpress, true); });
  window.addEventListener('blur', function () { press = null; });
  document.addEventListener('pointermove', function (e) { if (press && e.buttons === 0) { press = null; } }, true);

  function menu(show) { $('#startMenu').hidden = !show; }

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ui.dd) { ui.dd = false; renderAll(); } });

  document.addEventListener('click', function (e) {
    var t = e.target, el;
    if (t.closest('[data-dd]')) { ui.dd = !ui.dd; renderAll(); return; }
    if ((el = t.closest('[data-sched]'))) {
      var sk = el.getAttribute('data-sched'); ui.dd = false;
      if (S.up.sched_adv) { ui.advFrom = null; advWarn('alg:' + sk, '이해했습니다 · 알고리즘 변경'); renderAll(); return; }
      OS.setSched(S, sk); renderAll(); return;
    }
    if (ui.dd) { ui.dd = false; renderAll(); }
    if (t.closest('#startBtn')) { menu($('#startMenu').hidden); return; }
    var wasMenu = !$('#startMenu').hidden;
    if (wasMenu) menu(false);
    if ((el = t.closest('[data-wopen]'))) { openWin(el.getAttribute('data-wopen')); return; }
    if ((el = t.closest('[data-wtask]'))) {
      var id = el.getAttribute('data-wtask'), w = wins[id];
      if (w.el.hidden) openWin(id); else if (frontId === id && !isMobile()) closeWin(id); else raise(id);
      renderAll(); return;
    }
    if (t.closest('[data-keys]')) { keysModal(); return; }
    if ((el = t.closest('[data-wmax]'))) { toggleMax(el.getAttribute('data-wmax')); return; }
    if ((el = t.closest('[data-wclose]'))) { closeWin(el.getAttribute('data-wclose')); return; }
    if (t.closest('#speedBtn')) {
      var sp = OSD.BAL.legacyFx.speeds, mx = OS.maxSpeed(S), ni = sp.indexOf(S.speed) + 1;
      S.speed = ni < sp.length && sp[ni] <= mx ? sp[ni] : 1; renderAll(); return;
    }
    if ((el = t.closest('[data-act]'))) {
      var pid = +el.getAttribute('data-pid');
      if (el.getAttribute('data-act') === 'boost') OS.boost(S, pid); else { OS.kill(S, pid); delete ui.open[pid]; }
      renderAll(); return;
    }
    if ((el = t.closest('[data-prow]'))) {
      var rid = el.getAttribute('data-prow'); ui.open[rid] = !ui.open[rid]; renderAll(); return;
    }
    if ((el = t.closest('[data-tab]'))) { ui.tab = el.getAttribute('data-tab'); ui.fold = false; renderAll(); return; }
    if (t.closest('[data-defrag]')) { if (OS.defragNow(S)) { Save.save(S); } renderAll(); return; }
    if (t.closest('[data-plall]')) { ui.plAll = !ui.plAll; renderAll(); return; }
    if (t.closest('[data-fold]')) { ui.fold = !ui.fold; renderAll(); return; }
    if (t.closest('[data-dex]')) { ui.dex = !ui.dex; renderAll(); return; }
    if (t.closest('[data-achb]')) { ui.ach = !ui.ach; renderAll(); return; }
    if (t.closest('[data-rec]')) { ui.rec = !ui.rec; renderAll(); return; }
    if (t.closest('[data-schedcfg]')) { advWarn('open', '이해했습니다 · 설정 열기'); return; }
    if ((el = t.closest('[data-advalg]'))) { var ak = el.getAttribute('data-advalg'); if (ak === S.sched) return; ui.advFrom = 'cfg'; advWarn('alg:' + ak, '이해했습니다 · 알고리즘 변경'); return; }
    if ((el = t.closest('[data-advok]'))) {
      var aa = el.getAttribute('data-advok').split(':');
      if (aa[0] === 'open') { openAdvCfg(); return; }
      if (aa[0] === 'buy') {
        var ag = OS.previewGain(S, 'sched_adv'); Learn.close();
        if (OS.buy(S, 'sched_adv')) { if (ag > 0) flash('▲ +' + fmt(ag)); Save.save(S); cache.help = null; }
        renderAll(); return;
      }
      if (aa[0] === 'alg') { OS.setSched(S, aa[1]); Save.save(S); renderAll(); if (ui.advFrom === 'cfg') openAdvCfg(); else Learn.close(); ui.advFrom = null; return; }
      return;
    }
    if ((el = t.closest('[data-cfgstep]'))) {
      var cs = el.getAttribute('data-cfgstep').split('|'), cd = +cs[1], cpath = cs[0];
      var lim = cpath === 'mlfq.boost' ? [0, OSD.BAL.sched.mlfq.boostR] : cpath === 'mlfq.agePromote' ? [0, OSD.BAL.sched.mlfq.agePromoteR] : null;
      OS.setSchedCfg(S, cfgPatch(cpath, function (v) {
        if (!lim) return v + cd;
        var R0 = lim[1];                                   // 0(끔) ↔ 최소값 ↔ 최대값, 10틱 단위로 이동
        if (v === 0) return cd > 0 ? R0[0] : 0;
        if (cd < 0 && v <= R0[0]) return 0;
        return v + cd * 10;
      }));
      Save.save(S); openAdvCfg(); renderAll(); return;
    }
    if ((el = t.closest('[data-cfgset]'))) {
      var cv = el.getAttribute('data-cfgset').split('|'), val = cv[1] === 'true' ? true : cv[1] === 'false' ? false : cv[1];
      OS.setSchedCfg(S, cfgPatch(cv[0], function () { return val; }));
      Save.save(S); openAdvCfg(); renderAll(); return;
    }
    if (t.closest('[data-cfgreset]')) { OS.setSchedCfg(S, OS.schedDefaults()); Save.save(S); openAdvCfg(); renderAll(); return; }
    if ((el = t.closest('[data-buy]')) && el.getAttribute('data-buy') === 'sched_adv') { advWarn('buy', '이해했습니다 · 구매'); return; }
    if ((el = t.closest('[data-buy]'))) {
      var uid = el.getAttribute('data-buy'), gain = OS.previewGain(S, uid);
      if (OS.buy(S, uid)) { if (gain > 0) flash('▲ +' + fmt(gain)); Save.save(S); cache.help = null; }
      renderAll(); return;
    }
    if ((el = t.closest('[data-caccept]'))) { OS.Goals.accept(S, +el.getAttribute('data-caccept')); renderAll(); return; }
    if (t.closest('[data-cabandon]')) { OS.Goals.abandon(S); renderAll(); return; }
    if ((el = t.closest('[data-lgbuy]'))) { if (OS.lgBuy(S, el.getAttribute('data-lgbuy'))) Save.save(S); renderAll(); return; }
    if (t.closest('[data-reinstall-ok]')) {
      Learn.close();
      if (OS.reinstall(S)) { ui.tab = 'hw'; ui.fold = false; cache.help = null; Save.save(S); }
      renderAll(); return;
    }
    if (t.closest('[data-reinstall]')) { reinstallModal(); return; }
    if ((el = t.closest('[data-skill]'))) { OS.Battle.skill(S, el.getAttribute('data-skill')); renderAll(); return; }
    if ((el = t.closest('[data-ans]'))) { OS.answer(S, +el.getAttribute('data-ans')); Save.save(S); renderAll(); return; }
    if ((el = t.closest('[data-rtab]'))) { ui.rtab = el.getAttribute('data-rtab'); renderAll(); return; }
    if ((el = t.closest('[data-cloudres]'))) { Learn.close(); Save.resolve(el.getAttribute('data-cloudres')).then(function () { cache.w_sys = null; renderAll(); }); return; }
    if ((el = t.closest('[data-cloud]'))) {
      var ca = el.getAttribute('data-cloud'), cerr = function (e) {
        var m = (e && e.message) || '';
        alert(/already|exist/i.test(m) ? '이미 다른 진행과 연결된 Google 계정이에요. "다른 기기에서 이어하기"를 사용해 주세요.' :
          /provider|not enabled|manual/i.test(m) ? 'Google 로그인이 아직 설정되지 않았어요. 잠시 후 다시 시도해 주세요.' : 'Google 연결에 실패했어요: ' + m);
      };
      if (ca === 'reload') location.reload();
      else if (ca === 'link' || ca === 'signin') googleModal(ca);
      else if (ca === 'linkok') { Learn.close(); Save.linkGoogle().catch(cerr); }
      else if (ca === 'signinok') { Learn.close(); Save.signInGoogle().catch(cerr); }
      else if (ca === 'cancel') Learn.close();
      else if (ca === 'signout') { if (confirm('이 기기에서 로그아웃할까요? 다음 접속은 새 익명 계정으로 시작됩니다. (진행은 Google 계정으로 다시 로그인하면 불러올 수 있어요)')) Save.signOut(); }
      return;
    }
    if (t.closest('[data-lbclose]')) { S.lastBattle = null; renderAll(); return; }
    if (t.closest('[data-evclose]')) { S.lastEvent = null; renderAll(); return; }
    if ((el = t.closest('[data-act2]'))) {
      if (el.getAttribute('data-act2') === 'rename') { nameModal(false); return; }
      if (el.getAttribute('data-act2') === 'zoom') {
        var cyc = ['auto', 1, 1.25, 1.5]; S.zoom = cyc[(cyc.indexOf(S.zoom) + 1) % cyc.length];
        applyZoom(curZ(), true); Save.save(S); return;
      }
      if (el.getAttribute('data-act2') === 'save') {
        el.textContent = '저장 중…';
        Save.saveNow(S).then(function () { el.textContent = Save.info.state === 'ok' ? '저장됨 ✔' : Save.info.state === 'offline' ? '저장 안 됨' : '저장 실패'; setTimeout(function () { el.textContent = '저장'; }, 1500); });
      }
      else if (confirm('정말 모든 진행 상황을 초기화할까요? (클라우드에 저장된 진행도 삭제됩니다)')) {
        Save.reset().then(function (ok) {
          if (!ok) { alert('초기화하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.'); return; }
          window.removeEventListener('beforeunload', persistNow); document.removeEventListener('pagehide', persistNow); location.reload();
        });
      }
    }
  });

  /* ═══ 시작 ═══ */
  function applyName() {
    $('#startBtn').textContent = S.osName + ' ▾';
    document.title = S.osName + ' — 운영체제 타이쿤';
    cache.w_sys = null;
  }
  function nameForm(first) {
    return '<form id="nameForm" autocomplete="off" data-first="' + (first ? 1 : 0) + '"><label for="nameInput"><b>내 OS의 이름</b> <small class="muted">(최대 ' + OS.NAME_MAX + '자)</small></label>' +
      '<input id="nameInput" class="search" maxlength="' + OS.NAME_MAX + '" value="' + esc(S.osName) + '" placeholder="예: MyOS, 은총OS"><div class="rowb">' +
      '<button class="btn good" type="submit">' + (first ? '시작하기' : '저장') + '</button>' + (first ? '' : '<button class="btn" type="button" data-mclose="1">취소</button>') + '</div></form>';
  }
  function nameModal(first) {
    Learn.modal(first ? '내 OS에 이름을 붙여 주세요' : 'OS 이름 변경', nameForm(first));
    var inp = $('#nameInput'); if (inp) { inp.focus(); inp.select(); }
  }
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'nameForm') return;
    e.preventDefault();
    S.osName = OS.cleanName($('#nameInput').value);
    applyName(); Save.save(S); Learn.close(); renderAll();
  });

  function welcome() {
    Learn.modal('커널 관리자에 오신 것을 환영합니다',
      '<ol class="tut"><li>프로세스가 도착하면 CPU 코어가 처리하고, 끝내면 💰 크레딧과 ★ 평판을 얻습니다. 마감을 넘기면 지각!</li>' +
      '<li><b>커널 상점</b>에서 업그레이드하세요. 항목 옆 <b>?</b> 를 누르면 실제 OS 개념을 배울 수 있습니다.</li>' +
      '<li>오른쪽 위 <b>⚔ OS 전투력</b>은 이론 성능 × 실제 효율입니다.</li>' +
      '<li>사고 이벤트는 알맞은 해법을 골라 해결하고, 🦠 악성코드는 <b>보안 센터</b>에서 맞서 싸웁니다.</li>' +
      '<li>다른 창은 왼쪽 아래 <b>이름 ▾</b> 메뉴에서 엽니다. OS 이름은 시스템 정보에서 바꿀 수 있습니다.</li></ol>' +
      nameForm(true));
  }

  function persist() { Save.save(S); }
  function persistNow() { Save.save(S); Save.flushNow(); }      // 창을 닫거나 숨길 때: 기다리지 않고 바로 전송
  window.addEventListener('beforeunload', persistNow);
  document.addEventListener('pagehide', persistNow);
  document.addEventListener('visibilitychange', function () { if (document.hidden) { press = null; persistNow(); } });

  applyZoom(curZ(), false);
  buildWins();
  applyName();
  raise('task');
  if (loaded.fresh) welcome();
  else if (loaded.offlineGain > 0) OS.say(S, '자리를 비운 동안 +' + fmt(loaded.offlineGain) + ' 💰', 'good');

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
});
