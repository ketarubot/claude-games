/* 루프, 입력, 장면 전환 */
import { initRenderer } from './gfx.js';
import { bindInput } from './input.js';
import * as village from './village.js';
import * as field from './field.js';
import * as M from './sim.js';
import { BAL as B } from './balance.js';
import * as ui from './ui.js';
import * as store from './save.js';
import * as cloud from './cloud.js';
import * as fx from './fx.js';
import { initAudio, sfx } from './audio.js';
import { updateSpace } from './space.js';
import { tickMaterials, trimLooks } from './jeongwoo.js';
import { swing, updateSwings, hitWord, hitAfro } from './whips.js';
import { HIT_LINES, SULK_LINES, GRADES, GRADE_COLORS, GIANT, WHIP, WP, wpName, josa, eraName } from './data.js';

const canvas = document.getElementById('c');
let renderer;
try { renderer = initRenderer(canvas); }
catch (e) { clearTimeout(window.bootTimer); window.showFail('이 브라우저에서 3D 화면을 켤 수 없어요. WebGL을 켜거나 다른 브라우저로 열어 주세요.'); throw e; }

const saved = store.load(), S = saved.S;
initAudio(() => S.settings.mute);
let view = village;
const rebuild = (now = true) => { village.buildGround(S, now); village.syncPlots(S); village.syncWorkers(S); field.build(S); };
let sharp = 2;                                              // 화면 선명도 상한. 느린 기기에서는 낮춘다
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, sharp)); renderer.setSize(innerWidth, innerHeight, false);
  field.resize(innerWidth, innerHeight);
  village.resize(innerWidth, innerHeight);
}
addEventListener('resize', resize); resize(); rebuild();
bindInput(canvas, { tap: (x, y) => view.tap?.(x, y), drag: (x, y) => view.drag?.(x, y), zoom: f => view.zoom?.(f) });

ui.init(S, {
  advance() {
    if (!M.advanceEra(S)) return; ui.close(); if (view !== village) ui.start('village');
    village.changeClothes(S); rebuild(false); trimLooks(S.era); ui.refresh(); ui.eraBanner(); sfx('era'); if (S.settings.shake) village.shake(0.5);
  },
  wpLv(n) {
    const l = S.city.lots[n], was = M.stageOf(l.lv); if (!M.buyWpLv(S, +n)) return; if (M.stageOf(l.lv) === was) return sfx('buy');
    village.syncPlots(S); village.pop(+n, 0.7); if (view === village) village.focusLot(+n); sfx('grow'); fx.toast(`${WP[l.type].icon} ${wpName(l.type, S.era)}${josa(wpName(l.type, S.era), '이', '가')} 더 커졌어요!`);
  },
  seat(n) { if (M.buySeat(S, +n)) { village.syncPlots(S); village.syncWorkers(S); sfx('buy'); } },
  build(n, type) { if (!M.build(S, +n, type)) return; village.syncPlots(S); village.syncWorkers(S); village.pop(+n); sfx('build'); fx.toast(`${WP[type].icon} ${wpName(type, S.era)}${josa(wpName(type, S.era))} 지었어요!`); },
  expand() { const k = M.expand(S); if (!k) return; village.buildGround(S, false); village.syncPlots(S); village.syncWorkers(S); sfx('expand'); village.pop('hall', 0.7); if (k === 'lot') { village.pop(M.lotCount(S) - 1); const n = M.lotCount(S) - 1; const home = village.home(); village.focusLot(n, home); ui.openLot(n); } else village.popIsle(S); fx.toast(k === 'lot' ? '도시가 넓어졌어요! 새 터에 지을 건물을 골라 보세요.' : `도시 외곽이 넓어졌어요! 생산량 +${Math.round(B.city.outerBonus * 100)}%`); },
  assign(id, lot, i) { M.assign(S, id, lot, i); village.syncWorkers(S); sfx('put'); },
  unassign(id) { M.unassign(S, id); village.syncWorkers(S); },
  throwIt() { throwNow(); },
  go(k) { ui.dismissCard(); field.endThrow(); view = k === 'field' ? field : village; view.scene.add(fx.group); ui.setView(k); },
  look(n) { if (view === village) village.focusLot(n); },
  equip(id) { if (S.whips[id] !== undefined) S.whip = id; }, buyWhip(id) { if (M.buyWhip(S, id)) { sfx('buy'); fx.toast(`${WHIP[id].name}을 샀어요!`); } },
  upWhip(id) { if (!M.upWhip(S, id)) return; sfx('buy'); if ((S.whips[id] === 5 || S.whips[id] === 10)) fx.toast(S.whips[id] === 10 ? `${WHIP[id].name} 완성형!` : id === 'vine' ? `${WHIP[id].name}이 화려해졌어요!` : `${WHIP[id].name}의 능력이 세졌어요!`); },
  goTo(id) { village.goTo(id); },
  onPanel() { if (!ui.isOpen()) village.unfocus(); },
  onLookClose() { view.scene.add(fx.group); },
  released(n, g) { village.syncWorkers(S); if (n) sfx('home'); if (n) fx.toast(`${n}명이 집에 갔어요. 문명력 +${M.fmt(g)}`); },
  saved() { save(); },
  async reset() { store.wipe(); await cloud.wipe(); location.reload(); },
  google() { cloud.google(); }, signOut() { cloud.signOut(); },
  train(id) { if (M.levelWorker(S, +id)) sfx('buy'); },
  feed(id) { if (M.feedWorker(S, +id)) sfx('meal'); },
  meal() { if (M.serveMeal(S)) servedMeal(); },
  might() { if (M.buyMight(S)) sfx('buy'); },
  overseer() { if (M.buyOverseer(S)) sfx('buy'); },
  auto() { M.autoAssign(S); village.syncWorkers(S); sfx('put'); },
});
village.setTap((x, y) => { const u = village.unitAt(x, y); if (u) return crack(u); const n = village.plotAt(x, y); if (n === 'hall' || n === 'next') ui.openHall(); else if (n != null) ui.openLot(n); });

