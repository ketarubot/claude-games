'use strict';
/* ---------------- state ---------------- */
const G = {
  mode: 'title', modeT: 0, game: 'story', diff: 3, ch: 0, stage: 0, foeId: 'gyumin', bgKind: 'roof',
  round: 1, roundsToWin: 2, pW: 0, gW: 0, timer: 60, slowT: 0,
  rec: loadJSON('gyumin-fight', { w: 0, l: 0 }), prog: CHAPTERS.map(c => loadJSON(c.saveKey, { cleared: 0 })),
  vsBest: loadJSON('gyumin-vs-best', {}), easy: loadJSON('gyumin-easy', false),
  vsHero: 'me', vsFoe: 'gyumin',
  combo: 0, comboShow: 0, stats: { hits: 0, dmg: 0, maxCombo: 0, time: 0 }, roundWinner: null, koText: '',
  menu: null, menuReadyAt: 0, dlg: null, result: null,
  team: null, teamMode: 'solo', scenePartner: null, midDone: false, autoTagT: 0,
};
const fx = { parts: [], pops: [], shakeT: 0, shakeM: 0, flashT: 0, flashC: '#fff', hitStop: 0 };
let projs = [];
let hazards = []; // 바닥 빛 원, 웅덩이, 떨어지는 물체, 포물선 투사체, 바닥 쓸기
let T = 0;
let me, foe;

function enemyCfg(id) {
  const b = ENEMIES[id], vs = G.game === 'vs';
  const m = vs ? DIFF[G.diff - 1] : G.easy ? EASY : { aggr: 1, block: 1, dmg: 1, speed: 1, hp: 1 };
  const ramp = 1 + ((vs || b.boss) ? 0.08 : 0) * (G.round - 1);
  // 스테이지별 보정(외전2): 체력·데미지·실력, 진심 모드 끄기, 이름표
  const sm = (!vs && G.game === 'story' && CH().stages[G.stage] && CH().stages[G.stage].enemy === id && CH().stages[G.stage].foeMod) || {};
  const nm = !vs && G.game === 'story' && CH().nameFoes && CH().names[id];
  return { ...b, aggr: b.aggr * m.aggr * ramp, block: Math.min(0.85, b.block * m.block * ramp),
    dmg: b.dmg * m.dmg * ramp * (sm.dmg || 1), speed: b.speed * m.speed, hp: b.hp * m.hp * (sm.hp || 1),
    skill: vs ? m.skill : clamp((b.skill ?? 0.5) - (m.skillDown || 0) + (sm.skill || 0), 0.05, 1),
    noRage: !!sm.noRage, ...(nm ? { name: nm, short: nm.replace('고딩 ', '') } : {}) };
}
// 스토리 쉬움: 적이 느리고 덜 아프고 덜 막고, 반응도 느려요
const EASY = { aggr: 0.7, block: 0.55, dmg: 0.6, speed: 0.9, hp: 0.75, skillDown: 0.25 };
// side: 'me'(플레이어 팀) | 'cpu'. 규민이는 2편에서 플레이어 팀으로도 나와요.
function newFighter(id, x, face, gauge = 0, side = id === 'me' ? 'me' : 'cpu') {
  const cfg = side === 'cpu' ? enemyCfg(id) : null;
  const st = side === 'me' ? (HERO_STYLE[id] || HERO_STYLE.me) : null;
  const hp = st ? st.hp : Math.round(cfg.hp);
  return { id, side, cfg, x, y: 0, vx: 0, vy: 0, face, hp, maxHp: hp, dispHp: hp, state: 'idle', t: 0, onGround: true,
    atk: null, gauge, flash: 0, invuln: 0, blockstun: 0, stun: 0, bubble: null, justAtk: null, justJump: false,
    raged: false, speed: st ? st.speed : cfg.speed,
    scale: st ? st.scale : cfg.scale || 1, height: st ? st.height : cfg.height || 44, atkRate: st ? st.atkRate : cfg.atkRate || 1, dmgMul: st ? st.dmg : 1,
    jumpV: st ? st.jump : cfg.jumpV || JUMP, dashV: st ? st.dash : cfg.dashV || 170,
    dash: null, dashCd: 0, dashCarry: 0, ghosts: [], ghostT: 0, blockStartT: -9, airDashed: false, debuffs: {}, starsT: 0 };
}
const newAlly = (x, face, id = 'gyumin') => newFighter(id, clamp(x, 12, W - 12), face, 0, 'me');
const heroId = () => G.game === 'vs' ? G.vsHero : (G.game === 'story' && CH().hero) || 'me';
// 대전 모드 조합: [내 캐릭터, 상대]. 첫 번째가 원조 대전이고 온라인 랭킹은 원조 대전만 기록해요.
const VS_MATCHES = [['me', 'gyumin'], ['me', 'sori'], ['gyumin', 'me'], ['gyumin', 'sori'], ['sori', 'me'], ['sori', 'gyumin']];
const vsClassic = () => G.vsHero === 'me' && G.vsFoe === 'gyumin'; // 챕터마다 주인공이 달라요(외전: 임소리)
me = newFighter('me', 56, 1); foe = newFighter('gyumin', 200, -1);
const TITLE_ME = newFighter('me', 56, 1), TITLE_GYU = newFighter('gyumin', 200, -1);

