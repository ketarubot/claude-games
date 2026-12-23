/* 화면(DOM) */
import * as M from './sim.js';
import { eraName } from './data.js';
const $ = s => document.querySelector(s);
export const html = s => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstElementChild; };
let S, act;

export function init(state, actions) {
  S = state; act = actions;
  $('#ui').append(html(`<div id="top">
    <div id="power" class="card"><div class="n"><span id="pw">0</span><small>문명력</small></div><div class="r" id="pr"></div></div>
    <div id="era" class="card"><div class="t"><b id="en"></b><span id="ep"></span></div><div class="bar"><i id="eb"></i></div><button class="btn go" id="eg"></button></div>
  </div>`));
  $('#eg').onclick = () => act.advance();
}
/* 1초에 10번쯤 부른다 */
export function refresh() {
  const c = M.eraCost(S), k = Math.min(1, S.power / c);
  $('#pw').textContent = M.fmt(S.power); $('#pr').textContent = `초당 +${M.fmt(M.rate(S))}`;
  $('#en').textContent = eraName(S.era); $('#ep').textContent = `${Math.floor(k * 100)}%`; $('#eb').style.transform = `scaleX(${k})`;
  const b = $('#eg'); b.textContent = `${eraName(S.era + 1)}로 · ${M.fmt(c)}`; b.disabled = k < 1;
}
