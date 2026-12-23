/* 루프, 입력, 장면 전환 */
import { initRenderer } from './gfx.js';
import { bindInput } from './input.js';
import * as village from './village.js';
import * as M from './sim.js';
import * as ui from './ui.js';
import * as fx from './fx.js';

const canvas = document.getElementById('c');
let renderer;
try { renderer = initRenderer(canvas); }
catch (e) { clearTimeout(window.bootTimer); window.showFail('이 브라우저에서 3D 화면을 켤 수 없어요. WebGL을 켜거나 다른 브라우저로 열어 주세요.'); throw e; }

const S = M.newState();
let view = village;
const rebuild = () => { village.buildGround(S.era); village.syncPlots(S); village.syncWorkers(S); };
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false);
  if (village.resize(innerWidth, innerHeight)) rebuild();
}
addEventListener('resize', resize); resize(); rebuild();
bindInput(canvas, { tap: (x, y) => view.tap?.(x, y), drag: (x, y) => view.drag?.(x, y), zoom: f => view.zoom?.(f) });

ui.init(S, {
  advance() { if (M.advanceEra(S)) { rebuild(); ui.refresh(); } },
  wpLv(id) { M.buyWpLv(S, id); },
  seat(id) { if (M.buySeat(S, id)) { village.syncPlots(S); village.syncWorkers(S); } },
  assign(id, wp, i) { M.assign(S, id, wp, i); village.syncWorkers(S); },
  unassign(id) { M.unassign(S, id); village.syncWorkers(S); },
  auto() { M.autoAssign(S); village.syncWorkers(S); },
});
village.setTap((x, y) => { const id = village.plotAt(x, y); if (id) ui.openWorkplace(id); else ui.close(); });

village.scene.add(fx.group);
/* 시뮬레이션에서 일어난 일을 화면에 보여 준다 */
const inVillage = () => view === village;
function onEvent(e) {
  if (e.t === 'bigfish' && inVillage()) {
    const p = village.plotCenter('fishing', 0.6, 3); fx.burst(p, { color: ['#7cc8ea', '#ffffff'], n: 22, up: 5, speed: 2.4 });
    fx.floatText(`대어다! +${M.fmt(e.gain)}`, village.toScreen(p[0], 2.6, p[2]), 'big');
  }
}

let last = performance.now(), uiT = 0;
renderer.setAnimationLoop(now => {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
  for (const e of M.tick(S, dt)) onEvent(e);
  fx.update(dt);
  if ((uiT -= dt) <= 0) { uiT = 0.1; ui.refresh(); }
  view.update(dt, S); if (view === village) ui.placeLabels(village.labelAt);
  renderer.render(view.scene, view.camera);
});
clearTimeout(window.bootTimer);

if (new URLSearchParams(location.search).has('dev')) window.WJ = { fx, rebuild, village, S, M, ui };
