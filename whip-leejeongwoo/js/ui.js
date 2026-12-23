/* 화면(DOM) */
import * as M from './sim.js';
import { eraName, WORKPLACES, WP, wpName, hallName, JOBS, workerName, josa } from './data.js';
import { BAL as B } from './balance.js';
import { ZONES, GRADES, GRADE_COLORS, SP, SIZES, COLORS, GIANT, WHIPS, WHIP, SPECIES, COLOR_KEYS, ERAS } from './data.js';
import { portrait, whipIcon } from './portrait.js';
import * as preview from './preview.js';
import { info as cloud } from './cloud.js';
import { sfx } from './audio.js';
const $ = s => document.querySelector(s);
export const html = s => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstElementChild; };
let S, act, cur = null, sig = '';
const labels = [], more = {};

export function init(state, actions) {
  S = state; act = actions;
  $('#ui').append(html(`<div id="top">
    <div id="lt"><div id="power" class="card"><div class="n"><span id="pw">0</span><small>문명력</small></div><div class="r" id="pr"></div><div class="l" id="lu"></div></div><button class="btn" id="gear" data-a="settings" aria-label="설정">⚙️</button><span id="ml" hidden></span><div id="tip" hidden><button class="btn" data-a="google"></button><button class="btn" data-a="tipClose" aria-label="안내 닫기">✕</button></div></div>
    <div id="era" class="card"><div class="t"><b id="en"></b><span id="ep"></span></div><div class="bar"><i id="eb"></i></div><button class="btn go" id="eg"></button></div>
  </div>`));
  $('#ui').append(html('<div id="combo" hidden><b></b><div class="bar"><i></i></div></div>'));
  $('#eg').onclick = () => act.advance();
  $('#ui').prepend(html('<div id="labels"></div>')); $('#ui').prepend(html('<div id="zones" hidden></div>'));
  for (const z of ZONES) $('#zones').append(html(`<span class="zone">${z}</span>`));
  for (let n = 0; n < B.city.lots; n++) { const e = html('<button class="lab"></button>'); e.onclick = () => openLot(n); $('#labels').append(e); labels[n] = e; }
  for (const k of ['hall', 'next']) { const e = html(`<button class="lab ${k}"></button>`); e.onclick = openHall; $('#labels').append(e); more[k] = e; }
  $('#ui').append(html(`<section id="panel" class="card" hidden><header><h2></h2><button class="btn x" aria-label="닫기">✕</button></header><div class="body"></div></section>`));
  const btns = l => l.map(([k, i, n]) => `<button class="tab" data-a="tab:${k}" data-k="${k}"><i>${i}</i>${n}<u hidden></u></button>`).join('');
  $('#ui').append(html(`<nav id="nav" aria-label="화면">${btns(VIEWS)}</nav>`)); $('#ui').append(html(`<nav id="side" aria-label="창">${btns(WINDOWS)}</nav>`));
  $('#ui').append(html('<div id="throw" hidden><p></p><button class="btn go" data-a="throwIt"></button></div>'));
  $('#panel .x').onclick = close; $('#ui').addEventListener('click', onAction);
}
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const setHtml = (e, t) => { if (e._t !== t) e.innerHTML = e._t = t; };
/* 1초에 10번쯤 부른다 */
export function refresh() {
  const c = M.eraCost(S), k = Math.min(1, S.power / c);
  $('#pw').textContent = M.fmt(S.power); $('#pr').textContent = `초당 +${M.fmt(M.rate(S))}`;
  setHtml($('#lu'), `🍱 <b>${Math.floor(S.lunch)}</b>/${M.lunchCap(S)} <small>${S.lunch >= M.lunchCap(S) ? '가득 참' : `분당 +${M.lunchRate(S).toFixed(1)}`}</small>`);
  const ml = $('#ml'); ml.hidden = !(S.meal > 0); setHtml(ml, `🍱 새참 ×${B.meal.mul} <b>${clock(S.meal)}</b>`);
  $('#en').textContent = eraName(S.era); $('#ep').textContent = `${Math.floor(k * 100)}%`; $('#eb').style.transform = `scaleX(${k})`;
  const b = $('#eg'); b.textContent = `${eraName(S.era + 1).replace('은하 문명', '은하')}로 · ${M.fmt(c)}`; b.disabled = k < 1; tip(); combo(); redraw(); measure();
}