/* ---------------- flow ---------------- */
function setMode(m) { G.mode = m; G.modeT = 0; }
function setMenu(items, sel = 0, back = null, delay = 0) {
  G.menu = { items, sel, back };
  while (items[G.menu.sel] && items[G.menu.sel].disabled) G.menu.sel++;
  G.menuReadyAt = T + delay;
}
function goTitle() {
  setMode('title'); G.bgKind = 'roof'; G.team = null; G.scenePartner = null;
  setMenu([{ label: '스토리 모드', act: goChapterSelect }, { label: '대전 모드', act: goVsSelect }, { label: '랭킹', act: () => goRanking() }],
    G.game === 'vs' ? 1 : 0);
}
const ch2Open = () => G.prog[0].cleared >= CHAPTERS[0].stages.length;
function goChapterSelect() {
  setMode('chapterSelect');
  const items = CHAPTERS.map((c, i) => {
    const open = i === 0 || c.alwaysOpen || ch2Open(), done = Math.min(G.prog[i].cleared, c.stages.length);
    return { label: c.title, sub: open ? `${done}/${c.stages.length}` : '1편을 먼저 깨요', star: done >= c.stages.length,
      disabled: !open, act: () => { G.ch = i; goStageSelect(); } };
  });
  items.push({ label: `난이도: ${G.easy ? '쉬움' : '보통'}`, sub: G.easy ? '적이 약해져요' : '눌러서 바꾸기', act: () => {
    G.easy = !G.easy; saveJSON('gyumin-easy', G.easy); SFX.pop();
    const sel = G.menu.sel; goChapterSelect(); G.menu.sel = sel;
  } });
  items.push({ label: '뒤로', act: goTitle });
  setMenu(items, ch2Open() ? (G.prog[1].cleared < CHAPTERS[1].stages.length ? 1 : G.ch) : 0, goTitle);
}
function goStageSelect() {
  setMode('stageSelect');
  const c = CH(), cl = G.prog[G.ch].cleared;
  const items = c.stages.map((s, i) => ({
    label: `${i + 1}. ${s.place}`, sub: i <= cl ? ENEMIES[s.enemy].short : '잠김',
    star: i < cl, disabled: i > cl, act: () => startStory(i),
  }));
  items.push({ label: '뒤로', act: goChapterSelect });
  setMenu(items, Math.min(cl, c.stages.length - 1), goChapterSelect);
}
const charName = id => HERO_STYLE[id].name;
function goVsSelect() {
  setMode('vsSelect');
  const items = VS_MATCHES.map(([h, f], i) => ({ label: `${charName(h)} vs ${charName(f)}`, sub: i === 0 ? '랭킹' : '연습',
    match: [h, f], act: () => { [G.vsHero, G.vsFoe] = [h, f]; goDifficulty(); } }));
  items.push({ label: '뒤로', act: goTitle });
  const cur = VS_MATCHES.findIndex(([h, f]) => h === G.vsHero && f === G.vsFoe);
  setMenu(items, Math.max(0, cur), goTitle);
}
function goDifficulty() {
  setMode('difficulty');
  const best = i => vsClassic() && G.vsBest[i + 1] ? `최고 ${G.vsBest[i + 1]}` : '';
  const items = DIFF.map((d, i) => ({ label: `${i + 1}단계 · ${d.name}`, sub: best(i), act: () => startVs(i + 1) }));
  items.push({ label: '뒤로', act: goVsSelect });
  setMenu(items, G.diff - 1, goVsSelect);
}
function startStory(i) {
  const s = CH().stages[i];
  G.game = 'story'; G.stage = i; G.foeId = s.enemy; G.bgKind = s.bg; G.round = 1; G.team = null; G.ally = null;
  me = newFighter(heroId(), 80, 1, 0, 'me'); foe = newFighter(s.sceneFoe || G.foeId, 176, -1, 0, 'cpu');
  const pid = typeof s.scenePartner === 'string' ? s.scenePartner : 'gyumin';
  G.scenePartner = s.team === 'tag' || s.scenePartner ? newAlly(54, 1, pid) : null;
  playDialog(i === 0 ? [...CH().prologue, ...s.pre] : s.pre, startFight);
}
function startVs(d) {
  G.game = 'vs'; G.diff = d; G.foeId = G.vsFoe; G.bgKind = 'roof'; G.scenePartner = null;
  startFight();
}
function startFight() {
  const s = G.game === 'story' ? CH().stages[G.stage] : null;
  G.roundsToWin = s ? (s.rounds || (ENEMIES[G.foeId].boss ? 2 : 1)) : 2;
  G.teamMode = s && s.team === 'tag' ? 'tag' : 'solo';
  G.midDone = false; G.scenePartner = null;
  Object.assign(G, { round: 1, pW: 0, gW: 0, stats: { hits: 0, dmg: 0, maxCombo: 0, time: 0 } });
  G.bgKind = s ? s.bg : 'roof';
  resetRound(true);
}
function resetRound(fresh) {
  const mg = fresh ? 0 : me.gauge, fg = fresh ? 0 : foe.gauge;
  me = newFighter(heroId(), 80, 1, mg, 'me');
  G.team = G.teamMode === 'tag' ? { members: [me, newAlly(80, 1)], idx: 0, cd: 0 } : null;
  foe = newFighter(G.foeId, 176, -1, fg, 'cpu'); foe.target = me;
  const st = G.game === 'story' ? CH().stages[G.stage] : null;
  G.ally = st && st.ally ? newFighter(st.ally, 56, 1, 0, 'me') : null;
  if (G.ally) { G.ally.dmgMul *= ALLY_DMG; G.ally.isAlly = true; G.allyTargetT = 2; }
  projs = []; hazards = []; fx.parts.length = 0; fx.pops.length = 0;
  for (const k in buf) buf[k] = -9;
  Object.assign(G, { timer: 60, combo: 0, comboShow: 0, slowT: 0, roundWinner: null, koText: '', autoTagT: 0 });
  aiReset();
  setMode('intro');
  SFX.bell();
}
// 태그 팀이 끝나면 대화 장면용으로 정우를 앞에, 규민을 뒤에 세워요.
function teamToScene() {
  if (!G.team) return;
  const [jw, gy] = G.team.members;
  for (const f of [jw, gy]) { f.y = 0; f.vy = 0; f.vx = 0; f.onGround = true; f.atk = null; f.hp = Math.max(f.hp, 1); f.state = 'idle'; f.bubble = null; }
  jw.x = clamp(me.x, 40, W - 40); jw.face = foe.x >= jw.x ? 1 : -1;
  gy.x = clamp(jw.x - 26 * jw.face, 12, W - 12); gy.face = jw.face;
  me = jw; G.scenePartner = gy; G.team = null;
}
function onMatchEnd(won) {
  if (G.game === 'vs') {
    const rec = { v: 1, mode: 'vs', difficulty: G.diff, won, rounds: [G.pW, G.gW], hits: G.stats.hits, damage: G.stats.dmg,
      maxCombo: G.stats.maxCombo, timeSec: Math.round(G.stats.time), hpLeft: Math.max(0, Math.round(me.hp)), at: new Date().toISOString() };
    rec.score = computeVsScore(rec);
    const classic = vsClassic();
    const res = classic ? submitResult(rec) : { practice: true };
    G.result = { ...rec, ...res, line: classic ? pick(won ? ['안경 물어내!', '다음엔 안 져..', '항복! 항복!!'] : ['메롱~ 또 와!', '안경빔 맛 어때?', 'ㅋㅋ 내가 이김'])
      : won ? foe.cfg.ko : pick(foe.cfg.taunt) };
    won ? SFX.win() : SFX.lose();
    setMode('result');
    setMenu([{ label: '다시 하기', act: () => startVs(G.diff) }, { label: '랭킹', act: () => goRanking(G.diff) }, { label: '타이틀', act: goTitle }], 0, goTitle, 1.0);
    if (classic) syncResult();
    return;
  }
  const c = CH(), s = c.stages[G.stage];
  if (won) {
    const pr = G.prog[G.ch];
    pr.cleared = Math.max(pr.cleared, G.stage + 1); saveJSON(c.saveKey, pr);
    teamToScene();
    if (G.ally) { // 최종전 동료는 대화 장면에서 미수 뒤에 서요
      const a = G.ally; Object.assign(a, { y: 0, vy: 0, vx: 0, onGround: true, atk: null, state: 'idle', bubble: null, hp: Math.max(a.hp, 1), invuln: 0 });
      a.x = clamp(me.x - 26 * me.face, 12, W - 12); a.face = me.face; G.scenePartner = a; G.ally = null;
    }
    SFX.win();
    const last = G.stage === c.stages.length - 1;
    playDialog(s.post, () => (last ? (setMode('theEnd'), SFX.win()) : startStory(G.stage + 1)));
  } else {
    SFX.lose();
    setMode('lose');
    G.loseLine = pick(foe.cfg.taunt); G.ally = null;
    setMenu([{ label: '다시 도전', act: startFight }, { label: '타이틀로', act: goTitle }], 0, goTitle, 0.8);
  }
}
// 최종전 도중 대화 이벤트: 끝나면 규민이가 팀에 들어와요.
function startMidEvent(lines) {
  G.midDone = true; projs = []; hazards = [];
  for (const f of [me, foe]) { f.atk = null; f.vx = 0; if (f.state === 'attack' || f.state === 'block' || f.state === 'walk') f.state = 'idle'; }
  playDialog(lines, () => {
    const gy = G.scenePartner || newAlly(me.x - 26 * me.face, me.face);
    G.scenePartner = null;
    G.teamMode = 'tag';
    G.team = { members: [me, gy], idx: 0, cd: 0.5 };
    setMode('fight');
    popup('이규민 합류!', W / 2, 48, P.cyan, 14, 1.4); SFX.select(); flash('#73eff7', 0.12);
  });
}