/* 한 번 던진다. 뽑기는 이 순간 끝나고 바로 저장하므로 연출 중에 꺼도 잃지 않는다 */
function throwNow() {
  if (view !== field || field.busy()) return; ui.closeLook(); const r = M.throwWhip(S); ui.dismissCard();
  if (!r) { const bag = M.bagFull(S); sfx('miss'); fx.toast(bag ? '보관함이 가득 찼어요' : '도시락이 없어요. 농장과 낚시터가 만들어요.'); return; }
  save(); sfx('swoosh'); field.launch(r); if (r.free) fx.toast('🍱 도시락을 아꼈어요!');
}
field.setTap((x, y) => { if (field.pickAt(x, y)) throwNow(); });
/* 스페이스로 던지고 좌우 화살표로 수풀을 고른다 */
const keys = {};
addEventListener('keydown', e => { if (view !== field) return; if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) throwNow(); } keys[e.code] = true; });
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Space' && view === field) e.preventDefault(); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
field.setCallbacks({
  bounce() { sfx('rustle'); fx.floatText('튕겼다!', field.landScreen(), 'big'); },
  /* 드러나는 순간 */
  show(l) {
    const w = l.reduce((a, b) => (b.w.size - a.w.size || b.w.grade - a.w.grade) > 0 ? b : a).w, wd = hitWord(S.whip), a = { x: (innerWidth - ui.pad.r) / 2, y: (innerHeight - ui.pad.b) * 0.24 + (ui.pad.b ? 40 : 0), ok: true };
    sfx('rustle'); fx.floatText(l.length > 1 ? '한 번에 2명!' : `${GRADES[w.grade]}!`, a, 'big'); if (wd) fx.floatText(wd, { ...a, x: a.x + 90, y: a.y + 44 }, 'big'); if (hitAfro(S.whip)) l.forEach(j => j.afro(9));
    if (w.size >= GIANT) { sfx('giant', w.size > GIANT); if (S.settings.shake) field.shake(w.size > GIANT ? 1.6 : 0.9, 0.9); ui.flash(w.size > GIANT ? '#ffe27a' : '#fff'); }
  },
  caught(list) {
    ui.catchCards(list); const { w } = list.reduce((a, b) => (b.w.size - a.w.size || b.w.grade - a.w.grade) > 0 ? b : a), col = GRADE_COLORS[w.grade];
    sfx('caught', w.grade, w.color !== 'none'); if (view !== field) return;
    if (w.size >= GIANT) field.celebrate([col, '#ffe27a', '#ffffff'], w.size > GIANT ? 90 : 55); else if (w.grade >= 3 || w.color !== 'none') field.celebrate([col, '#ffe27a'], 26);
  },
});