let shown = 0;
export function combo() {
  const n = S.rt.combo, el = $('#combo'); el.hidden = n < 2; if (n < 2) { shown = n; return; }
  if (n !== shown) { shown = n; el.querySelector('b').innerHTML = `${n} 콤보 <small>보너스 ×${M.comboMul(S).toFixed(1)}</small>`; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); el.classList.toggle('max', n >= B.slack.comboMax); }
  el.querySelector('i').style.transform = `scaleX(${Math.max(0, S.rt.comboT / M.comboTime(S))})`;
}
/* ── 패널: draw()가 만든 HTML이 바뀔 때만 다시 그린다 ── */
export function open(title, draw, cls = '') { cur = { title, draw }; sig = ''; const p = $('#panel'); p.hidden = false; p.className = 'card ' + cls; $('#panel .body').scrollTop = 0; redraw(); measure(); act.onPanel?.(); marks(); }
export function close() { closeLook(); cur = null; $('#panel').hidden = true; measure(); act.onPanel?.(); marks(); }
export const isOpen = () => !!cur;
/* 창이 가린 폭(r)과 높이(b). 뒤 화면은 남은 곳의 가운데를 쓴다 */
export const pad = { r: 0, b: 0 };
function measure() {
  pad.r = pad.b = 0; if (cur) { const p = $('#panel').getBoundingClientRect(); if (p.width > innerWidth * 0.75) pad.b = innerHeight - p.top; else pad.r = innerWidth - p.left; }
  $('#ui').style.setProperty('--pr', pad.r + 'px'); $('#ui').classList.toggle('win', !!cur);
}
export function redraw() {
  if (!cur) return; const h = cur.draw(); $('#panel h2').textContent = typeof cur.title === 'function' ? cur.title() : cur.title;
  if (h === sig) return; sig = h; const b = $('#panel .body'), y = b.scrollTop; b.innerHTML = h; b.scrollTop = y;
}
const can = c => c <= S.power ? '' : 'disabled';
const costBtn = (a, label, c, cls = '') => `<button class="btn ${cls}" data-a="${a}" ${can(c)}>${label}<br><b>${c === Infinity ? '최대' : M.fmt(c)}</b></button>`;
export function onAction(e) {                                 // data-a="이름:값:값"
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  sfx('tap'); const [k, ...a] = b.dataset.a.split(':'); (ACT[k] || act[k])?.(...a); redraw(); refresh();
}
/* 아래는 화면 전환, 오른쪽은 창 열기 */
const VIEWS = [['village', '🏙️', '도시'], ['field', '🌿', '들판']];
const WINDOWS = [['bag', '🎒', '보관함'], ['whip', '🪢', '채찍'], ['dex', '📖', '도감'], ['up', '⬆️', '강화']];
const PANELS = { up: openUpgrades, whip: openWhips, bag: openBag, dex: openDex };
let tab = 'village';
const ACT = {
  tab(k) { closeLook(); if (PANELS[k]) { if (cur?.tab === k) close(); else { PANELS[k](); cur.tab = k; } } else if (k !== tab) { if (k === 'field' && cur?.place) close(); act.go(k); } marks(); },
};
export const badge = (k, n) => { const u = $(`.tab[data-k="${k}"] u`); if (u) { u.hidden = !n; u.textContent = n || ''; } };
export function marks() { document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.k === tab || b.dataset.k === cur?.tab)); }
/* ── 보관함 ── */
const SORTS = { rate: ['생산량', (a, b) => M.workerBase(b) - M.workerBase(a)], grade: ['등급', (a, b) => b.grade - a.grade || b.size - a.size || M.workerBase(b) - M.workerBase(a)], fresh: ['최근', (a, b) => b.id - a.id], job: ['직업', (a, b) => SP[a.sp].job.localeCompare(SP[b.sp].job) || M.workerBase(b) - M.workerBase(a)] };
let sort = 'rate', sel = null;
const badges = w => `${w.lock ? '<i class="lk">🔒</i>' : ''}${w.size ? `<i class="sz s${w.size}">${SIZES[w.size]}</i>` : ''}`;
function openBag() {
  sel = ask = null;
  open(() => `보관함 ${M.bagWorkers(S).length}/${B.bag}`, () => {
    if (ask) return confirmBox();
    if (sel != null && M.workerById(S, sel)) return detail(M.workerById(S, sel)); sel = null;
    const at = M.placed(S), l = [...S.workers].sort(SORTS[sort][1]), cell = w => `<button class="cell" style="--g:${GRADE_COLORS[w.grade]}" data-a="sel:${w.id}" aria-label="${workerName(w)}"><img src="${portrait(w, S.era)}" alt="">${badges(w)}<span>${M.fmt(M.workerBase(w))}</span></button>`;
    const bag = l.filter(w => !at.has(w.id)), work = l.filter(w => at.has(w.id));
    return `<div class="row sorts">${Object.entries(SORTS).map(([k, [n]]) => `<button class="btn ${sort === k ? 'go' : ''}" data-a="sort:${k}">${n}</button>`).join('')}</div>`
      + (bag.length ? `<div class="grid">${bag.map(cell).join('')}</div>` : '<p class="dim">보관함이 비었어요. 들판에서 뽑아 오세요.</p>') + (work.length ? `<h3>일하는 중 ${work.length}명</h3><div class="grid">${work.map(cell).join('')}</div>` : '') + `<div class="row foot"><button class="btn" data-a="auto">자동 배치<br><small>도시 전체</small></button><button class="btn" data-a="sendAll" ${junk().length ? '' : 'disabled'}>한꺼번에 보내기<br><small>변이 없는 일반·희귀 ${junk().length}명</small></button></div>`;
  });
}
const feedBtn = w => { const c = M.feedCost(w), far = c > M.lunchCap(S); return `<button class="btn" data-a="feed:${w.id}" ${c <= S.lunch ? '' : 'disabled'}>도시락 먹이기 <small>${far ? '너무 배불러요' : '레벨 +1'}</small><br><b>🍱 ${M.fmt(c)}</b></button>`; };
function detail(w) {
  const at = M.placed(S).get(w.id);
  return `<button class="btn" data-a="sel:">← 목록</button>
    <div class="det">${face(w)}<div>${grade(w)}<h2>${workerName(w)}</h2><div class="dim">${JOBS[SP[w.sp].job]} 직업 · Lv.${w.lv}<br>초당 ${M.fmt(M.workerBase(w))}${at ? ` · ${wpName(at.type, S.era)}에서 일하는 중` : ''}</div></div></div><p>“${SP[w.sp].line}”</p>
    <div class="row">${costBtn('train:' + w.id, `레벨 올리기 <small>생산량 +${pct(B.worker.perLv)}p</small>`, M.workerLvCost(S, w), 'go')}${feedBtn(w)}</div>
    <div class="row" style="margin-top:8px"><button class="btn" data-a="lock:${w.id}">${w.lock ? '🔒 잠금 풀기' : '🔓 잠그기'}</button><button class="btn" data-a="send:${w.id}" ${w.lock ? 'disabled' : ''}>집에 보내기<br><small>문명력 +${M.fmt(M.releaseValue(w))}</small></button></div>`;
}
/* ── 집에 보내기 ── */
let ask = null;                                              // { ids, text }
const precious = w => w.grade >= 3 || w.size >= GIANT;
const sum = l => l.reduce((a, w) => a + M.releaseValue(w), 0);
/* 한꺼번에 보낼 후보: 보관함에서 잠그지 않은 일반·희귀 중 변이가 없는 이정우 */
const junk = () => M.bagWorkers(S).filter(w => !w.lock && w.grade < 2 && w.color === 'none' && w.size === 0);
const confirmBox = () => `<div class="ask"><b>${ask.text}</b><p>문명력 +${M.fmt(sum(ask.ids.map(i => M.workerById(S, i)).filter(Boolean)))}. 되돌릴 수 없어요.</p><div class="row"><button class="btn go" data-a="askYes">집에 보내기</button><button class="btn" data-a="askNo">취소</button></div></div>`;
function send(ids) { let g = 0, n = 0; for (const id of ids) { const v = M.release(S, id); if (v) { g += v; n++; } } act.released(n, g); sel = ask = null; }
ACT.send = id => { const w = M.workerById(S, +id); if (!w || w.lock) return; if (precious(w)) ask = { ids: [w.id], text: `${workerName(w)}를 정말 집에 보낼까요?` }; else send([w.id]); };
ACT.sendAll = () => { const l = junk(); if (l.length) ask = { ids: l.map(w => w.id), text: `변이 없는 일반·희귀 ${l.length}명을 집에 보낼까요?` }; };
ACT.askYes = () => { if (ask) send(ask.ids); }; ACT.askNo = () => { ask = null; };
ACT.sort = k => { sort = k; }; ACT.sel = id => { sel = id === '' ? null : +id; $('#panel .body').scrollTop = 0; }; ACT.lock = id => { const w = M.workerById(S, +id); w.lock = !w.lock; };
/* ── 도감: 28종 × 색 4가지 + 크기 5가지 ── */
function openDex() {
  open('도감', () => {
    const all = SPECIES.length * COLOR_KEYS.length + SIZES.length, n = Object.keys(S.dex).length;
    const cell = (s, c) => { const has = S.dex[`${s.id}:${c}`]; return `<div class="cell dx ${has ? '' : 'no'}"><img src="${portrait({ sp: s.id, gen: s.era, grade: 0, color: has ? c : 'none', size: 0 }, S.era)}" alt=""><span>${has ? COLORS[c] || '보통' : '?'}</span></div>`; };
    return `<p><b>${n}/${all}</b> 발견 · 도시 생산량 <em>+${n}%</em><br><span class="dim">새로운 종류, 색, 크기를 뽑을 때마다 생산량이 ${B.dex * 100}%씩 올라요.</span></p><h3>크기</h3><div class="row dxs">${SIZES.map((z, i) => `<span class="${S.dex['size:' + i] ? 'on' : ''}">${S.dex['size:' + i] ? z : '?'}</span>`).join('')}</div>`
      + ERAS.map((e, i) => `<h3>${e.name}</h3>` + SPECIES.filter(s => s.era === i).map(s => { const k = COLOR_KEYS.some(c => S.dex[`${s.id}:${c}`]); return `<div class="dr"><b>${k ? s.name + ' 이정우' : '???'}</b><small class="dim">${JOBS[s.job]}</small></div><div class="grid g4">${COLOR_KEYS.map(c => cell(s, c)).join('')}</div>`; }).join('')).join('');
  });
}
/* ── 채찍 상점 ── */
const pc = v => `${Math.round(v * 1000) / 10}%`;
function abilityText(id) {
  const w = M.whipStats(S, id);
  return { leather: `힘이 ${pc(w.might)}p 더 실려요(100%까지)`, straw: `${pc(w.free)} 확률로 도시락을 쓰지 않아요`, bronze: `딴짓 보너스가 ${pc(B.whip.bronze * w.k)} 더 붙어요`, silk: `잘못 때려도 삐지는 시간이 ${pc(1 - w.sulkMul)} 짧아요`, chain: `${w.chainRange.toFixed(0)}m 안에서 딴짓하는 1명도 깨워요`, rubber: `${pc(w.bounce)} 확률로 튕겨서 한 구역 더 먼 곳에서 뽑아요`, neon: `명중 후 빨라지는 시간이 ${pc(w.boostMul - 1)} 길어져요`, laser: `뽑을 때 색 변이 확률 ×${w.colorMul}`, blackhole: `크기 변이 확률 ×${w.sizeMul}, ${pc(w.twin)} 확률로 한 번에 2명을 뽑아요`,
    vine: '기본 채찍이에요' }[id] || WHIP[id].ability;
}
/* 강화 단계 막대. 블랙홀은 10단계를 넘으면 숫자만 오른다 */
const stars = (id, lv) => `<span class="st">${Array.from({ length: B.whip.max }, (_, i) => `<i class="${i < lv ? 'f' : ''} ${i === 4 || i === 9 ? 'k' : ''}"></i>`).join('')}</span>${lv < 5 ? '<small class="dim">' + (id === 'vine' ? '+5에서 모양이 화려해져요' : '+5에서 능력 강화') + '</small>' : lv < 10 ? '<small class="dim">+10에서 완성형</small>' : id === 'blackhole' ? '<small class="dim">끝없이 강화할 수 있어요</small>' : ''}`;
function openWhips() {
  open('채찍', () => WHIPS.map(d => {
    const own = S.whips[d.id] !== undefined, lock = S.era < d.era, st = M.whipStats(S, d.id), on = S.whip === d.id;
    const btns = own ? (on ? '<button class="btn" disabled>사용 중</button>' : `<button class="btn go" data-a="equip:${d.id}">사용</button>`) : lock ? '' : costBtn('buyWhip:' + d.id, '구매', M.whipPrice(S, d.id), 'go');
    const up = own ? costBtn('upWhip:' + d.id, M.whipMaxed(S, d.id) ? '강화 완료' : `강화 +${st.lv + 1}`, M.whipUpCost(S, d.id)) : '';
    return `<div class="wk ${on ? 'on' : ''} ${lock ? 'lock' : ''}"><button class="wi" style="--c:${d.color}" data-a="look:${d.id}" aria-label="${d.name} 미리보기"><img src="${whipIcon(d.id, st.lv)}" alt=""><small>보기</small></button><div class="i"><b>${d.name}${own && st.lv ? ` +${st.lv}` : ''}</b><br>${lock ? `<span class="dim">${eraName(d.era)}에 살 수 있어요</span>` : `길이 ${st.len.toFixed(1)}m · 딴짓 보너스 ×${st.bonus.toFixed(2)}`}<br><span class="dim">${abilityText(d.id)}</span>${own ? stars(d.id, st.lv) : ''}</div><div class="b">${btns}${up}</div></div>`;
  }).join(''));
}
/* 돌려 보고 휘둘러 보기. 아직 없는 채찍과 강화 외형도 볼 수 있다 */
let look = null;
function drawLook() {
  const { id, lv } = look, d = WHIP[id]; look.el.querySelector('h2').textContent = d.name + (lv ? ` +${lv}` : ''); look.el.querySelectorAll('[data-lv]').forEach(b => b.classList.toggle('go', +b.dataset.lv === lv)); preview.show(look.el.querySelector('.stage'), id, lv, S.era);
}
ACT.look = id => {
  closeLook(); const lv = S.whips[id] || 0;
  look = { id, lv: lv >= 10 ? 10 : lv >= 5 ? 5 : 0, el: html(`<div id="look" class="card" role="dialog" aria-label="채찍 미리보기"><header><h2></h2><button class="btn x" data-a="lookClose" aria-label="닫기">✕</button></header><div class="stage"></div><p class="dim">${abilityText(id)} · 드래그해서 돌려 보세요</p><div class="row">${[[0, '기본'], [5, '+5'], [10, '완성형 +10']].map(([n, t]) => `<button class="btn" data-lv="${n}" data-a="lookLv:${n}">${t}</button>`).join('')}</div><button class="btn wide" data-a="lookSwing">휘둘러 보기</button></div>`) };
  $('#ui').append(look.el); drawLook();
};
ACT.lookLv = n => { look.lv = +n; drawLook(); }; ACT.lookSwing = () => preview.swing(); ACT.lookClose = () => closeLook();
export function closeLook() { if (!look) return; preview.hide(); look.el.remove(); look = null; act.onLookClose?.(); }
/* ── 설정 ── */
let resetAsk = false;
/* ── 클라우드 저장 ── */
const PRIVACY = 'https://game.ketarubot.com/privacy.html', TERMS = 'https://game.ketarubot.com/terms.html';
const CLOUD = { off: '이 브라우저에만 저장하고 있어요.', wait: '첫 이정우를 뽑으면 서버에도 저장해요.', busy: '서버에 연결하고 있어요…', ok: '서버에 저장하고 있어요.', error: '서버에 연결하지 못했어요. 이 기기에는 저장되고, 연결되면 다시 올려요.', ask: '어느 진행으로 할지 골라 주세요.', old: '게임이 새 버전으로 바뀌었어요. 새로고침해 주세요.' };
const esc = t => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
function cloudBox() {
  const c = cloud; return `<h3>☁️ 진행 저장</h3><p>${CLOUD[c.state]}</p>` + (c.state === 'off' ? '' : c.google ? `<p><b>${esc(c.email)}</b><br><span class="dim">다른 기기나 정식 버전에서도 이 Google 계정으로 이어서 할 수 있어요.</span></p><button class="btn wide" data-a="signOut">이 기기에서 연결 끊기</button>`
    : `<p class="dim">지금은 이 브라우저에서만 이어져요. Google을 연결하면 다른 기기나 정식 버전에서도 이어서 할 수 있어요.</p><button class="btn go wide" data-a="google">Google로 이어하기</button>`)
    + (c.state === 'off' ? '' : `<p class="dim" style="margin-top:8px"><a href="${PRIVACY}" target="_blank" rel="noopener">개인정보처리방침</a> · <a href="${TERMS}" target="_blank" rel="noopener">서비스 약관</a></p>`);
}
/* 연결하지 않은 사람에게 하루에 한 번 보여 주는 안내 */
const TIP = 'whip-jeongwoo-tip'; let tipOff = 0; try { tipOff = +localStorage.getItem(TIP) || 0; } catch (_) { /* 무시 */ }
function tip() {
  const e = $('#tip'), on = !cloud.google && ['wait', 'ok'].includes(cloud.state) && Date.now() - tipOff > 864e5; e.hidden = !on; if (on) setHtml(e.firstChild, S.workers.length ? '☁️ <b>Google 연결</b><br><small>정식 버전에서도 이어져요</small>' : '☁️ <b>하던 게임 이어하기</b><br><small>Google로 로그인</small>');
}
ACT.tipClose = () => { tipOff = Date.now(); try { localStorage.setItem(TIP, tipOff); } catch (_) { /* 무시 */ } };
/* 꼭 골라야 하는 질문. 단추: [이름, 할 일] */
export function choose(title, text, buttons) {
  document.getElementById('ask')?.remove(); const e = html(`<div id="ask" role="dialog" aria-label="${title}"><div class="card"><h2>${title}</h2><p>${text}</p>${buttons.map(([n], i) => `<button class="btn wide ${i || n.includes('<small>') ? '' : 'go'}">${n}</button>`).join('')}</div></div>`);
  e.querySelectorAll('button').forEach((b, i) => { b.onclick = () => { e.remove(); buttons[i][1](); }; }); $('#ui').append(e);
}
ACT.settings = () => {
  if (cur?.settings) return close(); closeLook(); resetAsk = false;
  open('설정', () => resetAsk ? '<div class="ask"><b>정말 처음부터 다시 할까요?</b><p>이정우, 채찍, 도감, 문명력이 모두 사라져요. 되돌릴 수 없어요.</p><div class="row"><button class="btn go" data-a="resetYes">모두 지우기</button><button class="btn" data-a="resetNo">취소</button></div></div>'
    : [['mute', '소리', '효과음을 켜고 꺼요', 1], ['shake', '화면 흔들림', '자이언트를 뽑을 때 화면이 흔들려요'], ['flash', '번쩍임', '화면이 밝게 번쩍여요']].map(([k, n, d, inv]) => { const on = !!S.settings[k] !== !!inv; return `<button class="wk sw ${on ? 'on' : ''}" role="switch" aria-checked="${on}" data-a="toggle:${k}"><span class="i"><b>${n}</b><br><span class="dim">${d}</span></span><u>${on ? '켜짐' : '꺼짐'}</u></button>`; }).join('') + cloudBox() + `<h3>기록</h3><p>뽑은 이정우 ${S.stats.catches}명 · 깨운 횟수 ${S.stats.hits}번 · 최고 콤보 ${S.stats.bestCombo}</p><h3>처음부터</h3><button class="btn wide" data-a="reset">진행 초기화</button>`);
  cur.settings = true;
};
ACT.toggle = k => { S.settings[k] = !S.settings[k]; act.saved?.(); }; ACT.reset = () => { resetAsk = true; }; ACT.resetNo = () => { resetAsk = false; }; ACT.resetYes = () => act.reset();
/* ── 강화 ── */
const line = (icon, name, desc, btn, cls = '') => `<div class="wk ${cls}"><span class="ic">${icon}</span><div class="i"><b>${name}</b><br>${desc}</div>${btn}</div>`;
/* 다음 도시 확장 */
function expandLine() {
  const x = M.nextExpand(S), o = x.kind === 'outer', wait = x.cost === Infinity;
  const desc = o ? `은하 외곽을 넓혀요. 도시 생산량 +${pct(B.city.outerBonus)}p<br><span class="dim">지금 +${pct(B.city.outerBonus * S.city.outer)}</span>` : '새 터가 하나 열려요.';
  return line('🏛️', `도시 확장 <small class="dim">터 ${M.lotCount(S)}/${B.city.lots}</small>`, wait ? `<span class="dim">${eraName(x.era)}가 되면 더 넓힐 수 있어요.</span>` : desc, wait ? '' : costBtn('expand', '확장', x.cost, 'go'));
}
/* 힘: 닿는 거리와 다음 구역까지 남은 거리 */
const zoneNote = () => { const r = M.reach(S), z = M.zoneAt(r), next = B.zoneFrom[z + 1]; return next ? `${ZONES[z + 1]}까지 ${Math.ceil(next - r)}m` : '가장 먼 구역까지 닿아요'; };
function mightLine() {
  const p = M.mightPct(S), top = S.might >= B.might.max;
  return line('💪', `힘 ${pct(p)}`, `채찍 길이의 ${pct(M.throwPct(S))}만큼 던져요${M.throwPct(S) > p ? '(채찍 능력 포함)' : ''}. 지금 ${M.reach(S).toFixed(1)}m, <b>${ZONES[M.zoneAt(M.reach(S))]}</b><br><span class="dim">${zoneNote()}${top ? '' : ` · 다음 ${pct(M.mightPct(S, S.might + 1))}`}</span>`, costBtn('might', '강화', M.mightCost(S), 'go'));
}
/* 새참 돌리기와 자동 새참 */
function mealLine() {
  const c = M.mealCost(S), on = S.settings.autoMeal, full = M.mealFull(S);
  return line('🍱', '새참 돌리기', `${B.meal.sec / 60}분 동안 도시 생산량 ×${B.meal.mul}<br><span class="dim">${S.meal > 0 ? `남은 시간 ${clock(S.meal)} · ` : ''}${full ? '더 늘릴 수 없어요' : `${B.meal.max / 60}분까지 늘어나요`}</span>`, `<button class="btn go" data-a="meal" ${M.canMeal(S) ? '' : 'disabled'}>돌리기<br><b>🍱 ${c}</b></button>`)
    + `<button class="wk sw ${on ? 'on' : ''}" role="switch" aria-checked="${on}" data-a="toggle:autoMeal"><span class="i"><b>자동 새참</b><br><span class="dim">도시락이 가득 차면 저절로 돌려요</span></span><u>${on ? '켜짐' : '꺼짐'}</u></button>`;
}
const lots = () => { const r = []; M.eachLot(S, (l, n) => r.push([l, n])); return r; };
function openUpgrades() {
  open('강화', () => {
    const o = S.overseer, at = n => (B.overseer.from - B.overseer.per * n).toFixed(1);
    return mightLine() + line('📯', `감독관 ${o ? 'Lv.' + o : ''}`, `${o ? `딴짓 ${at(o)}초 만에 자동으로 깨워요.` : '오래 딴짓하는 이정우를 자동으로 깨워요.'} 콤보는 없어요.${o < B.overseer.max ? `<br><span class="dim">다음: ${at(o + 1)}초</span>` : ''}`, costBtn('overseer', o ? '강화' : '고용', M.overseerCost(S)))
      + expandLine() + '<h3>건물</h3>' + lots().map(([l, n]) => `<div class="wk"><button class="btn ic" data-a="lot:${n}" aria-label="${wpName(l.type, S.era)} 열기">${WP[l.type].icon}</button><div class="i"><b>${wpName(l.type, S.era)} Lv.${l.lv}</b><br><span class="dim">${l.seats.filter(x => x != null).length}/${l.seats.length}명 · ${fxText(l.type)}</span></div>${l.seats.length < B.wp.seats ? costBtn('seat:' + n, '자리', M.seatCost(S, n)) : ''}${costBtn('wpLv:' + n, '강화', M.wpLvCost(S, n))}</div>`).join('') + odds();
  });
}
/* 지금 적용되는 실제 확률. 천문대와 채찍 능력이 포함된다 */
function odds() {
  const c = M.chances(S), p = v => { const x = v * 100; return (x >= 10 ? x.toFixed(1) : x.toFixed(2)) + '%'; }, far = M.reach(S);
  const tbl = (h, rows) => `<table><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`;
  return `<h3>뽑기 확률</h3><p class="dim">천문대와 지금 쓰는 채찍의 능력이 포함된 확률이에요. 지금 ${far.toFixed(1)}m까지 닿아서 <b>${ZONES[M.zoneAt(far)]}</b>의 확률로 뽑아요.</p>`
    + tbl(['크기', '확률', '생산량'], SIZES.map((z, i) => [z, p(c.size[i]), `×${B.worker.size[i]}`])) + tbl(['색', '확률', '생산량'], COLOR_KEYS.map(k => [COLORS[k] || '보통', p(c.color[k]), `×${B.worker.color[k]}`]))
    + tbl(['구역', ...GRADES], B.gradeByZone.map((r, i) => { const t = r.reduce((a, b) => a + b, 0); return [`${ZONES[i]}<br><small>${B.zoneFrom[i]}m~</small>`, ...r.map(x => x ? +(x / t * 100).toFixed(1) + '%' : '-')]; })) + `<p class="dim">등급별 생산량: ${GRADES.map((g, i) => `${g} ×${B.worker.grade[i]}`).join(', ')}</p>`;
}

