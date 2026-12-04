'use strict';
/* 운영체제 타이쿤 — 학습 도움말: ? 모달 · 용어 툴팁 · 개념 도감 */
var Learn = (function () {
  var L = { S: null, onChange: null };
  var root, tipEl;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  L.esc = esc;

  L.dot = function (id) { return L.S && !L.S.read[id] ? '<i class="dot" title="아직 안 읽음"></i>' : ''; };
  L.qbtn = function (id, label) {
    return '<button class="q" data-learn="' + id + '" title="' + esc(OSD.CONCEPTS[id].name) + ' 설명 보기">' + (label || '?') + L.dot(id) + '</button>';
  };

  function conceptHTML(id) {
    var c = OSD.CONCEPTS[id];
    var h = '<div class="lcat">' + esc(c.cat) + '</div>';
    h += '<p class="ldef">' + esc(c.def) + '</p>';
    h += '<h4>🧸 쉬운 비유</h4><p>' + esc(c.analogy) + '</p>';
    h += '<h4>⚙️ 동작 원리</h4><ol>' + c.how.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
    if (c.diagram) h += '<pre class="diagram">' + esc(c.diagram) + '</pre>';
    h += '<div class="lpc"><div><h4>👍 장점</h4><p>' + esc(c.pros) + '</p></div><div><h4>👎 단점·주의</h4><p>' + esc(c.cons) + '</p></div></div>';
    h += '<h4>🎮 이 게임에서는</h4><p class="lgame">' + esc(c.game) + '</p>';
    if (c.rel && c.rel.length) {
      h += '<h4>🔗 관련 개념</h4><div class="chips">' + c.rel.filter(function (r) { return OSD.CONCEPTS[r]; }).map(function (r) {
        return '<button class="chip" data-learn="' + r + '">' + esc(OSD.CONCEPTS[r].name) + L.dot(r) + '</button>';
      }).join('') + '</div>';
    }
    return h;
  }

  L.modal = function (title, bodyHTML, id) {
    root.innerHTML = '<div class="mback" data-mclose="1"><div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="tb"><span class="ti">📖 ' + esc(title) + '</span><span class="tbtn"><button data-mclose="1" aria-label="닫기">✕</button></span></div>' +
      '<div class="mbody">' + bodyHTML + '</div></div></div>';
    root.hidden = false;
    var mb = root.querySelector('.mbody'); if (mb) mb.scrollTop = 0;
    if (id && L.S) { L.S.read[id] = 1; if (L.onChange) L.onChange(); }
  };

  L.open = function (id) {
    var c = OSD.CONCEPTS[id];
    if (!c) return;
    L.modal(c.name, conceptHTML(id), id);
  };
  L.close = function () { root.hidden = true; root.innerHTML = ''; };

  /* 도감 목록 (검색 + 카테고리) */
  L.listHTML = function (q) {
    q = (q || '').trim().toLowerCase();
    var out = '', total = 0;
    OSD.CATS.forEach(function (cat) {
      var items = Object.keys(OSD.CONCEPTS).filter(function (id) {
        var c = OSD.CONCEPTS[id];
        if (c.cat !== cat) return false;
        return !q || (c.name + ' ' + c.def + ' ' + c.cat).toLowerCase().indexOf(q) >= 0;
      });
      if (!items.length) return;
      total += items.length;
      out += '<h5>' + esc(cat) + '</h5><div class="chips">' + items.map(function (id) {
        var c = OSD.CONCEPTS[id], r = L.S && L.S.read[id];
        return '<button class="chip' + (r ? ' read' : '') + '" data-learn="' + id + '">' + (r ? '✔ ' : '') + esc(c.name) + '</button>';
      }).join('') + '</div>';
    });
    if (!total) out = '<p class="muted">검색 결과가 없습니다.</p>';
    return out;
  };
  L.readCount = function () {
    var n = 0; for (var k in OSD.CONCEPTS) if (L.S && L.S.read[k]) n++;
    return n;
  };

  /* 툴팁 */
  function showTip(el, x, y) {
    var t = el.getAttribute('data-tip'), cid = el.getAttribute('data-tipc');
    var html;
    if (cid && OSD.CONCEPTS[cid]) html = '<b>' + esc(OSD.CONCEPTS[cid].name) + '</b><br>' + esc(OSD.CONCEPTS[cid].def);
    else if (t) html = esc(t);
    else return;
    tipEl.innerHTML = html; tipEl.hidden = false;
    var w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    tipEl.style.left = Math.max(4, Math.min(window.innerWidth - w - 4, x + 12)) + 'px';
    tipEl.style.top = Math.max(4, Math.min(window.innerHeight - h - 4, y + 16)) + 'px';
  }

  L.init = function (S, onChange) {
    L.S = S; L.onChange = onChange;
    root = document.getElementById('modalRoot');
    tipEl = document.getElementById('tip');
    document.addEventListener('click', function (e) {
      var q = e.target.closest('[data-learn]');
      if (q) { e.preventDefault(); L.open(q.getAttribute('data-learn')); return; }
      var m = e.target.closest('[data-mclose]');
      if (m && (m === e.target || m.tagName === 'BUTTON')) L.close();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !root.hidden) L.close(); });
    document.addEventListener('mouseover', function (e) {
      var el = e.target.closest('[data-tip],[data-tipc]');
      if (el) showTip(el, e.clientX, e.clientY); else tipEl.hidden = true;
    });
    document.addEventListener('mousemove', function (e) {
      if (tipEl.hidden) return;
      var el = e.target.closest('[data-tip],[data-tipc]');
      if (el) showTip(el, e.clientX, e.clientY); else tipEl.hidden = true;
    });
    document.addEventListener('scroll', function () { tipEl.hidden = true; }, true);
  };
  L.setState = function (S) { L.S = S; };
  return L;
})();