/* ---- 대전 점수 & 기록 (나중에 서버 랭킹 붙일 자리) ---- */
// 서버 함수 public.vs_score 와 같은 공식이에요. 소수 오차가 없도록 배율을 10배 정수로 계산해요.
function computeVsScore(r) {
  const mul10 = [10, 13, 17, 22, 30][r.difficulty - 1];
  let s = r.damage * 3 + r.maxCombo * 25 + r.rounds[0] * 300;
  if (r.won) s += 1000 + Math.max(0, 180 - r.timeSec) * 5 + r.hpLeft * 5;
  return Math.round(s * mul10 / 10);
}
function submitResult(rec) {
  // 이 기기에 먼저 저장하고, 온라인 랭킹용 대기열에 넣어요(보내기는 netFlush).
  const q = loadJSON(PENDING_KEY, []); q.push(rec); saveJSON(PENDING_KEY, q.slice(-20));
  const list = loadJSON('gyumin-vs-records', []);
  list.unshift(rec); saveJSON('gyumin-vs-records', list.slice(0, 20));
  const prev = G.vsBest[rec.difficulty] || 0, isBest = rec.score > prev;
  if (isBest) { G.vsBest[rec.difficulty] = rec.score; saveJSON('gyumin-vs-best', G.vsBest); }
  rec.won ? G.rec.w++ : G.rec.l++; saveJSON('gyumin-fight', G.rec);
  return { isBest, best: Math.max(prev, rec.score) };
}