/* ── 이정우 카드 ── */
export const face = (w, cls = '') => `<img class="face ${cls}" style="border-color:${GRADE_COLORS[w.grade]}" src="${portrait(w, S.era)}" alt="">`;
export const grade = w => `<span class="gr" style="background:${GRADE_COLORS[w.grade]}">${GRADES[w.grade]}</span>`;

/* ── 건물 ── */
let pick = null;                                             // 배치할 사람을 고르는 자리
const pct = v => `${Math.round(v * 100)}%`;
function fxText(id) {
  const v = M.effect(S, id), box = M.makesLunch(id) ? `도시락 분당 ${M.lunchRate(S, true, id).toFixed(1)}개` : '';
  return { farm: `${box} · 딴짓 ${pct(v)} 감소`, workshop: `강화 비용 ${pct(v)} 할인`, fishing: `${box} · ${B.fx.fishing.every}초마다 ${v.toFixed(1)}초치 대어`, plaza: `딴짓 보너스 +${pct(v)}`, mine: `기본 생산량 ×${B.wp.baseMul.mine}, 딴짓이 잦음`, lab: `도시 생산량 +${pct(v)}`, stage: `콤보 유지 +${v.toFixed(1)}초`, observatory: `변이 확률 +${pct(v)}` }[id];
}
/* 다음에 건물이 커지는 레벨 */
const nextLook = lv => { const t = B.city.stages[M.stageOf(lv) + 1]; return `<br><span class="dim">${t ? `레벨 ${t}에 건물이 더 커져요` : '가장 큰 모습이에요'}</span>`; };
let swap = null;                                             // 바꿔 짓기: null | 'list' | 바꿀 종류
export function openLot(n) {
  pick = swap = null;
  open(() => { const l = M.lotAt(S, n); return l && !swap ? `${WP[l.type].icon} ${wpName(l.type, S.era)}` : swap ? '바꿔 짓기' : '빈 터'; }, () => {
    const l = M.lotAt(S, n); if (!l) return buildList(n); if (swap) return swap === 'list' ? buildList(n) : swapBox(n, l);
    return `<p><b>${JOBS[WP[l.type].job]}</b> 직업 · ${fxText(l.type)}${nextLook(l.lv)}</p>
      <div class="row">${costBtn('wpLv:' + n, `레벨 ${l.lv} → ${l.lv + 1}<br><small>생산량 +${pct(B.wp.perLv)}p</small>`, M.wpLvCost(S, n))}${costBtn('seat:' + n, `자리 ${l.seats.length}/${B.wp.seats}<br><small>한 명 더</small>`, M.seatCost(S, n))}</div>` + (pick != null ? picker(l, n) : seats(l) + '<div class="row foot"><button class="btn" data-a="auto">자동 배치<br><small>도시 전체</small></button><button class="btn" data-a="swap:list">바꿔 짓기<br><small>다른 건물로</small></button></div>');
  }); cur.place = true;
}
/* 지을 수 있는 건물 목록 */
function buildList(n) {
  const old = M.lotAt(S, n), back = M.refundOf(old), list = WORKPLACES.filter(d => d.id !== old?.type);
  return (old ? `<div class="hd first"><span class="dim">지금 건물에 쓴 문명력의 절반을 돌려받아요.</span><button class="btn" data-a="swap:">취소</button></div>` : '<p>무엇을 지을까요?</p>') + list.map(d => {
    const lock = S.era < d.era, k = M.countOf(S, d.id), c = M.buildCost(S, n, d.id), full = k >= B.city.copies;
    const btn = lock ? '' : full ? '<button class="btn" disabled>가득</button>' : `<button class="btn go" data-a="${old ? 'swap' : 'build:' + n}:${d.id}" ${c <= S.power + back ? '' : 'disabled'}>짓기<br><b>${M.fmt(c)}</b></button>`;
    return line(d.icon, `${wpName(d.id, S.era)} <small class="dim">${k}/${B.city.copies}</small>`, lock ? `<span class="dim">${eraName(d.era)}에 지을 수 있어요</span>` : `${JOBS[d.job]} 직업<br><span class="dim">${d.fx}</span>`, btn, lock ? 'lock' : '');
  }).join('');
}
function swapBox(n, l) {
  const d = WP[swap], c = M.buildCost(S, n, swap), back = M.refundOf(l), who = l.seats.filter(x => x != null).length, net = c - back;
  return `<div class="ask"><b>${wpName(l.type, S.era)}${josa(wpName(l.type, S.era))} 허물고 ${wpName(swap, S.era)}${josa(wpName(swap, S.era))} 지을까요?</b><p>레벨 ${l.lv}과 늘린 자리는 사라져요.${who ? ` 일하던 ${who}명은 보관함으로 가요.` : ''}<br>건설 ${M.fmt(c)} − 돌려받기 ${M.fmt(back)} = <b>${net >= 0 ? M.fmt(net) + ' 필요' : M.fmt(-net) + ' 받음'}</b></p><div class="row"><button class="btn go" data-a="swapYes:${n}" ${c <= S.power + back ? '' : 'disabled'}>바꿔 짓기</button><button class="btn" data-a="swap:list">취소</button></div></div>`;
}
ACT.lot = n => { act.look(+n); openLot(+n); };
ACT.swap = t => { swap = t || null; $('#panel .body').scrollTop = 0; };
ACT.swapYes = n => { const t = swap; swap = null; act.build(n, t); };
const seats = l => l.seats.map((x, i) => {
  const w = x != null && M.workerById(S, x);
  return w ? `<div class="wk">${face(w)}<div class="i">${grade(w)} <b>${workerName(w)}</b><br>초당 ${M.fmt(M.seatRate(l, w) * M.globalMul(S))} ${M.isMatch(w, l.type) ? '<em>직업 일치 ×2</em>' : `<span class="dim">${JOBS[SP[w.sp].job]} 직업</span>`}</div><div class="b">${costBtn('train:' + w.id, `Lv.${w.lv + 1}`, M.workerLvCost(S, w))}</div><div class="b"><button class="btn" data-a="pick:${i}">교체</button><button class="btn" data-a="leave:${w.id}">빼기</button></div></div>`
    : `<button class="wk empty" data-a="pick:${i}">＋ 빈자리에 배치</button>`;
}).join('');
function picker(b, n) {
  const at = M.placed(S), l = S.workers.filter(w => b.seats[pick] !== w.id).sort((x, y) => M.seatRate(b, y) - M.seatRate(b, x)).slice(0, 40);
  return `<div class="hd"><b>누구를 배치할까요?</b><button class="btn" data-a="pick:">취소</button></div>` + (l.map(w => `<button class="wk" data-a="put:${n}:${w.id}">${face(w)}<div class="i">${grade(w)} <b>${workerName(w)}</b><br>초당 ${M.fmt(M.seatRate(b, w) * M.globalMul(S))} ${M.isMatch(w, b.type) ? '<em>직업 일치 ×2</em>' : ''} ${at.has(w.id) ? `<span class="dim">${wpName(at.get(w.id).type, S.era)}에서 일하는 중</span>` : ''}</div></button>`).join('') || '<p class="dim">배치할 이정우가 없어요. 들판에서 뽑아 오세요.</p>');
}
ACT.pick = i => { pick = i === '' ? null : +i; };
ACT.put = (n, w) => { act.assign(+w, +n, pick); pick = null; };
ACT.leave = id => act.unassign(+id);
/* 이름표: at(번호)는 화면 좌표. 보이지 않으면 null */
function label(e, p, t) { e.hidden = !p; if (!p) return; if (e._t !== t) e.innerHTML = e._t = t; e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`; }
/* 화면 밖에서 딴짓하는 이정우를 가리키는 화살표. 누르면 그쪽으로 간다 */
const arr = [];
export function arrows(l) {
  while (arr.length < l.length) { const e = html('<button class="arrow" aria-label="화면 밖에서 딴짓하는 이정우 보기"><i>➤</i><span>💤</span></button>'); e.onclick = () => act.goTo(e._id); $('#labels').append(e); arr.push(e); }
  arr.forEach((e, i) => { const p = l[i]; e.hidden = !p; if (!p) return; e._id = p.id; e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`; e.firstChild.style.transform = `rotate(${p.a.toFixed(2)}rad) translateX(20px)`; });
}
/* 칸이 좁아 이름이 옆 이름표와 겹치면 '은하 공연장'을 '공연장'으로 줄인다 */
const fitName = (name, cell) => { const last = name.split(' ').pop(); return cell > 60 + name.length * 11 || last.length < 2 ? name : last; };
/* cell: 화면에서 터 한 칸의 너비(px). 아주 좁으면 아이콘만 남긴다 */
export function placeLabels(at, cell) {
  const small = cell < 104;
  const open = M.lotCount(S), x = M.nextExpand(S);
  labels.forEach((e, n) => { const l = M.lotAt(S, n), d = l && WP[l.type]; label(e, n < open && at(n), l ? `${d.icon}${small ? '' : ' ' + fitName(wpName(l.type, S.era), cell)} <small>${l.lv}</small>` : small ? '＋' : '＋ 짓기'); e.classList.toggle('new', !l); });
  label(more.hall, at('hall'), small ? '🏛️' : `🏛️ ${hallName(S.era)}`); label(more.next, at('next'), `넓히기 <small>${M.fmt(x.cost)}</small>`); more.next.classList.toggle('new', x.cost <= S.power);
}
/* 도시 회관: 지금 도시의 크기와 다음 확장 */
export function openHall() {
  open(`🏛️ ${hallName(S.era)}`, () => {
    const n = M.lotCount(S), l = lots(), seat = l.reduce((a, [b]) => a + b.seats.length, 0), empty = n - l.length;
    return `<div class="facts"><div><b>${n}</b><small>터</small></div><div><b>${l.length}</b><small>건물</small></div><div><b>${M.placed(S).size}/${seat}</b><small>일하는 이정우</small></div></div>${empty ? `<p>빈 터가 ${empty}곳 있어요. 붉은 ‘짓기’를 눌러 건물을 지어 보세요.</p>` : ''}` + expandLine() + mealLine()
      + `<p class="dim" style="margin-top:10px">${n < B.city.lots ? '시대가 바뀔 때마다 터가 하나씩 저절로 늘고, 시대마다 한 번씩 더 넓힐 수 있어요.' : '터는 모두 열렸어요. 은하 단계마다 외곽을 한 번씩 넓힐 수 있어요.'}</p>` + '<button class="btn wide" data-a="auto">자동 배치 (도시 전체)</button>';
  }); cur.place = true;
}
export function setView(k) { $('#labels').hidden = k !== 'village'; $('#zones').hidden = $('#throw').hidden = k !== 'field'; $('#ui').classList.toggle('field', k === 'field'); measure(); tab = k; marks(); }
export function placeZones(l) { [...$('#zones').children].forEach((e, i) => { const z = l[i]; e.hidden = !(z.ok && z.on && z.y > 60); e.style.transform = `translate(${z.x.toFixed(1)}px,${z.y.toFixed(1)}px) translate(-50%,-50%)`; }); }
/* 던지기 버튼. 던질 수 없으면 이유를, 아니면 닿는 구역을 보여 준다 */
export function throwBar(busy) {
  const el = $('#throw'), why = M.throwBlock(S), b = el.querySelector('button'); b.disabled = !!why || busy; setHtml(b, `던지기 <small>🍱 <b>1</b></small>`);
  const r = M.reach(S), wait = Math.ceil((1 - S.lunch) / M.lunchRate(S) * 60);
  setHtml(el.querySelector('p'), why === 'bag' ? `보관함이 가득 찼어요 (${B.bag}칸)` : why ? `도시락이 없어요 · <b>${wait}초</b> 뒤에 1개` : S.stats.throws < 3 ? '수풀에 누가 숨어 있을까요? 던져 보세요!' : `💪 ${pct(M.throwPct(S))} · ${r.toFixed(0)}m <b>${ZONES[M.zoneAt(r)]}</b>${M.zoneAt(r) < ZONES.length - 1 ? ' · ' + zoneNote() : ''}`);
}