village.scene.add(fx.group);
const pick = a => a[Math.floor(Math.random() * a.length)];
/* 채찍질: 판정은 바로 하고, 반응은 채찍이 닿는 순간 보여 준다 */
function crack(u) {
  if (u.eat > 0 && !S.rt.slack[u.id]) return;                // 새참을 먹는 중에는 때리지 않는다
  const r = M.whipHit(S, u.id); if (!r) return;
  const p = u.j.g.position, k = u.j.scale;
  swing(village.scene, S.whip, S.whips[S.whip], [p.x, p.y + 1.5 * k, p.z + 0.3 * k], () => { react(u, r); if (r.ok) chainNext(u); }, 0.8 + k * 0.25);
}
/* 체인 채찍은 맞은 이정우에게서 한 번 더 뻗어 나간다 */
function chainNext(u) {
  const st = M.whipStats(S), n = st.chain && village.slackerNear(u, st.chainRange, S); if (!n) return;
  const r = M.whipHit(S, n.id); if (!r) return; const p = n.j.g.position, k = n.j.scale;
  swing(village.scene, S.whip, S.whips[S.whip], [p.x, p.y + 1.5 * k, p.z + 0.3 * k], () => react(n, r), 0.7 + k * 0.2);
}
function react(u, r) {
  const at = village.headAt(u.id);
  if (r.ok) sfx('hit', r.combo); else sfx('wrong');
  if (r.ok) { u.hit = 0.75; if (hitAfro(S.whip)) u.j.afro(); fx.floatText(`+${M.fmt(r.gain)}`, at, r.combo >= 5 ? 'big' : ''); ui.combo(); const wd = hitWord(S.whip); if (wd) fx.floatText(wd, at && { ...at, x: at.x + 46, y: at.y + 34 }, 'big'); if (Math.random() < 0.35) fx.floatText(pick(HIT_LINES), at && { ...at, y: at.y - 34 }, 'say'); }
  else { fx.floatText(pick(SULK_LINES), at, 'say'); ui.combo(); }
}
/* 시뮬레이션에서 일어난 일을 화면에 보여 준다 */
const inVillage = () => view === village;
function servedMeal() { village.serveMeal(S); sfx('meal'); fx.toast(`🍱 새참 시간! 생산량이 ×${B.meal.mul}로 올라요.`); }
function onEvent(e) {
  if (e.t === 'meal') { village.serveMeal(S); if (inVillage()) sfx('meal'); }
  if (e.t === 'overseer' && inVillage()) { const u = village.unit(e.id), at = village.headAt(e.id); if (u && !u.walk) { sfx('whistle'); u.hit = 0.75; fx.floatText(`삑! +${M.fmt(e.gain)}`, at); } }
  if (e.t === 'bigfish' && inVillage()) {
    const n = S.city.lots.findIndex(l => l?.type === 'fishing' && l.seats.some(x => x != null)); if (n < 0) return;
    sfx('fish'); const p = village.plotCenter(n, 0.6, 3); fx.burst(p, { color: ['#7cc8ea', '#ffffff'], n: 22, up: 5, speed: 2.4 });
    fx.floatText(`대어다! +${M.fmt(e.gain)}`, village.toScreen(p[0], 2.6, p[2]), 'big');
  }
}