/* ---------------- 온라인 랭킹 (Supabase) ---------------- */
// publishable 키는 브라우저에 넣도록 만든 공개 키예요. 실제 권한은 DB의 RLS와 함수가 막아요.
const SB_URL = 'https://ibjebejrkscyinkcjaky.supabase.co';
const SB_KEY = 'sb_publishable_OKgT9Bapovf9TO6NNZsMpw_IqxlhfxF';
const PENDING_KEY = 'gyumin-vs-pending';
const NICK_FLAG = 'gyumin-nick-set'; // 닉네임이 있는 기기만 시작할 때 대기 기록을 자동 전송(없는 사람에게 익명 계정을 만들지 않으려고)
// 서버가 "잘못된 기록"이라고 답한 코드: 다시 보내도 소용없으니 대기열에서 버려요.
const DROP_CODES = new Set(['GV001', '23514', '23505', '22P02', '22003', '22007', '22008']);
const NET = { sb: null, ready: null, uid: null, nick: null, busy: null };
// 저장된 로그인의 계정이 서버에서 사라졌을 때(계정 삭제 등) 받는 오류들
const AUTH_GONE = new Set(['user_not_found', 'bad_jwt', 'session_not_found', 'refresh_token_not_found']);
const authGone = err => !!err && (AUTH_GONE.has(err.code) || err.status === 401 || err.status === 403 || /does not exist|not found/i.test(err.message || ''));
// 이 기기의 로그인 정보를 버리고 새 익명 계정으로 시작해요.
async function newAnonSession() {
  try { await NET.sb.auth.signOut({ scope: 'local' }); } catch (e) {}
  const r = await NET.sb.auth.signInAnonymously();
  if (r.error) throw r.error;
  NET.nick = null; saveJSON(NICK_FLAG, 0);
  NET.uid = r.data.session.user.id;
  return r.data.session;
}
function netInit() {
  if (NET.ready) return NET.ready;
  NET.ready = (async () => {
    if (!window.supabase || !window.supabase.createClient) throw new Error('supabase sdk unavailable');
    NET.sb = NET.sb || window.supabase.createClient(SB_URL, SB_KEY);
    let session = (await NET.sb.auth.getSession()).data.session;
    if (session) { // 서버에 이 계정이 아직 있는지 확인 (지워졌으면 새 계정, 네트워크 오류면 오프라인 처리)
      const u = await NET.sb.auth.getUser();
      if (u.error || !u.data || !u.data.user) {
        if (authGone(u.error)) session = await newAnonSession();
        else throw u.error || new Error('auth check failed');
      }
    }
    if (!session) session = await newAnonSession();
    NET.uid = session.user.id;
    const { data, error } = await NET.sb.from('players').select('nickname').eq('id', NET.uid).maybeSingle();
    if (error) throw error;
    NET.nick = data ? data.nickname : null;
    if (NET.nick) saveJSON(NICK_FLAG, 1);
  })();
  NET.ready.catch(() => { NET.ready = null; });
  return NET.ready;
}
// 대기열의 기록을 차례로 보내요. 마지막으로 보낸 기록의 순위 정보를 돌려줘요.
function netFlush() {
  if (NET.busy) return NET.busy;
  NET.busy = (async () => {
    await netInit();
    if (!NET.nick) return 'needNick';
    let last = null;
    for (let q = loadJSON(PENDING_KEY, []); q.length; q = loadJSON(PENDING_KEY, [])) {
      const rec = q[0];
      const { data, error } = await NET.sb.rpc('submit_vs_record', { p: rec });
      if (error && !DROP_CODES.has(error.code)) throw error;
      saveJSON(PENDING_KEY, q.slice(1));
      if (!error) last = { ...data, difficulty: rec.difficulty, at: rec.at };
    }
    return last;
  })();
  NET.busy.finally(() => { NET.busy = null; }).catch(() => {});
  return NET.busy;
}
function netSetNickname(nick) {
  return netInit().then(async () => {
    let { data, error } = await NET.sb.rpc('set_nickname', { p_nickname: nick });
    if (error && error.code === '23503') { // 로그인은 남았는데 계정이 서버에서 지워짐 → 새 계정으로 한 번 더
      await newAnonSession();
      ({ data, error } = await NET.sb.rpc('set_nickname', { p_nickname: nick }));
    }
    if (error) throw error;
    NET.nick = data;
    saveJSON(NICK_FLAG, 1);
    return data;
  });
}
// 결과 화면의 온라인 상태: 'sending' | 'needNick' | 'later' | 'offline' | { rank, total, best, score }
function syncResult() {
  const res = G.result;
  if (!res) return;
  res.net = 'sending';
  netFlush().then(r => {
    if (G.result !== res) return;
    if (r === 'needNick') { res.net = 'needNick'; openNick(syncResult, () => { res.net = 'later'; }); }
    else res.net = r && r.at === res.at ? r : 'offline';
  }).catch(() => { if (G.result === res) res.net = 'offline'; });
}