/* ── 획득 카드. 여러 명이면 한 장씩 보여 준다 ── */
const queue = []; let card = null;
export const cardOpen = () => !!card;
export function catchCards(list) { queue.push(...list); if (!card) nextCard(); }
function nextCard() {
  card?.remove(); card = null; const r = queue.shift(); if (!r) return; const { w, fresh } = r, b = M.bestSeat(S, w.id), big = w.size >= GIANT;
  const mul = [[`등급 ×${B.worker.grade[w.grade]}`, w.grade], [`${COLORS[w.color]} ×${B.worker.color[w.color]}`, w.color !== 'none'], [`${SIZES[w.size]} ×${B.worker.size[w.size]}`, w.size]].filter(x => x[1]).map(x => `<span>${x[0]}</span>`).join('');
  card = html(`<div id="catch" class="card ${big ? 'big' : ''} ${w.grade >= 3 ? 'rare' : ''}" role="dialog" aria-label="획득한 이정우" style="--g:${GRADE_COLORS[w.grade]}">
    ${big ? `<div class="ttl">${SIZES[w.size]} 등장!</div>` : ''}<div class="top">${face(w)}<div>${grade(w)} ${fresh ? '<em class="new">NEW</em>' : ''}<h2>${workerName(w)}</h2><div class="dim">${JOBS[SP[w.sp].job]} 직업 · 초당 ${M.fmt(M.workerBase(w))}</div></div></div>
    ${mul ? `<div class="mul">${mul}</div>` : ''}<p>“${SP[w.sp].line}”</p>
    <div class="row">${b ? `<button class="btn go" data-a="cardPut">${wpName(b.type, S.era)}에 ${b.old != null ? '교체' : '배치'}<br><small>초당 +${M.fmt(b.gain)}</small></button>` : ''}<button class="btn" data-a="cardKeep">보관하기</button></div></div>`);
  card.w = w; $('#ui').append(card); act.onCard?.(w);
}
ACT.cardKeep = () => nextCard();
ACT.cardPut = () => { const b = M.bestSeat(S, card.w.id); if (b) act.assign(card.w.id, b.lot, b.i); nextCard(); };
export function dismissCard() { if (card) { queue.length = 0; nextCard(); } }
export function flash(color) { if (!S.settings.flash) return; const e = html(`<div id="flash" style="background:${color}"></div>`); $('#ui').prepend(e); setTimeout(() => e.remove(), 700); }
export const start = k => ACT.tab(k);
/* 시대가 바뀐 순간의 알림. 새로 열린 건물과 채찍을 함께 보여 준다 */
export function eraBanner() {
  document.getElementById('banner')?.remove(); flash('#fff');
  const news = [...WORKPLACES.filter(d => d.era === S.era).map(d => `${d.icon} ${wpName(d.id, S.era)}`), ...WHIPS.filter(d => d.era === S.era).map(d => `🪢 ${d.name}`)];
  const e = html(`<div id="banner" role="status"><b>${eraName(S.era)}</b><span>${news.length ? '새로 열림: ' + news.join(', ') : '새로운 이정우들이 들판에 나타났어요'}${M.lotCount(S) > M.lotEraCount(S) ? '<br>도시에 새 터가 하나 생겼어요' : ''}</span></div>`); $('#ui').append(e); setTimeout(() => e.remove(), 3800);
}
/* 다녀온 동안의 보상 */
export function welcome({ sec, gain, lunch }) {
  document.getElementById('back')?.remove(); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), best = [...S.workers].sort((a, b) => M.workerBase(b) - M.workerBase(a))[0];
  const e = html(`<div id="back" class="card" role="dialog" aria-label="다녀온 동안의 보상">${best ? face(best) : ''}<h2>다녀오셨어요?</h2><p>${h ? h + '시간 ' : ''}${m}분 동안 이정우들이 일했어요.${sec >= B.offline.capSec ? `<br><span class="dim">보상은 최대 ${B.offline.capSec / 3600}시간까지 쌓여요.</span>` : ''}</p><div class="big">문명력 +${M.fmt(gain)}</div>${lunch >= 1 ? `<p>🍱 도시락 +${Math.floor(lunch)}</p>` : ''}<button class="btn go wide">받기</button></div>`);
  e.querySelector('button').onclick = () => { sfx('welcome'); e.remove(); }; $('#ui').append(e);
}
