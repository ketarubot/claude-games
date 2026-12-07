'use strict';
/* 운영체제 타이쿤 — Supabase 클라우드 저장/불러오기, 오프라인 보정
   - 로그인: 처음엔 익명 계정이 자동으로 만들어져 입력 없이 바로 시작. Google 계정을 연결하면 다른 기기에서도 이어할 수 있다.
   - 저장: 진행 정보는 서버(os_saves)에만 둔다. 변경이 있으면 5초 이상 간격으로 모아서 보내고, 창을 닫을 때도 보낸다.
   - 예전 localStorage 진행은 처음 접속할 때 클라우드로 올린 뒤 삭제한다. */
var Save = (function () {
  var SB_URL = 'https://ibjebejrkscyinkcjaky.supabase.co';
  var SB_KEY = 'sb_publishable_OKgT9Bapovf9TO6NNZsMpw_IqxlhfxF';
  var LEGACY = 'os-tycoon-v1';
  var GAP = 5000;                      // 저장 요청 최소 간격(ms)
  var FIELDS = ['t', 'credits', 'rep', 'tokens', 'best', 'power', 'ver', 'up', 'sched', 'defeated', 'dex', 'read', 'stats', 'cps', 'speed', 'stabHit', 'osName', 'geo', 'hints', 'zoom', 'gen', 'lp', 'legacy', 'goals', 'ach', 'bestAll', 'verMax', 'threat', 'threatBest', 'combo', 'schedCfg'];
  var LEGAL = '<small class="lg">접속하면 <a href="../privacy.html" target="_blank" rel="noopener">개인정보처리방침</a>과 <a href="../terms.html" target="_blank" rel="noopener">서비스 약관</a>에 동의한 것으로 봅니다.</small>';
  var SV = {}, sb = null, hooked = false, token = null, rev = 0, curS = null;
  var dirty = false, inflight = null, timer = null, lastSent = 0, failN = 0, halted = false;
  var writer = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
  var info = { state: 'init', at: 0, anon: true, email: '' };   // state: init | ok | error | conflict | offline
  var subs = [];

  function setState(st) { var ch = info.state !== st; info.state = st; if (ch) subs.forEach(function (fn) { try { fn(info); } catch (e) { /* noop */ } }); }
  SV.info = info;
  SV.onStatus = function (fn) { subs.push(fn); };

  function pack(S) {
    var o = { savedAt: Date.now() };
    FIELDS.forEach(function (k) { o[k] = S[k]; });
    return o;
  }

  /* 저장 데이터 → 게임 상태. raw 가 없으면 새 게임 */
  function restore(raw) {
    var S = OS.newState();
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
  }

  /* ── 접속 ── */
  var AUTH_GONE = ['user_not_found', 'bad_jwt', 'session_not_found', 'refresh_token_not_found'];
  function authGone(err) { return !!err && (AUTH_GONE.indexOf(err.code) >= 0 || err.status === 401 || err.status === 403 || /does not exist|not found/i.test(err.message || '')); }
  function timeout(p, ms) {
    return new Promise(function (res, rej) {
      var t = setTimeout(function () { rej(new Error('timeout')); }, ms);
      p.then(function (v) { clearTimeout(t); res(v); }, function (e) { clearTimeout(t); rej(e); });
    });
  }
  function readLegacy() {
    try { var r = JSON.parse(localStorage.getItem(LEGACY) || 'null'); return r && typeof r === 'object' ? r : null; } catch (e) { return null; }
  }
  function cleanUrl() {                // 로그인 연동 뒤 주소에 남는 ?code= 제거 (실패했으면 이유를 먼저 알려준다)
    try {
      var u = new URL(location.href), had = false;
      var hp = new URLSearchParams(location.hash.replace(/^#/, ''));
      var why = u.searchParams.get('error_description') || hp.get('error_description');
      if (why) { info.authError = why; setTimeout(function () { alert('Google 연결에 실패했어요: ' + why); }, 800); }
      ['code', 'error', 'error_code', 'error_description'].forEach(function (k) { if (u.searchParams.has(k)) { u.searchParams.delete(k); had = true; } });
      if (had || why) history.replaceState(null, '', u.pathname + u.search);
    } catch (e) { /* noop */ }
  }

  async function connect() {
    if (!window.supabase || !window.supabase.createClient) throw new Error('supabase sdk unavailable');
    sb = sb || window.supabase.createClient(SB_URL, SB_KEY);
    if (!hooked) { hooked = true; sb.auth.onAuthStateChange(function (ev, session) { token = session ? session.access_token : null; }); }
    var session = (await sb.auth.getSession()).data.session, fresh = null;
    if (session) {                     // 서버에 이 계정이 아직 있는지 확인 (지워졌으면 새 계정, 네트워크 오류면 예외)
      var u = await sb.auth.getUser();
      if (u.error || !u.data || !u.data.user) {
        if (authGone(u.error)) session = null; else throw u.error || new Error('auth check failed');
      } else fresh = u.data.user;      // 연동 직후 세션에 저장된 사용자 정보는 낡을 수 있어 서버 값을 쓴다
    }
    if (!session) {
      try { await sb.auth.signOut({ scope: 'local' }); } catch (e) { /* noop */ }
      var r = await sb.auth.signInAnonymously();
      if (r.error) throw r.error;
      session = r.data.session;
    }
    token = session.access_token;
    var who = fresh || session.user;
    info.anon = !!who.is_anonymous; info.email = who.email || (who.identities && who.identities[0] && who.identities[0].identity_data && who.identities[0].identity_data.email) || '';
    cleanUrl();

    var ld = await sb.rpc('os_load');
    if (ld.error) throw ld.error;
    var row = ld.data, raw = row ? row.data : null, local = readLegacy();
    rev = row ? row.rev : 0;
    if (local && (!raw || (local.t || 0) > (raw.t || 0))) {      // 예전 브라우저 저장이 더 최신이면 클라우드로 이전
      var up = await sb.rpc('os_save', { p_data: local, p_rev: rev, p_writer: writer, p_force: true });
      if (up.error) throw up.error;
      rev = up.data.rev; raw = local;
    }
    if (local) { try { localStorage.removeItem(LEGACY); } catch (e) { /* noop */ } }   // 이전이 끝났으니 브라우저에 남은 진행 정보 삭제
    info.at = Date.now(); setState('ok');
    return restore(raw);
  }

  /* 반환: Promise<{ S, offlineGain, offlineSec, fresh }> — 연결 실패 시 '다시 시도' / '저장 없이 시작' 선택 */
  SV.boot = function () {
    var el = document.createElement('div'); el.id = 'boot'; document.body.appendChild(el);
    function attempt() {
      el.innerHTML = '<div class="bt">☁ 클라우드에 접속하는 중…<br>' + LEGAL + '</div>';
      return timeout(connect(), 15000).then(function (res) { el.remove(); return res; }, function (err) {
        if (window.console) console.warn('cloud boot failed', err);
        return new Promise(function (resolve) {
          el.innerHTML = '<div class="bt">☁ 클라우드에 연결할 수 없어요<br><small>인터넷 연결을 확인해 주세요. 저장 없이 시작하면 진행 정보가 저장되지 않아요.</small>' +
            '<div class="rowb"><button class="btn good" id="bRetry">다시 시도</button><button class="btn" id="bOff">저장 없이 시작</button></div>' + LEGAL + '</div>';
          el.querySelector('#bRetry').onclick = function () { resolve(attempt()); };
          el.querySelector('#bOff').onclick = function () { sb = null; setState('offline'); el.remove(); resolve(restore(null)); };
        });
      });
    }
    return attempt();
  };

  /* ── 저장 ── */
  function schedule(delay) {
    if (timer) return;
    timer = setTimeout(function () { timer = null; flush(false); }, delay != null ? delay : Math.max(0, lastSent + GAP - Date.now()));
  }
  function flush(force) {
    if (!sb || !dirty || inflight || halted || !curS) return Promise.resolve();
    var snap = pack(curS); dirty = false; lastSent = Date.now();
    inflight = sb.rpc('os_save', { p_data: snap, p_rev: rev, p_writer: writer, p_force: !!force }).then(function (r) {
      inflight = null;
      if (r.error) throw r.error;
      var d = r.data;
      if (d && d.ok) { rev = d.rev; failN = 0; info.at = Date.now(); setState('ok'); if (dirty) schedule(); }
      else if (d && d.conflict) { halted = true; setState('conflict'); }
    }).catch(function (e) {
      inflight = null; dirty = true; failN++;
      if (window.console) console.warn('cloud save failed', e);
      setState('error'); schedule(Math.min(60000, 5000 * failN));
    });
    return inflight;
  }
  /* 게임이 부르는 저장: 변경 표시만 하고 묶어서 보냄 */
  SV.save = function (S) { curS = S; if (!sb || halted) return; dirty = true; schedule(); };
  /* 지금 바로 저장 (저장 버튼) */
  SV.saveNow = function (S) { curS = S; if (!sb || halted) return Promise.resolve(); dirty = true; if (timer) { clearTimeout(timer); timer = null; } return inflight ? inflight.then(function () { return flush(false); }) : flush(false); };
  /* 창을 닫거나 숨길 때: 응답을 기다리지 않는 요청(keepalive)으로 마지막 상태를 보냄 */
  SV.flushNow = function () {
    if (!sb || halted || !curS || !token || !dirty) return;
    dirty = false;
    try {
      fetch(SB_URL + '/rest/v1/rpc/os_save', { method: 'POST', keepalive: true,
        headers: { apikey: SB_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_data: pack(curS), p_rev: rev, p_writer: writer, p_force: false }) });
    } catch (e) { dirty = true; }
  };
  /* 다른 기기·탭과 충돌했을 때: 'force' 이 화면의 진행으로 덮어쓰기 / 'reload' 서버 진행 불러오기 */
  SV.resolve = function (how) {
    if (how === 'force') { halted = false; dirty = true; return flush(true); }
    halted = true; location.reload(); return Promise.resolve();
  };
  SV.reset = function () {
    halted = true; dirty = false;
    if (!sb) return Promise.resolve(true);
    return sb.rpc('os_reset').then(function (r) { return !r.error; }, function () { return false; });
  };

  /* ── 계정 ── */
  SV.cloudOn = function () { return !!sb; };
  SV.linkGoogle = async function () {      // 익명 계정 → Google 계정으로 업그레이드 (같은 진행 정보 유지)
    await SV.saveNow(curS);
    var r = await sb.auth.linkIdentity({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
    if (r.error) throw r.error;
  };
  SV.signInGoogle = async function () {    // 다른 기기: Google 계정에 연결된 진행 불러오기 (이 기기의 익명 진행은 버려짐)
    halted = true;
    var r = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
    if (r.error) { halted = false; throw r.error; }
  };
  SV.signOut = async function () {         // 이 기기에서 계정 분리 (다음 접속은 새 익명 계정)
    await SV.saveNow(curS); halted = true;
    try { await sb.auth.signOut(); } catch (e) { /* noop */ }
    location.reload();
  };

  return SV;
})();