/* ---- 닉네임 입력 창 ---- */
const nickBox = document.getElementById('nickBox'), nickInput = document.getElementById('nickInput');
const nickErr = document.getElementById('nickErr');
let nickCb = null;
const nickOpen = () => !nickBox.hidden;
function openNick(onDone, onLater) {
  nickCb = { onDone, onLater };
  nickInput.value = NET.nick || ''; nickErr.textContent = '';
  nickBox.hidden = false;
  for (const k in held) held[k] = false;
  setTimeout(() => nickInput.focus(), 30);
}
function closeNick(later) {
  nickBox.hidden = true; nickInput.blur();
  const cb = nickCb; nickCb = null;
  if (cb) (later ? cb.onLater : cb.onDone)?.();
}
document.getElementById('nickForm').addEventListener('submit', e => {
  e.preventDefault();
  const v = nickInput.value.trim().replace(/\s+/g, ' ');
  if (v.length < 2 || v.length > 10) { nickErr.textContent = '2~10글자로 써 주세요'; return; }
  nickErr.textContent = '등록 중...';
  netSetNickname(v).then(() => closeNick(false))
    .catch(err => { nickErr.textContent = err && err.code === 'GV001' ? '2~10글자로 써 주세요' : '인터넷 연결을 확인해 주세요'; });
});
document.getElementById('nickLater').addEventListener('click', () => closeNick(true));
nickBox.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') closeNick(true); });

/* ---- 랭킹 화면 ---- */
const RANK_BACK = { x: 4, y: 3, w: 30, h: 13 }, RANK_NICK = { x: W - 74, y: 3, w: 52, h: 13 };
const rankTab = i => ({ x: 10 + i * 48, y: 20, w: 44, h: 14 });
function goRanking(d = G.diff) {
  setMode('ranking'); G.bgKind = 'roof';
  G.rank = { d, rows: null, mine: null, status: 'loading', req: 0 };
  loadRanking();
}
async function loadRanking() {
  const R = G.rank, req = ++R.req;
  R.status = 'loading';
  try {
    await netInit();
    if (NET.nick && loadJSON(PENDING_KEY, []).length) await netFlush().catch(() => {});
    const [lb, mine] = await Promise.all([
      NET.sb.rpc('get_leaderboard', { p_difficulty: R.d, p_limit: 8 }),
      NET.sb.rpc('get_my_rank', { p_difficulty: R.d }),
    ]);
    if (req !== R.req || G.rank !== R) return;
    if (lb.error) throw lb.error;
    if (mine.error) throw mine.error;
    R.rows = lb.data; R.mine = mine.data; R.status = 'ok';
  } catch (e) {
    if (req === R.req) R.status = 'error';
  }
}
function rankSetDiff(d) {
  if (d < 1 || d > 5 || d === G.rank.d) return;
  G.rank.d = d; G.rank.rows = null; G.rank.mine = null; SFX.pop(); loadRanking();
}
function rankNick() { openNick(() => { loadRanking(); }, null); }

