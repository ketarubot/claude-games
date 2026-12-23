/* 클라우드 저장(Supabase). 게임은 언제나 이 기기의 저장으로 바로 시작하고, 서버와는 뒤에서 맞춘다.
   로그인하지 않으면 익명 계정이라 이 브라우저의 이 주소에서만 이어진다. Google을 연결하면 기기나 주소(알파판 → 정식판)가 달라도 이어진다. */
const URL_ = 'https://ibjebejrkscyinkcjaky.supabase.co', PUBLIC_KEY = 'sb_publishable_OKgT9Bapovf9TO6NNZsMpw_IqxlhfxF';   // 공개용 키. 권한은 서버의 함수가 막는다
const SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.0/dist/umd/supabase.js';
const META = 'whip-jeongwoo-cloud', GAP = 30, NEAR = 60;      // 저장 간격(초), 서버에 못 올린 플레이가 이보다 짧으면 묻지 않는다
/* state: off 꺼짐 | wait 아직 저장할 것이 없음 | busy 연결 중 | ok | error 다시 시도 중 | ask 고르는 중 | old 게임이 옛 버전 */
export const info = { state: 'off', at: 0, google: false, email: '' };
let H = null, sb = null, uid = null, token = null, rev = 0, running = false, halted = false, fails = 0, next = 0, shownAt = 0, hiddenAt = 0, sentTime = -1;
const store = { get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* 저장소를 쓸 수 없는 환경 */ } } };
let meta = {}; const note = o => { meta = { ...meta, ...o }; store.set(META, JSON.stringify(meta)); };
const uuid = () => crypto.randomUUID?.() || '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
const now = () => performance.now() / 1000;
const limit = (p, sec = 15) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('시간 초과')), sec * 1000))]);
const fresh = S => !S.workers.length && !S.total;             // 아직 아무것도 하지 않은 새 게임