if (!S.workers.length) ui.start('field');                   // 처음에는 잡을 이정우가 있는 들판에서 시작한다
/* 게임을 닫았거나 탭을 숨긴 동안의 보상. 시계가 뒤로 갔으면 0으로 처리한다 */
function settle(sec) {
  const r = M.offline(S, sec); if (r.gain > 0 && r.sec >= 60) ui.welcome(r);
  save();
}
/* 3초 평균이 초당 40장보다 느리면 선명도를 한 단계 낮춘다 */
let slowT = 0, slowN = 0;
function watchSpeed(dt) {
  if (dt > 0.25 || document.hidden) { slowT = slowN = 0; return; } slowT += dt; slowN++; if (slowT < 3) return;
  if (slowN / slowT < 40 && Math.min(devicePixelRatio, sharp) > 1) { sharp = Math.max(1, Math.min(devicePixelRatio, sharp) - 0.5); resize(); } slowT = slowN = 0;
}
let last = performance.now(), wall = Date.now(), uiT = 0;
renderer.setAnimationLoop(now => {
  const real = (now - last) / 1000; watchSpeed(real); const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
  const gap = (Date.now() - wall) / 1000; wall = Date.now(); if (gap > 3) settle(gap);   // 탭이 숨겨졌거나 기기가 잠든 동안
  /* 화면이 끊겨도 생산은 실제 시간만큼 한다. 3초가 넘으면 위에서 정산했다 */
  for (let left = gap > 3 ? dt : Math.max(dt, Math.min(3, real)); left > 1e-6; left -= 0.1) for (const e of M.tick(S, Math.min(0.1, left))) onEvent(e);
  tickMaterials(dt); fx.update(dt); updateSwings(dt);
  if ((uiT -= dt) <= 0) { uiT = 0.1; ui.refresh(); ui.badge('village', view === village ? 0 : Object.keys(S.rt.slack).length); }
  view.setPad(ui.pad.r, ui.pad.b); view.update(dt, S); if (view === village) { ui.placeLabels(village.labelAt, village.cellPx()); ui.arrows(village.hidden(S)); } else { ui.placeZones(field.zoneLabels()); ui.throwBar(field.busy()); const k = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0); if (k) field.drag(k * dt * 260); }
  updateSpace(dt, view.scene, view.camera); renderer.render(view.scene, view.camera);
});
if (saved.broken) fx.toast('저장을 읽지 못해 새로 시작했어요. 예전 저장은 따로 남겨 두었어요.');
/* 저장: 10초마다, 그리고 화면을 떠날 때 */
let warned = false;
function save() { if (!store.save(S, wall) && !warned) { warned = true; fx.toast('이 브라우저에서는 진행을 저장할 수 없어요'); } }
setInterval(save, 10000);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); addEventListener('pagehide', save);
if (saved.savedAt != null) settle((Date.now() - saved.savedAt) / 1000);
clearTimeout(window.bootTimer); document.getElementById('fail').hidden = true;   // 늦게라도 켜졌으면 실패 화면을 걷는다

/* 클라우드 저장. 확인용(?dev)으로 열면 실제 서버에 시험 기록이 남지 않게 끈다(?dev&cloud로 켠다) */
const query = new URLSearchParams(location.search);
if (!query.has('dev') || query.has('cloud')) {
  cloud.start({ S, snap: () => JSON.parse(store.pack(S, wall)), parse: o => store.unpack(JSON.stringify(o)).S, replace: store.replace, saveLocal: save, ask: ui.choose, toast: fx.toast, changed: ui.refresh, sum: x => `${eraName(x.era)} · 이정우 ${x.workers.length}명 · 문명력 ${M.fmt(x.power)}` });
  if (cloud.justLoaded()) fx.toast('서버에 저장된 진행을 불러왔어요.');
}
if (query.has('dev')) window.WJ = { cloud, fx, field, rebuild, village, S, M, ui };