/* ---------------- dialogue ---------------- */
const lineText = ln => (typeof ln.text === 'function' ? ln.text() : ln.text);
const changesScene = ln => ln.scene || ln.foe || ln.partner !== undefined;
const poof = x => burst(x, GROUND - 24, 14, [P.white, '#c9d4df'], 60);
function playDialog(lines, done) {
  setMode('story');
  G.dlg = { lines, i: 0, t0: T, done, lastC: 0, wrapped: null };
  applyLine(lines[0]);
}
function applyLine(ln) {
  if (ln.scene) {
    G.bgKind = ln.scene;
    me = newFighter(heroId(), 80, 1, 0, 'me'); foe = newFighter(ln.foe || G.foeId, 176, -1, 0, 'cpu');
    G.scenePartner = ln.partner ? newAlly(54, 1, ln.partner === true ? 'gyumin' : ln.partner) : null;
  } else {
    if (ln.foe && foe.id !== ln.foe) { foe = newFighter(ln.foe, foe.x, foe.face, 0, 'cpu'); poof(foe.x); }
    if (ln.partner !== undefined && !!G.scenePartner !== !!ln.partner) {
      if (ln.partner) { G.scenePartner = newAlly(me.x - 26 * me.face, me.face, ln.partner === true ? 'gyumin' : ln.partner); poof(G.scenePartner.x); }
      else { poof(G.scenePartner.x); G.scenePartner = null; }
    }
  }
  if (G.dlg) G.dlg.wrapped = null;
}
function dlgAdvance() {
  const d = G.dlg, str = lineText(d.lines[d.i]);
  if ((T - d.t0) * 32 < str.length) { d.t0 = T - 999; return; }
  d.i++;
  if (d.i >= d.lines.length) { const done = d.done; G.dlg = null; done(); return; }
  d.t0 = T; d.lastC = 0;
  applyLine(d.lines[d.i]);
  SFX.pop();
}
function dlgSkip() {
  const d = G.dlg;
  for (let i = d.i + 1; i < d.lines.length; i++) if (changesScene(d.lines[i])) applyLine(d.lines[i]);
  G.dlg = null; d.done();
}
const SKIP_BTN = { x: W - 74, y: 3, w: 52, h: 13 };

/* ---------------- effects ---------------- */
function burst(x, y, n, colors, spd = 60, kind = 'px', grav = 120) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = rand(spd * 0.4, spd), life = rand(0.25, 0.55);
    fx.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, g: grav, life, max: life,
      color: pick(colors), size: Math.random() < 0.3 ? 2 : 1, kind });
  }
}
function dust(x) { for (let i = 0; i < 6; i++) fx.parts.push({ x: x + rand(-6, 6), y: GROUND - 1, vx: rand(-30, 30), vy: rand(-20, -5), g: 30, life: 0.35, max: 0.35, color: '#c9d4df', size: 2, kind: 'px' }); }
function popup(str, x, y, color = P.white, size = 12, life = 0.7) { fx.pops.push({ str, x, y, color, size, life, max: life }); }
function shake(m, t) { fx.shakeM = Math.max(fx.shakeM, m); fx.shakeT = Math.max(fx.shakeT, t); }
function flash(c, t) { fx.flashC = c; fx.flashT = t; }
function updateFx(dt) {
  for (const p of fx.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt; }
  fx.parts = fx.parts.filter(p => p.life > 0);
  for (const p of fx.pops) { p.y -= 16 * dt; p.life -= dt; }
  fx.pops = fx.pops.filter(p => p.life > 0);
  fx.shakeT = Math.max(0, fx.shakeT - dt); if (fx.shakeT === 0) fx.shakeM = 0;
  fx.flashT = Math.max(0, fx.flashT - dt);
  G.comboShow = Math.max(0, G.comboShow - dt);
}

