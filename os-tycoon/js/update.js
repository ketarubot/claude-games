'use strict';
/* 새 버전 알림 — 배포된 version.json 과 실행 중인 빌드(window.OS_BUILD)가 다르면 새로고침 안내 배너를 띄운다.
   로컬 개발(OS_BUILD 없음)·오프라인·형식 오류는 조용히 무시한다. */
(function () {
  var cur = window.OS_BUILD;
  if (!cur) return;
  var q = /[?&]updms=(\d+)/.exec(location.search);            // 테스트용: 확인 주기(ms) 변경
  var EVERY = q ? +q[1] : 120000, FIRST = q ? +q[1] : 60000, SNOOZE = q ? +q[1] * 2 : 600000;
  var snoozeUntil = 0, busy = false, bar = null;

  function show() {
    if (bar) return;
    bar = document.createElement('div');
    bar.id = 'updBar'; bar.setAttribute('role', 'status');
    bar.innerHTML = '<span>🔄 새 버전이 나왔어요. 새로고침하면 적용됩니다 (진행 상황은 저장돼요)</span>' +
      '<button class="btn good" data-upd="now">지금 새로고침</button><button class="btn" data-upd="later">나중에</button>';
    document.body.appendChild(bar);
  }
  function hide() { if (bar) { bar.remove(); bar = null; } }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-upd]');
    if (!b) return;
    if (b.getAttribute('data-upd') === 'now') {
      try { if (window.Save && window.__os) { Save.save(window.__os.S); Save.flushNow(); } } catch (err) {}
      setTimeout(function () { location.reload(); }, 150);
    } else { snoozeUntil = Date.now() + SNOOZE; hide(); }
  });

  function check() {
    if (busy || Date.now() < snoozeUntil || bar) return;
    busy = true;
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j && typeof j.v === 'string' && /^[0-9a-f]+$/.test(j.v) && j.v !== cur) show(); })
      .catch(function () {})
      .then(function () { busy = false; });
  }
  setTimeout(function () { check(); setInterval(check, EVERY); }, FIRST);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
})();