/* H: { S, snap(), parse(data), replace(data), saveLocal(), ask(title, text, buttons), toast(text), changed() } */
export function start(host) {
  H = host; try { meta = JSON.parse(store.get(META)) || {}; } catch (_) { meta = {}; } if (!meta.dev) note({ dev: uuid() });
  info.state = 'busy'; shownAt = now(); setInterval(beat, 1000); beat();
  document.addEventListener('visibilitychange', () => { if (document.hidden) { hiddenAt = now(); leave(); } else if (now() - hiddenAt > 20) { shownAt = now(); sentTime = -1; next = 0; } });
  addEventListener('pagehide', leave);
}
const set = s => { info.state = s; H.changed?.(); };
/* 1초마다: 연결이 없으면 연결하고, 때가 되면 올린다. 숨겨진 탭은 다른 기기를 방해하지 않게 쉰다 */
async function beat() {
  if (running || halted || document.hidden || now() < next) return; running = true;
  try { if (!uid) await connect(); else if (H.S.stats.time !== sentTime) await push(false); fails = 0; next = now() + (uid ? GAP : 5); }
  catch (e) { console.warn('클라우드 저장 실패', e); if (/^(PGRST30|42501)/.test(e.code || '')) uid = null; fails++; next = now() + Math.min(120, 10 * fails); set('error'); }
  running = false;
}
function loadSdk() {
  if (window.supabase?.createClient) return Promise.resolve();
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = SDK; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('SDK를 불러오지 못함')); }; document.head.append(s); });
}
/* Google에서 돌아온 주소에 남은 실패 이유를 읽고 지운다 */
function backFromGoogle() {
  const u = new URL(location.href), h = new URLSearchParams(u.hash.slice(1)), q = k => u.searchParams.get(k) || h.get(k), code = q('error_code'), why = q('error_description'); if (!code && !why) return null;
  ['error', 'error_code', 'error_description', 'sb'].forEach(k => u.searchParams.delete(k)); u.hash = ''; history.replaceState(null, '', u.pathname + u.search); return { code, why };
}
const must = r => { if (r.error) throw r.error; return r.data; };
const gone = e => ['user_not_found', 'session_not_found', 'refresh_token_not_found', 'refresh_token_already_used', 'bad_jwt'].includes(e?.code) || e?.name === 'AuthSessionMissingError' || e?.status === 401 || e?.status === 403;
let back;
async function connect() {
  if (back === undefined) back = backFromGoogle();
  await limit(loadSdk());
  if (!sb) { sb = window.supabase.createClient(URL_, PUBLIC_KEY, { auth: { flowType: 'pkce' } }); sb.auth.onAuthStateChange((_, s) => { token = s?.access_token || null; }); }
  let s = (await limit(sb.auth.getSession())).data.session, user = null;
  if (s) { const r = await limit(sb.auth.getUser()); if (r.error) { if (!gone(r.error)) throw r.error; s = null; await sb.auth.signOut({ scope: 'local' }).catch(() => {}); if (meta.google) { note({ google: false }); H.toast('Google 연결이 풀렸어요. 설정에서 다시 연결해 주세요.'); } } else user = r.data.user; }
  if (meta.wiped) { if (s) must(await limit(sb.rpc('wj_reset'))); note({ wiped: false, uid: null, rev: 0 }); }
  if (back) { const b = back; back = null; if (b.code === 'identity_already_exists') return void switchAsk(); H.toast('Google 연결에 실패했어요. 잠시 뒤 다시 해 주세요.'); console.warn('Google 연결 실패', b.why); }
  if (!s) {
    if (fresh(H.S)) return set('wait');                       // 해 보지도 않은 사람의 계정은 만들지 않는다
    const d = must(await limit(sb.auth.signInAnonymously())); s = d.session; user = d.user || s.user;
  }
  token = s.access_token; info.google = !user.is_anonymous; info.email = user.email || ''; 
  const row = must(await limit(sb.rpc('wj_load'))); uid = user.id;
  if (info.google && !meta.google) H.toast('Google 계정과 연결됐어요. 이제 어디서든 이어서 할 수 있어요.');
  note({ google: info.google }); await settle(row);
}
/* 서버의 저장과 이 기기의 저장 중 무엇을 쓸지 정한다 */
async function settle(row) {
  if (!row) { rev = 0; return push(true); }
  let C; try { C = H.parse(row.data); } catch (_) { halted = true; return set('old'); }   // 더 새로운 버전의 저장을 옛 화면이 덮어쓰지 않는다
  rev = row.rev; const S = H.S, same = meta.uid === uid;
  if (fresh(S)) return fresh(C) ? push(true) : adopt(row);
  if (same && (row.writer === meta.dev || row.rev === meta.rev)) return push(false);
  /* 다른 기기에서 이어서 했고, 이 기기에는 새로 한 것이 거의 없으면 묻지 않고 불러온다 */
  if (same && S.stats.time - meta.time <= NEAR && C.stats.time >= meta.time && now() - shownAt < 45 && Date.now() - (meta.took || 0) > 120000) return adopt(row);
  halted = true; set('ask');
  H.ask('어느 진행으로 할까요?', '서버에 다른 진행이 저장되어 있어요. 고르지 않은 쪽은 지워져요.', [[`이 기기의 진행<br><small>${H.sum(S)}</small>`, async () => { halted = false; if (!await again(() => push(true))) next = 0; }], [`서버의 진행<br><small>${H.sum(C)}</small>`, () => { halted = false; adopt(row); }]]);
}
async function again(f) { try { await f(); return true; } catch (e) { console.warn('클라우드 저장 실패', e); set('error'); rev = -1; return false; } }
/* 서버의 진행을 이 기기에 쓰고 다시 연다. 덮어쓴 진행은 이 기기에 한 벌 남긴다 */
function adopt(row) {
  halted = true; if (!H.replace(row.data)) { set('error'); return H.toast('이 브라우저에는 진행을 저장할 수 없어서 불러오지 못했어요.'); }
  note({ uid, rev: row.rev, time: +row.data.stats?.time || 0, took: Date.now(), loaded: true }); location.reload();
}
export const justLoaded = () => { if (!meta.loaded) return false; note({ loaded: false }); return true; };
async function push(force) {
  const data = H.snap(), r = must(await limit(sb.rpc('wj_save', { p_data: data, p_rev: rev, p_writer: meta.dev, p_force: force })));
  if (r.conflict) return settle(must(await limit(sb.rpc('wj_load'))));
  rev = r.rev; sentTime = data.stats.time; note({ uid, rev, time: data.stats.time }); info.at = Date.now(); set('ok');
}
/* 창을 닫거나 숨길 때는 답을 기다리지 않고 보낸다 */
function leave() {
  if (!uid || !token || halted || H.S.stats.time === sentTime) return; const body = JSON.stringify({ p_data: H.snap(), p_rev: rev, p_writer: meta.dev, p_force: false }); if (body.length > 60000) return;
  sentTime = H.S.stats.time; try { fetch(`${URL_}/rest/v1/rpc/wj_save`, { method: 'POST', keepalive: true, headers: { apikey: PUBLIC_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body }).catch(() => {}); } catch (_) { /* 다음에 연결할 때 올린다 */ }
}
/* ── 계정 ── */
const goBack = () => ({ redirectTo: location.origin + location.pathname });
async function signIn() { halted = true; H.saveLocal(); try { must(await sb.auth.signInWithOAuth({ provider: 'google', options: goBack() })); } catch (e) { halted = false; console.warn(e); H.toast('Google 로그인을 열지 못했어요.'); } }
/* 익명 계정이 있으면 그 계정에 Google을 붙이고(진행이 그대로 남는다), 없으면 바로 로그인한다 */
export async function google() {
  if (!sb) return H.toast('아직 서버에 연결하지 못했어요. 잠시 뒤 다시 눌러 주세요.');
  const s = (await sb.auth.getSession()).data.session; if (!s?.user?.is_anonymous) return signIn();
  H.saveLocal(); try { if (uid && !halted) await push(false); must(await sb.auth.linkIdentity({ provider: 'google', options: goBack() })); } catch (e) { if (e.code === 'identity_already_exists') return switchAsk(); console.warn(e); H.toast('Google 연결을 열지 못했어요.'); }
}
function switchAsk() {
  halted = true; set('ask');
  H.ask('이미 쓰던 Google 계정이에요', '이 계정으로 로그인하면 그 계정에 저장된 진행을 불러올 수 있어요. 이 브라우저에서 로그인하지 않고 하던 이 사이트의 다른 게임은 이어지지 않을 수 있어요.', [['로그인하기', signIn], ['그만두기', () => { halted = false; uid = null; next = 0; }]]);
}
/* 이 기기에서만 계정을 뗀다. 이 기기의 진행은 남는다 */
export async function signOut() { H.saveLocal(); try { await push(false); } catch (_) { /* 이 기기에는 남아 있다 */ } halted = true; await sb.auth.signOut({ scope: 'local' }).catch(() => {}); note({ uid: null, rev: 0, google: false }); location.reload(); }
/* 처음부터: 서버의 저장도 지운다. 연결이 안 되면 다음에 연결할 때 지운다 */
export async function wipe() { if (!H) return; halted = true; note({ wiped: true, uid: null, rev: 0 }); if (!uid) return; try { must(await limit(sb.rpc('wj_reset'), 4)); note({ wiped: false }); } catch (_) { /* 다음 연결 때 지운다 */ } }