/* ---------------- input ---------------- */
const held = { left: false, right: false, up: false, block: false };
const buf = { punch: -9, kick: -9, special: -9, up: -9, tag: -9, dash: -9 };
const lastTap = { left: -9, right: -9 };
let dashKey = null;
function press(k) {
  if (k === 'left' || k === 'right') { // 같은 방향을 0.25초 안에 두 번 = 대시
    if (T - lastTap[k] < 0.25) { buf.dash = T; dashKey = k; lastTap[k] = -9; } else lastTap[k] = T;
  }
  if (k === 'dash') dashKey = held.left ? 'left' : held.right ? 'right' : null;
  if (k in buf) buf[k] = T; if (k in held) held[k] = true;
}
function release(k) { if (k in held) held[k] = false; }
function takeAttack() {
  let best = null, bt = -9;
  for (const k of ['punch', 'kick', 'special']) if (T - buf[k] < 0.15 && buf[k] > bt) { best = k; bt = buf[k]; }
  return best;
}
const MENU_MODES = new Set(['title', 'chapterSelect', 'stageSelect', 'vsSelect', 'difficulty', 'result', 'lose', 'pause']);
const FIGHT_MODES = ['intro', 'fight', 'ko', 'roundEnd'];
const PAUSE_BTN = { x: W / 2 + 12, y: 19, w: 14, h: 14 }; // 타이머 아래, 소리 버튼 오른쪽

/* ---------------- 일시정지 ---------------- */
function pauseGame() {
  if (!FIGHT_MODES.includes(G.mode) || nickOpen()) return;
  G.paused = { mode: G.mode, modeT: G.modeT, view: 'menu' };
  for (const k in held) held[k] = false;
  for (const k in buf) buf[k] = -9;
  for (const b of document.querySelectorAll('#pad button.on')) b.classList.remove('on');
  setMode('pause'); SFX.pop();
  document.body.classList.remove('tagmode');
  const story = G.game === 'story';
  const leave = () => { G.paused = null; G.team = null; story ? goStageSelect() : goDifficulty(); };
  setMenu([
    { label: '계속하기', act: resumeGame },
    { label: '조작 가이드', act: () => { G.paused.view = 'guide'; } },
    { label: '처음부터 다시', act: () => { G.paused = null; startFight(); } },
    { label: story ? '스테이지 선택으로' : '난이도 선택으로', act: leave },
  ], 0, resumeGame);
}
function resumeGame() {
  const pz = G.paused; if (!pz) return;
  G.paused = null; G.mode = pz.mode; G.modeT = pz.modeT;
  for (const k in held) held[k] = false;
}
const GUIDE_KEYS = () => (touchUI() ? [
  ['이동', '◀ ▶'], ['점프', '▲'], ['펀치 / 킥', '펀치 · 킥'], ['막기', '막기'], ['필살기', '필살'],
  ['대시', '◀◀ / ▶▶ 두 번 탭'], ['교대(협동)', '교대'], ['일시정지', '화면 위 ∥ 버튼'],
] : [
  ['이동', '← →  (A D)'], ['점프', '↑ / Space'], ['펀치', 'J'], ['킥', 'K'], ['막기', 'L / ↓'], ['필살기', 'I'],
  ['대시', '←← →→ / Shift'], ['교대(협동)', 'O'], ['일시정지', 'Esc / P'], ['소리 켜기/끄기', 'M'],
]);
const GUIDE_TIPS = [
  '바닥에 그림자·빛 원이 보이면 피하기!',
  '3번 연속 막으면 상대를 튕겨내요 (콤보 기회!)',
  '맞기 직전 막기 = 퍼펙트 가드 (피해 0, 게이지 +20)',
  '보스·주인공 필살기는 디버프! 머리 위 아이콘 확인',
  '게이지가 차면 필살기 (규민이는 절반만 차도 안경빔)',
];
const isMenu = () => MENU_MODES.has(G.mode) && G.menu;
function menuNav(d) {
  const m = G.menu, n = m.items.length;
  let s = m.sel;
  for (let i = 0; i < n; i++) { s = (s + d + n) % n; if (!m.items[s].disabled) break; }
  if (s !== m.sel) { m.sel = s; SFX.pop(); }
}
function menuConfirm() {
  if (T < G.menuReadyAt) return;
  const it = G.menu.items[G.menu.sel];
  if (!it || it.disabled) { SFX.nope(); return; }
  SFX.select(); it.act();
}
function menuTap(x, y) {
  if (T < G.menuReadyAt) return;
  G.menu.items.forEach((it, i) => {
    const r = it.rect; if (!r) return;
    if (x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]) {
      if (it.disabled) { SFX.nope(); return; }
      G.menu.sel = i; SFX.select(); it.act();
    }
  });
}
// 메뉴/대화/엔딩에서의 입력 (키보드와 터치 버튼 공용)
function uiInput(k) {
  if (G.mode === 'pause' && G.paused && G.paused.view === 'guide') { if (k) { G.paused.view = 'menu'; SFX.pop(); } return true; }
  if (isMenu()) {
    if (k === 'prev') menuNav(-1); else if (k === 'next') menuNav(1);
    else if (k === 'ok') menuConfirm(); else if (k === 'back' && G.menu.back) { SFX.pop(); G.menu.back(); }
    return true;
  }
  if (G.mode === 'story') { if (k === 'ok' || k === 'next') dlgAdvance(); else if (k === 'back') dlgSkip(); return true; }
  if (G.mode === 'theEnd') { if (G.modeT > 1.5 && (k === 'ok' || k === 'back')) goTitle(); return true; }
  if (G.mode === 'ranking') {
    if (k === 'prev') rankSetDiff(G.rank.d - 1); else if (k === 'next') rankSetDiff(G.rank.d + 1);
    else if (k === 'back') { SFX.pop(); goTitle(); }
    return true;
  }
  return false;
}
const UI_KEYS = { ArrowUp: 'prev', KeyW: 'prev', ArrowLeft: 'prev', KeyA: 'prev', ArrowDown: 'next', KeyS: 'next',
  ArrowRight: 'next', KeyD: 'next', Enter: 'ok', Space: 'ok', KeyJ: 'ok', KeyZ: 'ok', Escape: 'back', Backspace: 'back', KeyP: 'back' };
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', Space: 'up',
  ArrowDown: 'block', KeyS: 'block', KeyL: 'block', KeyJ: 'punch', KeyZ: 'punch', KeyK: 'kick', KeyX: 'kick',
  KeyI: 'special', KeyC: 'special', KeyO: 'tag', KeyV: 'tag', ShiftLeft: 'dash', ShiftRight: 'dash' };
addEventListener('keydown', e => {
  if (nickOpen()) return; // 닉네임 입력 중에는 게임 키를 쓰지 않아요
  ac();
  if (G.mode === 'pause' && G.paused && G.paused.view === 'guide') { // 가이드에서는 아무 키나 누르면 돌아가요
    e.preventDefault(); if (!e.repeat) { G.paused.view = 'menu'; SFX.pop(); } return;
  }
  if (e.code === 'KeyM') { if (!e.repeat) toggleMute(); return; }
  const ui = UI_KEYS[e.code];
  if (G.mode === 'ranking' && e.code === 'KeyN') { e.preventDefault(); rankNick(); return; }
  if ((e.code === 'Escape' || e.code === 'KeyP') && FIGHT_MODES.includes(G.mode)) { e.preventDefault(); if (!e.repeat) pauseGame(); return; }
  if (MENU_MODES.has(G.mode) || G.mode === 'story' || G.mode === 'theEnd' || G.mode === 'ranking') {
    if (ui) { e.preventDefault(); if (!e.repeat) uiInput(ui); }
    return;
  }
  const k = KEYS[e.code];
  if (!k) return;
  e.preventDefault();
  if (!e.repeat) press(k);
});
addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) release(k); });
addEventListener('blur', () => { for (const k in held) held[k] = false; pauseGame(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); }); // 다른 탭/앱으로 가면 자동 일시정지

const PAD_UI = { left: 'prev', up: 'prev', right: 'next', punch: 'ok', kick: 'ok', special: 'ok', block: 'back' };
for (const b of document.querySelectorAll('#pad button')) {
  const k = b.dataset.k;
  const down = e => {
    e.preventDefault(); ac(); try { b.setPointerCapture(e.pointerId); } catch (err) {} b.classList.add('on');
    if (!uiInput(PAD_UI[k])) press(k);
  };
  const up = e => { e.preventDefault(); b.classList.remove('on'); release(k); };
  b.addEventListener('pointerdown', down);
  b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up);
  b.addEventListener('lostpointercapture', up);
  b.addEventListener('contextmenu', e => e.preventDefault());
}
const specialBtn = document.querySelector('#pad button[data-k="special"]');

function toLogical(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
function toggleMute() {
  muted = !muted;
  try { localStorage.setItem('gyumin-muted', muted ? '1' : '0'); } catch (e) {}
  if (!muted) SFX.pop();
}
const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); ac();
  const { x, y } = toLogical(e), m = muteRect();
  if (FIGHT_MODES.includes(G.mode) && x >= PAUSE_BTN.x - 3 && x <= PAUSE_BTN.x + PAUSE_BTN.w + 6 && y <= PAUSE_BTN.y + PAUSE_BTN.h + 4) { pauseGame(); return; }
  if (G.mode === 'pause' && G.paused && G.paused.view === 'guide') { uiInput('ok'); return; }
  if (Math.abs(x - m.x - 6) < 10 && Math.abs(y - m.y - 5) < 9) { toggleMute(); return; }
  if (isMenu()) { menuTap(x, y); return; }
  if (G.mode === 'story') { if (inRect(x, y, SKIP_BTN)) dlgSkip(); else dlgAdvance(); return; }
  if (G.mode === 'theEnd') uiInput('ok');
  if (G.mode === 'ranking') {
    if (inRect(x, y, RANK_BACK)) { SFX.pop(); goTitle(); return; }
    if (inRect(x, y, RANK_NICK)) { rankNick(); return; }
    for (let i = 0; i < 5; i++) if (inRect(x, y, rankTab(i))) { rankSetDiff(i + 1); return; }
  }
});
